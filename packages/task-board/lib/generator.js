import { readdir, readFile, realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { isWithinDir } from './dsh-fs.js'
import { parseFrontmatterDoc } from './fs-store.js'
import {
  CANVAS_FILE_RE,
  MAX_DESC_BYTES,
  MAX_NOTE_BYTES,
  MAX_TITLE_LEN,
  OpError,
  PRIORITIES,
  defaultStageForProject,
  findTaskIds,
  firstStartedStage,
  isAutoLinkCandidateFile,
  isClosedCategory,
  labelsForProject,
  normalizeCwd,
  resolveProject,
  resolveStage,
  resolveTask,
  reviewStageForProject,
  stagesForProject,
  taskIdentifier,
} from './state.js'

const MAX_TRANSCRIPT_CHARS = 56_000
const MAX_MESSAGE_CHARS = 2_800
const MAX_DIGEST_USER_CHARS = 320
const MAX_DIGEST_ASSISTANT_CHARS = 480
const MAX_FILE_CANDIDATES = 15
const MAX_MEMORIAL_CANDIDATES = 6
const MAX_FOCUS_CHARS = 600
const MAX_GENERATED_TASKS = 12
const MAX_SUBTASKS_PER_TASK = 10
const MAX_LINKS_PER_DRAFT = 8
const MAX_NEW_LABELS_PER_TASK = 2
const MAX_NEW_LABEL_LEN = 40
const MAX_SUBTASK_DESC_LEN = 4_000
const MAX_MENTIONED_TASKS = 10
const MAX_TITLE_INPUT_CHARS = 8_000
const TITLE_HEAD_CHARS = 6_000
const TITLE_TAIL_CHARS = 1_800
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const REMOTE_URL_RE = /^(?:https?|data|blob|file):/i
const INTERNAL_LABEL_ID_RE = /^lbl_[a-z0-9_-]+$/i
const PATH_ARG_KEYS = ['path', 'file_path', 'target_file', 'Path', 'filePath', 'targetPath', 'file']

const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const asciiLower = v => String(v ?? '').trim().replace(/[A-Z]+/g, m => m.toLowerCase())

function clampBytes(text, maxBytes) {
  const s = typeof text === 'string' ? text : ''
  if (Buffer.byteLength(s, 'utf8') <= maxBytes) return s
  const buf = Buffer.allocUnsafe(maxBytes)
  const written = buf.write(s, 0, maxBytes, 'utf8')
  return s.slice(0, buf.toString('utf8', 0, written).length)
}

function localDateString(now = new Date()) {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function extractTextBlocks(content) {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return content
    .filter(b => b?.type === 'text' && typeof b.text === 'string' && b.text.trim())
    .map(b => b.text.trim())
    .join('\n\n')
}

function cleanRoute(raw) {
  if (!isRecord(raw)) return null
  const provider = typeof raw.provider === 'string' ? raw.provider.trim() : ''
  const model = typeof raw.model === 'string' ? raw.model.trim() : ''
  if (!provider || !model) return null
  const effort = typeof raw.reasoningEffort === 'string' ? raw.reasoningEffort.trim() : ''
  return { provider, model, ...(effort ? { reasoningEffort: effort } : {}) }
}

function sameRoute(a, b) {
  return Boolean(
    a && b
    && a.provider === b.provider
    && a.model === b.model
    && (a.reasoningEffort ?? '') === (b.reasoningEffort ?? ''),
  )
}

function parseMaybeJsonObject(raw) {
  if (isRecord(raw)) return raw
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed.startsWith('{')) return null
  try {
    const parsed = JSON.parse(trimmed)
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

function collectPathsFromArgs(argsObj, rawPaths) {
  if (!isRecord(argsObj)) return
  for (const key of PATH_ARG_KEYS) {
    const val = argsObj[key]
    if (typeof val === 'string' && val.trim()) rawPaths.push(val.trim())
  }
  if (Array.isArray(argsObj.files)) {
    for (const item of argsObj.files) {
      if (typeof item === 'string' && item.trim()) rawPaths.push(item.trim())
      else if (isRecord(item) && typeof item.path === 'string' && item.path.trim()) rawPaths.push(item.path.trim())
    }
  }
}

function compactTurnDigest(turn, idx) {
  const limit = turn.role === 'User' ? MAX_DIGEST_USER_CHARS : MAX_DIGEST_ASSISTANT_CHARS
  const compact = turn.text.replace(/\s+/g, ' ').trim()
  const snippet = compact.length <= limit ? compact : `${compact.slice(0, limit)}…`
  return `[Turn ${idx + 1} · ${turn.role}] ${snippet}`
}

function buildWindowedTranscript(turns) {
  if (turns.length === 0) return ''
  const fullEntries = turns.map((turn, idx) => `### Turn ${idx + 1} · ${turn.role}\n${turn.text}`)
  const fullJoined = fullEntries.join('\n\n')
  if (fullJoined.length <= MAX_TRANSCRIPT_CHARS) return fullJoined

  const headBudget = Math.floor(MAX_TRANSCRIPT_CHARS * 0.22)
  const tailBudget = Math.floor(MAX_TRANSCRIPT_CHARS * 0.48)
  const midBudget = MAX_TRANSCRIPT_CHARS - headBudget - tailBudget

  const head = []
  let headChars = 0
  let headEnd = 0
  for (let i = 0; i < turns.length; i += 1) {
    const entry = fullEntries[i]
    if (head.length > 0 && headChars + entry.length > headBudget) break
    head.push(entry)
    headChars += entry.length + 2
    headEnd = i + 1
  }

  const tail = []
  let tailChars = 0
  let tailStart = turns.length
  for (let i = turns.length - 1; i >= headEnd; i -= 1) {
    const entry = fullEntries[i]
    if (tail.length > 0 && tailChars + entry.length > tailBudget) break
    tail.unshift(entry)
    tailChars += entry.length + 2
    tailStart = i
  }

  const middleLines = []
  let midChars = 0
  for (let i = headEnd; i < tailStart; i += 1) {
    const line = compactTurnDigest(turns[i], i)
    if (midChars + line.length + 1 > midBudget) {
      const remaining = tailStart - i
      if (remaining > 0) middleLines.push(`... (${remaining} earlier turn(s) omitted due to length cap)`)
      break
    }
    middleLines.push(line)
    midChars += line.length + 1
  }

  const sections = [head.join('\n\n')]
  if (middleLines.length > 0) {
    sections.push(`### Middle Session Digest (Turns ${headEnd + 1}–${tailStart}, condensed)\n${middleLines.join('\n')}`)
  }
  if (tail.length > 0) sections.push(tail.join('\n\n'))
  return sections.join('\n\n')
}

export function extractSessionContext(events) {
  const turns = []
  const rawPaths = []
  const deliverablePaths = []
  let lastUsed = null
  let pending = null
  let fallbackSource = null
  let sessionTitle = ''
  let eventCwd = null

  for (const ev of Array.isArray(events) ? events : []) {
    if (!isRecord(ev)) continue
    if (ev.type === 'session/title' && typeof ev.data?.title === 'string' && ev.data.title.trim()) {
      sessionTitle = ev.data.title.trim()
      continue
    }
    if (ev.type === 'workspace-root/change' && typeof ev.data?.cwd === 'string' && ev.data.cwd.trim()) {
      eventCwd = normalizeCwd(ev.data.cwd)
      continue
    }
    if (ev.type === 'model/selection') {
      const sel = cleanRoute(ev.data)
      if (sel) pending = sel
      continue
    }
    if (ev.type === 'request/header') {
      const cfg = cleanRoute(ev.data?.header?.config)
      if (cfg) {
        lastUsed = cfg
        if (pending && sameRoute(pending, cfg)) pending = null
      }
      continue
    }
    if (ev.type === 'deliverables/presented') {
      collectPathsFromArgs({ files: ev.data?.files }, rawPaths)
      collectPathsFromArgs({ files: ev.data?.files }, deliverablePaths)
      continue
    }
    if (ev.type === 'tool/call') {
      const argsObj = parseMaybeJsonObject(ev.data?.arguments ?? ev.data?.args ?? ev.data?.input)
      if (argsObj) collectPathsFromArgs(argsObj, rawPaths)
      continue
    }
    if (ev.type === 'user/message') {
      const kind = ev.data?.source?.kind
      if (kind !== undefined && kind !== 'user' && kind !== 'steering') continue
      const text = extractTextBlocks(ev.data?.content)
      if (text) turns.push({ role: 'User', text: text.slice(0, MAX_MESSAGE_CHARS) })
      continue
    }
    if (ev.type === 'assistant/message') {
      const msg = isRecord(ev.data?.message) ? ev.data.message : ev.data
      const src = cleanRoute(msg?.source)
      if (src) fallbackSource = src
      const content = msg?.content
      if (Array.isArray(content)) {
        for (const block of content) {
          if (!isRecord(block)) continue
          if (block.type === 'tool-call' || block.type === 'tool_use') {
            const argsObj = parseMaybeJsonObject(block.args ?? block.input ?? block.arguments)
            if (argsObj) collectPathsFromArgs(argsObj, rawPaths)
          }
        }
      }
      const text = extractTextBlocks(content)
      if (text) turns.push({ role: 'Assistant', text: text.slice(0, MAX_MESSAGE_CHARS) })
    }
  }

  return {
    turns,
    transcript: buildWindowedTranscript(turns),
    turnCount: turns.length,
    rawPaths,
    deliverablePaths,
    sessionTitle,
    eventCwd,
    lastRoute: pending ?? lastUsed ?? fallbackSource,
  }
}

function deriveCanvasTitleFromName(fileName) {
  const stem = fileName.replace(CANVAS_FILE_RE, '')
  return stem
    .split(/[-_]+/)
    .filter(Boolean)
    .map(part => (part === part.toUpperCase() ? part : `${part[0].toUpperCase()}${part.slice(1)}`))
    .join(' ') || fileName
}

async function verifyWorkspaceCandidates(rawPaths, effectiveCwd, deliverablePaths = []) {
  if (!effectiveCwd || !Array.isArray(rawPaths) || rawPaths.length === 0) return []
  const logicalRoot = resolve(effectiveCwd)
  let realRoot
  try {
    realRoot = await realpath(logicalRoot)
    const rootStat = await stat(realRoot)
    if (!rootStat.isDirectory()) return []
  } catch {
    return []
  }

  const deliverableSet = new Set(
    (Array.isArray(deliverablePaths) ? deliverablePaths : [])
      .filter(p => typeof p === 'string' && p.trim())
      .map(p => p.trim()),
  )

  const orderedUnique = []
  const seenRaw = new Set()
  for (let i = rawPaths.length - 1; i >= 0; i -= 1) {
    const raw = rawPaths[i]
    if (typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!trimmed || trimmed.includes('\0') || trimmed.length > 1024 || REMOTE_URL_RE.test(trimmed)) continue
    if (seenRaw.has(trimmed)) continue
    seenRaw.add(trimmed)
    orderedUnique.push(trimmed)
  }

  const candidateRank = p => (CANVAS_FILE_RE.test(p) ? 2 : (deliverableSet.has(p) ? 1 : 0))
  orderedUnique.sort((a, b) => candidateRank(b) - candidateRank(a))

  const verified = []
  const seenKey = new Set()
  for (const raw of orderedUnique) {
    if (verified.length >= MAX_FILE_CANDIDATES) break
    let expanded = raw
    if (expanded === '~') expanded = homedir()
    else if (expanded.startsWith('~/')) expanded = `${homedir()}${expanded.slice(1)}`

    const candidateAbs = isAbsolute(expanded) ? resolve(expanded) : resolve(realRoot, expanded)
    if (!isWithinDir(realRoot, candidateAbs) && !isWithinDir(logicalRoot, candidateAbs)) continue

    let realTarget
    try {
      realTarget = await realpath(candidateAbs)
    } catch {
      continue
    }
    if (!isWithinDir(realRoot, realTarget)) continue

    let info
    try {
      info = await stat(realTarget)
    } catch {
      continue
    }
    if (!info.isFile()) continue

    const relPath = relative(realRoot, realTarget).split(sep).join('/')
    if (!isAutoLinkCandidateFile(relPath, { fromDeliverable: deliverableSet.has(raw) })) continue
    const kind = CANVAS_FILE_RE.test(relPath) ? 'canvas' : 'file'
    const key = `${kind}:${relPath}`
    if (seenKey.has(key)) continue
    seenKey.add(key)

    const base = basename(relPath)
    verified.push({
      kind,
      ref: relPath,
      title: kind === 'canvas' ? deriveCanvasTitleFromName(base) : base,
      cwd: effectiveCwd,
    })
  }
  return verified
}

async function discoverSessionMemorials(dshHome, sessionId) {
  if (!dshHome || !sessionId) return []
  const memorialsDir = join(dshHome, 'fs', 'memorials')
  let entries
  try {
    entries = await readdir(memorialsDir, { withFileTypes: true })
  } catch {
    return []
  }

  const found = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (entry.name.startsWith('.') || entry.name.startsWith('new-')) continue
    const briefPath = join(memorialsDir, entry.name, 'brief.md')
    let raw
    try {
      raw = await readFile(briefPath, 'utf8')
    } catch {
      continue
    }
    const doc = parseFrontmatterDoc(raw)
    if (!doc.ok || doc.data.sessionId !== sessionId) continue
    const id = typeof doc.data.id === 'string' && doc.data.id.trim() ? doc.data.id.trim() : entry.name
    const subtype = doc.data.kind === 'board' ? 'board' : 'doc'
    const title = typeof doc.data.title === 'string' && doc.data.title.trim()
      ? doc.data.title.trim().slice(0, 180)
      : id
    const updatedAt = Number.isFinite(doc.data.updatedAt) ? doc.data.updatedAt : 0
    found.push({ kind: 'memorial', ref: id, subtype, title, updatedAt })
  }

  found.sort((a, b) => (b.updatedAt - a.updatedAt) || a.ref.localeCompare(b.ref))
  return found.slice(0, MAX_MEMORIAL_CANDIDATES).map(({ kind, ref, subtype, title }) => ({
    kind,
    ref,
    subtype,
    title,
  }))
}

function normalizeModelToken(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '')
}

function resolveLiveSessionRoute(ctx, sessionId) {
  if (!sessionId) return null
  try {
    const agent = ctx.get?.('agents')?.get?.(sessionId)
    const cur = cleanRoute(agent?.model?.current?.())
    if (cur) return cur
  } catch {}
  try {
    const session = ctx.get?.('sessions')?.get?.(sessionId)
    const hdr = cleanRoute(session?.requestHeader?.()?.config)
    if (hdr) return hdr
  } catch {}
  return null
}

function matchNativeRoute(nativeGroups, candidate) {
  if (!candidate?.model) return null
  const rawId = candidate.model.trim()
  const leafId = rawId.includes('/') ? rawId.split('/').pop().trim() : rawId
  const norm = normalizeModelToken(leafId)

  const pickEffort = model => (
    candidate.reasoningEffort && model?.reasoning?.efforts?.some(e => e.id === candidate.reasoningEffort)
      ? candidate.reasoningEffort
      : undefined
  )

  for (const g of nativeGroups) {
    const exact = g.models.find(m => m?.id === rawId || m?.id === leafId)
    if (exact) {
      const effort = pickEffort(exact)
      return { provider: g.id, model: exact.id, ...(effort ? { reasoningEffort: effort } : {}) }
    }
  }
  if (!norm) return null
  for (const g of nativeGroups) {
    const fuzzy = g.models.find(m => {
      const mid = normalizeModelToken(m?.id)
      const mname = normalizeModelToken(m?.name)
      return mid === norm || mname === norm
        || (norm.length >= 4 && (mid.includes(norm) || mname.includes(norm)))
    })
    if (fuzzy) {
      const effort = pickEffort(fuzzy)
      return { provider: g.id, model: fuzzy.id, ...(effort ? { reasoningEffort: effort } : {}) }
    }
  }
  return null
}

function scoreFallbackModel(model) {
  const id = String(model?.id ?? '').toLowerCase()
  const name = String(model?.name ?? '').toLowerCase()
  const text = `${id} ${name}`
  if (/opus|gpt-6|gpt-5|sonnet|pro\b|sol\b|astra\b/.test(text) && !/flash|mini|lite|haiku/.test(text)) return 3
  if (!/flash|mini|lite|haiku/.test(text)) return 2
  return 1
}

export function resolveRouteLabel(catalog, route) {
  if (!route?.provider || !route?.model) return ''
  const groups = Array.isArray(catalog?.groups) ? catalog.groups : []
  const group = groups.find(g => g?.id === route.provider)
  const model = group?.models?.find(m => m?.id === route.model)
  const base = model?.name || route.model
  const effort = route.reasoningEffort
    ? (model?.reasoning?.efforts?.find(e => e.id === route.reasoningEffort)?.name || route.reasoningEffort)
    : ''
  return effort ? `${base} (${effort})` : base
}

export async function resolveGenerateRoute(ctx, { state, sessionId, eventRoute = null, signal } = {}) {
  const llm = ctx.get?.('llm')
  if (!llm || typeof llm.stream !== 'function' || typeof llm.resolveCallConfig !== 'function') {
    throw new OpError('Background LLM service is unavailable in this profile.', 'llm_unavailable', 503)
  }

  const modelController = ctx.get?.('modelController')
  const catalog = typeof modelController?.catalog === 'function'
    ? await modelController.catalog().catch(() => ({ groups: [] }))
    : { groups: [] }

  const registered = typeof llm.listProviders === 'function'
    ? new Set(llm.listProviders().map(p => (typeof p === 'string' ? p : p?.id)).filter(Boolean))
    : null
  const isNativeRegistered = route => Boolean(
    route
    && !route.provider.startsWith('acp-')
    && (!registered || registered.has(route.provider)),
  )

  const groups = Array.isArray(catalog?.groups) ? catalog.groups : []
  const nativeGroups = groups.filter(g => (
    typeof g?.id === 'string'
    && !g.id.startsWith('acp-')
    && Array.isArray(g.models)
    && g.models.length > 0
    && (!registered || registered.has(g.id))
  ))

  const sessionRoute = resolveLiveSessionRoute(ctx, sessionId) ?? cleanRoute(eventRoute)

  let selected = null
  const configured = cleanRoute(state?.settings?.generateModel)
  if (isNativeRegistered(configured)) {
    selected = configured
  } else if (isNativeRegistered(sessionRoute)) {
    selected = sessionRoute
  } else if (sessionRoute && sessionRoute.provider.startsWith('acp-')) {
    selected = matchNativeRoute(nativeGroups, sessionRoute)
  }

  if (!selected) {
    try {
      const defSel = cleanRoute(ctx.get?.('agentDefaultModel')?.currentSelection?.())
      if (isNativeRegistered(defSel)) {
        const exists = nativeGroups.length === 0
          || nativeGroups.some(g => g.id === defSel.provider && g.models.some(m => m?.id === defSel.model))
        if (exists) selected = defSel
      }
    } catch {}
  }

  if (!selected) {
    let best = null
    let bestScore = -1
    for (const g of nativeGroups) {
      for (const m of g.models) {
        if (!m?.id) continue
        const score = scoreFallbackModel(m)
        if (score > bestScore) {
          bestScore = score
          best = { provider: g.id, model: m.id }
        }
      }
    }
    selected = best
  }

  if (!selected) {
    throw new OpError(
      'No background LLM model available; configure a model in Task Board settings.',
      'no_model_available',
      503,
    )
  }

  const resolvedRoute = await llm.resolveCallConfig(selected, signal)
  const finalRoute = {
    provider: resolvedRoute?.provider ?? selected.provider,
    model: resolvedRoute?.model ?? selected.model,
    ...(resolvedRoute?.reasoningEffort ?? selected.reasoningEffort
      ? { reasoningEffort: resolvedRoute?.reasoningEffort ?? selected.reasoningEffort }
      : {}),
  }

  return {
    llm,
    catalog,
    resolvedRoute,
    route: finalRoute,
    routeLabel: resolveRouteLabel(catalog, finalRoute),
  }
}

function extractBalancedObjects(text) {
  const candidates = []
  let start = -1
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '{') {
      if (depth === 0) start = i
      depth += 1
    } else if (ch === '}') {
      if (depth > 0) {
        depth -= 1
        if (depth === 0 && start >= 0) {
          candidates.push(text.slice(start, i + 1))
          start = -1
        }
      }
    }
  }
  return candidates
}

export function parseGeneratedJson(rawText) {
  const text = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!text) {
    throw new OpError('Model returned invalid task draft JSON; please retry.', 'invalid_generation_output', 502)
  }

  const tryParse = candidate => {
    if (!candidate) return null
    try {
      const parsed = JSON.parse(candidate)
      return isRecord(parsed) ? parsed : null
    } catch {
      return null
    }
  }

  const direct = tryParse(text)
  if (direct) return direct

  const fenceMatch = /```(?:json)?\s*\n?([\s\S]*?)\n?```/i.exec(text)
  if (fenceMatch?.[1]) {
    const fenced = tryParse(fenceMatch[1].trim())
    if (fenced) return fenced
  }

  for (const snippet of extractBalancedObjects(text)) {
    const balanced = tryParse(snippet)
    if (balanced) return balanced
  }

  throw new OpError('Model returned invalid task draft JSON; please retry.', 'invalid_generation_output', 502)
}

function collectMentionedTasks(state, turns, excludeTaskId) {
  const projectKeys = state.projects.map(p => p.key)
  if (projectKeys.length === 0) return []
  const out = []
  const seen = new Set(excludeTaskId ? [excludeTaskId] : [])
  for (const turn of turns) {
    for (const match of findTaskIds(turn.text, projectKeys)) {
      const resolved = resolveTask(state, match.identifier)
      if (!resolved || seen.has(resolved.id)) continue
      seen.add(resolved.id)
      out.push(resolved)
      if (out.length >= MAX_MENTIONED_TASKS) return out
    }
  }
  return out
}

function formatTaskDetailForPrompt(state, task) {
  const stage = state.stages.find(s => s.id === task.statusId)
  const subtasks = state.tasks
    .filter(t => t.parentTaskId === task.id)
    .map(sub => {
      const st = state.stages.find(s => s.id === sub.statusId)
      return {
        identifier: taskIdentifier(state, sub),
        title: sub.title,
        stage: st?.name ?? sub.statusId,
        completed: st?.category === 'completed',
      }
    })
  return {
    id: task.id,
    identifier: taskIdentifier(state, task),
    title: task.title,
    projectId: task.projectId,
    statusId: task.statusId,
    stageName: stage?.name ?? '',
    stageCategory: stage?.category ?? 'unstarted',
    priority: task.priority,
    dueAt: task.dueAt ?? null,
    labelIds: [...task.labelIds],
    description: clampBytes(task.description ?? '', 12_000),
    subtasks,
    links: (task.links ?? []).map(l => ({
      kind: l.kind,
      ref: l.ref,
      ...(l.subtype ? { subtype: l.subtype } : {}),
      title: l.title,
    })),
  }
}

function buildPrompt({
  mode,
  today,
  lang,
  focus,
  includeSubtasks = false,
  sessionTitle,
  effectiveCwd,
  state,
  workspaceProject,
  activeTask,
  targetTask,
  mentionedTasks,
  candidateLinks,
  transcript,
  turnCount,
}) {
  const projectsMeta = state.projects.map(p => ({
    id: p.id,
    key: p.key,
    name: p.name,
    cwd: p.cwd ?? null,
    isCurrentWorkspace: Boolean(workspaceProject && p.id === workspaceProject.id),
    stages: stagesForProject(state, p.id).map(s => ({ id: s.id, name: s.name, category: s.category })),
    labels: labelsForProject(state, p.id).map(l => ({ id: l.id, name: l.name })),
  }))

  const globalStages = stagesForProject(state, null).map(s => ({ id: s.id, name: s.name, category: s.category }))
  const globalLabels = state.labels.filter(l => l.projectId === null).map(l => ({ id: l.id, name: l.name }))

  const stageById = new Map(state.stages.map(s => [s.id, s]))
  const mentionedMeta = mentionedTasks.map(t => ({
    id: t.id,
    identifier: taskIdentifier(state, t),
    title: t.title,
    projectId: t.projectId,
    stage: stageById.get(t.statusId)?.name ?? t.statusId,
  }))

  const langRule = lang === 'zh'
    ? 'Match the primary language of the conversation (if mixed or unclear, write in Simplified Chinese).'
    : (lang === 'en'
        ? 'Match the primary language of the conversation (if mixed or unclear, write in English).'
        : 'Match the primary language of the conversation.')

  const commonHeader = [
    'You are a senior product and engineering assistant extracting structured Kanban task drafts from a coding/work session.',
    'Output ONLY a single valid JSON object. Do not include markdown fences, preamble, or trailing commentary.',
    '',
    `Today's local date: ${today}`,
    `Language rule: ${langRule}`,
    ...(sessionTitle ? [`Session title: ${sessionTitle}`] : []),
    ...(effectiveCwd ? [`Workspace cwd: ${effectiveCwd}`] : []),
    ...(focus ? [`User focus instruction (prioritize this scope): ${focus}`] : []),
    '',
    'Board metadata (use ONLY valid IDs from this metadata):',
    JSON.stringify({
      projects: projectsMeta,
      globalStages,
      globalLabels,
      ...(activeTask ? { activeSessionTask: formatTaskDetailForPrompt(state, activeTask) } : {}),
      ...(mentionedMeta.length > 0 ? { mentionedTasks: mentionedMeta } : {}),
      verifiedCandidateLinks: candidateLinks,
    }, null, 2),
  ]

  if (mode === 'update') {
    const targetMeta = formatTaskDetailForPrompt(state, targetTask)
    return [
      ...commonHeader,
      '',
      'Mode: UPDATE existing task',
      'Target task to update:',
      JSON.stringify(targetMeta, null, 2),
      '',
      'Rules for UPDATE mode:',
      '- Propose refined/updated fields for the target task based on the conversation decisions, scope changes, and progress.',
      '- Merge new decisions, findings, and acceptance criteria into `description` as a clean structured Markdown Spec without discarding still-valid original spec sections. Never paste raw chat transcripts.',
      '- Preserve unchanged fields from the target task as-is.',
      '- Pick `statusId` from the chosen project\'s stages based on the latest conversation state: not started -> `unstarted`, work is incomplete or blocked waiting on the user\'s answer, design choice, or approval to proceed -> waiting stage (e.g. `Needs Me`), actively progressing without waiting on the user -> first `started` stage (e.g. `In Progress`), requested deliverable and checks are complete for user review (even if the reply asks routine post-delivery sign-offs like diff review, commit/push, restart, or optional follow-ups) -> `Review` stage. Pick realistic `priority` (`urgent|high|medium|low|none`; avoid overusing `urgent`).',
      '- Prefer existing `labelIds` from the project/global labels. Only put up to 2 concise names in `suggestedNewLabels` if genuinely needed.',
      '- Set `dueAt` to `YYYY-MM-DD` only if an explicit deadline is stated or already set; otherwise `null`.',
      includeSubtasks
        ? '- Propose `newSubtasks` (max 10) only for newly identified actionable subtasks, excluding duplicates of existing subtasks.'
        : '- Do NOT propose subtasks or output `newSubtasks`. Merge any newly identified steps or checklist items into `description` instead.',
      '- `newLinks` is for Linked Docs & Canvases ONLY: task-specific design docs, specs, plans, RFCs, analysis writeups, canvases, or memorials directly authored for or governing this task.',
      '- Propose `newLinks` ONLY from `verifiedCandidateLinks` using exact `kind` and `ref`, excluding resources already linked on the target task.',
      '- Default `newLinks` to `[]` when `verifiedCandidateLinks` is empty or contains no genuine task-specific doc, canvas, or memorial (most tasks need no new links). NEVER link source code files, config/manifest files, agent instruction/skill files (`AGENTS.md`, `CLAUDE.md`, `SKILL.md`), or general repo docs (`README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`) merely read for context; mention code paths inside `description` instead.',
      '- Optionally include a concise `note` only if there is a meaningful progress or decision log entry worth adding; otherwise set `note` to `""`.',
      '',
      'Required JSON response shape:',
      JSON.stringify({
        summary: '1 concise sentence summarizing the proposed updates',
        proposed: {
          title: 'string',
          description: 'string (structured Markdown Spec)',
          projectId: 'valid project id',
          statusId: 'valid stage id for projectId',
          priority: 'none | low | medium | high | urgent',
          dueAt: 'YYYY-MM-DD | null',
          labelIds: ['valid label id'],
          suggestedNewLabels: ['optional new label name'],
          ...(includeSubtasks
            ? { newSubtasks: [{ title: 'string', description: 'string', priority: 'none | low | medium | high | urgent' }] }
            : {}),
          newLinks: [{ kind: 'file | canvas | memorial', ref: 'exact ref from verifiedCandidateLinks; use [] when no task doc/canvas/memorial applies' }],
          note: 'optional concise note or empty string',
        },
      }, null, 2),
      '',
      `Session transcript (${turnCount} turn${turnCount === 1 ? '' : 's'}):`,
      transcript,
    ].join('\n')
  }

  return [
    ...commonHeader,
    '',
    'Mode: CREATE task draft(s)',
    '',
    'Rules for CREATE mode:',
    includeSubtasks
      ? '- Smart cardinality: generate 1 focused main task (with 0-8 actionable subtasks) if the session centers on one cohesive topic/goal; generate 2-6 separate tasks ONLY when the session clearly produced distinct independent deliverables or follow-up tracks.'
      : '- Smart cardinality: generate 1 focused task if the session centers on one cohesive topic/goal; generate 2-6 separate tasks ONLY when the session clearly produced distinct independent deliverables or follow-up tracks.',
    ...(includeSubtasks
      ? []
      : ['- Do NOT generate subtasks or output a `subtasks` field. Keep all actionable steps and acceptance criteria as a Markdown checklist inside `description`.']),
    '- Write a crisp imperative `title` and a structured Markdown Spec in `description` (goal/background, key decisions, scope, acceptance checklist). Never dump raw chat logs.',
    '- Pick a valid `projectId` from board metadata (prefer the `isCurrentWorkspace: true` project unless the conversation clearly targets another listed project).',
    '- Pick a valid `statusId` from that project\'s stages based on the latest conversation state: planning/not started -> `unstarted`, work is incomplete or blocked waiting on the user\'s answer, design choice, or approval to proceed -> waiting stage (e.g. `Needs Me`), active or already-in-flight work without waiting on the user -> first `started` stage (e.g. `In Progress`), requested deliverable and checks are complete for user review (even if the reply asks routine post-delivery sign-offs like diff review, commit/push, restart, or optional follow-ups) -> `Review` stage. NEVER choose a `completed` or `cancelled` stage for newly created tasks.',
    '- Pick a realistic `priority` (`urgent|high|medium|low|none`; do not overuse `urgent`).',
    '- Prefer existing `labelIds` from that project/global labels. Only include up to 2 `suggestedNewLabels` when genuinely needed.',
    '- Set `parentTaskId` ONLY if the task is clearly a child of an existing task listed in `activeSessionTask` or `mentionedTasks` within the SAME project; otherwise `null`.',
    '- Set `dueAt` to `YYYY-MM-DD` ONLY if the conversation explicitly states a deadline (resolve relative dates against today); otherwise `null`.',
    '- `links` is for Linked Docs & Canvases ONLY: task-specific design docs, specs, plans, RFCs, analysis writeups, canvases, or memorials directly authored for or governing the task.',
    '- Pick `links` ONLY from `verifiedCandidateLinks` using exact `kind` and `ref`. Do not invent paths or IDs.',
    '- Default `links` to `[]` when `verifiedCandidateLinks` is empty or contains no genuine task-specific doc, canvas, or memorial (most coding or bugfix tasks should have `links: []`). NEVER link source code files, config/manifest files, agent instruction/skill files (`AGENTS.md`, `CLAUDE.md`, `SKILL.md`), or general repo docs (`README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`) merely read for context; reference code paths inside `description` instead.',
    '- Include a 1-sentence `summary` explaining what was extracted.',
    '',
    'Required JSON response shape:',
    JSON.stringify({
      summary: '1 concise sentence summarizing the extracted task draft(s)',
      tasks: [
        {
          title: 'Crisp imperative title',
          description: 'Structured Markdown Spec',
          projectId: 'valid project id',
          statusId: 'valid open stage id for projectId',
          priority: 'none | low | medium | high | urgent',
          dueAt: 'YYYY-MM-DD | null',
          labelIds: ['valid label id'],
          suggestedNewLabels: ['optional new label name'],
          parentTaskId: 'existing task id in same project | null',
          links: [{ kind: 'file | canvas | memorial', ref: 'exact ref from verifiedCandidateLinks; use [] when no task doc/canvas/memorial applies' }],
          ...(includeSubtasks
            ? { subtasks: [{ title: 'string', description: 'string', priority: 'none | low | medium | high | urgent' }] }
            : {}),
        },
      ],
    }, null, 2),
    '',
    `Session transcript (${turnCount} turn${turnCount === 1 ? '' : 's'}):`,
    transcript,
  ].join('\n')
}

function normalizeLinkRefToken(kind, raw) {
  if (typeof raw !== 'string') return ''
  let trimmed = raw.trim()
  if (!trimmed) return ''
  if (kind !== 'memorial') {
    trimmed = trimmed.replaceAll('\\', '/')
    if (trimmed.startsWith('./')) trimmed = trimmed.slice(2)
  }
  return trimmed
}

function normalizeLabelsForDraft(state, projectId, rawItem) {
  const available = labelsForProject(state, projectId)
  const labelIds = []
  const seenLabelIds = new Set()
  const suggestedNewLabels = []
  const seenSuggested = new Set()

  const addExisting = hit => {
    if (hit && !seenLabelIds.has(hit.id)) {
      seenLabelIds.add(hit.id)
      labelIds.push(hit.id)
    }
  }

  const addSuggested = rawName => {
    if (suggestedNewLabels.length >= MAX_NEW_LABELS_PER_TASK) return
    const clean = String(rawName ?? '').trim().slice(0, MAX_NEW_LABEL_LEN)
    if (!clean || INTERNAL_LABEL_ID_RE.test(clean)) return
    const hit = available.find(l => l.id === clean) ?? available.find(l => asciiLower(l.name) === asciiLower(clean))
    if (hit) {
      addExisting(hit)
      return
    }
    const lower = asciiLower(clean)
    if (seenSuggested.has(lower)) return
    seenSuggested.add(lower)
    suggestedNewLabels.push({ name: clean, selected: false })
  }

  const rawLabelTokens = [
    ...(Array.isArray(rawItem.labelIds) ? rawItem.labelIds : []),
    ...(Array.isArray(rawItem.labels) ? rawItem.labels : []),
  ]
  for (const entry of rawLabelTokens) {
    const token = typeof entry === 'string'
      ? entry.trim()
      : (isRecord(entry) && typeof entry.id === 'string' ? entry.id.trim() : (isRecord(entry) && typeof entry.name === 'string' ? entry.name.trim() : ''))
    if (!token) continue
    const hit = available.find(l => l.id === token) ?? available.find(l => asciiLower(l.name) === asciiLower(token))
    if (hit) addExisting(hit)
    else addSuggested(token)
  }

  if (Array.isArray(rawItem.suggestedNewLabels)) {
    for (const entry of rawItem.suggestedNewLabels) {
      const name = typeof entry === 'string' ? entry : (isRecord(entry) ? entry.name : '')
      addSuggested(name)
    }
  }

  return { labelIds, suggestedNewLabels }
}

function normalizeDraftLinks(rawLinks, candidateMap, excludeKeys = null) {
  if (!Array.isArray(rawLinks) || rawLinks.length === 0) return []
  const out = []
  const seen = new Set()
  for (const raw of rawLinks) {
    if (!isRecord(raw) || typeof raw.kind !== 'string' || typeof raw.ref !== 'string') continue
    const kind = raw.kind.trim().toLowerCase()
    const ref = normalizeLinkRefToken(kind, raw.ref)
    if (!ref) continue
    const cand = candidateMap.get(`${kind}:${ref}`)
      ?? (kind === 'file' ? candidateMap.get(`canvas:${ref}`) : null)
    if (!cand) continue
    const key = `${cand.kind}:${cand.ref}`
    if (seen.has(key) || excludeKeys?.has(key)) continue
    seen.add(key)
    out.push({
      kind: cand.kind,
      ref: cand.ref,
      title: cand.title,
      ...(cand.subtype ? { subtype: cand.subtype } : {}),
      ...(cand.cwd ? { cwd: cand.cwd } : {}),
      selected: true,
    })
    if (out.length >= MAX_LINKS_PER_DRAFT) break
  }
  return out
}

function normalizeDraftSubtasks(rawSubtasks, keyPrefix, excludeTitles = null) {
  if (!Array.isArray(rawSubtasks) || rawSubtasks.length === 0) return []
  const out = []
  const seen = new Set(excludeTitles ?? [])
  for (const raw of rawSubtasks) {
    let rawTitle = ''
    let rawDesc = ''
    let rawPriority = 'none'
    if (typeof raw === 'string') {
      rawTitle = raw
    } else if (isRecord(raw)) {
      rawTitle = typeof raw.title === 'string' ? raw.title : ''
      rawDesc = typeof raw.description === 'string' ? raw.description : ''
      rawPriority = typeof raw.priority === 'string' ? raw.priority.trim().toLowerCase() : 'none'
    } else {
      continue
    }
    const title = rawTitle.trim().slice(0, MAX_TITLE_LEN)
    if (!title) continue
    const normTitle = asciiLower(title)
    if (seen.has(normTitle)) continue
    seen.add(normTitle)
    const priority = PRIORITIES.includes(rawPriority) ? rawPriority : 'none'
    out.push({
      key: `${keyPrefix}_${out.length}`,
      selected: true,
      title,
      description: rawDesc.trim().slice(0, MAX_SUBTASK_DESC_LEN),
      priority,
    })
    if (out.length >= MAX_SUBTASKS_PER_TASK) break
  }
  return out
}

function normalizeCreateStage(state, projectId, rawStageRef) {
  const projectStages = stagesForProject(state, projectId)
  const resolved = typeof rawStageRef === 'string' && rawStageRef.trim()
    ? resolveStage(state, projectId, rawStageRef.trim())
    : null
  if (resolved && !isClosedCategory(resolved.category)) return resolved.id
  if (resolved && isClosedCategory(resolved.category)) {
    const clamped = reviewStageForProject(state, projectId)
      ?? firstStartedStage(state, projectId)
      ?? defaultStageForProject(state, projectId)
      ?? projectStages[0]
    return clamped.id
  }
  return (defaultStageForProject(state, projectId) ?? projectStages[0]).id
}

function normalizeUpdateStage(state, projectId, targetTask, rawStageRef) {
  const projectStages = stagesForProject(state, projectId)
  if (typeof rawStageRef === 'string' && rawStageRef.trim()) {
    const resolved = resolveStage(state, projectId, rawStageRef.trim())
    if (resolved) return resolved.id
  }
  if (projectId === targetTask.projectId && projectStages.some(s => s.id === targetTask.statusId)) {
    return targetTask.statusId
  }
  const prevStage = state.stages.find(s => s.id === targetTask.statusId)
  const sameCategory = prevStage ? projectStages.find(s => s.category === prevStage.category) : null
  return (sameCategory ?? defaultStageForProject(state, projectId) ?? projectStages[0]).id
}

function sameStringSet(a, b) {
  const setA = new Set(a)
  const setB = new Set(b)
  if (setA.size !== setB.size) return false
  for (const item of setA) {
    if (!setB.has(item)) return false
  }
  return true
}

function normalizeCreateDraft(parsed, { state, workspaceProject, activeTask, candidateMap, includeSubtasks = false }) {
  const rawList = Array.isArray(parsed.tasks)
    ? parsed.tasks
    : (isRecord(parsed.task) ? [parsed.task] : (typeof parsed.title === 'string' ? [parsed] : []))

  const fallbackProjectId = workspaceProject?.id ?? state.projects[0].id
  const tasks = []

  for (const rawItem of rawList) {
    if (tasks.length >= MAX_GENERATED_TASKS) break
    if (!isRecord(rawItem)) continue
    const title = typeof rawItem.title === 'string' ? rawItem.title.trim().slice(0, MAX_TITLE_LEN) : ''
    if (!title) continue

    const rawProjectRef = rawItem.projectId ?? rawItem.project
    const resolvedProject = typeof rawProjectRef === 'string' && rawProjectRef.trim()
      ? resolveProject(state, rawProjectRef.trim())
      : null
    const projectId = resolvedProject?.id ?? fallbackProjectId
    const statusId = normalizeCreateStage(state, projectId, rawItem.statusId ?? rawItem.stage)
    const rawPriority = typeof rawItem.priority === 'string' ? rawItem.priority.trim().toLowerCase() : 'none'
    const priority = PRIORITIES.includes(rawPriority) ? rawPriority : 'none'
    const rawDue = typeof rawItem.dueAt === 'string' ? rawItem.dueAt.trim() : ''
    const dueAt = ISO_DATE_RE.test(rawDue) ? rawDue : null
    const { labelIds, suggestedNewLabels } = normalizeLabelsForDraft(state, projectId, rawItem)

    let parentTaskId = null
    const rawParent = rawItem.parentTaskId ?? rawItem.parent
    if (typeof rawParent === 'string' && rawParent.trim()) {
      const parent = resolveTask(state, rawParent.trim())
      if (parent && parent.projectId === projectId) parentTaskId = parent.id
    }

    const description = clampBytes(
      typeof rawItem.description === 'string' ? rawItem.description.replace(/\r\n?/g, '\n').trim() : '',
      MAX_DESC_BYTES,
    )
    const idx = tasks.length
    const links = normalizeDraftLinks(rawItem.links, candidateMap)
    const subtasks = includeSubtasks ? normalizeDraftSubtasks(rawItem.subtasks, `sub_${idx}`) : []

    tasks.push({
      key: `task_${idx}`,
      selected: true,
      title,
      description,
      projectId,
      statusId,
      priority,
      dueAt,
      labelIds,
      suggestedNewLabels,
      parentTaskId,
      links,
      subtasks,
      bindSession: idx === 0 && !activeTask,
    })
  }

  if (tasks.length === 0) {
    throw new OpError('Model returned invalid task draft JSON; please retry.', 'invalid_generation_output', 502)
  }

  return {
    kind: 'create',
    tasks,
  }
}

function normalizeUpdateDraft(parsed, { state, targetTask, candidateMap, includeSubtasks = false }) {
  const rawProposed = isRecord(parsed.proposed)
    ? parsed.proposed
    : (isRecord(parsed.patch) ? parsed.patch : parsed)

  const base = {
    title: targetTask.title,
    description: targetTask.description ?? '',
    projectId: targetTask.projectId,
    statusId: targetTask.statusId,
    priority: targetTask.priority,
    dueAt: targetTask.dueAt ?? null,
    labelIds: [...targetTask.labelIds],
  }

  const rawProjectRef = rawProposed.projectId ?? rawProposed.project
  const resolvedProject = typeof rawProjectRef === 'string' && rawProjectRef.trim()
    ? resolveProject(state, rawProjectRef.trim())
    : null
  const projectId = resolvedProject?.id ?? base.projectId
  const statusId = normalizeUpdateStage(state, projectId, targetTask, rawProposed.statusId ?? rawProposed.stage)

  const title = typeof rawProposed.title === 'string' && rawProposed.title.trim()
    ? rawProposed.title.trim().slice(0, MAX_TITLE_LEN)
    : base.title
  const description = rawProposed.description !== undefined && typeof rawProposed.description === 'string'
    ? clampBytes(rawProposed.description.replace(/\r\n?/g, '\n').trim(), MAX_DESC_BYTES)
    : base.description
  const rawPriority = typeof rawProposed.priority === 'string' ? rawProposed.priority.trim().toLowerCase() : ''
  const priority = PRIORITIES.includes(rawPriority) ? rawPriority : base.priority

  let dueAt = base.dueAt
  if (rawProposed.dueAt !== undefined) {
    const rawDue = typeof rawProposed.dueAt === 'string' ? rawProposed.dueAt.trim() : ''
    dueAt = ISO_DATE_RE.test(rawDue) ? rawDue : null
  }

  let labelIds = base.labelIds.filter(id => labelsForProject(state, projectId).some(l => l.id === id))
  let suggestedNewLabels = []
  if (
    rawProposed.labelIds !== undefined
    || rawProposed.labels !== undefined
    || rawProposed.suggestedNewLabels !== undefined
  ) {
    const normalizedLabels = normalizeLabelsForDraft(state, projectId, {
      ...(rawProposed.labelIds !== undefined || rawProposed.labels !== undefined
        ? { labelIds: rawProposed.labelIds, labels: rawProposed.labels }
        : { labelIds }),
      suggestedNewLabels: rawProposed.suggestedNewLabels,
    })
    labelIds = normalizedLabels.labelIds
    suggestedNewLabels = normalizedLabels.suggestedNewLabels
  }

  const existingSubtaskTitles = new Set(
    state.tasks
      .filter(t => t.parentTaskId === targetTask.id)
      .map(t => asciiLower(t.title)),
  )
  const newSubtasks = includeSubtasks
    ? normalizeDraftSubtasks(
      rawProposed.newSubtasks ?? rawProposed.subtasks,
      'sub',
      existingSubtaskTitles,
    )
    : []

  const existingLinkKeys = new Set(
    (Array.isArray(targetTask.links) ? targetTask.links : []).map(l => `${l.kind}:${l.ref}`),
  )
  const newLinks = normalizeDraftLinks(
    rawProposed.newLinks ?? rawProposed.links,
    candidateMap,
    existingLinkKeys,
  )

  const rawNote = typeof rawProposed.note === 'string' ? rawProposed.note.replace(/\r\n?/g, '\n').trim() : ''
  const note = rawNote ? clampBytes(rawNote, MAX_NOTE_BYTES) : ''

  const proposed = {
    title,
    description,
    projectId,
    statusId,
    priority,
    dueAt,
    labelIds,
    suggestedNewLabels,
    newSubtasks,
    newLinks,
    note,
  }

  const changedFields = []
  if (proposed.title !== base.title) changedFields.push('title')
  if (proposed.description !== base.description) changedFields.push('description')
  if (proposed.projectId !== base.projectId) changedFields.push('projectId')
  if (proposed.statusId !== base.statusId) changedFields.push('statusId')
  if (proposed.priority !== base.priority) changedFields.push('priority')
  if (proposed.dueAt !== base.dueAt) changedFields.push('dueAt')
  if (!sameStringSet(base.labelIds, proposed.labelIds)) changedFields.push('labelIds')
  if (proposed.newSubtasks.length > 0) changedFields.push('newSubtasks')
  if (proposed.newLinks.length > 0) changedFields.push('newLinks')
  if (proposed.note.length > 0) changedFields.push('note')

  return {
    kind: 'update',
    taskId: targetTask.id,
    identifier: taskIdentifier(state, targetTask),
    expectedVersion: targetTask.version,
    base,
    proposed,
    changedFields,
  }
}

export async function generateTasksFromSession(ctx, {
  state,
  sessionId,
  events,
  cwd,
  dshHome,
  mode = 'create',
  targetTaskId = null,
  focus = '',
  lang = '',
  includeSubtasks = undefined,
  signal,
}) {
  const effectiveMode = mode === 'update' ? 'update' : 'create'
  const effectiveIncludeSubtasks = typeof includeSubtasks === 'boolean'
    ? includeSubtasks
    : state?.settings?.generateSubtasks === true
  const activeTaskId = sessionId ? (state.sessionLinks?.[sessionId]?.activeTaskId ?? null) : null
  const activeTask = activeTaskId ? (state.tasks.find(t => t.id === activeTaskId) ?? null) : null

  let targetTask = null
  if (effectiveMode === 'update') {
    if (targetTaskId) {
      targetTask = resolveTask(state, targetTaskId)
      if (!targetTask) throw new OpError(`Task "${targetTaskId}" not found`, 'not_found', 404)
    } else {
      targetTask = activeTask
      if (!targetTask) throw new OpError('Target task is required for update mode.', 'missing_target_task', 400)
    }
  }

  const extracted = extractSessionContext(events)
  if (extracted.turnCount === 0) {
    throw new OpError('This session has no conversation messages to analyze.', 'empty_session', 400)
  }

  signal?.throwIfAborted?.()

  const effectiveCwd = normalizeCwd(cwd) ?? extracted.eventCwd ?? null
  const workspaceProject = effectiveCwd ? resolveProject(state, null, effectiveCwd) : null

  const [fileCandidates, memorialCandidates] = await Promise.all([
    verifyWorkspaceCandidates(extracted.rawPaths, effectiveCwd, extracted.deliverablePaths),
    discoverSessionMemorials(dshHome, sessionId),
  ])
  const candidateLinks = [...memorialCandidates, ...fileCandidates]
  const candidateMap = new Map(candidateLinks.map(c => [`${c.kind}:${c.ref}`, c]))

  signal?.throwIfAborted?.()

  const { llm, resolvedRoute, route, routeLabel } = await resolveGenerateRoute(ctx, {
    state,
    sessionId,
    eventRoute: extracted.lastRoute,
    signal,
  })

  const mentionedTasks = collectMentionedTasks(state, extracted.turns, targetTask?.id ?? activeTask?.id ?? null)
  const cleanFocus = typeof focus === 'string' ? focus.trim().slice(0, MAX_FOCUS_CHARS) : ''
  const prompt = buildPrompt({
    mode: effectiveMode,
    today: localDateString(),
    lang,
    focus: cleanFocus,
    includeSubtasks: effectiveIncludeSubtasks,
    sessionTitle: extracted.sessionTitle,
    effectiveCwd,
    state,
    workspaceProject,
    activeTask,
    targetTask,
    mentionedTasks,
    candidateLinks,
    transcript: extracted.transcript,
    turnCount: extracted.turnCount,
  })

  const blocks = new Map()
  let finish = null
  for await (const chunk of llm.stream({
    ...resolvedRoute,
    messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
    purpose: 'task-board-generate',
    signal,
  })) {
    signal?.throwIfAborted?.()
    if (chunk.type === 'text-delta') {
      blocks.set(chunk.index, (blocks.get(chunk.index) ?? '') + chunk.text)
    } else if (chunk.type === 'block-end' && chunk.block?.type === 'text') {
      blocks.set(chunk.index, chunk.block.text)
    } else if (chunk.type === 'finish') {
      finish = chunk.reason
    }
  }
  signal?.throwIfAborted?.()

  if (finish?.kind !== 'stop') {
    throw new OpError(
      finish?.failure?.message ?? `Generation did not complete (${finish?.kind ?? 'missing finish'})`,
      'generation_incomplete',
      502,
    )
  }

  const output = [...blocks.entries()].toSorted((a, b) => a[0] - b[0]).map(([, v]) => v).join('\n\n')
  const parsed = parseGeneratedJson(output)
  const summary = typeof parsed.summary === 'string' && parsed.summary.trim()
    ? parsed.summary.trim().slice(0, 300)
    : ''

  const draft = effectiveMode === 'update'
    ? normalizeUpdateDraft(parsed, { state, targetTask, candidateMap, includeSubtasks: effectiveIncludeSubtasks })
    : normalizeCreateDraft(parsed, { state, workspaceProject, activeTask, candidateMap, includeSubtasks: effectiveIncludeSubtasks })

  return {
    route,
    routeLabel,
    includeSubtasks: effectiveIncludeSubtasks,
    summary,
    draft,
  }
}

function stripMarkdownImagesForTitle(text) {
  return String(text ?? '').replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
}

function clampTitleInput(text) {
  const clean = String(text ?? '').replace(/\r\n?/g, '\n').trim()
  if (clean.length <= MAX_TITLE_INPUT_CHARS) return clean
  return `${clean.slice(0, TITLE_HEAD_CHARS).trimEnd()}\n\n[...]\n\n${clean.slice(-TITLE_TAIL_CHARS).trimStart()}`
}

export function sanitizeGeneratedTitle(rawText) {
  let text = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!text) return ''
  const fence = /```(?:\w+)?\s*\n?([\s\S]*?)\n?```/.exec(text)
  if (fence?.[1]?.trim()) text = fence[1].trim()
  const firstLine = text.split('\n').map(line => line.trim()).find(Boolean) ?? ''
  if (!firstLine) return ''
  let title = firstLine
    .replace(/^(?:task\s*title|title|任务标题|标题)\s*[:：]\s*/i, '')
    .replace(/^[#>*\-\u2022\s]+/, '')
    .replace(/^\d+[.)、]\s+/, '')
    .trim()
  const stripTrailingPeriod = value => (
    value.endsWith('。') || (value.endsWith('.') && !value.endsWith('...'))
      ? value.slice(0, -1).trim()
      : value
  )
  title = stripTrailingPeriod(title)
  const quotePairs = [
    ['"', '"'],
    ["'", "'"],
    ['`', '`'],
    ['“', '”'],
    ['‘', '’'],
    ['「', '」'],
    ['『', '』'],
    ['《', '》'],
  ]
  for (const [open, close] of quotePairs) {
    if (title.length >= open.length + close.length + 1 && title.startsWith(open) && title.endsWith(close)) {
      title = title.slice(open.length, -close.length).trim()
      break
    }
  }
  title = stripTrailingPeriod(title)
  return title.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LEN)
}

function buildTitlePrompt({ description, projectName, lang, previousTitle }) {
  const clamped = clampTitleInput(description)
  const hasCjk = /[\u4e00-\u9fff]/.test(clamped)
  const targetLang = hasCjk ? 'Chinese' : (lang === 'zh' ? 'Chinese' : 'English')
  const lines = [
    'Generate ONE concise, specific, action-oriented Kanban task title summarizing the task description below.',
    'Rules:',
    `- Write the title in ${targetLang} (matching the description's primary language).`,
    hasCjk
      ? '- Keep it concise and scannable (roughly 8 to 28 Chinese characters).'
      : '- Keep it concise and scannable (roughly 4 to 12 words).',
    '- Output ONLY the raw single-line title text.',
    '- Do NOT include quotes, markdown syntax, prefixes like "Title:" / "标题：", task IDs, bullet markers, trailing periods, or explanations.',
  ]
  if (projectName) {
    lines.push(`- Target project context: ${projectName} (do not redundantly repeat the project name unless essential).`)
  }
  if (previousTitle) {
    lines.push(`- Previous generated title: ${previousTitle}`)
    lines.push('- Produce a clearer or fresher phrasing that better captures the core goal.')
  }
  lines.push('', 'Task description:', clamped)
  return lines.join('\n')
}

export async function generateTaskTitle(ctx, {
  state,
  description,
  projectName = '',
  sessionId = '',
  lang = '',
  previousTitle = '',
  signal,
} = {}) {
  const plainDesc = stripMarkdownImagesForTitle(description).trim()
  if (!plainDesc) {
    throw new OpError('Task description is required to generate a title.', 'missing_description', 400)
  }

  signal?.throwIfAborted?.()

  const { llm, resolvedRoute, route, routeLabel } = await resolveGenerateRoute(ctx, {
    state,
    sessionId,
    signal,
  })

  const cleanPrev = typeof previousTitle === 'string' ? previousTitle.trim().slice(0, MAX_TITLE_LEN) : ''
  const cleanProj = typeof projectName === 'string' ? projectName.trim().slice(0, 80) : ''
  const prompt = buildTitlePrompt({
    description: plainDesc,
    projectName: cleanProj,
    lang,
    previousTitle: cleanPrev,
  })

  const blocks = new Map()
  let finish = null
  for await (const chunk of llm.stream({
    ...resolvedRoute,
    messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
    purpose: 'task-board-title',
    signal,
  })) {
    signal?.throwIfAborted?.()
    if (chunk.type === 'text-delta') {
      blocks.set(chunk.index, (blocks.get(chunk.index) ?? '') + chunk.text)
    } else if (chunk.type === 'block-end' && chunk.block?.type === 'text') {
      blocks.set(chunk.index, chunk.block.text)
    } else if (chunk.type === 'finish') {
      finish = chunk.reason
    }
  }
  signal?.throwIfAborted?.()

  if (finish?.kind !== 'stop') {
    throw new OpError(
      finish?.failure?.message ?? `Title generation did not complete (${finish?.kind ?? 'missing finish'})`,
      'generation_incomplete',
      502,
    )
  }

  const output = [...blocks.entries()].toSorted((a, b) => a[0] - b[0]).map(([, v]) => v).join('\n')
  const title = sanitizeGeneratedTitle(output)
  if (!title) {
    throw new OpError('Model returned an empty title; please retry.', 'invalid_generation_output', 502)
  }

  return {
    title,
    route,
    routeLabel,
  }
}
