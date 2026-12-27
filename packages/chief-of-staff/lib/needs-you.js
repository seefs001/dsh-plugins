export const NEEDS_YOU_KINDS = ['decision', 'grant_request', 'pr_action', 'fyi']
export const GRANT_KINDS = [
  'subscription',
  'desk_proposal',
  'cross_repo_access',
  'l2_promotion',
  'execution_target',
]
export const NEEDS_YOU_STATUSES = ['open', 'approved', 'rejected', 'resolved', 'dismissed']
export const MAX_NEEDS_YOU_ITEMS = 120
export const MAX_SNOOZE_MS = 72 * 60 * 60 * 1000

const cleanStr = (v, max = 240) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const cleanMultiline = (v, max = 4000) => {
  if (typeof v !== 'string') return ''
  return v
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
}
const cleanOptText = (v, max = 120) => {
  if (typeof v !== 'string') return ''
  const s = v.replace(/\s+/g, ' ').trim()
  if (!s || s === '[object Object]') return ''
  return s.slice(0, max)
}

export function resolveSnoozeUntil(presetOrMs, now = Date.now()) {
  if (typeof presetOrMs === 'number' && Number.isFinite(presetOrMs) && presetOrMs > 0) {
    const ms = Math.min(Math.max(60_000, Math.round(presetOrMs)), MAX_SNOOZE_MS)
    return now + ms
  }
  const key = cleanStr(presetOrMs, 32).toLowerCase()
  if (key === '1h') return now + 60 * 60 * 1000
  if (key === '4h') return now + 4 * 60 * 60 * 1000
  if (key === '24h' || key === '1d') return now + 24 * 60 * 60 * 1000
  if (key === 'tomorrow_9am') {
    const d = new Date(now)
    d.setDate(d.getDate() + 1)
    d.setHours(9, 0, 0, 0)
    const diff = d.getTime() - now
    return now + Math.min(Math.max(60_000, diff), MAX_SNOOZE_MS)
  }
  return now + 4 * 60 * 60 * 1000
}

export function normalizeNeedsYouOptions(raw, recommendedOptionId = null) {
  if (!Array.isArray(raw)) return []
  const out = []
  const seen = new Set()
  for (let i = 0; i < raw.length && out.length < 8; i++) {
    const item = raw[i]
    if (typeof item === 'string') {
      const label = cleanOptText(item, 240)
      const id = `opt_${i + 1}`
      if (!label || seen.has(id)) continue
      seen.add(id)
      const recommended = recommendedOptionId != null && id === recommendedOptionId
      out.push({
        id,
        label,
        ...(recommended ? { recommended: true } : {}),
      })
      continue
    }
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const id = cleanStr(item.id || `opt_${i + 1}`, 48)
    const rawLabel = cleanOptText(item.label, 240)
    const rawTitle = cleanOptText(item.title, 240)
    const rawName = cleanOptText(item.name || item.value, 240)
    const rawSummary = cleanOptText(item.summary || item.description, 480)
    const label = rawLabel || rawTitle || rawName || rawSummary
    const summary = rawSummary && rawSummary !== label ? rawSummary : ''
    if (!id || !label || seen.has(id)) continue
    seen.add(id)
    const recommended = item.recommended === true || (recommendedOptionId != null && id === recommendedOptionId)
    out.push({
      id,
      label,
      ...(summary ? { summary } : {}),
      ...(recommended ? { recommended: true } : {}),
    })
  }
  return out
}

export function describeGrantUnlock(grantKind, payload = {}) {
  const p = payload && typeof payload === 'object' ? payload : {}
  if (grantKind === 'subscription') {
    const repo = cleanStr(p.filter?.repo, 120)
    const scope = repo ? `${p.source || 'event'} (${repo})` : (p.source || 'event')
    const act = p.action || 'notify_desk'
    return `Activates event subscription "${cleanStr(p.name || p.subscriptionId, 80)}" on ${scope} with action "${act}".`
  }
  if (grantKind === 'desk_proposal') {
    const scope = cleanStr(p.scope, 24) || 'projects'
    const tpl = cleanStr(p.templateId, 48)
    return `Creates a new Chief of Staff desk "${cleanStr(p.name, 80)}" (scope: ${scope}${tpl ? `, template: ${tpl}` : ''}).`
  }
  if (grantKind === 'cross_repo_access') {
    const target = cleanStr(p.projectId || p.cwd, 160)
    return `Grants this desk access to project or directory "${target}".`
  }
  if (grantKind === 'l2_promotion') {
    const loopId = cleanStr(p.loopId, 48)
    const projs = Array.isArray(p.allowedProjects) ? p.allowedProjects.join(', ') : ''
    return `Promotes loop "${loopId}" to autonomy_l2 (worktree-isolated auto-dispatch${projs ? ` on ${projs}` : ''}).`
  }
  if (grantKind === 'execution_target') {
    const target = cleanStr(p.executionTarget, 40)
    const host = cleanStr(p.targetHost, 120)
    return `Updates desk default execution target to "${target}"${host ? ` on host "${host}"` : ''}.`
  }
  return 'Grants the requested capability change for this desk.'
}

export function validateGrantPayload(grantKind, payload) {
  if (!GRANT_KINDS.includes(grantKind)) {
    return { ok: false, error: `Unsupported grantKind "${String(grantKind)}"` }
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'grant payload must be an object' }
  }
  if (grantKind === 'subscription') {
    if (!cleanStr(payload.subscriptionId, 48)) {
      return { ok: false, error: 'subscription grant requires subscriptionId' }
    }
    return { ok: true }
  }
  if (grantKind === 'desk_proposal') {
    if (!cleanStr(payload.name, 80)) {
      return { ok: false, error: 'desk_proposal grant requires name' }
    }
    return { ok: true }
  }
  if (grantKind === 'cross_repo_access') {
    if (!cleanStr(payload.projectId, 80) && !cleanStr(payload.cwd, 240)) {
      return { ok: false, error: 'cross_repo_access grant requires projectId or cwd' }
    }
    return { ok: true }
  }
  if (grantKind === 'l2_promotion') {
    if (!cleanStr(payload.loopId, 48)) {
      return { ok: false, error: 'l2_promotion grant requires loopId' }
    }
    return { ok: true }
  }
  if (grantKind === 'execution_target') {
    if (!cleanStr(payload.executionTarget, 40)) {
      return { ok: false, error: 'execution_target grant requires executionTarget' }
    }
    return { ok: true }
  }
  return { ok: true }
}

export function normalizeNeedsYouItem(raw, deskId = 'default') {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const id = cleanStr(raw.id, 80)
  if (!id) return null
  const kind = NEEDS_YOU_KINDS.includes(raw.kind) ? raw.kind : 'fyi'
  const status = NEEDS_YOU_STATUSES.includes(raw.status) ? raw.status : 'open'
  const title = cleanStr(raw.title, 180)
  if (!title) return null
  const recommendedOptionId = cleanStr(raw.recommendedOptionId, 48) || null
  const options = normalizeNeedsYouOptions(raw.options, recommendedOptionId)
  const effectiveRec = recommendedOptionId
    || options.find(o => o.recommended)?.id
    || null
  const now = Date.now()
  let grant = null
  if (kind === 'grant_request' && raw.grant && typeof raw.grant === 'object') {
    const grantKind = GRANT_KINDS.includes(raw.grant.grantKind) ? raw.grant.grantKind : 'subscription'
    const payload = raw.grant.payload && typeof raw.grant.payload === 'object' ? raw.grant.payload : {}
    grant = {
      grantKind,
      unlocks: cleanStr(raw.grant.unlocks, 400) || describeGrantUnlock(grantKind, payload),
      payload,
    }
  }
  let pr = null
  if (kind === 'pr_action' && raw.pr && typeof raw.pr === 'object') {
    pr = {
      repo: cleanStr(raw.pr.repo, 160),
      number: Number.isInteger(raw.pr.number) ? raw.pr.number : null,
      url: cleanStr(raw.pr.url, 320),
      author: cleanStr(raw.pr.author, 80),
      branch: cleanStr(raw.pr.branch, 120),
      checksStatus: cleanStr(raw.pr.checksStatus, 40),
      reviewDecision: cleanStr(raw.pr.reviewDecision, 40),
      mergeable: cleanStr(raw.pr.mergeable, 40),
    }
  }
  const refs = raw.refs && typeof raw.refs === 'object' && !Array.isArray(raw.refs)
    ? {
      ...(cleanStr(raw.refs.taskId, 80) ? { taskId: cleanStr(raw.refs.taskId, 80) } : {}),
      ...(cleanStr(raw.refs.identifier, 40) ? { identifier: cleanStr(raw.refs.identifier, 40) } : {}),
      ...(cleanStr(raw.refs.sessionId, 120) ? { sessionId: cleanStr(raw.refs.sessionId, 120) } : {}),
      ...(cleanStr(raw.refs.artifactId, 160) ? { artifactId: cleanStr(raw.refs.artifactId, 160) } : {}),
      ...(cleanStr(raw.refs.subscriptionId, 64) ? { subscriptionId: cleanStr(raw.refs.subscriptionId, 64) } : {}),
      ...(cleanStr(raw.refs.mailId, 80) ? { mailId: cleanStr(raw.refs.mailId, 80) } : {}),
    }
    : {}
  return {
    id,
    deskId: cleanStr(raw.deskId, 48) || deskId,
    kind,
    status,
    title,
    summary: cleanMultiline(raw.summary, 4000),
    ...(effectiveRec ? { recommendedOptionId: effectiveRec } : {}),
    ...(options.length > 0 ? { options } : {}),
    ...(grant ? { grant } : {}),
    ...(pr ? { pr } : {}),
    refs,
    sourceKey: cleanStr(raw.sourceKey, 160) || null,
    ...(cleanStr(raw.stateFingerprint, 320) ? { stateFingerprint: cleanStr(raw.stateFingerprint, 320) } : {}),
    ...(cleanStr(raw.dismissedFingerprint, 320) ? { dismissedFingerprint: cleanStr(raw.dismissedFingerprint, 320) } : {}),
    snoozedUntil: Number.isInteger(raw.snoozedUntil) ? raw.snoozedUntil : null,
    createdAt: Number.isInteger(raw.createdAt) ? raw.createdAt : now,
    updatedAt: Number.isInteger(raw.updatedAt) ? raw.updatedAt : now,
    resolvedAt: Number.isInteger(raw.resolvedAt) ? raw.resolvedAt : null,
    resolution: raw.resolution && typeof raw.resolution === 'object' ? raw.resolution : null,
  }
}

function computePrActionLabel(pr) {
  if (!pr || typeof pr !== 'object') return ''
  const checksBad = ['failure', 'error', 'failed'].includes(String(pr.checksStatus || '').toLowerCase())
  const reviewNeeded = pr.reviewDecision === 'CHANGES_REQUESTED' || pr.reviewDecision === 'REVIEW_REQUIRED' || !pr.reviewDecision
  const readyToMerge = pr.reviewDecision === 'APPROVED' && !checksBad
  if (checksBad) return 'CI failing'
  if (readyToMerge) return 'Ready to merge'
  if (reviewNeeded) return 'Review needed'
  return ''
}

export function computeNeedsYouStateFingerprint({ kind, pr, actionLabel, reason, summary, updatedAt } = {}) {
  const ts = typeof updatedAt === 'number' && Number.isFinite(updatedAt) ? updatedAt : 0
  if (kind === 'pr_action' || pr) {
    const label = cleanStr(actionLabel, 40) || computePrActionLabel(pr)
    const checks = cleanStr(pr?.checksStatus, 40).toLowerCase()
    const review = cleanStr(pr?.reviewDecision, 40).toUpperCase()
    const prTs = typeof pr?.updatedAtMs === 'number' && Number.isFinite(pr.updatedAtMs) ? pr.updatedAtMs : ts
    return `pr:${label}|${checks}|${review}|${prTs}`
  }
  return `task:${cleanStr(reason, 48)}|${cleanStr(summary, 320)}|${ts}`
}

function isDismissedStateUnchanged(dismissedItem, current) {
  if (!dismissedItem || dismissedItem.status !== 'dismissed') return false
  const storedFp = cleanStr(dismissedItem.dismissedFingerprint || dismissedItem.resolution?.stateFingerprint, 320)
  if (storedFp) return storedFp === current.fingerprint
  const dismissedAt = typeof dismissedItem.resolvedAt === 'number' && Number.isFinite(dismissedItem.resolvedAt)
    ? dismissedItem.resolvedAt
    : (typeof dismissedItem.updatedAt === 'number' && Number.isFinite(dismissedItem.updatedAt) ? dismissedItem.updatedAt : 0)
  if (current.sourceUpdatedAt > 0 && dismissedAt > 0 && current.sourceUpdatedAt > dismissedAt) {
    return false
  }
  if (current.kind === 'pr_action' && dismissedItem.pr) {
    const prevLabel = computePrActionLabel(dismissedItem.pr)
    const prevChecks = cleanStr(dismissedItem.pr.checksStatus, 40).toLowerCase()
    const prevReview = cleanStr(dismissedItem.pr.reviewDecision, 40).toUpperCase()
    const curChecks = cleanStr(current.pr?.checksStatus, 40).toLowerCase()
    const curReview = cleanStr(current.pr?.reviewDecision, 40).toUpperCase()
    return prevLabel === current.actionLabel && prevChecks === curChecks && prevReview === curReview
  }
  return cleanStr(dismissedItem.summary, 320) === cleanStr(current.summary, 320)
}

const KIND_PRIORITY = {
  grant_request: 0,
  decision: 1,
  pr_action: 2,
  fyi: 3,
}

export function buildUnifiedNeedsYouQueue({
  deskId,
  storedItems = [],
  buckets = null,
  githubPrs = [],
  now = Date.now(),
}) {
  const bySourceKey = new Map()
  const dismissedBySourceKey = new Map()
  const active = []
  const snoozed = []
  const linkedTaskIds = new Set()

  for (const raw of Array.isArray(storedItems) ? storedItems : []) {
    const item = normalizeNeedsYouItem(raw, deskId)
    if (!item) continue
    if (item.status === 'dismissed' && item.sourceKey) {
      const prev = dismissedBySourceKey.get(item.sourceKey)
      const prevTs = prev?.resolvedAt || prev?.updatedAt || 0
      const curTs = item.resolvedAt || item.updatedAt || 0
      if (!prev || curTs >= prevTs) dismissedBySourceKey.set(item.sourceKey, item)
    }
    if (item.status !== 'open') continue
    if (item.sourceKey) bySourceKey.set(item.sourceKey, item)
    if (item.refs?.taskId) linkedTaskIds.add(item.refs.taskId)
    const isSnoozed = item.snoozedUntil != null && item.snoozedUntil > now
    const enriched = { ...item, snoozed: isSnoozed, persisted: true }
    if (isSnoozed) snoozed.push(enriched)
    else active.push(enriched)
  }

  for (const pr of Array.isArray(githubPrs) ? githubPrs : []) {
    if (!pr || !pr.repo || !Number.isInteger(pr.number)) continue
    const sourceKey = `pr:${pr.repo}#${pr.number}`
    if (bySourceKey.has(sourceKey)) continue
    const actionLabel = computePrActionLabel(pr)
    if (!actionLabel) continue
    const prUpdatedAt = typeof pr.updatedAtMs === 'number' && Number.isFinite(pr.updatedAtMs) ? pr.updatedAtMs : 0
    const summary = `${pr.repo} · ${actionLabel}${pr.author ? ` · @${pr.author}` : ''}`
    const stateFingerprint = computeNeedsYouStateFingerprint({
      kind: 'pr_action',
      pr,
      actionLabel,
      summary,
      updatedAt: prUpdatedAt,
    })
    if (isDismissedStateUnchanged(dismissedBySourceKey.get(sourceKey), {
      kind: 'pr_action',
      fingerprint: stateFingerprint,
      actionLabel,
      pr,
      summary,
      sourceUpdatedAt: prUpdatedAt,
    })) {
      continue
    }
    active.push({
      id: `proj_${sourceKey.replace(/[^a-zA-Z0-9_-]+/g, '_')}`,
      deskId,
      kind: 'pr_action',
      status: 'open',
      title: `#${pr.number} ${cleanStr(pr.title, 140)}`,
      summary,
      pr: {
        repo: pr.repo,
        number: pr.number,
        url: cleanStr(pr.url, 320),
        author: cleanStr(pr.author, 80),
        branch: cleanStr(pr.branch, 120),
        checksStatus: cleanStr(pr.checksStatus, 40),
        reviewDecision: cleanStr(pr.reviewDecision, 40),
        mergeable: cleanStr(pr.mergeable, 40),
      },
      refs: {},
      sourceKey,
      stateFingerprint,
      snoozedUntil: null,
      snoozed: false,
      persisted: false,
      createdAt: pr.updatedAtMs || now,
      updatedAt: pr.updatedAtMs || now,
    })
  }

  const attentionTasks = Array.isArray(buckets?.needsAttention) ? buckets.needsAttention : []
  for (const task of attentionTasks) {
    if (!task?.taskId || linkedTaskIds.has(task.taskId)) continue
    const sourceKey = `task:${task.taskId}`
    if (bySourceKey.has(sourceKey)) continue
    const reasonText = task.reason === 'waiting_question'
      ? 'Worker waiting for your answer'
      : task.reason === 'waiting_approval'
        ? 'Worker waiting for approval'
        : task.reason === 'blocked'
          ? 'Worker blocked'
          : 'Needs attention'
    const summary = cleanStr(task.summary || reasonText, 320)
    const taskUpdatedAt = typeof task.updatedAt === 'number' && Number.isFinite(task.updatedAt) ? task.updatedAt : 0
    const stateFingerprint = computeNeedsYouStateFingerprint({
      kind: 'decision',
      reason: task.reason,
      summary,
      updatedAt: taskUpdatedAt,
    })
    if (isDismissedStateUnchanged(dismissedBySourceKey.get(sourceKey), {
      kind: 'decision',
      fingerprint: stateFingerprint,
      reason: task.reason,
      summary,
      sourceUpdatedAt: taskUpdatedAt,
    })) {
      continue
    }
    active.push({
      id: `proj_task_${task.taskId}`,
      deskId,
      kind: 'decision',
      status: 'open',
      title: `${task.identifier ? `${task.identifier} ` : ''}${cleanStr(task.title, 140)}`,
      summary,
      refs: {
        taskId: task.taskId,
        ...(task.identifier ? { identifier: task.identifier } : {}),
        ...(task.sessionId ? { sessionId: task.sessionId } : {}),
      },
      sourceKey,
      stateFingerprint,
      snoozedUntil: null,
      snoozed: false,
      persisted: false,
      createdAt: task.updatedAt || now,
      updatedAt: task.updatedAt || now,
    })
  }

  const sortFn = (a, b) => {
    const pa = KIND_PRIORITY[a.kind] ?? 9
    const pb = KIND_PRIORITY[b.kind] ?? 9
    if (pa !== pb) return pa - pb
    return (b.updatedAt || 0) - (a.updatedAt || 0)
  }
  active.sort(sortFn)
  snoozed.sort((a, b) => (a.snoozedUntil || 0) - (b.snoozedUntil || 0))

  const counts = {
    total: active.length,
    snoozed: snoozed.length,
    grant_request: 0,
    decision: 0,
    pr_action: 0,
    fyi: 0,
  }
  for (const item of active) {
    if (item.kind in counts) counts[item.kind] += 1
  }

  return { active, snoozed, counts }
}
