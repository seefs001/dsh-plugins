import { randomBytes, randomUUID } from 'node:crypto'
import { HubBridge } from './bridge.js'
import {
  describeConnectionChannel,
  enrollDaemon,
  issueEnrollmentToken,
  normalizeHubOrigin,
  openDaemonSocket,
  pollDeviceLogin,
  revokeDaemon,
  startDeviceLogin,
} from './hub.js'
import { getCachedHostMachineKind, resolveHostname } from './machine.js'
import { WebSocket } from './runtime.js'
import { HUB_SERVER, abortableSleep, formatError } from './shared.js'

const PERMISSIONS = ['hub.execute']
const RECONNECT_MIN_MS = 1_000
const RECONNECT_MAX_MS = 60_000
const REPLACED_MIN_MS = 10_000
const STABLE_CONNECTION_MS = 15_000
const HUB_MCP_MOUNT_TIMEOUT_MS = 15_000
const CREDENTIAL_SCOPE = 'paseo-hub'
const CREDENTIAL_ID = 'daemon'

async function mountHubMcp(agent, hubConfig) {
  const { McpClient } = await import('./runtime.js')
  return agent.ctx.plugin(McpClient, McpClient.Config({
    transport: 'streamable-http',
    serverName: HUB_SERVER,
    url: hubConfig.url,
    headers: hubConfig.headers ?? {},
    failOnStartupError: false,
  }))
}

export class Connector {
  constructor(ctx, config, domain, store, journal, options = {}) {
    this.ctx = ctx
    this.config = config
    this.domain = domain
    this.store = store
    this.secrets = options.secrets ?? null
    this.journal = journal
    this.onFacetsChange = typeof options.onFacetsChange === 'function' ? options.onFacetsChange : null
    this.onSessionArchived = typeof options.onSessionArchived === 'function' ? options.onSessionArchived : null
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
    this.stableTimer = null
    this.retryDelay = RECONNECT_MIN_MS
    this.generation = 0
    this.stopped = false
    this.disconnecting = false
    this.pendingAttention = new Map()
    this.recentMessageIds = new Map()
    this.pendingCreates = new Map()
    this.pendingMessages = new Map()
    this.mountPromises = new Map()
    this.mountedSessions = new Set()
    this.fibers = new Map()
  }

  log(level, msg) { this.ctx.logger?.[level]?.(`paseo-hub: ${msg}`) }
  get relationship() { return this.domain.global.get() }
  credentialKey() { return `${CREDENTIAL_SCOPE}/${CREDENTIAL_ID}` }

  async secret() {
    const record = await this.ctx.credentials.readRecord(this.credentialKey())
    return record?.kind === 'grant' && typeof record.payload?.secret === 'string' ? record.payload.secret : undefined
  }

  hasPendingAttention(sessionId) {
    return (this.pendingAttention.get(sessionId)?.size ?? 0) > 0
  }

  latestAttention(sessionId) {
    const entries = this.pendingAttention.get(sessionId)
    return entries ? [...entries.values()].at(-1) : null
  }

  openAttention(sessionId, info) {
    if (this.stopped || typeof sessionId !== 'string' || this.store.bySession(sessionId) === undefined) return
    const reqId = typeof info?.requestId === 'string' && info.requestId ? info.requestId : randomUUID()
    const title = typeof info?.title === 'string' && info.title.trim() ? info.title.trim() : null
    let entries = this.pendingAttention.get(sessionId)
    if (entries === undefined) {
      entries = new Map()
      this.pendingAttention.set(sessionId, entries)
    }
    entries.set(reqId, { kind: info?.kind === 'question' ? 'question' : 'approval', title })
    this.bridge?.onAttentionOpen(sessionId, { ...info, requestId: reqId })
    this.onFacetsChange?.()
  }

  closeAttention(sessionId, info) {
    if (typeof sessionId !== 'string') return
    const reqId = typeof info?.requestId === 'string' ? info.requestId : ''
    const entries = this.pendingAttention.get(sessionId)
    if (entries !== undefined) {
      if (reqId) entries.delete(reqId)
      else entries.clear()
      if (entries.size === 0) this.pendingAttention.delete(sessionId)
    }
    this.bridge?.onAttentionClose(sessionId, info)
    this.onFacetsChange?.()
  }

  clearLiveSessionState(sessionId) {
    if (typeof sessionId !== 'string') return
    this.pendingAttention.delete(sessionId)
    this.mountedSessions.delete(sessionId)
  }

  clearSessionState(sessionId) {
    if (typeof sessionId !== 'string') return
    this.pendingAttention.delete(sessionId)
    this.recentMessageIds.delete(sessionId)
    this.pendingMessages.delete(sessionId)
    this.mountedSessions.delete(sessionId)
  }

  async ensureHubMcp(sessionId, agentOverride = undefined) {
    if (this.stopped || typeof sessionId !== 'string' || !sessionId) return false
    const run = this.store.bySession(sessionId)
    if (run?.hub == null || typeof run.hub.url !== 'string') return true
    const agent = agentOverride ?? this.ctx.agents.get(sessionId)
    if (!agent) return false
    if (this.mountedSessions.has(sessionId) && this.fibers.has(agent)) return true
    const existing = this.mountPromises.get(sessionId)
    if (existing) return existing

    const task = (async () => {
      let timedOut = false
      let timer = null
      try {
        const headers = this.secrets ? await this.secrets.getHubHeaders(sessionId) : {}
        if (this.stopped) return false
        const mountWork = mountHubMcp(agent, { url: run.hub.url, headers }).then(
          async fiber => {
            if (this.stopped || timedOut || this.ctx.agents.get(sessionId) !== agent) {
              await fiber?.dispose?.().catch(() => {})
              return false
            }
            this.fibers.set(agent, fiber)
            this.mountedSessions.add(sessionId)
            agent.ctx?.effect?.(() => () => {
              this.fibers.delete(agent)
              this.mountedSessions.delete(sessionId)
            }, 'paseo-hub: hub mcp owner')
            return true
          },
          error => {
            if (timedOut) return false
            throw error
          },
        )
        const timeoutWork = new Promise((_, reject) => {
          timer = setTimeout(() => {
            timedOut = true
            reject(new Error(`Hub MCP mount timed out after ${HUB_MCP_MOUNT_TIMEOUT_MS}ms`))
          }, HUB_MCP_MOUNT_TIMEOUT_MS)
          timer.unref?.()
        })
        return await Promise.race([mountWork, timeoutWork])
      } catch (error) {
        this.fibers.delete(agent)
        this.mountedSessions.delete(sessionId)
        this.log('warn', `Hub tools unavailable for ${sessionId}: ${formatError(error)}`)
        return false
      } finally {
        if (timer) clearTimeout(timer)
        if (this.mountPromises.get(sessionId) === task) this.mountPromises.delete(sessionId)
      }
    })()

    this.mountPromises.set(sessionId, task)
    return task
  }

  async start() {
    if (this.relationship === null || this.stopped || this.disconnecting) return
    this.connect()
  }

  async stop() {
    this.stopped = true
    this.generation += 1
    clearTimeout(this.retryTimer)
    clearTimeout(this.stableTimer)
    this.retryTimer = null
    this.stableTimer = null
    this.loginAbort?.abort()
    this.socket?.close()
    this.bridge?.close()
    this.socket = null
    this.bridge = null
    await this.enrolling
    await Promise.allSettled(Array.from(this.fibers.values(), fiber => fiber?.dispose?.()))
    this.fibers.clear()
    this.mountedSessions.clear()
    this.mountPromises.clear()
    this.pendingAttention.clear()
    this.recentMessageIds.clear()
    this.pendingCreates.clear()
    this.pendingMessages.clear()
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
    if (this.stopped || this.disconnecting || this.state === 'signing_in' || this.enrolling) throw new Error('Sign-in is unavailable or already in progress')
    const origin = normalizeHubOrigin(rawOrigin)
    this.lastError = null
    this.state = 'signing_in'
    if (typeof apiKey === 'string' && apiKey.trim()) {
      this.login = { origin, method: 'api-key' }
      this.journal.add({ kind: 'connection.sign-in', message: `Signing in to ${origin} with an API key` })
      await this.enroll(origin, apiKey.trim(), { rethrow: true })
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
    if (abort.signal.aborted || this.stopped) return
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
      while (!signal.aborted && !this.stopped) {
        await abortableSleep(interval * 1000, signal)
        if (signal.aborted || this.stopped) return
        if (Date.now() > deadline) throw new Error('The sign-in request expired; start again')
        const poll = await pollDeviceLogin(origin, started.deviceCode, signal)
        if (signal.aborted || this.stopped) return
        if (poll.status === 'pending') continue
        if (poll.status === 'slow_down') { interval = Math.max(interval + 5, poll.interval ?? interval); continue }
        if (poll.status === 'authorized') return await this.enroll(origin, poll.credential)
        if (poll.status === 'denied') throw new Error('The sign-in was denied in Hub')
        throw new Error(poll.status === 'expired' ? 'The sign-in request expired; start again' : `Sign-in ended: ${poll.status}`)
      }
    } catch (error) {
      if (signal.aborted || this.stopped) return
      this.failSignIn(error)
    }
  }

  failSignIn(error) {
    this.lastError = formatError(error)
    this.log('warn', `sign-in failed: ${this.lastError}`)
    this.journal.add({ kind: 'connection.sign-in', level: 'error', message: `Sign-in failed: ${this.lastError}` })
    this.login = null
    this.loginAbort = null
    this.state = 'not_connected'
  }

  enroll(origin, credential, { rethrow = false } = {}) {
    this.login = { origin, method: 'enrolling' }
    const promise = this.finishEnrollment(origin, credential, { rethrow })
    this.enrolling = promise.catch(() => {}).finally(() => { this.enrolling = null })
    return promise
  }

  async finishEnrollment(origin, credential, { rethrow = false } = {}) {
    let enrolledDaemonId = null
    let enrolledSecret = null
    try {
      const token = await issueEnrollmentToken(origin, credential)
      if (this.stopped) return
      const secret = randomBytes(32).toString('base64url')
      const daemonId = randomUUID()
      const idempotencyKey = randomUUID()
      await this.ctx.credentials.modifyRecord(this.credentialKey(), async () => ({ kind: 'grant', payload: { secret, daemonId } }))
      if (this.stopped) {
        await this.ctx.credentials.deleteRecord(this.credentialKey()).catch(() => {})
        return
      }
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
      enrolledDaemonId = enrollment.daemonId
      enrolledSecret = secret
      if (this.stopped) {
        await revokeDaemon(origin, enrolledDaemonId, enrolledSecret).catch(() => {})
        await this.ctx.credentials.deleteRecord(this.credentialKey()).catch(() => {})
        return
      }
      if (!PERMISSIONS.every(permission => enrollment.permissions?.includes(permission))) {
        await revokeDaemon(origin, enrolledDaemonId, enrolledSecret).catch(() => {})
        enrolledDaemonId = null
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
      enrolledDaemonId = null
      if (this.stopped) return
      this.login = null
      this.loginAbort = null
      this.log('info', `enrolled with ${origin} as ${enrollment.slug ?? enrollment.daemonId}`)
      this.journal.add({ kind: 'connection.enrolled', message: `Enrolled with ${origin} as ${enrollment.slug ?? enrollment.daemonId}` })
      this.connect()
    } catch (error) {
      if (enrolledDaemonId !== null && enrolledSecret !== null) {
        await revokeDaemon(origin, enrolledDaemonId, enrolledSecret).catch(() => {})
      }
      await this.ctx.credentials.deleteRecord(this.credentialKey()).catch(() => {})
      this.failSignIn(error)
      if (rethrow) throw error
    }
  }

  async connect() {
    if (this.stopped || this.disconnecting) return
    const generation = ++this.generation
    this.socket?.close()
    this.dropBridge()
    const rel = this.relationship
    try {
      const secret = rel === null ? undefined : await this.secret()
      if (generation !== this.generation || this.stopped || this.disconnecting) return
      if (rel === null || this.relationship === null) { this.state = 'not_connected'; return }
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
        if (generation !== this.generation || this.stopped || this.disconnecting || this.relationship === null) {
          try { socket.close() } catch {}
          if (generation === this.generation) {
            this.dropBridge()
            if (this.relationship === null) this.state = 'not_connected'
          }
          return
        }
        const openState = socket.OPEN ?? WebSocket.OPEN ?? 1
        const safeSend = frame => {
          if (socket.readyState !== openState) return
          let serialized
          try { serialized = JSON.stringify(frame) } catch (error) {
            this.log('warn', `failed to serialize frame: ${formatError(error)}`)
            return
          }
          try {
            socket.send(serialized, error => {
              if (error) this.log('warn', `socket send failed: ${formatError(error)}`)
            })
          } catch (error) {
            this.log('warn', `socket send threw: ${formatError(error)}`)
          }
        }
        const bridge = new HubBridge(this.ctx, {
          send: safeSend,
          store: this.store,
          secrets: this.secrets,
          config: this.config,
          permissions: rel.permissions,
          daemonId: rel.daemonId,
          hostname: resolveHostname(),
          log: (level, msg) => this.log(level, msg),
          journal: this.journal,
          pendingAttention: this.pendingAttention,
          recentMessageIds: this.recentMessageIds,
          pendingCreates: this.pendingCreates,
          pendingMessages: this.pendingMessages,
          ensureHubMcp: (sessionId, agent) => this.ensureHubMcp(sessionId, agent),
          onFacetsChange: () => this.onFacetsChange?.(),
          onSessionArchived: sessionId => this.onSessionArchived?.(sessionId),
          onServerInfoSent: () => {
            if (generation !== this.generation || this.stopped || this.disconnecting || this.bridge !== bridge) return
            clearTimeout(this.stableTimer)
            this.stableTimer = setTimeout(() => {
              if (generation === this.generation && !this.stopped && !this.disconnecting && this.state === 'connected') {
                this.retryDelay = RECONNECT_MIN_MS
              }
            }, STABLE_CONNECTION_MS)
            this.stableTimer.unref?.()
          },
        })
        this.bridge = bridge
        socket.on('message', data => {
          let frame
          try { frame = JSON.parse(String(data)) } catch {
            try { socket.close(4400, 'invalid frame') } catch {}
            return
          }
          void bridge.receive(frame)
        })
        const resumed = this.state === 'reconnecting'
        this.state = 'connected'
        this.connectedAt = new Date().toISOString()
        this.journal.add({ kind: 'connection.connected', message: resumed ? `Reconnected to ${rel.hubOrigin}` : `Connected to ${rel.hubOrigin}` })
        this.lastError = null
        this.log('info', `connected to ${rel.hubOrigin}`)
      },
      heartbeat: ({ latencyMs, lastPongAt }) => {
        if (generation !== this.generation || this.stopped || this.disconnecting) return
        this.latencyMs = latencyMs
        this.lastPongAt = lastPongAt
      },
      rejected: status => {
        if (generation !== this.generation || this.stopped || this.disconnecting || this.relationship === null) return
        this.dropBridge()
        this.state = 'revoked'
        this.lastError = `Hub refused this daemon's credential (HTTP ${status}); it was revoked in Hub. Disconnect and sign in again.`
        this.log('warn', this.lastError)
        this.journal.add({ kind: 'connection.revoked', level: 'error', message: this.lastError })
      },
      closed: (code, reason) => {
        if (generation !== this.generation || this.stopped || this.disconnecting || this.relationship === null) return
        this.dropBridge()
        if (code === 4403) {
          this.state = 'revoked'
          this.lastError = `Hub closed the connection: ${reason || 'revoked'}`
          this.journal.add({ kind: 'connection.revoked', level: 'error', message: this.lastError })
          return
        }
        if (code === 4001) {
          const detail = reason ? ` (${reason})` : ''
          this.journal.add({
            kind: 'connection.replaced',
            level: 'warn',
            message: `Hub replaced this daemon connection (code 4001${detail}); waiting at least 10s before reconnecting`,
          })
          this.scheduleReconnect(`replaced (4001${reason ? ` ${reason}` : ''})`, { minDelayMs: REPLACED_MIN_MS, skipLostJournal: true })
          return
        }
        this.scheduleReconnect(`closed (${code}${reason ? ` ${reason}` : ''})`)
      },
      failed: error => {
        if (generation !== this.generation || this.stopped || this.disconnecting || this.relationship === null) return
        this.dropBridge()
        this.scheduleReconnect(formatError(error))
      },
    })
    } catch (error) {
      if (generation !== this.generation || this.stopped || this.disconnecting || this.relationship === null) return
      this.dropBridge()
      const detail = formatError(error)
      this.log('warn', `daemon connect failed: ${detail}`)
      this.scheduleReconnect(detail)
    }
  }

  dropBridge() {
    clearTimeout(this.stableTimer)
    this.stableTimer = null
    this.bridge?.close()
    this.bridge = null
    this.socket = null
    this.latencyMs = null
    this.lastPongAt = null
  }

  scheduleReconnect(reason, { minDelayMs = 0, skipLostJournal = false } = {}) {
    if (this.stopped || this.disconnecting || this.relationship === null) return
    const baseDelay = Math.max(this.retryDelay, minDelayMs)
    const jittered = Math.round(baseDelay * (0.75 + Math.random() * 0.5))
    const delayMs = Math.max(minDelayMs, jittered)
    if (!skipLostJournal && this.state !== 'reconnecting') {
      this.journal.add({ kind: 'connection.lost', level: 'warn', message: `Hub connection ${reason}; retrying with backoff` })
    }
    this.state = 'reconnecting'
    this.lastError = `Hub connection ${reason}; retrying in ${Math.max(1, Math.round(delayMs / 1000))}s`
    clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(() => { void this.connect() }, delayMs)
    this.retryTimer.unref?.()
    this.retryDelay = Math.min(baseDelay * 2, RECONNECT_MAX_MS)
  }

  reconnectNow() {
    if (this.stopped || this.disconnecting) throw new Error('Reconnect is unavailable while disconnecting')
    if (this.relationship === null) throw new Error('This Host is not enrolled')
    clearTimeout(this.retryTimer)
    this.retryTimer = null
    this.generation += 1
    this.socket?.close()
    this.dropBridge()
    this.retryDelay = RECONNECT_MIN_MS
    this.journal.add({ kind: 'connection.reconnect', message: 'Reconnect requested from the page' })
    void this.connect()
  }

  async disconnect() {
    if (this.disconnecting) throw new Error('Disconnect is already in progress')
    this.disconnecting = true
    try {
      const rel = this.relationship
      this.cancelSignIn()
      this.generation += 1
      clearTimeout(this.retryTimer)
      this.retryTimer = null
      this.socket?.close()
      this.dropBridge()
      let warning = null
      if (rel !== null) {
        const secret = await this.secret()
        if (secret !== undefined) {
          try { await revokeDaemon(rel.hubOrigin, rel.daemonId, secret) } catch (error) {
            warning = `Removed locally, but Hub revocation failed: ${formatError(error)}. Revoke ${rel.slug ?? rel.daemonId} on Hub's Daemons page.`
          }
        }
      }
      await this.ctx.credentials.deleteRecord(this.credentialKey()).catch(() => {})
      await this.domain.global.set(null)
      this.generation += 1
      clearTimeout(this.retryTimer)
      this.retryTimer = null
      this.socket?.close()
      this.dropBridge()
      this.state = 'not_connected'
      this.connectedAt = null
      this.lastError = warning
      if (rel !== null) this.journal.add({ kind: 'connection.disconnected', level: warning ? 'warn' : 'info', message: warning ?? `Disconnected from ${rel.hubOrigin}; Hub revoked this daemon` })
      return { warning }
    } finally {
      this.disconnecting = false
    }
  }
}
