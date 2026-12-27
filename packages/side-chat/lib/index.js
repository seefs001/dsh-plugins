import { BtwRuntime, readJsonBody } from './btw.js'

export const name = 'side-chat'
export const inject = ['webServer', 'connection', 'llm', 'sessions', 'sessionController']
export const BTW_PATH = '/side-chat/btw'

function sendJson(res, status, payload, headers = {}) {
  if (res.destroyed || res.writableEnded) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers,
  })
  res.end(JSON.stringify(payload))
}

export function apply(ctx) {
  const runtime = new BtwRuntime(ctx)
  const lifetime = new AbortController()
  const active = new Set()

  ctx.on('workspace/session-archived', ({ sessionId }) => {
    runtime.disposeSession(sessionId)
  })
  ctx.on('workspace/session-stop', request => {
    for (const sessionId of request?.sessionIds ?? []) runtime.disposeSession(sessionId)
  })
  ctx.on('workspace/session-deleted', request => {
    for (const sessionId of request?.sessionIds ?? []) runtime.disposeSession(sessionId)
  })

  ctx.effect(() => async () => {
    lifetime.abort()
    await Promise.allSettled(active)
    runtime.clearAll()
  }, 'side-chat: btw runtime lifecycle')

  const rejected = (res, peer) => {
    if (peer?.principal?.kind === 'owner') return false
    res.writeHead(peer === undefined ? 401 : 403)
    res.end()
    return true
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: BTW_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method === 'GET') {
        try {
          const url = new URL(req.url ?? '/', 'http://localhost')
          const sessionId = url.searchParams.get('sessionId') ?? ''
          sendJson(res, 200, { thread: runtime.getThread(sessionId) })
        } catch (error) {
          sendJson(res, 400, { message: error?.message ?? String(error) })
        }
        return
      }
      if (req.method !== 'POST') {
        sendJson(res, 405, { message: 'GET or POST only' }, { allow: 'GET, POST' })
        return
      }
      const controller = new AbortController()
      const onClose = () => { if (!res.writableEnded) controller.abort() }
      res.on('close', onClose)
      const sendLine = payload => {
        if (!res.destroyed && !res.writableEnded) res.write(`${JSON.stringify(payload)}\n`)
      }
      let task
      try {
        const body = await readJsonBody(req)
        const action = body?.action ?? 'ask'
        if (action === 'reset') {
          sendJson(res, 200, runtime.reset(body.sessionId))
          return
        }
        if (action !== 'ask') {
          sendJson(res, 400, { message: `Unknown action "${String(action)}"` })
          return
        }
        res.writeHead(200, {
          'content-type': 'application/x-ndjson; charset=utf-8',
          'cache-control': 'no-store',
          'x-accel-buffering': 'no',
        })
        const signal = AbortSignal.any([controller.signal, lifetime.signal])
        task = runtime.ask(body, signal, sendLine)
        active.add(task)
        await task
      } catch (error) {
        if (!res.headersSent) {
          sendJson(res, 400, { message: error?.message ?? String(error) })
        } else {
          sendLine({ type: 'error', message: error?.message ?? String(error) })
        }
      } finally {
        if (task) active.delete(task)
        res.off('close', onClose)
        if (!res.destroyed && !res.writableEnded) res.end()
      }
    },
  }), 'side-chat: /btw HTTP route')
}
