import { randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { normalizeTerminalRecord } from './core-client.js'

const PTY_V10_PROTOCOL_VERSION = 10
const PTY_V10_CREDIT_WINDOW_BYTES = 262_144
const MIN_TICKET_TTL_MS = 1_000
const MAX_TICKET_TTL_MS = 300_000
const DEFAULT_TICKET_TTL_MS = 60_000
const DEFAULT_REFRESH_TTL_MS = 5_000
const READ_ONLY_PTY_METHODS = new Set(['pty.list', 'pty.snapshot', 'pty.screen', 'pty.read'])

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
  'issueDirectAttachTicket',
  'mintDirectAttachTicket',
  'onMachineChange',
  'onMachineOnline',
]

export function isDaemonRegistryLike(value) {
  if (!value || typeof value !== 'object') return false
  const fn = firstFnProbe(value, DAEMON_REGISTRY_FN_KEYS)
  if (fn === cordisDenied) return false
  if (fn) return true
  const pty = objectProbe(value, 'pty')
  if (pty === cordisDenied) return false
  return pty
}

export function resolveDaemonRegistry(ctxOrRegistry) {
  return resolveOptionalService(ctxOrRegistry, 'daemonRegistry', isDaemonRegistryLike)
}

function cleanStr(value, maxLen = 160) {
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

function getMachine(registry, machineId) {
  const id = cleanStr(machineId, 128)
  if (!registry || !id) return null
  if (typeof registry.getMachine === 'function') {
    try {
      const hit = registry.getMachine(id)
      if (hit) return hit
    } catch {}
  }
  return listMachines(registry).find(m => machineIdOf(m) === id || cleanStr(m?.label ?? m?.name, 128) === id) ?? null
}

function unwrapRpc(response) {
  if (!response || typeof response !== 'object') return response
  if (response.ok === false) {
    const err = new Error(response.error?.message || response.message || 'Daemon PTY RPC failed')
    err.code = response.error?.code || response.code || 'DAEMON_PTY_ERROR'
    throw err
  }
  const inner = response.ok === true && 'result' in response ? response.result : response
  if (inner && typeof inner === 'object' && inner.kind === 'json' && typeof inner.payloadJson === 'string') {
    try { return JSON.parse(inner.payloadJson) } catch { return inner.payloadJson }
  }
  return inner
}

const METADATA_ONLY_PTY_METHODS = new Set(['pty.list', 'pty.ping'])

async function signPtyPolicyEnvelope(registry, machineId, method, params = {}, opts = {}) {
  if (opts.policyEnvelope) return opts.policyEnvelope
  const signer = typeof registry.signPolicyEnvelope === 'function'
    ? registry.signPolicyEnvelope.bind(registry)
    : (typeof registry.issuePolicyEnvelope === 'function' ? registry.issuePolicyEnvelope.bind(registry) : null)
  if (!signer) return undefined
  const rawRoot = cleanStr(opts.workspaceRoot || params.cwd, 512)
  const isMetadataOnly = METADATA_ONLY_PTY_METHODS.has(method)
  const workspaceRoot = rawRoot && rawRoot !== '/' ? rawRoot : (isMetadataOnly ? '.' : '')
  if (!workspaceRoot) {
    const err = new Error(`Concrete workspaceRoot is required for PTY RPC "${method}"`)
    err.code = 'MISSING_WORKSPACE_ROOT'
    throw err
  }
  const grantTier = isMetadataOnly
    ? 'read_only'
    : (opts.grantTier || (READ_ONLY_PTY_METHODS.has(method) ? 'read_only' : 'workspace_write'))
  return signer({
    machineId,
    sessionId: opts.sessionId || 'herdr-pty',
    grantTier,
    workspaceRoot,
    writePaths: grantTier === 'read_only' ? [] : [workspaceRoot],
    allowNetwork: false,
    nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
    ttlMs: 300_000,
    expiresAtMs: Date.now() + 300_000,
  })
}

async function callPtyRpc(registry, machineId, method, params = {}, opts = {}) {
  if (!registry || !machineId) {
    const err = new Error('Daemon registry or machineId unavailable')
    err.code = 'MACHINE_OFFLINE'
    throw err
  }
  const signal = opts.signal
  const policyEnvelope = await signPtyPolicyEnvelope(registry, machineId, method, params, opts)
  if (typeof registry.dispatchRpc === 'function') {
    const res = await registry.dispatchRpc(machineId, {
      requestId: `herdr_${randomUUID()}`,
      domain: 'pty',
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
  const fnName = method.startsWith('pty.') ? method.slice(4) : method
  if (registry.pty && typeof registry.pty[fnName] === 'function') {
    return unwrapRpc(await registry.pty[fnName](machineId, params, { signal, ...(policyEnvelope ? { policyEnvelope } : {}) }))
  }
  const err = new Error(`Daemon registry does not support "${method}"`)
  err.code = 'UNSUPPORTED_CAPABILITY'
  throw err
}

function normalizeDaemonMachine(node) {
  const id = machineIdOf(node)
  if (!id) return null
  const online = isMachineOnline(node)
  const label = cleanStr(node?.label ?? node?.name, 128) || id
  return {
    id,
    addr: id,
    machineId: id,
    name: label,
    label,
    online,
    status: typeof node?.status === 'string' ? node.status : (online ? 'online' : 'offline'),
    transport: 'dshd',
    provider: 'dshd',
    platform: cleanStr(node?.platform, 32) || null,
    arch: cleanStr(node?.arch, 32) || null,
    tags: Array.isArray(node?.tags) ? [...node.tags] : [],
    capabilities: node?.capabilities && typeof node.capabilities === 'object' ? { ...node.capabilities } : {},
    activeEndpoint: node?.activeEndpoint ?? null,
    candidateEndpoints: Array.isArray(node?.candidateEndpoints) ? [...node.candidateEndpoints] : [],
    rttMs: typeof node?.rttMs === 'number' && Number.isFinite(node.rttMs) ? node.rttMs : null,
  }
}

function normalizeDaemonPtyRecord(machine, raw) {
  if (!raw || typeof raw !== 'object') return null
  const machineId = machineIdOf(machine)
  const ptyId = cleanStr(raw.ptyId ?? raw.id ?? raw.terminalId ?? raw.name, 160)
  if (!machineId || !ptyId) return null
  const address = ptyId.startsWith(`${machineId}/`) ? ptyId : `${machineId}/${ptyId}`
  const base = normalizeTerminalRecord({
    ...raw,
    address,
    addr: address,
    id: address,
    machine: machineId,
    name: cleanStr(raw.name ?? raw.title, 128) || ptyId,
    title: cleanStr(raw.title ?? raw.name ?? raw.shell, 160) || ptyId,
    cwd: cleanStr(raw.cwd, 512) || '',
    state: raw.state === 'finished' || raw.exited === true ? 'finished' : 'running',
    cols: typeof raw.cols === 'number' && Number.isFinite(raw.cols) ? raw.cols : 120,
    rows: typeof raw.rows === 'number' && Number.isFinite(raw.rows) ? raw.rows : 36,
    labels: raw.labels && typeof raw.labels === 'object' ? raw.labels : {},
  }, address)
  if (!base) return null
  return {
    ...base,
    ptyId: ptyId.startsWith(`${machineId}/`) ? ptyId.slice(machineId.length + 1) : ptyId,
    machineId,
    machineLabel: cleanStr(machine?.label ?? machine?.name, 128) || machineId,
    transport: 'dshd',
    protocolVersion: raw.protocolVersion ?? PTY_V10_PROTOCOL_VERSION,
    directAttachSupported: true,
  }
}

export function parseDaemonTerminalAddress(rawAddr, registry = null) {
  const addr = cleanStr(rawAddr, 256)
  if (!addr) return null
  const slash = addr.indexOf('/')
  if (slash <= 0 || slash >= addr.length - 1) return null
  const machinePart = addr.slice(0, slash)
  const ptyId = addr.slice(slash + 1)
  if (!machinePart || !ptyId) return null
  if (machinePart.startsWith('mch_')) {
    return { machineId: machinePart, ptyId, address: `${machinePart}/${ptyId}` }
  }
  if (registry) {
    const hit = getMachine(registry, machinePart)
    if (hit) {
      const mid = machineIdOf(hit)
      return { machineId: mid, ptyId, address: `${mid}/${ptyId}` }
    }
  }
  return null
}

function extractDirectAttachEndpoints(machine) {
  const candidates = []
  const seen = new Set()
  const add = ep => {
    if (!ep || typeof ep !== 'object') return
    if (ep.kind !== 'local_ipc' && ep.kind !== 'tailscale_direct' && ep.kind !== 'lan_direct') return
    const key = `${ep.kind}:${ep.address || ep.browserFastPathWssUrl || ep.ip || ''}:${ep.port || ''}`
    if (seen.has(key)) return
    seen.add(key)
    candidates.push({
      kind: ep.kind,
      tier: ep.tier ?? (ep.kind === 'local_ipc' ? 0 : 1),
      ...(ep.transport ? { transport: ep.transport } : {}),
      ...(ep.address ? { address: ep.address } : {}),
      ...(ep.electronBridge ? { electronBridge: ep.electronBridge } : {}),
      ...(ep.ip ? { ip: ep.ip } : {}),
      ...(typeof ep.port === 'number' ? { port: ep.port } : {}),
      ...(ep.magicDnsHost ? { magicDnsHost: ep.magicDnsHost } : {}),
      ...(ep.browserFastPathWssUrl ? { browserFastPathWssUrl: ep.browserFastPathWssUrl } : {}),
    })
  }
  add(machine?.activeEndpoint)
  for (const ep of Array.isArray(machine?.candidateEndpoints) ? machine.candidateEndpoints : []) add(ep)
  candidates.sort((a, b) => (a.kind === 'local_ipc' ? -1 : b.kind === 'local_ipc' ? 1 : 0))
  return candidates
}

function subscribeMachineChanges(registry, onUpdate) {
  if (!registry || typeof onUpdate !== 'function') return () => {}
  const offs = []
  if (typeof registry.onMachineChange === 'function') {
    const off = registry.onMachineChange(() => onUpdate())
    if (typeof off === 'function') offs.push(off)
  } else if (typeof registry.onMachineOnline === 'function') {
    const off = registry.onMachineOnline(() => onUpdate())
    if (typeof off === 'function') offs.push(off)
  } else if (typeof registry.on === 'function') {
    const listener = () => onUpdate()
    for (const ev of ['machine:online', 'machine:offline', 'machine:change']) {
      const off = registry.on(ev, listener)
      if (typeof off === 'function') offs.push(off)
      else if (typeof registry.off === 'function') offs.push(() => registry.off(ev, listener))
    }
  } else if (typeof registry.subscribe === 'function') {
    const off = registry.subscribe(() => onUpdate())
    if (typeof off === 'function') offs.push(off)
  }
  return () => {
    for (const fn of offs.splice(0)) {
      try { fn() } catch {}
    }
  }
}

export class DaemonPtyBridge extends EventEmitter {
  #ctx
  #logger
  #terminals = new Map()
  #lastRefreshAt = 0
  #refreshInFlight = null
  #unsub = null
  #attachedRegistry = null
  #disposed = false

  constructor(ctx, { logger = null } = {}) {
    super()
    this.#ctx = ctx
    this.#logger = logger
    this.#ensureAttached()
  }

  #ensureAttached() {
    if (this.#disposed) return null
    const reg = resolveDaemonRegistry(this.#ctx)
    if (!reg) return null
    if (reg !== this.#attachedRegistry) {
      this.#unsub?.()
      this.#attachedRegistry = reg
      this.#unsub = subscribeMachineChanges(reg, () => {
        void this.refresh({ force: true })
      })
    }
    return reg
  }

  get available() {
    return Boolean(this.#ensureAttached())
  }

  getMachines() {
    const reg = this.#ensureAttached()
    if (!reg) return []
    return listMachines(reg).map(normalizeDaemonMachine).filter(Boolean)
  }

  #resolveWorkspaceRoot(reg, machineId, targetAddress = '', explicitCwd = '') {
    const direct = cleanStr(explicitCwd, 512)
    if (direct && direct !== '/') return direct
    const cached = targetAddress ? cleanStr(this.#terminals.get(targetAddress)?.cwd, 512) : ''
    if (cached && cached !== '/') return cached
    const machine = getMachine(reg, machineId)
    const fallback = cleanStr(machine?.defaultCwd ?? machine?.workspaceRoot ?? machine?.homeDir, 512)
    return fallback && fallback !== '/' ? fallback : ''
  }

  getTerminals() {
    return [...this.#terminals.values()]
  }

  async refresh({ force = false } = {}) {
    const reg = this.#ensureAttached()
    if (!reg || this.#disposed) return { machines: [], terminals: [] }
    const now = Date.now()
    if (!force && this.#refreshInFlight) return this.#refreshInFlight
    if (!force && now - this.#lastRefreshAt < DEFAULT_REFRESH_TTL_MS && this.#lastRefreshAt > 0) {
      return { machines: this.getMachines(), terminals: this.getTerminals() }
    }
    const run = (async () => {
      const rawMachines = listMachines(reg)
      const machines = rawMachines.map(normalizeDaemonMachine).filter(Boolean)
      const nextTerminals = new Map()
      await Promise.allSettled(rawMachines.filter(isMachineOnline).map(async m => {
        const mid = machineIdOf(m)
        if (!mid) return
        try {
          const workspaceRoot = this.#resolveWorkspaceRoot(reg, mid)
          const res = await callPtyRpc(reg, mid, 'pty.list', {}, { workspaceRoot, grantTier: 'read_only' })
          const rows = Array.isArray(res)
            ? res
            : (Array.isArray(res?.ptys) ? res.ptys : (Array.isArray(res?.terminals) ? res.terminals : (Array.isArray(res?.sessions) ? res.sessions : [])))
          for (const item of rows) {
            const norm = normalizeDaemonPtyRecord(m, item)
            if (norm) {
              const prev = this.#terminals.get(norm.address)
              const merged = !norm.cwd && prev?.cwd ? { ...norm, cwd: prev.cwd } : norm
              nextTerminals.set(merged.address, merged)
            }
          }
        } catch (err) {
          this.#logger?.warn?.(`herdr: dshd pty.list failed on "${mid}": ${err?.message ?? err}`)
        }
      }))
      if (this.#disposed) return { machines: [], terminals: [] }
      this.#terminals = nextTerminals
      this.#lastRefreshAt = Date.now()
      this.emit('change', { machines, terminals: [...nextTerminals.values()] })
      return { machines, terminals: [...nextTerminals.values()] }
    })()
    this.#refreshInFlight = run
    try {
      return await run
    } finally {
      if (this.#refreshInFlight === run) this.#refreshInFlight = null
    }
  }

  mergeSnapshot(localSnapshot) {
    const reg = this.#ensureAttached()
    if (!reg) return localSnapshot
    const daemonMachines = this.getMachines()
    const daemonTerminals = this.getTerminals()
    const localMachines = Array.isArray(localSnapshot?.machines) ? localSnapshot.machines : []
    const localTerminals = Array.isArray(localSnapshot?.terminals) ? localSnapshot.terminals : []
    const seenMachineIds = new Set(localMachines.map(m => cleanStr(m?.id ?? m?.addr ?? m?.name, 128)))
    const mergedMachines = [...localMachines]
    for (const dm of daemonMachines) {
      if (!seenMachineIds.has(dm.id)) {
        seenMachineIds.add(dm.id)
        mergedMachines.push(dm)
      }
    }
    const seenTermAddrs = new Set(localTerminals.map(t => t?.address).filter(Boolean))
    const mergedTerminals = [...localTerminals]
    for (const dt of daemonTerminals) {
      if (!seenTermAddrs.has(dt.address)) {
        seenTermAddrs.add(dt.address)
        mergedTerminals.push(dt)
      }
    }
    const hasOnlineDaemon = daemonMachines.some(m => m.online)
    const status = localSnapshot?.status === 'ready'
      ? 'ready'
      : (hasOnlineDaemon ? 'ready' : (localSnapshot?.status ?? 'disconnected'))
    return {
      ...localSnapshot,
      status,
      machines: mergedMachines,
      terminals: mergedTerminals,
      daemonRegistryActive: true,
    }
  }

  isDaemonMachine(machineRef) {
    const reg = this.#ensureAttached()
    if (!reg || !machineRef) return false
    return Boolean(getMachine(reg, machineRef))
  }

  resolveTerminalTarget(rawAddr) {
    const reg = this.#ensureAttached()
    if (!reg) return null
    const parsed = parseDaemonTerminalAddress(rawAddr, reg)
    if (parsed) return parsed
    const cached = this.#terminals.get(cleanStr(rawAddr, 256))
    if (cached) return { machineId: cached.machineId, ptyId: cached.ptyId, address: cached.address }
    return null
  }

  async createTerminal(params = {}) {
    const reg = this.#ensureAttached()
    const machineRef = cleanStr(params.on ?? params.machineId ?? params.machine, 128)
    const machine = getMachine(reg, machineRef)
    if (!machine) {
      const err = new Error(`Daemon machine "${machineRef}" not found`)
      err.code = 'NOT_FOUND'
      throw err
    }
    if (!isMachineOnline(machine)) {
      const err = new Error(`Daemon machine "${machineIdOf(machine)}" is offline`)
      err.code = 'MACHINE_OFFLINE'
      throw err
    }
    const mid = machineIdOf(machine)
    const resolvedCwd = this.#resolveWorkspaceRoot(reg, mid, '', params.cwd)
    if (!resolvedCwd) {
      const err = new Error('Concrete cwd is required to create a daemon terminal')
      err.code = 'MISSING_WORKSPACE_ROOT'
      throw err
    }
    const spawnParams = {
      cwd: resolvedCwd,
      ...(cleanStr(params.shell ?? params.command, 256) ? { shell: cleanStr(params.shell ?? params.command, 256) } : {}),
      cols: typeof params.cols === 'number' && params.cols > 0 ? Math.floor(params.cols) : 120,
      rows: typeof params.rows === 'number' && params.rows > 0 ? Math.floor(params.rows) : 36,
      creditWindowBytes: PTY_V10_CREDIT_WINDOW_BYTES,
      ...(cleanStr(params.name, 128) ? { name: cleanStr(params.name, 128) } : {}),
      ...(params.labels && typeof params.labels === 'object' ? { labels: params.labels } : {}),
    }
    let res
    try {
      res = await callPtyRpc(reg, mid, 'pty.spawn', spawnParams, { workspaceRoot: resolvedCwd })
    } catch (err) {
      if (err?.code === 'UNSUPPORTED_CAPABILITY') {
        res = await callPtyRpc(reg, mid, 'pty.create', spawnParams, { workspaceRoot: resolvedCwd })
      } else {
        throw err
      }
    }
    const ptyId = cleanStr(res?.ptyId ?? res?.id, 160) || `pty_${randomUUID().slice(0, 8)}`
    const record = normalizeDaemonPtyRecord(machine, {
      ...res,
      ptyId,
      cwd: spawnParams.cwd,
      cols: spawnParams.cols,
      rows: spawnParams.rows,
      name: spawnParams.name || ptyId,
      state: 'running',
    })
    if (record) {
      this.#terminals.set(record.address, record)
      this.emit('change', { machines: this.getMachines(), terminals: this.getTerminals() })
    }
    return record ?? { address: `${mid}/${ptyId}`, ptyId, machine: mid, transport: 'dshd' }
  }

  async writeTerminal(rawAddr, data) {
    const reg = this.#ensureAttached()
    const target = this.resolveTerminalTarget(rawAddr)
    if (!reg || !target) throw new Error(`Unknown daemon terminal "${rawAddr}"`)
    const text = typeof data === 'string' ? data : Buffer.from(data ?? '').toString('utf8')
    const workspaceRoot = this.#resolveWorkspaceRoot(reg, target.machineId, target.address)
    try {
      return await callPtyRpc(reg, target.machineId, 'pty.write', { ptyId: target.ptyId, data: text }, { workspaceRoot })
    } catch (err) {
      if (err?.code === 'UNSUPPORTED_CAPABILITY') {
        return callPtyRpc(reg, target.machineId, 'pty.input', { ptyId: target.ptyId, data: text }, { workspaceRoot })
      }
      throw err
    }
  }

  async resizeTerminal(rawAddr, cols, rows) {
    const reg = this.#ensureAttached()
    const target = this.resolveTerminalTarget(rawAddr)
    if (!reg || !target) throw new Error(`Unknown daemon terminal "${rawAddr}"`)
    const safeCols = typeof cols === 'number' && Number.isFinite(cols) && cols > 0 ? Math.floor(cols) : 120
    const safeRows = typeof rows === 'number' && Number.isFinite(rows) && rows > 0 ? Math.floor(rows) : 36
    const workspaceRoot = this.#resolveWorkspaceRoot(reg, target.machineId, target.address)
    return callPtyRpc(reg, target.machineId, 'pty.resize', { ptyId: target.ptyId, cols: safeCols, rows: safeRows }, { workspaceRoot })
  }

  async killTerminal(rawAddr, signal = 'SIGTERM') {
    const reg = this.#ensureAttached()
    const target = this.resolveTerminalTarget(rawAddr)
    if (!reg || !target) throw new Error(`Unknown daemon terminal "${rawAddr}"`)
    const safeSignal = ['SIGHUP', 'SIGTERM', 'SIGKILL'].includes(signal) ? signal : 'SIGTERM'
    const workspaceRoot = this.#resolveWorkspaceRoot(reg, target.machineId, target.address)
    const res = await callPtyRpc(reg, target.machineId, 'pty.kill', { ptyId: target.ptyId, signal: safeSignal }, { workspaceRoot })
    this.#terminals.delete(target.address)
    this.emit('change', { machines: this.getMachines(), terminals: this.getTerminals() })
    return res ?? { ok: true, terminal: target.address }
  }

  async readTerminalScreen(rawAddr, lines = 80) {
    const reg = this.#ensureAttached()
    const target = this.resolveTerminalTarget(rawAddr)
    if (!reg || !target) throw new Error(`Unknown daemon terminal "${rawAddr}"`)
    const workspaceRoot = this.#resolveWorkspaceRoot(reg, target.machineId, target.address)
    const methods = ['pty.snapshot', 'pty.screen', 'pty.read']
    let lastErr = null
    for (const method of methods) {
      try {
        const res = await callPtyRpc(reg, target.machineId, method, { ptyId: target.ptyId, lines }, { workspaceRoot, grantTier: 'read_only' })
        if (typeof res === 'string') return { terminal: target.address, screen: res, lines }
        const screen = typeof res?.screen === 'string'
          ? res.screen
          : (typeof res?.text === 'string' ? res.text : (typeof res?.output === 'string' ? res.output : (Array.isArray(res?.lines) ? res.lines.join('\n') : '')))
        return { terminal: target.address, screen, lines, ...(res && typeof res === 'object' ? res : {}) }
      } catch (err) {
        lastErr = err
        if (err?.code !== 'UNSUPPORTED_CAPABILITY' && err?.code !== 'NOT_FOUND') break
      }
    }
    throw lastErr ?? new Error('Daemon pty.snapshot unavailable')
  }

  async issueDirectAttachTicket({
    terminal = '',
    machineId = '',
    ptyId = '',
    clientSessionId = '',
    authEpoch,
    ttlMs = DEFAULT_TICKET_TTL_MS,
  } = {}) {
    const reg = this.#ensureAttached()
    const parsed = terminal ? this.resolveTerminalTarget(terminal) : null
    const resolvedMachineId = cleanStr(machineId, 128) || parsed?.machineId || ''
    const resolvedPtyId = cleanStr(ptyId, 160) || parsed?.ptyId || ''
    const resolvedTerminal = parsed?.address || (resolvedMachineId && resolvedPtyId ? `${resolvedMachineId}/${resolvedPtyId}` : cleanStr(terminal, 256))
    const fallback = { mode: 'hub_proxy', wsPath: '/api/herdr/ws', terminal: resolvedTerminal }

    if (!reg || !resolvedMachineId || !resolvedPtyId) {
      return {
        ok: true,
        mode: 'hub_proxy',
        ticket: null,
        endpoints: [],
        protocolVersion: PTY_V10_PROTOCOL_VERSION,
        fallback,
        reason: !reg ? 'daemon_registry_unavailable' : 'invalid_target',
      }
    }

    const machine = getMachine(reg, resolvedMachineId)
    if (machine && !isMachineOnline(machine)) {
      return {
        ok: false,
        code: 'MACHINE_OFFLINE',
        mode: 'hub_proxy',
        ticket: null,
        endpoints: [],
        protocolVersion: PTY_V10_PROTOCOL_VERSION,
        fallback,
        reason: 'machine_offline',
      }
    }

    const endpoints = extractDirectAttachEndpoints(machine)
    const issuer = typeof reg.issueDirectAttachTicket === 'function'
      ? reg.issueDirectAttachTicket.bind(reg)
      : (typeof reg.mintDirectAttachTicket === 'function' ? reg.mintDirectAttachTicket.bind(reg) : null)

    if (!issuer) {
      return {
        ok: true,
        mode: 'hub_proxy',
        ticket: null,
        endpoints,
        protocolVersion: PTY_V10_PROTOCOL_VERSION,
        fallback,
        reason: 'ticket_issuer_unavailable',
      }
    }

    const safeTtl = typeof ttlMs === 'number' && Number.isFinite(ttlMs)
      ? Math.min(MAX_TICKET_TTL_MS, Math.max(MIN_TICKET_TTL_MS, Math.floor(ttlMs)))
      : DEFAULT_TICKET_TTL_MS
    let resolvedAuthEpoch = 0
    if (typeof authEpoch === 'number' && Number.isSafeInteger(authEpoch) && authEpoch >= 0) {
      resolvedAuthEpoch = authEpoch
    } else {
      try {
        const authEpochSvc = typeof this.#ctx?.get === 'function' ? this.#ctx.get('authEpoch') : null
        const epoch = typeof authEpochSvc?.getEpoch === 'function' ? authEpochSvc.getEpoch() : undefined
        if (typeof epoch === 'number' && Number.isSafeInteger(epoch) && epoch >= 0) resolvedAuthEpoch = epoch
      } catch {}
    }
    const ticket = await issuer({
      machineId: resolvedMachineId,
      clientSessionId: cleanStr(clientSessionId, 160) || `herdr_${randomUUID().slice(0, 10)}`,
      authEpoch: resolvedAuthEpoch,
      scope: { kind: 'pty', ptyId: resolvedPtyId },
      ttlMs: safeTtl,
    })

    const hasDirectEndpoint = endpoints.length > 0
    return {
      ok: true,
      mode: ticket && hasDirectEndpoint ? 'direct' : 'hub_proxy',
      machineId: resolvedMachineId,
      ptyId: resolvedPtyId,
      terminal: resolvedTerminal,
      protocolVersion: PTY_V10_PROTOCOL_VERSION,
      ticket,
      endpoints,
      preferredEndpoint: endpoints[0] ?? null,
      fallback,
      ...(ticket && !hasDirectEndpoint ? { reason: 'no_direct_endpoint' } : {}),
    }
  }

  async attachStream(params = {}, handlers = {}) {
    const reg = this.#ensureAttached()
    const target = this.resolveTerminalTarget(params.terminal)
    if (!reg || !target) throw new Error(`Unknown daemon terminal "${params.terminal}"`)
    const cols = typeof params.cols === 'number' && params.cols > 0 ? Math.floor(params.cols) : 120
    const rows = typeof params.rows === 'number' && params.rows > 0 ? Math.floor(params.rows) : 36
    const observe = params.observe === true
    const workspaceRoot = this.#resolveWorkspaceRoot(reg, target.machineId, target.address, params.cwd)
    const attachPolicyEnvelope = typeof reg.openRpcStream === 'function'
      ? await signPtyPolicyEnvelope(
        reg,
        target.machineId,
        'pty.attach',
        { ptyId: target.ptyId, cwd: workspaceRoot },
        { workspaceRoot, grantTier: observe ? 'read_only' : 'workspace_write' },
      )
      : undefined
    const channel = `dshd:${target.address}:${randomUUID().slice(0, 8)}`
    const abort = new AbortController()
    let closed = false

    const streamInfo = {
      channel,
      terminal: target.address,
      machineId: target.machineId,
      ptyId: target.ptyId,
      sizeControl: { leads: !observe, cols, rows },
      automaticInput: false,
      cols,
      rows,
      sendData: buf => {
        if (!closed && !observe) void this.writeTerminal(target.address, buf).catch(() => {})
      },
      sendAutomaticInput: buf => {
        if (!closed && !observe) void this.writeTerminal(target.address, buf).catch(() => {})
      },
      sendResize: (c, r) => {
        if (!closed && !observe) void this.resizeTerminal(target.address, c, r).catch(() => {})
      },
      sendFocus: () => {},
      sendFacts: () => {},
      sendCredit: () => {},
      detach: () => {
        if (closed) return
        closed = true
        abort.abort()
        void callPtyRpc(reg, target.machineId, 'pty.detach', { ptyId: target.ptyId }, { workspaceRoot, grantTier: 'read_only' }).catch(() => {})
      },
    }

    handlers.onAttach?.(streamInfo)

    if (typeof reg.openRpcStream === 'function') {
      void reg.openRpcStream(target.machineId, {
        requestId: `herdr_attach_${randomUUID()}`,
        domain: 'pty',
        method: 'pty.attach',
        params: {
          ptyId: target.ptyId,
          protocolVersion: PTY_V10_PROTOCOL_VERSION,
          initialCreditBytes: PTY_V10_CREDIT_WINDOW_BYTES,
          ...(observe ? { observe: true } : {}),
        },
        ...(attachPolicyEnvelope ? { policyEnvelope: attachPolicyEnvelope } : {}),
      }, ev => {
        if (closed) return
        if (ev?.kind === 'pty_v10_frame') {
          if (ev.header?.opcode === 'data' && ev.payload) {
            handlers.onData?.(Buffer.from(ev.payload))
          } else if (ev.header?.opcode === 'exit') {
            closed = true
            handlers.onClose?.('exited')
          }
        } else if (ev?.data !== undefined) {
          handlers.onData?.(Buffer.isBuffer(ev.data) ? ev.data : Buffer.from(String(ev.data)))
        }
      }, abort.signal).catch(err => {
        if (!closed) {
          closed = true
          handlers.onClose?.(err?.message ?? 'stream_error')
        }
      })
    } else {
      try {
        const snap = await this.readTerminalScreen(target.address, 200)
        if (!closed && snap?.screen) {
          handlers.onData?.(Buffer.from(snap.screen, 'utf8'))
        }
      } catch {}
    }

    return streamInfo
  }

  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    this.#unsub?.()
    this.#unsub = null
    this.#attachedRegistry = null
    this.#terminals.clear()
    this.removeAllListeners()
  }
}

export function createDaemonPtyBridge(ctx, opts = {}) {
  return new DaemonPtyBridge(ctx, opts)
}
