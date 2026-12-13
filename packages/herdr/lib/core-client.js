import { spawn } from 'node:child_process'
import { EventEmitter } from 'node:events'
import net from 'node:net'
import os from 'node:os'
import { StringDecoder } from 'node:string_decoder'
import { resolveHcBinary, resolveHerdrPaths } from './socket-path.js'
import {
  WIRE_KIND,
  createFrameDecoder,
  decodeResize,
  decodeSizeControl,
  encodeCredit,
  encodeFacts,
  encodeFocus,
  encodeFrame,
  encodeResize,
} from './wire.js'

const RECONNECT_DELAYS_MS = [500, 1000, 2000, 5000]
const DEFAULT_RPC_TIMEOUT_MS = 15000
const START_SERVER_TIMEOUT_MS = 15000
const EVENT_CREDIT_THRESHOLD = 8192
const MAX_EARLY_FRAMES_PER_CHANNEL = 1024
const HANDSHAKE_FEATURES = ['size_control', 'automatic_input', 'resize_notifications']
const DEFAULT_DOCS = ['dsh-herdr', 'herdr-app']

function normalizeStatus(raw) {
  if (!raw) return null
  if (typeof raw === 'string') return { state: raw, word: raw }
  const state = raw.state ?? raw.word ?? null
  return {
    ...raw,
    state,
    word: raw.word ?? state,
  }
}

function normalizeForeground(raw) {
  if (!raw || typeof raw !== 'object') return null
  const name = raw.name ?? raw.command ?? ''
  return {
    ...raw,
    name,
    command: raw.command ?? name,
  }
}

export function normalizeTerminalRecord(raw, fallbackAddress = '') {
  if (!raw || typeof raw !== 'object') return null
  const address = String(raw.address ?? raw.addr ?? raw.id ?? fallbackAddress ?? '').trim()
  if (!address) return null
  const slash = address.indexOf('/')
  const machine = raw.machine ?? (slash > 0 ? address.slice(0, slash) : '')
  const command = raw.command ?? (Array.isArray(raw.argv) && raw.argv.length > 0 ? raw.argv.join(' ') : '')
  return {
    ...raw,
    address,
    addr: address,
    id: address,
    machine,
    command,
    status: normalizeStatus(raw.status),
    foreground: normalizeForeground(raw.foreground),
  }
}

function buildRpcError(errObj) {
  const message = errObj?.message || 'Herdr RPC error'
  const err = new Error(message)
  err.code = typeof errObj?.code === 'number' ? errObj.code : -32000
  err.kind = errObj?.data?.kind ?? null
  err.hint = errObj?.data?.hint ?? null
  err.data = errObj?.data ?? null
  return err
}

function clampDim(value, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 1) return fallback
  if (n > 0xffff) return 0xffff
  return Math.floor(n)
}

function isIgnorableDocError(err) {
  return err?.kind === 'not_found' || err?.kind === 'needs_update' || err?.code === -32601
}

export class HerdrCoreClient extends EventEmitter {
  #config
  #rpcTimeoutMs
  #docNames
  #socketPath
  #status = 'disconnected'
  #core = null
  #version = null
  #features = []
  #seq = 0
  #terminals = new Map()
  #machines = []
  #templates = []
  #layoutDoc = { version: 0, value: null }
  #herdrAppDoc = { version: 0, value: null }
  #error = null

  #socket = null
  #phase = 'idle'
  #handshakeBuffer = Buffer.alloc(0)
  #handshakeTimer = null
  #decoder = null
  #connToken = 0
  #nextRpcId = 2
  #pendingRpc = new Map()
  #eventChannels = new Map()
  #attachChannels = new Map()
  #earlyChannelFrames = new Map()
  #pendingChannelAllocs = 0
  #reconnectAttempt = 0
  #reconnectTimer = null
  #refreshTimers = new Map()
  #bootstrapRefreshes = new Map()
  #startPromise = null
  #startChild = null
  #startTimer = null
  #startAbort = null
  #removedDuringBootstrap = null

  constructor(config = {}) {
    super()
    this.#config = config || {}
    this.#rpcTimeoutMs = Number(config?.rpcTimeoutMs) > 0 ? Number(config.rpcTimeoutMs) : DEFAULT_RPC_TIMEOUT_MS
    this.#docNames = Array.isArray(config?.docs) && config.docs.length > 0 ? [...config.docs] : [...DEFAULT_DOCS]
    this.#socketPath = resolveHerdrPaths(this.#config).socketPath
  }

  get status() {
    return this.#status
  }

  get socketPath() {
    return this.#socketPath
  }

  get features() {
    return [...this.#features]
  }

  getSnapshot() {
    return {
      status: this.#status,
      socketPath: this.#socketPath,
      homeDir: os.homedir(),
      core: this.#core ? { ...this.#core } : null,
      version: this.#version,
      features: [...this.#features],
      seq: this.#seq,
      terminals: Array.from(this.#terminals.values()),
      machines: [...this.#machines],
      templates: [...this.#templates],
      layoutDoc: { ...this.#layoutDoc },
      herdrAppDoc: { ...this.#herdrAppDoc },
      error: this.#error,
    }
  }

  start() {
    if (this.#status === 'disposed') return
    if (this.#socket || this.#status === 'connecting' || this.#status === 'handshaking' || this.#status === 'bootstrapping' || this.#status === 'ready') return
    this.#clearReconnectTimer()
    this.#connect()
  }

  async reconnectNow() {
    if (this.#status === 'disposed') {
      throw new Error('HerdrCoreClient is disposed')
    }
    this.#clearReconnectTimer()
    this.#reconnectAttempt = 0
    this.#teardownSocket('reconnecting', false)
    if (this.#status === 'disposed') {
      throw new Error('HerdrCoreClient is disposed')
    }
    this.#connect()
    return { status: this.#status, socketPath: this.#socketPath }
  }

  async startServer() {
    if (this.#status === 'disposed') {
      throw new Error('HerdrCoreClient is disposed')
    }
    if (this.#startPromise) return this.#startPromise

    const run = this.#spawnStartServer()
    this.#startPromise = run
    try {
      return await run
    } finally {
      if (this.#startPromise === run) this.#startPromise = null
    }
  }

  async #spawnStartServer() {
    if (this.#status === 'disposed') {
      throw new Error('HerdrCoreClient is disposed')
    }
    const bin = resolveHcBinary(this.#config)
    const args = ['server', 'start']
    const env = { ...process.env }
    if (this.#config?.socketPath) env.HC_SOCKET = this.#socketPath
    if (this.#config?.session) env.HC_SESSION = String(this.#config.session)
    const child = spawn(bin, args, {
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    this.#startChild = child

    let stderr = ''
    child.stderr?.on('data', chunk => {
      if (stderr.length < 4096) stderr += chunk.toString('utf8')
    })

    await new Promise((resolve, reject) => {
      let settled = false
      let timer = null
      const cleanup = () => {
        if (timer) {
          clearTimeout(timer)
          if (this.#startTimer === timer) this.#startTimer = null
          timer = null
        }
        if (this.#startChild === child) {
          this.#startChild = null
        }
        if (this.#startAbort === abort) {
          this.#startAbort = null
        }
        try { child.stdout?.destroy() } catch {}
        try { child.stderr?.destroy() } catch {}
        try { child.unref?.() } catch {}
      }
      const finish = (err = null) => {
        if (settled) return
        settled = true
        cleanup()
        if (err) reject(err)
        else resolve()
      }
      const abort = err => {
        try { child.kill('SIGTERM') } catch {}
        finish(err)
      }
      this.#startAbort = abort

      timer = setTimeout(() => {
        abort(new Error(`Timed out waiting for ${bin} server start`))
      }, START_SERVER_TIMEOUT_MS)
      timer.unref?.()
      this.#startTimer = timer

      child.once('error', err => {
        finish(new Error(`Failed to execute ${bin} server start: ${err.message}`))
      })
      child.once('exit', (code, signal) => {
        if (this.#status === 'disposed') {
          finish(new Error('HerdrCoreClient is disposed'))
          return
        }
        if (code === 0) {
          finish()
          return
        }
        const detail = stderr.trim() || (signal ? `signal ${signal}` : `exit code ${code}`)
        finish(new Error(`${bin} server start failed: ${detail}`))
      })
    })

    if (this.#status === 'disposed') {
      throw new Error('HerdrCoreClient is disposed')
    }
    await this.reconnectNow()
    await this.#waitForReady(4000)
    if (this.#status === 'disposed') {
      throw new Error('HerdrCoreClient is disposed')
    }

    return {
      started: true,
      socketPath: this.#socketPath,
      status: this.#status,
    }
  }

  #waitForReady(timeoutMs) {
    if (this.#status === 'ready' || this.#status === 'disposed') return Promise.resolve()
    return new Promise(resolve => {
      let done = false
      const finish = () => {
        if (done) return
        done = true
        clearTimeout(timer)
        this.off('state', onState)
        resolve()
      }
      const onState = snap => {
        if (snap.status === 'ready' || snap.status === 'disposed') {
          finish()
        }
      }
      const timer = setTimeout(finish, timeoutMs)
      timer.unref?.()
      this.on('state', onState)
    })
  }

  dispose() {
    if (this.#status === 'disposed') return
    this.#status = 'disposed'
    this.#clearReconnectTimer()
    this.#clearRefreshTimers()
    this.#stopStartServer()
    this.#teardownSocket('disposed', false)
    this.#emitState()
  }

  #stopStartServer() {
    if (this.#startTimer) {
      clearTimeout(this.#startTimer)
      this.#startTimer = null
    }
    const child = this.#startChild
    this.#startChild = null
    const abort = this.#startAbort
    this.#startAbort = null
    if (abort) {
      abort(new Error('HerdrCoreClient is disposed'))
      return
    }
    if (child) {
      try { child.kill('SIGTERM') } catch {}
    }
  }

  #isLiveFramedConnection(token) {
    return token === this.#connToken && Boolean(this.#socket) && this.#phase === 'framed' && this.#status !== 'disposed'
  }

  rpc(method, params = {}, options = {}) {
    if (this.#status === 'disposed') {
      return Promise.reject(buildRpcError({ code: -32000, message: 'Herdr client is disposed', data: { kind: 'disposed' } }))
    }
    if (!this.#socket || this.#phase !== 'framed' || this.#socket.destroyed || this.#socket.writableEnded) {
      return Promise.reject(buildRpcError({ code: -32000, message: 'Herdr core is not connected', data: { kind: 'disconnected' } }))
    }

    const id = this.#nextRpcId++
    const timeoutMs = Number(options?.timeoutMs) > 0 ? Number(options.timeoutMs) : this.#rpcTimeoutMs
    const payload = JSON.stringify({ jsonrpc: '2.0', id, method, params })

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pendingRpc.delete(id)
        reject(buildRpcError({ code: -32000, message: `Herdr RPC timed out: ${method}`, data: { kind: 'timeout' } }))
      }, timeoutMs)
      timer.unref?.()

      this.#pendingRpc.set(id, { resolve, reject, timer, method })
      try {
        this.#writeFrame(0, WIRE_KIND.DATA, payload)
      } catch (err) {
        clearTimeout(timer)
        this.#pendingRpc.delete(id)
        reject(err)
      }
    })
  }

  async attachStream(params, handlers = {}) {
    if (this.#status !== 'ready') {
      throw buildRpcError({ code: -32000, message: 'Herdr core is not ready', data: { kind: 'disconnected' } })
    }
    if (!params?.terminal || typeof params.terminal !== 'string') {
      throw buildRpcError({ code: -32602, message: 'terminal is required for attach', data: { kind: 'invalid_params' } })
    }

    const supportsSizeControl = this.#features.includes('size_control')
    const supportsResizeNotifications = this.#features.includes('resize_notifications')
    const supportsAutomaticInput = this.#features.includes('automatic_input')

    const cols = clampDim(params.cols, 80)
    const rows = clampDim(params.rows, 24)
    const attachParams = {
      terminal: params.terminal,
      cols,
      rows,
    }
    if (typeof params.history === 'number' && Number.isFinite(params.history) && params.history >= 0) {
      attachParams.history = Math.floor(params.history)
    }
    if (params.display && typeof params.display === 'object') {
      attachParams.display = params.display
    }
    if (typeof params.resumed === 'boolean') {
      attachParams.resumed = params.resumed
    }
    if (typeof params.observe === 'boolean') {
      attachParams.observe = params.observe
    }
    if (supportsResizeNotifications) {
      attachParams.resize_notifications = params.resize_notifications ?? true
    }
    if (supportsSizeControl) {
      attachParams.size_control = params.size_control ?? true
    }

    const connToken = this.#connToken
    this.#pendingChannelAllocs += 1
    let result
    try {
      result = await this.rpc('terminal.attach', attachParams)
    } finally {
      if (connToken === this.#connToken) {
        this.#pendingChannelAllocs = Math.max(0, this.#pendingChannelAllocs - 1)
        if (this.#pendingChannelAllocs === 0 && !result) {
          this.#earlyChannelFrames.clear()
        }
      }
    }

    if (!this.#isLiveFramedConnection(connToken) || this.#status !== 'ready') {
      throw buildRpcError({ code: -32000, message: 'Connection changed during attach', data: { kind: 'disconnected' } })
    }

    const channel = result.channel
    const automaticInput = typeof result.automatic_input === 'boolean'
      ? result.automatic_input
      : supportsAutomaticInput
    const sizeControl = typeof result.size_control === 'boolean'
      ? result.size_control
      : supportsSizeControl
    const resolvedCols = clampDim(result.cols ?? result.terminal?.cols, cols)
    const resolvedRows = clampDim(result.rows ?? result.terminal?.rows, rows)
    const normalizedTerminal = result.terminal ? normalizeTerminalRecord(result.terminal, params.terminal) : null

    let closed = false
    const closeLocally = (reason, notifyCore) => {
      if (closed) return
      closed = true
      if (this.#attachChannels.get(channel) === entry) {
        this.#attachChannels.delete(channel)
      }
      if (notifyCore && connToken === this.#connToken) {
        this.#tryWriteFrame(channel, WIRE_KIND.CLOSE, Buffer.alloc(0))
      }
      if (!notifyCore) {
        handlers.onClose?.(reason)
      }
    }

    const entry = {
      channel,
      handlers,
      isClosed: () => closed,
      closeRemote: reason => closeLocally(reason, false),
    }

    const handle = {
      channel,
      terminal: normalizedTerminal,
      sizeControl,
      automaticInput,
      resizeNotifications: Boolean(result.resize_notifications),
      cols: resolvedCols,
      rows: resolvedRows,
      sendData: buf => {
        if (closed || connToken !== this.#connToken) return
        this.#tryWriteFrame(channel, WIRE_KIND.DATA, buf)
      },
      sendAutomaticInput: buf => {
        if (closed || connToken !== this.#connToken) return
        const kind = automaticInput ? WIRE_KIND.AUTOMATIC_INPUT : WIRE_KIND.DATA
        this.#tryWriteFrame(channel, kind, buf)
      },
      sendCredit: bytes => {
        if (closed || connToken !== this.#connToken) return
        const n = Math.floor(Number(bytes))
        if (n > 0) this.#tryWriteFrame(channel, WIRE_KIND.CREDIT, encodeCredit(n))
      },
      sendResize: (nextCols, nextRows) => {
        if (closed || connToken !== this.#connToken) return
        this.#tryWriteFrame(channel, WIRE_KIND.RESIZE, encodeResize(clampDim(nextCols, 1), clampDim(nextRows, 1)))
      },
      sendFocus: focused => {
        if (closed || connToken !== this.#connToken) return
        this.#tryWriteFrame(channel, WIRE_KIND.FOCUS, encodeFocus(Boolean(focused)))
      },
      sendFacts: display => {
        if (closed || connToken !== this.#connToken) return
        this.#tryWriteFrame(channel, WIRE_KIND.FACTS, encodeFacts(display))
      },
      detach: () => closeLocally('detached', true),
    }

    this.#attachChannels.set(channel, entry)
    handlers.onAttach?.(handle)

    const earlyFrames = this.#earlyChannelFrames.get(channel)
    if (earlyFrames) {
      this.#earlyChannelFrames.delete(channel)
      for (const frame of earlyFrames) {
        if (closed || connToken !== this.#connToken) break
        this.#dispatchAttachFrame(entry, frame)
      }
    }
    if (connToken === this.#connToken && this.#pendingChannelAllocs === 0) {
      this.#earlyChannelFrames.clear()
    }

    return handle
  }

  refreshMachines() {
    this.#scheduleRefresh('machines', token => this.#fetchMachines(token))
  }

  refreshTemplates() {
    this.#scheduleRefresh('templates', token => this.#fetchTemplates(token))
  }

  refreshDoc(name) {
    if (name === 'dsh-herdr' || name === 'herdr-app') {
      this.#scheduleRefresh(`doc:${name}`, token => this.#fetchDoc(name, token))
    }
  }

  #connect() {
    if (this.#status === 'disposed' || this.#socket) return
    this.#socketPath = resolveHerdrPaths(this.#config).socketPath
    this.#connToken += 1
    const token = this.#connToken
    this.#phase = 'connecting'
    this.#handshakeBuffer = Buffer.alloc(0)
    this.#pendingChannelAllocs = 0
    this.#earlyChannelFrames.clear()
    this.#eventChannels.clear()
    this.#removedDuringBootstrap = null
    this.#setStatus('connecting', null)
    if (token !== this.#connToken || this.#status === 'disposed') return

    const socket = net.createConnection(this.#socketPath)
    this.#socket = socket

    socket.on('connect', () => {
      if (token !== this.#connToken || this.#status === 'disposed') return
      this.#phase = 'handshaking'
      this.#setStatus('handshaking', null)
      if (token !== this.#connToken || this.#status === 'disposed' || this.#socket !== socket) return
      this.#handshakeTimer = setTimeout(() => {
        if (token !== this.#connToken) return
        this.#handleSocketFailure(new Error('Herdr handshake timed out'), token)
      }, this.#rpcTimeoutMs)
      this.#handshakeTimer.unref?.()

      const hello = JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'hello',
        params: {
          framed: true,
          features: HANDSHAKE_FEATURES,
        },
      })
      socket.write(`${hello}\n`)
    })

    socket.on('data', chunk => {
      if (token !== this.#connToken || this.#status === 'disposed') return
      if (this.#phase === 'handshaking') {
        this.#onHandshakeData(chunk, token)
        return
      }
      if (this.#phase === 'framed') {
        this.#decoder?.push(chunk)
      }
    })

    socket.on('error', err => {
      if (token !== this.#connToken) return
      this.#handleSocketFailure(err, token)
    })

    socket.on('close', () => {
      if (token !== this.#connToken) return
      this.#handleSocketClose(token)
    })
  }

  #onHandshakeData(chunk, token) {
    this.#handshakeBuffer = this.#handshakeBuffer.length === 0
      ? chunk
      : Buffer.concat([this.#handshakeBuffer, chunk])

    const nlIndex = this.#handshakeBuffer.indexOf(0x0a)
    if (nlIndex === -1) {
      if (this.#handshakeBuffer.length > 1024 * 1024) {
        this.#handleSocketFailure(new Error('Herdr handshake line exceeded limit'), token)
      }
      return
    }

    if (this.#handshakeTimer) {
      clearTimeout(this.#handshakeTimer)
      this.#handshakeTimer = null
    }

    const line = this.#handshakeBuffer.subarray(0, nlIndex).toString('utf8').trim()
    const remainder = this.#handshakeBuffer.subarray(nlIndex + 1)
    this.#handshakeBuffer = Buffer.alloc(0)

    let reply
    try {
      reply = JSON.parse(line)
    } catch (err) {
      this.#handleSocketFailure(new Error(`Invalid hello reply JSON: ${err.message}`), token)
      return
    }

    if (reply.error) {
      this.#handleSocketFailure(buildRpcError(reply.error), token)
      return
    }

    const result = reply.result ?? {}
    this.#core = result.core ?? null
    this.#version = result.version ?? null
    this.#features = Array.isArray(result.features) ? result.features.map(String) : []
    this.#phase = 'framed'
    this.#decoder = createFrameDecoder(
      frame => this.#handleFrame(frame, token),
      err => this.#handleSocketFailure(err, token),
    )

    if (remainder.length > 0) {
      this.#decoder.push(remainder)
    }

    if (!this.#isLiveFramedConnection(token)) return

    void this.#bootstrapAfterHello(token)
  }

  async #bootstrapAfterHello(token) {
    if (!this.#isLiveFramedConnection(token)) return
    this.#removedDuringBootstrap = new Set()
    this.#setStatus('bootstrapping', null)
    if (!this.#isLiveFramedConnection(token)) return
    try {
      await this.#subscribeChannel({}, token, termSub => {
        this.#terminals.clear()
        if (typeof termSub?.seq === 'number') {
          this.#seq = termSub.seq
        }
        if (Array.isArray(termSub?.terminals)) {
          for (const raw of termSub.terminals) {
            const norm = normalizeTerminalRecord(raw)
            if (norm && !this.#removedDuringBootstrap?.has(norm.address)) {
              this.#terminals.set(norm.address, norm)
            }
          }
        }
      })
      if (!this.#isLiveFramedConnection(token)) return

      if (this.#docNames.length > 0) {
        try {
          await this.#subscribeChannel({ docs: this.#docNames }, token)
        } catch {}
      }
      if (!this.#isLiveFramedConnection(token)) return

      await this.#fetchAllSecondary(token)
      if (!this.#isLiveFramedConnection(token)) return

      this.#removedDuringBootstrap = null
      this.#reconnectAttempt = 0
      this.#setStatus('ready', null)
      if (!this.#isLiveFramedConnection(token)) return
      for (const [key, fn] of this.#bootstrapRefreshes) this.#scheduleRefresh(key, fn)
      this.#bootstrapRefreshes.clear()
    } catch (err) {
      if (token === this.#connToken) {
        this.#removedDuringBootstrap = null
      }
      if (!this.#isLiveFramedConnection(token)) return
      this.#handleSocketFailure(err, token)
    }
  }

  async #subscribeChannel(params, token = this.#connToken, onSubscribed = null) {
    if (!this.#isLiveFramedConnection(token)) return null
    this.#pendingChannelAllocs += 1
    let res
    try {
      res = await this.rpc('events.subscribe', params)
    } finally {
      if (token === this.#connToken) {
        this.#pendingChannelAllocs = Math.max(0, this.#pendingChannelAllocs - 1)
        if (this.#pendingChannelAllocs === 0 && !res) {
          this.#earlyChannelFrames.clear()
        }
      }
    }
    if (!this.#isLiveFramedConnection(token)) return null

    onSubscribed?.(res)
    if (!this.#isLiveFramedConnection(token)) return null

    if (typeof res?.channel === 'number') {
      const entry = {
        channel: res.channel,
        decoder: new StringDecoder('utf8'),
        lineBuf: '',
        uncredited: 0,
      }
      this.#eventChannels.set(res.channel, entry)
      const earlyFrames = this.#earlyChannelFrames.get(res.channel)
      if (earlyFrames) {
        this.#earlyChannelFrames.delete(res.channel)
        for (const frame of earlyFrames) {
          if (!this.#isLiveFramedConnection(token)) break
          this.#dispatchEventChannelFrame(entry, frame)
        }
      }
    }
    if (token === this.#connToken && this.#pendingChannelAllocs === 0) {
      this.#earlyChannelFrames.clear()
    }
    return res
  }

  async #fetchAllSecondary(token) {
    const [listRes, tplRes, machRes, layoutRes, appRes] = await Promise.allSettled([
      this.rpc('terminal.list', { all: true }),
      this.rpc('templates.list', {}),
      this.rpc('machine.list', {}),
      this.rpc('doc.get', { name: 'dsh-herdr' }),
      this.rpc('doc.get', { name: 'herdr-app' }),
    ])
    if (!this.#isLiveFramedConnection(token)) return

    if (listRes.status === 'fulfilled' && Array.isArray(listRes.value?.terminals)) {
      for (const raw of listRes.value.terminals) {
        const norm = normalizeTerminalRecord(raw)
        if (!norm || this.#removedDuringBootstrap?.has(norm.address)) continue
        const existing = this.#terminals.get(norm.address)
        if (!existing) {
          this.#terminals.set(norm.address, norm)
        } else {
          this.#terminals.set(norm.address, {
            ...norm,
            ...existing,
            foreground: existing.foreground ?? norm.foreground,
            status: existing.status ?? norm.status,
            title: existing.title || norm.title || '',
          })
        }
      }
    }
    if (tplRes.status === 'fulfilled') {
      this.#templates = Array.isArray(tplRes.value?.templates) ? tplRes.value.templates : []
    }
    if (machRes.status === 'fulfilled') {
      this.#machines = Array.isArray(machRes.value?.machines) ? machRes.value.machines : []
    } else if (listRes.status === 'fulfilled' && Array.isArray(listRes.value?.machines)) {
      this.#machines = listRes.value.machines
    }
    if (layoutRes.status === 'fulfilled') {
      this.#layoutDoc = {
        version: Number(layoutRes.value?.version) || 0,
        value: layoutRes.value?.value ?? null,
      }
    } else if (isIgnorableDocError(layoutRes.reason)) {
      this.#layoutDoc = { version: 0, value: null }
    }
    if (appRes.status === 'fulfilled') {
      this.#herdrAppDoc = {
        version: Number(appRes.value?.version) || 0,
        value: appRes.value?.value ?? null,
      }
    } else if (isIgnorableDocError(appRes.reason)) {
      this.#herdrAppDoc = { version: 0, value: null }
    }
  }

  #handleFrame(frame, token) {
    if (!this.#isLiveFramedConnection(token)) return
    if (frame.channel === 0) {
      this.#handleControlChannelFrame(frame)
      return
    }
    const eventEntry = this.#eventChannels.get(frame.channel)
    if (eventEntry) {
      this.#dispatchEventChannelFrame(eventEntry, frame)
      return
    }
    const attachEntry = this.#attachChannels.get(frame.channel)
    if (attachEntry) {
      this.#dispatchAttachFrame(attachEntry, frame)
      return
    }
    if (this.#pendingChannelAllocs > 0) {
      let queue = this.#earlyChannelFrames.get(frame.channel)
      if (!queue) {
        queue = []
        this.#earlyChannelFrames.set(frame.channel, queue)
      }
      if (queue.length < MAX_EARLY_FRAMES_PER_CHANNEL) {
        queue.push(frame)
      }
    }
  }

  #handleControlChannelFrame(frame) {
    if (frame.kind !== WIRE_KIND.DATA) return
    const text = frame.payload.toString('utf8').trim()
    if (!text) return
    try {
      this.#handleRpcMessage(JSON.parse(text))
      return
    } catch {}

    for (const line of text.split('\n')) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        this.#handleRpcMessage(JSON.parse(trimmed))
      } catch {}
    }
  }

  #handleRpcMessage(msg) {
    if (!msg || typeof msg !== 'object') return
    if (msg.id != null && this.#pendingRpc.has(msg.id)) {
      const pending = this.#pendingRpc.get(msg.id)
      this.#pendingRpc.delete(msg.id)
      clearTimeout(pending.timer)
      if (msg.error) {
        pending.reject(buildRpcError(msg.error))
      } else {
        pending.resolve(msg.result)
      }
      return
    }
    if (msg.method) {
      this.#handleEventNotification(msg)
    }
  }

  #dispatchEventChannelFrame(entry, frame) {
    if (frame.kind === WIRE_KIND.CLOSE) {
      this.#eventChannels.delete(entry.channel)
      return
    }
    if (frame.kind !== WIRE_KIND.DATA) return
    entry.uncredited += frame.payload.length
    if (entry.uncredited >= EVENT_CREDIT_THRESHOLD) {
      const credit = entry.uncredited
      entry.uncredited = 0
      this.#tryWriteFrame(entry.channel, WIRE_KIND.CREDIT, encodeCredit(credit))
    }

    entry.lineBuf += entry.decoder.write(frame.payload)
    let nl = entry.lineBuf.indexOf('\n')
    while (nl !== -1) {
      const line = entry.lineBuf.slice(0, nl).trim()
      entry.lineBuf = entry.lineBuf.slice(nl + 1)
      if (line) {
        try {
          this.#handleEventNotification(JSON.parse(line))
        } catch {}
      }
      nl = entry.lineBuf.indexOf('\n')
    }
  }

  #dispatchAttachFrame(entry, frame) {
    if (entry.isClosed()) return
    if (frame.kind === WIRE_KIND.DATA) {
      entry.handlers.onData?.(frame.payload)
      return
    }
    if (frame.kind === WIRE_KIND.SIZE_CONTROL) {
      try {
        entry.handlers.onSizeControl?.(decodeSizeControl(frame.payload))
      } catch {}
      return
    }
    if (frame.kind === WIRE_KIND.RESIZE) {
      try {
        entry.handlers.onResize?.(decodeResize(frame.payload))
      } catch {}
      return
    }
    if (frame.kind === WIRE_KIND.CLOSE) {
      const reason = frame.payload.length > 0 ? frame.payload.toString('utf8') : 'closed'
      entry.closeRemote(reason)
    }
  }

  #handleEventNotification(msg) {
    const method = msg.method
    if (method === 'heartbeat') return

    if (method === 'missed') {
      const params = msg.params ?? {}
      this.#applyMissedSnapshot(params)
      const evt = { type: 'missed', ...params }
      this.#emitEventAndState(evt)
      return
    }

    if (method !== 'event') return
    const evt = msg.params && typeof msg.params === 'object' ? msg.params : {}
    if (typeof evt.seq === 'number' && evt.seq > this.#seq) {
      this.#seq = evt.seq
    }

    const type = evt.type
    const addr = typeof evt.terminal === 'string' ? evt.terminal : ''
    const data = evt.data && typeof evt.data === 'object' ? evt.data : {}

    if (type === 'missed') {
      this.#applyMissedSnapshot(data.terminals ? data : evt)
    } else if (type === 'created') {
      const norm = normalizeTerminalRecord(data, addr)
      if (norm) {
        this.#removedDuringBootstrap?.delete(norm.address)
        this.#terminals.set(norm.address, norm)
      }
    } else if (type === 'removed') {
      if (addr) {
        this.#removedDuringBootstrap?.add(addr)
        this.#terminals.delete(addr)
      }
    } else if (type === 'finished') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        this.#terminals.set(addr, normalizeTerminalRecord({
          ...existing,
          ...data,
          state: 'finished',
          lost: false,
          foreground: null,
          status: null,
        }, addr))
      } else if (addr) {
        this.#scheduleRefresh('terminals', token => this.#fetchTerminals(token))
      }
    } else if (type === 'lost') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        this.#terminals.set(addr, normalizeTerminalRecord({
          ...existing,
          ...data,
          pid: data.pid ?? null,
          lost: true,
          foreground: null,
          reason: data.reason ?? existing.reason ?? 'holder_lost',
        }, addr))
      } else if (addr) {
        this.#scheduleRefresh('terminals', token => this.#fetchTerminals(token))
      }
    } else if (type === 'restarted') {
      const existing = addr ? this.#terminals.get(addr) : null
      const merged = normalizeTerminalRecord({
        ...existing,
        ...data,
        state: 'live',
        lost: false,
        reason: null,
        exit_code: null,
        signal: null,
        finished_ms: null,
      }, addr)
      if (merged) this.#terminals.set(merged.address, merged)
    } else if (type === 'keep') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        this.#terminals.set(addr, { ...existing, keep: Boolean(data.keep) })
      }
    } else if (type === 'status') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        if (typeof data.id === 'string' && data.id) {
          const nextRecords = { ...existing.records }
          const recStatus = data.status !== undefined ? data.status : null
          if (recStatus === null) delete nextRecords[data.id]
          else nextRecords[data.id] = normalizeStatus(recStatus)
          this.#terminals.set(addr, { ...existing, records: nextRecords, reported: true })
        } else {
          const nextStatus = data.status !== undefined
            ? normalizeStatus(data.status)
            : (data.state || data.word ? normalizeStatus(data) : null)
          let nextRecords = existing.records
          if (data.records && typeof data.records === 'object') {
            nextRecords = {}
            for (const [k, v] of Object.entries(data.records)) {
              if (v != null) nextRecords[k] = normalizeStatus(v)
            }
          }
          this.#terminals.set(addr, {
            ...existing,
            status: nextStatus,
            status_ms: data.status_ms ?? Date.now(),
            reported: typeof data.reported === 'boolean' ? data.reported : (existing.reported || nextStatus !== null),
            ...(nextRecords !== undefined ? { records: nextRecords } : {}),
            ...(typeof data.turn === 'number' ? { turn: data.turn } : {}),
          })
        }
      } else if (addr) {
        this.#scheduleRefresh('terminals', token => this.#fetchTerminals(token))
      }
    } else if (type === 'turn') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        this.#terminals.set(addr, {
          ...existing,
          turn: typeof data.turn === 'number' ? data.turn : (existing.turn || 0) + 1,
          ...(data.status !== undefined ? { status: normalizeStatus(data.status) } : {}),
          ...(data.status_ms !== undefined ? { status_ms: data.status_ms } : {}),
        })
      }
    } else if (type === 'title') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        this.#terminals.set(addr, { ...existing, title: typeof data.title === 'string' ? data.title : '' })
      }
    } else if (type === 'foreground') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        const fgRaw = Object.prototype.hasOwnProperty.call(data, 'foreground')
          ? data.foreground
          : (Object.keys(data).length > 0 ? data : null)
        this.#terminals.set(addr, { ...existing, foreground: normalizeForeground(fgRaw) })
      }
    } else if (type === 'labels') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        const nextLabels = data.labels && typeof data.labels === 'object' ? { ...data.labels } : {}
        this.#terminals.set(addr, { ...existing, labels: nextLabels })
      }
    } else if (type === 'size') {
      const existing = addr ? this.#terminals.get(addr) : null
      if (existing) {
        this.#terminals.set(addr, {
          ...existing,
          cols: typeof data.cols === 'number' ? data.cols : existing.cols,
          rows: typeof data.rows === 'number' ? data.rows : existing.rows,
        })
      }
    } else if (type === 'machine') {
      this.#scheduleRefresh('machines', token => this.#fetchMachines(token))
      this.#scheduleRefresh('terminals', token => this.#fetchTerminals(token))
    } else if (type === 'doc') {
      const docName = data.name ?? evt.doc ?? evt.name ?? null
      if (docName === 'dsh-herdr') {
        if (Object.prototype.hasOwnProperty.call(data, 'value')) {
          this.#layoutDoc = { version: Number(data.version) || this.#layoutDoc.version, value: data.value }
        }
        this.#scheduleRefresh('doc:dsh-herdr', token => this.#fetchDoc('dsh-herdr', token))
      } else if (docName === 'herdr-app') {
        if (Object.prototype.hasOwnProperty.call(data, 'value')) {
          this.#herdrAppDoc = { version: Number(data.version) || this.#herdrAppDoc.version, value: data.value }
        }
        this.#scheduleRefresh('doc:herdr-app', token => this.#fetchDoc('herdr-app', token))
      } else {
        this.#scheduleRefresh('doc:dsh-herdr', token => this.#fetchDoc('dsh-herdr', token))
        this.#scheduleRefresh('doc:herdr-app', token => this.#fetchDoc('herdr-app', token))
      }
    }

    this.#emitEventAndState(evt)
  }

  #applyMissedSnapshot(params) {
    if (typeof params?.seq === 'number' && params.seq > this.#seq) {
      this.#seq = params.seq
    }
    if (Array.isArray(params?.terminals)) {
      this.#terminals.clear()
      for (const raw of params.terminals) {
        const norm = normalizeTerminalRecord(raw)
        if (norm) this.#terminals.set(norm.address, norm)
      }
    }
    this.#scheduleRefresh('terminals', token => this.#fetchTerminals(token))
    this.#scheduleRefresh('machines', token => this.#fetchMachines(token))
    this.#scheduleRefresh('templates', token => this.#fetchTemplates(token))
    this.#scheduleRefresh('doc:dsh-herdr', token => this.#fetchDoc('dsh-herdr', token))
    this.#scheduleRefresh('doc:herdr-app', token => this.#fetchDoc('herdr-app', token))
  }

  #scheduleRefresh(key, fn) {
    if (this.#status === 'bootstrapping') {
      this.#bootstrapRefreshes.set(key, fn)
      return
    }
    if (this.#status !== 'ready' || this.#refreshTimers.has(key)) return
    const token = this.#connToken
    const timer = setTimeout(async () => {
      this.#refreshTimers.delete(key)
      if (!this.#isLiveFramedConnection(token) || this.#status !== 'ready') return
      try {
        await fn(token)
        if (this.#isLiveFramedConnection(token) && this.#status === 'ready') {
          this.#emitState()
        }
      } catch {}
    }, 30)
    timer.unref?.()
    this.#refreshTimers.set(key, timer)
  }

  async #fetchTerminals(token = this.#connToken) {
    if (!this.#isLiveFramedConnection(token)) return
    const res = await this.rpc('terminal.list', { all: true })
    if (!this.#isLiveFramedConnection(token)) return
    if (!Array.isArray(res?.terminals)) return
    const next = new Map()
    for (const raw of res.terminals) {
      const norm = normalizeTerminalRecord(raw)
      if (norm) next.set(norm.address, norm)
    }
    this.#terminals = next
  }

  async #fetchMachines(token = this.#connToken) {
    if (!this.#isLiveFramedConnection(token)) return
    const res = await this.rpc('machine.list', {})
    if (!this.#isLiveFramedConnection(token)) return
    this.#machines = Array.isArray(res?.machines) ? res.machines : []
  }

  async #fetchTemplates(token = this.#connToken) {
    if (!this.#isLiveFramedConnection(token)) return
    const res = await this.rpc('templates.list', {})
    if (!this.#isLiveFramedConnection(token)) return
    this.#templates = Array.isArray(res?.templates) ? res.templates : []
  }

  async #fetchDoc(name, token = this.#connToken) {
    if (!this.#isLiveFramedConnection(token)) return
    try {
      const res = await this.rpc('doc.get', { name })
      if (!this.#isLiveFramedConnection(token)) return
      const doc = { version: Number(res?.version) || 0, value: res?.value ?? null }
      if (name === 'dsh-herdr') this.#layoutDoc = doc
      else if (name === 'herdr-app') this.#herdrAppDoc = doc
    } catch (err) {
      if (!this.#isLiveFramedConnection(token)) return
      if (isIgnorableDocError(err)) {
        const empty = { version: 0, value: null }
        if (name === 'dsh-herdr') this.#layoutDoc = empty
        else if (name === 'herdr-app') this.#herdrAppDoc = empty
      }
    }
  }

  #writeFrame(channel, kind, payload) {
    if (!this.#socket || this.#socket.destroyed || this.#socket.writableEnded) {
      throw buildRpcError({ code: -32000, message: 'Herdr socket is closed', data: { kind: 'disconnected' } })
    }
    this.#socket.write(encodeFrame(channel, kind, payload))
  }

  #tryWriteFrame(channel, kind, payload) {
    if (!this.#socket || this.#socket.destroyed || this.#socket.writableEnded) return false
    try {
      this.#socket.write(encodeFrame(channel, kind, payload))
      return true
    } catch {
      return false
    }
  }

  #handleSocketFailure(err, token) {
    if (token !== this.#connToken) return
    const message = err?.message || String(err || 'Herdr connection error')
    this.#teardownSocket(message, true)
  }

  #handleSocketClose(token) {
    if (token !== this.#connToken) return
    this.#teardownSocket(this.#error || 'Herdr connection closed', true)
  }

  #teardownSocket(reason, scheduleNext) {
    this.#connToken += 1
    const teardownToken = this.#connToken
    if (this.#handshakeTimer) {
      clearTimeout(this.#handshakeTimer)
      this.#handshakeTimer = null
    }
    this.#clearRefreshTimers()
    this.#bootstrapRefreshes.clear()

    const sock = this.#socket
    this.#socket = null
    this.#phase = 'idle'
    this.#handshakeBuffer = Buffer.alloc(0)
    this.#decoder?.reset()
    this.#decoder = null
    this.#pendingChannelAllocs = 0
    this.#earlyChannelFrames.clear()
    this.#eventChannels.clear()
    this.#removedDuringBootstrap = null

    if (sock) {
      sock.removeAllListeners()
      sock.on('error', () => {})
      try { sock.destroy() } catch {}
    }

    for (const pending of this.#pendingRpc.values()) {
      clearTimeout(pending.timer)
      pending.reject(buildRpcError({ code: -32000, message: reason || 'Herdr connection closed', data: { kind: 'disconnected' } }))
    }
    this.#pendingRpc.clear()

    const activeStreams = Array.from(this.#attachChannels.values())
    this.#attachChannels.clear()
    for (const entry of activeStreams) {
      entry.closeRemote(reason || 'disconnected')
    }

    if (this.#status === 'disposed' || this.#connToken !== teardownToken) return
    if (scheduleNext) {
      this.#setStatus('reconnecting', reason || null)
      this.#scheduleReconnect()
    }
  }

  #scheduleReconnect() {
    if (this.#status === 'disposed' || this.#reconnectTimer) return
    const idx = Math.min(this.#reconnectAttempt, RECONNECT_DELAYS_MS.length - 1)
    const delay = RECONNECT_DELAYS_MS[idx]
    this.#reconnectAttempt += 1
    this.#reconnectTimer = setTimeout(() => {
      this.#reconnectTimer = null
      if (this.#status === 'disposed' || this.#socket) return
      this.#connect()
    }, delay)
    this.#reconnectTimer.unref?.()
  }

  #clearReconnectTimer() {
    if (this.#reconnectTimer) {
      clearTimeout(this.#reconnectTimer)
      this.#reconnectTimer = null
    }
  }

  #clearRefreshTimers() {
    for (const timer of this.#refreshTimers.values()) {
      clearTimeout(timer)
    }
    this.#refreshTimers.clear()
  }

  #setStatus(nextStatus, error) {
    this.#status = nextStatus
    this.#error = error
    this.#emitState()
  }

  #emitState(meta = null) {
    this.emit('state', this.getSnapshot(), meta)
  }

  #emitEventAndState(evt) {
    if (this.#status !== 'ready') return
    const snap = this.getSnapshot()
    this.emit('event', evt, snap)
    this.emit('state', snap, { fromEvent: true })
  }
}
