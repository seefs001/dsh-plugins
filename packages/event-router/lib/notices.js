import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { writeFileAtomic } from './dsh-fs.js'
import { cleanStr, clipText, entityKeyOf, isRecord, redactString, singleLine } from './envelope.js'

export const NOTICE_SEVERITIES = Object.freeze(['critical', 'warning', 'info'])
export const NOTICE_DELIVERIES = Object.freeze(['none', 'dsh_only', 'dsh_then_bark', 'both'])
export const NOTICE_BARK_STRATEGIES = Object.freeze(['dsh_first', 'always_both', 'dsh_only'])

const SEVERITY_RANK = Object.freeze({ critical: 3, warning: 2, info: 1 })
const MAX_NOTICES = 50
const MAX_PERSISTED_BYTES = 80 * 1024
const PRESENCE_TTL_MS = 60_000
const MAX_PRESENCE_CLIENTS = 32
const DEFAULT_DSH_FIRST_DELAY_SEC = 20

const P0_EVENT_TYPES = new Set([
  'grok.act.approval_required',
  'router.webhook.health',
  'router.mode.changed',
])

const SAME_SESSION_SUPPRESSIBLE_TYPES = new Set([
  'session.attention.open',
  'session.turn.error',
  'acp.interaction.open',
  'board.session.needs_attention',
])

export function normalizeNoticeSeverity(value, fallback = 'warning') {
  const s = cleanStr(value).toLowerCase()
  return NOTICE_SEVERITIES.includes(s) ? s : fallback
}

export function normalizeNoticeDelivery(value, fallback = 'none') {
  const s = cleanStr(value).toLowerCase()
  return NOTICE_DELIVERIES.includes(s) ? s : fallback
}

export function normalizeNoticeBarkStrategy(value, fallback = 'dsh_first') {
  const s = cleanStr(value).toLowerCase()
  return NOTICE_BARK_STRATEGIES.includes(s) ? s : fallback
}

export function normalizeDshFirstDelaySec(value, fallback = DEFAULT_DSH_FIRST_DELAY_SEC) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  const n = Math.trunc(value)
  return n >= 5 && n <= 300 ? n : fallback
}

export function isP0CriticalEnvelope(envelope) {
  if (!isRecord(envelope)) return false
  if (P0_EVENT_TYPES.has(envelope.type)) {
    if (envelope.type === 'router.mode.changed') return envelope.payload?.mode === 'freeze'
    return true
  }
  if (envelope.type === 'owner.notice' && normalizeNoticeSeverity(envelope.payload?.severity, 'warning') === 'critical') {
    return true
  }
  return false
}

export function deriveNoticeSeverity(envelope) {
  if (!isRecord(envelope)) return 'info'
  const explicit = cleanStr(envelope.payload?.severity).toLowerCase()
  if (NOTICE_SEVERITIES.includes(explicit)) return explicit
  if (isP0CriticalEnvelope(envelope)) return 'critical'
  if (envelope.type === 'session.turn.error' || envelope.type === 'paseo.run.failed') return 'critical'
  if (
    envelope.type === 'session.attention.open'
    || envelope.type === 'acp.interaction.open'
    || envelope.type === 'herdr.attention'
    || envelope.type === 'board.session.needs_attention'
    || envelope.type === 'paseo.run.attention'
    || envelope.type === 'paseo.run.finished'
    || envelope.type === 'chief-of-staff/desk-mail'
    || envelope.type === 'memorial.created'
    || envelope.type === 'owner.notice'
  ) {
    return 'warning'
  }
  return envelope.attention === 'wake_owner' ? 'warning' : 'info'
}

export function deriveNoticeDelivery(envelope, { ruleResult, policy, mode } = {}) {
  if (!isRecord(envelope)) return 'none'
  if (ruleResult?.snoozedBy) return 'none'
  const explicitRule = cleanStr(ruleResult?.noticeDelivery).toLowerCase()
  const explicitPayload = cleanStr(envelope.payload?.delivery).toLowerCase()
  const strategy = normalizeNoticeBarkStrategy(policy?.noticeBarkStrategy, 'dsh_first')
  const isWake = envelope.attention === 'wake_owner'
  const isQuietHours = ruleResult?.quietHoursApplied === true
  const isP0 = isP0CriticalEnvelope(envelope)

  let delivery = 'none'
  if (NOTICE_DELIVERIES.includes(explicitRule) && explicitRule !== 'none') {
    delivery = explicitRule
  } else if (envelope.type === 'owner.notice') {
    const sev = deriveNoticeSeverity(envelope)
    if (NOTICE_DELIVERIES.includes(explicitPayload)) delivery = explicitPayload
    else delivery = sev === 'critical' ? 'both' : sev === 'warning' ? 'dsh_only' : 'none'
  } else if (envelope.type === 'memorial.created' && envelope.payload?.hasDecisions === true) {
    delivery = 'dsh_only'
  } else if (isWake || isQuietHours) {
    if (strategy === 'dsh_only') delivery = 'dsh_only'
    else if (isP0 || strategy === 'always_both') delivery = 'both'
    else delivery = 'dsh_then_bark'
  }

  if (delivery === 'none') return 'none'
  if (mode === 'quiet' && !isWake && !isP0) return 'none'
  if (isQuietHours && !isP0) return 'dsh_only'
  if (strategy === 'dsh_only') return 'dsh_only'
  return delivery
}

function noticeIdOf(noticeKey) {
  return `ntc_${createHash('sha256').update(String(noticeKey)).digest('hex').slice(0, 12)}`
}

function deriveNoticeKey(envelope, fallbackKey) {
  if (envelope.type === 'owner.notice' && cleanStr(envelope.dedupeKey)) {
    return `notice:${cleanStr(envelope.dedupeKey)}`
  }
  if (envelope.type === 'grok.act.approval_required' || envelope.type === 'memorial.created') {
    const memId = cleanStr(envelope.payload?.memorialId || envelope.entityRef?.id)
    if (memId) return `memorial:${memId}`
  }
  if (cleanStr(fallbackKey)) return cleanStr(fallbackKey)
  return cleanStr(envelope.dedupeKey) || entityKeyOf(envelope.entityRef)
}

function buildActions(entityRef, type) {
  const actions = []
  const ref = isRecord(entityRef) ? entityRef : {}
  if (ref.memorialId || (ref.kind === 'memorial' && ref.id)) actions.push('open_memorial')
  if (ref.sessionId) actions.push('open_session')
  if (ref.kind === 'task' && (ref.id || ref.identifier)) actions.push('open_task')
  else if (ref.taskId) actions.push('open_task')
  if (ref.terminalAddress || (ref.kind === 'terminal' && ref.id)) actions.push('open_herdr')
  if (actions.length === 0 || type === 'router.webhook.health' || type === 'router.mode.changed') {
    actions.push('open_router')
  }
  actions.push('ack', 'snooze_1h')
  return actions
}

function buildNoticeTitle(envelope, extraSecrets) {
  const displayTitle = cleanStr(envelope.display?.title)
  const payloadTitle = cleanStr(envelope.payload?.title || envelope.payload?.subject)
  const ident = cleanStr(envelope.entityRef?.identifier || envelope.entityRef?.id)
  const raw = displayTitle || payloadTitle || ident || envelope.type
  const clean = clipText(redactString(singleLine(raw), extraSecrets), 96)
  return clean || 'DSH Notice'
}

function buildNoticeSummary(envelope, extraSecrets) {
  const raw = cleanStr(envelope.summary || envelope.display?.subtitle || envelope.payload?.detail || '')
  return clipText(redactString(singleLine(raw), extraSecrets), 240)
}

function normalizePersistedNotice(raw, extraSecrets) {
  if (!isRecord(raw)) return null
  const id = cleanStr(raw.id)
  const noticeKey = cleanStr(raw.noticeKey)
  const dedupeKey = cleanStr(raw.dedupeKey)
  if (!id || !noticeKey || !dedupeKey) return null
  const state = ['active', 'acked', 'snoozed', 'resolved'].includes(raw.state) ? raw.state : 'active'
  if (state !== 'active') return null
  const firstSeenAt = typeof raw.firstSeenAt === 'number' && Number.isFinite(raw.firstSeenAt) ? raw.firstSeenAt : Date.now()
  const lastSeenAt = typeof raw.lastSeenAt === 'number' && Number.isFinite(raw.lastSeenAt) ? raw.lastSeenAt : firstSeenAt
  const count = typeof raw.count === 'number' && Number.isInteger(raw.count) && raw.count >= 1 ? raw.count : 1
  const ref = isRecord(raw.entityRef) ? raw.entityRef : {}
  const entityRef = {
    kind: cleanStr(ref.kind) || 'system',
    id: cleanStr(ref.id) || null,
    identifier: cleanStr(ref.identifier) || null,
    sessionId: cleanStr(ref.sessionId) || null,
    ...(cleanStr(ref.taskId) ? { taskId: cleanStr(ref.taskId) } : {}),
    ...(cleanStr(ref.memorialId) ? { memorialId: cleanStr(ref.memorialId) } : {}),
    ...(cleanStr(ref.terminalAddress) ? { terminalAddress: cleanStr(ref.terminalAddress) } : {}),
  }
  const type = cleanStr(raw.type) || 'router.event'
  return {
    id,
    noticeKey,
    dedupeKey,
    eventId: cleanStr(raw.eventId) || id,
    type,
    source: cleanStr(raw.source) || 'event-router',
    severity: normalizeNoticeSeverity(raw.severity, 'warning'),
    title: clipText(redactString(singleLine(raw.title || type), extraSecrets), 96),
    summary: clipText(redactString(singleLine(raw.summary || ''), extraSecrets), 240),
    entityRef,
    count,
    firstSeenAt,
    lastSeenAt,
    state: 'active',
    forceShow: raw.forceShow === true,
    deliveryPolicy: normalizeNoticeDelivery(raw.deliveryPolicy, 'dsh_only'),
    barkMirrored: raw.barkMirrored === true,
    barkStatus: ['none', 'pending', 'handed', 'accepted', 'failed', 'skipped', 'cancelled'].includes(raw.barkStatus)
      ? (raw.barkStatus === 'pending' ? 'cancelled' : raw.barkStatus)
      : 'none',
    barkEtaAt: null,
    actions: buildActions(entityRef, type),
  }
}

export function createNoticeManager({ rootDir, getExtraSecrets = () => [], onChange = () => {} } = {}) {
  const filePath = rootDir ? join(rootDir, '.notices.json') : ''
  const notices = new Map()
  const activeClients = new Map()
  let writeChain = Promise.resolve()
  let persistTimer = null
  let disposed = false
  let seq = 0

  const secrets = () => {
    const out = []
    try {
      const extra = getExtraSecrets()
      if (Array.isArray(extra)) out.push(...extra)
    } catch {}
    const envBark = cleanStr(process.env.DSH_BARK_KEY)
    if (envBark) out.push(envBark)
    return out
  }

  const trimBounded = () => {
    while (notices.size > MAX_NOTICES) {
      let victimKey = null
      let victimTs = Infinity
      for (const [k, item] of notices) {
        if (item.state !== 'active') {
          victimKey = k
          break
        }
        if (item.lastSeenAt < victimTs) {
          victimTs = item.lastSeenAt
          victimKey = k
        }
      }
      if (!victimKey) break
      notices.delete(victimKey)
    }
  }

  const flushPersist = async () => {
    if (!filePath || disposed) return
    const activeList = []
    for (const item of notices.values()) {
      if (item.state === 'active') activeList.push(item)
    }
    const payload = { version: 1, updatedAt: Date.now(), items: activeList.slice(-MAX_NOTICES) }
    let json = `${JSON.stringify(payload)}\n`
    while (Buffer.byteLength(json, 'utf8') > MAX_PERSISTED_BYTES && payload.items.length > 1) {
      payload.items.shift()
      json = `${JSON.stringify(payload)}\n`
    }
    writeChain = writeChain.then(async () => {
      if (disposed) return
      await mkdir(rootDir, { recursive: true })
      await writeFileAtomic(filePath, json, { mode: 0o600, skipIfUnchanged: true })
    }).catch(() => {})
    return writeChain
  }

  const schedulePersist = () => {
    if (!filePath || disposed) return
    if (persistTimer) return
    persistTimer = setTimeout(() => {
      persistTimer = null
      void flushPersist()
    }, 120)
    persistTimer.unref?.()
  }

  const notifyChanged = () => {
    seq += 1
    schedulePersist()
    try { onChange(seq) } catch {}
  }

  const init = async () => {
    if (!filePath) return
    try {
      const raw = await readFile(filePath, 'utf8')
      const parsed = JSON.parse(raw)
      const list = Array.isArray(parsed?.items) ? parsed.items : []
      const extra = secrets()
      for (const item of list.slice(-MAX_NOTICES)) {
        const normalized = normalizePersistedNotice(item, extra)
        if (normalized) notices.set(normalized.noticeKey, normalized)
      }
    } catch {}
  }

  const prunePresence = (now = Date.now()) => {
    for (const [cid, entry] of activeClients) {
      if (entry.expiresAt <= now) activeClients.delete(cid)
    }
  }

  const updatePresence = (input = {}, now = Date.now()) => {
    const clientId = cleanStr(input.clientId).slice(0, 64)
    if (!clientId) return { ok: false, message: 'clientId is required' }
    prunePresence(now)
    if (input.action === 'leave') {
      activeClients.delete(clientId)
      return { ok: true, removed: true }
    }
    const entry = {
      clientId,
      visible: input.visible === true,
      focused: input.visible === true && input.focused === true,
      activePanelId: cleanStr(input.activePanelId) || null,
      activeSessionId: cleanStr(input.activeSessionId) || null,
      updatedAt: now,
      expiresAt: now + PRESENCE_TTL_MS,
    }
    activeClients.delete(clientId)
    activeClients.set(clientId, entry)
    while (activeClients.size > MAX_PRESENCE_CLIENTS) {
      const oldest = activeClients.keys().next().value
      if (oldest === undefined) break
      activeClients.delete(oldest)
    }
    return { ok: true, entry }
  }

  const getPresenceSummary = (now = Date.now()) => {
    prunePresence(now)
    let hasVisibleOwner = false
    let hasFocusedOwner = false
    for (const entry of activeClients.values()) {
      if (entry.visible) hasVisibleOwner = true
      if (entry.focused) hasFocusedOwner = true
    }
    return { hasVisibleOwner, hasFocusedOwner, clientCount: activeClients.size }
  }

  const isViewingSession = (sessionId, now = Date.now()) => {
    const sid = cleanStr(sessionId)
    if (!sid) return false
    prunePresence(now)
    for (const entry of activeClients.values()) {
      if (entry.visible && entry.focused && entry.activePanelId === null && entry.activeSessionId === sid) {
        return true
      }
    }
    return false
  }

  const shouldSuppressForFocusedSession = (envelope, now = Date.now()) => {
    if (!isRecord(envelope)) return false
    if (envelope.payload?.forceShow === true) return false
    if (isP0CriticalEnvelope(envelope)) return false
    const sid = cleanStr(envelope.entityRef?.sessionId)
    if (!sid) return false
    if (!SAME_SESSION_SUPPRESSIBLE_TYPES.has(envelope.type) && envelope.type !== 'owner.notice') return false
    return isViewingSession(sid, now)
  }

  const findByIdOrKey = needle => {
    const target = cleanStr(needle)
    if (!target) return null
    for (const item of notices.values()) {
      if (item.id === target || item.noticeKey === target || item.eventId === target || item.dedupeKey === target) {
        return item
      }
    }
    return null
  }

  const mergeDeduplicated = envelope => {
    if (!isRecord(envelope)) return null
    const dk = cleanStr(envelope.dedupeKey)
    if (!dk) return null
    for (const item of notices.values()) {
      if (item.state === 'active' && item.dedupeKey === dk) {
        const extra = secrets()
        item.count += 1
        item.lastSeenAt = envelope.ts || Date.now()
        item.eventId = envelope.eventId
        const nextSummary = buildNoticeSummary(envelope, extra)
        if (nextSummary) item.summary = nextSummary
        notifyChanged()
        return item
      }
    }
    return null
  }

  const upsertFromEnvelope = (envelope, { ruleResult, policy, mode, fallbackKey = '' } = {}) => {
    if (!isRecord(envelope)) return null
    const deliveryPolicy = deriveNoticeDelivery(envelope, { ruleResult, policy, mode })
    if (deliveryPolicy === 'none') return null
    const extra = secrets()
    const noticeKey = deriveNoticeKey(envelope, fallbackKey)
    const now = envelope.ts || Date.now()
    const ref = isRecord(envelope.entityRef) ? envelope.entityRef : {}
    const memorialId = cleanStr(envelope.payload?.memorialId || (ref.kind === 'memorial' ? ref.id : '')) || null
    const terminalAddress = cleanStr(envelope.payload?.address || (ref.kind === 'terminal' ? ref.id : '')) || null
    const entityRef = {
      kind: cleanStr(ref.kind) || 'system',
      id: cleanStr(ref.id) || null,
      identifier: cleanStr(ref.identifier) || null,
      sessionId: cleanStr(ref.sessionId) || null,
      ...(cleanStr(ref.taskId || envelope.payload?.taskId) ? { taskId: cleanStr(ref.taskId || envelope.payload?.taskId) } : {}),
      ...(memorialId ? { memorialId } : {}),
      ...(terminalAddress ? { terminalAddress } : {}),
    }
    const existing = notices.get(noticeKey)
    const severity = deriveNoticeSeverity(envelope)
    const title = buildNoticeTitle(envelope, extra)
    const summary = buildNoticeSummary(envelope, extra)
    if (existing && existing.state === 'active') {
      existing.count += 1
      existing.lastSeenAt = now
      existing.eventId = envelope.eventId
      existing.type = envelope.type
      existing.source = envelope.source
      if (SEVERITY_RANK[severity] > SEVERITY_RANK[existing.severity]) existing.severity = severity
      existing.title = title
      existing.summary = summary
      existing.entityRef = entityRef
      existing.deliveryPolicy = deliveryPolicy
      existing.actions = buildActions(entityRef, envelope.type)
      notifyChanged()
      return existing
    }
    const item = {
      id: noticeIdOf(noticeKey),
      noticeKey,
      dedupeKey: cleanStr(envelope.dedupeKey) || noticeKey,
      eventId: envelope.eventId,
      type: envelope.type,
      source: envelope.source,
      severity,
      title,
      summary,
      entityRef,
      count: 1,
      firstSeenAt: now,
      lastSeenAt: now,
      state: 'active',
      forceShow: envelope.payload?.forceShow === true,
      deliveryPolicy,
      barkMirrored: false,
      barkStatus: 'none',
      barkEtaAt: null,
      actions: buildActions(entityRef, envelope.type),
    }
    notices.delete(noticeKey)
    notices.set(noticeKey, item)
    trimBounded()
    notifyChanged()
    return item
  }

  const upsertDirectBarkMirror = (payload = {}) => {
    if (!isRecord(payload)) return null
    const extra = secrets()
    const rawKey = cleanStr(payload.dedupeKey) || `direct:${cleanStr(payload.event)}:${cleanStr(payload.sessionId) || 'global'}`
    const noticeKey = `bark-direct:${rawKey}`
    const now = typeof payload.ts === 'number' && Number.isFinite(payload.ts) ? payload.ts : Date.now()
    const sid = cleanStr(payload.sessionId) || null
    const eventName = cleanStr(payload.event) || 'notification'
    const severity = eventName === 'error' ? 'critical' : 'warning'
    const title = clipText(redactString(singleLine(payload.title || '[DSH] Bark'), extra), 96)
    const summary = clipText(redactString(singleLine(payload.content || ''), extra), 240)
    const entityRef = {
      kind: sid ? 'session' : 'system',
      id: sid,
      identifier: sid,
      sessionId: sid,
    }
    const existing = notices.get(noticeKey)
    if (existing && existing.state === 'active') {
      existing.count += 1
      existing.lastSeenAt = now
      existing.title = title
      existing.summary = summary
      existing.barkMirrored = true
      existing.barkStatus = 'accepted'
      existing.barkEtaAt = null
      notifyChanged()
      return existing
    }
    const item = {
      id: noticeIdOf(noticeKey),
      noticeKey,
      dedupeKey: rawKey,
      eventId: `bark_${now.toString(36)}`,
      type: `bark.direct.${eventName}`,
      source: 'bark-notify',
      severity,
      title,
      summary,
      entityRef,
      count: 1,
      firstSeenAt: now,
      lastSeenAt: now,
      state: 'active',
      forceShow: false,
      deliveryPolicy: 'dsh_only',
      barkMirrored: true,
      barkStatus: 'accepted',
      barkEtaAt: null,
      actions: buildActions(entityRef, `bark.direct.${eventName}`),
    }
    notices.delete(noticeKey)
    notices.set(noticeKey, item)
    trimBounded()
    notifyChanged()
    return item
  }

  const setBarkState = (target, patch = {}) => {
    const item = typeof target === 'object' && target !== null ? target : findByIdOrKey(target)
    if (!item) return null
    let changed = false
    if (patch.barkStatus !== undefined && item.barkStatus !== patch.barkStatus) {
      item.barkStatus = patch.barkStatus
      changed = true
    }
    if (patch.barkMirrored !== undefined && item.barkMirrored !== patch.barkMirrored) {
      item.barkMirrored = patch.barkMirrored === true
      changed = true
    } else if (patch.barkStatus === 'accepted' && !item.barkMirrored) {
      item.barkMirrored = true
      changed = true
    }
    if (patch.barkEtaAt !== undefined && item.barkEtaAt !== patch.barkEtaAt) {
      item.barkEtaAt = patch.barkEtaAt
      changed = true
    }
    if (changed) notifyChanged()
    return item
  }

  const resolveMatching = predicate => {
    const resolved = []
    for (const [k, item] of Array.from(notices.entries())) {
      if (item.state !== 'active') continue
      if (predicate(item)) {
        item.state = 'resolved'
        item.barkEtaAt = null
        notices.delete(k)
        resolved.push(item)
      }
    }
    if (resolved.length > 0) notifyChanged()
    return resolved
  }

  const resolveByKey = key => {
    const target = cleanStr(key)
    if (!target) return []
    return resolveMatching(item => item.noticeKey === target || item.id === target || item.eventId === target)
  }

  const resolveByMemorial = memId => {
    const id = cleanStr(memId)
    if (!id) return []
    return resolveMatching(item =>
      item.noticeKey === `memorial:${id}`
      || item.entityRef?.memorialId === id
      || (item.entityRef?.kind === 'memorial' && item.entityRef?.id === id))
  }

  const resolveBySession = sessionId => {
    const sid = cleanStr(sessionId)
    if (!sid) return []
    return resolveMatching(item =>
      item.entityRef?.sessionId === sid
      && (
        item.type.startsWith('session.')
        || item.type.startsWith('acp.interaction.')
        || item.type.startsWith('board.session.')
      ))
  }

  const ackTarget = target => {
    const needle = cleanStr(target)
    if (!needle) return []
    const acked = []
    for (const [k, item] of Array.from(notices.entries())) {
      if (item.state !== 'active') continue
      if (
        item.id === needle
        || item.noticeKey === needle
        || item.eventId === needle
        || item.entityRef?.id === needle
        || item.entityRef?.identifier === needle
        || item.entityRef?.sessionId === needle
      ) {
        item.state = 'acked'
        item.barkEtaAt = null
        notices.delete(k)
        acked.push(item)
      }
    }
    if (acked.length > 0) notifyChanged()
    return acked
  }

  const ackAll = () => {
    const acked = []
    for (const [k, item] of Array.from(notices.entries())) {
      if (item.state !== 'active') continue
      item.state = 'acked'
      item.barkEtaAt = null
      notices.delete(k)
      acked.push(item)
    }
    if (acked.length > 0) notifyChanged()
    return acked
  }

  const snoozeNotice = (noticeId, expiresAtMs = null) => {
    const item = findByIdOrKey(noticeId)
    if (!item || item.state !== 'active') return null
    item.state = 'snoozed'
    item.snoozedUntil = expiresAtMs
    item.barkEtaAt = null
    notices.delete(item.noticeKey)
    notifyChanged()
    return item
  }

  const listActive = (limit = MAX_NOTICES) => {
    const out = []
    for (const item of notices.values()) {
      if (item.state === 'active') out.push(item)
    }
    out.sort((a, b) => {
      const diff = (SEVERITY_RANK[b.severity] ?? 0) - (SEVERITY_RANK[a.severity] ?? 0)
      if (diff !== 0) return diff
      return b.lastSeenAt - a.lastSeenAt
    })
    return out.slice(0, limit)
  }

  const getSeq = () => seq

  const dispose = () => {
    disposed = true
    if (persistTimer) {
      clearTimeout(persistTimer)
      persistTimer = null
    }
    activeClients.clear()
  }

  return {
    init,
    updatePresence,
    getPresenceSummary,
    isViewingSession,
    shouldSuppressForFocusedSession,
    findByIdOrKey,
    mergeDeduplicated,
    upsertFromEnvelope,
    upsertDirectBarkMirror,
    setBarkState,
    resolveByKey,
    resolveByMemorial,
    resolveBySession,
    ackTarget,
    ackAll,
    snoozeNotice,
    listActive,
    getSeq,
    flushPersist,
    dispose,
  }
}
