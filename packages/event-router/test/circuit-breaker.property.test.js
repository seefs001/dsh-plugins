import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createEnvelope } from '../lib/envelope.js'
import { createFacade } from '../lib/facade.js'
import {
  DISPATCH_GRANT_MAX_PER_TURN,
  GROK_SUPPRESSED_INTERMEDIATE_TYPES,
  MODE_RANK,
  ROUTER_MODES,
  TERMINAL_EVENT_TYPES,
  createLoopGuard,
} from '../lib/loop-guard.js'
import { evaluateRules, normalizeRulesDoc, resolveDeskDelivery } from '../lib/rules.js'
import { createWebhookDispatcher } from '../lib/webhook.js'

function createPrng(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)]
}

async function withIsolatedDshHome(t) {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-er-prop-'))
  const prev = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  t.after(async () => {
    if (prev === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prev
    await rm(dir, { recursive: true, force: true })
  })
  return dir
}

test('property: three-state router mode RBAC enforces non-owner monotonic tightening across 300 transitions', t => {
  const rng = createPrng(0xE0000001)
  let clock = 1_700_000_000_000
  const guard = createLoopGuard({ now: () => clock, initialMode: 'normal' })
  t.after(() => guard.dispose())

  const actors = ['owner', 'grok-bot', 'paseo-hub', 'agent', 'system']
  const candidates = [...ROUTER_MODES, 'invalid', '', 'panic']

  for (let i = 0; i < 300; i += 1) {
    clock += 1000
    const prevMode = guard.getModeState().mode
    const actor = pick(rng, actors)
    const nextMode = pick(rng, candidates)
    const res = guard.setMode(nextMode, { actor, reason: `step-${i}` })

    if (!ROUTER_MODES.includes(nextMode)) {
      assert.equal(res.ok, false)
      assert.equal(res.code, 'invalid_mode')
      assert.equal(guard.getModeState().mode, prevMode)
      continue
    }

    if (actor === 'owner') {
      assert.equal(res.ok, true)
      assert.equal(guard.getModeState().mode, nextMode)
      continue
    }

    if (MODE_RANK[nextMode] < MODE_RANK[prevMode]) {
      assert.equal(res.ok, false)
      assert.equal(res.level, 'L3')
      assert.equal(res.code, prevMode === 'freeze' ? 'freeze_unlock_owner_only' : 'mode_loosen_owner_only')
      assert.equal(guard.getModeState().mode, prevMode)
    } else {
      assert.equal(res.ok, true)
      assert.equal(guard.getModeState().mode, nextMode)
    }
  }
})

test('property: loopGuard.evaluate enforces freeze/quiet/hop/dedupe/cooldown/grok invariants across 400 events', t => {
  const rng = createPrng(0xE0000002)
  let clock = 1_700_000_000_000
  const maxHop = 2
  const dedupeTtlMs = 10_000
  const terminalDedupeTtlMs = 60_000
  const cooldownWindowMs = 30_000
  const cooldownMax = 2

  const guard = createLoopGuard({
    now: () => clock,
    dedupeTtlMs,
    terminalDedupeTtlMs,
    cooldownWindowMs,
    cooldownMax,
    getPolicy: () => ({ maxHop, dedupeWindowSec: 10 }),
  })
  t.after(() => guard.dispose())

  const attentions = ['silent', 'digest', 'wake_owner', 'auto_exec']
  const normalTypes = ['board.task.updated', 'paseo.event.custom', 'github.pr.ready']
  const terminalTypes = [...TERMINAL_EVENT_TYPES]
  const grokIntermediateTypes = [...GROK_SUPPRESSED_INTERMEDIATE_TYPES]
  const entities = ['task:t1', 'task:t2', 'session:s1']

  const entityWebhooks = new Map()

  for (let i = 0; i < 400; i += 1) {
    clock += pick(rng, [0, 500, 2_000, 15_000, 35_000])
    const mode = pick(rng, ROUTER_MODES)
    guard.setMode(mode, { actor: 'owner', reason: `mode-${i}` })

    const origin = rng() < 0.35 ? 'grok-bot' : 'task-board'
    const typePool = rng() < 0.3 ? grokIntermediateTypes : (rng() < 0.5 ? terminalTypes : normalTypes)
    const type = pick(rng, typePool)
    const evaluatedAttention = pick(rng, attentions)
    const hop = pick(rng, [0, 1, 2, 3])
    const entity = pick(rng, entities)
    const [kind, id] = entity.split(':')
    const dedupeKey = `dk_${i}`

    const env = createEnvelope({
      type,
      source: origin,
      hop,
      dedupeKey,
      attention: evaluatedAttention,
      entityRef: { kind, id },
      payload: { origin },
    })

    const out = guard.evaluate(env, evaluatedAttention)

    if (origin === 'grok-bot' && GROK_SUPPRESSED_INTERMEDIATE_TYPES.has(type)) {
      assert.equal(out.suppressed, true)
      assert.equal(out.reason, 'grok_intermediate_suppressed')
      assert.equal(out.deliverBark, false)
      assert.equal(out.deliverWebhook, false)
      assert.equal(out.allowAutoExec, false)
      continue
    }

    if (evaluatedAttention === 'silent') {
      assert.equal(out.suppressed, true)
      assert.equal(out.deliverBark, false)
      assert.equal(out.deliverWebhook, false)
      assert.equal(out.allowAutoExec, false)
      continue
    }

    if (hop >= maxHop) {
      assert.equal(out.hopLimitReached, true)
      assert.equal(out.reason, 'hop_limit_exceeded')
      assert.equal(out.attention, 'wake_owner')
      assert.equal(out.deliverBark, true)
      assert.equal(out.deliverWebhook, false)
      assert.equal(out.allowAutoExec, false)
      continue
    }

    if (mode === 'freeze') {
      assert.equal(out.deliverWebhook, false)
      assert.equal(out.allowAutoExec, false)
      assert.equal(out.deliverBark, evaluatedAttention === 'wake_owner')
      if (evaluatedAttention === 'auto_exec') assert.equal(out.attention, 'silent')
      continue
    }

    if (mode === 'quiet') {
      assert.equal(out.deliverBark, evaluatedAttention === 'wake_owner')
      if (evaluatedAttention !== 'wake_owner') {
        assert.equal(out.deliverWebhook, false)
      }
    }

    if (out.deliverWebhook) {
      const prev = (entityWebhooks.get(entity) ?? []).filter(ts => clock - ts < cooldownWindowMs)
      assert.ok(prev.length < cooldownMax, `cooldown violated for ${entity}: ${prev.length} >= ${cooldownMax}`)
      prev.push(clock)
      entityWebhooks.set(entity, prev)
    }

    const dup = guard.evaluate(env, evaluatedAttention)
    assert.equal(dup.suppressed, true)
    assert.equal(dup.reason, 'deduplicated')
    assert.equal(dup.deliverBark, false)
    assert.equal(dup.deliverWebhook, false)
    assert.equal(dup.allowAutoExec, false)
  }
})

test('property: correlation hop inheritance blocks indirect loops at maxHop', t => {
  const clock = 1_700_000_000_000
  const guard = createLoopGuard({ now: () => clock, getPolicy: () => ({ maxHop: 2 }) })
  t.after(() => guard.dispose())

  for (let i = 0; i < 50; i += 1) {
    const corrId = `corr_${i}`
    const inheritedHop = 2 + (i % 3)
    guard.registerCorrelation({
      correlationId: corrId,
      hop: inheritedHop,
      origin: 'grok-bot',
      taskId: `tsk_${i}`,
    })
    const env = createEnvelope({
      type: 'board.task.completed',
      source: 'task-board',
      correlationId: corrId,
      hop: 0,
      dedupeKey: `corr_dk_${i}`,
      entityRef: { kind: 'task', id: `tsk_${i}` },
    })
    const out = guard.evaluate(env, 'auto_exec')
    assert.equal(out.hopLimitReached, true)
    assert.equal(out.deliverWebhook, false)
    assert.equal(out.allowAutoExec, false)
    assert.equal(out.attention, 'wake_owner')
  }
})

test('property: L2 dispatch grants are normal-only, desk-bound, TTL-bounded, and strictly single-use', t => {
  const rng = createPrng(0xE0000003)
  let clock = 1_700_000_000_000
  const guard = createLoopGuard({ now: () => clock })
  t.after(() => guard.dispose())

  for (let i = 0; i < 200; i += 1) {
    const mode = pick(rng, ROUTER_MODES)
    guard.setMode(mode, { actor: 'owner' })
    const rawProjects = pick(rng, [['*'], ['DP'], ['*', 'DP', 'DP', 'TASK'], []])
    const ttlMs = 1000 + Math.floor(rng() * 10_000)
    const rawMax = Math.floor(rng() * 9)

    const minted = guard.mintDispatchGrant({
      deskId: 'dsh',
      ruleId: `rule_${i}`,
      allowedProjects: rawProjects,
      maxDispatchesPerTurn: rawMax,
      ttlMs,
    })

    const hasValidProject = rawProjects.some(p => p && p !== '*')
    if (mode !== 'normal' || !hasValidProject) {
      assert.equal(minted, null)
      continue
    }

    assert.ok(minted && minted.token)
    assert.equal(minted.grant.allowedProjects.includes('*'), false)
    assert.ok(minted.grant.maxDispatchesPerTurn >= 1 && minted.grant.maxDispatchesPerTurn <= DISPATCH_GRANT_MAX_PER_TURN)

    assert.equal(guard.consumeDispatchGrant(minted.token, { deskId: 'other-desk' }), null)

    const branch = Math.floor(rng() * 4)
    if (branch === 0) {
      guard.setMode(pick(rng, ['quiet', 'freeze']), { actor: 'agent' })
      assert.equal(guard.consumeDispatchGrant(minted.token, { deskId: 'dsh' }), null)
      guard.setMode('normal', { actor: 'owner' })
      assert.equal(guard.consumeDispatchGrant(minted.token, { deskId: 'dsh' }), null)
    } else if (branch === 1) {
      clock += ttlMs + 1
      assert.equal(guard.consumeDispatchGrant(minted.token, { deskId: 'dsh' }), null)
    } else if (branch === 2) {
      assert.equal(guard.revokeDispatchGrant(minted.token), true)
      assert.equal(guard.consumeDispatchGrant(minted.token, { deskId: 'dsh' }), null)
    } else {
      const consumed = guard.consumeDispatchGrant(minted.token, { deskId: 'dsh' })
      assert.ok(consumed)
      assert.equal(consumed.deskId, 'dsh')
      assert.equal(guard.consumeDispatchGrant(minted.token, { deskId: 'dsh' }), null)
    }
  }
})

test('property: resolveDeskDelivery and evaluateRules preserve degradation and protected system-event invariants', () => {
  const rng = createPrng(0xE0000004)
  const modes = ROUTER_MODES
  const deliveries = ['wake_once', 'inbox', null]

  for (let i = 0; i < 300; i += 1) {
    const mode = pick(rng, modes)
    const hop = pick(rng, [0, 1, 2, 3])
    const maxHop = 2
    const hopLimitReached = rng() < 0.25
    const quietHoursApplied = rng() < 0.25
    const snoozedBy = rng() < 0.2 ? 'snz_1' : null
    const allowGlobal = rng() < 0.7
    const allowRoute = rng() < 0.7
    const allowedProjects = rng() < 0.7 ? ['DP'] : []
    const routeDelivery = pick(rng, ['wake_once', 'inbox'])
    const requestedDelivery = pick(rng, deliveries)

    const out = resolveDeskDelivery({
      policy: { allowPaseoCosDispatchL2: allowGlobal },
      mode,
      ruleResult: {
        matchedRuleId: 'rule_1',
        quietHoursApplied,
        snoozedBy,
        deskRoute: {
          deskId: 'dsh',
          delivery: routeDelivery,
          allowCosDispatchL2: allowRoute,
          allowedProjects,
        },
      },
      requestedDelivery,
      hop,
      maxHop,
      hopLimitReached,
    })

    if (mode === 'quiet' || hop >= maxHop || hopLimitReached || quietHoursApplied) {
      assert.equal(out.effectiveDelivery, 'inbox')
      assert.equal(out.canMintL2, false)
      assert.notEqual(out.downgradeReason, null)
    }

    if (out.canMintL2) {
      assert.equal(mode, 'normal')
      assert.equal(out.effectiveDelivery, 'wake_once')
      assert.equal(out.downgradeReason, null)
      assert.ok(hop < maxHop && !hopLimitReached)
      assert.equal(allowGlobal, true)
      assert.equal(allowRoute, true)
      assert.ok(allowedProjects.length > 0)
      assert.equal(snoozedBy, null)
    }
  }

  const now = Date.UTC(2026, 11, 29, 2, 0, 0)
  const rulesDoc = normalizeRulesDoc({
    enabled: true,
    policy: { quietHours: { enabled: true, start: '00:00', end: '23:59', timezone: 'UTC' } },
    rules: [],
  })
  const stateDoc = {
    snoozes: [
      { id: 'snz_all', scope: 'all', expiresAt: new Date(now + 3_600_000).toISOString() },
    ],
  }
  for (const sysType of ['router.mode.changed', 'router.webhook.health', 'grok.act.approval_required']) {
    const env = createEnvelope({ type: sysType, attention: 'wake_owner' })
    const res = evaluateRules(env, rulesDoc, stateDoc, now)
    assert.equal(res.attention, 'wake_owner', `${sysType} must bypass snooze and quiet hours`)
    assert.equal(res.snoozedBy, null)
  }
})

test('property: webhook dispatcher consecutive-failure circuit breaker trips exactly at limit and resets on success', async t => {
  await withIsolatedDshHome(t)
  const rng = createPrng(0xE0000005)
  const failureLimit = 3

  for (let trial = 0; trial < 20; trial += 1) {
    const outcomes = []
    let streak = 0
    for (let step = 0; step < 12 && streak < failureLimit; step += 1) {
      const ok = rng() < 0.45
      outcomes.push(ok)
      streak = ok ? 0 : streak + 1
    }
    while (streak < failureLimit) {
      outcomes.push(false)
      streak += 1
    }

    let paused = false
    const pauseReasons = []
    const healthAlerts = []
    let callIdx = 0
    const settledSteps = []
    const allDone = Promise.withResolvers()

    const policy = {
      webhookEnabled: true,
      webhookUrl: 'https://breaker.example/hook',
      webhookAuthMode: 'none',
    }
    const dispatcher = createWebhookDispatcher({ get: () => null }, {
      getPolicy: () => policy,
      getPaused: () => paused,
      retryDelaysMs: [],
      failureLimit,
      queueMax: 4,
      onPause: reason => {
        paused = true
        pauseReasons.push(reason)
        allDone.resolve()
      },
      onHealthAlert: info => healthAlerts.push(info),
      onDeliveryResult: () => {
        settledSteps.shift()?.resolve()
      },
      fetch: async () => {
        const ok = outcomes[callIdx++] ?? false
        return new Response('', { status: ok ? 200 : 400 })
      },
    })
    t.after(() => dispatcher.dispose())

    let expectedConsecutive = 0
    for (let j = 0; j < outcomes.length; j += 1) {
      const stepDone = Promise.withResolvers()
      settledSteps.push(stepDone)
      const enq = dispatcher.enqueue(createEnvelope({ type: 'board.task.completed', dedupeKey: `wh_${trial}_${j}` }))
      assert.equal(enq.queued, true)
      expectedConsecutive = outcomes[j] ? 0 : expectedConsecutive + 1
      await stepDone.promise
      if (expectedConsecutive < failureLimit) {
        await new Promise(resolve => setImmediate(resolve))
        assert.equal(paused, false, `trial ${trial} step ${j} must not pause before ${failureLimit} consecutive failures`)
      }
    }

    await allDone.promise
    assert.equal(paused, true)
    assert.equal(pauseReasons.length, 1)
    assert.equal(healthAlerts.length, 1)
    assert.equal(healthAlerts[0].consecutiveFailures, failureLimit)

    const blocked = dispatcher.enqueue(createEnvelope({ type: 'board.task.completed', dedupeKey: `wh_post_${trial}` }))
    assert.deepEqual(blocked, { queued: false, reason: 'paused' })
    dispatcher.dispose()
  }
})

test('property: facade.act always escalates L3 operations and blocks auto-ops at hop limit', async t => {
  const clock = 1_700_000_000_000
  const loopGuard = createLoopGuard({ now: () => clock, getPolicy: () => ({ maxHop: 2 }) })
  t.after(() => loopGuard.dispose())
  const ingested = []
  const router = {
    loopGuard,
    store: {
      getRules: () => normalizeRulesDoc({ enabled: true, policy: { maxHop: 2 } }),
      getState: () => ({ mode: loopGuard.getModeState().mode, snoozes: [] }),
    },
    ingestEnvelope: env => { ingested.push(env) },
  }
  const facade = createFacade({ get: () => null }, router)

  const l3Ops = [
    'git_commit',
    'git_push',
    'git_merge',
    'delete_task',
    'restart_service',
    'edit_rules',
    'unlock_freeze',
    'deploy_prod',
    'paseo_sync_apply',
    'unknown_custom_op',
  ]

  for (const mode of ROUTER_MODES) {
    loopGuard.setMode(mode, { actor: 'owner' })
    for (const op of l3Ops) {
      const res = await facade.act({
        op,
        target: 'DP-1',
        params: {},
        origin: 'grok-bot',
        deskId: 'dsh',
        hop: 0,
      })
      assert.equal(res.ok, false, `L3 op ${op} in mode ${mode} must never execute directly`)
      assert.equal(res.status, 'approval_required')
      assert.equal(res.level, 'L3')
    }
  }

  loopGuard.setMode('normal', { actor: 'owner' })
  const hopBlocked = await facade.act({
    op: 'enqueue_desk_event',
    target: 'dsh',
    params: { title: 'Follow-up', summary: 'Should escalate at hop limit' },
    origin: 'paseo-hub',
    deskId: 'dsh',
    hop: 2,
  })
  assert.equal(hopBlocked.ok, false)
  assert.equal(hopBlocked.status, 'approval_required')
  assert.equal(hopBlocked.level, 'L3')
  assert.ok(ingested.some(e => e.type === 'grok.act.approval_required'))
})
