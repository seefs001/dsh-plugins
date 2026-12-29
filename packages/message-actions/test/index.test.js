import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import {
  DOMAIN_SPEC,
  OP_PATH,
  WAIT_WHAT_PROMPT,
  apply,
  renderPrompt,
  sourceOf,
} from '../lib/index.js'

function assistantEvent(id, content, source, extra = {}) {
  return {
    type: 'assistant/message',
    data: {
      interrupted: Boolean(extra.interrupted),
      message: { id, content, source },
    },
  }
}

function createMessageActionsHost(t, options = {}) {
  const routes = new Map()
  const tools = new Map()
  const effects = []
  const records = new Map()
  const streamCalls = []
  const savedConfigs = []

  const domain = {
    table(name) {
      assert.equal(name, 'results')
      return {
        get: key => records.get(key),
        async put(key, value) {
          records.set(key, DOMAIN_SPEC.tables.results.valueSchema.parse(value))
        },
        async deleteMany(keys) {
          for (const key of keys) records.delete(key)
        },
        entries: () => records.entries(),
        get size() { return records.size },
      }
    },
    async close() {},
  }

  const catalog = options.catalog ?? {
    groups: [
      {
        id: 'openai',
        models: [
          { id: 'gpt-5', reasoning: { efforts: [{ id: 'low' }, { id: 'high' }] } },
        ],
      },
    ],
    failures: [],
  }

  const configEditor = options.configEditor === null
    ? undefined
    : {
        async edit(entry, mutate) {
          const next = mutate(entry.current ?? {})
          entry.current = next
          savedConfigs.push(next)
          return next
        },
      }

  const ctx = {
    logger: { warn() {} },
    fiber: { entry: { id: 'message-actions', current: { ...options.config } } },
    get: key => (key === 'configEditor' ? configEditor : undefined),
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') effects.push(dispose)
      return dispose
    },
    storageDomain: {
      async open(spec) {
        assert.equal(spec.name, 'message_actions')
        return domain
      },
    },
    sessionQuery: {
      async readSession(sessionId) {
        return { events: options.eventsBySession?.[sessionId] ?? [] }
      },
    },
    modelController: {
      async catalog() { return catalog },
    },
    llm: {
      listProviders: () => options.providers ?? [{ id: 'openai' }, { id: 'anthropic' }],
      async resolveCallConfig(route) {
        return { ...route }
      },
      stream(opts) {
        streamCalls.push(opts)
        return options.onStream(opts)
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
    tools: {
      register(tool) {
        tools.set(tool.name, tool)
        return () => tools.delete(tool.name)
      },
    },
  }

  apply(ctx, options.config)
  t.after(async () => {
    for (const fn of effects.toReversed()) await fn?.()
  })

  const invokeOp = async (body, opts = {}) => {
    const route = routes.get(OP_PATH)
    assert.ok(route)
    const raw = typeof body === 'string' ? body : JSON.stringify(body)
    const req = Readable.from(raw ? [Buffer.from(raw, 'utf8')] : [])
    req.method = opts.method ?? 'POST'
    const peer = 'peer' in opts ? opts.peer : { principal: { kind: 'owner' } }
    const chunks = []
    const res = Object.assign(new EventEmitter(), {
      destroyed: false,
      statusCode: 200,
      headersSent: false,
      writableEnded: false,
      writeHead(code) {
        res.statusCode = code
        res.headersSent = true
      },
      write(chunk) {
        chunks.push(String(chunk))
      },
      end(chunk = '') {
        if (chunk) chunks.push(String(chunk))
        res.writableEnded = true
      },
    })
    await route.handler(req, res, peer)
    const lines = chunks.join('').split('\n').filter(Boolean).map(line => JSON.parse(line))
    return { statusCode: res.statusCode, lines }
  }

  return { ctx, tools, records, streamCalls, savedConfigs, invokeOp }
}

test('sourceOf and renderPrompt extract reply context, match reasoningEffort, and reject invalid targets', () => {
  const events = [
    { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Explain $& carefully' }] } },
    { type: 'request/header', data: { header: { config: { provider: 'openai', model: 'gpt-5', reasoningEffort: 'high' } } } },
    assistantEvent('m-ok', [{ type: 'text', text: 'Part 1' }, { type: 'tool-call' }, { type: 'text', text: 'Part 2' }], { provider: 'openai', model: 'gpt-5' }),
    assistantEvent('m-other-route', [{ type: 'text', text: 'Other' }], { provider: 'anthropic', model: 'claude' }),
    assistantEvent('m-interrupted', [{ type: 'text', text: 'Cut' }], { provider: 'openai', model: 'gpt-5' }, { interrupted: true }),
    assistantEvent('m-empty', [{ type: 'text', text: '   ' }], { provider: 'openai', model: 'gpt-5' }),
  ]

  const src = sourceOf(events, 'm-ok')
  assert.deepEqual(src, {
    message: 'Part 1\n\nPart 2',
    user: 'Explain $& carefully',
    route: { provider: 'openai', model: 'gpt-5', reasoningEffort: 'high' },
  })
  const rendered = renderPrompt(src)
  assert.ok(WAIT_WHAT_PROMPT.includes('{{message}}'))
  assert.match(rendered, /Explain \$& carefully/)
  assert.match(rendered, /Part 1\n\nPart 2/)

  const other = sourceOf(events, 'm-other-route')
  assert.deepEqual(other.route, { provider: 'anthropic', model: 'claude' })

  assert.throws(() => sourceOf(events, 'm-interrupted'), /interrupted/)
  assert.throws(() => sourceOf(events, 'm-empty'), /no text/)
  assert.throws(() => sourceOf(events, 'm-missing'), /no longer exists/)
})

test('apply streams explanations, caches results, exports read-only view, and handles force regen + concurrency', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-msg-actions-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  let releaseSlow
  let markSlowStarted
  const slowStarted = new Promise(resolve => { markSlowStarted = resolve })
  let genCount = 0
  const events = [
    { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Why did CI fail?' }] } },
    assistantEvent('msg-1', [{ type: 'text', text: 'The lint rule rejected an unused variable.' }], { provider: 'openai', model: 'gpt-5' }),
  ]

  const host = createMessageActionsHost(t, {
    eventsBySession: { 'sess-1': events },
    onStream() {
      genCount += 1
      const currentRun = genCount
      return (async function* () {
        if (currentRun === 1) {
          yield { type: 'text-delta', index: 0, text: 'Plain ' }
          await new Promise(resolve => {
            releaseSlow = resolve
            markSlowStarted()
          })
          yield { type: 'text-delta', index: 0, text: 'explanation.' }
        } else {
          yield { type: 'text-delta', index: 0, text: 'Regenerated explanation.' }
        }
        yield { type: 'finish', reason: { kind: 'stop' } }
      })()
    },
  })

  const unauth = await host.invokeOp({ action: 'inspect', sessionId: 'sess-1', messageId: 'msg-1' }, { peer: undefined })
  assert.equal(unauth.statusCode, 401)
  const forbidden = await host.invokeOp({ action: 'inspect', sessionId: 'sess-1', messageId: 'msg-1' }, { peer: { principal: { kind: 'guest' } } })
  assert.equal(forbidden.statusCode, 403)
  const wrongMethod = await host.invokeOp({ action: 'inspect', sessionId: 'sess-1', messageId: 'msg-1' }, { method: 'GET' })
  assert.equal(wrongMethod.statusCode, 405)

  const miss = await host.invokeOp({ action: 'inspect', sessionId: 'sess-1', messageId: 'msg-1' })
  assert.equal(miss.statusCode, 200)
  assert.equal(miss.lines[0].value.cached, false)

  const firstPromise = host.invokeOp({ action: 'generate', sessionId: 'sess-1', messageId: 'msg-1' })
  await slowStarted

  const concurrent = await host.invokeOp({ action: 'generate', sessionId: 'sess-1', messageId: 'msg-1' })
  assert.equal(concurrent.lines.at(-1).type, 'error')
  assert.match(concurrent.lines.at(-1).message, /already generating/)

  releaseSlow()
  const first = await firstPromise
  assert.equal(first.statusCode, 200)
  assert.deepEqual(first.lines.filter(l => l.type === 'delta').map(l => l.text), ['Plain ', 'explanation.'])
  const firstDone = first.lines.find(l => l.type === 'done').value
  assert.equal(firstDone.cached, false)
  assert.equal(firstDone.result.text, 'Plain explanation.')
  assert.ok(firstDone.cachePath)
  const exportedMd = await readFile(firstDone.cachePath, 'utf8')
  assert.match(exportedMd, /Plain explanation\./)

  const tool = host.tools.get('message_actions')
  assert.ok(tool)
  const cachedHit = await tool.execute({ action: 'generate', messageId: 'msg-1' }, { agent: { id: 'sess-1' } })
  assert.equal(cachedHit.cached, true)
  assert.equal(host.streamCalls.length, 1)

  const forced = await tool.execute({ action: 'generate', messageId: 'msg-1', force: true }, { agent: { id: 'sess-1' } })
  assert.equal(forced.cached, false)
  assert.equal(forced.result.text, 'Regenerated explanation.')
  assert.equal(host.streamCalls.length, 2)
})

test('settings validation, missing configured provider, and failed/empty model streams return explicit errors', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-msg-actions-err-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  const events = [
    assistantEvent('msg-1', [{ type: 'text', text: 'Answer text' }], { provider: 'openai', model: 'gpt-5' }),
  ]

  let streamMode = 'empty'
  const host = createMessageActionsHost(t, {
    eventsBySession: { 'sess-1': events },
    onStream() {
      return (async function* () {
        if (streamMode === 'empty') {
          yield { type: 'text-delta', index: 0, text: '   ' }
          yield { type: 'finish', reason: { kind: 'stop' } }
        } else {
          yield { type: 'finish', reason: { kind: 'error', failure: { message: 'upstream failed' } } }
        }
      })()
    },
  })

  const tool = host.tools.get('message_actions')
  await assert.rejects(() => tool.execute({ action: 'save_settings', provider: 'openai', model: '' }, {}), /both a provider and a model/)
  await assert.rejects(() => tool.execute({ action: 'save_settings', provider: '', model: '', reasoningEffort: 'high' }, {}), /own reasoning effort/)
  await assert.rejects(() => tool.execute({ action: 'save_settings', provider: 'openai', model: 'missing' }, {}), /unavailable/)
  await assert.rejects(() => tool.execute({ action: 'save_settings', provider: 'openai', model: 'gpt-5', reasoningEffort: 'xhigh' }, {}), /Unsupported reasoning effort/)

  const saved = await tool.execute({ action: 'save_settings', provider: 'openai', model: 'gpt-5', reasoningEffort: 'high' }, {})
  assert.deepEqual(saved.settings, { provider: 'openai', model: 'gpt-5', reasoningEffort: 'high' })
  assert.equal(host.savedConfigs.length, 1)

  await assert.rejects(() => tool.execute({ action: 'generate', messageId: 'msg-1' }, { agent: { id: 'sess-1' } }), /returned no text/)
  streamMode = 'error'
  await assert.rejects(() => tool.execute({ action: 'generate', messageId: 'msg-1' }, { agent: { id: 'sess-1' } }), /upstream failed/)

  const missingProvHost = createMessageActionsHost(t, {
    config: { provider: 'ghost', model: 'm1' },
    providers: [{ id: 'openai' }],
    eventsBySession: { 'sess-1': events },
    onStream: async function* () {},
  })
  await assert.rejects(
    () => missingProvHost.tools.get('message_actions').execute({ action: 'inspect', messageId: 'msg-1' }, { agent: { id: 'sess-1' } }),
    /provider is unavailable/,
  )
})
