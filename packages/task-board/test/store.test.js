import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { mkdir, mkdtemp, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BUS_KEY, attachDshFsHostRuntime, getDshFsBus } from '../lib/dsh-fs.js'
import { createBoardFsStore, parseFrontmatterDoc, serializeTaskMd } from '../lib/fs-store.js'
import {
  ACK_RUNTIME_PATH,
  OP_PATH,
  READ_TOOL,
  SOURCE_KIND,
  START_SESSION_PATH,
  STATE_PATH,
  TASK_BOARD_BRIDGE_KEY,
  WRITE_TOOL,
  apply,
} from '../lib/index.js'
import {
  DOMAIN_SPEC,
  MAX_CLOSED_TASKS,
  OpError,
  normalizeState,
  pruneState,
  applyOp,
  createInitialState,
  findTaskIds,
  stagesForProject,
  taskIdentifier,
} from '../lib/state.js'

function createMemoryHost(options = {}) {
  let stored = structuredClone(DOMAIN_SPEC.global.initial)
  let closed = false
  let openFailuresRemaining = options.alreadyOpenRetries ?? 0
  const routes = new Map()
  const tools = new Map()
  const effects = []
  const listeners = new Map()
  const liveAgents = new Map()
  const sessionEvents = new Map()
  const sessionCwds = new Map()
  const createdSessions = []
  const renamedSessions = []
  const prompts = []
  const registeredWorkspaces = []
  const archivedSessions = []
  const createdWorktrees = []

  const registerSession = (sessionId, { cwd = '', events = [], origin = 'user', status = 'idle' } = {}) => {
    const session = {
      id: sessionId,
      header: { cwd, origin },
      snapshotEvents: () => sessionEvents.get(sessionId) ?? [],
    }
    sessionEvents.set(sessionId, events)
    if (cwd) sessionCwds.set(sessionId, cwd)
    const agent = { id: sessionId, session, status }
    liveAgents.set(sessionId, agent)
    return agent
  }

  const optionalServices = {
    agents: {
      get: id => liveAgents.get(id),
    },
    workspaceController: {
      async create(payload) {
        registeredWorkspaces.push(payload)
      },
      async archiveSession(payload) {
        archivedSessions.push(payload)
      },
    },
    ...(options.withWorktrees
      ? {
          worktrees: {
            async create(agent, opts) {
              const path = `/tmp/worktrees/${opts.name}`
              createdWorktrees.push({ helperSessionId: agent?.session?.id, name: opts.name, path })
              return { branch: opts.name, path }
            },
          },
        }
      : {}),
  }

  const ctx = {
    logger: { warn() {} },
    get(serviceName) {
      return optionalServices[serviceName]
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
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') effects.push(dispose)
      return dispose
    },
    storageDomain: {
      async open(spec) {
        assert.equal(spec.name, 'task_board')
        if (openFailuresRemaining > 0) {
          openFailuresRemaining -= 1
          const err = new Error('Domain already open')
          err.code = 'already-open'
          throw err
        }
        return {
          global: {
            get: () => stored,
            async set(next) {
              stored = spec.global.schema.parse(next)
            },
          },
          async close() {
            closed = true
          },
        }
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
    connection: {},
    workingDirectory: {
      defaultDirectory: options.defaultDirectory ?? '/workspace/default',
      get(session) {
        return sessionCwds.get(session?.id) ?? session?.header?.cwd ?? undefined
      },
    },
    sessionController: {
      async create(payload) {
        const sid = payload.sessionId ?? `helper-${createdSessions.length + 1}`
        createdSessions.push({ ...payload, sessionId: sid })
        registerSession(sid, { cwd: payload.cwd ?? '' })
        return { sessionId: sid }
      },
      async rename(payload) {
        renamedSessions.push(payload)
      },
      async prompt(payload, signal) {
        prompts.push({ payload, signal })
      },
      async resolveAgent(sessionId) {
        const agent = liveAgents.get(sessionId)
        if (!agent) return { error: new Error('not found') }
        return { agent }
      },
    },
    inject(deps, fn) {
      if (deps.includes('tools')) fn(ctx)
    },
    tools: {
      register(tool) {
        tools.set(tool.name, tool)
        return () => tools.delete(tool.name)
      },
    },
  }

  apply(ctx)

  const invokeHttp = async (urlPath, opts = {}) => {
    const parsedUrl = new URL(urlPath, 'http://127.0.0.1')
    const route = routes.get(parsedUrl.pathname)
    assert.ok(route, `route ${parsedUrl.pathname} should be registered`)
    const method = opts.method ?? 'GET'
    const body = typeof opts.body === 'string'
      ? opts.body
      : opts.body !== undefined
        ? JSON.stringify(opts.body)
        : ''
    const peer = 'peer' in opts ? opts.peer : { principal: { kind: 'owner' } }
    const req = Readable.from(body ? [Buffer.from(body, 'utf8')] : [])
    req.method = method
    req.url = urlPath
    const headers = {}
    let statusCode = 200
    let ended = ''
    const res = {
      writableEnded: false,
      destroyed: false,
      set statusCode(code) { statusCode = code },
      get statusCode() { return statusCode },
      setHeader(k, v) { headers[k.toLowerCase()] = v },
      end(chunk = '') {
        ended += chunk
        this.writableEnded = true
      },
    }
    await route.handler(req, res, peer)
    return {
      statusCode,
      headers,
      body: ended,
      json: ended ? JSON.parse(ended) : null,
    }
  }

  const runPreStep = async ({ agent, step = 1, messages = [], signal = new AbortController().signal }) => {
    const handlers = listeners.get('agent/pre-step') ?? []
    let index = 0
    const next = async () => {
      if (index < handlers.length) {
        const fn = handlers[index++]
        return fn({ agent, step, signal }, next)
      }
      return { kind: 'proceed', messages }
    }
    return next()
  }

  const emitSessionEvent = (session, event) => {
    for (const handler of listeners.get('session/event') ?? []) {
      handler(session, event)
    }
  }

  return {
    ctx,
    routes,
    tools,
    registerSession,
    setSessionEvents(sessionId, events) {
      sessionEvents.set(sessionId, events)
    },
    invokeHttp,
    runPreStep,
    emitSessionEvent,
    createdSessions,
    renamedSessions,
    prompts,
    registeredWorkspaces,
    archivedSessions,
    createdWorktrees,
    getStored: () => stored,
    isClosed: () => closed,
    async dispose() {
      for (const fn of effects.toReversed()) await fn()
    },
  }
}

test('custom stages CRUD supports create, rename/recolor, reorder, and guarded migration on delete', () => {
  let state = createInitialState()

  let res = applyOp(state, {
    action: 'create_stage',
    name: 'QA Testing',
    category: 'started',
    color: '#26b5ce',
  })
  state = res.state
  const qaStage = res.result.stage
  assert.equal(qaStage.name, 'QA Testing')
  assert.equal(qaStage.color, '#26b5ce')
  assert.equal(qaStage.category, 'started')
  assert.equal(qaStage.version, 1)

  res = applyOp(state, {
    action: 'update_stage',
    stageId: qaStage.id,
    name: 'QA Verify',
    color: '#a78bfa',
    expectedVersion: 1,
  })
  state = res.state
  assert.equal(res.result.stage.name, 'QA Verify')
  assert.equal(res.result.stage.color, '#a78bfa')
  assert.equal(res.result.stage.version, 2)

  const startedBefore = stagesForProject(state, null).filter(s => s.category === 'started')
  assert.equal(startedBefore.length, 4)
  assert.deepEqual(startedBefore.map(s => s.name).toSorted(), ['In Progress', 'Needs Me', 'QA Verify', 'Review'])

  res = applyOp(state, {
    action: 'reorder_stages',
    stageIds: [qaStage.id, 'stg_progress', 'stg_waiting', 'stg_review'],
  })
  state = res.state
  const ordered = stagesForProject(state, null)
  assert.deepEqual(
    ordered.filter(s => s.category === 'started').map(s => s.name),
    ['QA Verify', 'In Progress', 'Needs Me', 'Review'],
  )
  assert.equal(ordered[0].category, 'unstarted')
  assert.equal(ordered[ordered.length - 1].category, 'cancelled')

  res = applyOp(state, {
    action: 'reorder_stages',
    stageIds: ['stg_progress', 'stg_waiting', 'stg_review', qaStage.id],
  })
  state = res.state
  assert.deepEqual(
    stagesForProject(state, null).filter(s => s.category === 'started').map(s => s.name),
    ['In Progress', 'Needs Me', 'Review', 'QA Verify'],
  )

  res = applyOp(state, {
    action: 'create_task',
    title: 'Verify staging deployment',
    statusId: qaStage.id,
  }, { now: 1_000 })
  state = res.state
  const task = res.result.task
  assert.equal(task.statusId, qaStage.id)
  assert.equal(task.completedAt, null)

  assert.throws(
    () => applyOp(state, { action: 'delete_stage', stageId: qaStage.id }),
    err => err instanceof OpError && /moveToStageId/i.test(err.message),
  )

  res = applyOp(state, {
    action: 'delete_stage',
    stageId: qaStage.id,
    moveToStageId: 'stg_done',
  }, { now: 2_000 })
  state = res.state
  assert.equal(res.result.deletedStageId, qaStage.id)
  assert.equal(res.result.migratedCount, 1)
  assert.equal(state.stages.some(s => s.id === qaStage.id), false)

  const migrated = state.tasks.find(t => t.id === task.id)
  assert.equal(migrated.statusId, 'stg_done')
  assert.equal(migrated.completedAt, 2_000)

  res = applyOp(state, { action: 'create_stage', name: 'Archive Hold', category: 'completed' })
  state = res.state
  const holdId = res.result.stage.id
  res = applyOp(state, { action: 'move_task', taskId: task.id, statusId: holdId }, { now: 2_500 })
  state = res.state
  res = applyOp(state, { action: 'delete_stage', stageId: holdId, moveToStageId: 'stg_progress' }, { now: 3_000 })
  state = res.state
  const reopened = state.tasks.find(t => t.id === task.id)
  assert.equal(reopened.statusId, 'stg_progress')
  assert.equal(reopened.completedAt, null)
})

test('custom labels CRUD supports create, update, auto-create on task create, and stripping on delete', () => {
  let state = createInitialState()

  let res = applyOp(state, { action: 'create_label', name: 'Bug', color: '#ef4444' })
  state = res.state
  const bugLabel = res.result.label
  assert.equal(bugLabel.name, 'Bug')
  assert.equal(bugLabel.color, '#ef4444')

  res = applyOp(state, {
    action: 'update_label',
    labelId: bugLabel.id,
    name: 'Defect',
    color: '#f97316',
    expectedVersion: 1,
  })
  state = res.state
  assert.equal(res.result.label.name, 'Defect')
  assert.equal(res.result.label.color, '#f97316')
  assert.equal(res.result.label.version, 2)

  res = applyOp(state, {
    action: 'create_task',
    title: 'Fix login redirect loop',
    labels: ['defect', 'Backend'],
    autoCreateLabels: true,
  })
  state = res.state
  const task = res.result.task
  assert.equal(state.labels.length, 2)
  const backendLabel = state.labels.find(l => l.name === 'Backend')
  assert.ok(backendLabel)
  assert.deepEqual(task.labelIds, [bugLabel.id, backendLabel.id])

  res = applyOp(state, { action: 'delete_label', labelId: bugLabel.id })
  state = res.state
  assert.equal(res.result.deletedLabelId, bugLabel.id)
  assert.equal(state.labels.some(l => l.id === bugLabel.id), false)
  const updatedTask = state.tasks.find(t => t.id === task.id)
  assert.deepEqual(updatedTask.labelIds, [backendLabel.id])
  assert.equal(updatedTask.version, 2)
})

test('tasks and subtasks lifecycle enforces identifiers, optimistic 409 conflicts, circular guards, bulk ops, and findTaskIds', () => {
  let state = createInitialState()

  let res = applyOp(state, { action: 'create_project', name: 'Payments', key: 'PAY', cwd: '/repo/payments' })
  state = res.state
  const payProject = res.result.project

  res = applyOp(state, { action: 'create_task', projectId: payProject.id, title: 'Implement checkout webhook' })
  state = res.state
  const parentTask = res.result.task
  assert.equal(res.result.identifier, 'PAY-1')
  assert.equal(taskIdentifier(state, parentTask), 'PAY-1')

  res = applyOp(state, { action: 'update_task', taskId: 'PAY-1', title: 'Implement Stripe webhook', expectedVersion: 1 })
  state = res.state
  assert.equal(res.result.task.version, 2)

  assert.throws(
    () => applyOp(state, { action: 'update_task', taskId: 'PAY-1', title: 'Stale write', expectedVersion: 1 }),
    err => err instanceof OpError && err.status === 409 && err.code === 'version_conflict' && err.details?.currentVersion === 2,
  )

  res = applyOp(state, { action: 'add_subtask', parentTaskId: 'PAY-1', title: 'Verify webhook signature' })
  state = res.state
  const childTask = res.result.task
  assert.equal(res.result.identifier, 'PAY-2')
  assert.equal(childTask.parentTaskId, parentTask.id)

  res = applyOp(state, { action: 'add_subtask', parentTaskId: childTask.id, title: 'Add replay window test' })
  state = res.state
  const grandChild = res.result.task
  assert.equal(res.result.identifier, 'PAY-3')

  assert.throws(
    () => applyOp(state, { action: 'update_task', taskId: parentTask.id, parentTaskId: parentTask.id }),
    err => err instanceof OpError && /own parent/i.test(err.message),
  )
  assert.throws(
    () => applyOp(state, { action: 'update_task', taskId: parentTask.id, parentTaskId: grandChild.id }),
    err => err instanceof OpError && /descendant/i.test(err.message),
  )

  res = applyOp(state, {
    action: 'bulk_create',
    projectId: payProject.id,
    items: [
      { title: 'Add idempotency key' },
      { title: 'Emit audit metrics', priority: 'high' },
    ],
  })
  state = res.state
  assert.deepEqual(res.result.created.map(item => item.identifier), ['PAY-4', 'PAY-5'])

  res = applyOp(state, {
    action: 'bulk_update',
    items: [
      { task: 'PAY-4', stage: 'In Progress', priority: 'urgent' },
      { task: 'PAY-5', stage: 'Review' },
    ],
  })
  state = res.state
  assert.equal(res.result.updated.length, 2)
  assert.equal(state.tasks.find(t => t.number === 4).statusId, 'stg_progress')
  assert.equal(state.tasks.find(t => t.number === 4).priority, 'urgent')
  assert.equal(state.tasks.find(t => t.number === 5).statusId, 'stg_review')

  const sampleText = [
    'Please check PAY-1 and lowercase pay-2.',
    'Ignore escaped \\PAY-3 and inline `PAY-4`.',
    '```js',
    'const ignored = "PAY-5"',
    '```',
    'Ignore URL https://tracker.example.com/browse/PAY-4 and link [PAY-5](https://tracker.example.com/PAY-5).',
    'Also match TASK-1 at end.',
  ].join('\n')
  const matches = findTaskIds(sampleText, ['PAY', 'TASK'])
  assert.deepEqual(matches.map(m => m.identifier), ['PAY-1', 'PAY-2', 'TASK-1'])
  assert.deepEqual(findTaskIds('A-1 ABC_12345678-2 ABC_123456789-3', ['A', 'ABC_12345678', 'ABC_123456789'])
    .map(m => m.identifier), ['ABC_12345678-2'])

  const gated = applyOp(state, {
    action: 'update_project', projectId: payProject.id, requiredEvidences: ['check'],
  }).state
  const completed = { title: 'Needs proof', statusId: 'stg_done', projectId: payProject.id }
  for (const op of [{ action: 'create_task', ...completed }, { action: 'bulk_create', items: [completed] }]) {
    assert.throws(() => applyOp(gated, op, { enforceEvidenceGate: true }), { code: 'missing_evidences' })
  }

  const chain = Array.from({ length: 70 }, (_, i) => ({
    ...parentTask, id: 'node' + i, number: i + 1, parentTaskId: i ? 'node' + (i - 1) : null,
  }))
  const deep = { ...state, tasks: chain }
  assert.throws(() => applyOp(deep, { action: 'update_task', taskId: 'node0', parentTaskId: 'node69' }), { code: 'invalid_parent' })
  chain[0].parentTaskId = 'node69'
  assert.equal(normalizeState(deep).tasks[0].parentTaskId, null)

  const cancelled = { ...parentTask, statusId: 'stg_cancelled', completedAt: 1 }
  const closed = Array.from({ length: MAX_CLOSED_TASKS }, (_, i) => ({
    ...parentTask, id: 'closed' + i, statusId: 'stg_done', completedAt: 2 + i,
  }))
  const pruned = pruneState({ ...state, tasks: [cancelled, ...closed, { ...childTask, dependsOn: [cancelled.id] }] })
  assert.ok(pruned.tasks.includes(cancelled))
  assert.deepEqual(pruned.tasks.at(-1).dependsOn, [cancelled.id])

  const bound = applyOp(state, {
    action: 'create_task', title: 'Published', description: 'First line\n---\nLast line', sessionId: 'sess-1', sessionTitle: 'Original session',
  })
  const draft = applyOp(bound.state, { action: 'update_task', taskId: bound.result.task.id, title: 'Unpublished', description: 'Rewritten' })
  const saved = parseFrontmatterDoc(serializeTaskMd(draft.state, draft.result.task))
  assert.equal(saved.data.publishedTitle, 'Published')
  assert.equal(saved.data.publishedDescription, 'First line\n---\nLast line')
  assert.equal(saved.data.sessionTitles['sess-1'], 'Original session')
})

test('board files reserve numbers, recheck live graphs and notes, and recover pending revisions', async () => {
  const dshHome = await mkdtemp(join(import.meta.dirname, '.board-fixture-'))
  let saved = createInitialState()
  const domain = { global: { get: () => saved, set: value => { saved = normalizeState(value) } } }
  let store
  const readState = () => store.withReservedNumbers(saved)
  const mutateState = async (fn, opts) => {
    const current = readState()
    const result = await fn(current)
    if (result.state !== current) await store.persistState(domain, saved, result.state, opts)
    return result
  }
  const web = op => mutateState(state => applyOp(state, op))
  const restart = async () => {
    await store?.dispose()
    store = createBoardFsStore({ dshHome, readState, mutateState })
    await store.initialize(domain)
  }
  const validate = async (name, afterText) => {
    const result = await store.validateWrite({ path: join(store.tasksDir, name), afterText })
    assert.equal(result.ok, true, JSON.stringify(result.error))
    return result
  }
  try {
    await restart()
    const file = await validate('new-file.md', '---\ntitle: File\n---\n')
    const browser = await web({ action: 'create_task', title: 'Web', description: 'First', sessionId: 'sess-1' })
    assert.equal(browser.result.identifier, 'TASK-2')
    const committed = await store.commitWrite({ validation: file })
    assert.equal(committed.receipt.identifier, 'TASK-1')
    assert.equal(committed.receipt.title, 'File')
    assert.equal(committed.receipt.change, 'created')

    const first = saved.tasks.find(t => t.number === 1)
    const reparent = await validate('TASK-1.md', serializeTaskMd(saved, { ...first, parentTaskId: browser.result.task.id }))
    await web({ action: 'update_task', taskId: 'TASK-2', parentTaskId: first.id })
    const cycle = await store.commitWrite({ validation: reparent })
    assert.equal(cycle.error.field, 'parent')

    const notes = await validate('TASK-1.notes.jsonl', '')
    await web({ action: 'add_note', taskId: first.id, body: 'Concurrent note' })
    const collision = await store.commitWrite({ validation: notes })
    assert.equal(collision.error.code, 'rev_conflict')
    assert.match(await readFile(join(store.tasksDir, 'TASK-1.notes.jsonl'), 'utf8'), /Concurrent note/)

    const path = join(store.tasksDir, 'TASK-2.md')
    await rename(path, path + '.old')
    await mkdir(path)
    await assert.rejects(web({ action: 'update_task', taskId: 'TASK-2', title: 'Draft', description: 'Changed' }), { code: 'disk_sync_pending' })
    assert.equal(saved.pendingDiskSync.rev, saved.rev)
    await store.dispose()
    await rmdir(path)
    await rename(path + '.old', path)
    await restart()
    const task = saved.tasks.find(t => t.number === 2)
    assert.equal(saved.pendingDiskSync, undefined)
    assert.equal(task.title, 'Draft')
    assert.equal(task.publishedTitle, 'Web')
    assert.equal(task.publishedDescription, 'First')
    assert.match(await readFile(path, 'utf8'), /title: Draft/)
    await store.dispose()
    await writeFile(path, '---\nmalformed')
    await restart()
    assert.equal(saved.tasks.length, 2)
    assert.equal(saved.tasks.find(t => t.number === 2).title, 'Draft')
  } finally {
    await store?.dispose()
    await rm(dshHome, { recursive: true, force: true })
  }
})

test('host HTTP routes enforce owner auth, serialize ops, resolve session context, and support sinceRev & start-session', async () => {
  const host = createMemoryHost({ withWorktrees: true, alreadyOpenRetries: 1 })
  try {
    const unauth = await host.invokeHttp(STATE_PATH, { peer: undefined })
    assert.equal(unauth.statusCode, 401)
    const forbidden = await host.invokeHttp(STATE_PATH, { peer: { principal: { kind: 'guest' } } })
    assert.equal(forbidden.statusCode, 403)

    host.registerSession('sess-main', { cwd: '/repo/alpha' })

    const createOne = host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'create_task', title: 'Build API route', sessionId: 'sess-main' },
    })
    const createTwo = host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'create_task', title: 'Write docs', sessionId: 'sess-main', setActiveSession: false },
    })
    const [r1, r2] = await Promise.all([createOne, createTwo])
    assert.equal(r1.statusCode, 200)
    assert.equal(r2.statusCode, 200)
    assert.equal(r1.json.ok, true)
    assert.equal(r2.json.ok, true)
    assert.notEqual(r1.json.rev, r2.json.rev)
    assert.equal(host.getStored().tasks.length, 2)
    const alphaProject = host.getStored().projects.find(p => p.cwd === '/repo/alpha')
    assert.ok(alphaProject)
    const taskOneId = r1.json.result.task.id
    const taskOneIdent = r1.json.result.identifier
    const taskTwoId = r2.json.result.task.id
    const taskTwoIdent = r2.json.result.identifier

    const conflict = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_task', taskId: taskOneId, title: 'Bad', expectedVersion: 99 },
    })
    assert.equal(conflict.statusCode, 409)
    assert.equal(conflict.json.ok, false)
    assert.equal(conflict.json.code, 'version_conflict')
    assert.equal(conflict.json.currentVersion, 1)

    host.setSessionEvents('sess-main', [
      {
        seq: 1,
        type: 'user/message',
        data: { source: { kind: 'user' }, content: [{ type: 'text', text: `Check ${taskTwoIdent} please` }] },
      },
      {
        seq: 2,
        type: 'user/message',
        data: { source: { kind: SOURCE_KIND }, content: [{ type: 'text', text: `Injected ${taskOneIdent}` }] },
      },
      {
        seq: 3,
        type: 'assistant/message',
        data: { message: { content: [{ type: 'text', text: `Reviewed ${taskOneIdent} and ${taskTwoIdent}.` }] } },
      },
    ])

    const full = await host.invokeHttp(`${STATE_PATH}?sessionId=sess-main`)
    assert.equal(full.statusCode, 200)
    assert.equal(full.json.ok, true)
    assert.equal(full.json.unchanged, false)
    assert.equal(full.json.capabilities.worktrees, true)
    assert.equal(full.json.sessionContext.sessionId, 'sess-main')
    assert.equal(full.json.sessionContext.cwd, '/repo/alpha')
    assert.equal(full.json.sessionContext.activeTaskId, taskOneId)
    assert.deepEqual(full.json.sessionContext.mentionedTaskIds, [taskTwoId, taskOneId])

    const cached = await host.invokeHttp(`${STATE_PATH}?sinceRev=${full.json.rev}&sessionId=sess-main`)
    assert.equal(cached.statusCode, 200)
    assert.equal(cached.json.unchanged, true)
    assert.equal('state' in cached.json, false)
    assert.equal(cached.json.rev, full.json.rev)
    assert.equal(cached.json.sessionContext.activeTaskId, taskOneId)

    const brief = await host.invokeHttp(START_SESSION_PATH, {
      method: 'POST',
      body: { taskId: taskOneId, mode: 'brief', useWorktree: true, branchName: 'feat/api route' },
    })
    assert.equal(brief.statusCode, 200)
    assert.equal(brief.json.ok, true)
    assert.equal(brief.json.worktreeCreated, true)
    assert.equal(brief.json.cwd, host.createdWorktrees[0].path)
    assert.match(brief.json.sessionId, /^session-/)
    assert.equal(host.createdWorktrees.length, 1)
    assert.equal(host.createdWorktrees[0].name, 'feat/api-route')
    assert.equal(host.createdWorktrees[0].helperSessionId, brief.json.sessionId)
    assert.equal(host.archivedSessions.length, 0)
    assert.equal(host.renamedSessions.at(-1).title, `[${taskOneIdent}] Build API route`)
    assert.equal(host.registeredWorkspaces.at(-1).path, '/repo/alpha')
    assert.equal(host.prompts.length, 1)
    assert.equal(host.prompts[0].payload.sessionId, brief.json.sessionId)
    assert.match(host.prompts[0].payload.content[0].text, new RegExp(taskOneIdent))
    const movedTaskOne = brief.json.state.tasks.find(t => t.id === taskOneId)
    assert.equal(movedTaskOne.statusId, 'stg_progress')
    assert.equal(movedTaskOne.sessionTitles[brief.json.sessionId], host.renamedSessions.at(-1).title)
    assert.equal(brief.json.state.sessionLinks[brief.json.sessionId].activeTaskId, taskOneId)

    const blank = await host.invokeHttp(START_SESSION_PATH, {
      method: 'POST',
      body: { taskId: taskTwoId, mode: 'blank' },
    })
    assert.equal(blank.statusCode, 200)
    assert.equal(blank.json.ok, true)
    assert.equal(host.prompts.length, 1)
    const untouchedTaskTwo = blank.json.state.tasks.find(t => t.id === taskTwoId)
    assert.equal(untouchedTaskTwo.statusId, 'stg_todo')
    assert.equal(blank.json.state.sessionLinks[blank.json.sessionId].activeTaskId, taskTwoId)

    const board = globalThis[TASK_BOARD_BRIDGE_KEY]
    const start = options => host.invokeHttp(START_SESSION_PATH, {
      method: 'POST',
      body: { taskId: taskTwoId, dispatchedBy: 'desk', lang: 'zh', ...options },
    })
    const checkCleaned = () => {
      const { sessionId } = host.createdSessions.at(-1)
      assert.deepEqual(host.archivedSessions.at(-1), { sessionId, stopActivity: true })
      assert.equal(board.getDispatchMeta(sessionId), null)
      assert.equal(host.getStored().sessionLinks[sessionId], undefined)
      assert.ok(!host.getStored().tasks.some(t => t.sessionIds.includes(sessionId)))
    }
    const worktrees = host.ctx.get('worktrees')
    const createTree = worktrees.create
    worktrees.create = undefined
    assert.equal((await start({ useWorktree: true })).json.code, 'worktree_error')
    assert.equal((await start({ roleId: 'developer' })).json.code, 'role_error')
    assert.equal(host.createdSessions.length, 2)
    const roles = Symbol.for('dsh-plugins.roles.v1')
    globalThis[roles] = { async assignSessionRole() { throw new Error('Role no longer exists') } }
    try {
      assert.equal((await start({ roleId: 'developer' })).json.code, 'role_error')
      checkCleaned()
    } finally {
      delete globalThis[roles]
    }

    worktrees.create = async (agent, opts) => {
      await board.runOp({ action: 'update_project', projectId: alphaProject.id, cwd: '/repo/other' })
      return createTree(agent, opts)
    }
    const changed = await start({ useWorktree: true })
    assert.equal(changed.json.code, 'launch_context_changed')
    checkCleaned()
    assert.equal(host.prompts.length, 1)

    host.ctx.sessionController.prompt = async () => { throw new Error('Prompt failed') }
    assert.equal((await start()).statusCode, 500)
    checkCleaned()
    assert.equal(host.getStored().tasks.find(t => t.id === taskTwoId).statusId, 'stg_todo')

    host.ctx.sessionController.prompt = async () => {
      await board.runOp({ action: 'update_task', taskId: taskTwoId, title: 'Edited during launch' })
      throw new Error('Prompt failed')
    }
    assert.equal((await start()).json.stagePreserved, true)
    checkCleaned()
    assert.equal(host.getStored().tasks.find(t => t.id === taskTwoId).statusId, 'stg_progress')

    await board.runOp({ action: 'move_task', taskId: taskTwoId, statusId: 'stg_todo' })
    host.ctx.sessionController.prompt = async () => {
      await board.runOp({ action: 'move_task', taskId: taskTwoId, statusId: 'stg_review' })
      throw new Error('Prompt failed')
    }
    const preserved = await start()
    assert.equal(preserved.json.stagePreserved, true)
    assert.match(preserved.json.message, /启动失败，阶段已保留/)
    checkCleaned()
    assert.equal(host.getStored().tasks.find(t => t.id === taskTwoId).statusId, 'stg_review')

    worktrees.create = async (agent, opts) => {
      await board.runOp({ action: 'delete_task', taskId: taskTwoId })
      return createTree(agent, opts)
    }
    assert.equal((await start({ useWorktree: true })).statusCode, 404)
    checkCleaned()
  } finally {
    await host.dispose()
  }
  assert.equal(host.isClosed(), true)
})

test('agent/pre-step injects bound task and mentions without redundant repeats on same version', async () => {
  const host = createMemoryHost()
  try {
    const agent = host.registerSession('sess-pre', { cwd: '/repo/beta' })

    const r1 = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'create_task', title: 'Primary task', sessionId: 'sess-pre' },
    })
    const r2 = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'create_task', title: 'Secondary referenced task', sessionId: 'sess-pre', setActiveSession: false },
    })
    const primaryIdent = r1.json.result.identifier
    const secondaryIdent = r2.json.result.identifier

    const first = await host.runPreStep({
      agent,
      step: 1,
      messages: [
        { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: `Coordinate with ${secondaryIdent}` }] },
      ],
    })
    assert.equal(first.messages.length, 2)
    const injected = first.messages[1]
    assert.equal(injected.source.kind, SOURCE_KIND)
    assert.equal(Object.isFrozen(injected), true)
    assert.match(injected.content[0].text, new RegExp(`Bound task: \\[${primaryIdent}\\]`))
    assert.match(injected.content[0].text, new RegExp(`Referenced task: \\[${secondaryIdent}\\]`))

    const repeatedSameStep = await host.runPreStep({
      agent,
      step: 1,
      messages: first.messages,
    })
    assert.equal(repeatedSameStep.messages.length, 2)

    const secondStepNoChange = await host.runPreStep({
      agent,
      step: 2,
      messages: [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'Continue.' }] }],
    })
    assert.equal(secondStepNoChange.messages.length, 1)

    const nextTurnSameVersion = await host.runPreStep({
      agent,
      step: 1,
      messages: [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'Any updates?' }] }],
    })
    assert.equal(nextTurnSameVersion.messages.length, 1)

    await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_task', taskId: r1.json.result.task.id, description: 'Updated acceptance criteria' },
    })
    const afterVersionBump = await host.runPreStep({
      agent,
      step: 2,
      messages: [],
    })
    assert.equal(afterVersionBump.messages.length, 1)
    assert.equal(afterVersionBump.messages[0].source.kind, SOURCE_KIND)
    assert.match(afterVersionBump.messages[0].content[0].text, /Updated acceptance criteria/)
    assert.match(afterVersionBump.messages[0].content[0].text, /version=2/)
  } finally {
    await host.dispose()
  }
})

test('board_read and board_write tools use caller session context and persist mutations', async () => {
  const host = createMemoryHost()
  try {
    const agent = host.registerSession('sess-tool', { cwd: '/repo/gamma' })
    const readTool = host.tools.get(READ_TOOL)
    const writeTool = host.tools.get(WRITE_TOOL)
    assert.ok(readTool)
    assert.ok(writeTool)

    const exec = { agent }

    const created = await writeTool.execute({
      action: 'create',
      title: 'Ship search index',
      labels: ['search', 'backend'],
      linkCurrentSession: true,
    }, exec)
    assert.equal(created.ok, true)
    assert.equal(created.identifier, 'GAMMA-1')

    const subtask = await writeTool.execute({
      action: 'add_subtask',
      parentTaskId: 'GAMMA-1',
      title: 'Add tokenizer benchmarks',
    }, exec)
    assert.equal(subtask.ok, true)
    assert.equal(subtask.identifier, 'GAMMA-2')

    const noted = await writeTool.execute({
      action: 'add_note',
      task: 'GAMMA-1',
      body: 'Tokenizer baseline recorded.',
    }, exec)
    assert.equal(noted.ok, true)
    assert.equal(noted.note.author, 'agent')
    assert.equal(noted.note.sessionId, 'sess-tool')

    const schema = await readTool.execute({ action: 'schema' }, exec)
    assert.ok(schema.projects.some(p => p.key === 'GAMMA'))
    assert.deepEqual(schema.labels.map(l => l.name), ['search', 'backend'])

    const current = await readTool.execute({ action: 'current' }, exec)
    assert.equal(current.sessionId, 'sess-tool')
    assert.equal(current.cwd, '/repo/gamma')
    assert.equal(current.activeTask.identifier, 'GAMMA-1')
    assert.equal(current.activeTask.subtasks.length, 1)
    assert.equal(current.activeTask.notes.length, 1)
    assert.equal(current.linkedTasks.length, 1)
    assert.equal(current.projectTasks.length, 2)

    const listed = await readTool.execute({ action: 'list', label: 'search' }, exec)
    assert.equal(listed.total, 1)
    assert.equal(listed.tasks[0].identifier, 'GAMMA-1')

    const detail = await readTool.execute({ action: 'get', task: 'GAMMA-1' }, exec)
    assert.equal(detail.identifier, 'GAMMA-1')
    assert.equal(detail.project.key, 'GAMMA')
    assert.equal(detail.stage.id, 'stg_todo')
    assert.equal(detail.labels.length, 2)
    assert.equal(detail.subtasks.length, 1)
    assert.equal(detail.runtime['sess-tool'].state, 'idle')
  } finally {
    await host.dispose()
  }
})

test('turn/start and turn/end track runtime and auto-move tasks across Needs Me, In Progress, and Review', async () => {
  const host = createMemoryHost()
  try {
    const agent = host.registerSession('sess-turn', { cwd: '/repo/delta' })

    const rInProgress = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'create_task', title: 'Implement cache', statusId: 'stg_progress', sessionId: 'sess-turn' },
    })
    const rTodo = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'create_task', title: 'Backlog item', statusId: 'stg_todo', sessionId: 'sess-turn', setActiveSession: false },
    })
    const rDone = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'create_task', title: 'Finished item', statusId: 'stg_done', sessionId: 'sess-turn', setActiveSession: false },
    })
    const inProgressId = rInProgress.json.result.task.id
    const todoId = rTodo.json.result.task.id
    const doneId = rDone.json.result.task.id

    host.emitSessionEvent(agent.session, { type: 'turn/end', turn: 1, data: { reason: { kind: 'completed' } } })

    const afterTurnDefault = await host.invokeHttp(`${STATE_PATH}?sessionId=sess-turn`)
    assert.equal(afterTurnDefault.json.runtime['sess-turn'].state, 'ready')
    assert.equal(afterTurnDefault.json.state.tasks.find(t => t.id === inProgressId).statusId, 'stg_progress')

    const acked = await host.invokeHttp(ACK_RUNTIME_PATH, {
      method: 'POST',
      body: { sessionId: 'sess-turn' },
    })
    assert.equal(acked.statusCode, 200)
    assert.equal(acked.json.ok, true)
    assert.equal(acked.json.runtime['sess-turn'].state, 'idle')

    await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_settings', turnEndMove: 'waiting' },
    })

    host.emitSessionEvent(agent.session, { type: 'turn/end', turn: 2, data: { reason: { kind: 'completed' } } })
    const afterWaitingMove = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_settings', turnEndMove: 'waiting' },
    })
    const waitingTasks = new Map(afterWaitingMove.json.state.tasks.map(t => [t.id, t]))
    assert.equal(waitingTasks.get(inProgressId).statusId, 'stg_waiting')
    assert.equal(waitingTasks.get(todoId).statusId, 'stg_todo')
    assert.equal(waitingTasks.get(doneId).statusId, 'stg_done')

    host.emitSessionEvent(agent.session, { type: 'turn/start', turn: 3 })
    const afterTurnStart = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_settings', turnEndMove: 'waiting' },
    })
    const startedTasks = new Map(afterTurnStart.json.state.tasks.map(t => [t.id, t]))
    assert.equal(startedTasks.get(inProgressId).statusId, 'stg_progress')
    assert.equal(startedTasks.get(todoId).statusId, 'stg_progress')
    assert.equal(startedTasks.get(doneId).statusId, 'stg_done')

    host.emitSessionEvent(agent.session, { type: 'turn/end', turn: 3, data: { reason: { kind: 'error', message: 'boom' } } })
    const afterErrorEnd = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_settings', turnEndMove: 'waiting' },
    })
    assert.equal(afterErrorEnd.json.state.tasks.find(t => t.id === inProgressId).statusId, 'stg_waiting')

    await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'move_task', taskId: inProgressId, statusId: 'stg_review' },
    })
    host.emitSessionEvent(agent.session, { type: 'turn/start', turn: 4 })
    host.emitSessionEvent(agent.session, { type: 'turn/end', turn: 4, data: { reason: { kind: 'completed' } } })
    const afterExplicitReview = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_settings', turnEndMove: 'waiting' },
    })
    assert.equal(afterExplicitReview.json.state.tasks.find(t => t.id === inProgressId).statusId, 'stg_review')

    await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'move_task', taskId: inProgressId, statusId: 'stg_progress' },
    })
    await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'move_task', taskId: todoId, statusId: 'stg_todo' },
    })
    await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_settings', autoMoveToReviewOnTurnEnd: true },
    })

    host.emitSessionEvent(agent.session, { type: 'turn/end', turn: 5, data: { reason: { kind: 'completed' } } })

    const afterAutoMove = await host.invokeHttp(OP_PATH, {
      method: 'POST',
      body: { action: 'update_settings', autoMoveToReviewOnTurnEnd: true },
    })
    assert.equal(afterAutoMove.statusCode, 200)
    const tasksById = new Map(afterAutoMove.json.state.tasks.map(t => [t.id, t]))
    assert.equal(tasksById.get(inProgressId).statusId, 'stg_review')
    assert.equal(tasksById.get(todoId).statusId, 'stg_todo')
    assert.equal(tasksById.get(doneId).statusId, 'stg_done')
    assert.equal(afterAutoMove.json.runtime['sess-turn'].state, 'ready')
  } finally {
    await host.dispose()
  }
})

test('dsh-fs.bus.v1 registers subpath extensions, delegates validation/commit/guard, and fails over Cordis dshFs provider', async () => {
  const prevHome = process.env.DSH_HOME
  const prevBus = globalThis[BUS_KEY]
  const dshHome = await mkdtemp(join(tmpdir(), 'dsh-fs-subpath-'))
  process.env.DSH_HOME = dshHome
  delete globalThis[BUS_KEY]

  const createMockHostCtx = name => {
    const provided = new Map()
    const effects = []
    const toolPreExecHandlers = []
    const ctx = {
      name,
      provided,
      toolPreExecHandlers,
      on() { return () => {} },
      effect(fn) {
        const dispose = fn()
        if (typeof dispose === 'function') effects.push(dispose)
        return dispose
      },
      provide(serviceName, value) {
        provided.set(serviceName, value)
        return () => {
          if (provided.get(serviceName) === value) provided.delete(serviceName)
        }
      },
      inject(deps, cb) {
        if (Array.isArray(deps) && deps.includes('tools')) {
          const scopeEffects = []
          const scope = {
            tools: {},
            get() { return undefined },
            on(eventName, handler) {
              if (eventName === 'tools/pre-execute') toolPreExecHandlers.push(handler)
            },
            effect(fn) {
              const dispose = fn()
              if (typeof dispose === 'function') scopeEffects.push(dispose)
              return dispose
            },
          }
          cb(scope)
          return {
            dispose() {
              while (scopeEffects.length) scopeEffects.pop()()
            },
          }
        }
        return { dispose() {} }
      },
      dispose() {
        while (effects.length) effects.pop()()
      },
    }
    return ctx
  }

  const ctx1 = createMockHostCtx('p1')
  const ctx2 = createMockHostCtx('p2')
  try {
    const bus = attachDshFsHostRuntime(ctx1)
    assert.equal(ctx1.provided.get('dshFs'), bus)
    assert.equal(attachDshFsHostRuntime(ctx2), bus)
    assert.equal(ctx2.provided.has('dshFs'), false)

    const boardRoot = join(dshHome, 'fs', 'board')
    await mkdir(boardRoot, { recursive: true })
    let parentValidateCalls = 0
    let parentCommitCalls = 0
    const unregMount = bus.registerMount({
      id: 'board',
      plugin: 'dsh-task-board',
      scope: 'global-rw',
      root: boardRoot,
      mode: 'rw',
      summary: 'test board',
      validateWrite: () => {
        parentValidateCalls += 1
        return { ok: true }
      },
      commitWrite: () => {
        parentCommitCalls += 1
        return { ok: true, from: 'parent' }
      },
    })

    assert.throws(() => bus.registerSubpath({ id: 'x', prefix: 'a' }))
    assert.throws(() => bus.registerSubpath({ mountId: 'board', prefix: 'a' }))
    assert.throws(() => bus.registerSubpath({ mountId: 'board', id: 'x', prefix: '../escape' }))

    let subpathCommits = 0
    const unregExt = bus.registerSubpath({
      mountId: 'board',
      id: 'ext',
      prefix: '/ext/',
      mode: 'rw',
      isReadOnly: rel => (rel.startsWith('ext/locked/') ? 'Locked via dynamic rule.' : null),
      validateWrite: ({ relativePath, canonicalPath }) => {
        if (relativePath === 'ext/ok.md') return { ok: true }
        if (relativePath.startsWith('ext/locked/')) {
          return { ok: false, error: { code: 'read_only_path', path: canonicalPath, hint: 'Locked via dynamic rule.' } }
        }
        return undefined
      },
      commitWrite: ({ relativePath }) => {
        subpathCommits += 1
        return { ok: true, relativePath }
      },
    })
    const unregLeaf = bus.registerSubpath({
      mountId: 'board',
      id: 'ext-ro',
      prefix: 'ext/ro-leaf',
      mode: 'ro',
      hint: 'Leaf is strictly read-only.',
    })

    assert.deepEqual(bus.listSubpaths('board').map(item => item.id), ['ext', 'ext-ro'])
    assert.equal(bus.resolveSubpath('board', 'ext/ro-leaf/doc.md')?.id, 'ext-ro')
    assert.equal(bus.resolveSubpath('board', 'ext/ok.md')?.id, 'ext')

    const roRes = await bus.validateWrite({ path: join(boardRoot, 'ext', 'ro-leaf', 'doc.md'), afterText: 'x' })
    assert.equal(roRes.ok, false)
    assert.equal(roRes.error.code, 'read_only_path')
    assert.equal(roRes.error.hint, 'Leaf is strictly read-only.')

    const okVal = await bus.validateWrite({ path: join(boardRoot, 'ext', 'ok.md'), afterText: 'ok' })
    assert.equal(okVal.ok, true)
    assert.equal(parentValidateCalls, 0)

    const okCommit = await bus.commitWrite({ path: join(boardRoot, 'ext', 'ok.md'), afterText: 'ok' })
    assert.equal(okCommit.ok, true)
    assert.equal(okCommit.relativePath, 'ext/ok.md')
    assert.equal(subpathCommits, 1)
    assert.equal(parentCommitCalls, 0)

    assert.equal(ctx1.toolPreExecHandlers.length, 1)
    const guard = ctx1.toolPreExecHandlers[0]
    const guardRo = await guard({ name: 'write', arguments: { path: join(boardRoot, 'ext', 'ro-leaf', 'doc.md') } }, () => ({ kind: 'allow' }))
    assert.equal(guardRo.kind, 'deny')
    assert.match(guardRo.reason, /Leaf is strictly read-only\./)
    const guardDynRo = await guard({ name: 'edit', arguments: { path: join(boardRoot, 'ext', 'locked', 'a.md') } }, () => ({ kind: 'allow' }))
    assert.equal(guardDynRo.kind, 'deny')
    assert.match(guardDynRo.reason, /Locked via dynamic rule\./)
    const guardWritable = await guard({ name: 'write', arguments: { path: join(boardRoot, 'ext', 'ok.md') } }, () => ({ kind: 'allow' }))
    assert.equal(guardWritable.kind, 'allow')

    unregExt()
    unregLeaf()
    assert.deepEqual(bus.listSubpaths('board'), [])
    assert.equal(bus.resolveSubpath('board', 'ext/ok.md'), undefined)
    unregMount()

    ctx1.dispose()
    assert.equal(ctx1.provided.has('dshFs'), false)
    assert.equal(ctx2.provided.get('dshFs'), bus)
    ctx2.dispose()
    assert.equal(ctx2.provided.has('dshFs'), false)
  } finally {
    ctx1.dispose()
    ctx2.dispose()
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    if (prevBus === undefined) delete globalThis[BUS_KEY]
    else globalThis[BUS_KEY] = prevBus
    await rm(dshHome, { recursive: true, force: true })
  }
})

test('createBoardFsStore rejects chief-of-staff paths by default and delegates registered board subpaths', async () => {
  const prevBus = globalThis[BUS_KEY]
  const dshHome = await mkdtemp(join(tmpdir(), 'board-subpath-store-'))
  delete globalThis[BUS_KEY]
  const bus = getDshFsBus()
  let saved = structuredClone(DOMAIN_SPEC.global.initial)
  const domain = { global: { get: () => saved, async set(next) { saved = next } } }
  let store
  const readState = () => store.withReservedNumbers(saved)
  const mutateState = async (fn, opts) => {
    const current = readState()
    const result = await fn(current)
    if (result.state !== current) await store.persistState(domain, saved, result.state, opts)
    return result
  }
  try {
    store = createBoardFsStore({ dshHome, bus, readState, mutateState })
    await store.initialize(domain)

    const cosNotePath = join(store.root, 'chief-of-staff', 'desks', 'dsh', 'worker-notes', 'note.md')
    const cosWikiPath = join(store.root, 'chief-of-staff', 'desks', 'dsh', 'wiki', 'index.md')
    const defaultNoteRes = await store.validateWrite({ path: cosNotePath, afterText: '# note\n' })
    assert.equal(defaultNoteRes.ok, false)
    assert.equal(defaultNoteRes.error.code, 'invalid_id')
    const defaultWikiRes = await store.validateWrite({ path: cosWikiPath, afterText: '# wiki\n' })
    assert.equal(defaultWikiRes.ok, false)
    assert.equal(defaultWikiRes.error.code, 'invalid_id')

    const unreg = bus.registerSubpath({
      mountId: 'board',
      id: 'ext-subpath',
      prefix: 'ext-area',
      mode: 'rw',
      validateWrite: ({ relativePath, canonicalPath }) => {
        if (relativePath === 'ext-area/writable.md') return { ok: true }
        if (relativePath === 'ext-area/readonly.md') {
          return { ok: false, error: { code: 'read_only_path', path: canonicalPath, hint: 'ext-ro-hint' } }
        }
        return undefined
      },
    })

    const writableRes = await store.validateWrite({ path: join(store.root, 'ext-area', 'writable.md'), afterText: 'ok' })
    assert.equal(writableRes.ok, true)
    const roRes = await store.validateWrite({ path: join(store.root, 'ext-area', 'readonly.md'), afterText: 'no' })
    assert.equal(roRes.ok, false)
    assert.equal(roRes.error.code, 'read_only_path')
    assert.equal(roRes.error.hint, 'ext-ro-hint')
    const unhandledRes = await store.validateWrite({ path: join(store.root, 'ext-area', 'other.txt'), afterText: 'no' })
    assert.equal(unhandledRes.ok, false)
    assert.equal(unhandledRes.error.code, 'invalid_id')

    unreg()
    const afterUnreg = await store.validateWrite({ path: join(store.root, 'ext-area', 'writable.md'), afterText: 'ok' })
    assert.equal(afterUnreg.ok, false)
    assert.equal(afterUnreg.error.code, 'invalid_id')
  } finally {
    await store?.dispose()
    if (prevBus === undefined) delete globalThis[BUS_KEY]
    else globalThis[BUS_KEY] = prevBus
    await rm(dshHome, { recursive: true, force: true })
  }
})
