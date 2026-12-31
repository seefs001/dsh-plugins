import {
  FileTypeIcon,
  IconCheckOutlineRegular,
  IconCompactOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconFullscreenOutlineRegular,
  IconLayersOutlineRegular,
  IconPanelLeftOutlineRegular,
  Pill,
  ShortcutKeys,
  fileSizeText,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  DAY_MS,
  EMPTY_IDLE_RT,
  MIGRATED_PREF_KEYS,
  PREFS_KEY,
  PREV_PREFS_KEY,
  React,
  STAGE_CATEGORIES,
  h,
  isLiveAttentionRuntime,
  runtimeRankOf,
} from './client.constants.js'

export const isClosedCategory = cat => cat === 'completed' || cat === 'cancelled'

export const isComposingEvent = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)

export const asciiLower = v => String(v ?? '').trim().toLowerCase()

export const stageKeyOf = s => `${s.category}:${asciiLower(s.name)}`

export const WAITING_STAGE_NAME_RE = /needs?\s*me|needs?\s*input|waiting|blocked|需要我|等待|阻塞|待回复|待确认/i

export const REVIEW_STAGE_NAME_RE = /review|验收|审查/i

export const isWaitingStage = s => Boolean(s && s.category === 'started' && (s.id === 'stg_waiting' || WAITING_STAGE_NAME_RE.test(s.name)))

export const isReviewStage = s => Boolean(s && s.category === 'started' && (s.id === 'stg_review' || REVIEW_STAGE_NAME_RE.test(s.name)))

export const resolveTurnEndMove = settings => (
  ['off', 'waiting', 'review'].includes(settings?.turnEndMove)
    ? settings.turnEndMove
    : (settings?.autoMoveToReviewOnTurnEnd === true ? 'review' : 'off')
)

export function sortStages(stages) {
  return stages.toSorted((a, b) => {
    const diff = STAGE_CATEGORIES.indexOf(a.category) - STAGE_CATEGORIES.indexOf(b.category)
    if (diff !== 0) return diff
    return (a.position - b.position) || String(a.id).localeCompare(String(b.id))
  })
}

export function stagesForProject(state, projectId) {
  if (!state) return []
  if (projectId) {
    const own = state.stages.filter(s => s.projectId === projectId)
    if (own.length > 0) return sortStages(own)
  }
  return sortStages(state.stages.filter(s => s.projectId === null))
}

export function completionTarget(stages, done) {
  return done
    ? stages.find(s => s.category === 'unstarted' || s.category === 'started')
    : stages.find(s => s.category === 'completed')
}

export function projectHasCustomStages(state, projectId) {
  return Boolean(state && projectId && state.stages.some(s => s.projectId === projectId))
}

export function labelsForProject(state, projectId) {
  if (!state) return []
  if (!projectId || projectId === 'all') return state.labels
  return state.labels.filter(l => l.projectId === null || l.projectId === projectId)
}

export function isDescendant(tasksById, candidateId, ancestorId) {
  let cur = candidateId
  let depth = 0
  while (cur && depth < 64) {
    if (cur === ancestorId) return true
    cur = tasksById.get(cur)?.parentTaskId ?? null
    depth += 1
  }
  return false
}

export const MAX_DEPENDS_ON = 16

export function getTaskDependenciesInfo(task, tasksById, stageById, projectById) {
  const raw = Array.isArray(task?.dependsOn) ? task.dependsOn : []
  if (raw.length === 0 || !tasksById) {
    return { dependsOn: [], unresolved: [], cancelled: [], isBlocked: false }
  }
  const dependsOn = []
  const unresolved = []
  const cancelled = []
  for (const depId of raw) {
    const depTask = tasksById.get(depId)
    if (!depTask) continue
    const st = stageById?.get(depTask.statusId) ?? null
    const proj = projectById?.get(depTask.projectId) ?? null
    const ident = `${proj?.key ?? 'TASK'}-${depTask.number}`
    const isDone = st?.category === 'completed'
    const isCancelled = st?.category === 'cancelled'
    const item = {
      id: depTask.id,
      task: depTask,
      identifier: ident,
      stage: st,
      project: proj,
      isDone,
      isCancelled,
    }
    dependsOn.push(item)
    if (!isDone) {
      unresolved.push(item)
      if (isCancelled) cancelled.push(item)
    }
  }
  return {
    dependsOn,
    unresolved,
    cancelled,
    isBlocked: unresolved.length > 0,
  }
}

export function collectDownstreamDependentIds(tasks, taskId) {
  if (!taskId || !Array.isArray(tasks) || tasks.length === 0) return []
  const rev = new Map()
  for (const tk of tasks) {
    const deps = Array.isArray(tk?.dependsOn) ? tk.dependsOn : []
    for (const depId of deps) {
      let list = rev.get(depId)
      if (!list) {
        list = []
        rev.set(depId, list)
      }
      list.push(tk.id)
    }
  }
  const visited = new Set()
  const queue = [taskId]
  let head = 0
  while (head < queue.length) {
    const cur = queue[head]
    head += 1
    for (const nextId of rev.get(cur) ?? []) {
      if (nextId === taskId || visited.has(nextId)) continue
      visited.add(nextId)
      queue.push(nextId)
    }
  }
  return [...visited]
}

export const PICKER_LIMIT_IDLE = 30

export const PICKER_LIMIT_SEARCH = 50

export const LINKED_SESSIONS_COLLAPSED_LIMIT = 4

export const EMBED_TABS_MAX = 3

export const EMBED_BAR_NARROW_PX = 460

export function normalizePathKey(raw) {
  if (typeof raw !== 'string') return ''
  const replaced = raw.trim().replace(/\\/g, '/')
  if (!replaced) return ''
  if (replaced === '/') return '/'
  return replaced.replace(/\/+$/, '')
}

export function pathBaseName(raw) {
  const norm = normalizePathKey(raw)
  if (!norm || norm === '/') return ''
  const idx = norm.lastIndexOf('/')
  return idx >= 0 ? norm.slice(idx + 1) : norm
}

export function isPathWithinProject(candidateCwd, projectCwd) {
  const normProj = normalizePathKey(projectCwd)
  const normCand = normalizePathKey(candidateCwd)
  if (!normProj || !normCand) return false
  if (normCand === normProj) return true
  const prefix = normProj === '/' ? '/' : `${normProj}/`
  return normCand.startsWith(prefix)
}

export function isSessionInProject(session, projectCwd) {
  if (!projectCwd || !session) return false
  return isPathWithinProject(session.cwd, projectCwd)
    || isPathWithinProject(session.workingDirectory, projectCwd)
    || isPathWithinProject(session.fallbackCwd, projectCwd)
}

export function sortLinkedSessionIds(sessionIds, primarySessionId, runtime) {
  if (!Array.isArray(sessionIds) || sessionIds.length <= 1) return Array.isArray(sessionIds) ? sessionIds : []
  return sessionIds
    .map((sid, idx) => {
      const rt = runtime?.[sid]
      const isPrimary = Boolean(primarySessionId && sid === primarySessionId)
      const rtScore = rt?.state === 'needs_attention' ? 4
        : rt?.state === 'running' ? 3
          : rt?.state === 'ready' ? 2
            : 0
      const score = (isPrimary ? 5 : 0) + rtScore
      const updatedAt = typeof rt?.updatedAt === 'number' && Number.isFinite(rt.updatedAt) ? rt.updatedAt : 0
      return { sid, idx, score, updatedAt }
    })
    .toSorted((a, b) => (b.score - a.score) || (b.updatedAt - a.updatedAt) || (a.idx - b.idx))
    .map(item => item.sid)
}

export function buildTaskPickerModel({
  tasks = [],
  projects = [],
  stages = [],
  tasksById = null,
  projectId = null,
  filterByProject = true,
  excludeTaskId = null,
  excludeDescendantsOf = null,
  excludedIds = null,
  selectedId = null,
  selectedIds = null,
  boostTaskId = null,
  query = '',
  defaultLimit = PICKER_LIMIT_IDLE,
  searchLimit = PICKER_LIMIT_SEARCH,
}) {
  const taskMap = tasksById ?? new Map(tasks.map(tk => [tk.id, tk]))
  const projectById = new Map(projects.map(p => [p.id, p]))
  const stageById = new Map(stages.map(s => [s.id, s]))
  const excludeSet = new Set(excludedIds ?? [])
  if (excludeTaskId) excludeSet.add(excludeTaskId)
  const selectedSet = new Set(selectedIds ?? [])
  if (selectedId) selectedSet.add(selectedId)
  const q = String(query ?? '').trim().toLowerCase()
  const qNoHash = q.startsWith('#') ? q.slice(1) : q
  const limit = q ? searchLimit : defaultLimit

  const eligible = []
  for (const tk of tasks) {
    if (!tk || excludeSet.has(tk.id)) continue
    if (filterByProject && projectId && tk.projectId !== projectId) continue
    if (excludeDescendantsOf && isDescendant(taskMap, tk.id, excludeDescendantsOf)) continue
    const proj = projectById.get(tk.projectId) ?? null
    const stage = stageById.get(tk.statusId) ?? null
    const ident = `${proj?.key ?? 'TASK'}-${tk.number}`
    const isClosed = Boolean(stage && isClosedCategory(stage.category))
    const isSelected = selectedSet.has(tk.id)
    const sameProject = Boolean(projectId && tk.projectId === projectId)
    const updatedAt = typeof tk.updatedAt === 'number' && Number.isFinite(tk.updatedAt) ? tk.updatedAt : 0
    eligible.push({
      task: tk,
      project: proj,
      stage,
      ident,
      identLower: ident.toLowerCase(),
      numStr: String(tk.number ?? ''),
      titleLower: String(tk.title ?? '').toLowerCase(),
      isClosed,
      isSelected,
      isBoosted: Boolean(boostTaskId && tk.id === boostTaskId),
      sameProject,
      updatedAt,
    })
  }

  const compareCandidate = (a, b) => {
    if (a.isBoosted !== b.isBoosted) return a.isBoosted ? -1 : 1
    if (!filterByProject && projectId && a.sameProject !== b.sameProject) return a.sameProject ? -1 : 1
    return (b.updatedAt - a.updatedAt) || ((b.task.number ?? 0) - (a.task.number ?? 0)) || String(a.task.id).localeCompare(String(b.task.id))
  }

  const entries = []
  if (!q) {
    const pinned = eligible.filter(c => c.isSelected).toSorted(compareCandidate)
    const active = eligible.filter(c => !c.isSelected && !c.isClosed).toSorted(compareCandidate)
    const closed = eligible.filter(c => !c.isSelected && c.isClosed).toSorted(compareCandidate)
    let rem = limit
    const shownPinned = pinned.slice(0, rem)
    rem = Math.max(0, rem - shownPinned.length)
    const shownActive = active.slice(0, rem)
    rem = Math.max(0, rem - shownActive.length)
    const shownClosed = closed.slice(0, rem)
    const hasMultipleGroups = (shownPinned.length > 0 ? 1 : 0) + (shownActive.length > 0 ? 1 : 0) + (shownClosed.length > 0 ? 1 : 0) > 1
    if (shownPinned.length > 0) {
      entries.push({ kind: 'label', id: '__grp_selected__', groupKey: 'pickerGroupSelected' })
      for (const c of shownPinned) entries.push({ kind: 'task', ...c })
    }
    if (shownActive.length > 0) {
      if (hasMultipleGroups) entries.push({ kind: 'label', id: '__grp_active__', groupKey: 'pickerGroupActive' })
      for (const c of shownActive) entries.push({ kind: 'task', ...c })
    }
    if (shownClosed.length > 0) {
      entries.push({ kind: 'label', id: '__grp_closed__', groupKey: 'pickerGroupClosed' })
      for (const c of shownClosed) entries.push({ kind: 'task', ...c })
    }
    const renderedCount = shownPinned.length + shownActive.length + shownClosed.length
    return {
      totalCount: eligible.length,
      matchedCount: eligible.length,
      renderedCount,
      truncated: eligible.length > renderedCount,
      hasSelection: selectedSet.size > 0,
      query: q,
      entries,
    }
  }

  const matched = []
  for (const c of eligible) {
    const exact = c.identLower === q || (Boolean(qNoHash) && c.numStr === qNoHash)
    const prefix = !exact && (c.identLower.startsWith(q) || c.titleLower.startsWith(q))
    const hit = exact || prefix || c.identLower.includes(q) || (Boolean(qNoHash) && c.numStr.includes(qNoHash)) || c.titleLower.includes(q)
    if (!hit) continue
    const score = exact ? 0 : prefix ? 1 : c.isClosed ? 3 : 2
    matched.push({ ...c, score })
  }
  matched.sort((a, b) => (a.score - b.score) || compareCandidate(a, b))
  const shown = matched.slice(0, limit)
  let closedLabelAdded = false
  const hasLeadingActive = shown.length > 0 && !shown[0].isClosed
  for (const c of shown) {
    if (hasLeadingActive && c.isClosed && !closedLabelAdded) {
      closedLabelAdded = true
      entries.push({ kind: 'label', id: '__grp_closed__', groupKey: 'pickerGroupClosed' })
    }
    entries.push({ kind: 'task', ...c })
  }
  return {
    totalCount: eligible.length,
    matchedCount: matched.length,
    renderedCount: shown.length,
    truncated: matched.length > shown.length,
    hasSelection: selectedSet.size > 0,
    query: q,
    entries,
  }
}

export function buildSessionLinkModel({
  sessions = [],
  excludeSessionIds = [],
  projectCwd = '',
  runtime = null,
  query = '',
  defaultLimit = PICKER_LIMIT_IDLE,
  searchLimit = PICKER_LIMIT_SEARCH,
}) {
  const excluded = new Set(excludeSessionIds ?? [])
  const q = String(query ?? '').trim().toLowerCase()
  const matchPath = q.includes('/')
  const limit = q ? searchLimit : defaultLimit

  const available = []
  for (let i = 0; i < sessions.length; i += 1) {
    const s = sessions[i]
    if (!s?.id || excluded.has(s.id)) continue
    const rtEntry = runtime?.[s.id]
    const effectiveRt = rtEntry && rtEntry.state !== 'idle'
      ? rtEntry
      : (s.running ? { state: 'running' } : (rtEntry ?? { state: 'idle' }))
    const sUpd = typeof s.updatedAt === 'number' && Number.isFinite(s.updatedAt) ? s.updatedAt : 0
    const rtUpd = typeof rtEntry?.updatedAt === 'number' && Number.isFinite(rtEntry.updatedAt) ? rtEntry.updatedAt : 0
    const activityAt = Math.max(sUpd, rtUpd)
    const dirPath = s.workingDirectory || s.cwd || s.fallbackCwd || ''
    const dirBase = pathBaseName(dirPath)
    const inProject = isSessionInProject(s, projectCwd)
    available.push({
      ...s,
      listIdx: i,
      runtime: effectiveRt,
      activityAt,
      dirPath,
      dirBase,
      inProject,
    })
  }

  const matched = q
    ? available.filter(s => {
      const titleLower = (s.title || '').toLowerCase()
      const idLower = s.id.toLowerCase()
      const baseLower = s.dirBase.toLowerCase()
      if (titleLower.includes(q) || idLower.includes(q) || baseLower.includes(q)) return true
      return matchPath && normalizePathKey(s.dirPath).toLowerCase().includes(q)
    })
    : available

  const compareSessions = (a, b) => (b.activityAt - a.activityAt) || (a.listIdx - b.listIdx)
  const sameProjectAll = projectCwd ? matched.filter(s => s.inProject).toSorted(compareSessions) : []
  const otherAll = (projectCwd ? matched.filter(s => !s.inProject) : matched).toSorted(compareSessions)

  const sameProject = sameProjectAll.slice(0, limit)
  const rem = Math.max(0, limit - sameProject.length)
  const other = otherAll.slice(0, rem)
  const renderedCount = sameProject.length + other.length
  return {
    totalCount: available.length,
    matchedCount: matched.length,
    renderedCount,
    truncated: matched.length > renderedCount,
    query: q,
    sameProject,
    other,
  }
}

export function filterLinkedSessionIds(orderedSessionIds, query, titleOf) {
  const q = String(query ?? '').trim().toLowerCase()
  if (!q) return orderedSessionIds
  return orderedSessionIds.filter(sid => {
    const title = String(titleOf?.(sid) ?? '').toLowerCase()
    return title.includes(q) || sid.toLowerCase().includes(q)
  })
}

export function pickTaskRuntime(task, runtime, rankOf = runtimeRankOf) {
  const ids = Array.isArray(task?.sessionIds) ? task.sessionIds : []
  const primaryId = typeof task?.primarySessionId === 'string' && task.primarySessionId && ids.includes(task.primarySessionId)
    ? task.primarySessionId
    : null
  let best = null
  const consider = sid => {
    const entry = runtime?.[sid]
    if (!entry) return
    if (!best || rankOf(entry) > rankOf(best)) {
      best = { ...entry, sessionId: sid }
    }
  }
  if (primaryId) {
    consider(primaryId)
    for (const sid of ids) {
      if (sid === primaryId) continue
      const entry = runtime?.[sid]
      if (isLiveAttentionRuntime(entry) || entry?.state === 'running') consider(sid)
    }
  } else {
    for (const sid of ids) consider(sid)
  }
  return best
}

export function getTaskRuntime(task, runtime) {
  return pickTaskRuntime(task, runtime, runtimeRankOf)
    ?? (task.primarySessionId ? { state: 'idle', sessionId: task.primarySessionId } : EMPTY_IDLE_RT)
}

export function resolveTaskSessionId(task, runtime, rememberedId = null) {
  const ids = Array.isArray(task?.sessionIds) ? task.sessionIds : []
  if (ids.length === 0) return null
  const rt = getTaskRuntime(task, runtime)
  if (rt && rt.state !== 'idle' && rt.sessionId && ids.includes(rt.sessionId)) return rt.sessionId
  if (rememberedId && ids.includes(rememberedId)) return rememberedId
  if (task.primarySessionId && ids.includes(task.primarySessionId)) return task.primarySessionId
  return ids[0]
}

export function hasUnpublishedSpec(state, task) {
  if (!state || !task) return false
  const stage = state.stages?.find(s => s.id === task.statusId) ?? null
  if (stage && (stage.category === 'completed' || stage.category === 'cancelled')) return false
  const project = state.projects?.find(p => p.id === task.projectId) ?? null
  if (project?.staleGate === 'off') return false
  const specRev = Number.isInteger(task.specRev) && task.specRev >= 1 ? task.specRev : 1
  const published = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 1 ? task.publishedSpecRev : 1
  if (specRev <= published) return false
  const links = state.sessionLinks
  if (!links || typeof links !== 'object') return false
  for (const link of Object.values(links)) {
    if (link?.activeTaskId !== task.id) continue
    const bound = Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1 ? link.boundSpecRev : published
    if (bound < specRev) return true
  }
  return false
}

export function isSessionStaleForTask(state, runtime, task, sid) {
  if (!task || !sid) return false
  const stage = state?.stages?.find(s => s.id === task.statusId) ?? null
  if (stage && (stage.category === 'completed' || stage.category === 'cancelled')) return false
  const project = state?.projects?.find(p => p.id === task.projectId) ?? null
  if (project?.staleGate === 'off') return false
  const binding = runtime?.[sid]?.binding
  if (binding && binding.taskId === task.id) return binding.stale === true && binding.staleGate !== 'off'
  const link = state?.sessionLinks?.[sid]
  if (!link || link.activeTaskId !== task.id) return false
  const published = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 1 ? task.publishedSpecRev : 1
  const bound = Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1 ? link.boundSpecRev : published
  return bound < published
}

export function getMissingRequiredEvidences(state, task, targetProjectId = null) {
  if (!state || !task) return []
  const pid = targetProjectId ?? task.projectId
  const project = state.projects.find(p => p.id === pid)
  const required = Array.isArray(project?.requiredEvidences) ? project.requiredEvidences : []
  if (required.length === 0) return []
  const present = new Set(
    (Array.isArray(task.evidences) ? task.evidences : [])
      .map(item => String(item?.kind ?? '').trim().toLowerCase())
      .filter(Boolean),
  )
  return required.filter(kind => !present.has(kind))
}

export function hasAsBuiltSection(md) {
  return /^##\s+As-built\s*·\s*Deviations from Plan[ \t]*$/im.test(String(md ?? ''))
}

export function isReviewOrDoneStage(stage) {
  if (!stage) return false
  if (stage.category === 'completed') return true
  return stage.category === 'started' && /review|验收|审查/i.test(stage.name ?? '')
}

export function isHttpUrl(raw) {
  return /^https?:\/\/\S+$/i.test(String(raw ?? '').trim())
}

export function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function dueTone(dueAt, closed) {
  if (!dueAt || closed) return null
  const today = todayIso()
  if (dueAt < today) return 'danger'
  if (dueAt === today) return 'warn'
  return null
}

export function getRoutineFreshness(routine, now = Date.now()) {
  const cadence = Number.isInteger(routine?.cadenceDays) && routine.cadenceDays > 0 ? routine.cadenceDays : null
  if (!cadence) return { state: 'on_demand', daysSince: null, overdueDays: 0, nextInDays: 0 }
  const last = Number.isFinite(routine?.lastRunAt) && routine.lastRunAt > 0 ? routine.lastRunAt : null
  if (!last) return { state: 'due', daysSince: null, overdueDays: 0, nextInDays: 0 }
  const elapsedMs = Math.max(0, now - last)
  const cadenceMs = cadence * DAY_MS
  const daysSince = Math.floor(elapsedMs / DAY_MS)
  if (elapsedMs >= cadenceMs) {
    const overdueDays = Math.floor((elapsedMs - cadenceMs) / DAY_MS)
    return { state: 'due', daysSince, overdueDays, nextInDays: 0 }
  }
  const nextInDays = Math.max(1, Math.ceil((cadenceMs - elapsedMs) / DAY_MS))
  return { state: 'fresh', daysSince, overdueDays: 0, nextInDays }
}

export function formatRelativeDays(ts, t, tf, now = Date.now()) {
  if (!Number.isFinite(ts) || ts <= 0) return ''
  const diffMs = Math.max(0, now - ts)
  const hours = Math.floor(diffMs / 3_600_000)
  if (hours < 1) return t('rtJustNow')
  if (hours < 24) return tf('rtHoursAgo', { n: hours })
  const days = Math.floor(diffMs / DAY_MS)
  if (days === 1) return t('rtYesterday')
  return tf('rtDaysAgo', { n: days })
}

export function formatCadenceLabel(days, t, tf) {
  if (!Number.isInteger(days) || days <= 0) return t('routineCadenceNone')
  if (days === 1) return t('routineCadence1')
  if (days === 3) return t('routineCadence3')
  if (days === 7) return t('routineCadence7')
  if (days === 14) return t('routineCadence14')
  if (days === 30) return t('routineCadence30')
  return tf('routineCadenceCustom', { n: days })
}

export function formatCadenceShort(days, t, tf) {
  if (!Number.isInteger(days) || days <= 0) return ''
  if (days === 1) return t('routineCadenceShort1')
  if (days === 3) return t('routineCadenceShort3')
  if (days === 7) return t('routineCadenceShort7')
  if (days === 14) return t('routineCadenceShort14')
  if (days === 30) return t('routineCadenceShort30')
  return tf('routineCadenceShortCustom', { n: days })
}

export function extractRoutineSnippet(description) {
  if (typeof description !== 'string' || !description.trim()) return ''
  return description
    .replace(/```[^\n]*\n?/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(?:^|\n)\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+\.\s+)/g, ' ')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220)
}

export function prefStore() {
  return globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null)
}

export function readPrefs() {
  try {
    const store = prefStore()
    const rawText = store?.getItem(PREFS_KEY)
    if (rawText) {
      const raw = JSON.parse(rawText)
      if (raw && typeof raw === 'object' && Object.keys(raw).length > 0) return raw
    }
    const prevText = store?.getItem(PREV_PREFS_KEY)
    if (prevText) {
      const prev = JSON.parse(prevText)
      if (prev && typeof prev === 'object') {
        const carried = {}
        for (const key of MIGRATED_PREF_KEYS) {
          if (key in prev) carried[key] = prev[key]
        }
        if (Object.keys(carried).length > 0) {
          try { store?.setItem(PREFS_KEY, JSON.stringify(carried)) } catch {}
        }
        return carried
      }
    }
    return {}
  } catch {
    return {}
  }
}

export function writePrefs(patch) {
  try {
    const cur = readPrefs()
    prefStore()?.setItem(PREFS_KEY, JSON.stringify({ ...cur, ...patch }))
  } catch {}
}

export const IconColumns = ({ size = 14 }) => h('svg', {
  width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
},
h('rect', { x: 2, y: 2.5, width: 3.3, height: 11, rx: 0.8 }),
h('rect', { x: 6.35, y: 2.5, width: 3.3, height: 8, rx: 0.8 }),
h('rect', { x: 10.7, y: 2.5, width: 3.3, height: 9.5, rx: 0.8 }))

export const IconSplit = ({ size = 14 }) => (IconCompareSplitOutlineRegular
  ? h(IconCompareSplitOutlineRegular, { size, 'aria-hidden': true })
  : h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
    strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  },
  h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 1.6 }),
  h('line', { x1: 7, y1: 2.5, x2: 7, y2: 13.5 })))

export const IconCompact = ({ size = 14 }) => h('svg', {
  width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
},
h('path', { d: 'M2.5 3.5h11M2.5 6.5h11M2.5 9.5h11M2.5 12.5h11' }))

export const IconCheck = ({ size = 13 }) => (IconCheckOutlineRegular
  ? h(IconCheckOutlineRegular, { size, 'aria-hidden': true })
  : h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
    strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  },
  h('path', { d: 'M3.5 8.5 6.5 11.5 12.5 5' })))

export const IconExpand = ({ size = 14 }) => (IconFullscreenOutlineRegular
  ? h(IconFullscreenOutlineRegular, { size, 'aria-hidden': true })
  : h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('path', { d: 'M9.5 2.5h4v4M13.5 2.5L8.8 7.2M6.5 13.5h-4v-4M2.5 13.5l4.7-4.7' })))

export const IconCollapse = ({ size = 14 }) => (IconCompactOutlineRegular
  ? h(IconCompactOutlineRegular, { size, 'aria-hidden': true })
  : h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('path', { d: 'M13.5 6.5h-4v-4M9.5 6.5l4-4M2.5 9.5h4v4M6.5 9.5l-4 4' })))

export const IconPanelRight = ({ size = 14 }) => (IconPanelLeftOutlineRegular
  ? h(IconPanelLeftOutlineRegular, { size, 'aria-hidden': true })
  : h('svg', {
    width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 1.8 }), h('line', { x1: 10.2, y1: 2.5, x2: 10.2, y2: 13.5 })))

export const IconImageGlyph = ({ size = 14 }) => h('svg', {
  width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
}, h('rect', { x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }), h('circle', { cx: 5.6, cy: 6.2, r: 1.1 }), h('path', { d: 'M2.5 11.4l3.1-3 2.4 2.2 2.2-2.2 3.3 3' }))

export const MAX_ATTACHMENTS_PER_EVIDENCE = 6

export const IMAGE_EXT_RE = /\.(?:png|jpe?g|webp|gif|svg)$/i

export const ARTIFACT_ID_RE = /^[\w-]{1,160}$/

export const TASK_ASSET_URL_RE = /\/task-board\/asset\?id=([A-Za-z0-9%._:-]+)/g

export const TASK_RAW_IMAGE_URL_RE = /\/task-board\/file-raw\?[^\s)"'<>]+/g

export const PATCH_EXT_RE = /\.(?:patch|diff)$/i

export function isAbsoluteResourcePath(path) {
  return typeof path === 'string' && (path.startsWith('/') || path.startsWith('\\\\') || /^[A-Za-z]:[\\/]/.test(path) || /^dshfs:\/\/(?:fs|ro|run)(?:\/|$)/u.test(path))
}

export function resolveResourceAbsPath(ref, cwd, homeDir = '') {
  if (!ref) return ''
  const trimmed = String(ref).trim()
  if (!trimmed) return ''
  const cleanHome = typeof homeDir === 'string' ? homeDir.trim().replace(/\/+$/, '') : ''
  if (cleanHome && (trimmed === '~' || trimmed.startsWith('~/'))) {
    return trimmed === '~' ? cleanHome : `${cleanHome}/${trimmed.slice(2)}`
  }
  if (trimmed.startsWith('~') || isAbsoluteResourcePath(trimmed)) return trimmed
  let base = typeof cwd === 'string' ? cwd.trim().replace(/[\\/]+$/, '') : ''
  if (cleanHome && (base === '~' || base.startsWith('~/'))) {
    base = base === '~' ? cleanHome : `${cleanHome}/${base.slice(2)}`
  }
  if (!base) return trimmed
  return `${base}/${trimmed.replace(/^(?:\.?[\\/])+/, '')}`
}

export function encodeResourceUri({ kind, ref, title, cwd }) {
  const k = String(kind || 'file').trim().toLowerCase()
  const p = new URLSearchParams()
  if (ref) p.set('ref', String(ref))
  if (title) p.set('title', String(title))
  if (cwd && k !== 'artifact') p.set('cwd', String(cwd))
  const qs = p.toString().replace(/\(/g, '%28').replace(/\)/g, '%29')
  return `dsh-resource://${encodeURIComponent(k)}?${qs}`
}

export function parseResourceUri(href) {
  const raw = String(href ?? '').trim()
  if (!raw.startsWith('dsh-resource://')) return null
  const rest = raw.slice('dsh-resource://'.length)
  const qIdx = rest.indexOf('?')
  const kindRaw = (qIdx >= 0 ? rest.slice(0, qIdx) : rest).replace(/\/+$/, '')
  let kind = kindRaw
  try { kind = decodeURIComponent(kindRaw) } catch {}
  kind = kind.trim().toLowerCase()
  if (!['artifact', 'file', 'image', 'url', 'task'].includes(kind)) return null
  const params = new URLSearchParams(qIdx >= 0 ? rest.slice(qIdx + 1) : '')
  const ref = (params.get('ref') || '').trim()
  if (!ref || (kind === 'artifact' && !ARTIFACT_ID_RE.test(ref))) return null
  const title = (params.get('title') || '').trim()
  const cwd = (params.get('cwd') || '').trim()
  return {
    kind,
    ref,
    ...(title ? { title } : {}),
    ...(cwd && kind !== 'artifact' ? { cwd } : {}),
  }
}

export function resolveImageSrc(ref, cwd) {
  const raw = String(ref ?? '').trim()
  if (!raw) return ''
  if (raw.startsWith('/task-board/asset?id=') || raw.startsWith('/task-board/file-raw?') || /^https?:\/\//i.test(raw)) {
    return raw
  }
  const abs = resolveResourceAbsPath(raw, cwd)
  if (!abs) return ''
  const p = new URLSearchParams({ path: abs })
  if (cwd && !abs.startsWith('/') && !abs.startsWith('~')) p.set('cwd', cwd)
  return `/task-board/file-raw?${p.toString()}`
}

export function extractTaskAssetUrls(text) {
  if (typeof text !== 'string' || !text.includes('/task-board/asset?id=')) return []
  const seen = new Set()
  const out = []
  TASK_ASSET_URL_RE.lastIndex = 0
  for (const m of text.matchAll(TASK_ASSET_URL_RE)) {
    const url = m[0]
    if (seen.has(url)) continue
    seen.add(url)
    out.push(url)
  }
  return out
}

export function extractInlineImageUrls(text) {
  if (typeof text !== 'string' || !text) return []
  const seen = new Set()
  const out = []
  const push = url => {
    if (!url || seen.has(url)) return
    seen.add(url)
    out.push(url)
  }
  if (text.includes('/task-board/asset?id=')) {
    TASK_ASSET_URL_RE.lastIndex = 0
    for (const m of text.matchAll(TASK_ASSET_URL_RE)) push(m[0])
  }
  if (text.includes('/task-board/file-raw?')) {
    TASK_RAW_IMAGE_URL_RE.lastIndex = 0
    for (const m of text.matchAll(TASK_RAW_IMAGE_URL_RE)) push(m[0])
  }
  return out
}

export function extractAllTaskImageUrls(task, activeSpecMd, projectCwd) {
  const seen = new Set()
  const out = []
  const push = (src, alt = '') => {
    if (!src || seen.has(src)) return
    seen.add(src)
    out.push({ src, alt })
  }
  for (const url of extractInlineImageUrls(activeSpecMd ?? task?.description ?? '')) {
    push(url, '')
  }
  for (const ev of Array.isArray(task?.evidences) ? task.evidences : []) {
    for (const att of Array.isArray(ev.attachments) ? ev.attachments : []) {
      if (att.kind === 'image' || (att.kind === 'file' && IMAGE_EXT_RE.test(att.ref || ''))) {
        push(resolveImageSrc(att.ref, att.cwd || projectCwd || ''), att.title || ev.kind || '')
      }
    }
    if (typeof ev.uri === 'string' && ev.uri) {
      if (ev.uri.startsWith('/task-board/asset?id=') || ev.uri.startsWith('/task-board/file-raw?') || IMAGE_EXT_RE.test(ev.uri)) {
        push(resolveImageSrc(ev.uri, projectCwd || ''), ev.kind || '')
      }
    }
  }
  for (const note of Array.isArray(task?.notes) ? task.notes : []) {
    for (const url of extractInlineImageUrls(note.body || '')) {
      push(url, '')
    }
  }
  return out
}

export const normalizeChecklistKey = text => String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

export function extractSpecChecklist(md) {
  if (typeof md !== 'string' || !md) return []
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  const out = []
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  for (const line of lines) {
    const trimmed = line.trimStart()
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
    if (fenceMatch) {
      const ch = fenceMatch[1][0]
      const len = fenceMatch[1].length
      if (!inFence) {
        inFence = true
        fenceChar = ch
        fenceLen = len
      } else if (ch === fenceChar && len >= fenceLen && trimmed.slice(len).trim() === '') {
        inFence = false
      }
      continue
    }
    if (inFence) continue
    const match = /^\s*[-*+]\s+\[([ xX])\]\s+(.+?)\s*$/.exec(line)
    if (!match) continue
    const text = match[2].replace(/\s+/g, ' ').trim()
    if (!text) continue
    out.push({ checked: match[1].toLowerCase() === 'x', text })
  }
  return out
}

export function toggleMarkdownChecklistItem(md, targetIdx) {
  if (typeof md !== 'string' || !md || targetIdx < 0) return null
  const useCrlf = md.includes('\r\n')
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  let seen = 0
  let changed = false
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const trimmed = line.trimStart()
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
    if (fenceMatch) {
      const ch = fenceMatch[1][0]
      const len = fenceMatch[1].length
      if (!inFence) {
        inFence = true
        fenceChar = ch
        fenceLen = len
      } else if (ch === fenceChar && len >= fenceLen && trimmed.slice(len).trim() === '') {
        inFence = false
      }
      continue
    }
    if (inFence) continue
    const match = /^(\s*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\](?:\s.*|$))/.exec(line)
    if (!match) continue
    if (seen === targetIdx) {
      const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x'
      lines[i] = `${match[1]}${nextMark}${match[3]}`
      changed = true
      break
    }
    seen += 1
  }
  if (!changed) return null
  return lines.join(useCrlf ? '\r\n' : '\n')
}

export const SKILL_TOKEN_RE = /(?:^|[\s([{"'`])\/([a-zA-Z0-9][a-zA-Z0-9._-]{1,63})(?=$|[\s.,;:!?)\]}"'`])/g

export function extractTaskSkillNames(md, knownNames = null) {
  if (typeof md !== 'string' || !md) return []
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  const out = []
  const seen = new Set()
  for (const line of lines) {
    const trimmed = line.trimStart()
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
    if (fenceMatch) {
      const ch = fenceMatch[1][0]
      const len = fenceMatch[1].length
      if (!inFence) {
        inFence = true
        fenceChar = ch
        fenceLen = len
      } else if (ch === fenceChar && len >= fenceLen && trimmed.slice(len).trim() === '') {
        inFence = false
      }
      continue
    }
    if (inFence) continue
    const stripped = line.replace(/`[^`]*`/g, ' ')
    SKILL_TOKEN_RE.lastIndex = 0
    let m
    while ((m = SKILL_TOKEN_RE.exec(stripped)) !== null) {
      const name = m[1]
      if (!name || seen.has(name)) continue
      if (knownNames && knownNames.size > 0 && !knownNames.has(name)) continue
      seen.add(name)
      out.push(name)
    }
  }
  return out
}

export function insertSkillTokenIntoMarkdown(md, skillName) {
  const clean = String(skillName ?? '').trim().replace(/^\/+/, '')
  if (!clean) return String(md ?? '')
  const cur = String(md ?? '')
  if (extractTaskSkillNames(cur).includes(clean)) return cur
  const token = `/${clean}`
  if (!cur.trim()) return token
  return `${cur.trimEnd()}\n\n${token}`
}

export function removeSkillTokenFromMarkdown(md, skillName) {
  const clean = String(skillName ?? '').trim().replace(/^\/+/, '')
  if (!clean || typeof md !== 'string') return String(md ?? '')
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(^|[\\s([{"'])/${escaped}(?=$|[\\s.,;:!?)\\]}"'])`, 'g')
  return md
    .replace(re, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function buildTaskDeepLink(identifier) {
  const id = String(identifier ?? '').trim()
  if (!id) return ''
  try {
    if (typeof window !== 'undefined' && window.location?.href) {
      const url = new URL(window.location.href)
      url.searchParams.set('panel', 'task-board')
      url.searchParams.set('task', id)
      return url.toString()
    }
  } catch {}
  return `dsh://task-board/${id}`
}

export function getNextLogicalStage(projectStages, currentStage) {
  if (!Array.isArray(projectStages) || projectStages.length === 0) return null
  if (currentStage && isClosedCategory(currentStage.category)) return null
  const pipeline = projectStages.filter(s => s.category !== 'cancelled')
  if (pipeline.length === 0) return null
  const idx = currentStage ? pipeline.findIndex(s => s.id === currentStage.id) : -1
  if (idx < 0) return pipeline[0]
  return idx + 1 < pipeline.length ? pipeline[idx + 1] : null
}

export const specPathImages = {
  resolve(value) {
    const raw = String(value ?? '').trim()
    if (!raw) return undefined
    if (raw.startsWith('/task-board/asset?id=') || raw.startsWith('/task-board/file-raw?')) {
      try {
        if (typeof window !== 'undefined' && window.location?.origin) {
          return new URL(raw, window.location.origin).href
        }
      } catch {}
    }
    return undefined
  },
}

export function fileToDataBase64(file) {
  return new Promise((resolve, reject) => {
    if (typeof FileReader !== 'function') {
      reject(new Error('FileReader unavailable'))
      return
    }
    const reader = new FileReader()
    reader.addEventListener('load', () => {
      const res = typeof reader.result === 'string' ? reader.result : ''
      const comma = res.indexOf(',')
      resolve(comma >= 0 ? res.slice(comma + 1) : res)
    }, { once: true })
    reader.addEventListener('error', () => reject(reader.error || new Error('Failed to read image file')), { once: true })
    reader.readAsDataURL(file)
  })
}

export function guessImageMediaType(file) {
  const t0 = String(file?.type || '').trim().toLowerCase()
  if (t0 === 'image/jpg') return 'image/jpeg'
  if (t0 === 'image/png' || t0 === 'image/jpeg' || t0 === 'image/webp' || t0 === 'image/gif') return t0
  const name = String(file?.name || '').toLowerCase()
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
  if (name.endsWith('.webp')) return 'image/webp'
  if (name.endsWith('.gif')) return 'image/gif'
  return 'image/png'
}

export function extractClipboardImageFiles(dataTransfer) {
  if (!dataTransfer) return []
  const out = []
  if (dataTransfer.items && dataTransfer.items.length > 0) {
    for (const item of dataTransfer.items) {
      if (item.kind === 'file' && /^image\/(?:png|jpeg|jpg|webp|gif)$/i.test(item.type || '')) {
        const f = item.getAsFile?.()
        if (f) out.push(f)
      }
    }
  }
  if (out.length === 0 && dataTransfer.files && dataTransfer.files.length > 0) {
    for (const f of dataTransfer.files) {
      if (/^image\/(?:png|jpeg|jpg|webp|gif)$/i.test(f.type || '') || /\.(?:png|jpe?g|webp|gif)$/i.test(f.name || '')) {
        out.push(f)
      }
    }
  }
  return out
}

export function useMediaQuery(query, fallback = false) {
  const [matches, setMatches] = React.useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return fallback
    try { return Boolean(window.matchMedia(query).matches) } catch { return fallback }
  })
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const mq = window.matchMedia(query)
    const onChange = e => setMatches(Boolean(e.matches))
    setMatches(Boolean(mq.matches))
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [query])
  return matches
}

export function StageIcon({ category, color, size = 14 }) {
  const c = color || 'var(--dsw-alias-label-tertiary)'
  if (category === 'completed') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
      h('circle', { cx: 8, cy: 8, r: 6.2, fill: c }),
      h('path', { d: 'M5.2 8.2 7.1 10.1 11 6', stroke: 'var(--dsw-alias-label-on-color)', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }))
  }
  if (category === 'cancelled') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
      h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.3 }),
      h('path', { d: 'M4.5 11.5 11.5 4.5', stroke: c, strokeWidth: 1.3, strokeLinecap: 'round' }))
  }
  if (category === 'started') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
      h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.3 }),
      h('path', { d: 'M8 4a4 4 0 0 1 0 8V4z', fill: c }))
  }
  return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
    h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.3, strokeDasharray: '2.4 1.8' }))
}

export function PriorityIcon({ priority, size = 13 }) {
  if (priority === 'urgent') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none', color: 'var(--dsw-alias-state-error-primary)' } },
      h('rect', { x: 2, y: 2, width: 12, height: 12, rx: 3, fill: 'currentColor' }),
      h('path', { d: 'M8 4.8v4', stroke: 'var(--dsw-alias-label-on-color)', strokeWidth: 1.7, strokeLinecap: 'round' }),
      h('circle', { cx: 8, cy: 11.2, r: 0.9, fill: 'var(--dsw-alias-label-on-color)' }))
  }
  if (priority === 'none') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none', color: 'var(--dsw-alias-label-tertiary)' } },
      h('path', { d: 'M3 8h2M7 8h2M11 8h2', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }))
  }
  const bars = priority === 'high' ? 3 : priority === 'medium' ? 2 : 1
  const color = priority === 'high'
    ? 'var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))'
    : priority === 'medium'
      ? 'var(--dsw-alias-state-business-primary)'
      : 'var(--dsw-alias-label-secondary)'
  return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none', color } },
    h('rect', { x: 2.5, y: 9.5, width: 2.6, height: 4, rx: 0.8, fill: 'currentColor', opacity: bars >= 1 ? 1 : 0.22 }),
    h('rect', { x: 6.7, y: 6.5, width: 2.6, height: 7, rx: 0.8, fill: 'currentColor', opacity: bars >= 2 ? 1 : 0.22 }),
    h('rect', { x: 10.9, y: 3.5, width: 2.6, height: 10, rx: 0.8, fill: 'currentColor', opacity: bars >= 3 ? 1 : 0.22 }))
}

export function ResourceIcon({ kind, subtype, path, size = 14 }) {
  if (kind === 'file' && path && FileTypeIcon) {
    return h(FileTypeIcon, { path, size })
  }
  if (kind === 'artifact' && IconLayersOutlineRegular) {
    return h(IconLayersOutlineRegular, { size, 'aria-hidden': true })
  }
  if (kind === 'artifact') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
      h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 2 }),
      h('path', { d: 'M5 10.5 7.4 7.5 9.6 9.5 11.4 6.2' }),
      h('circle', { cx: 5.2, cy: 5.5, r: 0.9, fill: 'currentColor', stroke: 'none' }))
  }
  if (kind === 'image') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
      h('rect', { x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }),
      h('circle', { cx: 5.6, cy: 6.2, r: 1.1 }),
      h('path', { d: 'M2.5 11.4l3.1-3 2.4 2.2 2.2-2.2 3.3 3' }))
  }
  if (kind === 'github') {
    if (subtype === 'pr') {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
        h('circle', { cx: 4.5, cy: 4, r: 1.5 }),
        h('circle', { cx: 4.5, cy: 12, r: 1.5 }),
        h('circle', { cx: 11.5, cy: 12, r: 1.5 }),
        h('path', { d: 'M4.5 5.5v5M11.5 10.5V6.5a2 2 0 0 0-2-2H8m1-1.5L7.5 4.5 9 6' }))
    }
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
      h('circle', { cx: 8, cy: 8, r: 5.5 }),
      h('circle', { cx: 8, cy: 8, r: 1.2, fill: 'currentColor', stroke: 'none' }))
  }
  if (kind === 'url') {
    return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
      h('path', { d: 'M6.8 9.2l2.4-2.4M5.3 7.3L3.9 8.7a2.4 2.4 0 1 0 3.4 3.4l1.4-1.4M10.7 8.7l1.4-1.4a2.4 2.4 0 1 0-3.4-3.4L7.3 5.3' }))
  }
  return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
    h('path', { d: 'M4 2.2h5.2L12.5 5.5v8.3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z' }),
    h('path', { d: 'M9 2.3v3.4h3.4M5.4 8.2h5.2M5.4 10.8h3.6' }))
}

export function formatBytes(n) {
  if (!Number.isFinite(n) || n < 0) return ''
  if (typeof fileSizeText === 'function') return fileSizeText(n)
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`
  return `${(n / (1024 * 1024)).toFixed(1)} MiB`
}

export function KeyHint({ keys, className }) {
  const list = Array.isArray(keys) ? keys : [keys]
  if (ShortcutKeys) return h(ShortcutKeys, { keys: list, className: className || 'tbp-sk' })
  return h('kbd', { className: ['tbp-kbd', className].filter(Boolean).join(' '), 'aria-hidden': true }, list.join(' '))
}

export function FilterChip({ active, onClick, className, disabled, children }) {
  if (Pill) {
    return h(Pill, {
      active: Boolean(active),
      disabled,
      className: ['tbp-pill-chip', className].filter(Boolean).join(' '),
      'aria-pressed': Boolean(active),
      onClick,
    }, children)
  }
  return h('button', {
    type: 'button',
    disabled,
    className: ['tbp-chip', className].filter(Boolean).join(' '),
    'aria-pressed': Boolean(active),
    onClick,
  }, children)
}
