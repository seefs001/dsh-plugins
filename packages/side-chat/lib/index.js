import { BtwRuntime, readJsonBody } from './btw.js'

export const name = 'side-chat'
export const inject = ['webServer', 'connection', 'llm', 'sessions', 'sessionController']
export const BTW_PATH = '/side-chat/btw'

const SIDE_CHAT_PREFIX = 'sc.'
const SIDE_CHAT_GUIDANCE = [
  '## Side Chat Session',
  'This conversation is a Side Chat attached to a main DSH conversation. It shares the same workspace directory but keeps an independent message history.',
  '- Focus on answering the user\'s side question, explaining code or replies, and exploring ideas without disturbing the main conversation.',
  '- Do not modify workspace files or run mutating commands unless the user explicitly asks you to make changes in this side chat.',
].join('\n')

export function isSideChatSession(sessionId, header) {
  return header?.origin === 'side' || (typeof sessionId === 'string' && sessionId.startsWith(SIDE_CHAT_PREFIX))
}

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
  const prompt = ctx.get?.('systemPrompt')
  if (typeof prompt?.context === 'function') {
    ctx.effect(() => prompt.context({
      name: 'side-chat:scope',
      order: 70,
      interpolate: false,
      required: true,
      text: ({ agent, scope }) => {
        const session = (agent ?? scope)?.session
        return isSideChatSession(session?.id, session?.header) ? SIDE_CHAT_GUIDANCE : ''
      },
    }), 'side-chat: tail context guidance')
  } else if (typeof prompt?.section === 'function') {
    ctx.effect(() => prompt.section({
      name: 'side-chat:scope',
      order: 70,
      interpolate: false,
      replacement: '',
      retirement: 'This session is no longer constrained by side-chat rules.',
      text: ({ agent, scope }) => {
        const session = (agent ?? scope)?.session
        return isSideChatSession(session?.id, session?.header) ? SIDE_CHAT_GUIDANCE : ''
      },
    }), 'side-chat: section guidance fallback')
  }

  const runtime = new BtwRuntime(ctx)
  const lifetime = new AbortController()
  const active = new Set()

  ctx.on('session/disposed', session => {
    runtime.disposeSession(session?.id)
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
        if (action === 'sync_fork_model') {
          sendJson(res, 200, await runtime.syncForkModel(body.parentId, body.childId))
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
