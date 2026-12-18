import { randomUUID } from 'node:crypto'

export const name = 'message-edit'
export const inject = ['webServer', 'connection', 'sessionController', 'sessionQuery', 'sessions']
export const OP_PATH = '/message-edit/op'
const MAX_TEXT = 1_000_000

const isText = block => block?.type === 'text'
const textOf = content => (content ?? []).filter(isText).map(b => b.text).join('\n\n')
const isReplace = event => event.surfaceOp !== undefined && event.surfaceOp !== 'append'

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}

function checkText(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('The edited message must not be empty')
  if (value.length > MAX_TEXT) throw new Error(`The edited message exceeds ${MAX_TEXT} characters`)
  return value
}

export function editedContent(content, text) {
  const out = []
  let placed = false
  for (const block of content ?? []) {
    if (!isText(block)) { out.push(block); continue }
    if (!placed) { out.push({ type: 'text', text }); placed = true }
  }
  if (!placed) out.unshift({ type: 'text', text })
  return out
}

const sameMessage = (event, messageId) => event.type === 'user/message'
  && event.data.source?.kind === 'user' && event.data.id === messageId
const isEmptyRetryMessage = message => message?.source?.kind === 'retry' && (message.content?.length ?? 0) === 0
const replayId = rpcId => `message-edit:replay:${rpcId}`
const isEditReplay = message => message?.source?.kind === 'user' && message.id === replayId(message.source.rpcId)
const isEmptyRetryEvent = event => event.type === 'user/message' && isEmptyRetryMessage(event.data)
const isSeqInRanges = (seq, ranges) => typeof seq === 'number' && ranges.some(([after, before]) => seq > after && seq < before)

function scanSession(events) {
  const edited = Object.create(null)
  const hiddenRanges = []
  const hiddenSeqs = []
  const surface = []
  const surfaceToMeta = new Map()
  let awaitingEditRetry = false
  let pendingTailEdit = null
  let currentTurnStartSeq = -1
  let currentTurnHasUserOrRetry = false
  let lastCompletedTurnSeq = -1
  let latestTurnError = null
  for (const e of events) {
    if (e.type === 'turn/start') {
      currentTurnStartSeq = e.seq
      currentTurnHasUserOrRetry = false
      latestTurnError = null
      continue
    }
    if (e.type === 'turn/end') {
      const reason = e.data?.reason
      if (reason?.kind === 'error') {
        latestTurnError = {
          errorSeq: e.seq,
          turnStartSeq: currentTurnStartSeq,
          hadUserOrRetry: currentTurnHasUserOrRetry,
          code: typeof reason.error?.code === 'string' ? reason.error.code : 'UNKNOWN',
          message: typeof reason.error?.message === 'string' ? reason.error.message : '',
        }
      } else {
        latestTurnError = null
        if (reason?.kind === 'completed' || reason?.kind === 'max-tokens') lastCompletedTurnSeq = e.seq
      }
      continue
    }
    if (e.type === 'agent/inbox/spliced') {
      if (pendingTailEdit && (e.data.inserted ?? []).some(m => isEmptyRetryMessage(m) || isEditReplay(m))) {
        hiddenRanges.push([pendingTailEdit.originalSeq, pendingTailEdit.replaceSeq])
        pendingTailEdit = null
        awaitingEditRetry = true
      }
      continue
    }
    if (e.surfaceOp === 'append') {
      surface.push(e.seq)
      if (e.type === 'user/message' && e.data.source?.kind === 'user') {
        const text = textOf(e.data.content)
        surfaceToMeta.set(e.seq, { messageId: e.data.id, originalSeq: e.seq, currentSeq: e.seq, originalText: text, text })
        currentTurnHasUserOrRetry = true
        latestTurnError = null
        awaitingEditRetry = false
        pendingTailEdit = null
      } else if (isEmptyRetryEvent(e)) {
        currentTurnHasUserOrRetry = true
        if (awaitingEditRetry || pendingTailEdit) {
          if (pendingTailEdit) {
            hiddenRanges.push([pendingTailEdit.originalSeq, pendingTailEdit.replaceSeq])
            pendingTailEdit = null
          }
          hiddenSeqs.push(e.seq)
          awaitingEditRetry = false
        }
      } else if (e.type === 'assistant/message') {
        awaitingEditRetry = false
        pendingTailEdit = null
      }
    } else if (isReplace(e)) {
      const startIdx = surface.indexOf(e.surfaceOp.startSeq)
      const endIdx = surface.indexOf(e.surfaceOp.endSeq)
      const shadowed = startIdx >= 0 && endIdx >= startIdx
        ? surface.slice(startIdx, endIdx + 1)
        : (e.sourceEventSeqs ?? [])
      const clearedTail = startIdx >= 0 && endIdx === surface.length - 1
      if (startIdx >= 0 && endIdx >= startIdx) surface.splice(startIdx, endIdx - startIdx + 1, e.seq)
      let editMeta = null
      for (const seq of shadowed) {
        const meta = surfaceToMeta.get(seq)
        if (meta === undefined) continue
        surfaceToMeta.delete(seq)
        if (seq === e.surfaceOp.startSeq && sameMessage(e, meta.messageId)) {
          const nextText = textOf(e.data.content)
          const updatedMeta = { ...meta, currentSeq: e.seq, text: nextText }
          surfaceToMeta.set(e.seq, updatedMeta)
          if (nextText !== meta.originalText || edited[meta.messageId] !== undefined) {
            edited[meta.messageId] = { text: nextText, originalText: meta.originalText, inContext: true, time: e.time }
          }
          editMeta = updatedMeta
        } else if (edited[meta.messageId]) edited[meta.messageId].inContext = false
      }
      if (editMeta) {
        if (shadowed.length > 1) {
          hiddenRanges.push([editMeta.originalSeq, e.seq])
          awaitingEditRetry = true
          pendingTailEdit = null
        } else if (clearedTail) {
          pendingTailEdit = { originalSeq: editMeta.originalSeq, replaceSeq: e.seq }
          awaitingEditRetry = false
        }
      }
    }
  }
  const inContextUsers = []
  for (const seq of surface) {
    const meta = surfaceToMeta.get(seq)
    if (meta !== undefined) inContextUsers.push(meta)
  }
  const inContextUserIds = inContextUsers.map(meta => meta.messageId)
  const userSnippets = Object.create(null)
  for (const meta of inContextUsers) {
    const clean = String(meta.text ?? '').replace(/\s+/g, ' ').trim()
    userSnippets[meta.messageId] = clean.length > 120 ? `${clean.slice(0, 120)}…` : clean
  }
  const lastUser = inContextUsers.at(-1) ?? null
  let latestFailure = null
  if (latestTurnError !== null && !isSeqInRanges(latestTurnError.errorSeq, hiddenRanges)) {
    const canRetry = lastUser !== null
      && lastUser.originalSeq < latestTurnError.errorSeq
      && (latestTurnError.hadUserOrRetry || lastUser.currentSeq > lastCompletedTurnSeq)
    if (canRetry) {
      latestFailure = {
        errorSeq: latestTurnError.errorSeq,
        code: latestTurnError.code,
        message: latestTurnError.message,
        lastUserMessageId: lastUser.messageId,
        messageText: lastUser.text,
        canRetry: true,
      }
    }
  }
  return {
    edited,
    hiddenRanges,
    hiddenSeqs,
    inContextUserIds,
    userSnippets,
    lastUserMessageId: lastUser?.messageId ?? null,
    latestFailure,
  }
}

export function locate(events, messageId) {
  const index = events.findIndex(e => sameMessage(e, messageId) && e.surfaceOp === 'append')
  if (index < 0) throw new Error('The message no longer exists in this session')
  const original = events[index]
  let current = original
  let inContext = true
  let edits = 0
  for (let i = index + 1; i < events.length; i++) {
    const e = events[i]
    if (!isReplace(e) || !e.sourceEventSeqs?.includes(current.seq)) continue
    const op = e.surfaceOp
    if (sameMessage(e, messageId) && op.startSeq === current.seq) {
      current = e
      edits++
    } else {
      inContext = false
      break
    }
  }
  return { index, original, current, inContext, edits }
}

export function forkBoundary(events, index) {
  let start = -1
  for (let i = index - 1; i >= 0; i--) if (events[i].type === 'turn/end') { start = i; break }
  let boundary = start >= 0 ? events[start].seq : null
  for (let i = start + 1; i < index; i++) {
    const e = events[i]
    if (e.type === 'turn/start' || e.type === 'agent/inbox/spliced' || (e.type === 'user/message' && e.surfaceOp === 'append')) break
    boundary = e.seq
  }
  return boundary
}

export class MessageEdit {
  constructor(ctx) { this.ctx = ctx }

  async events(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) throw new Error('sessionId is required')
    return (await this.ctx.sessionQuery.readSession(sessionId)).events
  }

  async agent(sessionId) {
    const result = await this.ctx.sessionController.resolveAgent(sessionId)
    if ('error' in result) throw new Error(`Session unavailable: ${result.error?.message ?? result.error?.code ?? 'unknown'}`)
    return result.agent
  }

  async inspect({ sessionId, messageId }) {
    const events = await this.events(sessionId)
    const found = locate(events, messageId)
    const state = scanSession(events)
    const idx = state.inContextUserIds.indexOf(messageId)
    return {
      text: textOf(found.current.data.content),
      originalText: textOf(found.original.data.content),
      edits: found.edits,
      inContext: found.inContext,
      laterUserCount: idx >= 0 ? state.inContextUserIds.length - 1 - idx : 0,
    }
  }

  async list({ sessionId }) {
    return scanSession(await this.events(sessionId))
  }

  async applyRewrite({ sessionId, messageId, text, clearLater = true, autoContinue = clearLater, keepText = false }) {
    if (!keepText) checkText(text)
    if (typeof clearLater !== 'boolean') throw new Error('clearLater must be a boolean')
    if (typeof autoContinue !== 'boolean') throw new Error('autoContinue must be a boolean')
    if (autoContinue && !clearLater) throw new Error('autoContinue requires clearLater')
    const agent = await this.agent(sessionId)
    const session = agent.session
    if (!session || typeof agent.runMaintenance !== 'function') throw new Error('This session cannot be edited in place')
    let task
    try {
      task = agent.runMaintenance(async () => {
        const events = await this.events(sessionId)
        let targetId = messageId
        if (!targetId) {
          const state = scanSession(events)
          targetId = state.lastUserMessageId
          if (!targetId) throw new Error('There is no user message in context to retry')
        }
        const found = locate(events, targetId)
        if (!found.inContext) throw new Error('This message was compacted or cleared and is no longer in the model context')
        const nodes = session.surface.nodes
        const index = nodes.indexOf(found.current.seq)
        if (index < 0) throw new Error('This message is no longer in the model context')
        const nextText = keepText ? textOf(found.current.data.content) : text
        const replaced = clearLater ? nodes.slice(index) : [found.current.seq]
        if (!keepText && textOf(found.current.data.content) === nextText && replaced.length === 1 && !autoContinue) {
          return { messageId: targetId, seq: found.current.seq, originalSeq: found.original.seq, unchanged: true, cleared: false, continued: false }
        }
        const nextContent = keepText ? found.current.data.content : editedContent(found.current.data.content, nextText)
        const data = deepFreeze(structuredClone({ ...found.current.data, content: nextContent }))
        const event = session.append('user/message', data, {
          surfaceOp: { op: 'replace', startSeq: found.current.seq, endSeq: replaced.at(-1) },
          sourceEventSeqs: replaced,
        })
        await this.ctx.sessions.flush(session).catch(error => this.ctx.logger.warn(`message-edit flush: ${error.message}`))
        let continuationRpcId
        if (autoContinue) {
          const { clientTimeZone } = found.original.data.source
          continuationRpcId = randomUUID()
          // external: DSH tool-skill scans claimed user input, not the rewritten session surface.
          const continuation = deepFreeze({
            role: 'user',
            id: replayId(continuationRpcId),
            content: data.content.filter(isText),
            source: { kind: 'user', rpcId: continuationRpcId, ...(clientTimeZone ? { clientTimeZone } : {}) },
          })
          agent.followup(continuation)
          if (agent.inbox?.nextTurn?.length > 1
            && agent.inbox.nextTurn.at(-1)?.id === continuation.id
            && typeof agent.inbox.remove === 'function'
            && typeof agent.inbox.splice === 'function') {
            agent.inbox.remove(continuation.id)
            agent.inbox.splice('next-turn', 0, 0, [continuation])
          }
        }
        return {
          messageId: targetId,
          seq: event.seq,
          originalSeq: found.original.seq,
          cleared: clearLater,
          continued: autoContinue,
          ...(continuationRpcId ? { continuationRpcId } : {}),
        }
      })
    } catch (error) {
      throw new Error(`The agent is busy; stop it or wait until it finishes (${error.message})`, { cause: error })
    }
    return await task
  }

  rewrite({ sessionId, messageId, text, clearLater = true, autoContinue = clearLater }) {
    return this.applyRewrite({ sessionId, messageId, text, clearLater, autoContinue, keepText: false })
  }

  retry({ sessionId, messageId }) {
    return this.applyRewrite({ sessionId, messageId, clearLater: true, autoContinue: true, keepText: true })
  }

  async fork({ sessionId, messageId, title }) {
    const controller = this.ctx.sessionController
    let childId
    try {
      if (typeof controller.forkSession === 'function') {
        const result = await controller.forkSession(sessionId, () => ({
          cut: { kind: 'message-before', messageId },
        }), 'session')
        childId = result.sessionId
      } else {
        const events = await this.events(sessionId)
        const atSeq = forkBoundary(events, locate(events, messageId).index)
        if (atSeq === null) return { unavailable: true }
        const result = await controller.fork({ sessionId, atSeq })
        childId = result.sessionId
      }
      if (title) await controller.rename({ sessionId: childId, title })
      return { childId }
    } catch (error) {
      if (error.code === 'session/fork-unavailable') return { unavailable: true }
      if (error.code === 'session/workspace-attach-failed' || error.code === 'session/fork-start-failed') {
        childId = error.details.sessionId
      }
      if (childId) return { childId, error: error.message }
      throw error
    }
  }

  async send({ sessionId, sourceSessionId, messageId, text }) {
    checkText(text)
    const found = locate(await this.events(sourceSessionId), messageId)
    const agent = await this.agent(sessionId)
    const original = found.original.data
    // external: dsh session fork copies queued inbox items from the parent turn
    for (const item of [...(agent.inbox?.nextTurn ?? []), ...(agent.inbox?.nextStep ?? [])]) {
      if (item.id === original.id || (typeof original.source.rpcId === 'string' && item.source?.rpcId === original.source.rpcId)) agent.inbox.remove(item.id)
    }
    const { clientTimeZone } = original.source
    const message = deepFreeze(structuredClone({
      role: 'user',
      id: randomUUID(),
      content: editedContent(original.content, text),
      source: { kind: 'user', rpcId: randomUUID(), ...(clientTimeZone ? { clientTimeZone } : {}) },
    }))
    try {
      await agent.followup(message)
    } catch (error) {
      throw Object.assign(new Error(error.message, { cause: error }), { sendUnknown: true })
    }
    return { sessionId }
  }

  run(op) {
    switch (op?.action) {
      case 'inspect': return this.inspect(op)
      case 'list': return this.list(op)
      case 'rewrite': return this.rewrite(op)
      case 'retry':
      case 'retry_last': return this.retry(op)
      case 'fork': return this.fork(op)
      case 'send': return this.send(op)
      default: throw new Error('Unknown message-edit action')
    }
  }
}

async function readBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.byteLength
    if (bytes > 4 * 1024 * 1024) throw new Error('Request body is too large')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function apply(ctx) {
  const service = new MessageEdit(ctx)
  ctx.on('agent/pre-step', async (_, next) => {
    const decision = await next()
    if (decision.kind !== 'enter' || !decision.messages.some(isEditReplay)) return decision
    // external: DSH appends admitted messages to the surface, which already contains the edit.
    return { ...decision, messages: decision.messages.map(message => isEditReplay(message)
      ? { ...message, content: [], source: { ...message.source, kind: 'retry' } }
      : message) }
  })
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact', path: OP_PATH,
    handler: async (req, res, peer) => {
      if (peer?.principal?.kind !== 'owner') {
        res.writeHead(peer === undefined ? 401 : 403)
        res.end()
        return
      }
      if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }); res.end(); return }
      let status = 200
      let body
      try {
        body = { ok: true, value: await service.run(await readBody(req)) }
      } catch (error) {
        status = 400
        body = { ok: false, message: error.message, sendUnknown: error.sendUnknown }
      }
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      res.end(JSON.stringify(body))
    },
  }), 'message-edit: owner HTTP operations')
}
