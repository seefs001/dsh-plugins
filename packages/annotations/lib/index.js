import { randomUUID } from 'node:crypto'
import { readFile, realpath, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve as resolvePath, sep } from 'node:path'
import {
  annotationsViewDir,
  getDshHomeDir,
  safePathSegment,
  writeSessionProjection,
  writeTurnBatchSnapshot,
} from './dsh-fs.js'
import {
  DOMAIN_SPEC,
  INLINE_THRESHOLD_BYTES,
  MAX_PER_SESSION,
  OpError,
  applyReceipt,
  applyOp,
  formatAnnotationsContext,
  formatAnnotationsPointer,
  getSessionItems,
  markConsumed,
  pendingDraftItems,
  validSessionId,
} from './state.js'

export const name = 'annotations'
export const inject = ['storageDomain', 'webServer', 'connection']

export const STATE_PATH = '/annotations/state'
export const OP_PATH = '/annotations/op'
export const SOURCE_KIND = 'annotations'

const MAX_BODY_BYTES = 128 * 1024
const MAX_STALE_CHECK_BYTES = 512 * 1024
const MAX_UNDO_BATCHES = 32
const UNDO_TTL_MS = 60_000

function withPreview(result) {
  const pending = result.items.filter(item => item.status === 'draft' && item.enabled)
  const included = formatAnnotationsContext(pending)?.annotationIds ?? []
  return { ...result, included }
}

async function annotateOutdatedItems(items, cwd, signal) {
  if (!cwd || !Array.isArray(items) || items.length === 0) return items
  let realRoot
  try {
    realRoot = await realpath(resolvePath(cwd))
  } catch {
    return items
  }
  const cache = new Map()
  const out = []
  for (const item of items) {
    if (signal?.aborted) return out.concat(items.slice(out.length))
    const anchor = item?.anchor
    if (anchor?.kind !== 'git-diff' || anchor.source !== 'local' || anchor.side !== 'R' || !anchor.path || !anchor.snippet) {
      out.push(item)
      continue
    }
    const snippet = anchor.snippet.trim()
    if (!snippet) {
      out.push(item)
      continue
    }
    const target = isAbsolute(anchor.path) ? resolvePath(anchor.path) : resolvePath(cwd, anchor.path)
    let text = cache.get(target)
    if (text === undefined) {
      try {
        const realTarget = await realpath(target)
        const rel = relative(realRoot, realTarget)
        if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
          text = null
        } else {
          const info = await stat(realTarget)
          if (!info.isFile() || info.size > MAX_STALE_CHECK_BYTES) {
            text = null
          } else {
            const buf = await readFile(realTarget)
            text = buf.byteLength <= MAX_STALE_CHECK_BYTES ? buf.toString('utf8').replace(/\r\n?/g, '\n') : null
          }
        }
      } catch {
        text = null
      }
      cache.set(target, text)
    }
    if (text !== null && !text.includes(snippet)) {
      out.push({ ...item, status: 'outdated' })
    } else {
      out.push(item)
    }
  }
  return out
}

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const child of Object.values(value)) deepFreeze(child)
  return value
}

function buildInjectedMessage(formatted, turn, pending) {
  return deepFreeze(structuredClone({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: formatted.text }],
    source: {
      kind: SOURCE_KIND,
      form: 'notice',
      summary: formatted.summary,
      annotationIds: formatted.annotationIds,
      annotationVersions: Object.fromEntries(pending.map(item => [item.id, item.updatedAt])),
      ...(Number.isInteger(turn) && turn > 0 ? { turn } : {}),
    },
  }))
}

function sendJson(res, status, payload, headers = {}) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(JSON.stringify(payload))
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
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

function sessionIdFromQuery(req) {
  try {
    const url = new URL(req.url ?? '', 'http://localhost')
    return url.searchParams.get('sessionId') ?? ''
  } catch {
    return ''
  }
}

export function apply(ctx) {
  let closed = false
  let tail = Promise.resolve()
  const undoBatches = new Map()
  const ready = openDomain(ctx)
  ready.catch(error => ctx.logger?.warn?.(`annotations: cannot open storage: ${error?.message ?? error}`))

  ctx.on('workspace/session-deleted', request => {
    const ids = (Array.isArray(request?.sessionIds) ? request.sessionIds : [])
      .map(id => (typeof id === 'string' ? id.trim() : ''))
      .filter(Boolean)
    if (ids.length === 0 || closed) return
    const task = tail.then(async () => {
      if (closed) return
      const domain = await ready
      const current = domain.global.get()
      let changed = false
      const sessions = { ...current.sessions }
      for (const sid of ids) {
        if (sid in sessions) {
          delete sessions[sid]
          changed = true
        }
        for (const [token, undo] of undoBatches) {
          if (undo.sessionId === sid) undoBatches.delete(token)
        }
      }
      if (changed) await domain.global.set({ ...current, sessions })
    })
    tail = task.catch(() => {})
  })

  ctx.effect(() => async () => {
    closed = true
    await tail
    undoBatches.clear()
    const domain = await ready.catch(() => null)
    await domain?.close()
  }, 'annotations: storage domain')

  const syncSessionProjection = async (sessionId, state, fallbackUpdatedAt = 0) => {
    const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
    if (!validSessionId(sid)) return
    const bucket = state.sessions[sid]
    const allItems = getSessionItems(state, sid).slice(0, MAX_PER_SESSION)
    const pendingItems = pendingDraftItems(state, sid)
    const updatedAt = bucket?.updatedAt ?? fallbackUpdatedAt
    try {
      await writeSessionProjection({ sessionId: sid, pendingItems, allItems, updatedAt })
    } catch (error) {
      ctx.logger?.warn?.(`annotations: failed to write read-only view: ${error?.message ?? error}`)
    }
  }

  const run = op => {
    const task = tail.then(async () => {
      if (closed) throw new OpError('annotations plugin is unloading')
      const domain = await ready
      const current = domain.global.get()
      const now = Date.now()
      const undo = undoBatches.get(op?.undoToken)
      let initialSeq = 1
      if (op?.action === 'add' && validSessionId(op.sessionId)) {
        const sessionId = op.sessionId.trim()
        for (const batch of undoBatches.values()) {
          if (batch.sessionId === sessionId) initialSeq = Math.max(initialSeq, batch.nextSeq)
        }
      }
      const { state, result } = applyOp(current, op, now, { undo, initialSeq })
      if (state !== current) {
        await domain.global.set(state)
        const sid = result.sessionId
        if (op.action === 'restore') undoBatches.delete(op.undoToken)
        if (op.action === 'remove' || op.action === 'clear') {
          const bucket = current.sessions[sid]
          const kept = new Set(result.items.map(item => item.id))
          const indices = bucket.items.flatMap((item, i) => kept.has(item.id) ? [] : [i])
          const token = randomUUID()
          if (undoBatches.size >= MAX_UNDO_BATCHES) undoBatches.delete(undoBatches.keys().next().value)
          undoBatches.set(token, { sessionId: sid, nextSeq: bucket.nextSeq, indices, items: indices.map(i => bucket.items[i]) })
          setTimeout(() => undoBatches.delete(token), UNDO_TTL_MS).unref()
          result.undoToken = token
          result.removedCount = indices.length
        }
        await syncSessionProjection(sid, state, result.updatedAt)
      }
      return withPreview(result)
    })
    tail = task.catch(() => {})
    return task
  }

  const consumeIds = (sessionId, ids, turn, versions) => {
    const task = tail.then(async () => {
      if (closed) return
      const domain = await ready
      const current = domain.global.get()
      const sid = sessionId.trim()
      const next = markConsumed(current, sid, ids, turn, versions)
      if (next !== current) {
        await domain.global.set(next)
        await syncSessionProjection(sid, next, next.sessions[sid]?.updatedAt ?? Date.now())
      }
      for (const undo of undoBatches.values()) {
        if (undo.sessionId === sid) undo.items = applyReceipt(undo.items, ids, turn, versions)
      }
    })
    tail = task.catch(() => {})
    return task
  }

  const readPendingForPreStep = sessionId => {
    const task = tail.then(async () => {
      if (closed) return []
      const domain = await ready
      const state = domain.global.get()
      const pending = pendingDraftItems(state, sessionId)
      if (pending.length > 0) {
        const sid = sessionId.trim()
        await syncSessionProjection(sid, state, state.sessions[sid]?.updatedAt ?? 0)
      }
      return pending
    })
    tail = task.catch(() => {})
    return task
  }

  ctx.on('session/event', (session, event) => {
    if (event?.type !== 'user/message') return
    const source = event.data?.source
    if (source?.kind !== SOURCE_KIND || !Array.isArray(source.annotationIds) || source.annotationIds.length === 0) return
    const sessionId = typeof session?.id === 'string' ? session.id : ''
    if (!sessionId) return
    void consumeIds(sessionId, source.annotationIds, source.turn, source.annotationVersions)
  }, { global: true })

  ctx.on('agent/pre-step', async ({ agent, turn, signal }, next) => {
    const decision = await next()
    if (decision.kind === 'reject' || signal?.aborted) return decision
    if (!Array.isArray(decision.messages) || decision.messages.length === 0) return decision
    if (decision.messages.some(message => message?.source?.kind === SOURCE_KIND)) return decision
    const firstUserIndex = decision.messages.findIndex(message => message?.source?.kind === 'user')
    if (firstUserIndex < 0) return decision

    const sessionId = typeof agent?.session?.id === 'string'
      ? agent.session.id
      : (typeof agent?.id === 'string' ? agent.id : '')
    if (!validSessionId(sessionId)) return decision

    let pending = []
    try {
      if (closed || signal?.aborted) return decision
      pending = await readPendingForPreStep(sessionId)
      if (closed || signal?.aborted) return decision
    } catch {
      return decision
    }
    if (pending.length === 0) return decision

    const cwd = ctx.get?.('workingDirectory')?.get?.(agent?.session) ?? agent?.session?.header?.cwd ?? ''
    const checked = await annotateOutdatedItems(pending, cwd, signal)
    if (closed || signal?.aborted) return decision

    const formatted = formatAnnotationsContext(checked, turn)
    if (!formatted) return decision

    const includedIds = new Set(formatted.annotationIds)
    const batchItems = checked.filter(item => includedIds.has(item.id))
    let snapshot = null
    try {
      snapshot = await writeTurnBatchSnapshot({ sessionId, turn, items: batchItems })
    } catch (error) {
      ctx.logger?.warn?.(`annotations: failed to write batch snapshot: ${error?.message ?? error}`)
    }
    if (closed || signal?.aborted) return decision

    const inlineBytes = Buffer.byteLength(formatted.text, 'utf8')
    const text = inlineBytes > INLINE_THRESHOLD_BYTES && snapshot
      ? formatAnnotationsPointer(batchItems, snapshot.batch, snapshot.path)
      : formatted.text

    const injected = buildInjectedMessage({ ...formatted, text }, turn, pending)
    const messages = [
      ...decision.messages.slice(0, firstUserIndex),
      injected,
      ...decision.messages.slice(firstUserIndex),
    ]
    return { ...decision, messages }
  })

  const rejected = (res, peer) => {
    if (peer?.principal?.kind === 'owner') return false
    res.statusCode = peer === undefined ? 401 : 403
    res.end()
    return true
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      const sessionId = sessionIdFromQuery(req)
      if (!validSessionId(sessionId)) return sendJson(res, 400, { message: 'sessionId query parameter is required' })
      try {
        await tail
        const domain = await ready
        const state = domain.global.get()
        const bucket = state.sessions[sessionId.trim()]
        sendJson(res, 200, withPreview({
          sessionId: sessionId.trim(),
          items: getSessionItems(state, sessionId),
          updatedAt: bucket?.updatedAt ?? 0,
        }))
      } catch (error) {
        sendJson(res, 503, { message: `storage unavailable: ${error?.message ?? error}` })
      }
    },
  }), `annotations: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OP_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
      const raw = await readBody(req)
      if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
      let op = null
      try { op = JSON.parse(raw) } catch {}
      try {
        sendJson(res, 200, await run(op))
      } catch (error) {
        sendJson(res, error instanceof OpError ? 400 : 500, { message: error?.message ?? String(error) })
      }
    },
  }), `annotations: POST ${OP_PATH}`)
}

export {
  annotationsViewDir,
  getDshHomeDir,
  safePathSegment,
}

export {
  ACTIONS,
  DOMAIN_SPEC,
  INLINE_THRESHOLD_BYTES,
  OpError,
  applyOp,
  formatAnnotationsContext,
  formatAnnotationsPointer,
  getSessionItems,
  markConsumed,
  pendingDraftItems,
  summarizeAnnotationIntents,
} from './state.js'
