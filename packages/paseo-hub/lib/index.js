import { randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { Schema, WebSocket } from './runtime.js'
import {
  HubHttpError,
  describeConnectionChannel,
  enrollDaemon,
  issueEnrollmentToken,
  normalizeHubOrigin,
  openDaemonSocket,
  pollDeviceLogin,
  revokeDaemon,
  startDeviceLogin,
} from './hub.js'
import { HUB_SERVER, HubBridge } from './bridge.js'
import { resolveModes } from './catalog.js'
import { HubApi, ApiError, apiFailure, registerApiTools, remoteMutationApproval } from './api.js'
import { attachDshFsHostRuntime } from './dsh-fs.js'
import { createPaseoFsStore } from './fs-store.js'
import { getCachedHostMachineKind, primeHostMachineKind, resolveHostname, waitForHostMachineKind } from './machine.js'

export const name = 'paseo-hub'
export const inject = ['sessionController', 'modelController', 'agents', 'storageDomain', 'credentials', 'webServer', 'connection', 'tools', 'workspaceController', 'workspaceRegistry']

export const STATE_PATH = '/paseo-hub/state'
export const RUNS_PATH = '/paseo-hub/runs'
export const EVENTS_PATH = '/paseo-hub/events'
export const OP_PATH = '/paseo-hub/op'
export const API_PATH = '/paseo-hub/api'
const MAX_BODY_BYTES = 16 * 1024
const RUNS_KEPT = 300
const EVENTS_KEPT = 1000
const PAGE_SIZE_MAX = 100
const PERMISSIONS = ['hub.execute']
const RECONNECT_MIN_MS = 1_000
const RECONNECT_MAX_MS = 60_000
const CREDENTIAL_SCOPE = 'paseo-hub'
const CREDENTIAL_ID = 'daemon'
const ANCESTRY_DEPTH_MAX = 32
export const UNATTENDED_DENY_MESSAGE = 'This is an unattended Paseo Hub run with no person present to answer questions or approve tool permissions. Do not wait for input: proceed with a safe default, or rewrite the command so it runs without requiring approval (for example, avoid wildcard deletes or interactive prompts), and continue.'

export const Config = Schema.object({
  modes: Schema.dict(Schema.string()).default({})
    .description('Hub mode -> DSH permission preset. Empty exposes every configured preset under its own name.'),
  defaultMode: Schema.string().default('')
    .description('Fallback mode when a Hub agent omits agent.mode; empty uses the default permission preset.'),
  agentPreset: Schema.string().default('')
    .description('Agent preset for Hub sessions; empty uses the deployment default.'),
  sharedProjectPaths: Schema.array(Schema.string().min(1)).default([])
    .description('Absolute project directories to suggest to the connected Hub. Empty shares none; this does not restrict the run directory.'),
  listWorkspaces: Schema.boolean().default(true)
    .description('Add each Hub run directory to the sidebar workspace list.'),
  sessionUrlTemplate: Schema.string().default('')
    .description('Optional DSH Web session URL template containing {agentId} (e.g. https://dsh.example.com/#/session/{agentId}), advertised to Hub so run links open directly in DSH Web.'),
  autoDenyUnattended: Schema.boolean().default(true)
    .description('Reject approval prompts and answer user questions automatically in Hub runs and their subagents, since no person is present. Disable to wait for an answer in DSH Web instead.'),
})

const validator = parse => ({
  parse,
  safeParse(value) {
    try { return { success: true, data: parse(value) } } catch (error) { return { success: false, error } }
  },
})
const str = (value, label) => {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${label}: expected a non-empty string`)
  return value
}
const relationshipSchema = validator(value => {
  if (value === null) return null
  for (const key of ['daemonId', 'idempotencyKey', 'hubOrigin', 'webSocketUrl', 'createdAt']) str(value?.[key], key)
  if (!Array.isArray(value.permissions)) throw new Error('permissions: expected an array')
  return value
})
const runSchema = validator(value => {
  for (const key of ['key', 'sessionId', 'cwd', 'createdAt']) str(value?.[key], key)
  return value
})
const eventSchema = validator(value => {
  for (const key of ['id', 'at', 'kind', 'level', 'message']) str(value?.[key], key)
  return value
})
export const DOMAIN_SPEC = {
  name: 'paseo_hub',
  version: 1,
  layout: 'per-record',
  global: { schema: relationshipSchema, initial: null },
  tables: { runs: { valueSchema: runSchema }, events: { valueSchema: eventSchema } },
}

export class Journal {
  constructor(domain, log) {
    this.table = domain.table('events')
    this.log = log
    this.seq = 0
  }

  add({ kind, level = 'info', message, sessionId = null, detail = null }) {
    const at = new Date().toISOString()
    // external: DSH per-record storageDomain uses keys as filenames
    const id = `${Date.now().toString(36)}-${(this.seq++ % 1296).toString(36).padStart(2, '0')}-${randomBytes(3).toString('hex')}`
    const event = { id, at, kind, level, message: String(message).slice(0, 2000), sessionId, detail }
    void this.table.put(id, event).then(() => this.trim()).catch(error => this.log?.('warn', `journal write failed: ${error?.message ?? error}`))
    return event
  }

  list() { return [...this.table.entries()].map(([, event]) => event).toSorted((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)) }

  async trim() {
    if (this.table.size <= EVENTS_KEPT + 100) return
    await this.table.deleteMany(this.list().slice(EVENTS_KEPT).map(event => event.id))
  }

  async clear() {
    await this.table.deleteMany([...this.table.entries()].map(([key]) => key))
  }
}

class RunStore {
  constructor(domain) {
    this.domain = domain
    this.table = domain.table('runs')
    this.index = new Map()
    for (const [, run] of this.table.entries()) this.index.set(run.sessionId, run)
  }

  byKey(key) { return this.table.get(key) }
  bySession(sessionId) { return this.index.get(sessionId) }
  sessions() { return [...this.index.keys()] }
  list() { return [...this.index.values()].toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)) }

  async put(run) {
    await this.table.put(run.key, run)
    this.index.set(run.sessionId, run)
    if (this.table.size > RUNS_KEPT) {
      const ordered = this.list()
      const overflow = ordered.slice(RUNS_KEPT)
      const stale = overflow.filter(old => old.archivedAt != null)
      const hardCap = RUNS_KEPT * 2
      if (this.table.size - stale.length > hardCap) {
        const staleKeys = new Set(stale.map(old => old.key))
        for (let i = ordered.length - 1; i >= RUNS_KEPT && this.table.size - stale.length > hardCap; i--) {
          const candidate = ordered[i]
          if (staleKeys.has(candidate.key)) continue
          stale.push(candidate)
          staleKeys.add(candidate.key)
        }
      }
      if (stale.length > 0) {
        for (const old of stale) this.index.delete(old.sessionId)
        await this.table.deleteMany(stale.map(old => old.key))
      }
    }
  }

  async patch(sessionId, fn) {
    const run = this.index.get(sessionId)
    if (run === undefined) return undefined
    const next = { ...run, ...fn(run) }
    await this.put(next)
    return next
  }

  async remove(key) {
    const run = this.table.get(key)
    if (run !== undefined) this.index.delete(run.sessionId)
    await this.table.delete(key)
  }
}

class Connector {
  constructor(ctx, config, domain, store, journal) {
    this.ctx = ctx
    this.config = config
    this.domain = domain
    this.store = store
    this.journal = journal
    this.state = 'not_connected'
    this.lastError = null
    this.connectedAt = null
    this.latencyMs = null
    this.lastPongAt = null
    this.login = null
    this.loginAbort = null
    this.enrolling = null
    this.socket = null
    this.bridge = null
    this.retryTimer = null
    this.retryDelay = RECONNECT_MIN_MS
    this.generation = 0
    this.stopped = false
  }

  log(level, msg) { this.ctx.logger?.[level]?.(`paseo-hub: ${msg}`) }
  get relationship() { return this.domain.global.get() }
  credentialKey() { return `${CREDENTIAL_SCOPE}/${CREDENTIAL_ID}` }

  async secret() {
    const record = await this.ctx.credentials.readRecord(this.credentialKey())
    return record?.kind === 'grant' && typeof record.payload?.secret === 'string' ? record.payload.secret : undefined
  }

  async start() {
    if (this.relationship === null) return
    this.connect()
  }

  async stop() {
    this.stopped = true
    this.generation += 1
    clearTimeout(this.retryTimer)
    this.loginAbort?.abort()
    this.socket?.close()
    this.bridge?.close()
    this.socket = null
    this.bridge = null
    await this.enrolling
  }

  snapshot() {
    const rel = this.relationship
    const channel = describeConnectionChannel(rel?.webSocketUrl ?? rel?.hubOrigin)
    return {
      state: this.state,
      hubOrigin: rel?.hubOrigin ?? null,
      daemonId: rel?.daemonId ?? null,
      slug: rel?.slug ?? null,
      permissions: rel?.permissions ?? [],
      enrolledAt: rel?.createdAt ?? null,
      connectedAt: this.connectedAt,
      lastError: this.lastError,
      login: this.login,
      host: {
        hostname: resolveHostname(),
        machineKind: getCachedHostMachineKind(),
        platform: process.platform,
        arch: process.arch,
      },
      channel,
      latencyMs: this.state === 'connected' ? this.latencyMs : null,
      lastPongAt: this.state === 'connected' ? this.lastPongAt : null,
    }
  }

  async signIn({ origin: rawOrigin, apiKey }) {
    if (this.relationship !== null) throw new Error('This Host is already enrolled; disconnect first to switch Hubs')
    if (this.stopped || this.state === 'signing_in' || this.enrolling) throw new Error('Sign-in is unavailable or already in progress')
    const origin = normalizeHubOrigin(rawOrigin)
    this.lastError = null
    this.state = 'signing_in'
    if (typeof apiKey === 'string' && apiKey.trim()) {
      this.login = { origin, method: 'api-key' }
      this.journal.add({ kind: 'connection.sign-in', message: `Signing in to ${origin} with an API key` })
      void this.enroll(origin, apiKey.trim())
      return
    }
    const abort = new AbortController()
    this.loginAbort = abort
    this.login = { origin, method: 'starting' }
    let started
    try { started = await startDeviceLogin(origin, abort.signal) } catch (error) {
      if (abort.signal.aborted) return
      this.failSignIn(error)
      throw error
    }
    if (abort.signal.aborted) return
    this.login = {
      origin,
      method: 'browser',
      userCode: started.userCode,
      verificationUri: started.verificationUri,
      verificationUriComplete: started.verificationUriComplete,
      expiresAt: started.expiresAt,
    }
    this.journal.add({ kind: 'connection.sign-in', message: `Signing in to ${origin} in the browser (code ${started.userCode})` })
    void this.pollLogin(origin, started, abort.signal)
  }

  cancelSignIn() {
    if (this.enrolling) throw new Error('Enrollment is being saved; wait for it to finish before disconnecting')
    if (this.state !== 'signing_in') return
    this.loginAbort?.abort()
    this.loginAbort = null
    this.login = null
    this.state = 'not_connected'
    this.journal.add({ kind: 'connection.sign-in', message: 'Sign-in canceled' })
  }

  async pollLogin(origin, started, signal) {
    let interval = Math.max(1, started.interval ?? 5)
    const deadline = Date.parse(started.expiresAt)
    try {
      while (!signal.aborted) {
        await new Promise(resolve => { const t = setTimeout(resolve, interval * 1000); t.unref?.() })
        if (signal.aborted) return
        if (Date.now() > deadline) throw new Error('The sign-in request expired; start again')
        const poll = await pollDeviceLogin(origin, started.deviceCode, signal)
        if (signal.aborted) return
        if (poll.status === 'pending') continue
        if (poll.status === 'slow_down') { interval = Math.max(interval + 5, poll.interval ?? interval); continue }
        if (poll.status === 'authorized') return await this.enroll(origin, poll.credential)
        if (poll.status === 'denied') throw new Error('The sign-in was denied in Hub')
        throw new Error(poll.status === 'expired' ? 'The sign-in request expired; start again' : `Sign-in ended: ${poll.status}`)
      }
    } catch (error) {
      if (signal.aborted) return
      this.failSignIn(error)
    }
  }

  failSignIn(error) {
    this.lastError = error?.message ?? String(error)
    this.log('warn', `sign-in failed: ${this.lastError}`)
    this.journal.add({ kind: 'connection.sign-in', level: 'error', message: `Sign-in failed: ${this.lastError}` })
    this.login = null
    this.loginAbort = null
    this.state = 'not_connected'
  }

  enroll(origin, credential) {
    this.login = { origin, method: 'enrolling' }
    this.enrolling = this.finishEnrollment(origin, credential).finally(() => { this.enrolling = null })
    return this.enrolling
  }

  async finishEnrollment(origin, credential) {
    try {
      const token = await issueEnrollmentToken(origin, credential)
      const secret = randomBytes(32).toString('base64url')
      const daemonId = randomUUID()
      const idempotencyKey = randomUUID()
      await this.ctx.credentials.modifyRecord(this.credentialKey(), async () => ({ kind: 'grant', payload: { secret, daemonId } }))
      const enrollment = await enrollDaemon(origin, {
        token,
        daemonId,
        idempotencyKey,
        hostname: resolveHostname() ?? undefined,
        serverId: `dsh-${daemonId}`,
        daemonPublicKey: `dsh-${daemonId}`,
        secret,
        permissions: PERMISSIONS,
      })
      if (!PERMISSIONS.every(permission => enrollment.permissions?.includes(permission))) {
        await revokeDaemon(origin, enrollment.daemonId, secret).catch(() => {})
        throw new Error('Hub did not grant hub.execute; this Host cannot run Hub automations without it')
      }
      await this.domain.global.set({
        daemonId: enrollment.daemonId,
        idempotencyKey,
        hubOrigin: origin,
        slug: enrollment.slug ?? null,
        webSocketUrl: enrollment.webSocketUrl,
        permissions: enrollment.permissions,
        createdAt: new Date().toISOString(),
      })
      this.login = null
      this.loginAbort = null
      this.log('info', `enrolled with ${origin} as ${enrollment.slug ?? enrollment.daemonId}`)
      this.journal.add({ kind: 'connection.enrolled', message: `Enrolled with ${origin} as ${enrollment.slug ?? enrollment.daemonId}` })
      this.connect()
    } catch (error) {
      await this.ctx.credentials.deleteRecord(this.credentialKey()).catch(() => {})
      this.failSignIn(error)
    }
  }

  async connect() {
    if (this.stopped) return
    const generation = ++this.generation
    const rel = this.relationship
    const secret = rel === null ? undefined : await this.secret()
    if (generation !== this.generation || this.stopped) return
    if (rel === null) { this.state = 'not_connected'; return }
    if (secret === undefined) {
      this.state = 'revoked'
      this.lastError = 'The daemon credential is missing from DSH credentials; disconnect and sign in again'
      this.journal.add({ kind: 'connection.revoked', level: 'error', message: this.lastError })
      return
    }
    this.state = this.connectedAt === null && this.state !== 'reconnecting' ? 'connecting' : 'reconnecting'
    this.latencyMs = null
    this.lastPongAt = null
    this.socket = openDaemonSocket({ webSocketUrl: rel.webSocketUrl, daemonId: rel.daemonId, secret, WebSocketImpl: WebSocket }, {
      connected: socket => {
        if (generation !== this.generation) return socket.close()
        const bridge = new HubBridge(this.ctx, {
          send: frame => socket.send(JSON.stringify(frame)),
          store: this.store,
          config: this.config,
          permissions: rel.permissions,
          daemonId: rel.daemonId,
          hostname: resolveHostname(),
          log: (level, msg) => this.log(level, msg),
          journal: this.journal,
        })
        this.bridge = bridge
        socket.on('message', data => {
          let frame
          try { frame = JSON.parse(String(data)) } catch { return socket.close(4400, 'invalid frame') }
          void bridge.receive(frame)
        })
        const resumed = this.state === 'reconnecting'
        this.state = 'connected'
        this.connectedAt = new Date().toISOString()
        this.journal.add({ kind: 'connection.connected', message: resumed ? `Reconnected to ${rel.hubOrigin}` : `Connected to ${rel.hubOrigin}` })
        this.lastError = null
        this.retryDelay = RECONNECT_MIN_MS
        this.log('info', `connected to ${rel.hubOrigin}`)
      },
      heartbeat: ({ latencyMs, lastPongAt }) => {
        if (generation !== this.generation) return
        this.latencyMs = latencyMs
        this.lastPongAt = lastPongAt
      },
      rejected: status => {
        if (generation !== this.generation) return
        this.dropBridge()
        this.state = 'revoked'
        this.lastError = `Hub refused this daemon's credential (HTTP ${status}); it was revoked in Hub. Disconnect and sign in again.`
        this.log('warn', this.lastError)
        this.journal.add({ kind: 'connection.revoked', level: 'error', message: this.lastError })
      },
      closed: (code, reason) => {
        if (generation !== this.generation) return
        this.dropBridge()
        if (code === 4403) {
          this.state = 'revoked'
          this.lastError = `Hub closed the connection: ${reason || 'revoked'}`
          this.journal.add({ kind: 'connection.revoked', level: 'error', message: this.lastError })
          return
        }
        this.scheduleReconnect(`closed (${code}${reason ? ` ${reason}` : ''})`)
      },
      failed: error => {
        if (generation !== this.generation) return
        this.dropBridge()
        this.scheduleReconnect(error?.message ?? String(error))
      },
    })
  }

  dropBridge() {
    this.bridge?.close()
    this.bridge = null
    this.socket = null
    this.latencyMs = null
    this.lastPongAt = null
  }

  scheduleReconnect(reason) {
    if (this.stopped) return
    if (this.state !== 'reconnecting') this.journal.add({ kind: 'connection.lost', level: 'warn', message: `Hub connection ${reason}; retrying with backoff` })
    this.state = 'reconnecting'
    this.lastError = `Hub connection ${reason}; retrying in ${Math.round(this.retryDelay / 1000)}s`
    clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(() => { void this.connect() }, this.retryDelay)
    this.retryTimer.unref?.()
    this.retryDelay = Math.min(this.retryDelay * 2, RECONNECT_MAX_MS)
  }

  reconnectNow() {
    if (this.relationship === null) throw new Error('This Host is not enrolled')
    clearTimeout(this.retryTimer)
    this.generation += 1
    this.socket?.close()
    this.dropBridge()
    this.retryDelay = RECONNECT_MIN_MS
    this.journal.add({ kind: 'connection.reconnect', message: 'Reconnect requested from the page' })
    void this.connect()
  }

  async disconnect() {
    const rel = this.relationship
    this.cancelSignIn()
    this.generation += 1
    clearTimeout(this.retryTimer)
    this.socket?.close()
    this.dropBridge()
    let warning = null
    if (rel !== null) {
      const secret = await this.secret()
      if (secret !== undefined) {
        try { await revokeDaemon(rel.hubOrigin, rel.daemonId, secret) } catch (error) {
          warning = `Removed locally, but Hub revocation failed: ${error?.message ?? error}. Revoke ${rel.slug ?? rel.daemonId} on Hub's Daemons page.`
        }
      }
    }
    await this.ctx.credentials.deleteRecord(this.credentialKey()).catch(() => {})
    await this.domain.global.set(null)
    this.state = 'not_connected'
    this.connectedAt = null
    this.lastError = warning
    if (rel !== null) this.journal.add({ kind: 'connection.disconnected', level: warning ? 'warn' : 'info', message: warning ?? `Disconnected from ${rel.hubOrigin}; Hub revoked this daemon` })
    return { warning }
  }
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function readBody(req, limit = MAX_BODY_BYTES) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > limit) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function installShellEnv(ctx, store) {
  const shell = ctx.get('shell')
  const target = shell?.[Symbol.for('cordis.original')] ?? shell
  if (!target || typeof target.resolve !== 'function') return () => {}
  const original = target.resolve
  const hadOwn = Object.hasOwn(target, 'resolve')
  const wrapped = function resolveWithHubEnv(request) {
    const sessionId = request?.dshEnv?.DSH_SESSION_ID
    const env = sessionId === undefined ? undefined : store.bySession(sessionId)?.env
    if (env === undefined || Object.keys(env).length === 0) return original.call(this, request)
    return original.call(this, { ...request, env: { ...env, ...request.env } })
  }
  target.resolve = wrapped
  return () => {
    if (target.resolve !== wrapped) return
    if (hadOwn) target.resolve = original
    else delete target.resolve
  }
}

const RUN_STATUSES = ['running', 'finished', 'completed', 'failed', 'canceled', 'idle', 'archived']

export function runStatus(run, { running, archived }) {
  if (running) return 'running'
  if (archived || run.archivedAt) return 'archived'
  if (['finished', 'completed', 'failed', 'canceled'].includes(run.outcome)) return run.outcome
  return 'idle'
}

export function paginate(items, page, pageSize) {
  const size = Math.min(PAGE_SIZE_MAX, Math.max(1, Number.parseInt(pageSize, 10) || 20))
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(pages, Math.max(1, Number.parseInt(page, 10) || 1))
  return { items: items.slice((current - 1) * size, current * size), total: items.length, page: current, pageSize: size, pages }
}

const matches = (query, ...fields) => {
  const needle = String(query ?? '').trim().toLowerCase()
  return needle === '' || fields.some(field => typeof field === 'string' && field.toLowerCase().includes(needle))
}

export function resolveHubRunSessionId(ctx, store, request) {
  const sid = request?.agent?.session?.id ?? request?.agent?.id
  if (store === undefined || typeof sid !== 'string') return undefined
  if (store.bySession(sid) !== undefined) return sid
  const visited = new Set([sid])
  let header = request?.agent?.session?.header ?? ctx.agents.get(sid)?.session?.header
  for (let depth = 0; depth < ANCESTRY_DEPTH_MAX && header?.origin === 'subagent'; depth++) {
    const parentId = header.parentSession
    if (typeof parentId !== 'string' || visited.has(parentId)) return undefined
    if (store.bySession(parentId) !== undefined) return parentId
    visited.add(parentId)
    header = ctx.agents.get(parentId)?.session?.header
  }
  return undefined
}

export function unattendedAnswer(questions) {
  return {
    answers: (Array.isArray(questions) ? questions : []).map(question => question?.intent?.kind === 'approval'
      ? { id: question.id, selected: [question.intent.reject] }
      : { id: question.id, selected: [], custom: UNATTENDED_DENY_MESSAGE }),
  }
}

async function openDomain(ctx) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(DOMAIN_SPEC)
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

export function apply(ctx, config) {
  void primeHostMachineKind()
  const bus = attachDshFsHostRuntime(ctx)
  const fsStore = createPaseoFsStore({ bus, logger: ctx.logger })
  let registeredRoot = fsStore.rwRoot
  const registerPaseoMount = rootDir => bus.registerMount({
    id: 'paseo',
    plugin: 'dsh-paseo-hub',
    scope: 'global-rw',
    root: rootDir,
    mode: 'rw',
    schemaFile: join(rootDir, '_SCHEMA.md'),
    summary: 'Paseo Hub GitOps trigger YAML (triggers/<name>.yaml) and legacy .paseo/ bundles (projects/<slug>/.paseo/)',
    validateWrite: input => fsStore.validateWrite(input),
    commitWrite: input => fsStore.commitWrite(input),
  })
  let unregisterMount = registerPaseoMount(registeredRoot)
  let connector
  let store
  let journal
  const api = new HubApi(ctx.credentials, { add: entry => journal?.add(entry) }, {
    fsStore,
    getDaemonSnapshot: () => connector?.snapshot?.() ?? null,
  })
  const fibers = new Map()
  const toolCalls = new WeakMap()
  const outcomeWrites = new Map()
  const turnEpochs = new Map()
  const waitingSubagents = new Map()
  let closing = false

  const hasPendingInbox = agent => {
    const inbox = agent?.inbox
    if (!inbox) return false
    if (inbox.hasPending === true) return true
    return (inbox.nextTurn?.length ?? 0) > 0 || (inbox.nextStep?.length ?? 0) > 0
  }

  const hasActiveSubagents = agent => {
    if (!agent || agent.session?.header?.origin === 'subagent') return false
    const subagents = ctx.get?.('subagents')
    if (typeof subagents?.capacityOf !== 'function') return false
    try {
      return (subagents.capacityOf(agent)?.running ?? 0) > 0
    } catch {
      return false
    }
  }

  const nextEpoch = sessionId => {
    const next = (turnEpochs.get(sessionId) ?? 0) + 1
    turnEpochs.delete(sessionId)
    turnEpochs.set(sessionId, next)
    return next
  }

  const enqueueOutcome = (sessionId, event) => {
    const next = (outcomeWrites.get(sessionId) ?? Promise.resolve()).then(() => recordOutcome(sessionId, event))
    outcomeWrites.set(sessionId, next)
    void next.then(() => { if (outcomeWrites.get(sessionId) === next) outcomeWrites.delete(sessionId) })
  }

  const deferTurnComplete = (sessionId, agent, event, epoch) => {
    const subagents = ctx.get?.('subagents')
    if (typeof subagents?.waitForTreeWork !== 'function') return false
    waitingSubagents.delete(sessionId)
    waitingSubagents.set(sessionId, epoch)
    let waitPromise
    try {
      const waits = [Promise.resolve(subagents.waitForTreeWork(agent))]
      if (typeof agent.whenIdle === 'function') waits.push(Promise.resolve(agent.whenIdle()))
      waitPromise = Promise.all(waits)
    } catch {
      if (waitingSubagents.get(sessionId) === epoch) waitingSubagents.delete(sessionId)
      return false
    }
    void waitPromise.then(() => {
      if (closing) return
      if (waitingSubagents.get(sessionId) === epoch) waitingSubagents.delete(sessionId)
      if (turnEpochs.get(sessionId) !== epoch) return
      const live = ctx.agents?.get?.(sessionId)
      if (live === agent && (live.status === 'running' || hasPendingInbox(live))) return
      connector?.bridge?.onSessionEvent(sessionId, event)
      enqueueOutcome(sessionId, event)
      connector?.bridge?.onStatus(sessionId)
    }, () => {
      if (waitingSubagents.get(sessionId) === epoch) waitingSubagents.delete(sessionId)
    })
    return true
  }
  const fsInit = fsStore.initialize().then(({ rwRoot }) => {
    if (!closing && rwRoot !== registeredRoot) {
      unregisterMount?.()
      registeredRoot = rwRoot
      unregisterMount = registerPaseoMount(registeredRoot)
    }
  }).catch(error => {
    ctx.logger?.warn?.(`paseo-hub: DSH-FS init failed: ${error?.message ?? error}`)
  })
  const SESSION_FACETS_BUS_KEY = Symbol.for('dsh-plugins.session-facets.v1')
  const registerPaseoFacets = () => {
    const existing = globalThis[SESSION_FACETS_BUS_KEY]
    const facetsBus = existing && existing.version === 1
      ? existing
      : (() => {
          const providers = new Map()
          const listeners = new Set()
          const notify = ns => { for (const fn of listeners) { try { fn(ns) } catch {} } }
          const created = {
            version: 1,
            registerProvider(provider) {
              providers.set(provider.namespace, provider)
              notify(provider.namespace)
              return () => {
                if (providers.get(provider.namespace) === provider) {
                  providers.delete(provider.namespace)
                  notify(provider.namespace)
                }
              }
            },
            listProviders: () => [...providers.values()],
            emitChange: notify,
            subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) },
          }
          globalThis[SESSION_FACETS_BUS_KEY] = created
          return created
        })()
    return facetsBus.registerProvider({
      namespace: 'paseo',
      snapshot: () => {
        if (!store) return { bySession: {}, catalog: {} }
        const bySession = {}
        const triggers = new Set()
        for (const run of store.list()) {
          if (!run?.sessionId) continue
          const trigger = typeof run.title === 'string' && run.title.trim() ? run.title.trim() : (run.key || '')
          if (trigger) triggers.add(trigger)
          const live = liveOf(run)
          const outcome = live.running ? 'running' : (run.outcome || 'finished')
          bySession[run.sessionId] = { isRun: true, trigger, outcome }
        }
        return { bySession, catalog: { 'paseo.trigger': [...triggers].toSorted() } }
      },
    })
  }
  let unregisterPaseoFacets = null
  const ready = openDomain(ctx).then(async domain => {
    if (closing) return domain
    await fsInit
    store = new RunStore(domain)
    journal = new Journal(domain, (level, msg) => ctx.logger?.[level]?.(`paseo-hub: ${msg}`))
    connector = new Connector(ctx, config, domain, store, journal)
    unregisterPaseoFacets = registerPaseoFacets()
    await connector.start()
    return domain
  })
  ready.catch(error => ctx.logger?.error?.(`paseo-hub: storage unavailable: ${error?.message ?? error}`))
  registerApiTools(ctx, api, ready, fsStore)
  ctx.effect(() => async () => {
    closing = true
    turnEpochs.clear()
    waitingSubagents.clear()
    unregisterPaseoFacets?.()
    unregisterPaseoFacets = null
    unregisterMount?.()
    unregisterMount = null
    await connector?.stop()
    await Promise.allSettled(Array.from(fibers.values(), fiber => fiber?.dispose?.()))
    fibers.clear()
    await Promise.allSettled(outcomeWrites.values())
    await ready.then(domain => domain.close())
  }, 'paseo-hub: connector')

  const mount = async (agent) => {
    const run = store?.bySession(agent.id)
    if (closing || run?.hub == null || fibers.has(agent)) return
    fibers.set(agent, null)
    try {
      const fiber = await mountHubMcp(agent, run)
      if (closing || !fibers.has(agent)) { await fiber?.dispose?.(); return }
      fibers.set(agent, fiber)
      agent.ctx.effect(() => () => { fibers.delete(agent) }, 'paseo-hub: hub mcp owner')
    } catch (error) {
      fibers.delete(agent)
      ctx.logger?.warn?.(`paseo-hub: Hub tools unavailable for ${agent.id}: ${error?.message ?? error}`)
    }
  }
  ctx.on('agent/created', async ({ agent }) => {
    await ready.catch(() => {})
    await mount(agent)
  })
  void ready.then(() => Promise.all((ctx.agents.list?.() ?? []).map(mount))).catch(() => {})

  ctx.on('agent/status', ({ agent }) => {
    if (store?.bySession(agent.id) !== undefined) connector?.bridge?.onStatus(agent.id)
  })

  ctx.on('session/event', (session, event) => {
    const sessionId = session?.header?.id
    if (closing || sessionId === undefined || store?.bySession(sessionId) === undefined) return
    let toolName
    if (event.type === 'tool/call') {
      const calls = toolCalls.get(session) ?? new Map()
      calls.set(event.data.callId, event.data.name)
      toolCalls.set(session, calls)
    } else if (event.type === 'tool/result') {
      const calls = toolCalls.get(session)
      toolName = calls?.get(event.data.message.toolCallId)
      calls?.delete(event.data.message.toolCallId)
    } else if (event.type === 'turn/start') {
      nextEpoch(sessionId)
      waitingSubagents.delete(sessionId)
    } else if (event.type === 'turn/end') {
      toolCalls.delete(session)
      const reason = event.data?.reason
      const isNormal = reason?.kind !== 'error' && reason?.kind !== 'aborted'
      const epoch = nextEpoch(sessionId)
      waitingSubagents.delete(sessionId)
      if (isNormal) {
        const live = ctx.agents?.get?.(sessionId)
        if (hasPendingInbox(live)) return
        if (hasActiveSubagents(live) && deferTurnComplete(sessionId, live, event, epoch)) return
      }
    }
    connector?.bridge?.onSessionEvent(sessionId, event, toolName)
    const finished = event.type === 'tool/result' && toolName === `mcp__${HUB_SERVER}__finish_execution` && event.data.message.isError !== true
    if (!finished && event.type !== 'turn/start' && event.type !== 'turn/end') return
    enqueueOutcome(sessionId, event)
  })

  async function recordOutcome(sessionId, event) {
    try {
      if (event.type === 'turn/start') {
        await store.patch(sessionId, run => ({ turns: (run.turns ?? 0) + 1, lastActivityAt: new Date().toISOString() }))
      } else if (event.type === 'tool/result') {
        await store.patch(sessionId, () => ({ outcome: 'finished', finishedAt: new Date().toISOString() }))
        journal.add({ kind: 'run.finished', message: 'Hub accepted finish_execution', sessionId })
      } else if (event.type === 'turn/end') {
        const reason = event.data?.reason
        const now = new Date().toISOString()
        if (reason?.kind === 'error') {
          const message = reason.error?.message ?? 'DSH turn failed'
          await store.patch(sessionId, () => ({ outcome: 'failed', lastError: message, lastActivityAt: now }))
          journal.add({ kind: 'run.failed', level: 'error', message: `Turn failed: ${message}`, sessionId })
        } else if (reason?.kind === 'aborted') {
          await store.patch(sessionId, () => ({ outcome: 'canceled', lastActivityAt: now }))
        } else {
          await store.patch(sessionId, run => ({ outcome: run.outcome === 'finished' ? 'finished' : 'completed', lastError: null, lastActivityAt: now }))
        }
      }
    } catch (error) {
      ctx.logger?.warn?.(`paseo-hub: could not record the outcome of ${sessionId}: ${error?.message ?? error}`)
    }
  }

  const liveOf = run => {
    const live = ctx.agents.get(run.sessionId)
    return {
      running: live?.status === 'running' || waitingSubagents.has(run.sessionId) || hasPendingInbox(live) || hasActiveSubagents(live),
      archived: ctx.workspaceRegistry?.archivedSessionIds?.includes(run.sessionId) === true,
    }
  }
  const runView = run => {
    const live = liveOf(run)
    return {
      sessionId: run.sessionId,
      title: run.title,
      background: run.background === true,
      cwd: run.cwd,
      model: run.model,
      thinkingOptionId: run.thinkingOptionId ?? null,
      modeId: run.modeId,
      preset: run.preset ?? null,
      worktree: run.worktree ?? null,
      createdAt: run.createdAt,
      archivedAt: run.archivedAt,
      lastActivityAt: run.lastActivityAt ?? null,
      finishedAt: run.finishedAt ?? null,
      turns: run.turns ?? 0,
      lastError: run.lastError ?? null,
      hubTools: run.hub != null,
      status: runStatus(run, live),
      running: live.running,
    }
  }

  ctx.on('tools/pre-execute', async (exec, next) => {
    const run = exec.agent === undefined ? undefined : store?.bySession(exec.agent.id)
    if (run !== undefined && run.preapproved?.some(tool => exec.name === `mcp__${HUB_SERVER}__${tool}`)) return { kind: 'allow' }
    const approval = remoteMutationApproval(exec)
    if (approval !== null) return approval
    return next()
  }, { prepend: true })

  const forwardAttention = (sid, kind, request, next) => {
    const requestId = request?.callId ?? request?.wait?.callId ?? randomUUID()
    const toolName = typeof request?.toolName === 'string' ? request.toolName : typeof request?.name === 'string' ? request.name : undefined
    const title = typeof request?.title === 'string' ? request.title : typeof request?.question === 'string' ? request.question : toolName
    const reason = typeof request?.reason === 'string' ? request.reason : typeof request?.description === 'string' ? request.description : undefined
    connector?.bridge?.onAttentionOpen(sid, { kind, requestId, toolName, title, reason })
    journal?.add({ kind: 'run.attention', level: 'warn', message: title ? `Waiting for approval: ${title}` : 'Run is waiting for approval', sessionId: sid })
    let closed = false
    const finish = resolution => {
      if (closed) return
      closed = true
      request?.signal?.removeEventListener?.('abort', onAbort)
      connector?.bridge?.onAttentionClose(sid, { requestId, resolution })
    }
    const onAbort = () => finish('aborted')
    request?.signal?.addEventListener?.('abort', onAbort, { once: true })
    const outcome = next()
    void Promise.resolve(outcome).then(
      value => finish(typeof value?.kind === 'string' ? value.kind : 'resolved'),
      () => finish('error'),
    )
    return outcome
  }

  const describeRequest = (kind, request) => {
    const toolName = typeof request?.toolName === 'string' ? request.toolName : undefined
    const questions = Array.isArray(request?.questions) ? request.questions : []
    return kind === 'approval'
      ? { callId: request?.callId ?? null, toolName: toolName ?? null, reason: typeof request?.reason === 'string' ? request.reason : null }
      : { callId: request?.wait?.callId ?? null, questions: questions.map(question => String(question?.question ?? '').slice(0, 200)).slice(0, 10) }
  }

  const handleAttention = (kind, request, next, deny) => {
    if (closing) return next()
    const sid = resolveHubRunSessionId(ctx, store, request)
    if (sid === undefined) return next()
    if (config.autoDenyUnattended === false) return forwardAttention(sid, kind, request, next)
    const childId = request?.agent?.id
    const detail = { ...describeRequest(kind, request), agentId: typeof childId === 'string' ? childId : null }
    const subject = kind === 'approval' ? `approval for ${detail.toolName ?? 'a tool'}` : 'a user question'
    const via = detail.agentId !== null && detail.agentId !== sid ? ` from subagent ${detail.agentId}` : ''
    journal?.add({ kind: 'run.auto-denied', level: 'warn', message: `Auto-denied ${subject}${via}: no person is present in an unattended Hub run`, sessionId: sid, detail })
    return deny()
  }

  ctx.on('approval/request', (request, next) => handleAttention('approval', request, next, () => Promise.resolve('rejected')), { prepend: true })
  ctx.on('user-questions/request', (request, next) => handleAttention('question', request, next, () => Promise.resolve(unattendedAnswer(request?.questions))), { prepend: true })

  ctx.effect(() => {
    let disposed = false
    let restore = () => {}
    void ready.then(() => {
      if (disposed || closing) return
      restore = installShellEnv(ctx, store)
    }).catch(() => {})
    return () => {
      disposed = true
      restore()
    }
  }, 'paseo-hub: shell env')

  const owner = (res, peer) => {
    if (peer === undefined) { res.statusCode = 401; res.end(); return false }
    if (peer.principal.kind !== 'owner') { res.statusCode = 403; res.end(); return false }
    return true
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' })
      try {
        await Promise.all([ready, waitForHostMachineKind(150)])
        const presets = ctx.get('permissionPresets')
        const modes = resolveModes(config, presets?.catalog?.())
        sendJson(res, 200, {
          ...connector.snapshot(),
          api: await api.status(),
          modes: modes.entries.map(entry => ({ id: entry.id, preset: entry.preset, label: entry.option?.name ?? entry.id })),
          defaultModeId: modes.defaultModeId,
          presetsAvailable: presets !== undefined,
          stats: runStats(store.list().map(runView)),
          recent: store.list().slice(0, 5).map(runView),
          activity: journal.list().slice(0, 5),
          config: {
            agentPreset: config.agentPreset || null,
            listWorkspaces: config.listWorkspaces !== false,
            sessionUrlTemplate: config.sessionUrlTemplate || null,
          },
        })
      } catch (error) {
        sendJson(res, 503, { message: `Paseo Hub storage is unavailable: ${error?.message ?? error}` })
      }
    },
  }), `paseo-hub: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: API_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' })
      const raw = await readBody(req, 8 * 1024 * 1024)
      if (raw === null) return sendJson(res, 413, { message: 'Hub API request exceeds the local 8 MiB limit' })
      let args
      try { args = JSON.parse(raw) } catch { return sendJson(res, 400, { message: 'Invalid JSON' }) }
      try {
        await ready
        const result = args?.action === 'configure' ? await api.configure(args)
          : args?.action === 'forget-key' ? await api.forget()
            : await api.run(args)
        sendJson(res, 200, result)
      } catch (error) {
        sendJson(res, error instanceof ApiError ? error.status : 400, apiFailure(error))
      }
    },
  }), `paseo-hub: POST ${API_PATH}`)

  const query = req => new URL(req.url ?? '/', 'http://x').searchParams

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: RUNS_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' })
      try {
        await ready
        const params = query(req)
        const status = params.get('status') || 'all'
        const q = params.get('q')
        const all = store.list().map(runView)
        const filtered = all.filter(run => (status === 'all' || run.status === status)
          && matches(q, run.title, run.sessionId, run.cwd, run.model, run.modeId))
        sendJson(res, 200, { ...paginate(filtered, params.get('page'), params.get('pageSize')), stats: runStats(all) })
      } catch (error) {
        sendJson(res, 503, { message: `Paseo Hub storage is unavailable: ${error?.message ?? error}` })
      }
    },
  }), `paseo-hub: GET ${RUNS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: EVENTS_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' })
      try {
        await ready
        const params = query(req)
        const level = params.get('level') || 'all'
        const group = params.get('group') || 'all'
        const sessionId = params.get('sessionId')
        const q = params.get('q')
        const filtered = journal.list().filter(event => (level === 'all' || (level === 'problems' ? event.level !== 'info' : event.level === level))
          && (group === 'all' || event.kind.startsWith(`${group}.`))
          && (!sessionId || event.sessionId === sessionId)
          && matches(q, event.message, event.kind, event.sessionId))
        sendJson(res, 200, paginate(filtered, params.get('page'), params.get('pageSize')))
      } catch (error) {
        sendJson(res, 503, { message: `Paseo Hub storage is unavailable: ${error?.message ?? error}` })
      }
    },
  }), `paseo-hub: GET ${EVENTS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OP_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' })
      const raw = await readBody(req)
      if (raw === null) return sendJson(res, 413, { message: 'Request body is too large' })
      let op
      try { op = JSON.parse(raw) } catch { return sendJson(res, 400, { message: 'Invalid JSON' }) }
      try {
        await ready
        switch (op?.action) {
          case 'sign-in': await connector.signIn({ origin: op.origin, apiKey: op.apiKey }); return sendJson(res, 200, connector.snapshot())
          case 'cancel-sign-in': connector.cancelSignIn(); return sendJson(res, 200, connector.snapshot())
          case 'reconnect': connector.reconnectNow(); return sendJson(res, 200, connector.snapshot())
          case 'disconnect': {
            const { warning } = await connector.disconnect()
            return sendJson(res, 200, { ...connector.snapshot(), warning })
          }
          case 'cancel-run': return sendJson(res, 200, await runOp(op.sessionId, 'cancel'))
          case 'archive-run': return sendJson(res, 200, await runOp(op.sessionId, 'archive'))
          case 'restore-run': return sendJson(res, 200, await runOp(op.sessionId, 'restore'))
          case 'forget-run': return sendJson(res, 200, await runOp(op.sessionId, 'forget'))
          case 'clear-activity': await journal.clear(); return sendJson(res, 200, { ok: true })
          default: return sendJson(res, 400, { message: `Unknown action: ${op?.action}` })
        }
      } catch (error) {
        sendJson(res, error instanceof HubHttpError || error instanceof Error ? 400 : 500, { message: error?.message ?? String(error) })
      }
    },
  }), `paseo-hub: POST ${OP_PATH}`)

  async function runOp(sessionId, action) {
    const run = typeof sessionId === 'string' ? store.bySession(sessionId) : undefined
    if (run === undefined) throw new Error('Unknown Hub run')
    const archived = ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId) === true
    switch (action) {
      case 'cancel':
        if (ctx.agents.get(sessionId)?.status === 'running') ctx.sessionController.cancel({ sessionId })
        journal.add({ kind: 'op.cancel', level: 'warn', message: 'Run stopped from the page', sessionId })
        break
      case 'archive':
        if (!archived) await ctx.workspaceController.archiveSession({ sessionId, stopActivity: true })
        await store.put({ ...run, archivedAt: new Date().toISOString() })
        journal.add({ kind: 'op.archive', message: 'Run archived from the page', sessionId })
        break
      case 'restore':
        if (archived) await ctx.workspaceController.unarchiveSession({ sessionId })
        await store.put({ ...run, archivedAt: null })
        journal.add({ kind: 'op.restore', message: 'Run restored from the page', sessionId })
        break
      case 'forget':
        if (!archived && run.archivedAt === null) throw new Error('Archive the run before removing it from the list')
        await store.remove(run.key)
        journal.add({ kind: 'op.forget', message: `Run removed from the list (the DSH session stays): ${run.title ?? sessionId}`, sessionId })
        return { ok: true }
    }
    connector?.bridge?.publishUpdate(sessionId)
    const next = store.bySession(sessionId)
    return next === undefined ? { ok: true } : runView(next)
  }
}

function runStats(runs) {
  const counts = Object.fromEntries(RUN_STATUSES.map(status => [status, 0]))
  for (const run of runs) counts[run.status] = (counts[run.status] ?? 0) + 1
  const dayAgo = Date.now() - 86_400_000
  return { total: runs.length, last24h: runs.filter(run => Date.parse(run.createdAt) >= dayAgo).length, ...counts }
}

async function mountHubMcp(agent, run) {
  const { McpClient } = await import('./runtime.js')
  return agent.ctx.plugin(McpClient, McpClient.Config({
    transport: 'streamable-http',
    serverName: HUB_SERVER,
    url: run.hub.url,
    headers: run.hub.headers,
    failOnStartupError: false,
  }))
}
