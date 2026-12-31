import { randomUUID } from 'node:crypto'

export const MCP_PLACEMENTS = ['hub', 'daemon']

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
]
const DAEMON_REGISTRY_OBJECT_KEYS = ['mcp']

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

function cleanStr(value, maxLen = 128) {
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

export function parsePlacementFields(raw) {
  if (!raw || typeof raw !== 'object') return { placement: 'hub', machineId: null, machineTags: [], explicit: false }
  let placement = null
  let machineId = cleanStr(raw.machineId, 128) || null
  const machineTags = cleanTags(raw.machineTags)

  if (typeof raw.scope === 'string' && raw.scope.trim()) {
    const scope = raw.scope.trim()
    if (scope === 'hub') {
      placement = 'hub'
    } else if (scope === 'daemon') {
      placement = 'daemon'
    } else if (scope.startsWith('daemon:')) {
      placement = 'daemon'
      const fromScope = cleanStr(scope.slice('daemon:'.length), 128)
      if (fromScope && !machineId) machineId = fromScope
    } else {
      throw new Error(`unsupported scope "${scope}" (expected "hub" or "daemon:<machineId>")`)
    }
  }

  if (raw.placement !== undefined) {
    const p = cleanStr(raw.placement, 32)
    if (!MCP_PLACEMENTS.includes(p)) {
      throw new Error(`unsupported placement "${String(raw.placement)}" (expected "hub" or "daemon")`)
    }
    placement = p
  }

  const explicit = placement !== null || machineId !== null || machineTags.length > 0
  if (!placement) placement = (machineId || machineTags.length > 0) ? 'daemon' : 'hub'

  return { placement, machineId, machineTags, explicit }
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

function listMachines(registry) {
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

function resolveTargetMachine(registry, entry, overrideMachineId = null) {
  const explicitId = cleanStr(overrideMachineId ?? entry?.machineId, 128)
  const machines = listMachines(registry)
  if (explicitId) {
    let hit = null
    if (typeof registry.getMachine === 'function') {
      try { hit = registry.getMachine(explicitId) } catch {}
    }
    if (!hit) {
      hit = machines.find(m => machineIdOf(m) === explicitId || cleanStr(m?.label ?? m?.name, 128) === explicitId) ?? null
    }
    if (hit && !isMachineOnline(hit)) {
      const err = new Error(`Target daemon machine "${explicitId}" is offline`)
      err.code = 'MACHINE_OFFLINE'
      throw err
    }
    return { machineId: hit ? machineIdOf(hit) : explicitId, machine: hit }
  }
  const requiredTags = cleanTags(entry?.machineTags)
  const candidates = requiredTags.length > 0
    ? machines.filter(m => {
      const have = new Set(cleanTags(m?.tags).map(t => t.toLowerCase()))
      return requiredTags.every(t => have.has(t.toLowerCase()))
    })
    : machines
  const online = candidates.find(isMachineOnline) ?? null
  if (!online) {
    const err = new Error(requiredTags.length > 0
      ? `No online daemon machine matches tags [${requiredTags.join(', ')}]`
      : 'No online daemon machine available for daemon-placed MCP server')
    err.code = 'MACHINE_OFFLINE'
    throw err
  }
  return { machineId: machineIdOf(online), machine: online }
}

function unwrapRpc(response) {
  if (!response || typeof response !== 'object') return response
  if (response.ok === false) {
    const err = new Error(response.error?.message || response.message || 'Daemon MCP RPC failed')
    err.code = response.error?.code || response.code || 'DAEMON_MCP_ERROR'
    throw err
  }
  const inner = response.ok === true && 'result' in response ? response.result : response
  if (inner && typeof inner === 'object' && inner.kind === 'json' && typeof inner.payloadJson === 'string') {
    try { return JSON.parse(inner.payloadJson) } catch { return inner.payloadJson }
  }
  return inner
}

async function signMcpPolicyEnvelope(registry, machineId, params = {}, opts = {}) {
  if (opts.policyEnvelope) return opts.policyEnvelope
  const signer = typeof registry.signPolicyEnvelope === 'function'
    ? registry.signPolicyEnvelope.bind(registry)
    : (typeof registry.issuePolicyEnvelope === 'function' ? registry.issuePolicyEnvelope.bind(registry) : null)
  if (!signer) return undefined
  const workspaceRoot = cleanStr(opts.workspaceRoot ?? params.cwd, 512)
  if (!workspaceRoot || workspaceRoot === '/') {
    const err = new Error('Concrete workspaceRoot is required for daemon MCP RPC')
    err.code = 'MISSING_WORKSPACE_ROOT'
    throw err
  }
  const grantTier = opts.grantTier || 'workspace_write'
  try {
    return await signer({
      machineId,
      sessionId: `pi-mcp-${params.serverId || 'call'}`,
      grantTier,
      workspaceRoot,
      writePaths: grantTier === 'read_only' ? [] : [workspaceRoot],
      allowNetwork: false,
      nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
      ttlMs: 300_000,
      expiresAtMs: Date.now() + 300_000,
    })
  } catch (error) {
    if (error && typeof error === 'object' && !error.code) {
      error.code = 'POLICY_SIGN_FAILED'
    }
    throw error
  }
}

async function callDaemonRpc(registry, machineId, domain, method, params, signal, opts = {}) {
  const policyEnvelope = await signMcpPolicyEnvelope(registry, machineId, params, opts)
  if (typeof registry.dispatchRpc === 'function') {
    const res = await registry.dispatchRpc(machineId, {
      requestId: `mcp_${randomUUID()}`,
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

export function createDaemonMcpProxy({ ctx, serverName, entry, logger = null }) {
  let startedMachineId = null
  let disposed = false

  const requireRegistry = () => {
    const reg = resolveDaemonRegistry(ctx)
    if (!reg) {
      const err = new Error(`Daemon registry unavailable for daemon-placed MCP server "${serverName}"`)
      err.code = 'DAEMON_REGISTRY_UNAVAILABLE'
      throw err
    }
    return reg
  }

  const resolveWorkspaceRoot = () => {
    const cwd = cleanStr(entry.cwd, 512)
    if (!cwd || cwd === '/') {
      const err = new Error(`Concrete cwd/workspaceRoot is required for daemon-placed MCP server "${serverName}"`)
      err.code = 'MISSING_WORKSPACE_ROOT'
      throw err
    }
    return cwd
  }

  const ensureStarted = async (reg, machineId, signal) => {
    if (startedMachineId === machineId || entry.transport !== 'stdio') return
    const cwd = resolveWorkspaceRoot()
    try {
      await callDaemonRpc(reg, machineId, 'mcp', 'mcp.stdioStart', {
        serverId: serverName,
        command: entry.command,
        args: Array.isArray(entry.args) ? entry.args : [],
        cwd,
        ...(entry.env && Object.keys(entry.env).length > 0 ? { env: entry.env } : {}),
      }, signal, { workspaceRoot: cwd, grantTier: 'workspace_write' })
      startedMachineId = machineId
    } catch (err) {
      if (err?.code === 'MISSING_WORKSPACE_ROOT' || err?.code === 'POLICY_SIGN_FAILED') throw err
      if (err?.code !== 'UNSUPPORTED_CAPABILITY') {
        logger?.warn?.(`pi-mcp: daemon mcp.stdioStart skipped for "${serverName}" on "${machineId}": ${err?.message ?? err}`)
      }
    }
  }

  const listTools = async ({ machineId: overrideMachineId = null, signal } = {}) => {
    const reg = requireRegistry()
    const { machineId } = resolveTargetMachine(reg, entry, overrideMachineId)
    const workspaceRoot = resolveWorkspaceRoot()
    await ensureStarted(reg, machineId, signal)
    const res = await callDaemonRpc(reg, machineId, 'mcp', 'mcp.listTools', {
      serverId: serverName,
    }, signal, { workspaceRoot, grantTier: 'read_only' })
    const tools = Array.isArray(res) ? res : (Array.isArray(res?.tools) ? res.tools : [])
    return { ok: true, server: serverName, placement: 'daemon', machineId, tools }
  }

  const callTool = async (toolName, args = {}, { machineId: overrideMachineId = null, signal } = {}) => {
    const cleanTool = cleanStr(toolName, 160)
    if (!cleanTool) throw new Error('toolName is required')
    const reg = requireRegistry()
    const { machineId } = resolveTargetMachine(reg, entry, overrideMachineId)
    const workspaceRoot = resolveWorkspaceRoot()
    await ensureStarted(reg, machineId, signal)
    const argsJson = JSON.stringify(args && typeof args === 'object' ? args : {})
    const attempts = [
      ['mcp', 'mcp.call', { serverId: serverName, toolName: cleanTool, args, argsJson }],
      ['mcp', 'mcp.stdioCall', { serverId: serverName, toolName: cleanTool, argsJson }],
    ]
    let lastErr = null
    for (const [domain, method, params] of attempts) {
      try {
        const result = await callDaemonRpc(reg, machineId, domain, method, params, signal, { workspaceRoot, grantTier: 'workspace_write' })
        return { ok: true, server: serverName, toolName: cleanTool, placement: 'daemon', machineId, via: method, result }
      } catch (err) {
        lastErr = err
        if (err?.code !== 'UNSUPPORTED_CAPABILITY' && err?.code !== 'NOT_FOUND') break
      }
    }
    if (lastErr?.code === 'UNSUPPORTED_CAPABILITY' || lastErr?.code === 'NOT_FOUND') {
      const err = new Error(`Daemon machine "${machineId}" does not support remote MCP tool execution for "${serverName}.${cleanTool}"`)
      err.code = 'UNSUPPORTED_CAPABILITY'
      err.cause = lastErr
      throw err
    }
    throw lastErr ?? new Error(`Daemon MCP call failed for "${serverName}.${cleanTool}"`)
  }

  const dispose = async () => {
    if (disposed) return
    disposed = true
    const mid = startedMachineId
    startedMachineId = null
    if (!mid) return
    const reg = resolveDaemonRegistry(ctx)
    if (!reg) return
    try {
      const workspaceRoot = cleanStr(entry.cwd, 512)
      if (!workspaceRoot || workspaceRoot === '/') return
      await callDaemonRpc(reg, mid, 'mcp', 'mcp.stdioStop', { serverId: serverName }, undefined, { workspaceRoot, grantTier: 'read_only' })
    } catch {}
  }

  return {
    serverName,
    placement: 'daemon',
    machineId: entry.machineId ?? null,
    machineTags: entry.machineTags ?? [],
    entry,
    listTools,
    callTool,
    dispose,
  }
}
