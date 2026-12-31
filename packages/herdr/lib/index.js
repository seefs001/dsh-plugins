import { HerdrCoreClient } from './core-client.js'
import { createDaemonPtyBridge } from './daemon-pty.js'
import { createHerdrFsProjection } from './fs-projection.js'
import { registerHerdrAgentIntegration } from './tool-and-context.js'
import { HerdrWsBridge } from './ws-bridge.js'

export const name = 'herdr'
export const inject = []

const MAX_BODY_BYTES = 16 * 1024
const MIN_TICKET_TTL_MS = 1_000
const MAX_TICKET_TTL_MS = 300_000
const DEFAULT_TICKET_TTL_MS = 60_000

function clampTicketTtlMs(raw) {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return DEFAULT_TICKET_TTL_MS
  return Math.min(MAX_TICKET_TTL_MS, Math.max(MIN_TICKET_TTL_MS, Math.floor(raw)))
}

function resolveAuthoritativeAuthEpoch(ctx, peer) {
  try {
    const authEpochSvc = typeof ctx?.get === 'function' ? ctx.get('authEpoch') : null
    if (typeof authEpochSvc?.getEpoch === 'function') {
      const username = typeof peer?.principal?.username === 'string' && peer.principal.username
        ? peer.principal.username
        : (typeof peer?.principal?.id === 'string' && peer.principal.id ? peer.principal.id : '')
      const epoch = username ? authEpochSvc.getEpoch(username) : authEpochSvc.getEpoch()
      if (typeof epoch === 'number' && Number.isSafeInteger(epoch) && epoch >= 0) return epoch
    }
  } catch {}
  if (typeof peer?.authEpoch === 'number' && Number.isSafeInteger(peer.authEpoch) && peer.authEpoch >= 0) {
    return peer.authEpoch
  }
  return 0
}

async function readJsonBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.byteLength
    if (total > MAX_BODY_BYTES) throw new Error('Request body too large')
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected JSON object')
  return parsed
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
    ...headers,
  })
  res.end(body)
}

function attentionLabel(term) {
  if (!term) return ''
  if (term.name) return term.name
  if (term.title) return term.title
  if (term.foreground?.name) return term.foreground.name
  return term.address || ''
}

export function apply(ctx, config = {}) {
  const coreClient = new HerdrCoreClient(config)
  const daemonPty = createDaemonPtyBridge(ctx, { logger: ctx.logger })
  const activeAttention = new Map()

  const emitClear = (address, reason) => {
    if (!address || !activeAttention.has(address)) return
    const prev = activeAttention.get(address)
    activeAttention.delete(address)
    ctx.emit?.('herdr/attention-clear', { id: prev?.id || address, address, reason })
  }

  const bridge = new HerdrWsBridge(coreClient, {
    daemonPty,
    resolveAuthEpoch: peer => resolveAuthoritativeAuthEpoch(ctx, peer),
    onAttentionSeen(addr) {
      emitClear(addr, 'seen')
    },
  })
  const fsProjection = createHerdrFsProjection(coreClient, ctx.logger)
  const disposeAgent = registerHerdrAgentIntegration(ctx, coreClient, fsProjection, daemonPty)

  const onCoreEvent = (evt, snap) => {
    const addr = typeof evt?.terminal === 'string' ? evt.terminal : ''
    if (!addr) return
    if (evt.type === 'removed' || evt.type === 'finished') {
      emitClear(addr, evt.type)
      return
    }
    if (evt.type !== 'status' && evt.type !== 'turn') return
    const term = Array.isArray(snap?.terminals) ? snap.terminals.find(t => t.address === addr) : null
    const word = term?.status?.state ?? term?.status?.word ?? null
    if (term && term.state !== 'finished' && (word === 'blocked' || word === 'error')) {
      const stamp = `${word}:${term.status_ms || 0}`
      if (activeAttention.get(addr)?.stamp === stamp) return
      const id = `${addr}:${stamp}`
      activeAttention.set(addr, { id, stamp })
      ctx.emit?.('herdr/attention', {
        id,
        address: addr,
        state: word,
        kind: term.status?.kind ?? null,
        message: term.status?.msg ?? term.status?.message ?? '',
        title: attentionLabel(term),
        machine: term.machine || '',
        cwd: term.foreground?.cwd || term.cwd || '',
        sessionId: term.labels?.['dsh.session'] || '',
      })
      return
    }
    emitClear(addr, word || 'cleared')
  }

  coreClient.on('event', onCoreEvent)
  coreClient.start()
  if (daemonPty.available) {
    void daemonPty.refresh().catch(() => {})
  }

  ctx.inject(['webServer'], scope => {
    scope.effect(() => scope.webServer.registerUpgrade({
      path: '/api/herdr/ws',
      handler: (req, socket, head, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          if (!socket.destroyed && !socket.writableEnded) {
            const statusLine = peer === undefined ? '401 Unauthorized' : '403 Forbidden'
            try { socket.write(`HTTP/1.1 ${statusLine}\r\nConnection: close\r\n\r\n`) } catch {}
          }
          try { socket.destroy() } catch {}
          return
        }
        bridge.handleUpgrade(req, socket, head, peer)
      },
    }))

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: '/api/herdr/status',
      handler: async (req, res, peer) => {
        if (peer && peer.principal?.kind && peer.principal.kind !== 'owner') {
          sendJson(res, 403, { ok: false, error: 'Owner access required' })
          return
        }
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { allow: 'GET, HEAD' })
          return
        }
        if (req.method === 'HEAD') {
          res.writeHead(200, {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          })
          res.end()
          return
        }
        if (daemonPty.available) {
          const url = new URL(req.url ?? '/api/herdr/status', 'http://127.0.0.1')
          const force = url.searchParams.get('refresh') === '1'
          await daemonPty.refresh({ force }).catch(() => {})
        }
        sendJson(res, 200, { ok: true, state: daemonPty.mergeSnapshot(coreClient.getSnapshot()) })
      },
    }))

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: '/api/herdr/direct-attach',
      handler: async (req, res, peer) => {
        if (peer && peer.principal?.kind && peer.principal.kind !== 'owner') {
          sendJson(res, 403, { ok: false, error: 'Owner access required' })
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { allow: 'POST' })
          return
        }
        try {
          const body = await readJsonBody(req)
          const ticketRes = await daemonPty.issueDirectAttachTicket({
            terminal: body.terminal ?? '',
            machineId: body.machineId ?? '',
            ptyId: body.ptyId ?? '',
            clientSessionId: body.clientSessionId ?? peer?.sessionId ?? '',
            authEpoch: resolveAuthoritativeAuthEpoch(ctx, peer),
            ttlMs: clampTicketTtlMs(body.ttlMs),
          })
          sendJson(res, ticketRes.ok ? 200 : 503, ticketRes)
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err?.message ?? 'Invalid direct-attach request' })
        }
      },
    }))
  })

  ctx.effect(() => () => {
    coreClient.off('event', onCoreEvent)
    activeAttention.clear()
    disposeAgent()
    fsProjection.dispose()
    bridge.dispose()
    daemonPty.dispose()
    coreClient.dispose()
  })
}
