import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { promisify } from 'node:util'
import { ACTIVATE_PATH, apply } from '../lib/index.js'
import { evaluateAutoDoneEligibility, formatRelayWorkerUpdateBlock } from '../lib/state.js'
import { createCosStore } from '../lib/store.js'

const execFileAsync = promisify(execFile)

async function harness(t) {
  const home = await mkdtemp(join(tmpdir(), 'cos-dispatch-'))
  const saved = process.env.DSH_HOME
  process.env.DSH_HOME = home
  const cleanup = []
  t.after(async () => {
    for (const fn of cleanup.toReversed()) await fn?.()
    if (saved === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = saved
    await rm(home, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 })
  })
  const handlers = new Map()
  const ctx = Object.assign(new EventEmitter(), {
    effect: fn => cleanup.push(fn()),
    inject() {},
    systemPrompt: { section() {} },
    get(key) { return this[key] },
    webServer: { register({ path, handler }) { handlers.set(path, handler) } },
    provide(name, api) { this[name] = api },
  })
  return { home, ctx, handlers }
}

test('takeover pauses even legacy schedules and rejects queued deliveries for the former desk', async t => {
  const { home, ctx, handlers } = await harness(t)
  const store = createCosStore({ dshHome: home })
  const { desks: [old] } = await store.initialize()
  await store.updateRegistry({ desks: [
    { ...old, activeSessionId: 'shared', scheduleIds: { daily: 'known' } },
    { id: 'second', name: 'Second' },
  ] })
  const entries = ['known', 'legacy'].map(id => ({
    id, status: 'active', target: { kind: 'session', sessionId: 'shared' }, prompt: '(' + old.id + ')',
  }))
  ctx.schedule = {
    catalog: () => entries,
    edit({ id, patch }) {
      assert.equal(patch.active, false)
      return Object.assign(entries.find(item => item.id === id), { status: 'paused' })
    },
  }
  await apply(ctx)
  const takeover = async () => {
    const req = [Buffer.from(JSON.stringify({ deskId: 'second', sessionId: 'shared' }))]
    req.method = 'POST'
    let result
    await handlers.get(ACTIVATE_PATH)(req, { writeHead() {}, end(body) { result = JSON.parse(body) } }, { principal: { kind: 'owner' } })
    return result
  }
  entries[0].executionActive = true
  assert.equal((await takeover()).code, 'schedule_handoff_failed')
  assert.equal((await ctx.chiefOfStaff.listDesks())[0].activeSessionId, 'shared')
  entries[0].executionActive = false
  assert.equal((await takeover()).ok, true)
  for (const item of entries) {
    assert.equal(item.status, 'paused')
    const message = { source: { kind: 'schedule' }, content: 'schedule_id_json: ' + JSON.stringify(item.id) }
    const [guard] = ctx.listeners('agent/pre-step')
    const result = await guard({ agent: { session: { id: 'shared' } } }, () => ({ messages: [message] }))
    assert.equal(result.kind, 'reject')
  }
})

test('one explicit key creates one task, binds before kickoff, and never resends an uncertain prompt', async t => {
  const { home, ctx } = await harness(t)
  const tasks = []
  const prompts = []
  const disk = createCosStore({ dshHome: home })
  const taskBoard = {
    getState: () => ({ projects: [{ key: 'DP', id: 'project', cwd: home }], tasks, stages: [] }),
    runOp({ title, projectId }) {
      const number = tasks.length + 1
      const task = { id: 'uid-' + number, number, title, projectId, sessionIds: [], rev: 1 }
      tasks.push(task)
      return { result: { task } }
    },
    async startTaskSession({ taskId, mode, cwd }) {
      assert.equal(mode, 'blank')
      const task = tasks.find(item => item.id === taskId)
      const sessionId = 'session-' + task.number
      task.sessionIds.push(sessionId)
      if (task.number === 1) {
        delete task.rev
        const dir = join(home, 'fs/board/tasks')
        await mkdir(dir, { recursive: true })
        await writeFile(join(dir, 'DP-1.md'), '---\nrev: 2\nuid: uid-1\nid: DP-1\n---\n')
      } else task.rev += 1
      return { taskId, sessionId, cwd }
    },
  }
  Object.assign(ctx, {
    taskBoard,
    sessionController: {
      async prompt(request) {
        prompts.push(request)
        if (prompts.length > 1) throw new Error('Disconnected')
        await mkdir(ledger)
        return { accepted: true }
      },
    },
  })
  await apply(ctx)
  const desk = ctx.chiefOfStaff
  const [owner] = await desk.listDesks()
  const ledger = disk.deskDispatchesPathOf(owner.id)
  const request = { title: 'Deliver', brief: 'Read DP-99 for background', projectId: 'project', idempotencyKey: 'same' }
  await assert.rejects(desk.dispatchTask({ ...request, useWorktree: true }), { code: 'dispatch_precondition_failed' })
  await assert.rejects(desk.dispatchTask({ ...request, roleId: 'missing' }), { code: 'dispatch_precondition_failed' })
  assert.equal(tasks.length, 0)
  const [first, conflict] = await Promise.allSettled([
    desk.dispatchTask(request), desk.dispatchTask({ ...request, title: 'Changed' }),
  ])
  if (first.status === 'rejected') throw first.reason
  assert.equal(conflict.reason.code, 'idempotency_conflict')
  assert.equal(first.value.bookkeepingPending, true)
  assert.equal((await desk.dispatchTask(request)).bookkeepingPending, true)
  await rm(ledger, { recursive: true })
  const [restored] = await disk.getDispatches(owner.id)
  assert.equal(restored.dispatchId, first.value.dispatchId)
  assert.deepEqual(await disk.getPendingDispatches(owner.id), [])
  const retryReceipt = await desk.dispatchTask(request)
  assert.equal(retryReceipt.sessionId, first.value.sessionId)
  assert.equal(retryReceipt.deduplicated, true)
  assert.ok(!retryReceipt.bookkeepingPending)
  assert.equal(tasks.length, 1)
  assert.equal(prompts.length, 1)
  assert.equal(prompts[0].requestId, first.value.dispatchId)
  const assignment = JSON.parse(prompts[0].content[0].text.split('[Task binding]\n')[1].split('\n')[0])
  assert.deepEqual(assignment.boundTask, {
    uid: 'uid-1', id: 'DP-1', path: join(home, 'fs/board/tasks/DP-1.md'), rev: 2,
  })
  assert.ok(assignment.writeScope)
  assert.deepEqual(assignment.inputs, [])
  const retry = { ...request, idempotencyKey: 'uncertain', title: 'Second' }
  for (let i = 0; i < 2; i++) {
    await assert.rejects(desk.dispatchTask(retry), { code: 'dispatch_outcome_unknown' })
  }
  assert.equal(tasks.length, 2)
  assert.equal(prompts.length, 2)
})

test('concurrent useWorktree dispatch resolves workingDirectory projection despite immutable header.cwd and rolls back failed isolation cleanly', async t => {
  const { home, ctx } = await harness(t)
  const repoDir = join(home, 'repo')
  const symlinkRepo = join(home, 'repo-link')
  await mkdir(repoDir, { recursive: true })
  await symlink(repoDir, symlinkRepo)

  const tasks = []
  const agents = new Map()
  const liveWorkingDirs = new Map()
  const archived = []
  const cleanedWorktrees = []
  const unlinked = []
  let activeWorktreeCreates = 0
  let maxConcurrentWorktreeCreates = 0
  let failIsolation = false

  const taskBoard = {
    getState: () => ({
      projects: [{ key: 'DP', id: 'project', name: 'Plugins', cwd: repoDir }],
      tasks,
      stages: [{ id: 'stg_todo', name: 'Todo', category: 'unstarted' }],
    }),
    runOp(op) {
      if (op.action === 'create_task') {
        const number = tasks.length + 1
        const task = {
          id: 'tsk_' + number,
          number,
          title: op.title,
          projectId: op.projectId,
          statusId: 'stg_todo',
          sessionIds: [],
          rev: 1,
          version: 1,
        }
        tasks.push(task)
        return { result: { task } }
      }
      if (op.action === 'unlink_session') {
        const target = tasks.find(item => item.id === op.taskId)
        if (target) target.sessionIds = target.sessionIds.filter(id => id !== op.sessionId)
        unlinked.push({ taskId: op.taskId, sessionId: op.sessionId })
        return { result: { ok: true } }
      }
      return { result: { ok: true } }
    },
    async startTaskSession({ taskId, cwd, useWorktree, branchName }) {
      const task = tasks.find(item => item.id === taskId)
      const sessionId = `session-wt-${task.number}-${task.sessionIds.length + 1}`
      task.sessionIds.push(sessionId)
      task.rev += 1
      let finalCwd = cwd
      if (useWorktree) {
        activeWorktreeCreates += 1
        maxConcurrentWorktreeCreates = Math.max(maxConcurrentWorktreeCreates, activeWorktreeCreates)
        await new Promise(resolve => setTimeout(resolve, 15))
        activeWorktreeCreates -= 1
        finalCwd = join(repoDir, '.agents', 'worktrees', branchName || `b-${task.number}`)
        await mkdir(finalCwd, { recursive: true })
      }
      const events = useWorktree && !failIsolation
        ? [
            { type: 'workspace-root/change', data: { cwd: finalCwd } },
            {
              type: 'plugin:worktree/created',
              ignorable: true,
              data: { path: finalCwd, branch: branchName, baseCommit: 'abc1234', repositoryRoot: repoDir },
            },
          ]
        : []
      const session = {
        id: sessionId,
        header: { id: sessionId, cwd: repoDir },
        snapshotEvents: () => events,
      }
      agents.set(sessionId, { session })
      liveWorkingDirs.set(sessionId, useWorktree && !failIsolation ? finalCwd : repoDir)
      return {
        ok: true,
        taskId,
        sessionId,
        cwd: finalCwd,
        worktreeCreated: Boolean(useWorktree),
      }
    },
  }

  const cleanupAttempts = new Map()
  Object.assign(ctx, {
    taskBoard,
    agents,
    workingDirectory: {
      defaultDirectory: home,
      get(session) {
        return liveWorkingDirs.get(session.id) ?? session.header?.cwd ?? home
      },
    },
    worktrees: {
      async create() { return {} },
      async cleanupOf(sessionId, revision) {
        const entry = cleanupAttempts.get(sessionId)
        if (!entry) return null
        if (revision === null) return { revision: entry.revision, status: entry.status }
        entry.status = 'removed'
        cleanedWorktrees.push(sessionId)
        return { revision: entry.revision, status: 'removed' }
      },
    },
    workspaceController: {
      async archiveSession({ sessionId, stopActivity }) {
        archived.push({ sessionId, stopActivity })
        cleanupAttempts.set(sessionId, { revision: archived.length, status: 'scheduled' })
      },
    },
    sessionController: {
      async prompt() { return { accepted: true } },
    },
  })

  await apply(ctx)
  const desk = ctx.chiefOfStaff
  const results = await Promise.all([
    desk.dispatchTask({ title: 'W1-C', brief: 'Task C', projectId: 'project', useWorktree: true, branchName: 'wave1/w1-c' }),
    desk.dispatchTask({ title: 'W1-D', brief: 'Task D', projectId: 'project', useWorktree: true, branchName: 'wave1/w1-d' }),
    desk.dispatchTask({ title: 'W1-E', brief: 'Task E', projectId: 'project', useWorktree: true, branchName: 'wave1/w1-e' }),
  ])
  assert.equal(results.length, 3)
  assert.equal(maxConcurrentWorktreeCreates, 1)
  for (const [idx, res] of results.entries()) {
    const branch = ['wave1/w1-c', 'wave1/w1-d', 'wave1/w1-e'][idx]
    assert.equal(res.useWorktree, true)
    assert.equal(res.branchName, branch)
    assert.ok(res.cwd.endsWith(branch))
  }

  const symlinkResult = await desk.dispatchTask({
    title: 'Direct symlink repo',
    brief: 'Direct',
    projectId: 'project',
    cwd: symlinkRepo,
    useWorktree: false,
  })
  assert.equal(symlinkResult.useWorktree, false)

  failIsolation = true
  let caught = null
  try {
    await desk.dispatchTask({
      title: 'Broken isolation',
      brief: 'Should rollback',
      projectId: 'project',
      useWorktree: true,
      branchName: 'wave1/broken',
    })
  } catch (err) {
    caught = err
  }
  assert.ok(caught)
  assert.equal(caught.code, 'dispatch_precondition_failed')
  assert.equal(caught.extra.sessionId, null)
  assert.equal(caught.extra.sessionRolledBack, true)
  assert.equal(archived.length, 1)
  assert.equal(archived[0].stopActivity, true)
  assert.equal(unlinked.length, 1)
  assert.equal(cleanedWorktrees.length, 1)
  const brokenTask = tasks.find(item => item.title === 'Broken isolation')
  assert.deepEqual(brokenTask.sessionIds, [])
  const [owner] = await desk.listDesks()
  const disk = createCosStore({ dshHome: home })
  assert.deepEqual(await disk.getPendingDispatches(owner.id), [])
})

test('action card partial dispatch failure keeps failed items retryable and reuses existing taskId without duplicating cards', async t => {
  const { home, ctx } = await harness(t)
  const repoDir = join(home, 'repo-ac')
  await mkdir(repoDir, { recursive: true })
  const tasks = []
  const agents = new Map()
  const liveWorkingDirs = new Map()
  const promptsByTask = new Map()
  let failTitles = new Set(['Item 1C', 'Item 1D'])

  const taskBoard = {
    getState: () => ({
      projects: [{ key: 'DP', id: 'project', name: 'Plugins', cwd: repoDir }],
      tasks,
      stages: [{ id: 'stg_todo', name: 'Todo', category: 'unstarted' }],
    }),
    runOp(op) {
      if (op.action === 'create_task') {
        const number = tasks.length + 1
        const task = {
          id: 'tsk_' + number,
          number,
          title: op.title,
          projectId: op.projectId,
          statusId: 'stg_todo',
          sessionIds: [],
          rev: 1,
          version: 1,
        }
        tasks.push(task)
        return { result: { task } }
      }
      if (op.action === 'unlink_session') {
        const target = tasks.find(item => item.id === op.taskId)
        if (target) target.sessionIds = target.sessionIds.filter(id => id !== op.sessionId)
        return { result: { ok: true } }
      }
      return { result: { ok: true } }
    },
    async startTaskSession({ taskId, cwd, useWorktree, branchName }) {
      const task = tasks.find(item => item.id === taskId)
      const sessionId = `session-ac-${task.number}-${task.sessionIds.length + 1}`
      task.sessionIds.push(sessionId)
      task.rev += 1
      const shouldBreak = failTitles.has(task.title)
      const finalCwd = useWorktree ? join(repoDir, '.agents', 'worktrees', branchName || `t-${task.number}`) : cwd
      await mkdir(finalCwd, { recursive: true })
      const session = { id: sessionId, header: { id: sessionId, cwd: repoDir }, snapshotEvents: () => [] }
      agents.set(sessionId, { session })
      liveWorkingDirs.set(sessionId, shouldBreak ? repoDir : finalCwd)
      return { ok: true, taskId, sessionId, cwd: finalCwd, worktreeCreated: Boolean(useWorktree) }
    },
  }

  let registeredCard = null
  const decisions = {}
  const actionCards = {
    register(spec) {
      registeredCard = spec
      return () => {}
    },
    view() { return { decisions } },
    record(_agent, decision) { decisions[decision.cardId] = decision },
  }

  const origInject = ctx.inject.bind(ctx)
  ctx.inject = (deps, fn) => {
    if (Array.isArray(deps) && deps.includes('actionCards')) {
      fn({ actionCards, on: () => () => {}, effect: cb => cb() })
      return
    }
    return origInject(deps, fn)
  }

  Object.assign(ctx, {
    taskBoard,
    agents,
    workingDirectory: {
      defaultDirectory: home,
      get(session) { return liveWorkingDirs.get(session.id) ?? session.header?.cwd ?? home },
    },
    worktrees: { async create() { return {} } },
    workspaceController: { async archiveSession() {} },
    sessionController: {
      async prompt(req) {
        const task = tasks.find(item => item.sessionIds.includes(req.sessionId))
        if (task) promptsByTask.set(task.id, (promptsByTask.get(task.id) ?? 0) + 1)
        return { accepted: true }
      },
    },
  })

  await apply(ctx)
  assert.ok(registeredCard)
  const [owner] = await ctx.chiefOfStaff.listDesks()
  const proposal = {
    cardId: 'card-1',
    details: {
      deskId: owner.id,
      actions: [
        { id: '1a', op: 'dispatch', label: 'Item 1A', title: 'Item 1A', projectId: 'project', useWorktree: true, branchName: 'wave1/1a', brief: 'A' },
        { id: '1c', op: 'dispatch', label: 'Item 1C', title: 'Item 1C', projectId: 'project', useWorktree: true, branchName: 'wave1/1c', brief: 'C' },
        { id: '1d', op: 'dispatch', label: 'Item 1D', title: 'Item 1D', projectId: 'project', useWorktree: true, branchName: 'wave1/1d', brief: 'D' },
      ],
    },
  }
  const agent = { session: { id: 'lead-session' } }

  const first = await registeredCard.act(agent, proposal, 'execute', { itemIds: ['1a', '1c', '1d'] })
  assert.equal(first.status, 'settled')
  assert.equal(first.decision.phase, 'partial')
  assert.equal(first.decision.data.completedCount, 1)
  assert.equal(first.decision.data.failedCount, 2)
  assert.equal(first.decision.data.results['1a'].ok, true)
  assert.equal(first.decision.data.results['1c'].ok, false)
  assert.equal(first.decision.data.results['1c'].code, 'dispatch_precondition_failed')
  assert.equal(first.decision.data.results['1c'].sessionRolledBack, true)
  const taskId1c = first.decision.data.results['1c'].taskId
  const taskId1d = first.decision.data.results['1d'].taskId
  assert.ok(taskId1c)
  assert.ok(taskId1d)
  assert.equal(tasks.length, 3)

  failTitles = new Set()
  const retry = await registeredCard.act(agent, proposal, 'execute', { itemIds: ['1a', '1c', '1d'] })
  assert.equal(retry.status, 'settled')
  assert.equal(retry.decision.phase, 'done')
  assert.equal(retry.decision.data.completedCount, 3)
  assert.equal(retry.decision.data.failedCount, 0)
  assert.equal(tasks.length, 3)
  assert.equal(retry.decision.data.results['1c'].taskId, taskId1c)
  assert.equal(retry.decision.data.results['1d'].taskId, taskId1d)
  assert.equal(promptsByTask.get(first.decision.data.results['1a'].taskId), 1)
  assert.equal(promptsByTask.get(taskId1c), 1)
  assert.equal(promptsByTask.get(taskId1d), 1)

  decisions['card-unknown'] = {
    cardId: 'card-unknown',
    action: 'cos_action',
    phase: 'failed',
    data: {
      deskId: owner.id,
      results: { '1a': { ok: false, code: 'dispatch_outcome_unknown', unknown: true } },
    },
  }
  const refused = await registeredCard.act(agent, { ...proposal, cardId: 'card-unknown' }, 'execute_item', { itemId: '1a' })
  assert.equal(refused.status, 'refused')
})

test('read_only worker write guardrail exempts current session scratch dir while denying repo, view, other sessions, symlinks, and board_write', async t => {
  const { home, ctx } = await harness(t)
  const repoDir = join(home, 'repo-ro')
  await mkdir(repoDir, { recursive: true })
  const tasks = []
  let preExecute = null

  const origInject = ctx.inject.bind(ctx)
  ctx.inject = (deps, fn) => {
    if (Array.isArray(deps) && deps.includes('tools')) {
      fn({
        tools: { register: () => () => {} },
        on(name, listener) {
          if (name === 'tools/pre-execute') preExecute = listener
          return () => {}
        },
        effect: cb => cb(),
      })
      return
    }
    return origInject(deps, fn)
  }

  Object.assign(ctx, {
    taskBoard: {
      getState: () => ({ projects: [{ key: 'DP', id: 'project', cwd: repoDir }], tasks, stages: [] }),
      runOp({ title, projectId }) {
        const number = tasks.length + 1
        const task = { id: 'tsk_' + number, number, title, projectId, sessionIds: [], rev: 1 }
        tasks.push(task)
        return { result: { task } }
      },
      async startTaskSession({ taskId, cwd }) {
        const task = tasks.find(item => item.id === taskId)
        const sessionId = 'session-ro-1'
        task.sessionIds.push(sessionId)
        return { ok: true, taskId, sessionId, cwd }
      },
    },
    sessionController: { async prompt() { return { accepted: true } } },
  })

  await apply(ctx)
  assert.equal(typeof preExecute, 'function')
  const dispatched = await ctx.chiefOfStaff.dispatchTask({
    title: 'RO audit',
    brief: 'Read only',
    projectId: 'project',
    grantTier: 'read_only',
  })
  const sid = dispatched.sessionId
  const ownScratchDir = join(home, 'run', sid, 'scratch')
  await mkdir(ownScratchDir, { recursive: true })
  const escapeLink = join(ownScratchDir, 'escape')
  await symlink(repoDir, escapeLink)

  const checkExec = (name, path) => preExecute(
    { name, arguments: { path }, agent: { session: { id: sid } } },
    async () => ({ kind: 'allow' }),
  )

  assert.deepEqual(await checkExec('write', join(ownScratchDir, 'report.md')), { kind: 'allow' })
  assert.deepEqual(await checkExec('edit', join(ownScratchDir, 'sub', 'notes.md')), { kind: 'allow' })
  assert.equal((await checkExec('write', join(home, 'run', 'session-other', 'scratch', 'x.md'))).kind, 'deny')
  assert.equal((await checkExec('write', join(home, 'run', sid, 'view', 'x.json'))).kind, 'deny')
  assert.equal((await checkExec('write', join(repoDir, 'file.js'))).kind, 'deny')
  assert.equal((await checkExec('write', join(escapeLink, 'file.js'))).kind, 'deny')
  assert.equal((await checkExec('board_write', join(ownScratchDir, 'card.md'))).kind, 'deny')
})

test('evaluateAutoDoneEligibility triggers readonly_workspace_mutated only when dirtyFingerprint or headSha changes', () => {
  const stages = [
    { id: 'stg_progress', name: 'In Progress', category: 'started' },
    { id: 'stg_review', name: 'Review', category: 'started' },
    { id: 'stg_done', name: 'Done', category: 'completed' },
  ]
  const task = { id: 'tsk_1', projectId: 'prj_1', statusId: 'stg_progress', evidences: [] }
  const baseArgs = {
    task,
    project: { id: 'prj_1' },
    stages,
    workerOutcome: 'ready',
    finalReplyChars: 120,
    parsedReceipt: { v: 1, status: 'done', mode: 'read_only', summary: 'ok', checks: [], changedFiles: [], unverified: [], nextAction: 'none' },
    autoDonePolicy: 'auto',
  }

  const unchangedDirty = evaluateAutoDoneEligibility({
    ...baseArgs,
    dispatch: { grantTier: 'read_only', baseHeadSha: '0f514c6', baseDirty: true, baseDirtyFingerprint: '02e2' },
    gitFact: { available: true, headSha: '0f514c6', dirty: true, dirtyCount: 135, dirtyFingerprint: '02e2' },
    mutatingToolCallsCount: 0,
  })
  assert.equal(unchangedDirty.action, 'move_done')
  assert.equal(unchangedDirty.reason, 'auto_done_read_only')
  assert.equal(unchangedDirty.anomaly, null)

  const unchangedFpOnly = evaluateAutoDoneEligibility({
    ...baseArgs,
    dispatch: { grantTier: 'read_only', baseHeadSha: '0f514c6', baseDirtyFingerprint: '02e2' },
    gitFact: { available: true, headSha: '0f514c6', dirty: true, dirtyFingerprint: '02e2' },
    mutatingToolCallsCount: 0,
  })
  assert.equal(unchangedFpOnly.action, 'move_done')
  assert.equal(unchangedFpOnly.anomaly, null)

  const changedDirty = evaluateAutoDoneEligibility({
    ...baseArgs,
    dispatch: { grantTier: 'read_only', baseHeadSha: '0f514c6', baseDirty: true, baseDirtyFingerprint: '02e2' },
    gitFact: { available: true, headSha: '0f514c6', dirty: true, dirtyFingerprint: '99ff' },
    mutatingToolCallsCount: 0,
  })
  assert.equal(changedDirty.action, 'move_review')
  assert.equal(changedDirty.reason, 'readonly_workspace_mutated')
  assert.equal(changedDirty.anomaly, 'readonly_workspace_mutated')

  const changedHead = evaluateAutoDoneEligibility({
    ...baseArgs,
    dispatch: { grantTier: 'read_only', baseHeadSha: '0f514c6', baseDirty: true, baseDirtyFingerprint: '02e2' },
    gitFact: { available: true, headSha: 'deadbee', dirty: true, dirtyFingerprint: '02e2' },
    mutatingToolCallsCount: 0,
  })
  assert.equal(changedHead.action, 'move_review')
  assert.equal(changedHead.reason, 'readonly_workspace_mutated')
  assert.equal(changedHead.anomaly, 'readonly_workspace_mutated')

  const cleanToDirty = evaluateAutoDoneEligibility({
    ...baseArgs,
    dispatch: { grantTier: 'read_only', baseHeadSha: '0f514c6', baseDirty: false },
    gitFact: { available: true, headSha: '0f514c6', dirty: true, dirtyFingerprint: 'abcd' },
    mutatingToolCallsCount: 0,
  })
  assert.equal(cleanToDirty.action, 'move_review')
  assert.equal(cleanToDirty.anomaly, 'readonly_workspace_mutated')
})

test('silentArchiveByJudge does not silence owner-approved push or restart and preserves a one-line commit SHA receipt', async t => {
  const { home, ctx } = await harness(t)
  const repoDir = join(home, 'git-repo')
  await mkdir(repoDir, { recursive: true })
  await execFileAsync('git', ['init', '-b', 'main'], { cwd: repoDir })
  await execFileAsync('git', ['config', 'user.email', 'test@example.com'], { cwd: repoDir })
  await execFileAsync('git', ['config', 'user.name', 'Test'], { cwd: repoDir })
  await writeFile(join(repoDir, 'a.txt'), 'init\n')
  await execFileAsync('git', ['add', '.'], { cwd: repoDir })
  await execFileAsync('git', ['commit', '-m', 'init'], { cwd: repoDir })
  const baseSha = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: repoDir })).stdout.trim()

  const disk = createCosStore({ dshHome: home })
  const { desks: [owner] } = await disk.initialize()
  await disk.updateRegistry({
    desks: [{
      ...owner,
      activeSessionId: 'desk-session',
      autoWakePolicy: 'passive_plus_urgent',
      decisionModelSelection: { provider: 'mock', model: 'judge-1' },
    }],
  })

  const stages = [
    { id: 'stg_progress', name: 'In Progress', category: 'started' },
    { id: 'stg_review', name: 'Review', category: 'started' },
    { id: 'stg_done', name: 'Done', category: 'completed' },
  ]
  const tasks = [
    { id: 'tsk_ro', number: 1, title: 'Read only check', projectId: 'prj_1', statusId: 'stg_progress', primarySessionId: 'sess-ro', sessionIds: ['sess-ro'], version: 1, evidences: [] },
    { id: 'tsk_push', number: 2, title: 'Release push', projectId: 'prj_1', statusId: 'stg_progress', primarySessionId: 'sess-push', sessionIds: ['sess-push'], version: 1, evidences: [] },
    { id: 'tsk_restart', number: 3, title: 'Restart verify', projectId: 'prj_1', statusId: 'stg_progress', primarySessionId: 'sess-restart', sessionIds: ['sess-restart'], version: 1, evidences: [] },
  ]

  await writeFile(join(repoDir, 'b.txt'), 'release\n')
  await execFileAsync('git', ['add', '.'], { cwd: repoDir })
  await execFileAsync('git', ['commit', '-m', 'release'], { cwd: repoDir })
  const pushedSha = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: repoDir })).stdout.trim()
  const shortSha = pushedSha.slice(0, 7)
  await execFileAsync('git', ['update-ref', 'refs/remotes/origin/main', pushedSha], { cwd: repoDir })

  await disk.recordDispatch(owner.id, {
    dispatchId: 'd-ro',
    taskId: 'tsk_ro',
    identifier: 'DP-1',
    projectId: 'prj_1',
    sessionId: 'sess-ro',
    title: 'Read only check',
    cwd: repoDir,
    grantTier: 'read_only',
    grantMeta: { issuedBy: 'owner_turn' },
    autoDonePolicy: 'auto',
    baseHeadSha: pushedSha,
    watch: 'notify',
    createdAt: Date.now(),
  })
  await disk.recordDispatch(owner.id, {
    dispatchId: 'd-push',
    taskId: 'tsk_push',
    identifier: 'DP-2',
    projectId: 'prj_1',
    sessionId: 'sess-push',
    title: 'Release push',
    cwd: repoDir,
    grantTier: 'edit_commit_push',
    grantMeta: { issuedBy: 'owner_action_card', allowedBranch: 'main' },
    autoDonePolicy: 'auto',
    baseHeadSha: baseSha,
    watch: 'inbox',
    createdAt: Date.now(),
  })
  await disk.recordDispatch(owner.id, {
    dispatchId: 'd-restart',
    taskId: 'tsk_restart',
    identifier: 'DP-3',
    projectId: 'prj_1',
    sessionId: 'sess-restart',
    title: 'Restart verify',
    cwd: repoDir,
    grantTier: 'edit_verify',
    grantMeta: { issuedBy: 'owner_action_card', allowServiceRestart: true },
    autoDonePolicy: 'auto',
    baseHeadSha: pushedSha,
    watch: 'inbox',
    createdAt: Date.now(),
  })

  const makeReplyEvents = (mode, summary, commits = []) => [{
    type: 'assistant/message',
    seq: 1,
    data: {
      content: [{
        type: 'text',
        text: `${summary}\n\`\`\`cos-receipt\n${JSON.stringify({
          v: 1,
          status: 'done',
          mode,
          summary,
          changedFiles: [],
          checks: [],
          unverified: [],
          commits,
          pushedRef: mode === 'pushed' ? 'origin/main' : null,
          nextAction: 'none',
        })}\n\`\`\``,
      }],
    },
  }]

  const sessions = new Map([
    ['sess-ro', { id: 'sess-ro', header: { cwd: repoDir }, snapshotEvents: () => makeReplyEvents('read_only', 'Audit clean.') }],
    ['sess-push', { id: 'sess-push', header: { cwd: repoDir }, snapshotEvents: () => makeReplyEvents('pushed', 'Pushed release to main.', [pushedSha]) }],
    ['sess-restart', { id: 'sess-restart', header: { cwd: repoDir }, snapshotEvents: () => makeReplyEvents('read_only', 'Restarted local service.', [pushedSha]) }],
  ])

  const relayPrompts = []
  Object.assign(ctx, {
    sessions,
    taskBoard: {
      getState: () => ({ projects: [{ key: 'DP', id: 'prj_1', cwd: repoDir }], tasks, stages }),
      runOp(op) {
        if (op.action === 'update_task') {
          const target = tasks.find(item => item.id === op.taskId)
          if (target) {
            target.statusId = op.statusId
            target.version += 1
          }
        }
        return { result: { ok: true } }
      },
    },
    llm: {
      async prepareCall(cfg) {
        return {
          config: cfg,
          async *stream() {
            yield {
              type: 'text-delta',
              index: 0,
              text: JSON.stringify({
                receipt: null,
                vetoAutoDone: false,
                vetoReason: null,
                relayDecision: 'silent_archive',
                relayReason: 'cleanly done',
              }),
            }
          },
        }
      },
    },
    sessionController: {
      async prompt(req) {
        relayPrompts.push(req)
        return { accepted: true }
      },
    },
  })

  await apply(ctx)

  const waitForInbox = async pred => {
    for (let i = 0; i < 60; i += 1) {
      const entries = await createCosStore({ dshHome: home }).getInbox(owner.id)
      if (pred(entries)) return entries
      await new Promise(resolve => setTimeout(resolve, 25))
    }
    return createCosStore({ dshHome: home }).getInbox(owner.id)
  }

  ctx.emit('task-board/session-state-changed', {
    deskId: owner.id,
    projectId: 'prj_1',
    taskId: 'tsk_ro',
    identifier: 'DP-1',
    sessionId: 'sess-ro',
    next: { state: 'ready' },
    ts: Date.now(),
  })
  ctx.emit('task-board/session-state-changed', {
    deskId: owner.id,
    projectId: 'prj_1',
    taskId: 'tsk_push',
    identifier: 'DP-2',
    sessionId: 'sess-push',
    next: { state: 'ready' },
    ts: Date.now() + 1,
  })
  ctx.emit('task-board/session-state-changed', {
    deskId: owner.id,
    projectId: 'prj_1',
    taskId: 'tsk_restart',
    identifier: 'DP-3',
    sessionId: 'sess-restart',
    next: { state: 'ready' },
    ts: Date.now() + 2,
  })

  const inbox = await waitForInbox(entries => entries.length >= 3)
  const roEntry = inbox.find(e => e.identifier === 'DP-1')
  const pushEntry = inbox.find(e => e.identifier === 'DP-2')
  const restartEntry = inbox.find(e => e.identifier === 'DP-3')

  assert.equal(roEntry.relayOutcome, 'quiet')
  assert.notEqual(pushEntry.relayOutcome, 'quiet')
  assert.equal(pushEntry.audience, 'owner')
  assert.ok(pushEntry.terminalReceipt.includes(shortSha))
  assert.ok(pushEntry.terminalReceipt.includes('[push]'))
  assert.ok(!pushEntry.terminalReceipt.includes('\n'))
  assert.equal(pushEntry.summary, pushEntry.terminalReceipt)

  assert.notEqual(restartEntry.relayOutcome, 'quiet')
  assert.equal(restartEntry.audience, 'owner')
  assert.ok(restartEntry.terminalReceipt.includes(shortSha))
  assert.ok(restartEntry.terminalReceipt.includes('[restart]'))
  assert.ok(!restartEntry.terminalReceipt.includes('\n'))

  const pushRelayBlock = formatRelayWorkerUpdateBlock(pushEntry)
  assert.ok(pushRelayBlock.includes(`terminalReceipt: ${pushEntry.terminalReceipt}`))
  assert.ok(pushRelayBlock.includes(shortSha))
  const restartRelayBlock = formatRelayWorkerUpdateBlock(restartEntry)
  assert.ok(restartRelayBlock.includes(`terminalReceipt: ${restartEntry.terminalReceipt}`))
})

test('chief-of-staff registers board subpath handlers for worker-notes and wiki on dshFs and cleans up on dispose', async t => {
  const { ctx } = await harness(t)
  const injectCallbacks = []
  ctx.inject = (deps, cb) => {
    injectCallbacks.push({ deps, cb })
  }

  await apply(ctx)

  const dshFsEntry = injectCallbacks.find(item => Array.isArray(item.deps) && item.deps.includes('dshFs'))
  assert.ok(dshFsEntry)

  const registered = []
  let unregisteredCount = 0
  const mockDshFsBus = {
    registerSubpath(descriptor) {
      registered.push(descriptor)
      return () => {
        unregisteredCount += 1
      }
    },
  }
  const scopeDisposers = []
  dshFsEntry.cb({
    dshFs: mockDshFsBus,
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') scopeDisposers.push(dispose)
    },
  })

  assert.equal(registered.length, 1)
  const desc = registered[0]
  assert.equal(desc.mountId, 'board')
  assert.equal(desc.id, 'chief-of-staff')
  assert.equal(desc.prefix, 'chief-of-staff')
  assert.equal(desc.mode, 'rw')

  const validNote = await desc.validateWrite({
    canonicalPath: '/tmp/board/chief-of-staff/desks/dsh/worker-notes/2026-12-29-note.md',
    relativePath: 'chief-of-staff/desks/dsh/worker-notes/2026-12-29-note.md',
  })
  assert.equal(validNote.ok, true)
  assert.equal(desc.isReadOnly('chief-of-staff/desks/dsh/worker-notes/2026-12-29-note.md'), null)

  const wikiFile = await desc.validateWrite({
    canonicalPath: '/tmp/board/chief-of-staff/desks/dsh/wiki/index.md',
    relativePath: 'chief-of-staff/desks/dsh/wiki/index.md',
  })
  assert.equal(wikiFile.ok, false)
  assert.equal(wikiFile.error.code, 'read_only_path')
  assert.match(wikiFile.error.hint, /cos_wiki/)
  assert.match(desc.isReadOnly('chief-of-staff/desks/dsh/wiki/decisions/dsh.md'), /cos_wiki/)

  const wikiDir = await desc.validateWrite({
    canonicalPath: '/tmp/board/chief-of-staff/desks/dsh/wiki',
    relativePath: 'chief-of-staff/desks/dsh/wiki',
  })
  assert.equal(wikiDir.ok, false)
  assert.equal(wikiDir.error.code, 'read_only_path')

  const badNoteTraversal = await desc.validateWrite({
    canonicalPath: '/tmp/board/chief-of-staff/desks/dsh/worker-notes/a..b.md',
    relativePath: 'chief-of-staff/desks/dsh/worker-notes/a..b.md',
  })
  assert.equal(badNoteTraversal.ok, false)
  assert.equal(badNoteTraversal.error.code, 'invalid_id')

  const badConflict = await desc.validateWrite({
    canonicalPath: '/tmp/board/chief-of-staff/desks/dsh/worker-notes/a.conflict.md',
    relativePath: 'chief-of-staff/desks/dsh/worker-notes/a.conflict.md',
  })
  assert.equal(badConflict.ok, false)
  assert.equal(badConflict.error.code, 'invalid_id')

  const otherCosFile = await desc.validateWrite({
    canonicalPath: '/tmp/board/chief-of-staff/desks.yaml',
    relativePath: 'chief-of-staff/desks.yaml',
  })
  assert.equal(otherCosFile.ok, false)
  assert.equal(otherCosFile.error.code, 'invalid_id')

  for (const dispose of scopeDisposers) dispose()
  assert.equal(unregisteredCount, 1)

  const syncHarness = await harness(t)
  let syncRegistered = 0
  let syncUnregistered = 0
  syncHarness.ctx.dshFs = {
    registerSubpath(descriptor) {
      assert.equal(descriptor.mountId, 'board')
      assert.equal(descriptor.prefix, 'chief-of-staff')
      syncRegistered += 1
      return () => {
        syncUnregistered += 1
      }
    },
  }
  await apply(syncHarness.ctx)
  assert.equal(syncRegistered, 1)
  assert.equal(syncUnregistered, 0)
})
