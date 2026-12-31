import os from 'node:os'
import { normalizeTerminalRecord } from './core-client.js'
import { WIRE_KIND } from './wire.js'
import { acceptWebSocket } from './ws-server.js'

const HEARTBEAT_INTERVAL_MS = 25000
const BIN_HEADER_BYTES = 5
const MIN_TICKET_TTL_MS = 1_000
const MAX_TICKET_TTL_MS = 300_000
const DEFAULT_TICKET_TTL_MS = 60_000

function clampTicketTtlMs(raw) {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_TICKET_TTL_MS
  return Math.min(MAX_TICKET_TTL_MS, Math.max(MIN_TICKET_TTL_MS, Math.floor(raw)))
}

export const ALLOWED_RPC_METHODS = new Set([
  'terminal.run',
  'terminal.list',
  'terminal.get',
  'terminal.kill',
  'terminal.rm',
  'terminal.keep',
  'terminal.label',
  'terminal.read',
  'terminal.send',
  'terminal.keys',
  'terminal.interrupt',
  'terminal.wait',
  'terminal.resize',
  'pty.direct_attach',
  'templates.list',
  'machine.list',
  'machine.add',
  'machine.connect',
  'machine.rename',
  'machine.rm',
  'doc.get',
  'doc.set',
  'server.status',
  'core.start',
  'core.reconnect',
])

function encodeBridgeBinary(localId, kind, payload) {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload ?? '')
  const out = Buffer.allocUnsafe(BIN_HEADER_BYTES + body.length)
  out.writeUInt32LE(localId >>> 0, 0)
  out.writeUInt8(kind & 0xff, 4)
  if (body.length > 0) body.copy(out, BIN_HEADER_BYTES)
  return out
}

function formatError(err) {
  return {
    code: typeof err?.code === 'number' ? err.code : -32000,
    message: err?.message || String(err || 'Unknown error'),
    kind: err?.kind ?? err?.data?.kind ?? null,
    hint: err?.hint ?? err?.data?.hint ?? null,
  }
}

function normalizeRpcResult(method, result) {
  if (!result || typeof result !== 'object') return result
  if (method === 'terminal.run' || method === 'terminal.get') {
    return normalizeTerminalRecord(result) ?? result
  }
  if (method === 'terminal.list' && Array.isArray(result.terminals)) {
    return {
      ...result,
      terminals: result.terminals.map(item => normalizeTerminalRecord(item) ?? item),
    }
  }
  return result
}

export class HerdrWsBridge {
  #core
  #daemonPty
  #resolveAuthEpoch
  #clients = new Set()
  #seenAttention = new Map()
  #disposed = false
  #heartbeatTimer
  #onCoreState
  #onCoreEvent
  #onDaemonChange
  #onAttentionSeen

  constructor(coreClient, opts = {}) {
    this.#core = coreClient
    this.#daemonPty = opts?.daemonPty ?? null
    this.#resolveAuthEpoch = typeof opts?.resolveAuthEpoch === 'function' ? opts.resolveAuthEpoch : null
    this.#onAttentionSeen = typeof opts?.onAttentionSeen === 'function' ? opts.onAttentionSeen : null
    this.#onCoreState = (_state, meta) => {
      if (meta?.fromEvent) return
      this.#broadcastJson({ type: 'snapshot', state: this.#mergedSnapshot() })
    }
    this.#onCoreEvent = (event, _state) => {
      if (event?.type === 'removed' && typeof event.terminal === 'string' && event.terminal) {
        this.#seenAttention.delete(event.terminal)
      }
      this.#broadcastJson({ type: 'event', event, state: this.#mergedSnapshot() })
    }
    this.#onDaemonChange = () => {
      this.#broadcastJson({ type: 'snapshot', state: this.#mergedSnapshot() })
    }
    this.#core.on('state', this.#onCoreState)
    this.#core.on('event', this.#onCoreEvent)
    this.#daemonPty?.on?.('change', this.#onDaemonChange)

    const timer = setInterval(() => this.#heartbeat(), HEARTBEAT_INTERVAL_MS)
    timer.unref?.()
    this.#heartbeatTimer = timer
  }

  #mergedSnapshot() {
    const base = this.#core.getSnapshot()
    return this.#daemonPty ? this.#daemonPty.mergeSnapshot(base) : base
  }

  #authEpochFor(peer) {
    if (this.#resolveAuthEpoch) {
      try {
        const resolved = this.#resolveAuthEpoch(peer)
        if (typeof resolved === 'number' && Number.isSafeInteger(resolved) && resolved >= 0) return resolved
      } catch {}
    }
    if (typeof peer?.authEpoch === 'number' && Number.isSafeInteger(peer.authEpoch) && peer.authEpoch >= 0) {
      return peer.authEpoch
    }
    return 0
  }

  handleUpgrade(req, socket, head, peer = null) {
    if (this.#disposed) {
      if (!socket.destroyed && !socket.writableEnded) {
        try { socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n') } catch {}
      }
      try { socket.destroy() } catch {}
      return
    }

    const ws = acceptWebSocket(req, socket, head)
    if (!ws) return

    const client = {
      ws,
      peer,
      alive: true,
      streams: new Map(),
      pendingAttaches: new Map(),
    }
    this.#clients.add(client)

    ws.on('pong', () => {
      client.alive = true
    })
    ws.on('text', raw => {
      client.alive = true
      this.#handleText(client, raw)
    })
    ws.on('binary', buf => {
      client.alive = true
      this.#handleBinary(client, buf)
    })
    ws.on('close', () => {
      this.#cleanupClient(client)
    })
    ws.on('error', () => {
      this.#cleanupClient(client)
    })

    try {
      const sent = ws.sendJson({
        type: 'snapshot',
        state: this.#mergedSnapshot(),
        seenAttention: Object.fromEntries(this.#seenAttention),
      })
      if (!sent) {
        this.#cleanupClient(client)
      }
    } catch {
      this.#cleanupClient(client)
      ws.terminate()
    }
  }

  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    clearInterval(this.#heartbeatTimer)
    this.#core.off('state', this.#onCoreState)
    this.#core.off('event', this.#onCoreEvent)
    this.#daemonPty?.off?.('change', this.#onDaemonChange)

    const snapshot = Array.from(this.#clients)
    this.#clients.clear()
    for (const client of snapshot) {
      this.#detachAllClientStreams(client)
      client.ws.close(1001, 'Server shutting down')
    }
  }

  #broadcastJson(message) {
    if (this.#clients.size === 0) return
    const text = JSON.stringify(message)
    for (const client of this.#clients) {
      if (client.ws.isOpen) client.ws.sendText(text)
    }
  }

  #heartbeat() {
    for (const client of Array.from(this.#clients)) {
      if (!client.ws.isOpen) {
        this.#cleanupClient(client)
        continue
      }
      if (!client.alive) {
        client.ws.terminate()
        this.#cleanupClient(client)
        continue
      }
      client.alive = false
      client.ws.ping()
    }
  }

  #handleText(client, raw) {
    let msg
    try {
      msg = JSON.parse(raw)
    } catch {
      return
    }
    if (!msg || typeof msg !== 'object') return

    if (msg.type === 'rpc') {
      void this.#handleRpc(client, msg)
      return
    }
    if (msg.type === 'attach') {
      void this.#handleAttach(client, msg)
      return
    }
    if (msg.type === 'detach') {
      this.#detachLocalStream(client, msg.localId)
      return
    }
    if (msg.type === 'resize') {
      client.streams.get(msg.localId)?.sendResize(msg.cols, msg.rows)
      return
    }
    if (msg.type === 'focus') {
      client.streams.get(msg.localId)?.sendFocus(Boolean(msg.focused))
      return
    }
    if (msg.type === 'facts') {
      client.streams.get(msg.localId)?.sendFacts(msg.display)
      return
    }
    if (msg.type === 'credit') {
      client.streams.get(msg.localId)?.sendCredit(msg.bytes)
      return
    }
    if (msg.type === 'attention.seen' && typeof msg.addr === 'string' && msg.addr && typeof msg.stamp === 'string') {
      if (this.#seenAttention.size >= 500 && !this.#seenAttention.has(msg.addr)) {
        const oldest = this.#seenAttention.keys().next().value
        if (oldest !== undefined) this.#seenAttention.delete(oldest)
      }
      this.#seenAttention.set(msg.addr, msg.stamp)
      this.#broadcastJson({ type: 'attention.seen', addr: msg.addr, stamp: msg.stamp })
      try { this.#onAttentionSeen?.(msg.addr, msg.stamp) } catch {}
    }
  }

  #handleBinary(client, buf) {
    if (!Buffer.isBuffer(buf) || buf.length < BIN_HEADER_BYTES) return
    const localId = buf.readUInt32LE(0)
    const kind = buf.readUInt8(4)
    const payload = buf.subarray(BIN_HEADER_BYTES)
    const stream = client.streams.get(localId)
    if (!stream) return

    if (kind === WIRE_KIND.DATA) {
      stream.sendData(payload)
    } else if (kind === WIRE_KIND.AUTOMATIC_INPUT) {
      stream.sendAutomaticInput(payload)
    }
  }

  async #handleRpc(client, msg) {
    const { id, method, params } = msg
    if (typeof method !== 'string' || !ALLOWED_RPC_METHODS.has(method)) {
      if (client.ws.isOpen) {
        client.ws.sendJson({
          type: 'rpc.error',
          id,
          error: {
            code: -32601,
            message: `RPC method not allowed: ${String(method)}`,
            kind: 'method_not_allowed',
            hint: null,
          },
        })
      }
      return
    }

    try {
      let result
      const safeParams = params && typeof params === 'object' ? { ...params } : {}
      const daemonPty = this.#daemonPty?.available ? this.#daemonPty : null
      if (method === 'pty.direct_attach') {
        const ticketParams = {
          terminal: safeParams.terminal ?? '',
          machineId: safeParams.machineId ?? '',
          ptyId: safeParams.ptyId ?? '',
          clientSessionId: safeParams.clientSessionId ?? client.peer?.sessionId ?? '',
          authEpoch: this.#authEpochFor(client.peer),
          ttlMs: clampTicketTtlMs(safeParams.ttlMs),
        }
        result = daemonPty
          ? await daemonPty.issueDirectAttachTicket(ticketParams)
          : { ok: true, mode: 'hub_proxy', ticket: null, endpoints: [], fallback: { mode: 'hub_proxy', wsPath: '/api/herdr/ws', terminal: ticketParams.terminal || '' }, reason: 'daemon_registry_unavailable' }
      } else if (method === 'core.start') {
        result = await this.#core.startServer()
      } else if (method === 'core.reconnect') {
        result = await this.#core.reconnectNow()
      } else if (daemonPty && method === 'machine.list') {
        await daemonPty.refresh().catch(() => {})
        let localMachines = []
        try {
          const localRes = await this.#core.rpc(method, safeParams)
          localMachines = Array.isArray(localRes?.machines) ? localRes.machines : (Array.isArray(localRes) ? localRes : [])
        } catch {}
        const merged = daemonPty.mergeSnapshot({ machines: localMachines, terminals: [] })
        result = { machines: merged.machines }
      } else if (daemonPty && method === 'terminal.list') {
        await daemonPty.refresh().catch(() => {})
        let localTerms = []
        try {
          const localRes = await this.#core.rpc(method, safeParams)
          localTerms = Array.isArray(localRes?.terminals) ? localRes.terminals.map(item => normalizeTerminalRecord(item) ?? item) : []
        } catch {}
        const merged = daemonPty.mergeSnapshot({ machines: [], terminals: localTerms })
        result = { terminals: merged.terminals }
      } else if (daemonPty && method === 'terminal.run' && daemonPty.isDaemonMachine(safeParams.on ?? safeParams.machineId)) {
        result = await daemonPty.createTerminal(safeParams)
      } else if (daemonPty && safeParams.terminal && daemonPty.resolveTerminalTarget(safeParams.terminal)) {
        if (method === 'terminal.send') {
          result = await daemonPty.writeTerminal(safeParams.terminal, `${safeParams.text ?? ''}\n`)
        } else if (method === 'terminal.keys') {
          const keys = Array.isArray(safeParams.keys) ? safeParams.keys.join('') : String(safeParams.keys ?? '')
          result = await daemonPty.writeTerminal(safeParams.terminal, keys)
        } else if (method === 'terminal.interrupt') {
          result = await daemonPty.writeTerminal(safeParams.terminal, '\x03')
        } else if (method === 'terminal.resize') {
          result = await daemonPty.resizeTerminal(safeParams.terminal, safeParams.cols, safeParams.rows)
        } else if (method === 'terminal.kill' || method === 'terminal.rm') {
          result = await daemonPty.killTerminal(safeParams.terminal, safeParams.signal || 'SIGTERM')
        } else if (method === 'terminal.read') {
          result = await daemonPty.readTerminalScreen(safeParams.terminal, safeParams.lines ?? 80)
        } else if (method === 'terminal.get') {
          result = this.#mergedSnapshot().terminals.find(t => t.address === safeParams.terminal) ?? null
        } else {
          const rawResult = await this.#core.rpc(method, safeParams)
          result = normalizeRpcResult(method, rawResult)
        }
      } else {
        if (method === 'terminal.run') {
          const isRemote = typeof safeParams.on === 'string' && safeParams.on.trim().length > 0
          const hasCwd = typeof safeParams.cwd === 'string' && safeParams.cwd.trim().length > 0
          if (!isRemote && !hasCwd) {
            const home = os.homedir()
            if (home) safeParams.cwd = home
          }
        } else if (method === 'doc.set' && typeof safeParams.version !== 'number') {
          const snap = this.#core.getSnapshot()
          if (safeParams.name === 'dsh-herdr') safeParams.version = snap.layoutDoc?.version ?? 0
          else if (safeParams.name === 'herdr-app') safeParams.version = snap.herdrAppDoc?.version ?? 0
        }
        const rawResult = await this.#core.rpc(method, safeParams)
        result = normalizeRpcResult(method, rawResult)
        if (method === 'machine.add' || method === 'machine.rm' || method === 'machine.rename' || method === 'machine.connect') {
          this.#core.refreshMachines()
        } else if (method === 'doc.set' && typeof safeParams.name === 'string') {
          this.#core.refreshDoc(safeParams.name)
        }
      }

      if (client.ws.isOpen) {
        client.ws.sendJson({ type: 'rpc.result', id, result })
      }
    } catch (err) {
      if (client.ws.isOpen) {
        client.ws.sendJson({ type: 'rpc.error', id, error: formatError(err) })
      }
    }
  }

  async #handleAttach(client, msg) {
    const localId = msg.localId
    const reqId = msg.reqId
    if (!Number.isInteger(localId) || localId < 0 || localId > 0xffffffff) {
      if (client.ws.isOpen) {
        client.ws.sendJson({
          type: 'attach.error',
          reqId,
          localId,
          error: { code: -32602, message: 'Invalid localId', kind: 'invalid_params', hint: null },
        })
      }
      return
    }

    this.#detachLocalStream(client, localId)
    const token = { cancelled: false }
    client.pendingAttaches.set(localId, token)

    const attachParams = {
      terminal: msg.terminal,
      cols: msg.cols,
      rows: msg.rows,
      history: msg.history,
      display: msg.display,
      resumed: msg.resumed,
      observe: msg.observe,
    }

    let streamRef = null
    let closedDuringAttach = false
    const isDaemonTarget = Boolean(this.#daemonPty?.available && this.#daemonPty.resolveTerminalTarget(msg.terminal))
    let directAttach = null
    if (isDaemonTarget && msg.observe !== true) {
      directAttach = await this.#daemonPty.issueDirectAttachTicket({
        terminal: msg.terminal,
        clientSessionId: client.peer?.sessionId ?? '',
        authEpoch: this.#authEpochFor(client.peer),
      }).catch(() => null)
    }
    try {
      const attachFn = isDaemonTarget
        ? (p, h) => this.#daemonPty.attachStream(p, h)
        : (p, h) => this.#core.attachStream(p, h)
      const stream = await attachFn(attachParams, {
        onAttach: info => {
          streamRef = info
          if (token.cancelled || !client.ws.isOpen || this.#disposed) return
          client.streams.set(localId, info)
          client.ws.sendJson({
            type: 'attach.ok',
            reqId,
            localId,
            terminal: msg.terminal,
            sizeControl: info.sizeControl,
            automaticInput: info.automaticInput,
            cols: info.cols,
            rows: info.rows,
            ...(directAttach ? { directAttach } : {}),
          })
        },
        onData: buf => {
          if (token.cancelled || !client.ws.isOpen) return
          client.ws.sendBinary(encodeBridgeBinary(localId, WIRE_KIND.DATA, buf))
        },
        onSizeControl: info => {
          if (token.cancelled || !client.ws.isOpen) return
          client.ws.sendJson({
            type: 'size_control',
            localId,
            cols: info.cols,
            rows: info.rows,
            leads: info.leads,
          })
        },
        onResize: info => {
          if (token.cancelled || !client.ws.isOpen) return
          client.ws.sendJson({
            type: 'resize',
            localId,
            cols: info.cols,
            rows: info.rows,
          })
        },
        onClose: reason => {
          closedDuringAttach = true
          if (streamRef && client.streams.get(localId)?.channel === streamRef.channel) {
            client.streams.delete(localId)
          }
          if (!token.cancelled && client.ws.isOpen) {
            client.ws.sendJson({ type: 'attach.closed', localId, reason })
          }
        },
      })

      if (client.pendingAttaches.get(localId) === token) {
        client.pendingAttaches.delete(localId)
      }
      if (token.cancelled || !client.ws.isOpen || this.#disposed) {
        if (client.streams.get(localId)?.channel === stream.channel) {
          client.streams.delete(localId)
        }
        stream.detach()
        return
      }
      if (!closedDuringAttach && !client.streams.has(localId)) {
        client.streams.set(localId, stream)
      }
    } catch (err) {
      if (client.pendingAttaches.get(localId) === token) {
        client.pendingAttaches.delete(localId)
      }
      if (!token.cancelled && client.ws.isOpen) {
        client.ws.sendJson({
          type: 'attach.error',
          reqId,
          localId,
          error: formatError(err),
        })
      }
    }
  }

  #detachLocalStream(client, localId) {
    const pending = client.pendingAttaches.get(localId)
    if (pending) {
      pending.cancelled = true
      client.pendingAttaches.delete(localId)
    }
    const stream = client.streams.get(localId)
    if (stream) {
      client.streams.delete(localId)
      stream.detach()
    }
  }

  #detachAllClientStreams(client) {
    for (const pending of client.pendingAttaches.values()) {
      pending.cancelled = true
    }
    client.pendingAttaches.clear()

    const streams = Array.from(client.streams.values())
    client.streams.clear()
    for (const stream of streams) {
      stream.detach()
    }
  }

  #cleanupClient(client) {
    if (!this.#clients.has(client)) return
    this.#clients.delete(client)
    this.#detachAllClientStreams(client)
  }
}
