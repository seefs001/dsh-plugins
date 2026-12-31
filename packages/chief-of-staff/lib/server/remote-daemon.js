import { randomUUID } from 'node:crypto'
import { posix } from 'node:path'
import { normalizeGitFact, shortHash } from '../state.js'

const DEFAULT_POLICY_TTL_MS = 30 * 60 * 1000
const MAX_ID_LEN = 128
const MAX_PATH_LEN = 512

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
    try {
      const svc = source.get(key)
      if (predicate(svc)) return svc
    } catch {}
    return null
  }
  if (predicate(source)) return source
  if (typeof source.get === 'function') {
    try {
      const svc = source.get(key)
      if (predicate(svc)) return svc
    } catch {}
  }
  try {
    const direct = Reflect.get(source, key)
    if (predicate(direct)) return direct
  } catch {}
  return null
}

const DAEMON_REGISTRY_FN_KEYS = [
  'dispatchRpc',
  'listMachines',
  'getMachine',
  'openRpcStream',
  'rpc',
  'call',
  'invoke',
  'signPolicyEnvelope',
  'issuePolicyEnvelope',
]
const DAEMON_REGISTRY_OBJECT_KEYS = ['worktree', 'git']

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

export function resolveDaemonRegistry(ctxOrRegistry) {
  return resolveOptionalService(ctxOrRegistry, 'daemonRegistry', isDaemonRegistryLike)
}

function cleanStr(value, maxLen = MAX_ID_LEN) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLen)
}

function cleanTags(value) {
  if (!Array.isArray(value)) return []
  const out = []
  const seen = new Set()
  for (const item of value) {
    const t = cleanStr(item, 48)
    if (!t) continue
    const k = t.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(t)
    if (out.length >= 16) break
  }
  return out
}

export function isMachineOnline(node) {
  if (!node || typeof node !== 'object') return false
  if (typeof node.status === 'string') return node.status.toLowerCase() === 'online'
  if (typeof node.online === 'boolean') return node.online
  if (typeof node.connected === 'boolean') return node.connected
  return false
}

function machineIdOf(node) {
  return cleanStr(node?.machineId ?? node?.id ?? node?.hostId, MAX_ID_LEN) || null
}

export function listDaemonMachines(registry) {
  if (!registry) return []
  try {
    if (typeof registry.listMachines === 'function') {
      const rows = registry.listMachines()
      return Array.isArray(rows) ? rows : []
    }
    if (Array.isArray(registry.machines)) return registry.machines
    if (registry.machines instanceof Map) return [...registry.machines.values()]
  } catch {}
  return []
}

export function lookupDaemonMachine(registry, machineId) {
  const id = cleanStr(machineId, MAX_ID_LEN)
  if (!registry || !id) return null
  if (typeof registry.getMachine === 'function') {
    try {
      const hit = registry.getMachine(id)
      if (hit) return hit
    } catch {}
  }
  const lower = id.toLowerCase()
  return listDaemonMachines(registry).find(m => {
    const mid = machineIdOf(m)
    const label = cleanStr(m?.label ?? m?.name, MAX_ID_LEN)
    return mid === id || label === id || mid?.toLowerCase() === lower || label?.toLowerCase() === lower
  }) ?? null
}

export function pickRemoteDispatchFields(raw) {
  if (!raw || typeof raw !== 'object') return {}
  const machineId = cleanStr(raw.machineId ?? raw.targetMachineId, MAX_ID_LEN)
  const remoteRepoPath = cleanStr(raw.remoteRepoPath, MAX_PATH_LEN)
  const remoteWorktreePath = cleanStr(raw.remoteWorktreePath, MAX_PATH_LEN)
  const bindingMode = cleanStr(raw.bindingMode, 32)
  const policyId = cleanStr(raw.policyEnvelope?.payload?.policyId ?? raw.policyId, MAX_ID_LEN)
  const policySigned = raw.policySigned === true || Boolean(raw.policyEnvelope?.signatureB64Url)
  return {
    ...(machineId ? { machineId } : {}),
    ...(remoteRepoPath ? { remoteRepoPath } : {}),
    ...(remoteWorktreePath ? { remoteWorktreePath } : {}),
    ...(bindingMode ? { bindingMode } : {}),
    ...(policyId ? { policyId } : {}),
    ...(policySigned ? { policySigned: true } : {}),
  }
}

export function mapCosGrantTierToProtocol(cosGrantTier) {
  if (cosGrantTier === 'read_only') return 'read_only'
  if (cosGrantTier === 'edit_verify') return 'edit_verify'
  if (cosGrantTier === 'edit_commit' || cosGrantTier === 'edit_commit_push' || cosGrantTier === 'workspace_write') return 'workspace_write'
  if (cosGrantTier === 'full_access') return 'full_access'
  return 'read_only'
}

export function buildPolicyEnvelopeSpec({
  machineId,
  sessionId = '',
  turnId = null,
  grantTier = 'read_only',
  writePaths = [],
  readOnlyPaths = [],
  workspaceRoot = '',
  dshFsRoots = null,
  nmemAgentId = null,
  allowNetwork = false,
  ttlMs = DEFAULT_POLICY_TTL_MS,
  expiresAtMs = null,
} = {}) {
  const cleanWorkspaceRoot = cleanStr(workspaceRoot, MAX_PATH_LEN)
  if (!cleanWorkspaceRoot || cleanWorkspaceRoot === '/') {
    const err = new Error('Concrete workspaceRoot is required for execution policy envelope')
    err.code = 'MISSING_WORKSPACE_ROOT'
    throw err
  }
  const now = Date.now()
  const safeTtl = typeof ttlMs === 'number' && Number.isFinite(ttlMs) && ttlMs > 0 ? Math.floor(ttlMs) : DEFAULT_POLICY_TTL_MS
  const safeExpires = typeof expiresAtMs === 'number' && Number.isFinite(expiresAtMs) && expiresAtMs > now
    ? Math.floor(expiresAtMs)
    : now + safeTtl
  const protocolTier = mapCosGrantTierToProtocol(grantTier)
  const cleanWrites = protocolTier === 'read_only'
    ? []
    : (Array.isArray(writePaths) ? writePaths.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim()) : [])
  const cleanReadOnly = Array.isArray(readOnlyPaths)
    ? readOnlyPaths.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim())
    : []
  const cleanNmem = cleanStr(nmemAgentId, 128) || null
  const resolvedDshFsRoots = dshFsRoots && typeof dshFsRoots === 'object'
    ? dshFsRoots
    : {
      fs: 'dshfs://fs',
      ro: 'dshfs://ro',
      run: 'dshfs://run',
    }
  return {
    v: 1,
    policyId: `pol_${randomUUID().slice(0, 12)}`,
    machineId: cleanStr(machineId, MAX_ID_LEN),
    sessionId: cleanStr(sessionId, 160) || `cos_${randomUUID().slice(0, 8)}`,
    ...(turnId ? { turnId: cleanStr(turnId, 128) } : {}),
    grantTier: protocolTier,
    cosGrantTier: cleanStr(grantTier, 48) || protocolTier,
    workspaceRoot: cleanWorkspaceRoot,
    writePaths: cleanWrites,
    readOnlyPaths: cleanReadOnly,
    dshFsRoots: resolvedDshFsRoots,
    nmemAgentId: cleanNmem,
    nmemEnvScrub: {
      scrubKeys: ['NMEM_AGENT_ID'],
      ...(cleanNmem ? { injectNmemAgentId: cleanNmem } : {}),
    },
    allowNetwork: allowNetwork === true,
    stepCredentialLeases: [],
    issuedAtMs: now,
    expiresAtMs: safeExpires,
    ttlMs: safeExpires - now,
  }
}

export async function signExecutionPolicyEnvelope(ctxOrRegistry, specInput) {
  const registry = resolveDaemonRegistry(ctxOrRegistry)
  const spec = specInput?.v === 1 && specInput?.policyId ? specInput : buildPolicyEnvelopeSpec(specInput)
  if (!registry) {
    return { envelope: { payload: spec, signatureB64Url: null }, signed: false, spec }
  }
  const signer = typeof registry.signPolicyEnvelope === 'function'
    ? registry.signPolicyEnvelope.bind(registry)
    : (typeof registry.issuePolicyEnvelope === 'function' ? registry.issuePolicyEnvelope.bind(registry) : null)
  if (!signer) {
    return { envelope: { payload: spec, signatureB64Url: null }, signed: false, spec }
  }
  const signedRes = await signer(spec)
  const envelope = signedRes && typeof signedRes === 'object'
    ? (signedRes.payload ? signedRes : { payload: spec, ...signedRes })
    : { payload: spec, signatureB64Url: null }
  const signed = Boolean(envelope.signatureB64Url || envelope.signature || signedRes?.signed === true)
  return { envelope, signed, spec }
}

export function unwrapRpcResponse(response) {
  if (!response || typeof response !== 'object') return response
  if (response.ok === false) {
    const err = new Error(response.error?.message || response.message || 'Daemon RPC failed')
    err.code = response.error?.code || response.code || 'DAEMON_RPC_ERROR'
    err.retryable = Boolean(response.error?.retryable)
    throw err
  }
  const inner = response.ok === true && 'result' in response ? response.result : response
  if (inner && typeof inner === 'object' && inner.kind === 'json' && typeof inner.payloadJson === 'string') {
    try { return JSON.parse(inner.payloadJson) } catch { return inner.payloadJson }
  }
  return inner
}

export async function callDaemonRpc(ctxOrRegistry, machineId, domain, method, params = {}, opts = {}) {
  const registry = resolveDaemonRegistry(ctxOrRegistry)
  const targetMachine = cleanStr(machineId, MAX_ID_LEN)
  if (!registry || !targetMachine) {
    const err = new Error('Daemon registry or machineId unavailable')
    err.code = 'MACHINE_OFFLINE'
    throw err
  }
  const signal = opts.signal
  let policyEnvelope = opts.policyEnvelope
  if (!policyEnvelope) {
    const hasSigner = typeof registry.signPolicyEnvelope === 'function' || typeof registry.issuePolicyEnvelope === 'function'
    if (hasSigner) {
      const workspaceRoot = cleanStr(opts.workspaceRoot || params.repoPath || params.worktreePath || params.cwd, MAX_PATH_LEN)
      const signed = await signExecutionPolicyEnvelope(registry, {
        machineId: targetMachine,
        sessionId: opts.sessionId || 'cos-control',
        grantTier: opts.grantTier || 'read_only',
        workspaceRoot,
        writePaths: opts.writePaths || [],
        readOnlyPaths: opts.readOnlyPaths || [],
      })
      policyEnvelope = signed?.envelope
    }
  }
  if (typeof registry.dispatchRpc === 'function') {
    const res = await registry.dispatchRpc(targetMachine, {
      requestId: `cos_${randomUUID()}`,
      domain,
      method,
      params,
      ...(policyEnvelope ? { policyEnvelope } : {}),
    }, signal)
    return unwrapRpcResponse(res)
  }
  if (typeof registry.rpc === 'function') {
    return unwrapRpcResponse(await registry.rpc(targetMachine, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  if (typeof registry.call === 'function') {
    return unwrapRpcResponse(await registry.call(targetMachine, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  if (typeof registry.invoke === 'function') {
    return unwrapRpcResponse(await registry.invoke(targetMachine, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  const dot = method.indexOf('.')
  const ns = dot > 0 ? method.slice(0, dot) : domain
  const fnName = dot > 0 ? method.slice(dot + 1) : method
  const domainObj = registry[ns]
  if (domainObj && typeof domainObj[fnName] === 'function') {
    return unwrapRpcResponse(await domainObj[fnName](targetMachine, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  const err = new Error(`Daemon RPC method "${method}" not supported`)
  err.code = 'UNSUPPORTED_CAPABILITY'
  throw err
}

function defaultRemoteWorktreeDir(repoPath, branch) {
  const cleanRepo = cleanStr(repoPath, MAX_PATH_LEN).replaceAll('\\', '/').replace(/\/+$/, '') || '/workspace'
  const slug = cleanStr(branch, 96).replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || `wt-${Date.now().toString(36)}`
  return posix.join(cleanRepo, '.agents', 'worktrees', slug)
}

export async function createRemoteWorktree(ctxOrRegistry, {
  machineId,
  repoPath,
  branch,
  baseRef = null,
  targetDir = null,
  policyEnvelope = null,
  sessionId = null,
} = {}) {
  const cleanRepo = cleanStr(repoPath, MAX_PATH_LEN)
  const cleanBranch = cleanStr(branch, 128) || `cos-${Date.now().toString(36)}`
  const resolvedTargetDir = cleanStr(targetDir, MAX_PATH_LEN) || defaultRemoteWorktreeDir(cleanRepo, cleanBranch)
  const raw = await callDaemonRpc(ctxOrRegistry, machineId, 'worktree', 'worktree.create', {
    repoPath: cleanRepo,
    branch: cleanBranch,
    ...(baseRef ? { baseRef: cleanStr(baseRef, 128) } : {}),
    targetDir: resolvedTargetDir,
  }, {
    policyEnvelope,
    sessionId,
    grantTier: 'workspace_write',
    workspaceRoot: cleanRepo,
    writePaths: [resolvedTargetDir, cleanRepo].filter(Boolean),
  })
  const worktreePath = cleanStr(raw?.path ?? raw?.worktreePath ?? raw?.targetDir, MAX_PATH_LEN) || resolvedTargetDir
  return {
    ok: true,
    remote: true,
    machineId: cleanStr(machineId, MAX_ID_LEN),
    repoPath: cleanRepo,
    path: worktreePath,
    branch: cleanStr(raw?.branch, 128) || cleanBranch,
    baseRef: cleanStr(raw?.baseRef, 128) || (baseRef ? cleanStr(baseRef, 128) : null),
    headSha: cleanStr(raw?.headSha, 64) || null,
  }
}

export async function listRemoteWorktrees(ctxOrRegistry, { machineId, repoPath, policyEnvelope = null } = {}) {
  const cleanRepo = cleanStr(repoPath, MAX_PATH_LEN)
  const raw = await callDaemonRpc(ctxOrRegistry, machineId, 'worktree', 'worktree.list', {
    repoPath: cleanRepo,
  }, { policyEnvelope, workspaceRoot: cleanRepo })
  if (Array.isArray(raw)) return raw
  if (Array.isArray(raw?.worktrees)) return raw.worktrees
  if (Array.isArray(raw?.items)) return raw.items
  return []
}

export async function removeRemoteWorktree(ctxOrRegistry, {
  machineId,
  repoPath,
  worktreePath,
  force = false,
  policyEnvelope = null,
} = {}) {
  const cleanRepo = cleanStr(repoPath, MAX_PATH_LEN)
  const cleanWt = cleanStr(worktreePath, MAX_PATH_LEN)
  const raw = await callDaemonRpc(ctxOrRegistry, machineId, 'worktree', 'worktree.remove', {
    repoPath: cleanRepo,
    worktreePath: cleanWt,
    ...(force ? { force: true } : {}),
  }, {
    policyEnvelope,
    grantTier: 'workspace_write',
    workspaceRoot: cleanRepo || cleanWt,
    writePaths: [cleanWt, cleanRepo].filter(Boolean),
  })
  return { ok: true, removed: true, machineId, repoPath: cleanRepo, worktreePath: cleanWt, raw }
}

export async function pruneRemoteWorktrees(ctxOrRegistry, {
  machineId,
  repoPath,
  olderThanMs = null,
  policyEnvelope = null,
} = {}) {
  const cleanRepo = cleanStr(repoPath, MAX_PATH_LEN)
  const params = {
    repoPath: cleanRepo,
    ...(typeof olderThanMs === 'number' && Number.isFinite(olderThanMs) ? { olderThanMs } : {}),
  }
  try {
    const raw = await callDaemonRpc(ctxOrRegistry, machineId, 'worktree', 'worktree.prune', params, {
      policyEnvelope,
      grantTier: 'workspace_write',
      workspaceRoot: cleanRepo,
      writePaths: [cleanRepo].filter(Boolean),
    })
    return { ok: true, method: 'worktree.prune', raw }
  } catch (err) {
    if (err?.code !== 'UNSUPPORTED_CAPABILITY' && err?.code !== 'NOT_FOUND') {
      try {
        const gcRaw = await callDaemonRpc(ctxOrRegistry, machineId, 'worktree', 'worktree.gc', params, {
          policyEnvelope,
          grantTier: 'workspace_write',
          workspaceRoot: cleanRepo,
          writePaths: [cleanRepo].filter(Boolean),
        })
        return { ok: true, method: 'worktree.gc', raw: gcRaw }
      } catch {
        throw err
      }
    }
    const gcRaw = await callDaemonRpc(ctxOrRegistry, machineId, 'worktree', 'worktree.gc', params, {
      policyEnvelope,
      grantTier: 'workspace_write',
      workspaceRoot: cleanRepo,
      writePaths: [cleanRepo].filter(Boolean),
    })
    return { ok: true, method: 'worktree.gc', raw: gcRaw }
  }
}

export async function gcDoneRemoteWorktree(ctxOrRegistry, dispatchRecord, { prune = true, force = false, logger = null } = {}) {
  const registry = resolveDaemonRegistry(ctxOrRegistry)
  if (!registry || !dispatchRecord || typeof dispatchRecord !== 'object') {
    return { ok: false, skipped: true, reason: 'no_daemon_registry' }
  }
  const machineId = cleanStr(
    dispatchRecord.machineId
    ?? (dispatchRecord.bindingMode === 'dshd' ? dispatchRecord.targetHost : ''),
    MAX_ID_LEN,
  )
  const worktreePath = cleanStr(dispatchRecord.remoteWorktreePath ?? (dispatchRecord.useWorktree ? (dispatchRecord.remoteCwd ?? dispatchRecord.cwd) : ''), MAX_PATH_LEN)
  const repoPath = cleanStr(dispatchRecord.remoteRepoPath ?? dispatchRecord.repoPath ?? worktreePath, MAX_PATH_LEN)
  if (!machineId || !worktreePath || dispatchRecord.useWorktree !== true) {
    return { ok: false, skipped: true, reason: 'not_remote_worktree' }
  }
  let removed = false
  let pruned = false
  let error = null
  try {
    await removeRemoteWorktree(registry, {
      machineId,
      repoPath,
      worktreePath,
      force,
      policyEnvelope: dispatchRecord.policyEnvelope ?? null,
    })
    removed = true
  } catch (err) {
    error = err?.message ?? String(err)
    logger?.warn?.(`chief-of-staff: remote worktree.remove failed (${machineId} ${worktreePath}): ${error}`)
  }
  if (prune) {
    try {
      await pruneRemoteWorktrees(registry, {
        machineId,
        repoPath,
        policyEnvelope: dispatchRecord.policyEnvelope ?? null,
      })
      pruned = true
    } catch {}
  }
  return { ok: removed, removed, pruned, machineId, repoPath, worktreePath, ...(error ? { error } : {}) }
}

export async function sweepDoneRemoteWorktrees(ctxOrRegistry, dispatches = [], opts = {}) {
  const results = []
  for (const rec of Array.isArray(dispatches) ? dispatches : []) {
    if (!rec?.settledAt || rec.useWorktree !== true) continue
    if (!rec.machineId && rec.bindingMode !== 'dshd') continue
    const res = await gcDoneRemoteWorktree(ctxOrRegistry, rec, opts)
    if (!res.skipped) results.push({ sessionId: rec.sessionId ?? null, taskId: rec.taskId ?? null, ...res })
  }
  return results
}

export async function probeRemoteGitFact(ctxOrRegistry, {
  machineId,
  cwd,
  baseHeadSha = null,
  baseDirtyFingerprint = null,
  policyEnvelope = null,
} = {}) {
  const registry = resolveDaemonRegistry(ctxOrRegistry)
  const targetMachine = cleanStr(machineId, MAX_ID_LEN)
  const cleanCwd = cleanStr(cwd, MAX_PATH_LEN)
  if (!registry || !targetMachine) return { available: false, reason: 'remote_host' }
  if (!cleanCwd) return { available: false, reason: 'no_cwd' }
  const node = lookupDaemonMachine(registry, targetMachine)
  if (node && !isMachineOnline(node)) {
    return { available: false, reason: 'machine_offline', machineId: targetMachine }
  }
  try {
    const raw = await callDaemonRpc(registry, targetMachine, 'git', 'git.probeFact', {
      repoPath: cleanCwd,
      ...(baseHeadSha ? { baseHeadSha } : {}),
      ...(baseDirtyFingerprint ? { baseDirtyFingerprint } : {}),
      priority: 'high',
    }, { policyEnvelope, workspaceRoot: cleanCwd })
    const fact = raw?.fact ?? raw
    if (!fact || typeof fact !== 'object' || fact.available === false) {
      return { available: false, reason: fact?.reason || 'remote_git_failed', machineId: targetMachine }
    }
    const dirtyFiles = Array.isArray(fact.dirtyFiles) ? fact.dirtyFiles.slice(0, 20) : []
    const dirty = fact.dirty === true || dirtyFiles.length > 0
    const dirtyFingerprint = typeof fact.dirtyFingerprint === 'string' && fact.dirtyFingerprint
      ? fact.dirtyFingerprint
      : (dirty && dirtyFiles.length > 0 ? shortHash(dirtyFiles.join('\n')) : null)
    const aheadCount = typeof fact.aheadCount === 'number'
      ? fact.aheadCount
      : (typeof fact.ahead === 'number' ? fact.ahead : null)
    const normalized = normalizeGitFact({
      available: true,
      headSha: typeof fact.headSha === 'string' ? fact.headSha.toLowerCase() : null,
      branch: typeof fact.branch === 'string' ? fact.branch : null,
      upstream: typeof fact.upstream === 'string' ? fact.upstream : null,
      dirty,
      dirtyCount: typeof fact.dirtyCount === 'number' ? fact.dirtyCount : (dirty ? Math.max(1, dirtyFiles.length) : 0),
      dirtyFiles,
      dirtyFingerprint,
      aheadCount,
      containedInRemote: fact.containedInRemote === true,
      commitsSinceBase: Array.isArray(fact.commitsSinceBase) ? fact.commitsSinceBase.slice(0, 10) : [],
    })
    return { ...normalized, remote: true, machineId: targetMachine, repoRoot: fact.repoRoot || cleanCwd }
  } catch (err) {
    return { available: false, reason: err?.code === 'MACHINE_OFFLINE' ? 'machine_offline' : 'remote_git_failed', machineId: targetMachine }
  }
}

export function discoverDaemonExecutionHosts(ctx) {
  const registry = resolveDaemonRegistry(ctx)
  if (!registry) return { cloudHosts: [], sshHosts: [], allHosts: [] }
  const machines = listDaemonMachines(registry)
  const cloudHosts = []
  const sshHosts = []
  const allHosts = []
  for (const m of machines) {
    const id = machineIdOf(m)
    if (!id) continue
    const tags = cleanTags(m?.tags)
    const lowerTags = new Set(tags.map(t => t.toLowerCase()))
    const online = isMachineOnline(m)
    const isEphemeral = m?.lifecycle === 'ephemeral' || lowerTags.has('ephemeral') || lowerTags.has('cloud') || lowerTags.has('sandbox')
    const entry = {
      id,
      machineId: id,
      handle: id,
      label: cleanStr(m?.label ?? m?.name, MAX_ID_LEN) || id,
      provider: 'dshd',
      tags,
      online,
      status: m?.status ?? (online ? 'online' : 'offline'),
      bindable: online,
      bindingMode: 'dshd',
    }
    allHosts.push(entry)
    if (isEphemeral) cloudHosts.push(entry)
    else sshHosts.push(entry)
  }
  return { cloudHosts, sshHosts, allHosts }
}

export function resolveRemoteExecutionPlan({
  ctx,
  chosenTarget,
  chosenHost,
  requestedMachineId = null,
  requestedMachineTags = [],
  requestedUseWorktree,
  defaults = {},
  catalog = [],
  offlinePolicy = 'fail_fast',
} = {}) {
  const explicitMachine = cleanStr(requestedMachineId, MAX_ID_LEN) || null
  const tags = cleanTags(requestedMachineTags)
  const isRemoteTarget = chosenTarget === 'compute_cloud' || chosenTarget === 'herdr_ssh' || Boolean(explicitMachine) || tags.length > 0
  if (!isRemoteTarget) return null

  const registry = resolveDaemonRegistry(ctx)
  const wantWorktree = typeof requestedUseWorktree === 'boolean' ? requestedUseWorktree : (defaults.useWorktree === true)
  const effectiveTarget = chosenTarget === 'compute_cloud' || chosenTarget === 'herdr_ssh' ? chosenTarget : 'compute_cloud'
  const hostHint = explicitMachine || cleanStr(chosenHost, MAX_ID_LEN) || null

  if (registry) {
    const allMachines = listDaemonMachines(registry)
    let matched = hostHint ? lookupDaemonMachine(registry, hostHint) : null
    if (!matched && !hostHint) {
      const tagMatches = tags.length > 0
        ? allMachines.filter(m => {
          const have = new Set(cleanTags(m?.tags).map(t => t.toLowerCase()))
          return tags.every(t => have.has(t.toLowerCase()))
        })
        : allMachines
      const preferredPool = chosenTarget === 'compute_cloud'
        ? tagMatches.filter(m => m?.lifecycle === 'ephemeral' || cleanTags(m?.tags).some(t => ['ephemeral', 'cloud', 'sandbox'].includes(t.toLowerCase())))
        : tagMatches
      const pool = preferredPool.length > 0 ? preferredPool : tagMatches
      matched = pool.find(isMachineOnline) ?? pool[0] ?? null
    }

    if (matched && isMachineOnline(matched)) {
      const mid = machineIdOf(matched)
      return {
        requestedExecutionTarget: chosenTarget || effectiveTarget,
        requestedTargetHost: hostHint,
        executionTarget: effectiveTarget,
        targetHost: mid,
        machineId: mid,
        execHostHandle: null,
        bindingMode: 'dshd',
        degraded: false,
        failClosed: false,
        queuedOffline: false,
        useWorktree: wantWorktree,
        executionNote: `Remote dshd machine bound (${mid}); workspace tools, worktree, and git.probeFact run via daemonRegistry.`,
        warning: null,
      }
    }

    const offlineMachineId = matched ? machineIdOf(matched) : hostHint
    const reasonMsg = offlineMachineId
      ? `MACHINE_OFFLINE: Remote dshd machine "${offlineMachineId}" is offline or unreachable; refusing silent local fallback.`
      : `MACHINE_OFFLINE: No online dshd machine available for executionTarget "${effectiveTarget}"; refusing silent local fallback.`
    if (offlinePolicy === 'queue_until_online') {
      return {
        requestedExecutionTarget: chosenTarget || effectiveTarget,
        requestedTargetHost: hostHint,
        executionTarget: effectiveTarget,
        targetHost: offlineMachineId,
        machineId: offlineMachineId,
        targetMachineTags: tags,
        execHostHandle: null,
        bindingMode: 'dshd',
        degraded: false,
        failClosed: false,
        queuedOffline: true,
        offlineStatus: 'queued_machine_offline',
        code: 'MACHINE_OFFLINE',
        status: 503,
        message: reasonMsg,
        useWorktree: wantWorktree,
        executionNote: '',
        warning: null,
      }
    }
    return {
      requestedExecutionTarget: chosenTarget || effectiveTarget,
      requestedTargetHost: hostHint,
      executionTarget: effectiveTarget,
      targetHost: offlineMachineId,
      machineId: offlineMachineId,
      execHostHandle: null,
      bindingMode: 'dshd',
      degraded: false,
      failClosed: true,
      queuedOffline: false,
      code: 'MACHINE_OFFLINE',
      status: 503,
      message: reasonMsg,
      useWorktree: wantWorktree,
      executionNote: '',
      warning: null,
    }
  }

  const targetEntry = Array.isArray(catalog) ? catalog.find(t => t.id === effectiveTarget) : null
  const hosts = targetEntry?.hosts ?? []
  const lowerHost = hostHint ? hostHint.toLowerCase() : ''
  const matchedExecHost = hostHint
    ? hosts.find(h => h.id === hostHint || h.label === hostHint || h.handle === hostHint || h.id?.toLowerCase() === lowerHost || h.label?.toLowerCase() === lowerHost)
    : (hosts.find(h => h.bindable && h.online !== false && h.execHostHandle) ?? null)

  if (matchedExecHost && matchedExecHost.online !== false && matchedExecHost.bindable && matchedExecHost.execHostHandle) {
    return {
      requestedExecutionTarget: chosenTarget || effectiveTarget,
      requestedTargetHost: hostHint,
      executionTarget: effectiveTarget,
      targetHost: matchedExecHost.id,
      machineId: null,
      execHostHandle: matchedExecHost.execHostHandle,
      bindingMode: 'exec_host',
      degraded: false,
      failClosed: false,
      queuedOffline: false,
      useWorktree: false,
      executionNote: effectiveTarget === 'compute_cloud'
        ? `Cloud sandbox execution host bound (${matchedExecHost.id}); workspace commands and file tools run on this remote host.`
        : `Remote SSH execution host bound (${matchedExecHost.id}); workspace commands and file tools run on this remote host.`,
      warning: null,
    }
  }

  return {
    requestedExecutionTarget: chosenTarget || effectiveTarget,
    requestedTargetHost: hostHint,
    executionTarget: effectiveTarget,
    targetHost: hostHint,
    machineId: hostHint,
    execHostHandle: null,
    bindingMode: 'remote_unavailable',
    degraded: false,
    failClosed: true,
    queuedOffline: false,
    code: 'MACHINE_OFFLINE',
    status: 503,
    message: hostHint
      ? `MACHINE_OFFLINE: Remote target "${effectiveTarget}" host "${hostHint}" is offline or unavailable (no paired dshd or bound execHost); refusing silent local execution.`
      : `MACHINE_OFFLINE: Remote target "${effectiveTarget}" has no online paired dshd or bound execHost; refusing silent local execution.`,
    useWorktree: wantWorktree,
    executionNote: '',
    warning: null,
  }
}

export async function prepareDaemonDispatch({
  ctx,
  machineId,
  sessionId,
  repoPath,
  useWorktree,
  branchName,
  baseRef,
  grantTier,
  writePaths,
  readOnlyPaths,
  workerNotesDir,
  nmemAgentId,
  expiresAtMs,
}) {
  const dshFsRoots = {
    fs: 'dshfs://fs',
    ro: 'dshfs://ro',
    run: 'dshfs://run',
    ...(workerNotesDir ? { workerNotesDir } : {}),
  }
  const signedPolicy = await signExecutionPolicyEnvelope(ctx, {
    machineId,
    sessionId,
    grantTier,
    writePaths: writePaths ?? [],
    readOnlyPaths: Array.isArray(readOnlyPaths) ? readOnlyPaths.filter(Boolean) : [],
    workspaceRoot: repoPath,
    dshFsRoots,
    nmemAgentId: nmemAgentId ?? null,
    expiresAtMs: expiresAtMs ?? null,
  })
  let remoteWorktree = null
  if (useWorktree) {
    remoteWorktree = await createRemoteWorktree(ctx, {
      machineId,
      repoPath,
      branch: branchName,
      baseRef,
      policyEnvelope: signedPolicy.envelope,
      sessionId,
    })
  }
  return { signedPolicy, remoteWorktree, remoteCwd: remoteWorktree?.path || repoPath }
}
