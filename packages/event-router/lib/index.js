import { getDshFsBus } from './dsh-fs.js'
import {
  ATTENTION_LEVELS,
  cleanStr,
  clipText,
  createEnvelope,
  displayLabel,
  entityKeyOf,
  isRecord,
  normalizeAcpInteraction,
  normalizeArtifactSubmitted,
  normalizeAttentionLevel,
  normalizeCosDeskMail,
  normalizeHerdrEvent,
  normalizeOwnerNotice,
  normalizePaseoRunAttention,
  normalizePaseoRunSettled,
  normalizeSessionLifecycleEvent,
  normalizeTaskBoardCompleted,
  normalizeTaskBoardRoutineDue,
  normalizeTaskBoardStateChanged,
  normalizeTaskBoardUnblocked,
  singleLine,
} from './envelope.js'
import { createFacade, resolveBridges } from './facade.js'
import { createLoopGuard, isValidRouterMode, MAX_HOP } from './loop-guard.js'
import {
  createNoticeManager,
  isP0CriticalEnvelope,
  normalizeDshFirstDelaySec,
  normalizeNoticeBarkStrategy,
} from './notices.js'
import {
  isTriageEligibleEnvelope,
  listNonAcpCatalogModels,
  normalizeTriageModel,
  triageRouterEnvelope,
} from './triage-model.js'
import {
  buildRuleFromEvent,
  createRouterStore,
  DESK_ID_RE,
  evaluateRules,
  isWithinQuietHours,
  MAX_DISPATCHES_PER_TURN,
  MAX_RULES,
  normalizeDeskRoute,
  normalizeQuietHours,
  normalizeRule,
  normalizeWebhookAuthMode,
  patchRuleMatch,
  resolveDeskDelivery,
  ROUTER_MOUNT_ID,
} from './rules.js'
import { attachSessionLifecycleBus } from './session-lifecycle.js'
import {
  createWebhookDispatcher,
  normalizeWebhookUrl,
  readWebhookLogs,
} from './webhook.js'

export const name = 'event-router'
export const inject = []

export const EVENT_ROUTER_BRIDGE_KEY = Symbol.for('dsh-plugins.event-router.v1')
export const STATE_PATH = '/event-router/state'
export const MODE_PATH = '/event-router/mode'
export const TEST_WEBHOOK_PATH = '/event-router/test-webhook'
export const WEBHOOK_CONFIG_PATH = '/event-router/webhook'
export const EVENTS_PATH = '/event-router/events'
export const WEBHOOK_LOGS_PATH = '/event-router/webhook-logs'
export const RULES_PATH = '/event-router/rules'
export const SNOOZE_PATH = '/event-router/snooze'
export const NOTICES_PATH = '/event-router/notices'
export const NOTICES_ACTION_PATH = '/event-router/notices/action'
export const PRESENCE_PATH = '/event-router/presence'

const MAX_BODY_BYTES = 32 * 1024
const MAX_RECENT_EVENTS = 200
const MAX_DIGEST_ENTRIES = 100
const MAX_ACTIVE_ALERTS = 100
const MAX_TRACKED_EXTERNAL = 100

function sendJson(res, status, payload, headers = {}) {
  if (res.writableEnded) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(JSON.stringify(payload))
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function admitOwner(res, peer) {
  if (peer === undefined) { res.statusCode = 401; res.end(); return false }
  if (peer.principal?.kind !== 'owner') { res.statusCode = 403; res.end(); return false }
  return true
}

function pushBounded(list, item, max) {
  list.push(item)
  if (list.length > max) list.splice(0, list.length - max)
}

function setBounded(map, key, value, max) {
  if (!key) return
  map.delete(key)
  map.set(key, value)
  while (map.size > max) {
    const oldest = map.keys().next().value
    if (oldest === undefined) break
    map.delete(oldest)
  }
}

function barkAttention(ctx, envelope, source) {
  const { type, payload, entityRef } = envelope
  const sid = entityRef?.sessionId
  const label = value => value === sid || value === entityRef?.id ? '' : displayLabel(value)
  const sessionName = () => {
    const agent = source?.request?.agent || source?.agent
    let session = agent?.session || (type === 'session.turn.ready' ? source?.session : undefined)
    try {
      if (agent) session = ctx.get?.('subagents')?.rootOf?.(agent)?.session ?? session
      if (sid && !agent) session = ctx.get?.('sessions')?.get?.(sid) ?? session
      const title = session && label(ctx.get?.('sessionTitle')?.get?.(session)?.title)
      if (title && title !== session.id) return title
    } catch {}
    return label(source?.sessionTitle) || label(session?.displayTitle) || label(session?.header?.title) || label(session?.title)
  }
  if (type === 'session.attention.open') {
    const request = source?.request
    const first = request?.questions?.[0]
    return {
      kind: first?.intent?.kind || source?.kind || source?.reason,
      name: sessionName(),
      question: displayLabel(first?.question),
      tool: displayLabel(request?.toolName || payload.toolName),
      reason: displayLabel(request?.displayReason?.zh || request?.displayReason?.en || request?.reason),
    }
  }
  if (type === 'session.turn.error' || type === 'session.turn.ready') {
    return { kind: type === 'session.turn.error' ? 'error' : 'ready', name: sessionName() }
  }
  if (type === 'acp.interaction.open') {
    const params = source?.interaction?.params
    const first = params?.questions?.[0]
    return {
      kind: payload.kind,
      name: sessionName() || label(payload.title),
      question: displayLabel(first?.prompt || first?.question || first?.title),
      tool: displayLabel(params?.toolCall?.kind || params?.toolCall?.name),
    }
  }
  if (type === 'board.session.needs_attention' || type === 'board.session.ready' || type === 'board.task.completed') {
    const kind = type === 'board.session.ready' ? 'ready' : payload.attentionReason || payload.outcome
    return { kind, name: label(payload.title) || sessionName() }
  }
  if (type === 'paseo.run.attention') {
    return {
      kind: source?.kind, name: sessionName() || label(payload.triggerName),
      question: payload.kind === 'question' ? displayLabel(payload.title) : '',
      tool: displayLabel(payload.toolName), reason: displayLabel(payload.reason),
    }
  }
  if (type === 'herdr.attention') {
    const title = entityRef.identifier
    return { kind: payload.state === 'error' ? 'error' : payload.kind || payload.state, name: label(title) }
  }
  if (type === 'grok.act.approval_required') {
    return { kind: 'decision', name: label(payload.title || payload.target), tool: displayLabel(payload.op) }
  }
}

function buildOwnerTitle(envelope) {
  const ident = cleanStr(envelope.entityRef?.identifier || envelope.entityRef?.id)
  if (envelope.type === 'grok.act.approval_required') {
    return clipText(ident ? `[DSH] 待审批 · ${ident}` : '[DSH] 需要审批', 100)
  }
  if (envelope.type === 'router.webhook.health') {
    return '[DSH] Webhook 投递异常已暂停'
  }
  if (envelope.type === 'paseo.run.failed' || envelope.type === 'paseo.run.attention') {
    return clipText(ident ? `[DSH] Paseo 异常 · ${ident}` : '[DSH] Paseo 需要处理', 100)
  }
  if (envelope.type === 'herdr.attention') {
    return clipText(ident ? `[Herdr] 终端待处理 · ${ident}` : '[Herdr] 终端待处理', 100)
  }
  if (envelope.type === 'acp.interaction.open') {
    return clipText(ident ? `[ACP] 需要处理 · ${ident}` : '[ACP] 需要处理', 100)
  }
  return clipText(ident ? `[DSH] 需要处理 · ${ident}` : '[DSH] 需要处理', 100)
}

function alertKeyOf(envelope) {
  if (envelope.type.startsWith('session.attention.') || envelope.type.startsWith('acp.interaction.')) {
    const key = attentionCancelKeyOf(envelope)
    if (key) return key
  }
  return entityKeyOf(envelope.entityRef)
}

function attentionCancelKeyOf(envelope) {
  if (envelope.type === 'session.attention.open' || envelope.type === 'session.attention.close') {
    const key = cleanStr(envelope.payload?.key)
    const sid = cleanStr(envelope.entityRef?.sessionId)
    return key ? `session:${sid}:${key}` : (sid ? `session:${sid}` : '')
  }
  if (envelope.type === 'acp.interaction.open' || envelope.type === 'acp.interaction.close') {
    const id = cleanStr(envelope.payload?.interactionId || envelope.entityRef?.id)
    return id ? `acp:${id}` : ''
  }
  if (envelope.type === 'herdr.attention' || envelope.type === 'herdr.attention.clear') {
    const addr = cleanStr(envelope.payload?.address || envelope.entityRef?.id)
    return addr ? `herdr:${addr}` : ''
  }
  if (envelope.type === 'board.session.needs_attention' || envelope.type === 'board.task.completed') {
    const sid = cleanStr(envelope.entityRef?.sessionId || envelope.entityRef?.id)
    return sid ? `board:${sid}` : ''
  }
  return ''
}

function buildDeskEnvelopeFromRouterEnvelope(envelope, { delivery, ruleId, subject, body, refs } = {}) {
  const p = isRecord(envelope.payload) ? envelope.payload : {}
  const projectSlug = cleanStr(p.projectSlug) || null
  const trigger = cleanStr(p.trigger || p.triggerName) || null
  const runId = cleanStr(p.runId || envelope.entityRef?.id) || null
  const resolvedSubject = singleLine(
    subject
    || p.subject
    || p.title
    || (trigger ? `[${envelope.type}] ${trigger}` : envelope.type),
  ).slice(0, 140)
  const rawBody = typeof body === 'string' && body.trim()
    ? body.trim()
    : (typeof p.body === 'string' && p.body.trim() ? p.body.trim() : '')
  const bodyLines = [rawBody || envelope.summary]
  const metaParts = []
  if (projectSlug) metaParts.push(`projectSlug: ${projectSlug}`)
  if (trigger) metaParts.push(`trigger: ${trigger}`)
  if (runId) metaParts.push(`runId: ${runId}`)
  if (cleanStr(p.status)) metaParts.push(`status: ${cleanStr(p.status)}`)
  if (cleanStr(p.cwd)) metaParts.push(`cwd: ${cleanStr(p.cwd)}`)
  if (cleanStr(p.error || p.lastError)) metaParts.push(`error: ${cleanStr(p.error || p.lastError)}`)
  if (p.unconfirmedOutputs === true || (Array.isArray(p.unconfirmedOutputs) && p.unconfirmedOutputs.length > 0)) {
    metaParts.push(`unconfirmedOutputs: ${Array.isArray(p.unconfirmedOutputs) ? p.unconfirmedOutputs.join('; ') : 'true'}`)
  }
  if (ruleId) metaParts.push(`ruleId: ${ruleId}`)
  if (!rawBody && metaParts.length > 0) {
    bodyLines.push('', ...metaParts.map(line => `- ${line}`))
  }
  const resolvedRefs = isRecord(refs) ? refs : (isRecord(p.refs) ? p.refs : null)
  return {
    id: envelope.eventId,
    kind: envelope.type.startsWith('paseo.') ? 'paseo_event' : 'router_event',
    source: envelope.source,
    eventType: envelope.type,
    subject: resolvedSubject,
    title: resolvedSubject,
    summary: envelope.summary,
    body: clipText(bodyLines.join('\n'), 3800),
    delivery,
    hop: envelope.hop,
    dedupeKey: envelope.dedupeKey,
    correlationId: envelope.correlationId,
    causationId: envelope.causationId,
    ruleId: ruleId || null,
    ...(projectSlug ? { projectSlug } : {}),
    ...(trigger ? { trigger } : {}),
    ...(runId ? { runId } : {}),
    ...(envelope.entityRef?.sessionId ? { sessionId: envelope.entityRef.sessionId } : {}),
    ...(envelope.entityRef?.taskId ? { taskId: envelope.entityRef.taskId } : {}),
    ...(envelope.entityRef?.identifier ? { identifier: envelope.entityRef.identifier } : {}),
    ...(envelope.entityRef?.projectId ? { projectId: envelope.entityRef.projectId } : {}),
    ...(resolvedRefs ? { refs: resolvedRefs } : {}),
    ts: envelope.ts,
  }
}

function validateDeskRouteInput(raw) {
  if (raw === undefined || raw === null) return null
  if (!isRecord(raw)) return 'deskRoute must be an object'
  if (raw.enabled === false) return null
  if (raw.deskId !== undefined && raw.deskId !== null && cleanStr(raw.deskId) !== '' && !DESK_ID_RE.test(cleanStr(raw.deskId))) {
    return 'deskRoute.deskId must match ^[a-z0-9][a-z0-9_-]{0,47}$'
  }
  if (raw.delivery !== undefined && raw.delivery !== 'inbox' && raw.delivery !== 'wake_once') {
    return 'deskRoute.delivery must be inbox or wake_once'
  }
  if (raw.maxDispatchesPerTurn !== undefined) {
    const v = raw.maxDispatchesPerTurn
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > MAX_DISPATCHES_PER_TURN) {
      return `deskRoute.maxDispatchesPerTurn must be an integer between 1 and ${MAX_DISPATCHES_PER_TURN}`
    }
  }
  if (raw.allowedProjects !== undefined) {
    if (!Array.isArray(raw.allowedProjects)) return 'deskRoute.allowedProjects must be an array'
    if (raw.allowedProjects.some(item => cleanStr(item) === '*')) {
      return 'deskRoute.allowedProjects must list explicit project IDs/keys/slugs (wildcard "*" is not allowed)'
    }
  }
  return null
}

export async function apply(ctx, config = {}) {
  let closed = false
  const recentEvents = []
  const digestQueue = []
  const activeAlerts = new Map()
  const pendingBarkTimers = new Map()
  const pendingDeskDeliveries = new Set()
  const trackedRuns = new Map()
  const trackedHerdr = new Map()
  const ruleHitCounts = new Map()
  const deliveryByEventId = new Map()
  const unblockedCounter = { count: 0 }
  const broadcastTimers = new Map()

  const scheduleFsBroadcast = path => {
    if (closed || !path) return
    if (broadcastTimers.has(path)) return
    const timer = setTimeout(() => {
      broadcastTimers.delete(path)
      if (closed) return
      try { getDshFsBus().emitChange({ mount: ROUTER_MOUNT_ID, path }) } catch {}
    }, 50)
    timer.unref?.()
    broadcastTimers.set(path, timer)
  }

  let storeRef = null
  const loopGuard = createLoopGuard({
    getPolicy: () => storeRef?.getRules()?.policy ?? null,
  })

  const store = createRouterStore(ctx, {
    rootDir: cleanStr(config.rootDir) || undefined,
    onStateChange(nextState) {
      loopGuard.hydrateModeState(nextState)
      scheduleFsBroadcast('state')
    },
    onRulesChange() {
      scheduleFsBroadcast('state')
    },
  })
  storeRef = store
  const initial = await store.init()
  loopGuard.hydrateModeState(initial.state)

  if (config.enabled === false && store.getRules().enabled !== false) {
    await store.saveRules({ ...store.getRules(), enabled: false })
  }

  const noticeManager = createNoticeManager({
    rootDir: store.rootDir,
    onChange() {
      scheduleFsBroadcast('notices')
    },
  })
  await noticeManager.init()

  const cancelPendingBark = key => {
    if (!key) return false
    const pending = pendingBarkTimers.get(key)
    if (!pending) return false
    clearTimeout(pending.timer)
    pending.record.barkStatus = 'cancelled'
    if (pending.notice) {
      noticeManager.setBarkState(pending.notice, { barkStatus: 'cancelled', barkEtaAt: null })
    }
    pendingBarkTimers.delete(key)
    return true
  }

  const cancelPendingBarkByEventOrNotice = needle => {
    if (!needle) return false
    let cancelled = false
    for (const [key, entry] of Array.from(pendingBarkTimers.entries())) {
      if (key === needle || entry.record?.eventId === needle || entry.notice?.id === needle || entry.notice?.noticeKey === needle) {
        if (cancelPendingBark(key)) cancelled = true
      }
    }
    return cancelled
  }

  const cancelPendingBarkForSession = sid => {
    if (!sid) return
    for (const [key, { record, notice }] of Array.from(pendingBarkTimers.entries())) {
      if (record.entityRef?.sessionId === sid || notice?.entityRef?.sessionId === sid) cancelPendingBark(key)
    }
  }

  ctx.on('bark-notify/owner-result', result => {
    if (closed || !result?.eventId || !['accepted', 'failed', 'skipped'].includes(result.status)) return
    const record = recentEvents.findLast(ev => ev.eventId === result.eventId)
      ?? Array.from(activeAlerts.values()).find(ev => ev.eventId === result.eventId)
    if (record?.barkStatus === 'handed') {
      record.barkStatus = result.status
      record.barkNotified = result.status === 'accepted'
    }
    noticeManager.setBarkState(result.eventId, {
      barkStatus: result.status,
      barkMirrored: result.status === 'accepted',
      barkEtaAt: null,
    })
  })

  const emitBarkOwner = (envelope, notice, source) => {
    if (closed) return
    const policy = store.getRules().policy
    if (notice?.deliveryPolicy === 'dsh_only') {
      envelope.barkStatus = 'skipped'
      noticeManager.setBarkState(notice, { barkStatus: 'skipped', barkEtaAt: null })
      return
    }
    const attention = barkAttention(ctx, envelope, source)
    const attentionKey = attentionCancelKeyOf(envelope)
    const payload = {
      eventId: envelope.eventId,
      dedupeKey: envelope.dedupeKey,
      ...(attentionKey ? { attentionKey } : {}),
      type: envelope.type,
      title: buildOwnerTitle(envelope),
      ...(attention ? { attention } : {}),
      display: envelope.display,
      content: envelope.summary,
      summary: envelope.summary,
      sessionId: envelope.entityRef?.sessionId ?? '',
      entityRef: envelope.entityRef,
      ...(policy.barkGroup ? { group: policy.barkGroup } : {}),
      ...(policy.barkSound ? { sound: policy.barkSound } : {}),
      delayMs: 0,
    }
    const cancelKey = attentionCancelKeyOf(envelope) || notice?.id || alertKeyOf(envelope)
    const isP0 = isP0CriticalEnvelope(envelope)
    const explicitDelayMs = isP0 ? 0 : (policy.barkDelayMs ?? 0)
    const strategy = normalizeNoticeBarkStrategy(policy.noticeBarkStrategy, 'dsh_first')
    const presence = noticeManager.getPresenceSummary()
    const dshFirstDelayMs = !isP0 && notice?.deliveryPolicy === 'dsh_then_bark' && strategy === 'dsh_first' && presence.hasVisibleOwner
      ? normalizeDshFirstDelaySec(policy.dshFirstBarkDelaySec, 20) * 1000
      : 0
    const delayMs = isP0 || notice?.deliveryPolicy === 'both'
      ? explicitDelayMs
      : Math.max(explicitDelayMs, dshFirstDelayMs)
    const send = () => {
      envelope.barkStatus = 'handed'
      if (notice) noticeManager.setBarkState(notice, { barkStatus: 'handed', barkEtaAt: null })
      try {
        ctx.emit('event-router/notify-owner', payload)
      } catch {
        envelope.barkStatus = 'failed'
        if (notice) noticeManager.setBarkState(notice, { barkStatus: 'failed', barkEtaAt: null })
      }
    }
    if (delayMs > 0 && cancelKey) {
      cancelPendingBark(cancelKey)
      envelope.barkStatus = 'pending'
      const etaAt = Date.now() + delayMs
      if (notice) noticeManager.setBarkState(notice, { barkStatus: 'pending', barkEtaAt: etaAt })
      const timer = setTimeout(() => {
        if (pendingBarkTimers.get(cancelKey)?.record !== envelope) return
        pendingBarkTimers.delete(cancelKey)
        const alertStillActive = activeAlerts.get(alertKeyOf(envelope)) === envelope
        const noticeStillActive = !notice || notice.state === 'active'
        if (closed || !alertStillActive || !noticeStillActive) {
          envelope.barkStatus = 'cancelled'
          if (notice) noticeManager.setBarkState(notice, { barkStatus: 'cancelled', barkEtaAt: null })
          return
        }
        send()
      }, delayMs)
      timer.unref?.()
      pendingBarkTimers.set(cancelKey, { timer, record: envelope, notice })
    } else send()
  }

  const removeAlert = key => {
    const record = activeAlerts.get(key)
    if (!record) return
    const cancelKey = attentionCancelKeyOf(record)
    if (pendingBarkTimers.get(cancelKey)?.record === record) cancelPendingBark(cancelKey)
    cancelPendingBarkByEventOrNotice(record.eventId)
    activeAlerts.delete(key)
  }

  const webhook = createWebhookDispatcher(ctx, {
    fetch: config.fetch,
    retryDelaysMs: config.retryDelaysMs,
    timeoutMs: config.timeoutMs,
    getPolicy: () => store.getRules().policy,
    updatePolicy: store.updatePolicy,
    getPaused: () => store.getState().webhookPaused === true,
    onPause(reason) {
      void store.saveState({
        ...store.getState(),
        webhookPaused: true,
        webhookPausedReason: singleLine(reason),
      }).catch(() => {})
    },
    onHealthAlert({ consecutiveFailures, lastError }) {
      const env = createEnvelope({
        type: 'router.webhook.health',
        source: 'event-router',
        attention: 'wake_owner',
        discriminator: `paused:${consecutiveFailures}`,
        summary: `Outbound webhook auto-paused after ${consecutiveFailures} failures: ${lastError}`,
        payload: { consecutiveFailures, lastError },
      })
      ingestEnvelope(env)
    },
    onDeliveryResult(entry) {
      if (entry.test) return
      const evId = cleanStr(entry?.eventId)
      if (!evId) return
      setBounded(deliveryByEventId, evId, {
        status: cleanStr(entry.status) || 'unknown',
        httpStatus: typeof entry.httpStatus === 'number' ? entry.httpStatus : null,
        attempt: typeof entry.attempt === 'number' ? entry.attempt : 1,
        latencyMs: typeof entry.latencyMs === 'number' ? entry.latencyMs : 0,
        targetHost: cleanStr(entry.targetHost) || '',
        error: cleanStr(entry.error) || '',
        ts: cleanStr(entry.ts) || new Date().toISOString(),
      }, MAX_RECENT_EVENTS)
    },
  })

  const runAutoExec = envelope => {
    const cancelKey = attentionCancelKeyOf(envelope)
    if (cancelKey) cancelPendingBark(cancelKey)
    if (
      envelope.type === 'session.attention.close'
      || envelope.type === 'acp.interaction.close'
      || envelope.type === 'herdr.attention.clear'
    ) {
      const aKey = alertKeyOf(envelope)
      removeAlert(aKey)
      noticeManager.resolveByKey(aKey)
      if (cancelKey && cancelKey !== aKey) noticeManager.resolveByKey(cancelKey)
      noticeManager.resolveDirectBarkForEnvelope(envelope)
      if (envelope.type === 'herdr.attention.clear' && envelope.entityRef?.id) {
        trackedHerdr.delete(envelope.entityRef.id)
      }
      return
    }
    if (envelope.type === 'board.task.unblocked') {
      unblockedCounter.count += 1
      if (envelope.entityRef?.id) {
        removeAlert(`task:${envelope.entityRef.id}`)
        noticeManager.resolveByKey(`task:${envelope.entityRef.id}`)
      }
    }
  }

  const deliverToDesk = async ({
    record,
    ruleResult,
    guarded,
    requestedDeskId = null,
    requestedDelivery = null,
    subject = '',
    body = '',
    refs = null,
    forceDeliver = false,
  }) => {
    const rulesDoc = store.getRules()
    const policy = rulesDoc.policy
    const deskRoute = ruleResult?.deskRoute ?? null
    if (!deskRoute && !forceDeliver) {
      return { attempted: false, queued: false, deskId: null, delivery: null, grantIssued: false, grantMode: 'L3', reason: 'no_desk_route' }
    }
    const mode = loopGuard.getModeState().mode
    const rawMaxHop = policy?.maxHop
    const maxHop = typeof rawMaxHop === 'number' && Number.isInteger(rawMaxHop) && rawMaxHop >= 1 ? rawMaxHop : MAX_HOP
    const defaultDesk = cleanStr(policy?.defaultPaseoDeskId) || 'default'
    const cleanRequested = cleanStr(requestedDeskId)
    const targetDeskId = deskRoute
      ? (cleanStr(deskRoute.deskId) || defaultDesk)
      : (cleanRequested && DESK_ID_RE.test(cleanRequested) ? cleanRequested : defaultDesk)

    if (mode === 'freeze') {
      const blocked = { attempted: false, queued: false, deskId: targetDeskId, delivery: null, grantIssued: false, grantMode: 'L3', reason: 'mode_freeze' }
      if (record) record.deskRoute = blocked
      return blocked
    }
    if (ruleResult?.snoozedBy) {
      const blocked = { attempted: false, queued: false, deskId: targetDeskId, delivery: null, grantIssued: false, grantMode: 'L3', reason: 'snoozed' }
      if (record) record.deskRoute = blocked
      return blocked
    }
    if (guarded?.reason === 'deduplicated' || guarded?.reason === 'grok_intermediate_suppressed') {
      const blocked = { attempted: false, queued: false, deskId: targetDeskId, delivery: null, grantIssued: false, grantMode: 'L3', reason: guarded.reason }
      if (record) record.deskRoute = blocked
      return blocked
    }

    const finalEnv = guarded.envelope
    let { effectiveDelivery, downgradeReason, canMintL2 } = resolveDeskDelivery({
      policy, mode, ruleResult, requestedDelivery,
      hop: finalEnv.hop, maxHop, hopLimitReached: guarded.hopLimitReached,
    })

    if (
      policy?.triageModel
      && isTriageEligibleEnvelope(finalEnv)
      && (effectiveDelivery === 'wake_once' || canMintL2)
    ) {
      const triage = await triageRouterEnvelope(ctx, {
        modelSelection: policy.triageModel,
        envelope: finalEnv,
        ruleResult,
      }).catch(() => null)
      if (triage?.ok) {
        if (record) {
          record.triage = {
            classification: triage.classification,
            confidence: triage.confidence,
            ...(triage.summary ? { summary: triage.summary } : {}),
            model: triage.model,
            latencyMs: triage.latencyMs,
          }
        }
        if ((triage.classification === 'noise' || triage.classification === 'routine_info') && triage.confidence === 'high') {
          effectiveDelivery = 'inbox'
          canMintL2 = false
          downgradeReason = `triage_model_${triage.classification}`
          if (record?.eventId) cancelPendingBarkByEventOrNotice(record.eventId)
          if (record?.noticeId) cancelPendingBarkByEventOrNotice(record.noticeId)
        }
      }
    }

    const { chiefOfStaff } = resolveBridges(ctx)
    if (typeof chiefOfStaff?.enqueueEvent !== 'function') {
      const unavailable = {
        attempted: false,
        queued: false,
        deskId: targetDeskId,
        requestedDeskId: targetDeskId,
        delivery: effectiveDelivery,
        grantIssued: false,
        grantMode: 'L3',
        ...(downgradeReason ? { downgradeReason } : {}),
        reason: 'chief_of_staff_unavailable',
      }
      if (record) record.deskRoute = unavailable
      return unavailable
    }

    const minted = canMintL2
      ? loopGuard.mintDispatchGrant({
          deskId: targetDeskId,
          allowedProjects: deskRoute.allowedProjects,
          maxDispatchesPerTurn: deskRoute.maxDispatchesPerTurn,
          requireWorktree: deskRoute.requireWorktree,
          source: finalEnv.source,
          eventId: finalEnv.eventId,
          ruleId: ruleResult.matchedRuleId,
        })
      : null

    const deskEnvelope = buildDeskEnvelopeFromRouterEnvelope(finalEnv, {
      delivery: effectiveDelivery,
      ruleId: ruleResult?.matchedRuleId ?? null,
      subject,
      body,
      refs,
    })

    const initialMeta = {
      attempted: true,
      queued: true,
      deskId: targetDeskId,
      requestedDeskId: targetDeskId,
      fallbackApplied: false,
      delivery: effectiveDelivery,
      effectiveDelivery,
      grantIssued: Boolean(minted),
      grantMode: minted ? 'L2' : 'L3',
      ...(downgradeReason ? { downgradeReason } : {}),
      matchedRuleId: ruleResult?.matchedRuleId ?? null,
    }
    if (record) record.deskRoute = initialMeta

    try {
      const res = minted
        ? await chiefOfStaff.enqueueEvent(targetDeskId, deskEnvelope, { routerGrantToken: minted.token })
        : await chiefOfStaff.enqueueEvent(targetDeskId, deskEnvelope)
      const settled = {
        ...initialMeta,
        deskId: cleanStr(res?.deskId) || targetDeskId,
        effectiveDelivery: cleanStr(res?.effectiveDelivery) || effectiveDelivery,
        entryId: cleanStr(res?.id) || null,
        deduplicated: res?.deduplicated === true,
        ...(cleanStr(res?.downgradeReason) ? { downgradeReason: cleanStr(res.downgradeReason) } : {}),
      }
      if (record) record.deskRoute = settled
      return { ...settled, result: res }
    } catch (error) {
      if (minted) loopGuard.revokeDispatchGrant(minted.token)
      if (error?.code === 'desk_not_found' && targetDeskId !== 'default') {
        try {
          const fallbackEnv = { ...deskEnvelope, fallbackFromDeskId: targetDeskId }
          const res = await chiefOfStaff.enqueueEvent('default', fallbackEnv)
          const settled = {
            attempted: true,
            queued: true,
            deskId: cleanStr(res?.deskId) || 'default',
            requestedDeskId: targetDeskId,
            fallbackApplied: true,
            delivery: effectiveDelivery,
            effectiveDelivery: cleanStr(res?.effectiveDelivery) || effectiveDelivery,
            grantIssued: false,
            grantMode: 'L3',
            downgradeReason: downgradeReason || 'fallback_default_l3',
            entryId: cleanStr(res?.id) || null,
            deduplicated: res?.deduplicated === true,
            matchedRuleId: ruleResult?.matchedRuleId ?? null,
          }
          if (record) record.deskRoute = settled
          return { ...settled, result: res }
        } catch (fallbackError) {
          const failed = {
            attempted: true,
            queued: false,
            deskId: 'default',
            requestedDeskId: targetDeskId,
            fallbackApplied: true,
            delivery: effectiveDelivery,
            grantIssued: false,
            grantMode: 'L3',
            error: cleanStr(fallbackError?.code) || 'enqueue_failed',
            message: fallbackError?.message || 'enqueueEvent fallback failed',
          }
          if (record) record.deskRoute = failed
          return failed
        }
      }
      const failed = {
        attempted: true,
        queued: false,
        deskId: targetDeskId,
        requestedDeskId: targetDeskId,
        fallbackApplied: false,
        delivery: effectiveDelivery,
        grantIssued: false,
        grantMode: 'L3',
        error: cleanStr(error?.code) || 'enqueue_failed',
        message: error?.message || 'enqueueEvent failed',
      }
      if (record) record.deskRoute = failed
      return failed
    }
  }

  function ingestEnvelopeWithMeta(rawEnvelope, options = {}) {
    if (closed) return null
    const now = Date.now()
    const rulesDoc = store.getRules()
    const stateDoc = store.getState(now)
    const ruleResult = evaluateRules(rawEnvelope, rulesDoc, stateDoc, now, { snoozesPruned: true })
    const guarded = loopGuard.evaluate(rawEnvelope, ruleResult.attention)
    const finalEnv = guarded.envelope

    if (ruleResult.matchedRuleId) {
      ruleHitCounts.set(ruleResult.matchedRuleId, (ruleHitCounts.get(ruleResult.matchedRuleId) ?? 0) + 1)
    }

    const record = {
      ...finalEnv,
      matchedRuleId: ruleResult.matchedRuleId,
      snoozedBy: ruleResult.snoozedBy,
      quietHoursApplied: ruleResult.quietHoursApplied === true,
      guardReason: guarded.reason,
      suppressed: guarded.suppressed,
      barkNotified: false,
      webhookQueued: false,
      deskRoute: null,
    }

    if (finalEnv.type === 'board.task.completed') {
      const ek = entityKeyOf(finalEnv.entityRef)
      removeAlert(ek)
      noticeManager.resolveByKey(ek)
      const ck = attentionCancelKeyOf(finalEnv)
      if (ck) cancelPendingBark(ck)
    }

    if (guarded.allowAutoExec || ['session.attention.close', 'acp.interaction.close', 'herdr.attention.clear'].includes(finalEnv.type)) {
      runAutoExec(finalEnv)
    }

    let notice = null
    const suppressedByFocus = guarded.reason !== 'deduplicated'
      && noticeManager.shouldSuppressForFocusedSession(finalEnv)

    if (guarded.reason === 'deduplicated') {
      notice = noticeManager.mergeDeduplicated(rawEnvelope)
      if (notice) {
        record.noticeId = notice.id
        record.noticeDelivery = notice.deliveryPolicy
      }
    } else if (!suppressedByFocus && guarded.reason !== 'grok_intermediate_suppressed' && guarded.reason !== 'rule_silent') {
      notice = noticeManager.upsertFromEnvelope(finalEnv, {
        ruleResult,
        policy: rulesDoc.policy,
        mode: loopGuard.getModeState().mode,
        fallbackKey: alertKeyOf(finalEnv),
      })
      if (notice) {
        record.noticeId = notice.id
        record.noticeDelivery = notice.deliveryPolicy
      }
    } else if (suppressedByFocus) {
      record.suppressedByFocus = true
    }

    if (finalEnv.attention === 'digest') {
      pushBounded(digestQueue, record, MAX_DIGEST_ENTRIES)
    } else if (finalEnv.attention === 'wake_owner' && !suppressedByFocus) {
      const key = alertKeyOf(finalEnv)
      removeAlert(key)
      setBounded(activeAlerts, key, record, MAX_ACTIVE_ALERTS)
    }

    pushBounded(recentEvents, record, MAX_RECENT_EVENTS)
    scheduleFsBroadcast('events')
    if (guarded.deliverBark && !suppressedByFocus) {
      emitBarkOwner(record, notice, options.barkSource)
    } else if (suppressedByFocus) {
      record.barkStatus = 'skipped'
    }

    if (guarded.deliverWebhook) {
      const q = webhook.enqueue(finalEnv)
      record.webhookQueued = q.queued === true
    }

    if (options.skipDeskRoute !== true && ruleResult.deskRoute) {
      const task = Promise.resolve(deliverToDesk({ record, ruleResult, guarded })).catch(() => {})
      pendingDeskDeliveries.add(task)
      void task.finally(() => pendingDeskDeliveries.delete(task))
    }

    return { record, ruleResult, guarded }
  }

  function ingestEnvelope(rawEnvelope, options = {}) {
    return ingestEnvelopeWithMeta(rawEnvelope, options)?.record ?? null
  }

  const setMode = async (nextMode, { actor = 'owner', reason = '' } = {}) => {
    const res = loopGuard.setMode(nextMode, { actor, reason })
    if (!res.ok) return res
    const curState = store.getState()
    await store.saveState({
      ...curState,
      mode: res.mode,
      modeUpdatedAt: res.state.updatedAt,
      modeUpdatedBy: res.state.updatedBy,
      modeReason: res.state.reason,
    })
    if (res.changed) {
      ingestEnvelope(createEnvelope({
        type: 'router.mode.changed',
        source: 'event-router',
        attention: res.mode === 'freeze' ? 'wake_owner' : 'digest',
        discriminator: `${res.prevMode}->${res.mode}`,
        summary: `Router mode changed: ${res.prevMode} -> ${res.mode} (by ${res.state.updatedBy})${res.state.reason ? `: ${res.state.reason}` : ''}`,
        payload: {
          prevMode: res.prevMode,
          mode: res.mode,
          actor: res.state.updatedBy,
          reason: res.state.reason,
        },
      }))
    }
    return res
  }

  const ackAlert = target => {
    const key = cleanStr(target)
    if (!key) return 0
    let removed = 0
    for (const [k, item] of Array.from(activeAlerts.entries())) {
      if (
        k === key
        || item.eventId === key
        || item.noticeId === key
        || item.entityRef?.id === key
        || item.entityRef?.identifier === key
        || item.entityRef?.sessionId === key
      ) {
        removeAlert(k)
        removed += 1
      }
    }
    const ackedNotices = noticeManager.ackTarget(key)
    for (const item of ackedNotices) {
      cancelPendingBarkByEventOrNotice(item.id)
      cancelPendingBarkByEventOrNotice(item.eventId)
    }
    return removed || ackedNotices.length
  }

  const lifecycle = attachSessionLifecycleBus(ctx)

  const routerHandle = {
    store,
    loopGuard,
    webhook,
    lifecycleBus: lifecycle.bus,
    ingestEnvelope,
    ingestEnvelopeWithMeta,
    deliverToDesk,
    setMode,
    ackAlert,
    getActiveAlerts(deskId = null) {
      const list = [...activeAlerts.values()].toReversed()
      return deskId ? list.filter(item => item.ownerDeskId === deskId) : list
    },
    getDigestEntries({ deskId = null, sinceTs = 0, limit = 20 } = {}) {
      return digestQueue
        .filter(item => (!deskId || item.ownerDeskId === deskId) && item.ts >= sinceTs)
        .slice(-limit)
        .toReversed()
    },
    getRecentEvents({ ref = '', limit = 20 } = {}) {
      const needle = cleanStr(ref)
      const list = needle
        ? recentEvents.filter(ev => {
            const e = ev.entityRef ?? {}
            return e.id === needle
              || e.identifier === needle
              || e.sessionId === needle
              || e.taskId === needle
              || ev.eventId === needle
              || ev.correlationId === needle
          })
        : recentEvents
      return list.slice(-limit).toReversed()
    },
    getTrackedRun(ref) {
      const needle = cleanStr(ref)
      return trackedRuns.get(needle) ?? null
    },
    getTrackedHerdr(ref) {
      const needle = cleanStr(ref)
      return trackedHerdr.get(needle) ?? null
    },
  }

  const facade = createFacade(ctx, routerHandle)
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], toolCtx => {
      facade.registerTools(toolCtx)
    })
  } else if (ctx.get?.('tools')) {
    facade.registerTools({ tools: ctx.get('tools'), effect: ctx.effect?.bind(ctx) ?? (() => {}) })
  }

  ctx.on('task-board/session-state-changed', payload => {
    if (!isRecord(payload)) return
    ingestEnvelope(normalizeTaskBoardStateChanged(payload))
  })
  ctx.on('task-board/task-completed', payload => {
    if (!isRecord(payload)) return
    ingestEnvelope(normalizeTaskBoardCompleted(payload))
  })
  ctx.on('task-board/task-unblocked', payload => {
    if (!isRecord(payload)) return
    ingestEnvelope(normalizeTaskBoardUnblocked(payload))
  })
  ctx.on('task-board/routine-due', payload => {
    if (!isRecord(payload)) return
    ingestEnvelope(normalizeTaskBoardRoutineDue(payload))
  })

  ctx.on('paseo-hub/run-settled', payload => {
    if (!isRecord(payload)) return
    const runId = cleanStr(payload.runId || payload.sessionId)
    if (runId) setBounded(trackedRuns, runId, payload, MAX_TRACKED_EXTERNAL)
    ingestEnvelope(normalizePaseoRunSettled(payload))
  })
  ctx.on('paseo-hub/run-attention', payload => {
    if (!isRecord(payload)) return
    const runId = cleanStr(payload.runId || payload.sessionId)
    if (runId) setBounded(trackedRuns, runId, payload, MAX_TRACKED_EXTERNAL)
    ingestEnvelope(normalizePaseoRunAttention(payload), { barkSource: payload })
  })

  ctx.on('artifacts/submitted', payload => {
    if (facade.submittingProposal()) return
    const event = normalizeArtifactSubmitted(payload)
    if (event) ingestEnvelope(event)
  })

  ctx.on('acp-workbench/interaction-open', payload => {
    if (!isRecord(payload)) return
    ingestEnvelope(normalizeAcpInteraction('open', payload), { barkSource: payload })
  })
  ctx.on('acp-workbench/interaction-close', payload => {
    if (!isRecord(payload)) return
    ingestEnvelope(normalizeAcpInteraction('close', payload))
  })

  ctx.on('herdr/attention', payload => {
    if (!isRecord(payload)) return
    const addr = cleanStr(payload.address || payload.id)
    if (addr) setBounded(trackedHerdr, addr, payload, MAX_TRACKED_EXTERNAL)
    ingestEnvelope(normalizeHerdrEvent('attention', payload))
  })
  ctx.on('herdr/attention-clear', payload => {
    if (!isRecord(payload)) return
    const addr = cleanStr(payload.address || payload.id)
    if (addr) trackedHerdr.delete(addr)
    ingestEnvelope(normalizeHerdrEvent('clear', payload))
  })

  ctx.on('chief-of-staff/desk-mail', payload => {
    if (!isRecord(payload)) return
    ingestEnvelope(normalizeCosDeskMail(payload))
  })

  lifecycle.on('attention/open', payload => {
    ingestEnvelope(normalizeSessionLifecycleEvent('attention/open', payload), { barkSource: payload })
  })
  lifecycle.on('attention/close', payload => {
    ingestEnvelope(normalizeSessionLifecycleEvent('attention/close', payload))
  })
  lifecycle.on('turn/error', payload => {
    ingestEnvelope(normalizeSessionLifecycleEvent('turn/error', payload), { barkSource: payload })
  })
  lifecycle.on('turn/ready', payload => {
    ingestEnvelope(normalizeSessionLifecycleEvent('turn/ready', payload), { barkSource: payload })
  })
  lifecycle.on('turn/start', payload => {
    ingestEnvelope(normalizeSessionLifecycleEvent('turn/start', payload))
  })
  lifecycle.on('agent/disposed', ({ sessionId, reapingToCold }) => {
    if (reapingToCold) return
    cancelPendingBarkForSession(sessionId)
    const resolved = noticeManager.resolveBySession(sessionId)
    for (const item of resolved) removeAlert(item.noticeKey)
  })
  lifecycle.on('session/archived', ({ sessionIds }) => {
    for (const sid of sessionIds ?? []) {
      cancelPendingBarkForSession(sid)
      const resolved = noticeManager.resolveBySession(sid)
      for (const item of resolved) removeAlert(item.noticeKey)
    }
  })

  ctx.on('event-router/notice', payload => {
    if (closed || !isRecord(payload)) return
    ingestEnvelope(normalizeOwnerNotice(payload))
  })
  ctx.on('bark-notify/direct-sent', payload => {
    if (closed || !isRecord(payload)) return
    noticeManager.upsertDirectBarkMirror(payload)
  })

  const enrichEventRecord = record => {
    if (!record) return null
    const rule = record.matchedRuleId
      ? store.getRules().rules.find(r => r.id === record.matchedRuleId)
      : null
    return {
      ...record,
      matchedRuleTitle: rule?.title ?? null,
      delivery: deliveryByEventId.get(record.eventId) ?? null,
    }
  }

  const buildPublicState = async () => {
    const rules = store.getRules()
    const st = store.getState()
    const modeState = loopGuard.getModeState()
    const webhookStatus = await webhook.getStatus()
    const bridges = resolveBridges(ctx)
    const now = Date.now()
    let desks = [{ id: 'default', name: 'default', isDefault: true, paused: false }]
    if (typeof bridges.chiefOfStaff?.listDesks === 'function') {
      try {
        const listed = await bridges.chiefOfStaff.listDesks()
        if (Array.isArray(listed) && listed.length > 0) {
          desks = listed
            .filter(d => d && typeof d.id === 'string' && d.id.trim())
            .map(d => ({
              id: d.id.trim(),
              name: cleanStr(d.name) || d.id.trim(),
              isDefault: d.isDefault === true || d.id.trim() === 'default',
              paused: d.paused === true,
            }))
        }
      } catch {}
    }
    const enrichedRules = rules.rules.map(rule => ({
      ...rule,
      hitCount: ruleHitCounts.get(rule.id) ?? 0,
    }))
    const activeSnoozes = st.snoozes.map(item => ({
      ...item,
      remainingMs: Math.max(0, Date.parse(item.expiresAt) - now),
    }))
    return {
      enabled: rules.enabled !== false,
      mode: modeState.mode,
      modeUpdatedAt: modeState.updatedAt,
      modeUpdatedBy: modeState.updatedBy,
      modeReason: modeState.reason,
      policy: {
        allowGrokDispatchL2: rules.policy.allowGrokDispatchL2 === true,
        allowPaseoCosDispatchL2: rules.policy.allowPaseoCosDispatchL2 === true,
        defaultPaseoDeskId: rules.policy.defaultPaseoDeskId || 'default',
        triageModel: rules.policy.triageModel ?? null,
        allowedDispatchProjects: rules.policy.allowedDispatchProjects,
        allowedCreateProjects: rules.policy.allowedCreateProjects,
        allowedDispatchProjectsCount: rules.policy.allowedDispatchProjects.length,
        allowedCreateProjectsCount: rules.policy.allowedCreateProjects.length,
        maxSnoozeHours: rules.policy.maxSnoozeHours,
        dedupeWindowSec: rules.policy.dedupeWindowSec,
        maxHop: rules.policy.maxHop,
        quietHours: rules.policy.quietHours,
        barkDelayMs: rules.policy.barkDelayMs,
        barkGroup: rules.policy.barkGroup,
        barkSound: rules.policy.barkSound,
        noticeBarkStrategy: rules.policy.noticeBarkStrategy,
        dshFirstBarkDelaySec: rules.policy.dshFirstBarkDelaySec,
      },
      desks,
      availableModels: await (async () => {
        const mc = ctx.get?.('modelController')
        if (typeof mc?.catalog !== 'function') return []
        const cat = await mc.catalog().catch(() => null)
        return listNonAcpCatalogModels(cat)
      })(),
      webhook: {
        ...webhookStatus,
        pausedReason: st.webhookPausedReason || '',
      },
      rules: enrichedRules,
      snoozes: activeSnoozes,
      counts: {
        rules: rules.rules.length,
        snoozes: activeSnoozes.length,
        activeAlerts: Math.max(activeAlerts.size, noticeManager.listActive().length),
        activeNotices: noticeManager.listActive().length,
        digestQueue: digestQueue.length,
        recentEvents: recentEvents.length,
        unblockedAutoExec: unblockedCounter.count,
      },
      bridges: {
        chiefOfStaff: Boolean(bridges.chiefOfStaff),
        taskBoard: Boolean(bridges.taskBoard),
        artifacts: Boolean(bridges.artifacts),
      },
      fsPaths: {
        rules: store.rulesPath,
        state: store.statePath,
        schema: store.schemaPath,
      },
      recentAlerts: routerHandle.getActiveAlerts().slice(0, 10).map(enrichEventRecord),
      recentEvents: routerHandle.getRecentEvents({ limit: 15 }).map(enrichEventRecord),
    }
  }

  const eventRouterService = {
    version: 1,
    getState: buildPublicState,
    setMode,
    ingestEnvelope,
    consumeDispatchGrant: (token, opts) => loopGuard.consumeDispatchGrant(token, opts),
    flushDeskDeliveries: async () => {
      await Promise.allSettled(pendingDeskDeliveries)
    },
    pulse: facade.pulse,
    inspect: facade.inspect,
    act: facade.act,
    propose: facade.propose,
    testWebhook: async override => {
      const testEnv = createEnvelope({
        type: 'router.webhook.test',
        source: 'event-router',
        attention: 'digest',
        discriminator: 'test',
        summary: 'Event Router test webhook delivery from local DSH Host.',
        payload: { test: true, mode: loopGuard.getModeState().mode },
      })
      return webhook.sendTest(testEnv, override ?? {})
    },
    flushAudit: () => webhook.flushAudit(),
  }

  if (typeof ctx.provide === 'function') {
    ctx.provide('eventRouter', eventRouterService)
  }
  globalThis[EVENT_ROUTER_BRIDGE_KEY] = eventRouterService
  ctx.effect(() => () => {
    closed = true
    if (globalThis[EVENT_ROUTER_BRIDGE_KEY] === eventRouterService) {
      delete globalThis[EVENT_ROUTER_BRIDGE_KEY]
    }
    for (const { timer } of pendingBarkTimers.values()) clearTimeout(timer)
    pendingBarkTimers.clear()
    for (const timer of broadcastTimers.values()) clearTimeout(timer)
    broadcastTimers.clear()
    pendingDeskDeliveries.clear()
    noticeManager.dispose()
    loopGuard.dispose()
    lifecycle.dispose()
    webhook.dispose()
    store.dispose()
  }, 'event-router: lifetime')

  ctx.inject(['webServer'], webCtx => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: STATE_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        sendJson(res, 200, await buildPublicState())
      },
    }), `event-router: GET ${STATE_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: MODE_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        if (!isRecord(body)) return sendJson(res, 400, { message: 'expected a JSON object' })
        const nextMode = cleanStr(body.mode).toLowerCase()
        if (!isValidRouterMode(nextMode)) {
          return sendJson(res, 400, { message: 'mode must be normal, quiet, or freeze' })
        }
        const resMode = await setMode(nextMode, {
          actor: 'owner',
          reason: cleanStr(body.reason),
        })
        if (!resMode.ok) return sendJson(res, 400, { message: resMode.message })
        if (body.resumeWebhook === true && store.getState().webhookPaused) {
          await store.saveState({ ...store.getState(), webhookPaused: false, webhookPausedReason: '' })
          webhook.resume()
        }
        sendJson(res, 200, await buildPublicState())
      },
    }), `event-router: POST ${MODE_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: TEST_WEBHOOK_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = {}
        if (raw.trim() !== '') {
          try { body = JSON.parse(raw) } catch { return sendJson(res, 400, { message: 'invalid JSON body' }) }
        }
        if (!isRecord(body)) return sendJson(res, 400, { message: 'expected a JSON object' })
        try {
          const result = await eventRouterService.testWebhook(body)
          if (!result.ok) {
            return sendJson(res, 502, { ok: false, status: result.status, latencyMs: result.latencyMs, message: result.error })
          }
          sendJson(res, 200, { ok: true, status: result.status, latencyMs: result.latencyMs })
        } catch (error) {
          sendJson(res, 400, { ok: false, message: error?.message ?? 'webhook test failed' })
        }
      },
    }), `event-router: POST ${TEST_WEBHOOK_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: WEBHOOK_CONFIG_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        if (!isRecord(body)) return sendJson(res, 400, { message: 'expected a JSON object' })
        const policyPatch = {}
        if (body.enabled !== undefined) policyPatch.webhookEnabled = body.enabled === true
        if (body.url !== undefined || body.webhookUrl !== undefined) {
          try {
            policyPatch.webhookUrl = normalizeWebhookUrl(body.url ?? body.webhookUrl)
          } catch (error) {
            return sendJson(res, 400, { message: error?.message ?? 'invalid webhookUrl' })
          }
        }
        if (body.authMode !== undefined || body.webhookAuthMode !== undefined) {
          policyPatch.webhookAuthMode = normalizeWebhookAuthMode(body.authMode ?? body.webhookAuthMode)
        }
        if (body.authHeader !== undefined || body.webhookAuthHeader !== undefined) {
          policyPatch.webhookAuthHeader = singleLine(body.authHeader ?? body.webhookAuthHeader) || 'Authorization'
        }
        if (body.template !== undefined) {
          policyPatch.webhookTemplate = isRecord(body.template) ? body.template : null
        }
        try {
          await webhook.configure(body, policyPatch)
          if (body.resume === true && store.getState().webhookPaused) {
            await store.saveState({ ...store.getState(), webhookPaused: false, webhookPausedReason: '' })
            webhook.resume()
          }
          sendJson(res, 200, await buildPublicState())
        } catch (error) {
          sendJson(res, error?.code === 'INVALID_WEBHOOK' ? 400 : 500, { message: error?.message ?? 'failed to update webhook config' })
        }
      },
    }), `event-router: POST ${WEBHOOK_CONFIG_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: EVENTS_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        const url = new URL(req.url || EVENTS_PATH, 'http://localhost')
        const levelParam = cleanStr(url.searchParams.get('attention') || url.searchParams.get('level')).toLowerCase()
        const sourceParam = cleanStr(url.searchParams.get('source'))
        const refParam = cleanStr(url.searchParams.get('ref') || url.searchParams.get('q')).toLowerCase()
        const rawLimit = url.searchParams.get('limit')
        const parsedLimit = rawLimit !== null && rawLimit !== '' ? Number.parseInt(rawLimit, 10) : 60
        const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(MAX_RECENT_EVENTS, parsedLimit) : 60

        const countsByAttention = { silent: 0, auto_exec: 0, digest: 0, wake_owner: 0 }
        const sourceSet = new Set()
        for (const ev of recentEvents) {
          if (countsByAttention[ev.attention] !== undefined) countsByAttention[ev.attention] += 1
          if (ev.source) sourceSet.add(ev.source)
        }

        const filtered = recentEvents.filter(ev => {
          if (levelParam && levelParam !== 'all' && ev.attention !== levelParam) return false
          if (sourceParam && sourceParam !== 'all' && ev.source !== sourceParam) return false
          if (refParam) {
            const e = ev.entityRef ?? {}
            const hay = [
              ev.summary,
              ev.type,
              ev.source,
              ev.eventId,
              ev.correlationId,
              e.id,
              e.identifier,
              e.sessionId,
              e.taskId,
            ].filter(Boolean).join(' ').toLowerCase()
            if (!hay.includes(refParam)) return false
          }
          return true
        })

        sendJson(res, 200, {
          ok: true,
          total: recentEvents.length,
          filtered: filtered.length,
          items: filtered.slice(-limit).toReversed().map(enrichEventRecord),
          availableSources: [...sourceSet].toSorted(),
          countsByAttention,
        })
      },
    }), `event-router: GET ${EVENTS_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: WEBHOOK_LOGS_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        const url = new URL(req.url || WEBHOOK_LOGS_PATH, 'http://localhost')
        const rawLimit = url.searchParams.get('limit')
        const parsedLimit = rawLimit !== null && rawLimit !== '' ? Number.parseInt(rawLimit, 10) : 50
        const limit = Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(200, parsedLimit) : 50
        const status = cleanStr(url.searchParams.get('status') || 'all').toLowerCase()
        const data = await readWebhookLogs({ limit, status })
        sendJson(res, 200, { ok: true, ...data })
      },
    }), `event-router: GET ${WEBHOOK_LOGS_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: RULES_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        if (!isRecord(body)) return sendJson(res, 400, { message: 'expected a JSON object' })

        const action = cleanStr(body.action).toLowerCase()
        const curDoc = store.getRules()
        const rulesList = [...curDoc.rules]

        if (action === 'projects') {
          const { taskBoard } = resolveBridges(ctx)
          let state
          try {
            state = await taskBoard?.getState?.()
          } catch {
            return sendJson(res, 503, { message: 'Project list unavailable' })
          }
          const projects = (state?.projects ?? []).filter(p => cleanStr(p?.id)).map(p => ({
            id: cleanStr(p.id), key: cleanStr(p.key), name: cleanStr(p.name),
          }))
          return sendJson(res, 200, { ok: true, projects })
        }

        if (action === 'preview') {
          const drErr = validateDeskRouteInput(body.rule?.deskRoute)
          if (drErr) return sendJson(res, 400, { message: drErr })
          const rule = normalizeRule(body.rule)
          if (!rule?.deskRoute) return sendJson(res, 400, { message: 'deskRoute is required' })
          const mode = loopGuard.getModeState().mode
          if (!curDoc.enabled || !rule.enabled) return sendJson(res, 200, { reason: 'disabled' })
          if (mode === 'freeze') return sendJson(res, 200, { reason: 'freeze' })
          if (typeof resolveBridges(ctx).chiefOfStaff?.enqueueEvent !== 'function') {
            return sendJson(res, 200, { reason: 'unavailable' })
          }
          const ruleResult = evaluateRules({ type: cleanStr(body.exampleType) }, {
            ...curDoc, rules: [{ ...rule, match: {} }],
          }, null)
          const preview = resolveDeskDelivery({
            policy: curDoc.policy, mode, ruleResult, hop: 0, maxHop: curDoc.policy.maxHop,
          })
          return sendJson(res, 200, { ...preview, dispatchEnabled: curDoc.policy.allowPaseoCosDispatchL2 === true })
        }

        if (action === 'create') {
          const inputRule = isRecord(body.rule) ? body.rule : body
          if (!ATTENTION_LEVELS.includes(inputRule.attention)) {
            return sendJson(res, 400, { message: `attention must be one of ${ATTENTION_LEVELS.join(', ')}` })
          }
          const drErr = validateDeskRouteInput(inputRule.deskRoute)
          if (drErr) return sendJson(res, 400, { message: drErr })
          if (rulesList.length >= MAX_RULES) {
            return sendJson(res, 400, { message: `rule limit (${MAX_RULES}) reached` })
          }
          const normalized = normalizeRule({
            ...inputRule,
            id: cleanStr(inputRule.id) || `user_rule_${Date.now().toString(36)}`,
          }, rulesList.length)
          if (!normalized) return sendJson(res, 400, { message: 'invalid rule definition' })
          if (rulesList.some(r => r.id === normalized.id)) {
            return sendJson(res, 409, { message: `rule "${normalized.id}" already exists` })
          }
          const nextRules = body.position === 'bottom' ? [...rulesList, normalized] : [normalized, ...rulesList]
          await store.saveRules({ ...curDoc, rules: nextRules })
          return sendJson(res, 200, { ok: true, rule: normalized, state: await buildPublicState() })
        }

        if (action === 'update') {
          const inputRule = isRecord(body.rule) ? body.rule : body
          const targetId = cleanStr(body.id || inputRule.id)
          if (!targetId) return sendJson(res, 400, { message: 'rule id is required' })
          const idx = rulesList.findIndex(r => r.id === targetId)
          if (idx === -1) return sendJson(res, 404, { message: `rule "${targetId}" not found` })
          const prev = rulesList[idx]
          const nextAttention = inputRule.attention !== undefined ? inputRule.attention : prev.attention
          if (!ATTENTION_LEVELS.includes(nextAttention)) {
            return sendJson(res, 400, { message: `attention must be one of ${ATTENTION_LEVELS.join(', ')}` })
          }
          if (Object.hasOwn(inputRule, 'deskRoute')) {
            const drErr = validateDeskRouteInput(inputRule.deskRoute)
            if (drErr) return sendJson(res, 400, { message: drErr })
          }
          const nextDeskRoute = Object.hasOwn(inputRule, 'deskRoute')
            ? (inputRule.deskRoute === null ? undefined : normalizeDeskRoute(inputRule.deskRoute))
            : prev.deskRoute
          const updated = normalizeRule({
            ...prev,
            ...inputRule,
            id: prev.id,
            match: patchRuleMatch(prev.match, inputRule.match),
            attention: nextAttention,
            deskRoute: nextDeskRoute ?? undefined,
          }, idx)
          rulesList[idx] = updated
          await store.saveRules({ ...curDoc, rules: rulesList })
          return sendJson(res, 200, { ok: true, rule: updated, state: await buildPublicState() })
        }

        if (action === 'toggle') {
          const targetId = cleanStr(body.id)
          if (!targetId) return sendJson(res, 400, { message: 'rule id is required' })
          const idx = rulesList.findIndex(r => r.id === targetId)
          if (idx === -1) return sendJson(res, 404, { message: `rule "${targetId}" not found` })
          const prev = rulesList[idx]
          const enabled = typeof body.enabled === 'boolean' ? body.enabled : !prev.enabled
          const updated = { ...prev, enabled }
          rulesList[idx] = updated
          await store.saveRules({ ...curDoc, rules: rulesList })
          return sendJson(res, 200, { ok: true, rule: updated, state: await buildPublicState() })
        }

        if (action === 'delete') {
          const targetId = cleanStr(body.id)
          if (!targetId) return sendJson(res, 400, { message: 'rule id is required' })
          const nextRules = rulesList.filter(r => r.id !== targetId)
          if (nextRules.length === rulesList.length) {
            return sendJson(res, 404, { message: `rule "${targetId}" not found` })
          }
          await store.saveRules({ ...curDoc, rules: nextRules })
          return sendJson(res, 200, { ok: true, deletedId: targetId, state: await buildPublicState() })
        }

        if (action === 'from_event') {
          const attention = cleanStr(body.attention)
          if (!ATTENTION_LEVELS.includes(attention)) {
            return sendJson(res, 400, { message: `attention must be one of ${ATTENTION_LEVELS.join(', ')}` })
          }
          const evId = cleanStr(body.eventId)
          const found = evId ? recentEvents.find(ev => ev.eventId === evId) : null
          const sourceEvent = found ?? (isRecord(body.event) ? body.event : null)
          if (!sourceEvent || !cleanStr(sourceEvent.type)) {
            return sendJson(res, 400, { message: 'eventId or event.type is required' })
          }
          const generated = buildRuleFromEvent(sourceEvent, attention, {
            scope: body.scope,
            title: body.title,
          })
          const matchKey = JSON.stringify(generated.match)
          const existingIdx = rulesList.findIndex(r => r.id.startsWith('user_') && JSON.stringify(r.match) === matchKey)
          let savedRule = generated
          if (existingIdx !== -1) {
            savedRule = {
              ...rulesList[existingIdx],
              enabled: true,
              attention: normalizeAttentionLevel(attention, 'digest'),
              ...(generated.title ? { title: generated.title } : {}),
            }
            rulesList[existingIdx] = savedRule
          } else {
            if (rulesList.length >= MAX_RULES) {
              return sendJson(res, 400, { message: `rule limit (${MAX_RULES}) reached` })
            }
            rulesList.unshift(generated)
          }
          await store.saveRules({ ...curDoc, rules: rulesList })
          return sendJson(res, 200, { ok: true, rule: savedRule, state: await buildPublicState() })
        }

        if (action === 'update_policy') {
          const p = isRecord(body.policy) ? body.policy : body
          const patch = {}
          if (p.dedupeWindowSec !== undefined) {
            const val = typeof p.dedupeWindowSec === 'number' ? Math.trunc(p.dedupeWindowSec) : NaN
            if (!Number.isFinite(val) || val < 5 || val > 3600) {
              return sendJson(res, 400, { message: 'dedupeWindowSec must be between 5 and 3600' })
            }
            patch.dedupeWindowSec = val
          }
          if (p.maxHop !== undefined) {
            const val = typeof p.maxHop === 'number' ? Math.trunc(p.maxHop) : NaN
            if (!Number.isInteger(val) || val < 1 || val > 5) {
              return sendJson(res, 400, { message: 'maxHop must be an integer between 1 and 5' })
            }
            patch.maxHop = val
          }
          if (p.barkDelayMs !== undefined) {
            const val = typeof p.barkDelayMs === 'number' ? Math.trunc(p.barkDelayMs) : NaN
            if (!Number.isInteger(val) || val < 0 || val > 600_000) {
              return sendJson(res, 400, { message: 'barkDelayMs must be between 0 and 600000' })
            }
            patch.barkDelayMs = val
          }
          if (p.noticeBarkStrategy !== undefined) {
            const val = cleanStr(p.noticeBarkStrategy).toLowerCase()
            if (!['dsh_first', 'always_both', 'dsh_only'].includes(val)) {
              return sendJson(res, 400, { message: 'noticeBarkStrategy must be dsh_first, always_both, or dsh_only' })
            }
            patch.noticeBarkStrategy = val
          }
          if (p.dshFirstBarkDelaySec !== undefined) {
            const val = typeof p.dshFirstBarkDelaySec === 'number' ? Math.trunc(p.dshFirstBarkDelaySec) : NaN
            if (!Number.isInteger(val) || val < 5 || val > 300) {
              return sendJson(res, 400, { message: 'dshFirstBarkDelaySec must be between 5 and 300' })
            }
            patch.dshFirstBarkDelaySec = val
          }
          if (p.quietHours !== undefined) {
            patch.quietHours = normalizeQuietHours(p.quietHours)
          }
          if (p.allowGrokDispatchL2 !== undefined) {
            patch.allowGrokDispatchL2 = p.allowGrokDispatchL2 === true
          }
          if (p.allowPaseoCosDispatchL2 !== undefined) {
            patch.allowPaseoCosDispatchL2 = p.allowPaseoCosDispatchL2 === true
          }
          if (p.defaultPaseoDeskId !== undefined) {
            const val = cleanStr(p.defaultPaseoDeskId)
            if (!val || !DESK_ID_RE.test(val)) {
              return sendJson(res, 400, { message: 'defaultPaseoDeskId must match ^[a-z0-9][a-z0-9_-]{0,47}$' })
            }
            patch.defaultPaseoDeskId = val
          }
          if (p.triageModel !== undefined) {
            if (p.triageModel === null || p.triageModel === '') {
              patch.triageModel = null
            } else {
              const normTriage = normalizeTriageModel(p.triageModel)
              if (!normTriage) {
                return sendJson(res, 400, { message: 'triageModel must be { provider, model, reasoningEffort? } (non-ACP) or null' })
              }
              patch.triageModel = normTriage
            }
          }
          if (Array.isArray(p.allowedDispatchProjects)) {
            patch.allowedDispatchProjects = p.allowedDispatchProjects.map(v => cleanStr(v)).filter(Boolean)
          }
          if (Array.isArray(p.allowedCreateProjects)) {
            patch.allowedCreateProjects = p.allowedCreateProjects.map(v => cleanStr(v)).filter(Boolean)
          }
          if (Object.keys(patch).length > 0) {
            await store.updatePolicy(patch)
          }
          return sendJson(res, 200, { ok: true, state: await buildPublicState() })
        }

        return sendJson(res, 400, { message: 'action must be create, update, toggle, delete, from_event, or update_policy' })
      },
    }), `event-router: POST ${RULES_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: SNOOZE_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        if (!isRecord(body)) return sendJson(res, 400, { message: 'expected a JSON object' })

        const action = cleanStr(body.action || 'add').toLowerCase()
        if (action === 'remove' || action === 'delete' || action === 'clear') {
          const result = await store.removeSnooze(body.id, { clearAll: action === 'clear' || body.clearAll === true })
          if (!result.ok) return sendJson(res, 400, { message: result.message })
          return sendJson(res, 200, { ok: true, removed: result.removed, state: await buildPublicState() })
        }

        if (action === 'add' || action === 'create') {
          const ruleId = cleanStr(body.ruleId) || null
          let type = cleanStr(body.type) || null
          let source = cleanStr(body.source) || null
          let entityId = cleanStr(body.entityId) || null
          const deskId = cleanStr(body.deskId) || null
          const evId = cleanStr(body.eventId)
          const scope = cleanStr(body.scope)
          if (evId) {
            const ev = recentEvents.find(item => item.eventId === evId)
            if (!ev) return sendJson(res, 404, { message: 'Event no longer available' })
            if (scope !== 'entity' && scope !== 'type') {
              return sendJson(res, 400, { message: 'Choose an entity or type snooze' })
            }
            if ((type && type !== ev.type) || (source && source !== ev.source)) {
              return sendJson(res, 400, { message: 'Snooze does not match the event' })
            }
            type = ev.type
            source = ev.source
            if (scope === 'entity') {
              const id = ev.entityRef?.id
              if (!id || ev.entityRef.kind === 'system' || (entityId && entityId !== id)) {
                return sendJson(res, 400, { message: 'Event has no matching entity' })
              }
              entityId = id
            }
          }
          const ttlMinutes = typeof body.ttlMinutes === 'number' ? body.ttlMinutes : 120
          const added = await store.addSnooze({
            scope,
            ruleId,
            type,
            source,
            entityId,
            deskId,
            ttlMinutes,
            reason: cleanStr(body.reason),
            createdBy: 'owner',
          })
          if (!added.ok) return sendJson(res, 400, { message: added.message, code: added.code })
          return sendJson(res, 200, { ok: true, snooze: added.snooze, state: await buildPublicState() })
        }

        return sendJson(res, 400, { message: 'action must be add, remove, or clear' })
      },
    }), `event-router: POST ${SNOOZE_PATH}`)

    const buildNoticesPayload = () => {
      const rules = store.getRules()
      return {
        ok: true,
        seq: noticeManager.getSeq(),
        mode: loopGuard.getModeState().mode,
        quietHoursActive: isWithinQuietHours(rules.policy?.quietHours),
        serverTime: Date.now(),
        items: noticeManager.listActive(),
      }
    }

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: NOTICES_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        sendJson(res, 200, buildNoticesPayload())
      },
    }), `event-router: GET ${NOTICES_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: NOTICES_ACTION_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        if (!isRecord(body)) return sendJson(res, 400, { message: 'expected a JSON object' })
        const action = cleanStr(body.action).toLowerCase()
        const { taskBoard } = resolveBridges(ctx)

        if (action === 'ack') {
          const noticeId = cleanStr(body.noticeId || body.id)
          if (!noticeId) return sendJson(res, 400, { message: 'noticeId is required' })
          const existing = noticeManager.findByIdOrKey(noticeId)
          ackAlert(noticeId)
          const sid = cleanStr(existing?.entityRef?.sessionId)
          if (sid && typeof taskBoard?.acknowledgeSession === 'function') {
            try { taskBoard.acknowledgeSession(sid) } catch {}
          }
          return sendJson(res, 200, buildNoticesPayload())
        }

        if (action === 'ack_all') {
          const acked = noticeManager.ackAll()
          for (const item of acked) {
            removeAlert(item.noticeKey)
            cancelPendingBarkByEventOrNotice(item.id)
            cancelPendingBarkByEventOrNotice(item.eventId)
            if (item.entityRef?.sessionId && typeof taskBoard?.acknowledgeSession === 'function') {
              try { taskBoard.acknowledgeSession(item.entityRef.sessionId) } catch {}
            }
          }
          for (const k of Array.from(activeAlerts.keys())) removeAlert(k)
          return sendJson(res, 200, buildNoticesPayload())
        }

        if (action === 'snooze') {
          const noticeId = cleanStr(body.noticeId || body.id)
          if (!noticeId) return sendJson(res, 400, { message: 'noticeId is required' })
          const item = noticeManager.findByIdOrKey(noticeId)
          if (!item) return sendJson(res, 404, { message: 'Notice not found' })
          const ttlMinutes = typeof body.ttlMinutes === 'number' && Number.isFinite(body.ttlMinutes)
            ? Math.trunc(body.ttlMinutes)
            : 60
          const hasEntity = Boolean(item.entityRef?.id && item.entityRef.kind !== 'system')
          const scope = body.scope === 'type' || !hasEntity ? 'type' : 'entity'
          const added = await store.addSnooze({
            scope,
            type: item.type,
            source: item.source,
            ...(scope === 'entity' ? { entityId: item.entityRef.id } : {}),
            ttlMinutes,
            reason: cleanStr(body.reason) || 'Snoozed from notice dock',
            createdBy: 'owner',
          })
          if (!added.ok) return sendJson(res, 400, { message: added.message, code: added.code })
          const expiresAtMs = Date.parse(added.snooze.expiresAt)
          noticeManager.snoozeNotice(item.id, Number.isFinite(expiresAtMs) ? expiresAtMs : null)
          removeAlert(item.noticeKey)
          cancelPendingBarkByEventOrNotice(item.id)
          cancelPendingBarkByEventOrNotice(item.eventId)
          return sendJson(res, 200, { ...buildNoticesPayload(), snooze: added.snooze })
        }

        if (action === 'view_session') {
          const noticeId = cleanStr(body.noticeId || body.id)
          const item = noticeId ? noticeManager.findByIdOrKey(noticeId) : null
          if (item) {
            cancelPendingBarkByEventOrNotice(item.id)
            cancelPendingBarkByEventOrNotice(item.eventId)
            if (item.type === 'owner.notice' || item.type === 'session.turn.error' || item.type.startsWith('bark.direct.')) {
              ackAlert(item.id)
            }
          }
          return sendJson(res, 200, buildNoticesPayload())
        }

        return sendJson(res, 400, { message: 'action must be ack, ack_all, snooze, or view_session' })
      },
    }), `event-router: POST ${NOTICES_ACTION_PATH}`)

    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: PRESENCE_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        if (!isRecord(body)) return sendJson(res, 400, { message: 'expected a JSON object' })
        const updated = noticeManager.updatePresence(body)
        if (!updated.ok) return sendJson(res, 400, { message: updated.message })
        sendJson(res, 200, { ok: true, presence: noticeManager.getPresenceSummary() })
      },
    }), `event-router: POST ${PRESENCE_PATH}`)
  })
}
