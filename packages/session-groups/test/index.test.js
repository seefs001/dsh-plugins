import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import {
  ERROR_FILE_NAME,
  FILE_NAME,
  MIGRATED_FILE_NAME,
  createSessionGroupsFsStore,
  groupsEqual,
  serializeSessionGroupsYaml,
  validateSessionGroupsText,
} from '../lib/fs-store.js'
import {
  DOMAIN_SPEC,
  OP_PATH,
  OpError,
  SMART_OP_PATH,
  SMART_PATH,
  STATE_PATH,
  TOOL_NAME,
  apply,
  applyOp,
  normalizeState,
} from '../lib/index.js'
import {
  addBoundedSet,
  attachSessionLifecycleBus,
  classifyAbnormalTurnEnd,
  classifyColdSessionEvents,
  hasActiveSubagents,
  hasPendingInbox,
  normalizeArchivedSessionIds,
  setBoundedMap,
} from '../lib/session-lifecycle.js'
import { normalizeSettings } from '../lib/triage.js'

function createSessionGroupsHost(t, options = {}) {
  let state = DOMAIN_SPEC.global.schema.parse(structuredClone(options.initialState ?? DOMAIN_SPEC.global.initial))
  const triageRecords = new Map()
  const suggestionRecords = new Map()
  const routes = new Map()
  const tools = new Map()
  const listeners = new Map()
  const effects = []

  const services = {
    sessionQuery: {
      async listSessions() {
        return options.sessions ?? []
      },
      async filterSessions() {
        return options.sessions ?? []
      },
      async readSession() {
        return { events: [] }
      },
    },
    agents: {
      get: () => undefined,
      list: () => [],
    },
  }

  const ctx = {
    logger: { warn() {} },
    connection: {},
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
    storageDomain: {
      async open(spec) {
        if (spec.name === 'session_groups') {
          return {
            global: {
              get: () => state,
              async set(next) {
                state = spec.global.schema.parse(next)
              },
            },
            async close() {},
          }
        }
        return {
          table(name) {
            const map = name === 'triage' ? triageRecords : suggestionRecords
            return {
              get: k => map.get(k),
              async put(k, v) { map.set(k, v) },
              async delete(k) { map.delete(k) },
              async deleteMany(keys) { for (const k of keys) map.delete(k) },
              entries: () => map.entries(),
              get size() { return map.size },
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

  apply(ctx, options.config)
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
    const headers = {}
    let body = ''
    const res = Object.assign(new EventEmitter(), {
      destroyed: false,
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
    return { statusCode: res.statusCode, headers, body, json: body ? JSON.parse(body) : null }
  }

  return { ctx, tools, emit, invokeHttp, getState: () => state }
}

test('normalizeState and applyOp enforce single manual membership, pins, reordering, and smart group constraints', () => {
  assert.throws(() => normalizeState(null), TypeError)

  const normalized = normalizeState({
    groups: [
      { id: 'g1', name: 'Work', sessionIds: ['s1', 's2'], pinned: ['s1', 'ghost'] },
      { id: 'g2', name: 'Other', sessionIds: ['s1', 's3'], pinned: ['s1'] },
      { id: 'g-smart', name: 'Smart', kind: 'smart', ruleMatch: 'any', rules: ['status.pending = true'] },
      { id: 'g-bad-smart', name: 'Invalid', kind: 'smart', rules: [] },
    ],
  })
  assert.equal(normalized.groups.length, 3)
  assert.deepEqual(normalized.groups[0].pinned, ['s1'])
  assert.deepEqual(normalized.groups[1].sessionIds, ['s3'])
  assert.deepEqual(normalized.groups[1].pinned, [])

  let state = { version: 1, groups: [] }
  const createdA = applyOp(state, { action: 'create', name: 'Alpha', sessionIds: ['s1', 's2'], autoAssign: true })
  state = createdA.state
  const idA = createdA.result.groupId

  const createdB = applyOp(state, { action: 'create', name: 'Beta' })
  state = createdB.state
  const idB = createdB.result.groupId

  state = applyOp(state, { action: 'pin', sessionId: 's1', pinned: true }).state
  assert.deepEqual(state.groups[0].pinned, ['s1'])

  state = applyOp(state, { action: 'add', groupId: idB, sessionId: 's1' }).state
  assert.deepEqual(state.groups[0].sessionIds, ['s2'])
  assert.deepEqual(state.groups[0].pinned, [])
  assert.deepEqual(state.groups[1].sessionIds, ['s1'])

  state = applyOp(state, { action: 'move_group', groupId: idB, beforeGroupId: idA }).state
  assert.deepEqual(state.groups.map(g => g.id), [idB, idA])

  const smartCreate = applyOp(state, {
    action: 'create',
    kind: 'smart',
    name: 'Pending',
    ruleMatch: 'any',
    rules: ['status.pending = true'],
  })
  state = smartCreate.state
  const smartId = smartCreate.result.groupId

  assert.throws(() => applyOp(state, { action: 'add', groupId: smartId, sessionId: 's9' }), OpError)
  assert.throws(() => applyOp(state, { action: 'create', kind: 'smart', name: 'Bad', rules: ['status.pending = true'], sessionIds: ['s9'] }), OpError)

  const updated = applyOp(state, {
    action: 'update_group',
    groupId: smartId,
    name: 'Urgent Pending',
    ruleMatch: 'all',
    rules: ['status.pending = true', 'board.stale = true'],
  })
  assert.equal(updated.result.changes.ruleMatch.to, 'all')
  assert.deepEqual(updated.result.changes.rules.added, ['board.stale = true'])

  state = applyOp(updated.state, { action: 'remove_many', sessionIds: ['s1', 's2'] }).state
  assert.deepEqual(state.groups.find(g => g.id === idA).sessionIds, [])
  state = applyOp(state, { action: 'delete', groupId: idB }).state
  assert.equal(state.groups.some(g => g.id === idB), false)
})

test('session-lifecycle helpers, bus state transitions, and triage normalizeSettings work deterministically', () => {
  const m = new Map()
  setBoundedMap(m, 'a', 1, 2)
  setBoundedMap(m, 'b', 2, 2)
  setBoundedMap(m, 'c', 3, 2)
  assert.deepEqual([...m.keys()], ['b', 'c'])

  const s = new Set()
  addBoundedSet(s, 'x', 2)
  addBoundedSet(s, 'y', 2)
  addBoundedSet(s, 'z', 2)
  assert.deepEqual([...s], ['y', 'z'])

  assert.deepEqual(normalizeArchivedSessionIds({ sessionId: 's1' }), ['s1'])
  assert.deepEqual(normalizeArchivedSessionIds({ sessionIds: ['s1', '', 's2'] }), ['s1', 's2'])

  assert.deepEqual(classifyAbnormalTurnEnd({ kind: 'error', error: { message: 'boom' } }), { reason: 'error', detail: 'boom' })
  assert.deepEqual(classifyAbnormalTurnEnd({ kind: 'interrupted' }), { reason: 'interrupted' })
  assert.deepEqual(classifyAbnormalTurnEnd({ kind: 'aborted', reason: { kind: 'disposed' } }), { reason: 'interrupted' })
  assert.equal(classifyAbnormalTurnEnd({ kind: 'completed' }), null)

  assert.deepEqual(classifyColdSessionEvents([{ type: 'turn/start' }]), { reason: 'interrupted' })
  assert.equal(classifyColdSessionEvents([{ type: 'turn/start' }, { type: 'turn/end', data: { reason: { kind: 'completed' } } }]), null)

  assert.equal(hasPendingInbox({ status: 'running', inbox: { nextTurn: [{}] } }), true)
  assert.equal(hasPendingInbox({ status: 'idle', inbox: { nextTurn: [{}] } }), false)
  assert.equal(hasActiveSubagents({ get: () => ({ capacityOf: () => ({ running: 1 }) }) }, { session: { header: { origin: 'main' } } }), true)
  assert.equal(hasActiveSubagents({ get: () => ({ capacityOf: () => ({ running: 1 }) }) }, { session: { header: { origin: 'subagent' } } }), false)

  assert.deepEqual(normalizeSettings({ mode: 'auto', autoThreshold: 1.5, provider: ' openai ' }), {
    mode: 'auto',
    provider: 'openai',
    model: '',
    reasoningEffort: '',
    autoThreshold: 0.99,
  })
  assert.equal(normalizeSettings({ mode: 'bogus', autoThreshold: 0.1 }).mode, 'manual')
  assert.equal(normalizeSettings({ autoThreshold: 0.1 }).autoThreshold, 0.5)

  const listeners = new Map()
  const mockCtx = {
    on(eventName, handler) {
      const arr = listeners.get(eventName) ?? []
      arr.push(handler)
      listeners.set(eventName, arr)
      return () => {
        const cur = listeners.get(eventName)
        const idx = cur?.indexOf(handler) ?? -1
        if (idx >= 0) cur.splice(idx, 1)
      }
    },
    get: () => undefined,
  }
  const handle = attachSessionLifecycleBus(mockCtx)
  const seen = []
  handle.on('turn/start', e => seen.push(`start:${e.sessionId}`))
  handle.on('turn/ready', e => seen.push(`ready:${e.sessionId}`))
  handle.on('session/archived', e => seen.push(`archived:${e.sessionIds.join(',')}`))

  for (const fn of listeners.get('session/event') ?? []) {
    fn({ id: 's-bus', header: { origin: 'main' } }, { type: 'turn/start' })
    fn({ id: 's-bus', header: { origin: 'main' } }, { type: 'turn/end', data: { reason: { kind: 'completed' } } })
  }
  for (const fn of listeners.get('workspace/session-archived') ?? []) {
    fn({ sessionIds: ['s-bus'] })
  }
  assert.deepEqual(seen, ['start:s-bus', 'ready:s-bus', 'archived:s-bus'])
  handle.dispose()
})

test('validateSessionGroupsText and createSessionGroupsFsStore enforce schema, migration, sync write, and error sidecars', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-sg-fs-'))
  const prefsDir = join(dir, 'fs', 'prefs')
  let liveState = {
    version: 1,
    groups: [
      { id: 'g1', name: 'Core', kind: 'manual', autoAssign: true, sessionIds: ['s1'], pinned: ['s1'] },
      { id: 'g2', name: 'Needs Action', kind: 'smart', ruleMatch: 'any', rules: ['status.pending = true'], sessionIds: [], pinned: [] },
    ],
  }
  let tail = Promise.resolve()
  const enqueue = fn => {
    const res = tail.then(fn)
    tail = res.catch(() => {})
    return res
  }

  const yamlText = serializeSessionGroupsYaml(liveState.groups)
  const checked = validateSessionGroupsText('/tmp/session-groups.yaml', yamlText)
  assert.equal(checked.ok, true)
  assert.equal(groupsEqual(checked.meta.groups, liveState.groups), true)

  const dupSession = validateSessionGroupsText('/tmp/session-groups.yaml', [
    'groups:',
    '  - id: g1',
    '    name: A',
    '    sessionIds: [s1]',
    '    pinned: []',
    '  - id: g2',
    '    name: B',
    '    sessionIds: [s1]',
    '    pinned: []',
  ].join('\n'))
  assert.equal(dupSession.ok, false)
  assert.equal(dupSession.error.code, 'invalid_field')

  const badPinned = validateSessionGroupsText('/tmp/session-groups.yaml', [
    'groups:',
    '  - id: g1',
    '    name: A',
    '    sessionIds: [s1]',
    '    pinned: [s2]',
  ].join('\n'))
  assert.equal(badPinned.ok, false)
  assert.equal(badPinned.error.code, 'invalid_field')

  const typoKey = validateSessionGroupsText('/tmp/session-groups.yaml', [
    'groups:',
    '  - id: g1',
    '    name: A',
    '    pinnedSessionIds: []',
  ].join('\n'))
  assert.equal(typoKey.ok, false)
  assert.match(typoKey.error.hint, /Use "pinned"/)

  const smartWithSessions = validateSessionGroupsText('/tmp/session-groups.yaml', [
    'groups:',
    '  - id: g1',
    '    name: Smart',
    '    kind: smart',
    '    rules: ["status.pending = true"]',
    '    sessionIds: [s1]',
  ].join('\n'))
  assert.equal(smartWithSessions.ok, false)

  const store = createSessionGroupsFsStore({
    prefsDir,
    getState: () => liveState,
    applyExternalState: async next => { liveState = next },
    enqueue,
  })
  t.after(async () => {
    store.dispose()
    await rm(dir, { recursive: true, force: true })
  })

  const migrated = await store.init(liveState)
  assert.equal(migrated.groups.length, 2)
  assert.match(await readFile(join(prefsDir, MIGRATED_FILE_NAME), 'utf8'), /"sourceDomain": "session_groups"/)

  const wrongPath = await store.validateWrite({ path: join(prefsDir, 'wrong.yaml'), afterText: 'groups: []\n' })
  assert.equal(wrongPath.ok, false)
  assert.equal(wrongPath.error.code, 'invalid_path')

  const updatedYaml = 'groups:\n  - id: g1\n    name: Renamed\n    sessionIds: [s1, s2]\n    pinned: [s2]\n'
  const validWrite = await store.validateWrite({ path: store.getFilePath(), afterText: updatedYaml })
  assert.equal(validWrite.ok, true)
  await writeFile(store.getFilePath(), validWrite.normalizedText, 'utf8')
  const committed = await store.commitWrite({ path: store.getFilePath(), afterText: validWrite.normalizedText, validation: validWrite })
  assert.equal(committed.ok, true)
  assert.equal(liveState.groups[0].name, 'Renamed')

  store.dispose()
  await writeFile(join(prefsDir, FILE_NAME), 'groups: not-a-list\n', 'utf8')
  const reloadStore = createSessionGroupsFsStore({ prefsDir, getState: () => liveState, enqueue })
  t.after(() => reloadStore.dispose())
  const fallback = await reloadStore.init(liveState)
  assert.equal(fallback.groups[0].name, 'Renamed')
  const errSidecar = JSON.parse(await readFile(join(prefsDir, ERROR_FILE_NAME), 'utf8'))
  assert.equal(errSidecar.code, 'invalid_field')
})

test('apply exposes HTTP state/op/smart routes, preview_smart_rules, presets, session deletion sync, and tool', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-sg-host-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  const host = createSessionGroupsHost(t, {
    sessions: [
      { header: { id: 's-1', title: 'Alpha release', origin: 'main' }, updatedAt: Date.now() },
      { header: { id: 's-2', title: 'Beta bugfix', origin: 'main' }, updatedAt: Date.now() },
    ],
  })

  const unauth = await host.invokeHttp(STATE_PATH, { peer: undefined })
  assert.equal(unauth.statusCode, 401)
  const forbidden = await host.invokeHttp(STATE_PATH, { peer: { principal: { kind: 'guest' } } })
  assert.equal(forbidden.statusCode, 403)
  const badMethod = await host.invokeHttp(STATE_PATH, { method: 'POST' })
  assert.equal(badMethod.statusCode, 405)

  const created = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'create', name: 'Release', sessionIds: ['s-1'] },
  })
  assert.equal(created.statusCode, 200)
  assert.equal(created.json.groups.length, 1)

  const preview = await host.invokeHttp(SMART_OP_PATH, {
    method: 'POST',
    body: { action: 'preview_smart_rules', ruleMatch: 'all', rules: ['title contains alpha'] },
  })
  assert.equal(preview.statusCode, 200)
  assert.equal(preview.json.ok, true)
  assert.equal(preview.json.nextCount, 1)
  assert.equal(preview.json.added[0].id, 's-1')

  const preset = await host.invokeHttp(SMART_OP_PATH, {
    method: 'POST',
    body: { action: 'create_preset', presetId: 'inbox', locale: 'en' },
  })
  assert.equal(preset.statusCode, 200)
  assert.ok(preset.json.groups.some(g => g.kind === 'smart'))

  const smartSnap = await host.invokeHttp(`${SMART_PATH}?force=1`)
  assert.equal(smartSnap.statusCode, 200)
  assert.ok(Array.isArray(smartSnap.json.presets))

  const applyPlanRes = await host.invokeHttp(SMART_OP_PATH, {
    method: 'POST',
    body: {
      action: 'apply_plan',
      items: [{ sessionId: 's-2', proposedGroupName: 'Bugfixes', confidence: 0.9, reason: 'Matches bugfix' }],
    },
  })
  assert.equal(applyPlanRes.statusCode, 200)
  assert.equal(applyPlanRes.json.appliedCount, 1)

  host.emit('workspace/session-deleted', { sessionIds: ['s-1'] })
  const afterDelete = await host.invokeHttp(STATE_PATH)
  assert.deepEqual(afterDelete.json.groups.find(g => g.name === 'Release').sessionIds, [])

  const tool = host.tools.get(TOOL_NAME)
  assert.ok(tool)
  const listed = await tool.execute({ action: 'list' })
  assert.equal(listed.groups.length, 3)
})
