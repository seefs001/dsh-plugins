import { execFile } from 'node:child_process'
import { realpath, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import {
  enqueueRoWrite,
  getDshHomeDir,
  isValidSessionId,
  isWithinDir,
  registerMultiProjectFeature,
  resolveSessionCwd,
  safeSegment,
  workspaceMainPath,
  writeRoAtomic,
} from './projects.js'
import {
  getDaemonRegistry,
  getMachineMetadata,
  isRemoteMachineId,
  listMachinesSnapshot,
  remoteInspectWorktree,
  remoteRemoveWorktree,
  remoteStat,
  resolveSessionRemote,
  resolveWorkspaceRemote,
} from './daemon.js'

const execFileAsync = promisify(execFile)

export const name = 'workspace-manager'
export const inject = ['workspaceRegistry', 'webServer', 'connection', 'storageDomain']

const GIT_TIMEOUT_MS = 4000
const GIT_CACHE_TTL_MS = 60_000
const MAX_GIT_CACHE = 128
const SCAN_CONCURRENCY = 4
const MAX_BODY_BYTES = 64 * 1024

function putGitCache(cache, cwd, entry) {
  cache.delete(cwd)
  cache.set(cwd, entry)
  while (cache.size > MAX_GIT_CACHE) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

async function mapPool(items, concurrency, fn) {
  const results = Array.from({ length: items.length })
  let next = 0
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++
      results[idx] = await fn(items[idx], idx)
    }
  })
  await Promise.all(workers)
  return results
}

export function isLinkedWorktreePaths(gitDir, commonDir, cwd) {
  if (!gitDir || !commonDir) return false
  return resolve(cwd, gitDir) !== resolve(cwd, commonDir)
}

async function runGit(cwd, args) {
  const { stdout } = await execFileAsync('git', ['--no-optional-locks', '-C', cwd, ...args], {
    timeout: GIT_TIMEOUT_MS,
    maxBuffer: 256 * 1024,
    windowsHide: true,
  })
  return stdout
}

async function inspect(ctx, workspace) {
  const remote = resolveWorkspaceRemote(ctx, workspace)
  if (remote) {
    const registry = getDaemonRegistry(ctx)
    const meta = getMachineMetadata(registry, remote.machineId)
    const row = {
      workspaceId: workspace.id,
      path: remote.path || workspaceMainPath(ctx, workspace),
      kind: remote.kind,
      ...meta,
    }
    if (!row.path) return { ...row, status: 'missing' }
    if (!registry) return { ...row, status: 'unavailable', code: 'DAEMON_REGISTRY_UNAVAILABLE' }
    if (meta.machineStatus === 'offline' || meta.machineStatus === 'revoked' || meta.machineStatus === 'archived') {
      return { ...row, status: 'unavailable', code: 'MACHINE_OFFLINE' }
    }
    try {
      const entry = await remoteStat(registry, remote.machineId, row.path)
      if (!entry.exists) return { ...row, status: 'missing' }
      return { ...row, status: entry.isDirectory ? 'directory' : 'not-directory' }
    } catch (error) {
      if (error?.code === 'ENOENT' || error?.code === 'NOT_FOUND') return { ...row, status: 'missing' }
      if (error?.code === 'ENOTDIR') return { ...row, status: 'not-directory' }
      return { ...row, status: 'unavailable', code: error?.code ?? 'DAEMON_ERROR' }
    }
  }
  const path = workspaceMainPath(ctx, workspace)
  const row = { workspaceId: workspace.id, path }
  if (!path) return { ...row, status: 'missing' }
  try {
    const entry = await stat(row.path)
    return { ...row, status: entry.isDirectory() ? 'directory' : 'not-directory' }
  } catch (error) {
    if (error.code === 'ENOENT') return { ...row, status: 'missing' }
    if (error.code === 'ENOTDIR') return { ...row, status: 'not-directory' }
    return { ...row, status: 'unavailable', code: error.code ?? 'UNKNOWN' }
  }
}

async function inspectWorktree(cwd, cache, remote = null) {
  const cacheKey = remote?.machineId ? `${remote.machineId}:${cwd}` : cwd
  const now = Date.now()
  const hit = cache.get(cacheKey)
  if (hit && now - hit.at < GIT_CACHE_TTL_MS) {
    putGitCache(cache, cacheKey, hit)
    return hit.value
  }
  if (remote?.machineId && remote.registry) {
    const value = await remoteInspectWorktree(remote.registry, remote.machineId, cwd)
    putGitCache(cache, cacheKey, { at: now, value })
    return value
  }
  try {
    const raw = await runGit(cwd, ['rev-parse', '--git-dir', '--git-common-dir', '--abbrev-ref', 'HEAD'])
    const lines = raw.trim().split(/\r?\n/)
    const [gitDir, commonDir, branch] = lines
    if (!isLinkedWorktreePaths(gitDir, commonDir, cwd)) {
      const value = { linked: false, clean: false, branch: '' }
      putGitCache(cache, cacheKey, { at: now, value })
      return value
    }
    const statusOut = await runGit(cwd, ['status', '--porcelain=v1'])
    const clean = statusOut.trim().length === 0
    const commonAbs = resolve(cwd, commonDir)
    const value = { linked: true, clean, branch: branch || '', mainRoot: dirname(commonAbs) }
    putGitCache(cache, cacheKey, { at: now, value })
    return value
  } catch {
    const value = { linked: false, clean: false, branch: '' }
    putGitCache(cache, cacheKey, { at: now, value })
    return value
  }
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function sendJson(res, status, payload, headers = {}) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(JSON.stringify(payload))
}

async function listSessions(ctx) {
  try {
    const list = await ctx.get?.('sessionController')?.list?.({}, AbortSignal.timeout(10_000))
    if (Array.isArray(list?.items) && list.items.every(s => isValidSessionId(s?.sessionId) && typeof s.running === 'boolean')) return list.items
  } catch {}
  return null
}

async function activeScope(ctx, sessions, currentSessionId) {
  if (!sessions || !isValidSessionId(currentSessionId)) return null
  const ids = new Set([currentSessionId])
  for (const s of sessions) if (s.running) ids.add(s.sessionId)
  try {
    const roots = await mapPool([...ids], SCAN_CONCURRENCY, async id => {
      const remote = resolveSessionRemote(ctx, id)
      const cwd = (await resolveSessionCwd(ctx, id)) || remote?.path || ''
      if (!cwd) return null
      if (remote?.machineId) return { machineId: remote.machineId, path: cwd }
      return { machineId: '', path: await realpath(cwd) }
    })
    return roots.every(Boolean) ? { ids, roots } : null
  } catch {
    return null
  }
}

async function worktreeInUse(ctx, ws, currentWorkspaceId, scope) {
  if (ws.id === currentWorkspaceId) return true
  if (!scope) return null
  const ids = ws.sessionIds ?? []
  if (ids.some(id => scope.ids.has(id))) return true
  try {
    const remote = resolveWorkspaceRemote(ctx, ws)
    const wsPath = remote?.path || workspaceMainPath(ctx, ws)
    if (!wsPath) return null
    if (remote?.machineId) {
      if (scope.roots.some(entry => entry.machineId === remote.machineId && isWithinDir(wsPath, entry.path))) return true
    } else {
      const root = await realpath(wsPath)
      if (scope.roots.some(entry => !entry.machineId && isWithinDir(root, entry.path))) return true
    }
    const jobs = ctx.get?.('jobs')
    if (jobs && ids.some(id => jobs.list(id).some(job => job.owner === id && job.status === 'running'))) return true
    return false
  } catch {
    return null
  }
}

async function collectIdleJobs(ctx, sessions, currentSessionId) {
  const jobs = ctx.get?.('jobs')
  if (!jobs || typeof jobs.list !== 'function') return []
  const sessionMap = new Map(sessions.map(s => [s.sessionId, s]))
  const runningIds = new Set(sessions.filter(s => s.running).map(s => s.sessionId))
  const seen = new Set()
  const idleJobs = []
  const collectFor = owner => {
    let rows = []
    try { rows = jobs.list(owner) } catch { return }
    for (const job of rows) {
      if (!job?.id || seen.has(job.id)) continue
      seen.add(job.id)
      if (job.status !== 'running') continue
      const jobOwner = job.owner ?? null
      if (jobOwner && (jobOwner === currentSessionId || runningIds.has(jobOwner))) continue
      const meta = jobOwner ? sessionMap.get(jobOwner) : null
      idleJobs.push({
        jobId: job.id,
        owner: jobOwner,
        kind: job.kind?.trim() || '',
        label: job.label?.trim() || '',
        sessionTitle: '',
        sessionAvailable: Boolean(meta?.agentAvailable),
        startedAt: job.startedAt ?? job.createdAt ?? 0,
      })
    }
  }
  collectFor(undefined)
  for (const s of sessions) {
    if (s.sessionId) collectFor(s.sessionId)
  }
  const ownerIds = [...new Set(idleJobs.map(job => job.owner).filter(Boolean))]
  if (ownerIds.length) {
    try {
      const snapshots = await ctx.get?.('sessionQuery')?.readTitleSnapshots?.(ownerIds, AbortSignal.timeout(10_000))
      const titles = new Map()
      for (const row of snapshots ?? []) {
        if (row.status === 'fulfilled') titles.set(row.sessionId, row.value.title?.title?.trim() || '')
      }
      for (const job of idleJobs) job.sessionTitle = titles.get(job.owner) || ''
    } catch {}
  }
  return idleJobs
}

export function apply(ctx) {
  const gitCache = new Map()
  ctx.effect(() => () => gitCache.clear(), 'workspace-manager: cache')
  const rejected = (res, peer) => {
    if (peer?.principal?.kind === 'owner') return false
    res.statusCode = peer === undefined ? 401 : 403
    res.end()
    return true
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/workspace-manager/check',
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      try {
        const checks = []
        for (const workspace of ctx.workspaceRegistry.list()) checks.push(await inspect(ctx, workspace))
        const daemonRegistry = getDaemonRegistry(ctx)
        sendJson(res, 200, {
          checks,
          ...(daemonRegistry ? { machines: listMachinesSnapshot(ctx) } : {}),
        })
      } catch (error) {
        sendJson(res, 503, { message: error.message ?? String(error) })
      }
    },
  }), 'workspace-manager: directory checks')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/workspace-manager/machines',
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      const daemonRegistry = getDaemonRegistry(ctx)
      sendJson(res, 200, {
        ok: true,
        available: Boolean(daemonRegistry),
        machines: listMachinesSnapshot(ctx),
      })
    },
  }), 'workspace-manager: daemon machines')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/workspace-manager/cleanup-scan',
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      try {
        const url = new URL(req.url ?? '/workspace-manager/cleanup-scan', 'http://localhost')
        const currentWorkspaceId = url.searchParams.get('currentWorkspaceId') || ''
        const currentSessionId = url.searchParams.get('currentSessionId') || ''
        const workspaces = ctx.workspaceRegistry.list()
        const sessions = await listSessions(ctx)
        const scope = await activeScope(ctx, sessions, currentSessionId)
        let worktreesUnverified = !scope
        const invalidWorkspaces = []
        const cleanWorktrees = []
        const inspected = await mapPool(workspaces, SCAN_CONCURRENCY, async ws => {
          const check = await inspect(ctx, ws)
          if (check.status === 'missing' || check.status === 'not-directory') {
            return { ws, check, wt: null }
          }
          if (check.status !== 'directory') return { ws, check, wt: null }
          const inUse = await worktreeInUse(ctx, ws, currentWorkspaceId, scope)
          if (inUse === null) worktreesUnverified = true
          if (inUse !== false) return { ws, check, wt: null }
          const remoteInfo = isRemoteMachineId(check.machineId)
            ? { machineId: check.machineId, registry: getDaemonRegistry(ctx) }
            : null
          return { ws, check, wt: await inspectWorktree(check.path, gitCache, remoteInfo) }
        })
        for (const { ws, check, wt } of inspected) {
          if (check.status === 'missing' || check.status === 'not-directory') {
            if (ws.id !== currentWorkspaceId) {
              invalidWorkspaces.push({
                workspaceId: ws.id,
                title: ws.title || check.path,
                path: check.path,
                status: check.status,
                sessionCount: Array.isArray(ws.sessionIds) ? ws.sessionIds.length : 0,
                ...(check.machineId ? {
                  machineId: check.machineId,
                  machineLabel: check.machineLabel,
                  machineStatus: check.machineStatus,
                } : {}),
              })
            }
            continue
          }
          if (wt?.linked && wt.clean) {
            cleanWorktrees.push({
              workspaceId: ws.id,
              title: ws.title || check.path,
              path: check.path,
              branch: wt.branch,
              sessionCount: Array.isArray(ws.sessionIds) ? ws.sessionIds.length : 0,
              ...(check.machineId ? {
                machineId: check.machineId,
                machineLabel: check.machineLabel,
                machineStatus: check.machineStatus,
              } : {}),
            })
          }
        }
        const idleJobs = sessions ? await collectIdleJobs(ctx, sessions, currentSessionId) : []
        const headerSessionId = typeof req.headers?.['x-dsh-session-id'] === 'string'
          ? req.headers['x-dsh-session-id']
          : (typeof req.headers?.['x-session-id'] === 'string' ? req.headers['x-session-id'] : '')
        const viewSessionId = (currentSessionId || url.searchParams.get('sessionId') || headerSessionId || '').trim()
        const inventory = {
          version: 1,
          scannedAt: Date.now(),
          ...(currentWorkspaceId ? { currentWorkspaceId } : {}),
          ...(viewSessionId ? { sessionId: viewSessionId } : {}),
          invalidWorkspaces,
          idleJobs,
          cleanWorktrees,
          worktreesUnverified,
        }
        const inventoryText = `${JSON.stringify(inventory, null, 2)}\n`
        const dshHome = getDshHomeDir()
        const roRoot = join(dshHome, 'ro')
        const hostInventoryPath = join(roRoot, 'workspaces', 'inventory.json')
        if (isWithinDir(roRoot, hostInventoryPath)) {
          void enqueueRoWrite(hostInventoryPath, () => writeRoAtomic(hostInventoryPath, inventoryText))
        }
        if (isValidSessionId(viewSessionId)) {
          const runRoot = join(dshHome, 'run')
          const sessionInventoryPath = join(runRoot, safeSegment(viewSessionId), 'view', 'workspaces', 'inventory.json')
          if (isWithinDir(runRoot, sessionInventoryPath)) {
            void enqueueRoWrite(sessionInventoryPath, () => writeRoAtomic(sessionInventoryPath, inventoryText))
          }
        }
        sendJson(res, 200, { invalidWorkspaces, idleJobs, cleanWorktrees, worktreesUnverified })
      } catch (error) {
        sendJson(res, 503, { message: error.message ?? String(error) })
      }
    },
  }), 'workspace-manager: cleanup scan')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/workspace-manager/cleanup-action',
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return sendJson(res, 415, { message: 'JSON only' })
      const raw = await readBody(req)
      if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
      let body = null
      try { body = JSON.parse(raw) } catch {}
      if (!body || typeof body !== 'object') return sendJson(res, 400, { message: 'Invalid JSON body' })

      if (body.action === 'stop-job') {
        const jobs = ctx.get?.('jobs')
        if (!jobs || typeof jobs.kill !== 'function') return sendJson(res, 503, { message: 'Jobs service unavailable' })
        if (typeof body.jobId !== 'string' || !body.jobId) return sendJson(res, 400, { message: 'Missing jobId' })
        try {
          if (body.owner) {
            const sessions = await listSessions(ctx)
            if (!sessions) return sendJson(res, 503, { message: 'Unable to verify active sessions; skipped for safety' })
            if (body.owner === body.currentSessionId || sessions.some(s => s.sessionId === body.owner && s.running)) {
              return sendJson(res, 409, { message: 'Job belongs to an active session' })
            }
          }
          const outcome = jobs.kill(body.jobId, body.owner || undefined, 'cleaned up by user')
          return sendJson(res, 200, { ok: true, outcome })
        } catch (error) {
          return sendJson(res, 400, { message: error?.message ?? String(error) })
        }
      }

      if (body.action === 'remove-worktree') {
        const targetWorkspaceId = typeof body.workspaceId === 'string' ? body.workspaceId : ''
        const rawTargetPath = typeof body.path === 'string' ? body.path : ''
        const listed = targetWorkspaceId
          ? ctx.workspaceRegistry.list().find(ws => ws.id === targetWorkspaceId && (!rawTargetPath || workspaceMainPath(ctx, ws) === rawTargetPath))
          : ctx.workspaceRegistry.list().find(ws => workspaceMainPath(ctx, ws) === rawTargetPath)
        if (!listed) return sendJson(res, 404, { message: 'Workspace not found' })
        const targetPath = workspaceMainPath(ctx, listed)
        if (!targetPath) return sendJson(res, 404, { message: 'Workspace directory not found' })
        if (!isValidSessionId(body.currentSessionId) || typeof body.currentWorkspaceId !== 'string') {
          return sendJson(res, 409, { message: 'Cannot verify the current session and workspace; skipped for safety' })
        }
        if (listed.id === body.currentWorkspaceId) return sendJson(res, 409, { message: 'Cannot remove the active workspace' })
        const remote = resolveWorkspaceRemote(ctx, listed)
        const daemonRegistry = remote ? getDaemonRegistry(ctx) : null
        if (remote && !daemonRegistry) {
          return sendJson(res, 503, { message: 'Daemon registry unavailable for remote worktree removal' })
        }
        const cacheKey = remote ? `${remote.machineId}:${targetPath}` : targetPath
        gitCache.delete(cacheKey)
        const wt = await inspectWorktree(targetPath, gitCache, remote ? { machineId: remote.machineId, registry: daemonRegistry } : null)
        if (!wt.linked) return sendJson(res, 400, { message: 'Directory is not a linked Git worktree' })
        if (!wt.clean) return sendJson(res, 409, { message: 'Worktree has uncommitted changes; skipped for safety' })
        try {
          const scope = await activeScope(ctx, await listSessions(ctx), body.currentSessionId)
          const current = ctx.workspaceRegistry.list().find(ws => ws.id === listed.id && workspaceMainPath(ctx, ws) === targetPath)
          if (!current) return sendJson(res, 409, { message: 'Workspace changed; scan again' })
          const inUse = await worktreeInUse(ctx, current, body.currentWorkspaceId, scope)
          if (inUse === null) return sendJson(res, 503, { message: 'Unable to verify active sessions; skipped for safety' })
          if (inUse) return sendJson(res, 409, { message: 'Worktree is in use by a session or background job' })
          if (remote) {
            await remoteRemoveWorktree(daemonRegistry, remote.machineId, wt.mainRoot, targetPath)
          } else {
            await runGit(wt.mainRoot, ['worktree', 'remove', targetPath])
          }
          gitCache.delete(cacheKey)
          return sendJson(res, 200, { ok: true })
        } catch (error) {
          return sendJson(res, 500, { message: error?.message ?? String(error) })
        }
      }

      return sendJson(res, 400, { message: 'Unsupported cleanup action' })
    },
  }), 'workspace-manager: cleanup action')

  registerMultiProjectFeature(ctx, { rejected, readBody, sendJson, mapPool })
}
