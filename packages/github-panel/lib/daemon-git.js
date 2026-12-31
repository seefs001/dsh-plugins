import { randomUUID } from 'node:crypto'
import {
  buildGitEnv,
  parseBranchRemoteConfig,
  parseGitHubRemoteUrl,
  parseGitRemotesOutput,
  selectGitHubRemote,
} from './github.js'

const LOCAL_HEAD_PREFIX = 'refs/heads/'
const REMOTE_REF_PREFIX = 'refs/remotes/'
const GIT_TIMEOUT_MS = 6_000

export function getDaemonRegistry(ctx) {
  if (!ctx) return null
  if (typeof ctx.get === 'function') {
    try {
      const hit = ctx.get('daemonRegistry')
      if (hit) return hit
    } catch {}
  }
  return Object.hasOwn(ctx, 'daemonRegistry') ? (ctx['daemonRegistry'] ?? null) : null
}

export function isSafeGitRef(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 256) return false
  if (value.startsWith('-') || value.startsWith('/')) return false
  if (value.includes('../') || value.includes('\\')) return false
  if (/[\s;|&$`]/u.test(value)) return false
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return false
  }
  return true
}

export function isRemoteMachineId(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed !== 'local'
}

export function detectCacheKey(cwd, machineId = '') {
  return isRemoteMachineId(machineId) ? `${machineId.trim()}:${cwd}` : cwd
}

function getMachineRecord(registry, machineId) {
  if (!registry || !isRemoteMachineId(machineId)) return null
  if (typeof registry.getMachine === 'function') {
    try {
      const hit = registry.getMachine(machineId)
      if (hit) return hit
    } catch {}
  }
  if (typeof registry.listMachines === 'function') {
    try {
      const items = registry.listMachines()
      if (Array.isArray(items)) {
        return items.find(m => m && (m.machineId === machineId || m.id === machineId)) ?? null
      }
    } catch {}
  }
  return null
}

function extractRemoteFromEnvironment(env) {
  if (!env || typeof env !== 'object') return null
  if (isRemoteMachineId(env.machineId)) {
    return { machineId: env.machineId.trim(), path: typeof env.path === 'string' ? env.path : '' }
  }
  if (Array.isArray(env.resources)) {
    for (const res of env.resources) {
      if (res && isRemoteMachineId(res.machineId)) {
        return { machineId: res.machineId.trim(), path: typeof res.path === 'string' ? res.path : '' }
      }
    }
  }
  return null
}

export function resolveSessionMachineId(ctx, sessionId = '', session = null) {
  const registry = getDaemonRegistry(ctx)
  if (!registry) return ''
  const live = session
    ?? (sessionId ? (ctx.get?.('agents')?.get?.(sessionId)?.session ?? ctx.get?.('sessions')?.get?.(sessionId) ?? null) : null)
  if (live) {
    for (const candidate of [
      live.machineId,
      live.remoteMachineId,
      live.header?.machineId,
      live.header?.remoteMachineId,
      live.environment?.machineId,
      live.header?.environment?.machineId,
      live.host?.machineId,
    ]) {
      if (isRemoteMachineId(candidate)) return candidate.trim()
    }
    const wd = ctx.get?.('workingDirectory')
    if (typeof wd?.host === 'function') {
      try {
        const host = wd.host(live)
        const hostMachine = host?.machineId ?? (isRemoteMachineId(host?.id) && getMachineRecord(registry, host.id) ? host.id : '')
        if (isRemoteMachineId(hostMachine)) return hostMachine.trim()
      } catch {}
    }
  }
  const sid = sessionId || (typeof live?.id === 'string' ? live.id : '')
  if (!sid) return ''
  const lifecycle = ctx.get?.('sessionLifecycle')
  if (typeof lifecycle?.getState === 'function') {
    try {
      const state = lifecycle.getState(sid)
      if (isRemoteMachineId(state?.machineId)) return state.machineId.trim()
    } catch {}
  }
  const wsReg = ctx.get?.('workspaceRegistry')
  if (wsReg) {
    try {
      const ws = typeof wsReg.resolveBySession === 'function'
        ? wsReg.resolveBySession(sid)
        : (typeof wsReg.list === 'function'
          ? wsReg.list().find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sid))
          : null)
      if (ws) {
        const wsEnvService = ctx.get?.('workspaceEnvironment')
        if (typeof wsEnvService?.resolveEnvironment === 'function' && typeof ws.id === 'string') {
          const hit = extractRemoteFromEnvironment(wsEnvService.resolveEnvironment(ws.id))
          if (hit) return hit.machineId
        }
        if (ws.defaultEnvironmentId && typeof wsReg.environments?.get === 'function') {
          const hit = extractRemoteFromEnvironment(wsReg.environments.get(ws.defaultEnvironmentId))
          if (hit) return hit.machineId
        }
        const wsDirect = extractRemoteFromEnvironment(ws)
        if (wsDirect) return wsDirect.machineId
      }
    } catch {}
  }
  return ''
}

export async function resolveSessionContextWithMachine(ctx, sessionId) {
  if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200) {
    return { cwd: '', session: null, machineId: '' }
  }
  try {
    const liveAgent = ctx.get?.('agents')?.get?.(sessionId)
    if (liveAgent?.session) {
      const session = liveAgent.session
      const cwd = ctx.workingDirectory.get(session) ?? session?.header?.cwd ?? ''
      const machineId = resolveSessionMachineId(ctx, sessionId, session)
      return { cwd, session, machineId }
    }
    const liveSession = ctx.get?.('sessions')?.get?.(sessionId)
    if (liveSession) {
      const cwd = ctx.workingDirectory.get(liveSession) ?? liveSession?.header?.cwd ?? ''
      const machineId = resolveSessionMachineId(ctx, sessionId, liveSession)
      return { cwd, session: liveSession, machineId }
    }
    const sessionQuery = ctx.get?.('sessionQuery')
    if (typeof sessionQuery?.readSession === 'function') {
      const snapshot = await sessionQuery.readSession(sessionId)
      if (!snapshot?.session) return { cwd: '', session: null, machineId: '' }
      const events = Array.isArray(snapshot.events) ? snapshot.events : []
      let cwd = ''
      let eventMachineId = ''
      for (let i = events.length - 1; i >= 0; i -= 1) {
        const ev = events[i]
        if (ev?.type === 'workspace-root/change') {
          if (!cwd && typeof ev.data?.cwd === 'string' && ev.data.cwd) cwd = ev.data.cwd
          if (!eventMachineId && isRemoteMachineId(ev.data?.machineId)) eventMachineId = ev.data.machineId.trim()
          if (cwd) break
        }
      }
      if (!cwd) cwd = snapshot.session.cwd ?? ''
      const session = {
        id: snapshot.session.id ?? sessionId,
        header: snapshot.session,
        snapshotEvents: () => events,
      }
      const machineId = eventMachineId || resolveSessionMachineId(ctx, sessionId, session)
      return { cwd, session, machineId }
    }
    const resolved = await ctx.get?.('sessionController')?.resolveAgent?.(sessionId)
    if (!resolved || 'error' in resolved || !resolved.agent) return { cwd: '', session: null, machineId: '' }
    const session = resolved.agent.session
    const cwd = ctx.workingDirectory.get(session) ?? session?.header?.cwd ?? ''
    const machineId = resolveSessionMachineId(ctx, sessionId, session)
    return { cwd, session, machineId }
  } catch {
    return { cwd: '', session: null, machineId: '' }
  }
}

export function lookupExtraWorkspaceEntries(ctx, sessionId, primaryCwd = '', primaryMachineId = '', lookupKey) {
  if (!sessionId) return []
  const out = []
  const seen = new Set()
  const add = (value, machineId = primaryMachineId) => {
    const clean = typeof value === 'string' ? value.trim() : ''
    const cleanMachine = isRemoteMachineId(machineId) ? machineId.trim() : ''
    const key = `${cleanMachine}:${clean}`
    if (!clean || (clean === primaryCwd && cleanMachine === (isRemoteMachineId(primaryMachineId) ? primaryMachineId.trim() : '')) || seen.has(key)) return
    seen.add(key)
    out.push({ dir: clean, machineId: cleanMachine })
  }
  const wsReg = ctx.get?.('workspaceRegistry')
  if (typeof wsReg?.environments?.get === 'function') {
    try {
      const ws = typeof wsReg.resolveBySession === 'function'
        ? wsReg.resolveBySession(sessionId)
        : (wsReg.list?.() ?? []).find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
      const env = ws?.defaultEnvironmentId ? wsReg.environments.get(ws.defaultEnvironmentId) : null
      const resources = Array.isArray(env?.resources) ? env.resources : []
      const exclude = new Set([primaryCwd].filter(Boolean))
      const live = ctx.get?.('sessions')?.get?.(sessionId)
      if (live?.header?.cwd) exclude.add(live.header.cwd)
      if (exclude.size === 0 && typeof resources[0]?.path === 'string') exclude.add(resources[0].path)
      for (const resource of resources) {
        if (resource?.kind && resource.kind !== 'dir' && resource.kind !== 'daemon_dir' && resource.kind !== 'ephemeral_sandbox') continue
        if (typeof resource?.path === 'string' && !exclude.has(resource.path)) {
          add(resource.path, resource.machineId ?? primaryMachineId)
        }
      }
    } catch {}
  }
  const lookup = lookupKey ? globalThis[lookupKey] : null
  if (typeof lookup === 'function') {
    try {
      const dirs = lookup(sessionId)
      if (Array.isArray(dirs)) {
        for (const d of dirs) add(d, primaryMachineId)
      }
    } catch {}
  }
  return out
}

function unwrapRpc(response) {
  if (!response || typeof response !== 'object') return response
  if (response.ok === false) {
    const err = response.error ?? response
    throw Object.assign(new Error(typeof err?.message === 'string' ? err.message : 'Remote daemon git RPC failed'), {
      code: typeof err?.code === 'string' ? err.code : 'DAEMON_RPC_ERROR',
    })
  }
  if (response.ok === true && 'result' in response) {
    const result = response.result
    if (result && typeof result === 'object') {
      if (result.kind === 'json' && typeof result.payloadJson === 'string') {
        try { return JSON.parse(result.payloadJson) } catch { return { stdout: result.payloadJson } }
      }
      if (result.kind === 'git_probe_fact') return result.fact
      if (result.kind === 'subprocess_exit') return result
      if (result.kind === 'ack') return { ok: true }
    }
    return result
  }
  return response
}

function stripUndefinedEnv(env) {
  const out = {}
  for (const [k, v] of Object.entries(env ?? {})) {
    if (typeof v === 'string') out[k] = v
  }
  return out
}

function parseRemoteHeadRemotes(rawOutput, remotesMap) {
  const found = []
  const names = [...remotesMap.keys()].toSorted((a, b) => b.length - a.length)
  for (const line of String(rawOutput || '').split(/\r?\n/u)) {
    if (!line) continue
    const [ref = '', symref = ''] = line.split('\0')
    if (!symref || !ref.startsWith(REMOTE_REF_PREFIX)) continue
    const shortRef = ref.slice(REMOTE_REF_PREFIX.length)
    const remoteName = names.find(name => shortRef.startsWith(`${name}/`)) ?? null
    if (!remoteName) continue
    if (shortRef.slice(remoteName.length + 1) === 'HEAD' && !found.includes(remoteName)) {
      found.push(remoteName)
    }
  }
  return found
}

function resolveBranchRemoteHints(branch, config, remoteHeadRemotes, remotesMap) {
  let configuredRemote = null
  if (branch) {
    let cursor = branch
    const visited = new Set()
    while (cursor && !visited.has(cursor)) {
      visited.add(cursor)
      const remote = config.branchRemotes.get(cursor)
      if (!remote) break
      if (remote !== '.') {
        configuredRemote = remote
        break
      }
      const merge = config.branchMerges.get(cursor)
      if (!merge || !merge.startsWith(LOCAL_HEAD_PREFIX)) break
      cursor = merge.slice(LOCAL_HEAD_PREFIX.length)
    }
  }
  const branchPushRemote = branch ? (config.branchPushRemotes.get(branch) ?? null) : null
  const trackedRemotes = []
  for (const preferred of ['main', 'master']) {
    const remote = config.branchRemotes.get(preferred)
    if (remote && remote !== '.' && remotesMap.has(remote) && !trackedRemotes.includes(remote)) {
      trackedRemotes.push(remote)
    }
  }
  for (const remote of config.branchRemotes.values()) {
    if (remote && remote !== '.' && remotesMap.has(remote) && !trackedRemotes.includes(remote)) {
      trackedRemotes.push(remote)
    }
  }
  return { configuredRemote, branchPushRemote, pushDefault: config.pushDefault, remoteHeadRemotes, trackedRemotes }
}

export async function detectRemoteGitHubRepo({ daemonRegistry, machineId, cwd, allowedHosts, signal, sessionId = '', baseRef = '', ref = '', branch: requestedBranch = '' }) {
  if (baseRef && !isSafeGitRef(baseRef)) throw new Error('Invalid baseRef')
  if (ref && !isSafeGitRef(ref)) throw new Error('Invalid ref')
  if (requestedBranch && !isSafeGitRef(requestedBranch)) throw new Error('Invalid branch')
  if (!daemonRegistry || !isRemoteMachineId(machineId) || typeof cwd !== 'string' || !cwd) return null
  const record = getMachineRecord(daemonRegistry, machineId)
  if (record?.status === 'offline' || record?.status === 'revoked' || record?.status === 'archived') return null

  const combined = signal
    ? AbortSignal.any([signal, AbortSignal.timeout(GIT_TIMEOUT_MS)])
    : AbortSignal.timeout(GIT_TIMEOUT_MS)

  async function issuePolicy() {
    const signer = typeof daemonRegistry.signPolicyEnvelope === 'function'
      ? daemonRegistry.signPolicyEnvelope.bind(daemonRegistry)
      : (typeof daemonRegistry.issuePolicyEnvelope === 'function' ? daemonRegistry.issuePolicyEnvelope.bind(daemonRegistry) : null)
    if (!signer) return undefined
    if (!cwd || cwd === '/') {
      throw Object.assign(new Error('Concrete workspaceRoot is required for remote GitHub repo detection'), {
        code: 'MISSING_WORKSPACE_ROOT',
      })
    }
    return signer({
      machineId,
      sessionId: sessionId || 'github-panel',
      grantTier: 'read_only',
      workspaceRoot: cwd,
      writePaths: [],
      allowNetwork: false,
      nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
      ttlMs: 30_000,
    })
  }

  async function callRpc(method, params) {
    const policyEnvelope = await issuePolicy()
    if (typeof daemonRegistry.invoke === 'function') {
      const raw = await daemonRegistry.invoke(machineId, method, params, {
        signal: combined,
        timeoutMs: GIT_TIMEOUT_MS,
        ...(policyEnvelope ? { policyEnvelope } : {}),
      })
      return unwrapRpc(raw)
    }
    if (typeof daemonRegistry.dispatchRpc === 'function') {
      let call
      if (method === 'git.probeFact') {
        call = { domain: 'git', method: 'git.probeFact', params: { repoPath: params.repoPath ?? cwd, priority: 'normal' } }
      } else if (method === 'git.exec') {
        call = {
          domain: 'subprocess',
          method: 'subprocess.exec',
          params: {
            command: 'git',
            args: ['--no-optional-locks', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', ...(params.args ?? [])],
            cwd: params.cwd ?? cwd,
            env: stripUndefinedEnv(buildGitEnv()),
            timeoutMs: GIT_TIMEOUT_MS,
            streamOutput: false,
          },
        }
      } else {
        throw new Error(`Unsupported RPC method: ${method}`)
      }
      const res = await daemonRegistry.dispatchRpc(machineId, {
        requestId: randomUUID(),
        ...call,
        ...(policyEnvelope ? { policyEnvelope } : {}),
      }, combined)
      return unwrapRpc(res)
    }
    return null
  }

  async function runRemoteGitRaw(targetCwd, args) {
    const raw = await callRpc('git.exec', { repoPath: targetCwd, cwd: targetCwd, args, timeoutMs: GIT_TIMEOUT_MS })
    if (typeof raw === 'string') return raw
    const exitCode = typeof raw?.exitCode === 'number' ? raw.exitCode : 0
    if (exitCode !== 0) throw new Error(raw?.stderr || `git ${args[0]} failed (${exitCode})`)
    return typeof raw?.stdout === 'string' ? raw.stdout : (typeof raw?.text === 'string' ? raw.text : '')
  }

  async function runRemoteGit(targetCwd, args) {
    return (await runRemoteGitRaw(targetCwd, args)).trim()
  }

  let probeFact = null
  try {
    probeFact = await callRpc('git.probeFact', { repoPath: cwd, priority: 'normal' })
  } catch {}

  let root = typeof probeFact?.repoRoot === 'string' && probeFact.repoRoot ? probeFact.repoRoot : ''
  if (!root) {
    try {
      const revRaw = await runRemoteGitRaw(cwd, [
        'rev-parse',
        '--is-inside-work-tree',
        '--is-bare-repository',
        '--is-inside-git-dir',
        '--show-toplevel',
      ])
      const lines = revRaw.replace(/\r?\n$/u, '').split(/\r?\n/u)
      if (lines.length >= 4 && lines[0] === 'true' && lines[1] === 'false' && lines[2] === 'false' && lines[3]) {
        root = lines[3]
      }
    } catch {}
  }
  if (!root) return null

  let branch = typeof probeFact?.branch === 'string' && isSafeGitRef(probeFact.branch) ? probeFact.branch : null
  let shortSha = typeof probeFact?.headSha === 'string' && probeFact.headSha
    ? probeFact.headSha.slice(0, 7)
    : null
  let upstream = typeof probeFact?.upstream === 'string' && probeFact.upstream ? probeFact.upstream : null

  const probeOriginUrl = typeof probeFact?.originUrl === 'string'
    ? probeFact.originUrl
    : (typeof probeFact?.remoteUrl === 'string' ? probeFact.remoteUrl : '')

  const [remotesRes, branchRes, shaRes, upstreamRes, configRes, remoteRefsRes] = await Promise.allSettled([
    runRemoteGit(root, ['remote', '-v']),
    branch ? Promise.resolve(`${LOCAL_HEAD_PREFIX}${branch}`) : runRemoteGit(root, ['symbolic-ref', '--quiet', 'HEAD']),
    shortSha ? Promise.resolve(shortSha) : runRemoteGit(root, ['rev-parse', '--short', 'HEAD']),
    upstream ? Promise.resolve(upstream) : runRemoteGit(root, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}']),
    runRemoteGitRaw(root, ['config', '--null', '--get-regexp', '^(branch\\..*\\.(remote|merge|pushremote)|remote\\.pushdefault)$']),
    runRemoteGitRaw(root, ['for-each-ref', '--format=%(refname)%00%(symref)', REMOTE_REF_PREFIX]),
  ])

  if (branch === null && branchRes.status === 'fulfilled' && branchRes.value.startsWith(LOCAL_HEAD_PREFIX)) {
    const parsedBranch = branchRes.value.slice(LOCAL_HEAD_PREFIX.length)
    if (isSafeGitRef(parsedBranch)) branch = parsedBranch
  }
  if (shortSha === null && shaRes.status === 'fulfilled' && shaRes.value) {
    shortSha = shaRes.value
  }
  if (upstream === null && upstreamRes.status === 'fulfilled' && upstreamRes.value) {
    upstream = upstreamRes.value
  }

  let selected = null
  if (remotesRes.status === 'fulfilled' && remotesRes.value) {
    const remotesMap = parseGitRemotesOutput(remotesRes.value)
    const config = parseBranchRemoteConfig(configRes.status === 'fulfilled' ? configRes.value : '')
    const remoteHeadRemotes = parseRemoteHeadRemotes(remoteRefsRes.status === 'fulfilled' ? remoteRefsRes.value : '', remotesMap)
    const hints = resolveBranchRemoteHints(branch, config, remoteHeadRemotes, remotesMap)
    selected = selectGitHubRemote(remotesMap, upstream, allowedHosts, hints)
  }
  if (!selected && probeOriginUrl) {
    const parsed = parseGitHubRemoteUrl(probeOriginUrl, allowedHosts)
    if (parsed) selected = { ...parsed, remoteName: 'origin' }
  }
  if (!selected) return null

  return {
    ...selected,
    root,
    branch,
    shortSha,
    detached: branch === null,
    upstream,
    machineId,
  }
}
