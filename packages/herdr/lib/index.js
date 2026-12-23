import { HerdrCoreClient } from './core-client.js'
import { createHerdrFsProjection } from './fs-projection.js'
import { registerHerdrAgentIntegration } from './tool-and-context.js'
import { HerdrWsBridge } from './ws-bridge.js'

export const name = 'herdr'
export const inject = []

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
  const activeAttention = new Map()

  const emitClear = (address, reason) => {
    if (!address || !activeAttention.has(address)) return
    const prev = activeAttention.get(address)
    activeAttention.delete(address)
    ctx.emit?.('herdr/attention-clear', { id: prev?.id || address, address, reason })
  }

  const bridge = new HerdrWsBridge(coreClient, {
    onAttentionSeen(addr) {
      emitClear(addr, 'seen')
    },
  })
  const fsProjection = createHerdrFsProjection(coreClient, ctx.logger)
  const disposeAgent = registerHerdrAgentIntegration(ctx, coreClient, fsProjection)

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

  ctx.inject(['webServer'], scope => {
    scope.effect(() => scope.webServer.registerUpgrade({
      path: '/api/herdr/ws',
      handler: (req, socket, head) => {
        bridge.handleUpgrade(req, socket, head)
      },
    }))

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: '/api/herdr/status',
      handler: (req, res, peer) => {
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
        sendJson(res, 200, { ok: true, state: coreClient.getSnapshot() })
      },
    }))
  })

  ctx.effect(() => () => {
    coreClient.off('event', onCoreEvent)
    activeAttention.clear()
    disposeAgent()
    fsProjection.dispose()
    bridge.dispose()
    coreClient.dispose()
  })
}
