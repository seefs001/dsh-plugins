import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import test from 'node:test'
import { apply } from '../lib/index.js'
import { normalizeAcpInteraction } from '../lib/envelope.js'
import { patchRuleMatch } from '../lib/rules.js'

test('partial rule edits preserve unedited multivalued and hidden conditions', () => {
  const match = { sources: ['board', 'session'], deskIds: ['d'], unconfirmedOutputs: true }
  assert.deepEqual(patchRuleMatch(match), match)
  assert.deepEqual(patchRuleMatch(match, { outcomes: ['error'] }), { ...match, outcomes: ['error'] })
})

test('closing and acknowledging two ACP interactions leave the third delayed delivery intact', async t => {
  const rootDir = await mkdtemp(join(import.meta.dirname, '.router-'))
  const home = process.env.DSH_HOME
  process.env.DSH_HOME = rootDir
  const cleanup = []
  t.after(async () => {
    for (const fn of cleanup.toReversed()) await fn?.()
    if (home === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = home
    await rm(rootDir, { recursive: true, force: true })
  })
  await writeFile(join(rootDir, 'rules.yaml'), 'policy:\n  barkDelayMs: 100\n')
  const ctx = Object.assign(new EventEmitter(), {
    effect: fn => cleanup.push(fn()),
    inject() {},
    webServer: { register() {} },
    provide(name, api) { this[name] = api },
  })
  const sent = []
  ctx.on('event-router/notify-owner', ({ eventId }) => {
    sent.push(eventId)
    ctx.emit('bark-notify/owner-result', { eventId, status: 'accepted' })
  })
  await apply(ctx, { rootDir })
  const router = ctx.eventRouter
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const interaction = (action, id) => router.ingestEnvelope(normalizeAcpInteraction(action, {
    session: { id: 'same-session', title: 'Shared session' }, id,
  }))
  const first = interaction('open', 'a')
  const second = interaction('open', 'b')
  const third = interaction('open', 'c')
  assert.equal(first.barkStatus, 'pending')
  interaction('close', 'a')
  assert.equal(first.barkStatus, 'cancelled')
  const ack = await router.act({ op: 'ack_alert', target: second.eventId })
  assert.equal(ack.result.cleared, 1)
  assert.equal(second.barkStatus, 'cancelled')
  assert.equal(third.barkStatus, 'pending')
  t.mock.timers.tick(110)
  assert.deepEqual(sent, [third.eventId])
  assert.equal(third.barkStatus, 'accepted')
})
