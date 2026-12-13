import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { ACTIVATE_PATH, apply } from '../lib/index.js'
import { createCosStore } from '../lib/store.js'

async function harness(t) {
  const home = await mkdtemp(join(import.meta.dirname, '.dispatch-'))
  const saved = process.env.DSH_HOME
  process.env.DSH_HOME = home
  const cleanup = []
  t.after(async () => {
    for (const fn of cleanup.toReversed()) await fn?.()
    if (saved === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = saved
    await rm(home, { recursive: true, force: true })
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
