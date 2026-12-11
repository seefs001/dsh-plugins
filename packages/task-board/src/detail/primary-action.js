const REVIEW_STAGE_RE = /review|验收|审查/i
const IS_MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '')

export const MOD_KEY = IS_MAC ? '⌘' : 'Ctrl'

export function isClosedCategory(category) {
  return category === 'completed' || category === 'cancelled'
}

export function formatDurationCompact(ms) {
  const safe = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0
  if (safe >= 3600) {
    const hrs = Math.floor(safe / 3600)
    const mins = Math.floor((safe % 3600) / 60)
    return `${hrs}h ${String(mins).padStart(2, '0')}m`
  }
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function toLocalIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function computeDuePresets(now = new Date()) {
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const today = toLocalIsoDate(base)
  const tomorrowDate = new Date(base.getTime())
  tomorrowDate.setDate(tomorrowDate.getDate() + 1)
  const tomorrow = toLocalIsoDate(tomorrowDate)
  const dow = base.getDay()
  let daysToFri = (5 - dow + 7) % 7
  if (daysToFri === 0) daysToFri = 7
  const fridayDate = new Date(base.getTime())
  fridayDate.setDate(fridayDate.getDate() + daysToFri)
  const friday = toLocalIsoDate(fridayDate)
  const daysToNextMon = ((8 - dow) % 7) || 7
  const nextMonDate = new Date(base.getTime())
  nextMonDate.setDate(nextMonDate.getDate() + daysToNextMon)
  const nextMonday = toLocalIsoDate(nextMonDate)
  return [
    { key: 'today', date: today, labelKey: 'duePresetToday' },
    { key: 'tomorrow', date: tomorrow, labelKey: 'duePresetTomorrow' },
    { key: 'friday', date: friday, labelKey: 'duePresetFriday' },
    { key: 'next_monday', date: nextMonday, labelKey: 'duePresetNextMonday' },
  ]
}

export function parseQuickCreateInput(raw, { labels = [] } = {}) {
  const tokens = String(raw ?? '').trim().split(/\s+/).filter(Boolean)
  const titleParts = []
  let priority = null
  const labelIds = []
  const labelByName = new Map()
  for (const lbl of labels) {
    if (lbl?.name) labelByName.set(lbl.name.toLowerCase(), lbl.id)
  }
  const prioMap = {
    '!urgent': 'urgent',
    '!u': 'urgent',
    '!1': 'urgent',
    '!high': 'high',
    '!h': 'high',
    '!2': 'high',
    '!medium': 'medium',
    '!med': 'medium',
    '!m': 'medium',
    '!3': 'medium',
    '!low': 'low',
    '!l': 'low',
    '!4': 'low',
    '!none': 'none',
    '!0': 'none',
  }
  for (const tok of tokens) {
    const low = tok.toLowerCase()
    if (!priority && Object.hasOwn(prioMap, low)) {
      priority = prioMap[low]
      continue
    }
    if (tok.startsWith('#') && tok.length > 1) {
      const needle = tok.slice(1).toLowerCase()
      const exactId = labelByName.get(needle)
      let hitId = exactId ?? null
      if (!hitId) {
        for (const [name, id] of labelByName.entries()) {
          if (name.startsWith(needle)) { hitId = id; break }
        }
      }
      if (hitId) {
        if (!labelIds.includes(hitId)) labelIds.push(hitId)
        continue
      }
    }
    titleParts.push(tok)
  }
  return {
    title: titleParts.join(' ').trim(),
    priority,
    labelIds,
  }
}

export function resolvePrimaryAction({
  task,
  hasUnpublished = false,
  taskRt = null,
  depInfo = null,
  currentStage = null,
  projectStages = [],
  missingEvidences = [],
  activeSessionId = null,
  nextStage = null,
  resolveSessionId = null,
}) {
  const closed = Boolean(currentStage && isClosedCategory(currentStage.category))
  const unresolved = Array.isArray(depInfo?.unresolved) ? depInfo.unresolved : []
  if (!closed && unresolved.length > 0) {
    const first = unresolved[0]
    return {
      kind: 'dep',
      targetTaskId: first.id,
      identifier: first.identifier,
      labelKey: 'primaryGoDep',
      tone: 'outline',
      shortcut: [MOD_KEY, '↵'],
    }
  }
  if (hasUnpublished) {
    return {
      kind: 'publish',
      labelKey: 'primaryPublishSpec',
      tone: 'primary',
      shortcut: [MOD_KEY, '↵'],
    }
  }
  if (taskRt && (taskRt.state === 'running' || taskRt.state === 'needs_attention')) {
    const sid = typeof resolveSessionId === 'function'
      ? resolveSessionId(task, activeSessionId)
      : (taskRt.sessionId || activeSessionId || task.primarySessionId || task.sessionIds?.[0] || null)
    if (sid) {
      return {
        kind: 'session',
        sessionId: sid,
        rt: taskRt,
        labelKey: 'primaryOpenLive',
        tone: 'live',
        shortcut: [MOD_KEY, '↵'],
      }
    }
  }
  const isReview = Boolean(currentStage && (currentStage.id === 'stg_review' || REVIEW_STAGE_RE.test(currentStage.name || '')))
  const doneStage = projectStages.find(s => s.category === 'completed') ?? null
  if (!closed && isReview && missingEvidences.length === 0 && doneStage) {
    return {
      kind: 'done',
      stageId: doneStage.id,
      stageName: doneStage.name,
      labelKey: 'primaryMarkDone',
      tone: 'primary',
      shortcut: [MOD_KEY, '↵'],
    }
  }
  if (!closed && (!Array.isArray(task.sessionIds) || task.sessionIds.length === 0)) {
    return {
      kind: 'start',
      labelKey: 'primaryStartChat',
      tone: 'primary',
      shortcut: [MOD_KEY, '↵'],
    }
  }
  if (!closed && nextStage) {
    return {
      kind: 'advance',
      stageId: nextStage.id,
      stageName: nextStage.name,
      labelKey: 'specQuickAdvance',
      tone: 'outline',
      shortcut: [MOD_KEY, '↵'],
    }
  }
  return {
    kind: 'start',
    labelKey: 'startChat',
    tone: 'outline',
    shortcut: [MOD_KEY, '↵'],
  }
}

export function computeLineDiffStats(oldText, newText) {
  const prev = String(oldText ?? '').split('\n')
  const next = String(newText ?? '').split('\n')
  const prevCounts = new Map()
  for (const line of prev) prevCounts.set(line, (prevCounts.get(line) || 0) + 1)
  let unchanged = 0
  for (const line of next) {
    const c = prevCounts.get(line) || 0
    if (c > 0) {
      prevCounts.set(line, c - 1)
      unchanged += 1
    }
  }
  return {
    added: Math.max(0, next.length - unchanged),
    removed: Math.max(0, prev.length - unchanged),
  }
}

export function extractMarkdownHeadings(markdown) {
  const lines = String(markdown ?? '').split('\n')
  const out = []
  let inFence = false
  for (const line of lines) {
    if (/^\s*(?:```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const m = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line)
    if (m) {
      const text = m[2].replace(/[*_`~[\]]/g, '').trim()
      if (text) out.push({ level: m[1].length, text })
    }
  }
  return out
}

export function buildAgentContextMarkdown({
  task,
  state,
  tasksById,
  stageById,
  projectById,
  activeSpecMd,
  displayStageName,
  prioLabel,
}) {
  const project = projectById.get(task.projectId) ?? state.projects?.[0] ?? null
  const identifier = `${project?.key ?? 'TASK'}-${task.number}`
  const stage = stageById.get(task.statusId) ?? null
  const stageText = stage ? displayStageName(stage.name) : ''
  const lines = [`# ${identifier} ${task.title}`]
  const meta = []
  if (stageText) meta.push(`Stage: ${stageText}`)
  if (task.priority && task.priority !== 'none') meta.push(`Priority: ${prioLabel || task.priority}`)
  if (project?.name) meta.push(`Project: ${project.name}`)
  if (task.dueAt) meta.push(`Due: ${task.dueAt}`)
  if (Number.isInteger(task.specRev) && task.specRev >= 1) {
    const pub = Number.isInteger(task.publishedSpecRev) ? task.publishedSpecRev : 0
    meta.push(`Spec: v${task.specRev}${pub < task.specRev ? ` (published v${pub})` : ''}`)
  }
  meta.push(`Card: ~/.dsh/fs/board/tasks/${identifier}.md`)
  if (meta.length > 0) lines.push('', meta.join(' | '))

  const body = String(activeSpecMd ?? task.description ?? '').trim()
  if (body) {
    lines.push('', '## Spec', '', body)
  }

  const depIds = Array.isArray(task.dependsOn) ? task.dependsOn : []
  if (depIds.length > 0) {
    lines.push('', '## Dependencies', '')
    for (const depId of depIds) {
      const dep = tasksById.get(depId)
      if (!dep) continue
      const dp = projectById.get(dep.projectId)
      const ds = stageById.get(dep.statusId)
      const mark = ds?.category === 'completed' ? 'x' : (ds?.category === 'cancelled' ? '-' : ' ')
      const stLabel = ds ? displayStageName(ds.name) : ''
      lines.push(`- [${mark}] ${dp?.key ?? 'TASK'}-${dep.number} ${dep.title}${stLabel ? ` (${stLabel})` : ''}`)
    }
  }

  const subtasks = (state.tasks ?? [])
    .filter(tk => tk.parentTaskId === task.id)
    .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
  if (subtasks.length > 0) {
    lines.push('', '## Subtasks', '')
    for (const sub of subtasks) {
      const sp = projectById.get(sub.projectId) ?? project
      const ss = stageById.get(sub.statusId)
      const mark = ss?.category === 'completed' ? 'x' : ' '
      lines.push(`- [${mark}] ${sp?.key ?? 'TASK'}-${sub.number} ${sub.title}`)
    }
  }

  const evidences = Array.isArray(task.evidences) ? task.evidences : []
  if (evidences.length > 0) {
    lines.push('', '## Verification Evidence', '')
    for (const ev of evidences) {
      lines.push(`- [${ev.kind}] ${ev.summary}${ev.uri ? ` (${ev.uri})` : ''}`)
    }
  }

  const links = Array.isArray(task.links) ? task.links : []
  if (links.length > 0) {
    lines.push('', '## Links', '')
    for (const l of links.slice(0, 16)) {
      lines.push(`- [${l.kind}${l.subtype ? `/${l.subtype}` : ''}] ${l.title} (${l.ref})`)
    }
  }

  return `${lines.join('\n')}\n`
}
