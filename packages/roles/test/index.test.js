import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import {
  DOMAIN_SPEC,
  EVENTS_PATH,
  OP_PATH,
  OpError,
  PROVIDER_NAME,
  STATE_PATH,
  TOOL_NAME,
  apply,
  applyOp,
  buildRoleReferenceMessage,
  extractRoleReferenceIds,
  normalizeLibrary,
  normalizeSelection,
  parseDraft,
  renderRolePrompt,
} from '../lib/index.js'

const ROLES_BRIDGE_KEY = Symbol.for('dsh-plugins.roles.v1')
const PROMPT_SECTION_ROLES_KEY = Symbol.for('dsh-plugins.prompt-section-roles.v1')

function createRolesHost(t, options = {}) {
  let libState = DOMAIN_SPEC.global.schema.parse(structuredClone(options.initialLibrary ?? DOMAIN_SPEC.global.initial))
  const sessionTable = new Map(Object.entries(options.initialSessions ?? {}))
  const routes = new Map()
  const tools = new Map()
  const listeners = new Map()
  const effects = []
  const sections = []
  const injectedMessages = []
  let leaseDisposed = 0

  const liveAgent = {
    session: { id: 'sess-1' },
    inbox: { nextStep: [] },
    inject(msg) {
      injectedMessages.push(msg)
      this.inbox.nextStep.push(msg)
    },
    ctx: {
      inject(_deps, fn) {
        fn({
          skills: {
            registerProvider(factory) {
              factory({ invalidate() {} })
            },
          },
        })
        return { async dispose() {} }
      },
    },
  }

  const services = {
    agents: {
      list: () => [liveAgent],
      get: id => (id === 'sess-1' ? liveAgent : undefined),
    },
    agentPresets: {
      async acquireScope() {
        return {
          key: 'roles-lease',
          async [Symbol.asyncDispose]() {
            leaseDisposed += 1
          },
        }
      },
    },
    skills: {
      async snapshot() {
        return {
          complete: true,
          skills: [
            {
              name: 'tdd',
              description: 'TDD skill',
              source: 'user',
              provider: 'local',
              resourceBase: { kind: 'directory', path: '/skills/tdd' },
              invocation: { modelInvocable: true, userInvocable: true },
            },
            {
              name: 'role-owned',
              description: 'Filtered out',
              source: 'role',
              provider: PROVIDER_NAME,
              resourceBase: { kind: 'directory', path: '/skills/r' },
              invocation: { modelInvocable: true, userInvocable: true },
            },
          ],
        }
      },
    },
  }

  const ctx = {
    logger: { warn() {} },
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
      fn(Object.assign(Object.create(ctx), services))
    },
    systemPrompt: {
      section(def) {
        sections.push(def)
      },
    },
    storageDomain: {
      async open(spec) {
        assert.equal(spec.name, 'roles')
        return {
          global: {
            get: () => libState,
            async set(next) {
              libState = spec.global.schema.parse(next)
            },
          },
          table(name) {
            assert.equal(name, 'sessions')
            return {
              get: k => sessionTable.get(k),
              async put(k, v) { sessionTable.set(k, spec.tables.sessions.valueSchema.parse(v)) },
              async delete(k) { sessionTable.delete(k) },
              async deleteMany(keys) { for (const k of keys) sessionTable.delete(k) },
              entries: () => sessionTable.entries(),
            }
          },
          async close() {},
        }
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

  apply(ctx)
  t.after(async () => {
    for (const fn of effects.toReversed()) await fn?.()
  })

  const runHook = async (eventName, ...args) => {
    const handlers = listeners.get(eventName) ?? []
    const next = args.at(-1)
    const callArgs = args.slice(0, -1)
    const invoke = idx => (idx < handlers.length ? handlers[idx](...callArgs, () => invoke(idx + 1)) : next())
    return invoke(0)
  }

  const invokeHttp = async (path, opts = {}) => {
    const route = routes.get(path)
    assert.ok(route, `route ${path} should be registered`)
    const bodyText = typeof opts.body === 'string'
      ? opts.body
      : (opts.body !== undefined ? JSON.stringify(opts.body) : '')
    const req = Readable.from(bodyText ? [Buffer.from(bodyText, 'utf8')] : [])
    req.method = opts.method ?? 'GET'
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

  return {
    ctx,
    tools,
    sections,
    injectedMessages,
    runHook,
    invokeHttp,
    getLeaseDisposed: () => leaseDisposed,
  }
}

test('normalizeLibrary, normalizeSelection, parseDraft, and applyOp enforce validation and CRUD semantics', () => {
  assert.throws(() => normalizeLibrary(null), TypeError)
  assert.throws(() => normalizeSelection({ roleId: 'BAD ID' }), TypeError)
  assert.deepEqual(normalizeSelection({ roleId: 'architect', at: 123 }), { roleId: 'architect', at: 123 })

  assert.throws(() => parseDraft({ name: '', prompt: 'ok' }), OpError)
  assert.throws(() => parseDraft({ name: 'Dev', prompt: '   ' }), OpError)
  assert.throws(() => parseDraft({
    name: 'Dev',
    prompt: 'Be helpful',
    skills: [{ name: 'BadName', description: 'd', content: 'c' }],
  }), OpError)
  assert.throws(() => parseDraft({
    name: 'Dev',
    prompt: 'Be helpful',
    skills: [{ name: 'dup-skill', description: 'd', content: 'c' }],
    localSkills: ['dup-skill'],
  }), /appears twice/)

  const draft = parseDraft({
    name: '  Auditor  ',
    icon: '🔍',
    description: 'Security auditor',
    prompt: 'Review diffs carefully.',
    skills: [{ name: 'idempotency', description: 'Check retries', content: 'Verify keys.' }],
    localSkills: ['tdd'],
  })
  assert.equal(draft.name, 'Auditor')

  const initial = structuredClone(DOMAIN_SPEC.global.initial)
  const created = applyOp(initial, { action: 'create', role: draft }, 1000)
  const newId = created.result.roleId
  assert.equal(created.library.roles.length, initial.roles.length + 1)

  const updated = applyOp(created.library, {
    action: 'update',
    roleId: newId,
    role: { prompt: 'Updated prompt.', localSkills: ['tdd', 'code-review'] },
  }, 2000)
  assert.equal(updated.result.changes.prompt, true)
  assert.deepEqual(updated.result.changes.localSkills.added, ['code-review'])

  const dup = applyOp(updated.library, { action: 'duplicate', roleId: 'code-reviewer' }, 3000)
  const dupRole = dup.library.roles.find(r => r.id === dup.result.roleId)
  assert.equal(dupRole.builtin, undefined)
  assert.match(dupRole.name, /copy$/)

  const moved = applyOp(dup.library, { action: 'move', roleId: newId, beforeRoleId: dup.library.roles[0].id })
  assert.equal(moved.library.roles[0].id, newId)
  assert.equal(moved.result.position, 1)

  const selected = applyOp(moved.library, { action: 'select', sessionId: 's-1', roleId: newId })
  assert.deepEqual(selected.select, { sessionId: 's-1', roleId: newId })
  assert.throws(() => applyOp(moved.library, { action: 'select', sessionId: '', roleId: newId }), OpError)

  const modBuiltin = applyOp(moved.library, { action: 'update', roleId: 'code-reviewer', role: { prompt: 'Modified' } }, 4000)
  const resetBuiltin = applyOp(modBuiltin.library, { action: 'reset', roleId: 'code-reviewer' }, 5000)
  assert.notEqual(resetBuiltin.library.roles.find(r => r.id === 'code-reviewer').prompt, 'Modified')
  assert.throws(() => applyOp(resetBuiltin.library, { action: 'reset', roleId: newId }), /not a built-in/)

  const deleted = applyOp(resetBuiltin.library, { action: 'delete', roleId: 'code-reviewer' })
  assert.equal(deleted.library.roles.some(r => r.id === 'code-reviewer'), false)
  const restored = applyOp(deleted.library, { action: 'restore_builtins' }, 6000)
  assert.deepEqual(restored.result.restored, ['code-reviewer'])
})

test('renderRolePrompt, extractRoleReferenceIds, and buildRoleReferenceMessage handle references and truncation', () => {
  const role = {
    id: 'sec-auditor',
    name: 'Sec Auditor',
    icon: '🔒',
    prompt: 'Inspect auth paths.',
    skills: [{ name: 'threat-model', description: 'Check threats', content: 'STRIDE' }],
    localSkills: ['security-audit'],
  }
  const rendered = renderRolePrompt(role)
  assert.match(rendered, /# Active role: 🔒 Sec Auditor/)
  assert.match(rendered, /threat-model/)
  assert.match(rendered, /security-audit/)
  assert.equal(renderRolePrompt(null), '')

  const ids = extractRoleReferenceIds({
    source: { kind: 'user' },
    content: [
      { type: 'text', text: 'Ask #role(id=sec-auditor, name=Sec) and #role(id=unknown-role) and #role(id=sec-auditor)' },
    ],
  })
  assert.deepEqual(ids, ['sec-auditor', 'unknown-role'])
  assert.deepEqual(extractRoleReferenceIds({ source: { kind: 'roles' }, content: [{ type: 'text', text: '#role(id=sec-auditor)' }] }), [])

  const refMsg = buildRoleReferenceMessage(ids, [role], '/tmp/roles')
  assert.equal(refMsg.source.kind, 'role-reference')
  assert.deepEqual(refMsg.source.roleIds, ['sec-auditor', 'unknown-role'])
  assert.match(refMsg.content[0].text, /Inspect auth paths\./)
  assert.match(refMsg.content[0].text, /not found in the roles library/)

  const hugeRole = { id: 'huge', name: 'Huge', icon: '', prompt: 'x'.repeat(60_000), skills: [], localSkills: [] }
  const truncated = buildRoleReferenceMessage(['huge'], [hugeRole], '/tmp/roles')
  assert.match(truncated.content[0].text, /\[truncated\]$/)
})

test('apply enforces HTTP version conflicts, prompt section assembly, pre-step role refs, tool catalog, and bridge', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-roles-host-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  const host = createRolesHost(t)

  assert.equal(globalThis[PROMPT_SECTION_ROLES_KEY]?.get('roles:active-role')?.size >= 1, true)
  assert.ok(globalThis[ROLES_BRIDGE_KEY])

  const unauth = await host.invokeHttp(STATE_PATH, { peer: undefined })
  assert.equal(unauth.statusCode, 401)
  const forbidden = await host.invokeHttp(STATE_PATH, { peer: { principal: { kind: 'guest' } } })
  assert.equal(forbidden.statusCode, 403)
  const badMethod = await host.invokeHttp(STATE_PATH, { method: 'POST' })
  assert.equal(badMethod.statusCode, 405)

  const stateRes = await host.invokeHttp(STATE_PATH)
  assert.equal(stateRes.statusCode, 200)
  const reviewer = stateRes.json.roles.find(r => r.id === 'code-reviewer')
  assert.ok(reviewer.version)

  const staleUpdate = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'update', roleId: 'code-reviewer', expectedVersion: 'stale-v0', role: { prompt: 'New' } },
  })
  assert.equal(staleUpdate.statusCode, 409)

  const okUpdate = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'update', roleId: 'code-reviewer', expectedVersion: reviewer.version, role: { prompt: 'Custom review prompt' } },
  })
  assert.equal(okUpdate.statusCode, 200)
  assert.ok(okUpdate.json.builtinModified.includes('code-reviewer'))

  const selectRes = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'select', sessionId: 'sess-1', roleId: 'code-reviewer' },
  })
  assert.equal(selectRes.statusCode, 200)
  assert.equal(selectRes.json.sessions['sess-1'], 'code-reviewer')
  assert.equal(host.injectedMessages.length, 1)
  assert.equal(host.injectedMessages[0].source.kind, 'roles')

  const sectionText = host.sections[0].text({ agent: { session: { id: 'sess-1' } } })
  assert.match(sectionText, /Custom review prompt/)

  const assembled = await host.runHook('system-prompt/assemble', {}, {}, async () => ({
    sections: [{ name: 'roles:active-role', text: sectionText, retire: false }],
  }))
  assert.match(assembled.sections[0].replacement, /updated role instructions/)

  const preStep = await host.runHook('agent/pre-step', { signal: new AbortController().signal }, async () => ({
    kind: 'enter',
    messages: [{ id: 'm1', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'Use #role(id=code-reviewer)' }] }],
  }))
  assert.equal(preStep.messages.length, 2)
  assert.equal(preStep.messages[1].source.kind, 'role-reference')

  const preStepIdempotent = await host.runHook('agent/pre-step', { signal: new AbortController().signal }, async () => preStep)
  assert.equal(preStepIdempotent.messages.length, 2)

  const sseRes = await host.invokeHttp(EVENTS_PATH)
  assert.equal(sseRes.statusCode, 200)
  assert.match(sseRes.body, /code-reviewer/)
  sseRes.res.emit('close')

  const tool = host.tools.get(TOOL_NAME)
  const catalog = await tool.execute({ action: 'catalog' }, {})
  assert.deepEqual(catalog.skills.map(s => s.name), ['tdd'])
  assert.equal(host.getLeaseDisposed(), 1)

  const listOut = await tool.execute({ action: 'list' }, { agent: { session: { id: 'sess-1' } } })
  assert.equal(listOut.currentRoleId, 'code-reviewer')

  await globalThis[ROLES_BRIDGE_KEY].assignSessionRole('sess-1', null)
  const afterClear = await host.invokeHttp(STATE_PATH)
  assert.equal(afterClear.json.sessions['sess-1'], undefined)
})
