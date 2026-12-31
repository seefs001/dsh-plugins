import { randomUUID } from 'node:crypto'
import { posix } from 'node:path'

const DEFAULT_CACHE_TTL_MS = 30_000
const MAX_CACHE_ENTRIES = 64
const MAX_SKILLS_PER_DIR = 128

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
  'rpc',
  'call',
  'invoke',
  'onMachineChange',
  'onMachineOnline',
]
const DAEMON_REGISTRY_OBJECT_KEYS = ['skills', 'fs']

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

function cleanStr(value, maxLen = 256) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLen)
}

function isMachineOnline(node) {
  if (!node || typeof node !== 'object') return false
  if (typeof node.status === 'string') return node.status.toLowerCase() === 'online'
  if (typeof node.online === 'boolean') return node.online
  if (typeof node.connected === 'boolean') return node.connected
  return false
}

function machineIdOf(node) {
  return cleanStr(node?.machineId ?? node?.id ?? node?.hostId, 128)
}

function lookupMachine(registry, machineId) {
  const id = cleanStr(machineId, 128)
  if (!registry || !id) return null
  if (typeof registry.getMachine === 'function') {
    try {
      const hit = registry.getMachine(id)
      if (hit) return hit
    } catch {}
  }
  try {
    const list = typeof registry.listMachines === 'function'
      ? registry.listMachines()
      : (Array.isArray(registry.machines) ? registry.machines : [])
    if (Array.isArray(list)) {
      return list.find(m => machineIdOf(m) === id || cleanStr(m?.label ?? m?.name, 128) === id) ?? null
    }
  } catch {}
  return null
}

function unwrapRpc(response) {
  if (!response || typeof response !== 'object') return response
  if (response.ok === false) {
    const err = new Error(response.error?.message || response.message || 'Daemon RPC failed')
    err.code = response.error?.code || response.code || 'DAEMON_RPC_ERROR'
    throw err
  }
  const inner = response.ok === true && 'result' in response ? response.result : response
  if (inner && typeof inner === 'object' && inner.kind === 'json' && typeof inner.payloadJson === 'string') {
    try { return JSON.parse(inner.payloadJson) } catch { return inner.payloadJson }
  }
  return inner
}

async function signSkillsReadPolicy(registry, machineId, params = {}, opts = {}) {
  if (opts.policyEnvelope) return opts.policyEnvelope
  const signer = typeof registry.signPolicyEnvelope === 'function'
    ? registry.signPolicyEnvelope.bind(registry)
    : (typeof registry.issuePolicyEnvelope === 'function' ? registry.issuePolicyEnvelope.bind(registry) : null)
  if (!signer) return undefined
  const workspaceRoot = cleanStr(opts.workspaceRoot ?? params.cwd ?? params.path, 512)
  if (!workspaceRoot || workspaceRoot === '/') {
    const err = new Error('Concrete workspaceRoot is required for daemon skills RPC')
    err.code = 'MISSING_WORKSPACE_ROOT'
    throw err
  }
  return signer({
    machineId,
    sessionId: 'cheatsheet',
    grantTier: 'read_only',
    workspaceRoot,
    writePaths: [],
    allowNetwork: false,
    nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
    ttlMs: 120_000,
    expiresAtMs: Date.now() + 120_000,
  })
}

async function callDaemonRpc(registry, machineId, domain, method, params = {}, signal, opts = {}) {
  const policyEnvelope = await signSkillsReadPolicy(registry, machineId, params, opts)
  if (typeof registry.dispatchRpc === 'function') {
    const res = await registry.dispatchRpc(machineId, {
      requestId: `cs_${randomUUID()}`,
      domain,
      method,
      params,
      ...(policyEnvelope ? { policyEnvelope } : {}),
    }, signal)
    return unwrapRpc(res)
  }
  if (typeof registry.rpc === 'function') {
    return unwrapRpc(await registry.rpc(machineId, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  if (typeof registry.call === 'function') {
    return unwrapRpc(await registry.call(machineId, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  if (typeof registry.invoke === 'function') {
    return unwrapRpc(await registry.invoke(machineId, method, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  const dot = method.indexOf('.')
  const ns = dot > 0 ? method.slice(0, dot) : domain
  const fnName = dot > 0 ? method.slice(dot + 1) : method
  if (registry[ns] && typeof registry[ns][fnName] === 'function') {
    return unwrapRpc(await registry[ns][fnName](machineId, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  const err = new Error(`Daemon registry does not support "${method}"`)
  err.code = 'UNSUPPORTED_CAPABILITY'
  throw err
}

export function parseSkillFrontmatter(text, fallbackName = '') {
  if (typeof text !== 'string') return { name: fallbackName, description: '', whenToUse: '' }
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return { name: fallbackName, description: '', whenToUse: '' }
  const block = match[1]
  const pick = key => {
    const m = block.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))
    if (!m) return ''
    return m[1].trim().replace(/^['"]|['"]$/g, '')
  }
  return {
    name: pick('name') || fallbackName,
    description: pick('description'),
    whenToUse: pick('when_to_use') || pick('whenToUse'),
  }
}

function buildMachineProvenance(machineId, machineLabel) {
  const badge = cleanStr(machineLabel, 64) || cleanStr(machineId, 64)
  return {
    origin: 'daemon',
    machineId,
    machineLabel: badge,
    badge,
    remote: true,
  }
}

function normalizeRemoteSkill(raw, { machineId, machineLabel, fallbackPath = null }) {
  if (!raw || typeof raw !== 'object') return null
  const name = cleanStr(raw.name, 128)
  if (!name) return null
  const provenance = buildMachineProvenance(machineId, machineLabel)
  return {
    name,
    description: typeof raw.description === 'string' ? raw.description : '',
    whenToUse: typeof raw.whenToUse === 'string' ? raw.whenToUse : '',
    path: cleanStr(raw.path ?? fallbackPath, 512) || null,
    source: 'daemon',
    provider: `daemon:${machineId}`,
    resourceBase: raw.resourceBase ?? null,
    machineId,
    machineLabel: provenance.machineLabel,
    provenance,
    modelInvocable: raw.invocation?.modelInvocable !== false,
    userInvocable: raw.invocation?.userInvocable !== false,
    ...(typeof raw.content === 'string' ? { content: raw.content } : {}),
  }
}

export function mergeHubAndRemoteSkills(hubSkills = [], remoteSkills = []) {
  const merged = []
  const hubNames = new Set()
  for (const skill of Array.isArray(hubSkills) ? hubSkills : []) {
    if (!skill || typeof skill.name !== 'string' || !skill.name) continue
    hubNames.add(skill.name)
    merged.push({
      ...skill,
      machineId: skill.machineId ?? null,
      provenance: skill.provenance ?? {
        origin: 'hub',
        machineId: null,
        machineLabel: 'hub',
        badge: 'hub',
        remote: false,
      },
    })
  }
  const seenRemote = new Set()
  for (const skill of Array.isArray(remoteSkills) ? remoteSkills : []) {
    if (!skill || typeof skill.name !== 'string' || !skill.name) continue
    const dedupeKey = `${skill.machineId ?? 'remote'}:${skill.name}`
    if (seenRemote.has(dedupeKey)) continue
    seenRemote.add(dedupeKey)
    merged.push({
      ...skill,
      ...(hubNames.has(skill.name) ? { shadowsHub: true } : {}),
    })
  }
  merged.sort((a, b) => a.name.localeCompare(b.name) || (a.provenance?.remote ? 1 : 0) - (b.provenance?.remote ? 1 : 0))
  return merged
}

export async function resolveSessionRemoteContext(ctx, { sessionId = '', machineId = '', cwd = '' } = {}) {
  let resolvedMachineId = cleanStr(machineId, 128)
  let resolvedCwd = cleanStr(cwd, 512)
  const sid = cleanStr(sessionId, 160)
  if (sid && (!resolvedMachineId || !resolvedCwd)) {
    const live = ctx?.get?.('agents')?.get?.(sid)
    const wd = ctx?.get?.('workingDirectory')
    if (live?.session && typeof wd?.environment === 'function') {
      try {
        const env = wd.environment(live.session)
        if (env) {
          if (!resolvedCwd && typeof env.cwd === 'string' && env.cwd) resolvedCwd = env.cwd
          if (!resolvedMachineId && typeof env.machineId === 'string' && env.machineId) resolvedMachineId = env.machineId
        }
      } catch {}
    }
    if (!resolvedMachineId) {
      const wsEnvSvc = ctx?.get?.('workspaceEnvironment')
      const wsId = cleanStr(live?.session?.workspaceId ?? live?.session?.header?.workspaceId, 128)
      if (wsId && typeof wsEnvSvc?.resolveEnvironment === 'function') {
        try {
          const res = wsEnvSvc.resolveEnvironment(wsId)
          if (res?.machineId) resolvedMachineId = cleanStr(res.machineId, 128)
          if (!resolvedCwd && res?.path) resolvedCwd = cleanStr(res.path, 512)
        } catch {}
      }
    }
    if (!resolvedMachineId || !resolvedCwd) {
      const query = ctx?.get?.('sessionQuery')
      if (typeof query?.observeSession === 'function') {
        try {
          const obs = await query.observeSession(sid)
          if (!resolvedCwd && typeof obs?.header?.cwd === 'string' && obs.header.cwd) resolvedCwd = obs.header.cwd
          if (!resolvedMachineId) {
            const candidate = obs?.header?.machineId ?? obs?.header?.targetMachineId ?? obs?.header?.environment?.machineId
            if (typeof candidate === 'string' && candidate.trim()) resolvedMachineId = candidate.trim()
          }
        } catch {}
      }
    }
  }
  return {
    machineId: resolvedMachineId || null,
    cwd: resolvedCwd || '',
  }
}

async function listDirCompat(registry, machineId, dirPath, signal) {
  const attempts = [
    ['fs', 'fs.readdir', { path: dirPath }],
    ['fs', 'fs.listDir', { path: dirPath, limit: MAX_SKILLS_PER_DIR }],
  ]
  for (const [domain, method, params] of attempts) {
    try {
      const res = await callDaemonRpc(registry, machineId, domain, method, params, signal)
      if (Array.isArray(res)) return res
      if (Array.isArray(res?.entries)) return res.entries
      if (Array.isArray(res?.files)) return res.files
      return []
    } catch (err) {
      if (err?.code === 'NOT_FOUND' || err?.code === 'ENOENT') return []
      if (err?.code !== 'UNSUPPORTED_CAPABILITY') return []
    }
  }
  return []
}

async function readFileCompat(registry, machineId, filePath, signal) {
  const attempts = [
    ['fs', 'fs.read', { path: filePath }],
    ['fs', 'fs.readFile', { path: filePath }],
  ]
  for (const [domain, method, params] of attempts) {
    try {
      const res = await callDaemonRpc(registry, machineId, domain, method, params, signal)
      if (typeof res === 'string') return res
      if (typeof res?.content === 'string') return res.content
      if (typeof res?.text === 'string') return res.text
      return null
    } catch (err) {
      if (err?.code === 'NOT_FOUND' || err?.code === 'ENOENT') return null
      if (err?.code !== 'UNSUPPORTED_CAPABILITY') return null
    }
  }
  return null
}

async function discoverSkillsViaFs(registry, { machineId, machineLabel, cwd, signal }) {
  const dirs = []
  if (cwd) {
    const cleanCwd = cwd.replaceAll('\\', '/').replace(/\/+$/, '')
    dirs.push(posix.join(cleanCwd, '.agents', 'skills'))
    dirs.push(posix.join(cleanCwd, '.claude', 'skills'))
  }
  dirs.push('~/.agents/skills')
  const discovered = []
  const seenNames = new Set()

  for (const dir of dirs) {
    const entries = await listDirCompat(registry, machineId, dir, signal)
    for (const rawEntry of entries.slice(0, MAX_SKILLS_PER_DIR)) {
      const entryName = typeof rawEntry === 'string'
        ? rawEntry.trim()
        : cleanStr(rawEntry?.name, 128)
      if (!entryName || entryName.startsWith('.') || entryName.includes('/') || entryName.includes('..')) continue
      const isFile = typeof rawEntry === 'object' && rawEntry && (rawEntry.kind === 'file' || rawEntry.isFile === true)
      const skillFilePath = isFile
        ? (entryName.endsWith('.md') ? posix.join(dir, entryName) : null)
        : posix.join(dir, entryName, 'SKILL.md')
      if (!skillFilePath) continue
      const fallbackName = entryName.replace(/\.md$/i, '')
      if (seenNames.has(fallbackName)) continue
      const content = await readFileCompat(registry, machineId, skillFilePath, signal)
      if (content === null) continue
      const meta = parseSkillFrontmatter(content, fallbackName)
      const norm = normalizeRemoteSkill({
        name: meta.name || fallbackName,
        description: meta.description,
        whenToUse: meta.whenToUse,
        path: skillFilePath,
      }, { machineId, machineLabel, fallbackPath: skillFilePath })
      if (norm && !seenNames.has(norm.name)) {
        seenNames.add(norm.name)
        discovered.push(norm)
      }
    }
  }
  return discovered
}

export function createRemoteSkillsFetcher({ ctx, logger = null, ttlMs = DEFAULT_CACHE_TTL_MS } = {}) {
  const cache = new Map()
  let unsub = null
  let attachedRegistry = null
  let disposed = false

  const clearMachineCache = machineId => {
    if (!machineId) {
      cache.clear()
      return
    }
    const prefix = `${machineId}:`
    for (const key of cache.keys()) {
      if (key.startsWith(prefix)) cache.delete(key)
    }
  }

  const ensureAttached = () => {
    if (disposed) return null
    const reg = resolveDaemonRegistry(ctx)
    if (!reg) return null
    if (reg !== attachedRegistry) {
      unsub?.()
      attachedRegistry = reg
      if (typeof reg.onMachineChange === 'function') {
        unsub = reg.onMachineChange(ev => clearMachineCache(machineIdOf(ev?.machine)))
      } else if (typeof reg.onMachineOnline === 'function') {
        unsub = reg.onMachineOnline(ev => clearMachineCache(machineIdOf(ev?.machine ?? ev)))
      } else if (typeof reg.on === 'function') {
        const listener = ev => clearMachineCache(machineIdOf(ev?.machine ?? ev))
        const off = reg.on('machine:online', listener)
        unsub = typeof off === 'function' ? off : () => reg.off?.('machine:online', listener)
      }
    }
    return reg
  }

  const listRemoteSkills = async ({ machineId, cwd = '', force = false, signal } = {}) => {
    const reg = ensureAttached()
    const cleanMachineId = cleanStr(machineId, 128)
    if (!reg || !cleanMachineId) {
      return { skills: [], machineId: cleanMachineId || null, machineLabel: null, offline: false, cached: false }
    }
    const machine = lookupMachine(reg, cleanMachineId)
    const machineLabel = cleanStr(machine?.label ?? machine?.name, 128) || cleanMachineId
    if (machine && !isMachineOnline(machine)) {
      return { skills: [], machineId: cleanMachineId, machineLabel, offline: true, cached: false }
    }
    const cacheKey = `${cleanMachineId}:${cleanStr(cwd, 512)}`
    const now = Date.now()
    if (!force) {
      const hit = cache.get(cacheKey)
      if (hit && now - hit.at < ttlMs) {
        return { skills: hit.skills, machineId: cleanMachineId, machineLabel, offline: false, cached: true }
      }
    }
    const workspaceRoot = cleanStr(cwd, 512) || cleanStr(machine?.defaultCwd ?? machine?.workspaceRoot ?? machine?.homeDir, 512)
    let skills = []
    try {
      const res = await callDaemonRpc(reg, cleanMachineId, 'skills', 'skills.list', cwd ? { cwd } : {}, signal, { workspaceRoot })
      const rows = Array.isArray(res) ? res : (Array.isArray(res?.skills) ? res.skills : [])
      skills = rows.map(item => normalizeRemoteSkill(item, { machineId: cleanMachineId, machineLabel })).filter(Boolean)
    } catch (err) {
      if (err?.code === 'UNSUPPORTED_CAPABILITY' || err?.code === 'NOT_FOUND') {
        try {
          skills = await discoverSkillsViaFs(reg, { machineId: cleanMachineId, machineLabel, cwd, signal })
        } catch (fsErr) {
          logger?.warn?.(`cheat-sheet: remote skills fs fallback failed (${cleanMachineId}): ${fsErr?.message ?? fsErr}`)
        }
      } else {
        logger?.warn?.(`cheat-sheet: remote skills.list failed (${cleanMachineId}): ${err?.message ?? err}`)
        return { skills: [], machineId: cleanMachineId, machineLabel, offline: err?.code === 'MACHINE_OFFLINE', cached: false }
      }
    }
    cache.delete(cacheKey)
    cache.set(cacheKey, { at: Date.now(), skills })
    if (cache.size > MAX_CACHE_ENTRIES) {
      const oldest = cache.keys().next().value
      if (oldest !== undefined) cache.delete(oldest)
    }
    return { skills, machineId: cleanMachineId, machineLabel, offline: false, cached: false }
  }

  const readRemoteSkillDetail = async ({ machineId, skillName, cwd = '', signal } = {}) => {
    const reg = ensureAttached()
    const cleanMachineId = cleanStr(machineId, 128)
    const cleanName = cleanStr(skillName, 128)
    if (!reg || !cleanMachineId || !cleanName) return null
    const machine = lookupMachine(reg, cleanMachineId)
    const machineLabel = cleanStr(machine?.label ?? machine?.name, 128) || cleanMachineId
    if (machine && !isMachineOnline(machine)) return null
    const workspaceRoot = cleanStr(cwd, 512) || cleanStr(machine?.defaultCwd ?? machine?.workspaceRoot ?? machine?.homeDir, 512)
    try {
      const res = await callDaemonRpc(reg, cleanMachineId, 'skills', 'skills.get', {
        name: cleanName,
        ...(cwd ? { cwd } : {}),
      }, signal, { workspaceRoot })
      if (res && typeof res === 'object' && res.found !== false) {
        return normalizeRemoteSkill(res, { machineId: cleanMachineId, machineLabel })
      }
    } catch {}
    const listed = await listRemoteSkills({ machineId: cleanMachineId, cwd, signal })
    const match = listed.skills.find(s => s.name === cleanName)
    if (!match) return null
    if (typeof match.content === 'string') return match
    const content = match.path ? await readFileCompat(reg, cleanMachineId, match.path, signal) : null
    return { ...match, content: content ?? '' }
  }

  const dispose = () => {
    disposed = true
    unsub?.()
    unsub = null
    attachedRegistry = null
    cache.clear()
  }

  return {
    listRemoteSkills,
    readRemoteSkillDetail,
    clearCache: clearMachineCache,
    dispose,
  }
}
