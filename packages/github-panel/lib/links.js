export const MAX_LINKED_SESSIONS = 120
export const MAX_LINKED_PER_SESSION = 24
export const MAX_SESSION_ID_CHARS = 200
export const LINK_ACTIONS = ['add', 'remove', 'clear']

const VALID_SEGMENT = /^[A-Za-z0-9._-]+$/
const VALID_HOST = /^[A-Za-z0-9.-]+(?::\d+)?$/
const MAX_HOST_CHARS = 255
const MAX_SEGMENT_CHARS = 100

export class OpError extends Error {
  constructor(message) {
    super(message)
    this.name = 'OpError'
  }
}

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function validSessionId(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= MAX_SESSION_ID_CHARS
}

export function normalizeLinkedRef(raw, now = 0) {
  if (!isRecord(raw)) return null
  if (typeof raw.host !== 'string' || typeof raw.owner !== 'string' || typeof raw.repo !== 'string') return null
  const host = raw.host.trim().toLowerCase()
  const owner = raw.owner.trim()
  const repo = raw.repo.trim()
  if (!host || host.length > MAX_HOST_CHARS || !VALID_HOST.test(host)) return null
  if (!owner || owner.length > MAX_SEGMENT_CHARS || !VALID_SEGMENT.test(owner) || owner === '.' || owner === '..') return null
  if (!repo || repo.length > MAX_SEGMENT_CHARS || !VALID_SEGMENT.test(repo) || repo === '.' || repo === '..') return null
  const number = typeof raw.number === 'number' ? raw.number : Number.NaN
  if (!Number.isSafeInteger(number) || number <= 0) return null
  const kindHint = raw.kindHint === 'pr' || raw.kindHint === 'issue' ? raw.kindHint : 'auto'
  const addedAt = Number.isFinite(raw.addedAt) && raw.addedAt >= 0
    ? Math.floor(raw.addedAt)
    : (Number.isFinite(now) && now >= 0 ? Math.floor(now) : 0)
  const fullName = `${owner}/${repo}`
  return {
    key: `item:${host}/${fullName}#${number}`,
    host,
    owner,
    repo,
    fullName,
    number,
    kindHint,
    addedAt,
  }
}

function pruneBucketItems(items) {
  return items.length <= MAX_LINKED_PER_SESSION ? items : items.slice(-MAX_LINKED_PER_SESSION)
}

function normalizeBucket(raw) {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return null
  const byLower = new Map()
  const items = []
  for (const entry of raw.items) {
    const clean = normalizeLinkedRef(entry)
    if (!clean) continue
    const lower = clean.key.toLowerCase()
    const idx = byLower.get(lower)
    if (idx === undefined) {
      byLower.set(lower, items.length)
      items.push(clean)
    } else {
      const prev = items[idx]
      const kindHint = prev.kindHint === 'auto' && clean.kindHint !== 'auto' ? clean.kindHint : prev.kindHint
      items[idx] = { ...prev, key: clean.key, owner: clean.owner, repo: clean.repo, fullName: clean.fullName, kindHint }
    }
  }
  const pruned = pruneBucketItems(items)
  const updatedAt = Number.isFinite(raw.updatedAt) && raw.updatedAt >= 0 ? Math.floor(raw.updatedAt) : 0
  return { updatedAt, items: pruned }
}

function pruneSessions(sessions) {
  const entries = Object.entries(sessions).filter(([, bucket]) => bucket.items.length > 0)
  if (entries.length <= MAX_LINKED_SESSIONS) return Object.fromEntries(entries)
  entries.sort((a, b) => b[1].updatedAt - a[1].updatedAt)
  return Object.fromEntries(entries.slice(0, MAX_LINKED_SESSIONS))
}

export function normalizeState(raw) {
  if (!isRecord(raw) || !isRecord(raw.sessions)) {
    throw new TypeError('github-panel links state must be an object with a sessions map')
  }
  const sessions = {}
  for (const [sessionId, bucketRaw] of Object.entries(raw.sessions)) {
    if (!validSessionId(sessionId)) continue
    const clean = normalizeBucket(bucketRaw)
    if (clean && clean.items.length > 0) sessions[sessionId.trim()] = clean
  }
  return { version: 1, sessions: pruneSessions(sessions) }
}

export const STATE_SCHEMA = {
  parse: normalizeState,
  safeParse(value) {
    try { return { success: true, data: normalizeState(value) } } catch (error) { return { success: false, error } }
  },
}

export const DOMAIN_SPEC = {
  name: 'github_panel',
  version: 1,
  compact: true,
  global: { schema: STATE_SCHEMA, initial: { version: 1, sessions: {} } },
  tables: {},
}

export function getSessionLinks(state, sessionId) {
  if (!isRecord(state) || !isRecord(state.sessions) || !validSessionId(sessionId)) return []
  return state.sessions[sessionId.trim()]?.items ?? []
}

function withBucket(state, sessionId, bucket) {
  const nextSessions = { ...(isRecord(state?.sessions) ? state.sessions : {}) }
  if (!bucket || bucket.items.length === 0) delete nextSessions[sessionId]
  else nextSessions[sessionId] = { updatedAt: bucket.updatedAt, items: pruneBucketItems(bucket.items) }
  return { version: 1, sessions: pruneSessions(nextSessions) }
}

export function applyLinkOp(state, op, now = Date.now()) {
  if (!isRecord(op) || !LINK_ACTIONS.includes(op.action)) {
    throw new OpError(`action must be one of ${LINK_ACTIONS.join(', ')}`)
  }
  if (!validSessionId(op.sessionId)) {
    throw new OpError('sessionId must be a non-empty string')
  }
  const sessionId = op.sessionId.trim()
  const sessions = isRecord(state?.sessions) ? state.sessions : {}
  const existing = sessions[sessionId] ?? { updatedAt: 0, items: [] }

  switch (op.action) {
    case 'add': {
      const ref = normalizeLinkedRef(op.ref, now)
      if (!ref) throw new OpError('valid GitHub reference is required')
      const needle = ref.key.toLowerCase()
      const idx = existing.items.findIndex(item => item.key.toLowerCase() === needle)
      if (idx >= 0) {
        const prev = existing.items[idx]
        const nextKindHint = prev.kindHint === 'auto' && ref.kindHint !== 'auto' ? ref.kindHint : prev.kindHint
        const updated = {
          ...prev,
          key: ref.key,
          owner: ref.owner,
          repo: ref.repo,
          fullName: ref.fullName,
          kindHint: nextKindHint,
        }
        if (
          updated.key === prev.key
          && updated.owner === prev.owner
          && updated.repo === prev.repo
          && updated.fullName === prev.fullName
          && updated.kindHint === prev.kindHint
        ) {
          return { state, result: { sessionId, item: prev, items: existing.items, added: false, updatedAt: existing.updatedAt } }
        }
        const nextItems = existing.items.with(idx, updated)
        const nextState = withBucket(state, sessionId, { updatedAt: now, items: nextItems })
        return { state: nextState, result: { sessionId, item: updated, items: getSessionLinks(nextState, sessionId), added: false, updatedAt: now } }
      }
      const nextItems = [...existing.items, ref]
      const nextState = withBucket(state, sessionId, { updatedAt: now, items: nextItems })
      return { state: nextState, result: { sessionId, item: ref, items: getSessionLinks(nextState, sessionId), added: true, updatedAt: now } }
    }

    case 'remove': {
      const rawKey = typeof op.key === 'string' ? op.key.trim() : ''
      if (!rawKey) throw new OpError('reference key is required')
      const needle = rawKey.toLowerCase()
      const idx = existing.items.findIndex(item => item.key.toLowerCase() === needle)
      if (idx < 0) {
        return { state, result: { sessionId, removed: false, items: existing.items, updatedAt: existing.updatedAt } }
      }
      const nextItems = existing.items.toSpliced(idx, 1)
      const nextState = withBucket(state, sessionId, { updatedAt: now, items: nextItems })
      return { state: nextState, result: { sessionId, removed: true, items: getSessionLinks(nextState, sessionId), updatedAt: now } }
    }

    case 'clear': {
      if (existing.items.length === 0 && !(sessionId in sessions)) {
        return { state, result: { sessionId, cleared: false, items: [], updatedAt: 0 } }
      }
      const nextState = withBucket(state, sessionId, null)
      return { state: nextState, result: { sessionId, cleared: true, items: [], updatedAt: now } }
    }

    default:
      throw new OpError(`unknown action "${op.action}"`)
  }
}
