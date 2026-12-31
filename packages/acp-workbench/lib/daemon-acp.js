import { randomBytes, randomUUID } from 'node:crypto'
import { posix } from 'node:path'
import { resolveAdapter } from './adapters.js'
import { getDshHomeDir } from './dsh-fs.js'
import {
  accountFromAuthStatus,
  buildClaudeSubscription,
  normalizeAntigravityUsage,
  normalizeCodexRateLimits,
  normalizeGrokCliUsage,
  normalizePiUsage,
} from './subscription.js'

export const ACP_RO_URI_ROOT = 'dshfs://ro/acp'
const DEFAULT_RPC_TIMEOUT_MS = 30_000
const DEFAULT_POLICY_TTL_MS = 15 * 60_000
const DEFAULT_REVERSE_MCP_TTL_MS = 15 * 60_000
const MAX_PATH_CHARS = 4096
const MAX_ADDITIONAL_DIRS = 32
const BRANCH_RE = /^[A-Za-z0-9._/-]{1,120}$/u

function cleanString(value, maxLen = 256) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed || trimmed.includes('\0')) return ''
  return trimmed.slice(0, maxLen)
}

function getOptionalService(source, key) {
  if (!source || typeof source !== 'object') return null
  if (typeof source.get === 'function') {
    try {
      const value = source.get(key)
      if (value && typeof value === 'object') return value
    } catch {}
  }
  try {
    const direct = Reflect.get(source, key)
    if (direct && typeof direct === 'object') return direct
  } catch {}
  return null
}

export function hubAcpRoUri(subpath = '') {
  const clean = typeof subpath === 'string'
    ? subpath.replace(/^\/+/u, '').replace(/\/+$/u, '')
    : ''
  return clean ? `${ACP_RO_URI_ROOT}/${clean}` : ACP_RO_URI_ROOT
}

export function isRemoteMachineId(value) {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return Boolean(trimmed) && trimmed.toLowerCase() !== 'local'
}

export function normalizeMachineId(value) {
  return isRemoteMachineId(value) ? value.trim() : null
}

const cordisDenied = Symbol('cordisDenied')

function readServiceProbe(value, key) {
  try {
    return value[key]
  } catch {
    return cordisDenied
  }
}

function isCordisContext(value) {
  if (!value || typeof value !== 'object') return false
  try {
    return typeof value.get === 'function'
      && typeof value.inject === 'function'
      && typeof value.provide === 'function'
  } catch {
    return false
  }
}

function firstFnProbe(value, keys) {
  for (const key of keys) {
    const got = readServiceProbe(value, key)
    if (got === cordisDenied) return cordisDenied
    if (typeof got === 'function') return true
  }
  return false
}

function objectProbe(value, key) {
  const got = readServiceProbe(value, key)
  if (got === cordisDenied) return cordisDenied
  return Boolean(got && typeof got === 'object')
}

function resolveOptionalService(source, key, predicate) {
  if (!source || typeof source !== 'object') return null
  if (isCordisContext(source)) {
    const svc = getOptionalService(source, key)
    return predicate(svc) ? svc : null
  }
  if (predicate(source)) return source
  const svc = getOptionalService(source, key)
  return predicate(svc) ? svc : null
}

const DAEMON_REGISTRY_FN_KEYS = [
  'dispatchRpc',
  'openRpcStream',
  'listMachines',
  'getMachine',
  'invoke',
  'call',
  'rpc',
  'request',
]
const DAEMON_REGISTRY_OBJECT_KEYS = ['acp', 'fs', 'worktree', 'git']
const SESSION_LEASE_FN_KEYS = [
  'acquireLease',
  'beginHandoff',
  'activateLease',
  'activateWorkerLease',
  'drainWal',
  'drainWalEntries',
  'fenceLease',
  'fenceAndReclaim',
  'getLeaseState',
]

export function isDaemonRegistryLike(value) {
  if (!value || typeof value !== 'object') return false
  const fn = firstFnProbe(value, DAEMON_REGISTRY_FN_KEYS)
  if (fn === cordisDenied) return false
  if (fn) return true
  for (const key of DAEMON_REGISTRY_OBJECT_KEYS) {
    const obj = objectProbe(value, key)
    if (obj === cordisDenied) return false
    if (obj) return true
  }
  return false
}

export function resolveDaemonRegistry(source) {
  return resolveOptionalService(source, 'daemonRegistry', isDaemonRegistryLike)
}

export function isSessionLeaseLike(value) {
  if (!value || typeof value !== 'object') return false
  const fn = firstFnProbe(value, SESSION_LEASE_FN_KEYS)
  if (fn === cordisDenied) return false
  return fn === true
}

export function resolveSessionLease(source) {
  return resolveOptionalService(source, 'sessionLease', isSessionLeaseLike)
}

export function resolveCoreDshFs(source) {
  const svc = getOptionalService(source, 'dshFs')
  if (!svc) return null
  if (typeof svc.registerSubpath !== 'function' && typeof svc.read !== 'function' && typeof svc.handleRemoteRequest !== 'function') {
    return null
  }
  return svc
}

export function registerCoreDshFsAcpRo(source) {
  const dshFs = resolveCoreDshFs(source)
  if (!dshFs || typeof dshFs.registerSubpath !== 'function') return () => {}
  try {
    const disposer = dshFs.registerSubpath({
      area: 'ro',
      subpath: 'acp',
      validateWrite: () => ({
        ok: false,
        code: 'DSH_FS_FORBIDDEN',
        message: 'dshfs://ro/acp is Hub-authoritative and read-only',
      }),
    })
    return typeof disposer === 'function' ? disposer : () => {}
  } catch {
    return () => {}
  }
}

export function isRunnerCapableMachine(machine) {
  if (!machine || typeof machine !== 'object') return false
  if (typeof machine.profile === 'string' && machine.profile.trim().toLowerCase() === 'runner') return true
  if (machine.acp === true) return true
  if (machine.capabilities && typeof machine.capabilities === 'object') {
    if (Array.isArray(machine.capabilities)) {
      if (machine.capabilities.some(cap => cap === 'acp' || cap === 'acp.run' || cap === 'runner')) return true
    } else {
      if (machine.capabilities.acp === true || machine.capabilities.runner === true) return true
      if (Array.isArray(machine.capabilities.executionTiers) && machine.capabilities.executionTiers.includes('runner')) return true
      if (Array.isArray(machine.capabilities.detectedAcpEngines) && machine.capabilities.detectedAcpEngines.length > 0) return true
    }
  }
  const perms = [
    ...(Array.isArray(machine.permissions) ? machine.permissions : []),
    ...(Array.isArray(machine.permissionCeiling) ? machine.permissionCeiling : []),
  ]
  return perms.includes('acp.run')
}

export function getMachineRecord(registry, machineId) {
  const resolved = resolveDaemonRegistry(registry)
  const id = normalizeMachineId(machineId)
  if (!resolved || !id) return null
  if (typeof resolved.getMachine === 'function') {
    try {
      const hit = resolved.getMachine(id)
      if (hit && typeof hit === 'object') return hit
    } catch {}
  }
  if (typeof resolved.listMachines === 'function') {
    try {
      const list = resolved.listMachines()
      if (Array.isArray(list)) {
        return list.find(item => item && (item.machineId === id || item.id === id)) ?? null
      }
    } catch {}
  }
  return null
}

function summarizeMachineRecord(record, fallbackId) {
  const machineId = cleanString(record?.machineId ?? record?.id ?? fallbackId, 128)
  const rawStatus = cleanString(record?.status, 32)
    || (record?.online === true ? 'online' : (record?.online === false ? 'offline' : 'unknown'))
  const online = rawStatus === 'online' || record?.online === true
  const profile = cleanString(record?.profile, 32) || (isRunnerCapableMachine(record) ? 'runner' : 'exec')
  const capabilities = record?.capabilities && typeof record.capabilities === 'object'
    ? structuredClone(record.capabilities)
    : {}
  return {
    machineId,
    label: cleanString(record?.label ?? record?.name, 128) || machineId,
    profile,
    status: rawStatus,
    online,
    acpCapable: isRunnerCapableMachine(record),
    capabilities,
    tags: Array.isArray(record?.tags) ? record.tags.filter(t => typeof t === 'string' && t.trim()) : [],
    ...(typeof record?.reverseMcpEndpoint === 'string' && record.reverseMcpEndpoint.trim()
      ? { reverseMcpEndpoint: record.reverseMcpEndpoint.trim() }
      : {}),
  }
}

export function listRunnerMachines(source) {
  const registry = resolveDaemonRegistry(source)
  if (!registry || typeof registry.listMachines !== 'function') return []
  try {
    const items = registry.listMachines()
    if (!Array.isArray(items)) return []
    return items
      .filter(item => item && isRemoteMachineId(item.machineId ?? item.id) && isRunnerCapableMachine(item))
      .map(item => summarizeMachineRecord(item, item.machineId ?? item.id))
  } catch {
    return []
  }
}

export function assertRunnerMachine(source, machineId, { requireOnline = true } = {}) {
  const registry = resolveDaemonRegistry(source)
  const id = normalizeMachineId(machineId)
  if (!id) throw new Error('A remote machineId is required')
  if (!registry) throw new Error(`Daemon registry is unavailable for remote machine "${id}"`)
  const record = getMachineRecord(registry, id)
  if (!record) return { registry, machineId: id, record: null, summary: summarizeMachineRecord({ machineId: id, profile: 'runner', status: 'online', capabilities: { acp: true } }, id) }
  const summary = summarizeMachineRecord(record, id)
  if (requireOnline && (summary.status === 'offline' || summary.status === 'revoked' || summary.status === 'archived')) {
    throw new Error(`Remote machine "${summary.label}" is ${summary.status}`)
  }
  const explicitDisable = record.capabilities && !Array.isArray(record.capabilities) && record.capabilities.acp === false
  if (explicitDisable && summary.profile !== 'runner') {
    throw new Error(`Remote machine "${summary.label}" does not have ACP runner capability enabled`)
  }
  return { registry, machineId: id, record, summary }
}

function extractRemoteFromEnvironment(env) {
  if (!env || typeof env !== 'object') return null
  if (isRemoteMachineId(env.machineId)) {
    return {
      machineId: env.machineId.trim(),
      path: typeof env.path === 'string' ? env.path : '',
    }
  }
  if (Array.isArray(env.resources)) {
    for (const resource of env.resources) {
      if (isRemoteMachineId(resource?.machineId)) {
        return {
          machineId: resource.machineId.trim(),
          path: typeof resource.path === 'string' ? resource.path : '',
        }
      }
    }
  }
  return null
}

export function resolveRemoteTarget({ ctx, daemonRegistry, session, agent, machineId, cwd } = {}) {
  if (typeof machineId === 'string' && machineId.trim().toLowerCase() === 'local') return null
  const registry = resolveDaemonRegistry(daemonRegistry ?? ctx)
  const explicit = normalizeMachineId(machineId)
  if (explicit) {
    if (!registry) return null
    return {
      daemonRegistry: registry,
      machineId: explicit,
      cwd: cleanString(cwd ?? session?.cwd, MAX_PATH_CHARS),
    }
  }
  if (!registry) return null
  const dshSession = agent?.session ?? null
  const directCandidates = [
    session?.machineId,
    session?.remoteMachineId,
    session?.native?.machineId,
    dshSession?.machineId,
    dshSession?.remoteMachineId,
    dshSession?.header?.machineId,
    dshSession?.header?.remoteMachineId,
    dshSession?.environment?.machineId,
    dshSession?.header?.environment?.machineId,
    dshSession?.host?.machineId,
  ]
  for (const candidate of directCandidates) {
    const id = normalizeMachineId(candidate)
    if (id) {
      return {
        daemonRegistry: registry,
        machineId: id,
        cwd: cleanString(cwd ?? session?.cwd ?? dshSession?.header?.cwd ?? dshSession?.environment?.path, MAX_PATH_CHARS),
      }
    }
  }
  const wd = getOptionalService(ctx, 'workingDirectory')
  if (dshSession && typeof wd?.host === 'function') {
    try {
      const host = wd.host(dshSession)
      const hostId = normalizeMachineId(host?.machineId)
        ?? (isRemoteMachineId(host?.id) && getMachineRecord(registry, host.id) ? host.id.trim() : null)
      if (hostId) {
        return {
          daemonRegistry: registry,
          machineId: hostId,
          cwd: cleanString(cwd ?? host?.cwd ?? wd.get?.(dshSession) ?? dshSession?.header?.cwd, MAX_PATH_CHARS),
        }
      }
    } catch {}
  }
  const sessionId = cleanString(session?.native?.sessionId ?? agent?.id ?? dshSession?.id, 160)
  const lifecycle = getOptionalService(ctx, 'sessionLifecycle')
  if (sessionId && typeof lifecycle?.getState === 'function') {
    try {
      const state = lifecycle.getState(sessionId)
      const stateMachine = normalizeMachineId(state?.machineId)
      if (stateMachine) {
        return {
          daemonRegistry: registry,
          machineId: stateMachine,
          cwd: cleanString(cwd ?? session?.cwd ?? dshSession?.header?.cwd, MAX_PATH_CHARS),
        }
      }
    } catch {}
  }
  const wsReg = getOptionalService(ctx, 'workspaceRegistry')
  if (wsReg && sessionId) {
    try {
      const ws = typeof wsReg.resolveBySession === 'function'
        ? wsReg.resolveBySession(sessionId)
        : (typeof wsReg.list === 'function'
          ? wsReg.list().find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
          : null)
      if (ws) {
        const wsEnv = getOptionalService(ctx, 'workspaceEnvironment')
        const envHit = (typeof wsEnv?.resolveEnvironment === 'function' && typeof ws.id === 'string'
          ? extractRemoteFromEnvironment(wsEnv.resolveEnvironment(ws.id))
          : null)
          ?? (ws.defaultEnvironmentId && typeof wsReg.environments?.get === 'function'
            ? extractRemoteFromEnvironment(wsReg.environments.get(ws.defaultEnvironmentId))
            : null)
          ?? extractRemoteFromEnvironment(ws)
        if (envHit) {
          return {
            daemonRegistry: registry,
            machineId: envHit.machineId,
            cwd: cleanString(cwd ?? session?.cwd ?? envHit.path ?? dshSession?.header?.cwd, MAX_PATH_CHARS),
          }
        }
      }
    } catch {}
  }
  return null
}

export function unwrapDaemonRpc(response) {
  if (!response || typeof response !== 'object') return response
  if (response.ok === false) {
    const err = response.error ?? response
    const message = typeof err?.message === 'string' && err.message
      ? err.message
      : 'Remote daemon RPC failed'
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
      if (result.kind === 'ack') return { ok: true }
    }
    return result
  }
  return response
}

export function isUnsupportedMethodError(error) {
  if (!error) return false
  const code = typeof error.code === 'string' ? error.code.toUpperCase() : ''
  if (code === 'UNSUPPORTED_CAPABILITY' || code === 'METHOD_NOT_FOUND' || code === 'ERR_METHOD_NOT_FOUND') return true
  if (error.code === -32601) return true
  const msg = typeof error.message === 'string' ? error.message.toLowerCase() : ''
  return msg.includes('unknown method')
    || msg.includes('unsupported method')
    || msg.includes('method not found')
    || msg.includes('not implemented')
    || msg.includes('unsupported_capability')
}

export async function issueAcpPolicyEnvelope(registry, {
  machineId,
  sessionId = 'acp-workbench',
  workspaceRoot = '',
  cwd = '',
  writePaths = [],
  allowNetwork = false,
  grantTier = 'workspace_write',
  ttlMs = DEFAULT_POLICY_TTL_MS,
} = {}) {
  const resolvedRoot = cleanString(workspaceRoot || cwd, MAX_PATH_CHARS)
  if (!resolvedRoot || resolvedRoot === '/') {
    throw Object.assign(new Error('Concrete workspaceRoot is required to issue ACP policy envelope'), {
      code: 'MISSING_WORKSPACE_ROOT',
    })
  }
  const resolved = resolveDaemonRegistry(registry)
  if (!resolved) return undefined
  const signer = typeof resolved.issuePolicyEnvelope === 'function'
    ? resolved.issuePolicyEnvelope.bind(resolved)
    : (typeof resolved.signPolicyEnvelope === 'function' ? resolved.signPolicyEnvelope.bind(resolved) : null)
  if (!signer) return undefined
  return signer({
    machineId,
    sessionId,
    grantTier,
    workspaceRoot: resolvedRoot,
    writePaths: Array.isArray(writePaths) ? writePaths : [],
    allowNetwork: allowNetwork === true,
    nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
    dshFsRoots: { fs: 'dshfs://fs', ro: 'dshfs://ro', run: 'dshfs://run' },
    ttlMs,
  })
}

function buildAbortSignal(signal, timeoutMs) {
  const validTimeout = typeof timeoutMs === 'number' && Number.isFinite(timeoutMs) && timeoutMs > 0
  if (signal && validTimeout) return AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
  if (signal) return signal
  if (validTimeout) return AbortSignal.timeout(timeoutMs)
  return undefined
}

function lookupNamespacedMethod(registry, method) {
  const dot = method.indexOf('.')
  if (dot <= 0) return null
  const ns = method.slice(0, dot)
  const fnName = method.slice(dot + 1)
  const group = registry?.[ns]
  if (group && typeof group[fnName] === 'function') {
    return { group, fn: group[fnName] }
  }
  return null
}

async function invokeSingleMethod(registry, machineId, domain, method, params, {
  signal,
  timeoutMs = DEFAULT_RPC_TIMEOUT_MS,
  policyEnvelope,
  workspaceRoot,
  cwd,
  sessionId,
  grantTier,
  writePaths,
  allowNetwork,
} = {}) {
  const effectiveSignal = buildAbortSignal(signal, timeoutMs)
  const resolvedWorkspaceRoot = cleanString(workspaceRoot ?? cwd ?? params?.cwd ?? params?.repoPath, MAX_PATH_CHARS)
  const envelope = policyEnvelope ?? await issueAcpPolicyEnvelope(registry, {
    machineId,
    sessionId,
    workspaceRoot: resolvedWorkspaceRoot,
    grantTier,
    writePaths,
    allowNetwork,
  })
  const direct = lookupNamespacedMethod(registry, method)
  if (direct) {
    const raw = await direct.fn.call(direct.group, machineId, params, {
      signal: effectiveSignal,
      timeoutMs,
      ...(envelope ? { policyEnvelope: envelope } : {}),
    })
    return unwrapDaemonRpc(raw)
  }
  if (typeof registry.dispatchRpc === 'function') {
    const request = {
      requestId: `acp_${randomUUID().slice(0, 12)}`,
      domain,
      method,
      params,
      ...(envelope ? { policyEnvelope: envelope } : {}),
    }
    const raw = await registry.dispatchRpc(machineId, request, effectiveSignal)
    return unwrapDaemonRpc(raw)
  }
  if (typeof registry.invoke === 'function') {
    const raw = await registry.invoke(machineId, method, params, {
      signal: effectiveSignal,
      timeoutMs,
      ...(envelope ? { policyEnvelope: envelope } : {}),
    })
    return unwrapDaemonRpc(raw)
  }
  if (typeof registry.call === 'function') {
    const raw = await registry.call(machineId, method, params, {
      signal: effectiveSignal,
      timeoutMs,
      ...(envelope ? { policyEnvelope: envelope } : {}),
    })
    return unwrapDaemonRpc(raw)
  }
  if (typeof registry.rpc === 'function') {
    const raw = await registry.rpc(machineId, method, params, {
      signal: effectiveSignal,
      timeoutMs,
      ...(envelope ? { policyEnvelope: envelope } : {}),
    })
    return unwrapDaemonRpc(raw)
  }
  if (typeof registry.request === 'function') {
    const raw = await registry.request(machineId, method, params, {
      signal: effectiveSignal,
      timeoutMs,
      ...(envelope ? { policyEnvelope: envelope } : {}),
    })
    return unwrapDaemonRpc(raw)
  }
  throw Object.assign(new Error(`Daemon registry cannot dispatch "${method}" on machine "${machineId}"`), {
    code: 'UNSUPPORTED_CAPABILITY',
  })
}

export async function callDaemonMethod(source, machineId, domain, methodOrMethods, params = {}, options = {}) {
  const registry = resolveDaemonRegistry(source)
  if (!registry) throw new Error(`Daemon registry unavailable for "${machineId}"`)
  const methods = Array.isArray(methodOrMethods) ? methodOrMethods : [methodOrMethods]
  let lastError = null
  for (let i = 0; i < methods.length; i++) {
    const method = methods[i]
    try {
      return await invokeSingleMethod(registry, machineId, domain, method, params, options)
    } catch (error) {
      lastError = error
      if (i + 1 < methods.length && isUnsupportedMethodError(error)) continue
      throw error
    }
  }
  throw lastError ?? new Error(`Remote RPC failed on machine "${machineId}"`)
}

export async function openDaemonMethodStream(source, machineId, domain, methodOrMethods, params, onEvent, options = {}) {
  const registry = resolveDaemonRegistry(source)
  if (!registry || typeof registry.openRpcStream !== 'function') return null
  const methods = Array.isArray(methodOrMethods) ? methodOrMethods : [methodOrMethods]
  const effectiveSignal = buildAbortSignal(options.signal, options.timeoutMs)
  const envelope = options.policyEnvelope ?? await issueAcpPolicyEnvelope(registry, {
    machineId,
    sessionId: options.sessionId,
    workspaceRoot: options.workspaceRoot ?? options.cwd ?? params?.cwd ?? params?.repoPath,
    grantTier: options.grantTier,
    writePaths: options.writePaths,
    allowNetwork: options.allowNetwork,
  })
  let lastError = null
  for (let i = 0; i < methods.length; i++) {
    const method = methods[i]
    try {
      const request = {
        requestId: `acp_${randomUUID().slice(0, 12)}`,
        domain,
        method,
        params,
        ...(envelope ? { policyEnvelope: envelope } : {}),
      }
      const raw = await registry.openRpcStream(machineId, request, onEvent, effectiveSignal)
      return unwrapDaemonRpc(raw)
    } catch (error) {
      lastError = error
      if (i + 1 < methods.length && isUnsupportedMethodError(error)) continue
      throw error
    }
  }
  throw lastError ?? new Error(`Remote stream RPC failed on machine "${machineId}"`)
}

function normalizeRemoteEngineEntry(entry) {
  if (!entry || typeof entry !== 'object') return null
  const id = cleanString(entry.id ?? entry.engineId ?? entry.providerId, 64)
  if (!id) return null
  const bin = cleanString(entry.bin ?? entry.binary ?? entry.command, 256)
  const command = cleanString(entry.command ?? entry.binaryPath ?? entry.path ?? entry.bin, 1024)
  const available = entry.available !== undefined
    ? Boolean(entry.available)
    : Boolean(entry.installed ?? entry.ready ?? command)
  return {
    id,
    providerId: id,
    label: cleanString(entry.label ?? entry.name, 128) || id,
    bin: bin || id,
    command: command || bin || id,
    args: Array.isArray(entry.args) ? entry.args.filter(a => typeof a === 'string') : [],
    available,
    version: cleanString(entry.version, 128) || null,
    protocol: cleanString(entry.protocol, 32) || null,
    capabilities: entry.capabilities && typeof entry.capabilities === 'object' ? entry.capabilities : null,
    authStatus: entry.authStatus && typeof entry.authStatus === 'object' ? entry.authStatus : null,
    ...(Array.isArray(entry.models) ? { models: entry.models } : {}),
  }
}

export async function probeRemoteEngines(source, machineId, { cwd, providerId, signal, timeoutMs = DEFAULT_RPC_TIMEOUT_MS } = {}) {
  const { registry, machineId: id, summary } = assertRunnerMachine(source, machineId)
  const params = {
    ...(providerId ? { engineId: providerId, providerId } : {}),
    ...(cwd ? { cwd } : {}),
  }
  const raw = await callDaemonMethod(
    registry,
    id,
    'acp',
    ['acp.listEngines', 'acp.probeEngines', 'acp.probe'],
    params,
    { signal, timeoutMs, workspaceRoot: cwd, grantTier: 'read_only' },
  )
  const rawList = Array.isArray(raw)
    ? raw
    : (Array.isArray(raw?.engines)
      ? raw.engines
      : (Array.isArray(raw?.providers)
        ? raw.providers
        : (raw?.engine && typeof raw.engine === 'object' ? [raw.engine] : [])))
  const engines = rawList.map(normalizeRemoteEngineEntry).filter(Boolean)
  const machineCaps = raw?.capabilities && typeof raw.capabilities === 'object'
    ? { ...summary.capabilities, ...raw.capabilities }
    : summary.capabilities
  return {
    machineId: id,
    remote: true,
    machine: {
      ...summary,
      capabilities: machineCaps,
      ...(typeof raw?.platform === 'string' ? { platform: raw.platform } : {}),
      ...(typeof raw?.arch === 'string' ? { arch: raw.arch } : {}),
      ...(typeof raw?.hostname === 'string' ? { hostname: raw.hostname } : {}),
    },
    engines,
    probedAt: new Date().toISOString(),
  }
}

export async function probeRemoteEngine(source, machineId, provider, { cwd, mode = 'diagnose', cursor, signal, timeoutMs = DEFAULT_RPC_TIMEOUT_MS } = {}) {
  const { registry, machineId: id, summary } = assertRunnerMachine(source, machineId)
  const providerId = typeof provider === 'string' ? provider : provider?.id
  const command = typeof provider === 'object' ? provider?.command : undefined
  const args = typeof provider === 'object' && Array.isArray(provider?.args) ? provider.args : []
  const startedAt = performance.now()
  let raw
  try {
    raw = await callDaemonMethod(
      registry,
      id,
      'acp',
      ['acp.probe', 'acp.listEngines', 'acp.probeEngines'],
      {
        engineId: providerId,
        providerId,
        ...(command ? { command } : {}),
        ...(args.length ? { args } : {}),
        ...(cwd ? { cwd } : {}),
        mode,
        ...(cursor ? { cursor } : {}),
      },
      { signal, timeoutMs, workspaceRoot: cwd, grantTier: 'read_only' },
    )
  } catch (error) {
    throw new Error(`Remote ACP probe failed on machine "${summary.label}": ${error?.message ?? 'unknown error'}`, { cause: error })
  }
  const latencyMs = Math.max(0, Math.round(performance.now() - startedAt))
  const list = Array.isArray(raw)
    ? raw
    : (Array.isArray(raw?.engines) ? raw.engines : (Array.isArray(raw?.providers) ? raw.providers : []))
  const matched = list.length
    ? (list.find(item => item?.id === providerId || item?.engineId === providerId || item?.providerId === providerId) ?? null)
    : (raw && typeof raw === 'object' ? raw : null)
  const normalized = matched ? normalizeRemoteEngineEntry(matched) : null
  const adapter = resolveAdapter({
    providerId,
    command: normalized?.command ?? command,
    agentInfo: raw?.agentInfo ?? matched?.agentInfo,
    capabilities: raw?.agentCapabilities ?? matched?.agentCapabilities ?? normalized?.capabilities,
  })
  const available = normalized
    ? normalized.available
    : Boolean(raw?.available ?? raw?.ok ?? raw?.agentInfo ?? raw?.agentCapabilities)
  const resolvedCommand = normalized?.command || command || providerId
  return {
    remote: true,
    machineId: id,
    machine: summary,
    providerId,
    adapterId: adapter.id,
    available,
    command: [resolvedCommand, ...(normalized?.args?.length ? normalized.args : args)],
    protocolVersion: typeof raw?.protocolVersion === 'number' ? raw.protocolVersion : 1,
    agentInfo: raw?.agentInfo ?? matched?.agentInfo ?? {
      name: normalized?.label || providerId,
      ...(normalized?.version ? { version: normalized.version } : {}),
    },
    agentCapabilities: raw?.agentCapabilities ?? matched?.agentCapabilities ?? normalized?.capabilities ?? {},
    authMethods: Array.isArray(raw?.authMethods) ? raw.authMethods : [],
    authStatus: raw?.authStatus ?? matched?.authStatus ?? normalized?.authStatus ?? null,
    models: Array.isArray(raw?.models) ? raw.models : (Array.isArray(matched?.models) ? matched.models : null),
    sessions: Array.isArray(raw?.sessions) ? raw.sessions : null,
    nextCursor: typeof raw?.nextCursor === 'string' ? raw.nextCursor : null,
    canFork: Boolean(raw?.canFork),
    latencyMs,
    ...(raw?.agentMeta && typeof raw.agentMeta === 'object' ? { agentMeta: raw.agentMeta } : {}),
    ...(raw?.modes && typeof raw.modes === 'object' ? { modes: raw.modes } : {}),
    ...(raw?.version || normalized?.version ? { version: raw?.version ?? normalized?.version } : {}),
  }
}

function isRemoteAbsolutePath(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath || rawPath.includes('\0') || rawPath.length > MAX_PATH_CHARS) return false
  if (rawPath.startsWith('/')) return true
  return /^[A-Za-z]:[\\/]/u.test(rawPath)
}

export function isHubLocalDshPath(candidate, dshHome = getDshHomeDir()) {
  if (typeof candidate !== 'string' || !candidate.trim()) return false
  const trimmed = candidate.trim()
  if (trimmed.startsWith('dshfs://') || trimmed.startsWith('/__dsh_hub__/')) return true
  if (!dshHome) return false
  const normHome = dshHome.replace(/\/+$/u, '')
  return trimmed === normHome || trimmed.startsWith(`${normHome}/`)
}

export async function resolveRemoteDirectory(source, machineId, rawPath, { signal, timeoutMs = DEFAULT_RPC_TIMEOUT_MS } = {}) {
  const { registry, machineId: id, summary } = assertRunnerMachine(source, machineId)
  const target = cleanString(rawPath, MAX_PATH_CHARS)
  if (!isRemoteAbsolutePath(target)) throw new Error('cwd must be absolute')
  const info = await callDaemonMethod(
    registry,
    id,
    'fs',
    ['fs.stat'],
    { path: target },
    { signal, timeoutMs, workspaceRoot: target, grantTier: 'read_only' },
  )
  const missing = !info || info.exists === false || info.type === 'missing' || info.kind === 'missing'
  if (missing) throw new Error(`Remote cwd "${target}" does not exist on machine "${summary.label}"`)
  const isDir = info.isDirectory === true
    || info.type === 'directory'
    || info.kind === 'directory'
    || info.isDir === true
  if (!isDir) throw new Error(`Remote cwd "${target}" is not a directory on machine "${summary.label}"`)
  const canonical = cleanString(info.realpath ?? info.canonicalPath ?? info.path ?? target, MAX_PATH_CHARS)
  return canonical || target
}

export async function resolveRemoteAdditionalDirectories(source, machineId, rawDirs, primaryCwd, { signal, log } = {}) {
  if (!Array.isArray(rawDirs) || !rawDirs.length) return []
  const resolved = []
  const seen = new Set(primaryCwd ? [primaryCwd] : [])
  for (const raw of rawDirs.slice(0, MAX_ADDITIONAL_DIRS)) {
    if (typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!trimmed || !isRemoteAbsolutePath(trimmed) || isHubLocalDshPath(trimmed)) continue
    try {
      const real = await resolveRemoteDirectory(source, machineId, trimmed, { signal })
      if (!seen.has(real)) {
        seen.add(real)
        resolved.push(real)
      }
    } catch (error) {
      log?.(`ACP skipped unavailable remote additional directory "${trimmed}" on "${machineId}": ${error?.message ?? 'stat failed'}`)
    }
  }
  return resolved
}

export async function probeRemoteGitFact(source, machineId, repoPath, { priority = 'normal', signal, timeoutMs = DEFAULT_RPC_TIMEOUT_MS } = {}) {
  const { registry, machineId: id } = assertRunnerMachine(source, machineId)
  const cleanRepo = cleanString(repoPath, MAX_PATH_CHARS)
  if (!isRemoteAbsolutePath(cleanRepo)) throw new Error('repoPath must be absolute')
  return callDaemonMethod(
    registry,
    id,
    'git',
    ['git.probeFact'],
    { repoPath: cleanRepo, priority },
    { signal, timeoutMs, workspaceRoot: cleanRepo, grantTier: 'read_only' },
  )
}

function sanitizeWorktreeBranch(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || !BRANCH_RE.test(trimmed)) return ''
  if (trimmed.startsWith('-') || trimmed.startsWith('/') || trimmed.endsWith('/') || trimmed.includes('..') || trimmed.includes('//') || trimmed.endsWith('.lock')) return ''
  return trimmed
}

function sanitizeWorktreeRef(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 160 || trimmed.startsWith('-') || /[\s~^:?*[\]\\]/u.test(trimmed) || trimmed.includes('..')) return ''
  return trimmed
}

export async function createRemoteWorktree(source, machineId, sourceCwd, { name, branch, baseRef, targetDir, signal, timeoutMs = 60_000 } = {}) {
  const { registry, machineId: id } = assertRunnerMachine(source, machineId)
  const cleanSource = cleanString(sourceCwd, MAX_PATH_CHARS)
  if (!isRemoteAbsolutePath(cleanSource)) {
    throw new Error('Worktree isolation requires a parent session with an absolute working directory')
  }
  const safeBase = baseRef ? sanitizeWorktreeRef(baseRef) : 'HEAD'
  if (baseRef && !safeBase) throw new Error('Invalid baseRef for git worktree')
  const suffix = randomBytes(3).toString('hex')
  const slug = cleanString(name, 32).toLowerCase().replace(/[^a-z0-9-]+/gu, '-').replace(/^-+|-+$/gu, '') || 'agent'
  const chosenBranch = branch ? sanitizeWorktreeBranch(branch) : `agent/${slug}-${suffix}`
  if (branch && !chosenBranch) throw new Error('Invalid branch name for git worktree')
  let repoRoot = cleanSource
  try {
    const fact = await probeRemoteGitFact(registry, id, cleanSource, { signal, timeoutMs: 15_000 })
    const probedRoot = cleanString(fact?.repoRoot ?? fact?.topLevel ?? fact?.root, MAX_PATH_CHARS)
    if (probedRoot && isRemoteAbsolutePath(probedRoot)) repoRoot = probedRoot
  } catch {}
  const folderName = `${chosenBranch.replace(/[^A-Za-z0-9._-]+/gu, '-').slice(0, 64)}-${suffix}`
  const resolvedTargetDir = cleanString(targetDir, MAX_PATH_CHARS) || posix.join(repoRoot, '.agents', 'worktrees', folderName)
  const created = await callDaemonMethod(
    registry,
    id,
    'worktree',
    ['worktree.create'],
    {
      repoPath: repoRoot,
      branch: chosenBranch,
      baseRef: safeBase,
      targetDir: resolvedTargetDir,
    },
    {
      signal,
      timeoutMs,
      workspaceRoot: repoRoot,
      writePaths: [repoRoot, resolvedTargetDir],
      grantTier: 'workspace_write',
    },
  )
  const finalPath = cleanString(created?.path ?? created?.worktreePath ?? created?.targetDir, MAX_PATH_CHARS) || resolvedTargetDir
  const finalBranch = cleanString(created?.branch, 120) || chosenBranch
  const finalRepoRoot = cleanString(created?.repoRoot ?? created?.repoPath, MAX_PATH_CHARS) || repoRoot
  return {
    path: finalPath,
    branch: finalBranch,
    repoRoot: finalRepoRoot,
    createdBranch: created?.createdBranch !== false,
    machineId: id,
    remote: true,
  }
}

export async function removeRemoteWorktree(source, machineId, repoRoot, worktreePath, { branch, force = true, signal, timeoutMs = 30_000 } = {}) {
  const { registry, machineId: id } = assertRunnerMachine(source, machineId, { requireOnline: false })
  const cleanRepo = cleanString(repoRoot, MAX_PATH_CHARS)
  const cleanTarget = cleanString(worktreePath, MAX_PATH_CHARS)
  if (!cleanTarget) return { ok: false, skipped: true }
  return callDaemonMethod(
    registry,
    id,
    'worktree',
    ['worktree.remove'],
    {
      repoPath: cleanRepo || cleanTarget,
      worktreePath: cleanTarget,
      force: Boolean(force),
      ...(branch ? { branch } : {}),
    },
    {
      signal,
      timeoutMs,
      workspaceRoot: cleanRepo || cleanTarget,
      writePaths: [cleanRepo || cleanTarget, cleanTarget],
      grantTier: 'workspace_write',
    },
  )
}

export async function guardRemoteWorktree(source, machineId, worktreePath, cwd, { signal, timeoutMs = 15_000 } = {}) {
  const { registry, machineId: id } = assertRunnerMachine(source, machineId)
  const statPath = async target => {
    try {
      const info = await callDaemonMethod(
        registry,
        id,
        'fs',
        ['fs.stat'],
        { path: target },
        { signal, timeoutMs, workspaceRoot: worktreePath, grantTier: 'read_only' },
      )
      if (!info || info.exists === false) return 'missing'
      if (info.isDirectory === true || info.type === 'directory' || info.kind === 'directory') return 'directory'
      if (info.isFile === true || info.type === 'file' || info.kind === 'file') return 'file'
      return typeof info.type === 'string' ? info.type : 'file'
    } catch {
      return 'missing'
    }
  }
  const rootType = await statPath(worktreePath)
  const gitType = rootType === 'directory' ? await statPath(posix.join(worktreePath, '.git')) : 'missing'
  const cwdType = cwd && cwd !== worktreePath ? await statPath(cwd) : rootType
  if (rootType !== 'directory' || (gitType !== 'file' && gitType !== 'directory') || cwdType !== 'directory') {
    throw new Error('The recorded remote worktree is missing or incomplete. No input was sent to the source checkout.')
  }
}

export function isRemoteLoopbackUrl(candidate) {
  if (typeof candidate !== 'string' || !candidate.trim()) return false
  const trimmed = candidate.trim()
  if (trimmed.startsWith('unix://')) return true
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
    const host = parsed.hostname.replace(/^\[|\]$/gu, '').toLowerCase()
    return host === '127.0.0.1' || host === '::1' || host === 'localhost'
  } catch {
    return false
  }
}

export function assertNoHubLoopbackLeak(candidateUrl, hubBaseUrl) {
  if (!candidateUrl || !hubBaseUrl) return
  try {
    const remoteParsed = new URL(candidateUrl)
    const hubParsed = new URL(hubBaseUrl)
    const sameOrigin = remoteParsed.protocol === hubParsed.protocol
      && remoteParsed.hostname === hubParsed.hostname
      && remoteParsed.port === hubParsed.port
    if (sameOrigin && remoteParsed.pathname.startsWith('/acp-workbench/mcp')) {
      throw new Error('Refusing to inject Hub-local loopback MCP URL into remote ACP engine')
    }
  } catch (error) {
    if (error?.message?.includes('Refusing to inject Hub-local')) throw error
  }
}

export async function ensureRemoteReverseMcp(source, machineId, {
  sessionId,
  dshSessionId,
  providerId,
  cwd = '',
  workspaceRoot = '',
  serverNames = ['dsh_agents', 'dsh_mcp', 'dsh_fs_master'],
  reverseMcpTools = [],
  lease = null,
  token = '',
  ttlMs = DEFAULT_REVERSE_MCP_TTL_MS,
  hubBaseUrl = '',
  signal,
  timeoutMs = DEFAULT_RPC_TIMEOUT_MS,
} = {}) {
  const { registry, machineId: id, record } = assertRunnerMachine(source, machineId)
  const effectiveTtl = typeof ttlMs === 'number' && Number.isFinite(ttlMs) && ttlMs > 0
    ? Math.floor(ttlMs)
    : DEFAULT_REVERSE_MCP_TTL_MS
  const expiresAtMs = (typeof lease?.expiresAtMs === 'number' && Number.isFinite(lease.expiresAtMs) && lease.expiresAtMs > Date.now())
    ? lease.expiresAtMs
    : Date.now() + effectiveTtl
  const bearerToken = cleanString(token || lease?.stepToken || lease?.token, 256)
    || `rev_${randomBytes(24).toString('hex')}`
  const cleanServers = [...new Set(
    (Array.isArray(serverNames) ? serverNames : [])
      .filter(name => typeof name === 'string' && name.trim())
      .map(name => name.trim()),
  )]
  const advertised = cleanString(record?.reverseMcpEndpoint, 512)
  let raw = null
  try {
    raw = await callDaemonMethod(
      registry,
      id,
      'acp',
      ['acp.ensureReverseMcp'],
      {
        sessionId: sessionId || dshSessionId || `acp_${randomUUID().slice(0, 8)}`,
        ...(dshSessionId ? { dshSessionId } : {}),
        ...(providerId ? { providerId } : {}),
        servers: cleanServers,
        reverseMcpTools: Array.isArray(reverseMcpTools) ? reverseMcpTools : [],
        token: bearerToken,
        tokenScope: lease ? 'session_lease' : 'step_scoped',
        ...(typeof lease?.leaseEpoch === 'number' ? { leaseEpoch: lease.leaseEpoch } : {}),
        ...(lease?.leaseId ? { leaseId: lease.leaseId } : {}),
        expiresAtMs,
        tunnel: 'noise_nk',
      },
      { signal, timeoutMs, workspaceRoot: workspaceRoot || cwd, grantTier: 'workspace_write' },
    )
  } catch (error) {
    if (!isUnsupportedMethodError(error)) throw error
  }
  const resolvedEndpoint = cleanString(
    raw?.url ?? raw?.endpoint ?? raw?.reverseMcpEndpoint ?? raw?.loopbackUrl ?? advertised,
    512,
  )
  if (resolvedEndpoint) {
    if (!isRemoteLoopbackUrl(resolvedEndpoint)) {
      throw new Error(`Remote Reverse MCP endpoint must be daemon-local loopback, received "${resolvedEndpoint}"`)
    }
    if (hubBaseUrl) assertNoHubLoopbackLeak(resolvedEndpoint, hubBaseUrl)
  }
  const finalToken = cleanString(raw?.token ?? raw?.bearerToken, 256) || bearerToken
  const finalExpiresAt = typeof raw?.expiresAtMs === 'number' && Number.isFinite(raw.expiresAtMs)
    ? raw.expiresAtMs
    : expiresAtMs
  return {
    mode: resolvedEndpoint ? 'loopback_proxy' : 'inline_reverse_mcp',
    machineId: id,
    url: resolvedEndpoint || null,
    baseUrl: resolvedEndpoint ? resolvedEndpoint.replace(/\/+$/u, '') : null,
    proxyId: cleanString(raw?.proxyId, 128) || null,
    token: finalToken,
    tokenScope: lease ? 'session_lease' : 'step_scoped',
    expiresAtMs: finalExpiresAt,
    tunneledOverNoiseNk: true,
    servers: cleanServers,
    reverseMcpTools: Array.isArray(reverseMcpTools) ? [...reverseMcpTools] : [],
  }
}

export function buildRemoteMcpServers(reverseMcp, serverNames = null, { hubBaseUrl = '' } = {}) {
  if (!reverseMcp || typeof reverseMcp !== 'object') return []
  const baseUrl = cleanString(reverseMcp.baseUrl ?? reverseMcp.url, 512).replace(/\/+$/u, '')
  const token = cleanString(reverseMcp.token, 256)
  if (!baseUrl || !token) return []
  if (!isRemoteLoopbackUrl(baseUrl)) {
    throw new Error(`Remote Reverse MCP baseUrl must be loopback, received "${baseUrl}"`)
  }
  if (hubBaseUrl) assertNoHubLoopbackLeak(baseUrl, hubBaseUrl)
  const names = Array.isArray(serverNames) && serverNames.length
    ? serverNames
    : (Array.isArray(reverseMcp.servers) && reverseMcp.servers.length
      ? reverseMcp.servers
      : ['dsh_agents', 'dsh_mcp', 'dsh_fs_master'])
  const out = []
  const seen = new Set()
  for (const rawName of names) {
    const serverName = cleanString(rawName, 128)
    if (!serverName || seen.has(serverName)) continue
    seen.add(serverName)
    const serverUrl = serverName === 'dsh_agents'
      ? baseUrl
      : `${baseUrl}/${encodeURIComponent(serverName)}`
    if (hubBaseUrl) assertNoHubLoopbackLeak(serverUrl, hubBaseUrl)
    out.push({
      type: 'http',
      name: serverName,
      url: serverUrl,
      headers: [{ name: 'Authorization', value: `Bearer ${token}` }],
    })
  }
  return out
}

function normalizeRemoteSubscriptionPayload(raw, provider, machineId, fetchedAt) {
  const providerId = typeof provider === 'string' ? provider : provider?.id
  const command = typeof provider === 'object' ? provider?.command : undefined
  const adapter = resolveAdapter({ providerId, command })
  if (raw && typeof raw === 'object' && Array.isArray(raw.windows) && typeof raw.adapterId === 'string') {
    return {
      ...raw,
      fetchedAt: raw.fetchedAt ?? fetchedAt,
      machineId,
      source: raw.source ?? 'daemon-acp-usage',
    }
  }
  if (adapter.id === 'grok-build' && (raw?.usageJson || raw?.whoamiJson || raw?.usedPercent !== undefined)) {
    const normalized = normalizeGrokCliUsage(raw.usageJson ?? raw, raw.whoamiJson ?? raw.authStatus ?? null, fetchedAt)
    return { ...normalized, machineId, source: 'daemon-acp-usage' }
  }
  if (adapter.id === 'claude-code' && typeof raw?.markdown === 'string') {
    const normalized = buildClaudeSubscription({
      markdown: raw.markdown,
      authStatus: raw.authStatus ?? null,
      rateLimit: raw.rateLimit ?? null,
      fetchedAt,
    })
    return { ...normalized, machineId, source: 'daemon-acp-usage' }
  }
  if (adapter.id === 'codex' && (raw?.rateLimits || raw?.account)) {
    const normalized = normalizeCodexRateLimits(raw.account ?? null, raw.rateLimits ?? null, fetchedAt)
    return { ...normalized, machineId, source: 'daemon-acp-usage' }
  }
  if (adapter.id === 'antigravity' && (raw?.tier !== undefined || raw?.authStatus !== undefined)) {
    const normalized = normalizeAntigravityUsage(raw.tier, raw.authStatus, fetchedAt)
    return { ...normalized, machineId, source: 'daemon-acp-usage' }
  }
  if (adapter.id === 'pi' && Array.isArray(raw?.models)) {
    const normalized = normalizePiUsage({
      models: raw.models,
      currentModel: raw.currentModel,
      providersCount: raw.providersCount,
      fetchedAt,
    })
    return { ...normalized, machineId, source: 'daemon-acp-usage' }
  }
  const account = raw?.account && typeof raw.account === 'object'
    ? raw.account
    : (accountFromAuthStatus(raw?.authStatus) ?? (raw?.authenticated === true
      ? { state: 'authenticated' }
      : (raw?.authenticated === false ? { state: 'unauthenticated' } : { state: 'unknown' })))
  const windows = Array.isArray(raw?.windows) ? raw.windows : []
  const credentialStatus = cleanString(raw?.credentialStatus ?? raw?.authState ?? account?.state, 64) || 'unknown'
  return {
    fetchedAt: raw?.fetchedAt ?? fetchedAt,
    adapterId: adapter.id,
    source: 'daemon-acp-usage',
    machineId,
    quotaSupported: typeof raw?.quotaSupported === 'boolean' ? raw.quotaSupported : windows.length > 0,
    ...(typeof raw?.quotaNote === 'string'
      ? { quotaNote: raw.quotaNote }
      : (windows.length === 0 ? { quotaNote: account?.state === 'unauthenticated' ? 'signed_out' : 'acp_not_exposed' } : {})),
    account,
    credentialStatus,
    ...(raw?.health && typeof raw.health === 'object' ? { health: raw.health } : {}),
    windows,
    roUri: hubAcpRoUri('usage.json'),
  }
}

export async function queryRemoteUsage(source, machineId, provider, { cwd, signal, timeoutMs = DEFAULT_RPC_TIMEOUT_MS } = {}) {
  const { registry, machineId: id } = assertRunnerMachine(source, machineId)
  const providerId = typeof provider === 'string' ? provider : provider?.id
  const command = typeof provider === 'object' ? provider?.command : undefined
  const fetchedAt = new Date().toISOString()
  const raw = await callDaemonMethod(
    registry,
    id,
    'acp',
    ['acp.usage', 'acp.health'],
    {
      engineId: providerId,
      providerId,
      ...(command ? { command } : {}),
      ...(cwd ? { cwd } : {}),
    },
    { signal, timeoutMs, workspaceRoot: cwd, grantTier: 'read_only' },
  )
  return normalizeRemoteSubscriptionPayload(raw, provider, id, fetchedAt)
}

export async function checkRemoteHealth(source, machineId, provider, { cwd, signal, timeoutMs = DEFAULT_RPC_TIMEOUT_MS } = {}) {
  const { registry, machineId: id, summary } = assertRunnerMachine(source, machineId)
  const providerId = typeof provider === 'string' ? provider : provider?.id
  const checkedAt = new Date().toISOString()
  const raw = await callDaemonMethod(
    registry,
    id,
    'acp',
    ['acp.health', 'acp.usage', 'acp.probe', 'acp.listEngines', 'acp.probeEngines'],
    {
      ...(providerId ? { engineId: providerId, providerId } : {}),
      ...(cwd ? { cwd } : {}),
    },
    { signal, timeoutMs, workspaceRoot: cwd, grantTier: 'read_only' },
  )
  const credentialStatus = cleanString(
    raw?.credentialStatus ?? raw?.authStatus?.state ?? raw?.account?.state,
    64,
  ) || (raw?.authenticated === true ? 'authenticated' : (raw?.authenticated === false ? 'unauthenticated' : 'unknown'))
  const healthy = raw?.healthy !== undefined
    ? Boolean(raw.healthy)
    : (raw?.ok !== undefined ? Boolean(raw.ok) : true)
  return {
    ok: healthy,
    healthy,
    remote: true,
    machineId: id,
    machine: summary,
    providerId: providerId || null,
    credentialStatus,
    authStatus: raw?.authStatus ?? null,
    version: cleanString(raw?.version, 128) || null,
    checkedAt,
    roUri: providerId ? hubAcpRoUri(`providers/${providerId}.yaml`) : ACP_RO_URI_ROOT,
    details: raw && typeof raw === 'object' ? raw : null,
  }
}

export async function readRemoteFileTail(source, machineId, filePath, { maxChars = 65_536, signal, timeoutMs = 15_000 } = {}) {
  const { registry, machineId: id } = assertRunnerMachine(source, machineId)
  const cleanPath = cleanString(filePath, MAX_PATH_CHARS)
  if (!isRemoteAbsolutePath(cleanPath)) return { output: '', outputTruncated: false, liveFile: false }
  try {
    const raw = await callDaemonMethod(
      registry,
      id,
      'fs',
      ['fs.read'],
      { path: cleanPath },
      { signal, timeoutMs, workspaceRoot: posix.dirname(cleanPath), grantTier: 'read_only' },
    )
    const content = typeof raw === 'string'
      ? raw
      : (typeof raw?.content === 'string' ? raw.content : '')
    const truncated = Boolean(raw?.truncated) || content.length > maxChars
    const output = content.length > maxChars ? content.slice(-maxChars) : content
    return { output, outputTruncated: truncated, liveFile: true }
  } catch {
    return { output: '', outputTruncated: false, liveFile: false }
  }
}
