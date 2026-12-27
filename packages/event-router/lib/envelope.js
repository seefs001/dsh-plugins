import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const loadHostCredentialScanner = async () => {
  try {
    const mod = await import('@deepseek-ai/dsh-util-text-secrets')
    if (typeof mod?.CredentialScanner === 'function') return new mod.CredentialScanner()
  } catch {}
  const anchor = process.env.DSH_INSTALL_DIR ? join(process.env.DSH_INSTALL_DIR, 'package.json') : process.argv[1]
  if (!anchor) return null
  try {
    const req = createRequire(anchor)
    try {
      const mod = await import(pathToFileURL(req.resolve('@deepseek-ai/dsh-util-text-secrets')).href)
      if (typeof mod?.CredentialScanner === 'function') return new mod.CredentialScanner()
    } catch {}
    const hostReq = createRequire(req.resolve('@deepseek-ai/dsh-client-ui-secret-mask/package.json'))
    const mod = await import(pathToFileURL(hostReq.resolve('@deepseek-ai/dsh-util-text-secrets')).href)
    return typeof mod?.CredentialScanner === 'function' ? new mod.CredentialScanner() : null
  } catch { return null }
}
const hostCredentialScanner = await loadHostCredentialScanner()

function redactWithScanner(text) {
  if (!hostCredentialScanner || !text) return text
  let out = ''
  let pos = 0
  while (hostCredentialScanner.find(text, pos)) {
    out += text.slice(pos, hostCredentialScanner.start) + '[redacted]'
    pos = hostCredentialScanner.end
  }
  return pos === 0 ? text : out + text.slice(pos)
}

export const ENVELOPE_SCHEMA_VERSION = 1

export const ATTENTION_LEVELS = Object.freeze([
  'silent',
  'auto_exec',
  'digest',
  'wake_owner',
])

export const ATTENTION_RANK = Object.freeze({
  silent: 0,
  auto_exec: 1,
  digest: 2,
  wake_owner: 3,
})

const MAX_SUMMARY_LEN = 320
const MAX_STRING_LEN = 1200
const MAX_DEPTH = 6
const MAX_ARRAY_LEN = 40
const MAX_OBJECT_KEYS = 40
const MAX_PAYLOAD_BYTES = 10 * 1024

const SENSITIVE_KEY_RE = /(?:^|[_-])(?:secret|token|password|passwd|apikey|api_key|authorization|cookie|credential|private[_-]?key|signing[_-]?secret|bearer|device[_-]?key)$/iu

const SECRET_VALUE_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/giu,
  /\bBasic\s+[A-Za-z0-9+/=]{8,}/giu,
  /\bwhsec_[A-Za-z0-9._-]{8,}/gu,
  /\b(?:sk|pk|rk)-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,}/gu,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}/gu,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/gu,
  /\bxox[baprs]-[A-Za-z0-9-]{12,}/gu,
  /\bAIza[0-9A-Za-z_-]{24,}/gu,
  /\bAKIA[0-9A-Z]{16}\b/gu,
  /(https?:\/\/)([^:@/\s]+):([^@/\s]+)@/giu,
]

export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function cleanStr(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function singleLine(value) {
  return cleanStr(value).replace(/\s+/gu, ' ')
}

export function clipText(text, max = MAX_SUMMARY_LEN) {
  const s = typeof text === 'string' ? text : String(text ?? '')
  if (s.length <= max) return s
  return `${s.slice(0, Math.max(0, max - 1))}…`
}

export function createEventId(prefix = 'evt') {
  return `${prefix}_${randomUUID()}`
}

export function redactString(input, extraSecrets = []) {
  let out = typeof input === 'string' ? input : String(input ?? '')
  if (!out) return ''
  if (Array.isArray(extraSecrets)) {
    for (const secret of extraSecrets) {
      if (typeof secret === 'string' && secret.length >= 4) {
        out = out.replaceAll(secret, '[redacted]')
        try {
          const encoded = encodeURIComponent(secret)
          if (encoded && encoded !== secret) out = out.replaceAll(encoded, '[redacted]')
        } catch {}
      }
    }
  }
  out = redactWithScanner(out)
  for (const pattern of SECRET_VALUE_PATTERNS) {
    if (pattern.source.includes('https?:')) {
      out = out.replace(pattern, '$1[redacted]:[redacted]@')
    } else {
      out = out.replace(pattern, '[redacted]')
    }
  }
  return out
}

export function redactValue(value, extraSecrets = [], depth = 0) {
  if (value === null || value === undefined) return value ?? null
  if (typeof value === 'boolean' || typeof value === 'number') {
    return typeof value === 'number' && !Number.isFinite(value) ? null : value
  }
  if (typeof value === 'string') {
    return clipText(redactString(value, extraSecrets), MAX_STRING_LEN)
  }
  if (depth >= MAX_DEPTH) return '[truncated]'
  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY_LEN).map(item => redactValue(item, extraSecrets, depth + 1))
  }
  if (value instanceof Error) {
    return {
      name: cleanStr(value.name) || 'Error',
      message: clipText(redactString(value.message || '', extraSecrets), 400),
    }
  }
  if (typeof value === 'object') {
    const out = {}
    const entries = Object.entries(value).slice(0, MAX_OBJECT_KEYS)
    for (const [key, val] of entries) {
      if (SENSITIVE_KEY_RE.test(key)) {
        out[key] = '[redacted]'
      } else {
        out[key] = redactValue(val, extraSecrets, depth + 1)
      }
    }
    return out
  }
  return clipText(redactString(String(value), extraSecrets), MAX_STRING_LEN)
}

function clampPayloadObject(payload, extraSecrets = []) {
  const sanitized = isRecord(payload) ? redactValue(payload, extraSecrets) : {}
  try {
    const bytes = Buffer.byteLength(JSON.stringify(sanitized), 'utf8')
    if (bytes <= MAX_PAYLOAD_BYTES) return sanitized
  } catch {
    return {}
  }
  const slim = {}
  let budget = MAX_PAYLOAD_BYTES - 128
  for (const [key, val] of Object.entries(sanitized)) {
    const piece = JSON.stringify({ [key]: val })
    const pieceBytes = Buffer.byteLength(piece, 'utf8')
    if (pieceBytes <= budget) {
      slim[key] = val
      budget -= pieceBytes
    } else if (typeof val === 'string' && budget > 64) {
      slim[key] = clipText(val, Math.min(240, budget - 32))
      budget = 0
    }
  }
  slim._truncated = true
  return slim
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object') return value
  if (Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const v of Object.values(value)) {
    if (v && typeof v === 'object') deepFreeze(v)
  }
  return value
}

export function normalizeAttentionLevel(value, fallback = 'digest') {
  return ATTENTION_LEVELS.includes(value) ? value : fallback
}

export function buildDedupeKey({ source, type, entityRef, discriminator = '' }) {
  const src = singleLine(source || 'unknown').toLowerCase()
  const typ = singleLine(type || 'event').toLowerCase()
  const ref = isRecord(entityRef) ? entityRef : {}
  const entityPart = singleLine(
    ref.sessionId
    || ref.id
    || ref.identifier
    || ref.taskId
    || 'global',
  )
  const disc = singleLine(discriminator)
  const parts = [src, typ, entityPart]
  if (disc) parts.push(disc.toLowerCase().slice(0, 80))
  return parts.join(':')
}

export function entityKeyOf(entityRef) {
  if (!isRecord(entityRef)) return 'global'
  const kind = singleLine(entityRef.kind || 'entity').toLowerCase()
  const id = singleLine(entityRef.id || entityRef.sessionId || entityRef.identifier || entityRef.taskId || '')
  return id ? `${kind}:${id}` : 'global'
}

function normalizeEntityRef(raw) {
  if (!isRecord(raw)) {
    return {
      kind: 'system',
      id: null,
      identifier: null,
      projectId: null,
      sessionId: null,
      stageCategory: null,
      isDispatched: false,
    }
  }
  const ref = {
    kind: singleLine(raw.kind || 'system') || 'system',
    id: cleanStr(raw.id) || null,
    identifier: cleanStr(raw.identifier) || null,
    projectId: cleanStr(raw.projectId) || null,
    sessionId: cleanStr(raw.sessionId) || null,
    stageCategory: cleanStr(raw.stageCategory) || null,
    isDispatched: raw.isDispatched === true,
  }
  if (cleanStr(raw.taskId)) ref.taskId = cleanStr(raw.taskId)
  if (cleanStr(raw.projectSlug)) ref.projectSlug = cleanStr(raw.projectSlug)
  return ref
}

export function displayLabel(value, extraSecrets) {
  const text = cleanStr(value)
  if (!text || /[\p{Cc}\p{Cf}]|(?:^|[\s:(])(?:[~.]?\/|[A-Za-z]:\\)|:\/\/|\\|(?:password|token|secret|api[_-]?key)\s*[:=]|\[redacted\]/iu.test(text)) return ''
  const safe = redactString(text, extraSecrets)
  return safe === text ? clipText(singleLine(safe), 96) : ''
}

function shortLabel(id, cwd) {
  const base = cleanStr(cwd).split(/[\\/]/u).filter(Boolean).at(-1)
  const directory = base && !base.startsWith('.') ? clipText(displayLabel(base), 48) : ''
  const code = displayLabel(id).replace(/^(?:session|sess|run|task)[_-]/iu, '').slice(0, 8)
  return [directory, code].filter(Boolean).join(' · ')
}

function attentionStatus(reason) {
  if (reason === 'error' || reason === 'failed') return 'error'
  if (['approval', 'permission', 'request_permission'].includes(reason)) return 'approval'
  return 'attention'
}

function taskDisplay(raw, status = '') {
  const identifier = clipText(displayLabel(raw.identifier), 32)
  const title = clipText(displayLabel(raw.title), identifier ? 93 - identifier.length : 96)
  return {
    title: [...new Set([title, identifier].filter(Boolean))].join(' · ') || shortLabel(raw.taskId || raw.id || raw.sessionId, raw.cwd),
    subtitle: raw.projectName || raw.project?.name || raw.projectSlug || raw.project?.slug,
    status,
  }
}

function sessionDisplay(raw, sid) {
  const session = raw.session || raw.agent?.session || raw.request?.agent?.session
  const title = displayLabel(raw.sessionTitle || session?.header?.title || session?.title)
  const cwd = session?.header?.cwd || session?.cwd || raw.cwd
  return {
    title: title && title !== sid ? title : shortLabel(sid, cwd),
    subtitle: raw.projectName || session?.projectName || raw.projectSlug,
  }
}

function runDisplay(raw, projectSlug, triggerName, status) {
  const title = displayLabel(raw.sessionTitle) || shortLabel(raw.runId || raw.sessionId, raw.cwd)
  const project = clipText(displayLabel(raw.projectName || raw.project?.name || projectSlug), 46)
  const trigger = clipText(displayLabel(triggerName), 46)
  return { title, subtitle: [project, trigger].filter(Boolean).join(' · '), status }
}

export function createEnvelope(input, extraSecrets = []) {
  const raw = isRecord(input) ? input : {}
  const source = singleLine(raw.source || 'event-router') || 'event-router'
  const type = singleLine(raw.type || 'router.event') || 'router.event'
  const entityRef = normalizeEntityRef(raw.entityRef)
  const dedupeKey = singleLine(raw.dedupeKey)
    || buildDedupeKey({ source, type, entityRef, discriminator: raw.discriminator ?? '' })
  const rawHop = raw.hop
  const hop = typeof rawHop === 'number' && Number.isInteger(rawHop) && rawHop >= 0 ? rawHop : 0
  const rawTs = raw.ts
  const ts = typeof rawTs === 'number' && Number.isFinite(rawTs) && rawTs > 0 ? Math.trunc(rawTs) : Date.now()
  const envelope = {
    schemaVersion: ENVELOPE_SCHEMA_VERSION,
    eventId: cleanStr(raw.eventId) || createEventId(),
    type,
    source,
    entityRef,
    ownerDeskId: cleanStr(raw.ownerDeskId) || 'default',
    dedupeKey,
    causationId: cleanStr(raw.causationId) || null,
    correlationId: cleanStr(raw.correlationId) || null,
    hop,
    ts,
    attention: normalizeAttentionLevel(raw.attention, 'digest'),
    summary: clipText(redactString(singleLine(raw.summary || `${source}: ${type}`), extraSecrets), MAX_SUMMARY_LEN),
    payload: clampPayloadObject(raw.payload, extraSecrets),
  }
  if (isRecord(raw.display)) {
    envelope.display = {
      title: displayLabel(raw.display.title, extraSecrets),
      subtitle: displayLabel(raw.display.subtitle, extraSecrets),
      status: ['error', 'approval', 'attention', 'cancelled'].includes(raw.display.status) ? raw.display.status : '',
    }
  }
  return deepFreeze(envelope)
}

export function withEnvelopeUpdates(envelope, patch = {}, extraSecrets = []) {
  return createEnvelope({
    ...envelope,
    ...patch,
    entityRef: patch.entityRef ? { ...envelope.entityRef, ...patch.entityRef } : envelope.entityRef,
    payload: patch.payload ? { ...envelope.payload, ...patch.payload } : envelope.payload,
  }, extraSecrets)
}

export function normalizeTaskBoardStateChanged(raw = {}) {
  const nextState = cleanStr(raw.next?.state)
  const attentionReason = cleanStr(raw.attentionReason || raw.next?.reason)
  const detail = singleLine(raw.detail || raw.next?.detail || '')
  const type = nextState === 'needs_attention'
    ? 'board.session.needs_attention'
    : nextState === 'ready'
      ? 'board.session.ready'
      : 'board.session.state_changed'
  const label = cleanStr(raw.identifier || raw.title || raw.taskId || raw.sessionId) || 'task'
  const summary = type === 'board.session.needs_attention'
    ? `${label} needs attention${attentionReason ? ` (${attentionReason})` : ''}${detail ? `: ${detail}` : ''}`
    : type === 'board.session.ready'
      ? `${label} finished turn and is ready`
      : `${label} state changed to ${nextState || 'unknown'}`
  const entityRef = {
    kind: 'task',
    id: cleanStr(raw.taskId) || null,
    identifier: cleanStr(raw.identifier) || null,
    projectId: cleanStr(raw.projectId) || null,
    sessionId: cleanStr(raw.sessionId) || null,
    stageCategory: cleanStr(raw.stageCategory) || null,
    isDispatched: raw.isDispatched === true,
  }
  return createEnvelope({
    type,
    source: 'task-board',
    entityRef,
    ownerDeskId: cleanStr(raw.deskId) || 'default',
    discriminator: type === 'board.session.needs_attention' ? (attentionReason || 'needs_attention') : (nextState || 'state'),
    ts: raw.ts,
    attention: type === 'board.session.needs_attention' ? 'wake_owner' : type === 'board.session.ready' ? 'digest' : 'silent',
    summary,
    display: taskDisplay(raw, type === 'board.session.needs_attention' ? attentionStatus(attentionReason) : ''),
    payload: {
      title: cleanStr(raw.title) || null,
      prev: raw.prev ?? null,
      next: raw.next ?? null,
      audience: cleanStr(raw.audience) || null,
      attentionReason: attentionReason || null,
      detail: detail || null,
      dispatchedBy: cleanStr(raw.dispatchedBy) || null,
      deskId: cleanStr(raw.deskId) || null,
      dispatchDepth: typeof raw.dispatchDepth === 'number' ? raw.dispatchDepth : null,
      watch: cleanStr(raw.watch) || null,
      frictionSignals: raw.frictionSignals ?? null,
      diagnostics: raw.diagnostics ?? null,
    },
  })
}

export function normalizeTaskBoardCompleted(raw = {}) {
  const outcome = cleanStr(raw.outcome) || 'ready'
  const label = cleanStr(raw.identifier || raw.title || raw.taskId || raw.sessionId) || 'task'
  const entityRef = {
    kind: 'task',
    id: cleanStr(raw.taskId) || null,
    identifier: cleanStr(raw.identifier) || null,
    projectId: cleanStr(raw.projectId) || null,
    sessionId: cleanStr(raw.sessionId) || null,
    stageCategory: cleanStr(raw.stageCategory) || null,
    isDispatched: raw.isDispatched === true,
  }
  return createEnvelope({
    type: 'board.task.completed',
    source: 'task-board',
    entityRef,
    ownerDeskId: cleanStr(raw.deskId) || 'default',
    discriminator: outcome,
    ts: raw.ts,
    attention: outcome === 'error' ? 'wake_owner' : 'digest',
    summary: `${label} completed (${outcome})`,
    display: taskDisplay(raw, ['error', 'failed'].includes(outcome) ? 'error' : ['cancelled', 'canceled'].includes(outcome) ? 'cancelled' : ''),
    payload: {
      title: cleanStr(raw.title) || null,
      outcome,
      dispatchedBy: cleanStr(raw.dispatchedBy) || null,
      deskId: cleanStr(raw.deskId) || null,
      frictionSignals: raw.frictionSignals ?? null,
    },
  })
}

export function normalizeTaskBoardUnblocked(raw = {}) {
  const label = cleanStr(raw.identifier || raw.title || raw.taskId || raw.id) || 'task'
  return createEnvelope({
    type: 'board.task.unblocked',
    display: taskDisplay(raw),
    source: 'task-board',
    entityRef: {
      kind: 'task',
      id: cleanStr(raw.taskId || raw.id) || null,
      identifier: cleanStr(raw.identifier) || null,
      projectId: cleanStr(raw.projectId) || null,
      sessionId: cleanStr(raw.sessionId) || null,
      stageCategory: cleanStr(raw.stageCategory) || 'unstarted',
      isDispatched: false,
    },
    ownerDeskId: cleanStr(raw.deskId) || 'default',
    discriminator: 'unblocked',
    ts: raw.ts,
    attention: 'auto_exec',
    summary: `${label} is now unblocked`,
    payload: {
      title: cleanStr(raw.title) || null,
      unblockedBy: cleanStr(raw.unblockedBy || raw.resolvedTaskId) || null,
    },
  })
}

export function normalizeTaskBoardRoutineDue(raw = {}) {
  const label = cleanStr(raw.title || raw.name || raw.routineId || raw.id) || 'routine'
  return createEnvelope({
    type: 'board.routine.due',
    display: taskDisplay({ title: label, projectName: raw.projectName, projectSlug: raw.projectSlug }),
    source: 'task-board',
    entityRef: {
      kind: 'routine',
      id: cleanStr(raw.routineId || raw.id) || null,
      identifier: label,
      projectId: cleanStr(raw.projectId) || null,
      sessionId: null,
      stageCategory: null,
      isDispatched: false,
    },
    ownerDeskId: cleanStr(raw.deskId) || 'default',
    discriminator: cleanStr(raw.dueKey || raw.nextRunAt) || 'due',
    ts: raw.ts,
    attention: 'digest',
    summary: `Routine due: ${label}`,
    payload: {
      routineId: cleanStr(raw.routineId || raw.id) || null,
      title: label,
      schedule: cleanStr(raw.schedule) || null,
    },
  })
}

function normalizeUnconfirmedPayload(rawValue, uncertain = false) {
  if (Array.isArray(rawValue)) {
    const items = rawValue
      .map(item => singleLine(typeof item === 'string' ? item : (item?.summary || item?.message || item?.name || item?.key || item?.id || '')))
      .filter(Boolean)
      .slice(0, 10)
    if (items.length > 0) return { flag: true, value: items }
    return { flag: uncertain === true, value: uncertain === true }
  }
  const flag = rawValue === true || uncertain === true
  return { flag, value: flag }
}

export function normalizePaseoRunSettled(raw = {}) {
  const status = cleanStr(raw.status) || 'completed'
  const failed = status === 'failed' || status === 'canceled'
  const unconfirmedInfo = normalizeUnconfirmedPayload(raw.unconfirmedOutputs, raw.uncertain === true)
  const type = failed ? 'paseo.run.failed' : 'paseo.run.finished'
  const projectSlug = cleanStr(raw.projectSlug || raw.project?.slug || raw.metadata?.projectSlug) || null
  const trigger = cleanStr(raw.trigger || raw.configuredTriggerName || raw.triggerName) || null
  const triggerName = cleanStr(raw.triggerName || raw.trigger || raw.configuredTriggerName) || null
  const runId = cleanStr(raw.runId) || null
  const cwd = cleanStr(raw.cwd) || null
  const error = cleanStr(raw.error || raw.lastError) || null
  const label = cleanStr(trigger || triggerName || runId || raw.sessionId) || 'paseo-run'
  const summary = singleLine(raw.summary) || `Paseo run ${label}: ${status}`
  return createEnvelope({
    type,
    source: 'paseo-hub',
    entityRef: {
      kind: 'run',
      id: cleanStr(raw.runId || raw.sessionId) || null,
      identifier: label,
      projectId: cleanStr(raw.projectId) || null,
      ...(projectSlug ? { projectSlug } : {}),
      sessionId: cleanStr(raw.sessionId) || null,
      stageCategory: null,
      isDispatched: true,
    },
    discriminator: status,
    ts: raw.ts,
    attention: failed || unconfirmedInfo.flag ? 'wake_owner' : 'digest',
    summary,
    display: runDisplay(raw, projectSlug, triggerName, status === 'canceled' ? 'cancelled' : failed ? 'error' : unconfirmedInfo.flag ? 'attention' : ''),
    payload: {
      runId,
      projectSlug,
      trigger,
      triggerName,
      status,
      cwd,
      turns: typeof raw.turns === 'number' ? raw.turns : 0,
      lastError: cleanStr(raw.lastError || raw.error) || null,
      error,
      summary,
      background: raw.background === true,
      finishedAt: cleanStr(raw.finishedAt) || null,
      unconfirmedOutputs: unconfirmedInfo.value,
    },
  })
}

export function normalizePaseoRunAttention(raw = {}) {
  const projectSlug = cleanStr(raw.projectSlug || raw.project?.slug || raw.metadata?.projectSlug) || null
  const trigger = cleanStr(raw.trigger || raw.configuredTriggerName || raw.triggerName) || null
  const triggerName = cleanStr(raw.triggerName || raw.trigger || raw.configuredTriggerName) || null
  const runId = cleanStr(raw.runId) || null
  const cwd = cleanStr(raw.cwd) || null
  const error = cleanStr(raw.error || raw.lastError) || null
  const unconfirmedInfo = normalizeUnconfirmedPayload(raw.unconfirmedOutputs, raw.uncertain === true)
  const label = cleanStr(trigger || triggerName || runId || raw.sessionId) || 'paseo-run'
  const kind = cleanStr(raw.kind) || 'approval'
  const summary = singleLine(raw.summary) || `Paseo run ${label} waiting for ${kind}`
  return createEnvelope({
    type: 'paseo.run.attention',
    display: runDisplay(raw, projectSlug, triggerName, attentionStatus(kind)),
    source: 'paseo-hub',
    entityRef: {
      kind: 'run',
      id: cleanStr(raw.runId || raw.sessionId) || null,
      identifier: label,
      projectId: cleanStr(raw.projectId) || null,
      ...(projectSlug ? { projectSlug } : {}),
      sessionId: cleanStr(raw.sessionId) || null,
      stageCategory: null,
      isDispatched: true,
    },
    discriminator: cleanStr(raw.requestId || kind) || 'attention',
    ts: raw.ts,
    attention: 'wake_owner',
    summary,
    payload: {
      runId,
      projectSlug,
      trigger,
      triggerName,
      cwd,
      error,
      summary,
      unconfirmedOutputs: unconfirmedInfo.value,
      kind,
      requestId: cleanStr(raw.requestId) || null,
      toolName: cleanStr(raw.toolName) || null,
      title: cleanStr(raw.title) || null,
      reason: cleanStr(raw.reason) || null,
      detail: cleanStr(raw.detail) || null,
    },
  })
}

export function normalizeCosDeskMail(raw = {}) {
  const id = cleanStr(raw.id || raw.mailId) || createEventId('mail')
  const fromDeskId = cleanStr(raw.fromDeskId) || null
  const fromDeskName = cleanStr(raw.fromDeskName) || null
  const toDeskId = cleanStr(raw.toDeskId || raw.deskId) || 'default'
  const toDeskName = cleanStr(raw.toDeskName) || null
  const kind = cleanStr(raw.kind || raw.mailKind) || 'fyi'
  const subject = singleLine(raw.subject || raw.title || '')
  const fromLabel = fromDeskName || fromDeskId || 'unknown'
  const toLabel = toDeskName || toDeskId
  const rawHop = raw.hop
  const hop = typeof rawHop === 'number' && Number.isInteger(rawHop) && rawHop >= 0 ? rawHop : 1
  const refs = isRecord(raw.refs) ? raw.refs : null
  const firstTaskId = Array.isArray(refs?.taskIds) ? cleanStr(refs.taskIds[0]) : ''
  const summary = singleLine(raw.summary) || `[${kind}] ${fromLabel} -> ${toLabel}${subject ? `: ${subject}` : ''}`
  return createEnvelope({
    eventId: `evt_cos_mail_${id}`,
    type: 'chief-of-staff/desk-mail',
    source: 'chief-of-staff',
    entityRef: {
      kind: 'desk_mail',
      id,
      identifier: firstTaskId || cleanStr(raw.identifier) || null,
      projectId: cleanStr(raw.projectId) || null,
      sessionId: cleanStr(raw.sessionId) || null,
      stageCategory: null,
      isDispatched: false,
    },
    ownerDeskId: toDeskId,
    dedupeKey: `cos:desk-mail:${id}`,
    causationId: cleanStr(raw.replyToId) || null,
    correlationId: cleanStr(raw.threadId) || id,
    hop,
    ts: raw.ts,
    attention: kind === 'escalation' ? 'wake_owner' : 'digest',
    summary,
    payload: {
      id,
      mailId: id,
      fromDeskId,
      fromDeskName,
      toDeskId,
      toDeskName,
      kind,
      subject,
      hop,
      replyToId: cleanStr(raw.replyToId) || null,
      threadId: cleanStr(raw.threadId) || id,
      delivery: cleanStr(raw.delivery) || 'inbox',
      effectiveDelivery: cleanStr(raw.effectiveDelivery) || 'inbox',
      ...(cleanStr(raw.downgradeReason) ? { downgradeReason: cleanStr(raw.downgradeReason) } : {}),
      ...(refs ? { refs } : {}),
    },
  })
}

export function isArtifactId(value) {
  return typeof value === 'string' && /^[\w-]{1,160}$/u.test(value)
}

export function normalizeArtifactSubmitted(raw) {
  if (!isArtifactId(raw?.artifactId)) return null
  const { artifactId, rev } = raw
  const title = singleLine(raw.title) || artifactId
  return createEnvelope({
    type: 'artifacts.submitted',
    source: 'artifacts',
    entityRef: {
      kind: 'artifact',
      id: artifactId,
      identifier: artifactId,
      sessionId: cleanStr(raw.sessionId) || null,
    },
    dedupeKey: `artifacts:submitted:${artifactId}:${rev ?? ''}`,
    attention: 'digest',
    summary: `Artifact submitted for review: ${title}`,
    display: { title },
    payload: { artifactId, title, rev },
  })
}

export function normalizeAcpInteraction(eventKind, raw = {}) {
  const isClose = eventKind === 'close' || eventKind === 'acp-workbench/interaction-close'
  const type = isClose ? 'acp.interaction.close' : 'acp.interaction.open'
  const acpSession = isRecord(raw.session) ? raw.session : {}
  const interaction = isRecord(raw.interaction) ? raw.interaction : {}
  const nativeSid = cleanStr(acpSession.native?.rootSessionId || acpSession.native?.sessionId || '')
  const sid = nativeSid || cleanStr(acpSession.id)
  const label = cleanStr(acpSession.title || acpSession.providerId || sid) || 'ACP'
  const kind = cleanStr(interaction.kind) || 'interaction'
  const params = isRecord(interaction.params) ? interaction.params : {}
  const detail = singleLine(
    params.toolCall?.title
    || params.toolCall?.name
    || params.message
    || params.title
    || params.questions?.[0]?.question
    || '',
  )
  return createEnvelope({
    type,
    source: 'acp-workbench',
    display: { ...sessionDisplay(raw, sid), status: isClose ? '' : attentionStatus(kind) },
    entityRef: {
      kind: 'session',
      id: cleanStr(raw.id || acpSession.id) || null,
      identifier: label,
      projectId: null,
      sessionId: sid || null,
      stageCategory: null,
      isDispatched: false,
    },
    discriminator: cleanStr(raw.id || kind) || (isClose ? 'close' : 'open'),
    attention: isClose ? 'auto_exec' : 'wake_owner',
    summary: isClose
      ? `ACP interaction resolved: ${label}`
      : `ACP ${kind} needed on ${label}${detail ? `: ${detail}` : ''}`,
    payload: {
      interactionId: cleanStr(raw.id) || null,
      kind,
      providerId: cleanStr(acpSession.providerId) || null,
      title: cleanStr(acpSession.title) || null,
      detail: detail || null,
    },
  })
}

export function normalizeHerdrEvent(eventKind, raw = {}) {
  const isClear = eventKind === 'clear' || eventKind === 'herdr/attention-clear'
  const type = isClear ? 'herdr.attention.clear' : 'herdr.attention'
  const addr = cleanStr(raw.address)
  const label = cleanStr(raw.title || addr || 'herdr')
  const state = cleanStr(raw.state) || (isClear ? 'cleared' : 'blocked')
  const msg = singleLine(raw.message || '')
  return createEnvelope({
    type,
    source: 'herdr',
    entityRef: {
      kind: 'terminal',
      id: addr || cleanStr(raw.id) || null,
      identifier: label,
      projectId: null,
      sessionId: cleanStr(raw.sessionId) || null,
      stageCategory: null,
      isDispatched: false,
    },
    discriminator: cleanStr(raw.id || state) || (isClear ? 'clear' : 'attention'),
    attention: isClear ? 'auto_exec' : 'wake_owner',
    summary: isClear
      ? `Herdr terminal cleared: ${label}`
      : `Herdr terminal ${state}: ${label}${msg ? ` · ${msg}` : ''}`,
    payload: {
      id: cleanStr(raw.id) || null,
      address: addr || null,
      state,
      kind: cleanStr(raw.kind) || null,
      machine: cleanStr(raw.machine) || null,
      cwd: cleanStr(raw.cwd) || null,
      message: msg || null,
      reason: cleanStr(raw.reason) || null,
    },
  })
}

export function normalizeSessionLifecycleEvent(eventKind, raw = {}) {
  const sid = cleanStr(raw.sessionId)
  const display = sessionDisplay(raw, sid)
  if (eventKind === 'attention/open') {
    const kind = cleanStr(raw.kind || raw.reason) || 'approval'
    const detail = singleLine(raw.detail || '')
    return createEnvelope({
      type: 'session.attention.open',
      display: { ...display, status: attentionStatus(kind) },
      source: 'session-lifecycle',
      entityRef: {
        kind: 'session',
        id: sid || null,
        identifier: sid || 'session',
        projectId: null,
        sessionId: sid || null,
        stageCategory: null,
        isDispatched: false,
      },
      discriminator: cleanStr(raw.key || kind) || 'open',
      attention: 'wake_owner',
      summary: detail ? `Session ${sid || 'active'}: ${detail}` : `Session ${sid || 'active'} needs ${kind}`,
      payload: {
        key: cleanStr(raw.key) || null,
        kind,
        detail: detail || null,
        toolName: cleanStr(raw.request?.toolName) || null,
      },
    })
  }
  if (eventKind === 'attention/close') {
    return createEnvelope({
      type: 'session.attention.close',
      display,
      source: 'session-lifecycle',
      entityRef: {
        kind: 'session',
        id: sid || null,
        identifier: sid || 'session',
        projectId: null,
        sessionId: sid || null,
        stageCategory: null,
        isDispatched: false,
      },
      discriminator: cleanStr(raw.key || raw.kind) || 'close',
      attention: 'auto_exec',
      summary: `Session ${sid || 'active'} attention cleared`,
      payload: {
        key: cleanStr(raw.key) || null,
        kind: cleanStr(raw.kind) || null,
        remaining: typeof raw.remaining === 'number' ? raw.remaining : 0,
      },
    })
  }
  if (eventKind === 'turn/error') {
    const detail = singleLine(raw.detail || raw.payload?.error?.message || '')
    return createEnvelope({
      type: 'session.turn.error',
      display: { ...display, status: 'error' },
      source: 'session-lifecycle',
      entityRef: {
        kind: 'session',
        id: sid || null,
        identifier: sid || 'session',
        projectId: null,
        sessionId: sid || null,
        stageCategory: null,
        isDispatched: false,
      },
      discriminator: `err:${raw.turn ?? ''}:${raw.step ?? ''}`,
      attention: 'wake_owner',
      summary: detail ? `Session ${sid || 'active'} error: ${detail}` : `Session ${sid || 'active'} turn failed`,
      payload: {
        turn: typeof raw.turn === 'number' ? raw.turn : null,
        step: typeof raw.step === 'number' ? raw.step : null,
        detail: detail || null,
      },
    })
  }
  if (eventKind === 'turn/start') {
    return createEnvelope({
      type: 'session.turn.start',
      display,
      source: 'session-lifecycle',
      entityRef: {
        kind: 'session',
        id: sid || null,
        identifier: sid || 'session',
        projectId: null,
        sessionId: sid || null,
        stageCategory: null,
        isDispatched: false,
      },
      discriminator: `start:${raw.epoch ?? ''}`,
      attention: 'silent',
      summary: `Session ${sid || 'active'} turn started`,
      payload: { epoch: typeof raw.epoch === 'number' ? raw.epoch : null },
    })
  }
  return createEnvelope({
    type: 'session.turn.ready',
    display,
    source: 'session-lifecycle',
    entityRef: {
      kind: 'session',
      id: sid || null,
      identifier: sid || 'session',
      projectId: null,
      sessionId: sid || null,
      stageCategory: null,
      isDispatched: false,
    },
    discriminator: `ready:${raw.event?.seq ?? raw.epoch ?? ''}`,
    attention: 'digest',
    summary: `Session ${sid || 'active'} turn ready`,
    payload: {
      epoch: typeof raw.epoch === 'number' ? raw.epoch : null,
      deferredFromSubagents: raw.deferredFromSubagents === true,
    },
  })
}

export function normalizeOwnerNotice(raw = {}) {
  const rawSeverity = cleanStr(raw.severity).toLowerCase()
  const severity = ['critical', 'warning', 'info'].includes(rawSeverity) ? rawSeverity : 'warning'
  const rawDelivery = cleanStr(raw.delivery).toLowerCase()
  const delivery = ['none', 'dsh_only', 'dsh_then_bark', 'both'].includes(rawDelivery)
    ? rawDelivery
    : (severity === 'critical' ? 'both' : severity === 'warning' ? 'dsh_only' : 'none')
  const source = singleLine(raw.source || raw.origin || 'agent') || 'agent'
  const title = clipText(redactString(singleLine(raw.title || 'DSH Notice')), 96) || 'DSH Notice'
  const summary = clipText(redactString(singleLine(raw.summary || title)), MAX_SUMMARY_LEN)
  const sessionId = cleanStr(raw.sessionId) || null
  const taskId = cleanStr(raw.taskId) || null
  const artifactId = isArtifactId(raw.artifactId) ? raw.artifactId : null
  const terminalAddress = cleanStr(raw.terminalAddress || raw.address) || null
  const identifier = cleanStr(raw.identifier) || title
  const kind = artifactId ? 'artifact' : taskId ? 'task' : terminalAddress ? 'terminal' : sessionId ? 'session' : 'notice'
  const id = artifactId || taskId || terminalAddress || sessionId || cleanStr(raw.id) || null
  const rawDedupe = cleanStr(raw.dedupeKey)
  return createEnvelope({
    type: 'owner.notice',
    source,
    ownerDeskId: cleanStr(raw.ownerDeskId || raw.deskId) || 'default',
    correlationId: cleanStr(raw.correlationId) || null,
    hop: typeof raw.hop === 'number' ? raw.hop : 0,
    ...(rawDedupe ? { dedupeKey: rawDedupe } : {}),
    discriminator: rawDedupe || `${severity}:${title.slice(0, 64)}`,
    ts: raw.ts,
    attention: severity === 'critical' || delivery === 'both' || delivery === 'dsh_then_bark' ? 'wake_owner' : 'digest',
    summary,
    display: {
      title,
      subtitle: summary !== title ? summary : '',
      status: severity === 'critical' ? 'error' : 'attention',
    },
    entityRef: {
      kind,
      id,
      identifier,
      projectId: cleanStr(raw.projectId) || null,
      sessionId,
      ...(taskId ? { taskId } : {}),
      stageCategory: null,
      isDispatched: false,
    },
    payload: {
      title,
      severity,
      delivery,
      forceShow: raw.forceShow === true,
      ...(artifactId ? { artifactId } : {}),
      ...(taskId ? { taskId } : {}),
      ...(terminalAddress ? { address: terminalAddress } : {}),
      ...(cleanStr(raw.origin) ? { origin: cleanStr(raw.origin) } : {}),
    },
  })
}
