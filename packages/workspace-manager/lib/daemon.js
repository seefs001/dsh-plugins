import { randomUUID } from 'node:crypto'
import { posix } from 'node:path'

const REMOTE_RPC_TIMEOUT_MS = 10_000
const REMOTE_GIT_TIMEOUT_MS = 6_000

export function readOptionalService(ctx, key) {
  if (!ctx || typeof ctx !== 'object' || typeof key !== 'string' || !key) return null
  if (typeof ctx.get === 'function') {
    try {
      const hit = ctx.get(key)
      if (hit != null) return hit
    } catch {}
    try {
      if (typeof ctx.inject === 'function' && typeof ctx.provide === 'function') return null
    } catch {
      return null
    }
  }
  try {
    return Object.hasOwn(ctx, key) ? (ctx[key] ?? null) : null
  } catch {
    return null
  }
}

export function getDaemonRegistry(ctx) {
  return readOptionalService(ctx, 'daemonRegistry')
}

export function isRemoteMachineId(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed !== 'local'
}

export function getMachineRecord(registry, machineId) {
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

export function getMachineMetadata(registry, machineId) {
  const record = getMachineRecord(registry, machineId)
  const rawStatus = typeof record?.status === 'string' && record.status
    ? record.status
    : (record?.online === true ? 'online' : (record?.online === false ? 'offline' : 'unknown'))
  const machineOnline = rawStatus === 'online' || record?.online === true
  const machineLabel = (typeof record?.label === 'string' && record.label.trim())
    || (typeof record?.name === 'string' && record.name.trim())
    || machineId
  return {
    machineId,
    machineLabel,
    machineStatus: rawStatus,
    machineOnline,
    ...(typeof record?.platform === 'string' ? { platform: record.platform } : {}),
    ...(typeof record?.arch === 'string' ? { arch: record.arch } : {}),
    ...(typeof record?.rttMs === 'number' && Number.isFinite(record.rttMs) ? { rttMs: record.rttMs } : {}),
  }
}

export function listMachinesSnapshot(ctx) {
  const registry = getDaemonRegistry(ctx)
  if (!registry || typeof registry.listMachines !== 'function') return []
  let raw = []
  try {
    const listed = registry.listMachines()
    if (Array.isArray(listed)) raw = listed
  } catch {
    return []
  }
  return raw
    .filter(item => item && typeof (item.machineId ?? item.id) === 'string')
    .map(item => {
      const id = item.machineId ?? item.id
      const status = typeof item.status === 'string' && item.status
        ? item.status
        : (item.online === true ? 'online' : (item.online === false ? 'offline' : 'unknown'))
      return {
        machineId: id,
        label: (typeof item.label === 'string' && item.label.trim()) || (typeof item.name === 'string' && item.name.trim()) || id,
        status,
        online: status === 'online' || item.online === true,
        ...(typeof item.lifecycle === 'string' ? { lifecycle: item.lifecycle } : {}),
        ...(typeof item.platform === 'string' ? { platform: item.platform } : {}),
        ...(typeof item.arch === 'string' ? { arch: item.arch } : {}),
        ...(Array.isArray(item.tags) ? { tags: [...item.tags] } : {}),
        ...(typeof item.rttMs === 'number' && Number.isFinite(item.rttMs) ? { rttMs: item.rttMs } : {}),
      }
    })
}

export function extractRemoteResource(resource) {
  if (!resource || typeof resource !== 'object') return null
  const kind = typeof resource.kind === 'string' ? resource.kind : ''
  const machineId = typeof resource.machineId === 'string'
    ? resource.machineId.trim()
    : (typeof resource.remoteMachineId === 'string' ? resource.remoteMachineId.trim() : '')
  if (!isRemoteMachineId(machineId)) return null
  if (kind && kind !== 'daemon_dir' && kind !== 'ephemeral_sandbox' && kind !== 'dir') return null
  const remotePath = typeof resource.path === 'string'
    ? resource.path
    : (typeof resource.remotePath === 'string' ? resource.remotePath : '')
  return {
    isRemote: true,
    kind: kind || 'daemon_dir',
    machineId,
    path: remotePath,
    ...(typeof resource.label === 'string' && resource.label ? { label: resource.label } : {}),
    ...(typeof resource.providerId === 'string' ? { providerId: resource.providerId } : {}),
    ...(typeof resource.destroyEpoch === 'number' ? { destroyEpoch: resource.destroyEpoch } : {}),
  }
}

export function resolveEnvironmentRemote(env) {
  if (!env || typeof env !== 'object') return null
  const direct = extractRemoteResource(env)
  if (direct) return direct
  const resources = Array.isArray(env.resources) ? env.resources : []
  for (const res of resources) {
    const hit = extractRemoteResource(res)
    if (hit) return hit
  }
  return null
}

export function resolveWorkspaceRemote(ctx, workspace) {
  if (!workspace || typeof workspace !== 'object') return null
  const wsEnvService = typeof ctx?.get === 'function' ? ctx.get('workspaceEnvironment') : null
  if (wsEnvService && typeof wsEnvService.resolveEnvironment === 'function' && typeof workspace.id === 'string') {
    try {
      const envRes = extractRemoteResource(wsEnvService.resolveEnvironment(workspace.id))
      if (envRes) return envRes
    } catch {}
  }
  const envId = workspace.defaultEnvironmentId
  const wsReg = readOptionalService(ctx, 'workspaceRegistry')
  if (envId && typeof wsReg?.environments?.get === 'function') {
    try {
      const env = wsReg.environments.get(envId)
      const hit = resolveEnvironmentRemote(env)
      if (hit) return hit
    } catch {}
  }
  if (workspace.environment) {
    const hit = resolveEnvironmentRemote(workspace.environment)
    if (hit) return hit
  }
  if (workspace.resource) {
    const hit = extractRemoteResource(workspace.resource)
    if (hit) return hit
  }
  return extractRemoteResource(workspace)
}

export function resolveSessionRemote(ctx, sessionId, liveSession = null) {
  const live = liveSession
    ?? (typeof ctx?.get === 'function' ? ctx.get('sessions')?.get?.(sessionId) : null)
    ?? (typeof ctx?.get === 'function' ? ctx.get('agents')?.get?.(sessionId)?.session : null)
    ?? null
  if (live) {
    const directCandidates = [
      live.machineId,
      live.remoteMachineId,
      live.header?.machineId,
      live.header?.remoteMachineId,
      live.environment?.machineId,
      live.header?.environment?.machineId,
      live.host?.machineId,
    ]
    for (const candidate of directCandidates) {
      if (isRemoteMachineId(candidate)) {
        const cwd = (typeof ctx?.get === 'function' ? ctx.get('workingDirectory')?.get?.(live) : '')
          || live.header?.cwd
          || live.environment?.path
          || live.header?.environment?.path
          || ''
        return { isRemote: true, kind: 'daemon_dir', machineId: candidate.trim(), path: cwd }
      }
    }
    const wd = typeof ctx?.get === 'function' ? ctx.get('workingDirectory') : null
    if (typeof wd?.host === 'function') {
      try {
        const host = wd.host(live)
        const hostMachine = host?.machineId ?? (isRemoteMachineId(host?.id) && getMachineRecord(getDaemonRegistry(ctx), host.id) ? host.id : '')
        if (isRemoteMachineId(hostMachine)) {
          return {
            isRemote: true,
            kind: 'daemon_dir',
            machineId: hostMachine.trim(),
            path: host?.cwd || wd.get?.(live) || live.header?.cwd || '',
          }
        }
      } catch {}
    }
  }
  const lifecycle = typeof ctx?.get === 'function' ? ctx.get('sessionLifecycle') : null
  if (sessionId && typeof lifecycle?.getState === 'function') {
    try {
      const state = lifecycle.getState(sessionId)
      if (isRemoteMachineId(state?.machineId)) {
        return { isRemote: true, kind: 'daemon_dir', machineId: state.machineId.trim(), path: '' }
      }
    } catch {}
  }
  const wsReg = readOptionalService(ctx, 'workspaceRegistry')
  if (wsReg && typeof sessionId === 'string' && sessionId) {
    try {
      const ws = typeof wsReg.resolveBySession === 'function'
        ? wsReg.resolveBySession(sessionId)
        : (typeof wsReg.list === 'function'
          ? wsReg.list().find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
          : null)
      if (ws) {
        const remote = resolveWorkspaceRemote(ctx, ws)
        if (remote) return remote
      }
    } catch {}
  }
  return null
}

function unwrapRpcResult(response) {
  if (!response || typeof response !== 'object') return response
  if (response.ok === false) {
    const err = response.error ?? response
    const message = typeof err?.message === 'string' ? err.message : 'Remote daemon RPC failed'
    throw Object.assign(new Error(message), {
      code: typeof err?.code === 'string' ? err.code : 'DAEMON_RPC_ERROR',
      retryable: Boolean(err?.retryable),
    })
  }
  if (response.ok === true && 'result' in response) {
    const result = response.result
    if (result && typeof result === 'object') {
      if (result.kind === 'json' && typeof result.payloadJson === 'string') {
        try { return JSON.parse(result.payloadJson) } catch { return { raw: result.payloadJson } }
      }
      if (result.kind === 'git_probe_fact') return result.fact
      if (result.kind === 'fs_read') return result
      if (result.kind === 'subprocess_exit') return result
      if (result.kind === 'ack') return { ok: true }
    }
    return result
  }
  return response
}

async function buildPolicyIfAvailable(registry, machineId, workspaceRoot, grantTier = 'read_only') {
  const signer = typeof registry?.signPolicyEnvelope === 'function'
    ? registry.signPolicyEnvelope.bind(registry)
    : (typeof registry?.issuePolicyEnvelope === 'function' ? registry.issuePolicyEnvelope.bind(registry) : null)
  if (!signer) return undefined
  if (!workspaceRoot || workspaceRoot === '/') {
    throw Object.assign(new Error('Concrete workspaceRoot is required to sign workspace-manager policy envelope'), {
      code: 'MISSING_WORKSPACE_ROOT',
    })
  }
  return signer({
    machineId,
    sessionId: 'workspace-manager',
    grantTier,
    workspaceRoot,
    writePaths: grantTier === 'read_only' ? [] : [workspaceRoot],
    allowNetwork: false,
    nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
    ttlMs: 30_000,
  })
}

function mapToDispatchCall(method, params) {
  if (method === 'fs.stat') {
    return { domain: 'fs', method: 'fs.stat', params: { path: params.path } }
  }
  if (method === 'fs.readdir' || method === 'fs.listDir') {
    return {
      domain: 'fs',
      method: 'fs.listDir',
      params: { path: params.path, ...(params.limit !== undefined ? { limit: params.limit } : {}) },
    }
  }
  if (method === 'fs.mkdir') {
    return {
      domain: 'subprocess',
      method: 'subprocess.exec',
      params: { command: 'mkdir', args: ['-p', '--', params.path], cwd: posix.dirname(params.path || '/') || '/', streamOutput: false },
    }
  }
  if (method === 'git.probeFact') {
    return { domain: 'git', method: 'git.probeFact', params: { repoPath: params.repoPath ?? params.cwd, priority: params.priority ?? 'normal' } }
  }
  if (method === 'git.status') {
    return { domain: 'git', method: 'git.status', params: { repoPath: params.repoPath ?? params.cwd, priority: params.priority ?? 'normal' } }
  }
  if (method === 'worktree.remove') {
    return { domain: 'worktree', method: 'worktree.remove', params }
  }
  if (method === 'git.exec') {
    return {
      domain: 'subprocess',
      method: 'subprocess.exec',
      params: {
        command: 'git',
        args: ['--no-optional-locks', ...(Array.isArray(params.args) ? params.args : [])],
        cwd: params.cwd ?? params.repoPath ?? '/',
        timeoutMs: params.timeoutMs ?? REMOTE_GIT_TIMEOUT_MS,
        streamOutput: false,
      },
    }
  }
  const domain = method.includes('.') ? method.split('.')[0] : 'fs'
  return { domain, method, params }
}

export async function invokeDaemon(registry, machineId, method, params = {}, options = {}) {
  if (!registry || !isRemoteMachineId(machineId)) {
    throw Object.assign(new Error('Daemon registry unavailable'), { code: 'DAEMON_REGISTRY_UNAVAILABLE' })
  }
  const signal = options.signal ?? AbortSignal.timeout(options.timeoutMs ?? REMOTE_RPC_TIMEOUT_MS)
  const grantTier = method === 'fs.mkdir' || method === 'worktree.remove' ? 'workspace_write' : 'read_only'
  const workspaceRoot = params.repoPath ?? params.cwd ?? params.path ?? ''
  const policyEnvelope = options.policyEnvelope ?? await buildPolicyIfAvailable(registry, machineId, workspaceRoot, grantTier)
  if (typeof registry.invoke === 'function') {
    const raw = await registry.invoke(machineId, method, params, {
      signal,
      ...(options.timeoutMs ? { timeoutMs: options.timeoutMs } : {}),
      ...(policyEnvelope ? { policyEnvelope } : {}),
    })
    return unwrapRpcResult(raw)
  }
  if (typeof registry.dispatchRpc === 'function') {
    const call = mapToDispatchCall(method, params)
    const response = await registry.dispatchRpc(machineId, {
      requestId: randomUUID(),
      ...call,
      ...(policyEnvelope ? { policyEnvelope } : {}),
    }, signal)
    return unwrapRpcResult(response)
  }
  throw Object.assign(new Error('Daemon registry does not support RPC invocation'), { code: 'UNSUPPORTED_CAPABILITY' })
}

export async function remoteStat(registry, machineId, remotePath, options = {}) {
  try {
    const raw = await invokeDaemon(registry, machineId, 'fs.stat', { path: remotePath }, options)
    if (!raw || raw.exists === false) {
      return { exists: false, isDirectory: false, isFile: false, type: null, canonical: null, code: 'ENOENT' }
    }
    const kind = raw.type ?? raw.kind ?? (raw.isDirectory ? 'directory' : (raw.isFile ? 'file' : null))
    const isDirectory = kind === 'directory' || raw.isDirectory === true
    const isFile = kind === 'file' || raw.isFile === true
    const canonical = (typeof raw.realpath === 'string' && raw.realpath)
      || (typeof raw.canonicalPath === 'string' && raw.canonicalPath)
      || (typeof raw.path === 'string' && raw.path)
      || remotePath
    return {
      exists: true,
      isDirectory,
      isFile,
      type: isDirectory ? 'directory' : (isFile ? 'file' : 'other'),
      canonical,
    }
  } catch (error) {
    const code = error?.code ?? ''
    if (code === 'ENOENT' || code === 'NOT_FOUND') {
      return { exists: false, isDirectory: false, isFile: false, type: null, canonical: null, code: 'ENOENT' }
    }
    if (code === 'ENOTDIR') {
      return { exists: true, isDirectory: false, isFile: false, type: 'other', canonical: null, code: 'ENOTDIR' }
    }
    throw error
  }
}

export async function remoteReaddir(registry, machineId, remotePath, options = {}) {
  const raw = await invokeDaemon(registry, machineId, 'fs.readdir', { path: remotePath }, options)
  const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.entries) ? raw.entries : [])
  return list
    .map(item => {
      if (typeof item === 'string') return { name: item, type: 'unknown' }
      if (!item || typeof item !== 'object' || typeof item.name !== 'string') return null
      const kind = item.type ?? item.kind ?? (item.isDirectory ? 'directory' : (item.isFile ? 'file' : 'other'))
      return { name: item.name, type: kind === 'directory' ? 'directory' : (kind === 'file' ? 'file' : 'other') }
    })
    .filter(Boolean)
}

export async function remoteMkdir(registry, machineId, remotePath, options = {}) {
  return invokeDaemon(registry, machineId, 'fs.mkdir', { path: remotePath, recursive: true }, options)
}

export async function remoteRunGit(registry, machineId, cwd, args, options = {}) {
  const raw = await invokeDaemon(registry, machineId, 'git.exec', {
    repoPath: cwd,
    cwd,
    args,
    timeoutMs: options.timeoutMs ?? REMOTE_GIT_TIMEOUT_MS,
  }, options)
  if (typeof raw === 'string') return { stdout: raw, stderr: '', exitCode: 0 }
  const exitCode = typeof raw?.exitCode === 'number' ? raw.exitCode : 0
  const stdout = typeof raw?.stdout === 'string' ? raw.stdout : (typeof raw?.text === 'string' ? raw.text : '')
  const stderr = typeof raw?.stderr === 'string' ? raw.stderr : ''
  if (exitCode !== 0) {
    throw Object.assign(new Error(stderr.trim() || `git ${args[0]} failed (${exitCode})`), { exitCode, stdout, stderr })
  }
  return { stdout, stderr, exitCode }
}

export async function remoteInspectWorktree(registry, machineId, cwd) {
  try {
    const rev = await remoteRunGit(registry, machineId, cwd, [
      'rev-parse', '--git-dir', '--git-common-dir', '--abbrev-ref', 'HEAD',
    ])
    const lines = rev.stdout.trim().split(/\r?\n/u)
    const [gitDir, commonDir, branch] = lines
    if (!gitDir || !commonDir) return { linked: false, clean: false, branch: '' }
    const absGitDir = posix.resolve(cwd, gitDir)
    const absCommonDir = posix.resolve(cwd, commonDir)
    if (absGitDir === absCommonDir) return { linked: false, clean: false, branch: '' }
    let clean = false
    try {
      const status = await remoteRunGit(registry, machineId, cwd, ['status', '--porcelain=v1'])
      clean = status.stdout.trim().length === 0
    } catch {
      clean = false
    }
    return {
      linked: true,
      clean,
      branch: branch || '',
      mainRoot: posix.dirname(absCommonDir),
    }
  } catch {
    return { linked: false, clean: false, branch: '' }
  }
}

export async function remoteRemoveWorktree(registry, machineId, mainRoot, targetPath) {
  try {
    await invokeDaemon(registry, machineId, 'worktree.remove', {
      repoPath: mainRoot,
      worktreePath: targetPath,
    })
    return
  } catch (error) {
    if (error?.code && error.code !== 'UNSUPPORTED_CAPABILITY' && error.code !== 'METHOD_NOT_FOUND') {
      throw error
    }
  }
  await remoteRunGit(registry, machineId, mainRoot, ['worktree', 'remove', targetPath])
}
