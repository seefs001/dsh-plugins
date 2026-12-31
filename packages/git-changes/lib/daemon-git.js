import { randomUUID } from 'node:crypto'
import path from 'node:path'

const DEFAULT_READ_TIMEOUT_MS = 10_000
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

export async function resolveRemoteGitTarget(ctx, sessionId) {
  const daemonRegistry = getDaemonRegistry(ctx)
  if (!daemonRegistry || typeof sessionId !== 'string' || !sessionId) return null

  const live = ctx.get?.('sessions')?.get?.(sessionId) ?? ctx.get?.('agents')?.get?.(sessionId)?.session ?? null
  const wd = ctx.get?.('workingDirectory')
  const liveCwd = (live && wd?.get?.(live)) || live?.header?.cwd || ''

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
      if (isRemoteMachineId(candidate)) {
        return {
          daemonRegistry,
          machineId: candidate.trim(),
          cwd: liveCwd || live.environment?.path || live.header?.environment?.path || '',
        }
      }
    }
    if (typeof wd?.host === 'function') {
      try {
        const host = wd.host(live)
        const hostMachine = host?.machineId ?? (isRemoteMachineId(host?.id) && getMachineRecord(daemonRegistry, host.id) ? host.id : '')
        if (isRemoteMachineId(hostMachine)) {
          return { daemonRegistry, machineId: hostMachine.trim(), cwd: host?.cwd || liveCwd }
        }
      } catch {}
    }
  }

  const lifecycle = ctx.get?.('sessionLifecycle')
  if (typeof lifecycle?.getState === 'function') {
    try {
      const state = lifecycle.getState(sessionId)
      if (isRemoteMachineId(state?.machineId)) {
        return { daemonRegistry, machineId: state.machineId.trim(), cwd: liveCwd }
      }
    } catch {}
  }

  const wsReg = ctx.get?.('workspaceRegistry')
  if (wsReg) {
    try {
      const ws = typeof wsReg.resolveBySession === 'function'
        ? wsReg.resolveBySession(sessionId)
        : (typeof wsReg.list === 'function'
          ? wsReg.list().find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
          : null)
      if (ws) {
        const wsEnvService = ctx.get?.('workspaceEnvironment')
        if (typeof wsEnvService?.resolveEnvironment === 'function' && typeof ws.id === 'string') {
          const hit = extractRemoteFromEnvironment(wsEnvService.resolveEnvironment(ws.id))
          if (hit) return { daemonRegistry, machineId: hit.machineId, cwd: liveCwd || hit.path }
        }
        if (ws.defaultEnvironmentId && typeof wsReg.environments?.get === 'function') {
          const hit = extractRemoteFromEnvironment(wsReg.environments.get(ws.defaultEnvironmentId))
          if (hit) return { daemonRegistry, machineId: hit.machineId, cwd: liveCwd || hit.path }
        }
        const wsDirect = extractRemoteFromEnvironment(ws)
        if (wsDirect) return { daemonRegistry, machineId: wsDirect.machineId, cwd: liveCwd || wsDirect.path }
      }
    } catch {}
  }

  try {
    const record = await ctx.get?.('sessionQuery')?.readSession?.(sessionId)
    if (record) {
      let cwd = record.session?.cwd || ''
      let machineId = record.session?.machineId || record.session?.remoteMachineId || ''
      for (const event of record.events ?? []) {
        if (event?.type === 'workspace-root/change') {
          if (typeof event.data?.cwd === 'string' && event.data.cwd) cwd = event.data.cwd
          if (isRemoteMachineId(event.data?.machineId)) machineId = event.data.machineId.trim()
        }
      }
      if (isRemoteMachineId(machineId)) {
        return { daemonRegistry, machineId: machineId.trim(), cwd: liveCwd || cwd }
      }
    }
  } catch {}

  return null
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

export function createRemoteChangesGit({ daemonRegistry, machineId, cwd, buildGitEnv, OpError, sessionId = '' }) {
  const record = getMachineRecord(daemonRegistry, machineId)
  const status = typeof record?.status === 'string' ? record.status : ''
  const label = (typeof record?.label === 'string' && record.label) || machineId
  if (status === 'offline' || status === 'revoked' || status === 'archived') {
    throw new OpError(503, `Remote machine "${label}" is ${status}`)
  }

  async function issuePolicy(workspaceRoot, grantTier) {
    const signer = typeof daemonRegistry.signPolicyEnvelope === 'function'
      ? daemonRegistry.signPolicyEnvelope.bind(daemonRegistry)
      : (typeof daemonRegistry.issuePolicyEnvelope === 'function' ? daemonRegistry.issuePolicyEnvelope.bind(daemonRegistry) : null)
    if (!signer) return undefined
    const resolvedRoot = workspaceRoot || cwd
    if (!resolvedRoot || resolvedRoot === '/') {
      throw new OpError(400, 'Concrete workspaceRoot is required for remote Git RPC')
    }
    return signer({
      machineId,
      sessionId: sessionId || 'git-changes',
      grantTier,
      workspaceRoot: resolvedRoot,
      writePaths: grantTier === 'read_only' ? [] : [resolvedRoot],
      allowNetwork: grantTier !== 'read_only',
      nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
      ttlMs: 30_000,
    })
  }

  async function callRpc(method, params, { timeoutMs = DEFAULT_READ_TIMEOUT_MS, signal, write = false } = {}) {
    if (method === 'git.diff' && params?.baseRef !== undefined && params.baseRef !== '' && !isSafeGitRef(params.baseRef)) {
      throw new OpError(400, 'Invalid baseRef')
    }
    const combined = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
      : AbortSignal.timeout(timeoutMs)
    const policyEnvelope = await issuePolicy(params.repoPath ?? params.cwd ?? cwd, write ? 'workspace_write' : 'read_only')
    if (typeof daemonRegistry.invoke === 'function') {
      const raw = await daemonRegistry.invoke(machineId, method, params, {
        signal: combined,
        timeoutMs,
        ...(policyEnvelope ? { policyEnvelope } : {}),
      })
      return unwrapRpc(raw)
    }
    if (typeof daemonRegistry.dispatchRpc === 'function') {
      let call
      if (method === 'git.status' || method === 'git.probeFact') {
        call = { domain: 'git', method, params: { repoPath: params.repoPath ?? cwd, priority: params.priority ?? 'normal' } }
      } else if (method === 'git.diff') {
        call = {
          domain: 'git',
          method: 'git.diff',
          params: {
            repoPath: params.repoPath ?? cwd,
            ...(params.baseRef ? { baseRef: params.baseRef } : {}),
            ...(typeof params.staged === 'boolean' ? { staged: params.staged } : {}),
            priority: params.priority ?? 'normal',
          },
        }
      } else if (method === 'fs.stat') {
        call = { domain: 'fs', method: 'fs.stat', params: { path: params.path } }
      } else if (method === 'git.exec') {
        call = {
          domain: 'subprocess',
          method: 'subprocess.exec',
          params: {
            command: 'git',
            args: ['--no-optional-locks', ...(params.args ?? [])],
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
      }, combined)
      return unwrapRpc(response)
    }
    throw new OpError(503, 'Daemon registry does not support RPC execution')
  }

  async function runGit(repoCwd, args, { timeoutMs = DEFAULT_READ_TIMEOUT_MS, allowedCodes = [0], signal } = {}) {
    const verb = args[0] ?? ''
    const isWrite = ['add', 'reset', 'commit', 'push', 'branch', 'checkout', 'restore'].includes(verb)
    const combined = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
      : AbortSignal.timeout(timeoutMs)
    try {
      const raw = await callRpc('git.exec', {
        repoPath: repoCwd,
        cwd: repoCwd,
        args,
        env: stripUndefinedEnv(buildGitEnv()),
        timeoutMs,
      }, { timeoutMs, signal: combined, write: isWrite })
      if (typeof raw === 'string') return { stdout: raw, stderr: '', exitCode: 0 }
      const exitCode = typeof raw?.exitCode === 'number' ? raw.exitCode : 0
      const stdout = typeof raw?.stdout === 'string'
        ? raw.stdout
        : (typeof raw?.text === 'string' ? raw.text : '')
      const stderr = typeof raw?.stderr === 'string' ? raw.stderr : ''
      if (allowedCodes.includes(exitCode)) {
        return { stdout, stderr, exitCode }
      }
      const detail = stderr.trim() || stdout.trim() || `git ${verb} failed (${exitCode})`
      throw new OpError(409, detail)
    } catch (error) {
      if (error instanceof OpError) throw error
      if (combined.aborted) throw new OpError(504, `git ${verb} timed out or was cancelled`)
      throw new OpError(409, error?.message || `git ${verb} failed`)
    }
  }

  async function checkInProgressMarkers(repoRoot, gitDir, markers, signal) {
    try {
      const fact = await callRpc('git.probeFact', { repoPath: repoRoot, priority: 'normal' }, { signal })
      if (fact && typeof fact.mergeInProgress === 'boolean') {
        return fact.mergeInProgress
      }
    } catch {}
    for (const marker of markers) {
      const target = path.posix.join(gitDir.replaceAll('\\', '/'), marker.replaceAll('\\', '/'))
      try {
        const info = await callRpc('fs.stat', { path: target }, { signal })
        if (info && info.exists !== false) return true
      } catch {}
    }
    return false
  }

  async function statFile(repoRoot, relPath, signal) {
    const target = path.posix.join(repoRoot.replaceAll('\\', '/'), relPath.replaceAll('\\', '/'))
    try {
      const info = await callRpc('fs.stat', { path: target }, { signal })
      if (!info || info.exists === false) return null
      return info
    } catch {
      return null
    }
  }

  async function fetchDiff(repoRoot, { baseRef, staged = false, filePath, signal } = {}) {
    if (baseRef !== undefined && baseRef !== null && baseRef !== '' && !isSafeGitRef(baseRef)) {
      throw new OpError(400, 'Invalid baseRef')
    }
    if (!filePath) {
      try {
        const res = await callRpc('git.diff', {
          repoPath: repoRoot,
          cwd: repoRoot,
          ...(baseRef ? { baseRef } : {}),
          staged,
          priority: 'normal',
        }, { signal })
        if (typeof res === 'string') return res
        if (typeof res?.diff === 'string') return res.diff
        if (typeof res?.stdout === 'string') return res.stdout
      } catch (error) {
        if (!UNSUPPORTED_CODES.has(error?.code) && error?.code !== 'DAEMON_RPC_ERROR') {
          throw error
        }
      }
    }
    const args = ['diff', '--no-color']
    if (staged) args.push('--cached')
    if (baseRef) args.push(baseRef)
    if (filePath) args.push('--', filePath)
    return (await runGit(repoRoot, args, { signal })).stdout
  }

  async function fetchStatus(repoRoot, { signal } = {}) {
    try {
      return await callRpc('git.status', { repoPath: repoRoot, cwd: repoRoot, priority: 'normal' }, { signal })
    } catch {
      return null
    }
  }

  return {
    machineId,
    runGit,
    checkInProgressMarkers,
    statFile,
    fetchDiff,
    fetchStatus,
  }
}
