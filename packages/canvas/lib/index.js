import { randomUUID } from 'node:crypto'
import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { compileArtifact, formatDiagnosticsSummary, getSdkDeclarations } from './compiler.js'
import {
  attachDshFsHostRuntime,
  assertRealpathWithin,
  canonicalizeNearest,
  getDshHomeDir,
  isProtectedReadOnlyPath,
  isWithinDir,
  sha256,
} from './dsh-fs.js'
import {
  createDataDirectoryWatcher,
  getBotsRootDir,
  globCanvasData,
  isWithinOrEqual,
  parseDataUri,
  patchCanvasDataFile,
  previewPatchCanvasDataFile,
  readCanvasDataFile,
  readGitHostData,
  staticPrefixOfGlob,
} from './data.js'
import { canvasMetaKey, createCanvasMetaWriter, relativeCanvasPath, resolveCanvasMetaPaths, resolveGlobalCanvasSchemaPath } from './meta.js'
import {
  buildSystemPromptSection,
  CANVAS_TEMPLATES,
  HTML_PROTOTYPE_TEMPLATE,
  SKILL_CONTENT,
  SKILL_DESCRIPTION,
  SKILL_NAME,
  SKILL_WHEN_TO_USE,
  STARTER_TEMPLATE,
  SVG_STARTER_TEMPLATE,
} from './skill.js'
import { appendRevision, DOMAIN_SPEC, MAX_STATE_JSON_BYTES, MAX_STATE_KEYS, storageKeyOf } from './store.js'
import {
  canvasFileExists,
  computeLineDiff,
  createWorkspaceWatcher,
  deleteCanvasFile,
  discoverCanvasFiles,
  getArtifactKind,
  inferKindFromPath,
  isCanvasFileName,
  readCanvasFile,
  renameCanvasFile,
  resolveCanvasPath,
  stripCanvasExtension,
  uniqueCanvasPath,
  writeCanvasFile,
} from './workspace.js'

export const name = 'canvas'
export const inject = ['storageDomain', 'webServer', 'connection', 'systemPrompt']

export const STATE_PATH = '/canvas/state'
export const OP_PATH = '/canvas/op'
export const EVENTS_PATH = '/canvas/events'
export const PROVIDER_NAME = 'dsh-canvas'

const MAX_BODY_BYTES = 512 * 1024
const HEARTBEAT_MS = 25_000
const CONTEXT_SUMMARY_MAX_CHARS = 120
const MAX_CONTEXT_STATE_CHARS = 1600
const CANVAS_SOURCE_KIND = 'canvas'
const MAX_SESSIONS = 200
const MAX_STATES = 200
const MAX_REVISIONS = 120
const MAX_DIFF_CACHE = 128
const MAX_BATCH_ITEMS = 50
const MAX_WORKSPACE_MOUNTS = 32

function defaultSourceForKind(kind) {
  if (kind === 'html') return HTML_PROTOTYPE_TEMPLATE
  if (kind === 'svg') return SVG_STARTER_TEMPLATE
  return STARTER_TEMPLATE
}

async function asOpError(fn) {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof OpError) throw error
    throw new OpError(error?.message ?? String(error))
  }
}

async function deleteTableKeys(table, keys) {
  if (keys.length === 0) return
  if (typeof table.deleteMany === 'function') {
    await table.deleteMany(keys)
    return
  }
  for (const key of keys) await table.delete(key)
}

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const child of Object.values(value)) deepFreeze(child)
  return value
}

function boundSummary(summary) {
  const clean = String(summary ?? '').replace(/\s+/gu, ' ').trim()
  return clean.length <= CONTEXT_SUMMARY_MAX_CHARS
    ? clean
    : `${clean.slice(0, CONTEXT_SUMMARY_MAX_CHARS - 1)}…`
}

function compactStatePreview(values) {
  if (!values || typeof values !== 'object') return ''
  const keys = Object.keys(values)
  if (keys.length === 0) return ''
  const raw = JSON.stringify(values)
  if (!raw || raw === '{}') return ''
  return raw.length <= MAX_CONTEXT_STATE_CHARS
    ? raw
    : `${raw.slice(0, MAX_CONTEXT_STATE_CHARS)}… (${raw.length} chars)`
}

function relativeDisplayPath(cwd, fullPath) {
  if (!fullPath) return ''
  if (!cwd) return fullPath
  const rel = relative(cwd, fullPath)
  return rel && !rel.startsWith('..') && !isAbsolute(rel) ? rel : fullPath
}

export class OpError extends Error {
  constructor(message, status = 400, code, conflicts) {
    super(message)
    this.name = 'OpError'
    this.status = status
    this.code = code
    this.conflicts = conflicts
  }
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  })
  res.end(body)
}

async function readBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
    total += buf.length
    if (total > MAX_BODY_BYTES) return null
    chunks.push(buf)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function isInternalDshHostDir(targetPath, dshHome = getDshHomeDir()) {
  return isWithinDir(join(dshHome, 'fs'), targetPath)
    || isWithinDir(join(dshHome, 'ro'), targetPath)
    || isWithinDir(join(dshHome, 'run'), targetPath)
}

function isSessionId(v) {
  return typeof v === 'string' && v.length > 0 && v.length <= 200
}

async function openDomain(ctx) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(DOMAIN_SPEC, { maxCachedRecords: 64 })
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(done => setTimeout(done, 250))
    }
  }
}

export function apply(ctx) {
  let closed = false
  let tail = Promise.resolve()
  const undoBatches = new Map()
  function forgetBatch(token) {
    clearTimeout(undoBatches.get(token)?.timer)
    undoBatches.delete(token)
  }
  function enqueue(fn) {
    const task = tail.then(fn)
    tail = task.catch(() => {})
    return task
  }
  let dataTick = 0
  let cursor = Date.now()

  const bus = attachDshFsHostRuntime(ctx)
  const metaWriter = createCanvasMetaWriter()
  void metaWriter.ensureGlobalSchema().catch(() => {})

  const sessionMap = new Map()
  const stateMap = new Map()
  const revisionMap = new Map()
  const compileCache = new Map()
  const diffCache = new Map()
  const watchers = new Map()
  const streams = new Set()
  const agentHandles = new Map()
  const watchedDataDirs = new Set()
  const workspaceMounts = new Map()
  const workspaceMountPromises = new Map()
  const diskSyncState = new Map()

  const ready = openDomain(ctx).then(domain => {
    for (const [key, entry] of domain.table('sessions').entries()) sessionMap.set(entry?.sessionId || key, entry)
    for (const [key, entry] of domain.table('states').entries()) stateMap.set(entry?.path || key, entry)
    for (const [key, entry] of domain.table('revisions').entries()) revisionMap.set(entry?.path || key, entry)
    for (const entry of sessionMap.values()) {
      if (typeof entry?.cwd === 'string' && isAbsolute(entry.cwd)) {
        void ensureWorkspaceMount(entry.cwd)
        if (entry.enabled) void metaWriter.ensureWorkspaceMetaBase(entry.cwd).catch(() => {})
      }
    }
    return domain
  })
  ready.catch(error => ctx.logger?.warn?.(`canvas: cannot open storage: ${error?.message ?? error}`))

  function allocateMountId(canonicalCwd) {
    let hasPrimary = false
    for (const entry of workspaceMounts.values()) {
      if (entry.id === 'canvases') {
        hasPrimary = true
        break
      }
    }
    return hasPrimary ? `canvases-${sha256(canonicalCwd).slice(0, 8)}` : 'canvases'
  }

  function findMountForCwd(cwd) {
    if (typeof cwd !== 'string' || !cwd.trim()) return null
    const resolved = resolve(cwd)
    const direct = workspaceMounts.get(resolved)
    if (direct) return direct
    for (const entry of workspaceMounts.values()) {
      if (entry.cwd === resolved || entry.canonicalCwd === resolved) return entry
    }
    return null
  }

  function emitBusChange(cwd, rev, relPath = '') {
    const mountId = findMountForCwd(cwd)?.id ?? 'canvases'
    bus.emitChange({
      mount: mountId,
      rev: rev ?? Date.now(),
      ...(relPath ? { path: relPath } : {}),
    })
  }

  async function handleCanvasCommitWrite(mountEntry, input) {
    if (closed) return undefined
    const target = input?.canonicalPath || input?.path
    if (typeof target !== 'string' || !target || !isCanvasFileName(target)) return undefined
    await ready
    if (closed) return undefined
    const canonicalTarget = await canonicalizeNearest(target)
    if (!isWithinDir(mountEntry.canonicalCwd, canonicalTarget)) return undefined
    let workspaceCwd = mountEntry.cwd
    if (typeof input?.cwd === 'string' && input.cwd.trim() && isAbsolute(input.cwd)) {
      try {
        const inputCanonical = await canonicalizeNearest(input.cwd)
        if (inputCanonical === mountEntry.canonicalCwd) workspaceCwd = resolve(input.cwd)
      } catch {}
    }
    const rel = relative(mountEntry.canonicalCwd, canonicalTarget)
    if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return undefined
    const resolvedFilePath = resolve(workspaceCwd, rel)
    clearCompileCache(resolvedFilePath)
    const record = await buildCanvasRecord(workspaceCwd, resolvedFilePath, { reason: 'File edit', reasonCode: 'file' })
    if (isSessionId(input?.sessionId) && isEnabled(input.sessionId)) {
      await saveSessionEntry(input.sessionId, { cwd: workspaceCwd, activePath: record.path })
    }
    broadcastForCwd(workspaceCwd)
    bus.emitChange({ mount: mountEntry.id, rev: record.revision, path: record.relativePath })
    const metaPaths = resolveCanvasMetaPaths(workspaceCwd, record.relativePath)
    return {
      ok: record.ok,
      path: record.path,
      relativePath: record.relativePath,
      key: metaPaths.key,
      revision: record.revision,
      errorCount: record.errorCount,
      diagnosticsPath: metaPaths.diagnosticsPath,
      receipt: {
        ok: record.ok,
        revision: record.revision,
        errorCount: record.errorCount,
        metaKey: metaPaths.key,
        diagnosticsPath: metaPaths.diagnosticsPath,
      },
    }
  }

  function registerWorkspaceMountEntry(resolvedCwd, canonicalCwd) {
    const existing = workspaceMounts.get(canonicalCwd)
    if (existing) {
      existing.cwd = resolvedCwd
      return existing
    }
    if (workspaceMounts.size >= MAX_WORKSPACE_MOUNTS) {
      const oldestKey = workspaceMounts.keys().next().value
      if (oldestKey !== undefined) {
        const oldest = workspaceMounts.get(oldestKey)
        workspaceMounts.delete(oldestKey)
        try { oldest?.dispose?.() } catch {}
      }
    }
    const id = allocateMountId(canonicalCwd)
    const schemaFile = resolveGlobalCanvasSchemaPath()
    const entry = {
      id,
      cwd: resolvedCwd,
      canonicalCwd,
      dispose: null,
    }
    entry.dispose = bus.registerMount({
      id,
      plugin: PROVIDER_NAME,
      scope: 'workspace-rw',
      root: canonicalCwd,
      mode: 'rw',
      schemaFile,
      summary: 'Canvas artifacts only (*.canvas.{tsx,html,svg}; default under .dsh/canvases/, metadata under .dsh/canvases/.meta/; regular workspace files do not use this schema)',
      async validateWrite(input) {
        const target = input?.canonicalPath || input?.path
        if (typeof target !== 'string' || !target) return { ok: true }
        if (isProtectedReadOnlyPath(target)) {
          return {
            ok: false,
            error: {
              code: 'read_only_path',
              path: target,
              hint: 'Canvas metadata and _SCHEMA.md are read-only host projections.',
            },
          }
        }
        if (!isCanvasFileName(target)) return { ok: true }
        try {
          await assertRealpathWithin(canonicalCwd, target)
        } catch {
          return {
            ok: false,
            error: {
              code: 'invalid_path',
              path: target,
              hint: 'Canvas path must stay within the session workspace directory.',
            },
          }
        }
        return { ok: true }
      },
      async commitWrite(input) {
        const target = input?.canonicalPath || input?.path
        if (typeof target !== 'string' || !target || !isCanvasFileName(target)) return undefined
        return handleCanvasCommitWrite(entry, input)
      },
    })
    workspaceMounts.set(canonicalCwd, entry)
    return entry
  }

  function ensureWorkspaceMount(cwd) {
    if (closed || typeof cwd !== 'string' || !cwd.trim() || !isAbsolute(cwd)) return Promise.resolve(null)
    const resolvedCwd = resolve(cwd)
    const rawDshHome = getDshHomeDir()
    if (isInternalDshHostDir(resolvedCwd, rawDshHome)) return Promise.resolve(null)
    const pending = workspaceMountPromises.get(resolvedCwd)
    if (pending) return pending
    const existingByCwd = findMountForCwd(resolvedCwd)
    const provisional = existingByCwd ? null : registerWorkspaceMountEntry(resolvedCwd, resolvedCwd)
    const task = (async () => {
      const canonicalCwd = await canonicalizeNearest(resolvedCwd)
      const canonicalDshHome = await canonicalizeNearest(rawDshHome).catch(() => rawDshHome)
      if (closed || isInternalDshHostDir(canonicalCwd, rawDshHome) || isInternalDshHostDir(canonicalCwd, canonicalDshHome)) {
        if (provisional && workspaceMounts.get(resolvedCwd) === provisional) {
          workspaceMounts.delete(resolvedCwd)
          try { provisional.dispose?.() } catch {}
        }
        return null
      }
      if (canonicalCwd === resolvedCwd) {
        return workspaceMounts.get(canonicalCwd) ?? registerWorkspaceMountEntry(resolvedCwd, canonicalCwd)
      }
      if (provisional && workspaceMounts.get(resolvedCwd) === provisional) {
        workspaceMounts.delete(resolvedCwd)
        try { provisional.dispose?.() } catch {}
      }
      return registerWorkspaceMountEntry(resolvedCwd, canonicalCwd)
    })()
    workspaceMountPromises.set(resolvedCwd, task)
    task.finally(() => {
      if (workspaceMountPromises.get(resolvedCwd) === task) workspaceMountPromises.delete(resolvedCwd)
    }).catch(() => {})
    return task
  }

  const defaultWorkingDir = ctx.get?.('workingDirectory')?.defaultDirectory
  if (typeof defaultWorkingDir === 'string' && isAbsolute(defaultWorkingDir)) {
    void ensureWorkspaceMount(defaultWorkingDir)
  }

  if (typeof ctx.on === 'function') {
    ctx.on('session/created', session => {
      if (!session) return
      const wd = ctx.get?.('workingDirectory')
      const cwd = (typeof wd?.get === 'function' ? wd.get(session) : '') || session.header?.cwd || ''
      if (cwd && isAbsolute(cwd)) void ensureWorkspaceMount(cwd)
    })
  }

  const dataWatcher = createDataDirectoryWatcher(() => {
    dataTick += 1
    broadcastDataTick()
  })

  const agentCwd = agent => (agent?.session ? ctx.get('workingDirectory')?.get(agent.session) : undefined) ?? agent?.session?.header?.cwd ?? ''

  const resolveSessionCwd = (sessionId, fallbackCwd = '') => {
    for (const agent of agentHandles.keys()) {
      if (agent.session?.id === sessionId) {
        const live = agentCwd(agent)
        if (live) return live
      }
    }
    if (typeof fallbackCwd === 'string' && fallbackCwd.trim()) return fallbackCwd.trim()
    return sessionMap.get(sessionId)?.cwd ?? ''
  }

  const isEnabled = sessionId => Boolean(sessionMap.get(sessionId)?.enabled)

  function broadcast(event, payload, matches) {
    if (closed) return
    const message = `event: ${event}\ndata: ${JSON.stringify({ ...payload, cursor: ++cursor })}\n\n`
    for (const stream of streams) {
      if (stream.res.destroyed || stream.res.writableEnded) {
        streams.delete(stream)
        continue
      }
      if (!matches || matches(stream)) {
        try { stream.res.write(message) } catch { streams.delete(stream) }
      }
    }
  }

  function broadcastDataTick() {
    broadcast('data', { dataTick })
  }

  function registerWatchedDir(dir) {
    if (!dir || closed) return
    watchedDataDirs.add(dir)
    dataWatcher.sync([...watchedDataDirs])
  }

  function pruneIdleWatchers() {
    if (streams.size === 0 && watchedDataDirs.size > 0) {
      watchedDataDirs.clear()
      dataWatcher.sync([])
    }
    const activeCwds = new Set()
    for (const stream of streams) {
      const c = resolveSessionCwd(stream.sessionId, stream.cwd)
      if (c) activeCwds.add(c)
    }
    for (const agent of agentHandles.keys()) {
      const sid = agent.session?.id
      if (!isSessionId(sid) || !isEnabled(sid)) continue
      const c = agentCwd(agent) || resolveSessionCwd(sid)
      if (c) activeCwds.add(c)
    }
    for (const [cwd, entry] of watchers) {
      if (!activeCwds.has(cwd)) {
        entry.watcher.close()
        watchers.delete(cwd)
      }
    }
  }

  async function pruneMapTable(map, table, maxEntries) {
    if (map.size <= maxEntries) return
    const sorted = [...map.entries()].toSorted((a, b) => (a[1]?.updatedAt ?? 0) - (b[1]?.updatedAt ?? 0))
    const excess = sorted.slice(0, map.size - maxEntries)
    const keys = []
    for (const [k] of excess) {
      map.delete(k)
      keys.push(storageKeyOf(k))
    }
    await deleteTableKeys(table, keys)
  }

  async function saveSessionEntry(sessionId, patch) {
    const domain = await ready
    const prev = sessionMap.get(sessionId) ?? { enabled: false, cwd: '', activePath: '', updatedAt: 0 }
    const next = {
      sessionId,
      enabled: patch.enabled !== undefined ? Boolean(patch.enabled) : prev.enabled,
      cwd: patch.cwd !== undefined ? patch.cwd : prev.cwd,
      activePath: patch.activePath !== undefined ? patch.activePath : prev.activePath,
      updatedAt: Date.now(),
    }
    await domain.table('sessions').put(storageKeyOf(sessionId), next)
    sessionMap.set(sessionId, next)
    await pruneMapTable(sessionMap, domain.table('sessions'), MAX_SESSIONS)
    return next
  }

  async function saveStateEntry(filePath, values, cwd = '') {
    const domain = await ready
    const keys = Object.keys(values)
    if (keys.length > MAX_STATE_KEYS) throw new OpError(`Canvas state exceeds ${MAX_STATE_KEYS} keys`)
    if (Buffer.byteLength(JSON.stringify(values), 'utf8') > MAX_STATE_JSON_BYTES) {
      throw new OpError(`Canvas state exceeds ${MAX_STATE_JSON_BYTES} bytes`)
    }
    const next = { path: filePath, values, updatedAt: Math.max(Date.now(), (stateMap.get(filePath)?.updatedAt ?? 0) + 1) }
    await domain.table('states').put(storageKeyOf(filePath), next)
    stateMap.set(filePath, next)
    await pruneMapTable(stateMap, domain.table('states'), MAX_STATES)
    if (cwd && !closed) {
      await ensureWorkspaceMount(cwd)
      const rel = relativeCanvasPath(cwd, filePath)
      if (rel) {
        await metaWriter.syncCanvasState(cwd, {
          relativePath: rel,
          path: next.path,
          values: next.values,
          updatedAt: next.updatedAt,
        })
        emitBusChange(cwd, next.updatedAt, rel)
      }
    }
    return next
  }

  function revisionReason(summary, reason, reasonCode) {
    return typeof summary === 'string' && summary.trim() ? { reason: summary } : { reason, reasonCode }
  }

  async function recordRevision(filePath, source, reason, errorCount) {
    const domain = await ready
    const existing = revisionMap.get(filePath)
    const { changed, entry } = appendRevision(existing, { source, ...reason, errorCount })
    if (changed) {
      const stored = { ...entry, path: filePath, updatedAt: Date.now() }
      await domain.table('revisions').put(storageKeyOf(filePath), stored)
      revisionMap.set(filePath, stored)
      await pruneMapTable(revisionMap, domain.table('revisions'), MAX_REVISIONS)
      return stored
    }
    return entry
  }

  const MAX_COMPILE_CACHE = 64

  function compileCached(filePath, source, kind, slot = kind) {
    const cacheKey = `${filePath}::${slot}`
    const cached = compileCache.get(cacheKey)
    if (cached && cached.source === source) {
      compileCache.delete(cacheKey)
      compileCache.set(cacheKey, cached)
      return cached
    }
    const result = compileArtifact(source, kind)
    const entry = { source, result, compiledAt: Date.now() }
    compileCache.delete(cacheKey)
    compileCache.set(cacheKey, entry)
    if (compileCache.size > MAX_COMPILE_CACHE) {
      const oldest = compileCache.keys().next().value
      if (oldest !== undefined) compileCache.delete(oldest)
    }
    return entry
  }

  function clearCompileCache(filePath) {
    for (const key of compileCache.keys()) {
      if (key.startsWith(`${filePath}::`)) compileCache.delete(key)
    }
  }

  function cachedRevisionSummaries(filePath, entries) {
    const first = entries[0]?.revision ?? 0
    const last = entries[entries.length - 1]
    const cacheKey = `${filePath}::${first}::${last?.revision ?? 0}::${last?.time ?? 0}::${entries.length}`
    const cached = diffCache.get(cacheKey)
    if (cached) {
      diffCache.delete(cacheKey)
      diffCache.set(cacheKey, cached)
      return cached
    }
    const revisions = entries.map((entry, idx) => ({
      revision: entry.revision,
      time: entry.time,
      reason: entry.reason,
      reasonCode: entry.reasonCode,
      reasonValue: entry.reasonValue,
      errorCount: entry.errorCount,
      diff: computeLineDiff(idx > 0 ? entries[idx - 1].source : '', entry.source),
    }))
    diffCache.set(cacheKey, revisions)
    if (diffCache.size > MAX_DIFF_CACHE) {
      const oldest = diffCache.keys().next().value
      if (oldest !== undefined) diffCache.delete(oldest)
    }
    return revisions
  }

  function clearDiffCache(filePath) {
    const prefix = `${filePath}::`
    for (const key of diffCache.keys()) {
      if (key.startsWith(prefix)) diffCache.delete(key)
    }
  }

  async function buildCanvasRecord(cwd, filePath, reason, detail = false) {
    await ensureWorkspaceMount(cwd)
    const file = await readCanvasFile(cwd, filePath)
    const kind = file.kind ?? getArtifactKind(file.path)
    const { result: compiled, compiledAt } = compileCached(file.path, file.source, kind)
    const errorCount = compiled.diagnostics.filter(d => d.severity === 'error').length
    const revEntry = await recordRevision(file.path, file.source, reason ?? { reason: 'Disk sync', reasonCode: 'disk' }, errorCount)
    const stateEntry = stateMap.get(file.path)
    const state = stateEntry?.values ?? {}
    const stateVersion = stateEntry?.updatedAt ?? 0
    const revisions = cachedRevisionSummaries(file.path, revEntry.entries)
    const revision = revEntry.entries.at(-1)?.revision ?? 1
    let preview = compiled.compiled
    let previewRevision = revision
    if (detail && !compiled.ok) {
      const lastGood = revEntry.entries.findLast(r => r.revision < revision && r.errorCount === 0)
      if (lastGood) {
        preview = compileCached(file.path, lastGood.source, kind, kind + ':preview').result.compiled
        previewRevision = lastGood.revision
      }
    }
    if (!closed) {
      await metaWriter.syncCanvasRecord(cwd, {
        relativePath: file.relativePath,
        diagnostics: {
          ok: compiled.ok,
          kind,
          errorCount,
          diagnostics: compiled.diagnostics,
          summary: formatDiagnosticsSummary(compiled.diagnostics),
          compiledAt,
        },
        state: {
          path: file.path,
          values: state,
          updatedAt: stateVersion,
        },
        revisions: revEntry.entries,
      })
    }
    return {
      path: file.path,
      relativePath: file.relativePath,
      name: file.name,
      kind,
      title: file.title,
      digest: sha256(file.source),
      ...(detail ? { source: file.source, compiled: preview, previewRevision } : {}),
      ok: compiled.ok,
      diagnostics: compiled.diagnostics,
      errorCount,
      mtimeMs: file.mtimeMs,
      size: file.size,
      state,
      stateVersion,
      revision,
      revisions: detail ? revisions : revisions.map(({ diff, ...r }) => ({ ...r, diff: { added: diff.added, removed: diff.removed } })),
    }
  }

  async function syncWorkspaceFromDisk(cwd) {
    if (!cwd || closed) return
    const key = resolve(cwd)
    const state = diskSyncState.get(key)
    if (state?.running) {
      state.dirty = true
      return
    }
    const nextState = { running: true, dirty: false }
    diskSyncState.set(key, nextState)
    try {
      do {
        nextState.dirty = false
        await ready
        if (closed) return
        const files = await discoverCanvasFiles(cwd)
        if (closed) return
        if (files.length > 0) await metaWriter.ensureWorkspaceMetaBase(cwd)
        for (const filePath of files) {
          if (closed) return
          try {
            await buildCanvasRecord(cwd, filePath)
          } catch {}
        }
        if (closed) return
        await metaWriter.pruneMissingIndexEntries(cwd, rel => canvasFileExists(cwd, resolve(cwd, rel)))
        watchers.get(cwd)?.watcher.sync(files)
        broadcastForCwd(cwd)
        emitBusChange(cwd, cursor)
        if (closed) break
      } while (nextState.dirty)
    } finally {
      diskSyncState.delete(key)
    }
  }

  function ensureWatcher(cwd, files) {
    if (!cwd || closed) return
    let entry = watchers.get(cwd)
    if (!entry) {
      entry = {
        watcher: createWorkspaceWatcher(cwd, () => {
          void syncWorkspaceFromDisk(cwd)
        }),
      }
      watchers.set(cwd, entry)
    }
    entry.watcher.sync(files)
  }

  async function snapshotForSession(sessionId, fallbackCwd = '') {
    await ready
    const snapshotCursor = cursor
    const entry = sessionMap.get(sessionId) ?? { enabled: false, cwd: '', activePath: '', updatedAt: 0 }
    const cwd = resolveSessionCwd(sessionId, fallbackCwd)
    if (cwd) await ensureWorkspaceMount(cwd)
    const files = cwd ? await discoverCanvasFiles(cwd) : []
    if (cwd && (entry.enabled || files.length > 0)) {
      await metaWriter.ensureWorkspaceMetaBase(cwd)
      ensureWatcher(cwd, files)
    }

    const canvases = []
    for (const filePath of files) {
      try {
        canvases.push(await buildCanvasRecord(cwd, filePath))
      } catch {}
    }
    if (cwd && (entry.enabled || files.length > 0) && !closed) {
      await metaWriter.pruneMissingIndexEntries(cwd, rel => canvasFileExists(cwd, resolve(cwd, rel)))
    }
    canvases.sort((a, b) => (b.mtimeMs ?? 0) - (a.mtimeMs ?? 0) || a.relativePath.localeCompare(b.relativePath))

    const activePath = canvases.some(c => c.path === entry.activePath)
      ? entry.activePath
      : canvases[0]?.path ?? ''

    return {
      sessionId,
      enabled: entry.enabled,
      cwd,
      activePath,
      canvases,
      dataTick,
      cursor: snapshotCursor,
    }
  }

  function broadcastSession(sessionId) {
    broadcast('invalidate', {}, stream => stream.sessionId === sessionId)
  }

  function broadcastForCwd(cwd) {
    broadcast('invalidate', {}, stream => resolveSessionCwd(stream.sessionId, stream.cwd) === cwd)
  }

  async function retargetSessions(fromPath, toPath) {
    const matched = []
    for (const [sid, entry] of sessionMap) {
      if (entry?.activePath === fromPath) matched.push(sid)
    }
    for (const sid of matched) await saveSessionEntry(sid, { activePath: toPath })
  }

  async function migrateEntry(table, map, fromPath, toPath) {
    const entry = map.get(fromPath)
    if (!entry) return
    const next = { ...entry, path: toPath }
    await table.put(storageKeyOf(toPath), next)
    await table.delete(storageKeyOf(fromPath))
    map.set(toPath, next)
    map.delete(fromPath)
  }

  async function queryHostSource(source, params, cwd, sessionFilter) {
    if (source === 'git') {
      const targetCwd = typeof params?.cwd === 'string' && isAbsolute(params.cwd) ? params.cwd : cwd
      return { ok: true, data: await readGitHostData(targetCwd), error: '' }
    }
    if (source === 'schedules') {
      const sched = ctx.get('schedule')
      if (!sched) return { ok: true, data: [], error: '' }
      try {
        const list = typeof sched.catalog === 'function'
          ? await sched.catalog()
          : (await sched.list?.({ limit: 100, offset: 0 }))?.items ?? []
        const activeFilter = params?.active
        const items = list
          .filter(item => activeFilter === undefined || (item.status === 'active') === Boolean(activeFilter))
          .map(item => ({
            id: String(item.id ?? ''),
            title: String(item.title ?? ''),
            status: String(item.status ?? ''),
            scheduledAt: String(item.scheduledAt ?? ''),
            scheduledAtLocal: String(item.scheduledAtLocal ?? ''),
            targetKind: String(item.target?.kind ?? ''),
            targetSessionId: String(item.target?.sessionId ?? ''),
          }))
        return { ok: true, data: items, error: '' }
      } catch (error) {
        return { ok: false, data: [], error: error?.message ?? String(error) }
      }
    }
    if (source === 'sessions') {
      const ctrl = ctx.get('sessionController')
      if (!ctrl?.list) {
        const items = [...agentHandles.keys()].map(agent => ({
          id: String(agent.session?.id ?? ''),
          title: String(agent.session?.header?.title ?? agent.session?.id ?? ''),
          cwd: agentCwd(agent),
          status: String(agent.status ?? 'idle'),
          updatedAt: Date.now(),
        }))
        return { ok: true, data: items, error: '' }
      }
      try {
        const res = await ctrl.list({}, AbortSignal.timeout(10_000))
        const rawItems = Array.isArray(res?.items) ? res.items : []
        const filterCwd = typeof params?.cwd === 'string' && params.cwd.trim() ? resolve(params.cwd.trim()) : ''
        const items = rawItems
          .filter(s => !sessionFilter || (s.id ?? s.sessionId) === sessionFilter)
          .filter(s => !filterCwd || (typeof s.cwd === 'string' && resolve(s.cwd) === filterCwd))
          .slice(0, 60)
          .map(s => ({
            id: String(s.id ?? s.sessionId ?? ''),
            title: String(s.title ?? s.name ?? s.id ?? ''),
            cwd: String(s.cwd ?? ''),
            status: String(s.status ?? 'idle'),
            updatedAt: Number(s.updatedAt ?? s.lastActiveAt ?? 0),
          }))
        return { ok: true, data: items, error: '' }
      } catch (error) {
        return { ok: false, data: [], error: error?.message ?? String(error) }
      }
    }
    return { ok: false, data: null, error: `Unknown host data source "${String(source)}".` }
  }

  async function queryDataSubscriptions(subscriptions, cwd) {
    const filesOut = {}
    const globsOut = {}
    const hostOut = {}

    const fileSpecs = subscriptions?.files && typeof subscriptions.files === 'object' ? subscriptions.files : {}
    for (const [key, spec] of Object.entries(fileSpecs)) {
      if (!spec || typeof spec.uri !== 'string') continue
      const res = await readCanvasDataFile(spec.uri, { cwd, parse: spec.parse ?? 'auto' })
      filesOut[key] = res
      try {
        const parsed = parseDataUri(spec.uri, cwd)
        registerWatchedDir(parsed.scheme === 'bots' ? getBotsRootDir() : dirname(parsed.full))
      } catch {}
    }

    const globSpecs = subscriptions?.globs && typeof subscriptions.globs === 'object' ? subscriptions.globs : {}
    for (const [key, spec] of Object.entries(globSpecs)) {
      if (!spec || typeof spec.pattern !== 'string') continue
      const res = await globCanvasData(spec.pattern, { cwd, parse: spec.parse ?? 'auto', limit: spec.limit })
      globsOut[key] = res
      if (spec.pattern.startsWith('bots://')) {
        registerWatchedDir(getBotsRootDir())
      } else if (spec.pattern.startsWith('workspace://') && cwd) {
        const root = resolve(cwd)
        const relPattern = spec.pattern.slice('workspace://'.length).replace(/^\/+/, '')
        const prefix = staticPrefixOfGlob(relPattern)
        const narrowed = prefix ? resolve(root, prefix) : root
        const useNarrowed = prefix && isWithinOrEqual(root, narrowed)
          && await stat(narrowed).then(info => info.isDirectory()).catch(() => false)
        registerWatchedDir(useNarrowed ? narrowed : root)
      }
    }

    const hostSpecs = subscriptions?.host && typeof subscriptions.host === 'object' ? subscriptions.host : {}
    for (const [key, spec] of Object.entries(hostSpecs)) {
      if (!spec || typeof spec.source !== 'string') continue
      hostOut[key] = await queryHostSource(spec.source, spec.params, cwd)
    }

    return { files: filesOut, globs: globsOut, host: hostOut, dataTick }
  }

  function syncAgent(agent) {
    const handle = agentHandles.get(agent)
    if (!handle) return
    const sid = agent.session?.id
    const active = isSessionId(sid) && isEnabled(sid)
    if (handle.active === active) return
    handle.active = active

    if (!active) {
      handle.toolsFiber?.dispose().catch(() => {})
      handle.toolsFiber = null
      handle.skillControl?.invalidate()
      return
    }

    handle.toolsFiber = agent.ctx.inject(['tools'], toolScope => {
      toolScope.effect(() => toolScope.tools.register({
        name: 'canvas_write',
        description: 'Create or update a Canvas artifact (.canvas.tsx, .canvas.html, or .canvas.svg) in the session workspace, run validation/type-checking, and refresh live preview.',
        parameters: {
          type: 'object',
          properties: {
            path: { type: 'string', description: 'Canvas slug (e.g. "latency-audit") or path ending in .canvas.tsx, .canvas.html, or .canvas.svg.' },
            source: { type: 'string', description: 'Complete source code for the artifact.' },
            reason: { type: 'string', description: 'Short revision summary shown in the Canvas history tab.' },
          },
          required: ['path', 'source'],
          additionalProperties: false,
        },
        output: {
          schema: { type: 'object' },
          render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
        },
        async execute(args, exec) {
          await ready
          const targetSid = exec?.agent?.session?.id ?? agent.session?.id
          const cwd = agentCwd(exec?.agent ?? agent) || resolveSessionCwd(targetSid)
          if (!cwd) throw new Error('Session has no workspace directory (cwd).')
          const record = await enqueue(async () => {
            const saved = await writeCanvasFile(cwd, args.path, args.source)
            clearCompileCache(saved.path)
            const next = await buildCanvasRecord(cwd, saved.path, revisionReason(args.reason, 'Agent update', 'agent'))
            await saveSessionEntry(targetSid, { cwd, activePath: saved.path })
            return next
          })
          broadcastSession(targetSid)
          emitBusChange(cwd, record.revision, record.relativePath)
          const revs = record.revisions ?? []
          const latestRev = revs.at(-1)
          const prevRev = revs.length >= 2 ? revs.at(-2)?.revision : undefined
          const updateDiff = record.revision > 1 && prevRev != null
            ? {
              prevRevision: prevRev,
              diffStats: {
                added: latestRev?.diff?.added ?? 0,
                removed: latestRev?.diff?.removed ?? 0,
              },
            }
            : {}
          return {
            ok: record.ok,
            path: record.path,
            relativePath: record.relativePath,
            kind: record.kind,
            title: record.title,
            revision: record.revision,
            ...updateDiff,
            errorCount: record.errorCount,
            diagnostics: record.diagnostics,
            summary: formatDiagnosticsSummary(record.diagnostics),
          }
        },
      }), 'canvas: canvas_write tool')

      toolScope.effect(() => toolScope.tools.register({
        name: 'canvas_check',
        description: 'Run policy and TypeScript diagnostics on a Canvas artifact source string or existing file without saving.',
        parameters: {
          type: 'object',
          properties: {
            path: { type: 'string', description: 'Existing canvas slug or path to check.' },
            source: { type: 'string', description: 'Optional source string to check instead of reading from disk.' },
            kind: { type: 'string', enum: ['react', 'html', 'svg'], description: 'Artifact kind when checking raw source.' },
          },
          additionalProperties: false,
        },
        output: {
          schema: { type: 'object' },
          render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
        },
        isConcurrencySafe: () => true,
        async execute(args, exec) {
          let source = args.source
          let kind = args.kind ?? 'react'
          if (typeof source !== 'string') {
            const targetSid = exec?.agent?.session?.id ?? agent.session?.id
            const cwd = agentCwd(exec?.agent ?? agent) || resolveSessionCwd(targetSid)
            if (!cwd) throw new Error('Session has no workspace directory (cwd).')
            if (!args.path) throw new Error('Provide either source or path.')
            const file = await readCanvasFile(cwd, args.path)
            source = file.source
            kind = file.kind
          } else if (typeof args.path === 'string' && args.path) {
            kind = getArtifactKind(args.path)
          }
          const result = compileArtifact(source, kind)
          return {
            ok: result.ok,
            kind,
            errorCount: result.diagnostics.filter(d => d.severity === 'error').length,
            diagnostics: result.diagnostics,
            summary: formatDiagnosticsSummary(result.diagnostics),
          }
        },
      }), 'canvas: canvas_check tool')

      toolScope.effect(() => toolScope.tools.register({
        name: 'canvas_state',
        description: 'Read the current persisted interactive useCanvasState values (user selections, filters, edits) for a workspace Canvas file.',
        parameters: {
          type: 'object',
          properties: {
            path: { type: 'string', description: 'Canvas slug or path ending in .canvas.tsx, .canvas.html, or .canvas.svg.' },
          },
          required: ['path'],
          additionalProperties: false,
        },
        output: {
          schema: { type: 'object' },
          render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
        },
        isConcurrencySafe: () => true,
        async execute(args, exec) {
          await ready
          const targetSid = exec?.agent?.session?.id ?? agent.session?.id
          const cwd = agentCwd(exec?.agent ?? agent) || resolveSessionCwd(targetSid)
          if (!cwd) throw new Error('Session has no workspace directory (cwd).')
          const full = resolveCanvasPath(cwd, args.path)
          const entry = stateMap.get(full)
          return {
            path: full,
            values: entry?.values ?? {},
            updatedAt: entry?.updatedAt ?? 0,
          }
        },
      }), 'canvas: canvas_state tool')
    })

    handle.skillControl?.invalidate()
  }

  function syncSessionAgents(sessionId) {
    for (const agent of agentHandles.keys()) {
      if (agent.session?.id === sessionId) syncAgent(agent)
    }
  }

  ctx.inject(['agents'], scope => {
    const install = agent => {
      if (agentHandles.has(agent)) return
      const handle = { active: false, toolsFiber: null, skillFiber: null, skillControl: null }
      agentHandles.set(agent, handle)
      const cwd = agentCwd(agent)
      if (cwd && isAbsolute(cwd)) void ensureWorkspaceMount(cwd)

      handle.skillFiber = agent.ctx.inject(['skills'], skillScope => {
        skillScope.skills.registerProvider(control => {
          handle.skillControl = control
          return {
            name: PROVIDER_NAME,
            async list() {
              const sid = agent.session?.id
              if (!isSessionId(sid) || !isEnabled(sid)) return []
              return [{
                name: SKILL_NAME,
                description: SKILL_DESCRIPTION,
                whenToUse: SKILL_WHEN_TO_USE,
                invocation: { modelInvocable: true, userInvocable: true },
                source: 'plugin',
                provider: PROVIDER_NAME,
                resourceBase: { kind: 'opaque', description: 'DSH Canvas built-in authoring guide' },
                rank: 240,
                locator: { plugin: PROVIDER_NAME, name: SKILL_NAME },
              }]
            },
            async get(candidate) {
              const sid = agent.session?.id
              if (!isSessionId(sid) || !isEnabled(sid)) return undefined
              if (candidate?.name !== SKILL_NAME) return undefined
              return {
                name: SKILL_NAME,
                description: SKILL_DESCRIPTION,
                whenToUse: SKILL_WHEN_TO_USE,
                invocation: candidate.invocation,
                source: 'plugin',
                provider: PROVIDER_NAME,
                resourceBase: candidate.resourceBase,
                content: SKILL_CONTENT,
              }
            },
          }
        })
      })

      ready.then(() => {
        if (!closed && agentHandles.has(agent)) syncAgent(agent)
      }).catch(() => {})
    }

    const uninstall = agent => {
      const handle = agentHandles.get(agent)
      if (!handle) return
      agentHandles.delete(agent)
      handle.toolsFiber?.dispose().catch(() => {})
      handle.skillFiber?.dispose().catch(() => {})
      pruneIdleWatchers()
    }

    for (const agent of scope.agents.list()) install(agent)
    scope.on('agent/created', ({ agent }) => install(agent))
    scope.on('agent/disposed', ({ agent }) => uninstall(agent))
    scope.effect(() => () => {
      for (const agent of agentHandles.keys()) uninstall(agent)
    }, 'canvas: agent hooks')
  })

  function injectCanvasNotice(sessionId, summary, text) {
    const bound = boundSummary(summary)
    if (!bound || !text) return
    const message = deepFreeze({
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text }],
      source: { kind: CANVAS_SOURCE_KIND, form: 'notice', summary: bound },
    })
    for (const agent of agentHandles.keys()) {
      if (agent.session?.id !== sessionId) continue
      const pending = Array.isArray(agent.inbox?.nextStep)
        ? agent.inbox.nextStep.filter(item => item?.source?.kind === CANVAS_SOURCE_KIND)
        : []
      if (pending.length > 0 && typeof agent.inbox?.replace === 'function') {
        agent.inbox.replace(pending[0].id, message)
        for (const extra of pending.slice(1)) agent.inbox.remove?.(extra.id)
      } else if (typeof agent.inject === 'function') {
        agent.inject(message)
      }
    }
  }

  function renderCanvasRuntimeContext(session, agent) {
    if (!session || !isEnabled(session.id)) return ''
    const entry = sessionMap.get(session.id)
    const cwd = agentCwd(agent) || resolveSessionCwd(session.id)
    const activePath = entry?.activePath ?? ''
    const lines = []
    if (activePath) {
      const displayPath = relativeDisplayPath(cwd, activePath)
      lines.push(`Active canvas: ${displayPath}`)
      const cacheKey = `${activePath}::${getArtifactKind(activePath)}`
      const cached = compileCache.get(cacheKey)
      const errors = cached?.result?.diagnostics?.filter(d => d.severity === 'error').length ?? 0
      if (errors > 0) lines.push(`Active canvas compile errors: ${errors}`)
      const preview = compactStatePreview(stateMap.get(activePath)?.values)
      if (preview) lines.push(`Active canvas state: ${preview}`)
    }
    return lines.join('\n')
  }

  ctx.effect(() => {
    const key = Symbol.for('dsh-plugins.prompt-section-roles.v1')
    const registry = globalThis[key] instanceof Map ? globalThis[key] : (globalThis[key] = new Map())
    let entries = registry.get('canvas:session')
    if (!(entries instanceof Map)) {
      entries = new Map()
      registry.set('canvas:session', entries)
    }
    const token = Symbol('canvas:session')
    entries.set(token, 'mode-policy')
    return () => {
      entries.delete(token)
      if (entries.size === 0 && registry.get('canvas:session') === entries) registry.delete('canvas:session')
    }
  })

  ctx.systemPrompt.section({
    name: 'canvas:session',
    order: 65,
    interpolate: false,
    replacement: '',
    retirement: 'Canvas mode is disabled for this session. Do not call canvas tools unless Canvas mode is enabled again.',
    text: ({ agent, scope }) => {
      const session = (agent ?? scope)?.session
      if (!session || !isEnabled(session.id)) return ''
      return buildSystemPromptSection()
    },
  })

  ctx.systemPrompt.context?.({
    name: 'canvas:runtime',
    order: 225,
    interpolate: false,
    text: ({ agent, scope }) => {
      const target = agent ?? scope
      return renderCanvasRuntimeContext(target?.session, target)
    },
  })

  async function sessionTarget(id) {
    const signal = AbortSignal.timeout(10_000)
    const query = ctx.get('sessionQuery')
    const live = ctx.get('sessions')?.get?.(id)
    const title = (await query?.readTitle?.(id, signal))?.title
    const cwd = live && ctx.get('workingDirectory')?.get(live)
    if (cwd) return { title: title || live.header?.title || id, cwd }
    const snapshot = await query?.readSession?.(id)
    if (snapshot?.session) {
      const change = snapshot.events?.findLast(event => event.type === 'workspace-root/change')
      return { title: title || snapshot.session.title || id, cwd: change?.data?.cwd ?? snapshot.session.cwd ?? '' }
    }
    const result = await queryHostSource('sessions', {}, '', id)
    const match = result.data?.find(item => item.id === id)
    if (!match) throw new OpError('Session not found.', 404, 'missing_session')
    return { title: title || match.title || id, cwd: match.cwd }
  }

  async function resolveTarget(op) {
    const schedule = op.action === 'resolveTarget' ? op.taskId !== undefined : op.action === 'triggerSchedule'
    const field = schedule ? op.taskId : op.targetSessionId
    const id = typeof field === 'string' ? field.trim() : ''
    if (!id) throw new OpError('A destination is required.')
    let target
    if (schedule) {
      const sched = ctx.get('schedule')
      if (!sched?.run) throw new OpError('Schedule service is unavailable on this host.')
      const task = sched.view ? await sched.view({ id }) : (await sched.catalog()).find(item => item.id === id)
      if (!task?.target || task.id !== id || typeof task.prompt !== 'string') {
        throw new OpError('Schedule not found.', 404, 'missing_schedule')
      }
      const { kind, sessionId, create } = task.target
      const session = kind === 'session' ? await sessionTarget(sessionId) : null
      target = {
        id, title: task.title, prompt: task.prompt, targetKind: kind,
        targetSessionId: sessionId, targetTitle: session?.title, cwd: session?.cwd || create?.cwd,
        agentPreset: create?.agentPreset, updatedAt: task.updatedAt,
      }
    } else {
      if (!ctx.get('sessionController')?.prompt) throw new OpError('Session controller is unavailable on this host.')
      const prompt = typeof op.prompt === 'string' ? op.prompt.trim() : ''
      if (!prompt) throw new OpError('prompt is required')
      target = { id, ...await sessionTarget(id), prompt, mode: op.mode === 'steer' ? 'steer' : 'queue' }
    }
    const confirmation = sha256(JSON.stringify([op.sessionId, schedule, target]))
    if (op.action !== 'resolveTarget' && confirmation !== op.confirmation) {
      throw new OpError('Target changed. Review again.', 409, 'target_changed')
    }
    return { target, confirmation }
  }

  async function runOp(op) {
    if (!op || typeof op !== 'object') throw new OpError('Invalid operation payload')
    if (op.action === 'sdk') return { declarations: getSdkDeclarations() }
    if (op.action === 'templates') {
      return {
        templates: CANVAS_TEMPLATES.map(({ id, title, kind, slug, description }) => ({ id, title, kind, slug, description })),
      }
    }

    const sessionId = op.sessionId
    const hasSession = isSessionId(sessionId)
    const explicitCwd = typeof op.cwd === 'string' && !op.cwd.includes('\0') ? op.cwd.trim() : ''

    if (op.action === 'detail') {
      if (!hasSession && !explicitCwd) throw new OpError('sessionId or cwd is required')
      await ready
      const cwd = hasSession ? resolveSessionCwd(sessionId, op.cwd) : explicitCwd
      if (!cwd || !op.path) throw new OpError('Canvas path and workspace are required.')
      return asOpError(() => buildCanvasRecord(cwd, resolveCanvasPath(cwd, op.path), undefined, true))
    }

    if (op.action === 'queryData') {
      if (!hasSession && !explicitCwd) throw new OpError('sessionId or cwd is required')
      await ready
      const cwd = hasSession ? resolveSessionCwd(sessionId, op.cwd) : explicitCwd
      if (!hasSession && !isAbsolute(cwd)) throw new OpError('Workspace directory (cwd) must be an absolute path.')
      return queryDataSubscriptions(op.subscriptions, cwd)
    }

    if (!hasSession) throw new OpError('sessionId is required')

    if (op.action === 'resolveTarget') return resolveTarget(op)

    if (op.action === 'previewPatchData') {
      await ready
      const cwd = resolveSessionCwd(sessionId, op.cwd)
      if (typeof op.uri !== 'string' || !op.uri.trim()) throw new OpError('uri is required')
      return asOpError(() => previewPatchCanvasDataFile(op.uri, op, { cwd: cwd || op.cwd || '' }))
    }

    if (op.action === 'compare') {
      await ready
      const cwd = resolveSessionCwd(sessionId, op.cwd)
      if (!cwd || !op.path) throw new OpError('Canvas path and workspace are required.')
      const full = await asOpError(() => resolveCanvasPath(cwd, op.path))
      let entries = revisionMap.get(full)?.entries ?? []
      if (entries.length === 0) {
        const file = await asOpError(() => readCanvasFile(cwd, full))
        entries = [{ revision: 1, time: file.mtimeMs ?? Date.now(), reason: 'Current file', reasonCode: 'current', errorCount: 0, source: file.source }]
      }
      const parseRev = value => {
        if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 1 ? value : null
        if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
          const num = Number(value.trim())
          return Number.isSafeInteger(num) && num >= 1 ? num : null
        }
        return null
      }
      let fromSide
      if (op.fromRevision === 0 || op.fromRevision === '0' || op.fromRevision === 'empty') {
        fromSide = { revision: 0, time: null, reason: '', errorCount: 0, empty: true, source: '' }
      } else {
        const fromNum = parseRev(op.fromRevision)
        if (fromNum === null) throw new OpError(`Invalid revision: ${String(op.fromRevision)}`)
        const foundFrom = entries.find(r => r.revision === fromNum)
        if (!foundFrom) throw new OpError(`Revision ${fromNum} not found`)
        fromSide = { ...foundFrom, empty: false }
      }
      let toSide
      if (op.toRevision === 'draft') {
        if (typeof op.draftSource !== 'string') throw new OpError('draftSource must be a string')
        toSide = { revision: 'draft', time: Date.now(), reason: 'Unsaved draft', reasonCode: 'draft', errorCount: 0, isDraft: true, source: op.draftSource }
      } else {
        const toNum = parseRev(op.toRevision)
        if (toNum === null) throw new OpError(`Invalid revision: ${String(op.toRevision)}`)
        const foundTo = entries.find(r => r.revision === toNum)
        if (!foundTo) throw new OpError(`Revision ${toNum} not found`)
        toSide = { ...foundTo, isDraft: false }
      }
      const summary = computeLineDiff(fromSide.source, toSide.source)
      return {
        ok: true,
        path: full,
        relativePath: relativeDisplayPath(cwd, full),
        kind: getArtifactKind(full),
        from: {
          revision: fromSide.revision,
          time: fromSide.time ?? null,
          reason: fromSide.reason ?? '',
          reasonCode: fromSide.reasonCode,
          reasonValue: fromSide.reasonValue,
          errorCount: fromSide.errorCount ?? 0,
          empty: Boolean(fromSide.empty),
        },
        to: {
          revision: toSide.revision,
          time: toSide.time ?? null,
          reason: toSide.reason ?? '',
          reasonCode: toSide.reasonCode,
          reasonValue: toSide.reasonValue,
          errorCount: toSide.errorCount ?? 0,
          isDraft: Boolean(toSide.isDraft),
        },
        fromSource: fromSide.source,
        toSource: toSide.source,
        stats: { added: summary.added, removed: summary.removed },
      }
    }

    return enqueue(async () => {
      if (closed) throw new OpError('canvas plugin is unloading')
      await ready

      const cwd = resolveSessionCwd(sessionId, op.cwd)

      if (op.action === 'patchData') {
        if (typeof op.uri !== 'string' || !op.uri.trim()) throw new OpError('uri is required')
        try {
          const result = await patchCanvasDataFile(op.uri, op, { cwd: cwd || op.cwd || '' })
          dataTick += 1
          broadcastDataTick()
          return { ok: true, result, dataTick }
        } catch (error) {
          throw new OpError(error?.message ?? String(error))
        }
      }

      if (op.action === 'sendToSession') {
        const { target } = await resolveTarget(op)
        const result = await ctx.get('sessionController').prompt({
          requestId: `canvas-${randomUUID()}`,
          sessionId: target.id,
          mode: target.mode,
          content: [{ type: 'text', text: target.prompt }],
        }, AbortSignal.timeout(30_000))
        if (!result?.accepted) throw new OpError('Message was not accepted.')
        return { ok: true, sessionId: target.id, mode: target.mode }
      }

      if (op.action === 'triggerSchedule') {
        const { target } = await resolveTarget(op)
        const result = await ctx.get('schedule').run({ id: target.id }, AbortSignal.timeout(15_000))
        if (!result || result.code) throw new OpError('Schedule did not run.', 409, result?.code)
        dataTick += 1
        broadcastDataTick()
        return { ok: true, sessionId: result.lastDelivery?.targetSessionId || result.target?.sessionId, dataTick }
      }

      if (op.action === 'toggle') {
        const enabled = Boolean(op.enabled)
        const wasEnabled = isEnabled(sessionId)
        await saveSessionEntry(sessionId, { enabled, ...(cwd ? { cwd } : {}) })
        syncSessionAgents(sessionId)
        if (cwd) {
          await ensureWorkspaceMount(cwd)
          if (enabled) await metaWriter.ensureWorkspaceMetaBase(cwd)
          else pruneIdleWatchers()
        }
        if (enabled !== wasEnabled) {
          const text = enabled
            ? 'The user enabled Canvas mode for this session.'
            : 'The user disabled Canvas mode for this session.'
          injectCanvasNotice(sessionId, text, text)
        }
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastSession(sessionId)
        return snap
      }

      if (op.action === 'select') {
        const rawPath = typeof op.path === 'string' ? op.path.trim() : ''
        let nextPath = rawPath
        if (nextPath) {
          const normalized = nextPath.replaceAll('\\', '/')
          const metaHit = /(?:^|\/)\.dsh\/canvases\/\.meta\/([^/]+)(?:\/|$)/.exec(normalized)
          if (metaHit && cwd) {
            const metaKey = metaHit[1]
            const discovered = await discoverCanvasFiles(cwd)
            const matched = discovered.find(filePath => canvasMetaKey(relativeCanvasPath(cwd, filePath)) === metaKey)
            nextPath = matched ?? ''
          } else {
            const expanded = normalized.startsWith('~/') ? join(homedir(), normalized.slice(2)) : nextPath
            nextPath = isAbsolute(expanded) ? resolve(expanded) : (cwd ? resolve(cwd, expanded) : expanded)
          }
        }
        await saveSessionEntry(sessionId, { activePath: nextPath, ...(cwd ? { cwd } : {}) })
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastSession(sessionId)
        return snap
      }

      if (op.action === 'refresh') {
        if (cwd) {
          const prefix = cwd.endsWith(sep) ? cwd : `${cwd}${sep}`
          for (const key of compileCache.keys()) {
            if (key.startsWith(prefix) || key.startsWith(`${cwd}::`)) compileCache.delete(key)
          }
        }
        dataTick += 1
        broadcastDataTick()
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastSession(sessionId)
        return snap
      }

      if (op.action === 'create') {
        if (!cwd) throw new OpError('Session workspace directory (cwd) is unavailable.')
        const tpl = typeof op.template === 'string'
          ? CANVAS_TEMPLATES.find(item => item.id === op.template)
          : null
        const rawName = typeof op.name === 'string' ? op.name.trim() : ''
        const explicitKind = op.kind === 'react' || op.kind === 'html' || op.kind === 'svg' ? op.kind : undefined
        const kind = explicitKind ?? inferKindFromPath(rawName, tpl?.kind ?? 'react')
        const matchingTpl = tpl && tpl.kind === kind ? tpl : null
        const source = typeof op.source === 'string' && op.source.trim()
          ? op.source
          : matchingTpl?.source ?? defaultSourceForKind(kind)
        const targetPath = await asOpError(async () => {
          if (typeof op.path === 'string' && op.path.trim()) return resolveCanvasPath(cwd, op.path, kind)
          const baseInput = rawName || tpl?.slug || 'overview'
          return op.unique === true
            ? await uniqueCanvasPath(cwd, baseInput, kind)
            : resolveCanvasPath(cwd, baseInput, kind)
        })
        if (op.overwrite !== true && await canvasFileExists(cwd, targetPath)) {
          throw new OpError(`Canvas "${basename(targetPath)}" already exists.`)
        }
        const saved = await writeCanvasFile(cwd, targetPath, source, kind, { exclusive: op.overwrite !== true })
        clearCompileCache(saved.path)
        const record = await buildCanvasRecord(cwd, saved.path, { reason: 'Created', reasonCode: 'created' })
        await saveSessionEntry(sessionId, { cwd, activePath: saved.path })
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastForCwd(cwd)
        emitBusChange(cwd, record.revision, record.relativePath)
        return { ...snap, created: record.path }
      }

      if (op.action === 'save') {
        if (!cwd) throw new OpError('Session workspace directory (cwd) is unavailable.')
        if (typeof op.source !== 'string') throw new OpError('source must be a string')
        if (!Number.isSafeInteger(op.generation) || op.generation < 0 || !op.baseDigest) throw new OpError('Missing editor baseline.')
        const conflict = () => new OpError('Canvas changed on disk. Compare before saving.', 409, 'disk_changed')
        const saved = await writeCanvasFile(cwd, op.path, op.source, undefined, {
          checkSource: current => { if (sha256(current) !== op.baseDigest) throw conflict() },
        }).catch(error => {
          if (error.code === 'ENOENT') throw conflict()
          throw error
        })
        if (saved.source !== op.source) throw conflict()
        clearCompileCache(saved.path)
        const record = await buildCanvasRecord(cwd, saved.path, revisionReason(op.reason, 'Edited in Canvas', 'edited'))
        await saveSessionEntry(sessionId, { cwd, activePath: saved.path })
        const rel = relativeDisplayPath(cwd, saved.path)
        const summary = `User edited canvas ${rel}${record.errorCount > 0 ? ` (${record.errorCount} compile errors)` : ''}`
        injectCanvasNotice(
          sessionId,
          summary,
          `The user edited canvas "${rel}" directly in the Canvas panel (revision ${record.revision}, compile errors: ${record.errorCount}). Read it before making further edits.`,
        )
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastSession(sessionId)
        emitBusChange(cwd, record.revision, record.relativePath)
        const digest = sha256(op.source)
        if (record.digest !== digest || !snap.canvases.some(c => c.path === saved.path && c.digest === digest)) throw conflict()
        return { ...snap, saved: { path: saved.path, generation: op.generation, digest } }
      }

      if (op.action === 'restore') {
        if (!cwd) throw new OpError('Session workspace directory (cwd) is unavailable.')
        const full = resolveCanvasPath(cwd, op.path)
        const revNum = Number(op.revision)
        const entry = revisionMap.get(full)
        const target = entry?.entries.find(r => r.revision === revNum)
        if (!target) throw new OpError(`Revision ${revNum} not found`)
        await writeCanvasFile(cwd, full, target.source)
        clearCompileCache(full)
        const restoredRecord = await buildCanvasRecord(cwd, full, { reason: `Restored revision ${revNum}`, reasonCode: 'restored', reasonValue: revNum })
        const rel = relativeDisplayPath(cwd, full)
        const summary = `User restored canvas ${rel} to revision ${revNum}`
        injectCanvasNotice(sessionId, summary, `The user restored canvas "${rel}" to revision ${revNum}.`)
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastSession(sessionId)
        emitBusChange(cwd, restoredRecord.revision, restoredRecord.relativePath)
        return snap
      }

      if (op.action === 'delete') {
        if (!cwd) throw new OpError('Session workspace directory (cwd) is unavailable.')
        const inputs = Array.isArray(op.paths)
          ? op.paths.filter(item => typeof item === 'string' && item.trim())
          : typeof op.path === 'string' && op.path.trim() ? [op.path] : []
        if (inputs.length > MAX_BATCH_ITEMS) throw new OpError(`Cannot delete more than ${MAX_BATCH_ITEMS} canvases at once.`)
        const targets = [...new Set(inputs.map(item => {
          try {
            return resolveCanvasPath(cwd, item)
          } catch (error) {
            throw new OpError(error?.message ?? String(error))
          }
        }))]
        if (targets.length === 0) throw new OpError('Canvas path is required.')
        const domain = await ready
        const items = []
        let bytes = 0
        const reserved = [...undoBatches.values()].reduce((sum, b) => sum + b.bytes, 0)
        for (const target of targets) {
          const file = await asOpError(() => readCanvasFile(cwd, target))
          const state = stateMap.get(target)?.values
          bytes += Buffer.byteLength(file.source) + Buffer.byteLength(JSON.stringify(state ?? {}))
          if (reserved + bytes > 64 * 1024 * 1024 || undoBatches.size >= 64) {
            throw new OpError('Not enough undo space. Delete fewer files or retry in five minutes.', 409, 'undo_full')
          }
          items.push({ path: file.path, source: file.source, kind: file.kind, state })
        }
        const deleted = []
        let failure
        for (const item of items) {
          try {
            const full = await deleteCanvasFile(cwd, item.path)
            deleted.push(full)
            clearCompileCache(full)
            clearDiffCache(full)
            await domain.table('states').delete(storageKeyOf(full))
            await domain.table('revisions').delete(storageKeyOf(full))
            stateMap.delete(full)
            revisionMap.delete(full)
            const rel = relativeCanvasPath(cwd, full)
            if (rel) await metaWriter.removeCanvasMeta(cwd, rel)
            await retargetSessions(full, '')
          } catch (error) {
            if (!deleted.length) throw error
            failure = error.message
            break
          }
        }
        const undoToken = randomUUID()
        const ttl = 5 * 60_000
        const expiresAt = Date.now() + ttl
        const timer = setTimeout(() => forgetBatch(undoToken), ttl)
        timer.unref?.()
        undoBatches.set(undoToken, { sessionId, cwd, items: items.slice(0, deleted.length), bytes, expiresAt, timer, restored: [] })
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastForCwd(cwd)
        emitBusChange(cwd, cursor)
        return { ...snap, deleted, undoToken, expiresAt, failure }
      }

      if (op.action === 'restoreDeleted') {
        const batch = undoBatches.get(op.undoToken)
        if (!batch || batch.sessionId !== sessionId || batch.cwd !== cwd || batch.expiresAt <= Date.now()) {
          throw new OpError('This undo is no longer available.', 410, 'undo_expired')
        }
        const { items, restored } = batch
        const occupied = paths => new OpError('A canvas already exists at this path.', 409, 'path_conflict',
          paths.map(path => relativeDisplayPath(cwd, path)))
        if (!op.asCopy) {
          const conflicts = []
          for (const item of items) {
            if (await canvasFileExists(cwd, item.path)) conflicts.push(item.path)
          }
          if (conflicts.length) throw occupied(conflicts)
        }
        while (items.length) {
          const item = items[0]
          const path = op.asCopy ? await uniqueCanvasPath(cwd, item.path, item.kind) : item.path
          const saved = await writeCanvasFile(cwd, path, item.source, item.kind, { exclusive: true }).catch(error => {
            if (error.code === 'EEXIST') throw occupied([path])
            throw error
          })
          clearCompileCache(saved.path)
          await buildCanvasRecord(cwd, saved.path, { reason: 'Restored after delete', reasonCode: 'undeleted' })
          if (item.state && Object.keys(item.state).length > 0) await saveStateEntry(saved.path, item.state, cwd)
          restored.push(saved.path)
          items.shift()
        }
        await saveSessionEntry(sessionId, { cwd, activePath: restored[0] })
        const snap = await snapshotForSession(sessionId, cwd)
        forgetBatch(op.undoToken)
        broadcastForCwd(cwd)
        emitBusChange(cwd, cursor)
        return { ...snap, restored }
      }

      if (op.action === 'rename') {
        if (!cwd) throw new OpError('Session workspace directory (cwd) is unavailable.')
        if (typeof op.path !== 'string' || !op.path.trim()) throw new OpError('Canvas path is required.')
        if (typeof op.name !== 'string' || !op.name.trim()) throw new OpError('New canvas name is required.')
        const { oldPath, newPath, changed } = await asOpError(() => renameCanvasFile(cwd, op.path, op.name))
        if (changed) {
          const domain = await ready
          await migrateEntry(domain.table('states'), stateMap, oldPath, newPath)
          await migrateEntry(domain.table('revisions'), revisionMap, oldPath, newPath)
          clearCompileCache(oldPath)
          clearCompileCache(newPath)
          clearDiffCache(oldPath)
          clearDiffCache(newPath)
          const oldRel = relativeCanvasPath(cwd, oldPath)
          if (oldRel) await metaWriter.removeCanvasMeta(cwd, oldRel)
          await retargetSessions(oldPath, newPath)
          const renamedRecord = await buildCanvasRecord(cwd, newPath, { reason: 'Renamed', reasonCode: 'renamed' })
          emitBusChange(cwd, renamedRecord.revision, renamedRecord.relativePath)
        }
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastForCwd(cwd)
        return { ...snap, renamed: { from: oldPath, to: newPath } }
      }

      if (op.action === 'duplicate') {
        if (!cwd) throw new OpError('Session workspace directory (cwd) is unavailable.')
        if (typeof op.path !== 'string' || !op.path.trim()) throw new OpError('Canvas path is required.')
        const file = await asOpError(() => readCanvasFile(cwd, op.path))
        const copyName = typeof op.name === 'string' && op.name.trim()
          ? op.name.trim()
          : `${stripCanvasExtension(file.name)}-copy`
        const targetPath = await asOpError(() => uniqueCanvasPath(cwd, copyName, file.kind, { dir: dirname(file.path) }))
        const saved = await writeCanvasFile(cwd, targetPath, file.source, file.kind, { exclusive: true })
        clearCompileCache(saved.path)
        const dupRecord = await buildCanvasRecord(cwd, saved.path, { reason: `Duplicated from ${file.name}`, reasonCode: 'duplicated', reasonValue: file.name })
        await saveSessionEntry(sessionId, { cwd, activePath: saved.path })
        const snap = await snapshotForSession(sessionId, cwd)
        broadcastForCwd(cwd)
        emitBusChange(cwd, dupRecord.revision, dupRecord.relativePath)
        return { ...snap, duplicated: saved.path }
      }

      if (op.action === 'setState' || op.action === 'resetState') {
        if (!cwd) throw new OpError('Session workspace directory (cwd) is unavailable.')
        const full = resolveCanvasPath(cwd, op.path)
        if (!await canvasFileExists(cwd, full)) throw new OpError('Canvas no longer exists.')
        const reset = op.action === 'resetState'
        const changes = reset ? {} : op.changes ?? (typeof op.key === 'string' ? { [op.key]: op.value } : null)
        if (!changes || typeof changes !== 'object' || Array.isArray(changes) || Object.keys(changes).some(key => !key || key.length > 128)) {
          throw new OpError('Invalid canvas state changes')
        }
        const values = reset ? {} : { ...stateMap.get(full)?.values, ...changes }
        const stored = await saveStateEntry(full, values, cwd)
        const patch = { path: full, changes, reset, stateVersion: stored.updatedAt }
        broadcast('state', patch, stream => resolveSessionCwd(stream.sessionId, stream.cwd) === cwd)
        if (reset) {
          const rel = relativeDisplayPath(cwd, full)
          injectCanvasNotice(sessionId, `User reset canvas state for ${rel}`, `The user reset interactive state for canvas "${rel}".`)
        }
        return op.key !== undefined ? { ...patch, values } : patch
      }

      throw new OpError(`Unknown action: ${String(op.action)}`)
    })
  }

  const rejected = (res, peer) => {
    if (peer?.principal?.kind === 'owner') return false
    res.statusCode = peer === undefined ? 401 : 403
    res.end()
    return true
  }

  const queryParams = req => {
    const url = new URL(req.url ?? '/', 'http://localhost')
    return {
      sessionId: url.searchParams.get('sessionId') ?? '',
      cwd: url.searchParams.get('cwd') ?? '',
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      const { sessionId, cwd } = queryParams(req)
      if (!isSessionId(sessionId)) return sendJson(res, 400, { message: 'sessionId is required' })
      try {
        sendJson(res, 200, await snapshotForSession(sessionId, cwd))
      } catch (error) {
        sendJson(res, 500, { message: error?.message ?? String(error) })
      }
    },
  }), `canvas: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OP_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
      const raw = await readBody(req)
      if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
      let op = null
      try { op = JSON.parse(raw) } catch {}
      try {
        sendJson(res, 200, await runOp(op))
      } catch (error) {
        sendJson(res, error instanceof OpError ? error.status : 500, {
          message: error?.message ?? String(error),
          ...(error instanceof OpError ? { code: error.code, conflicts: error.conflicts } : {}),
        })
      }
    },
  }), `canvas: POST ${OP_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: EVENTS_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      const { sessionId, cwd } = queryParams(req)
      if (!isSessionId(sessionId)) return sendJson(res, 400, { message: 'sessionId is required' })
      try {
        await ready
      } catch (error) {
        return sendJson(res, 503, { message: `storage unavailable: ${error?.message ?? error}` })
      }
      if (res.destroyed || res.writableEnded || closed) return res.end()
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-store',
        connection: 'keep-alive',
        'x-accel-buffering': 'no',
      })
      const stream = { sessionId, cwd, res }
      let streamClosed = false
      let heartbeat = null
      const drop = () => {
        if (streamClosed) return
        streamClosed = true
        if (heartbeat) {
          clearInterval(heartbeat)
          heartbeat = null
        }
        streams.delete(stream)
        pruneIdleWatchers()
      }
      res.once('close', drop)
      streams.add(stream)
      res.write(`retry: 3000\nevent: sync\ndata: ${JSON.stringify({ cursor, activePath: sessionMap.get(sessionId)?.activePath ?? '' })}\n\n`)
      if (streamClosed || closed || res.destroyed || res.writableEnded) {
        drop()
        return
      }
      heartbeat = setInterval(() => {
        if (streamClosed || closed || res.destroyed || res.writableEnded) {
          drop()
          return
        }
        try {
          res.write(': ping\n\n')
        } catch {
          drop()
        }
      }, HEARTBEAT_MS)
      heartbeat.unref?.()
    },
  }), `canvas: GET ${EVENTS_PATH}`)

  ctx.effect(() => async () => {
    closed = true
    for (const entry of workspaceMounts.values()) {
      try { entry.dispose?.() } catch {}
    }
    workspaceMounts.clear()
    workspaceMountPromises.clear()
    for (const stream of streams) stream.res.end()
    streams.clear()
    for (const entry of watchers.values()) entry.watcher.close()
    watchers.clear()
    dataWatcher.close()
    await tail
    for (const token of undoBatches.keys()) forgetBatch(token)
    await metaWriter.drain()
    const domain = await ready.catch(() => null)
    await domain?.close()
  }, 'canvas: cleanup')
}
