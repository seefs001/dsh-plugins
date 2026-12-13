import { basename } from 'node:path'
import {
  applyBoardPatch,
  createEmptyBoard,
  normalizeBoard,
  resolveBoardFilePath,
  seedBoardFromMemorial,
} from './board.js'

export const MEMORIAL_KINDS = ['doc', 'board']
export const REVIEW_STATUSES = ['needs-decision', 'unread', 'done']
export const EVIDENCE_STATUSES = ['verified', 'observed', 'reported', 'unverified', 'inconclusive', 'stale']
export const SECTION_TYPES = ['markdown', 'comparison', 'evidence-list', 'decision']
export const ANNOTATION_INTENTS = ['fix', 'spec', 'evidence', 'question']
export const ANNOTATION_STATES = ['draft', 'sent', 'resolved']
export const SHAPE_KINDS = ['freehand', 'rect', 'ellipse', 'arrow', 'pin']
export const SHAPE_COLORS = ['vermilion', 'amber', 'blue']
export const IMAGE_QUADRANTS = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right',
]
export const ATTACHMENT_KINDS = ['file', 'image', 'plan', 'canvas', 'diff']
export const DISPATCH_MODES = ['revise', 'ask-only']

export const MAX_MEMORIALS = 160
export const MAX_REVISIONS = 6
export const MAX_SECTIONS = 16
export const MAX_EVIDENCE = 40
export const MAX_ATTACHMENTS = 24
export const MAX_ANNOTATIONS = 80
export const MAX_TITLE_CHARS = 180
export const MAX_SUMMARY_CHARS = 1600
export const MAX_BODY_BYTES = 64 * 1024
export const MAX_SECTION_BYTES = 24 * 1024
export const MAX_NOTE_CHARS = 2000
export const MAX_QUOTE_CHARS = 1200
export const MAX_PATH_CHARS = 512
export const MAX_FEEDBACK_BYTES = 24 * 1024
export const INLINE_FEEDBACK_THRESHOLD_BYTES = 1024
export const MAX_CUSTOM_PROMPT_CHARS = 12_000
export const MAX_SHAPE_POINTS = 120

export const DEFAULT_SETTINGS = {
  provider: '',
  model: '',
  reasoningEffort: '',
  customPrompt: '',
  autoAdvanceOnReview: false,
}

export function createInitialState() {
  return {
    version: 1,
    rev: 0,
    settings: { ...DEFAULT_SETTINGS },
    memorials: [],
  }
}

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
const round3 = n => Math.round(n * 1000) / 1000
const clampNum = (v, min, max, fallback = 0) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return fallback
  return round3(Math.min(max, Math.max(min, n)))
}

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function normalizeNewlines(value) {
  return value.includes('\r') ? value.replace(/\r\n?/g, '\n') : value
}

function readDocumentBody(value) {
  if (typeof value !== 'string' || !value.trim()) throw new OpError('Document body cannot be empty')
  const body = normalizeNewlines(value)
  if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
    throw new OpError('Document body exceeds 64 KiB', 'body_too_large', 413)
  }
  return body
}

function clampText(value, maxChars) {
  if (typeof value !== 'string') return ''
  const cleaned = normalizeNewlines(value).trim()
  return cleaned.length <= maxChars ? cleaned : cleaned.slice(0, maxChars)
}

function clampBytes(value, maxBytes) {
  if (typeof value !== 'string') return ''
  const normalized = normalizeNewlines(value)
  if (Buffer.byteLength(normalized, 'utf8') <= maxBytes) return normalized
  const buf = Buffer.allocUnsafe(maxBytes)
  const written = buf.write(normalized, 0, maxBytes, 'utf8')
  return normalized.slice(0, buf.toString('utf8', 0, written).length)
}

function clampId(value, fallbackPrefix, maxLen = 120) {
  const s = clampText(value, maxLen)
  return s || makeId(fallbackPrefix)
}

export function validSessionId(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 200
}

function extractFirstLineSummary(markdown) {
  const clean = normalizeNewlines(String(markdown ?? '')).trim()
  if (!clean) return ''
  let inFence = false
  for (const rawLine of clean.split('\n')) {
    const line = rawLine.trim()
    if (line.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence || !line || line.startsWith('#') || line.startsWith('---') || line.startsWith('|')) continue
    const plain = line.replace(/^>\s*/, '').replace(/^[-*+]\s+/, '').replace(/\*\*/g, '').replace(/`/g, '').trim()
    if (plain.length >= 6) return clampText(plain, 260)
  }
  return clampText(clean.replace(/[#*`>]/g, ''), 260)
}

function extractHeadingTitle(markdown) {
  const lines = normalizeNewlines(String(markdown ?? '')).split('\n')
  for (const rawLine of lines) {
    const match = /^#{1,2}\s+(.+)$/.exec(rawLine.trim())
    if (match) return clampText(match[1].replace(/\*\*/g, ''), MAX_TITLE_CHARS)
  }
  return ''
}

function normalizeHeadingText(text) {
  return String(text ?? '')
    .replace(/[`*_~#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function stripLeadingH1(markdown, title = '') {
  const src = normalizeNewlines(String(markdown ?? '')).trim()
  const match = /^#\s+([^\n]+?)\s*(?:\n+|$)/.exec(src)
  if (!match) return src
  const rest = src.slice(match[0].length).trim()
  if (!rest) return src
  const h1Norm = normalizeHeadingText(match[1])
  const titleNorm = normalizeHeadingText(title)
  if (!titleNorm || h1Norm === titleNorm || titleNorm.includes(h1Norm) || h1Norm.includes(titleNorm)) {
    return rest
  }
  return `## ${match[1].trim()}\n\n${rest}`
}

export function composeMarkdownFromStructured(rev) {
  if (!rev) return ''
  const parts = []
  const s = rev.summary ?? {}
  if (s.conclusion) parts.push(`> **结论**  \n> ${s.conclusion}`)
  const metaLines = []
  if (s.impact) metaLines.push(`- **影响与边界**：${s.impact}`)
  if (s.unverified) metaLines.push(`- **尚未验证**：${s.unverified}`)
  if (s.decisionPrompt) metaLines.push(`- **待拍板**：${s.decisionPrompt}`)
  if (metaLines.length > 0) parts.push(metaLines.join('\n'))

  const evById = new Map((rev.evidence ?? []).map(e => [e.id, e]))
  let renderedEvidence = false
  for (const sec of rev.sections ?? []) {
    if (sec.type === 'markdown' && sec.body) {
      parts.push(`## ${sec.title}\n\n${sec.body}`)
    } else if (sec.type === 'comparison' && sec.candidates?.length) {
      const dims = sec.dimensions ?? []
      const header = ['维度', ...sec.candidates.map(c => c.title)]
      const sep = header.map(() => '---')
      const rows = dims.length > 0
        ? dims.map((d, di) => [d, ...sec.candidates.map(c => c.cells?.[di] ?? '-')])
        : [['摘要', ...sec.candidates.map(c => c.summary || '-')]]
      const mdTable = [
        `| ${header.join(' | ')} |`,
        `| ${sep.join(' | ')} |`,
        ...rows.map(r => `| ${r.map(v => String(v).replace(/\|/g, '\\|')).join(' | ')} |`),
      ].join('\n')
      parts.push(`## ${sec.title}\n\n${mdTable}`)
    } else if (sec.type === 'evidence-list') {
      renderedEvidence = true
      const list = sec.evidenceIds?.length
        ? sec.evidenceIds.map(id => evById.get(id)).filter(Boolean)
        : (rev.evidence ?? [])
      if (list.length > 0) {
        const lines = list.map(ev => `- \`${ev.status}\` ${ev.claim}${ev.detail ? `（${ev.detail}）` : ''}`)
        parts.push(`## ${sec.title}\n\n${lines.join('\n')}`)
      }
    }
  }
  if (!renderedEvidence && (rev.evidence ?? []).length > 0) {
    const lines = rev.evidence.map(ev => `- \`${ev.status}\` ${ev.claim}${ev.detail ? `（${ev.detail}）` : ''}`)
    parts.push(`## 依据与未验证边界\n\n${lines.join('\n')}`)
  }
  return parts.join('\n\n').trim()
}

function normalizeSummary(raw) {
  const src = isRecord(raw) ? raw : {}
  return {
    conclusion: clampText(src.conclusion, MAX_SUMMARY_CHARS),
    impact: clampText(src.impact, MAX_SUMMARY_CHARS),
    unverified: clampText(src.unverified, MAX_SUMMARY_CHARS),
    decisionPrompt: clampText(src.decisionPrompt, MAX_SUMMARY_CHARS),
  }
}

function normalizeSection(raw, index) {
  if (!isRecord(raw)) return null
  const type = SECTION_TYPES.includes(raw.type) ? raw.type : null
  if (!type) return null
  const id = clampId(raw.id, `sec${index}`)
  const title = clampText(raw.title, MAX_TITLE_CHARS) || type
  if (type === 'markdown') {
    const body = clampBytes(raw.body ?? raw.content ?? '', MAX_SECTION_BYTES).trim()
    if (!body) return null
    return { id, type, title, body }
  }
  if (type === 'comparison') {
    const dimensions = Array.isArray(raw.dimensions)
      ? raw.dimensions.map(d => clampText(d, 80)).filter(Boolean).slice(0, 10)
      : []
    const candidates = Array.isArray(raw.candidates)
      ? raw.candidates
          .filter(isRecord)
          .slice(0, 10)
          .map((c, ci) => ({
            id: clampId(c.id, `cand${ci}`),
            title: clampText(c.title ?? c.name, 120) || `Option ${ci + 1}`,
            ...(clampText(c.summary, 400) ? { summary: clampText(c.summary, 400) } : {}),
            cells: Array.isArray(c.cells)
              ? c.cells.slice(0, Math.max(dimensions.length, 10)).map(cell => clampText(String(cell ?? ''), 300))
              : [],
            evidenceIds: Array.isArray(c.evidenceIds)
              ? c.evidenceIds.map(e => clampText(e, 120)).filter(Boolean).slice(0, 12)
              : [],
          }))
      : []
    if (candidates.length === 0) return null
    return { id, type, title, dimensions, candidates }
  }
  if (type === 'evidence-list') {
    const evidenceIds = Array.isArray(raw.evidenceIds)
      ? raw.evidenceIds.map(e => clampText(e, 120)).filter(Boolean).slice(0, MAX_EVIDENCE)
      : []
    return { id, type, title, evidenceIds }
  }
  if (type === 'decision') {
    const options = Array.isArray(raw.options)
      ? raw.options
          .filter(isRecord)
          .slice(0, 10)
          .map((opt, oi) => ({
            id: clampId(opt.id, `opt${oi}`),
            title: clampText(opt.title ?? opt.label, 160) || `Option ${oi + 1}`,
            description: clampText(opt.description, 600),
            recommended: Boolean(opt.recommended),
          }))
      : []
    if (options.length === 0) return null
    const prompt = clampText(raw.prompt, 500)
    return {
      id,
      type,
      title,
      ...(prompt ? { prompt } : {}),
      multiSelect: Boolean(raw.multiSelect),
      options,
    }
  }
  return null
}

function normalizeEvidence(raw, index) {
  if (!isRecord(raw)) return null
  const claim = clampText(raw.claim, 600)
  if (!claim) return null
  const status = EVIDENCE_STATUSES.includes(raw.status) ? raw.status : 'reported'
  const id = clampId(raw.id, `ev${index}`)
  const reportedBy = clampText(raw.reportedBy, 120)
  const scope = clampText(raw.scope, 300)
  const subject = clampText(raw.subject, 200)
  const detail = clampText(raw.detail, 800)
  const sourcePath = clampText(raw.sourcePath, MAX_PATH_CHARS)
  const sourceUrl = clampText(raw.sourceUrl, MAX_PATH_CHARS)
  return {
    id,
    claim,
    status,
    ...(reportedBy ? { reportedBy } : {}),
    ...(scope ? { scope } : {}),
    ...(subject ? { subject } : {}),
    ...(detail ? { detail } : {}),
    ...(sourcePath ? { sourcePath } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
  }
}

const IMAGE_FILE_RE = /\.(?:png|jpe?g|webp|gif|avif|bmp|ico)$/i
const SVG_NON_CANVAS_RE = /\.svg$/i
const CANVAS_FILE_RE = /\.canvas\.(?:tsx|html|svg)$/i
const REMOTE_URL_RE = /^(?:https?|data|blob|mailto|javascript):/i

export function extractMarkdownImagePaths(markdown) {
  const lines = normalizeNewlines(String(markdown ?? '')).split('\n')
  const out = []
  const seen = new Set()
  let fence = null
  const imgRe = /!\[[^\]]*\]\(\s*(?:<([^>\n]+)>|([^\s)]+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g
  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0]
      else if (trimmed.startsWith(fence.repeat(3))) fence = null
      continue
    }
    if (fence) continue
    imgRe.lastIndex = 0
    let m
    while ((m = imgRe.exec(rawLine)) !== null) {
      const rawDest = (m[1] ?? m[2] ?? '').trim()
      if (!rawDest || REMOTE_URL_RE.test(rawDest)) continue
      const stripped = rawDest.split(/[?#]/u)[0] ?? ''
      if (!stripped) continue
      let decoded = stripped
      try { decoded = decodeURIComponent(stripped) } catch {}
      const clean = decoded.trim()
      if (!clean || REMOTE_URL_RE.test(clean) || seen.has(clean)) continue
      seen.add(clean)
      out.push(clean)
      if (out.length >= 48) return out
    }
  }
  return out
}

export function normalizeAttachment(raw, index = 0) {
  if (typeof raw === 'string') {
    const path = clampText(raw, MAX_PATH_CHARS)
    if (!path) return null
    const lower = path.toLowerCase()
    const kind = CANVAS_FILE_RE.test(lower)
      ? 'canvas'
      : (IMAGE_FILE_RE.test(lower) || SVG_NON_CANVAS_RE.test(lower) ? 'image' : 'file')
    return {
      id: clampId('', `att${index}`),
      kind,
      label: basename(path) || path,
      path,
    }
  }
  if (!isRecord(raw)) return null
  let kind = ATTACHMENT_KINDS.includes(raw.kind) ? raw.kind : 'file'
  const path = clampText(raw.path, MAX_PATH_CHARS)
  if ((!raw.kind || raw.kind === 'file') && path) {
    const lower = path.toLowerCase()
    if (!CANVAS_FILE_RE.test(lower) && (IMAGE_FILE_RE.test(lower) || (!raw.kind && SVG_NON_CANVAS_RE.test(lower)))) {
      kind = 'image'
    }
  }
  const callId = clampText(raw.callId, 160)
  const description = clampText(raw.description, 400)
  const inlineContent = kind === 'plan' ? clampBytes(raw.inlineContent ?? '', MAX_SECTION_BYTES) : ''
  const seq = Number.isInteger(raw.seq) && raw.seq >= 0 ? raw.seq : undefined
  const turn = Number.isInteger(raw.turn) && raw.turn >= 0 ? raw.turn : undefined
  const fileCount = Number.isInteger(raw.fileCount) && raw.fileCount >= 0 ? raw.fileCount : undefined
  const label = clampText(raw.label, 160) || (path ? basename(path) : (kind === 'diff' ? 'Git Changes' : kind))
  if (kind === 'file' || kind === 'image' || kind === 'canvas') {
    if (!path) return null
  }
  return {
    id: clampId(raw.id, `att${index}`),
    kind,
    label,
    ...(path ? { path } : {}),
    ...(description ? { description } : {}),
    ...(callId ? { callId } : {}),
    ...(inlineContent ? { inlineContent } : {}),
    ...(seq !== undefined ? { seq } : {}),
    ...(turn !== undefined ? { turn } : {}),
    ...(fileCount !== undefined ? { fileCount } : {}),
  }
}

function attachmentKey(item) {
  return item.kind === 'diff' ? `diff:${item.seq ?? ''}:${item.turn ?? ''}` : `${item.kind}:${item.path || item.callId || item.label}`
}

function dedupeAttachments(list) {
  const out = []
  const seen = new Set()
  for (const raw of list) {
    const item = normalizeAttachment(raw, out.length)
    if (!item) continue
    const key = attachmentKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
    if (out.length >= MAX_ATTACHMENTS) break
  }
  return out
}

function normalizeShape(raw) {
  if (!isRecord(raw)) return null
  const kind = SHAPE_KINDS.includes(raw.kind) ? raw.kind : null
  if (!kind) return null
  const color = SHAPE_COLORS.includes(raw.color) ? raw.color : 'vermilion'
  const x = clampNum(raw.x, 0, 1, 0)
  const y = clampNum(raw.y, 0, 200_000, 0)
  const w = clampNum(raw.w, 0, 1, 0)
  const h = clampNum(raw.h, 0, 200_000, 0)
  const rawPts = Array.isArray(raw.points) ? raw.points : []
  const points = []
  if (rawPts.length > 0) {
    const step = rawPts.length > MAX_SHAPE_POINTS ? rawPts.length / MAX_SHAPE_POINTS : 1
    for (let i = 0; i < rawPts.length && points.length < MAX_SHAPE_POINTS; i += step) {
      const pt = rawPts[Math.min(rawPts.length - 1, Math.floor(i))]
      if (Array.isArray(pt) && pt.length >= 2) {
        points.push([clampNum(pt[0], 0, 1, 0), clampNum(pt[1], 0, 200_000, 0)])
      }
    }
  }
  return {
    kind,
    color,
    x,
    y,
    ...(w > 0 ? { w } : {}),
    ...(h > 0 ? { h } : {}),
    ...(points.length > 0 ? { points } : {}),
  }
}

function quadrantOf(region) {
  const cx = region.x + region.w / 2
  const cy = region.y + region.h / 2
  const col = cx < 1 / 3 ? 'left' : (cx > 2 / 3 ? 'right' : 'center')
  const row = cy < 1 / 3 ? 'top' : (cy > 2 / 3 ? 'bottom' : 'middle')
  return row === 'middle' && col === 'center' ? 'center' : `${row}-${col}`
}

function normalizeImageAnchor(raw) {
  if (!isRecord(raw)) return null
  const path = clampText(raw.path, MAX_PATH_CHARS)
  if (!path || /^data:/i.test(path)) return null
  const alt = clampText(raw.alt, 200)
  const rawRegion = isRecord(raw.region) ? raw.region : null
  const x = rawRegion ? clampNum(rawRegion.x, 0, 0.995, 0) : 0
  const y = rawRegion ? clampNum(rawRegion.y, 0, 0.995, 0) : 0
  const w = rawRegion ? clampNum(rawRegion.w, 0.005, round3(1 - x), round3(1 - x)) : 1
  const h = rawRegion ? clampNum(rawRegion.h, 0.005, round3(1 - y), round3(1 - y)) : 1
  const region = { x, y, w, h }
  const quadrant = IMAGE_QUADRANTS.includes(raw.quadrant) ? raw.quadrant : quadrantOf(region)
  return {
    path,
    ...(alt ? { alt } : {}),
    region,
    quadrant,
  }
}

function normalizeRevision(raw, fallbackVersion) {
  if (!isRecord(raw)) return null
  const version = Number.isInteger(raw.version) && raw.version > 0 ? raw.version : fallbackVersion
  const capturedAt = typeof raw.capturedAt === 'number' && Number.isFinite(raw.capturedAt) ? raw.capturedAt : Date.now()
  const author = raw.author === 'collected' || raw.author === 'user' ? raw.author : 'agent'
  const summary = normalizeSummary(raw.summary)
  const sections = Array.isArray(raw.sections)
    ? raw.sections.map((s, i) => normalizeSection(s, i)).filter(Boolean).slice(0, MAX_SECTIONS)
    : []
  const evidence = Array.isArray(raw.evidence)
    ? raw.evidence.map((e, i) => normalizeEvidence(e, i)).filter(Boolean).slice(0, MAX_EVIDENCE)
    : []
  const attachments = dedupeAttachments(Array.isArray(raw.attachments) ? raw.attachments : [])
  const addressedAnnotations = Array.isArray(raw.addressedAnnotations)
    ? raw.addressedAnnotations.slice(0, MAX_ANNOTATIONS).filter(isRecord)
      .map(a => ({ id: clampText(a.id, 120), shortId: clampText(a.shortId, 16) })).filter(a => a.id && a.shortId)
    : []
  const explicitBody = clampBytes(raw.body ?? raw.markdown ?? '', MAX_BODY_BYTES)
  const body = explicitBody.trim() ? explicitBody : composeMarkdownFromStructured({ summary, sections, evidence })
  const finalSummary = summary.conclusion
    ? summary
    : { ...summary, conclusion: extractFirstLineSummary(body) }
  return {
    version,
    ...(author === 'user' && Number.isInteger(raw.baseVersion) && raw.baseVersion > 0 && raw.baseVersion < version
      ? { baseVersion: raw.baseVersion } : {}),
    capturedAt,
    author,
    body,
    summary: finalSummary,
    ...(addressedAnnotations.length ? { addressedAnnotations } : {}),
    sections,
    evidence,
    attachments,
  }
}

function normalizeAnnotation(raw, index = 0) {
  if (!isRecord(raw)) return null
  const shape = normalizeShape(raw.shape)
  const note = clampText(raw.note, MAX_NOTE_CHARS)
  if (!note && !shape) return null
  const id = clampId(raw.id, `ann${index}`)
  const shortId = clampText(raw.shortId, 16) || `Z${index + 1}`
  const observedVersion = Number.isInteger(raw.observedVersion) && raw.observedVersion > 0 ? raw.observedVersion : 1
  const targetId = clampText(raw.targetId, 160) || 'brief'
  const targetLabel = clampText(raw.targetLabel, 160) || 'Memorial'
  const quote = clampText(raw.quote, MAX_QUOTE_CHARS)
  const imageAnchor = normalizeImageAnchor(raw.imageAnchor)
  const intent = ANNOTATION_INTENTS.includes(raw.intent) ? raw.intent : 'fix'
  const state = ANNOTATION_STATES.includes(raw.state) ? raw.state : 'draft'
  const enabled = raw.enabled !== false
  const createdAt = typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now()
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt
  const sentTurn = Number.isInteger(raw.sentTurn) && raw.sentTurn > 0 ? raw.sentTurn : undefined
  return {
    id,
    shortId,
    observedVersion,
    targetId,
    targetLabel,
    quote,
    ...(imageAnchor ? { imageAnchor } : {}),
    intent,
    note,
    ...(shape ? { shape } : {}),
    state,
    enabled,
    createdAt,
    updatedAt,
    ...(state === 'draft' && raw.manualOnly === true ? { manualOnly: true } : {}),
    ...(sentTurn !== undefined ? { sentTurn } : {}),
  }
}

function normalizePickedOptions(raw) {
  if (!isRecord(raw)) return {}
  const out = {}
  for (const [key, value] of Object.entries(raw)) {
    const cleanKey = clampText(key, 120)
    if (!cleanKey) continue
    if (Array.isArray(value)) {
      const ids = [...new Set(value.map(v => clampText(v, 120)).filter(Boolean))].slice(0, 10)
      if (ids.length > 0) out[cleanKey] = ids
    } else if (typeof value === 'string' && value.trim()) {
      out[cleanKey] = [clampText(value, 120)]
    }
  }
  return out
}

function normalizeMemorial(raw) {
  if (!isRecord(raw)) return null
  const id = clampId(raw.id, 'mem')
  const sessionId = typeof raw.sessionId === 'string' ? clampText(raw.sessionId, 200) : ''
  const sessionTitle = clampText(raw.sessionTitle, MAX_TITLE_CHARS)
  const workspacePath = typeof raw.workspacePath === 'string' && raw.workspacePath.trim()
    ? clampText(raw.workspacePath, MAX_PATH_CHARS)
    : null
  const rawRevs = Array.isArray(raw.revisions) ? raw.revisions : []
  const revisions = rawRevs
    .map((rev, idx) => normalizeRevision(rev, idx + 1))
    .filter(Boolean)
    .slice(-MAX_REVISIONS)
  if (revisions.length === 0) return null
  const latestRev = revisions[revisions.length - 1]
  const title = clampText(raw.title, MAX_TITLE_CHARS)
    || extractHeadingTitle(latestRev.body)
    || sessionTitle
    || 'Memorial'
  const currentVersion = Number.isInteger(raw.currentVersion) && raw.currentVersion >= latestRev.version
    ? raw.currentVersion
    : latestRev.version
  const rev = Number.isInteger(raw.rev) && raw.rev > 0 ? raw.rev : Math.max(1, currentVersion)
  const reviewStatus = REVIEW_STATUSES.includes(raw.reviewStatus)
    ? raw.reviewStatus
    : (hasDecisionContent(latestRev) ? 'needs-decision' : 'unread')
  const annotations = Array.isArray(raw.annotations)
    ? raw.annotations.map((a, i) => normalizeAnnotation(a, i)).filter(Boolean).slice(-MAX_ANNOTATIONS)
    : []
  const pickedOptions = normalizePickedOptions(raw.pickedOptions)
  const lastDispatch = isRecord(raw.lastDispatch)
    ? {
        id: clampId(raw.lastDispatch.id, 'disp'),
        mode: DISPATCH_MODES.includes(raw.lastDispatch.mode) ? raw.lastDispatch.mode : 'revise',
        observedVersion: Number.isInteger(raw.lastDispatch.observedVersion) ? raw.lastDispatch.observedVersion : currentVersion,
        sentAt: typeof raw.lastDispatch.sentAt === 'number' ? raw.lastDispatch.sentAt : Date.now(),
        annotationIds: Array.isArray(raw.lastDispatch.annotationIds)
          ? raw.lastDispatch.annotationIds.map(v => clampText(v, 120)).filter(Boolean).slice(0, MAX_ANNOTATIONS)
          : [],
        summary: clampText(raw.lastDispatch.summary, 240),
      }
    : null
  const createdAt = typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : latestRev.capturedAt
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : latestRev.capturedAt
  const pinned = Boolean(raw.pinned)
  const sortOrder = typeof raw.sortOrder === 'number' && Number.isFinite(raw.sortOrder) ? Math.round(raw.sortOrder) : null
  const frozen = Boolean(raw.frozen)
  const frozenAt = frozen && typeof raw.frozenAt === 'number' && Number.isFinite(raw.frozenAt) ? raw.frozenAt : null
  const frozenVersion = frozen
    ? (Number.isInteger(raw.frozenVersion) && raw.frozenVersion > 0 ? raw.frozenVersion : currentVersion)
    : null
  const kind = raw.kind === 'board' ? 'board' : 'doc'
  const board = normalizeBoard(raw.board, title)
  const boardPath = typeof raw.boardPath === 'string' && raw.boardPath.trim()
    ? clampText(raw.boardPath, MAX_PATH_CHARS)
    : (board && workspacePath ? resolveBoardFilePath(workspacePath, id, title) : '')
  return {
    id,
    rev,
    kind,
    sessionId,
    sessionTitle,
    workspacePath,
    title,
    reviewStatus,
    frozen,
    frozenAt,
    frozenVersion,
    pinned,
    sortOrder,
    currentVersion,
    revisions,
    pickedOptions,
    annotations,
    ...(board ? { board } : {}),
    ...(boardPath ? { boardPath } : {}),
    lastDispatch,
    createdAt,
    updatedAt,
  }
}

export function assertNotFrozen(memorial) {
  if (memorial?.frozen) {
    throw new OpError(
      'Memorial is approved and frozen; unfreeze it in the Web UI or create a derived memorial',
      'memorial_frozen',
      409,
      { frozenVersion: memorial.frozenVersion, frozenAt: memorial.frozenAt },
    )
  }
}

export function isAwaitingRevision(memorial) {
  return Boolean(
    memorial
    && memorial.reviewStatus !== 'done'
    && memorial.lastDispatch
    && memorial.lastDispatch.mode === 'revise'
    && memorial.lastDispatch.observedVersion >= (latestRevisionOf(memorial)?.baseVersion ?? memorial.currentVersion),
  )
}

export function hasDecisionContent(revision) {
  if (!revision) return false
  if (revision.summary?.decisionPrompt) return true
  return Array.isArray(revision.sections) && revision.sections.some(s => s.type === 'decision' && s.options?.length > 0)
}

export function normalizeSettings(raw) {
  const src = isRecord(raw) ? raw : {}
  const provider = clampText(src.provider, 120)
  const model = provider ? clampText(src.model, 160) : ''
  const reasoningEffort = provider && model ? clampText(src.reasoningEffort, 60) : ''
  const customPrompt = clampText(src.customPrompt, MAX_CUSTOM_PROMPT_CHARS)
  const autoAdvanceOnReview = src.autoAdvanceOnReview === true
  return { provider, model, reasoningEffort, customPrompt, autoAdvanceOnReview }
}

export function normalizeState(raw) {
  const src = isRecord(raw) ? raw : {}
  const rev = Number.isInteger(src.rev) && src.rev >= 0 ? src.rev : 0
  const settings = normalizeSettings(src.settings)
  const list = Array.isArray(src.memorials) ? src.memorials.map(normalizeMemorial).filter(Boolean) : []
  const seen = new Set()
  const unique = []
  for (const item of list) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    unique.push(item)
  }
  return pruneState({ version: 1, rev, settings, memorials: unique })
}

export const STATE_SCHEMA = {
  parse(value) {
    if (!isRecord(value)) throw new TypeError('memorial state must be an object')
    return normalizeState(value)
  },
  safeParse(value) {
    if (!isRecord(value)) return { success: false, error: new TypeError('memorial state must be an object') }
    try {
      return { success: true, data: normalizeState(value) }
    } catch (error) {
      return { success: false, error }
    }
  },
}

export const DOMAIN_SPEC = {
  name: 'memorial',
  version: 1,
  compact: true,
  global: { schema: STATE_SCHEMA, initial: createInitialState() },
  tables: {},
}

function compareMemorials(a, b) {
  const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
  if (pinDiff !== 0) return pinDiff
  const orderA = typeof a.sortOrder === 'number' && Number.isFinite(a.sortOrder) ? a.sortOrder : Number.MAX_SAFE_INTEGER
  const orderB = typeof b.sortOrder === 'number' && Number.isFinite(b.sortOrder) ? b.sortOrder : Number.MAX_SAFE_INTEGER
  if (orderA !== orderB) return orderA - orderB
  return (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
}

export function topSortOrderFor(memorials, pinned) {
  let min = Infinity
  for (const m of memorials) {
    if (Boolean(m.pinned) !== Boolean(pinned)) continue
    if (typeof m.sortOrder === 'number' && Number.isFinite(m.sortOrder) && m.sortOrder < min) {
      min = m.sortOrder
    }
  }
  return Number.isFinite(min) ? min - 1 : null
}

function mergeBucketOrder(bucket, orderedBucketIds, movedId, crossedIntoBucket) {
  const byId = new Map(bucket.map(m => [m.id, m]))
  const seq = orderedBucketIds.map(id => byId.get(id)).filter(Boolean)
  if (seq.length === 0) return bucket
  const seqIds = new Set(seq.map(m => m.id))
  const base = crossedIntoBucket && movedId ? bucket.filter(m => m.id !== movedId) : bucket
  const out = []
  let seqIdx = 0
  let insertedMoved = !(crossedIntoBucket && movedId && seqIds.has(movedId))
  for (const item of base) {
    if (seqIds.has(item.id)) {
      while (seqIdx < seq.length && seq[seqIdx].id === movedId && !insertedMoved) {
        out.push(seq[seqIdx++])
        insertedMoved = true
      }
      if (seqIdx < seq.length) out.push(seq[seqIdx++])
    } else {
      out.push(item)
    }
  }
  while (seqIdx < seq.length) out.push(seq[seqIdx++])
  return out
}

export function pruneState(state) {
  const settings = normalizeSettings(state.settings)
  const list = Array.isArray(state.memorials) ? state.memorials : []
  const ordered = list
    .map(m => ({
      ...m,
      revisions: m.revisions.slice(-MAX_REVISIONS),
      annotations: m.annotations.slice(-MAX_ANNOTATIONS),
    }))
    .toSorted(compareMemorials)
  if (ordered.length <= MAX_MEMORIALS) {
    return { version: 1, rev: state.rev ?? 0, settings, memorials: ordered }
  }
  const active = ordered.filter(m => m.reviewStatus !== 'done')
  const done = ordered.filter(m => m.reviewStatus === 'done')
  const keep = active.length >= MAX_MEMORIALS
    ? active.slice(0, MAX_MEMORIALS)
    : [...active, ...done.slice(0, MAX_MEMORIALS - active.length)]
  return { version: 1, rev: state.rev ?? 0, settings, memorials: keep }
}

function nextShortId(annotations) {
  let max = 0
  for (const item of annotations) {
    const match = /^Z(\d+)$/.exec(item.shortId ?? '')
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `Z${max + 1}`
}

export function findMemorial(state, ref) {
  const id = typeof ref === 'string' ? ref.trim() : ''
  if (!id) return null
  return state.memorials.find(m => m.id === id) ?? null
}

export function findMemorialsBySession(state, sessionId) {
  const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
  if (!sid) return []
  return state.memorials.filter(m => m.sessionId === sid)
}

export function findMemorialBySession(state, sessionId) {
  return findMemorialsBySession(state, sessionId)[0] ?? null
}

export function latestRevisionOf(memorial) {
  if (!memorial || !Array.isArray(memorial.revisions) || memorial.revisions.length === 0) return null
  return memorial.revisions[memorial.revisions.length - 1]
}

export function pendingDraftGroups(state, sessionId) {
  return findMemorialsBySession(state, sessionId)
    .filter(memorial => !memorial.frozen)
    .map(memorial => ({
      memorial,
      items: memorial.annotations.filter(a => a.state === 'draft' && a.enabled && !a.manualOnly),
    }))
    .filter(group => group.items.length > 0)
}

export function pendingDraftAnnotations(state, sessionId) {
  return pendingDraftGroups(state, sessionId)[0] ?? { memorial: findMemorialBySession(state, sessionId), items: [] }
}

const INTENT_LABELS = {
  fix: 'FIX (repair under existing requirement)',
  spec: 'SPEC (change requirement or direction)',
  evidence: 'EVIDENCE (verify or add proof only, do not expand scope)',
  question: 'QUESTION (explain rationale only, do not edit files)',
}

const SHAPE_LABELS = {
  freehand: 'freehand stroke',
  rect: 'boxed region',
  ellipse: 'circled region',
  arrow: 'arrow pointer',
  pin: 'pinned spot',
}

export function formatFeedbackBlock(memorial, items, options = {}) {
  if (!memorial) return null
  const mode = DISPATCH_MODES.includes(options.mode) ? options.mode : 'revise'
  const extraNote = clampText(options.extraNote ?? '', MAX_NOTE_CHARS)
  const latestRev = latestRevisionOf(memorial)
  const observedVersion = Number.isInteger(options.observedVersion) && options.observedVersion > 0
    ? options.observedVersion
    : memorial.currentVersion

  const pickedLines = []
  if (mode !== 'ask-only' && latestRev && isRecord(memorial.pickedOptions)) {
    for (const sec of latestRev.sections) {
      if (sec.type !== 'decision') continue
      const picked = memorial.pickedOptions[sec.id]
      if (!Array.isArray(picked) || picked.length === 0) continue
      const titles = picked
        .map(oid => sec.options.find(o => o.id === oid)?.title)
        .filter(Boolean)
      if (titles.length > 0) {
        pickedLines.push(`- ${sec.title}: ${titles.join(', ')}`)
      }
    }
  }

  const validItems = Array.isArray(items) ? items.filter(Boolean) : []
  if (validItems.length === 0 && pickedLines.length === 0 && !extraNote) return null

  const memorialDir = typeof options.memorialDir === 'string' && options.memorialDir.trim()
    ? options.memorialDir.trim().replace(/[\\/]+$/, '')
    : ''
  const briefPath = memorialDir ? `${memorialDir}/brief.md` : ''
  const annotationsPath = memorialDir ? `${memorialDir}/annotations.jsonl` : ''
  const decisionPath = memorialDir ? `${memorialDir}/decision.json` : ''
  const editGuidance = briefPath
    ? `Scope boundary: Address only the picked decisions and annotations below. Keep untouched requirements intact and update ${briefPath} in place (keeping rev intact and listing addressed IDs in addressedAnnotationIds) or submit via memorial_submit with memorialId="${memorial.id}" when finished.`
    : `Scope boundary: Address only the picked decisions and annotations below. Keep untouched requirements intact and submit an updated Markdown memorial revision via memorial_submit (or via dsh_mcp server="memorial" tool="memorial_submit" in ACP sessions) with memorialId="${memorial.id}" when finished.`

  const lines = [
    `<memorial-feedback memorialId="${memorial.id}" title="${memorial.title.replace(/"/g, "'")}" observedVersion="v${observedVersion}" mode="${mode}">`,
    mode === 'ask-only'
      ? 'Scope boundary: Read-only follow-up. Explain rationale, evidence, or trade-offs directly. Do not edit workspace files or run Git write commands.'
      : editGuidance,
  ]

  if (pickedLines.length > 0) {
    lines.push('Selected decision preferences:')
    for (const line of pickedLines) lines.push(line)
  }

  if (validItems.length > 0) {
    const pct = n => Math.round(Math.min(1, Math.max(0, Number(n) || 0)) * 100)
    lines.push('Annotations:')
    if (mode === 'revise') lines.push('When submitting the revision, include addressedAnnotationIds for only the annotations you addressed. Use the annotation IDs listed below.')
    for (const item of validItems) {
      const intentTag = INTENT_LABELS[item.intent] ?? item.intent
      const shapeTag = item.shape ? ` · ${SHAPE_LABELS[item.shape.kind] ?? item.shape.kind}` : ''
      lines.push(`- [${item.shortId}][v${item.observedVersion}][${intentTag}${shapeTag}] Target: ${item.targetLabel} (annotation ID: ${item.id})`)
      if (item.quote) lines.push(`  Anchored excerpt: ${item.quote}`)
      if (item.imageAnchor) {
        const ia = item.imageAnchor
        const x1 = pct(ia.region.x)
        const x2 = pct(ia.region.x + ia.region.w)
        const y1 = pct(ia.region.y)
        const y2 = pct(ia.region.y + ia.region.h)
        const altPart = ia.alt ? ` alt="${ia.alt.replace(/"/g, "'")}"` : ''
        lines.push(`  Image anchor: path="${ia.path.replace(/"/g, "'")}"${altPart} region=${ia.quadrant} (x ${x1}%-${x2}%, y ${y1}%-${y2}%)`)
      }
      if (item.note) lines.push(`  Note: ${item.note}`)
    }
  }

  const snapshotShortIds = Array.isArray(options.snapshotShortIds)
    ? [...new Set(options.snapshotShortIds.map(s => clampText(s, 16)).filter(Boolean))]
    : []
  if (snapshotShortIds.length > 0) {
    lines.push(`Visual snapshots attached: annotated image(s) with [${snapshotShortIds.join(', ')}] drawn directly on the target region.`)
  }

  if (extraNote) {
    lines.push(`Additional note: ${extraNote}`)
  }

  lines.push('</memorial-feedback>')

  let text = clampBytes(lines.join('\n'), MAX_FEEDBACK_BYTES)
  const threshold = Number.isInteger(options.inlineThresholdBytes) && options.inlineThresholdBytes > 0
    ? options.inlineThresholdBytes
    : 0
  if (
    threshold > 0
    && memorialDir
    && !extraNote
    && snapshotShortIds.length === 0
    && Buffer.byteLength(text, 'utf8') > threshold
  ) {
    const intentCounts = new Map()
    for (const item of validItems) {
      intentCounts.set(item.intent, (intentCounts.get(item.intent) ?? 0) + 1)
    }
    const intentsSummary = [...intentCounts.entries()].map(([k, v]) => `${k}:${v}`).join(',')
    const idPairs = validItems.map(item => `${item.shortId}=${item.id}`).join(', ')
    const compactLines = [
      `<memorial-feedback memorialId="${memorial.id}" title="${memorial.title.replace(/"/g, "'")}" observedVersion="v${observedVersion}" mode="${mode}" briefPath="${briefPath}" annotationsPath="${annotationsPath}" decisionPath="${decisionPath}">`,
      mode === 'ask-only'
        ? 'Scope boundary: Read-only follow-up. Read the feedback files below and answer directly without editing files.'
        : `Scope boundary: Read the feedback files below, address only those items, then edit ${briefPath} in place (keep rev intact and list resolved IDs in addressedAnnotationIds) or call memorial_submit with memorialId="${memorial.id}".`,
      ...(validItems.length > 0 ? [`Annotations (${validItems.length}${intentsSummary ? `; ${intentsSummary}` : ''}): ${idPairs}`] : []),
      ...(pickedLines.length > 0 ? [`Selected decisions: ${pickedLines.length} (see ${decisionPath})`] : []),
      `Files: brief=${briefPath} | annotations=${annotationsPath} | decisions=${decisionPath}`,
      '</memorial-feedback>',
    ]
    text = clampBytes(compactLines.join('\n'), MAX_FEEDBACK_BYTES)
  }
  const annotationIds = validItems.map(i => i.id)
  const shortIds = validItems.map(i => i.shortId)
  const summaryParts = []
  if (mode === 'ask-only') summaryParts.push('Read-only follow-up')
  else summaryParts.push(`Memorial v${observedVersion} feedback`)
  if (validItems.length > 0) summaryParts.push(`${validItems.length} annotation${validItems.length > 1 ? 's' : ''}`)
  if (pickedLines.length > 0) summaryParts.push(`${pickedLines.length} decision${pickedLines.length > 1 ? 's' : ''}`)
  return {
    text,
    annotationIds,
    shortIds,
    summary: summaryParts.join(' · ').slice(0, 120),
    observedVersion,
  }
}

export function buildMemorialRefToken(memorial, observedVersion, shortIds = []) {
  const safeTitle = String(memorial?.title || 'Memorial').replace(/[[\]\r\n|]+/g, ' ').trim().slice(0, 60) || 'Memorial'
  const ver = Number.isInteger(observedVersion) && observedVersion > 0 ? observedVersion : (memorial?.currentVersion ?? 1)
  const tags = Array.isArray(shortIds) && shortIds.length > 0
    ? `#${shortIds.slice(0, 8).map(s => String(s).replace(/[^A-Za-z0-9_-]/g, '')).filter(Boolean).join(',')}`
    : ''
  return `[[memorial:${memorial.id}@v${ver}${tags}|${safeTitle}]]`
}

export function buildDispatchPrompt(memorial, mode, extraNote = '', count = 0, options = {}) {
  const cleanExtra = clampText(extraNote, MAX_NOTE_CHARS)
  const ref = buildMemorialRefToken(memorial, options.observedVersion ?? memorial.currentVersion, options.shortIds ?? [])
  if (cleanExtra) return `${ref} ${cleanExtra}`
  if (options.surface === 'board') {
    return mode === 'ask-only'
      ? `${ref} 请回答这张画布上的问题，不改动画布或文件。`
      : `${ref} 请按画布上的反馈修改，在原画布上更新相关内容，保留其他卡片和朱批。`
  }
  if (mode === 'ask-only') return `${ref} 请仅针对附带的奏折标注做只读解答，不要改动文件。`
  return `${ref} 请按附带的 ${count > 0 ? `${count} 条朱批` : '已选方案'} 修改，完成后更新奏折新版本。`
}

export function markAnnotationsSent(rawState, memorialId, ids, options = {}) {
  const state = normalizeState(rawState)
  const idSet = new Set(Array.isArray(ids) ? ids : [])
  if (idSet.size === 0 && !options.dispatch) return state
  let changed = false
  const now = Date.now()
  const nextMemorials = state.memorials.map(m => {
    if (m.id !== memorialId) return m
    let mChanged = false
    const nextAnns = m.annotations.map(a => {
      if (!idSet.has(a.id) || a.state !== 'draft') return a
      if (options.versions) {
        if (!a.manualOnly || options.versions.get(a.id) !== a.updatedAt) return a
      } else if (a.manualOnly) return a
      mChanged = true
      const sent = { ...a }
      delete sent.manualOnly
      return {
        ...sent,
        state: 'sent',
        updatedAt: now,
        ...(Number.isInteger(options.turn) && options.turn > 0 ? { sentTurn: options.turn } : {}),
      }
    })
    if (!mChanged && !options.dispatch) return m
    changed = true
    return {
      ...m,
      annotations: nextAnns,
      updatedAt: now,
      ...(options.dispatch ? { lastDispatch: options.dispatch } : {}),
    }
  })
  if (!changed) return state
  return pruneState({ version: 1, rev: state.rev + 1, settings: state.settings, memorials: nextMemorials })
}

function reviewConflict(target) {
  throw new OpError('This memorial changed. Review the latest version before continuing.', 'review_conflict', 409, {
    memorialId: target.id,
    currentVersion: target.currentVersion,
    currentRev: target.rev,
    currentBoardUpdatedAt: target.board?.updatedAt ?? 0,
  })
}

export function assertReviewed(target, expected) {
  if (expected?.expectedVersion !== target.currentVersion
    || expected.expectedRev !== target.rev
    || expected.expectedBoardUpdatedAt !== (target.board?.updatedAt ?? 0)) {
    reviewConflict(target)
  }
}

function checkedPicks(target, selections = target.pickedOptions) {
  if (!isRecord(selections)) reviewConflict(target)
  const sections = latestRevisionOf(target)?.sections ?? []
  const picked = []
  for (const [key, value] of Object.entries(selections)) {
    const section = sections.find(s => s.type === 'decision' && s.id === key)
    if (!section || !(Array.isArray(value) || typeof value === 'string')) reviewConflict(target)
    const ids = typeof value === 'string' ? [value] : [...new Set(value)]
    if ((!section.multiSelect && ids.length > 1)
      || ids.some(id => !section.options.some(option => option.id === id))) reviewConflict(target)
    if (ids.length) picked.push([key, ids])
  }
  return Object.fromEntries(picked)
}

export function applyOp(rawState, rawOp, opCtx = {}) {
  return applyNormalizedOp(normalizeState(rawState), rawOp, opCtx)
}

export function applyNormalizedOp(state, rawOp, opCtx = {}) {
  if (!isRecord(rawOp) || typeof rawOp.action !== 'string') {
    throw new OpError('Operation must be an object with an action field')
  }

  const now = Date.now()
  const action = rawOp.action
  const nextDocRev = m => (Number.isInteger(m?.rev) && m.rev > 0 ? m.rev : Math.max(1, m?.currentVersion ?? 1)) + 1

  if (action === 'update_settings') {
    if (rawOp.autoAdvanceOnReview !== undefined && typeof rawOp.autoAdvanceOnReview !== 'boolean') {
      throw new OpError('autoAdvanceOnReview must be a boolean')
    }
    const provider = typeof rawOp.provider === 'string' ? rawOp.provider.trim() : state.settings.provider
    const model = typeof rawOp.model === 'string' ? rawOp.model.trim() : state.settings.model
    const reasoningEffort = typeof rawOp.reasoningEffort === 'string'
      ? rawOp.reasoningEffort.trim()
      : (provider ? state.settings.reasoningEffort : '')
    const customPrompt = typeof rawOp.customPrompt === 'string'
      ? rawOp.customPrompt
      : state.settings.customPrompt
    const autoAdvanceOnReview = typeof rawOp.autoAdvanceOnReview === 'boolean'
      ? rawOp.autoAdvanceOnReview
      : Boolean(state.settings.autoAdvanceOnReview)
    if (Boolean(provider) !== Boolean(model)) {
      throw new OpError('Select both a provider and a model, or clear both to follow the session')
    }
    const settings = normalizeSettings({ provider, model, reasoningEffort, customPrompt, autoAdvanceOnReview })
    const nextState = pruneState({ version: 1, rev: state.rev + 1, settings, memorials: state.memorials })
    return { state: nextState, result: { settings } }
  }

  if (action === 'create_board') {
    const sessionId = clampText(rawOp.sessionId ?? opCtx.sessionId ?? '', 200)
    const workspacePath = typeof (rawOp.workspacePath ?? opCtx.cwd) === 'string' && String(rawOp.workspacePath ?? opCtx.cwd).trim()
      ? clampText(String(rawOp.workspacePath ?? opCtx.cwd), MAX_PATH_CHARS)
      : null
    const sessionTitle = clampText(rawOp.sessionTitle ?? opCtx.sessionTitle ?? '', MAX_TITLE_CHARS)
    const id = makeId('mem')
    const title = clampText(rawOp.title, MAX_TITLE_CHARS) || (sessionTitle ? `${sessionTitle} · Board` : 'Free Canvas Board')
    const baseBoard = isRecord(rawOp.board)
      ? normalizeBoard({ ...rawOp.board, updatedAt: now }, title, true)
      : (Array.isArray(rawOp.nodes)
          ? applyBoardPatch(createEmptyBoard(title), { title, add: rawOp.nodes })
          : createEmptyBoard(title))
    const boardPath = workspacePath ? resolveBoardFilePath(workspacePath, id, title) : ''
    const rev = normalizeRevision({
      version: 1,
      capturedAt: now,
      author: opCtx.author ?? 'user',
      body: '',
      summary: { conclusion: '', impact: '', unverified: '', decisionPrompt: '' },
      sections: [],
      evidence: [],
      attachments: [],
    }, 1)
    const memorial = normalizeMemorial({
      id,
      rev: 1,
      kind: 'board',
      sessionId,
      sessionTitle,
      workspacePath,
      title,
      reviewStatus: 'unread',
      pinned: false,
      sortOrder: topSortOrderFor(state.memorials, false),
      currentVersion: 1,
      revisions: [rev],
      pickedOptions: {},
      annotations: [],
      board: baseBoard,
      ...(boardPath ? { boardPath } : {}),
      lastDispatch: null,
      createdAt: now,
      updatedAt: now,
    })
    const nextState = pruneState({
      version: 1,
      rev: state.rev + 1,
      settings: state.settings,
      memorials: [memorial, ...state.memorials],
    })
    return { state: nextState, result: { memorial, created: true } }
  }

  if (action === 'submit' || action === 'create_document') {
    const manualBody = action === 'create_document' ? readDocumentBody(rawOp.body) : null
    if (manualBody !== null) {
      const { title, sessionId } = rawOp
      if (title !== undefined && (typeof title !== 'string' || title.trim().length > MAX_TITLE_CHARS)) {
        throw new OpError(`Document title must be at most ${MAX_TITLE_CHARS} characters`)
      }
      if (sessionId && !validSessionId(sessionId)) throw new OpError('Invalid session ID')
      rawOp = { createNew: true, author: 'user', title, sessionId }
    }
    const sessionId = clampText(rawOp.sessionId ?? opCtx.sessionId ?? '', 200)
    const createNew = rawOp.createNew === true
    const explicitId = typeof rawOp.memorialId === 'string' ? rawOp.memorialId.trim() : ''
    const existing = !createNew && explicitId ? findMemorial(state, explicitId) : null
    if (existing) assertNotFrozen(existing)

    const bodyInput = manualBody ?? clampBytes(rawOp.body ?? rawOp.markdown ?? '', MAX_BODY_BYTES).trim()
    const summary = normalizeSummary(rawOp.summary ?? {
      conclusion: rawOp.conclusion,
      impact: rawOp.impact,
      unverified: rawOp.unverified,
      decisionPrompt: rawOp.decisionPrompt,
    })
    if (!bodyInput && !summary.conclusion) {
      throw new OpError('body (Markdown) or summary.conclusion is required when submitting a memorial')
    }

    const nextVersion = existing ? existing.currentVersion + 1 : 1
    const rawAttachments = Array.isArray(rawOp.attachments) ? rawOp.attachments : []
    const prevAttachments = existing && rawOp.keepPreviousAttachments !== false
      ? (latestRevisionOf(existing)?.attachments ?? [])
      : []
    const mergedAttachments = dedupeAttachments([...rawAttachments, ...prevAttachments])

    const rawSections = Array.isArray(rawOp.sections) ? rawOp.sections.slice() : []
    if (isRecord(rawOp.decision) && Array.isArray(rawOp.decision.options) && rawOp.decision.options.length > 0) {
      rawSections.push({
        id: rawOp.decision.id || 'decision',
        type: 'decision',
        title: rawOp.decision.title || '需要你拍板',
        prompt: rawOp.decision.prompt || '',
        multiSelect: Boolean(rawOp.decision.multiSelect),
        options: rawOp.decision.options,
      })
    }

    const resolvedTitle = clampText(rawOp.title, MAX_TITLE_CHARS)
      || extractHeadingTitle(bodyInput)
      || (manualBody && clampText(extractFirstLineSummary(manualBody), 64))
      || existing?.title
      || clampText(summary.conclusion, 64)
      || 'Memorial'
    const cleanBodyInput = manualBody ?? (bodyInput ? stripLeadingH1(bodyInput, resolvedTitle) : '')

    const requestedIds = new Set(Array.isArray(rawOp.addressedAnnotationIds) ? rawOp.addressedAnnotationIds : [])
    const addressedAnnotations = (existing?.annotations ?? []).filter(a => requestedIds.has(a.id))
    if (addressedAnnotations.length !== requestedIds.size) throw new OpError('Unknown annotation ID for this memorial')
    const revision = normalizeRevision({
      version: nextVersion,
      addressedAnnotations,
      capturedAt: now,
      author: rawOp.author ?? opCtx.author ?? 'agent',
      body: cleanBodyInput,
      summary,
      sections: rawSections,
      evidence: Array.isArray(rawOp.evidence) ? rawOp.evidence : [],
      attachments: mergedAttachments,
    }, nextVersion)

    const title = resolvedTitle
    const sessionTitle = clampText(rawOp.sessionTitle ?? opCtx.sessionTitle ?? existing?.sessionTitle ?? '', MAX_TITLE_CHARS)
    const workspacePath = typeof rawOp.workspacePath === 'string' && rawOp.workspacePath.trim()
      ? clampText(rawOp.workspacePath, MAX_PATH_CHARS)
      : (typeof opCtx.cwd === 'string' && opCtx.cwd.trim() ? clampText(opCtx.cwd, MAX_PATH_CHARS) : (existing?.workspacePath ?? null))

    const nextReviewStatus = REVIEW_STATUSES.includes(rawOp.reviewStatus)
      ? rawOp.reviewStatus
      : (hasDecisionContent(revision) ? 'needs-decision' : 'unread')

    const memorial = existing
      ? {
          ...existing,
          rev: nextDocRev(existing),
          sessionId: sessionId || existing.sessionId,
          sessionTitle: sessionTitle || existing.sessionTitle,
          workspacePath,
          title,
          reviewStatus: nextReviewStatus,
          frozen: false,
          frozenAt: null,
          frozenVersion: null,
          pinned: false,
          sortOrder: topSortOrderFor(state.memorials, false),
          currentVersion: nextVersion,
          pickedOptions: {},
          revisions: [...existing.revisions, revision].slice(-MAX_REVISIONS),
          updatedAt: now,
        }
      : {
          id: makeId('mem'),
          rev: 1,
          kind: 'doc',
          sessionId,
          sessionTitle,
          workspacePath,
          title,
          reviewStatus: nextReviewStatus,
          frozen: false,
          frozenAt: null,
          frozenVersion: null,
          pinned: false,
          sortOrder: topSortOrderFor(state.memorials, false),
          currentVersion: nextVersion,
          revisions: [revision],
          pickedOptions: {},
          annotations: [],
          lastDispatch: null,
          createdAt: now,
          updatedAt: now,
        }

    const rest = state.memorials.filter(m => m.id !== memorial.id)
    const nextState = pruneState({ version: 1, rev: state.rev + 1, settings: state.settings, memorials: [memorial, ...rest] })
    return { state: nextState, result: { memorial, version: memorial.currentVersion, created: !existing } }
  }

  if (action === 'reorder_memorials') {
    if (!Array.isArray(rawOp.orderedIds)) {
      throw new OpError('orderedIds must be a non-empty array')
    }
    const orderedIds = [...new Set(rawOp.orderedIds.map(v => clampText(v, 120)).filter(Boolean))]
    if (orderedIds.length === 0) {
      throw new OpError('orderedIds must be a non-empty array')
    }
    const existingIds = new Set(state.memorials.map(m => m.id))
    const validIds = orderedIds.filter(id => existingIds.has(id))
    if (validIds.length === 0) {
      return { state, result: { reordered: false } }
    }
    const movedId = clampText(rawOp.movedId, 120)
    const hasPinOverride = typeof rawOp.pinned === 'boolean'
    let movedWasPinned = null
    let movedIsPinned = null
    const working = state.memorials.map(m => {
      if (movedId && m.id === movedId && hasPinOverride) {
        movedWasPinned = Boolean(m.pinned)
        movedIsPinned = rawOp.pinned
        return { ...m, pinned: rawOp.pinned }
      }
      return m
    })
    const pinnedBucket = working.filter(m => m.pinned)
    const unpinnedBucket = working.filter(m => !m.pinned)
    const pinnedIdSet = new Set(pinnedBucket.map(m => m.id))
    const orderedPinnedIds = validIds.filter(id => pinnedIdSet.has(id))
    const orderedUnpinnedIds = validIds.filter(id => !pinnedIdSet.has(id))
    const crossedToPinned = movedWasPinned === false && movedIsPinned === true
    const crossedToUnpinned = movedWasPinned === true && movedIsPinned === false
    const nextPinned = mergeBucketOrder(pinnedBucket, orderedPinnedIds, movedId, crossedToPinned)
      .map((m, idx) => (orderedPinnedIds.length > 0 ? { ...m, sortOrder: idx } : m))
    const nextUnpinned = mergeBucketOrder(unpinnedBucket, orderedUnpinnedIds, movedId, crossedToUnpinned)
      .map((m, idx) => (orderedUnpinnedIds.length > 0 ? { ...m, sortOrder: idx } : m))
    const nextState = pruneState({
      version: 1,
      rev: state.rev + 1,
      settings: state.settings,
      memorials: [...nextPinned, ...nextUnpinned],
    })
    return { state: nextState, result: { reordered: true } }
  }

  if (action === 'bulk_review_status') {
    if (!REVIEW_STATUSES.includes(rawOp.reviewStatus)) {
      throw new OpError(`reviewStatus must be one of ${REVIEW_STATUSES.join(', ')}`)
    }
    if (!Array.isArray(rawOp.memorialIds)) {
      throw new OpError('memorialIds must be an array')
    }
    const idSet = new Set(rawOp.memorialIds.map(v => clampText(v, 120)).filter(Boolean))
    let updatedCount = 0
    const nextMemorials = state.memorials.map(m => {
      if (!idSet.has(m.id)) return m
      if (rawOp.reviewStatus === 'done') {
        assertReviewed(m, rawOp.expectedById?.[m.id])
        checkedPicks(m)
      }
      const clearAwaiting = rawOp.reviewStatus !== 'done' && isAwaitingRevision(m)
      if (m.reviewStatus === rawOp.reviewStatus && !clearAwaiting) return m
      updatedCount += 1
      return {
        ...m,
        rev: nextDocRev(m),
        reviewStatus: rawOp.reviewStatus,
        ...(clearAwaiting ? { lastDispatch: null } : {}),
        updatedAt: now,
      }
    })
    if (updatedCount === 0) {
      return { state, result: { updatedCount: 0 } }
    }
    const nextState = pruneState({ version: 1, rev: state.rev + 1, settings: state.settings, memorials: nextMemorials })
    return { state: nextState, result: { updatedCount } }
  }

  const target = findMemorial(state, rawOp.memorialId ?? rawOp.id)
  if (!target && action !== 'delete_memorial') {
    throw new OpError(`Memorial "${rawOp.memorialId ?? rawOp.id ?? ''}" not found`, 'not_found', 404)
  }

  if (action === 'delete_memorial') {
    const id = clampText(rawOp.memorialId ?? rawOp.id, 120)
    const filtered = state.memorials.filter(m => m.id !== id)
    if (filtered.length === state.memorials.length) {
      return { state, result: { deleted: false, id } }
    }
    const nextState = pruneState({ version: 1, rev: state.rev + 1, settings: state.settings, memorials: filtered })
    return { state: nextState, result: { deleted: true, id } }
  }

  const replaceMemorial = updated => {
    const nextMemorials = state.memorials.map(m => (m.id === updated.id ? updated : m))
    return pruneState({ version: 1, rev: state.rev + 1, settings: state.settings, memorials: nextMemorials })
  }

  if (action === 'freeze') {
    if (opCtx.author === 'agent') {
      throw new OpError('Only a human can freeze a memorial', 'forbidden', 403)
    }
    assertReviewed(target, rawOp)
    const nextPicked = checkedPicks(target, rawOp.pickedOptions)
    const pickedChanged = JSON.stringify(nextPicked) !== JSON.stringify(target.pickedOptions)
    const alreadySameVersion = Boolean(target.frozen && target.frozenVersion === target.currentVersion)
    if (alreadySameVersion && target.reviewStatus === 'done' && !target.lastDispatch && !pickedChanged) {
      return { state, result: { memorial: target } }
    }
    const updated = {
      ...target,
      rev: nextDocRev(target),
      frozen: true,
      frozenAt: alreadySameVersion && typeof target.frozenAt === 'number' && Number.isFinite(target.frozenAt) ? target.frozenAt : now,
      frozenVersion: target.currentVersion,
      reviewStatus: 'done',
      lastDispatch: null,
      pickedOptions: nextPicked,
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'unfreeze') {
    if (opCtx.author === 'agent') {
      throw new OpError('Only a human can unfreeze a memorial', 'forbidden', 403)
    }
    if (!target.frozen) {
      return { state, result: { memorial: target } }
    }
    const updated = {
      ...target,
      rev: nextDocRev(target),
      frozen: false,
      frozenAt: null,
      frozenVersion: null,
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'edit_document') {
    assertNotFrozen(target)
    if (target.kind !== 'doc') throw new OpError('Only a document can be edited')
    if (!Number.isInteger(rawOp.expectedVersion) || rawOp.expectedVersion < 1) {
      throw new OpError('A positive expectedVersion is required')
    }
    if (rawOp.expectedVersion !== target.currentVersion) {
      throw new OpError('Document changed since this edit', 'document_conflict', 409, { currentVersion: target.currentVersion })
    }
    const body = readDocumentBody(rawOp.body)
    const nextTitle = rawOp.title !== undefined ? clampText(rawOp.title, MAX_TITLE_CHARS) : target.title
    if (rawOp.title !== undefined && !nextTitle) throw new OpError('Title cannot be empty')
    const latest = latestRevisionOf(target)
    const bodyChanged = body !== latest.body
    const titleChanged = nextTitle !== target.title
    if (!bodyChanged && !titleChanged) return { state, result: { memorial: target } }
    if (!bodyChanged && titleChanged) {
      const updated = {
        ...target,
        rev: nextDocRev(target),
        title: nextTitle,
        updatedAt: now,
      }
      return { state: replaceMemorial(updated), result: { memorial: updated } }
    }
    const version = target.currentVersion + 1
    const revision = normalizeRevision({
      ...latest,
      version,
      baseVersion: latest.baseVersion ?? target.currentVersion,
      capturedAt: now,
      author: 'user',
      body,
      summary: latest.summary.conclusion === extractFirstLineSummary(latest.body)
        ? { ...latest.summary, conclusion: '' } : latest.summary,
      addressedAnnotations: [],
    }, version)
    const updated = {
      ...target,
      rev: nextDocRev(target),
      title: nextTitle,
      currentVersion: version,
      pickedOptions: {},
      revisions: [...target.revisions, revision].slice(-MAX_REVISIONS),
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'pin_memorial') {
    const nextPinned = rawOp.pinned !== undefined ? Boolean(rawOp.pinned) : !target.pinned
    const others = state.memorials.filter(m => m.id !== target.id)
    const updated = {
      ...target,
      pinned: nextPinned,
      sortOrder: topSortOrderFor(others, nextPinned),
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'update_board') {
    assertNotFrozen(target)
    if (rawOp.expectedBoardUpdatedAt !== undefined && rawOp.expectedBoardUpdatedAt !== (target.board?.updatedAt ?? 0)) {
      throw new OpError('Board changed since this edit', 'board_conflict', 409, { board: target.board })
    }
    const updatedAt = Math.max(now, (target.board?.updatedAt ?? 0) + 1)
    const nextBoard = isRecord(rawOp.board) && normalizeBoard({ ...rawOp.board, updatedAt }, target.title, true)
    if (!nextBoard) throw new OpError('Valid board payload is required')
    const nextBoardPath = target.boardPath || (target.workspacePath ? resolveBoardFilePath(target.workspacePath, target.id, target.title) : '')
    const updated = {
      ...target,
      board: nextBoard,
      ...(nextBoardPath ? { boardPath: nextBoardPath } : {}),
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'patch_board') {
    assertNotFrozen(target)
    const baseBoard = target.board ?? seedBoardFromMemorial(target)
    const patch = isRecord(rawOp.patch) ? rawOp.patch : rawOp
    const nextBoard = applyBoardPatch(baseBoard, patch, Math.max(now, (target.board?.updatedAt ?? 0) + 1))
    const nextBoardPath = target.boardPath || (target.workspacePath ? resolveBoardFilePath(target.workspacePath, target.id, target.title) : '')
    const updated = {
      ...target,
      kind: rawOp.switchToBoard === true ? 'board' : target.kind,
      board: nextBoard,
      ...(nextBoardPath ? { boardPath: nextBoardPath } : {}),
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'set_memorial_kind') {
    const kind = rawOp.kind === 'board' ? 'board' : 'doc'
    if (kind === target.kind) return { state, result: { memorial: target } }
    if (kind === 'doc' && !String(target.revisions.at(-1)?.body ?? '').trim()) {
      throw new OpError('This board has no document body to switch back to')
    }
    const board = kind === 'board' ? (target.board ?? seedBoardFromMemorial(target)) : target.board
    const boardPath = target.boardPath || (board && target.workspacePath ? resolveBoardFilePath(target.workspacePath, target.id, target.title) : '')
    const updated = {
      ...target,
      rev: nextDocRev(target),
      kind,
      ...(board ? { board } : {}),
      ...(boardPath ? { boardPath } : {}),
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'rename_memorial') {
    const title = clampText(rawOp.title, MAX_TITLE_CHARS)
    if (!title) throw new OpError('Title cannot be empty')
    const updated = {
      ...target,
      rev: nextDocRev(target),
      title,
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'set_review_status') {
    if (!REVIEW_STATUSES.includes(rawOp.reviewStatus)) {
      throw new OpError(`reviewStatus must be one of ${REVIEW_STATUSES.join(', ')}`)
    }
    if (rawOp.reviewStatus === 'done') {
      assertReviewed(target, rawOp)
      checkedPicks(target)
    }
    const clearAwaiting = rawOp.reviewStatus !== 'done' && isAwaitingRevision(target)
    const updated = {
      ...target,
      rev: nextDocRev(target),
      reviewStatus: rawOp.reviewStatus,
      ...(clearAwaiting ? { lastDispatch: null } : {}),
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'set_picked_options') {
    const sectionId = clampText(rawOp.sectionId, 120)
    if (!sectionId) throw new OpError('sectionId is required')
    assertReviewed(target, rawOp)
    const nextPicked = checkedPicks(target, { ...target.pickedOptions, [sectionId]: rawOp.optionIds })
    const updated = { ...target, pickedOptions: nextPicked, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'add_annotation') {
    assertNotFrozen(target)
    const shape = normalizeShape(rawOp.shape)
    const note = clampText(rawOp.note, MAX_NOTE_CHARS)
    if (!note && !shape) throw new OpError('note or shape is required')
    const observedVersion = Number.isInteger(rawOp.observedVersion) && rawOp.observedVersion > 0
      ? rawOp.observedVersion
      : target.currentVersion
    const imageAnchor = normalizeImageAnchor(rawOp.imageAnchor)
    const item = normalizeAnnotation({
      id: makeId('ann'),
      shortId: nextShortId(target.annotations),
      observedVersion,
      targetId: rawOp.targetId,
      targetLabel: rawOp.targetLabel,
      quote: rawOp.quote,
      ...(imageAnchor ? { imageAnchor } : {}),
      intent: rawOp.intent,
      note,
      ...(shape ? { shape } : {}),
      state: 'draft',
      enabled: true,
      createdAt: now,
      updatedAt: now,
    }, target.annotations.length)
    const updated = {
      ...target,
      annotations: [...target.annotations, item].slice(-MAX_ANNOTATIONS),
      updatedAt: now,
    }
    return { state: replaceMemorial(updated), result: { memorial: updated, annotation: item } }
  }

  if (action === 'update_annotation') {
    const annId = clampText(rawOp.annotationId, 120)
    const idx = target.annotations.findIndex(a => a.id === annId)
    if (idx < 0) throw new OpError('Annotation not found', 'not_found', 404)
    const prev = target.annotations[idx]
    const nextShape = rawOp.shape !== undefined ? normalizeShape(rawOp.shape) : prev.shape
    const nextNote = rawOp.note !== undefined ? clampText(rawOp.note, MAX_NOTE_CHARS) : prev.note
    if (!nextNote && !nextShape) throw new OpError('note cannot be empty without a shape')
    const nextIntent = rawOp.intent !== undefined && ANNOTATION_INTENTS.includes(rawOp.intent) ? rawOp.intent : prev.intent
    const nextEnabled = rawOp.enabled !== undefined ? Boolean(rawOp.enabled) : prev.enabled
    const nextStateVal = rawOp.state !== undefined && ANNOTATION_STATES.includes(rawOp.state) ? rawOp.state : prev.state
    const nextQuote = rawOp.quote !== undefined ? clampText(rawOp.quote, MAX_QUOTE_CHARS) : prev.quote
    const nextTargetLabel = rawOp.targetLabel !== undefined ? clampText(rawOp.targetLabel, 120) : prev.targetLabel
    const nextImageAnchor = rawOp.imageAnchor !== undefined
      ? (rawOp.imageAnchor === null ? null : normalizeImageAnchor(rawOp.imageAnchor))
      : prev.imageAnchor
    const nextItem = {
      ...prev,
      note: nextNote,
      quote: nextQuote,
      targetLabel: nextTargetLabel,
      intent: nextIntent,
      enabled: nextEnabled,
      state: nextStateVal,
      ...(nextShape ? { shape: nextShape } : {}),
      updatedAt: now,
    }
    delete nextItem.manualOnly
    if (nextImageAnchor) nextItem.imageAnchor = nextImageAnchor
    else delete nextItem.imageAnchor
    const nextAnns = target.annotations.slice()
    nextAnns[idx] = nextItem
    const updated = { ...target, annotations: nextAnns, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated, annotation: nextItem } }
  }

  if (action === 'toggle_annotation') {
    const annId = clampText(rawOp.annotationId, 120)
    const idx = target.annotations.findIndex(a => a.id === annId)
    if (idx < 0) throw new OpError('Annotation not found', 'not_found', 404)
    const prev = target.annotations[idx]
    const nextItem = { ...prev, enabled: !prev.enabled, updatedAt: now }
    const nextAnns = target.annotations.slice()
    nextAnns[idx] = nextItem
    const updated = { ...target, annotations: nextAnns, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated, annotation: nextItem } }
  }

  if (action === 'requeue_annotation') {
    const annId = clampText(rawOp.annotationId, 120)
    const idx = target.annotations.findIndex(a => a.id === annId)
    if (idx < 0) throw new OpError('Annotation not found', 'not_found', 404)
    const prev = target.annotations[idx]
    const nextItem = { ...prev, state: 'draft', enabled: true, updatedAt: now }
    delete nextItem.manualOnly
    const nextAnns = target.annotations.slice()
    nextAnns[idx] = nextItem
    const updated = { ...target, annotations: nextAnns, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated, annotation: nextItem } }
  }

  if (action === 'remove_annotation') {
    const annId = clampText(rawOp.annotationId, 120)
    const nextAnns = target.annotations.filter(a => a.id !== annId)
    if (nextAnns.length === target.annotations.length) {
      return { state, result: { memorial: target, removed: false } }
    }
    const updated = { ...target, annotations: nextAnns, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated, removed: true } }
  }

  if (action === 'clear_draft_annotations') {
    const nextAnns = target.annotations.filter(a => a.state !== 'draft')
    const updated = { ...target, annotations: nextAnns, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  if (action === 'add_attachment') {
    const att = normalizeAttachment(rawOp.attachment ?? rawOp, latestRevisionOf(target)?.attachments?.length ?? 0)
    if (!att) throw new OpError('Valid attachment is required')
    const revisions = target.revisions.slice()
    const last = revisions[revisions.length - 1]
    const existing = last.attachments.find(item => attachmentKey(item) === attachmentKey(att))
    if (existing) return { state, result: { memorial: target, attachment: existing } }
    if (last.attachments.length >= MAX_ATTACHMENTS) throw new OpError(`Attachment limit reached (${MAX_ATTACHMENTS})`, 'attachment_limit', 409)
    revisions[revisions.length - 1] = { ...last, attachments: [...last.attachments, att] }
    const updated = { ...target, rev: nextDocRev(target), revisions, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated, attachment: att } }
  }

  if (action === 'remove_attachment') {
    const attId = clampText(rawOp.attachmentId, 120)
    const revisions = target.revisions.slice()
    const last = revisions[revisions.length - 1]
    revisions[revisions.length - 1] = {
      ...last,
      attachments: last.attachments.filter(a => a.id !== attId),
    }
    const updated = { ...target, rev: nextDocRev(target), revisions, updatedAt: now }
    return { state: replaceMemorial(updated), result: { memorial: updated } }
  }

  throw new OpError(`Unsupported action "${action}"`)
}
