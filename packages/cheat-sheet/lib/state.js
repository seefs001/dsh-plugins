export const isSkillName = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)

export const MAX_TRACKED_SKILLS = 1000

export class InputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'InputError'
  }
}

function parseCounts(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`Invalid ${label}`)
  }
  const entries = Object.entries(value)
  if (entries.some(([name, count]) => !isSkillName(name) || !Number.isSafeInteger(count) || count < 0)) {
    throw new TypeError(`Invalid ${label}`)
  }
  return trimCounts(Object.fromEntries(entries))
}

function trimCounts(counts) {
  const entries = Object.entries(counts)
  if (entries.length <= MAX_TRACKED_SKILLS) return counts
  const sorted = entries.toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  return Object.fromEntries(sorted.slice(0, MAX_TRACKED_SKILLS))
}

function parseState(value) {
  if (!value || !Array.isArray(value.pinned) || !value.pinned.every(isSkillName)) {
    throw new TypeError('Invalid cheat-sheet state')
  }
  const counts = parseCounts(value.counts, 'cheat-sheet usage counts')
  const manualCounts = value.manualCounts === undefined
    ? {}
    : parseCounts(value.manualCounts, 'cheat-sheet manual usage counts')
  if (value.manualBackfilled !== undefined && typeof value.manualBackfilled !== 'boolean') {
    throw new TypeError('Invalid cheat-sheet manual backfill flag')
  }
  return {
    pinned: [...new Set(value.pinned)],
    counts,
    manualCounts,
    manualBackfilled: value.manualBackfilled === true,
  }
}

const schema = {
  parse: parseState,
  safeParse(value) {
    try { return { success: true, data: parseState(value) } } catch (error) { return { success: false, error } }
  },
}

export const DOMAIN_SPEC = {
  name: 'cheat_sheet', version: 1,
  global: { schema, initial: { pinned: [], counts: {}, manualCounts: {}, manualBackfilled: false } },
  tables: {},
}

export function setPinned(state, name, pinned) {
  if (!isSkillName(name)) throw new InputError('name must be a valid skill name')
  if (typeof pinned !== 'boolean') throw new InputError('pinned must be a boolean')
  if (state.pinned.includes(name) === pinned) return state
  return { ...state, pinned: pinned ? [...state.pinned, name] : state.pinned.filter(item => item !== name) }
}

export function recordUse(state, name, mode = 'auto') {
  if (!isSkillName(name)) return state
  const count = Object.hasOwn(state.counts, name) ? state.counts[name] : 0
  const nextCounts = trimCounts({ ...state.counts, [name]: count + 1 })
  if (mode !== 'manual') return { ...state, counts: nextCounts }
  const manualCount = Object.hasOwn(state.manualCounts, name) ? state.manualCounts[name] : 0
  return {
    ...state,
    counts: nextCounts,
    manualCounts: trimCounts({ ...state.manualCounts, [name]: manualCount + 1 }),
  }
}

export function applyManualBackfill(state, scannedCounts) {
  if (state.manualBackfilled) return state
  const nextManual = { ...state.manualCounts }
  const nextCounts = { ...state.counts }
  for (const [name, raw] of Object.entries(scannedCounts ?? {})) {
    if (!isSkillName(name) || !Number.isSafeInteger(raw) || raw <= 0) continue
    const prevManual = Object.hasOwn(nextManual, name) ? nextManual[name] : 0
    if (raw > prevManual) nextManual[name] = raw
    const prevTotal = Object.hasOwn(nextCounts, name) ? nextCounts[name] : 0
    if (nextManual[name] > prevTotal) nextCounts[name] = nextManual[name]
  }
  return {
    ...state,
    counts: trimCounts(nextCounts),
    manualCounts: trimCounts(nextManual),
    manualBackfilled: true,
  }
}

export function explicitSkill(event) {
  if (event.type !== 'user/message' || (event.surfaceOp !== undefined && event.surfaceOp !== 'append')) return undefined
  const source = event.data.source
  return source?.kind === 'skill-invocation' && isSkillName(source.name) ? source.name : undefined
}

export function loadedSkill(exec, result) {
  return exec.name === 'skill' && result.isError === false && isSkillName(result.value?.name)
    ? result.value.name : undefined
}
