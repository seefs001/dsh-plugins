import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, posix } from 'node:path'

export const OFFLINE_POLICIES = ['queue_until_online', 'fail_fast', 'fallback_ephemeral']
export const OFFLINE_QUEUE_STATUS_QUEUED = 'queued_machine_offline'
export const OFFLINE_QUEUE_STATUS_WAKING = 'waking'
export const OFFLINE_QUEUE_STATUS_DISPATCHED = 'dispatched'
export const OFFLINE_QUEUE_STATUS_FAILED = 'failed'
export const OFFLINE_QUEUE_STATUS_CANCELLED = 'cancelled'

const MAX_MACHINE_ID_LEN = 128
const MAX_TAGS = 16
const MAX_TAG_LEN = 48
const MAX_QUEUE_ENTRIES = 200
const DEFAULT_POLICY_TTL_MS = 5 * 60 * 1000

const cordisDenied = Symbol('cordisDenied')

function readServiceProbe(value, key) {
  try {
    return value[key]
  } catch {
    return cordisDenied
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

const DAEMON_REGISTRY_FN_KEYS = [
  'dispatchRpc',
  'listMachines',
  'getMachine',
  'openRpcStream',
  'rpc',
  'call',
  'invoke',
  'onMachineChange',
  'onMachineOnline',
  'on',
  'subscribe',
  'issuePolicyEnvelope',
  'signPolicyEnvelope',
  'mintDirectAttachTicket',
  'issueDirectAttachTicket',
]
const DAEMON_REGISTRY_OBJECT_KEYS = ['fs', 'git']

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

export function resolveDaemonRegistry(ctx) {
  if (!ctx || typeof ctx !== 'object') return null
  if (typeof ctx.get === 'function') {
    try {
      const fromGet = ctx.get('daemonRegistry')
      if (isDaemonRegistryLike(fromGet)) return fromGet
    } catch {}
  }
  try {
    const direct = Reflect.get(ctx, 'daemonRegistry')
    if (isDaemonRegistryLike(direct)) return direct
  } catch {}
  return null
}

function cleanStr(value, maxLen = MAX_MACHINE_ID_LEN) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLen)
}

export function normalizeMachineId(value) {
  const s = cleanStr(value, MAX_MACHINE_ID_LEN)
  return s || null
}

export function normalizeMachineTags(value) {
  if (!Array.isArray(value)) return []
  const out = []
  const seen = new Set()
  for (const item of value) {
    const tag = cleanStr(item, MAX_TAG_LEN)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(tag)
    if (out.length >= MAX_TAGS) break
  }
  return out
}

export function normalizeOfflinePolicy(value) {
  const s = cleanStr(value, 32)
  return OFFLINE_POLICIES.includes(s) ? s : null
}

export function normalizeMachineSelector(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const machineId = normalizeMachineId(raw.machineId ?? raw.targetMachineId)
  const tags = normalizeMachineTags(raw.tags ?? raw.targetMachineTags ?? raw.requiredTags)
  const offlinePolicy = normalizeOfflinePolicy(raw.offlinePolicy)
  if (!machineId && tags.length === 0 && !offlinePolicy) return null
  return {
    ...(machineId ? { machineId } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    ...(offlinePolicy ? { offlinePolicy } : {}),
  }
}

export function pickTaskMachineTargeting(raw) {
  if (!raw || typeof raw !== 'object') return {}
  const selector = normalizeMachineSelector(raw.machineSelector)
  const targetMachineId = normalizeMachineId(raw.targetMachineId ?? selector?.machineId)
  const targetMachineTags = normalizeMachineTags(raw.targetMachineTags ?? selector?.tags)
  const offlinePolicy = normalizeOfflinePolicy(raw.offlinePolicy ?? selector?.offlinePolicy)
  return {
    ...(targetMachineId ? { targetMachineId } : {}),
    ...(targetMachineTags.length > 0 ? { targetMachineTags } : {}),
    ...(selector ? { machineSelector: selector } : {}),
    ...(offlinePolicy ? { offlinePolicy } : {}),
  }
}

export function mergeTaskMachineTargeting(existing, op) {
  const hasAny = op && (
    op.targetMachineId !== undefined
    || op.targetMachineTags !== undefined
    || op.machineSelector !== undefined
    || op.offlinePolicy !== undefined
  )
  if (!hasAny) return pickTaskMachineTargeting(existing)
  const selector = op.machineSelector !== undefined
    ? normalizeMachineSelector(op.machineSelector)
    : normalizeMachineSelector(existing?.machineSelector)
  const targetMachineId = op.targetMachineId !== undefined
    ? normalizeMachineId(op.targetMachineId)
    : (op.machineSelector !== undefined ? (selector?.machineId ?? null) : normalizeMachineId(existing?.targetMachineId))
  const targetMachineTags = op.targetMachineTags !== undefined
    ? normalizeMachineTags(op.targetMachineTags)
    : (op.machineSelector !== undefined ? (selector?.tags ?? []) : normalizeMachineTags(existing?.targetMachineTags))
  const offlinePolicy = op.offlinePolicy !== undefined
    ? normalizeOfflinePolicy(op.offlinePolicy)
    : (op.machineSelector !== undefined ? (selector?.offlinePolicy ?? null) : normalizeOfflinePolicy(existing?.offlinePolicy))
  return {
    ...(targetMachineId ? { targetMachineId } : {}),
    ...(targetMachineTags.length > 0 ? { targetMachineTags } : {}),
    ...(selector ? { machineSelector: selector } : {}),
    ...(offlinePolicy ? { offlinePolicy } : {}),
  }
}

export function pickProjectMachineTargeting(raw) {
  if (!raw || typeof raw !== 'object') return {}
  const defaultMachineId = normalizeMachineId(raw.defaultMachineId ?? raw.targetMachineId ?? raw.environment?.machineId)
  const requiredTags = normalizeMachineTags(raw.requiredTags ?? raw.targetMachineTags)
  const offlinePolicy = normalizeOfflinePolicy(raw.offlinePolicy)
  const daemonDir = raw.environment?.kind === 'daemon_dir' && normalizeMachineId(raw.environment?.machineId) && cleanStr(raw.environment?.path, 512)
    ? {
      kind: 'daemon_dir',
      machineId: normalizeMachineId(raw.environment.machineId),
      path: cleanStr(raw.environment.path, 512),
    }
    : null
  return {
    ...(defaultMachineId ? { defaultMachineId } : {}),
    ...(requiredTags.length > 0 ? { requiredTags } : {}),
    ...(offlinePolicy ? { offlinePolicy } : {}),
    ...(daemonDir ? { environment: daemonDir } : {}),
  }
}

export function mergeProjectMachineTargeting(existing, op) {
  const hasAny = op && (
    op.defaultMachineId !== undefined
    || op.targetMachineId !== undefined
    || op.requiredTags !== undefined
    || op.targetMachineTags !== undefined
    || op.offlinePolicy !== undefined
    || op.environment !== undefined
  )
  if (!hasAny) return pickProjectMachineTargeting(existing)
  return pickProjectMachineTargeting({
    defaultMachineId: op.defaultMachineId !== undefined ? op.defaultMachineId : (op.targetMachineId !== undefined ? op.targetMachineId : existing?.defaultMachineId),
    requiredTags: op.requiredTags !== undefined ? op.requiredTags : (op.targetMachineTags !== undefined ? op.targetMachineTags : existing?.requiredTags),
    offlinePolicy: op.offlinePolicy !== undefined ? op.offlinePolicy : existing?.offlinePolicy,
    environment: op.environment !== undefined ? op.environment : existing?.environment,
  })
}

export function isMachineOnline(node) {
  if (!node || typeof node !== 'object') return false
  if (typeof node.status === 'string') return node.status.toLowerCase() === 'online'
  if (typeof node.online === 'boolean') return node.online
  if (typeof node.connected === 'boolean') return node.connected
  return false
}

function machineIdOf(node) {
  return normalizeMachineId(node?.machineId ?? node?.id ?? node?.hostId)
}

function machineTagsOf(node) {
  return normalizeMachineTags(node?.tags ?? node?.capabilities?.tags ?? [])
}

function machineMatchesTags(node, requiredTags) {
  if (!Array.isArray(requiredTags) || requiredTags.length === 0) return true
  const have = new Set(machineTagsOf(node).map(t => t.toLowerCase()))
  return requiredTags.every(tag => have.has(tag.toLowerCase()))
}

export function listDaemonMachines(registry) {
  if (!registry) return []
  try {
    if (typeof registry.listMachines === 'function') {
      const list = registry.listMachines()
      return Array.isArray(list) ? list : []
    }
    if (Array.isArray(registry.machines)) return registry.machines
    if (registry.machines instanceof Map) return [...registry.machines.values()]
  } catch {}
  return []
}

export function lookupDaemonMachine(registry, machineId) {
  const id = normalizeMachineId(machineId)
  if (!registry || !id) return null
  if (typeof registry.getMachine === 'function') {
    try {
      const hit = registry.getMachine(id)
      if (hit) return hit
    } catch {}
  }
  return listDaemonMachines(registry).find(m => machineIdOf(m) === id) ?? null
}

export function resolveRemoteTarget({ task = null, project = null, body = null, query = null, ctx = null } = {}) {
  const bodyEnv = body?.environment?.kind === 'daemon_dir' ? body.environment : null
  const taskEnv = task?.environment?.kind === 'daemon_dir' ? task.environment : null
  const projEnv = project?.environment?.kind === 'daemon_dir' ? project.environment : null
  let wsEnv = null
  const wsEnvSvc = ctx?.get?.('workspaceEnvironment')
  const wsId = cleanStr(body?.workspaceId ?? task?.workspaceId ?? project?.workspaceId, 128)
  if (wsId && typeof wsEnvSvc?.resolveEnvironment === 'function') {
    try {
      const resolved = wsEnvSvc.resolveEnvironment(wsId)
      if (resolved?.kind === 'daemon_dir' || resolved?.kind === 'ephemeral_sandbox') wsEnv = resolved
    } catch {}
  }
  const env = bodyEnv ?? taskEnv ?? projEnv ?? wsEnv
  const bodySelector = normalizeMachineSelector(body?.machineSelector)
  const taskSelector = normalizeMachineSelector(task?.machineSelector)
  const machineId = normalizeMachineId(
    query?.machineId
    ?? body?.targetMachineId
    ?? body?.machineId
    ?? bodySelector?.machineId
    ?? env?.machineId
    ?? task?.targetMachineId
    ?? taskSelector?.machineId
    ?? project?.defaultMachineId
    ?? project?.targetMachineId,
  )
  const tags = normalizeMachineTags(
    body?.targetMachineTags
    ?? bodySelector?.tags
    ?? task?.targetMachineTags
    ?? taskSelector?.tags
    ?? project?.requiredTags
    ?? [],
  )
  const offlinePolicy = normalizeOfflinePolicy(
    body?.offlinePolicy
    ?? bodySelector?.offlinePolicy
    ?? task?.offlinePolicy
    ?? taskSelector?.offlinePolicy
    ?? project?.offlinePolicy,
  ) ?? 'queue_until_online'
  const remotePath = cleanStr(body?.cwd ?? env?.path ?? project?.cwd, 1024)
  const machineSelector = normalizeMachineSelector({
    ...(machineId ? { machineId } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    ...(offlinePolicy ? { offlinePolicy } : {}),
  })
  return {
    machineId,
    tags,
    machineSelector,
    offlinePolicy,
    remotePath,
    isRemote: Boolean(machineId || tags.length > 0 || env),
  }
}

export function selectDaemonMachine(registry, target) {
  const machineId = normalizeMachineId(target?.machineId)
  const tags = normalizeMachineTags(target?.tags)
  const machines = listDaemonMachines(registry)
  if (machineId) {
    const node = lookupDaemonMachine(registry, machineId)
    return {
      requestedMachineId: machineId,
      requestedTags: tags,
      matched: Boolean(node),
      machineId,
      node,
      online: isMachineOnline(node),
    }
  }
  if (tags.length > 0) {
    const matching = machines.filter(m => machineMatchesTags(m, tags))
    const onlineNode = matching.find(isMachineOnline) ?? null
    const chosen = onlineNode ?? matching[0] ?? null
    return {
      requestedMachineId: null,
      requestedTags: tags,
      matched: Boolean(chosen),
      machineId: chosen ? machineIdOf(chosen) : null,
      node: chosen,
      online: Boolean(onlineNode),
    }
  }
  return {
    requestedMachineId: null,
    requestedTags: [],
    matched: false,
    machineId: null,
    node: null,
    online: false,
  }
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

async function maybeSignReadPolicy(registry, { machineId, workspaceRoot, sessionId = 'task-board-preview' }) {
  const signer = typeof registry?.signPolicyEnvelope === 'function'
    ? registry.signPolicyEnvelope.bind(registry)
    : (typeof registry?.issuePolicyEnvelope === 'function' ? registry.issuePolicyEnvelope.bind(registry) : null)
  if (!signer) return undefined
  const cleanRoot = cleanStr(workspaceRoot, 1024)
  if (!cleanRoot || cleanRoot === '/') {
    const err = new Error('Concrete workspaceRoot is required to sign task-board read policy')
    err.code = 'MISSING_WORKSPACE_ROOT'
    err.status = 400
    throw err
  }
  return signer({
    machineId,
    sessionId,
    grantTier: 'read_only',
    workspaceRoot: cleanRoot,
    writePaths: [],
    allowNetwork: false,
    nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
    ttlMs: DEFAULT_POLICY_TTL_MS,
    expiresAtMs: Date.now() + DEFAULT_POLICY_TTL_MS,
  })
}

export function unwrapRpcPayload(response) {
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

export async function callDaemonRpc(registry, machineId, domain, method, params = {}, opts = {}) {
  if (!registry || !machineId) {
    const err = new Error('Daemon registry or machineId unavailable')
    err.code = 'DAEMON_UNAVAILABLE'
    throw err
  }
  const signal = opts.signal
  const policyEnvelope = opts.policyEnvelope
    ?? await maybeSignReadPolicy(registry, { machineId, workspaceRoot: opts.workspaceRoot || params.repoPath || params.cwd || '' })
  if (typeof registry.dispatchRpc === 'function') {
    const res = await registry.dispatchRpc(machineId, {
      requestId: `tb_${randomUUID()}`,
      domain,
      method,
      params,
      ...(policyEnvelope ? { policyEnvelope } : {}),
    }, signal)
    return unwrapRpcPayload(res)
  }
  if (typeof registry.rpc === 'function') {
    return unwrapRpcPayload(await registry.rpc(machineId, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  if (typeof registry.call === 'function') {
    return unwrapRpcPayload(await registry.call(machineId, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  if (typeof registry.invoke === 'function') {
    return unwrapRpcPayload(await registry.invoke(machineId, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  const dot = method.indexOf('.')
  const ns = dot > 0 ? method.slice(0, dot) : domain
  const fnName = dot > 0 ? method.slice(dot + 1) : method
  const domainObj = registry[ns]
  if (domainObj && typeof domainObj[fnName] === 'function') {
    return unwrapRpcPayload(await domainObj[fnName](machineId, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  const err = new Error(`Daemon registry does not support RPC method "${method}"`)
  err.code = 'UNSUPPORTED_CAPABILITY'
  throw err
}

function normalizeRemoteWorkspaceRoot(rawCwd) {
  const cwd = cleanStr(rawCwd, 1024)
  if (!cwd || cwd.includes('\0')) {
    const err = new Error('Workspace directory (cwd) is required for remote file preview')
    err.code = 'invalid_path'
    err.status = 400
    throw err
  }
  const unified = cwd.replaceAll('\\', '/')
  if (!unified.startsWith('/')) {
    const err = new Error('Workspace directory (cwd) must be an absolute path')
    err.code = 'invalid_path'
    err.status = 400
    throw err
  }
  const normRoot = posix.normalize(unified)
  if (
    !normRoot
    || normRoot === '/'
    || normRoot === '/dev'
    || normRoot.startsWith('/dev/')
    || normRoot === '/proc'
    || normRoot.startsWith('/proc/')
  ) {
    const err = new Error('Workspace directory (cwd) is not previewable')
    err.code = 'forbidden_path'
    err.status = 403
    throw err
  }
  return normRoot
}

function normalizeRemotePosixPath(rawPath, workspaceRoot) {
  const trimmed = cleanStr(rawPath, 1024)
  if (!trimmed || trimmed.includes('\0')) {
    const err = new Error('Valid file path is required')
    err.code = 'invalid_path'
    err.status = 400
    throw err
  }
  const unified = trimmed.replaceAll('\\', '/')
  const candidate = unified.startsWith('/')
    ? posix.normalize(unified)
    : posix.normalize(posix.join(workspaceRoot, unified))
  if (candidate === '/dev' || candidate.startsWith('/dev/') || candidate === '/proc' || candidate.startsWith('/proc/')) {
    const err = new Error('Path is not previewable')
    err.code = 'forbidden_path'
    err.status = 403
    throw err
  }
  const rel = posix.relative(workspaceRoot, candidate)
  if (rel === '..' || rel.startsWith('../') || posix.isAbsolute(rel)) {
    const err = new Error('File path escapes workspace directory')
    err.code = 'forbidden_path'
    err.status = 403
    throw err
  }
  return candidate
}

async function callDaemonFsRead(registry, machineId, targetPath, workspaceRoot) {
  const attempts = [
    ['fs.read', { path: targetPath }],
    ['fs.readFile', { path: targetPath }],
  ]
  let lastError = null
  for (const [method, params] of attempts) {
    try {
      const res = await callDaemonRpc(registry, machineId, 'fs', method, params, { workspaceRoot })
      if (typeof res === 'string') return { content: res, truncated: false, version: null }
      if (res && typeof res === 'object' && typeof res.content === 'string') {
        return {
          content: res.content,
          truncated: Boolean(res.truncated),
          version: res.version ?? null,
          encoding: res.encoding ?? 'utf8',
        }
      }
      if (res && typeof res === 'object' && typeof res.text === 'string') {
        return { content: res.text, truncated: Boolean(res.truncated), version: res.version ?? null }
      }
      return { content: '', truncated: false, version: null }
    } catch (error) {
      lastError = error
      if (error?.code === 'NOT_FOUND' || error?.code === 'ENOENT' || error?.code === 'POLICY_DENIED') break
    }
  }
  throw lastError ?? new Error('Remote fs.read failed')
}

export async function readRemoteFilePreview(registry, {
  machineId,
  filePath,
  cwd = '',
  maxPreviewBytes = 1024 * 1024,
  imageMimeByExt = {},
  binaryExts = new Set(),
  fileRawPath = '/task-board/file-raw',
} = {}) {
  const node = lookupDaemonMachine(registry, machineId)
  if (node && !isMachineOnline(node)) {
    const err = new Error(`Machine "${machineId}" is offline`)
    err.code = 'MACHINE_OFFLINE'
    err.status = 503
    throw err
  }
  const workspaceRoot = normalizeRemoteWorkspaceRoot(cwd)
  const targetPath = normalizeRemotePosixPath(filePath, workspaceRoot)
  const fileName = basename(targetPath)
  const ext = extname(targetPath).toLowerCase()
  const imageMediaType = imageMimeByExt[ext] ?? null
  let statInfo = null
  try {
    statInfo = await callDaemonRpc(registry, machineId, 'fs', 'fs.stat', { path: targetPath }, { workspaceRoot })
  } catch (err) {
    if (err?.code === 'NOT_FOUND' || err?.code === 'ENOENT') {
      const notFound = new Error('File not found')
      notFound.code = 'not_found'
      notFound.status = 404
      throw notFound
    }
  }
  if (statInfo && (statInfo.exists === false || statInfo.kind === 'directory' || statInfo.isDirectory === true)) {
    const err = new Error(statInfo.exists === false ? 'File not found' : 'Target path is not a regular file')
    err.code = statInfo.exists === false ? 'not_found' : 'invalid_path'
    err.status = statInfo.exists === false ? 404 : 400
    throw err
  }
  const size = typeof statInfo?.sizeBytes === 'number'
    ? statInfo.sizeBytes
    : (typeof statInfo?.size === 'number' ? statInfo.size : 0)
  const mtimeMs = typeof statInfo?.mtimeMs === 'number' ? statInfo.mtimeMs : Date.now()
  const rawUrl = imageMediaType
    ? `${fileRawPath}?path=${encodeURIComponent(targetPath)}&machineId=${encodeURIComponent(machineId)}`
    : null
  if (imageMediaType && ext !== '.svg') {
    return {
      path: targetPath,
      name: fileName,
      ext,
      isMarkdown: false,
      isImage: true,
      mediaType: imageMediaType,
      rawUrl,
      size,
      mtimeMs,
      binary: false,
      truncated: false,
      content: '',
      remote: true,
      machineId,
    }
  }
  if (binaryExts.has(ext)) {
    return {
      path: targetPath,
      name: fileName,
      ext,
      isMarkdown: false,
      size,
      mtimeMs,
      binary: true,
      truncated: false,
      content: '',
      remote: true,
      machineId,
    }
  }
  let readRes
  try {
    readRes = await callDaemonFsRead(registry, machineId, targetPath, workspaceRoot)
  } catch (error) {
    if (error?.code === 'NOT_FOUND' || error?.code === 'ENOENT') {
      const notFound = new Error('File not found')
      notFound.code = 'not_found'
      notFound.status = 404
      throw notFound
    }
    throw error
  }
  const fullContent = readRes.content ?? ''
  const byteLength = Buffer.byteLength(fullContent, 'utf8')
  const truncated = Boolean(readRes.truncated || byteLength > maxPreviewBytes)
  const content = byteLength > maxPreviewBytes
    ? Buffer.from(fullContent, 'utf8').subarray(0, maxPreviewBytes).toString('utf8')
    : fullContent
  const resolvedSize = size || readRes.version?.sizeBytes || byteLength
  const resolvedMtime = statInfo?.mtimeMs ?? readRes.version?.mtimeMs ?? mtimeMs
  return {
    path: targetPath,
    name: fileName,
    ext,
    isMarkdown: ext === '.md' || ext === '.markdown' || ext === '.mdx',
    ...(imageMediaType ? { isImage: true, mediaType: imageMediaType, rawUrl } : {}),
    size: resolvedSize,
    mtimeMs: resolvedMtime,
    binary: false,
    truncated,
    content,
    remote: true,
    machineId,
  }
}

export async function collectRemoteGitSummary(registry, { machineId, cwd } = {}) {
  if (!registry || !machineId || !cwd) return null
  try {
    const [statusRes, diffRes] = await Promise.all([
      callDaemonRpc(registry, machineId, 'git', 'git.status', { repoPath: cwd, priority: 'normal' }, { workspaceRoot: cwd }).catch(() => null),
      callDaemonRpc(registry, machineId, 'git', 'git.diff', { repoPath: cwd, priority: 'normal' }, { workspaceRoot: cwd }).catch(() => null),
    ])
    const statusText = typeof statusRes === 'string'
      ? statusRes
      : (typeof statusRes?.status === 'string' ? statusRes.status : (Array.isArray(statusRes?.lines) ? statusRes.lines.join('\n') : ''))
    const diffText = typeof diffRes === 'string'
      ? diffRes
      : (typeof diffRes?.diffStat === 'string' ? diffRes.diffStat : (typeof diffRes?.patch === 'string' ? diffRes.patch : ''))
    const commitsText = typeof statusRes?.commits === 'string' ? statusRes.commits : ''
    if (!statusText && !diffText && !commitsText) return null
    return {
      status: statusText.slice(0, 1800),
      diffStat: diffText.slice(0, 1800),
      commits: commitsText.slice(0, 900),
      remote: true,
      machineId,
    }
  } catch {
    return null
  }
}

export async function collectRemoteTaskDiff(registry, {
  machineId,
  cwd,
  taskId,
  identifier,
  mode = 'auto',
  base = '',
  maxBytes = 512 * 1024,
  summarizeUnifiedPatch,
} = {}) {
  const generatedAt = Date.now()
  const basePayload = {
    taskId,
    identifier,
    cwd: cwd || '',
    repoRoot: cwd || '',
    branch: '',
    headSha: '',
    baseRef: base || '',
    mergeBase: '',
    requestedMode: mode,
    mode: mode === 'branch' ? 'branch' : 'uncommitted',
    commitsAhead: 0,
    uncommittedCount: 0,
    untrackedCount: 0,
    truncated: false,
    bytes: 0,
    maxBytes,
    summary: { fileCount: 0, additions: 0, deletions: 0, binaryCount: 0 },
    patch: '',
    generatedAt,
    remote: true,
    machineId,
  }
  const node = lookupDaemonMachine(registry, machineId)
  if (node && !isMachineOnline(node)) {
    return { ...basePayload, available: false, isGitRepo: false, reason: 'machine_offline' }
  }
  if (!cwd) {
    return { ...basePayload, available: false, isGitRepo: false, reason: 'no_workspace' }
  }
  const cleanBase = typeof base === 'string' ? base.trim() : ''
  if (cleanBase && !isSafeGitRef(cleanBase)) {
    const err = new Error('Invalid base ref')
    err.code = 'invalid_ref'
    err.status = 400
    throw err
  }
  try {
    const [factRaw, diffRaw] = await Promise.all([
      callDaemonRpc(registry, machineId, 'git', 'git.probeFact', { repoPath: cwd, priority: 'high' }, { workspaceRoot: cwd }).catch(() => null),
      callDaemonRpc(registry, machineId, 'git', 'git.diff', {
        repoPath: cwd,
        ...(cleanBase ? { baseRef: cleanBase } : {}),
        priority: 'high',
      }, { workspaceRoot: cwd }),
    ])
    const fact = factRaw?.fact ?? factRaw ?? null
    const rawPatch = typeof diffRaw === 'string'
      ? diffRaw
      : (typeof diffRaw?.patch === 'string' ? diffRaw.patch : (typeof diffRaw?.diff === 'string' ? diffRaw.diff : ''))
    const rawBytes = Buffer.byteLength(rawPatch, 'utf8')
    const truncated = rawBytes > maxBytes
    const patch = truncated ? Buffer.from(rawPatch, 'utf8').subarray(0, maxBytes).toString('utf8') : rawPatch
    const summary = typeof summarizeUnifiedPatch === 'function'
      ? summarizeUnifiedPatch(patch)
      : { fileCount: 0, additions: 0, deletions: 0, binaryCount: 0 }
    return {
      ...basePayload,
      available: true,
      isGitRepo: true,
      repoRoot: fact?.repoRoot || cwd,
      branch: fact?.branch || '',
      headSha: typeof fact?.headSha === 'string' ? fact.headSha.slice(0, 12) : '',
      commitsAhead: typeof fact?.ahead === 'number' ? fact.ahead : 0,
      uncommittedCount: fact?.dirty ? 1 : 0,
      untrackedCount: fact?.hasUntracked ? 1 : 0,
      truncated,
      bytes: Buffer.byteLength(patch, 'utf8'),
      summary,
      patch,
    }
  } catch {
    return { ...basePayload, available: false, isGitRepo: false, reason: 'remote_git_failed' }
  }
}

export function subscribeDaemonOnline(registry, handler) {
  if (!registry || typeof handler !== 'function') return () => {}
  const disposers = []
  let disposed = false
  const emitOnline = raw => {
    if (disposed) return
    const machine = raw?.machine ?? raw
    const machineId = typeof raw === 'string'
      ? normalizeMachineId(raw)
      : normalizeMachineId(machine?.machineId ?? machine?.id ?? raw?.machineId)
    if (!machineId) return
    const status = typeof machine?.status === 'string' ? machine.status.toLowerCase() : null
    if (status && status !== 'online') return
    if (typeof machine?.online === 'boolean' && !machine.online) return
    const tags = machineTagsOf(machine)
    handler({ machineId, tags, machine: typeof machine === 'object' && machine ? machine : { machineId, status: 'online', tags } })
  }

  if (typeof registry.onMachineOnline === 'function') {
    const off = registry.onMachineOnline(ev => emitOnline(ev))
    if (typeof off === 'function') disposers.push(off)
  } else if (typeof registry.onMachineChange === 'function') {
    const off = registry.onMachineChange(ev => {
      if (!ev) return
      if (ev.kind === 'paired' || ev.kind === 'status_changed' || ev.kind === 'endpoint_switched') {
        if (isMachineOnline(ev.machine)) emitOnline(ev.machine)
      }
    })
    if (typeof off === 'function') disposers.push(off)
  } else if (typeof registry.on === 'function') {
    const listener = ev => emitOnline(ev)
    const off = registry.on('machine:online', listener)
    if (typeof off === 'function') {
      disposers.push(off)
    } else if (typeof registry.off === 'function') {
      disposers.push(() => registry.off('machine:online', listener))
    } else if (typeof registry.removeListener === 'function') {
      disposers.push(() => registry.removeListener('machine:online', listener))
    }
  } else if (typeof registry.subscribe === 'function') {
    const off = registry.subscribe(ev => {
      if (!ev) return
      if (ev.type === 'machine:online' || ev.event === 'machine:online' || ev.kind === 'status_changed' || ev.kind === 'paired') {
        emitOnline(ev.machine ?? ev)
      }
    })
    if (typeof off === 'function') disposers.push(off)
  }

  return () => {
    disposed = true
    for (const fn of disposers.splice(0)) {
      try { fn() } catch {}
    }
  }
}

export function createOfflineDispatchQueue({
  ctx = null,
  persistPath = null,
  executeDispatch,
  onEvent = null,
  logger = null,
} = {}) {
  const entries = new Map()
  let persistTail = Promise.resolve()
  let unsubscribe = null
  let attachedRegistry = null
  let disposed = false

  const emitLifecycle = (entry, status, reason) => {
    const lifecycle = ctx?.get?.('sessionLifecycle')
    const key = entry.sessionId || `queued:${entry.taskId}:${entry.queueId}`
    if (typeof lifecycle?.publishTransition === 'function') {
      try {
        lifecycle.publishTransition(key, status, {
          ...(entry.targetMachineId ? { machineId: entry.targetMachineId } : {}),
          reason,
        })
      } catch {}
    }
    const middleware = ctx?.get?.('executionMiddleware')
    if (status === OFFLINE_QUEUE_STATUS_QUEUED && typeof middleware?.publishNotice === 'function') {
      try {
        middleware.publishNotice({
          id: `tb-offline-${entry.queueId}`,
          severity: 'info',
          title: `Queued ${entry.identifier || entry.taskId} (${entry.targetMachineId || entry.targetMachineTags.join(',')})`,
          detail: reason,
        })
      } catch {}
    }
    try {
      ctx?.emit?.('task-board/offline-queue', {
        event: reason,
        status,
        entry: publicEntry(entry),
      })
    } catch {}
    try {
      onEvent?.({ type: 'offline_queue', reason, status, entry: publicEntry(entry) })
    } catch {}
  }

  const publicEntry = entry => ({
    queueId: entry.queueId,
    taskId: entry.taskId,
    identifier: entry.identifier ?? null,
    status: entry.status,
    targetMachineId: entry.targetMachineId ?? null,
    targetMachineTags: [...(entry.targetMachineTags ?? [])],
    machineSelector: entry.machineSelector ?? null,
    offlinePolicy: entry.offlinePolicy ?? 'queue_until_online',
    queuedAt: entry.queuedAt,
    updatedAt: entry.updatedAt,
    attempts: entry.attempts,
    wokenMachineId: entry.wokenMachineId ?? null,
    sessionId: entry.sessionId ?? null,
    dispatchedAt: entry.dispatchedAt ?? null,
    error: entry.error ?? null,
  })

  const persist = () => {
    if (!persistPath || disposed) return persistTail
    const snapshot = [...entries.values()].slice(-MAX_QUEUE_ENTRIES)
    persistTail = persistTail.then(async () => {
      if (disposed) return
      await mkdir(dirname(persistPath), { recursive: true })
      await writeFile(persistPath, JSON.stringify({ v: 1, entries: snapshot }, null, 2), 'utf8')
    }).catch(err => {
      logger?.warn?.(`task-board: offline queue persist failed: ${err?.message ?? err}`)
    })
    return persistTail
  }

  const hydrate = async () => {
    if (!persistPath || disposed) return []
    try {
      const raw = await readFile(persistPath, 'utf8')
      const parsed = JSON.parse(raw)
      const list = Array.isArray(parsed?.entries) ? parsed.entries : []
      for (const item of list) {
        if (!item || typeof item.queueId !== 'string' || typeof item.taskId !== 'string') continue
        if (item.status !== OFFLINE_QUEUE_STATUS_QUEUED && item.status !== OFFLINE_QUEUE_STATUS_WAKING) continue
        entries.set(item.queueId, {
          ...item,
          status: OFFLINE_QUEUE_STATUS_QUEUED,
        })
      }
    } catch {}
    return list()
  }

  const enqueue = ({
    taskId,
    identifier = null,
    machineId = null,
    tags = [],
    machineSelector = null,
    offlinePolicy = 'queue_until_online',
    payload = {},
  }) => {
    const cleanMachineId = normalizeMachineId(machineId)
    const cleanTags = normalizeMachineTags(tags)
    const dedupeKey = `${taskId}:${cleanMachineId ?? cleanTags.map(t => t.toLowerCase()).toSorted().join(',')}`
    for (const existing of entries.values()) {
      if (existing.status === OFFLINE_QUEUE_STATUS_QUEUED && existing.dedupeKey === dedupeKey) {
        return publicEntry(existing)
      }
    }
    const now = Date.now()
    const entry = {
      queueId: `oq_${randomUUID().slice(0, 12)}`,
      dedupeKey,
      taskId,
      identifier,
      status: OFFLINE_QUEUE_STATUS_QUEUED,
      targetMachineId: cleanMachineId,
      targetMachineTags: cleanTags,
      machineSelector: normalizeMachineSelector(machineSelector),
      offlinePolicy,
      payload: { ...payload },
      queuedAt: now,
      updatedAt: now,
      attempts: 0,
      wokenMachineId: null,
      sessionId: null,
      dispatchedAt: null,
      error: null,
    }
    entries.set(entry.queueId, entry)
    while (entries.size > MAX_QUEUE_ENTRIES) {
      const oldest = entries.keys().next().value
      if (oldest === undefined) break
      entries.delete(oldest)
    }
    void persist()
    emitLifecycle(entry, OFFLINE_QUEUE_STATUS_QUEUED, 'machine_offline')
    return publicEntry(entry)
  }

  const matchesOnlineMachine = (entry, online) => {
    if (entry.status !== OFFLINE_QUEUE_STATUS_QUEUED) return false
    if (entry.targetMachineId) return entry.targetMachineId === online.machineId
    if (entry.targetMachineTags.length > 0) return machineMatchesTags(online.machine ?? { tags: online.tags }, entry.targetMachineTags)
    return false
  }

  const wakeForMachine = async machineOrInfo => {
    if (disposed || typeof executeDispatch !== 'function') return []
    const online = typeof machineOrInfo === 'string'
      ? { machineId: normalizeMachineId(machineOrInfo), tags: [], machine: lookupDaemonMachine(attachedRegistry ?? resolveDaemonRegistry(ctx), machineOrInfo) }
      : {
        machineId: normalizeMachineId(machineOrInfo?.machineId ?? machineOrInfo?.id),
        tags: normalizeMachineTags(machineOrInfo?.tags ?? machineOrInfo?.machine?.tags),
        machine: machineOrInfo?.machine ?? machineOrInfo,
      }
    if (!online.machineId) return []
    const candidates = [...entries.values()].filter(entry => matchesOnlineMachine(entry, online))
    const woken = []
    for (const entry of candidates) {
      if (disposed) break
      entry.status = OFFLINE_QUEUE_STATUS_WAKING
      entry.attempts += 1
      entry.wokenMachineId = online.machineId
      entry.updatedAt = Date.now()
      void persist()
      try {
        const result = await executeDispatch({
          ...entry.payload,
          taskId: entry.taskId,
          targetMachineId: online.machineId,
          fromOfflineQueue: true,
          queueId: entry.queueId,
        })
        if (result?.queued === true && result?.status === OFFLINE_QUEUE_STATUS_QUEUED) {
          entry.status = OFFLINE_QUEUE_STATUS_QUEUED
          entry.updatedAt = Date.now()
        } else {
          entry.status = OFFLINE_QUEUE_STATUS_DISPATCHED
          entry.sessionId = result?.sessionId ?? null
          entry.dispatchedAt = Date.now()
          entry.updatedAt = entry.dispatchedAt
          entry.error = null
          emitLifecycle(entry, 'running', 'machine_online_woken')
        }
        woken.push({ queueId: entry.queueId, ok: true, status: entry.status, sessionId: entry.sessionId })
      } catch (err) {
        entry.status = OFFLINE_QUEUE_STATUS_FAILED
        entry.error = err?.message ?? String(err)
        entry.updatedAt = Date.now()
        emitLifecycle(entry, 'needs_attention', 'machine_online_wake_failed')
        woken.push({ queueId: entry.queueId, ok: false, status: entry.status, error: entry.error })
      }
      void persist()
    }
    return woken
  }

  const attachRegistry = registry => {
    if (!registry || registry === attachedRegistry) return
    unsubscribe?.()
    attachedRegistry = registry
    unsubscribe = subscribeDaemonOnline(registry, info => {
      void wakeForMachine(info)
    })
  }

  const initialRegistry = resolveDaemonRegistry(ctx)
  if (initialRegistry) attachRegistry(initialRegistry)

  const list = ({ status = null, taskId = null } = {}) => {
    const out = []
    for (const entry of entries.values()) {
      if (status && entry.status !== status) continue
      if (taskId && entry.taskId !== taskId) continue
      out.push(publicEntry(entry))
    }
    return out
  }

  const get = queueId => {
    const entry = entries.get(queueId)
    return entry ? publicEntry(entry) : null
  }

  const cancel = queueId => {
    const entry = entries.get(queueId)
    if (!entry) return null
    if (entry.status === OFFLINE_QUEUE_STATUS_QUEUED) {
      entry.status = OFFLINE_QUEUE_STATUS_CANCELLED
      entry.updatedAt = Date.now()
      void persist()
      emitLifecycle(entry, 'idle', 'offline_queue_cancelled')
    }
    return publicEntry(entry)
  }

  const dispose = () => {
    disposed = true
    unsubscribe?.()
    unsubscribe = null
    attachedRegistry = null
  }

  return {
    enqueue,
    list,
    get,
    cancel,
    wakeForMachine,
    hydrate,
    attachRegistry,
    dispose,
  }
}

export async function tryRemoteFilePreview({
  ctx,
  params,
  filePath,
  cwd,
  boardRoot,
  readState,
  resolveTask,
  resolveProject,
  maxPreviewBytes,
  imageMimeByExt,
  binaryExts,
  fileRawPath,
}) {
  const registry = resolveDaemonRegistry(ctx)
  if (!registry) return null
  if (boardRoot && typeof filePath === 'string' && filePath.startsWith(`${boardRoot}/`)) return null
  const qMachineId = cleanStr(params.get('machineId') ?? params.get('targetMachineId'), MAX_MACHINE_ID_LEN)
  const taskRef = cleanStr(params.get('taskId') ?? params.get('task'), 128)
  const projectRef = cleanStr(params.get('projectId') ?? params.get('project'), 128)
  let task = null
  let project = null
  if (!qMachineId && (taskRef || projectRef)) {
    const state = await readState().catch(() => null)
    if (state) {
      if (taskRef) task = resolveTask(state, taskRef)
      project = projectRef
        ? resolveProject(state, projectRef)
        : (task ? state.projects.find(p => p.id === task.projectId) ?? null : null)
    }
  }
  const target = resolveRemoteTarget({
    task,
    project,
    query: qMachineId ? { machineId: qMachineId } : null,
    ctx,
  })
  if (!target.machineId) return null
  return readRemoteFilePreview(registry, {
    machineId: target.machineId,
    filePath,
    cwd: cwd || target.remotePath,
    maxPreviewBytes,
    imageMimeByExt,
    binaryExts,
    fileRawPath,
  })
}

export async function handleOfflineQueueHttp({ req, res, peer, requireOwner, sendJson, readJsonObject, parseQuery, queue }) {
  if (!requireOwner(res, peer)) return
  if (req.method === 'GET') {
    const params = parseQuery(req)
    const status = cleanStr(params.get('status'), 48) || null
    const taskId = cleanStr(params.get('taskId'), 128) || null
    return sendJson(res, 200, { ok: true, entries: queue.list({ status, taskId }) })
  }
  if (req.method === 'POST') {
    const body = await readJsonObject(req, res)
    if (!body) return
    if (body.action === 'cancel' && typeof body.queueId === 'string') {
      const entry = queue.cancel(body.queueId.trim())
      return sendJson(res, entry ? 200 : 404, entry ? { ok: true, entry } : { ok: false, code: 'not_found', message: 'Queue entry not found' })
    }
    if (body.action === 'wake' && body.machineId) {
      const woken = await queue.wakeForMachine(body.machineId)
      return sendJson(res, 200, { ok: true, woken, entries: queue.list() })
    }
    return sendJson(res, 400, { ok: false, code: 'invalid_op', message: 'action must be cancel or wake' })
  }
  return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET or POST only' }, { allow: 'GET, POST' })
}

export async function tryRemoteTaskDiff({ ctx, state, task, identifier, mode, base, maxBytes, summarizeUnifiedPatch }) {
  const registry = resolveDaemonRegistry(ctx)
  if (!registry) return null
  const project = state.projects.find(p => p.id === task.projectId) ?? null
  const remoteTarget = resolveRemoteTarget({ task, project, ctx })
  if (!remoteTarget.machineId) return null
  return collectRemoteTaskDiff(registry, {
    machineId: remoteTarget.machineId,
    cwd: remoteTarget.remotePath || project?.cwd || '',
    taskId: task.id,
    identifier,
    mode,
    base,
    maxBytes,
    summarizeUnifiedPatch,
  })
}

export function evaluateRemoteDispatchGate({ ctx, task, project, body, identifier, queue, OpError }) {
  const daemonRegistry = resolveDaemonRegistry(ctx)
  const remoteTarget = resolveRemoteTarget({ task, project, body, ctx })
  let resolvedTargetMachineId = remoteTarget.machineId
  if (daemonRegistry && remoteTarget.isRemote) {
    queue.attachRegistry(daemonRegistry)
    const selection = selectDaemonMachine(daemonRegistry, remoteTarget)
    resolvedTargetMachineId = selection.machineId ?? remoteTarget.machineId
    if (!selection.online) {
      if (remoteTarget.offlinePolicy === 'fail_fast') {
        throw new OpError(`Target machine "${resolvedTargetMachineId || remoteTarget.tags.join(',')}" is offline`, 'MACHINE_OFFLINE', 503, { targetMachineId: resolvedTargetMachineId, targetMachineTags: remoteTarget.tags })
      }
      const queueEntry = queue.enqueue({
        taskId: task.id,
        identifier,
        machineId: resolvedTargetMachineId,
        tags: remoteTarget.tags,
        machineSelector: remoteTarget.machineSelector,
        offlinePolicy: remoteTarget.offlinePolicy,
        payload: body,
      })
      return {
        queuedResponse: {
          ok: true,
          queued: true,
          status: OFFLINE_QUEUE_STATUS_QUEUED,
          queueEntry,
          taskId: task.id,
          identifier,
          targetMachineId: queueEntry.targetMachineId,
          targetMachineTags: queueEntry.targetMachineTags,
          machineSelector: queueEntry.machineSelector,
        },
        remoteMeta: {},
      }
    }
  }
  const remoteMeta = {
    ...(resolvedTargetMachineId ? { targetMachineId: resolvedTargetMachineId } : {}),
    ...(remoteTarget.tags.length > 0 ? { targetMachineTags: remoteTarget.tags } : {}),
    ...(remoteTarget.machineSelector ? { machineSelector: remoteTarget.machineSelector } : {}),
  }
  return { queuedResponse: null, remoteMeta }
}
