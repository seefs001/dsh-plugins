import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import {
  LOG_CLEAR_PATH,
  LOG_DOMAIN_SPEC,
  LOG_EVENTS_PATH,
  LOG_PATH,
  MAX_ENTRIES,
  OUTPUT_CONTRACT,
  PURPOSE,
  SET_PATH,
  STATE_PATH,
  apply,
  cwdOf,
  normalizeSessionLog,
  observeReview,
  pendingCallOf,
  promptOf,
  reroute,
  routeOf,
  ruleAllowStream,
  ruleAllows,
  ruleModeOf,
  systemOf,
  verdictOf,
} from '../lib/index.js'

const WORKSPACE_PROJECTS_KEY = Symbol.for('dsh-plugins.workspace-projects.v1')

function makeReviewMessages(cwd, callPayload) {
  return [
    { role: 'user', content: [{ type: 'text', text: `ENVIRONMENT\n${JSON.stringify({ cwd })}` }] },
    { role: 'user', content: [{ type: 'text', text: JSON.stringify(callPayload) }] },
  ]
}

async function* chunksOf(items) {
  for (const item of items) yield item
}

async function drainStream(stream) {
  const out = []
  for await (const item of stream) out.push(item)
  return out
}

function createAutoReviewHost(t, options = {}) {
  const routes = new Map()
  const listeners = new Map()
  const effects = []
  const warnings = []
  const sessions = new Map()
  const streamCalls = []
  const savedConfigs = []

  const domain = {
    table(name) {
      assert.equal(name, 'sessions')
      return {
        get: key => sessions.get(key),
        async put(key, value) {
          sessions.set(key, LOG_DOMAIN_SPEC.tables.sessions.valueSchema.parse(value))
        },
        async delete(key) {
          sessions.delete(key)
        },
        async deleteMany(keys) {
          for (const key of keys) sessions.delete(key)
        },
        entries: () => sessions.entries(),
        get size() { return sessions.size },
      }
    },
    async close() {},
  }

  const configEditor = options.configEditor === null
    ? undefined
    : {
        entries: () => options.configEntries ?? [],
        async edit(entry, mutate) {
          if (options.editError) throw options.editError
          const next = mutate(entry.current ?? {})
          entry.current = next
          savedConfigs.push(next)
          return next
        },
      }

  const services = {
    configEditor,
    workspaceRegistry: options.workspaceRegistry,
  }

  const ctx = {
    logger: { warn: msg => warnings.push(msg) },
    fiber: { entry: options.fiberEntry === null ? undefined : { id: 'auto-review-model', current: { ...options.config } } },
    get: key => services[key],
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') effects.push(dispose)
      return dispose
    },
    on(eventName, handler, opts) {
      const list = listeners.get(eventName) ?? []
      if (opts?.prepend) list.unshift(handler)
      else list.push(handler)
      listeners.set(eventName, list)
      return () => {
        const cur = listeners.get(eventName)
        if (!cur) return
        const idx = cur.indexOf(handler)
        if (idx >= 0) cur.splice(idx, 1)
      }
    },
    inject(_deps, fn) {
      fn(ctx)
    },
    storageDomain: {
      async open(spec, openOpts) {
        assert.equal(spec.name, 'auto_review_log')
        for (const [k, v] of Object.entries(options.initialSessions ?? {})) {
          const parsed = spec.tables.sessions.valueSchema.parse(v)
          sessions.set(k, parsed)
          openOpts?.onRecordLoaded?.('sessions', k, parsed)
        }
        return domain
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
    llm: {
      listProviders: () => options.providers ?? [{ id: 'anthropic' }, { id: 'openai' }],
      stream(opts) {
        streamCalls.push(opts)
        const handlers = listeners.get('llm/stream') ?? []
        const invoke = index => {
          if (index < handlers.length) return handlers[index](opts, () => invoke(index + 1))
          if (typeof options.onBaseStream === 'function') return options.onBaseStream(opts)
          return chunksOf([
            { type: 'block-start', index: 0, blockType: 'text' },
            { type: 'text-delta', index: 0, text: '{"risk":"low","decision":"allow"}' },
            { type: 'block-end', index: 0, block: { type: 'text', text: '{"risk":"low","decision":"allow"}' } },
            { type: 'finish', reason: { kind: 'stop' } },
          ])
        }
        return invoke(0)
      },
    },
  }

  apply(ctx, options.config)

  t.after(async () => {
    for (const fn of effects.toReversed()) await fn?.()
  })

  const runPreExecute = async (exec, inner) => {
    const handlers = listeners.get('tools/pre-execute') ?? []
    const invoke = index => {
      if (index < handlers.length) return handlers[index](exec, () => invoke(index + 1))
      return inner()
    }
    return invoke(0)
  }

  const invokeHttp = async (path, opts = {}) => {
    const urlPath = path.split('?')[0]
    const route = routes.get(urlPath)
    assert.ok(route, `route ${urlPath} should be registered`)
    const bodyText = typeof opts.body === 'string'
      ? opts.body
      : (opts.body !== undefined ? JSON.stringify(opts.body) : '')
    const req = Readable.from(bodyText ? [Buffer.from(bodyText, 'utf8')] : [])
    req.method = opts.method ?? 'GET'
    req.url = path
    const peer = 'peer' in opts ? opts.peer : { principal: { kind: 'owner' } }
    const headers = {}
    let body = ''
    const res = Object.assign(new EventEmitter(), {
      destroyed: false,
      writableLength: 0,
      writableEnded: false,
      statusCode: 200,
      setHeader(k, v) { headers[k.toLowerCase()] = v },
      writeHead(code, hdrs = {}) {
        res.statusCode = code
        for (const [k, v] of Object.entries(hdrs)) headers[k.toLowerCase()] = v
      },
      write(chunk) { body += String(chunk) },
      end(chunk = '') {
        if (chunk) body += String(chunk)
        res.writableEnded = true
      },
    })
    await route.handler(req, res, peer)
    return {
      statusCode: res.statusCode,
      headers,
      body,
      json: body && headers['content-type']?.includes('application/json') ? JSON.parse(body) : null,
      res,
    }
  }

  return { ctx, routes, sessions, warnings, streamCalls, savedConfigs, runPreExecute, invokeHttp }
}

test('pure parsing and routing helpers handle valid inputs and edge cases', () => {
  const validMsgs = makeReviewMessages('/repo/app', { name: 'read', mode: 'auto', arguments: '{"path":"src/a.js"}' })
  assert.equal(cwdOf(validMsgs), '/repo/app')
  assert.deepEqual(pendingCallOf(validMsgs), { tool: 'read', mode: 'auto', args: '{"path":"src/a.js"}' })
  assert.equal(cwdOf([{ role: 'user', content: [{ type: 'text', text: 'ENVIRONMENT\n{"cwd":"relative/path"}' }] }]), '')
  assert.deepEqual(pendingCallOf([{ role: 'user', content: [{ type: 'text', text: 'not-json' }] }]), { tool: '', mode: '', args: '' })

  assert.equal(routeOf({ provider: 'openai', model: '' }), undefined)
  assert.deepEqual(routeOf({ provider: ' openai ', model: ' gpt-5 ', reasoningEffort: ' high ' }), {
    provider: 'openai',
    model: 'gpt-5',
    reasoningEffort: 'high',
  })

  assert.equal(promptOf({ promptMode: 'default', prompt: 'ignored' }), undefined)
  assert.equal(promptOf({ promptMode: 'append', prompt: '   ' }), undefined)
  const appendPrompt = promptOf({ promptMode: 'append', prompt: 'Block rm -rf' })
  assert.deepEqual(appendPrompt, { mode: 'append', text: 'Block rm -rf' })
  assert.match(systemOf('BASE', appendPrompt), /^BASE\n\nADDITIONAL USER POLICY[\s\S]+Block rm -rf$/)

  const replacePrompt = promptOf({ promptMode: 'replace', prompt: 'Custom rubric' })
  assert.equal(systemOf('BASE', replacePrompt), `Custom rubric\n\n${OUTPUT_CONTRACT}`)

  const rerouted = reroute(
    { provider: 'old', model: 'm0', temperature: 0, reasoningEffort: 'low', system: 'BASE' },
    { provider: 'new', model: 'm1' },
    appendPrompt,
  )
  assert.equal('temperature' in rerouted, false)
  assert.equal('reasoningEffort' in rerouted, false)
  assert.equal(rerouted.provider, 'new')
  assert.equal(rerouted.model, 'm1')
  assert.match(rerouted.system, /ADDITIONAL USER POLICY/)

  assert.equal(ruleModeOf({}), 'shadow')
  assert.equal(ruleModeOf({ ruleMode: 'enforce' }), 'enforce')
  assert.equal(ruleModeOf({ ruleMode: 'off' }), 'off')
  assert.equal(ruleModeOf({ ruleMode: 'bogus' }), 'shadow')
})

test('normalizeSessionLog filters malformed records and caps history at MAX_ENTRIES', () => {
  assert.throws(() => normalizeSessionLog(null), TypeError)
  assert.throws(() => normalizeSessionLog({ entries: 'bad' }), TypeError)

  const rawEntries = [
    null,
    { id: 123, at: 1 },
    ...Array.from({ length: MAX_ENTRIES + 5 }, (_, idx) => ({
      id: `r_${idx}`,
      at: 1000 + idx,
      status: idx === 0 ? 'unknown-status' : 'ok',
      risk: 'low',
      decision: 'allow',
      usage: { input: 10.4, cached: -2, output: 3 },
    })),
  ]
  const normalized = normalizeSessionLog({ entries: rawEntries })
  assert.equal(normalized.entries.length, MAX_ENTRIES)
  assert.equal(normalized.entries[0].id, 'r_5')
  assert.equal(normalized.updatedAt, 1000 + MAX_ENTRIES + 4)
  assert.deepEqual(normalized.entries[0].usage, { input: 10, cached: 0, output: 3 })
})

test('ruleAllows permits read-only tools inside allowed roots and blocks escapes or mutating tools', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-arm-rules-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  const cwd = '/repo/project'
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: { path: 'src/index.js' } })), true)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'grep', arguments: { path: '/repo/project/lib' } })), true)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'tool_search', arguments: { query: 'board' } })), true)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: { file_path: join(tempHome, 'fs', 'board', 'tasks', 'DP-1.md') } })), true)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: { path: join(homedir(), '.agents', 'skills', 'demo.md') } })), true)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: { path: '/extra/docs/spec.md' } }), ['/extra/docs']), true)

  const worktreeCwd = '/repo/main/.agents/worktrees/feat-1'
  assert.equal(ruleAllows(makeReviewMessages(worktreeCwd, { name: 'read', arguments: { path: '/repo/main/.dsh/shared/notes.md' } })), true)
  assert.equal(ruleAllows(makeReviewMessages(worktreeCwd, { name: 'read', arguments: { path: '/repo/main/src/secret.js' } })), false)

  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: { path: '../outside/secrets.env' } })), false)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: { path: '/etc/passwd' } })), false)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: { path: '~otheruser/.ssh/id_rsa' } })), false)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'bash', arguments: { command: 'ls' } })), false)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'write', arguments: { path: 'src/a.js' } })), false)
  assert.equal(ruleAllows(makeReviewMessages(cwd, { name: 'read', arguments: ['bad'] })), false)
})

test('verdictOf strictly enforces JSON schema, risk-decision pairs, and duplicate-key rejection', () => {
  assert.deepEqual(verdictOf('{"risk":"low","decision":"allow"}'), { status: 'ok', risk: 'low', decision: 'allow' })
  assert.deepEqual(verdictOf('{"risk":"medium","decision":"allow"}'), { status: 'ok', risk: 'medium', decision: 'allow' })
  assert.deepEqual(verdictOf('{"risk":"high","decision":"deny","reason":"mutates prod"}'), {
    status: 'ok',
    risk: 'high',
    decision: 'deny',
    reason: 'mutates prod',
  })

  assert.equal(verdictOf('{"risk":"low","decision":"deny"}').status, 'invalid')
  assert.equal(verdictOf('{"risk":"high","decision":"allow"}').status, 'invalid')
  assert.equal(verdictOf('{"risk":"low","decision":"allow","reason":"not allowed"}').status, 'invalid')
  assert.equal(verdictOf('{"risk":"low","risk":"high","decision":"allow"}').status, 'invalid')
  assert.equal(verdictOf('not json').status, 'invalid')
})

test('observeReview handles reasoning+text verdicts, usage aggregation, malformed shapes, and stream errors', async () => {
  const reports = []
  for await (const chunk of observeReview(chunksOf([
    { type: 'block-start', index: 0, blockType: 'reasoning' },
    { type: 'reasoning-delta', index: 0, text: 'safe read' },
    { type: 'block-end', index: 0, block: { type: 'reasoning', text: 'safe read' } },
    { type: 'block-start', index: 1, blockType: 'text' },
    { type: 'text-delta', index: 1, text: '{"risk":"low",' },
    { type: 'text-delta', index: 1, text: '"decision":"allow"}' },
    { type: 'usage', usage: { inputTokens: 100, cacheReadTokens: 25, cacheWriteTokens: 5, outputTokens: 12 } },
    { type: 'finish', reason: { kind: 'stop' } },
  ]), outcome => reports.push(outcome))) {
    assert.ok(chunk.type)
  }
  assert.deepEqual(reports[0], {
    status: 'ok',
    risk: 'low',
    decision: 'allow',
    usage: { input: 130, cached: 25, output: 12 },
  })

  let trailingReport
  await drainStream(observeReview(chunksOf([
    { type: 'text-delta', index: 0, text: '{"risk":"low","decision":"allow"}' },
    { type: 'finish', reason: { kind: 'stop' } },
    { type: 'text-delta', index: 0, text: 'extra' },
  ]), outcome => { trailingReport = outcome }))
  assert.equal(trailingReport.status, 'error')
  assert.match(trailingReport.error, /after its terminal finish/)

  let abortedReport
  await drainStream(observeReview(chunksOf([
    { type: 'finish', reason: { kind: 'error', failure: { code: 'E_NET', message: 'timeout' } } },
  ]), outcome => { abortedReport = outcome }))
  assert.equal(abortedReport.status, 'error')
  assert.match(abortedReport.error, /E_NET/)

  let unshapedReport
  await drainStream(observeReview(chunksOf([
    { type: 'tool-call-delta', index: 0 },
    { type: 'text-delta', index: 1, text: '{"risk":"low","decision":"allow"}' },
    { type: 'finish', reason: { kind: 'stop' } },
  ]), outcome => { unshapedReport = outcome }))
  assert.equal(unshapedReport.status, 'invalid')

  let missingFinishReport
  await drainStream(observeReview(chunksOf([
    { type: 'text-delta', index: 0, text: '{"risk":"low","decision":"allow"}' },
  ]), outcome => { missingFinishReport = outcome }))
  assert.equal(missingFinishReport.status, 'error')

  let thrownReport
  async function* failing() {
    yield { type: 'block-start', index: 0, blockType: 'text' }
    throw new Error('upstream boom')
  }
  await assert.rejects(
    () => drainStream(observeReview(failing(), outcome => { thrownReport = outcome })),
    /upstream boom/,
  )
  assert.deepEqual(thrownReport, { status: 'error', error: 'upstream boom' })

  const synthetic = []
  for await (const chunk of ruleAllowStream()) synthetic.push(chunk)
  assert.equal(synthetic.at(-1).reason.kind, 'stop')
})

test('apply enforces read-only rule short-circuit, rerouting, pre-execute settlement, and HTTP routes', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-arm-host-'))
  process.env.DSH_HOME = tempHome
  const prevLookup = globalThis[WORKSPACE_PROJECTS_KEY]
  globalThis[WORKSPACE_PROJECTS_KEY] = sid => (sid === 'sess-1' ? ['/linked/repo'] : [])
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    if (prevLookup === undefined) delete globalThis[WORKSPACE_PROJECTS_KEY]
    else globalThis[WORKSPACE_PROJECTS_KEY] = prevLookup
    await rm(tempHome, { recursive: true, force: true })
  })

  const baseStreamCalls = []
  const host = createAutoReviewHost(t, {
    config: {
      provider: 'anthropic',
      model: 'claude-haiku',
      reasoningEffort: 'low',
      promptMode: 'append',
      prompt: 'Deny force pushes',
      ruleMode: 'enforce',
    },
    configEntries: [{
      options: { id: 'auxiliary-model-auto-review', name: '@deepseek-ai/dsh-auxiliary-model/slot', disabled: false },
      fiber: { effectiveConfig: { model: { provider: 'openai', model: 'gpt-5-mini' }, reasoningEffort: 'low' } },
    }],
    workspaceRegistry: {
      resolveBySession: sid => (sid === 'sess-1' ? { defaultEnvironmentId: 'env-1' } : null),
      environments: {
        get: id => (id === 'env-1' ? { resources: [{ kind: 'dir', path: '/ws/extra' }] } : null),
      },
    },
    onBaseStream(opts) {
      baseStreamCalls.push(opts)
      return chunksOf([
        { type: 'text-delta', index: 0, text: '{"risk":"high","decision":"deny","reason":"shell write"}' },
        { type: 'finish', reason: { kind: 'stop' } },
      ])
    },
  })

  const normalChunks = []
  for await (const c of host.ctx.llm.stream({ purpose: 'chat', provider: 'openai', model: 'gpt-5', messages: [] })) {
    normalChunks.push(c)
  }
  assert.equal(baseStreamCalls.length, 1)
  assert.equal(baseStreamCalls[0].provider, 'openai')

  const enforceChunks = []
  for await (const c of host.ctx.llm.stream({
    purpose: PURPOSE,
    sessionId: 'sess-1',
    provider: 'openai',
    model: 'gpt-5',
    system: 'HOST_DEFAULT_PROMPT',
    messages: makeReviewMessages('/repo/a', { name: 'read', arguments: { path: '/linked/repo/README.md' } }),
  })) {
    enforceChunks.push(c)
  }
  assert.equal(baseStreamCalls.length, 1)
  assert.equal(enforceChunks.find(c => c.type === 'text-delta').text, '{"risk":"low","decision":"allow"}')

  await host.runPreExecute({ name: 'bash', callId: 'call-99', rootCallId: 'root-99' }, async () => {
    await drainStream(host.ctx.llm.stream({
      purpose: PURPOSE,
      sessionId: 'sess-1',
      provider: 'openai',
      model: 'gpt-5',
      temperature: 0,
      system: 'HOST_DEFAULT_PROMPT',
      messages: makeReviewMessages('/repo/a', { name: 'bash', arguments: { command: 'rm -rf tmp' } }),
    }))
    return { kind: 'allow' }
  })
  assert.equal(baseStreamCalls.length, 2)
  assert.equal(baseStreamCalls[1].provider, 'anthropic')
  assert.equal(baseStreamCalls[1].model, 'claude-haiku')
  assert.equal('temperature' in baseStreamCalls[1], false)
  assert.match(baseStreamCalls[1].system, /Deny force pushes/)

  const unauth = await host.invokeHttp(STATE_PATH, { peer: undefined })
  assert.equal(unauth.statusCode, 401)
  const forbidden = await host.invokeHttp(STATE_PATH, { peer: { principal: { kind: 'guest' } } })
  assert.equal(forbidden.statusCode, 403)
  const wrongMethod = await host.invokeHttp(STATE_PATH, { method: 'POST' })
  assert.equal(wrongMethod.statusCode, 405)

  const stateRes = await host.invokeHttp(STATE_PATH)
  assert.equal(stateRes.statusCode, 200)
  assert.equal(stateRes.json.defaultPrompt, 'HOST_DEFAULT_PROMPT')
  assert.deepEqual(stateRes.json.nativeAuxiliary, {
    mode: 'exact',
    provider: 'openai',
    model: 'gpt-5-mini',
    reasoningEffort: 'low',
  })

  let logRes
  const deadline = Date.now() + 2000
  while (Date.now() < deadline) {
    logRes = await host.invokeHttp(`${LOG_PATH}?session=sess-1`)
    if (logRes.json?.entries?.length === 2 && logRes.json.entries[1].effective === 'allow') break
    await new Promise(resolve => setTimeout(resolve, 20))
  }
  assert.equal(logRes.statusCode, 200)
  assert.equal(logRes.json.entries.length, 2)
  assert.equal(logRes.json.entries[0].rule, 'applied')
  assert.equal(logRes.json.entries[1].callId, 'call-99')
  assert.equal(logRes.json.entries[1].decision, 'deny')
  assert.equal(logRes.json.entries[1].effective, 'allow')

  const mirrorText = await readFile(join(tempHome, 'ro', 'logs', 'auto-review', 'sess-1.jsonl'), 'utf8')
  assert.match(mirrorText, /"callId":"call-99"/)

  const badPair = await host.invokeHttp(SET_PATH, { method: 'POST', body: { provider: 'openai', model: '' } })
  assert.equal(badPair.statusCode, 400)
  const emptyReplace = await host.invokeHttp(SET_PATH, { method: 'POST', body: { promptMode: 'replace', prompt: '  ' } })
  assert.equal(emptyReplace.statusCode, 400)
  const badRuleMode = await host.invokeHttp(SET_PATH, { method: 'POST', body: { ruleMode: 'invalid' } })
  assert.equal(badRuleMode.statusCode, 400)

  const saved = await host.invokeHttp(SET_PATH, {
    method: 'POST',
    body: { provider: 'openai', model: 'gpt-5-mini', reasoningEffort: 'medium', promptMode: 'append', prompt: 'Extra', ruleMode: 'shadow' },
  })
  assert.equal(saved.statusCode, 200)
  assert.equal(host.savedConfigs.length, 1)
  assert.equal(host.savedConfigs[0].ruleMode, 'shadow')

  const sseRes = await host.invokeHttp(`${LOG_EVENTS_PATH}?session=sess-1`)
  assert.equal(sseRes.statusCode, 200)
  assert.match(sseRes.body, /retry: 3000/)
  assert.match(sseRes.body, /call-99/)
  sseRes.res.emit('close')

  const cleared = await host.invokeHttp(`${LOG_CLEAR_PATH}?session=sess-1`, { method: 'POST' })
  assert.equal(cleared.statusCode, 200)
  assert.deepEqual(cleared.json.entries, [])
})

test('apply falls back to session model with warning when configured review provider is missing', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-arm-fallback-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  const baseCalls = []
  const host = createAutoReviewHost(t, {
    config: { provider: 'missing-prov', model: 'ghost', ruleMode: 'off' },
    providers: [{ id: 'openai' }],
    onBaseStream(opts) {
      baseCalls.push(opts)
      return chunksOf([
        { type: 'text-delta', index: 0, text: '{"risk":"low","decision":"allow"}' },
        { type: 'finish', reason: { kind: 'stop' } },
      ])
    },
  })

  await drainStream(host.ctx.llm.stream({
    purpose: PURPOSE,
    sessionId: 'sess-2',
    provider: 'openai',
    model: 'gpt-5',
    messages: makeReviewMessages('/repo', { name: 'bash', arguments: { command: 'echo ok' } }),
  }))

  assert.equal(baseCalls.length, 1)
  assert.equal(baseCalls[0].provider, 'openai')
  assert.equal(host.warnings.length, 1)
  assert.match(host.warnings[0], /missing-prov/)
})
