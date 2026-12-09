import { HerdrCoreClient } from './core-client.js'
import { HerdrWsBridge } from './ws-bridge.js'

export const name = 'herdr'
export const inject = ['webServer']

function sendJson(res, status, payload, headers = {}) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [key, value] of Object.entries(headers)) {
    res.setHeader(key, value)
  }
  res.end(JSON.stringify(payload))
}

export function apply(ctx, config = {}) {
  const coreClient = new HerdrCoreClient(config)
  const bridge = new HerdrWsBridge(coreClient)

  coreClient.start()

  ctx.effect(() => ctx.webServer.registerUpgrade({
    path: '/api/herdr/ws',
    handler: (req, socket, head) => {
      bridge.handleUpgrade(req, socket, head)
    },
  }))

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/api/herdr/status',
    handler: (req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { ok: false, error: 'Method not allowed' }, { allow: 'GET, HEAD' })
        return
      }
      if (req.method === 'HEAD') {
        res.statusCode = 200
        res.setHeader('content-type', 'application/json; charset=utf-8')
        res.setHeader('cache-control', 'no-store')
        res.end()
        return
      }
      sendJson(res, 200, { ok: true, state: coreClient.getSnapshot() })
    },
  }))

  ctx.effect(() => () => {
    bridge.dispose()
    coreClient.dispose()
  })
}
