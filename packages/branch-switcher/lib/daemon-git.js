import { randomUUID } from 'node:crypto'
import path from 'node:path'

const DEFAULT_TIMEOUT_MS = 15_000
const UNSUPPORTED_CODES = new Set(['UNSUPPORTED_CAPABILITY', 'METHOD_NOT_FOUND', 'NOT_IMPLEMENTED'])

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

export function isRemoteMachineId(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed !== 'local'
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

export function resolveRemoteBinding(ctx, session) {
  const daemonRegistry = getDaemonRegistry(ctx)
  if (!daemonRegistry || !session) return null

  const directCandidates = [
    session.machineId,
    session.remoteMachineId,
    session.header?.machineId,
    session.header?.remoteMachineId,
    session.environment?.machineId,
    session.header?.environment?.machineId,
    session.host?.machineId,
  ]
  for (const candidate of directCandidates) {
    if (isRemoteMachineId(candidate)) {
      const machineId = candidate.trim()
      const wd = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : null
      const cwd = (typeof wd?.get === 'function' ? wd.get(session) : '')
        || session.header?.cwd
        || session.environment?.path
        || session.header?.environment?.path
        || ''
      return { daemonRegistry, machineId, cwd }
    }
  }

  const wd = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : null
  if (typeof wd?.host === 'function') {
    try {
      const host = wd.host(session)
      const hostMachine = host?.machineId ?? (isRemoteMachineId(host?.id) && getMachineRecord(daemonRegistry, host.id) ? host.id : '')
      if (isRemoteMachineId(hostMachine)) {
        return {
          daemonRegistry,
          machineId: hostMachine.trim(),
          cwd: host?.cwd || wd.get?.(session) || session.header?.cwd || '',
        }
      }
    } catch {}
  }

  const sessionId = typeof session.id === 'string' ? session.id : ''
  const lifecycle = typeof ctx.get === 'function' ? ctx.get('sessionLifecycle') : null
  if (sessionId && typeof lifecycle?.getState === 'function') {
    try {
      const state = lifecycle.getState(sessionId)
      if (isRemoteMachineId(state?.machineId)) {
        return {
          daemonRegistry,
          machineId: state.machineId.trim(),
          cwd: (typeof wd?.get === 'function' ? wd.get(session) : '') || session.header?.cwd || '',
        }
      }
    } catch {}
  }

  const wsReg = typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : null
  if (wsReg && sessionId) {
    try {
      const ws = typeof wsReg.resolveBySession === 'function'
        ? wsReg.resolveBySession(sessionId)
        : (typeof wsReg.list === 'function'
          ? wsReg.list().find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
          : null)
      if (ws) {
        const wsEnvService = typeof ctx.get === 'function' ? ctx.get('workspaceEnvironment') : null
        if (typeof wsEnvService?.resolveEnvironment === 'function' && typeof ws.id === 'string') {
          const envHit = extractRemoteFromEnvironment(wsEnvService.resolveEnvironment(ws.id))
          if (envHit) {
            return {
              daemonRegistry,
              machineId: envHit.machineId,
              cwd: (typeof wd?.get === 'function' ? wd.get(session) : '') || envHit.path || session.header?.cwd || '',
            }
          }
        }
        if (ws.defaultEnvironmentId && typeof wsReg.environments?.get === 'function') {
          const envHit = extractRemoteFromEnvironment(wsReg.environments.get(ws.defaultEnvironmentId))
          if (envHit) {
            return {
              daemonRegistry,
              machineId: envHit.machineId,
              cwd: (typeof wd?.get === 'function' ? wd.get(session) : '') || envHit.path || session.header?.cwd || '',
            }
          }
        }
        const wsDirect = extractRemoteFromEnvironment(ws)
        if (wsDirect) {
          return {
            daemonRegistry,
            machineId: wsDirect.machineId,
            cwd: (typeof wd?.get === 'function' ? wd.get(session) : '') || wsDirect.path || session.header?.cwd || '',
          }
        }
      }
    } catch {}
  }

  return null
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

export function createRemoteBranchGit({ daemonRegistry, machineId, cwd, signal, buildGitEnv, sessionId = '' }) {
  const record = getMachineRecord(daemonRegistry, machineId)
  const status = typeof record?.status === 'string' ? record.status : ''
  const label = (typeof record?.label === 'string' && record.label) || machineId
  if (status === 'offline' || status === 'revoked' || status === 'archived') {
    throw new Error(`Remote machine "${label}" is ${status}`)
  }

  async function issuePolicy(grantTier) {
    const signer = typeof daemonRegistry.signPolicyEnvelope === 'function'
      ? daemonRegistry.signPolicyEnvelope.bind(daemonRegistry)
      : (typeof daemonRegistry.issuePolicyEnvelope === 'function' ? daemonRegistry.issuePolicyEnvelope.bind(daemonRegistry) : null)
    if (!signer) return undefined
    if (!cwd || cwd === '/') {
      throw Object.assign(new Error('Concrete workspaceRoot is required for remote branch Git RPC'), {
        code: 'MISSING_WORKSPACE_ROOT',
      })
    }
    return signer({
      machineId,
      sessionId: sessionId || 'branch-switcher',
      grantTier,
      workspaceRoot: cwd,
      writePaths: grantTier === 'read_only' ? [] : [cwd],
      allowNetwork: grantTier !== 'read_only',
      nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
      ttlMs: 30_000,
    })
  }

  async function callRpc(method, params, { timeoutMs = DEFAULT_TIMEOUT_MS, write = false } = {}) {
    if (method === 'git.checkout') {
      if (!isSafeGitRef(params?.branch)) throw new Error('Invalid branch name')
      if (params?.startPoint !== undefined && params.startPoint !== '' && !isSafeGitRef(params.startPoint)) {
        throw new Error('Invalid startPoint ref')
      }
    }
    const timeout = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
    const policyEnvelope = await issuePolicy(write ? 'workspace_write' : 'read_only')
    if (typeof daemonRegistry.invoke === 'function') {
      const raw = await daemonRegistry.invoke(machineId, method, params, {
        signal: timeout,
        timeoutMs,
        ...(policyEnvelope ? { policyEnvelope } : {}),
      })
      return unwrapRpc(raw)
    }
    if (typeof daemonRegistry.dispatchRpc === 'function') {
      let call
      if (method === 'git.status' || method === 'git.probeFact') {
        call = { domain: 'git', method, params: { repoPath: params.repoPath ?? cwd, priority: params.priority ?? 'normal' } }
      } else if (method === 'fs.stat') {
        call = { domain: 'fs', method: 'fs.stat', params: { path: params.path } }
      } else if (method === 'git.exec') {
        call = {
          domain: 'subprocess',
          method: 'subprocess.exec',
          params: {
            command: 'git',
            args: ['--no-optional-locks', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', ...(params.args ?? [])],
            cwd: params.cwd ?? cwd,
            env: stripUndefinedEnv(params.env ?? buildGitEnv()),
            timeoutMs,
            streamOutput: false,
          },
        }
      } else {
        throw Object.assign(new Error(`Unsupported RPC method: ${method}`), { code: 'UNSUPPORTED_CAPABILITY' })
      }
      const response = await daemonRegistry.dispatchRpc(machineId, {
        requestId: randomUUID(),
        ...call,
        ...(policyEnvelope ? { policyEnvelope } : {}),
      }, timeout)
      return unwrapRpc(response)
    }
    throw new Error('Daemon registry does not support RPC execution')
  }

  async function git(argv, allowed = [0], opts = {}) {
    const timeoutMs = typeof opts.timeoutMs === 'number' && opts.timeoutMs > 0 ? opts.timeoutMs : DEFAULT_TIMEOUT_MS
    const verb = argv[0] ?? ''
    const isWrite = ['switch', 'checkout', 'merge', 'fetch', 'update-ref', 'commit-tree', 'branch'].includes(verb)
    const raw = await callRpc('git.exec', {
      repoPath: cwd,
      cwd,
      args: argv,
      env: stripUndefinedEnv(buildGitEnv()),
      timeoutMs,
      raw: opts.raw === true,
    }, { timeoutMs, write: isWrite })
    if (typeof raw === 'string') {
      return { text: opts.raw ? raw : raw.trimEnd(), stderr: '', exitCode: 0 }
    }
    const exitCode = typeof raw?.exitCode === 'number' ? raw.exitCode : 0
    const stdout = typeof raw?.stdout === 'string'
      ? raw.stdout
      : (typeof raw?.text === 'string' ? raw.text : '')
    const stderr = typeof raw?.stderr === 'string' ? raw.stderr : ''
    if (!allowed.includes(exitCode)) {
      throw new Error(stderr.trim() || `git ${verb} failed (${raw?.signal ?? exitCode})`)
    }
    return {
      text: opts.raw ? stdout : stdout.trimEnd(),
      stderr: stderr.trim(),
      exitCode,
    }
  }

  async function tryStatusSummary() {
    try {
      const statusRes = await callRpc('git.status', { repoPath: cwd, cwd, priority: 'normal' })
      if (typeof statusRes?.dirtyCount === 'number') return { dirtyCount: statusRes.dirtyCount }
      if (Array.isArray(statusRes?.files)) return { dirtyCount: statusRes.files.length }
      if (typeof statusRes?.porcelain === 'string') {
        const count = statusRes.porcelain.split(/\r?\n/u).filter(line => line && !line.startsWith('# ')).length
        return { dirtyCount: count }
      }
      if (typeof statusRes?.stdout === 'string') {
        const count = statusRes.stdout.split(/\r?\n/u).filter(line => line && !line.startsWith('# ')).length
        return { dirtyCount: count }
      }
    } catch {}
    return null
  }

  async function tryListBranches() {
    if (typeof daemonRegistry.invoke !== 'function') return null
    try {
      const res = await callRpc('git.branches', { repoPath: cwd, cwd })
      if (!res || !Array.isArray(res.branches)) return null
      const current = typeof res.current === 'string' ? res.current : null
      const root = typeof res.root === 'string' && res.root ? res.root : cwd
      const branches = current
        ? [current, ...res.branches.filter(value => typeof value === 'string' && value !== current)]
        : res.branches.filter(value => typeof value === 'string')
      const summary = typeof res.dirtyCount === 'number'
        ? { dirtyCount: res.dirtyCount }
        : (await tryStatusSummary() ?? {})
      return {
        root,
        cwd,
        machineId,
        current,
        branches,
        ...summary,
        ...(res.tracking && typeof res.tracking === 'object' ? { tracking: res.tracking } : {}),
      }
    } catch (error) {
      if (UNSUPPORTED_CODES.has(error?.code)) return null
      return null
    }
  }

  async function tryCheckoutBranch(branch, { create = false, startPoint } = {}) {
    if (!isSafeGitRef(branch)) {
      throw new Error('Invalid branch name')
    }
    if (startPoint !== undefined && startPoint !== null && startPoint !== '' && !isSafeGitRef(startPoint)) {
      throw new Error('Invalid startPoint ref')
    }
    if (typeof daemonRegistry.invoke !== 'function') return null
    try {
      const res = await callRpc('git.checkout', {
        repoPath: cwd,
        cwd,
        branch,
        ...(create ? { create: true } : {}),
        ...(typeof startPoint === 'string' && startPoint ? { startPoint } : {}),
      }, { write: true })
      return { ok: true, result: res }
    } catch (error) {
      if (UNSUPPORTED_CODES.has(error?.code)) return null
      throw error
    }
  }

  async function detectInProgress(gitDir, markers) {
    try {
      const fact = await callRpc('git.probeFact', { repoPath: cwd, priority: 'normal' })
      if (fact && typeof fact.mergeInProgress === 'boolean') {
        return fact.mergeInProgress ? 'merge' : null
      }
    } catch {}
    for (const [marker, stateName] of markers) {
      const target = path.posix.join(gitDir.replaceAll('\\', '/'), marker.replaceAll('\\', '/'))
      try {
        const info = await callRpc('fs.stat', { path: target })
        if (info && info.exists !== false) return stateName
      } catch {}
    }
    return null
  }

  return {
    machineId,
    git,
    tryStatusSummary,
    tryListBranches,
    tryCheckoutBranch,
    detectInProgress,
  }
}
