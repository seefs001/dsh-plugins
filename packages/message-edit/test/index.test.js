import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import {
  MessageEdit,
  OP_PATH,
  apply,
  editedContent,
  forkBoundary,
  locate,
} from '../lib/index.js'

function userAppendEvent(seq, id, text, extraContent = [], sourceExtra = {}) {
  return {
    seq,
    time: 1000 + seq,
    type: 'user/message',
    surfaceOp: 'append',
    data: {
      id,
      role: 'user',
      content: [{ type: 'text', text }, ...extraContent],
      source: { kind: 'user', rpcId: `rpc-${id}`, ...sourceExtra },
    },
  }
}

function userReplaceEvent(seq, id, text, startSeq, endSeq, sourceEventSeqs) {
  return {
    seq,
    time: 2000 + seq,
    type: 'user/message',
    surfaceOp: { op: 'replace', startSeq, endSeq },
    sourceEventSeqs,
    data: {
      id,
      role: 'user',
      content: [{ type: 'text', text }],
      source: { kind: 'user', rpcId: `rpc-${id}` },
    },
  }
}

function createMessageEditHost(t, options = {}) {
  const routes = new Map()
  const listeners = new Map()
  const effects = []
  const warnings = []
  const sessionsEvents = new Map(Object.entries(options.eventsBySession ?? {}))
  const agents = new Map(Object.entries(options.agents ?? {}))
  const flushed = []
  const renamed = []
  const forkCalls = []

  const sessionController = {
    async resolveAgent(sessionId) {
      if (options.resolveError) return { error: options.resolveError }
      const agent = agents.get(sessionId)
      if (!agent) return { error: { code: 'not-found', message: 'missing session' } }
      return { agent }
    },
    ...(options.legacyFork
      ? {
          async fork(req) {
            forkCalls.push(req)
            if (options.forkError) throw options.forkError
            return { sessionId: options.forkedId ?? 'child-legacy' }
          },
        }
      : {
          async forkSession(sessionId, buildSpec, scope) {
            forkCalls.push({ sessionId, spec: buildSpec(), scope })
            if (options.forkError) throw options.forkError
            return { sessionId: options.forkedId ?? 'child-modern' }
          },
        }),
    async rename(req) {
      renamed.push(req)
      if (options.renameError) throw options.renameError
    },
  }

  const ctx = {
    logger: { warn: msg => warnings.push(msg) },
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') effects.push(dispose)
      return dispose
    },
    on(eventName, handler) {
      const list = listeners.get(eventName) ?? []
      list.push(handler)
      listeners.set(eventName, list)
      return () => {
        const cur = listeners.get(eventName)
        if (!cur) return
        const idx = cur.indexOf(handler)
        if (idx >= 0) cur.splice(idx, 1)
      }
    },
    webServer: {
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
    sessionController,
    sessionQuery: {
      async readSession(sessionId) {
        return { events: sessionsEvents.get(sessionId) ?? [] }
      },
    },
    sessions: {
      async flush(session) {
        flushed.push(session)
      },
    },
  }

  apply(ctx)
  t.after(async () => {
    for (const fn of effects.toReversed()) await fn?.()
  })

  const runPreStep = async decision => {
    const handlers = listeners.get('agent/pre-step') ?? []
    const invoke = idx => (idx < handlers.length ? handlers[idx]({}, () => invoke(idx + 1)) : decision)
    return invoke(0)
  }

  const invokeOp = async (body, opts = {}) => {
    const route = routes.get(OP_PATH)
    assert.ok(route)
    const raw = typeof body === 'string' ? body : JSON.stringify(body)
    const req = Readable.from(raw ? [Buffer.from(raw, 'utf8')] : [])
    req.method = opts.method ?? 'POST'
    const peer = 'peer' in opts ? opts.peer : { principal: { kind: 'owner' } }
    let statusCode = 200
    const headers = {}
    let text = ''
    const res = {
      writeHead(code, hdrs = {}) {
        statusCode = code
        for (const [k, v] of Object.entries(hdrs)) headers[k.toLowerCase()] = v
      },
      end(chunk = '') {
        text += String(chunk)
      },
    }
    await route.handler(req, res, peer)
    return { statusCode, headers, body: text, json: text ? JSON.parse(text) : null }
  }

  return { ctx, service: new MessageEdit(ctx), flushed, renamed, forkCalls, runPreStep, invokeOp, sessionsEvents }
}

function makeEditableAgent(initialNodes, options = {}) {
  const appended = []
  const followups = []
  let nextSeq = Math.max(0, ...initialNodes) + 10
  const nextTurn = [...(options.nextTurn ?? [])]
  const nextStep = [...(options.nextStep ?? [])]
  const surface = { nodes: [...initialNodes] }
  const inbox = {
    nextTurn,
    nextStep,
    remove(id) {
      for (const arr of [nextTurn, nextStep]) {
        const idx = arr.findIndex(item => item.id === id)
        if (idx >= 0) arr.splice(idx, 1)
      }
    },
    splice(queue, index, deleteCount, items = []) {
      const target = queue === 'next-turn' ? nextTurn : nextStep
      target.splice(index, deleteCount, ...items)
    },
  }
  return {
    appended,
    followups,
    inbox,
    session: {
      surface,
      append(type, data, meta) {
        const seq = nextSeq++
        const ev = { seq, type, data, ...meta }
        appended.push(ev)
        const startIdx = surface.nodes.indexOf(meta.surfaceOp.startSeq)
        const endIdx = surface.nodes.indexOf(meta.surfaceOp.endSeq)
        if (startIdx >= 0 && endIdx >= startIdx) surface.nodes.splice(startIdx, endIdx - startIdx + 1, seq)
        return ev
      },
    },
    runMaintenance(fn) {
      if (options.busy) throw new Error('turn active')
      return fn()
    },
    async followup(msg) {
      if (options.followupError) throw options.followupError
      followups.push(msg)
      nextTurn.push(msg)
    },
  }
}

test('editedContent preserves non-text blocks and normalizes text placement', () => {
  const img = { type: 'image', url: 'data:image/png;base64,abc' }
  assert.deepEqual(
    editedContent([{ type: 'text', text: 'a' }, img, { type: 'text', text: 'b' }], 'updated'),
    [{ type: 'text', text: 'updated' }, img],
  )
  assert.deepEqual(
    editedContent([img], 'caption'),
    [{ type: 'text', text: 'caption' }, img],
  )
  assert.deepEqual(editedContent([], 'solo'), [{ type: 'text', text: 'solo' }])
})

test('locate and forkBoundary track edit chains, compaction invalidation, and turn boundaries', () => {
  const events = [
    { seq: 1, type: 'turn/start' },
    userAppendEvent(2, 'u1', 'first'),
    { seq: 3, type: 'assistant/message', surfaceOp: 'append', data: {} },
    { seq: 4, type: 'turn/end', data: { reason: { kind: 'completed' } } },
    { seq: 5, type: 'session/title', data: { title: 't' } },
    { seq: 6, type: 'turn/start' },
    userAppendEvent(7, 'u2', 'second'),
    userReplaceEvent(8, 'u2', 'second v2', 7, 7, [7]),
    userReplaceEvent(9, 'u1', 'first rewritten', 2, 8, [2, 3, 8]),
  ]

  const u1 = locate(events, 'u1')
  assert.equal(u1.inContext, true)
  assert.equal(u1.edits, 1)
  assert.equal(u1.current.seq, 9)

  const u2 = locate(events, 'u2')
  assert.equal(u2.inContext, false)
  assert.equal(u2.edits, 1)

  assert.throws(() => locate(events, 'missing'), /no longer exists/)
  assert.equal(forkBoundary(events, 1), null)
  assert.equal(forkBoundary(events, 6), 5)
})

test('list and inspect detect edited history, hidden retry ranges, and retryable turn errors', async t => {
  const events = [
    { seq: 1, type: 'turn/start' },
    userAppendEvent(2, 'u1', 'original question'),
    { seq: 3, type: 'assistant/message', surfaceOp: 'append', data: {} },
    { seq: 4, type: 'turn/end', data: { reason: { kind: 'completed' } } },
    { seq: 5, type: 'turn/start' },
    userAppendEvent(6, 'u2', 'second question'),
    { seq: 7, type: 'turn/end', data: { reason: { kind: 'error', error: { code: 'RATE_LIMIT', message: 'slow down' } } } },
    userReplaceEvent(8, 'u1', 'edited question', 2, 6, [2, 3, 6]),
    { seq: 9, type: 'user/message', surfaceOp: 'append', data: { content: [], source: { kind: 'retry' } } },
    { seq: 10, type: 'turn/end', data: { reason: { kind: 'error', error: { code: 'TIMEOUT', message: 'timed out' } } } },
  ]
  const host = createMessageEditHost(t, { eventsBySession: { 's-1': events } })

  const state = await host.service.list({ sessionId: 's-1' })
  assert.deepEqual(state.inContextUserIds, ['u1'])
  assert.equal(state.edited.u1.text, 'edited question')
  assert.equal(state.edited.u1.originalText, 'original question')
  assert.deepEqual(state.hiddenRanges, [[2, 8]])
  assert.deepEqual(state.hiddenSeqs, [9])
  assert.equal(state.lastUserMessageId, 'u1')
  assert.deepEqual(state.latestFailure, {
    errorSeq: 10,
    code: 'TIMEOUT',
    message: 'timed out',
    lastUserMessageId: 'u1',
    messageText: 'edited question',
    canRetry: true,
  })

  const info = await host.service.inspect({ sessionId: 's-1', messageId: 'u1' })
  assert.equal(info.text, 'edited question')
  assert.equal(info.originalText, 'original question')
  assert.equal(info.edits, 1)
  assert.equal(info.inContext, true)
  assert.equal(info.laterUserCount, 0)
})

test('rewrite and retry handle unchanged short-circuit, clearLater continuation ordering, and busy/validation errors', async t => {
  const img = { type: 'image', url: 'https://example.invalid/a.png' }
  const events = [
    userAppendEvent(2, 'u1', 'hello', [img], { clientTimeZone: 'Asia/Shanghai' }),
    { seq: 3, type: 'assistant/message', surfaceOp: 'append', data: {} },
  ]
  const agent = makeEditableAgent([2, 3], { nextTurn: [{ id: 'queued-other', role: 'user' }] })
  const busyAgent = makeEditableAgent([2, 3], { busy: true })
  const host = createMessageEditHost(t, {
    eventsBySession: { 's-1': events, 's-busy': events, 's-empty': [] },
    agents: { 's-1': agent, 's-busy': busyAgent, 's-empty': makeEditableAgent([]) },
  })

  await assert.rejects(() => host.service.rewrite({ sessionId: 's-1', messageId: 'u1', text: '   ' }), /must not be empty/)
  await assert.rejects(() => host.service.rewrite({ sessionId: 's-1', messageId: 'u1', text: 'ok', clearLater: false, autoContinue: true }), /requires clearLater/)
  await assert.rejects(() => host.service.rewrite({ sessionId: 's-busy', messageId: 'u1', text: 'ok' }), /agent is busy/)
  await assert.rejects(() => host.service.retry({ sessionId: 's-empty' }), /no user message in context/)

  const noop = await host.service.rewrite({ sessionId: 's-1', messageId: 'u1', text: 'hello', clearLater: false, autoContinue: false })
  assert.equal(noop.unchanged, true)
  assert.equal(agent.appended.length, 0)

  const rewritten = await host.service.rewrite({ sessionId: 's-1', messageId: 'u1', text: 'hello edited', clearLater: true, autoContinue: true })
  assert.equal(rewritten.cleared, true)
  assert.equal(rewritten.continued, true)
  assert.ok(rewritten.continuationRpcId)
  assert.equal(host.flushed.length, 1)
  assert.deepEqual(agent.appended[0].sourceEventSeqs, [2, 3])
  assert.deepEqual(agent.appended[0].data.content, [{ type: 'text', text: 'hello edited' }, img])
  assert.equal(agent.inbox.nextTurn[0].id, `message-edit:replay:${rewritten.continuationRpcId}`)
  assert.equal(agent.inbox.nextTurn[0].source.clientTimeZone, 'Asia/Shanghai')
  assert.equal(agent.inbox.nextTurn[1].id, 'queued-other')

  const preStep = await host.runPreStep({
    kind: 'enter',
    messages: [agent.inbox.nextTurn[0], { id: 'plain-1', content: [{ type: 'text', text: 'keep' }], source: { kind: 'user', rpcId: 'r1' } }],
  })
  assert.deepEqual(preStep.messages[0].content, [])
  assert.equal(preStep.messages[0].source.kind, 'retry')
  assert.equal(preStep.messages[1].source.kind, 'user')
})

test('fork, send, and HTTP op endpoint enforce owner auth, inbox dedup, and partial-failure reporting', async t => {
  const events = [
    { seq: 1, type: 'turn/end', data: { reason: { kind: 'completed' } } },
    userAppendEvent(2, 'u1', 'original', [], { clientTimeZone: 'UTC' }),
  ]
  const targetAgent = makeEditableAgent([], {
    nextTurn: [{ id: 'u1', source: { rpcId: 'rpc-u1' } }],
    nextStep: [{ id: 'dup-rpc', source: { rpcId: 'rpc-u1' } }, { id: 'other', source: { rpcId: 'other' } }],
  })
  const host = createMessageEditHost(t, {
    eventsBySession: { 'src-1': events },
    agents: { 'child-modern': targetAgent },
  })

  const forked = await host.service.fork({ sessionId: 'src-1', messageId: 'u1', title: 'Edited branch' })
  assert.deepEqual(forked, { childId: 'child-modern' })
  assert.deepEqual(host.forkCalls[0].spec, { cut: { kind: 'message-before', messageId: 'u1' } })
  assert.deepEqual(host.renamed, [{ sessionId: 'child-modern', title: 'Edited branch' }])

  const sent = await host.service.send({ sessionId: 'child-modern', sourceSessionId: 'src-1', messageId: 'u1', text: 'branched text' })
  assert.deepEqual(sent, { sessionId: 'child-modern' })
  assert.equal(targetAgent.inbox.nextStep.length, 1)
  assert.equal(targetAgent.inbox.nextStep[0].id, 'other')
  assert.equal(targetAgent.followups[0].content[0].text, 'branched text')
  assert.equal(targetAgent.followups[0].source.clientTimeZone, 'UTC')

  const unauth = await host.invokeOp({ action: 'list', sessionId: 'src-1' }, { peer: undefined })
  assert.equal(unauth.statusCode, 401)
  const forbidden = await host.invokeOp({ action: 'list', sessionId: 'src-1' }, { peer: { principal: { kind: 'guest' } } })
  assert.equal(forbidden.statusCode, 403)
  const wrongMethod = await host.invokeOp({ action: 'list', sessionId: 'src-1' }, { method: 'GET' })
  assert.equal(wrongMethod.statusCode, 405)

  const okRes = await host.invokeOp({ action: 'list', sessionId: 'src-1' })
  assert.equal(okRes.statusCode, 200)
  assert.equal(okRes.json.ok, true)
  assert.deepEqual(okRes.json.value.inContextUserIds, ['u1'])

  const badRes = await host.invokeOp({ action: 'unknown' })
  assert.equal(badRes.statusCode, 400)
  assert.equal(badRes.json.ok, false)

  const failingSendAgent = makeEditableAgent([], { followupError: new Error('socket closed') })
  const errHost = createMessageEditHost(t, {
    eventsBySession: { 'src-1': events },
    agents: { 'child-fail': failingSendAgent },
    legacyFork: true,
    forkError: Object.assign(new Error('attach failed'), { code: 'session/workspace-attach-failed', details: { sessionId: 'child-partial' } }),
  })
  const partialFork = await errHost.service.fork({ sessionId: 'src-1', messageId: 'u1' })
  assert.deepEqual(partialFork, { childId: 'child-partial', error: 'attach failed' })

  const sendFailRes = await errHost.invokeOp({
    action: 'send',
    sessionId: 'child-fail',
    sourceSessionId: 'src-1',
    messageId: 'u1',
    text: 'retry text',
  })
  assert.equal(sendFailRes.statusCode, 400)
  assert.equal(sendFailRes.json.sendUnknown, true)
})
