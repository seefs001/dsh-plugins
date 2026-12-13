import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { basename, extname, join } from 'node:path'

export const STAGE_CATEGORIES = ['unstarted', 'started', 'completed', 'cancelled']
export const TURN_END_MOVES = ['off', 'waiting', 'review']
export const WAITING_STAGE_NAME_RE = /needs?\s*me|needs?\s*input|waiting|blocked|需要我|等待|阻塞|待回复|待确认/i
export const REVIEW_STAGE_NAME_RE = /review|验收|审查/i
export const STALE_GATES = ['off', 'warn', 'block']
export const PRIORITIES = ['none', 'low', 'medium', 'high', 'urgent']
export const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 }
export const LINK_KINDS = ['memorial', 'canvas', 'file', 'github']
export const CANVAS_EXTENSIONS = ['.canvas.tsx', '.canvas.html', '.canvas.svg']
export const CANVAS_FILE_RE = /\.canvas\.(?:tsx|html|svg)$/i
export const DOC_EXTENSIONS = new Set(['.md', '.markdown', '.mdx', '.txt', '.rst', '.adoc', '.org', '.pdf', '.html', '.htm', '.svg'])
export const AUTO_LINK_DOC_EXTENSIONS = new Set(['.md', '.markdown', '.mdx', '.txt', '.rst', '.adoc', '.org', '.pdf'])
export const DELIVERABLE_EXTRA_EXTENSIONS = new Set(['.html', '.htm', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif'])
export const SKIP_SCAN_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'out',
  '.next',
  '.nuxt',
  '.turbo',
  '.cache',
  'coverage',
  '.pnpm-store',
  '.venv',
  'venv',
  '__pycache__',
  'target',
  '.idea',
  '.vscode',
  '.dsh',
])
export const EXCLUDED_DOC_FILENAMES = new Set([
  'agents.md',
  'agents.override.md',
  'claude.md',
  'claude.local.md',
  'gemini.md',
  'copilot.md',
  'copilot-instructions.md',
  'skill.md',
  'role.md',
  '_schema.md',
  'license.md',
  'license.txt',
  'third_party_licenses.txt',
  'icon.svg',
  'favicon.svg',
])
export const REPO_META_DOC_RE = /^(?:readme(?:\.[a-z0-9_-]+)?|contributing|changelog|history|code_of_conduct|security)\.(?:md|markdown|mdx|txt|rst)$/i

export function isCanvasFileName(fileName) {
  return typeof fileName === 'string' && CANVAS_EXTENSIONS.some(ext => fileName.toLowerCase().endsWith(ext))
}

export function isExcludedDocFileName(fileName) {
  if (typeof fileName !== 'string' || !fileName) return true
  return EXCLUDED_DOC_FILENAMES.has(basename(fileName).toLowerCase())
}

export function isRepoMetaDocFileName(fileName) {
  if (typeof fileName !== 'string' || !fileName) return false
  return REPO_META_DOC_RE.test(basename(fileName))
}

export function isDiscoverableDocFileName(fileName) {
  if (typeof fileName !== 'string' || !fileName) return false
  if (isCanvasFileName(fileName)) return true
  if (isExcludedDocFileName(fileName)) return false
  return DOC_EXTENSIONS.has(extname(fileName).toLowerCase())
}

export function isAutoLinkCandidateFile(relPath, { fromDeliverable = false } = {}) {
  if (typeof relPath !== 'string' || !relPath) return false
  if (CANVAS_FILE_RE.test(relPath)) return true
  const segments = relPath.split('/').filter(Boolean)
  if (segments.length === 0) return false
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i]
    if (seg.startsWith('.') || SKIP_SCAN_DIRS.has(seg)) return false
  }
  const fileName = segments[segments.length - 1]
  if (isExcludedDocFileName(fileName)) return false
  if (!fromDeliverable && isRepoMetaDocFileName(fileName)) return false
  const ext = extname(fileName).toLowerCase()
  if (AUTO_LINK_DOC_EXTENSIONS.has(ext)) return true
  return fromDeliverable && DELIVERABLE_EXTRA_EXTENSIONS.has(ext)
}
export const MEMORIAL_SUBTYPES = ['doc', 'board']
export const GITHUB_SUBTYPES = ['pr', 'issue']
export const EVIDENCE_ATTACHMENT_KINDS = ['image', 'canvas', 'memorial', 'file', 'url']
export const EVIDENCE_KIND_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/
export const AS_BUILT_HEADING = '## As-built · Deviations from Plan'
export const STAGE_COLORS = ['#6b7280', '#4f46e5', '#0891b2', '#16a34a', '#d97706', '#ea580c', '#dc2626', '#7c3aed', '#db2777']
export const LABEL_COLORS = ['#7c3aed', '#4f46e5', '#0284c7', '#059669', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#475569']

export const MAX_PROJECTS = 64
export const MAX_STAGES = 48
export const MAX_LABELS = 100
export const MAX_ROUTINES = 100
export const MAX_CADENCE_DAYS = 365
export const ROUTINE_CADENCE_DAY_MS = 24 * 60 * 60 * 1000
export const MAX_ACTIVE_TASKS = 500
export const MAX_CLOSED_TASKS = 500
export const MAX_TITLE_LEN = 200
export const MAX_NAME_LEN = 64
export const MAX_DESC_BYTES = 64 * 1024
export const MAX_ASSETS = 400
export const ASSET_MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
export const MAX_NOTES_PER_TASK = 20
export const MAX_NOTE_BYTES = 4 * 1024
export const MAX_SESSIONS_PER_TASK = 24
export const MAX_DEPENDS_ON_PER_TASK = 16
export const MAX_LINKS_PER_TASK = 24
export const MAX_LINK_REF_LEN = 512
export const MAX_LINK_TITLE_LEN = 180
export const MAX_REQUIRED_EVIDENCES = 8
export const MAX_EVIDENCES_PER_TASK = 16
export const MAX_ATTACHMENTS_PER_EVIDENCE = 6
export const MAX_EVIDENCE_SUMMARY_LEN = 400
export const MAX_EVIDENCE_URI_LEN = 512
export const MAX_SESSION_LINKS = 400
export const MAX_BULK_ITEMS = 50
export const MAX_CONTEXT_REFS = 5
export const MAX_CONTEXT_BYTES = 6 * 1024
export const INLINE_CONTEXT_THRESHOLD_BYTES = 1024
export const MAX_KICKOFF_TEMPLATE_BYTES = 8 * 1024

export const DEFAULT_KICKOFF_TEMPLATES = {
  zh: [
    '请处理任务看板中的任务 [{{id}}] {{title}}。',
    '{{#description}}',
    '',
    '任务详情：',
    '{{description}}',
    '{{/description}}{{#subtasks}}',
    '',
    '子任务：',
    '{{subtasks}}',
    '{{/subtasks}}{{#links}}',
    '',
    '关联文档与画布：',
    '{{links}}',
    '{{/links}}',
    '',
    '阶段推进、子任务完成时请同步 `~/.dsh/fs/board/tasks/{{id}}.md`；仅在任务未完成且被我的回答、方案拍板或前置授权阻塞时移至 Needs Me；主交付与检查全部完成后直接移至 Review（末尾例行询问 diff 验收、提交、重启或可选后续不算阻塞）。',
  ].join('\n'),
  en: [
    'Work on board task [{{id}}] {{title}}.',
    '{{#description}}',
    '',
    'Task details:',
    '{{description}}',
    '{{/description}}{{#subtasks}}',
    '',
    'Subtasks:',
    '{{subtasks}}',
    '{{/subtasks}}{{#links}}',
    '',
    'Linked resources:',
    '{{links}}',
    '{{/links}}',
    '',
    'Keep `~/.dsh/fs/board/tasks/{{id}}.md` in sync as milestones complete; move to Needs Me only when work is incomplete or blocked on my answer, decision, or approval to proceed; move to Review once the requested deliverable and checks are complete (routine post-delivery sign-offs such as diff review, commit/push, restart, or optional follow-ups still belong in Review).',
  ].join('\n'),
}

const PRIORITY_LABELS = {
  en: { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low', none: '' },
  zh: { urgent: '紧急', high: '高', medium: '中', low: '低', none: '' },
}

export function defaultKickoffTemplate(lang = 'en') {
  return lang === 'zh' ? DEFAULT_KICKOFF_TEMPLATES.zh : DEFAULT_KICKOFF_TEMPLATES.en
}

export function normalizeKickoffTemplate(value, { strict = false } = {}) {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'string') {
    if (strict) throw new OpError('kickoffPromptTemplate must be a string or null', 'invalid_kickoff_template')
    return ''
  }
  const normalized = value.replace(/\r\n?/g, '\n').trim()
  if (!normalized) return ''
  if (Buffer.byteLength(normalized, 'utf8') > MAX_KICKOFF_TEMPLATE_BYTES) {
    if (strict) {
      throw new OpError(
        `kickoffPromptTemplate exceeds ${MAX_KICKOFF_TEMPLATE_BYTES} bytes`,
        'invalid_kickoff_template',
      )
    }
    return clampBytes(normalized, MAX_KICKOFF_TEMPLATE_BYTES).trim()
  }
  return normalized
}

export function normalizeGenerateModel(value, { strict = false } = {}) {
  if (value === null || value === undefined || value === '') return null
  if (!isRecord(value)) {
    if (strict) throw new OpError('generateModel must be an object or null', 'invalid_generate_model')
    return null
  }
  if (strict) {
    if (value.provider !== undefined && value.provider !== null && typeof value.provider !== 'string') {
      throw new OpError('generateModel.provider must be a string', 'invalid_generate_model')
    }
    if (value.model !== undefined && value.model !== null && typeof value.model !== 'string') {
      throw new OpError('generateModel.model must be a string', 'invalid_generate_model')
    }
    if (value.reasoningEffort !== undefined && value.reasoningEffort !== null && typeof value.reasoningEffort !== 'string') {
      throw new OpError('generateModel.reasoningEffort must be a string', 'invalid_generate_model')
    }
  }
  const provider = typeof value.provider === 'string' ? value.provider.trim().slice(0, 160) : ''
  const model = typeof value.model === 'string' ? value.model.trim().slice(0, 160) : ''
  const reasoningEffort = typeof value.reasoningEffort === 'string' ? value.reasoningEffort.trim().slice(0, 160) : ''
  if (!provider && !model) return null
  if (Boolean(provider) !== Boolean(model)) {
    if (strict) throw new OpError('generateModel requires both provider and model', 'invalid_generate_model')
    return null
  }
  if (provider.startsWith('acp-')) {
    if (strict) throw new OpError('ACP engines cannot be used as background task generators', 'invalid_generate_model')
    return null
  }
  return {
    provider,
    model,
    ...(reasoningEffort ? { reasoningEffort } : {}),
  }
}

export function normalizeRoutineModel(value, { strict = false } = {}) {
  if (value === null || value === undefined || value === '') return null
  if (!isRecord(value)) {
    if (strict) throw new OpError('modelSelection must be an object or null', 'invalid_routine_model')
    return null
  }
  if (strict) {
    if (value.provider !== undefined && value.provider !== null && typeof value.provider !== 'string') {
      throw new OpError('modelSelection.provider must be a string', 'invalid_routine_model')
    }
    if (value.model !== undefined && value.model !== null && typeof value.model !== 'string') {
      throw new OpError('modelSelection.model must be a string', 'invalid_routine_model')
    }
    if (value.reasoningEffort !== undefined && value.reasoningEffort !== null && typeof value.reasoningEffort !== 'string') {
      throw new OpError('modelSelection.reasoningEffort must be a string', 'invalid_routine_model')
    }
  }
  const provider = typeof value.provider === 'string' ? value.provider.trim().slice(0, 160) : ''
  const model = typeof value.model === 'string' ? value.model.trim().slice(0, 160) : ''
  const reasoningEffort = typeof value.reasoningEffort === 'string' ? value.reasoningEffort.trim().slice(0, 160) : ''
  if (!provider && !model) return null
  if (Boolean(provider) !== Boolean(model)) {
    if (strict) throw new OpError('modelSelection requires both provider and model', 'invalid_routine_model')
    return null
  }
  return {
    provider,
    model,
    ...(reasoningEffort ? { reasoningEffort } : {}),
  }
}

export function normalizeCadenceDays(value, { strict = false } = {}) {
  if (value === null || value === undefined || value === '') return null
  let num = null
  if (typeof value === 'number') {
    if (Number.isInteger(value)) num = value
  } else if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    if (/^\d+$/.test(trimmed)) num = Number.parseInt(trimmed, 10)
  }
  if (num !== null && Number.isSafeInteger(num) && num >= 1 && num <= MAX_CADENCE_DAYS) {
    return num
  }
  if (strict) {
    throw new OpError(`cadenceDays must be an integer between 1 and ${MAX_CADENCE_DAYS} or null`, 'invalid_cadence_days')
  }
  return null
}

export function normalizeTurnEndMove(value, { strict = false, legacyAutoReview = false } = {}) {
  if (value === undefined || value === null || value === '') return legacyAutoReview ? 'review' : 'off'
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase()
    if (TURN_END_MOVES.includes(trimmed)) return trimmed
  }
  if (strict) {
    throw new OpError(`turnEndMove must be one of ${TURN_END_MOVES.join(', ')}`, 'invalid_turn_end_move')
  }
  return legacyAutoReview ? 'review' : 'off'
}

export function resolveTurnEndMove(settings) {
  return normalizeTurnEndMove(settings?.turnEndMove, {
    legacyAutoReview: settings?.autoMoveToReviewOnTurnEnd === true,
  })
}

export const DEFAULT_PROJECT_ID = 'prj_general'

const DEFAULT_STAGES = [
  { id: 'stg_todo', projectId: null, name: 'Todo', color: '#6b7280', category: 'unstarted', position: 0, collapsedByDefault: false, version: 1 },
  { id: 'stg_progress', projectId: null, name: 'In Progress', color: '#d97706', category: 'started', position: 1, collapsedByDefault: false, version: 1 },
  { id: 'stg_waiting', projectId: null, name: 'Needs Me', color: '#ea580c', category: 'started', position: 2, collapsedByDefault: false, version: 1 },
  { id: 'stg_review', projectId: null, name: 'Review', color: '#4f46e5', category: 'started', position: 3, collapsedByDefault: false, version: 1 },
  { id: 'stg_done', projectId: null, name: 'Done', color: '#16a34a', category: 'completed', position: 4, collapsedByDefault: false, version: 1 },
  { id: 'stg_cancelled', projectId: null, name: 'Cancelled', color: '#6b7280', category: 'cancelled', position: 5, collapsedByDefault: true, version: 1 },
]

const DEFAULT_PROJECTS = [
  { id: DEFAULT_PROJECT_ID, key: 'TASK', name: 'General', cwd: null, nextNumber: 1, color: '#7c3aed', staleGate: 'block', requiredEvidences: [], version: 1 },
]

const DEFAULT_SETTINGS = {
  turnEndMove: 'off',
  autoMoveToReviewOnTurnEnd: false,
  kickoffPromptTemplate: '',
  generateModel: null,
  generateSubtasks: false,
  snapshotPatchOnReview: false,
}

const COLOR_RE = /^#[0-9a-f]{6}$/i
const KEY_RE = /^[A-Z][A-Z0-9_]{1,11}$/
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const ASSET_ID_RE = /^[A-Za-z0-9._:-]{1,160}$/
const ASSET_URL_RE = /\/task-board\/asset\?id=([A-Za-z0-9%._:-]+)/g
const SAFE_GIT_REF_RE = /^[A-Za-z0-9._/@^~-]{1,160}$/
const TASK_ID_RE = /```[\s\S]*?(?:```|$)|`[^`\n]+`|!?\[[^\]\n]*\]\([^)\s]*\)|https?:\/\/[^\s<>]+|(?:(?<![\w\-/.@\\:])(\\)|(?<![\w\-/.@\\]))([A-Za-z][A-Za-z0-9_]{1,11})-([1-9][0-9]{0,14})(?![\w\-/]|\.\w)/g

export class OpError extends Error {
  constructor(message, code = 'invalid_op', status = 400, details = undefined) {
    super(message)
    this.name = 'OpError'
    this.code = code
    this.status = status
    if (details !== undefined) this.details = details
  }
}

const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isId = v => typeof v === 'string' && v.length > 0 && v.length <= 160
const asciiLower = v => String(v ?? '').trim().replace(/[A-Z]+/g, m => m.toLowerCase())

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function clampBytes(text, maxBytes) {
  const s = typeof text === 'string' ? text : ''
  if (Buffer.byteLength(s, 'utf8') <= maxBytes) return s
  const buf = Buffer.allocUnsafe(maxBytes)
  const written = buf.write(s, 0, maxBytes, 'utf8')
  return s.slice(0, buf.toString('utf8', 0, written).length)
}

function normalizeColor(value, fallback) {
  if (typeof value === 'string' && COLOR_RE.test(value.trim())) return value.trim().toLowerCase()
  return fallback
}

export function normalizeCwd(value) {
  if (typeof value !== 'string') return null
  let trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed === '~') trimmed = homedir()
  else if (trimmed.startsWith('~/')) trimmed = `${homedir()}${trimmed.slice(1)}`
  trimmed = trimmed.replace(/\/+$/, '')
  return trimmed || null
}

function normalizeDueAt(value) {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string') throw new OpError('dueAt must be YYYY-MM-DD or null', 'invalid_due_date')
  const trimmed = value.trim()
  if (!ISO_DATE_RE.test(trimmed)) throw new OpError('dueAt must use YYYY-MM-DD format', 'invalid_due_date')
  return trimmed
}

const GITHUB_SHORT_RE = /^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)#(\d+)$/
const GITHUB_URL_RE = /^https?:\/\/[^/\s]+\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/(pull|issues)\/(\d+)(?:[/?#].*)?$/i
const GITHUB_FS_PATH_RE = /^\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(pull|issues)\/([1-9]\d{0,9})(?:\/.*)?$/i

function safeGithubPathSegment(raw) {
  const text = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  if (!text) return ''
  return text.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120)
}

export function githubPrDiffInfoForUrl(rawUrl, subtype) {
  if (typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
  const match = GITHUB_FS_PATH_RE.exec(parsed.pathname)
  if (!match) return null
  const [, rawOwner, rawRepo, rawSegment, rawNumber] = match
  if (rawOwner === '.' || rawOwner === '..' || rawRepo === '.' || rawRepo === '..') return null
  const kind = subtype === 'pr' || subtype === 'issue'
    ? subtype
    : (rawSegment.toLowerCase() === 'pull' ? 'pr' : 'issue')
  if (kind !== 'pr') return null
  const rawHost = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname
  const host = safeGithubPathSegment(rawHost)
  const owner = safeGithubPathSegment(rawOwner)
  const repo = safeGithubPathSegment(rawRepo)
  if (!host || !owner || !repo) return null
  const number = Number.parseInt(rawNumber, 10)
  if (!Number.isSafeInteger(number) || number <= 0) return null
  const base = `~/.dsh/ro/github/${host}/${owner}/${repo}/prs/${number}`
  return {
    host,
    owner,
    repo,
    number,
    detailPath: `${base}/detail.md`,
    diffPath: `${base}/diff.patch`,
    shortLabel: `${rawOwner}/${rawRepo}#${number}`,
  }
}

export function githubFsPathForUrl(rawUrl, subtype) {
  if (typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
  const match = GITHUB_FS_PATH_RE.exec(parsed.pathname)
  if (!match) return null
  const [, rawOwner, rawRepo, rawSegment, rawNumber] = match
  if (rawOwner === '.' || rawOwner === '..' || rawRepo === '.' || rawRepo === '..') return null
  const rawHost = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname
  const host = safeGithubPathSegment(rawHost)
  const owner = safeGithubPathSegment(rawOwner)
  const repo = safeGithubPathSegment(rawRepo)
  if (!host || !owner || !repo) return null
  const kind = subtype === 'pr' || subtype === 'issue'
    ? subtype
    : (rawSegment.toLowerCase() === 'pull' ? 'pr' : 'issue')
  const bucket = kind === 'pr' ? 'prs' : 'issues'
  return `~/.dsh/ro/github/${host}/${owner}/${repo}/${bucket}/${rawNumber}/detail.md`
}

export function inferGithubSubtype(ref, rawSubtype) {
  if (rawSubtype === 'pr' || rawSubtype === 'issue') return rawSubtype
  const m = GITHUB_URL_RE.exec(String(ref ?? ''))
  if (!m) return undefined
  return m[2].toLowerCase() === 'pull' ? 'pr' : 'issue'
}

function normalizeLinkRef(kind, raw) {
  if (typeof raw !== 'string') return ''
  let trimmed = raw.trim()
  if (!trimmed || hasControlChars(trimmed)) return ''
  if (kind === 'github') {
    const short = GITHUB_SHORT_RE.exec(trimmed)
    if (short) return `https://github.com/${short[1]}/issues/${short[2]}`.slice(0, MAX_LINK_REF_LEN)
    if (!/^https?:\/\/\S/i.test(trimmed)) return ''
    return trimmed.slice(0, MAX_LINK_REF_LEN)
  }
  if (kind !== 'memorial') {
    trimmed = trimmed.replace(/\\/g, '/')
    if (trimmed.startsWith('./')) trimmed = trimmed.slice(2)
  }
  return trimmed.slice(0, MAX_LINK_REF_LEN)
}

function deriveLinkTitle(ref, rawTitle, kind = '') {
  if (typeof rawTitle === 'string' && rawTitle.trim()) return rawTitle.trim().slice(0, MAX_LINK_TITLE_LEN)
  if (kind === 'github') {
    const m = GITHUB_URL_RE.exec(ref)
    if (m) return `${m[1]}#${m[3]}`.slice(0, MAX_LINK_TITLE_LEN)
    return ref.slice(0, MAX_LINK_TITLE_LEN)
  }
  const base = basename(ref)
  return (base || ref).slice(0, MAX_LINK_TITLE_LEN)
}

function normalizeLinkItem(raw, fallbackNow) {
  if (!isRecord(raw) || !LINK_KINDS.includes(raw.kind)) return null
  const kind = raw.kind
  const ref = normalizeLinkRef(kind, raw.ref)
  if (!ref) return null
  const id = isId(raw.id) ? raw.id : makeId('lnk')
  const title = deriveLinkTitle(ref, raw.title, kind)
  const subtype = kind === 'memorial'
    ? (raw.subtype === 'board' ? 'board' : 'doc')
    : (kind === 'github' ? inferGithubSubtype(ref, raw.subtype) : undefined)
  const cwd = kind === 'github' ? null : normalizeCwd(raw.cwd)
  const addedAt = Number.isFinite(raw.addedAt) ? raw.addedAt : fallbackNow
  return {
    id,
    kind,
    ref,
    title,
    ...(subtype ? { subtype } : {}),
    ...(cwd ? { cwd } : {}),
    addedAt,
  }
}

function normalizeLinksList(rawLinks, fallbackNow) {
  if (!Array.isArray(rawLinks) || rawLinks.length === 0) return []
  const out = []
  const seen = new Set()
  for (const raw of rawLinks) {
    const item = normalizeLinkItem(raw, fallbackNow)
    if (!item) continue
    const key = `${item.kind}:${item.ref}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
    if (out.length >= MAX_LINKS_PER_TASK) break
  }
  return out
}

export function normalizeStaleGate(value, { strict = false, fallback = 'block' } = {}) {
  if (value === undefined || value === null || value === '') return fallback
  if (typeof value === 'string' && STALE_GATES.includes(value.trim())) return value.trim()
  if (strict) throw new OpError(`staleGate must be one of ${STALE_GATES.join(', ')}`, 'invalid_stale_gate')
  return fallback
}

export function normalizeRequiredEvidences(value, { strict = false } = {}) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) {
    if (strict) throw new OpError('requiredEvidences must be an array of evidence kind slugs', 'invalid_required_evidences')
    return []
  }
  const out = []
  const seen = new Set()
  for (const raw of value) {
    if (typeof raw !== 'string') {
      if (strict) throw new OpError('Each required evidence kind must be a string', 'invalid_required_evidences')
      continue
    }
    const slug = raw.trim().toLowerCase()
    if (!slug) continue
    if (!EVIDENCE_KIND_RE.test(slug)) {
      if (strict) throw new OpError(`Invalid evidence kind "${raw.trim()}"`, 'invalid_evidence_kind')
      continue
    }
    if (seen.has(slug)) continue
    if (out.length >= MAX_REQUIRED_EVIDENCES) {
      if (strict) throw new OpError(`At most ${MAX_REQUIRED_EVIDENCES} required evidences allowed per project`, 'max_required_evidences')
      break
    }
    seen.add(slug)
    out.push(slug)
  }
  return out
}

function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i)
    if (code < 32 || code === 127) return true
  }
  return false
}

export function normalizeEvidenceAttachment(raw, { strict = false } = {}) {
  if (!isRecord(raw)) {
    if (strict) throw new OpError('Evidence attachment must be an object', 'invalid_evidence_attachment')
    return null
  }
  const kind = typeof raw.kind === 'string' ? raw.kind.trim().toLowerCase() : ''
  if (!EVIDENCE_ATTACHMENT_KINDS.includes(kind)) {
    if (strict) {
      throw new OpError(
        `Evidence attachment kind must be one of ${EVIDENCE_ATTACHMENT_KINDS.join(', ')}`,
        'invalid_evidence_attachment_kind',
      )
    }
    return null
  }
  if (typeof raw.ref !== 'string' || raw.ref.includes('\0')) {
    if (strict) throw new OpError('Evidence attachment ref must be a valid non-empty string', 'invalid_evidence_attachment_ref')
    return null
  }
  let ref = raw.ref.trim()
  if (!ref || hasControlChars(ref)) {
    if (strict) throw new OpError('Evidence attachment ref must be a valid non-empty string', 'invalid_evidence_attachment_ref')
    return null
  }
  if (kind === 'url') {
    if (!/^https?:\/\/\S/i.test(ref)) {
      if (strict) throw new OpError('URL attachment ref must start with http:// or https://', 'invalid_evidence_attachment_ref')
      return null
    }
  } else if (kind === 'canvas' || kind === 'file' || kind === 'image') {
    if (/^(?:javascript|data|vbscript):/i.test(ref)) {
      if (strict) throw new OpError('Unsupported URL scheme in attachment ref', 'invalid_evidence_attachment_ref')
      return null
    }
    if (!ref.startsWith('/task-board/asset?id=') && !/^https?:\/\//i.test(ref)) {
      ref = ref.replaceAll('\\', '/')
      if (ref.startsWith('./')) ref = ref.slice(2)
      if (!ref) {
        if (strict) throw new OpError('Evidence attachment ref must be a non-empty string', 'invalid_evidence_attachment_ref')
        return null
      }
    }
  }
  if (ref.length > MAX_LINK_REF_LEN) {
    if (strict) {
      throw new OpError(`Evidence attachment ref exceeds ${MAX_LINK_REF_LEN} characters`, 'invalid_evidence_attachment_ref')
    }
    ref = ref.slice(0, MAX_LINK_REF_LEN)
  }
  let title
  if (raw.title !== undefined && raw.title !== null && raw.title !== '') {
    if (typeof raw.title !== 'string') {
      if (strict) throw new OpError('Evidence attachment title must be a string', 'invalid_evidence_attachment_title')
    } else {
      const cleanTitle = raw.title.trim().slice(0, MAX_LINK_TITLE_LEN)
      if (cleanTitle) title = cleanTitle
    }
  }
  let subtype
  if (kind === 'memorial') {
    if (raw.subtype !== undefined && raw.subtype !== null && raw.subtype !== '') {
      if (typeof raw.subtype !== 'string' || !MEMORIAL_SUBTYPES.includes(raw.subtype.trim())) {
        if (strict) {
          throw new OpError(
            `Memorial attachment subtype must be one of ${MEMORIAL_SUBTYPES.join(', ')}`,
            'invalid_evidence_attachment_subtype',
          )
        }
        subtype = 'doc'
      } else {
        subtype = raw.subtype.trim() === 'board' ? 'board' : 'doc'
      }
    } else {
      subtype = 'doc'
    }
  } else if (raw.subtype !== undefined && raw.subtype !== null && raw.subtype !== '') {
    if (strict) {
      throw new OpError('Evidence attachment subtype is only allowed for memorial attachments', 'invalid_evidence_attachment_subtype')
    }
  }
  let cwd = null
  if (raw.cwd !== undefined && raw.cwd !== null && raw.cwd !== '') {
    if (typeof raw.cwd !== 'string') {
      if (strict) throw new OpError('Evidence attachment cwd must be a string or null', 'invalid_evidence_attachment_cwd')
    } else if (kind === 'canvas' || kind === 'file' || kind === 'image') {
      cwd = normalizeCwd(raw.cwd)
    }
  }
  return {
    kind,
    ref,
    ...(title ? { title } : {}),
    ...(subtype ? { subtype } : {}),
    ...(cwd ? { cwd } : {}),
  }
}

export function normalizeEvidenceAttachments(rawList, { strict = false } = {}) {
  if (rawList === undefined || rawList === null) return []
  if (!Array.isArray(rawList)) {
    if (strict) throw new OpError('Evidence attachments must be an array', 'invalid_evidence_attachments')
    return []
  }
  const out = []
  const seen = new Set()
  for (const raw of rawList) {
    const item = normalizeEvidenceAttachment(raw, { strict })
    if (!item) continue
    const key = `${item.kind}:${item.ref}`
    if (seen.has(key)) continue
    if (out.length >= MAX_ATTACHMENTS_PER_EVIDENCE) {
      if (strict) {
        throw new OpError(
          `At most ${MAX_ATTACHMENTS_PER_EVIDENCE} attachments allowed per evidence`,
          'max_evidence_attachments',
        )
      }
      break
    }
    seen.add(key)
    out.push(item)
  }
  return out
}

function normalizeEvidenceItem(raw, fallbackNow, { strict = false, defaultAuthor = 'user' } = {}) {
  if (!isRecord(raw)) {
    if (strict) throw new OpError('Evidence item must be an object', 'invalid_evidence')
    return null
  }
  const kind = typeof raw.kind === 'string' ? raw.kind.trim().toLowerCase() : ''
  if (!EVIDENCE_KIND_RE.test(kind)) {
    if (strict) throw new OpError(`Invalid evidence kind "${raw.kind ?? ''}"`, 'invalid_evidence_kind')
    return null
  }
  const summary = typeof raw.summary === 'string' ? raw.summary.trim().slice(0, MAX_EVIDENCE_SUMMARY_LEN) : ''
  if (!summary) {
    if (strict) throw new OpError('Evidence summary must be a non-empty string', 'invalid_evidence_summary')
    return null
  }
  let uri = null
  if (raw.uri !== undefined && raw.uri !== null && raw.uri !== '') {
    if (typeof raw.uri !== 'string') {
      if (strict) throw new OpError('Evidence uri must be a string or null', 'invalid_evidence_uri')
    } else {
      const clean = raw.uri.trim().slice(0, MAX_EVIDENCE_URI_LEN)
      uri = clean || null
    }
  }
  const attachments = normalizeEvidenceAttachments(raw.attachments, { strict })
  const author = raw.author === 'agent' ? 'agent' : (raw.author === 'user' ? 'user' : defaultAuthor)
  const verifiedAt = Number.isFinite(raw.verifiedAt) ? Math.trunc(raw.verifiedAt) : fallbackNow
  const id = isId(raw.id) ? raw.id : makeId('evd')
  return {
    id,
    kind,
    summary,
    uri,
    author,
    verifiedAt,
    ...(attachments.length > 0 ? { attachments } : {}),
  }
}

function normalizeEvidencesList(rawList, fallbackNow) {
  if (!Array.isArray(rawList) || rawList.length === 0) return []
  const out = []
  const seen = new Set()
  for (const raw of rawList) {
    const item = normalizeEvidenceItem(raw, fallbackNow)
    if (!item || seen.has(item.id)) continue
    seen.add(item.id)
    out.push(item)
    if (out.length >= MAX_EVIDENCES_PER_TASK) break
  }
  return out
}

export function extractTaskAssetIds(text) {
  if (typeof text !== 'string' || !text.includes('/task-board/asset?id=')) return []
  const out = []
  const seen = new Set()
  ASSET_URL_RE.lastIndex = 0
  for (const match of text.matchAll(ASSET_URL_RE)) {
    let rawId = match[1] ?? ''
    try { rawId = decodeURIComponent(rawId) } catch {}
    if (!ASSET_ID_RE.test(rawId) || seen.has(rawId)) continue
    seen.add(rawId)
    out.push(rawId)
  }
  return out
}

function normalizeAssetEntry(raw, fallbackNow) {
  if (!isRecord(raw) || typeof raw.attachmentId !== 'string' || !ASSET_ID_RE.test(raw.attachmentId)) return null
  if (!ASSET_MEDIA_TYPES.includes(raw.mediaType)) return null
  const bytes = Number.isInteger(raw.bytes) && raw.bytes >= 0 ? raw.bytes : null
  const width = Number.isInteger(raw.width) && raw.width > 0 ? raw.width : null
  const height = Number.isInteger(raw.height) && raw.height > 0 ? raw.height : null
  if (bytes === null || width === null || height === null) return null
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 180) : undefined
  const orig = isRecord(raw.originalDimensions)
    && Number.isInteger(raw.originalDimensions.width) && raw.originalDimensions.width > 0
    && Number.isInteger(raw.originalDimensions.height) && raw.originalDimensions.height > 0
    ? { width: raw.originalDimensions.width, height: raw.originalDimensions.height }
    : undefined
  const createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : fallbackNow
  return {
    attachmentId: raw.attachmentId,
    mediaType: raw.mediaType,
    bytes,
    width,
    height,
    ...(name !== undefined ? { name } : {}),
    ...(orig !== undefined ? { originalDimensions: orig } : {}),
    createdAt,
  }
}

function normalizeAssetsMap(rawAssets, fallbackNow) {
  if (!isRecord(rawAssets)) return {}
  const entries = []
  for (const [key, value] of Object.entries(rawAssets)) {
    const normalized = normalizeAssetEntry(value, fallbackNow)
    if (!normalized || normalized.attachmentId !== key) continue
    entries.push([normalized.attachmentId, normalized])
  }
  return Object.fromEntries(entries)
}

export function registerAsset(state, ref, now = Date.now()) {
  const entry = normalizeAssetEntry({ ...ref, createdAt: now }, now)
  if (!entry) throw new OpError('Invalid image attachment reference', 'invalid_asset')
  const nextAssets = { ...state.assets, [entry.attachmentId]: entry }
  const nextState = pruneState({ ...state, rev: state.rev + 1, assets: nextAssets })
  return { state: nextState, asset: entry }
}

function deriveProjectKey(name, existingKeys) {
  const cleaned = String(name ?? '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
  const words = cleaned.split(/\s+/).filter(Boolean)
  let base = ''
  if (words.length >= 2) {
    base = words.map(w => w[0]).join('').slice(0, 6)
    if (base.length < 2) base = words.join('').slice(0, 5)
  } else if (words.length === 1) {
    base = words[0].slice(0, 5)
  }
  base = base.replace(/^[^A-Z]+/, '')
  if (base.length < 2) base = 'PRJ'
  let candidate = base.slice(0, 10)
  let suffix = 2
  while (existingKeys.has(candidate)) {
    candidate = `${base.slice(0, 8)}${suffix}`
    suffix += 1
  }
  return candidate
}

function normalizeProjectKey(raw) {
  if (typeof raw !== 'string') throw new OpError('project key must be a string', 'invalid_project_key')
  const key = raw.trim().toUpperCase()
  if (!KEY_RE.test(key)) throw new OpError('project key must be 2-12 uppercase letters, digits, or underscores starting with a letter', 'invalid_project_key')
  return key
}

export function isClosedCategory(category) {
  return category === 'completed' || category === 'cancelled'
}

export function stageKeyOf(stage) {
  return `${stage.category}:${asciiLower(stage.name)}`
}

export function createInitialState() {
  return {
    version: 1,
    rev: 1,
    settings: { ...DEFAULT_SETTINGS },
    projects: DEFAULT_PROJECTS.map(p => ({ ...p, requiredEvidences: [...p.requiredEvidences] })),
    stages: DEFAULT_STAGES.map(s => ({ ...s })),
    labels: [],
    routines: [],
    tasks: [],
    sessionLinks: {},
    assets: {},
  }
}

export function sortStages(stages) {
  return stages.toSorted((a, b) => {
    const catDiff = STAGE_CATEGORIES.indexOf(a.category) - STAGE_CATEGORIES.indexOf(b.category)
    if (catDiff !== 0) return catDiff
    return (a.position - b.position) || a.id.localeCompare(b.id)
  })
}

export function stagesForProject(state, projectId) {
  if (projectId) {
    const own = state.stages.filter(s => s.projectId === projectId)
    if (own.length > 0) return sortStages(own)
  }
  return sortStages(state.stages.filter(s => s.projectId === null))
}

export function labelsForProject(state, projectId) {
  return state.labels.filter(l => l.projectId === null || (projectId && l.projectId === projectId))
}

export function defaultStageForProject(state, projectId) {
  const list = stagesForProject(state, projectId)
  return list.find(s => s.category === 'unstarted') ?? list[0]
}

export function firstStartedStage(state, projectId) {
  const list = stagesForProject(state, projectId)
  return list.find(s => s.category === 'started') ?? null
}

export function isWaitingStage(stage) {
  if (!stage || stage.category !== 'started') return false
  return stage.id === 'stg_waiting' || WAITING_STAGE_NAME_RE.test(stage.name)
}

export function waitingStageForProject(state, projectId) {
  const list = stagesForProject(state, projectId)
  const started = list.filter(s => s.category === 'started')
  return started.find(s => s.id === 'stg_waiting')
    ?? started.find(s => WAITING_STAGE_NAME_RE.test(s.name))
    ?? null
}

export function reviewStageForProject(state, projectId) {
  const list = stagesForProject(state, projectId)
  const started = list.filter(s => s.category === 'started')
  const named = started.find(s => REVIEW_STAGE_NAME_RE.test(s.name))
  if (named) return named
  if (started.length < 2) return null
  for (let i = started.length - 1; i >= 1; i -= 1) {
    if (!isWaitingStage(started[i])) return started[i]
  }
  return null
}

export function taskIdentifier(state, task) {
  const project = state.projects.find(p => p.id === task.projectId)
  const key = project?.key ?? 'TASK'
  return `${key}-${task.number}`
}

export function pruneState(state) {
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  const closed = []
  for (const task of state.tasks) {
    const stage = stageById.get(task.statusId)
    if (stage && isClosedCategory(stage.category)) closed.push(task)
  }
  let tasks = state.tasks
  if (closed.length > MAX_CLOSED_TASKS) {
    const keepClosed = new Set(
      closed.toSorted((a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt))
        .slice(0, MAX_CLOSED_TASKS)
        .map(t => t.id),
    )
    const cancelled = new Set(closed.filter(t => stageById.get(t.statusId).category === 'cancelled').map(t => t.id))
    for (const task of state.tasks) {
      if (isClosedCategory(stageById.get(task.statusId)?.category)) continue
      for (const dep of task.dependsOn ?? []) if (cancelled.has(dep)) keepClosed.add(dep)
    }
    tasks = state.tasks.filter(t => !stageById.has(t.statusId) || !isClosedCategory(stageById.get(t.statusId).category) || keepClosed.has(t.id))
  }
  const taskIds = new Set(tasks.map(t => t.id))
  if (tasks.some(t => (t.parentTaskId && !taskIds.has(t.parentTaskId)) || (Array.isArray(t.dependsOn) && t.dependsOn.some(id => !taskIds.has(id))))) {
    tasks = tasks.map(t => {
      const clearParent = Boolean(t.parentTaskId && !taskIds.has(t.parentTaskId))
      const prevDeps = Array.isArray(t.dependsOn) ? t.dependsOn : []
      const hasOrphanDep = prevDeps.some(id => !taskIds.has(id))
      if (!clearParent && !hasOrphanDep) return t
      return {
        ...t,
        ...(clearParent ? { parentTaskId: null } : {}),
        ...(hasOrphanDep ? { dependsOn: prevDeps.filter(id => taskIds.has(id)) } : {}),
      }
    })
  }
  let routines = Array.isArray(state.routines) ? state.routines : []
  if (routines.some(r => r.lastTaskId && !taskIds.has(r.lastTaskId))) {
    routines = routines.map(r => (r.lastTaskId && !taskIds.has(r.lastTaskId) ? { ...r, lastTaskId: null } : r))
  }
  const linkEntries = Object.entries(state.sessionLinks ?? {})
  let sessionLinks = state.sessionLinks ?? {}
  if (linkEntries.length > MAX_SESSION_LINKS || linkEntries.some(([, link]) => link.activeTaskId && !taskIds.has(link.activeTaskId))) {
    const cleaned = linkEntries
      .map(([sid, link]) => [sid, {
        ...link,
        activeTaskId: link.activeTaskId && taskIds.has(link.activeTaskId) ? link.activeTaskId : null,
      }])
      .filter(([, link]) => link.activeTaskId !== null)
      .toSorted((a, b) => (b[1].updatedAt ?? 0) - (a[1].updatedAt ?? 0))
      .slice(0, MAX_SESSION_LINKS)
    sessionLinks = Object.fromEntries(cleaned)
  }
  let assets = isRecord(state.assets) ? state.assets : {}
  const assetEntries = Object.entries(assets)
  if (assetEntries.length > MAX_ASSETS) {
    const referenced = new Set()
    for (const task of tasks) {
      for (const id of extractTaskAssetIds(task.description)) referenced.add(id)
      for (const note of task.notes ?? []) {
        for (const id of extractTaskAssetIds(note.body)) referenced.add(id)
      }
      for (const ev of task.evidences ?? []) {
        for (const id of extractTaskAssetIds(ev.uri)) referenced.add(id)
        for (const att of ev.attachments ?? []) {
          for (const id of extractTaskAssetIds(att.ref)) referenced.add(id)
        }
      }
    }
    for (const routine of routines) {
      for (const id of extractTaskAssetIds(routine.description)) referenced.add(id)
    }
    const sorted = assetEntries.toSorted((a, b) => {
      const refDiff = Number(referenced.has(b[0])) - Number(referenced.has(a[0]))
      if (refDiff !== 0) return refDiff
      return (b[1].createdAt ?? 0) - (a[1].createdAt ?? 0)
    })
    assets = Object.fromEntries(sorted.slice(0, MAX_ASSETS))
  }
  if (tasks === state.tasks && routines === state.routines && sessionLinks === state.sessionLinks && assets === state.assets) return state
  return { ...state, tasks, routines, sessionLinks, assets }
}

export function normalizeState(raw) {
  if (!isRecord(raw)) throw new TypeError('task board state must be an object')
  const rev = Number.isInteger(raw.rev) && raw.rev >= 1 ? raw.rev : 1
  const rawSettings = isRecord(raw.settings) ? raw.settings : {}
  const turnEndMove = normalizeTurnEndMove(rawSettings.turnEndMove, {
    legacyAutoReview: rawSettings.autoMoveToReviewOnTurnEnd === true,
  })
  const settings = {
    turnEndMove,
    autoMoveToReviewOnTurnEnd: turnEndMove === 'review',
    kickoffPromptTemplate: normalizeKickoffTemplate(rawSettings.kickoffPromptTemplate),
    generateModel: normalizeGenerateModel(rawSettings.generateModel),
    generateSubtasks: rawSettings.generateSubtasks === true,
    snapshotPatchOnReview: rawSettings.snapshotPatchOnReview === true,
  }

  const projects = []
  const seenProjectIds = new Set()
  const seenProjectKeys = new Set()
  for (const item of Array.isArray(raw.projects) ? raw.projects : []) {
    if (!isRecord(item) || !isId(item.id) || seenProjectIds.has(item.id)) continue
    let key
    try { key = normalizeProjectKey(item.key) } catch { continue }
    if (seenProjectKeys.has(key)) continue
    seenProjectIds.add(item.id)
    seenProjectKeys.add(key)
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, MAX_NAME_LEN) : key
    const nextNumber = Number.isInteger(item.nextNumber) && item.nextNumber >= 1 ? item.nextNumber : 1
    const version = Number.isInteger(item.version) && item.version >= 1 ? item.version : 1
    projects.push({
      id: item.id,
      key,
      name,
      cwd: normalizeCwd(item.cwd),
      nextNumber,
      color: normalizeColor(item.color, '#8b5cf6'),
      staleGate: normalizeStaleGate(item.staleGate),
      requiredEvidences: normalizeRequiredEvidences(item.requiredEvidences),
      version,
    })
    if (projects.length >= MAX_PROJECTS) break
  }
  if (projects.length === 0) {
    projects.push({ ...DEFAULT_PROJECTS[0], requiredEvidences: [...DEFAULT_PROJECTS[0].requiredEvidences] })
    seenProjectIds.add(DEFAULT_PROJECT_ID)
    seenProjectKeys.add('TASK')
  }

  const stages = []
  const seenStageIds = new Set()
  for (const item of Array.isArray(raw.stages) ? raw.stages : []) {
    if (!isRecord(item) || !isId(item.id) || seenStageIds.has(item.id)) continue
    const projectId = item.projectId === null || item.projectId === undefined ? null : (seenProjectIds.has(item.projectId) ? item.projectId : null)
    const category = STAGE_CATEGORIES.includes(item.category) ? item.category : 'unstarted'
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, MAX_NAME_LEN) : 'Stage'
    seenStageIds.add(item.id)
    stages.push({
      id: item.id,
      projectId,
      name,
      color: normalizeColor(item.color, '#8b8f98'),
      category,
      position: Number.isFinite(item.position) ? item.position : stages.length,
      collapsedByDefault: item.collapsedByDefault === true,
      version: Number.isInteger(item.version) && item.version >= 1 ? item.version : 1,
    })
    if (stages.length >= MAX_STAGES) break
  }
  if (!stages.some(s => s.projectId === null)) {
    for (const def of DEFAULT_STAGES) {
      if (!seenStageIds.has(def.id)) {
        seenStageIds.add(def.id)
        stages.push({ ...def })
      }
    }
  }

  const labels = []
  const seenLabelIds = new Set()
  for (const item of Array.isArray(raw.labels) ? raw.labels : []) {
    if (!isRecord(item) || !isId(item.id) || seenLabelIds.has(item.id)) continue
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, MAX_NAME_LEN) : ''
    if (!name) continue
    const projectId = item.projectId === null || item.projectId === undefined ? null : (seenProjectIds.has(item.projectId) ? item.projectId : null)
    seenLabelIds.add(item.id)
    labels.push({
      id: item.id,
      projectId,
      name,
      color: normalizeColor(item.color, '#8b5cf6'),
      version: Number.isInteger(item.version) && item.version >= 1 ? item.version : 1,
    })
    if (labels.length >= MAX_LABELS) break
  }

  const labelById = new Map(labels.map(l => [l.id, l]))
  const routines = []
  const seenRoutineIds = new Set()
  for (const item of Array.isArray(raw.routines) ? raw.routines : []) {
    if (!isRecord(item) || !isId(item.id) || seenRoutineIds.has(item.id)) continue
    const title = typeof item.title === 'string' && item.title.trim() ? item.title.trim().slice(0, MAX_TITLE_LEN) : 'Untitled'
    const projectId = item.projectId === null || item.projectId === undefined
      ? null
      : (seenProjectIds.has(item.projectId) ? item.projectId : null)
    const priority = PRIORITIES.includes(item.priority) ? item.priority : 'none'
    const labelIds = [...new Set(
      (Array.isArray(item.labelIds) ? item.labelIds : []).filter(id => {
        const lbl = labelById.get(id)
        return Boolean(lbl && (lbl.projectId === null || (projectId && lbl.projectId === projectId)))
      }),
    )]
    const createdAt = Number.isFinite(item.createdAt) ? item.createdAt : Date.now()
    const updatedAt = Number.isFinite(item.updatedAt) ? item.updatedAt : createdAt
    seenRoutineIds.add(item.id)
    routines.push({
      id: item.id,
      title,
      description: clampBytes(typeof item.description === 'string' ? item.description : '', MAX_DESC_BYTES),
      projectId,
      priority,
      labelIds,
      cadenceDays: normalizeCadenceDays(item.cadenceDays),
      useWorktree: item.useWorktree === true,
      modelSelection: normalizeRoutineModel(item.modelSelection),
      pinned: item.pinned === true,
      position: Number.isFinite(item.position) ? item.position : routines.length,
      runCount: Number.isInteger(item.runCount) && item.runCount >= 0 ? item.runCount : 0,
      lastRunAt: Number.isFinite(item.lastRunAt) ? item.lastRunAt : null,
      lastTaskId: isId(item.lastTaskId) ? item.lastTaskId : null,
      version: Number.isInteger(item.version) && item.version >= 1 ? item.version : 1,
      createdAt,
      updatedAt,
    })
    if (routines.length >= MAX_ROUTINES) break
  }

  const defaultProject = projects[0]
  const fallbackStageByProject = pid => {
    const own = stages.filter(s => s.projectId === pid)
    const list = sortStages(own.length > 0 ? own : stages.filter(s => s.projectId === null))
    return list[0]?.id ?? stages[0].id
  }

  const tasks = []
  const seenTaskIds = new Set()
  const maxNumberByProject = new Map(projects.map(p => [p.id, p.nextNumber]))
  for (const item of Array.isArray(raw.tasks) ? raw.tasks : []) {
    if (!isRecord(item) || !isId(item.id) || seenTaskIds.has(item.id)) continue
    const projectId = seenProjectIds.has(item.projectId) ? item.projectId : defaultProject.id
    const statusId = seenStageIds.has(item.statusId) ? item.statusId : fallbackStageByProject(projectId)
    const title = typeof item.title === 'string' && item.title.trim() ? item.title.trim().slice(0, MAX_TITLE_LEN) : 'Untitled'
    const number = Number.isInteger(item.number) && item.number >= 1 ? item.number : (maxNumberByProject.get(projectId) ?? 1)
    maxNumberByProject.set(projectId, Math.max(maxNumberByProject.get(projectId) ?? 1, number + 1))
    const priority = PRIORITIES.includes(item.priority) ? item.priority : 'none'
    const labelIds = [...new Set((Array.isArray(item.labelIds) ? item.labelIds : []).filter(id => seenLabelIds.has(id)))]
    const sessionIds = [...new Set((Array.isArray(item.sessionIds) ? item.sessionIds : []).filter(isId))].slice(0, MAX_SESSIONS_PER_TASK)
    const primarySessionId = isId(item.primarySessionId) && sessionIds.includes(item.primarySessionId)
      ? item.primarySessionId
      : (sessionIds[0] ?? null)
    const notes = []
    for (const note of Array.isArray(item.notes) ? item.notes : []) {
      if (!isRecord(note) || !isId(note.id) || typeof note.body !== 'string' || !note.body.trim()) continue
      notes.push({
        id: note.id,
        author: note.author === 'agent' ? 'agent' : 'user',
        sessionId: isId(note.sessionId) ? note.sessionId : null,
        body: clampBytes(note.body.trim(), MAX_NOTE_BYTES),
        createdAt: Number.isFinite(note.createdAt) ? note.createdAt : Date.now(),
      })
      if (notes.length >= MAX_NOTES_PER_TASK) break
    }
    const createdAt = Number.isFinite(item.createdAt) ? item.createdAt : Date.now()
    const updatedAt = Number.isFinite(item.updatedAt) ? item.updatedAt : createdAt
    const completedAt = Number.isFinite(item.completedAt) ? item.completedAt : null
    const dueAt = typeof item.dueAt === 'string' && ISO_DATE_RE.test(item.dueAt) ? item.dueAt : null
    const links = normalizeLinksList(item.links, createdAt)
    const evidences = normalizeEvidencesList(item.evidences, updatedAt)
    const specRev = Number.isInteger(item.specRev) && item.specRev >= 1 ? item.specRev : 1
    const rawPub = Number.isInteger(item.publishedSpecRev) && item.publishedSpecRev >= 1 ? item.publishedSpecRev : 1
    const publishedSpecRev = Math.min(specRev, rawPub)
    const routineId = isId(item.routineId) && seenRoutineIds.has(item.routineId) ? item.routineId : null
    seenTaskIds.add(item.id)
    tasks.push({
      id: item.id,
      projectId,
      number,
      title,
      description: clampBytes(typeof item.description === 'string' ? item.description : '', MAX_DESC_BYTES),
      statusId,
      priority,
      position: Number.isFinite(item.position) ? item.position : tasks.length,
      labelIds,
      parentTaskId: isId(item.parentTaskId) ? item.parentTaskId : null,
      dependsOn: Array.isArray(item.dependsOn)
        ? [...new Set(item.dependsOn.filter(isId))].slice(0, MAX_DEPENDS_ON_PER_TASK)
        : [],
      routineId,
      dueAt,
      primarySessionId,
      sessionIds,
      sessionTitles: sessionTitleSnapshots(sessionIds, item.sessionTitles),
      links,
      evidences,
      notes,
      specRev,
      publishedSpecRev,
      ...(typeof item.publishedTitle === 'string' ? { publishedTitle: item.publishedTitle } : {}),
      ...(typeof item.publishedDescription === 'string' ? { publishedDescription: clampBytes(item.publishedDescription, MAX_DESC_BYTES) } : {}),
      version: Number.isInteger(item.version) && item.version >= 1 ? item.version : 1,
      createdAt,
      updatedAt,
      completedAt,
    })
  }
  const tasksById = new Map(tasks.map(t => [t.id, t]))
  for (const task of tasks) {
    if (task.parentTaskId && (tasksById.get(task.parentTaskId)?.projectId !== task.projectId || wouldCycleParent(tasksById, task.parentTaskId, task.id))) {
      task.parentTaskId = null
    }
  }
  const acceptedDeps = []
  for (const task of tasks) {
    const filtered = (Array.isArray(task.dependsOn) ? task.dependsOn : [])
      .filter(depId => seenTaskIds.has(depId) && depId !== task.id)
      .slice(0, MAX_DEPENDS_ON_PER_TASK)
    if (filtered.length === 0) {
      task.dependsOn = []
      acceptedDeps.push({ id: task.id, dependsOn: [] })
      continue
    }
    const cleanDeps = []
    for (const depId of filtered) {
      if (!detectDependencyCycle(acceptedDeps, task.id, [...cleanDeps, depId])) {
        cleanDeps.push(depId)
      }
    }
    task.dependsOn = cleanDeps
    acceptedDeps.push({ id: task.id, dependsOn: cleanDeps })
  }
  for (const routine of routines) {
    if (routine.lastTaskId && !seenTaskIds.has(routine.lastTaskId)) {
      routine.lastTaskId = null
    }
  }
  for (const project of projects) {
    project.nextNumber = Math.max(project.nextNumber, maxNumberByProject.get(project.id) ?? 1)
  }

  const sessionLinks = {}
  if (isRecord(raw.sessionLinks)) {
    for (const [sid, link] of Object.entries(raw.sessionLinks)) {
      if (!isId(sid) || !isRecord(link)) continue
      const activeTaskId = isId(link.activeTaskId) && seenTaskIds.has(link.activeTaskId) ? link.activeTaskId : null
      if (!activeTaskId) continue
      const linkedTask = tasksById.get(activeTaskId)
      const boundSpecRev = Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1
        ? link.boundSpecRev
        : (link.boundSpecRev === null ? null : (linkedTask?.publishedSpecRev ?? 1))
      sessionLinks[sid] = {
        activeTaskId,
        boundSpecRev,
        warnEmitted: link.warnEmitted === true,
        updatedAt: Number.isFinite(link.updatedAt) ? link.updatedAt : Date.now(),
      }
    }
  }

  const assets = normalizeAssetsMap(raw.assets, Date.now())

  return pruneState({
    version: 1,
    rev,
    ...(Number.isSafeInteger(raw.pendingDiskSync?.rev) && Array.isArray(raw.pendingDiskSync.paths)
      ? { pendingDiskSync: { rev: raw.pendingDiskSync.rev, paths: raw.pendingDiskSync.paths.filter(p => typeof p === 'string') } }
      : {}),
    settings,
    projects,
    stages: sortStages(stages),
    labels,
    routines: sortRoutines(routines),
    tasks,
    sessionLinks,
    assets,
  })
}

export const STATE_SCHEMA = {
  parse: normalizeState,
  safeParse(value) {
    try { return { success: true, data: normalizeState(value) } } catch (error) { return { success: false, error } }
  },
}

export const DOMAIN_SPEC = {
  name: 'task_board',
  version: 1,
  compact: true,
  global: { schema: STATE_SCHEMA, initial: createInitialState() },
  tables: {},
}

export function findTaskIds(text, keys) {
  if (typeof text !== 'string' || !text || !Array.isArray(keys) || keys.length === 0) return []
  const upperMap = new Map(keys.map(k => [String(k).toUpperCase(), String(k)]))
  const matches = []
  TASK_ID_RE.lastIndex = 0
  for (const match of text.matchAll(TASK_ID_RE)) {
    const rawKey = match[2]
    const num = match[3]
    if (!rawKey || !num) continue
    const canonical = upperMap.get(rawKey.toUpperCase())
    if (!canonical) continue
    if (match[1] !== undefined) continue
    const start = match.index ?? 0
    matches.push({ start, end: start + match[0].length, identifier: `${canonical}-${num}` })
  }
  return matches
}

export function resolveTask(state, ref) {
  if (!isId(ref)) return null
  const byId = state.tasks.find(t => t.id === ref)
  if (byId) return byId
  const match = /^([A-Za-z][A-Za-z0-9_]{1,11})-([1-9][0-9]{0,14})$/.exec(ref.trim())
  if (!match) return null
  const key = match[1].toUpperCase()
  const num = Number(match[2])
  const project = state.projects.find(p => p.key.toUpperCase() === key)
  if (!project) return null
  return state.tasks.find(t => t.projectId === project.id && t.number === num) ?? null
}

export function resolveProject(state, ref, cwd) {
  if (isId(ref)) {
    const hit = state.projects.find(p => p.id === ref || p.key.toUpperCase() === ref.trim().toUpperCase() || asciiLower(p.name) === asciiLower(ref))
    if (hit) return hit
  }
  const normCwd = normalizeCwd(cwd)
  if (normCwd) {
    const exact = state.projects.find(p => p.cwd === normCwd)
    if (exact) return exact
    let best = null
    for (const p of state.projects) {
      if (p.cwd && normCwd.startsWith(`${p.cwd}/`)) {
        if (!best || p.cwd.length > best.cwd.length) best = p
      }
    }
    if (best) return best
  }
  return null
}

export function resolveStage(state, projectId, ref) {
  if (!isId(ref)) return null
  const lower = asciiLower(ref)
  if (projectId) {
    const scoped = stagesForProject(state, projectId)
    const byId = scoped.find(s => s.id === ref)
    if (byId) return byId
    const inScope = scoped.find(s => asciiLower(s.name) === lower)
    if (inScope) return inScope
    return null
  }
  const byId = state.stages.find(s => s.id === ref)
  if (byId) return byId
  const globals = stagesForProject(state, null)
  const inGlobal = globals.find(s => asciiLower(s.name) === lower)
  if (inGlobal) return inGlobal
  return state.stages.find(s => asciiLower(s.name) === lower) ?? null
}

export function resolveRoutine(state, ref) {
  if (!isId(ref)) return null
  const list = Array.isArray(state?.routines) ? state.routines : []
  return list.find(r => r.id === ref) ?? null
}

function sortRoutines(routines) {
  return routines.toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt) || a.id.localeCompare(b.id))
}

function reindexRoutines(routines, movedId, targetIndex) {
  const others = routines
    .filter(r => r.id !== movedId)
    .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt) || a.id.localeCompare(b.id))
  const moved = routines.find(r => r.id === movedId)
  if (!moved) return sortRoutines(routines).map((r, idx) => (r.position === idx ? r : { ...r, position: idx }))
  const clamped = Number.isInteger(targetIndex) ? Math.max(0, Math.min(targetIndex, others.length)) : others.length
  others.splice(clamped, 0, moved)
  return others.map((r, idx) => (r.position === idx ? r : { ...r, position: idx }))
}

function mapStageToProject(state, currentStageId, targetProjectId) {
  const currentStage = state.stages.find(s => s.id === currentStageId)
  const targetStages = stagesForProject(state, targetProjectId)
  return (currentStage && targetStages.find(s => stageKeyOf(s) === stageKeyOf(currentStage)))
    ?? (currentStage && targetStages.find(s => s.category === currentStage.category))
    ?? defaultStageForProject(state, targetProjectId)
    ?? targetStages[0]
}

function checkExpectedVersion(entity, op) {
  const expected = op?.expectedVersion ?? op?.expected_version
  if (expected === undefined || expected === null) return
  if (!Number.isInteger(expected)) throw new OpError('expectedVersion must be an integer')
  if (entity.version !== expected) {
    throw new OpError(`Version conflict: expected ${expected}, current is ${entity.version}`, 'version_conflict', 409, { currentVersion: entity.version })
  }
}

export function wouldCycleParent(tasksById, parentId, taskId) {
  const visited = new Set([taskId])
  for (let id = parentId; id; id = tasksById.get(id)?.parentTaskId) {
    if (visited.has(id)) return true
    visited.add(id)
  }
  return false
}

export function computeDependsOnHash(dependsOn) {
  const sorted = Array.isArray(dependsOn)
    ? [...new Set(dependsOn.filter(isId))].toSorted()
    : []
  return createHash('sha256').update(sorted.join(',')).digest('hex').slice(0, 8)
}

export function detectDependencyCycle(tasks, taskId, candidateDependsOn) {
  if (!isId(taskId) || !Array.isArray(candidateDependsOn) || candidateDependsOn.length === 0) return null
  const depsById = new Map()
  for (const t of Array.isArray(tasks) ? tasks : []) {
    if (t && isId(t.id)) depsById.set(t.id, Array.isArray(t.dependsOn) ? t.dependsOn : [])
  }
  const visited = new Set()
  const parent = new Map()
  const queue = []
  for (const depId of candidateDependsOn) {
    if (!isId(depId)) continue
    if (depId === taskId) return [taskId, taskId]
    if (visited.has(depId)) continue
    visited.add(depId)
    parent.set(depId, taskId)
    queue.push(depId)
  }
  let head = 0
  while (head < queue.length) {
    const cur = queue[head]
    head += 1
    const nextDeps = depsById.get(cur) ?? []
    for (const nextId of nextDeps) {
      if (!isId(nextId)) continue
      if (nextId === taskId) {
        const path = [taskId]
        let cursor = cur
        while (cursor && cursor !== taskId) {
          path.push(cursor)
          cursor = parent.get(cursor)
        }
        path.push(taskId)
        path.reverse()
        return path
      }
      if (visited.has(nextId)) continue
      visited.add(nextId)
      parent.set(nextId, cur)
      queue.push(nextId)
    }
  }
  return null
}

function resolveDependencyRefs(state, rawRefs, { taskId = null, field = 'dependsOn' } = {}) {
  if (rawRefs === null) return []
  if (!Array.isArray(rawRefs)) {
    throw new OpError(`${field} must be an array of task IDs or identifiers`, 'invalid_depends_on')
  }
  const out = []
  for (const raw of rawRefs) {
    if (typeof raw !== 'string' || !raw.trim()) {
      throw new OpError(`Each item in ${field} must be a non-empty task ID or identifier`, 'invalid_depends_on')
    }
    const token = raw.trim()
    const hit = resolveTask(state, token)
    if (!hit) {
      throw new OpError(`Dependency task "${token}" not found`, 'dependency_not_found', 404, { ref: token })
    }
    if (taskId && hit.id === taskId) {
      throw new OpError('A task cannot depend on itself', 'self_dependency', 400, { taskId, ref: token })
    }
    if (!out.includes(hit.id)) out.push(hit.id)
    if (out.length > MAX_DEPENDS_ON_PER_TASK) {
      throw new OpError(`At most ${MAX_DEPENDS_ON_PER_TASK} dependencies allowed per task`, 'max_dependencies', 400, {
        limit: MAX_DEPENDS_ON_PER_TASK,
      })
    }
  }
  return out
}

function validateDependsOnGraph(state, taskId, dependsOn) {
  if (dependsOn.length > MAX_DEPENDS_ON_PER_TASK) {
    throw new OpError(`At most ${MAX_DEPENDS_ON_PER_TASK} dependencies allowed per task`, 'max_dependencies', 400, {
      limit: MAX_DEPENDS_ON_PER_TASK,
    })
  }
  if (taskId && dependsOn.includes(taskId)) {
    throw new OpError('A task cannot depend on itself', 'self_dependency', 400, { taskId })
  }
  if (!taskId || dependsOn.length === 0) return
  const cycleIds = detectDependencyCycle(state.tasks, taskId, dependsOn)
  if (!cycleIds) return
  const tasksById = new Map(state.tasks.map(t => [t.id, t]))
  const cycle = cycleIds.map(id => {
    const hit = tasksById.get(id)
    return hit ? taskIdentifier(state, hit) : id
  })
  throw new OpError(`Dependency cycle detected: ${cycle.join(' -> ')}`, 'dependency_cycle', 400, {
    cycle,
    cycleIds,
  })
}

export function buildDependencyIndexes(state) {
  const tasks = Array.isArray(state?.tasks) ? state.tasks : []
  const stages = Array.isArray(state?.stages) ? state.stages : []
  const projects = Array.isArray(state?.projects) ? state.projects : []
  const tasksById = new Map(tasks.map(t => [t.id, t]))
  const stageById = new Map(stages.map(s => [s.id, s]))
  const projectById = new Map(projects.map(p => [p.id, p]))
  const dependentsMap = new Map()
  for (const task of tasks) {
    const deps = Array.isArray(task.dependsOn) ? task.dependsOn : []
    for (const depId of deps) {
      if (!tasksById.has(depId)) continue
      let list = dependentsMap.get(depId)
      if (!list) {
        list = []
        dependentsMap.set(depId, list)
      }
      list.push(task)
    }
  }
  return { tasksById, stageById, projectById, dependentsMap }
}

function summarizeDependencyTask(task, stageById, projectById) {
  const stage = stageById.get(task.statusId) ?? null
  const project = projectById.get(task.projectId) ?? null
  return {
    id: task.id,
    identifier: `${project?.key ?? 'TASK'}-${task.number}`,
    title: task.title,
    projectId: task.projectId,
    statusId: task.statusId,
    stageName: stage?.name ?? '',
    stageCategory: stage?.category ?? 'unstarted',
    stageColor: stage?.color ?? null,
  }
}

export function getTaskDependencyState(state, task, indexes = null) {
  if (!state || !task) {
    return {
      dependsOn: [],
      unresolvedDependsOn: [],
      cancelledDependsOn: [],
      dependents: [],
      isBlockedByDeps: false,
    }
  }
  const idx = indexes ?? buildDependencyIndexes(state)
  const rawDeps = Array.isArray(task.dependsOn) ? task.dependsOn : []
  const dependsOn = []
  const unresolvedDependsOn = []
  const cancelledDependsOn = []
  for (const depId of rawDeps) {
    const depTask = idx.tasksById.get(depId)
    if (!depTask) continue
    const summary = summarizeDependencyTask(depTask, idx.stageById, idx.projectById)
    dependsOn.push(summary)
    if (summary.stageCategory !== 'completed') {
      unresolvedDependsOn.push(summary)
      if (summary.stageCategory === 'cancelled') {
        cancelledDependsOn.push(summary)
      }
    }
  }
  const dependents = (idx.dependentsMap.get(task.id) ?? []).map(dep =>
    summarizeDependencyTask(dep, idx.stageById, idx.projectById),
  )
  return {
    dependsOn,
    unresolvedDependsOn,
    cancelledDependsOn,
    dependents,
    isBlockedByDeps: unresolvedDependsOn.length > 0,
  }
}

export function findNewlyUnblockedTasks(prevState, nextState) {
  if (!prevState || !nextState) return []
  const prevIdx = buildDependencyIndexes(prevState)
  const nextIdx = buildDependencyIndexes(nextState)
  const newlyCompletedIds = new Set()
  for (const task of nextState.tasks ?? []) {
    const nextStage = nextIdx.stageById.get(task.statusId)
    if (nextStage?.category !== 'completed') continue
    const prevTask = prevIdx.tasksById.get(task.id)
    const prevStage = prevTask ? prevIdx.stageById.get(prevTask.statusId) : null
    if (prevStage?.category !== 'completed') {
      newlyCompletedIds.add(task.id)
    }
  }
  if (newlyCompletedIds.size === 0) return []
  const unblocked = []
  for (const task of nextState.tasks ?? []) {
    const nextStage = nextIdx.stageById.get(task.statusId)
    if (nextStage?.category !== 'unstarted') continue
    const deps = Array.isArray(task.dependsOn) ? task.dependsOn : []
    if (deps.length === 0) continue
    if (!deps.some(depId => newlyCompletedIds.has(depId))) continue
    const nextDepState = getTaskDependencyState(nextState, task, nextIdx)
    if (nextDepState.dependsOn.length === 0 || nextDepState.unresolvedDependsOn.length > 0) continue
    const prevTask = prevIdx.tasksById.get(task.id)
    if (!prevTask) continue
    const prevDepState = getTaskDependencyState(prevState, prevTask, prevIdx)
    if (prevDepState.unresolvedDependsOn.length === 0) continue
    unblocked.push({
      taskId: task.id,
      identifier: taskIdentifier(nextState, task),
      title: task.title,
      projectId: task.projectId,
      dependsOn: [...deps],
      completedBy: nextDepState.dependsOn.filter(d => newlyCompletedIds.has(d.id)),
      dependsOnDetails: nextDepState.dependsOn,
      depsHash: computeDependsOnHash(deps),
    })
  }
  return unblocked
}

function requireText(value, field, maxLen) {
  if (typeof value !== 'string' || !value.trim()) throw new OpError(`${field} must be a non-empty string`)
  return value.trim().slice(0, maxLen)
}

function resolveLabelIds(state, projectId, refs, autoCreate = false) {
  if (!Array.isArray(refs)) return { labelIds: [], state }
  let nextState = state
  const out = []
  for (const raw of refs) {
    if (typeof raw !== 'string' || !raw.trim()) continue
    const token = raw.trim()
    const available = labelsForProject(nextState, projectId)
    let hit = available.find(l => l.id === token) ?? available.find(l => asciiLower(l.name) === asciiLower(token))
    if (!hit && autoCreate && nextState.labels.length < MAX_LABELS) {
      hit = {
        id: makeId('lbl'),
        projectId: null,
        name: token.slice(0, MAX_NAME_LEN),
        color: LABEL_COLORS[nextState.labels.length % LABEL_COLORS.length],
        version: 1,
      }
      nextState = { ...nextState, labels: [...nextState.labels, hit] }
    }
    if (!hit) throw new OpError(`Label "${token}" does not exist`)
    if (!out.includes(hit.id)) out.push(hit.id)
  }
  return { labelIds: out, state: nextState }
}

function ensureWorkspaceProject(state, cwd, nameOverride) {
  const norm = normalizeCwd(cwd)
  if (!norm) return { state, project: state.projects[0] }
  const existing = state.projects.find(p => p.cwd === norm)
  if (existing) return { state, project: existing }
  if (state.projects.length >= MAX_PROJECTS) return { state, project: state.projects[0] }
  const folder = (typeof nameOverride === 'string' && nameOverride.trim() ? nameOverride.trim() : basename(norm)).slice(0, MAX_NAME_LEN)
  const keys = new Set(state.projects.map(p => p.key))
  const key = deriveProjectKey(folder, keys)
  const project = {
    id: makeId('prj'),
    key,
    name: folder || key,
    cwd: norm,
    nextNumber: 1,
    color: LABEL_COLORS[state.projects.length % LABEL_COLORS.length],
    staleGate: 'block',
    requiredEvidences: [],
    version: 1,
  }
  return { state: { ...state, projects: [...state.projects, project] }, project }
}

export function getSessionStaleStatus(state, sessionId) {
  if (!state || !isId(sessionId)) return null
  const link = state.sessionLinks?.[sessionId]
  if (!link?.activeTaskId) return null
  const task = state.tasks.find(t => t.id === link.activeTaskId)
  if (!task) return null
  const project = state.projects.find(p => p.id === task.projectId) ?? null
  const stage = state.stages.find(s => s.id === task.statusId) ?? null
  const closed = isClosedCategory(stage?.category)
  const specRev = Number.isInteger(task.specRev) && task.specRev >= 1 ? task.specRev : 1
  const publishedSpecRev = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 1
    ? Math.min(specRev, task.publishedSpecRev)
    : 1
  const boundSpecRev = Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1
    ? link.boundSpecRev
    : publishedSpecRev
  const staleGate = STALE_GATES.includes(project?.staleGate) ? project.staleGate : 'block'
  return {
    taskId: task.id,
    identifier: taskIdentifier(state, task),
    boundSpecRev,
    publishedSpecRev,
    specRev,
    stale: !closed && boundSpecRev < publishedSpecRev,
    staleGate,
    warnEmitted: link.warnEmitted === true,
    projectId: task.projectId,
  }
}

export function missingRequiredEvidences(state, task) {
  if (!state || !task) return []
  const project = state.projects.find(p => p.id === task.projectId)
  const required = Array.isArray(project?.requiredEvidences) ? project.requiredEvidences : []
  if (required.length === 0) return []
  const present = new Set(
    (Array.isArray(task.evidences) ? task.evidences : [])
      .map(item => String(item?.kind ?? '').trim().toLowerCase())
      .filter(Boolean),
  )
  return required.filter(kind => !present.has(kind))
}

function findAsBuiltBounds(lines) {
  const headingRe = /^##\s+As-built\s*·\s*Deviations from Plan[ \t]*$/i
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  let startIdx = -1
  let endIdx = lines.length
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line)
    if (fenceMatch) {
      const token = fenceMatch[1]
      if (!inFence) {
        inFence = true
        fenceChar = token[0]
        fenceLen = token.length
      } else if (token[0] === fenceChar && token.length >= fenceLen) {
        inFence = false
      }
      continue
    }
    if (inFence) continue
    if (startIdx < 0) {
      if (headingRe.test(line)) {
        startIdx = i
      }
    } else if (/^#{1,2}\s+/.test(line)) {
      endIdx = i
      break
    }
  }
  return { startIdx, endIdx }
}

function normalizeSpecBodyForDrift(description) {
  const raw = String(description ?? '').replace(/\r\n?/g, '\n')
  const lines = raw.split('\n')
  const { startIdx, endIdx } = findAsBuiltBounds(lines)
  const kept = startIdx >= 0
    ? [...lines.slice(0, startIdx), ...lines.slice(endIdx)]
    : lines
  let inFence = false
  let fenceChar = ''
  let fenceLen = 0
  const normalized = kept.map(line => {
    const trimmedRight = line.replace(/[ \t]+$/, '')
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(trimmedRight)
    if (fenceMatch) {
      const token = fenceMatch[1]
      if (!inFence) {
        inFence = true
        fenceChar = token[0]
        fenceLen = token.length
      } else if (token[0] === fenceChar && token.length >= fenceLen) {
        inFence = false
      }
      return trimmedRight
    }
    if (inFence) return trimmedRight
    return trimmedRight.replace(/^([ \t]*[-*+][ \t]+\[)[xX](\](?:[ \t]+|$))/, '$1 $2')
  })
  return normalized.join('\n').replace(/^\n+|\n+$/g, '').replace(/\n{3,}/g, '\n\n')
}

export function hasSpecContentChanged(prevTitle, prevDescription, nextTitle, nextDescription) {
  if (String(prevTitle ?? '').trim() !== String(nextTitle ?? '').trim()) return true
  return normalizeSpecBodyForDrift(prevDescription) !== normalizeSpecBodyForDrift(nextDescription)
}

export function activeBoundSessionIds(state, taskId) {
  if (!state || !isId(taskId)) return []
  const out = []
  for (const [sid, link] of Object.entries(state.sessionLinks ?? {})) {
    if (link?.activeTaskId === taskId) out.push(sid)
  }
  return out
}

export function resolveNextSpecRevisions(state, existing, { title, description, actorSessionId = null } = {}) {
  const prevSpecRev = Number.isInteger(existing.specRev) && existing.specRev >= 1 ? existing.specRev : 1
  const prevPublishedSpecRev = Number.isInteger(existing.publishedSpecRev) && existing.publishedSpecRev >= 1
    ? Math.min(prevSpecRev, existing.publishedSpecRev)
    : 1
  const specChanged = hasSpecContentChanged(existing.title, existing.description, title, description)
  if (!specChanged) {
    return {
      specChanged: false,
      specRev: prevSpecRev,
      publishedSpecRev: prevPublishedSpecRev,
      syncBoundSessionId: null,
    }
  }
  const specRev = prevSpecRev + 1
  const boundSids = activeBoundSessionIds(state, existing.id)
  if (boundSids.length === 0) {
    return {
      specChanged: true,
      specRev,
      publishedSpecRev: specRev,
      syncBoundSessionId: null,
    }
  }
  if (
    isId(actorSessionId)
    && prevSpecRev === prevPublishedSpecRev
    && boundSids.length === 1
    && boundSids[0] === actorSessionId
  ) {
    const link = state.sessionLinks?.[actorSessionId]
    const bound = Number.isInteger(link?.boundSpecRev) && link.boundSpecRev >= 1
      ? link.boundSpecRev
      : prevPublishedSpecRev
    if (bound >= prevPublishedSpecRev) {
      return {
        specChanged: true,
        specRev,
        publishedSpecRev: specRev,
        syncBoundSessionId: actorSessionId,
      }
    }
  }
  return {
    specChanged: true,
    specRev,
    publishedSpecRev: prevPublishedSpecRev,
    syncBoundSessionId: null,
  }
}

export function upsertAsBuiltSection(description, sectionBody) {
  const desc = String(description ?? '').replace(/\r\n?/g, '\n')
  const rawBody = String(sectionBody ?? '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .replace(/^#{1,3}\s+As-built\s*[·\-:]\s*Deviations from Plan[ \t]*(?:\n+|$)/i, '')
    .trim()
  const block = rawBody ? `${AS_BUILT_HEADING}\n\n${rawBody}` : AS_BUILT_HEADING
  const lines = desc.split('\n')
  const { startIdx, endIdx } = findAsBuiltBounds(lines)
  let merged
  if (startIdx >= 0) {
    const before = lines.slice(0, startIdx).join('\n').trimEnd()
    const after = lines.slice(endIdx).join('\n').replace(/^\n+/, '')
    const parts = []
    if (before) parts.push(before)
    parts.push(block)
    if (after) parts.push(after)
    merged = parts.join('\n\n')
  } else {
    const trimmedDesc = desc.trimEnd()
    merged = trimmedDesc ? `${trimmedDesc}\n\n${block}` : block
  }
  return clampBytes(merged, MAX_DESC_BYTES)
}

function reindexStageTasks(tasks, statusId, movedId, targetIndex) {
  const inStage = tasks.filter(t => t.statusId === statusId && t.id !== movedId).toSorted((a, b) => a.position - b.position || a.createdAt - b.createdAt)
  const moved = tasks.find(t => t.id === movedId)
  if (!moved) return tasks
  const clamped = Number.isInteger(targetIndex) ? Math.max(0, Math.min(targetIndex, inStage.length)) : inStage.length
  inStage.splice(clamped, 0, moved)
  const posById = new Map(inStage.map((t, idx) => [t.id, idx]))
  return tasks.map(t => (posById.has(t.id) ? { ...t, position: posById.get(t.id) } : t))
}

function countActiveTasks(state) {
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  let count = 0
  for (const t of state.tasks) {
    const s = stageById.get(t.statusId)
    if (!s || !isClosedCategory(s.category)) count += 1
  }
  return count
}

function finalize(prevState, nextState, result) {
  if (nextState === prevState) return { state: prevState, result }
  if ((nextState.tasks !== prevState.tasks || nextState.stages !== prevState.stages) && nextState.tasks.length > MAX_ACTIVE_TASKS) {
    const nextActive = countActiveTasks(nextState)
    if (nextActive > MAX_ACTIVE_TASKS && nextActive > countActiveTasks(prevState)) {
      throw new OpError(`At most ${MAX_ACTIVE_TASKS} active tasks allowed`, 'max_active_tasks')
    }
  }
  const pruned = pruneState(nextState)
  return { state: { ...pruned, rev: prevState.rev + 1 }, result }
}

export function allocateTaskNumber(state, projectId, floor = 1) {
  let number = Math.max(state.projects.find(p => p.id === projectId)?.nextNumber ?? 1, floor)
  for (const task of state.tasks) {
    if (task.projectId === projectId) number = Math.max(number, task.number + 1)
  }
  if (!Number.isSafeInteger(number) || number >= 1e15) throw new OpError('Project number exhausted', 'invalid_number')
  return number
}

function checkCompletionEvidence(state, projectId, evidences, op, { enforceGates, enforceEvidenceGate, author }) {
  if (enforceGates !== true && enforceEvidenceGate !== true) return
  if (op.forceComplete === true && author !== 'agent') return
  const missing = missingRequiredEvidences(state, { projectId, evidences })
  if (!missing.length) return
  const required = state.projects.find(p => p.id === projectId)?.requiredEvidences ?? []
  throw new OpError(`Missing required verification evidences: ${missing.join(', ')}`, 'missing_evidences', 409, { missing, required })
}

export function sessionTitleSnapshots(ids, previous, sid, title) {
  const entries = []
  for (const id of ids) {
    const value = id === sid && typeof title === 'string' && title.trim() ? title : previous?.[id]
    if (typeof value === 'string' && value.trim()) entries.push([id, value.trim().slice(0, MAX_TITLE_LEN)])
  }
  return entries.length ? Object.fromEntries(entries) : undefined
}

function createSingleTask(state, op, ctx = {}) {
  const now = ctx.now ?? Date.now()
  let working = state
  let project = resolveProject(working, op.projectId ?? op.project, op.cwd ?? ctx.cwd)
  if (!project) {
    if (op.cwd ?? ctx.cwd) {
      const ensured = ensureWorkspaceProject(working, op.cwd ?? ctx.cwd)
      working = ensured.state
      project = ensured.project
    } else {
      project = working.projects[0]
    }
  }
  let parent = null
  if (op.parentTaskId || op.parent) {
    parent = resolveTask(working, op.parentTaskId ?? op.parent)
    if (!parent) throw new OpError(`Parent task "${op.parentTaskId ?? op.parent}" not found`)
    project = working.projects.find(p => p.id === parent.projectId) ?? project
  }
  const stage = (op.statusId ?? op.stage)
    ? resolveStage(working, project.id, op.statusId ?? op.stage)
    : defaultStageForProject(working, project.id)
  if (!stage) throw new OpError(`Stage "${op.statusId ?? op.stage}" not found in project scope`, 'stage_not_in_project')
  const title = requireText(op.title, 'title', MAX_TITLE_LEN)
  const description = op.description === undefined ? '' : clampBytes(String(op.description), MAX_DESC_BYTES)
  const priority = op.priority === undefined ? 'none' : op.priority
  if (!PRIORITIES.includes(priority)) throw new OpError(`Invalid priority "${priority}"`)
  const dueAt = normalizeDueAt(op.dueAt)
  const dependsOn = op.dependsOn !== undefined
    ? resolveDependencyRefs(working, op.dependsOn, { field: 'dependsOn' })
    : []
  const { labelIds, state: labeledState } = resolveLabelIds(working, project.id, op.labelIds ?? op.labels ?? [], op.autoCreateLabels === true)
  working = labeledState
  const sessionId = isId(op.sessionId) ? op.sessionId : (op.linkCurrentSession === true && isId(ctx.sessionId) ? ctx.sessionId : null)
  const sessionIds = sessionId ? [sessionId] : []
  const links = normalizeLinksList(op.links, now)
  const evidences = normalizeEvidencesList(op.evidences, now)
  const routineId = isId(op.routineId) && (working.routines ?? []).some(r => r.id === op.routineId)
    ? op.routineId
    : null
  if (stage.category === 'completed') checkCompletionEvidence(working, project.id, evidences, op, ctx)
  const number = allocateTaskNumber(working, project.id)
  const task = {
    id: makeId('tsk'),
    projectId: project.id,
    number,
    title,
    description,
    statusId: stage.id,
    priority,
    position: 0,
    labelIds,
    parentTaskId: parent ? parent.id : null,
    dependsOn,
    routineId,
    dueAt,
    primarySessionId: sessionId,
    sessionIds,
    sessionTitles: sessionTitleSnapshots(sessionIds, null, sessionId, op.sessionTitle ?? (sessionId === ctx.sessionId ? ctx.sessionTitle : null)),
    links,
    evidences,
    notes: [],
    specRev: 1,
    publishedSpecRev: 1,
    publishedTitle: title,
    publishedDescription: description,
    version: 1,
    createdAt: now,
    updatedAt: now,
    completedAt: isClosedCategory(stage.category) ? now : null,
  }
  const projects = working.projects.map(p => (p.id === project.id ? { ...p, nextNumber: number + 1 } : p))
  let sessionLinks = working.sessionLinks
  if (sessionId && op.setActiveSession !== false) {
    sessionLinks = {
      ...sessionLinks,
      [sessionId]: { activeTaskId: task.id, boundSpecRev: task.publishedSpecRev, warnEmitted: false, updatedAt: now },
    }
  }
  const tasks = working.tasks.map(t => t.statusId === stage.id ? { ...t, position: t.position + 1 } : t)
  tasks.push(task)
  const next = { ...working, projects, tasks, sessionLinks }
  return { state: next, task, identifier: `${project.key}-${number}` }
}

function updateSingleTask(state, op, ctx = {}) {
  const now = ctx.now ?? Date.now()
  const ref = op.taskId ?? op.id ?? op.task
  const existing = resolveTask(state, ref)
  if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
  checkExpectedVersion(existing, op)

  let working = state
  let projectId = existing.projectId
  let number = existing.number
  let projects = working.projects
  if (op.projectId !== undefined || op.project !== undefined) {
    const targetProject = resolveProject(working, op.projectId ?? op.project)
    if (!targetProject) throw new OpError(`Project "${op.projectId ?? op.project}" not found`)
    if (targetProject.id !== existing.projectId) {
      projectId = targetProject.id
      number = allocateTaskNumber(working, targetProject.id)
      projects = projects.map(p => (p.id === targetProject.id ? { ...p, nextNumber: number + 1 } : p))
    }
  }

  let statusId = existing.statusId
  if (op.statusId !== undefined || op.stage !== undefined) {
    const targetStage = resolveStage(working, projectId, op.statusId ?? op.stage)
    if (!targetStage) throw new OpError(`Stage "${op.statusId ?? op.stage}" not found in project scope`, 'stage_not_in_project')
    statusId = targetStage.id
  } else if (projectId !== existing.projectId) {
    const mapped = mapStageToProject(working, existing.statusId, projectId)
    if (mapped) statusId = mapped.id
  }

  const title = op.title !== undefined ? requireText(op.title, 'title', MAX_TITLE_LEN) : existing.title
  const description = op.description !== undefined ? clampBytes(String(op.description), MAX_DESC_BYTES) : existing.description
  const priority = op.priority !== undefined ? op.priority : existing.priority
  if (!PRIORITIES.includes(priority)) throw new OpError(`Invalid priority "${priority}"`)
  const dueAt = op.dueAt !== undefined ? normalizeDueAt(op.dueAt) : existing.dueAt

  let labelIds = existing.labelIds
  if (projectId !== existing.projectId) {
    const allowedLabels = new Set(labelsForProject(working, projectId).map(l => l.id))
    labelIds = labelIds.filter(id => allowedLabels.has(id))
  }
  if (op.labelIds !== undefined || op.labels !== undefined) {
    const resolved = resolveLabelIds(working, projectId, op.labelIds ?? op.labels, op.autoCreateLabels === true)
    working = resolved.state
    labelIds = resolved.labelIds
  }
  if (op.addLabels !== undefined) {
    const resolved = resolveLabelIds(working, projectId, op.addLabels, op.autoCreateLabels === true)
    working = resolved.state
    labelIds = [...new Set([...labelIds, ...resolved.labelIds])]
  }
  if (op.removeLabels !== undefined) {
    const toRemove = new Set(resolveLabelIds(working, projectId, op.removeLabels, false).labelIds)
    labelIds = labelIds.filter(id => !toRemove.has(id))
  }

  let parentTaskId = existing.parentTaskId
  if (op.parentTaskId !== undefined || op.parent !== undefined) {
    const rawParent = op.parentTaskId !== undefined ? op.parentTaskId : op.parent
    if (rawParent === null || rawParent === '') {
      parentTaskId = null
    } else {
      const targetParent = resolveTask(working, rawParent)
      if (!targetParent) throw new OpError(`Parent task "${rawParent}" not found`, 'not_found', 404)
      if (targetParent.id === existing.id) throw new OpError('A task cannot be its own parent', 'invalid_parent')
      if (targetParent.projectId !== projectId) throw new OpError('Parent task must belong to the same project', 'cross_project_parent')
      const tasksById = new Map(working.tasks.map(t => [t.id, t]))
      if (wouldCycleParent(tasksById, targetParent.id, existing.id)) {
        throw new OpError('Cannot nest a task inside its own descendant', 'invalid_parent')
      }
      parentTaskId = targetParent.id
    }
  } else if (projectId !== existing.projectId && parentTaskId) {
    const curParent = working.tasks.find(t => t.id === parentTaskId)
    if (!curParent || curParent.projectId !== projectId) parentTaskId = null
  }

  let dependsOn = Array.isArray(existing.dependsOn) ? [...existing.dependsOn] : []
  let dependsOnTouched = false
  if (op.dependsOn !== undefined) {
    dependsOn = resolveDependencyRefs(working, op.dependsOn, { taskId: existing.id, field: 'dependsOn' })
    dependsOnTouched = true
  }
  if (op.addDependsOn !== undefined) {
    const toAdd = resolveDependencyRefs(working, op.addDependsOn, { taskId: existing.id, field: 'addDependsOn' })
    dependsOn = [...new Set([...dependsOn, ...toAdd])]
    dependsOnTouched = true
  }
  if (op.removeDependsOn !== undefined) {
    if (op.removeDependsOn !== null && !Array.isArray(op.removeDependsOn)) {
      throw new OpError('removeDependsOn must be an array of task IDs or identifiers', 'invalid_depends_on')
    }
    const toRemove = new Set()
    for (const raw of Array.isArray(op.removeDependsOn) ? op.removeDependsOn : []) {
      if (typeof raw !== 'string' || !raw.trim()) {
        throw new OpError('Each item in removeDependsOn must be a non-empty task ID or identifier', 'invalid_depends_on')
      }
      const token = raw.trim()
      const hit = resolveTask(working, token)
      toRemove.add(hit ? hit.id : token)
    }
    if (toRemove.size > 0) {
      dependsOn = dependsOn.filter(id => !toRemove.has(id))
      dependsOnTouched = true
    }
  }
  if (dependsOnTouched) {
    validateDependsOnGraph(working, existing.id, dependsOn)
  }

  const prevStage = working.stages.find(s => s.id === existing.statusId)
  const nextStage = working.stages.find(s => s.id === statusId)
  const wasClosed = isClosedCategory(prevStage?.category)
  const nowClosed = isClosedCategory(nextStage?.category)
  const movingToCompleted = nextStage?.category === 'completed' && prevStage?.category !== 'completed'
  const evidences = op.evidences !== undefined
    ? normalizeEvidencesList(op.evidences, now)
    : (Array.isArray(existing.evidences) ? existing.evidences : [])

  if (movingToCompleted && (ctx.enforceGates === true || ctx.enforceStaleGate === true) && isId(ctx.sessionId)) {
    const staleStatus = getSessionStaleStatus(working, ctx.sessionId)
    if (staleStatus && staleStatus.taskId === existing.id && staleStatus.stale && staleStatus.staleGate === 'block') {
      throw new OpError(
        `STALE_SPEC: Bound task ${staleStatus.identifier} spec changed (@${staleStatus.boundSpecRev} -> @${staleStatus.publishedSpecRev}). Read the latest task file and ack before completing.`,
        'stale_spec',
        409,
        {
          boundSpecRev: staleStatus.boundSpecRev,
          publishedSpecRev: staleStatus.publishedSpecRev,
          identifier: staleStatus.identifier,
        },
      )
    }
  }

  if (movingToCompleted) checkCompletionEvidence(working, projectId, evidences, op, ctx)

  const completedAt = nowClosed ? (wasClosed ? existing.completedAt ?? now : now) : null
  const actorSessionId = ctx.author === 'agent' && isId(ctx.sessionId)
    ? ctx.sessionId
    : (op.syncOriginSession === true && isId(op.sessionId ?? ctx.sessionId) ? (op.sessionId ?? ctx.sessionId) : null)
  const { specRev, publishedSpecRev, syncBoundSessionId } = resolveNextSpecRevisions(working, existing, {
    title,
    description,
    actorSessionId,
  })

  const existingSpecRev = Number.isInteger(existing.specRev) && existing.specRev >= 1 ? existing.specRev : 1
  const existingPubRev = Number.isInteger(existing.publishedSpecRev) && existing.publishedSpecRev >= 1
    ? Math.min(existingSpecRev, existing.publishedSpecRev)
    : 1
  const nextPublishedTitle = publishedSpecRev === specRev
    ? title
    : typeof existing.publishedTitle === 'string'
      ? existing.publishedTitle
      : (existingPubRev === existingSpecRev ? existing.title : undefined)
  const nextPublishedDescription = publishedSpecRev === specRev
    ? description
    : typeof existing.publishedDescription === 'string'
      ? existing.publishedDescription
      : (existingPubRev === existingSpecRev ? existing.description : undefined)

  const updated = {
    ...existing,
    projectId,
    number,
    title,
    description,
    statusId,
    priority,
    labelIds,
    parentTaskId,
    dependsOn,
    dueAt,
    evidences,
    specRev,
    publishedSpecRev,
    ...(nextPublishedTitle !== undefined ? { publishedTitle: nextPublishedTitle } : {}),
    ...(nextPublishedDescription !== undefined ? { publishedDescription: nextPublishedDescription } : {}),
    version: existing.version + 1,
    updatedAt: now,
    completedAt,
  }

  let tasks = working.tasks.map(t => {
    if (t.id === existing.id) return updated
    if (projectId !== existing.projectId && t.parentTaskId === existing.id) {
      return { ...t, parentTaskId: null, version: t.version + 1, updatedAt: now }
    }
    return t
  })
  if (Number.isInteger(op.position)) {
    tasks = reindexStageTasks(tasks, statusId, existing.id, op.position)
  } else if (statusId !== existing.statusId) {
    tasks = reindexStageTasks(tasks, statusId, existing.id, tasks.filter(t => t.statusId === statusId).length)
  }

  let sessionLinks = working.sessionLinks
  if (syncBoundSessionId && sessionLinks?.[syncBoundSessionId]?.activeTaskId === existing.id) {
    sessionLinks = {
      ...sessionLinks,
      [syncBoundSessionId]: {
        ...sessionLinks[syncBoundSessionId],
        boundSpecRev: publishedSpecRev,
        warnEmitted: false,
        updatedAt: now,
      },
    }
  }

  const finalTask = tasks.find(t => t.id === existing.id)
  const next = { ...working, projects, tasks, sessionLinks }
  const identifier = taskIdentifier(next, finalTask)
  const changes = []
  if (existing.title !== finalTask.title) changes.push({ field: 'title', before: existing.title, after: finalTask.title })
  if (existing.projectId !== finalTask.projectId) {
    const oldProj = working.projects.find(p => p.id === existing.projectId)
    const newProj = projects.find(p => p.id === finalTask.projectId)
    changes.push({ field: 'project', before: oldProj?.key ?? existing.projectId, after: newProj?.key ?? finalTask.projectId })
  }
  if (existing.statusId !== finalTask.statusId) {
    const oldStg = working.stages.find(s => s.id === existing.statusId)
    const newStg = working.stages.find(s => s.id === finalTask.statusId)
    changes.push({ field: 'stage', before: oldStg?.name ?? existing.statusId, after: newStg?.name ?? finalTask.statusId })
  }
  if (existing.priority !== finalTask.priority) changes.push({ field: 'priority', before: existing.priority, after: finalTask.priority })
  if ((existing.dueAt ?? null) !== (finalTask.dueAt ?? null)) changes.push({ field: 'dueAt', before: existing.dueAt ?? '', after: finalTask.dueAt ?? '' })
  const oldLbls = [...(existing.labelIds ?? [])].toSorted().join(',')
  const newLbls = [...(finalTask.labelIds ?? [])].toSorted().join(',')
  if (oldLbls !== newLbls) {
    const lblName = id => working.labels.find(l => l.id === id)?.name ?? id
    changes.push({ field: 'labels', before: (existing.labelIds ?? []).map(lblName).join(', '), after: (finalTask.labelIds ?? []).map(lblName).join(', ') })
  }
  const oldDeps = [...(existing.dependsOn ?? [])].toSorted().join(',')
  const newDeps = [...(finalTask.dependsOn ?? [])].toSorted().join(',')
  if (oldDeps !== newDeps) {
    const depIdent = id => {
      const hit = next.tasks.find(t => t.id === id)
      return hit ? taskIdentifier(next, hit) : id
    }
    changes.push({
      field: 'dependsOn',
      before: (existing.dependsOn ?? []).map(depIdent).join(', '),
      after: (finalTask.dependsOn ?? []).map(depIdent).join(', '),
    })
  }
  const diffs = []
  if (existing.description !== finalTask.description) {
    changes.push({ field: 'description', before: `${(existing.description ?? '').length} chars`, after: `${(finalTask.description ?? '').length} chars` })
    diffs.push({ path: `${identifier} Spec`, oldText: existing.description ?? '', newText: finalTask.description ?? '' })
  }
  return { state: next, task: finalTask, identifier, changes, diffs }
}

export function applyOp(state, op, ctx = {}) {
  if (!isRecord(op) || typeof op.action !== 'string') throw new OpError('action must be a string')
  const now = ctx.now ?? Date.now()
  switch (op.action) {
    case 'ensure_workspace_project': {
      const { state: next, project } = ensureWorkspaceProject(state, op.cwd ?? ctx.cwd, op.name)
      return finalize(state, next, { project })
    }
    case 'create_project': {
      if (state.projects.length >= MAX_PROJECTS) throw new OpError(`At most ${MAX_PROJECTS} projects allowed`, 'max_projects')
      const name = requireText(op.name, 'name', MAX_NAME_LEN)
      const keys = new Set(state.projects.map(p => p.key))
      const key = op.key !== undefined ? normalizeProjectKey(op.key) : deriveProjectKey(name, keys)
      if (keys.has(key)) throw new OpError(`Project key "${key}" already exists`, 'duplicate_project_key')
      const cwd = normalizeCwd(op.cwd)
      if (cwd && state.projects.some(p => p.cwd === cwd)) throw new OpError(`A project already tracks "${cwd}"`, 'duplicate_project_cwd')
      const staleGate = normalizeStaleGate(op.staleGate, { strict: op.staleGate !== undefined })
      const requiredEvidences = normalizeRequiredEvidences(op.requiredEvidences, { strict: op.requiredEvidences !== undefined })
      const project = {
        id: makeId('prj'),
        key,
        name,
        cwd,
        nextNumber: 1,
        color: normalizeColor(op.color, LABEL_COLORS[state.projects.length % LABEL_COLORS.length]),
        staleGate,
        requiredEvidences,
        version: 1,
      }
      return finalize(state, { ...state, projects: [...state.projects, project] }, { project })
    }
    case 'update_project': {
      const existing = resolveProject(state, op.projectId ?? op.id)
      if (!existing) throw new OpError('Project not found', 'not_found', 404)
      checkExpectedVersion(existing, op)
      const name = op.name !== undefined ? requireText(op.name, 'name', MAX_NAME_LEN) : existing.name
      const key = op.key !== undefined ? normalizeProjectKey(op.key) : existing.key
      if (key !== existing.key && state.projects.some(p => p.id !== existing.id && p.key === key)) {
        throw new OpError(`Project key "${key}" already exists`, 'duplicate_project_key')
      }
      const cwd = op.cwd !== undefined ? normalizeCwd(op.cwd) : existing.cwd
      if (cwd && state.projects.some(p => p.id !== existing.id && p.cwd === cwd)) {
        throw new OpError(`A project already tracks "${cwd}"`, 'duplicate_project_cwd')
      }
      const color = op.color !== undefined ? normalizeColor(op.color, existing.color) : existing.color
      const staleGate = op.staleGate !== undefined
        ? normalizeStaleGate(op.staleGate, { strict: true })
        : (existing.staleGate ?? 'block')
      const requiredEvidences = op.requiredEvidences !== undefined
        ? normalizeRequiredEvidences(op.requiredEvidences, { strict: true })
        : (existing.requiredEvidences ?? [])
      const updated = { ...existing, name, key, cwd, color, staleGate, requiredEvidences, version: existing.version + 1 }
      return finalize(state, { ...state, projects: state.projects.map(p => (p.id === existing.id ? updated : p)) }, { project: updated })
    }
    case 'delete_project': {
      if (state.projects.length <= 1) throw new OpError('Cannot delete the last project', 'last_project')
      const existing = resolveProject(state, op.projectId ?? op.id)
      if (!existing) throw new OpError('Project not found', 'not_found', 404)
      const heldTasks = state.tasks.filter(t => t.projectId === existing.id)
      let targetProject = null
      if (heldTasks.length > 0) {
        targetProject = resolveProject(state, op.moveToProjectId)
        if (!targetProject || targetProject.id === existing.id) {
          throw new OpError('Project still has tasks; pass moveToProjectId to migrate them', 'project_has_tasks')
        }
      } else if (op.moveToProjectId) {
        const candidate = resolveProject(state, op.moveToProjectId)
        if (candidate && candidate.id !== existing.id) targetProject = candidate
      }
      let nextNumber = targetProject && heldTasks.length ? allocateTaskNumber(state, targetProject.id) : targetProject?.nextNumber ?? 1
      const removedLabelIds = new Set(state.labels.filter(l => l.projectId === existing.id).map(l => l.id))
      const tasks = heldTasks.length === 0
        ? state.tasks
        : state.tasks.map(t => {
            if (t.projectId !== existing.id) return t
            const num = nextNumber++
            const mappedStage = mapStageToProject(state, t.statusId, targetProject.id)
            const nextStatusId = mappedStage ? mappedStage.id : t.statusId
            const closed = mappedStage ? isClosedCategory(mappedStage.category) : false
            const nextLabelIds = removedLabelIds.size > 0 ? t.labelIds.filter(id => !removedLabelIds.has(id)) : t.labelIds
            return {
              ...t,
              projectId: targetProject.id,
              number: num,
              statusId: nextStatusId,
              labelIds: nextLabelIds,
              completedAt: closed ? (t.completedAt ?? now) : null,
              version: t.version + 1,
              updatedAt: now,
            }
          })
      const projects = state.projects
        .filter(p => p.id !== existing.id)
        .map(p => (targetProject && p.id === targetProject.id ? { ...p, nextNumber } : p))
      const stages = state.stages.filter(s => s.projectId !== existing.id)
      const labels = state.labels.filter(l => l.projectId !== existing.id)
      const routines = (state.routines ?? []).map(r => {
        const projectMatches = r.projectId === existing.id
        const hasRemovedLabel = removedLabelIds.size > 0 && r.labelIds.some(id => removedLabelIds.has(id))
        if (!projectMatches && !hasRemovedLabel) return r
        return {
          ...r,
          projectId: projectMatches ? (targetProject ? targetProject.id : null) : r.projectId,
          labelIds: hasRemovedLabel ? r.labelIds.filter(id => !removedLabelIds.has(id)) : r.labelIds,
          version: r.version + 1,
          updatedAt: now,
        }
      })
      return finalize(state, { ...state, projects, stages, labels, routines, tasks }, { deletedProjectId: existing.id })
    }
    case 'create_stage': {
      const name = requireText(op.name, 'name', MAX_NAME_LEN)
      const category = op.category ?? 'started'
      if (!STAGE_CATEGORIES.includes(category)) throw new OpError(`Invalid stage category "${category}"`)
      const projectId = op.projectId ? resolveProject(state, op.projectId)?.id : null
      if (op.projectId && !projectId) throw new OpError(`Project "${op.projectId}" not found`, 'not_found', 404)
      const scopeStages = state.stages.filter(s => s.projectId === projectId)
      const globalStages = state.stages.filter(s => s.projectId === null)
      const needsClone = Boolean(projectId && scopeStages.length === 0)
      const existingNames = needsClone ? globalStages : scopeStages
      if (existingNames.some(s => asciiLower(s.name) === asciiLower(name))) {
        throw new OpError(`Stage "${name}" already exists`, 'duplicate_stage')
      }
      const needed = 1 + (needsClone ? globalStages.length : 0)
      if (state.stages.length + needed > MAX_STAGES) {
        throw new OpError(`At most ${MAX_STAGES} stages allowed`, 'max_stages')
      }
      if (needsClone) {
        const cloned = globalStages.map(s => ({ ...s, id: makeId('stg'), projectId, version: 1 }))
        const stageMap = new Map(globalStages.map((s, idx) => [s.id, cloned[idx].id]))
        const baseStages = [...state.stages, ...cloned]
        const tasks = state.tasks.map(t => (t.projectId === projectId && stageMap.has(t.statusId) ? { ...t, statusId: stageMap.get(t.statusId) } : t))
        state = { ...state, stages: baseStages, tasks }
      }
      const inCat = state.stages.filter(s => s.projectId === projectId && s.category === category)
      const maxPos = inCat.reduce((acc, s) => Math.max(acc, s.position), -1)
      const position = Number.isInteger(op.position) ? op.position : maxPos + 1
      const stage = {
        id: makeId('stg'),
        projectId,
        name,
        color: normalizeColor(op.color, STAGE_COLORS[state.stages.length % STAGE_COLORS.length]),
        category,
        position,
        collapsedByDefault: op.collapsedByDefault === true || category === 'cancelled',
        version: 1,
      }
      return finalize(state, { ...state, stages: sortStages([...state.stages, stage]) }, { stage })
    }
    case 'reset_project_stages': {
      const targetProject = resolveProject(state, op.projectId ?? op.project ?? op.id)
      if (!targetProject) throw new OpError('Project not found', 'not_found', 404)
      const own = state.stages.filter(s => s.projectId === targetProject.id)
      if (own.length === 0) return { state, result: { resetCount: 0 } }
      const globals = stagesForProject(state, null)
      const mapStage = oldId => {
        const cur = own.find(s => s.id === oldId)
        return (cur && globals.find(g => stageKeyOf(g) === stageKeyOf(cur)))
          ?? (cur && globals.find(g => g.category === cur.category))
          ?? globals.find(g => g.category === 'unstarted')
          ?? globals[0]
      }
      const tasks = state.tasks.map(t => {
        if (t.projectId !== targetProject.id) return t
        const dest = mapStage(t.statusId)
        if (!dest || dest.id === t.statusId) return t
        const closed = isClosedCategory(dest.category)
        return { ...t, statusId: dest.id, completedAt: closed ? (t.completedAt ?? now) : null, version: t.version + 1, updatedAt: now }
      })
      const stages = state.stages.filter(s => s.projectId !== targetProject.id)
      return finalize(state, { ...state, stages, tasks }, { resetCount: own.length })
    }
    case 'update_stage': {
      const existing = state.stages.find(s => s.id === (op.stageId ?? op.id))
      if (!existing) throw new OpError('Stage not found', 'not_found', 404)
      checkExpectedVersion(existing, op)
      const name = op.name !== undefined ? requireText(op.name, 'name', MAX_NAME_LEN) : existing.name
      if (state.stages.some(s => s.id !== existing.id && s.projectId === existing.projectId && asciiLower(s.name) === asciiLower(name))) {
        throw new OpError(`Stage "${name}" already exists`, 'duplicate_stage')
      }
      const category = op.category !== undefined ? op.category : existing.category
      if (!STAGE_CATEGORIES.includes(category)) throw new OpError(`Invalid stage category "${category}"`)
      const color = op.color !== undefined ? normalizeColor(op.color, existing.color) : existing.color
      const collapsedByDefault = op.collapsedByDefault !== undefined ? op.collapsedByDefault === true : existing.collapsedByDefault
      const position = Number.isInteger(op.position) ? op.position : existing.position
      const updated = { ...existing, name, category, color, collapsedByDefault, position, version: existing.version + 1 }
      let tasks = state.tasks
      const wasClosed = isClosedCategory(existing.category)
      const nowClosed = isClosedCategory(category)
      if (wasClosed !== nowClosed) {
        tasks = state.tasks.map(t => (t.statusId === existing.id
          ? { ...t, completedAt: nowClosed ? (t.completedAt ?? now) : null, version: t.version + 1, updatedAt: now }
          : t))
      }
      return finalize(state, { ...state, stages: sortStages(state.stages.map(s => (s.id === existing.id ? updated : s))), tasks }, { stage: updated })
    }
    case 'reorder_stages': {
      if (!Array.isArray(op.stageIds) || op.stageIds.length === 0) throw new OpError('stageIds must be a non-empty array')
      const order = new Map(op.stageIds.map((id, idx) => [id, idx]))
      const stages = sortStages(state.stages.map(s => (order.has(s.id) ? { ...s, position: order.get(s.id), version: s.version + 1 } : s)))
      return finalize(state, { ...state, stages }, { stages })
    }
    case 'delete_stage': {
      const existing = state.stages.find(s => s.id === (op.stageId ?? op.id)) ?? resolveStage(state, op.projectId, op.stageId ?? op.stage)
      if (!existing) throw new OpError('Stage not found', 'not_found', 404)
      checkExpectedVersion(existing, op)
      const peers = state.stages.filter(s => s.projectId === existing.projectId && s.id !== existing.id)
      if (peers.length === 0) throw new OpError('Cannot delete the last stage', 'last_stage')
      const affected = state.tasks.filter(t => t.statusId === existing.id)
      let migrateTo = null
      if (affected.length > 0) {
        migrateTo = peers.find(s => s.id === op.moveToStageId) ?? resolveStage(state, existing.projectId, op.moveToStageId ?? op.moveToStage)
        if (!migrateTo || migrateTo.id === existing.id || migrateTo.projectId !== existing.projectId) {
          throw new OpError(`Stage "${existing.name}" still has ${affected.length} task(s); pass moveToStageId to migrate them`, 'stage_has_tasks')
        }
      }
      const targetClosed = migrateTo ? isClosedCategory(migrateTo.category) : false
      const tasks = affected.length === 0
        ? state.tasks
        : state.tasks.map(t => (t.statusId === existing.id
            ? { ...t, statusId: migrateTo.id, completedAt: targetClosed ? (t.completedAt ?? now) : null, version: t.version + 1, updatedAt: now }
            : t))
      const stages = state.stages.filter(s => s.id !== existing.id)
      return finalize(state, { ...state, stages, tasks }, { deletedStageId: existing.id, migratedCount: affected.length })
    }
    case 'create_label': {
      if (state.labels.length >= MAX_LABELS) throw new OpError(`At most ${MAX_LABELS} labels allowed`, 'max_labels')
      const name = requireText(op.name, 'name', MAX_NAME_LEN)
      const projectId = op.projectId ? resolveProject(state, op.projectId)?.id : null
      if (op.projectId && !projectId) throw new OpError(`Project "${op.projectId}" not found`, 'not_found', 404)
      if (state.labels.some(l => l.projectId === projectId && asciiLower(l.name) === asciiLower(name))) {
        throw new OpError(`Label "${name}" already exists`, 'duplicate_label')
      }
      const label = {
        id: makeId('lbl'),
        projectId,
        name,
        color: normalizeColor(op.color, LABEL_COLORS[state.labels.length % LABEL_COLORS.length]),
        version: 1,
      }
      return finalize(state, { ...state, labels: [...state.labels, label] }, { label })
    }
    case 'update_label': {
      const existing = state.labels.find(l => l.id === (op.labelId ?? op.id))
      if (!existing) throw new OpError('Label not found', 'not_found', 404)
      checkExpectedVersion(existing, op)
      const name = op.name !== undefined ? requireText(op.name, 'name', MAX_NAME_LEN) : existing.name
      if (state.labels.some(l => l.id !== existing.id && l.projectId === existing.projectId && asciiLower(l.name) === asciiLower(name))) {
        throw new OpError(`Label "${name}" already exists`, 'duplicate_label')
      }
      const color = op.color !== undefined ? normalizeColor(op.color, existing.color) : existing.color
      const updated = { ...existing, name, color, version: existing.version + 1 }
      return finalize(state, { ...state, labels: state.labels.map(l => (l.id === existing.id ? updated : l)) }, { label: updated })
    }
    case 'delete_label': {
      const existing = state.labels.find(l => l.id === (op.labelId ?? op.id))
        ?? state.labels.find(l => asciiLower(l.name) === asciiLower(op.label ?? op.name))
      if (!existing) throw new OpError('Label not found', 'not_found', 404)
      const labels = state.labels.filter(l => l.id !== existing.id)
      const tasks = state.tasks.map(t => (t.labelIds.includes(existing.id)
        ? { ...t, labelIds: t.labelIds.filter(id => id !== existing.id), version: t.version + 1, updatedAt: now }
        : t))
      const routines = (state.routines ?? []).map(r => (r.labelIds.includes(existing.id)
        ? { ...r, labelIds: r.labelIds.filter(id => id !== existing.id), version: r.version + 1, updatedAt: now }
        : r))
      return finalize(state, { ...state, labels, routines, tasks }, { deletedLabelId: existing.id })
    }
    case 'create_task':
    case 'create': {
      const created = createSingleTask(state, op, ctx)
      return finalize(state, created.state, { task: created.task, identifier: created.identifier })
    }
    case 'add_subtask': {
      const parent = resolveTask(state, op.parentTaskId ?? op.parent ?? op.taskId)
      if (!parent) throw new OpError('Parent task not found', 'not_found', 404)
      const created = createSingleTask(state, { ...op, parentTaskId: parent.id, projectId: parent.projectId }, ctx)
      return finalize(state, created.state, { task: created.task, identifier: created.identifier })
    }
    case 'bulk_create': {
      const items = Array.isArray(op.items) ? op.items : []
      if (items.length === 0 || items.length > MAX_BULK_ITEMS) {
        throw new OpError(`items must contain 1-${MAX_BULK_ITEMS} tasks`)
      }
      let working = state
      const created = []
      for (const item of items) {
        const res = createSingleTask(working, {
          ...item,
          projectId: item.projectId ?? op.projectId ?? op.project,
          parentTaskId: item.parentTaskId ?? op.parentTaskId ?? op.parent,
          sessionId: item.sessionId ?? op.sessionId,
          sessionTitle: item.sessionTitle ?? (!item.sessionId || item.sessionId === op.sessionId ? op.sessionTitle : null),
          autoCreateLabels: item.autoCreateLabels ?? op.autoCreateLabels,
          setActiveSession: false,
        }, ctx)
        working = res.state
        created.push({ id: res.task.id, identifier: res.identifier, title: res.task.title })
      }
      return finalize(state, working, { created })
    }
    case 'update_task':
    case 'update':
    case 'move_task':
    case 'move': {
      const updated = updateSingleTask(state, op, ctx)
      return finalize(state, updated.state, {
        task: updated.task,
        identifier: updated.identifier,
        ...(updated.changes.length > 0 ? { changes: updated.changes } : {}),
        ...(updated.diffs.length > 0 ? { diffs: updated.diffs } : {}),
      })
    }
    case 'bulk_update': {
      const items = Array.isArray(op.items) ? op.items : []
      if (items.length === 0 || items.length > MAX_BULK_ITEMS) {
        throw new OpError(`items must contain 1-${MAX_BULK_ITEMS} updates`)
      }
      let working = state
      const updated = []
      const allDiffs = []
      for (const item of items) {
        const res = updateSingleTask(working, item, ctx)
        working = res.state
        updated.push({
          id: res.task.id,
          identifier: res.identifier,
          version: res.task.version,
          ...(res.changes.length > 0 ? { changes: res.changes } : {}),
        })
        if (res.diffs.length > 0 && allDiffs.length < 10) allDiffs.push(...res.diffs)
      }
      return finalize(state, working, {
        updated,
        ...(allDiffs.length > 0 ? { diffs: allDiffs } : {}),
      })
    }
    case 'delete_task':
    case 'delete': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      const toRemove = new Set([existing.id])
      if (op.cascade === true) {
        let added = true
        while (added) {
          added = false
          for (const t of state.tasks) {
            if (t.parentTaskId && toRemove.has(t.parentTaskId) && !toRemove.has(t.id)) {
              toRemove.add(t.id)
              added = true
            }
          }
        }
      }
      const tasks = state.tasks
        .filter(t => !toRemove.has(t.id))
        .map(t => {
          const reparent = t.parentTaskId === existing.id
          const prevDeps = Array.isArray(t.dependsOn) ? t.dependsOn : []
          const hasOrphanDep = prevDeps.some(depId => toRemove.has(depId))
          if (!reparent && !hasOrphanDep) return t
          return {
            ...t,
            ...(reparent ? { parentTaskId: existing.parentTaskId } : {}),
            ...(hasOrphanDep ? { dependsOn: prevDeps.filter(depId => !toRemove.has(depId)) } : {}),
            version: t.version + 1,
            updatedAt: now,
          }
        })
      const sessionLinks = { ...state.sessionLinks }
      for (const [sid, link] of Object.entries(sessionLinks)) {
        if (toRemove.has(link.activeTaskId)) delete sessionLinks[sid]
      }
      const routines = (state.routines ?? []).map(r => (r.lastTaskId && toRemove.has(r.lastTaskId)
        ? { ...r, lastTaskId: null, version: r.version + 1, updatedAt: now }
        : r))
      return finalize(state, { ...state, tasks, routines, sessionLinks }, { deletedTaskIds: [...toRemove] })
    }
    case 'create_routine': {
      const currentRoutines = Array.isArray(state.routines) ? state.routines : []
      if (currentRoutines.length >= MAX_ROUTINES) {
        throw new OpError(`At most ${MAX_ROUTINES} routines allowed`, 'max_routines')
      }
      const title = requireText(op.title, 'title', MAX_TITLE_LEN)
      const description = clampBytes(typeof op.description === 'string' ? op.description : '', MAX_DESC_BYTES)
      let projectId = null
      const rawProject = op.projectId !== undefined ? op.projectId : op.project
      if (rawProject !== undefined && rawProject !== null && rawProject !== '') {
        const resolvedProject = resolveProject(state, rawProject)
        if (!resolvedProject) throw new OpError(`Project "${rawProject}" not found`, 'not_found', 404)
        projectId = resolvedProject.id
      }
      const priority = op.priority === undefined ? 'none' : op.priority
      if (!PRIORITIES.includes(priority)) throw new OpError(`Invalid priority "${priority}"`)
      const { labelIds, state: labeledState } = resolveLabelIds(
        state,
        projectId,
        op.labelIds ?? op.labels ?? [],
        op.autoCreateLabels === true,
      )
      const cadenceDays = normalizeCadenceDays(op.cadenceDays, { strict: true })
      const useWorktree = op.useWorktree === true
      const modelSelection = normalizeRoutineModel(op.modelSelection, { strict: true })
      const pinned = op.pinned === true
      const routine = {
        id: makeId('rtn'),
        title,
        description,
        projectId,
        priority,
        labelIds,
        cadenceDays,
        useWorktree,
        modelSelection,
        pinned,
        position: 0,
        runCount: 0,
        lastRunAt: null,
        lastTaskId: null,
        version: 1,
        createdAt: now,
        updatedAt: now,
      }
      const targetPos = Number.isInteger(op.position) ? op.position : 0
      const routines = reindexRoutines([...(labeledState.routines ?? []), routine], routine.id, targetPos)
      const createdRoutine = routines.find(r => r.id === routine.id)
      return finalize(state, { ...labeledState, routines }, { routine: createdRoutine })
    }
    case 'update_routine': {
      const ref = op.routineId ?? op.id
      const existing = resolveRoutine(state, ref)
      if (!existing) throw new OpError(`Routine "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      let working = state
      const title = op.title !== undefined ? requireText(op.title, 'title', MAX_TITLE_LEN) : existing.title
      const description = op.description !== undefined
        ? clampBytes(op.description === null ? '' : String(op.description), MAX_DESC_BYTES)
        : existing.description
      let projectId = existing.projectId
      if (op.projectId !== undefined || op.project !== undefined) {
        const rawProject = op.projectId !== undefined ? op.projectId : op.project
        if (rawProject === null || rawProject === '') {
          projectId = null
        } else {
          const targetProject = resolveProject(working, rawProject)
          if (!targetProject) throw new OpError(`Project "${rawProject}" not found`, 'not_found', 404)
          projectId = targetProject.id
        }
      }
      const priority = op.priority !== undefined ? op.priority : existing.priority
      if (!PRIORITIES.includes(priority)) throw new OpError(`Invalid priority "${priority}"`)
      let labelIds = existing.labelIds
      if (projectId !== existing.projectId) {
        const allowed = new Set(labelsForProject(working, projectId).map(l => l.id))
        labelIds = labelIds.filter(id => allowed.has(id))
      }
      if (op.labelIds !== undefined || op.labels !== undefined) {
        const resolved = resolveLabelIds(working, projectId, op.labelIds ?? op.labels, op.autoCreateLabels === true)
        working = resolved.state
        labelIds = resolved.labelIds
      }
      const cadenceDays = op.cadenceDays !== undefined
        ? normalizeCadenceDays(op.cadenceDays, { strict: true })
        : existing.cadenceDays
      const useWorktree = op.useWorktree !== undefined ? op.useWorktree === true : existing.useWorktree
      const modelSelection = op.modelSelection !== undefined
        ? normalizeRoutineModel(op.modelSelection, { strict: true })
        : existing.modelSelection
      const pinned = op.pinned !== undefined ? op.pinned === true : existing.pinned
      const updated = {
        ...existing,
        title,
        description,
        projectId,
        priority,
        labelIds,
        cadenceDays,
        useWorktree,
        modelSelection,
        pinned,
        version: existing.version + 1,
        updatedAt: now,
      }
      let routines = (working.routines ?? []).map(r => (r.id === existing.id ? updated : r))
      if (Number.isInteger(op.position)) {
        routines = reindexRoutines(routines, existing.id, op.position)
      }
      const finalRoutine = routines.find(r => r.id === existing.id)
      const rChanges = []
      if (existing.title !== finalRoutine.title) rChanges.push({ field: 'title', before: existing.title, after: finalRoutine.title })
      if (existing.priority !== finalRoutine.priority) rChanges.push({ field: 'priority', before: existing.priority, after: finalRoutine.priority })
      if ((existing.cadenceDays ?? null) !== (finalRoutine.cadenceDays ?? null)) {
        rChanges.push({ field: 'cadenceDays', before: String(existing.cadenceDays ?? ''), after: String(finalRoutine.cadenceDays ?? '') })
      }
      const rDiffs = []
      if (existing.description !== finalRoutine.description) {
        rChanges.push({ field: 'description', before: `${(existing.description ?? '').length} chars`, after: `${(finalRoutine.description ?? '').length} chars` })
        rDiffs.push({ path: `Routine · ${finalRoutine.title}`, oldText: existing.description ?? '', newText: finalRoutine.description ?? '' })
      }
      return finalize(state, { ...working, routines }, {
        routine: finalRoutine,
        ...(rChanges.length > 0 ? { changes: rChanges } : {}),
        ...(rDiffs.length > 0 ? { diffs: rDiffs } : {}),
      })
    }
    case 'delete_routine': {
      const ref = op.routineId ?? op.id
      const existing = resolveRoutine(state, ref)
      if (!existing) throw new OpError(`Routine "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      const routines = (state.routines ?? []).filter(r => r.id !== existing.id)
      const tasks = state.tasks.map(t => (t.routineId === existing.id
        ? { ...t, routineId: null, version: t.version + 1, updatedAt: now }
        : t))
      return finalize(state, { ...state, routines, tasks }, { deletedRoutineId: existing.id })
    }
    case 'run_routine': {
      const ref = op.routineId ?? op.id
      const routine = resolveRoutine(state, ref)
      if (!routine) throw new OpError(`Routine "${ref}" not found`, 'not_found', 404)
      const autoStartPlan = resolveRoutineAutoStart(routine, op, ctx)
      let working = state
      let targetProjectId = null
      const explicitProjectRef = op.projectId ?? op.project
      if (explicitProjectRef !== undefined && explicitProjectRef !== null && explicitProjectRef !== '') {
        const resolvedProject = resolveProject(working, explicitProjectRef)
        if (!resolvedProject) throw new OpError(`Project "${explicitProjectRef}" not found`, 'not_found', 404)
        targetProjectId = resolvedProject.id
      } else if (routine.projectId && working.projects.some(p => p.id === routine.projectId)) {
        targetProjectId = routine.projectId
      } else if (op.cwd ?? ctx.cwd) {
        const resolvedByCwd = resolveProject(working, null, op.cwd ?? ctx.cwd)
        if (resolvedByCwd) {
          targetProjectId = resolvedByCwd.id
        } else {
          const ensured = ensureWorkspaceProject(working, op.cwd ?? ctx.cwd)
          working = ensured.state
          targetProjectId = ensured.project.id
        }
      } else {
        targetProjectId = working.projects[0].id
      }
      const title = op.title !== undefined && String(op.title).trim()
        ? String(op.title).trim()
        : routine.title
      const description = op.description !== undefined
        ? (op.description === null ? '' : String(op.description))
        : routine.description
      const priority = op.priority !== undefined ? op.priority : routine.priority
      const availableLabels = labelsForProject(working, targetProjectId)
      const rawLabels = op.labelIds ?? op.labels ?? routine.labelIds
      const scopedLabelIds = []
      for (const raw of Array.isArray(rawLabels) ? rawLabels : []) {
        if (typeof raw !== 'string' || !raw.trim()) continue
        const token = raw.trim()
        const hit = availableLabels.find(l => l.id === token)
          ?? availableLabels.find(l => asciiLower(l.name) === asciiLower(token))
        if (hit && !scopedLabelIds.includes(hit.id)) scopedLabelIds.push(hit.id)
      }
      const created = createSingleTask(working, {
        title,
        description,
        projectId: targetProjectId,
        statusId: op.statusId,
        stage: op.stage,
        priority,
        labelIds: scopedLabelIds,
        dueAt: op.dueAt ?? null,
        routineId: routine.id,
        sessionId: autoStartPlan ? undefined : op.sessionId,
        linkCurrentSession: autoStartPlan ? false : op.linkCurrentSession,
        setActiveSession: autoStartPlan ? false : op.setActiveSession,
      }, ctx)
      const updatedRoutine = {
        ...routine,
        runCount: routine.runCount + 1,
        lastRunAt: now,
        lastTaskId: created.task.id,
        updatedAt: now,
        version: routine.version + 1,
      }
      const routines = (created.state.routines ?? []).map(r => (r.id === routine.id ? updatedRoutine : r))
      const nextState = { ...created.state, routines }
      return finalize(state, nextState, {
        task: created.task,
        identifier: created.identifier,
        routine: updatedRoutine,
        ...(autoStartPlan ? { autoStart: autoStartPlan } : {}),
      })
    }
    case 'add_note': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      const body = clampBytes(requireText(op.body ?? op.text, 'body', MAX_NOTE_BYTES), MAX_NOTE_BYTES)
      const note = {
        id: makeId('nte'),
        author: op.author === 'agent' || ctx.author === 'agent' ? 'agent' : 'user',
        sessionId: isId(op.sessionId) ? op.sessionId : (isId(ctx.sessionId) ? ctx.sessionId : null),
        body,
        createdAt: now,
      }
      const notes = [...existing.notes, note].slice(-MAX_NOTES_PER_TASK)
      const updated = { ...existing, notes, version: existing.version + 1, updatedAt: now }
      const tasks = state.tasks.map(t => (t.id === existing.id ? updated : t))
      return finalize(state, { ...state, tasks }, { task: updated, note, identifier: taskIdentifier(state, updated) })
    }
    case 'update_note': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      if (!isId(op.noteId)) throw new OpError('noteId is required')
      const body = clampBytes(requireText(op.body ?? op.text, 'body', MAX_NOTE_BYTES), MAX_NOTE_BYTES)
      const hit = existing.notes.find(n => n.id === op.noteId)
      if (!hit) throw new OpError('Note not found', 'not_found', 404)
      const notes = existing.notes.map(n => (n.id === op.noteId ? { ...n, body } : n))
      const updated = { ...existing, notes, version: existing.version + 1, updatedAt: now }
      return finalize(state, { ...state, tasks: state.tasks.map(t => (t.id === existing.id ? updated : t)) }, { task: updated })
    }
    case 'delete_note': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      if (!isId(op.noteId)) throw new OpError('noteId is required')
      const notes = existing.notes.filter(n => n.id !== op.noteId)
      if (notes.length === existing.notes.length) return { state, result: { task: existing } }
      const updated = { ...existing, notes, version: existing.version + 1, updatedAt: now }
      return finalize(state, { ...state, tasks: state.tasks.map(t => (t.id === existing.id ? updated : t)) }, { task: updated })
    }
    case 'link_session': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      const sessionId = isId(op.sessionId) ? op.sessionId : (isId(ctx.sessionId) ? ctx.sessionId : null)
      if (!sessionId) throw new OpError('sessionId is required')
      const sessionIds = [sessionId, ...existing.sessionIds.filter(id => id !== sessionId)].slice(0, MAX_SESSIONS_PER_TASK)
      let primarySessionId = op.makePrimary === false && existing.primarySessionId ? existing.primarySessionId : sessionId
      if (!sessionIds.includes(primarySessionId)) primarySessionId = sessionIds[0] ?? null
      const existingSpecRev = Number.isInteger(existing.specRev) && existing.specRev >= 1 ? existing.specRev : 1
      const existingPubRev = Number.isInteger(existing.publishedSpecRev) && existing.publishedSpecRev >= 1
        ? Math.min(existingSpecRev, existing.publishedSpecRev)
        : 1
      const prevLink = state.sessionLinks?.[sessionId]
      const alreadyBoundToTask = prevLink?.activeTaskId === existing.id
      const hasOtherActive = activeBoundSessionIds(state, existing.id).some(sid => sid !== sessionId)
      const syncToLatest = op.setActive !== false && (op.syncSpec === true || (!alreadyBoundToTask && !hasOtherActive))
      const nextPublishedSpecRev = syncToLatest && !hasOtherActive ? existingSpecRev : existingPubRev
      const prevBound = Number.isInteger(prevLink?.boundSpecRev) && prevLink.boundSpecRev >= 1
        ? prevLink.boundSpecRev
        : existingPubRev
      const nextBoundSpecRev = alreadyBoundToTask && op.syncSpec !== true
        ? prevBound
        : (syncToLatest ? existingSpecRev : nextPublishedSpecRev)
      const nextWarnEmitted = alreadyBoundToTask && op.syncSpec !== true
        ? prevLink?.warnEmitted === true
        : false
      const updated = {
        ...existing,
        sessionIds,
        sessionTitles: sessionTitleSnapshots(sessionIds, existing.sessionTitles, sessionId, op.sessionTitle ?? (sessionId === ctx.sessionId ? ctx.sessionTitle : null)),
        primarySessionId,
        ...(nextPublishedSpecRev === existingSpecRev ? { publishedTitle: existing.title, publishedDescription: existing.description } : {}),
        specRev: existingSpecRev,
        publishedSpecRev: nextPublishedSpecRev,
        version: existing.version + 1,
        updatedAt: now,
      }
      const tasks = state.tasks.map(t => (t.id === existing.id ? updated : t))
      const sessionLinks = op.setActive === false
        ? state.sessionLinks
        : {
            ...state.sessionLinks,
            [sessionId]: {
              activeTaskId: existing.id,
              boundSpecRev: nextBoundSpecRev,
              warnEmitted: nextWarnEmitted,
              updatedAt: now,
            },
          }
      return finalize(state, { ...state, tasks, sessionLinks }, { task: updated, identifier: taskIdentifier(state, updated) })
    }
    case 'publish_spec': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      const specRev = Number.isInteger(existing.specRev) && existing.specRev >= 1 ? existing.specRev : 1
      const updated = {
        ...existing,
        specRev,
        publishedSpecRev: specRev,
        publishedTitle: existing.title,
        publishedDescription: existing.description,
        version: existing.version + 1,
        updatedAt: now,
      }
      const tasks = state.tasks.map(t => (t.id === existing.id ? updated : t))
      const sessionLinks = { ...state.sessionLinks }
      const staleSessionIds = []
      for (const [sid, link] of Object.entries(sessionLinks)) {
        if (link?.activeTaskId !== existing.id) continue
        const bound = Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1 ? link.boundSpecRev : 1
        if (bound < specRev) {
          sessionLinks[sid] = { ...link, boundSpecRev: bound, warnEmitted: false, updatedAt: now }
          staleSessionIds.push(sid)
        }
      }
      return finalize(state, { ...state, tasks, sessionLinks }, {
        task: updated,
        publishedSpecRev: specRev,
        staleSessionIds,
        identifier: taskIdentifier(state, updated),
      })
    }
    case 'ack_spec': {
      const sessionId = isId(op.sessionId) ? op.sessionId : (isId(ctx.sessionId) ? ctx.sessionId : null)
      if (!sessionId) throw new OpError('sessionId is required')
      const ref = op.taskId ?? op.id ?? op.task
      const existingLink = state.sessionLinks?.[sessionId] ?? null
      const task = ref ? resolveTask(state, ref) : (existingLink?.activeTaskId ? state.tasks.find(t => t.id === existingLink.activeTaskId) ?? null : null)
      if (!task) throw new OpError(`Task "${ref ?? ''}" not found`, 'not_found', 404)
      if (existingLink?.activeTaskId && existingLink.activeTaskId !== task.id) {
        throw new OpError('Session is bound to a different active task', 'invalid_op', 409)
      }
      const published = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 1 ? task.publishedSpecRev : 1
      const requested = Number.isInteger(op.specRev) && op.specRev >= 1 ? op.specRev : published
      const nextBound = Math.min(published, requested)
      const sessionLinks = {
        ...state.sessionLinks,
        [sessionId]: {
          activeTaskId: existingLink?.activeTaskId ?? task.id,
          boundSpecRev: nextBound,
          warnEmitted: false,
          updatedAt: now,
        },
      }
      return finalize(state, { ...state, sessionLinks }, {
        sessionId,
        taskId: task.id,
        identifier: taskIdentifier(state, task),
        boundSpecRev: nextBound,
        publishedSpecRev: published,
        stale: nextBound < published,
      })
    }
    case 'mark_stale_warned': {
      const sessionId = isId(op.sessionId) ? op.sessionId : (isId(ctx.sessionId) ? ctx.sessionId : null)
      if (!sessionId) throw new OpError('sessionId is required')
      const existingLink = state.sessionLinks?.[sessionId]
      if (!existingLink || existingLink.warnEmitted === true) {
        return { state, result: { sessionId, warnEmitted: Boolean(existingLink?.warnEmitted) } }
      }
      const sessionLinks = {
        ...state.sessionLinks,
        [sessionId]: { ...existingLink, warnEmitted: true },
      }
      return finalize(state, { ...state, sessionLinks }, { sessionId, warnEmitted: true })
    }
    case 'add_evidence': {
      const ref = op.taskId ?? op.task ?? op.id
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      const explicitEvId = isId(op.evidenceId)
        ? op.evidenceId
        : ((op.taskId || op.task) && isId(op.id) ? op.id : undefined)
      const defaultAuthor = ctx.author === 'agent' ? 'agent' : 'user'
      const evidence = normalizeEvidenceItem({
        ...(explicitEvId ? { id: explicitEvId } : {}),
        kind: op.evidenceKind ?? op.kind,
        summary: op.summary,
        uri: op.uri,
        attachments: op.attachments,
        author: op.author ?? defaultAuthor,
        verifiedAt: op.verifiedAt ?? now,
      }, now, { strict: true, defaultAuthor })
      const prevList = Array.isArray(existing.evidences) ? existing.evidences : []
      const existingIdx = prevList.findIndex(item => item.id === evidence.id)
      let nextEvidences
      if (existingIdx >= 0) {
        nextEvidences = prevList.map((item, idx) => (idx === existingIdx ? evidence : item))
      } else {
        if (prevList.length >= MAX_EVIDENCES_PER_TASK) {
          throw new OpError(`At most ${MAX_EVIDENCES_PER_TASK} evidences allowed per task`, 'max_evidences')
        }
        nextEvidences = [...prevList, evidence]
      }
      const updated = { ...existing, evidences: nextEvidences, version: existing.version + 1, updatedAt: now }
      const tasks = state.tasks.map(t => (t.id === existing.id ? updated : t))
      return finalize(state, { ...state, tasks }, { task: updated, evidence, identifier: taskIdentifier(state, updated) })
    }
    case 'delete_evidence': {
      const ref = op.taskId ?? op.task ?? op.id
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      if (!isId(op.evidenceId)) throw new OpError('evidenceId is required')
      const prevList = Array.isArray(existing.evidences) ? existing.evidences : []
      const nextEvidences = prevList.filter(item => item.id !== op.evidenceId)
      if (nextEvidences.length === prevList.length) {
        return { state, result: { task: existing, removed: false, identifier: taskIdentifier(state, existing) } }
      }
      const updated = { ...existing, evidences: nextEvidences, version: existing.version + 1, updatedAt: now }
      const tasks = state.tasks.map(t => (t.id === existing.id ? updated : t))
      return finalize(state, { ...state, tasks }, { task: updated, removed: true, identifier: taskIdentifier(state, updated) })
    }
    case 'link_resource': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      if (!LINK_KINDS.includes(op.kind)) {
        throw new OpError(`kind must be one of ${LINK_KINDS.join(', ')}`, 'invalid_link_kind')
      }
      const kind = op.kind
      const resourceRef = normalizeLinkRef(kind, op.ref)
      if (!resourceRef) throw new OpError('ref must be a non-empty string', 'invalid_link_ref')
      const project = state.projects.find(p => p.id === existing.projectId) ?? null
      const cwd = kind === 'github'
        ? null
        : normalizeCwd(op.cwd ?? (kind !== 'memorial' ? (ctx.cwd ?? project?.cwd) : null))
      const subtype = kind === 'memorial'
        ? (op.subtype === 'board' ? 'board' : 'doc')
        : (kind === 'github' ? inferGithubSubtype(resourceRef, op.subtype) : undefined)
      const prevLinks = Array.isArray(existing.links) ? existing.links : []
      const matchIdx = prevLinks.findIndex(item => item.kind === kind && item.ref === resourceRef)
      let nextLinks
      let link
      if (matchIdx >= 0) {
        const prev = prevLinks[matchIdx]
        const nextTitle = typeof op.title === 'string' && op.title.trim()
          ? op.title.trim().slice(0, MAX_LINK_TITLE_LEN)
          : prev.title
        const nextSubtype = kind === 'memorial'
          ? (op.subtype !== undefined ? (op.subtype === 'board' ? 'board' : 'doc') : (prev.subtype === 'board' ? 'board' : 'doc'))
          : (kind === 'github' ? inferGithubSubtype(resourceRef, op.subtype ?? prev.subtype) : undefined)
        const nextCwd = kind === 'github' ? null : (cwd ?? prev.cwd ?? null)
        link = {
          id: prev.id,
          kind,
          ref: resourceRef,
          title: nextTitle,
          ...(nextSubtype ? { subtype: nextSubtype } : {}),
          ...(nextCwd ? { cwd: nextCwd } : {}),
          addedAt: prev.addedAt,
        }
        nextLinks = prevLinks.map((item, idx) => (idx === matchIdx ? link : item))
      } else {
        if (prevLinks.length >= MAX_LINKS_PER_TASK) {
          throw new OpError(`At most ${MAX_LINKS_PER_TASK} linked resources allowed per task`, 'max_links')
        }
        link = {
          id: makeId('lnk'),
          kind,
          ref: resourceRef,
          title: deriveLinkTitle(resourceRef, op.title, kind),
          ...(subtype ? { subtype } : {}),
          ...(cwd ? { cwd } : {}),
          addedAt: now,
        }
        nextLinks = [...prevLinks, link]
      }
      const updated = { ...existing, links: nextLinks, version: existing.version + 1, updatedAt: now }
      const tasks = state.tasks.map(t => (t.id === existing.id ? updated : t))
      return finalize(state, { ...state, tasks }, { task: updated, link, identifier: taskIdentifier(state, updated) })
    }
    case 'unlink_resource': {
      const ref = op.taskId ?? op.id ?? op.task
      const existing = resolveTask(state, ref)
      if (!existing) throw new OpError(`Task "${ref}" not found`, 'not_found', 404)
      checkExpectedVersion(existing, op)
      const prevLinks = Array.isArray(existing.links) ? existing.links : []
      const linkId = isId(op.linkId) ? op.linkId : null
      const kind = LINK_KINDS.includes(op.kind) ? op.kind : null
      const resourceRef = kind ? normalizeLinkRef(kind, op.ref) : ''
      if (!linkId && (!kind || !resourceRef)) {
        throw new OpError('linkId or (kind and ref) is required', 'invalid_op')
      }
      const nextLinks = prevLinks.filter(item => {
        if (linkId && item.id === linkId) return false
        if (kind && resourceRef && item.kind === kind && item.ref === resourceRef) return false
        return true
      })
      if (nextLinks.length === prevLinks.length) {
        return { state, result: { task: existing, removed: false, identifier: taskIdentifier(state, existing) } }
      }
      const updated = { ...existing, links: nextLinks, version: existing.version + 1, updatedAt: now }
      const tasks = state.tasks.map(t => (t.id === existing.id ? updated : t))
      return finalize(state, { ...state, tasks }, { task: updated, removed: true, identifier: taskIdentifier(state, updated) })
    }
    case 'unlink_session': {
      const sessionId = isId(op.sessionId) ? op.sessionId : (isId(ctx.sessionId) ? ctx.sessionId : null)
      if (!sessionId) throw new OpError('sessionId is required')
      const targetRef = op.taskId ?? op.id ?? op.task
      let target = null
      if (targetRef !== undefined && targetRef !== null && targetRef !== '') {
        target = resolveTask(state, targetRef)
        if (!target) throw new OpError(`Task "${targetRef}" not found`, 'not_found', 404)
      }
      const tasks = state.tasks.map(t => {
        if (target && t.id !== target.id) return t
        if (!t.sessionIds.includes(sessionId)) return t
        const nextIds = t.sessionIds.filter(id => id !== sessionId)
        return {
          ...t,
          sessionIds: nextIds,
          sessionTitles: sessionTitleSnapshots(nextIds, t.sessionTitles),
          primarySessionId: t.primarySessionId === sessionId ? (nextIds[0] ?? null) : t.primarySessionId,
          version: t.version + 1,
          updatedAt: now,
        }
      })
      const sessionLinks = { ...state.sessionLinks }
      if (!target || sessionLinks[sessionId]?.activeTaskId === target.id) delete sessionLinks[sessionId]
      return finalize(state, { ...state, tasks, sessionLinks }, { sessionId })
    }
    case 'set_session_active_task': {
      const sessionId = isId(op.sessionId) ? op.sessionId : (isId(ctx.sessionId) ? ctx.sessionId : null)
      if (!sessionId) throw new OpError('sessionId is required')
      const prevActiveId = state.sessionLinks?.[sessionId]?.activeTaskId ?? null
      if (!op.taskId && !op.task) {
        const sessionLinks = { ...state.sessionLinks }
        delete sessionLinks[sessionId]
        return finalize(state, { ...state, sessionLinks }, { sessionId, activeTaskId: null })
      }
      let working = state
      const nextTarget = resolveTask(working, op.taskId ?? op.task)
      if (!nextTarget) throw new OpError(`Task "${op.taskId ?? op.task}" not found`, 'not_found', 404)
      if (op.keepPrevious !== true && prevActiveId && prevActiveId !== nextTarget.id) {
        const tasks = working.tasks.map(t => {
          if (t.id !== prevActiveId || !t.sessionIds.includes(sessionId)) return t
          const nextIds = t.sessionIds.filter(id => id !== sessionId)
          return {
            ...t,
            sessionIds: nextIds,
            sessionTitles: sessionTitleSnapshots(nextIds, t.sessionTitles),
            primarySessionId: t.primarySessionId === sessionId ? (nextIds[0] ?? null) : t.primarySessionId,
            version: t.version + 1,
            updatedAt: now,
          }
        })
        working = { ...working, tasks }
      }
      return applyOp(working, { action: 'link_session', taskId: nextTarget.id, sessionId, sessionTitle: op.sessionTitle, setActive: true }, ctx)
    }
    case 'update_settings': {
      let turnEndMove = resolveTurnEndMove(state.settings)
      if (op.turnEndMove !== undefined) {
        turnEndMove = normalizeTurnEndMove(op.turnEndMove, { strict: true })
      } else if (op.autoMoveToReviewOnTurnEnd !== undefined) {
        turnEndMove = op.autoMoveToReviewOnTurnEnd === true ? 'review' : 'off'
      }
      const nextSettings = {
        ...state.settings,
        turnEndMove,
        autoMoveToReviewOnTurnEnd: turnEndMove === 'review',
        ...(op.kickoffPromptTemplate !== undefined ? { kickoffPromptTemplate: normalizeKickoffTemplate(op.kickoffPromptTemplate, { strict: true }) } : {}),
        ...(op.generateModel !== undefined ? { generateModel: normalizeGenerateModel(op.generateModel, { strict: true }) } : {}),
        ...(op.generateSubtasks !== undefined ? { generateSubtasks: op.generateSubtasks === true } : {}),
        ...(op.snapshotPatchOnReview !== undefined ? { snapshotPatchOnReview: op.snapshotPatchOnReview === true } : {}),
      }
      return finalize(state, { ...state, settings: nextSettings }, { settings: nextSettings })
    }
    case 'commit_generated_draft': {
      const sessionId = isId(op.sessionId) ? op.sessionId : (isId(ctx.sessionId) ? ctx.sessionId : null)
      if (op.kind === 'create') {
        const items = Array.isArray(op.tasks) ? op.tasks : []
        if (items.length === 0 || items.length > 12) {
          throw new OpError('tasks must contain 1-12 items', 'invalid_draft_tasks')
        }
        let working = state
        const created = []
        let boundSession = false
        for (const item of items) {
          if (!isRecord(item)) throw new OpError('Each draft task must be an object', 'invalid_draft_tasks')
          const shouldBind = Boolean(sessionId && item.bindSession === true && !boundSession)
          if (shouldBind) boundSession = true
          const labelIds = Array.isArray(item.labelIds) ? item.labelIds : []
          const newLabels = Array.isArray(item.newLabels) ? item.newLabels : []
          const labels = [...labelIds, ...newLabels]
          const res = createSingleTask(working, {
            title: item.title,
            description: item.description ?? '',
            projectId: item.projectId,
            statusId: item.statusId,
            priority: item.priority ?? 'none',
            dueAt: item.dueAt ?? null,
            labels,
            autoCreateLabels: newLabels.length > 0,
            parentTaskId: item.parentTaskId ?? null,
            links: Array.isArray(item.links) ? item.links : [],
            sessionId: shouldBind ? sessionId : null,
            sessionTitle: op.sessionTitle,
            linkCurrentSession: shouldBind,
            setActiveSession: shouldBind,
            cwd: op.cwd ?? ctx.cwd,
          }, ctx)
          working = res.state
          let subtaskCount = 0
          const subtasks = Array.isArray(item.subtasks) ? item.subtasks.slice(0, 12) : []
          for (const sub of subtasks) {
            if (!isRecord(sub) || typeof sub.title !== 'string' || !sub.title.trim()) continue
            const subRes = createSingleTask(working, {
              title: sub.title,
              description: sub.description ?? '',
              priority: sub.priority ?? 'none',
              projectId: res.task.projectId,
              parentTaskId: res.task.id,
              setActiveSession: false,
            }, ctx)
            working = subRes.state
            subtaskCount += 1
          }
          created.push({
            id: res.task.id,
            identifier: res.identifier,
            title: res.task.title,
            subtaskCount,
          })
        }
        return finalize(state, working, { kind: 'create', created })
      }
      if (op.kind === 'update') {
        if (!isId(op.taskId)) throw new OpError('taskId is required', 'invalid_op')
        const patch = isRecord(op.patch) ? op.patch : {}
        const hasLabelIds = patch.labelIds !== undefined
        const hasNewLabels = Array.isArray(patch.newLabels) && patch.newLabels.length > 0
        const combinedLabels = hasLabelIds
          ? [
              ...(Array.isArray(patch.labelIds) ? patch.labelIds : []),
              ...(hasNewLabels ? patch.newLabels : []),
            ]
          : undefined
        const updateRes = updateSingleTask(state, {
          taskId: op.taskId,
          expectedVersion: op.expectedVersion,
          ...(sessionId ? { sessionId, syncOriginSession: true } : {}),
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.projectId !== undefined ? { projectId: patch.projectId } : {}),
          ...(patch.statusId !== undefined ? { statusId: patch.statusId } : {}),
          ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          ...(patch.dueAt !== undefined ? { dueAt: patch.dueAt } : {}),
          ...(hasLabelIds
            ? { labels: combinedLabels, autoCreateLabels: hasNewLabels }
            : (hasNewLabels ? { addLabels: patch.newLabels, autoCreateLabels: true } : {})),
        }, ctx)
        let working = updateRes.state
        const updatedTask = updateRes.task
        let addedLinks = 0
        const newLinks = Array.isArray(op.newLinks) ? op.newLinks.slice(0, 12) : []
        for (const link of newLinks) {
          if (!isRecord(link) || !LINK_KINDS.includes(link.kind)) continue
          const resourceRef = normalizeLinkRef(link.kind, link.ref)
          if (!resourceRef) continue
          const curTask = working.tasks.find(t => t.id === updatedTask.id)
          const curLinks = Array.isArray(curTask?.links) ? curTask.links : []
          if (curLinks.some(item => item.kind === link.kind && item.ref === resourceRef)) continue
          if (curLinks.length >= MAX_LINKS_PER_TASK) break
          const linkRes = applyOp(working, {
            action: 'link_resource',
            taskId: updatedTask.id,
            kind: link.kind,
            ref: resourceRef,
            subtype: link.subtype,
            title: link.title,
            cwd: link.cwd,
          }, ctx)
          working = linkRes.state
          addedLinks += 1
        }
        let addedSubtasks = 0
        const newSubtasks = Array.isArray(op.newSubtasks) ? op.newSubtasks.slice(0, 12) : []
        for (const sub of newSubtasks) {
          if (!isRecord(sub) || typeof sub.title !== 'string' || !sub.title.trim()) continue
          const subRes = createSingleTask(working, {
            title: sub.title,
            description: sub.description ?? '',
            priority: sub.priority ?? 'none',
            projectId: updatedTask.projectId,
            parentTaskId: updatedTask.id,
            setActiveSession: false,
          }, ctx)
          working = subRes.state
          addedSubtasks += 1
        }
        if (typeof op.note === 'string' && op.note.trim()) {
          const noteRes = applyOp(working, {
            action: 'add_note',
            taskId: updatedTask.id,
            body: op.note.trim(),
            author: 'user',
            sessionId: op.sessionId ?? ctx.sessionId,
          }, ctx)
          working = noteRes.state
        }
        const finalTask = working.tasks.find(t => t.id === updatedTask.id) ?? updatedTask
        return finalize(state, working, {
          kind: 'update',
          task: finalTask,
          identifier: taskIdentifier(working, finalTask),
          addedSubtasks,
          addedLinks,
        })
      }
      throw new OpError('commit_generated_draft kind must be "create" or "update"', 'invalid_draft_kind')
    }
    default:
      throw new OpError(`Unknown action "${op.action}"`)
  }
}

const LIVE_ATTENTION_REASONS = new Set(['approval', 'question'])

function isLiveAttention(rt) {
  return Boolean(rt && rt.state === 'needs_attention' && LIVE_ATTENTION_REASONS.has(rt.reason))
}

function runtimeStateRank(state) {
  if (state === 'needs_attention') return 3
  if (state === 'running') return 2
  if (state === 'ready') return 1
  return 0
}

export function selectTaskRuntime(task, runtimeMap) {
  const linked = Array.isArray(task?.sessionIds) ? task.sessionIds : []
  const primaryId = typeof task?.primarySessionId === 'string' && task.primarySessionId && linked.includes(task.primarySessionId)
    ? task.primarySessionId
    : null
  let best = null
  const consider = sid => {
    const rt = runtimeMap?.[sid]
    if (!rt) return
    if (!best || runtimeStateRank(rt.state) > runtimeStateRank(best.state)) {
      best = { ...rt, sessionId: sid }
    }
  }
  if (primaryId) {
    consider(primaryId)
    for (const sid of linked) {
      if (sid === primaryId) continue
      const rt = runtimeMap?.[sid]
      if (isLiveAttention(rt) || rt?.state === 'running') consider(sid)
    }
  } else {
    for (const sid of linked) consider(sid)
  }
  return best
}

export function queryTasks(state, filters = {}, runtimeMap = {}) {
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  const projectRef = filters.projectId ?? filters.project
  const project = projectRef ? resolveProject(state, projectRef) : null
  if (projectRef && !project) return []
  const stageRef = filters.statusId ?? filters.stage
  const stageFilter = stageRef ? resolveStage(state, project?.id ?? null, stageRef) : null
  if (stageRef && !stageFilter) return []
  const labelRef = filters.labelId ?? filters.label
  const labelFilter = labelRef
    ? state.labels.find(l => l.id === labelRef || asciiLower(l.name) === asciiLower(filters.label ?? filters.labelId))
    : null
  if (labelRef && !labelFilter) return []
  const query = typeof filters.query === 'string' ? filters.query.trim().toLowerCase() : ''
  const includeClosed = filters.includeClosed === true || Boolean(stageFilter && isClosedCategory(stageFilter.category)) || filters.category === 'completed' || filters.category === 'cancelled'

  const subtasksCount = new Map()
  for (const t of state.tasks) {
    if (!t.parentTaskId) continue
    const st = stageById.get(t.statusId)
    const entry = subtasksCount.get(t.parentTaskId) ?? { total: 0, done: 0 }
    entry.total += 1
    if (st?.category === 'completed') entry.done += 1
    subtasksCount.set(t.parentTaskId, entry)
  }

  const depIdx = buildDependencyIndexes(state)
  return state.tasks
    .filter(task => {
      const stage = stageById.get(task.statusId)
      if (!includeClosed && stage && isClosedCategory(stage.category)) return false
      if (project && task.projectId !== project.id) return false
      if (stageFilter && task.statusId !== stageFilter.id) return false
      if (filters.category && stage?.category !== filters.category) return false
      if (filters.priority && task.priority !== filters.priority) return false
      if (labelFilter && !task.labelIds.includes(labelFilter.id)) return false
      if (filters.sessionId && !task.sessionIds.includes(filters.sessionId)) return false
      if (filters.parentTaskId !== undefined && task.parentTaskId !== filters.parentTaskId) return false
      if (filters.runtime) {
        const effective = selectTaskRuntime(task, runtimeMap)
        if (effective?.state !== filters.runtime) return false
      }
      if (query) {
        const idText = taskIdentifier(state, task).toLowerCase()
        if (!idText.includes(query) && !task.title.toLowerCase().includes(query) && !task.description.toLowerCase().includes(query)) return false
      }
      return true
    })
    .toSorted((a, b) => (a.position - b.position) || (b.updatedAt - a.updatedAt))
    .map(task => {
      const stage = stageById.get(task.statusId)
      const counts = subtasksCount.get(task.id) ?? { total: 0, done: 0 }
      const depState = getTaskDependencyState(state, task, depIdx)
      return {
        ...task,
        identifier: taskIdentifier(state, task),
        stageName: stage?.name ?? '',
        stageCategory: stage?.category ?? 'unstarted',
        subtaskCount: counts.total,
        subtaskDoneCount: counts.done,
        unresolvedDependsOn: depState.unresolvedDependsOn,
        cancelledDependsOn: depState.cancelledDependsOn,
        dependents: depState.dependents,
        isBlockedByDeps: depState.isBlockedByDeps,
      }
    })
}

function escapeXmlAttr(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function escapeXmlText(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function sortedSubtasksOf(state, taskId) {
  return state.tasks
    .filter(t => t.parentTaskId === taskId)
    .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
}

export function needsActiveSync(state, task) {
  if (!state || !task) return false
  const stage = state.stages.find(s => s.id === task.statusId)
  if (!stage || !isClosedCategory(stage.category)) return true
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  return state.tasks.some(sub => sub.parentTaskId === task.id && !isClosedCategory(stageById.get(sub.statusId)?.category))
}

function formatStageRef(stage) {
  if (!stage) return ''
  return stage.name ? `${stage.id} (${stage.name})` : stage.id
}

function syncPolicyStages(state, task) {
  const projectStages = stagesForProject(state, task.projectId)
  const completedStage = projectStages.find(s => s.category === 'completed') ?? null
  const waitingStage = waitingStageForProject(state, task.projectId)
  const reviewStage = reviewStageForProject(state, task.projectId)
  return {
    waitingStage,
    completedStage,
    reviewStage,
    waitingStageId: waitingStage?.id ?? '',
    completedStageId: completedStage?.id ?? '',
    reviewStageId: reviewStage?.id ?? '',
  }
}

function buildStageTransitionRule({ waitingStage, reviewStage }) {
  const waitingRef = formatStageRef(waitingStage)
  const reviewRef = formatStageRef(reviewStage)
  if (waitingRef && reviewRef) {
    return `Stage rule: set stage to ${waitingRef} only when work is incomplete or blocked waiting for the user's answer, design choice, or approval to proceed. Set ${reviewRef} once the requested deliverable and checks are complete for user review, even if the reply asks routine post-delivery confirmations (diff review, git commit/push, service restart, optional browser check, or optional follow-ups).`
  }
  if (waitingRef) {
    return `Stage rule: set stage to ${waitingRef} only when work is incomplete or blocked waiting for the user's answer, design choice, or approval to proceed.`
  }
  if (reviewRef) {
    return `Stage rule: set ${reviewRef} once the requested deliverable and checks are complete for user review.`
  }
  return ''
}

export function formatTaskSnapshot(state, task, { heading, tasksDir } = {}) {
  const stage = state.stages.find(s => s.id === task.statusId)
  const project = state.projects.find(p => p.id === task.projectId)
  const labelNames = task.labelIds.map(id => state.labels.find(l => l.id === id)?.name).filter(Boolean)
  const subtasks = sortedSubtasksOf(state, task.id)
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  const ident = taskIdentifier(state, task)
  const taskPath = typeof tasksDir === 'string' && tasksDir ? join(tasksDir, `${ident}.md`) : null
  const lines = []
  const prefix = heading ? `${heading}: ` : ''
  const meta = [
    `stage=${stage?.name ?? task.statusId}(${stage?.category ?? 'unstarted'})`,
    task.priority !== 'none' ? `priority=${task.priority}` : null,
    project ? `project=${project.name}` : null,
    labelNames.length > 0 ? `labels=${labelNames.join(',')}` : null,
    task.dueAt ? `due=${task.dueAt}` : null,
    `version=${task.version}`,
    taskPath ? `path=${taskPath}` : null,
  ].filter(Boolean).join(' | ')
  lines.push(`${prefix}[${ident}] ${task.title} (${meta})`)
  if (task.description) {
    lines.push(`Description: ${clampBytes(task.description, 3000)}`)
  }
  const depState = getTaskDependencyState(state, task)
  if (depState.dependsOn.length > 0) {
    const depItems = depState.dependsOn.map(dep => {
      const mark = dep.stageCategory === 'completed' ? 'x' : (dep.stageCategory === 'cancelled' ? 'cancelled' : ' ')
      return `  - [${mark}] ${dep.identifier} ${dep.title} (stage=${dep.stageName || dep.statusId}(${dep.stageCategory}))`
    })
    lines.push(`Depends on (${depState.dependsOn.length - depState.unresolvedDependsOn.length}/${depState.dependsOn.length} completed):\n${depItems.join('\n')}`)
  }
  if (subtasks.length > 0) {
    const items = subtasks.slice(0, 16).map(sub => {
      const subStage = stageById.get(sub.statusId)
      const done = subStage?.category === 'completed'
      const subIdent = taskIdentifier(state, sub)
      const subPath = typeof tasksDir === 'string' && tasksDir ? join(tasksDir, `${subIdent}.md`) : null
      const subMeta = [
        `stage=${subStage?.name ?? sub.statusId}(${subStage?.category ?? 'unstarted'})`,
        `rev=${sub.version}`,
        subPath ? `path=${subPath}` : null,
      ].filter(Boolean).join(' | ')
      return `  - [${done ? 'x' : ' '}] ${subIdent} ${sub.title} (${subMeta})`
    })
    lines.push(`Subtasks (${subtasks.filter(s => stageById.get(s.statusId)?.category === 'completed').length}/${subtasks.length}):\n${items.join('\n')}`)
  }
  const links = Array.isArray(task.links) ? task.links : []
  if (links.length > 0) {
    const items = links.slice(0, 12).map(link => {
      const tag = link.kind === 'memorial'
        ? `memorial/${link.subtype ?? 'doc'}`
        : (link.kind === 'github' && link.subtype ? `github/${link.subtype}` : link.kind)
      const label = clampBytes(link.title, 100)
      const refText = clampBytes(link.ref, 180)
      const fsPath = link.kind === 'github' ? githubFsPathForUrl(link.ref, link.subtype) : null
      const refPart = fsPath ? `${refText} | ${fsPath}` : refText
      return `  - [${tag}] ${label} (${refPart})`
    })
    lines.push(`Linked resources (${links.length}):\n${items.join('\n')}`)
  }
  const evidences = Array.isArray(task.evidences) ? task.evidences : []
  if (evidences.length > 0) {
    const items = evidences.slice(0, 8).map(ev => {
      const attCount = Array.isArray(ev.attachments) ? ev.attachments.length : 0
      const attSuffix = attCount > 0 ? ` (${attCount} ${attCount === 1 ? 'attachment' : 'attachments'})` : ''
      const uriSuffix = ev.uri ? ` [${clampBytes(ev.uri, 120)}]` : ''
      return `  - [${ev.kind}] ${clampBytes(ev.summary, 180)}${uriSuffix}${attSuffix}`
    })
    lines.push(`Evidences (${evidences.length}):\n${items.join('\n')}`)
  }
  if (task.notes.length > 0) {
    const recent = task.notes.slice(-3).map(n => `  - (${n.author}) ${clampBytes(n.body, 300)}`)
    lines.push(`Recent notes:\n${recent.join('\n')}`)
  }
  return lines.join('\n')
}

export function formatTaskPointers(state, { activeTask, mentionedTasks, tasksDir, omitCadenceRule = false } = {}) {
  const rows = []
  const seen = new Set()
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  const formatLine = (tag, task, extraAttrs = []) => {
    const ident = taskIdentifier(state, task)
    const filePath = typeof tasksDir === 'string' && tasksDir ? join(tasksDir, `${ident}.md`) : `${ident}.md`
    const attrs = [
      ...extraAttrs,
      `uid="${escapeXmlAttr(task.id)}"`,
      `id="${escapeXmlAttr(ident)}"`,
      `stage="${escapeXmlAttr(task.statusId)}"`,
      `priority="${escapeXmlAttr(task.priority)}"`,
      `rev="${escapeXmlAttr(task.version)}"`,
      `path="${escapeXmlAttr(filePath)}"`,
    ].join(' ')
    return `  <${tag} ${attrs}>${escapeXmlText(task.title)}</${tag}>`
  }
  if (activeTask) {
    seen.add(activeTask.id)
    const activeIdent = taskIdentifier(state, activeTask)
    rows.push(formatLine('active-task', activeTask))
    const subtasks = sortedSubtasksOf(state, activeTask.id).slice(0, 24)
    for (const sub of subtasks) {
      seen.add(sub.id)
      const done = stageById.get(sub.statusId)?.category === 'completed'
      rows.push(formatLine('subtask', sub, [
        `parent="${escapeXmlAttr(activeIdent)}"`,
        `done="${done ? 'true' : 'false'}"`,
      ]))
    }
    if (needsActiveSync(state, activeTask)) {
      const stages = syncPolicyStages(state, activeTask)
      const { waitingStageId, completedStageId, reviewStageId, completedStage } = stages
      const policyAttrs = [
        `task="${escapeXmlAttr(activeIdent)}"`,
        waitingStageId ? `waiting-stage="${escapeXmlAttr(waitingStageId)}"` : null,
        reviewStageId ? `review-stage="${escapeXmlAttr(reviewStageId)}"` : null,
        completedStageId ? `completed-stage="${escapeXmlAttr(completedStageId)}"` : null,
      ].filter(Boolean).join(' ')
      const completedRef = formatStageRef(completedStage)
      const subDirective = subtasks.length > 0
        ? ` and mark each completed subtask done${completedRef ? ` (set stage to ${completedRef})` : ''}`
        : ''
      const stageRule = buildStageTransitionRule(stages)
      const cadenceRule = omitCadenceRule
        ? ''
        : ' Prefer piggybacking board updates with your last substantive tool call; if a stage change is still pending before your final reply, update the card before replying rather than leaving it stale. Never spend an extra turn solely to inspect *.error.json.'
      const policyText = `This session is bound to ${activeIdent}. Keep ${activeIdent} (stage, notes/evidences)${subDirective} in sync via task files or board_write as milestones complete and before ending your turn.${stageRule ? ` ${stageRule}` : ''}${cadenceRule}`
      rows.push(`  <sync-policy ${policyAttrs}>${escapeXmlText(policyText)}</sync-policy>`)
    }
  }
  for (const task of (mentionedTasks ?? []).slice(0, MAX_CONTEXT_REFS)) {
    if (!task || seen.has(task.id)) continue
    seen.add(task.id)
    rows.push(formatLine('mentioned-task', task))
  }
  if (rows.length === 0) return null
  return `<dsh-task-pointers rev="${escapeXmlAttr(state.rev)}">\n${rows.join('\n')}\n</dsh-task-pointers>`
}

export function formatMidTurnBindSyncNotice(state, task, { tasksDir = null, mode = 'bound' } = {}) {
  if (!state || !task) return ''
  const ident = taskIdentifier(state, task)
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  const openSubs = sortedSubtasksOf(state, task.id).filter(sub => !isClosedCategory(stageById.get(sub.statusId)?.category))
  const subHint = openSubs.length > 0
    ? ` and mark any completed subtasks done (${openSubs.length} open subtask${openSubs.length === 1 ? '' : 's'} listed below)`
    : ''
  const stages = syncPolicyStages(state, task)
  const waitingRef = formatStageRef(stages.waitingStage)
  const reviewRef = formatStageRef(stages.reviewStage)
  const stageHint = waitingRef && reviewRef
    ? ` Set stage to ${waitingRef} only if work is incomplete or blocked on the user's answer, decision, or approval to proceed; set ${reviewRef} if the requested deliverable and checks are complete for user review, even when the reply asks routine post-delivery confirmations (diff review, git commit/push, restart, or optional follow-ups).`
    : (waitingRef ? ` Set stage to ${waitingRef} only if work is incomplete or blocked on the user's answer, decision, or approval to proceed.` : '')
  const lead = mode === 'subtasks'
    ? `Subtasks for bound task [${ident}] were updated while your previous turn was running. Review your previous reply and completed work, update [${ident}] (stage, notes/evidences if appropriate)${subHint}, then reply in one brief sentence without redoing the task.${stageHint}`
    : `Task [${ident}] was bound to this session while your previous turn was running. Review your previous reply and completed work, update [${ident}] (stage, notes/evidences if appropriate)${subHint}, then reply in one brief sentence without redoing the task.${stageHint}`
  const pointers = formatTaskPointers(state, { activeTask: task, mentionedTasks: [], tasksDir, omitCadenceRule: true })
  return pointers ? `${lead}\n\n${pointers}` : lead
}

export function formatPreStepContext(state, { activeTask, mentionedTasks, tasksDir, compact = false } = {}) {
  const dedupedMentions = []
  const seen = new Set()
  if (activeTask) seen.add(activeTask.id)
  for (const task of (mentionedTasks ?? []).slice(0, MAX_CONTEXT_REFS)) {
    if (!task || seen.has(task.id)) continue
    seen.add(task.id)
    dedupedMentions.push(task)
  }
  if (!activeTask && dedupedMentions.length === 0) return null
  if (compact && tasksDir) {
    return formatTaskPointers(state, { activeTask, mentionedTasks: dedupedMentions, tasksDir })
  }
  const sections = []
  let bytes = 0
  const activeSync = Boolean(activeTask && needsActiveSync(state, activeTask))
  const activeIdent = activeTask ? taskIdentifier(state, activeTask) : ''
  const header = activeSync
    ? (tasksDir
        ? `DSH Task Board context for this session (bound to ${activeIdent}; update task stage, notes/evidences, and mark completed subtasks done via task files under ${tasksDir} or board_write):`
        : `DSH Task Board context for this session (bound to ${activeIdent}; update task stage, notes/evidences, and mark completed subtasks done via board_read / board_write):`)
    : (tasksDir
        ? `Read-only DSH Task Board context for this session (edit task files under ${tasksDir} or use board_read / board_write):`
        : 'Read-only DSH Task Board context for this session (use board_read / board_write to inspect or update):')
  bytes += Buffer.byteLength(header, 'utf8')
  if (activeTask) {
    const block = formatTaskSnapshot(state, activeTask, { heading: 'Bound task', tasksDir })
    const b = Buffer.byteLength(`\n\n${block}`, 'utf8')
    if (bytes + b <= MAX_CONTEXT_BYTES) {
      sections.push(block)
      bytes += b
    }
  }
  for (const task of dedupedMentions) {
    const block = formatTaskSnapshot(state, task, { heading: 'Referenced task', tasksDir })
    const b = Buffer.byteLength(`\n\n${block}`, 'utf8')
    if (bytes + b > MAX_CONTEXT_BYTES && sections.length > 0) break
    sections.push(block)
    bytes += b
  }
  if (sections.length === 0) {
    return tasksDir ? formatTaskPointers(state, { activeTask, mentionedTasks: dedupedMentions, tasksDir }) : null
  }
  const bodyText = sections.join('\n\n')
  const baseInlineText = `${header}\n\n${bodyText}`
  if (tasksDir && Buffer.byteLength(baseInlineText, 'utf8') > INLINE_CONTEXT_THRESHOLD_BYTES) {
    return formatTaskPointers(state, { activeTask, mentionedTasks: dedupedMentions, tasksDir })
  }
  const activeStageRule = activeSync ? buildStageTransitionRule(syncPolicyStages(state, activeTask)) : ''
  return activeStageRule ? `${header}\n${activeStageRule}\n\n${bodyText}` : baseInlineText
}

export function taskContextFingerprint(state, task) {
  if (!task) return ''
  const stage = state.stages.find(s => s.id === task.statusId)
  const project = state.projects.find(p => p.id === task.projectId)
  const labels = task.labelIds.map(id => {
    const l = state.labels.find(item => item.id === id)
    return l ? `${l.id}:${l.version}` : id
  }).join(',')
  const subs = state.tasks
    .filter(t => t.parentTaskId === task.id)
    .toSorted((a, b) => a.id.localeCompare(b.id))
    .map(s => `${s.id}:${s.statusId}:${s.version}`)
    .join(',')
  const deps = (Array.isArray(task.dependsOn) ? task.dependsOn : [])
    .map(depId => {
      const d = state.tasks.find(t => t.id === depId)
      if (!d) return depId
      const dStage = state.stages.find(s => s.id === d.statusId)
      return `${d.id}:${dStage?.category ?? ''}`
    })
    .join(',')
  return `${task.id}@${task.version}|${stage?.id ?? ''}:${stage?.version ?? 0}|${project?.id ?? ''}:${project?.version ?? 0}|${labels}|${subs}|${deps}`
}

function replaceKickoffVars(text, values) {
  return text.replace(/\{\{([a-z_]+)\}\}/g, (full, key) => (Object.hasOwn(values, key) ? values[key] : full))
}

export function renderKickoffTemplate(template, values) {
  const renderSegment = input => {
    let out = ''
    let cursor = 0
    const sectionRe = /\{\{#([a-z_]+)\}\}/g
    while (cursor < input.length) {
      sectionRe.lastIndex = cursor
      const match = sectionRe.exec(input)
      if (!match) {
        out += replaceKickoffVars(input.slice(cursor), values)
        break
      }
      const key = match[1]
      if (!Object.hasOwn(values, key)) {
        out += replaceKickoffVars(input.slice(cursor, match.index + match[0].length), values)
        cursor = match.index + match[0].length
        continue
      }
      const closeTag = `{{/${key}}}`
      const closeIdx = input.indexOf(closeTag, match.index + match[0].length)
      if (closeIdx < 0) {
        out += replaceKickoffVars(input.slice(cursor, match.index + match[0].length), values)
        cursor = match.index + match[0].length
        continue
      }
      out += replaceKickoffVars(input.slice(cursor, match.index), values)
      const inner = input.slice(match.index + match[0].length, closeIdx)
      if (values[key]) out += renderSegment(inner)
      cursor = closeIdx + closeTag.length
    }
    return out
  }
  return renderSegment(String(template ?? '')).replace(/\n{3,}/g, '\n\n').trim()
}

export function buildKickoffPrompt(state, task, { lang = 'en', template } = {}) {
  const effectiveLang = lang === 'zh' ? 'zh' : 'en'
  const ident = taskIdentifier(state, task)
  const project = state.projects.find(p => p.id === task.projectId) ?? null
  const stage = state.stages.find(s => s.id === task.statusId) ?? null
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  const subtasks = state.tasks.filter(t => t.parentTaskId === task.id)
  const links = Array.isArray(task.links) ? task.links : []
  const notes = Array.isArray(task.notes) ? task.notes : []
  const labelNames = (Array.isArray(task.labelIds) ? task.labelIds : [])
    .map(id => state.labels.find(l => l.id === id)?.name)
    .filter(Boolean)
  const values = {
    id: ident,
    title: typeof task.title === 'string' ? task.title : '',
    description: typeof task.description === 'string' ? task.description.trim() : '',
    subtasks: subtasks.map(s => `- [${stageById.get(s.statusId)?.category === 'completed' ? 'x' : ' '}] ${taskIdentifier(state, s)} ${s.title}`).join('\n'),
    links: links.slice(0, 12).map(l => {
      const tag = l.kind === 'memorial'
        ? `memorial/${l.subtype ?? 'doc'}`
        : (l.kind === 'github' && l.subtype ? `github/${l.subtype}` : l.kind)
      const fsPath = l.kind === 'github' ? githubFsPathForUrl(l.ref, l.subtype) : null
      const refPart = fsPath ? `${l.ref} | ${fsPath}` : l.ref
      return `- [${tag}] ${l.title} (${refPart})`
    }).join('\n'),
    notes: notes.slice(-5).map(n => `- (${n.author}) ${clampBytes(n.body, 300)}`).join('\n'),
    project: project?.name ?? '',
    project_key: project?.key ?? 'TASK',
    stage: stage?.name ?? '',
    priority: PRIORITY_LABELS[effectiveLang][task.priority] ?? '',
    labels: labelNames.join(', '),
    due: task.dueAt ?? '',
    path: `~/.dsh/fs/board/tasks/${ident}.md`,
  }
  const rawTemplate = template !== undefined
    ? normalizeKickoffTemplate(template)
    : normalizeKickoffTemplate(state.settings?.kickoffPromptTemplate)
  const activeTemplate = rawTemplate || defaultKickoffTemplate(effectiveLang)
  return renderKickoffTemplate(activeTemplate, values)
}

export function computeDueRoutines(state, now = Date.now()) {
  if (!state || !Array.isArray(state.routines)) return []
  const nowMs = typeof now === 'number' && Number.isFinite(now) ? now : Date.now()
  const due = []
  for (const routine of state.routines) {
    const cadenceDays = typeof routine?.cadenceDays === 'number' && Number.isFinite(routine.cadenceDays)
      ? routine.cadenceDays
      : 0
    if (cadenceDays <= 0) continue
    const last = typeof routine.lastRunAt === 'number' && Number.isFinite(routine.lastRunAt) && routine.lastRunAt > 0
      ? routine.lastRunAt
      : 0
    const intervalMs = cadenceDays * ROUTINE_CADENCE_DAY_MS
    const overdueMs = last > 0 ? (nowMs - last - intervalMs) : intervalMs
    if (overdueMs < 0) continue
    let cycle = 0
    let nextRunAt = null
    let dueWindow = ''
    if (last > 0) {
      cycle = Math.max(1, Math.floor((nowMs - last) / intervalMs))
      nextRunAt = last + intervalMs
      dueWindow = `run:${last}:${cadenceDays}d:${cycle}`
    } else {
      const createdAnchor = typeof routine.createdAt === 'number' && Number.isFinite(routine.createdAt) && routine.createdAt > 0
        ? routine.createdAt
        : 0
      cycle = createdAnchor > 0 && nowMs >= createdAnchor
        ? Math.floor((nowMs - createdAnchor) / intervalMs)
        : 0
      nextRunAt = createdAnchor > 0 ? createdAnchor : null
      dueWindow = `never:${createdAnchor}:${cadenceDays}d:${cycle}`
    }
    const dueKey = `${routine.id}:${dueWindow}`
    due.push({
      routineId: routine.id,
      title: routine.title,
      projectId: routine.projectId ?? null,
      cadenceDays,
      schedule: `every ${cadenceDays}d`,
      lastRunAt: last || null,
      nextRunAt,
      overdueMs,
      dueWindow,
      dueKey,
      useWorktree: routine.useWorktree === true,
      modelSelection: routine.modelSelection ?? null,
    })
  }
  return due
}

export function normalizeBaseRef(rawBase) {
  if (rawBase === undefined || rawBase === null) return null
  if (typeof rawBase !== 'string') {
    throw new OpError('baseRef must be a string', 'invalid_base_ref', 400)
  }
  const trimmed = rawBase.trim()
  if (!trimmed) return null
  if (
    trimmed.startsWith('-')
    || trimmed.startsWith('/')
    || trimmed.startsWith('.')
    || trimmed.startsWith('^')
    || trimmed.startsWith('~')
    || trimmed.endsWith('/')
    || trimmed.endsWith('.')
    || trimmed.endsWith('.lock')
    || trimmed.includes('..')
    || trimmed.includes('//')
    || trimmed.includes('/.')
    || trimmed.includes('.lock/')
    || !SAFE_GIT_REF_RE.test(trimmed)
  ) {
    throw new OpError(`Invalid git baseRef "${trimmed}"`, 'invalid_base_ref', 400)
  }
  return trimmed
}

export function resolveRoutineAutoStart(routine, op = {}, ctx = {}) {
  if (op.autoStart !== undefined && typeof op.autoStart !== 'boolean') {
    throw new OpError('autoStart must be a boolean')
  }
  if (op.autoStart !== true) return null
  if (op.useWorktree !== undefined && typeof op.useWorktree !== 'boolean') {
    throw new OpError('useWorktree must be a boolean')
  }
  const mode = op.mode ?? 'brief'
  if (mode !== 'brief' && mode !== 'blank') {
    throw new OpError('mode must be "brief" or "blank"')
  }
  if (op.branchName !== undefined && op.branchName !== null && typeof op.branchName !== 'string') {
    throw new OpError('branchName must be a string')
  }
  const baseRef = normalizeBaseRef(op.baseRef)
  if (op.roleId !== undefined && op.roleId !== null && typeof op.roleId !== 'string') {
    throw new OpError('roleId must be a string')
  }
  if (op.prompt !== undefined && op.prompt !== null && typeof op.prompt !== 'string') {
    throw new OpError('prompt must be a string')
  }
  if (op.lang !== undefined && op.lang !== null && op.lang !== 'en' && op.lang !== 'zh') {
    throw new OpError('lang must be "en" or "zh"')
  }
  if (op.includeImages !== undefined && typeof op.includeImages !== 'boolean') {
    throw new OpError('includeImages must be a boolean')
  }
  const useWorktree = op.useWorktree !== undefined ? op.useWorktree : routine?.useWorktree === true
  const modelSelection = op.modelSelection !== undefined
    ? normalizeRoutineModel(op.modelSelection, { strict: true })
    : (routine?.modelSelection ?? null)
  const branchName = typeof op.branchName === 'string' && op.branchName.trim() ? op.branchName.trim() : null
  const roleId = typeof op.roleId === 'string' && op.roleId.trim() ? op.roleId.trim() : null
  const prompt = typeof op.prompt === 'string' && op.prompt.trim() ? op.prompt.trim() : null
  const cwd = typeof op.cwd === 'string' && op.cwd.trim()
    ? normalizeCwd(op.cwd)
    : (typeof ctx.cwd === 'string' && ctx.cwd.trim() ? normalizeCwd(ctx.cwd) : null)
  const sourceSessionId = typeof op.sourceSessionId === 'string' && op.sourceSessionId.trim()
    ? op.sourceSessionId.trim()
    : (typeof op.sessionId === 'string' && op.sessionId.trim()
        ? op.sessionId.trim()
        : (typeof ctx.sessionId === 'string' && ctx.sessionId.trim() ? ctx.sessionId.trim() : null))
  return {
    mode,
    useWorktree,
    modelSelection,
    ...(branchName ? { branchName } : {}),
    ...(baseRef ? { baseRef } : {}),
    ...(roleId ? { roleId } : {}),
    ...(prompt ? { prompt } : {}),
    ...(op.lang ? { lang: op.lang } : {}),
    ...(op.includeImages !== undefined ? { includeImages: op.includeImages } : {}),
    ...(cwd ? { cwd } : {}),
    ...(sourceSessionId ? { sourceSessionId } : {}),
    ...(typeof op.dispatchedBy === 'string' && op.dispatchedBy.trim() ? { dispatchedBy: op.dispatchedBy.trim() } : {}),
    ...(typeof op.deskId === 'string' && op.deskId.trim() ? { deskId: op.deskId.trim() } : {}),
    ...(Number.isInteger(op.dispatchDepth) && op.dispatchDepth >= 0 ? { dispatchDepth: op.dispatchDepth } : {}),
    ...(op.watch === 'notify' || op.watch === 'inbox' ? { watch: op.watch } : {}),
  }
}
