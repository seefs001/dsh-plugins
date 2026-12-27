import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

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
    hasWebhookToken: Boolean(sub.webhookTokenHash),
    lastTriggeredAt: sub.lastTriggeredAt,
    triggerCount: sub.triggerCount,
    lastError: sub.lastError,
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  }
}
