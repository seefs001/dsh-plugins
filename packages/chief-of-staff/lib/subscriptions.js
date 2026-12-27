import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const SUBSCRIPTION_SOURCES = [
  'github_pr',
  'github_ci',
  'github_issue',
  'webhook',
  'router_event',
  'paseo_trigger',
]
export const SUBSCRIPTION_ACTIONS = ['notify_desk', 'wake_once', 'create_task']
export const SUBSCRIPTION_STATUSES = ['pending_approval', 'active', 'paused']
export const MAX_DESK_SUBSCRIPTIONS = 24
export const MAX_WEBHOOK_AUDIT_ENTRIES = 200
export const WEBHOOK_REPLAY_WINDOW_SEC = 300
export const WEBHOOK_SIGNATURE_HEADER = 'X-DSH-Signature'
export const WEBHOOK_TIMESTAMP_HEADER = 'X-DSH-Timestamp'
export const SUBSCRIPTION_ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/

const cleanStr = (v, max = 240) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

const cleanList = (raw, maxItems = 16, maxLen = 80) => {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const out = []
  for (const item of raw) {
    const s = cleanStr(item, maxLen)
    if (!s || seen.has(s)) continue
    seen.add(s)
    out.push(s)
    if (out.length >= maxItems) break
  }
  return out
}

export function generateWebhookToken() {
  return randomBytes(24).toString('base64url')
}

export function generateWebhookSecret() {
  return randomBytes(32).toString('base64url')
}

export function hashWebhookToken(token) {
  return createHash('sha256').update(String(token ?? '')).digest('hex')
}

export function verifyWebhookToken(token, storedHash) {
  if (typeof token !== 'string' || !token || typeof storedHash !== 'string' || storedHash.length !== 64) {
    return false
  }
  const actual = Buffer.from(hashWebhookToken(token), 'hex')
  const expected = Buffer.from(storedHash, 'hex')
  if (actual.length !== expected.length) return false
  return timingSafeEqual(actual, expected)
}

function timingSafeEqualBuf(actual, expected) {
  if (!Buffer.isBuffer(actual) || !Buffer.isBuffer(expected) || actual.length === 0 || actual.length !== expected.length) {
    return false
  }
  return timingSafeEqual(actual, expected)
}

function readSingleHeader(headers, lowerName) {
  if (!headers || typeof headers !== 'object') return ''
  const raw = headers[lowerName]
  if (typeof raw === 'string') return raw.trim()
  if (Array.isArray(raw) && raw.length === 1 && typeof raw[0] === 'string') return raw[0].trim()
  return ''
}

function parseEpochSeconds(raw) {
  if (typeof raw !== 'string' || !/^\d{10}$/.test(raw)) return null
  const val = Number(raw)
  return Number.isSafeInteger(val) ? val : null
}

function decodeSha256HexHeader(raw) {
  if (typeof raw !== 'string') return null
  const m = /^sha256=([0-9a-f]{64})$/i.exec(raw.trim())
  if (!m) return null
  return Buffer.from(m[1], 'hex')
}

export function computeDshWebhookSignature(secret, timestampSec, rawBody) {
  const rawBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody ?? ''), 'utf8')
  const digest = createHmac('sha256', String(secret ?? ''))
    .update(`${timestampSec}.`, 'utf8')
    .update(rawBuf)
    .digest('hex')
  return `sha256=${digest}`
}

export function detectInboundWebhookScheme(headers = {}) {
  if (readSingleHeader(headers, 'x-dsh-signature') || readSingleHeader(headers, 'x-dsh-timestamp')) {
    return 'dsh-hmac-sha256'
  }
  if (readSingleHeader(headers, 'webhook-signature') || readSingleHeader(headers, 'webhook-timestamp') || readSingleHeader(headers, 'webhook-id')) {
    return 'standard-webhooks-v1'
  }
  if (readSingleHeader(headers, 'x-hub-signature-256')) {
    return 'github-hmac-sha256'
  }
  return 'none'
}

export function verifyInboundWebhookSignature({
  secret,
  rawBody,
  headers = {},
  nowSec = Math.floor(Date.now() / 1000),
  windowSec = WEBHOOK_REPLAY_WINDOW_SEC,
} = {}) {
  const rawBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody ?? ''), 'utf8')
  const dshSig = readSingleHeader(headers, 'x-dsh-signature')
  const dshTsRaw = readSingleHeader(headers, 'x-dsh-timestamp')
  if (dshSig || dshTsRaw) {
    if (!dshSig || !dshTsRaw) {
      return { ok: false, scheme: 'dsh-hmac-sha256', reason: 'missing_signature', timestampSec: null, replayKey: null, deliveryId: null }
    }
    const ts = parseEpochSeconds(dshTsRaw)
    if (ts === null) {
      return { ok: false, scheme: 'dsh-hmac-sha256', reason: 'invalid_timestamp', timestampSec: null, replayKey: null, deliveryId: null }
    }
    if (Math.abs(nowSec - ts) > windowSec) {
      return { ok: false, scheme: 'dsh-hmac-sha256', reason: 'timestamp_expired', timestampSec: ts, replayKey: null, deliveryId: null }
    }
    const provided = decodeSha256HexHeader(dshSig)
    if (!provided) {
      return { ok: false, scheme: 'dsh-hmac-sha256', reason: 'invalid_signature', timestampSec: ts, replayKey: null, deliveryId: null }
    }
    if (typeof secret !== 'string' || !secret) {
      return { ok: false, scheme: 'dsh-hmac-sha256', reason: 'secret_not_configured', timestampSec: ts, replayKey: null, deliveryId: null }
    }
    const expected = createHmac('sha256', secret).update(`${ts}.`, 'utf8').update(rawBuf).digest()
    if (!timingSafeEqualBuf(provided, expected)) {
      return { ok: false, scheme: 'dsh-hmac-sha256', reason: 'invalid_signature', timestampSec: ts, replayKey: null, deliveryId: null }
    }
    const deliveryId = cleanStr(readSingleHeader(headers, 'x-dsh-delivery'), 64) || null
    return {
      ok: true,
      scheme: 'dsh-hmac-sha256',
      reason: 'verified',
      timestampSec: ts,
      replayKey: `dsh:${ts}:${provided.toString('hex')}`,
      deliveryId,
    }
  }

  const stdSig = readSingleHeader(headers, 'webhook-signature')
  const stdTsRaw = readSingleHeader(headers, 'webhook-timestamp')
  const stdId = readSingleHeader(headers, 'webhook-id')
  if (stdSig || stdTsRaw || stdId) {
    if (!stdSig || !stdTsRaw || !stdId) {
      return { ok: false, scheme: 'standard-webhooks-v1', reason: 'missing_signature', timestampSec: null, replayKey: null, deliveryId: null }
    }
    const ts = parseEpochSeconds(stdTsRaw)
    if (ts === null) {
      return { ok: false, scheme: 'standard-webhooks-v1', reason: 'invalid_timestamp', timestampSec: null, replayKey: null, deliveryId: cleanStr(stdId, 64) || null }
    }
    if (Math.abs(nowSec - ts) > windowSec) {
      return { ok: false, scheme: 'standard-webhooks-v1', reason: 'timestamp_expired', timestampSec: ts, replayKey: null, deliveryId: cleanStr(stdId, 64) || null }
    }
    if (typeof secret !== 'string' || !secret) {
      return { ok: false, scheme: 'standard-webhooks-v1', reason: 'secret_not_configured', timestampSec: ts, replayKey: null, deliveryId: cleanStr(stdId, 64) || null }
    }
    const keyBytes = secret.startsWith('whsec_')
      ? Buffer.from(secret.slice(6), 'base64')
      : Buffer.from(secret, 'utf8')
    if (keyBytes.length === 0) {
      return { ok: false, scheme: 'standard-webhooks-v1', reason: 'secret_not_configured', timestampSec: ts, replayKey: null, deliveryId: cleanStr(stdId, 64) || null }
    }
    const expected = createHmac('sha256', keyBytes).update(`${stdId}.${ts}.`, 'utf8').update(rawBuf).digest()
    const parts = stdSig.split(/\s+/).filter(Boolean).slice(0, 8)
    let matched = false
    for (const part of parts) {
      const m = /^v1,([A-Za-z0-9+/=]+)$/.exec(part)
      if (!m) continue
      const provided = Buffer.from(m[1], 'base64')
      if (timingSafeEqualBuf(provided, expected)) {
        matched = true
        break
      }
    }
    if (!matched) {
      return { ok: false, scheme: 'standard-webhooks-v1', reason: 'invalid_signature', timestampSec: ts, replayKey: null, deliveryId: cleanStr(stdId, 64) || null }
    }
    return {
      ok: true,
      scheme: 'standard-webhooks-v1',
      reason: 'verified',
      timestampSec: ts,
      replayKey: `std:${stdId}`,
      deliveryId: cleanStr(stdId, 64) || null,
    }
  }

  const hubSig = readSingleHeader(headers, 'x-hub-signature-256')
  if (hubSig) {
    const ghDelivery = cleanStr(readSingleHeader(headers, 'x-github-delivery'), 64) || null
    const provided = decodeSha256HexHeader(hubSig)
    if (!provided) {
      return { ok: false, scheme: 'github-hmac-sha256', reason: 'invalid_signature', timestampSec: null, replayKey: null, deliveryId: ghDelivery }
    }
    if (typeof secret !== 'string' || !secret) {
      return { ok: false, scheme: 'github-hmac-sha256', reason: 'secret_not_configured', timestampSec: null, replayKey: null, deliveryId: ghDelivery }
    }
    const expected = createHmac('sha256', secret).update(rawBuf).digest()
    if (!timingSafeEqualBuf(provided, expected)) {
      return { ok: false, scheme: 'github-hmac-sha256', reason: 'invalid_signature', timestampSec: null, replayKey: null, deliveryId: ghDelivery }
    }
    return {
      ok: true,
      scheme: 'github-hmac-sha256',
      reason: 'verified',
      timestampSec: null,
      replayKey: ghDelivery ? `gh:${ghDelivery}` : null,
      deliveryId: ghDelivery,
    }
  }

  return { ok: false, scheme: 'none', reason: 'missing_signature', timestampSec: null, replayKey: null, deliveryId: null }
}

export function redactRemoteAddr(rawAddr) {
  if (typeof rawAddr !== 'string') return 'unknown'
  const clean = rawAddr.trim().replace(/^::ffff:/i, '')
  if (!clean) return 'unknown'
  if (clean === '127.0.0.1' || clean === '::1' || clean === 'localhost') return clean
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(clean)
  if (v4) return `${v4[1]}.${v4[2]}.x.x`
  if (clean.includes(':')) {
    const segs = clean.split(':').filter(Boolean).slice(0, 2)
    return segs.length > 0 ? `${segs.join(':')}::*` : 'ipv6:*'
  }
  return 'redacted'
}

export function redactUserAgent(rawUa) {
  if (typeof rawUa !== 'string') return 'unknown'
  const stripped = rawUa
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/(?:bearer|token|secret|key|auth)[\s:=]+\S+/gi, '[redacted]')
    .trim()
    .slice(0, 64)
  return stripped || 'unknown'
}

const AUDIT_OUTCOMES = new Set(['accepted', 'ignored', 'rejected'])
const AUDIT_SCHEMES = new Set(['dsh-hmac-sha256', 'standard-webhooks-v1', 'github-hmac-sha256', 'none'])

export function normalizeWebhookAuditEntry(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const outcome = AUDIT_OUTCOMES.has(raw.outcome) ? raw.outcome : 'rejected'
  const signatureScheme = AUDIT_SCHEMES.has(raw.signatureScheme) ? raw.signatureScheme : 'none'
  const httpStatus = Number.isInteger(raw.httpStatus) && raw.httpStatus >= 100 && raw.httpStatus <= 599 ? raw.httpStatus : 500
  const bodyBytes = Number.isInteger(raw.bodyBytes) && raw.bodyBytes >= 0 ? raw.bodyBytes : 0
  return {
    id: cleanStr(raw.id, 48) || `wha_${Date.now().toString(36)}`,
    timestamp: Number.isInteger(raw.timestamp) ? raw.timestamp : Date.now(),
    outcome,
    reason: cleanStr(raw.reason, 64) || 'error',
    httpStatus,
    method: cleanStr(raw.method, 16) || 'POST',
    path: cleanStr(raw.path, 96) || '/chief-of-staff/webhook',
    deskId: cleanStr(raw.deskId, 48) || null,
    subscriptionId: cleanStr(raw.subscriptionId, 48) || null,
    signatureScheme,
    bodyBytes,
    remoteSummary: cleanStr(raw.remoteSummary, 64) || 'unknown',
    uaSummary: cleanStr(raw.uaSummary, 64) || 'unknown',
    deliveryId: cleanStr(raw.deliveryId, 64) || null,
    matched: typeof raw.matched === 'boolean' ? raw.matched : null,
    delivered: typeof raw.delivered === 'boolean' ? raw.delivered : null,
  }
}

export function normalizeSubscriptionFilter(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const repo = cleanStr(src.repo, 160)
  const branch = cleanStr(src.branch, 120)
  const triggerName = cleanStr(src.triggerName, 80)
  const eventTypes = cleanList(src.eventTypes, 16, 80)
  const labels = cleanList(src.labels, 16, 60)
  const containsText = cleanStr(src.containsText, 120)
  const onlyFailing = src.onlyFailing === true
  const out = {}
  if (repo) out.repo = repo
  if (branch) out.branch = branch
  if (triggerName) out.triggerName = triggerName
  if (eventTypes.length > 0) out.eventTypes = eventTypes
  if (labels.length > 0) out.labels = labels
  if (containsText) out.containsText = containsText
  if (onlyFailing) out.onlyFailing = true
  return out
}

export function normalizeSubscription(raw, deskId = 'default') {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const id = cleanStr(raw.id, 48).toLowerCase()
  if (!id || !SUBSCRIPTION_ID_RE.test(id)) return null
  const source = SUBSCRIPTION_SOURCES.includes(raw.source) ? raw.source : null
  if (!source) return null
  const action = SUBSCRIPTION_ACTIONS.includes(raw.action) ? raw.action : 'notify_desk'
  const status = SUBSCRIPTION_STATUSES.includes(raw.status) ? raw.status : 'pending_approval'
  const now = Date.now()
  return {
    id,
    deskId: cleanStr(raw.deskId, 48) || deskId,
    name: cleanStr(raw.name, 100) || `${source}:${id}`,
    source,
    status,
    action,
    filter: normalizeSubscriptionFilter(raw.filter),
    instruction: cleanStr(raw.instruction, 1000),
    grantId: cleanStr(raw.grantId, 80) || null,
    createdBy: cleanStr(raw.createdBy, 32) || 'agent',
    webhookTokenHash: typeof raw.webhookTokenHash === 'string' && raw.webhookTokenHash.length === 64
      ? raw.webhookTokenHash
      : null,
    webhookSecretConfigured: raw.webhookSecretConfigured === true,
    webhookSecretUpdatedAt: Number.isInteger(raw.webhookSecretUpdatedAt) ? raw.webhookSecretUpdatedAt : null,
    createdAt: Number.isInteger(raw.createdAt) ? raw.createdAt : now,
    updatedAt: Number.isInteger(raw.updatedAt) ? raw.updatedAt : now,
    lastTriggeredAt: Number.isInteger(raw.lastTriggeredAt) ? raw.lastTriggeredAt : null,
    triggerCount: Number.isInteger(raw.triggerCount) && raw.triggerCount >= 0 ? raw.triggerCount : 0,
    lastError: cleanStr(raw.lastError, 240) || null,
  }
}

export function matchEventToSubscription(sub, event = {}) {
  if (!sub || sub.status !== 'active') return false
  const f = sub.filter ?? {}
  if (sub.source !== event.source) return false
  if (f.repo) {
    const evRepo = cleanStr(event.repo, 160).toLowerCase()
    const want = f.repo.toLowerCase()
    if (!evRepo || (evRepo !== want && !evRepo.endsWith(`/${want}`))) return false
  }
  if (f.branch) {
    const evBranch = cleanStr(event.branch, 120)
    if (!evBranch || evBranch !== f.branch) return false
  }
  if (f.triggerName) {
    const evTrig = cleanStr(event.triggerName, 80)
    if (!evTrig || evTrig !== f.triggerName) return false
  }
  if (Array.isArray(f.eventTypes) && f.eventTypes.length > 0) {
    const evType = cleanStr(event.eventType, 80)
    const matched = f.eventTypes.some(pat => {
      if (pat.endsWith('*')) return evType.startsWith(pat.slice(0, -1))
      return evType === pat
    })
    if (!matched) return false
  }
  if (Array.isArray(f.labels) && f.labels.length > 0) {
    const evLabels = new Set((Array.isArray(event.labels) ? event.labels : []).map(l => String(l).toLowerCase()))
    const hasOne = f.labels.some(l => evLabels.has(l.toLowerCase()))
    if (!hasOne) return false
  }
  if (f.onlyFailing && event.checksFailed !== true) return false
  if (f.containsText) {
    const hay = `${event.title ?? ''} ${event.summary ?? ''} ${event.body ?? ''}`.toLowerCase()
    if (!hay.includes(f.containsText.toLowerCase())) return false
  }
  return true
}

export function diffGithubOverviewForSubscriptions(prevSnapshot, nextOverview, repoKey) {
  const prev = prevSnapshot && typeof prevSnapshot === 'object' ? prevSnapshot : { prs: {}, issues: {} }
  const nextPrs = {}
  const nextIssues = {}
  const events = []
  const prs = Array.isArray(nextOverview?.pullRequests) ? nextOverview.pullRequests : []
  for (const pr of prs) {
    const num = Number.isInteger(pr?.number) ? pr.number : null
    if (num == null) continue
    const key = String(num)
    const checksStatus = cleanStr(pr.checksStatus ?? pr.statusCheckRollup?.state ?? pr.ciState ?? '', 40).toLowerCase()
    const reviewDecision = cleanStr(pr.reviewDecision ?? '', 40).toUpperCase()
    const state = cleanStr(pr.state ?? 'OPEN', 24).toUpperCase()
    const updatedAt = cleanStr(pr.updatedAt ?? '', 48)
    const branch = cleanStr(pr.headRefName ?? pr.head?.ref ?? '', 120)
    const labels = Array.isArray(pr.labels)
      ? pr.labels.map(l => (typeof l === 'string' ? l : l?.name)).filter(Boolean)
      : []
    const sig = `${state}|${checksStatus}|${reviewDecision}|${updatedAt}`
    nextPrs[key] = { sig, checksStatus, reviewDecision, state }
    const old = prev.prs?.[key]
    if (!old) {
      events.push({
        source: 'github_pr',
        eventType: 'pr.opened',
        repo: repoKey,
        branch,
        labels,
        number: num,
        title: cleanStr(pr.title, 180) || `PR #${num}`,
        url: cleanStr(pr.url, 320),
        summary: `New PR #${num} in ${repoKey}: ${cleanStr(pr.title, 140)}`,
        checksFailed: checksStatus === 'failure' || checksStatus === 'error' || checksStatus === 'failed',
        dedupeKey: `gh:pr:${repoKey}#${num}:open`,
      })
    } else if (old.sig !== sig) {
      const nowFailing = checksStatus === 'failure' || checksStatus === 'error' || checksStatus === 'failed'
      const wasFailing = old.checksStatus === 'failure' || old.checksStatus === 'error' || old.checksStatus === 'failed'
      if (nowFailing && !wasFailing) {
        events.push({
          source: 'github_ci',
          eventType: 'ci.failed',
          repo: repoKey,
          branch,
          labels,
          number: num,
          title: cleanStr(pr.title, 180) || `PR #${num}`,
          url: cleanStr(pr.url, 320),
          summary: `CI failed on PR #${num} (${branch || repoKey}): ${cleanStr(pr.title, 140)}`,
          checksFailed: true,
          dedupeKey: `gh:ci:${repoKey}#${num}:${updatedAt || sig}`,
        })
      }
      if (reviewDecision && reviewDecision !== old.reviewDecision) {
        events.push({
          source: 'github_pr',
          eventType: `pr.review.${reviewDecision.toLowerCase()}`,
          repo: repoKey,
          branch,
          labels,
          number: num,
          title: cleanStr(pr.title, 180) || `PR #${num}`,
          url: cleanStr(pr.url, 320),
          summary: `PR #${num} review status changed to ${reviewDecision}: ${cleanStr(pr.title, 140)}`,
          checksFailed: nowFailing,
          dedupeKey: `gh:pr:${repoKey}#${num}:rev:${reviewDecision}`,
        })
      }
    }
  }

  const issues = Array.isArray(nextOverview?.issues) ? nextOverview.issues : []
  for (const issue of issues) {
    const num = Number.isInteger(issue?.number) ? issue.number : null
    if (num == null) continue
    const key = String(num)
    const state = cleanStr(issue.state ?? 'OPEN', 24).toUpperCase()
    const labels = Array.isArray(issue.labels)
      ? issue.labels.map(l => (typeof l === 'string' ? l : l?.name)).filter(Boolean)
      : []
    nextIssues[key] = { state }
    if (!prev.issues?.[key] && state === 'OPEN') {
      events.push({
        source: 'github_issue',
        eventType: 'issue.opened',
        repo: repoKey,
        labels,
        number: num,
        title: cleanStr(issue.title, 180) || `Issue #${num}`,
        url: cleanStr(issue.url, 320),
        summary: `New issue #${num} in ${repoKey}: ${cleanStr(issue.title, 140)}`,
        dedupeKey: `gh:issue:${repoKey}#${num}:open`,
      })
    }
  }

  return {
    nextSnapshot: { prs: nextPrs, issues: nextIssues, capturedAt: Date.now() },
    events: prevSnapshot ? events : [],
  }
}

export function summarizeSubscription(sub) {
  const f = sub.filter ?? {}
  const scopeParts = []
  if (f.repo) scopeParts.push(f.repo)
  if (f.branch) scopeParts.push(`branch:${f.branch}`)
  if (f.triggerName) scopeParts.push(`trigger:${f.triggerName}`)
  if (Array.isArray(f.eventTypes) && f.eventTypes.length > 0) scopeParts.push(f.eventTypes.join(','))
  if (Array.isArray(f.labels) && f.labels.length > 0) scopeParts.push(`labels:${f.labels.join(',')}`)
  return {
    id: sub.id,
    deskId: sub.deskId,
    name: sub.name,
    source: sub.source,
    status: sub.status,
    action: sub.action,
    scopeLabel: scopeParts.join(' · ') || sub.source,
    instruction: sub.instruction,
    grantId: sub.grantId,
    hasWebhookToken: Boolean(sub.webhookTokenHash || sub.webhookSecretConfigured),
    hasWebhookSecret: Boolean(sub.webhookSecretConfigured),
    webhookSecretUpdatedAt: sub.webhookSecretUpdatedAt ?? null,
    lastTriggeredAt: sub.lastTriggeredAt,
    triggerCount: sub.triggerCount,
    lastError: sub.lastError,
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  }
}
