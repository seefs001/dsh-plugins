export const isSkillName = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)

export const isRecipeId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,47}$/u.test(value)

export const VALID_STAGES = new Set(['plan', 'build', 'debug', 'docs', 'ship', 'custom'])

export const MAX_TRACKED_SKILLS = 1000
export const MAX_RECIPES = 60
export const MAX_SESSION_OVERRIDES = 200
export const MAX_RECIPE_TITLE = 64
export const MAX_RECIPE_PROMPT = 2000
export const MAX_RECIPE_SKILLS = 8

export class InputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'InputError'
  }
}

function parseSkillList(value, label) {
  if (!Array.isArray(value) || !value.every(isSkillName)) {
    throw new TypeError(`Invalid ${label}`)
  }
  return [...new Set(value)].slice(0, MAX_TRACKED_SKILLS)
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

function parseTimestamps(value) {
  if (value === undefined) return {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Invalid cheat-sheet lastUsedAt')
  }
  const entries = Object.entries(value)
  if (entries.some(([name, ts]) => !isSkillName(name) || !Number.isSafeInteger(ts) || ts < 0)) {
    throw new TypeError('Invalid cheat-sheet lastUsedAt')
  }
  return trimCounts(Object.fromEntries(entries))
}

export function normalizeRecipe(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new InputError('recipe must be an object')
  }
  const id = typeof raw.id === 'string' ? raw.id.trim().toLowerCase() : ''
  if (!isRecipeId(id)) throw new InputError('recipe id must match ^[a-z0-9][a-z0-9_-]{0,47}$')
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!title || title.length > MAX_RECIPE_TITLE) {
    throw new InputError(`recipe title must be 1..${MAX_RECIPE_TITLE} characters`)
  }
  const stage = typeof raw.stage === 'string' && VALID_STAGES.has(raw.stage) ? raw.stage : 'custom'
  if (!Array.isArray(raw.skills) || raw.skills.length === 0) {
    throw new InputError('recipe skills must be a non-empty array')
  }
  const skills = []
  const seen = new Set()
  for (const item of raw.skills) {
    if (!isSkillName(item)) throw new InputError('recipe skills must contain valid skill names')
    if (seen.has(item)) continue
    seen.add(item)
    skills.push(item)
    if (skills.length > MAX_RECIPE_SKILLS) {
      throw new InputError(`recipe can contain at most ${MAX_RECIPE_SKILLS} skills`)
    }
  }
  const prompt = typeof raw.prompt === 'string' ? raw.prompt.trim() : ''
  if (prompt.length > MAX_RECIPE_PROMPT) {
    throw new InputError(`recipe prompt must be at most ${MAX_RECIPE_PROMPT} characters`)
  }
  return prompt ? { id, title, stage, skills, prompt } : { id, title, stage, skills }
}

function parseRecipes(value) {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new TypeError('Invalid cheat-sheet recipes')
  const out = []
  const seen = new Set()
  for (const item of value) {
    const normalized = normalizeRecipe(item)
    if (seen.has(normalized.id)) continue
    seen.add(normalized.id)
    out.push(normalized)
    if (out.length >= MAX_RECIPES) break
  }
  return out
}

function trimSessionSticky(map) {
  const entries = Object.entries(map)
  if (entries.length <= MAX_SESSION_OVERRIDES) return map
  const sorted = entries.toSorted((a, b) => (b[1]?.updatedAt ?? 0) - (a[1]?.updatedAt ?? 0) || a[0].localeCompare(b[0]))
  return Object.fromEntries(sorted.slice(0, MAX_SESSION_OVERRIDES))
}

function parseSessionSticky(value) {
  if (value === undefined) return {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Invalid cheat-sheet sessionSticky')
  }
  const out = {}
  for (const [sessionId, entry] of Object.entries(value)) {
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 160) continue
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const on = Array.isArray(entry.on) ? [...new Set(entry.on.filter(isSkillName))] : []
    const off = Array.isArray(entry.off) ? [...new Set(entry.off.filter(isSkillName))] : []
    const updatedAt = Number.isSafeInteger(entry.updatedAt) && entry.updatedAt >= 0 ? entry.updatedAt : 0
    if (on.length === 0 && off.length === 0) continue
    out[sessionId] = { on, off, updatedAt }
  }
  return trimSessionSticky(out)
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
  const sticky = value.sticky === undefined ? [] : parseSkillList(value.sticky, 'cheat-sheet sticky skills')
  const muted = value.muted === undefined ? [] : parseSkillList(value.muted, 'cheat-sheet muted skills')
  const recipes = parseRecipes(value.recipes)
  const sessionSticky = parseSessionSticky(value.sessionSticky)
  const counts = parseCounts(value.counts, 'cheat-sheet usage counts')
  const manualCounts = value.manualCounts === undefined
    ? {}
    : parseCounts(value.manualCounts, 'cheat-sheet manual usage counts')
  const lastUsedAt = parseTimestamps(value.lastUsedAt)
  if (value.manualBackfilled !== undefined && typeof value.manualBackfilled !== 'boolean') {
    throw new TypeError('Invalid cheat-sheet manual backfill flag')
  }
  return {
    pinned: [...new Set(value.pinned)],
    sticky,
    muted,
    recipes,
    sessionSticky,
    counts,
    manualCounts,
    lastUsedAt,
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
  global: {
    schema,
    initial: {
      pinned: [],
      sticky: [],
      muted: [],
      recipes: [],
      sessionSticky: {},
      counts: {},
      manualCounts: {},
      lastUsedAt: {},
      manualBackfilled: false,
    },
  },
  tables: {},
}

export function setPinned(state, name, pinned) {
  if (!isSkillName(name)) throw new InputError('name must be a valid skill name')
  if (typeof pinned !== 'boolean') throw new InputError('pinned must be a boolean')
  if (state.pinned.includes(name) === pinned) return state
  return { ...state, pinned: pinned ? [...state.pinned, name] : state.pinned.filter(item => item !== name) }
}

export function setSticky(state, name, sticky) {
  if (!isSkillName(name)) throw new InputError('name must be a valid skill name')
  if (typeof sticky !== 'boolean') throw new InputError('sticky must be a boolean')
  const current = Array.isArray(state.sticky) ? state.sticky : []
  if (current.includes(name) === sticky) return state
  const nextSticky = sticky ? [...current, name] : current.filter(item => item !== name)
  const nextMuted = sticky && Array.isArray(state.muted) && state.muted.includes(name)
    ? state.muted.filter(item => item !== name)
    : (state.muted ?? [])
  return { ...state, sticky: nextSticky, muted: nextMuted }
}

export function setMuted(state, name, muted) {
  if (!isSkillName(name)) throw new InputError('name must be a valid skill name')
  if (typeof muted !== 'boolean') throw new InputError('muted must be a boolean')
  const current = Array.isArray(state.muted) ? state.muted : []
  if (current.includes(name) === muted) return state
  const nextMuted = muted ? [...current, name] : current.filter(item => item !== name)
  const nextSticky = muted && Array.isArray(state.sticky) && state.sticky.includes(name)
    ? state.sticky.filter(item => item !== name)
    : (state.sticky ?? [])
  return { ...state, muted: nextMuted, sticky: nextSticky }
}

export function setSessionSticky(state, sessionId, name, active, now = Date.now()) {
  if (typeof sessionId !== 'string' || !sessionId.trim() || sessionId.length > 160) {
    throw new InputError('sessionId must be a non-empty string')
  }
  if (!isSkillName(name)) throw new InputError('name must be a valid skill name')
  if (typeof active !== 'boolean') throw new InputError('active must be a boolean')
  const sid = sessionId.trim()
  const isGlobal = Array.isArray(state.sticky) && state.sticky.includes(name)
  const map = state.sessionSticky ?? {}
  const prev = map[sid] ?? { on: [], off: [], updatedAt: 0 }
  const on = new Set(prev.on ?? [])
  const off = new Set(prev.off ?? [])
  if (active) {
    off.delete(name)
    if (!isGlobal) on.add(name)
  } else {
    on.delete(name)
    if (isGlobal) off.add(name)
  }
  const nextOn = [...on]
  const nextOff = [...off]
  const nextMap = { ...map }
  if (nextOn.length === 0 && nextOff.length === 0) {
    if (!Object.hasOwn(nextMap, sid)) return state
    delete nextMap[sid]
  } else {
    nextMap[sid] = { on: nextOn, off: nextOff, updatedAt: now }
  }
  return { ...state, sessionSticky: trimSessionSticky(nextMap) }
}

export function effectiveStickyForSession(state, sessionId) {
  const globalSticky = Array.isArray(state?.sticky) ? state.sticky : []
  const override = sessionId && state?.sessionSticky ? state.sessionSticky[sessionId] : null
  const off = new Set(override?.off ?? [])
  const out = []
  const seen = new Set()
  for (const name of globalSticky) {
    if (off.has(name) || seen.has(name)) continue
    seen.add(name)
    out.push(name)
  }
  for (const name of override?.on ?? []) {
    if (seen.has(name)) continue
    seen.add(name)
    out.push(name)
  }
  return out
}

export function upsertRecipe(state, rawRecipe) {
  const recipe = normalizeRecipe(rawRecipe)
  const list = Array.isArray(state.recipes) ? state.recipes : []
  const idx = list.findIndex(item => item.id === recipe.id)
  if (idx >= 0) {
    const next = [...list]
    next[idx] = recipe
    return { ...state, recipes: next }
  }
  if (list.length >= MAX_RECIPES) {
    throw new InputError(`At most ${MAX_RECIPES} recipes are allowed`)
  }
  return { ...state, recipes: [...list, recipe] }
}

export function deleteRecipe(state, id) {
  if (!isRecipeId(id)) throw new InputError('id must be a valid recipe id')
  const list = Array.isArray(state.recipes) ? state.recipes : []
  if (!list.some(item => item.id === id)) return state
  return { ...state, recipes: list.filter(item => item.id !== id) }
}

export function recordUse(state, name, mode = 'auto', now = Date.now()) {
  if (!isSkillName(name)) return state
  const count = Object.hasOwn(state.counts, name) ? state.counts[name] : 0
  const nextCounts = trimCounts({ ...state.counts, [name]: count + 1 })
  const prevLast = state.lastUsedAt ?? {}
  const nextLastUsedAt = Number.isSafeInteger(now) && now > 0
    ? trimCounts({ ...prevLast, [name]: Math.max(Object.hasOwn(prevLast, name) ? prevLast[name] : 0, now) })
    : prevLast
  if (mode !== 'manual') return { ...state, counts: nextCounts, lastUsedAt: nextLastUsedAt }
  const manualCount = Object.hasOwn(state.manualCounts, name) ? state.manualCounts[name] : 0
  return {
    ...state,
    counts: nextCounts,
    manualCounts: trimCounts({ ...state.manualCounts, [name]: manualCount + 1 }),
    lastUsedAt: nextLastUsedAt,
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
  if (event?.type !== 'user/message' || (event.surfaceOp !== undefined && event.surfaceOp !== 'append')) return undefined
  const source = event.data?.source
  return source?.kind === 'skill-invocation' && isSkillName(source.name) ? source.name : undefined
}

export function loadedSkill(exec, result) {
  return exec?.name === 'skill' && result?.isError === false && isSkillName(result.value?.name)
    ? result.value.name : undefined
}

export function toolResultSkill(event) {
  if (event?.type !== 'tool/result') return undefined
  const data = event.data
  if (!data || data.isError === true) return undefined
  const name = data.value?.name
  if ((data.toolName === 'skill' || data.name === 'skill') && isSkillName(name)) return name
  return undefined
}

export function scanSessionSkillEvents(events, inheritedEventCount = 0) {
  const list = Array.isArray(events) ? events : []
  const start = Number.isInteger(inheritedEventCount) && inheritedEventCount > 0 ? inheritedEventCount : 0
  const map = new Map()
  const bump = (name, mode, ts) => {
    const key = `${name}:${mode}`
    const prev = map.get(key)
    const time = Number.isSafeInteger(ts) && ts > 0 ? ts : 0
    if (prev) {
      prev.count += 1
      if (time > prev.lastAt) prev.lastAt = time
    } else {
      map.set(key, { name, mode, count: 1, lastAt: time })
    }
  }
  for (let i = start; i < list.length; i += 1) {
    const event = list[i]
    const ts = event?.ts ?? event?.timestamp ?? event?.createdAt ?? 0
    const manual = explicitSkill(event)
    if (manual !== undefined) {
      bump(manual, 'manual', ts)
      continue
    }
    const auto = toolResultSkill(event)
    if (auto !== undefined) bump(auto, 'auto', ts)
  }
  return [...map.values()].toSorted((a, b) => b.lastAt - a.lastAt || b.count - a.count || a.name.localeCompare(b.name))
}
