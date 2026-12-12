const CHART_PALETTE = ['#2563eb', '#e11d48', '#d97706', '#059669', '#7c3aed', '#0891b2']

const BOARD_COLOR_MAP = {
  vermilion: { stroke: '#dc2626', fill: 'rgba(220,38,38,0.08)', stickyBg: '#fef2f2', stickyBorder: '#fca5a5', stickyText: '#7f1d1d' },
  amber: { stroke: '#d97706', fill: 'rgba(217,119,6,0.09)', stickyBg: '#fffbeb', stickyBorder: '#fcd34d', stickyText: '#78350f' },
  blue: { stroke: '#2563eb', fill: 'rgba(37,99,235,0.08)', stickyBg: '#eff6ff', stickyBorder: '#93c5fd', stickyText: '#1e3a8a' },
  emerald: { stroke: '#059669', fill: 'rgba(5,150,105,0.08)', stickyBg: '#ecfdf5', stickyBorder: '#6ee7b7', stickyText: '#064e3b' },
  violet: { stroke: '#7c3aed', fill: 'rgba(124,58,237,0.08)', stickyBg: '#f5f3ff', stickyBorder: '#c4b5fd', stickyText: '#4c1d95' },
  slate: { stroke: '#64748b', fill: 'rgba(100,116,139,0.08)', stickyBg: '#f8fafc', stickyBorder: '#cbd5e1', stickyText: '#1e293b' },
}

const CALLOUT_LABELS = {
  en: { note: 'Note', tip: 'Tip', warning: 'Warning', important: 'Important', caution: 'Caution' },
  zh: { note: '说明', tip: '建议', warning: '注意', important: '重点', caution: '警示' },
}

const INTENT_LABELS = {
  en: { fix: 'Revise', spec: 'Spec', evidence: 'Evidence', question: 'Question' },
  zh: { fix: '修改', spec: '口径', evidence: '补证', question: '追问' },
}

const STATUS_LABELS = {
  en: { done: 'Reviewed', 'needs-decision': 'Needs Decision', unread: 'Pending' },
  zh: { done: '已阅毕', 'needs-decision': '待决策', unread: '待阅' },
}

const EXPORT_STRINGS = {
  en: {
    boardKind: 'Spatial Board',
    docKind: 'Memorial Brief',
    version: 'Version',
    status: 'Status',
    updated: 'Updated',
    nodes: 'Items',
    summary: 'Summary',
    impact: 'Impact',
    unverified: 'Unverified',
    decisions: 'Decisions',
    decisionOptionsTitle: 'Options',
    decisionDefaultPrompt: 'Choose the preferred option',
    recommended: 'Recommended',
    evidence: 'Verification Evidence',
    annotations: 'Annotations',
    connections: 'Connections',
    ungrouped: 'Items',
    sticky: 'Note',
    image: 'Image',
    canvas: 'Canvas',
    themeLight: 'Light',
    themeDark: 'Dark',
    toggleTheme: 'Toggle theme',
    exportedBy: 'Exported from Memorial',
    verified: 'Verified',
    failed: 'Failed',
    frozen: 'Frozen',
    attachments: 'Attachments & References',
    revisionNotes: 'Revision Notes',
    attImage: 'Image',
    attFile: 'File',
    attCanvas: 'Canvas',
    attPlan: 'Plan',
    attDiff: 'Changes',
    introHeading: 'Overview',
  },
  zh: {
    boardKind: '空间白板',
    docKind: '奏折简报',
    version: '版本',
    status: '状态',
    updated: '更新时间',
    nodes: '条目',
    summary: '核心结论',
    impact: '影响范围',
    unverified: '未验证项',
    decisions: '待拍板决策',
    decisionOptionsTitle: '待选方案',
    decisionDefaultPrompt: '请选择倾向的方案',
    recommended: '推荐',
    evidence: '验证证据',
    annotations: '朱批批注',
    connections: '连线关系',
    ungrouped: '画布内容',
    sticky: '便签',
    image: '图片',
    canvas: '画布',
    themeLight: '浅色',
    themeDark: '深色',
    toggleTheme: '切换主题',
    exportedBy: '由奏折导出',
    verified: '已验证',
    failed: '失败',
    frozen: '已冻结',
    attachments: '附件与关联材料',
    revisionNotes: '本版修订回应',
    attImage: '图片',
    attFile: '文件',
    attCanvas: '画布',
    attPlan: '计划',
    attDiff: '改动摘要',
    introHeading: '导语与摘要',
  },
}

const LOCAL_PATH_RE = /^(?:file:\/\/|\/(?:Users|home|var|tmp|private|etc|opt|mnt|Volumes|root|srv|repo)\/|[A-Za-z]:[\\/]|\\\\|\/memorial\/asset\b|\/api\/file\b)/i

function stringsFor(locale) {
  return locale === 'zh' ? EXPORT_STRINGS.zh : EXPORT_STRINGS.en
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeXmlAttr(value) {
  return escapeHtml(value).replace(/\n/g, '&#10;')
}

export function sanitizeFileName(title, fallback = 'memorial') {
  const clean = String(title ?? '')
    .replace(/[\\/:*?"<>|\r\n\t]+/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64)
  return clean || fallback
}

export function sanitizeExportPath(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  if (/^data:image\//i.test(s)) return s
  if (/^https?:\/\//i.test(s)) return s
  if (s.startsWith('/memorial/asset') || s.startsWith('/api/file')) {
    try {
      const u = new URL(s, 'http://local.invalid')
      const p = u.searchParams.get('path') || ''
      return sanitizeExportPath(p)
    } catch {
      return ''
    }
  }
  const normalized = s.replace(/\\/g, '/')
  if (LOCAL_PATH_RE.test(s) || normalized.startsWith('/')) {
    const parts = normalized.split('/').filter(Boolean)
    return parts[parts.length - 1] || ''
  }
  return s
}

function isLocalOnlyRef(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return true
  if (/^data:image\//i.test(s)) return false
  if (/^https?:\/\//i.test(s)) return false
  return true
}

function isSafeHref(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  if (/^(?:javascript|vbscript|data):/i.test(s)) return ''
  if (LOCAL_PATH_RE.test(s)) return ''
  if (/^(?:https?:\/\/|mailto:|#)/i.test(s)) return s
  return ''
}

function stripLeadingH1(markdown, title = '') {
  const src = String(markdown ?? '').replace(/\r\n?/g, '\n')
  const match = /^(?:[ \t]*\n)* {0,3}#[ \t]+([^\n]+)(?:\n|$)/.exec(src)
  if (!match) return src
  const heading = match[1].trim()
  return heading === title || heading.replace(/\*\*/g, '') === title
    ? src.slice(match[0].length)
    : src
}

function sanitizeMarkdownBody(raw) {
  const text = String(raw ?? '').replace(/\r\n?/g, '\n')
  const lines = text.split('\n')
  let fence = null
  const out = []
  for (const line of lines) {
    const fm = /^ {0,3}(`{3,}|~{3,})/.exec(line)
    if (fm) {
      if (!fence) fence = fm[1][0]
      else if (line.trim().startsWith(fence.repeat(3))) fence = null
      out.push(line)
      continue
    }
    if (fence) {
      out.push(line)
      continue
    }
    const cleaned = line
      .replace(/!\[([^\]]*)\]\(([^)\n]+)\)/g, (_all, alt, target) => {
        const cleanUrl = sanitizeExportPath(target.split(/\s+/)[0] || '')
        return cleanUrl ? `![${alt}](${cleanUrl})` : (alt ? `[${alt}]` : '')
      })
      .replace(/(?<!!)\[([^\]]+)\]\(([^)\n]+)\)/g, (all, label, target) => {
        const url = target.trim().split(/\s+/)[0] || ''
        if (LOCAL_PATH_RE.test(url)) return label
        return all
      })
    out.push(cleaned)
  }
  return out.join('\n').trim()
}

function formatExportDate(ts) {
  const n = Number(ts)
  if (!Number.isFinite(n) || n <= 0) return ''
  const d = new Date(n)
  const pad = v => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function pickRevision(memorial, version) {
  const revisions = Array.isArray(memorial?.revisions) ? memorial.revisions : []
  if (revisions.length === 0) return null
  if (Number.isInteger(version)) {
    const exact = revisions.find(r => r.version === version)
    if (exact) return exact
  }
  const cur = revisions.find(r => r.version === memorial?.currentVersion)
  return cur ?? revisions[revisions.length - 1]
}

function nodeBounds(n, nodeById) {
  if (!n) return { x: 0, y: 0, w: 0, h: 0 }
  if (n.type === 'freehand' && Array.isArray(n.points) && n.points.length > 0) {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const pt of n.points) {
      if (!Array.isArray(pt) || pt.length < 2) continue
      minX = Math.min(minX, pt[0])
      minY = Math.min(minY, pt[1])
      maxX = Math.max(maxX, pt[0])
      maxY = Math.max(maxY, pt[1])
    }
    if (Number.isFinite(minX)) return { x: minX, y: minY, w: Math.max(8, maxX - minX), h: Math.max(8, maxY - minY) }
  }
  if (n.type === 'arrow' || n.type === 'line') {
    const seg = resolveConnectorSegment(n, nodeById)
    if (seg) {
      const minX = Math.min(seg.x1, seg.x2)
      const minY = Math.min(seg.y1, seg.y2)
      return { x: minX, y: minY, w: Math.max(8, Math.abs(seg.x2 - seg.x1)), h: Math.max(8, Math.abs(seg.y2 - seg.y1)) }
    }
  }
  return {
    x: Number(n.x) || 0,
    y: Number(n.y) || 0,
    w: Math.max(16, Number(n.w) || 120),
    h: Math.max(16, Number(n.h) || 60),
  }
}

function resolveConnectorSegment(n, nodeById) {
  let x1 = Array.isArray(n.points?.[0]) ? n.points[0][0] : (Number(n.x) || 0)
  let y1 = Array.isArray(n.points?.[0]) ? n.points[0][1] : (Number(n.y) || 0)
  let x2 = Array.isArray(n.points?.[1]) ? n.points[1][0] : (x1 + (Number(n.w) || 120))
  let y2 = Array.isArray(n.points?.[1]) ? n.points[1][1] : (y1 + (Number(n.h) || 0))
  const fromNode = n.fromBinding?.nodeId ? nodeById?.get(n.fromBinding.nodeId) : null
  const toNode = n.toBinding?.nodeId ? nodeById?.get(n.toBinding.nodeId) : null
  if (fromNode) {
    x1 = (Number(fromNode.x) || 0) + (Number(fromNode.w) || 120) / 2
    y1 = (Number(fromNode.y) || 0) + (Number(fromNode.h) || 60) / 2
  }
  if (toNode) {
    x2 = (Number(toNode.x) || 0) + (Number(toNode.w) || 120) / 2
    y2 = (Number(toNode.y) || 0) + (Number(toNode.h) || 60) / 2
  }
  return { x1, y1, x2, y2 }
}

function isContainedInFrame(node, frame) {
  if (!node || !frame || node.id === frame.id || node.type === 'frame') return false
  if (node.type === 'arrow' || node.type === 'line' || node.type === 'freehand') return false
  const cx = (Number(node.x) || 0) + (Number(node.w) || 0) / 2
  const cy = (Number(node.y) || 0) + (Number(node.h) || 0) / 2
  const fx = Number(frame.x) || 0
  const fy = Number(frame.y) || 0
  const fw = Number(frame.w) || 0
  const fh = Number(frame.h) || 0
  return cx >= fx && cx <= fx + fw && cy >= fy && cy <= fy + fh
}

function boardNodeLabel(n, s) {
  if (!n) return ''
  if (n.type === 'frame') return n.title || 'Frame'
  if (n.type === 'markdown') return n.title || (n.text || '').split('\n')[0]?.slice(0, 48) || 'Card'
  if (n.type === 'canvas') return n.title || sanitizeExportPath(n.path) || s.canvas
  if (n.type === 'sticky') return (n.text || '').split('\n')[0]?.slice(0, 48) || s.sticky
  if (n.type === 'text') return (n.text || '').split('\n')[0]?.slice(0, 48) || 'Text'
  if (n.type === 'image') return n.caption || n.alt || sanitizeExportPath(n.path) || s.image
  if (n.type === 'rect' || n.type === 'ellipse') return n.label || n.type
  return n.type
}

function stripInlineMdTitle(raw) {
  return String(raw ?? '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function splitMarkdownChapters(cleanBody, introTitle) {
  const src = String(cleanBody ?? '').replace(/\r\n?/g, '\n').trim()
  if (!src) return []
  const lines = src.split('\n')
  const markers = []
  let fence = null
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const fm = /^ {0,3}(`{3,}|~{3,})/.exec(line)
    if (fm) {
      if (!fence) fence = fm[1][0]
      else if (line.trim().startsWith(fence.repeat(3))) fence = null
      continue
    }
    if (fence) continue
    const hm = /^ {0,3}(#{2,3})[ \t]+(.+?)[ \t]*#*$/.exec(line)
    if (hm) markers.push({ lineIdx: i, level: hm[1].length, rawTitle: hm[2].trim() })
  }
  const h2Markers = markers.filter(m => m.level === 2)
  const h3Markers = markers.filter(m => m.level === 3)
  const chosen = h2Markers.length > 0 ? h2Markers : (h3Markers.length >= 2 ? h3Markers : [])
  if (chosen.length === 0) {
    return [{ id: 'body-main', title: introTitle, markdown: src, isIntro: true }]
  }
  const out = []
  const introText = lines.slice(0, chosen[0].lineIdx).join('\n').trim()
  if (introText) {
    out.push({ id: 'body-intro', title: introTitle, markdown: introText, isIntro: true })
  }
  for (let idx = 0; idx < chosen.length; idx += 1) {
    const start = chosen[idx].lineIdx
    const end = idx + 1 < chosen.length ? chosen[idx + 1].lineIdx : lines.length
    const block = lines.slice(start, end).join('\n').trim()
    if (!block) continue
    out.push({
      id: `body-h-${idx}`,
      title: stripInlineMdTitle(chosen[idx].rawTitle) || chosen[idx].rawTitle,
      markdown: block,
      isIntro: false,
    })
  }
  return out
}

function hasSummaryFallback(summary) {
  return Boolean(summary && (summary.conclusion || summary.impact || summary.unverified))
}

function extractDocBodyChapters(memorial, revision, locale) {
  const s = stringsFor(locale)
  const rawBody = stripLeadingH1(revision?.body || '', memorial?.title || '')
  const cleanBody = sanitizeMarkdownBody(rawBody)
  const chapters = cleanBody
    ? splitMarkdownChapters(cleanBody, s.introHeading)
    : (hasSummaryFallback(revision?.summary)
      ? [{ id: 'body-summary', title: s.summary, isSummaryFallback: true, isIntro: true }]
      : [])
  const sections = Array.isArray(revision?.sections) ? revision.sections : []
  for (const sec of sections) {
    if (!sec || sec.type !== 'markdown' || !sec.body) continue
    if (!cleanBody || !cleanBody.includes(sec.body.slice(0, 40))) {
      const secBody = sanitizeMarkdownBody(sec.body)
      chapters.push({
        id: `sec-md-${sec.id}`,
        title: sec.title || 'Section',
        markdown: `## ${sec.title || 'Section'}\n\n${secBody}`,
        sectionTitle: sec.title || '',
        sectionBody: secBody,
        isExtraSection: true,
        isIntro: false,
      })
    }
  }
  return { cleanBody, chapters }
}

function collectDocEvidenceGroups(revision, cleanBody, s) {
  const evidence = Array.isArray(revision?.evidence) ? revision.evidence : []
  if (evidence.length === 0) return []
  const sections = Array.isArray(revision?.sections) ? revision.sections : []
  const groups = []
  let hasExplicit = false
  for (const sec of sections) {
    if (!sec || sec.type !== 'evidence-list') continue
    hasExplicit = true
    const idSet = new Set(sec.evidenceIds ?? [])
    const items = idSet.size > 0 ? evidence.filter(e => idSet.has(e.id)) : evidence
    if (items.length > 0) groups.push({ title: sec.title || s.evidence, items })
  }
  if (!hasExplicit && (!cleanBody || !cleanBody.includes(String(evidence[0]?.claim || '').slice(0, 32)))) {
    groups.push({ title: s.evidence, items: evidence })
  }
  return groups
}

function resolveExportSelection(opts = {}) {
  const sec = opts?.sections && typeof opts.sections === 'object' ? opts.sections : null
  const pick = (key, fallback = true) => (sec && key in sec ? Boolean(sec[key]) : fallback)
  let bodyChapterSet = null
  if (opts?.bodyChapterIds instanceof Set) {
    bodyChapterSet = opts.bodyChapterIds
  } else if (Array.isArray(opts?.bodyChapterIds)) {
    bodyChapterSet = new Set(opts.bodyChapterIds)
  }
  return {
    meta: pick('meta', true),
    body: pick('body', true),
    comparisons: pick('comparisons', true),
    evidence: pick('evidence', true),
    decisions: pick('decisions', opts?.includeDecisions !== false),
    annotations: pick('annotations', opts?.includeAnnotations !== false),
    attachments: pick('attachments', true),
    revisionNotes: pick('revisionNotes', true),
    boardMap: pick('boardMap', true),
    boardCards: pick('boardCards', true),
    boardStickies: pick('boardStickies', true),
    boardShapes: pick('boardShapes', true),
    boardConnections: pick('boardConnections', true),
    bodyChapterSet,
  }
}

function filterBoardNodes(nodes, sel) {
  if (!Array.isArray(nodes) || nodes.length === 0) return []
  const keptNonFrames = nodes.filter(n => {
    if (!n || n.type === 'frame') return false
    if (n.type === 'markdown' || n.type === 'text' || n.type === 'image' || n.type === 'canvas') return sel.boardCards
    if (n.type === 'sticky') return sel.boardStickies
    if (n.type === 'rect' || n.type === 'ellipse' || n.type === 'freehand') return sel.boardShapes
    if (n.type === 'arrow' || n.type === 'line') return sel.boardConnections
    return sel.boardCards
  })
  const keptIds = new Set(keptNonFrames.map(n => n.id))
  const keptFrames = nodes.filter(n => {
    if (!n || n.type !== 'frame') return false
    if (sel.boardCards) return true
    return keptNonFrames.some(child => isContainedInFrame(child, n))
  })
  for (const frame of keptFrames) keptIds.add(frame.id)
  return nodes.filter(n => n && keptIds.has(n.id))
}

function formatAttachmentKind(kind, s) {
  if (kind === 'image') return s.attImage
  if (kind === 'canvas') return s.attCanvas
  if (kind === 'plan') return s.attPlan
  if (kind === 'diff') return s.attDiff
  return s.attFile
}

function collectAddressedItems(memorial, revision) {
  if (!revision || revision.version <= 1) return []
  const refs = Array.isArray(revision.addressedAnnotations) ? revision.addressedAnnotations : []
  if (refs.length === 0) return []
  const anns = Array.isArray(memorial?.annotations) ? memorial.annotations : []
  return refs.map(ref => {
    const matched = anns.find(a => a && a.id === ref.id)
    return {
      id: ref.id,
      shortId: ref.shortId || matched?.shortId || 'Z',
      note: matched?.note || '',
      quote: matched?.quote || '',
      targetLabel: matched?.targetLabel || '',
    }
  })
}

export function inspectExportSections(memorial, opts = {}) {
  const locale = opts.locale === 'zh' ? 'zh' : 'en'
  const s = stringsFor(locale)
  if (!memorial) return { kind: 'doc', sections: [], bodyChapters: [] }
  if (memorial.kind === 'board') {
    const nodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
    const cardCount = nodes.filter(n => ['markdown', 'text', 'image', 'canvas'].includes(n?.type)).length
    const stickyCount = nodes.filter(n => n?.type === 'sticky').length
    const shapeCount = nodes.filter(n => ['rect', 'ellipse', 'freehand'].includes(n?.type)).length
    const connCount = nodes.filter(n => n?.type === 'arrow' || n?.type === 'line').length
    return {
      kind: 'board',
      sections: [
        { id: 'meta', count: 1, empty: false },
        { id: 'boardMap', count: nodes.length, empty: nodes.length === 0 },
        { id: 'boardCards', count: cardCount, empty: cardCount === 0 },
        { id: 'boardStickies', count: stickyCount, empty: stickyCount === 0 },
        { id: 'boardShapes', count: shapeCount, empty: shapeCount === 0 },
        { id: 'boardConnections', count: connCount, empty: connCount === 0 },
      ],
      bodyChapters: [],
    }
  }
  const revision = pickRevision(memorial, opts.version)
  const version = revision?.version ?? memorial.currentVersion ?? 1
  const { cleanBody, chapters } = extractDocBodyChapters(memorial, revision, locale)
  const sections = Array.isArray(revision?.sections) ? revision.sections : []
  const compCount = sections.filter(sec => sec?.type === 'comparison' && Array.isArray(sec.candidates) && sec.candidates.length > 0).length
  const evGroups = collectDocEvidenceGroups(revision, cleanBody, s)
  const evCount = evGroups.reduce((sum, g) => sum + g.items.length, 0)
  const decCount = sections.filter(sec => sec?.type === 'decision' && Array.isArray(sec.options) && sec.options.length > 0).length
  const annCount = (memorial.annotations ?? []).filter(a => a && a.observedVersion === version).length
  const attCount = Array.isArray(revision?.attachments) ? revision.attachments.length : 0
  const revNoteCount = collectAddressedItems(memorial, revision).length
  return {
    kind: 'doc',
    sections: [
      { id: 'meta', count: 1, empty: false },
      { id: 'revisionNotes', count: revNoteCount, empty: revNoteCount === 0 },
      { id: 'body', count: chapters.length, empty: chapters.length === 0 },
      { id: 'comparisons', count: compCount, empty: compCount === 0 },
      { id: 'evidence', count: evCount, empty: evCount === 0 },
      { id: 'attachments', count: attCount, empty: attCount === 0 },
      { id: 'decisions', count: decCount, empty: decCount === 0 },
      { id: 'annotations', count: annCount, empty: annCount === 0 },
    ],
    bodyChapters: chapters.map(ch => ({ id: ch.id, title: ch.title, isIntro: Boolean(ch.isIntro) })),
  }
}

function buildBoardMarkdown(memorial, opts = {}) {
  const locale = opts.locale === 'zh' ? 'zh' : 'en'
  const s = stringsFor(locale)
  const sel = resolveExportSelection(opts)
  const allNodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
  const nodeById = new Map(allNodes.map(n => [n.id, n]))
  const nodes = filterBoardNodes(allNodes, sel)
  const title = memorial?.title || 'Board'
  const statusMap = STATUS_LABELS[locale]
  const statusLabel = statusMap[memorial?.reviewStatus] || statusMap.unread
  const updated = formatExportDate(memorial?.board?.updatedAt || memorial?.updatedAt)
  const lines = []
  if (sel.meta) {
    lines.push(`# ${title}`, '')
    const metaParts = [s.boardKind, `${s.status}: ${statusLabel}`, `${s.nodes}: ${nodes.length}`]
    if (memorial?.frozen) metaParts.push(s.frozen)
    if (updated) metaParts.push(`${s.updated}: ${updated}`)
    lines.push(`> ${metaParts.join(' · ')}`, '')
  }

  const frames = nodes
    .filter(n => n.type === 'frame')
    .toSorted((a, b) => (a.y - b.y) || (a.x - b.x))
  const contentNodes = nodes
    .filter(n => ['markdown', 'sticky', 'text', 'image', 'canvas', 'rect', 'ellipse'].includes(n.type))
    .toSorted((a, b) => (a.y - b.y) || (a.x - b.x))
  const connectors = sel.boardConnections
    ? nodes.filter(n => (n.type === 'arrow' || n.type === 'line') && (n.fromBinding?.nodeId || n.toBinding?.nodeId || n.label))
    : []

  const assigned = new Set()
  const renderNodeMd = n => {
    const out = []
    if (n.type === 'markdown') {
      if (n.title) out.push(`### ${n.title}`, '')
      if (n.text) out.push(sanitizeMarkdownBody(n.text), '')
    } else if (n.type === 'sticky') {
      const body = String(n.text || '').trim().split('\n').map(l => `> ${l}`).join('\n')
      if (body) out.push(`> **${s.sticky}**`, body, '')
    } else if (n.type === 'text') {
      const txt = String(n.text || '').trim()
      if (txt) out.push(txt, '')
    } else if (n.type === 'image') {
      const label = n.caption || n.alt || sanitizeExportPath(n.path) || s.image
      out.push(`- **${s.image}**: ${label}`, '')
    } else if (n.type === 'canvas') {
      const label = n.title || sanitizeExportPath(n.path) || s.canvas
      out.push(`- **${s.canvas}**: ${label}`, '')
    } else if ((n.type === 'rect' || n.type === 'ellipse') && n.label) {
      out.push(`- ${n.label}`, '')
    }
    return out
  }

  for (const frame of frames) {
    const children = contentNodes.filter(n => !assigned.has(n.id) && isContainedInFrame(n, frame))
    for (const c of children) assigned.add(c.id)
    if (children.length === 0 && !sel.boardCards) continue
    lines.push(`## ${frame.title || 'Frame'}`, '')
    for (const c of children) lines.push(...renderNodeMd(c))
  }

  const remaining = contentNodes.filter(n => !assigned.has(n.id))
  if (remaining.length > 0) {
    if (frames.length > 0) lines.push(`## ${s.ungrouped}`, '')
    for (const c of remaining) lines.push(...renderNodeMd(c))
  }

  if (connectors.length > 0) {
    lines.push(`## ${s.connections}`, '')
    for (const c of connectors) {
      const fromNode = c.fromBinding?.nodeId ? nodeById.get(c.fromBinding.nodeId) : null
      const toNode = c.toBinding?.nodeId ? nodeById.get(c.toBinding.nodeId) : null
      const fromLabel = fromNode ? boardNodeLabel(fromNode, s) : '?'
      const toLabel = toNode ? boardNodeLabel(toNode, s) : '?'
      const arrow = c.type === 'line' ? '—' : '→'
      const note = c.label ? `: ${c.label}` : ''
      lines.push(`- **${fromLabel}** ${arrow} **${toLabel}**${note}`)
    }
    lines.push('')
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function buildExportMarkdown(memorial, opts = {}) {
  if (!memorial) return ''
  if (memorial.kind === 'board') return buildBoardMarkdown(memorial, opts)
  const locale = opts.locale === 'zh' ? 'zh' : 'en'
  const s = stringsFor(locale)
  const sel = resolveExportSelection(opts)
  const revision = pickRevision(memorial, opts.version)
  const version = revision?.version ?? memorial.currentVersion ?? 1
  const statusMap = STATUS_LABELS[locale]
  const statusLabel = statusMap[memorial.reviewStatus] || statusMap.unread
  const updated = formatExportDate(revision?.capturedAt || memorial.updatedAt)

  const parts = []
  if (sel.meta) {
    parts.push(`# ${memorial.title || 'Memorial'}`)
    const meta = [`v${version}`, statusLabel]
    if (memorial.frozen) meta.push(s.frozen)
    if (updated) meta.push(updated)
    parts.push(`> ${meta.join(' · ')}`)
  }

  if (sel.revisionNotes) {
    const addressed = collectAddressedItems(memorial, revision)
    if (addressed.length > 0) {
      const noteLines = addressed.map(item => {
        const detail = item.note || item.quote
        return detail ? `- **${item.shortId}**: ${detail}` : `- **${item.shortId}**`
      })
      parts.push(`## ${s.revisionNotes}\n\n${noteLines.join('\n')}`)
    }
  }

  const { cleanBody, chapters } = extractDocBodyChapters(memorial, revision, locale)
  if (sel.body && chapters.length > 0) {
    const selectedChapters = sel.bodyChapterSet
      ? chapters.filter(ch => sel.bodyChapterSet.has(ch.id))
      : chapters
    for (const ch of selectedChapters) {
      if (ch.isSummaryFallback && revision?.summary) {
        const sumLines = []
        if (revision.summary.conclusion) sumLines.push(`## ${s.summary}`, '', revision.summary.conclusion)
        if (revision.summary.impact) sumLines.push('', `**${s.impact}**: ${revision.summary.impact}`)
        if (revision.summary.unverified) sumLines.push('', `**${s.unverified}**: ${revision.summary.unverified}`)
        if (sumLines.length > 0) parts.push(sumLines.join('\n').trim())
      } else if (ch.markdown) {
        parts.push(ch.markdown)
      }
    }
  }

  const sections = Array.isArray(revision?.sections) ? revision.sections : []
  if (sel.comparisons) {
    for (const sec of sections) {
      if (!sec || sec.type !== 'comparison' || !Array.isArray(sec.candidates) || sec.candidates.length === 0) continue
      const dims = Array.isArray(sec.dimensions) ? sec.dimensions : []
      const header = ['Option', 'Summary', ...dims]
      const tbl = [
        `| ${header.join(' | ')} |`,
        `| ${header.map(() => '---').join(' | ')} |`,
        ...sec.candidates.map(c => {
          const cells = [c.title || '', c.summary || '', ...dims.map((_, idx) => c.cells?.[idx] ?? '')]
          return `| ${cells.map(v => String(v).replace(/\|/g, '\\|').replace(/\n/g, '<br>')).join(' | ')} |`
        }),
      ]
      parts.push(`## ${sec.title || 'Comparison'}\n\n${tbl.join('\n')}`)
    }
  }

  if (sel.evidence) {
    const evGroups = collectDocEvidenceGroups(revision, cleanBody, s)
    for (const group of evGroups) {
      const lines = group.items.map(e => {
        const badge = e.status === 'verified' ? `[${s.verified}]` : (e.status === 'failed' ? `[${s.failed}]` : `[${s.unverified}]`)
        const detail = e.detail ? ` — ${e.detail}` : ''
        const src = e.sourcePath ? ` (${sanitizeExportPath(e.sourcePath)})` : ''
        return `- ${badge} ${e.claim}${detail}${src}`
      })
      parts.push(`## ${group.title}\n\n${lines.join('\n')}`)
    }
  }

  if (sel.attachments) {
    const attachments = Array.isArray(revision?.attachments) ? revision.attachments : []
    if (attachments.length > 0) {
      const attLines = attachments.map(att => {
        const kindLabel = formatAttachmentKind(att.kind, s)
        const cleanPath = att.path ? sanitizeExportPath(att.path) : ''
        const label = att.label || cleanPath || kindLabel
        const pathSuffix = cleanPath && cleanPath !== label ? ` (\`${cleanPath}\`)` : ''
        const descSuffix = att.description ? ` — ${att.description}` : ''
        return `- **${kindLabel}**: ${label}${pathSuffix}${descSuffix}`
      })
      parts.push(`## ${s.attachments}\n\n${attLines.join('\n')}`)
    }
  }

  if (sel.decisions) {
    const decisionSections = sections.filter(sec => sec?.type === 'decision' && Array.isArray(sec.options) && sec.options.length > 0)
    if (decisionSections.length > 0) {
      const decBlocks = [`## ${s.decisions}`]
      for (const sec of decisionSections) {
        const picked = new Set(Array.isArray(memorial.pickedOptions?.[sec.id]) ? memorial.pickedOptions[sec.id] : [])
        const rawTitle = typeof sec.title === 'string' ? sec.title.trim() : ''
        const secTitle = !rawTitle || rawTitle.toLowerCase() === 'options' ? s.decisionOptionsTitle : rawTitle
        const rawPrompt = typeof sec.prompt === 'string' ? sec.prompt.trim() : ''
        const secPrompt = rawPrompt && rawPrompt.toLowerCase() === 'choose the preferred option' ? s.decisionDefaultPrompt : rawPrompt
        if (secTitle) decBlocks.push(`### ${secTitle}`)
        if (secPrompt) decBlocks.push(secPrompt)
        const optLines = sec.options.map(opt => {
          const mark = picked.has(opt.id) ? 'x' : ' '
          const rec = opt.recommended ? ` (${s.recommended})` : ''
          const desc = opt.description ? ` — ${opt.description}` : ''
          return `- [${mark}] **${opt.title}**${rec}${desc}`
        })
        decBlocks.push(optLines.join('\n'))
      }
      parts.push(decBlocks.join('\n\n'))
    }
  }

  if (sel.annotations) {
    const anns = (memorial.annotations ?? []).filter(a => a && a.observedVersion === version)
    if (anns.length > 0) {
      const intents = INTENT_LABELS[locale]
      const annLines = [`## ${s.annotations}`]
      for (const ann of anns) {
        const tag = intents[ann.intent] || ann.intent || ''
        const head = `### ${ann.shortId || 'Note'}${tag ? ` · ${tag}` : ''}${ann.targetLabel ? ` — ${ann.targetLabel}` : ''}`
        const body = []
        if (ann.quote) body.push(`> ${ann.quote.replace(/\n/g, '\n> ')}`)
        if (ann.note) body.push(ann.note)
        annLines.push([head, ...body].join('\n\n'))
      }
      parts.push(annLines.join('\n\n'))
    }
  }

  return parts.filter(Boolean).join('\n\n').replace(/\n{3,}/g, '\n\n').trim()
}

function measureTextPx(str, fontSize = 12.5) {
  const scale = fontSize / 12.5
  let w = 0
  for (const ch of String(str ?? '')) {
    if (/[\u2e80-\uffff]/.test(ch)) w += 13.4
    else if (ch === ' ') w += 4.2
    else if (/[ilI1|!.,;:'`()[\]]/.test(ch)) w += 4.6
    else if (/[MW@#%&+=~]/.test(ch)) w += 10.6
    else if (/[A-Z]/.test(ch)) w += 8.8
    else w += 7.6
  }
  return w * scale
}

function wrapLabel(label, maxPx = 168, maxLines = 2, fontSize = 12.5) {
  const rawParagraphs = String(label ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .split('\n')
    .map(part => part.trim())
    .filter(Boolean)
  if (rawParagraphs.length === 0) return ['']
  const out = []
  const breakRe = /[\s/:,，、;；·|\-–—(（]/
  const pushWrapped = text => {
    let rest = text
    while (rest && out.length < maxLines) {
      if (measureTextPx(rest, fontSize) <= maxPx) {
        out.push(rest)
        rest = ''
        break
      }
      const remainingSlots = maxLines - out.length
      if (remainingSlots === 1) {
        let cut = rest
        while (cut.length > 1 && measureTextPx(`${cut}…`, fontSize) > maxPx) cut = cut.slice(0, -1)
        out.push(`${cut.trimEnd()}…`)
        rest = ''
        break
      }
      const totalPx = measureTextPx(rest, fontSize)
      const target = Math.min(maxPx, Math.max(maxPx * 0.62, totalPx / remainingSlots))
      const chars = [...rest]
      let acc = ''
      let idx = 0
      let lastBreak = -1
      while (idx < chars.length && measureTextPx(acc + chars[idx], fontSize) <= target) {
        acc += chars[idx]
        if (breakRe.test(chars[idx]) && measureTextPx(acc, fontSize) >= target * 0.45) {
          lastBreak = idx + 1
        }
        idx += 1
      }
      if (idx === 0) idx = 1
      const splitAt = lastBreak > 0 && lastBreak < chars.length ? lastBreak : idx
      const head = chars.slice(0, splitAt).join('').trim()
      out.push(head || chars[0])
      rest = chars.slice(splitAt).join('').trim()
    }
  }
  for (const para of rawParagraphs) {
    if (out.length >= maxLines) break
    pushWrapped(para)
  }
  return out.length > 0 ? out : ['']
}

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t
  const u2 = u * u
  const t2 = t * t
  const a = u2 * u
  const b = 3 * u2 * t
  const c = 3 * u * t2
  const d = t2 * t
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  }
}

function rectOverlapArea(a, b, margin = 0) {
  const ox = Math.min(a.x + a.w + margin, b.x + b.w) - Math.max(a.x - margin, b.x)
  if (ox <= 0) return 0
  const oy = Math.min(a.y + a.h + margin, b.y + b.h) - Math.max(a.y - margin, b.y)
  if (oy <= 0) return 0
  return ox * oy
}

function segmentIntersectsRect(x1, y1, x2, y2, r, margin = 6) {
  const minX = Math.min(x1, x2)
  const maxX = Math.max(x1, x2)
  const minY = Math.min(y1, y2)
  const maxY = Math.max(y1, y2)
  const rx1 = r.x - margin
  const ry1 = r.y - margin
  const rx2 = r.x + r.w + margin
  const ry2 = r.y + r.h + margin
  if (maxX < rx1 || minX > rx2 || maxY < ry1 || minY > ry2) return false
  for (let s = 1; s < 16; s += 1) {
    const t = s / 16
    const px = x1 + (x2 - x1) * t
    const py = y1 + (y2 - y1) * t
    if (px >= rx1 && px <= rx2 && py >= ry1 && py <= ry2) return true
  }
  return false
}

function parseSimpleMermaidFlow(code) {
  const lines = String(code ?? '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('%%'))
  if (lines.length === 0) return null
  const head = /^(?:flowchart|graph)\s+(LR|RL|TD|TB|BT)\b/i.exec(lines[0])
  if (!head) return null
  const dir = head[1].toUpperCase()
  const horizontal = dir === 'LR' || dir === 'RL'
  const reversed = dir === 'RL' || dir === 'BT'
  const nodes = new Map()
  const rawEdges = []
  const nodeRe = /^([A-Za-z0-9_.-]+)\s*(?:\[(?:"([^"]+)"|([^"\]]+))\]|\((?:"([^"]+)"|([^")]+))\)|\{(?:"([^"]+)"|([^"}]+))\})?$/
  const parseNode = raw => {
    const s = raw.trim()
    const m = nodeRe.exec(s)
    if (!m) return null
    const id = m[1]
    const rectLabel = m[2] ?? m[3]
    const roundLabel = m[4] ?? m[5]
    const diamondLabel = m[6] ?? m[7]
    const explicitLabel = rectLabel ?? roundLabel ?? diamondLabel
    const label = (explicitLabel ?? id).trim()
    const shape = diamondLabel !== undefined ? 'diamond' : (roundLabel !== undefined ? 'round' : 'rect')
    const wrapped = wrapLabel(label, 184, 3, 12.5)
    const maxLineW = Math.max(...wrapped.map(l => measureTextPx(l, 12.5)))
    const nw = Math.max(108, Math.min(224, Math.ceil(maxLineW + 32)))
    const nh = Math.max(42, wrapped.length * 17 + 24)
    if (!nodes.has(id) || explicitLabel !== undefined) {
      nodes.set(id, { id, label, lines: wrapped, shape, w: nw, h: nh })
    }
    return id
  }
  const edgePatterns = [
    { re: /^(.+?)\s*-\.\s*([^.][^\n]*?)\s*\.->\s*(.+)$/, style: 'dotted', labelIdx: 2, toIdx: 3 },
    { re: /^(.+?)\s*--\s+([^-\n>][^-\n>]*?)\s+-->\s*(.+)$/, style: 'solid', labelIdx: 2, toIdx: 3 },
    { re: /^(.+?)\s*==\s+([^=\n>][^=\n>]*?)\s+==>\s*(.+)$/, style: 'thick', labelIdx: 2, toIdx: 3 },
    { re: /^(.+?)\s*(-\.->|==>|-->|---)\s*(?:\|([^|]+)\|)?\s*(.+)$/, style: null, labelIdx: 3, toIdx: 4 },
  ]
  for (const line of lines.slice(1)) {
    if (/^(?:subgraph|end|classDef|class|style|linkStyle|direction)\b/i.test(line)) continue
    let matchedEdge = null
    for (const pat of edgePatterns) {
      const m = pat.re.exec(line)
      if (!m) continue
      const rawFrom = m[1].trim()
      const rawTo = m[pat.toIdx].trim()
      if (!nodeRe.test(rawFrom) || !nodeRe.test(rawTo)) continue
      const style = pat.style || (m[2] === '-.->' ? 'dotted' : (m[2] === '==>' ? 'thick' : 'solid'))
      matchedEdge = { rawFrom, rawTo, label: (m[pat.labelIdx] ?? '').trim(), style }
      break
    }
    if (matchedEdge) {
      const from = parseNode(matchedEdge.rawFrom)
      const to = parseNode(matchedEdge.rawTo)
      if (from && to) {
        const label = matchedEdge.label
        const labelLines = label ? wrapLabel(label, 124, 2, 11) : []
        const labelW = labelLines.length > 0 ? Math.ceil(Math.max(...labelLines.map(l => measureTextPx(l, 11))) + 16) : 0
        const labelH = labelLines.length > 0 ? labelLines.length * 14 + 8 : 0
        rawEdges.push({ from, to, label, style: matchedEdge.style, labelLines, labelW, labelH })
      }
    } else {
      parseNode(line)
    }
  }
  if (nodes.size === 0 || nodes.size > 24) return null
  const depth = new Map([...nodes.keys()].map(id => [id, 0]))
  for (let pass = 0; pass < nodes.size; pass += 1) {
    let moved = false
    for (const e of rawEdges) {
      if (e.from === e.to) continue
      const next = (depth.get(e.from) ?? 0) + 1
      if (next > (depth.get(e.to) ?? 0) && next < nodes.size) {
        depth.set(e.to, next)
        moved = true
      }
    }
    if (!moved) break
  }
  const columns = new Map()
  for (const node of nodes.values()) {
    const d = depth.get(node.id) ?? 0
    if (!columns.has(d)) columns.set(d, [])
    columns.get(d).push(node)
  }
  const sortedLayers = [...columns.entries()].toSorted((a, b) => a[0] - b[0]).map(([, list]) => list)
  if (reversed) sortedLayers.reverse()
  const layerIndexOf = new Map()
  sortedLayers.forEach((list, li) => {
    for (const node of list) layerIndexOf.set(node.id, li)
  })
  for (let sweep = 0; sweep < 2; sweep += 1) {
    for (let li = 1; li < sortedLayers.length; li += 1) {
      const prevOrder = new Map(sortedLayers[li - 1].map((n, idx) => [n.id, idx]))
      const curOrder = new Map(sortedLayers[li].map((n, idx) => [n.id, idx]))
      sortedLayers[li].sort((a, b) => {
        const avg = node => {
          const peers = []
          for (const e of rawEdges) {
            if (e.to === node.id && prevOrder.has(e.from)) peers.push(prevOrder.get(e.from))
            if (e.from === node.id && prevOrder.has(e.to)) peers.push(prevOrder.get(e.to))
          }
          return peers.length > 0 ? peers.reduce((s, v) => s + v, 0) / peers.length : curOrder.get(node.id)
        }
        return avg(a) - avg(b)
      })
    }
    for (let li = sortedLayers.length - 2; li >= 0; li -= 1) {
      const nextOrder = new Map(sortedLayers[li + 1].map((n, idx) => [n.id, idx]))
      const curOrder = new Map(sortedLayers[li].map((n, idx) => [n.id, idx]))
      sortedLayers[li].sort((a, b) => {
        const avg = node => {
          const peers = []
          for (const e of rawEdges) {
            if (e.from === node.id && nextOrder.has(e.to)) peers.push(nextOrder.get(e.to))
            if (e.to === node.id && nextOrder.has(e.from)) peers.push(nextOrder.get(e.from))
          }
          return peers.length > 0 ? peers.reduce((s, v) => s + v, 0) / peers.length : curOrder.get(node.id)
        }
        return avg(a) - avg(b)
      })
    }
  }
  const orderIndexOf = new Map()
  sortedLayers.forEach(list => {
    list.forEach((node, oi) => orderIndexOf.set(node.id, oi))
  })
  const crossingEdgeIndices = new Set()
  const layerHasCrossing = new Set()
  const layerGaps = []
  for (let li = 0; li < sortedLayers.length - 1; li += 1) {
    const crossing = []
    rawEdges.forEach((e, idx) => {
      const la = layerIndexOf.get(e.from)
      const lb = layerIndexOf.get(e.to)
      if (Math.min(la, lb) === li && Math.max(la, lb) === li + 1) crossing.push({ e, idx })
    })
    const labeled = crossing.filter(item => item.e.labelW > 0)
    let crossingsCount = 0
    for (let i = 0; i < labeled.length; i += 1) {
      for (let j = i + 1; j < labeled.length; j += 1) {
        const e1 = labeled[i].e
        const e2 = labeled[j].e
        const a1 = layerIndexOf.get(e1.from) === li ? orderIndexOf.get(e1.from) : orderIndexOf.get(e1.to)
        const b1 = layerIndexOf.get(e1.from) === li ? orderIndexOf.get(e1.to) : orderIndexOf.get(e1.from)
        const a2 = layerIndexOf.get(e2.from) === li ? orderIndexOf.get(e2.from) : orderIndexOf.get(e2.to)
        const b2 = layerIndexOf.get(e2.from) === li ? orderIndexOf.get(e2.to) : orderIndexOf.get(e2.from)
        if ((a1 - a2) * (b1 - b2) < 0) {
          crossingsCount += 1
          crossingEdgeIndices.add(labeled[i].idx)
          crossingEdgeIndices.add(labeled[j].idx)
          layerHasCrossing.add(li)
          layerHasCrossing.add(li + 1)
        }
      }
    }
    if (horizontal) {
      const maxLW = labeled.reduce((m, item) => Math.max(m, item.e.labelW), 0)
      const extraCross = crossingsCount > 0 ? Math.max(48, Math.ceil(maxLW * 0.9) + 24) : 0
      layerGaps.push(labeled.length > 0 ? Math.max(64, maxLW + 42 + extraCross) : 56)
    } else {
      const maxLH = labeled.reduce((m, item) => Math.max(m, item.e.labelH), 0)
      const extraMulti = labeled.length >= 2 ? 14 : 0
      const extraCross = crossingsCount > 0 ? Math.max(44, maxLH * 2 + 12) : 0
      layerGaps.push(labeled.length > 0 ? Math.max(60, maxLH + 38 + extraMulti + extraCross) : 52)
    }
  }
  const incidentLabeledTo = nodeId => rawEdges.filter(e => e.labelW > 0 && (e.from === nodeId || e.to === nodeId))
  const siblingGapsPerLayer = sortedLayers.map((list, li) => {
    const gaps = []
    for (let k = 0; k < list.length - 1; k += 1) {
      const leftNode = list[k]
      const rightNode = list[k + 1]
      const sameLayerEdges = rawEdges.filter(e =>
        (e.from === leftNode.id && e.to === rightNode.id) || (e.from === rightNode.id && e.to === leftNode.id),
      )
      if (horizontal) {
        const adjacentLabeled = rawEdges.filter(e => {
          if (e.labelH <= 0) return false
          const la = layerIndexOf.get(e.from)
          const lb = layerIndexOf.get(e.to)
          return Math.abs(la - lb) === 1 && (la === li || lb === li)
        })
        const maxLH = adjacentLabeled.reduce((m, e) => Math.max(m, e.labelH), 0)
        const sameLayerLH = sameLayerEdges.reduce((m, e) => Math.max(m, e.labelH), 0)
        let gap = 28
        if (adjacentLabeled.length >= 2) gap = Math.max(gap, Math.ceil(maxLH * 1.8))
        if (layerHasCrossing.has(li) && maxLH > 0) gap = Math.max(gap, maxLH * 2 + 26)
        if (sameLayerEdges.length > 0) gap = Math.max(gap, sameLayerLH > 0 ? sameLayerLH + 34 : 44)
        gaps.push(gap)
      } else {
        const leftLabels = incidentLabeledTo(leftNode.id).filter(e => Math.abs(layerIndexOf.get(e.from) - layerIndexOf.get(e.to)) === 1)
        const rightLabels = incidentLabeledTo(rightNode.id).filter(e => Math.abs(layerIndexOf.get(e.from) - layerIndexOf.get(e.to)) === 1)
        const leftMaxW = leftLabels.reduce((m, e) => Math.max(m, e.labelW), 0)
        const rightMaxW = rightLabels.reduce((m, e) => Math.max(m, e.labelW), 0)
        const sameLayerLW = sameLayerEdges.reduce((m, e) => Math.max(m, e.labelW), 0)
        let gap = 32
        if (leftMaxW > 0 && rightMaxW > 0) {
          gap = Math.max(gap, Math.ceil(leftMaxW + rightMaxW + 32 - (leftNode.w + rightNode.w) / 2))
        } else if (leftMaxW > 0 || rightMaxW > 0) {
          gap = Math.max(gap, 42)
        }
        if (layerHasCrossing.has(li)) gap = Math.max(gap, Math.max(leftMaxW, rightMaxW) + 28)
        if (sameLayerEdges.length > 0) gap = Math.max(gap, sameLayerLW > 0 ? sameLayerLW + 36 : 48)
        gaps.push(gap)
      }
    }
    return gaps
  })
  const positions = new Map()
  const pad = 24
  if (horizontal) {
    const colHeights = sortedLayers.map((list, li) =>
      list.reduce((sum, n) => sum + n.h, 0) + siblingGapsPerLayer[li].reduce((sum, g) => sum + g, 0),
    )
    const contentH = Math.max(0, ...colHeights)
    let cursorX = pad
    sortedLayers.forEach((list, li) => {
      const colW = Math.max(...list.map(n => n.w))
      let cursorY = pad + Math.round((contentH - colHeights[li]) / 2)
      list.forEach((node, k) => {
        const x = cursorX + Math.round((colW - node.w) / 2)
        const y = cursorY
        positions.set(node.id, { ...node, x, y, cx: x + node.w / 2, cy: y + node.h / 2, layer: li, order: k })
        cursorY += node.h + (siblingGapsPerLayer[li][k] ?? 0)
      })
      cursorX += colW + (layerGaps[li] ?? 0)
    })
  } else {
    const rowWidths = sortedLayers.map((list, li) =>
      list.reduce((sum, n) => sum + n.w, 0) + siblingGapsPerLayer[li].reduce((sum, g) => sum + g, 0),
    )
    const contentW = Math.max(0, ...rowWidths)
    let cursorY = pad
    sortedLayers.forEach((list, li) => {
      const rowH = Math.max(...list.map(n => n.h))
      let cursorX = pad + Math.round((contentW - rowWidths[li]) / 2)
      list.forEach((node, k) => {
        const x = cursorX
        const y = cursorY + Math.round((rowH - node.h) / 2)
        positions.set(node.id, { ...node, x, y, cx: x + node.w / 2, cy: y + node.h / 2, layer: li, order: k })
        cursorX += node.w + (siblingGapsPerLayer[li][k] ?? 0)
      })
      cursorY += rowH + (layerGaps[li] ?? 0)
    })
  }
  const allNodes = [...positions.values()]
  const minNodeX = Math.min(...allNodes.map(n => n.x))
  const maxNodeX = Math.max(...allNodes.map(n => n.x + n.w))
  const minNodeY = Math.min(...allNodes.map(n => n.y))
  const maxNodeY = Math.max(...allNodes.map(n => n.y + n.h))
  const pairBuckets = new Map()
  rawEdges.forEach((e, idx) => {
    const key = e.from < e.to ? `${e.from}\0${e.to}` : `${e.to}\0${e.from}`
    if (!pairBuckets.has(key)) pairBuckets.set(key, [])
    pairBuckets.get(key).push(idx)
  })
  const outPorts = new Map()
  const inPorts = new Map()
  rawEdges.forEach((e, idx) => {
    const a = positions.get(e.from)
    const b = positions.get(e.to)
    if (!a || !b) return
    const layerDiff = b.layer - a.layer
    if (layerDiff === 1 || layerDiff === -1) {
      const outKey = `${e.from}:${layerDiff > 0 ? 'fwd' : 'bwd'}`
      const inKey = `${e.to}:${layerDiff > 0 ? 'fwd' : 'bwd'}`
      if (!outPorts.has(outKey)) outPorts.set(outKey, [])
      if (!inPorts.has(inKey)) inPorts.set(inKey, [])
      outPorts.get(outKey).push({ idx, peerPos: horizontal ? b.cy : b.cx })
      inPorts.get(inKey).push({ idx, peerPos: horizontal ? a.cy : a.cx })
    }
  })
  for (const list of outPorts.values()) list.sort((u, v) => u.peerPos - v.peerPos)
  for (const list of inPorts.values()) list.sort((u, v) => u.peerPos - v.peerPos)
  const portOffset = (bucket, idx, span) => {
    if (!bucket || bucket.length <= 1) return 0
    const pos = bucket.findIndex(item => item.idx === idx)
    if (pos < 0) return 0
    const maxOffset = Math.min(10, span * 0.24)
    return ((pos / (bucket.length - 1)) - 0.5) * 2 * maxOffset
  }
  let topTrack = 0
  let bottomTrack = 0
  const routedEdges = rawEdges.map((e, idx) => {
    const a = positions.get(e.from)
    const b = positions.get(e.to)
    if (!a || !b) return null
    const pairKey = e.from < e.to ? `${e.from}\0${e.to}` : `${e.to}\0${e.from}`
    const bucket = pairBuckets.get(pairKey) ?? [idx]
    const pairPos = bucket.indexOf(idx)
    const spread = bucket.length > 1 ? pairPos - (bucket.length - 1) / 2 : 0
    const layerDiff = b.layer - a.layer
    let p0
    let p1
    let p2
    let p3
    if (e.from === e.to) {
      const loop = 46 + Math.abs(spread) * 24 + (e.labelH > 0 ? e.labelH : 0)
      p0 = { x: a.cx - 14, y: a.y }
      p1 = { x: a.cx - 34, y: a.y - loop }
      p2 = { x: a.cx + 34, y: a.y - loop }
      p3 = { x: a.cx + 14, y: a.y - 4 }
    } else if (layerDiff === 0) {
      const orderDiff = b.order - a.order
      if (horizontal) {
        if (Math.abs(orderDiff) === 1) {
          const down = orderDiff > 0
          const xOff = spread * 24
          p0 = { x: a.cx + xOff, y: down ? a.y + a.h : a.y }
          p3 = { x: b.cx + xOff, y: down ? b.y - 4 : b.y + b.h + 4 }
          const bend = spread * 22
          p1 = { x: p0.x + bend, y: (p0.y + p3.y) / 2 }
          p2 = { x: p3.x + bend, y: (p0.y + p3.y) / 2 }
        } else {
          const sideX = maxNodeX + 34 + (bottomTrack++) * 34
          p0 = { x: a.x + a.w, y: a.cy }
          p3 = { x: b.x + b.w + 4, y: b.cy }
          p1 = { x: sideX, y: a.cy }
          p2 = { x: sideX, y: b.cy }
        }
      } else if (Math.abs(orderDiff) === 1) {
        const right = orderDiff > 0
        const yOff = spread * 18
        p0 = { x: right ? a.x + a.w : a.x, y: a.cy + yOff }
        p3 = { x: right ? b.x - 4 : b.x + b.w + 4, y: b.cy + yOff }
        const bend = spread * 20
        p1 = { x: (p0.x + p3.x) / 2, y: p0.y + bend }
        p2 = { x: (p0.x + p3.x) / 2, y: p3.y + bend }
      } else {
        const sideY = maxNodeY + 34 + (bottomTrack++) * 34
        p0 = { x: a.cx, y: a.y + a.h }
        p3 = { x: b.cx, y: b.y + b.h + 4 }
        p1 = { x: a.cx, y: sideY }
        p2 = { x: b.cx, y: sideY }
      }
    } else if (Math.abs(layerDiff) === 1 && (layerDiff > 0 || bucket.length > 1)) {
      const forward = layerDiff > 0
      const outOff = portOffset(outPorts.get(`${e.from}:${forward ? 'fwd' : 'bwd'}`), idx, horizontal ? a.h : a.w)
      const inOff = portOffset(inPorts.get(`${e.to}:${forward ? 'fwd' : 'bwd'}`), idx, horizontal ? b.h : b.w)
      const bow = spread * Math.max(26, (horizontal ? e.labelH : e.labelW * 0.45) + 14)
      if (horizontal) {
        const x1 = forward ? a.x + a.w : a.x
        const x2 = forward ? b.x - 4 : b.x + b.w + 4
        const y1 = a.cy + outOff + spread * 6
        const y2 = b.cy + inOff + spread * 6
        const mx = (x1 + x2) / 2
        p0 = { x: x1, y: y1 }
        p1 = { x: mx, y: y1 + bow }
        p2 = { x: mx, y: y2 + bow }
        p3 = { x: x2, y: y2 }
      } else {
        const x1 = a.cx + outOff + spread * 8
        const x2 = b.cx + inOff + spread * 8
        const y1 = forward ? a.y + a.h : a.y
        const y2 = forward ? b.y - 4 : b.y + b.h + 4
        const my = (y1 + y2) / 2
        p0 = { x: x1, y: y1 }
        p1 = { x: x1 + bow, y: my }
        p2 = { x: x2 + bow, y: my }
        p3 = { x: x2, y: y2 }
      }
    } else {
      const forward = layerDiff > 0
      const straightX1 = horizontal ? (forward ? a.x + a.w : a.x) : a.cx
      const straightY1 = horizontal ? a.cy : (forward ? a.y + a.h : a.y)
      const straightX2 = horizontal ? (forward ? b.x - 4 : b.x + b.w + 4) : b.cx
      const straightY2 = horizontal ? b.cy : (forward ? b.y - 4 : b.y + b.h + 4)
      const blocked = !forward || allNodes.some(n => n.id !== a.id && n.id !== b.id && segmentIntersectsRect(straightX1, straightY1, straightX2, straightY2, n, 10))
      if (!blocked) {
        const mx = (straightX1 + straightX2) / 2
        const my = (straightY1 + straightY2) / 2
        p0 = { x: straightX1, y: straightY1 }
        p1 = horizontal ? { x: mx, y: straightY1 } : { x: straightX1, y: my }
        p2 = horizontal ? { x: mx, y: straightY2 } : { x: straightX2, y: my }
        p3 = { x: straightX2, y: straightY2 }
      } else {
        const useTop = forward ? topTrack <= bottomTrack : false
        const trackStep = (e.labelH > 0 ? e.labelH : 20) + 24
        if (horizontal) {
          const track = useTop ? topTrack++ : bottomTrack++
          const laneY = useTop ? minNodeY - 30 - track * trackStep : maxNodeY + 30 + track * trackStep
          p0 = { x: a.cx, y: useTop ? a.y : a.y + a.h }
          p3 = { x: b.cx, y: useTop ? b.y - 4 : b.y + b.h + 4 }
          p1 = { x: a.cx, y: laneY }
          p2 = { x: b.cx, y: laneY }
        } else {
          const track = useTop ? topTrack++ : bottomTrack++
          const laneX = useTop
            ? minNodeX - 34 - track * (Math.max(44, e.labelW * 0.55) + 18)
            : maxNodeX + 34 + track * (Math.max(44, e.labelW * 0.55) + 18)
          p0 = { x: useTop ? a.x : a.x + a.w, y: a.cy }
          p3 = { x: useTop ? b.x - 4 : b.x + b.w + 4, y: b.cy }
          p1 = { x: laneX, y: a.cy }
          p2 = { x: laneX, y: b.cy }
        }
      }
    }
    return { ...e, isCrossing: crossingEdgeIndices.has(idx), p0, p1, p2, p3, labelBox: null }
  }).filter(Boolean)
  const nodeObstacles = allNodes.map(n => ({ x: n.x - 6, y: n.y - 6, w: n.w + 12, h: n.h + 12 }))
  const placedLabels = []
  const labeledIndices = routedEdges
    .map((e, idx) => ({ idx, len: Math.hypot(e.p3.x - e.p0.x, e.p3.y - e.p0.y), has: e.labelW > 0, crossing: e.isCrossing }))
    .filter(item => item.has)
    .toSorted((u, v) => Number(u.crossing) - Number(v.crossing) || u.len - v.len)
  const defaultTSteps = [0.5, 0.4, 0.6, 0.32, 0.68, 0.24, 0.76]
  const crossingTSteps = [0.34, 0.66, 0.28, 0.72, 0.5, 0.42, 0.58]
  const perpSteps = [0, -1, 1, -2, 2, -3, 3]
  for (const { idx } of labeledIndices) {
    const edge = routedEdges[idx]
    const lw = edge.labelW
    const lh = edge.labelH
    const tSteps = edge.isCrossing ? crossingTSteps : defaultTSteps
    const ideal = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, edge.isCrossing ? 0.34 : 0.5)
    let best = null
    const evalCandidate = (cx, cy, penalty) => {
      const rect = { x: cx - lw / 2, y: cy - lh / 2, w: lw, h: lh }
      let overlap = 0
      for (const obs of nodeObstacles) overlap += rectOverlapArea(rect, obs, 0) * 4
      for (const prev of placedLabels) overlap += rectOverlapArea(rect, prev, 6) * 3
      const score = overlap * 1000 + penalty
      if (!best || score < best.score) best = { score, overlap, rect, cx, cy }
      return overlap === 0
    }
    for (const t of tSteps) {
      const pt = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, t)
      const ptA = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, Math.max(0.02, t - 0.04))
      const ptB = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, Math.min(0.98, t + 0.04))
      const dx = ptB.x - ptA.x
      const dy = ptB.y - ptA.y
      const mag = Math.hypot(dx, dy) || 1
      const nx = -dy / mag
      const ny = dx / mag
      const stepDist = Math.max(14, Math.min(lw, lh) * 0.72)
      for (const pStep of perpSteps) {
        const cx = pt.x + nx * pStep * stepDist
        const cy = pt.y + ny * pStep * stepDist
        const drift = Math.hypot(cx - ideal.x, cy - ideal.y) + Math.abs(pStep) * 12 + Math.abs(t - 0.5) * 35
        const clear = evalCandidate(cx, cy, drift)
        if (clear && pStep === 0 && t === tSteps[0]) break
      }
      if (best && best.overlap === 0 && t === tSteps[0]) break
    }
    if (best && best.overlap > 0) {
      const mid = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, 0.5)
      for (let ring = 1; ring <= 6 && best.overlap > 0; ring += 1) {
        const rY = ring * (lh + 6)
        const rX = ring * (lw * 0.5 + 8)
        for (const [ox, oy] of [[0, -rY], [0, rY], [-rX, 0], [rX, 0], [-rX, -rY], [rX, -rY], [-rX, rY], [rX, rY]]) {
          evalCandidate(mid.x + ox, mid.y + oy, 120 + Math.hypot(ox, oy))
        }
      }
    }
    if (best) {
      placedLabels.push(best.rect)
      edge.labelBox = { x: best.rect.x, y: best.rect.y, w: lw, h: lh, cx: best.cx, cy: best.cy, lines: edge.labelLines }
    }
  }
  let minX = minNodeX
  let minY = minNodeY
  let maxX = maxNodeX
  let maxY = maxNodeY
  for (const edge of routedEdges) {
    for (let s = 0; s <= 12; s += 1) {
      const pt = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, s / 12)
      minX = Math.min(minX, pt.x - 6)
      minY = Math.min(minY, pt.y - 6)
      maxX = Math.max(maxX, pt.x + 6)
      maxY = Math.max(maxY, pt.y + 6)
    }
    if (edge.labelBox) {
      minX = Math.min(minX, edge.labelBox.x)
      minY = Math.min(minY, edge.labelBox.y)
      maxX = Math.max(maxX, edge.labelBox.x + edge.labelBox.w)
      maxY = Math.max(maxY, edge.labelBox.y + edge.labelBox.h)
    }
  }
  const shiftX = Math.round(pad - minX)
  const shiftY = Math.round(pad - minY)
  if (shiftX !== 0 || shiftY !== 0) {
    for (const node of positions.values()) {
      node.x += shiftX
      node.y += shiftY
      node.cx += shiftX
      node.cy += shiftY
    }
    for (const edge of routedEdges) {
      for (const p of [edge.p0, edge.p1, edge.p2, edge.p3]) {
        p.x += shiftX
        p.y += shiftY
      }
      if (edge.labelBox) {
        edge.labelBox.x += shiftX
        edge.labelBox.y += shiftY
        edge.labelBox.cx += shiftX
        edge.labelBox.cy += shiftY
      }
    }
  }
  const edges = routedEdges.map(edge => ({
    from: edge.from,
    to: edge.to,
    label: edge.label,
    style: edge.style,
    pathD: `M ${edge.p0.x.toFixed(1)} ${edge.p0.y.toFixed(1)} C ${edge.p1.x.toFixed(1)} ${edge.p1.y.toFixed(1)}, ${edge.p2.x.toFixed(1)} ${edge.p2.y.toFixed(1)}, ${edge.p3.x.toFixed(1)} ${edge.p3.y.toFixed(1)}`,
    labelBox: edge.labelBox,
  }))
  return {
    horizontal,
    positions,
    edges,
    width: Math.max(120, Math.ceil(maxX - minX + pad * 2)),
    height: Math.max(90, Math.ceil(maxY - minY + pad * 2)),
  }
}

function normalizeMermaidAlign(value) {
  return value === 'left' || value === 'right' || value === 'center' ? value : 'center'
}

function renderMermaidSvg(code, palette, uid, mermaidAlign = 'center') {
  const parsed = parseSimpleMermaidFlow(code)
  if (!parsed) return ''
  const align = normalizeMermaidAlign(mermaidAlign)
  const markerId = `m-arr-${uid}`
  const edgeSvg = parsed.edges.map(e => {
    const strokeW = e.style === 'thick' ? '2.2' : '1.5'
    const dash = e.style === 'dotted' ? ' stroke-dasharray="5 4"' : ''
    return `<path d="${e.pathD}" fill="none" stroke="${palette.muted}" stroke-width="${strokeW}"${dash} marker-end="url(#${markerId})"/>`
  }).join('')

  const nodeSvg = [...parsed.positions.values()].map(node => {
    const rx = node.shape === 'round' ? 20 : 10
    const stroke = node.shape === 'diamond' ? palette.warn : palette.borderStrong
    const lineY0 = (node.cy - ((node.lines.length - 1) * 17) / 2 + 4.2).toFixed(1)
    const textEl = node.lines.length > 1
      ? `<text x="${node.cx}" y="${lineY0}" text-anchor="middle" font-size="12.5" font-weight="500" fill="${palette.text}">${node.lines.map((line, li) => `<tspan x="${node.cx}" dy="${li === 0 ? 0 : 17}">${escapeHtml(line)}</tspan>`).join('')}</text>`
      : `<text x="${node.cx}" y="${lineY0}" text-anchor="middle" font-size="12.5" font-weight="500" fill="${palette.text}">${escapeHtml(node.lines[0])}</text>`
    return `<g><rect x="${node.x}" y="${node.y}" width="${node.w}" height="${node.h}" rx="${rx}" fill="${palette.surface}" stroke="${stroke}" stroke-width="1.35"/>${textEl}</g>`
  }).join('')

  const labelSvg = parsed.edges.map(e => {
    const box = e.labelBox
    if (!box) return ''
    const textY0 = (box.cy - ((box.lines.length - 1) * 14) / 2 + 3.7).toFixed(1)
    const textEl = box.lines.length > 1
      ? `<text x="${box.cx.toFixed(1)}" y="${textY0}" text-anchor="middle" font-size="11" fill="${palette.muted}">${box.lines.map((line, li) => `<tspan x="${box.cx.toFixed(1)}" dy="${li === 0 ? 0 : 14}">${escapeHtml(line)}</tspan>`).join('')}</text>`
      : `<text x="${box.cx.toFixed(1)}" y="${textY0}" text-anchor="middle" font-size="11" fill="${palette.muted}">${escapeHtml(box.lines[0])}</text>`
    return `<g><rect x="${box.x.toFixed(1)}" y="${box.y.toFixed(1)}" width="${box.w}" height="${box.h}" rx="6" fill="${palette.surfaceAlt}"/>${textEl}</g>`
  }).join('')

  return `<figure class="m-vis" data-mermaid-align="${align}"><figcaption class="m-vis-cap">Mermaid</figcaption><div class="m-vis-scroll"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${parsed.width} ${parsed.height}" width="${parsed.width}" height="${parsed.height}" class="m-mermaid-svg is-align-${align}" role="img" aria-label="Mermaid diagram"><defs><marker id="${markerId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${palette.muted}"/></marker></defs>${edgeSvg}${nodeSvg}${labelSvg}</svg></div></figure>`
}

function renderChartSvg(code, palette) {
  let spec = null
  try { spec = JSON.parse(code) } catch { return '' }
  const items = Array.isArray(spec?.items)
    ? spec.items.filter(it => it && typeof it.label === 'string' && (typeof it.value === 'number' ? Number.isFinite(it.value) : (typeof it.value === 'string' && it.value.trim() !== '' && Number.isFinite(Number(it.value)))))
    : []
  if (items.length === 0) return ''
  const kind = ['hbar', 'bar', 'line', 'donut'].includes(spec?.type) ? spec.type : 'hbar'
  const unit = typeof spec?.unit === 'string' ? spec.unit : ''
  const title = typeof spec?.title === 'string' ? spec.title : 'Chart'
  const maxVal = Math.max(1, ...items.map(i => Math.abs(Number(i.value))))
  const totalVal = Math.max(1, items.reduce((sum, i) => sum + Math.max(0, Number(i.value)), 0))
  let svg = ''

  if (kind === 'hbar') {
    const w = 680
    const rowH = 34
    const h = items.length * rowH + 20
    const labelW = 152
    const valW = 80
    const barArea = w - labelW - valW - 24
    const rows = items.map((it, i) => {
      const val = Number(it.value)
      const bw = Math.max(6, Math.round((Math.abs(val) / maxVal) * barArea))
      const y = 12 + i * rowH
      const color = CHART_PALETTE[i % CHART_PALETTE.length]
      return `<g><text x="${labelW - 10}" y="${y + 17}" text-anchor="end" font-size="12.5" fill="${palette.text}">${escapeHtml(it.label.slice(0, 22))}</text><rect x="${labelW}" y="${y + 4}" width="${barArea}" height="16" rx="5" fill="${palette.surfaceAlt}"/><rect x="${labelW}" y="${y + 4}" width="${bw}" height="16" rx="5" fill="${color}"/><text x="${labelW + barArea + 10}" y="${y + 17}" font-size="12" font-weight="600" fill="${palette.muted}">${escapeHtml(`${val}${unit}`)}</text></g>`
    }).join('')
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXmlAttr(title)}">${rows}</svg>`
  } else if (kind === 'bar') {
    const w = Math.max(360, items.length * 76 + 40)
    const chartH = 160
    const h = chartH + 46
    const bars = items.map((it, i) => {
      const val = Number(it.value)
      const bh = Math.max(4, Math.round((Math.abs(val) / maxVal) * (chartH - 18)))
      const x = 30 + i * 76
      const y = chartH + 14 - bh
      const color = CHART_PALETTE[i % CHART_PALETTE.length]
      return `<g><rect x="${x}" y="${y}" width="42" height="${bh}" rx="5" fill="${color}" opacity="0.9"/><text x="${x + 21}" y="${y - 6}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${palette.text}">${escapeHtml(`${val}${unit}`)}</text><text x="${x + 21}" y="${chartH + 32}" text-anchor="middle" font-size="11" fill="${palette.muted}">${escapeHtml(it.label.slice(0, 10))}</text></g>`
    }).join('')
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXmlAttr(title)}"><line x1="20" y1="${chartH + 14}" x2="${w - 20}" y2="${chartH + 14}" stroke="${palette.borderStrong}" stroke-width="1"/>${bars}</svg>`
  } else if (kind === 'line') {
    const w = Math.max(380, items.length * 72 + 48)
    const chartH = 156
    const h = chartH + 36
    const pts = items.map((it, i) => {
      const val = Number(it.value)
      const x = 34 + (items.length === 1 ? (w - 68) / 2 : (i * (w - 68)) / (items.length - 1))
      const y = 20 + (chartH - 20) * (1 - Math.abs(val) / maxVal)
      return { x, y, val, label: it.label }
    })
    const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
    const dots = pts.map(p => `<g><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${CHART_PALETTE[0]}" stroke="${palette.surface}" stroke-width="2"/><text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${palette.text}">${escapeHtml(`${p.val}${unit}`)}</text><text x="${p.x.toFixed(1)}" y="${chartH + 22}" text-anchor="middle" font-size="11" fill="${palette.muted}">${escapeHtml(p.label.slice(0, 10))}</text></g>`).join('')
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXmlAttr(title)}"><line x1="20" y1="${chartH}" x2="${w - 20}" y2="${chartH}" stroke="${palette.borderStrong}" stroke-width="1"/><polyline fill="none" stroke="${CHART_PALETTE[0]}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${poly}"/>${dots}</svg>`
  } else {
    const r = 56
    const c = 2 * Math.PI * r
    let offset = 0
    const circles = items.map((it, i) => {
      const frac = Math.max(0, Number(it.value)) / totalVal
      const seg = frac * c
      const curOffset = offset
      offset += seg
      return `<circle cx="78" cy="78" r="${r}" fill="none" stroke="${CHART_PALETTE[i % CHART_PALETTE.length]}" stroke-width="18" stroke-dasharray="${seg.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-curOffset).toFixed(2)}" transform="rotate(-90 78 78)"/>`
    }).join('')
    const legendY = items.map((it, i) => {
      const pct = Math.round((Math.max(0, Number(it.value)) / totalVal) * 100)
      const y = 24 + i * 24
      return `<g><rect x="176" y="${y - 9}" width="10" height="10" rx="3" fill="${CHART_PALETTE[i % CHART_PALETTE.length]}"/><text x="194" y="${y}" font-size="12" fill="${palette.text}">${escapeHtml(`${it.label}: ${it.value}${unit} (${pct}%)`)}</text></g>`
    }).join('')
    const h = Math.max(156, items.length * 24 + 28)
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 ${h}" width="460" height="${h}" role="img" aria-label="${escapeXmlAttr(title)}">${circles}${legendY}</svg>`
  }

  return `<figure class="m-vis"><figcaption class="m-vis-cap">${escapeHtml(title)}</figcaption><div class="m-vis-scroll">${svg}</div></figure>`
}

function sanitizeInlineSvg(raw) {
  const clean = String(raw ?? '').trim()
  if (!clean || !clean.includes('<svg')) return ''
  let s = clean
    .replace(/<(script|foreignObject|iframe|object|embed)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\b(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '')
  if (!/\bxmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  return `<figure class="m-vis"><figcaption class="m-vis-cap">SVG</figcaption><div class="m-vis-scroll">${s}</div></figure>`
}

function renderInlineMarkdownHtml(raw, opts = {}) {
  const s = String(raw ?? '')
  let out = ''
  let i = 0
  while (i < s.length) {
    if (s[i] === '\\' && i + 1 < s.length && /^[\\`*_{}[\]()#+\-.!~=|<>]$/.test(s[i + 1])) {
      out += escapeHtml(s[i + 1])
      i += 2
      continue
    }
    if (s[i] === '`') {
      let ticks = 1
      while (s[i + ticks] === '`') ticks += 1
      const fence = '`'.repeat(ticks)
      const close = s.indexOf(fence, i + ticks)
      if (close >= 0) {
        let code = s.slice(i + ticks, close)
        if (code.length >= 2 && code.startsWith(' ') && code.endsWith(' ') && /[^ ]/.test(code)) code = code.slice(1, -1)
        out += `<code>${escapeHtml(code)}</code>`
        i = close + ticks
        continue
      }
    }
    if (s[i] === '!' && s[i + 1] === '[') {
      const closeBracket = s.indexOf(']', i + 2)
      if (closeBracket > i + 1 && s[closeBracket + 1] === '(') {
        const closeParen = s.indexOf(')', closeBracket + 2)
        if (closeParen > closeBracket + 1) {
          const alt = s.slice(i + 2, closeBracket)
          const rawUrl = s.slice(closeBracket + 2, closeParen).trim().split(/\s+/)[0] || ''
          const resolved = opts.inlineImages?.get(rawUrl) || opts.inlineImages?.get(sanitizeExportPath(rawUrl)) || ''
          const safeSrc = resolved || (!isLocalOnlyRef(rawUrl) ? rawUrl : '')
          if (safeSrc) {
            out += `<img class="m-img" src="${escapeXmlAttr(safeSrc)}" alt="${escapeXmlAttr(alt)}"/>`
          } else {
            out += `<span class="m-img-fallback">[${escapeHtml(alt || sanitizeExportPath(rawUrl) || 'Image')}]</span>`
          }
          i = closeParen + 1
          continue
        }
      }
    }
    if (s[i] === '[') {
      const closeBracket = s.indexOf(']', i + 1)
      if (closeBracket > i && s[closeBracket + 1] === '(') {
        const closeParen = s.indexOf(')', closeBracket + 2)
        if (closeParen > closeBracket + 1) {
          const label = s.slice(i + 1, closeBracket)
          const rawHref = s.slice(closeBracket + 2, closeParen).trim().split(/\s+/)[0] || ''
          const href = isSafeHref(rawHref)
          const inner = renderInlineMarkdownHtml(label, opts)
          out += href ? `<a href="${escapeXmlAttr(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner
          i = closeParen + 1
          continue
        }
      }
    }
    if (s.startsWith('<mark>', i)) {
      const closeMark = s.indexOf('</mark>', i + 6)
      if (closeMark > i + 6) {
        out += `<mark>${renderInlineMarkdownHtml(s.slice(i + 6, closeMark), opts)}</mark>`
        i = closeMark + 7
        continue
      }
    }
    if (s.startsWith('<br>', i) || s.startsWith('<br/>', i) || s.startsWith('<br />', i)) {
      out += '<br/>'
      i = s.indexOf('>', i) + 1
      continue
    }
    if (s.startsWith('***', i) || s.startsWith('___', i)) {
      const d = s.slice(i, i + 3)
      const close = s.indexOf(d, i + 3)
      if (close > i + 3) {
        out += `<strong><em>${renderInlineMarkdownHtml(s.slice(i + 3, close), opts)}</em></strong>`
        i = close + 3
        continue
      }
    }
    if (s.startsWith('**', i) || s.startsWith('__', i)) {
      const d = s.slice(i, i + 2)
      const close = s.indexOf(d, i + 2)
      if (close > i + 2) {
        out += `<strong>${renderInlineMarkdownHtml(s.slice(i + 2, close), opts)}</strong>`
        i = close + 2
        continue
      }
    }
    if (s.startsWith('~~', i)) {
      const close = s.indexOf('~~', i + 2)
      if (close > i + 2) {
        out += `<del>${renderInlineMarkdownHtml(s.slice(i + 2, close), opts)}</del>`
        i = close + 2
        continue
      }
    }
    if (s.startsWith('==', i)) {
      const close = s.indexOf('==', i + 2)
      if (close > i + 2) {
        out += `<mark>${renderInlineMarkdownHtml(s.slice(i + 2, close), opts)}</mark>`
        i = close + 2
        continue
      }
    }
    if ((s[i] === '*' || s[i] === '_') && s[i + 1] !== s[i] && s[i + 1] !== ' ') {
      const prev = i > 0 ? s[i - 1] : ''
      if (!(s[i] === '_' && /[A-Za-z0-9]/.test(prev))) {
        const close = s.indexOf(s[i], i + 1)
        const after = close + 1 < s.length ? s[close + 1] : ''
        if (close > i + 1 && s[close - 1] !== ' ' && !(s[i] === '_' && /[A-Za-z0-9]/.test(after))) {
          out += `<em>${renderInlineMarkdownHtml(s.slice(i + 1, close), opts)}</em>`
          i = close + 1
          continue
        }
      }
    }
    out += escapeHtml(s[i])
    i += 1
  }
  return out
}

function splitTableRow(line) {
  let t = line.trim()
  if (t.startsWith('|')) t = t.slice(1)
  if (t.endsWith('|') && !t.endsWith('\\|')) t = t.slice(0, -1)
  const cells = []
  let cur = ''
  let inCode = false
  for (let i = 0; i < t.length; i += 1) {
    if (t[i] === '\\' && t[i + 1] === '|') { cur += '|'; i += 1; continue }
    if (t[i] === '`') inCode = !inCode
    if (t[i] === '|' && !inCode) { cells.push(cur.trim()); cur = ''; continue }
    cur += t[i]
  }
  cells.push(cur.trim())
  return cells
}

function isTableSep(line) {
  const t = line.trim()
  if (!t.includes('-')) return false
  const cells = splitTableRow(t)
  return cells.length > 0 && cells.every(c => /^:?-{3,}:?$/.test(c))
}

function renderMarkdownBlocksHtml(markdown, opts = {}) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
  const locale = opts.locale === 'zh' ? 'zh' : 'en'
  const palette = opts.palette
  const out = []
  let i = 0
  let uid = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i += 1; continue }

    const fence = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s`~]*)?.*$/.exec(line)
    if (fence) {
      const ch = fence[1][0]
      const len = fence[1].length
      const lang = (fence[2] || '').trim().toLowerCase()
      const codeLines = []
      i += 1
      const closeRe = new RegExp(`^ {0,3}${ch}{${len},}[ \\t]*$`)
      while (i < lines.length && !closeRe.test(lines[i])) {
        codeLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) i += 1
      const code = codeLines.join('\n')
      uid += 1
      if (lang === 'mermaid' || lang === 'mmd') {
        const rendered = renderMermaidSvg(code, palette, uid, opts.mermaidAlign)
        if (rendered) { out.push(rendered); continue }
      }
      if (lang === 'chart') {
        const rendered = renderChartSvg(code, palette)
        if (rendered) { out.push(rendered); continue }
      }
      if (lang === 'svg') {
        const rendered = sanitizeInlineSvg(code)
        if (rendered) { out.push(rendered); continue }
      }
      const badge = lang ? `<div class="m-code-lang">${escapeHtml(lang)}</div>` : ''
      out.push(`<div class="m-code-wrap">${badge}<pre><code>${escapeHtml(code)}</code></pre></div>`)
      continue
    }

    const heading = /^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*$/.exec(line)
    if (heading) {
      const lvl = Math.min(6, Math.max(1, heading[1].length))
      out.push(`<h${lvl}>${renderInlineMarkdownHtml(heading[2].trim(), opts)}</h${lvl}>`)
      i += 1
      continue
    }

    if (/^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(line)) {
      out.push('<hr/>')
      i += 1
      continue
    }

    if (/^ {0,3}>/.test(line)) {
      const qLines = []
      while (i < lines.length && /^ {0,3}>/.test(lines[i])) {
        qLines.push(lines[i].replace(/^ {0,3}> ?/, ''))
        i += 1
      }
      const callout = /^\[!(note|tip|warning|important|caution)\][ \t]*(.*)$/i.exec((qLines[0] || '').trim())
      if (callout) {
        const kind = callout[1].toLowerCase()
        const label = CALLOUT_LABELS[locale][kind] || kind.toUpperCase()
        const rest = callout[2] ? [callout[2], ...qLines.slice(1)] : qLines.slice(1)
        const inner = renderMarkdownBlocksHtml(rest.join('\n'), opts)
        out.push(`<div class="m-callout m-callout-${kind}"><div class="m-callout-title">${escapeHtml(label)}</div>${inner}</div>`)
      } else {
        out.push(`<blockquote>${renderMarkdownBlocksHtml(qLines.join('\n'), opts)}</blockquote>`)
      }
      continue
    }

    if (line.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const headerCells = splitTableRow(line)
      const bodyRows = []
      i += 2
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(splitTableRow(lines[i]))
        i += 1
      }
      const cols = Math.max(headerCells.length, ...bodyRows.map(r => r.length), 1)
      const ths = Array.from({ length: cols }, (_, c) => `<th>${renderInlineMarkdownHtml(headerCells[c] ?? '', opts)}</th>`).join('')
      const trs = bodyRows.map(r => `<tr>${Array.from({ length: cols }, (_, c) => `<td>${renderInlineMarkdownHtml(r[c] ?? '', opts)}</td>`).join('')}</tr>`).join('')
      out.push(`<div class="m-table-wrap"><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`)
      continue
    }

    const taskM = /^[ \t]*[-*+][ \t]+\[([ xX])\][ \t]+(.*)$/.exec(line)
    const ulM = !taskM ? /^[ \t]*[-*+][ \t]+(.*)$/.exec(line) : null
    const olM = !taskM && !ulM ? /^[ \t]*(\d+)[.)][ \t]+(.*)$/.exec(line) : null
    if (taskM || ulM || olM) {
      const kind = taskM ? 'task' : (olM ? 'ol' : 'ul')
      const items = []
      while (i < lines.length) {
        const tm = /^[ \t]*[-*+][ \t]+\[([ xX])\][ \t]+(.*)$/.exec(lines[i])
        const um = !tm ? /^[ \t]*[-*+][ \t]+(.*)$/.exec(lines[i]) : null
        const om = !tm && !um ? /^[ \t]*\d+[.)][ \t]+(.*)$/.exec(lines[i]) : null
        const curKind = tm ? 'task' : (om ? 'ol' : (um ? 'ul' : ''))
        if (curKind !== kind) break
        if (kind === 'task') {
          const checked = tm[1].toLowerCase() === 'x'
          items.push(`<li class="m-task${checked ? ' is-done' : ''}"><span class="m-chk" aria-hidden="true">${checked ? '✓' : ''}</span><span>${renderInlineMarkdownHtml(tm[2], opts)}</span></li>`)
        } else {
          items.push(`<li>${renderInlineMarkdownHtml((om ? om[1] : um[1]) || '', opts)}</li>`)
        }
        i += 1
      }
      if (kind === 'ol') out.push(`<ol>${items.join('')}</ol>`)
      else if (kind === 'task') out.push(`<ul class="m-task-list">${items.join('')}</ul>`)
      else out.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    const para = [line]
    i += 1
    while (
      i < lines.length
      && lines[i].trim()
      && !/^ {0,3}(?:`{3,}|~{3,}|#{1,6}[ \t]|>)/.test(lines[i])
      && !/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/.test(lines[i])
      && !/^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(lines[i])
      && !(lines[i].includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1]))
    ) {
      para.push(lines[i])
      i += 1
    }
    const joined = para.join('\n').replace(/ {2}\n/g, '<br/>').replace(/\n/g, ' ')
    out.push(`<p>${renderInlineMarkdownHtml(joined, opts)}</p>`)
  }
  return out.join('\n')
}

function renderBoardOverviewSvg(memorial, palette, inlineImages, sel = null) {
  const allNodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
  const nodes = sel ? filterBoardNodes(allNodes, sel) : allNodes
  if (nodes.length === 0) return ''
  const nodeById = new Map(allNodes.map(n => [n.id, n]))
  const sorted = nodes
    .slice()
    .toSorted((a, b) => (a.type === 'frame' ? -1 : 0) - (b.type === 'frame' ? -1 : 0) || ((a.zIndex || 0) - (b.zIndex || 0)))

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const n of sorted) {
    const b = nodeBounds(n, nodeById)
    minX = Math.min(minX, b.x)
    minY = Math.min(minY, b.y)
    maxX = Math.max(maxX, b.x + b.w)
    maxY = Math.max(maxY, b.y + b.h)
  }
  if (!Number.isFinite(minX)) return ''
  const pad = 32
  const vw = Math.max(240, Math.round(maxX - minX + pad * 2))
  const vh = Math.max(160, Math.round(maxY - minY + pad * 2))
  const ox = minX - pad
  const oy = minY - pad

  const pieces = []
  for (const n of sorted) {
    const cm = BOARD_COLOR_MAP[n.color] || BOARD_COLOR_MAP.slate
    const x = (Number(n.x) || 0) - ox
    const y = (Number(n.y) || 0) - oy
    const w = Math.max(20, Number(n.w) || 120)
    const h = Math.max(20, Number(n.h) || 60)
    if (n.type === 'frame') {
      pieces.push(`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${palette.surface}" fill-opacity="0.72" stroke="${palette.borderStrong}" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${x + 10}" y="${y - 8}" font-size="13" font-weight="600" fill="${palette.muted}">${escapeHtml(n.title || 'Frame')}</text></g>`)
    } else if (n.type === 'sticky') {
      const lines = wrapLabel(n.text || '', Math.max(80, w - 24))
      const textSvg = lines.map((l, idx) => `<text x="${x + 12}" y="${y + 24 + idx * 17}" font-size="12.5" font-weight="500" fill="${cm.stickyText}">${escapeHtml(l)}</text>`).join('')
      pieces.push(`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${cm.stickyBg}" stroke="${cm.stickyBorder}" stroke-width="1.2"/>${textSvg}</g>`)
    } else if (n.type === 'markdown' || n.type === 'canvas') {
      const titleTxt = n.title || sanitizeExportPath(n.path) || (n.type === 'canvas' ? 'Canvas' : 'Card')
      const bodyTxt = n.type === 'canvas' ? sanitizeExportPath(n.path) : (n.text || '').split('\n')[0] || ''
      const bodyLines = wrapLabel(bodyTxt, Math.max(80, w - 28))
      const bodySvg = bodyLines.map((l, idx) => `<text x="${x + 14}" y="${y + 46 + idx * 16}" font-size="11.5" fill="${palette.muted}">${escapeHtml(l)}</text>`).join('')
      pieces.push(`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${palette.surface}" stroke="${palette.borderStrong}" stroke-width="1.2"/><text x="${x + 14}" y="${y + 26}" font-size="13.5" font-weight="600" fill="${palette.text}">${escapeHtml(titleTxt.slice(0, 42))}</text>${bodySvg}</g>`)
    } else if (n.type === 'image') {
      const dataUrl = inlineImages?.get(`board:${n.id}`) || ''
      const caption = n.caption || n.alt || sanitizeExportPath(n.path) || 'Image'
      if (dataUrl) {
        pieces.push(`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${palette.surface}" stroke="${palette.borderStrong}" stroke-width="1"/><image href="${escapeXmlAttr(dataUrl)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/><text x="${x + 4}" y="${y + h + 15}" font-size="11.5" fill="${palette.muted}">${escapeHtml(caption.slice(0, 48))}</text></g>`)
      } else {
        pieces.push(`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${palette.surfaceAlt}" stroke="${palette.borderStrong}" stroke-width="1"/><text x="${x + w / 2}" y="${y + h / 2}" text-anchor="middle" font-size="12" fill="${palette.muted}">${escapeHtml(caption.slice(0, 40))}</text></g>`)
      }
    } else if (n.type === 'text') {
      const fs = Number(n.fontSize) || 17
      pieces.push(`<text x="${x + 4}" y="${y + fs + 2}" font-size="${fs}" font-weight="600" fill="${n.color === 'slate' ? palette.text : cm.stroke}">${escapeHtml((n.text || '').slice(0, 80))}</text>`)
    } else if (n.type === 'rect') {
      const dash = n.dashed ? ' stroke-dasharray="7 5"' : ''
      const lbl = n.label ? `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${cm.stroke}">${escapeHtml(n.label)}</text>` : ''
      pieces.push(`<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${cm.fill}" stroke="${cm.stroke}" stroke-width="${n.strokeWidth || 2}"${dash}/>${lbl}</g>`)
    } else if (n.type === 'ellipse') {
      const dash = n.dashed ? ' stroke-dasharray="7 5"' : ''
      const lbl = n.label ? `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="12.5" font-weight="600" fill="${cm.stroke}">${escapeHtml(n.label)}</text>` : ''
      pieces.push(`<g><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${cm.fill}" stroke="${cm.stroke}" stroke-width="${n.strokeWidth || 2}"${dash}/>${lbl}</g>`)
    } else if (n.type === 'freehand' && Array.isArray(n.points) && n.points.length > 1) {
      const pts = n.points.map(pt => `${(pt[0] - ox).toFixed(1)},${(pt[1] - oy).toFixed(1)}`).join(' ')
      pieces.push(`<polyline fill="none" stroke="${cm.stroke}" stroke-width="${n.strokeWidth || 2.5}" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>`)
    } else if (n.type === 'arrow' || n.type === 'line') {
      const seg = resolveConnectorSegment(n, nodeById)
      if (seg) {
        const ax1 = seg.x1 - ox
        const ay1 = seg.y1 - oy
        const ax2 = seg.x2 - ox
        const ay2 = seg.y2 - oy
        const dash = n.dashed ? ' stroke-dasharray="7 5"' : ''
        const marker = n.type === 'arrow' ? ' marker-end="url(#m-board-arrow)"' : ''
        const lbl = n.label ? `<text x="${((ax1 + ax2) / 2).toFixed(1)}" y="${((ay1 + ay2) / 2 - 6).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="500" fill="${cm.stroke}">${escapeHtml(n.label)}</text>` : ''
        pieces.push(`<g><line x1="${ax1.toFixed(1)}" y1="${ay1.toFixed(1)}" x2="${ax2.toFixed(1)}" y2="${ay2.toFixed(1)}" stroke="${cm.stroke}" stroke-width="${n.strokeWidth || 2}"${dash}${marker}/>${lbl}</g>`)
      }
    }
  }

  return `<figure class="m-vis"><div class="m-vis-scroll"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${Math.min(820, vw)}" style="max-width:100%;height:auto;background:${palette.boardBg};border-radius:10px" role="img" aria-label="${escapeXmlAttr(memorial.title || 'Board')}"><defs><marker id="m-board-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="${palette.muted}"/></marker></defs>${pieces.join('')}</svg></div></figure>`
}

function getThemePalette(theme) {
  if (theme === 'dark') {
    return {
      bg: '#111318',
      surface: '#181b22',
      surfaceAlt: '#222631',
      text: '#eef1f6',
      muted: '#9ca3af',
      border: '#2c313d',
      borderStrong: '#3b4252',
      accent: '#60a5fa',
      warn: '#f59e0b',
      danger: '#f87171',
      success: '#34d399',
      markBg: 'rgba(250,204,21,0.26)',
      boardBg: '#14171f',
    }
  }
  return {
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceAlt: '#f1f5f9',
    text: '#0f172a',
    muted: '#64748b',
    border: '#e2e8f0',
    borderStrong: '#cbd5e1',
    accent: '#2563eb',
    warn: '#d97706',
    danger: '#dc2626',
    success: '#059669',
    markBg: '#fef08a',
    boardBg: '#f8fafc',
  }
}

function resolveBodyPalette(fallbackTheme) {
  const base = getThemePalette(fallbackTheme)
  if (typeof document === 'undefined' || !document.body || typeof window?.getComputedStyle !== 'function') {
    return base
  }
  const cs = window.getComputedStyle(document.body)
  const pick = (token, fallback) => {
    const val = cs.getPropertyValue(token).trim()
    return val || fallback
  }
  return {
    ...base,
    bg: pick('--dsw-alias-bg-base', base.bg),
    surface: pick('--dsw-alias-bg-layer-1', base.surface),
    surfaceAlt: pick('--dsw-alias-bg-layer-2', base.surfaceAlt),
    text: pick('--dsw-alias-label-primary', base.text),
    muted: pick('--dsw-alias-label-secondary', base.muted),
    border: pick('--dsw-alias-border-l1', base.border),
    borderStrong: pick('--dsw-alias-border-l2', base.borderStrong),
    accent: pick('--dsw-alias-state-business-primary', base.accent),
    warn: pick('--dsw-alias-state-warn-primary', base.warn),
    danger: pick('--dsw-alias-state-error-primary', base.danger),
    success: pick('--dsw-alias-state-success-primary', base.success),
  }
}

export function detectCurrentTheme() {
  if (typeof document !== 'undefined' && document.body && typeof window?.getComputedStyle === 'function') {
    const cs = window.getComputedStyle(document.body)
    const scheme = (cs.colorScheme || '').toLowerCase()
    if (scheme.includes('dark')) return 'dark'
    if (scheme.includes('light')) return 'light'
    const bg = cs.backgroundColor || ''
    const m = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/.exec(bg)
    if (m) {
      const lum = 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3])
      return lum < 128 ? 'dark' : 'light'
    }
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

function buildDocumentArticleXhtml(memorial, opts = {}) {
  const locale = opts.locale === 'zh' ? 'zh' : 'en'
  const s = stringsFor(locale)
  const theme = opts.theme === 'dark' ? 'dark' : 'light'
  const palette = opts.palette || getThemePalette(theme)
  const sel = resolveExportSelection(opts)
  const isBoard = memorial?.kind === 'board'
  const revision = isBoard ? null : pickRevision(memorial, opts.version)
  const version = revision?.version ?? memorial?.currentVersion ?? 1
  const statusMap = STATUS_LABELS[locale]
  const statusLabel = statusMap[memorial?.reviewStatus] || statusMap.unread
  const updated = formatExportDate(isBoard ? (memorial?.board?.updatedAt || memorial?.updatedAt) : (revision?.capturedAt || memorial?.updatedAt))

  const badges = [
    `<span class="m-pill">${escapeHtml(isBoard ? s.boardKind : `v${version}`)}</span>`,
    `<span class="m-pill m-pill-${escapeXmlAttr(memorial?.reviewStatus || 'unread')}">${escapeHtml(statusLabel)}</span>`,
  ]
  if (memorial?.frozen) badges.push(`<span class="m-pill">${escapeHtml(s.frozen)}</span>`)
  if (updated) badges.push(`<span class="m-meta-date">${escapeHtml(updated)}</span>`)

  const bodyBlocks = []
  if (isBoard) {
    if (sel.boardMap) {
      const svgOverview = renderBoardOverviewSvg(memorial, palette, opts.inlineImages, sel)
      if (svgOverview) bodyBlocks.push(svgOverview)
    }
    const boardMd = buildBoardMarkdown(memorial, { ...opts, locale, sections: { ...sel, meta: false } })
    if (boardMd.trim()) {
      bodyBlocks.push(renderMarkdownBlocksHtml(boardMd, { locale, palette, inlineImages: opts.inlineImages, mermaidAlign: opts.mermaidAlign }))
    }
  } else {
    if (sel.revisionNotes) {
      const addressed = collectAddressedItems(memorial, revision)
      if (addressed.length > 0) {
        const rows = addressed.map(item => {
          const det = item.note || item.quote
          const detHtml = det ? `<span class="m-ev-det">${escapeHtml(det)}</span>` : ''
          return `<li class="m-ev-item"><span class="m-ev-badge m-ann-id">${escapeHtml(item.shortId)}</span><div class="m-ev-body">${item.targetLabel ? `<strong>${escapeHtml(item.targetLabel)}</strong>` : ''}${detHtml}</div></li>`
        }).join('')
        bodyBlocks.push(`<section class="m-section"><h2>${escapeHtml(s.revisionNotes)}</h2><ul class="m-ev-list">${rows}</ul></section>`)
      }
    }

    const { cleanBody, chapters } = extractDocBodyChapters(memorial, revision, locale)
    if (sel.body && chapters.length > 0) {
      const selectedChapters = sel.bodyChapterSet
        ? chapters.filter(ch => sel.bodyChapterSet.has(ch.id))
        : chapters
      const bodyMdParts = []
      const flushBodyMd = () => {
        if (bodyMdParts.length === 0) return
        bodyBlocks.push(renderMarkdownBlocksHtml(bodyMdParts.join('\n\n'), { locale, palette, inlineImages: opts.inlineImages, mermaidAlign: opts.mermaidAlign }))
        bodyMdParts.length = 0
      }
      for (const ch of selectedChapters) {
        if (ch.isSummaryFallback && revision?.summary) {
          flushBodyMd()
          const sum = revision.summary
          const parts = []
          if (sum.conclusion) parts.push(`<p>${renderInlineMarkdownHtml(sum.conclusion, { inlineImages: opts.inlineImages })}</p>`)
          if (sum.impact) parts.push(`<p><strong>${escapeHtml(s.impact)}:</strong> ${renderInlineMarkdownHtml(sum.impact, { inlineImages: opts.inlineImages })}</p>`)
          if (sum.unverified) parts.push(`<p><strong>${escapeHtml(s.unverified)}:</strong> ${renderInlineMarkdownHtml(sum.unverified, { inlineImages: opts.inlineImages })}</p>`)
          if (parts.length > 0) bodyBlocks.push(`<section class="m-section">${parts.join('')}</section>`)
        } else if (ch.isExtraSection) {
          flushBodyMd()
          bodyBlocks.push(`<section class="m-section"><h2>${escapeHtml(ch.sectionTitle || '')}</h2>${renderMarkdownBlocksHtml(ch.sectionBody || '', { locale, palette, inlineImages: opts.inlineImages, mermaidAlign: opts.mermaidAlign })}</section>`)
        } else if (ch.markdown) {
          bodyMdParts.push(ch.markdown)
        }
      }
      flushBodyMd()
    }

    const sections = Array.isArray(revision?.sections) ? revision.sections : []
    if (sel.comparisons) {
      for (const sec of sections) {
        if (!sec || sec.type !== 'comparison' || !Array.isArray(sec.candidates) || sec.candidates.length === 0) continue
        const dims = Array.isArray(sec.dimensions) ? sec.dimensions : []
        const headers = ['Option', 'Summary', ...dims].map(h => `<th>${escapeHtml(h)}</th>`).join('')
        const rows = sec.candidates.map(c => {
          const cols = [c.title || '', c.summary || '', ...dims.map((_, idx) => c.cells?.[idx] ?? '')]
          return `<tr>${cols.map(v => `<td>${renderInlineMarkdownHtml(String(v), { inlineImages: opts.inlineImages })}</td>`).join('')}</tr>`
        }).join('')
        bodyBlocks.push(`<section class="m-section"><h2>${escapeHtml(sec.title || 'Comparison')}</h2><div class="m-table-wrap"><table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div></section>`)
      }
    }

    if (sel.evidence) {
      const evGroups = collectDocEvidenceGroups(revision, cleanBody, s)
      for (const group of evGroups) {
        const rows = group.items.map(e => {
          const st = e.status === 'verified' ? s.verified : (e.status === 'failed' ? s.failed : s.unverified)
          const cls = e.status === 'verified' ? 'is-ok' : (e.status === 'failed' ? 'is-bad' : 'is-warn')
          const src = e.sourcePath ? `<span class="m-ev-src">${escapeHtml(sanitizeExportPath(e.sourcePath))}</span>` : ''
          const det = e.detail ? `<span class="m-ev-det">${escapeHtml(e.detail)}</span>` : ''
          return `<li class="m-ev-item"><span class="m-ev-badge ${cls}">${escapeHtml(st)}</span><div class="m-ev-body"><strong>${escapeHtml(e.claim)}</strong>${det}${src}</div></li>`
        }).join('')
        bodyBlocks.push(`<section class="m-section"><h2>${escapeHtml(group.title)}</h2><ul class="m-ev-list">${rows}</ul></section>`)
      }
    }

    if (sel.attachments) {
      const attachments = Array.isArray(revision?.attachments) ? revision.attachments : []
      if (attachments.length > 0) {
        const rows = attachments.map(att => {
          const kindLabel = formatAttachmentKind(att.kind, s)
          const cleanPath = att.path ? sanitizeExportPath(att.path) : ''
          const label = att.label || cleanPath || kindLabel
          const src = cleanPath && cleanPath !== label ? `<span class="m-ev-src">${escapeHtml(cleanPath)}</span>` : ''
          const det = att.description ? `<span class="m-ev-det">${escapeHtml(att.description)}</span>` : ''
          return `<li class="m-ev-item"><span class="m-ev-badge">${escapeHtml(kindLabel)}</span><div class="m-ev-body"><strong>${escapeHtml(label)}</strong>${det}${src}</div></li>`
        }).join('')
        bodyBlocks.push(`<section class="m-section"><h2>${escapeHtml(s.attachments)}</h2><ul class="m-ev-list">${rows}</ul></section>`)
      }
    }

    if (sel.decisions) {
      const decisionSections = sections.filter(sec => sec?.type === 'decision' && Array.isArray(sec.options) && sec.options.length > 0)
      if (decisionSections.length > 0) {
        const cards = decisionSections.map(sec => {
          const picked = new Set(Array.isArray(memorial.pickedOptions?.[sec.id]) ? memorial.pickedOptions[sec.id] : [])
          const rawTitle = typeof sec.title === 'string' ? sec.title.trim() : ''
          const secTitle = !rawTitle || rawTitle.toLowerCase() === 'options' ? s.decisionOptionsTitle : rawTitle
          const rawPrompt = typeof sec.prompt === 'string' ? sec.prompt.trim() : ''
          const secPrompt = rawPrompt && rawPrompt.toLowerCase() === 'choose the preferred option' ? s.decisionDefaultPrompt : rawPrompt
          const optsHtml = sec.options.map(opt => {
            const isPicked = picked.has(opt.id)
            const rec = opt.recommended ? `<span class="m-rec">${escapeHtml(s.recommended)}</span>` : ''
            const desc = opt.description ? `<p class="m-dec-desc">${escapeHtml(opt.description)}</p>` : ''
            return `<div class="m-dec-opt${isPicked ? ' is-picked' : ''}"><div class="m-dec-opt-head"><span class="m-dec-mark">${isPicked ? '✓' : '○'}</span><strong class="m-dec-opt-title">${escapeHtml(opt.title)}</strong>${rec}</div>${desc}</div>`
          }).join('')
          return `<div class="m-dec-card"><h3>${escapeHtml(secTitle || s.decisions)}</h3>${secPrompt ? `<p class="m-dec-prompt">${escapeHtml(secPrompt)}</p>` : ''}<div class="m-dec-grid">${optsHtml}</div></div>`
        }).join('')
        bodyBlocks.push(`<section class="m-section"><h2>${escapeHtml(s.decisions)}</h2>${cards}</section>`)
      }
    }

    if (sel.annotations) {
      const anns = (memorial.annotations ?? []).filter(a => a && a.observedVersion === version)
      if (anns.length > 0) {
        const intents = INTENT_LABELS[locale]
        const cards = anns.map(ann => {
          const intentTxt = intents[ann.intent] || ann.intent || ''
          const quote = ann.quote ? `<blockquote class="m-ann-quote">${escapeHtml(ann.quote)}</blockquote>` : ''
          const note = ann.note ? `<p class="m-ann-note">${escapeHtml(ann.note)}</p>` : ''
          return `<div class="m-ann-card"><div class="m-ann-head"><span class="m-ann-id">${escapeHtml(ann.shortId || 'Z')}</span>${intentTxt ? `<span class="m-ann-intent">${escapeHtml(intentTxt)}</span>` : ''}${ann.targetLabel ? `<span class="m-ann-target">${escapeHtml(ann.targetLabel)}</span>` : ''}</div>${quote}${note}</div>`
        }).join('')
        bodyBlocks.push(`<section class="m-section m-ann-section"><h2>${escapeHtml(s.annotations)}</h2><div class="m-ann-list">${cards}</div></section>`)
      }
    }
  }

  const headHtml = sel.meta
    ? `<header class="m-head"><h1 class="m-title">${escapeHtml(memorial?.title || 'Memorial')}</h1><div class="m-meta">${badges.join('')}</div></header>`
    : ''
  const footHtml = sel.meta
    ? `<footer class="m-foot"><span>${escapeHtml(s.exportedBy)}</span></footer>`
    : ''
  return `<article class="m-doc">${headHtml}<div class="m-body">${bodyBlocks.join('\n')}</div>${footHtml}</article>`
}

function buildStandaloneCss(forStaticRaster = false, staticPalette = null) {
  const vars = forStaticRaster && staticPalette
    ? `:root{--bg:${staticPalette.bg};--surface:${staticPalette.surface};--surface-alt:${staticPalette.surfaceAlt};--text:${staticPalette.text};--muted:${staticPalette.muted};--border:${staticPalette.border};--border-strong:${staticPalette.borderStrong};--accent:${staticPalette.accent};--warn:${staticPalette.warn};--danger:${staticPalette.danger};--success:${staticPalette.success};--mark:${staticPalette.markBg}}`
    : `:root,[data-theme="light"]{--bg:#f8fafc;--surface:#ffffff;--surface-alt:#f1f5f9;--text:#0f172a;--muted:#64748b;--border:#e2e8f0;--border-strong:#cbd5e1;--accent:#2563eb;--warn:#d97706;--danger:#dc2626;--success:#059669;--mark:#fef08a}
[data-theme="dark"]{--bg:#111318;--surface:#181b22;--surface-alt:#222631;--text:#eef1f6;--muted:#9ca3af;--border:#2c313d;--border-strong:#3b4252;--accent:#60a5fa;--warn:#f59e0b;--danger:#f87171;--success:#34d399;--mark:rgba(250,204,21,.26)}`

  return `${vars}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:var(--bg);color:var(--text);font:15px/1.72 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}
.m-page{max-width:860px;margin:0 auto;padding:32px 24px 64px}
.m-toolbar{display:flex;justify-content:flex-end;margin-bottom:16px}
.m-theme-btn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:500 12.5px/1 inherit;cursor:pointer}
.m-doc{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:36px 40px;box-shadow:0 4px 20px rgba(0,0,0,.04)}
.m-head{padding-bottom:18px;margin-bottom:24px;border-bottom:1px solid var(--border)}
.m-title{margin:0 0 12px;font-size:28px;font-weight:750;line-height:1.28;letter-spacing:-.02em;color:var(--text)}
.m-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--muted)}
.m-pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;background:var(--surface-alt);color:var(--text);font-weight:600;font-size:12px}
.m-pill-done{color:var(--success)}
.m-pill-needs-decision{color:var(--warn)}
.m-body>:first-child,.m-body>.m-section:first-child{margin-top:0}
.m-body h1{margin:28px 0 12px;font-size:1.55em;font-weight:700;line-height:1.3}
.m-body h2{margin:26px 0 10px;font-size:1.32em;font-weight:680;line-height:1.35;padding-bottom:6px;border-bottom:1px solid var(--border)}
.m-body h3{margin:20px 0 8px;font-size:1.12em;font-weight:650;line-height:1.4}
.m-body h4,.m-body h5,.m-body h6{margin:16px 0 6px;font-size:1em;font-weight:650}
.m-body p{margin:0 0 12px}
.m-body ul,.m-body ol{margin:6px 0 14px;padding-left:24px}
.m-body li{margin:4px 0}
.m-task-list{list-style:none;padding-left:2px}
.m-task{display:flex;align-items:flex-start;gap:8px}
.m-task.is-done{color:var(--muted);text-decoration:line-through}
.m-chk{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;margin-top:4px;border:1.5px solid var(--border-strong);border-radius:4px;font-size:11px;font-weight:700;color:var(--accent);flex:none}
.m-body blockquote{margin:12px 0 16px;padding:6px 0 6px 14px;border-left:3px solid var(--border-strong);color:var(--muted)}
.m-body blockquote>p:last-child{margin-bottom:0}
.m-callout{margin:14px 0;padding:12px 16px;border:1px solid var(--border);border-left:4px solid var(--accent);border-radius:10px;background:var(--surface-alt)}
.m-callout-tip{border-left-color:var(--success)}
.m-callout-warning,.m-callout-caution{border-left-color:var(--warn)}
.m-callout-important{border-left-color:var(--danger)}
.m-callout-title{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px;color:var(--text)}
.m-callout p:last-child{margin-bottom:0}
.m-code-wrap{position:relative;margin:14px 0;border:1px solid var(--border);border-radius:10px;background:var(--surface-alt);overflow:hidden}
.m-code-lang{padding:5px 12px;border-bottom:1px solid var(--border);font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--muted);text-transform:uppercase}
.m-code-wrap pre{margin:0;padding:12px 14px;overflow-x:auto;font:13px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace}
.m-body code{padding:1px 5px;border-radius:5px;background:var(--surface-alt);font:.88em ui-monospace,SFMono-Regular,Menlo,monospace}
.m-code-wrap pre code{padding:0;background:transparent;font:inherit}
.m-body mark{padding:1px 4px;border-radius:4px;background:var(--mark);color:inherit}
.m-body a{color:var(--accent);text-decoration:underline;text-underline-offset:2px}
.m-body hr{margin:20px 0;border:0;border-top:1px solid var(--border)}
.m-img{display:block;max-width:100%;height:auto;margin:14px 0;border-radius:10px;border:1px solid var(--border)}
.m-img-fallback{display:inline-block;padding:2px 8px;border-radius:6px;background:var(--surface-alt);color:var(--muted);font-size:12.5px}
.m-table-wrap{margin:14px 0;overflow-x:auto}
table{width:100%;border-collapse:collapse;border:1px solid var(--border);border-radius:8px;font-size:13.5px}
th,td{padding:8px 11px;border:1px solid var(--border);text-align:left;vertical-align:top}
th{background:var(--surface-alt);font-weight:650}
.m-vis{margin:16px 0;padding:12px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface-alt)}
.m-vis-cap{font-size:12px;font-weight:650;color:var(--muted);margin-bottom:10px}
.m-vis-scroll{overflow-x:auto}
.m-vis svg{display:block;max-width:100%;height:auto}
.m-mermaid-svg{margin:0 auto}
.m-mermaid-svg.is-align-left{margin:0 auto 0 0}
.m-mermaid-svg.is-align-center{margin:0 auto}
.m-mermaid-svg.is-align-right{margin:0 0 0 auto}
.m-section{margin-top:24px}
.m-ev-list{list-style:none;padding:0;margin:10px 0;display:flex;flex-direction:column;gap:8px}
.m-ev-item{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-alt)}
.m-ev-badge{flex:none;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:650;background:var(--surface)}
.m-ev-badge.is-ok{color:var(--success)}
.m-ev-badge.is-warn{color:var(--warn)}
.m-ev-badge.is-bad{color:var(--danger)}
.m-ev-body{display:flex;flex-direction:column;gap:3px;min-width:0}
.m-ev-det,.m-ev-src{font-size:12.5px;color:var(--muted)}
.m-dec-card{margin:12px 0;padding:14px 16px;border:1px solid var(--border);border-radius:12px;background:var(--surface-alt)}
.m-dec-card h3{margin:0 0 6px}
.m-dec-prompt{margin:0 0 12px;font-size:13px;color:var(--muted)}
.m-dec-grid{display:flex;flex-direction:column;gap:8px}
.m-dec-opt{padding:11px 14px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}
.m-dec-opt.is-picked{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.m-dec-opt-head{display:flex;align-items:flex-start;gap:8px}
.m-dec-opt-title{flex:1 1 auto;min-width:0;line-height:1.55;overflow-wrap:anywhere}
.m-dec-mark{flex:none;color:var(--accent);font-weight:700;line-height:1.55}
.m-rec{flex:none;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:600;line-height:1.3;white-space:nowrap;background:var(--surface-alt);color:var(--accent)}
.m-dec-desc{margin:5px 0 0 22px;font-size:12.5px;line-height:1.55;color:var(--muted);overflow-wrap:anywhere}
.m-ann-list{display:flex;flex-direction:column;gap:10px;margin-top:10px}
.m-ann-card{padding:12px 14px;border:1px solid var(--border);border-left:4px solid #dc2626;border-radius:10px;background:var(--surface-alt)}
.m-ann-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;font-size:12.5px}
.m-ann-id{font-weight:750;color:#dc2626}
.m-ann-intent{padding:1px 7px;border-radius:999px;background:var(--surface);font-weight:600;font-size:11.5px;color:var(--text)}
.m-ann-target{color:var(--muted)}
.m-ann-quote{margin:4px 0 6px;padding:3px 0 3px 10px;border-left:2px solid var(--border-strong);font-size:13px;color:var(--muted)}
.m-ann-note{margin:0;color:var(--text)}
.m-foot{margin-top:32px;padding-top:14px;border-top:1px solid var(--border);font-size:12px;color:var(--muted);text-align:right}
@media (max-width:640px){.m-page{padding:14px 10px 40px}.m-doc{padding:20px 16px;border-radius:12px}.m-title{font-size:22px}}
@media print{
  @page{margin:14mm 12mm;size:auto}
  html,body{background:#fff !important;color:#0f172a !important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  :root,[data-theme="dark"]{--bg:#fff;--surface:#fff;--surface-alt:#f8fafc;--text:#0f172a;--muted:#475569;--border:#cbd5e1;--border-strong:#94a3b8;--accent:#1d4ed8;--warn:#b45309;--danger:#b91c1c;--success:#047857;--mark:#fef08a}
  .m-toolbar{display:none !important}
  .m-page{max-width:none;padding:0}
  .m-doc{border:0;border-radius:0;padding:0;box-shadow:none}
  h1,h2,h3,h4{break-after:avoid;page-break-after:avoid}
  figure,.m-vis,.m-code-wrap,.m-callout,.m-table-wrap,.m-dec-card,.m-ann-card,.m-ev-item{break-inside:avoid;page-break-inside:avoid}
}`
}

export function buildExportHtml(memorial, opts = {}) {
  const locale = opts.locale === 'zh' ? 'zh' : 'en'
  const s = stringsFor(locale)
  const theme = opts.theme === 'dark' ? 'dark' : 'light'
  const palette = getThemePalette(theme)
  const title = memorial?.title || 'Memorial'
  const article = buildDocumentArticleXhtml(memorial, { ...opts, locale, theme, palette })
  const css = buildStandaloneCss(false)
  const labelLight = escapeHtml(s.themeLight)
  const labelDark = escapeHtml(s.themeDark)
  const script = `(function(){var b=document.getElementById('mThemeBtn');if(!b)return;var r=document.documentElement;function sync(){var d=r.getAttribute('data-theme')==='dark';b.textContent=d?${JSON.stringify(s.themeLight)}:${JSON.stringify(s.themeDark)};b.setAttribute('aria-pressed',String(d))}sync();b.addEventListener('click',function(){r.setAttribute('data-theme',r.getAttribute('data-theme')==='dark'?'light':'dark');sync()})})();`

  return `<!DOCTYPE html>
<html lang="${locale === 'zh' ? 'zh-CN' : 'en'}" data-theme="${theme}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(title)}</title>
<style>${css}</style>
</head>
<body>
<div class="m-page">
<div class="m-toolbar"><button type="button" class="m-theme-btn" id="mThemeBtn" aria-label="${escapeXmlAttr(s.toggleTheme)}">${theme === 'dark' ? labelLight : labelDark}</button></div>
${article}
</div>
<script>${script}</script>
</body>
</html>`
}

function collectDomInlineImages(rootEl) {
  const map = new Map()
  if (!rootEl || typeof document === 'undefined') return map
  const imgs = rootEl.querySelectorAll('img')
  for (const img of imgs) {
    if (!img.complete || !img.naturalWidth || !img.naturalHeight) continue
    try {
      const maxEdge = 1400
      const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * scale))
      const h = Math.max(1, Math.round(img.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx2d = canvas.getContext('2d')
      if (!ctx2d) continue
      ctx2d.drawImage(img, 0, 0, w, h)
      const dataUrl = canvas.toDataURL('image/png')
      const rawSrc = img.getAttribute('src') || ''
      const nodeId = img.getAttribute('data-board-node-id')
      if (nodeId) map.set(`board:${nodeId}`, dataUrl)
      if (rawSrc) {
        map.set(rawSrc, dataUrl)
        const base = sanitizeExportPath(rawSrc)
        if (base) map.set(base, dataUrl)
      }
    } catch {}
  }
  return map
}

function triggerDownloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

function triggerDownloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function downloadMarkdown(memorial, opts = {}) {
  const md = buildExportMarkdown(memorial, opts)
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
  triggerDownloadBlob(blob, `${sanitizeFileName(memorial?.title, 'memorial')}.md`)
  return md
}

export function downloadHtml(memorial, opts = {}) {
  const theme = opts.theme || detectCurrentTheme()
  const inlineImages = opts.inlineImages || collectDomInlineImages(opts.sourceEl)
  const html = buildExportHtml(memorial, { ...opts, theme, inlineImages })
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  triggerDownloadBlob(blob, `${sanitizeFileName(memorial?.title, 'memorial')}.html`)
  return html
}

export function printToPdf(memorial, opts = {}) {
  const inlineImages = opts.inlineImages || collectDomInlineImages(opts.sourceEl)
  const html = buildExportHtml(memorial, { ...opts, theme: 'light', inlineImages })
  if (typeof document === 'undefined') return false
  try {
    const iframe = document.createElement('iframe')
    iframe.setAttribute('aria-hidden', 'true')
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = '0'
    iframe.style.visibility = 'hidden'
    document.body.appendChild(iframe)
    const cleanup = () => {
      try { iframe.remove() } catch {}
    }
    const win = iframe.contentWindow
    const doc = iframe.contentDocument || win?.document
    if (!doc || !win) {
      cleanup()
      return openPrintWindowFallback(html)
    }
    doc.open()
    doc.write(html)
    doc.close()
    const runPrint = () => {
      try {
        win.focus()
        win.print()
      } catch {
        openPrintWindowFallback(html)
      } finally {
        setTimeout(cleanup, 1500)
      }
    }
    win.addEventListener('afterprint', cleanup, { once: true })
    setTimeout(runPrint, 240)
    return true
  } catch {
    return openPrintWindowFallback(html)
  }
}

function openPrintWindowFallback(html) {
  if (typeof window === 'undefined') return false
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const win = window.open(url, '_blank', 'noopener,noreferrer')
  if (!win) {
    URL.revokeObjectURL(url)
    return false
  }
  setTimeout(() => {
    try { win.print() } catch {}
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }, 400)
  return true
}

function drawWrappedCanvasText(ctx2d, text, x, y, maxW, lineH, maxLines = 12) {
  const paragraphs = String(text ?? '').split('\n')
  let curY = y
  let count = 0
  for (const para of paragraphs) {
    if (count >= maxLines) break
    let line = ''
    for (const ch of para) {
      const next = line + ch
      if (ctx2d.measureText(next).width > maxW && line) {
        ctx2d.fillText(line, x, curY)
        curY += lineH
        count += 1
        if (count >= maxLines) break
        line = ch
      } else {
        line = next
      }
    }
    if (count < maxLines) {
      ctx2d.fillText(line, x, curY)
      curY += lineH
      count += 1
    }
  }
  return curY
}

function renderBoardCanvasPng(memorial, opts = {}) {
  const allNodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
  const sel = resolveExportSelection(opts)
  const nodes = filterBoardNodes(allNodes, sel)
  if (nodes.length === 0 || typeof document === 'undefined') return null
  const theme = opts.theme || detectCurrentTheme()
  const palette = getThemePalette(theme)
  const nodeById = new Map(allNodes.map(n => [n.id, n]))
  const sorted = nodes
    .slice()
    .toSorted((a, b) => (a.type === 'frame' ? -1 : 0) - (b.type === 'frame' ? -1 : 0) || ((a.zIndex || 0) - (b.zIndex || 0)))

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const n of sorted) {
    const b = nodeBounds(n, nodeById)
    minX = Math.min(minX, b.x)
    minY = Math.min(minY, b.y)
    maxX = Math.max(maxX, b.x + b.w)
    maxY = Math.max(maxY, b.y + b.h)
  }
  if (!Number.isFinite(minX)) return null

  const pad = 40
  const worldW = Math.max(240, maxX - minX + pad * 2)
  const worldH = Math.max(180, maxY - minY + pad * 2)
  const MAX_EDGE = 2400
  const scale = Math.min(2, MAX_EDGE / Math.max(worldW, worldH))
  const cw = Math.max(120, Math.round(worldW * scale))
  const ch = Math.max(120, Math.round(worldH * scale))

  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx2d = canvas.getContext('2d')
  if (!ctx2d) return null

  ctx2d.fillStyle = palette.boardBg
  ctx2d.fillRect(0, 0, cw, ch)
  ctx2d.save()
  ctx2d.scale(scale, scale)
  ctx2d.translate(-(minX - pad), -(minY - pad))

  const domImgs = new Map()
  if (opts.sourceEl) {
    for (const img of opts.sourceEl.querySelectorAll('img[data-board-node-id]')) {
      const nid = img.getAttribute('data-board-node-id')
      if (nid && img.complete && img.naturalWidth > 0) domImgs.set(nid, img)
    }
  }

  const roundRect = (x, y, w, hVal, r) => {
    const rad = Math.min(r, w / 2, hVal / 2)
    ctx2d.beginPath()
    ctx2d.moveTo(x + rad, y)
    ctx2d.arcTo(x + w, y, x + w, y + hVal, rad)
    ctx2d.arcTo(x + w, y + hVal, x, y + hVal, rad)
    ctx2d.arcTo(x, y + hVal, x, y, rad)
    ctx2d.arcTo(x, y, x + w, y, rad)
    ctx2d.closePath()
  }

  for (const n of sorted) {
    const cm = BOARD_COLOR_MAP[n.color] || BOARD_COLOR_MAP.slate
    ctx2d.save()
    if (n.type === 'frame') {
      roundRect(n.x, n.y, n.w, n.h, 12)
      ctx2d.fillStyle = theme === 'dark' ? 'rgba(24,27,34,0.72)' : 'rgba(255,255,255,0.78)'
      ctx2d.fill()
      ctx2d.strokeStyle = palette.borderStrong
      ctx2d.lineWidth = 1.5
      ctx2d.setLineDash([6, 4])
      ctx2d.stroke()
      ctx2d.setLineDash([])
      ctx2d.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif'
      ctx2d.fillStyle = palette.muted
      ctx2d.fillText(n.title || 'Frame', n.x + 8, n.y - 8)
    } else if (n.type === 'image') {
      roundRect(n.x, n.y, n.w, n.h, 10)
      ctx2d.fillStyle = palette.surface
      ctx2d.fill()
      ctx2d.strokeStyle = palette.borderStrong
      ctx2d.lineWidth = 1
      ctx2d.stroke()
      const imgEl = domImgs.get(n.id)
      if (imgEl) {
        try {
          ctx2d.save()
          roundRect(n.x, n.y, n.w, n.h, 10)
          ctx2d.clip()
          ctx2d.drawImage(imgEl, n.x, n.y, n.w, n.h)
          ctx2d.restore()
        } catch {}
      }
      if (n.caption || n.alt) {
        ctx2d.font = '500 12px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx2d.fillStyle = palette.muted
        ctx2d.fillText((n.caption || n.alt).slice(0, 60), n.x + 4, n.y + n.h + 16)
      }
    } else if (n.type === 'sticky') {
      roundRect(n.x, n.y, n.w, n.h, 10)
      ctx2d.fillStyle = cm.stickyBg
      ctx2d.fill()
      ctx2d.strokeStyle = cm.stickyBorder
      ctx2d.lineWidth = 1.2
      ctx2d.stroke()
      ctx2d.fillStyle = cm.stickyText
      ctx2d.font = '500 13px -apple-system, BlinkMacSystemFont, sans-serif'
      drawWrappedCanvasText(ctx2d, n.text || '', n.x + 12, n.y + 24, n.w - 24, 18, Math.max(2, Math.floor((n.h - 24) / 18)))
    } else if (n.type === 'markdown' || n.type === 'canvas') {
      roundRect(n.x, n.y, n.w, n.h, 10)
      ctx2d.fillStyle = palette.surface
      ctx2d.fill()
      ctx2d.strokeStyle = palette.borderStrong
      ctx2d.lineWidth = 1.2
      ctx2d.stroke()
      ctx2d.fillStyle = palette.text
      ctx2d.font = '600 14px -apple-system, BlinkMacSystemFont, sans-serif'
      ctx2d.fillText((n.title || sanitizeExportPath(n.path) || 'Card').slice(0, 48), n.x + 14, n.y + 26)
      ctx2d.fillStyle = palette.muted
      ctx2d.font = '400 12.5px -apple-system, BlinkMacSystemFont, sans-serif'
      const bodyTxt = n.type === 'canvas' ? sanitizeExportPath(n.path) : (n.text || '')
      drawWrappedCanvasText(ctx2d, bodyTxt, n.x + 14, n.y + 48, n.w - 28, 17, Math.max(2, Math.floor((n.h - 54) / 17)))
    } else if (n.type === 'text') {
      ctx2d.fillStyle = n.color === 'slate' ? palette.text : cm.stroke
      const fs = Number(n.fontSize) || 18
      ctx2d.font = `600 ${fs}px -apple-system, BlinkMacSystemFont, sans-serif`
      drawWrappedCanvasText(ctx2d, n.text || '', n.x + 4, n.y + fs + 2, n.w - 8, Math.round(fs * 1.35), 10)
    } else if (n.type === 'rect') {
      roundRect(n.x, n.y, n.w, n.h, 8)
      ctx2d.fillStyle = cm.fill
      ctx2d.fill()
      ctx2d.strokeStyle = cm.stroke
      ctx2d.lineWidth = n.strokeWidth || 2.2
      if (n.dashed) ctx2d.setLineDash([7, 5])
      ctx2d.stroke()
      ctx2d.setLineDash([])
      if (n.label) {
        ctx2d.fillStyle = cm.stroke
        ctx2d.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx2d.textAlign = 'center'
        ctx2d.fillText(n.label, n.x + n.w / 2, n.y + n.h / 2 + 4)
      }
    } else if (n.type === 'ellipse') {
      ctx2d.beginPath()
      ctx2d.ellipse(n.x + n.w / 2, n.y + n.h / 2, n.w / 2, n.h / 2, 0, 0, Math.PI * 2)
      ctx2d.fillStyle = cm.fill
      ctx2d.fill()
      ctx2d.strokeStyle = cm.stroke
      ctx2d.lineWidth = n.strokeWidth || 2.2
      if (n.dashed) ctx2d.setLineDash([7, 5])
      ctx2d.stroke()
      ctx2d.setLineDash([])
      if (n.label) {
        ctx2d.fillStyle = cm.stroke
        ctx2d.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx2d.textAlign = 'center'
        ctx2d.fillText(n.label, n.x + n.w / 2, n.y + n.h / 2 + 4)
      }
    } else if (n.type === 'freehand' && Array.isArray(n.points) && n.points.length > 1) {
      ctx2d.beginPath()
      ctx2d.moveTo(n.points[0][0], n.points[0][1])
      for (let idx = 1; idx < n.points.length; idx += 1) ctx2d.lineTo(n.points[idx][0], n.points[idx][1])
      ctx2d.strokeStyle = cm.stroke
      ctx2d.lineWidth = n.strokeWidth || 2.5
      ctx2d.lineCap = 'round'
      ctx2d.lineJoin = 'round'
      ctx2d.stroke()
    } else if (n.type === 'arrow' || n.type === 'line') {
      const seg = resolveConnectorSegment(n, nodeById)
      if (seg) {
        ctx2d.beginPath()
        ctx2d.moveTo(seg.x1, seg.y1)
        ctx2d.lineTo(seg.x2, seg.y2)
        ctx2d.strokeStyle = cm.stroke
        ctx2d.lineWidth = n.strokeWidth || 2
        if (n.dashed) ctx2d.setLineDash([7, 5])
        ctx2d.stroke()
        ctx2d.setLineDash([])
        if (n.type === 'arrow') {
          const ang = Math.atan2(seg.y2 - seg.y1, seg.x2 - seg.x1)
          const headLen = 10
          ctx2d.beginPath()
          ctx2d.moveTo(seg.x2, seg.y2)
          ctx2d.lineTo(seg.x2 - headLen * Math.cos(ang - 0.45), seg.y2 - headLen * Math.sin(ang - 0.45))
          ctx2d.lineTo(seg.x2 - headLen * Math.cos(ang + 0.45), seg.y2 - headLen * Math.sin(ang + 0.45))
          ctx2d.closePath()
          ctx2d.fillStyle = cm.stroke
          ctx2d.fill()
        }
        if (n.label) {
          ctx2d.fillStyle = cm.stroke
          ctx2d.font = '500 12px -apple-system, BlinkMacSystemFont, sans-serif'
          ctx2d.textAlign = 'center'
          ctx2d.fillText(n.label, (seg.x1 + seg.x2) / 2, (seg.y1 + seg.y2) / 2 - 6)
        }
      }
    }
    ctx2d.restore()
  }

  ctx2d.restore()
  try {
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}

function renderDocCanvasFallbackPng(memorial, opts = {}) {
  if (typeof document === 'undefined') return null
  const theme = opts.theme || detectCurrentTheme()
  const palette = resolveBodyPalette(theme)
  const md = buildExportMarkdown(memorial, opts)
  const width = 880
  const padX = 48
  const maxW = width - padX * 2

  const measureCanvas = document.createElement('canvas')
  const mctx = measureCanvas.getContext('2d')
  if (!mctx) return null

  const lines = []
  for (const rawLine of md.split('\n')) {
    const trimmed = rawLine.trimEnd()
    if (!trimmed) {
      lines.push({ text: '', font: '400 15px -apple-system, BlinkMacSystemFont, sans-serif', color: palette.text, lh: 14 })
      continue
    }
    const hMatch = /^(#{1,3})\s+(.*)$/.exec(trimmed)
    const isQuote = trimmed.startsWith('>')
    const font = hMatch
      ? (hMatch[1].length === 1 ? '700 26px -apple-system, BlinkMacSystemFont, sans-serif' : hMatch[1].length === 2 ? '700 20px -apple-system, BlinkMacSystemFont, sans-serif' : '600 17px -apple-system, BlinkMacSystemFont, sans-serif')
      : '400 15px -apple-system, BlinkMacSystemFont, sans-serif'
    const lh = hMatch ? (hMatch[1].length === 1 ? 36 : 30) : 25
    const color = isQuote ? palette.muted : palette.text
    const text = (hMatch ? hMatch[2] : (isQuote ? trimmed.replace(/^>\s?/, '') : trimmed)).replace(/\*\*|__/g, '')
    mctx.font = font
    let cur = ''
    for (const ch of text) {
      if (mctx.measureText(cur + ch).width > maxW && cur) {
        lines.push({ text: cur, font, color, lh })
        cur = ch
      } else {
        cur += ch
      }
    }
    lines.push({ text: cur, font, color, lh })
  }

  const totalH = Math.min(10_000, Math.max(320, lines.reduce((sum, l) => sum + l.lh, 96)))
  const dpr = totalH > 5000 ? 1 : 2
  const canvas = document.createElement('canvas')
  canvas.width = width * dpr
  canvas.height = totalH * dpr
  const ctx2d = canvas.getContext('2d')
  if (!ctx2d) return null
  ctx2d.scale(dpr, dpr)
  ctx2d.fillStyle = palette.surface
  ctx2d.fillRect(0, 0, width, totalH)

  let y = 52
  for (const item of lines) {
    if (y > totalH - 32) break
    if (item.text) {
      ctx2d.font = item.font
      ctx2d.fillStyle = item.color
      ctx2d.fillText(item.text, padX, y)
    }
    y += item.lh
  }

  try {
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}

export async function exportLongPng(memorial, opts = {}) {
  if (!memorial || typeof document === 'undefined') return { ok: false, reason: 'unavailable' }
  const filename = `${sanitizeFileName(memorial.title, 'memorial')}.png`
  const theme = opts.theme || detectCurrentTheme()

  if (memorial.kind === 'board') {
    const sel = resolveExportSelection(opts)
    const allNodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
    const filteredNodes = filterBoardNodes(allNodes, sel)
    if (sel.boardMap && filteredNodes.length > 0) {
      const dataUrl = renderBoardCanvasPng(memorial, { ...opts, theme })
      if (!dataUrl) return { ok: false, reason: 'empty' }
      triggerDownloadDataUrl(dataUrl, filename)
      return { ok: true, mode: 'board-canvas' }
    }
  }

  const palette = resolveBodyPalette(theme)
  const inlineImages = opts.inlineImages || collectDomInlineImages(opts.sourceEl)
  const article = buildDocumentArticleXhtml(memorial, { ...opts, theme, palette, inlineImages })
  const css = buildStandaloneCss(true, palette)
  const exportWidth = 880

  let measuredHeight = 960
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${exportWidth}px;pointer-events:none;opacity:0;z-index:-1`
  host.innerHTML = `<style>${css}</style><div class="m-page" style="padding:24px;max-width:${exportWidth}px;background:${palette.bg}">${article}</div>`
  document.body.appendChild(host)
  try {
    measuredHeight = Math.max(240, Math.ceil(host.scrollHeight) + 8)
  } finally {
    host.remove()
  }

  const MAX_CANVAS_H = 14_000
  const MAX_CANVAS_PX = 20_000_000
  const rawDpr = typeof window !== 'undefined' && window.devicePixelRatio ? Math.min(2, Math.max(1.5, window.devicePixelRatio)) : 2
  const dpr = Math.max(
    0.75,
    Math.min(rawDpr, MAX_CANVAS_H / measuredHeight, Math.sqrt(MAX_CANVAS_PX / (exportWidth * measuredHeight))),
  )
  const cw = Math.max(120, Math.round(exportWidth * dpr))
  const ch = Math.max(120, Math.round(measuredHeight * dpr))

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${exportWidth}" height="${measuredHeight}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${exportWidth}px;background:${palette.bg}"><style>${css}</style><div class="m-page" style="padding:24px;max-width:${exportWidth}px;background:${palette.bg}">${article}</div></div></foreignObject></svg>`

  try {
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.addEventListener('load', () => resolve(el), { once: true })
      el.addEventListener('error', () => reject(new Error('svg_raster_failed')), { once: true })
      el.src = svgDataUrl
    })
    const canvas = document.createElement('canvas')
    canvas.width = cw
    canvas.height = ch
    const ctx2d = canvas.getContext('2d')
    if (!ctx2d) throw new Error('no_2d_context')
    ctx2d.fillStyle = palette.bg
    ctx2d.fillRect(0, 0, cw, ch)
    ctx2d.scale(dpr, dpr)
    ctx2d.drawImage(img, 0, 0, exportWidth, measuredHeight)
    const pngDataUrl = canvas.toDataURL('image/png')
    if (!pngDataUrl || pngDataUrl === 'data:,') throw new Error('empty_png')
    triggerDownloadDataUrl(pngDataUrl, filename)
    return { ok: true, mode: 'svg-foreignObject' }
  } catch {
    const fallbackUrl = renderDocCanvasFallbackPng(memorial, { ...opts, theme })
    if (!fallbackUrl) return { ok: false, reason: 'canvas_failed' }
    triggerDownloadDataUrl(fallbackUrl, filename)
    return { ok: true, mode: 'canvas-fallback' }
  }
}

export function createExportTools() {
  return {
    sanitizeFileName,
    sanitizeExportPath,
    detectCurrentTheme,
    inspectExportSections,
    buildExportMarkdown,
    buildExportHtml,
    downloadMarkdown,
    downloadHtml,
    printToPdf,
    exportLongPng,
  }
}
