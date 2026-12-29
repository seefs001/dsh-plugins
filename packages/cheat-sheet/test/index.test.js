import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import {
  ERROR_FILE_NAME,
  FILE_NAME,
  MIGRATED_FILE_NAME,
  USAGE_MIRROR_NAME,
  createCheatSheetFsStore,
  prefsEqual,
  serializeCheatSheetYaml,
  serializeUsageMirrorJson,
  validateCheatSheetText,
} from '../lib/fs-store.js'
import { apply } from '../lib/index.js'
import {
  DOMAIN_SPEC,
  InputError,
  MAX_RECIPES,
  applyManualBackfill,
  deleteRecipe,
  effectiveStickyForSession,
  explicitSkill,
  isRecipeId,
  isSkillName,
  loadedSkill,
  normalizeRecipe,
  recordUse,
  scanSessionSkillEvents,
  setMuted,
  setPinned,
  setSessionSticky,
  setSticky,
  toolResultSkill,
  upsertRecipe,
} from '../lib/state.js'

function createCheatSheetHost(t, options = {}) {
  let state = DOMAIN_SPEC.global.schema.parse(structuredClone(options.initialState ?? DOMAIN_SPEC.global.initial))
  const routes = new Map()
  const tools = new Map()
  const listeners = new Map()
  const effects = []
  let leaseDisposed = 0

  const services = {
    sessionQuery: {
      async filterSessions() {
        return options.backfillRecords ?? []
      },
      async readSession(sid) {
        return options.sessions?.[sid] ?? { events: [], inheritedEventCount: 0 }
      },
      async observeSession(sid) {
        return options.observed?.[sid] ?? null
      },
    },
    agents: {
      get: sid => options.agents?.[sid],
    },
    agentPresets: {
      async acquireScope() {
        return {
          key: 'scope-lease',
          async [Symbol.asyncDispose]() {
            leaseDisposed += 1
          },
        }
      },
    },
    skills: {
      async get(skillName, opts) {
        if (options.onSkillGet) return options.onSkillGet(skillName, opts)
        return null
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
    inject(deps, fn) {
      if (deps.includes('sessionQuery') && options.disableSessionQuery) return
      fn(Object.assign(Object.create(ctx), { sessionQuery: services.sessionQuery }))
    },
    storageDomain: {
      async open(spec) {
        assert.equal(spec.name, 'cheat_sheet')
        return {
          global: {
            get: () => state,
            async set(next) {
              state = spec.global.schema.parse(next)
            },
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

  t.after(async () => {
    for (const fn of effects.toReversed()) await fn?.()
  })

  const emit = (eventName, ...args) => {
    for (const fn of listeners.get(eventName) ?? []) fn(...args)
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
    let statusCode = 200
    const headers = {}
    let body = ''
    const res = {
      get statusCode() { return statusCode },
      set statusCode(code) { statusCode = code },
      setHeader(k, v) { headers[k.toLowerCase()] = v },
      end(chunk = '') { body += String(chunk) },
    }
    await route.handler(req, res, peer)
    return { statusCode, headers, body, json: body ? JSON.parse(body) : null }
  }

  return {
    ctx,
    routes,
    tools,
    emit,
    invokeHttp,
    getState: () => state,
    getLeaseDisposed: () => leaseDisposed,
  }
}

test('state reducers enforce sticky/muted exclusion, session overrides, recipe limits, and event scanning', () => {
  assert.equal(isSkillName('code-review'), true)
  assert.equal(isSkillName('/code-review'), false)
  assert.equal(isSkillName('Bad_Case'), false)
  assert.equal(isRecipeId('ship_v1-flow'), true)
  assert.equal(isRecipeId('-bad'), false)

  let state = structuredClone(DOMAIN_SPEC.global.initial)
  state = setPinned(state, 'tdd', true)
  assert.deepEqual(state.pinned, ['tdd'])
  assert.equal(setPinned(state, 'tdd', true), state)
  assert.throws(() => setPinned(state, 'BAD', true), InputError)

  state = setSticky(state, 'tdd', true)
  assert.deepEqual(state.sticky, ['tdd'])
  state = setMuted(state, 'tdd', true)
  assert.deepEqual(state.muted, ['tdd'])
  assert.deepEqual(state.sticky, [])
  state = setSticky(state, 'tdd', true)
  assert.deepEqual(state.sticky, ['tdd'])
  assert.deepEqual(state.muted, [])

  state = setSessionSticky(state, 'sess-1', 'tdd', false, 100)
  state = setSessionSticky(state, 'sess-1', 'research', true, 200)
  assert.deepEqual(effectiveStickyForSession(state, 'sess-1'), ['research'])
  assert.deepEqual(effectiveStickyForSession(state, 'sess-2'), ['tdd'])

  state = setSessionSticky(state, 'sess-1', 'tdd', true, 300)
  state = setSessionSticky(state, 'sess-1', 'research', false, 400)
  assert.equal(state.sessionSticky['sess-1'], undefined)

  const normalized = normalizeRecipe({
    id: 'Ship_Check',
    title: '  Ship Check  ',
    stage: 'unknown-stage',
    skills: ['tdd', 'code-review', 'tdd'],
    prompt: 'Run checks',
  })
  assert.deepEqual(normalized, {
    id: 'ship_check',
    title: 'Ship Check',
    stage: 'custom',
    skills: ['tdd', 'code-review'],
    prompt: 'Run checks',
  })

  state = upsertRecipe(state, normalized)
  assert.equal(state.recipes.length, 1)
  state = upsertRecipe(state, { ...normalized, title: 'Ship Check v2', stage: 'ship' })
  assert.equal(state.recipes.length, 1)
  assert.equal(state.recipes[0].stage, 'ship')
  state = deleteRecipe(state, 'ship_check')
  assert.equal(state.recipes.length, 0)

  let fullState = state
  for (let i = 0; i < MAX_RECIPES; i += 1) {
    fullState = upsertRecipe(fullState, { id: `r${i}`, title: `R${i}`, stage: 'build', skills: ['tdd'] })
  }
  assert.throws(
    () => upsertRecipe(fullState, { id: 'overflow', title: 'Over', stage: 'build', skills: ['tdd'] }),
    InputError,
  )

  state = recordUse(state, 'tdd', 'auto', 500)
  state = recordUse(state, 'tdd', 'manual', 400)
  assert.equal(state.counts.tdd, 2)
  assert.equal(state.manualCounts.tdd, 1)
  assert.equal(state.lastUsedAt.tdd, 500)

  state = applyManualBackfill(state, { tdd: 4, research: 2, invalid_name: 9 })
  assert.equal(state.manualBackfilled, true)
  assert.equal(state.manualCounts.tdd, 4)
  assert.equal(state.counts.tdd, 4)
  assert.equal(state.counts.research, 2)
  assert.equal(applyManualBackfill(state, { research: 99 }), state)

  const evManual = { type: 'user/message', surfaceOp: 'append', ts: 100, data: { source: { kind: 'skill-invocation', name: 'tdd' } } }
  const evReplaced = { type: 'user/message', surfaceOp: { op: 'replace' }, ts: 150, data: { source: { kind: 'skill-invocation', name: 'tdd' } } }
  const evAuto = { type: 'tool/result', ts: 200, data: { toolName: 'skill', isError: false, value: { name: 'code-review' } } }
  const evErr = { type: 'tool/result', ts: 250, data: { toolName: 'skill', isError: true, value: { name: 'code-review' } } }
  assert.equal(explicitSkill(evManual), 'tdd')
  assert.equal(explicitSkill(evReplaced), undefined)
  assert.equal(toolResultSkill(evAuto), 'code-review')
  assert.equal(toolResultSkill(evErr), undefined)
  assert.equal(loadedSkill({ name: 'skill' }, { isError: false, value: { name: 'tdd' } }), 'tdd')
  assert.equal(loadedSkill({ name: 'bash' }, { isError: false, value: { name: 'tdd' } }), undefined)

  const scanned = scanSessionSkillEvents([evManual, evReplaced, evAuto, evErr], 0)
  assert.deepEqual(scanned, [
    { name: 'code-review', mode: 'auto', count: 1, lastAt: 200 },
    { name: 'tdd', mode: 'manual', count: 1, lastAt: 100 },
  ])
  assert.equal(scanSessionSkillEvents([evManual, evAuto], 1).length, 1)
})

test('validateCheatSheetText and createCheatSheetFsStore handle YAML validation, migration, usage mirror, and sync writes', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-cs-fs-'))
  const prefsDir = join(dir, 'fs', 'prefs')
  const roPrefsDir = join(dir, 'ro', 'prefs')
  let liveState = {
    ...structuredClone(DOMAIN_SPEC.global.initial),
    pinned: ['tdd'],
    sticky: ['code-review'],
    counts: { tdd: 3 },
  }
  const applied = []
  let tail = Promise.resolve()
  const enqueue = fn => {
    const res = tail.then(fn)
    tail = res.catch(() => {})
    return res
  }

  const store = createCheatSheetFsStore({
    prefsDir,
    roPrefsDir,
    getState: () => liveState,
    applyExternalPrefs: async (nextPrefs, meta) => {
      applied.push({ nextPrefs, meta })
      liveState = { ...liveState, ...nextPrefs }
    },
    enqueue,
  })
  t.after(async () => {
    store.dispose()
    await rm(dir, { recursive: true, force: true })
  })

  const yamlText = serializeCheatSheetYaml({
    pinned: ['tdd', 'research'],
    sticky: ['tdd'],
    muted: ['tdd', 'old-skill'],
    recipes: [{ id: 'ship', title: 'Ship Flow', stage: 'ship', skills: ['tdd', 'code-review'], prompt: 'Verify all' }],
  })
  const parsed = validateCheatSheetText('/tmp/cheat-sheet.yaml', yamlText)
  assert.equal(parsed.ok, true)
  assert.deepEqual(parsed.meta.muted, ['old-skill'])
  assert.equal(parsed.meta.recipes[0].id, 'ship')
  assert.equal(prefsEqual(parsed.meta, parsed.meta), true)

  const readonlyKey = validateCheatSheetText('/tmp/cheat-sheet.yaml', 'pinned: []\ncounts: {}\n')
  assert.equal(readonlyKey.ok, false)
  assert.equal(readonlyKey.error.code, 'invalid_field')
  assert.match(readonlyKey.error.hint, /read-only/)

  const missingPinned = validateCheatSheetText('/tmp/cheat-sheet.yaml', 'sticky:\n  - tdd\n')
  assert.equal(missingPinned.ok, false)
  assert.equal(missingPinned.error.code, 'missing_field')

  const badSkill = validateCheatSheetText('/tmp/cheat-sheet.yaml', 'pinned:\n  - /bad-slash\n')
  assert.equal(badSkill.ok, false)
  assert.equal(badSkill.error.code, 'invalid_id')

  const badStage = validateCheatSheetText(
    '/tmp/cheat-sheet.yaml',
    'pinned: []\nrecipes:\n  - id: r1\n    title: T\n    stage: bogus\n    skills: [tdd]\n',
  )
  assert.equal(badStage.ok, false)
  assert.equal(badStage.error.code, 'invalid_field')

  assert.match(serializeUsageMirrorJson(liveState), /"tdd": 3/)

  const migrated = await store.init(liveState)
  assert.deepEqual(migrated.pinned, ['tdd'])
  assert.match(await readFile(join(prefsDir, MIGRATED_FILE_NAME), 'utf8'), /"sourceDomain": "cheat_sheet"/)
  assert.match(await readFile(join(roPrefsDir, USAGE_MIRROR_NAME), 'utf8'), /"tdd": 3/)

  const wrongPath = await store.validateWrite({ path: join(prefsDir, 'other.yaml'), afterText: 'pinned: []\n' })
  assert.equal(wrongPath.ok, false)
  assert.equal(wrongPath.error.code, 'invalid_path')

  const nextYaml = 'pinned:\n  - research\nsticky:\n  - tdd\n'
  const validWrite = await store.validateWrite({ path: store.getFilePath(), afterText: nextYaml })
  assert.equal(validWrite.ok, true)
  await writeFile(store.getFilePath(), validWrite.normalizedText, 'utf8')
  const committed = await store.commitWrite({ path: store.getFilePath(), afterText: validWrite.normalizedText, validation: validWrite })
  assert.equal(committed.ok, true)
  assert.equal(applied.length, 1)
  assert.deepEqual(liveState.pinned, ['research'])

  store.dispose()
  await writeFile(join(prefsDir, FILE_NAME), 'pinned: not-a-list\n', 'utf8')
  const reloadStore = createCheatSheetFsStore({
    prefsDir,
    roPrefsDir,
    getState: () => liveState,
    enqueue,
  })
  t.after(() => reloadStore.dispose())
  const fallback = await reloadStore.init(liveState)
  assert.deepEqual(fallback.pinned, ['research'])
  const errSidecar = JSON.parse(await readFile(join(prefsDir, ERROR_FILE_NAME), 'utf8'))
  assert.equal(errSidecar.code, 'invalid_field')
})

test('apply handles HTTP ops, skill detail scope lease, usage events, backfill, and cheat_sheet tool', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-cs-host-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  const skillCalls = []
  const host = createCheatSheetHost(t, {
    backfillRecords: [{ header: { id: 'hist-1' } }],
    sessions: {
      'hist-1': {
        inheritedEventCount: 0,
        events: [
          { type: 'user/message', surfaceOp: 'append', ts: 50, data: { source: { kind: 'skill-invocation', name: 'tdd' } } },
        ],
      },
      'sess-live': {
        inheritedEventCount: 0,
        events: [
          { type: 'tool/result', ts: 100, data: { toolName: 'skill', isError: false, value: { name: 'code-review' } } },
        ],
      },
    },
    observed: { 'sess-live': { header: { cwd: '/repo/demo' } } },
    onSkillGet(skillName, opts) {
      skillCalls.push({ skillName, opts })
      if (skillName !== 'tdd') return null
      return {
        name: 'tdd',
        description: 'Test-driven workflow',
        content: '# TDD',
        source: 'user',
        provider: 'local',
        invocation: { modelInvocable: true, userInvocable: true },
      }
    },
  })

  await apply(host.ctx)

  const unauth = await host.invokeHttp('/cheat-sheet/state', { peer: undefined })
  assert.equal(unauth.statusCode, 401)
  const forbidden = await host.invokeHttp('/cheat-sheet/state', { peer: { principal: { kind: 'guest' } } })
  assert.equal(forbidden.statusCode, 403)
  const badMethod = await host.invokeHttp('/cheat-sheet/state', { method: 'POST' })
  assert.equal(badMethod.statusCode, 405)

  const pinned = await host.invokeHttp('/cheat-sheet/op', {
    method: 'POST',
    body: { action: 'pin', name: 'tdd', pinned: true },
  })
  assert.equal(pinned.statusCode, 200)
  assert.deepEqual(pinned.json.pinned, ['tdd'])
  assert.equal(typeof pinned.json.descriptionsAvailable, 'boolean')

  const recipe = await host.invokeHttp('/cheat-sheet/op', {
    method: 'POST',
    body: { action: 'upsert_recipe', recipe: { id: 'debug-flow', title: 'Debug', stage: 'debug', skills: ['tdd'] } },
  })
  assert.equal(recipe.statusCode, 200)
  assert.equal(recipe.json.recipes.length, 1)

  host.emit('session/event', { id: 'sess-live' }, {
    type: 'user/message',
    surfaceOp: 'append',
    data: { source: { kind: 'skill-invocation', name: 'tdd' } },
  })
  host.emit('tools/result', { name: 'skill', agent: { id: 'sess-live' } }, {
    isError: false,
    value: { name: 'code-review' },
  })

  const sessionSkills = await host.invokeHttp('/cheat-sheet/session-skills?sessionId=sess-live')
  assert.equal(sessionSkills.statusCode, 200)
  assert.deepEqual(sessionSkills.json.events.map(e => e.name).toSorted(), ['code-review', 'tdd'])

  const detail = await host.invokeHttp('/cheat-sheet/skill?name=tdd&sessionId=sess-live')
  assert.equal(detail.statusCode, 200)
  assert.equal(detail.json.found, true)
  assert.equal(skillCalls[0].opts.cwd, '/repo/demo')
  assert.equal(skillCalls[0].opts.scope, 'scope-lease')
  assert.equal(host.getLeaseDisposed(), 1)

  const notFound = await host.invokeHttp('/cheat-sheet/skill?name=missing-skill')
  assert.equal(notFound.statusCode, 200)
  assert.equal(notFound.json.found, false)

  const manualCounts = await host.invokeHttp('/cheat-sheet/manual-counts')
  assert.equal(manualCounts.statusCode, 200)
  assert.ok(manualCounts.json.manualCounts.tdd >= 1)

  const tool = host.tools.get('cheat_sheet')
  assert.ok(tool)
  const toolRes = await tool.execute({ action: 'sticky', name: 'tdd', sticky: true })
  assert.deepEqual(toolRes.sticky, ['tdd'])

  const badOp = await host.invokeHttp('/cheat-sheet/op', { method: 'POST', body: { action: 'invalid' } })
  assert.equal(badOp.statusCode, 400)
})
