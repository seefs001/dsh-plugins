import { attachDshFsHostRuntime } from './dsh-fs.js'
import {
  createSnippetStore,
  isRecord,
  MAX_BODY_BYTES,
  MAX_ITEMS,
  SnippetLimitError,
  normalizeItem,
  normalizeState,
} from './store.js'

export const name = 'prompt-shortcut'

export const STATE_PATH = '/prompt-shortcut/state'
export const OP_PATH = '/prompt-shortcut/op'

class InputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'InputError'
  }
}

export const DOMAIN_SPEC = {
  name: 'prompt_shortcut',
  version: 1,
  global: {
    schema: {
      parse: normalizeState,
      safeParse(value) {
        try { return { success: true, data: normalizeState(value) } } catch (error) { return { success: false, error } }
      },
    },
    initial: { version: 1, items: [], sampleHidden: false },
  },
  tables: {},
}

function applyImportOp(state, op) {
  const incoming = Array.isArray(op.items) ? op.items.map(normalizeItem).filter(Boolean) : []
  const byId = new Map(state.items.map(r => [r.id, r]))
  const merged = [...state.items]
  let added = 0
  let skipped = 0
  for (const item of incoming) {
    if (byId.has(item.id) || merged.length >= MAX_ITEMS) {
      skipped += 1
      continue
    }
    byId.set(item.id, item)
    merged.push(item)
    added += 1
  }
  const sampleHidden = typeof op.sampleHidden === 'boolean' ? op.sampleHidden : state.sampleHidden
  return { state: { ...state, items: merged, sampleHidden }, summary: { added, skipped } }
}

function applyOp(state, op) {
  if (!isRecord(op) || typeof op.action !== 'string') throw new InputError('Invalid operation')
  if (op.action === 'upsert') {
    const item = normalizeItem(op.item)
    if (!item) throw new InputError('Invalid snippet item')
    const idx = state.items.findIndex(r => r.id === item.id)
    if (idx >= 0) {
      const items = state.items.map((r, i) => (i === idx ? { ...r, title: item.title, body: item.body } : r))
      return { ...state, items }
    }
    const items = [item, ...state.items]
    return { ...state, items }
  }
  if (op.action === 'remove') {
    if (typeof op.id !== 'string' || !op.id) throw new InputError('id is required')
    const items = state.items.filter(r => r.id !== op.id)
    return { ...state, items }
  }
  if (op.action === 'restore') {
    const item = normalizeItem(op.item)
    if (!item) throw new InputError('Invalid snippet item')
    if (state.items.some(r => r.id === item.id)) return state
    const rawIndex = Number.isInteger(op.index) ? op.index : 0
    const index = Math.max(0, Math.min(rawIndex, state.items.length))
    const items = state.items.toSpliced(index, 0, item)
    return { ...state, items }
  }
  if (op.action === 'pin') {
    if (typeof op.id !== 'string' || !op.id) throw new InputError('id is required')
    const pinnedAt = op.pinned ? Date.now() : 0
    const items = state.items.map(r => (r.id === op.id ? { ...r, pinnedAt } : r))
    return { ...state, items }
  }
  if (op.action === 'touch') {
    if (typeof op.id !== 'string' || !op.id) throw new InputError('id is required')
    const usedAt = Date.now()
    const items = state.items.map(r => (r.id === op.id ? { ...r, usedAt } : r))
    return { ...state, items }
  }
  if (op.action === 'sample') {
    return { ...state, sampleHidden: op.hidden === true }
  }
  if (op.action === 'import') {
    return applyImportOp(state, op).state
  }
  throw new InputError(`Unsupported action: ${op.action}`)
}

function sendJson(res, status, value, headers = {}) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers,
  })
  res.end(JSON.stringify(value))
}

async function readJsonBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.byteLength
    if (bytes > MAX_BODY_BYTES) throw new InputError('Request body is too large')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new InputError('Invalid JSON body')
  }
}

async function openDomain(storageDomain) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await storageDomain.open(DOMAIN_SPEC)
    } catch (error) {
      if (attempt >= 20 || (error?.code !== 'already-open' && !/already open|lock|busy/i.test(String(error?.message ?? error)))) throw error
      await new Promise(resolve => setTimeout(resolve, 60 * (attempt + 1)))
    }
  }
}

export function apply(ctx) {
  const bus = attachDshFsHostRuntime(ctx)

  ctx.inject(['storageDomain', 'webServer'], scope => {
    let closed = false
    const store = createSnippetStore({ bus, logger: ctx.logger })
    const ready = (async () => {
      const domain = await openDomain(scope.storageDomain)
      if (closed) return domain
      await store.init(domain)
      return domain
    })()
    ready.catch(error => ctx.logger?.warn?.(`prompt-shortcut: cannot initialize storage: ${error?.message ?? error}`))

    scope.effect(() => async () => {
      closed = true
      await store.dispose()
      const domain = await ready.catch(() => null)
      await domain?.close()
    }, 'prompt-shortcut: storage')

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: STATE_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          sendJson(res, peer === undefined ? 401 : 403, { message: 'Unauthorized' })
          return
        }
        if (req.method !== 'GET') {
          sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
          return
        }
        try {
          await ready
          sendJson(res, 200, await store.readState())
        } catch (error) {
          sendJson(res, 503, { message: `storage unavailable: ${error instanceof Error ? error.message : String(error)}` })
        }
      },
    }), 'prompt-shortcut: state route')

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: OP_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          sendJson(res, peer === undefined ? 401 : 403, { message: 'Unauthorized' })
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
          return
        }
        try {
          await ready
          const body = await readJsonBody(req)
          let summary = null
          const next = await store.mutate(state => {
            if (isRecord(body) && body.action === 'import') {
              const result = applyImportOp(state, body)
              summary = result.summary
              return result.state
            }
            if (body?.action === 'remove') {
              const index = state.items.findIndex(item => item.id === body.id)
              if (index < 0) throw new InputError('Snippet not found')
              summary = { removed: { row: state.items[index], index } }
            }
            return applyOp(state, body)
          })
          sendJson(res, 200, summary ? { ...next, ...summary } : next)
        } catch (error) {
          if (error instanceof SnippetLimitError) {
            sendJson(res, 409, { code: 'snippet_limit', message: error.message })
            return
          }
          sendJson(res, error instanceof InputError ? 400 : 500, { message: error instanceof Error ? error.message : String(error) })
        }
      },
    }), 'prompt-shortcut: op route')
  })
}
