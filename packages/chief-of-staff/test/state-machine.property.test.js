import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DISPATCH_GRANT_TIERS,
  capabilitiesForGrantTier,
  computeEffectiveL2DispatchCap,
  evaluateAutoDoneEligibility,
  evaluateAutoShiftTrigger,
  formatRelayWorkerUpdateBlock,
  normalizeAutoStageTransition,
  normalizeGitFact,
  normalizeWorkerReceipt,
  parseDispatchGrantTier,
  parseWorkerReceipt,
  resolveEffectiveGrantTier,
  sanitizeDispatchGrant,
  shouldQueueRetro,
} from '../lib/state.js'
import {
  MAX_SNOOZE_MS,
  normalizeNeedsYouItem,
  resolveSnoozeUntil,
} from '../lib/needs-you.js'
import { createWorkerStallMonitor } from '../lib/stall-monitor.js'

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

function makeStages() {
  return [
    { id: 'stg_backlog', name: 'Backlog', category: 'unstarted', projectId: null },
    { id: 'stg_progress', name: 'In Progress', category: 'started', projectId: null },
    { id: 'stg_review', name: 'Review', category: 'started', projectId: null },
    { id: 'stg_waiting', name: 'Needs Me', category: 'started', projectId: null },
    { id: 'stg_done', name: 'Done', category: 'completed', projectId: null },
    { id: 'stg_cancelled', name: 'Cancelled', category: 'cancelled', projectId: null },
  ]
}

const ABNORMAL_KINDS = new Set(['error', 'aborted', 'interrupted', 'max_tokens'])

test('property: evaluateAutoDoneEligibility enforces safety invariants across 500 randomized states', () => {
  const rng = createPrng(0xC0500001)
  const stages = makeStages()
  const policies = ['auto', 'review_only', 'off', 'invalid_fallback']
  const stageIds = stages.map(s => s.id)
  const grantTiers = [null, 'read_only', 'edit_verify', 'edit_commit', 'edit_commit_push']
  const outcomes = ['ready', 'needs_attention', 'running', 'unknown']
  const turnEndKinds = [null, 'completed', 'error', 'aborted', 'interrupted', 'max_tokens']
  const receiptModes = ['none', 'done', 'review', 'blocked', 'partial', 'failed', 'check_fail', 'verify_blocked', 'next_owner']
  const shas = [
    '1111111111111111111111111111111111111111',
    '2222222222222222222222222222222222222222',
  ]
  const fingerprints = [null, 'fp_aaa', 'fp_bbb']
  const branches = ['main', 'feat/x', 'other']

  for (let i = 0; i < 500; i += 1) {
    const autoDonePolicy = pick(rng, policies)
    const statusId = pick(rng, stageIds)
    const grantTier = pick(rng, grantTiers)
    const writePaths = grantTier === null ? pick(rng, [undefined, [], ['src/a.js']]) : ['src/a.js']
    const baseHeadSha = pick(rng, [null, shas[0]])
    const baseDirty = rng() < 0.5
    const baseDirtyFingerprint = pick(rng, fingerprints)
    const allowedBranch = pick(rng, [null, 'main', 'feat/x'])

    const dispatch = {
      grantTier,
      writePaths,
      baseHeadSha,
      baseDirty,
      baseDirtyFingerprint,
      grantMeta: allowedBranch ? { allowedBranch } : undefined,
    }

    const requiredEvidences = rng() < 0.35 ? ['check'] : []
    const hasCheckEvidence = rng() < 0.65
    const task = {
      id: `tsk_${i}`,
      projectId: 'prj_1',
      statusId,
      evidences: hasCheckEvidence ? [{ kind: 'check' }] : [],
    }
    const project = { id: 'prj_1', requiredEvidences }

    const gitAvailable = rng() < 0.8
    const currentHeadSha = pick(rng, [null, shas[0], shas[1]])
    const currentDirty = rng() < 0.5
    const currentDirtyFingerprint = pick(rng, fingerprints)
    const branch = pick(rng, branches)
    const upstream = rng() < 0.6 ? 'origin/main' : null
    const aheadCount = pick(rng, [0, 1, null])
    const containedInRemote = rng() < 0.4
    const gitFact = gitAvailable
      ? {
          available: true,
          headSha: currentHeadSha,
          branch,
          upstream,
          dirty: currentDirty,
          dirtyFingerprint: currentDirtyFingerprint,
          aheadCount,
          containedInRemote,
        }
      : { available: false, reason: 'not_git' }

    const mutatingToolCallsCount = pick(rng, [0, 0, 1, 2])
    const openSubtasksCount = pick(rng, [0, 0, 0, 1])
    const workerOutcome = pick(rng, outcomes)
    const lastKind = pick(rng, turnEndKinds)
    const lastTurnEndReason = lastKind ? { kind: lastKind } : null
    const finalReplyChars = pick(rng, [0, 42, 200])

    const receiptMode = pick(rng, receiptModes)
    let parsedReceipt = null
    if (receiptMode === 'done') parsedReceipt = { status: 'done', checks: [{ cmd: 'test', status: 'pass' }], nextAction: 'none' }
    else if (receiptMode === 'review') parsedReceipt = { status: 'review', checks: [{ cmd: 'test', status: 'pass' }], nextAction: 'none' }
    else if (receiptMode === 'blocked') parsedReceipt = { status: 'blocked', checks: [], nextAction: 'owner_decision' }
    else if (receiptMode === 'partial') parsedReceipt = { status: 'partial', checks: [], nextAction: 'none' }
    else if (receiptMode === 'failed') parsedReceipt = { status: 'failed', checks: [], nextAction: 'none' }
    else if (receiptMode === 'check_fail') parsedReceipt = { status: 'done', checks: [{ cmd: 'test', status: 'fail' }], nextAction: 'none' }
    else if (receiptMode === 'verify_blocked') parsedReceipt = { status: 'done', verificationBlocked: true, checks: [], nextAction: 'none' }
    else if (receiptMode === 'next_owner') parsedReceipt = { status: 'done', checks: [], nextAction: 'owner_decision' }

    const res = evaluateAutoDoneEligibility({
      dispatch,
      task,
      project,
      stages,
      openSubtasksCount,
      workerOutcome,
      lastTurnEndReason,
      finalReplyChars,
      parsedReceipt,
      gitFact,
      mutatingToolCallsCount,
      autoDonePolicy,
    })

    if (autoDonePolicy === 'off') {
      assert.deepEqual(res, { action: 'none', reason: 'policy_off', anomaly: null })
      continue
    }

    if (statusId === 'stg_backlog' || statusId === 'stg_done' || statusId === 'stg_cancelled' || statusId === 'stg_waiting') {
      assert.equal(res.action, 'none', `stage ${statusId} must never transition`)
      assert.equal(res.anomaly, null)
      continue
    }

    const effTier = resolveEffectiveGrantTier({ grantTier, writePaths })
    const hasNewCommit = Boolean(gitAvailable && baseHeadSha && currentHeadSha && currentHeadSha !== baseHeadSha)
    const dirtyChanged = Boolean(
      gitAvailable && (
        baseDirtyFingerprint !== null || currentDirtyFingerprint !== null
          ? currentDirtyFingerprint !== baseDirtyFingerprint
          : currentDirty === true && baseDirty !== true
      ),
    )
    const readonlyMutated = gitAvailable ? (hasNewCommit || dirtyChanged) : mutatingToolCallsCount > 0
    const isCleanPushed = Boolean(
      gitAvailable
      && currentDirty === false
      && hasNewCommit
      && ((Boolean(upstream) && aheadCount === 0) || containedInRemote === true),
    )

    if (effTier === 'read_only' && readonlyMutated) {
      assert.equal(res.anomaly, 'readonly_workspace_mutated')
      assert.equal(res.reason, 'readonly_workspace_mutated')
      assert.notEqual(res.action, 'move_done')
      assert.equal(res.action, statusId === 'stg_review' ? 'none' : 'move_review')
      continue
    }

    if (isCleanPushed && effTier !== 'edit_commit_push') {
      assert.equal(res.anomaly, 'unauthorized_git_push')
      assert.notEqual(res.action, 'move_done')
      continue
    }

    if (parsedReceipt?.status === 'blocked' || parsedReceipt?.verificationBlocked === true) {
      assert.equal(res.action, 'move_waiting')
      assert.equal(res.reason, 'worker_reported_blocked')
      assert.equal(res.anomaly, null)
      continue
    }

    if (res.action === 'move_done') {
      assert.notEqual(autoDonePolicy, 'review_only')
      assert.equal(workerOutcome, 'ready')
      assert.equal(openSubtasksCount, 0)
      assert.ok(finalReplyChars > 0)
      assert.ok(!lastKind || !ABNORMAL_KINDS.has(lastKind))
      assert.ok(requiredEvidences.length === 0 || hasCheckEvidence)
      assert.ok(effTier === 'read_only' || (effTier === 'edit_commit_push' && isCleanPushed))
      if (effTier === 'read_only') {
        assert.equal(readonlyMutated, false)
        assert.equal(res.reason, 'auto_done_read_only')
      } else {
        assert.ok(!allowedBranch || branch === allowedBranch)
        assert.equal(res.reason, 'auto_done_pushed')
      }
      assert.equal(res.anomaly, null)
    }

    if (effTier === 'edit_verify' || effTier === 'edit_commit') {
      assert.notEqual(res.action, 'move_done')
    }

    if (res.anomaly === 'pushed_branch_mismatch') {
      assert.equal(effTier, 'edit_commit_push')
      assert.equal(isCleanPushed, true)
      assert.ok(allowedBranch && branch !== allowedBranch)
      assert.notEqual(res.action, 'move_done')
    }
  }
})

test('property: dirty baseline fingerprint invariance (DP-272) holds for read_only dispatches', () => {
  const rng = createPrng(0xC0500002)
  const stages = makeStages()
  const sha = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'

  for (let i = 0; i < 100; i += 1) {
    const fp = `fp_${Math.floor(rng() * 100000).toString(16)}`
    const sameBaseline = evaluateAutoDoneEligibility({
      dispatch: {
        grantTier: 'read_only',
        writePaths: [],
        baseHeadSha: sha,
        baseDirty: true,
        baseDirtyFingerprint: fp,
      },
      task: { id: `tsk_ro_${i}`, projectId: 'prj_1', statusId: 'stg_progress', evidences: [] },
      project: { id: 'prj_1', requiredEvidences: [] },
      stages,
      workerOutcome: 'ready',
      finalReplyChars: 120,
      parsedReceipt: { status: 'done', checks: [], nextAction: 'none' },
      gitFact: { available: true, headSha: sha, dirty: true, dirtyFingerprint: fp },
      mutatingToolCallsCount: 0,
      autoDonePolicy: 'auto',
    })
    assert.equal(sameBaseline.action, 'move_done')
    assert.equal(sameBaseline.reason, 'auto_done_read_only')
    assert.equal(sameBaseline.anomaly, null)

    const driftedBaseline = evaluateAutoDoneEligibility({
      dispatch: {
        grantTier: 'read_only',
        writePaths: [],
        baseHeadSha: sha,
        baseDirty: true,
        baseDirtyFingerprint: fp,
      },
      task: { id: `tsk_ro_drift_${i}`, projectId: 'prj_1', statusId: 'stg_progress', evidences: [] },
      project: { id: 'prj_1', requiredEvidences: [] },
      stages,
      workerOutcome: 'ready',
      finalReplyChars: 120,
      parsedReceipt: { status: 'done', checks: [], nextAction: 'none' },
      gitFact: { available: true, headSha: sha, dirty: true, dirtyFingerprint: `${fp}_mut` },
      mutatingToolCallsCount: 0,
      autoDonePolicy: 'auto',
    })
    assert.equal(driftedBaseline.action, 'move_review')
    assert.equal(driftedBaseline.anomaly, 'readonly_workspace_mutated')
  }
})

test('property: dispatch grant tier lattice is strictly monotonic and rejects invalid tiers', () => {
  const ordered = ['read_only', 'edit_verify', 'edit_commit', 'edit_commit_push']
  assert.deepEqual([...DISPATCH_GRANT_TIERS], ordered)

  const capSets = ordered.map(tier => new Set(capabilitiesForGrantTier(tier)))
  for (let i = 0; i < capSets.length; i += 1) {
    assert.ok(capSets[i].has('read'))
    if (i > 0) {
      for (const cap of capSets[i - 1]) {
        assert.ok(capSets[i].has(cap), `${ordered[i]} must include capability ${cap} from ${ordered[i - 1]}`)
      }
      assert.ok(capSets[i].size > capSets[i - 1].size, `${ordered[i]} must strictly expand ${ordered[i - 1]}`)
    }
  }

  for (const tier of ordered) {
    assert.deepEqual(parseDispatchGrantTier(tier), { ok: true, grantTier: tier })
    assert.deepEqual(parseDispatchGrantTier(`  ${tier.toUpperCase()}  `), { ok: true, grantTier: tier })
    const noCard = new Set(capabilitiesForGrantTier(tier, { allowCardReceipt: false }))
    assert.equal(noCard.has('card_receipt'), false)
    const withRestart = new Set(capabilitiesForGrantTier(tier, { allowServiceRestart: true }))
    assert.equal(withRestart.has('service_restart'), true)
    assert.equal(new Set(capabilitiesForGrantTier(tier)).has('git_push'), tier === 'edit_commit_push')
    assert.equal(new Set(capabilitiesForGrantTier(tier)).has('edit'), tier !== 'read_only')
  }

  const rng = createPrng(0xC0500003)
  const invalidSamples = ['admin', 'push_only', 'read', 'root', 'edit_push', 'write']
  for (let i = 0; i < 60; i += 1) {
    const sample = `${pick(rng, invalidSamples)}_${i}`
    const parsed = parseDispatchGrantTier(sample)
    assert.equal(parsed.ok, false)
  }
})

test('property: parseWorkerReceipt selects last valid cos-receipt and enforces field bounds', () => {
  const rng = createPrng(0xC0500004)
  const statuses = ['done', 'review', 'blocked', 'partial', 'failed', 'unknown_status']
  const modes = ['read_only', 'edit_uncommitted', 'committed', 'pushed', 'invalid_mode']
  const nextActions = ['none', 'review_diff', 'commit_push', 'owner_decision', 'follow_up_dispatch', 'bogus']

  for (let i = 0; i < 150; i += 1) {
    const validStatus = pick(rng, statuses)
    const validMode = pick(rng, modes)
    const validNext = pick(rng, nextActions)
    const fileCandidates = [
      'packages/chief-of-staff/lib/state.js',
      'packages/chief-of-staff/lib/state.js',
      '../etc/passwd',
      '/abs/path/forbidden.js',
      'packages/event-router/lib/loop-guard.js',
    ]
    const receiptA = {
      v: 1,
      status: 'partial',
      summary: 'earlier receipt',
      mode: 'read_only',
      changedFiles: ['a.js'],
      checks: [{ cmd: 'echo first', status: 'pass', detail: 'ok' }],
      nextAction: 'none',
    }
    const receiptB = {
      v: 1,
      status: validStatus,
      summary: `final summary ${i} ${'x'.repeat(Math.floor(rng() * 500))}`,
      mode: validMode,
      changedFiles: fileCandidates,
      checks: [{ cmd: 'pnpm run check', status: pick(rng, ['pass', 'fail', 'skip', 'other']), detail: 'd' }],
      nextAction: validNext,
    }
    const transcript = [
      'Leading prose.',
      '```cos-receipt',
      JSON.stringify(receiptA),
      '```',
      '```cos-receipt',
      '{ not valid json',
      '```',
      '```cos-receipt',
      JSON.stringify(receiptB),
      '```',
      '```cos-receipt',
      `{"v":1,"summary":"${'z'.repeat(2500)}"}`,
      '```',
    ].join('\n')

    const parsed = parseWorkerReceipt(transcript)
    assert.ok(parsed, 'must parse last valid bounded receipt')
    assert.equal(parsed.summary.startsWith(`final summary ${i}`), true)
    assert.ok(parsed.summary.length <= 400)
    assert.ok(['done', 'review', 'blocked', 'partial', 'failed'].includes(parsed.status))
    assert.ok(parsed.changedFiles.length <= 32)
    assert.equal(new Set(parsed.changedFiles).size, parsed.changedFiles.length)
    for (const f of parsed.changedFiles) {
      assert.equal(f.startsWith('/'), false)
      assert.equal(f.includes('..'), false)
    }

    const gitFact = normalizeGitFact({
      available: true,
      headSha: 'abcdef1234567890abcdef1234567890abcdef12',
      branch: 'main',
      dirty: rng() < 0.5,
      dirtyFingerprint: 'fp123',
    })
    const autoStage = normalizeAutoStageTransition({
      from: 'stg_progress',
      to: 'stg_review',
      toName: 'Review',
      reason: 'needs_review',
      at: 1700000000000 + i,
    })
    const relay = formatRelayWorkerUpdateBlock({
      identifier: `DP-${i}`,
      workerOutcome: 'ready',
      workerReceipt: normalizeWorkerReceipt(receiptB),
      hostGitFact: gitFact,
      autoStageTransition: autoStage,
      anomaly: i % 5 === 0 ? 'readonly_workspace_mutated' : null,
    })
    assert.equal(typeof relay, 'string')
    assert.ok(relay.includes(`DP-${i}`))
    if (i % 5 === 0) assert.ok(relay.includes('readonly_workspace_mutated'))
  }
})

test('property: L2 dispatch grant sanitization, auto-shift, retro, and needs-you invariants', () => {
  const rng = createPrng(0xC0500005)
  for (let i = 0; i < 150; i += 1) {
    const wildcardOnly = sanitizeDispatchGrant({
      deskId: 'dsh',
      ruleId: 'rule_1',
      allowedProjects: ['*', '  *  '],
      maxDispatchesPerTurn: 3,
    }, 'dsh')
    assert.equal(wildcardOnly, null)

    const missingRule = sanitizeDispatchGrant({
      deskId: 'dsh',
      allowedProjects: ['DP'],
      maxDispatchesPerTurn: 2,
    }, 'dsh')
    assert.equal(missingRule, null)

    const wrongDesk = sanitizeDispatchGrant({
      deskId: 'desk-a',
      ruleId: 'rule_1',
      allowedProjects: ['DP'],
      maxDispatchesPerTurn: 2,
    }, 'desk-b')
    assert.equal(wrongDesk, null)

    const deskCap = 1 + Math.floor(rng() * 5)
    const grantCap = 1 + Math.floor(rng() * 8)
    const clean = sanitizeDispatchGrant({
      deskId: 'dsh',
      ruleId: `rule_${i}`,
      allowedProjects: ['*', 'DP', 'dp', 'TASK'],
      maxDispatchesPerTurn: grantCap,
      requireWorktree: rng() < 0.5,
    }, 'dsh')
    assert.ok(clean)
    assert.equal(clean.allowedProjects.includes('*'), false)
    assert.deepEqual(clean.allowedProjects, ['DP', 'TASK'])
    const effectiveCap = computeEffectiveL2DispatchCap({ maxDispatchesPerRun: deskCap }, clean)
    assert.equal(effectiveCap, Math.max(1, Math.min(deskCap, clean.maxDispatchesPerTurn)))
    assert.ok(effectiveCap >= 1 && effectiveCap <= 5)
    assert.ok(effectiveCap <= clean.maxDispatchesPerTurn)

    const threshold = 1 + Math.floor(rng() * 10)
    const runCount = Math.floor(rng() * 15)
    const shift = evaluateAutoShiftTrigger({
      desk: { id: 'dsh', autoShift: { enabled: false } },
      matchedLoops: [{ id: 'lp_1', name: 'Patrol', autoShiftAfterRuns: threshold, runCountSinceShift: runCount }],
      sessionEventsCount: 0,
    })
    assert.equal(shift.shouldShift, runCount >= threshold)

    const errors = Math.floor(rng() * 3)
    const interrupted = Math.floor(rng() * 2)
    const staleBlocks = Math.floor(rng() * 2)
    const turns = Math.floor(rng() * 12)
    const counter = 1 + Math.floor(rng() * 20)
    const retro = shouldQueueRetro({ errors, interrupted, staleBlocks, turns }, counter)
    const expectedRetro = errors > 0 || interrupted > 0 || staleBlocks > 0 || turns >= 8 || counter % 5 === 0
    assert.equal(retro.shouldQueue, expectedRetro)

    const nowMs = 1_700_000_000_000 + i * 1000
    const snoozeUntil = resolveSnoozeUntil(Math.floor(rng() * (MAX_SNOOZE_MS * 2)) + 1000, nowMs)
    if (snoozeUntil !== null) {
      assert.ok(snoozeUntil > nowMs)
      assert.ok(snoozeUntil <= nowMs + MAX_SNOOZE_MS)
    }
    const item = normalizeNeedsYouItem({
      id: `ny_${i}`,
      kind: pick(rng, ['decision', 'grant_request', 'pr_action', 'fyi']),
      status: pick(rng, ['open', 'approved', 'rejected', 'resolved', 'dismissed']),
      title: `Item ${i}`,
      snoozedUntil: snoozeUntil,
    }, 'dsh')
    assert.ok(item)
    assert.equal(item.deskId, 'dsh')
  }
})

test('property: worker stall monitor respects exempt wait tools and cleans up on turn end / dispose', () => {
  const rng = createPrng(0xC0500006)
  let clock = 1_700_000_000_000
  const tracked = new Map()
  const running = new Set()
  const transitions = []

  const monitor = createWorkerStallMonitor({
    getTrackedWorkers: () => tracked,
    isSessionRunning: sid => running.has(sid),
    onTransition: ev => transitions.push(ev),
    thresholds: {
      startupWaitMs: 1000,
      startupFollowupMs: 2500,
      modelWaitMs: 1000,
      modelFollowupMs: 2500,
      toolQuietMs: 1000,
      toolFollowupMs: 2500,
      longToolQuietMs: 3000,
      longToolFollowupMs: 6000,
    },
    now: () => clock,
  })

  for (let run = 0; run < 40; run += 1) {
    const sid = `sess_${run}`
    const useExemptTool = rng() < 0.5
    tracked.set(sid, { deskId: 'dsh', taskId: `tsk_${run}`, identifier: `DP-${run}`, sessionId: sid })
    running.add(sid)

    const beforeCount = transitions.length
    monitor.onTurnStart(sid)
    if (useExemptTool) {
      const toolName = pick(rng, ['ask_user_question', 'wait_agent'])
      monitor.onToolCall(sid, { id: `call_${run}`, name: toolName })
      clock += 10_000
      monitor.tick()
      assert.equal(monitor.getSnapshot(clock).has(sid), false)
      assert.equal(transitions.length, beforeCount)
      monitor.onToolResult(sid, { id: `call_${run}`, name: toolName })
    } else {
      monitor.onAssistantStream(sid)
      clock += 1500
      monitor.tick()
      assert.equal(monitor.getSnapshot(clock).get(sid)?.tier, 'waiting')
      clock += 1500
      monitor.tick()
      assert.equal(monitor.getSnapshot(clock).get(sid)?.tier, 'waiting_followup')
    }

    if (rng() < 0.5) {
      running.delete(sid)
      monitor.onTurnEnd(sid)
    } else {
      running.delete(sid)
      tracked.delete(sid)
      monitor.onSessionGone(sid)
    }
    assert.equal(monitor.getSnapshot(clock).has(sid), false)

    const afterEndCount = transitions.length
    clock += 10_000
    monitor.tick()
    assert.equal(transitions.length, afterEndCount)
    assert.equal(monitor.getSnapshot(clock).has(sid), false)
  }

  monitor.dispose()
  assert.equal(monitor.getSnapshot(clock).size, 0)
})
