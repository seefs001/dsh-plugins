import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { withBoardReceipt } from '../lib/board-receipts.js'
import { resolveDispatchTarget, taskBindings } from '../lib/board-targets.js'
import { createWebhookDispatcher } from '../lib/webhook.js'
import { createEnvelope } from '../lib/envelope.js'

async function isolatedHome(t) {
  const dir = await mkdtemp(join(import.meta.dirname, '.delivery-'))
  const prev = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  t.after(async () => {
    if (prev === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prev
    await rm(dir, { recursive: true, force: true })
  })
  return dir
}

test('a moved task cannot be dispatched using its old project', async () => {
  const task = { id: 'uid', projectId: 'new', number: 4, statusId: 'review', sessionIds: ['s'], primarySessionId: 's' }
  const projects = [{ id: 'old', key: 'A' }, { id: 'new', key: 'B' }]
  const taskBoard = { getState: () => ({ tasks: [task], projects }) }
  const stale = await resolveDispatchTarget({ taskBoard, target: task.id, params: { project: 'A' } })
  assert.equal(stale.error, 'project_mismatch')
  const live = await resolveDispatchTarget({ taskBoard, target: 'B-4', params: { project: 'B' } })
  assert.equal(live.params.taskId, 'uid')
  assert.equal(live.params.projectId, 'new')
  assert.deepEqual(taskBindings(task), { stageId: 'review', sessions: ['s'], primarySessionId: 's' })
})

test('write reservation coalesces in flight, replays on retry, rejects edited arguments', async t => {
  const rootDir = await isolatedHome(t)
  for (const op of ['create_task', 'append_note']) {
    const scope = { rootDir, op, idempotencyKey: 'request', params: { text: 'one' } }
    let writes = 0
    const execute = reserve => reserve(async () => ({ ok: true, writes: ++writes }))
    await Promise.all([withBoardReceipt(scope, execute), withBoardReceipt(scope, execute)])
    assert.equal((await withBoardReceipt(scope, execute)).writes, 1)
    assert.equal((await withBoardReceipt({ ...scope, params: { text: 'two' } }, execute)).error, 'idempotency_conflict')
    assert.equal(writes, 1)
  }
})

test('a draft cannot forward old authorization or reset production failures', async t => {
  await isolatedHome(t)
  const policy = { webhookEnabled: true, webhookUrl: 'https://first.example/hook', webhookAuthMode: 'bearer' }
  const url = 'https://second.example/hook'
  const credentials = { readRecord: async () => ({ kind: 'grant', payload: { bearerToken: 'old' } }), resolve: async () => ({ value: 'env' }) }
  const attempts = []
  const paused = Promise.withResolvers()
  const hooks = createWebhookDispatcher({ get: () => credentials }, {
    getPolicy: () => policy, retryDelaysMs: [], failureLimit: 1, onPause: paused.resolve,
    fetch: async (target, init) => {
      attempts.push([target, init.headers.authorization])
      return new Response('', { status: target === url ? 200 : 400 })
    },
  })
  t.after(() => hooks.dispose())
  const draft = createEnvelope({ type: 'router.webhook.test' })
  await assert.rejects(hooks.sendTest(draft, { url }), { code: 'INVALID_WEBHOOK' })
  await assert.rejects(hooks.configure({}, { webhookUrl: url }), { code: 'INVALID_WEBHOOK' })
  assert.equal(attempts.length, 0)
  hooks.enqueue(createEnvelope({ type: 'board.task.completed' }))
  await paused.promise
  const before = await hooks.getStatus()
  assert.equal(before.consecutiveFailures, 1)
  assert.equal((await hooks.sendTest(draft, { url, bearerToken: 'new' })).ok, true)
  assert.deepEqual(attempts, [[policy.webhookUrl, 'Bearer old'], [url, 'Bearer new']])
  const after = await hooks.getStatus()
  for (const key of ['lastError', 'consecutiveFailures', 'lastSuccessAt', 'lastDelivery']) {
    assert.deepEqual(after[key], before[key])
  }
})
