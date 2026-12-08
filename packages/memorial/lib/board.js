import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'

export const BOARD_SCHEMA = 'dsh-board/v1'
export const BOARDS_DIR = '.dsh/boards'
export const BOARD_EXT = '.board.json'
export const BOARD_NODE_TYPES = [
  'frame',
  'image',
  'markdown',
  'sticky',
  'text',
  'canvas',
  'rect',
  'ellipse',
  'line',
  'arrow',
  'freehand',
]
export const BOARD_COLORS = ['vermilion', 'amber', 'blue', 'emerald', 'violet', 'slate']
export const BOARD_ANCHORS = ['auto', 'top', 'right', 'bottom', 'left', 'center']
export const BOARD_INTENTS = ['fix', 'spec', 'evidence', 'question']

export const MAX_BOARD_NODES = 240
export const MAX_BOARD_TEXT_CHARS = 8000
export const MAX_BOARD_NOTE_CHARS = 1200
export const MAX_BOARD_PATH_CHARS = 512
export const MAX_BOARD_POINTS = 240
export const MAX_BOARD_FEEDBACK_BYTES = 24 * 1024
export const MAX_BOARD_BYTES = 384 * 1024

const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const round2 = n => Math.round(n * 100) / 100
const round3 = n => Math.round(n * 1000) / 1000
const clampNum = (v, min, max, fallback = 0) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return fallback
  return round2(Math.min(max, Math.max(min, n)))
}
const normalizeNewlines = value => value.includes('\r') ? value.replace(/\r\n?/g, '\n') : value
const clampText = (v, max) => {
  if (typeof v !== 'string') return ''
  const s = normalizeNewlines(v).trim()
  return s.length <= max ? s : s.slice(0, max)
}
const clampRawText = (v, max) => {
  if (typeof v !== 'string') return ''
  const s = normalizeNewlines(v)
  return s.length <= max ? s : s.slice(0, max)
}
const makeNodeId = (prefix = 'n') => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

export function sanitizeBoardSlug(value, fallback = 'board') {
  const cleaned = String(value ?? '')
    .toLowerCase()
    .replace(/\.board\.json$/i, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64)
  return cleaned || fallback
}

export function normalizeViewport(raw) {
  if (!isRecord(raw)) return { x: 0, y: 0, zoom: 1 }
  return {
    x: clampNum(raw.x, -100_000, 100_000, 0),
    y: clampNum(raw.y, -100_000, 100_000, 0),
    zoom: round3(Math.min(4, Math.max(0.15, Number.isFinite(Number(raw.zoom)) ? Number(raw.zoom) : 1))),
  }
}

function normalizeBinding(raw) {
  if (!isRecord(raw)) return undefined
  const nodeId = clampText(raw.nodeId, 80)
  if (!nodeId) return undefined
  const anchor = BOARD_ANCHORS.includes(raw.anchor) ? raw.anchor : 'auto'
  return { nodeId, anchor }
}

function normalizePoints(raw, minCount = 2) {
  if (!Array.isArray(raw)) return []
  const out = []
  const stride = raw.length > MAX_BOARD_POINTS ? raw.length / MAX_BOARD_POINTS : 1
  for (let i = 0; i < raw.length && out.length < MAX_BOARD_POINTS; i += stride) {
    const pt = raw[Math.min(raw.length - 1, Math.round(i))]
    if (!Array.isArray(pt) || pt.length < 2) continue
    out.push([
      clampNum(pt[0], -100_000, 100_000, 0),
      clampNum(pt[1], -100_000, 100_000, 0),
    ])
  }
  if (raw.length >= minCount && out.length >= 1) {
    const last = raw[raw.length - 1]
    if (Array.isArray(last) && last.length >= 2) {
      const lx = clampNum(last[0], -100_000, 100_000, 0)
      const ly = clampNum(last[1], -100_000, 100_000, 0)
      const prev = out[out.length - 1]
      if (prev[0] !== lx || prev[1] !== ly) {
        if (out.length >= MAX_BOARD_POINTS) out[out.length - 1] = [lx, ly]
        else out.push([lx, ly])
      }
    }
  }
  return out.length >= minCount ? out : []
}

function defaultSizeForType(type) {
  if (type === 'frame') return { w: 720, h: 480 }
  if (type === 'image') return { w: 460, h: 320 }
  if (type === 'markdown') return { w: 420, h: 300 }
  if (type === 'canvas') return { w: 520, h: 360 }
  if (type === 'sticky') return { w: 220, h: 160 }
  if (type === 'text') return { w: 200, h: 44 }
  if (type === 'rect' || type === 'ellipse') return { w: 180, h: 120 }
  return { w: 160, h: 80 }
}

export function normalizeBoardNode(raw, index = 0) {
  if (!isRecord(raw)) return null
  const type = BOARD_NODE_TYPES.includes(raw.type) ? raw.type : null
  if (!type) return null
  const id = clampText(raw.id, 80) || makeNodeId('n')
  const def = defaultSizeForType(type)
  let x = clampNum(raw.x, -100_000, 100_000, 0)
  let y = clampNum(raw.y, -100_000, 100_000, 0)
  let w = clampNum(raw.w, 8, 20_000, def.w)
  let h = clampNum(raw.h, 8, 20_000, def.h)
  const rotation = clampNum(raw.rotation, -360, 360, 0)
  const zIndex = Number.isFinite(Number(raw.zIndex)) ? Math.round(Number(raw.zIndex)) : (index + 1)
  const locked = raw.locked === true
  const parentId = clampText(raw.parentId, 80) || undefined
  const color = BOARD_COLORS.includes(raw.color)
    ? raw.color
    : (type === 'sticky' ? 'amber' : (type === 'frame' ? 'slate' : 'vermilion'))
  const shortId = clampText(raw.shortId, 16) || undefined
  const intent = BOARD_INTENTS.includes(raw.intent) ? raw.intent : undefined
  const note = clampText(raw.note, MAX_BOARD_NOTE_CHARS) || undefined
  const sent = raw.sent === true ? true : undefined

  const base = {
    id,
    type,
    x,
    y,
    w,
    h,
    ...(rotation !== 0 ? { rotation } : {}),
    zIndex,
    ...(locked ? { locked: true } : {}),
    ...(parentId ? { parentId } : {}),
    color,
    ...(shortId ? { shortId } : {}),
    ...(intent ? { intent } : {}),
    ...(note ? { note } : {}),
    ...(sent ? { sent: true } : {}),
  }

  if (type === 'image') {
    const path = clampText(raw.path, MAX_BOARD_PATH_CHARS)
    if (!path || /^data:/i.test(path)) return null
    const alt = clampText(raw.alt, 200)
    const caption = clampText(raw.caption, 200)
    const naturalWidth = Number.isFinite(Number(raw.naturalWidth)) && Number(raw.naturalWidth) > 0 ? Math.round(Number(raw.naturalWidth)) : undefined
    const naturalHeight = Number.isFinite(Number(raw.naturalHeight)) && Number(raw.naturalHeight) > 0 ? Math.round(Number(raw.naturalHeight)) : undefined
    return {
      ...base,
      path,
      ...(alt ? { alt } : {}),
      ...(caption ? { caption } : {}),
      ...(naturalWidth ? { naturalWidth } : {}),
      ...(naturalHeight ? { naturalHeight } : {}),
    }
  }

  if (type === 'markdown') {
    const title = clampText(raw.title, 140)
    const text = clampRawText(raw.text ?? raw.body ?? '', MAX_BOARD_TEXT_CHARS)
    return { ...base, ...(title ? { title } : {}), text }
  }

  if (type === 'sticky') {
    const text = clampRawText(raw.text ?? '', MAX_BOARD_NOTE_CHARS)
    return { ...base, text }
  }

  if (type === 'text') {
    const text = clampRawText(raw.text ?? '', MAX_BOARD_NOTE_CHARS)
    const rawSize = Number(raw.fontSize)
    const fontSize = [14, 18, 24, 32].includes(rawSize) ? rawSize : 18
    return { ...base, text, fontSize }
  }

  if (type === 'frame') {
    const title = clampText(raw.title, 120) || 'Frame'
    return { ...base, title }
  }

  if (type === 'canvas') {
    const path = clampText(raw.path, MAX_BOARD_PATH_CHARS)
    if (!path) return null
    const title = clampText(raw.title, 140)
    return { ...base, path, ...(title ? { title } : {}) }
  }

  if (type === 'rect' || type === 'ellipse') {
    const strokeWidth = clampNum(raw.strokeWidth, 1, 10, 2.5)
    const fillOpacity = round3(Math.min(0.4, Math.max(0, Number.isFinite(Number(raw.fillOpacity)) ? Number(raw.fillOpacity) : 0.08)))
    const dashed = raw.dashed === true ? true : undefined
    const label = clampText(raw.label, 200)
    return {
      ...base,
      strokeWidth,
      fillOpacity,
      ...(dashed ? { dashed: true } : {}),
      ...(label ? { label } : {}),
    }
  }

  if (type === 'line' || type === 'arrow') {
    const pts = normalizePoints(raw.points, 2)
    const finalPts = pts.length >= 2 ? pts.slice(0, 2) : [[x, y], [x + w, y + h]]
    const minX = Math.min(finalPts[0][0], finalPts[1][0])
    const minY = Math.min(finalPts[0][1], finalPts[1][1])
    x = round2(minX)
    y = round2(minY)
    w = Math.max(8, round2(Math.abs(finalPts[1][0] - finalPts[0][0])))
    h = Math.max(8, round2(Math.abs(finalPts[1][1] - finalPts[0][1])))
    const strokeWidth = clampNum(raw.strokeWidth, 1, 10, 2.5)
    const dashed = raw.dashed === true ? true : undefined
    const curved = raw.curved === true ? true : undefined
    const fromBinding = normalizeBinding(raw.fromBinding)
    const toBinding = normalizeBinding(raw.toBinding)
    const label = clampText(raw.label, 200)
    return {
      ...base,
      x,
      y,
      w,
      h,
      points: finalPts,
      strokeWidth,
      ...(dashed ? { dashed: true } : {}),
      ...(curved ? { curved: true } : {}),
      ...(fromBinding ? { fromBinding } : {}),
      ...(toBinding ? { toBinding } : {}),
      ...(label ? { label } : {}),
    }
  }

  if (type === 'freehand') {
    const pts = normalizePoints(raw.points, 2)
    if (pts.length < 2) return null
    const xs = pts.map(p => p[0])
    const ys = pts.map(p => p[1])
    const minX = Math.min(...xs)
    const minY = Math.min(...ys)
    const maxX = Math.max(...xs)
    const maxY = Math.max(...ys)
    const strokeWidth = clampNum(raw.strokeWidth, 1, 12, 3)
    return {
      ...base,
      x: round2(minX),
      y: round2(minY),
      w: Math.max(8, round2(maxX - minX)),
      h: Math.max(8, round2(maxY - minY)),
      points: pts,
      strokeWidth,
    }
  }

  return null
}

export function createEmptyBoard(title = 'Untitled Board') {
  return {
    schema: BOARD_SCHEMA,
    version: 1,
    title: clampText(title, 180) || 'Untitled Board',
    viewport: { x: 0, y: 0, zoom: 1 },
    nodes: [],
    updatedAt: Date.now(),
  }
}

export class BoardCapacityError extends Error {
  constructor(unit, actual, limit) {
    super(`Board has ${actual} ${unit}; the limit is ${limit}. No changes were saved.`)
    this.code = 'board_capacity'
    this.status = 413
    this.details = { unit, actual, limit }
  }
}

function checkBoardBytes(board) {
  const bytes = Buffer.byteLength(JSON.stringify(board))
  if (bytes > MAX_BOARD_BYTES) throw new BoardCapacityError('bytes', bytes, MAX_BOARD_BYTES)
}

export function normalizeBoard(raw, fallbackTitle = 'Untitled Board', forWrite = false) {
  if (!isRecord(raw)) return null
  if (forWrite) {
    if (raw.nodes?.length > MAX_BOARD_NODES) throw new BoardCapacityError('nodes', raw.nodes.length, MAX_BOARD_NODES)
    checkBoardBytes(raw)
  }
  const title = clampText(raw.title, 180) || clampText(fallbackTitle, 180) || 'Untitled Board'
  const viewport = normalizeViewport(raw.viewport)
  const seen = new Set()
  const nodes = []
  let bytes = 0
  if (Array.isArray(raw.nodes)) {
    for (let i = 0; i < raw.nodes.length && nodes.length < MAX_BOARD_NODES; i += 1) {
      const node = normalizeBoardNode(raw.nodes[i], i)
      if (!node || seen.has(node.id)) continue
      if (!forWrite) {
        bytes += JSON.stringify(node).length
        if (bytes > MAX_BOARD_BYTES) break
      }
      seen.add(node.id)
      nodes.push(node)
    }
  }
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now()
  const board = { schema: BOARD_SCHEMA, version: 1, title, viewport, nodes, updatedAt }
  if (forWrite) checkBoardBytes(board)
  return board
}

export function nextBoardShortId(nodes) {
  let max = 0
  for (const n of nodes ?? []) {
    const m = /^Z(\d+)$/i.exec(n?.shortId ?? '')
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `Z${max + 1}`
}

export function resolveAnchorPoint(node, anchor, otherPt) {
  const cx = node.x + node.w / 2
  const cy = node.y + node.h / 2
  if (anchor === 'top') return [cx, node.y]
  if (anchor === 'bottom') return [cx, node.y + node.h]
  if (anchor === 'left') return [node.x, cy]
  if (anchor === 'right') return [node.x + node.w, cy]
  if (anchor === 'center') return [cx, cy]
  const tx = otherPt ? otherPt[0] : cx + 1
  const ty = otherPt ? otherPt[1] : cy
  const dx = tx - cx
  const dy = ty - cy
  if (Math.abs(dx) * node.h >= Math.abs(dy) * node.w) {
    return dx >= 0 ? [node.x + node.w, cy] : [node.x, cy]
  }
  return dy >= 0 ? [cx, node.y + node.h] : [cx, node.y]
}

export function resolveConnectorEndpoints(conn, nodeById) {
  const rawPts = Array.isArray(conn?.points) && conn.points.length >= 2
    ? conn.points
    : [[conn?.x ?? 0, conn?.y ?? 0], [(conn?.x ?? 0) + (conn?.w ?? 120), (conn?.y ?? 0) + (conn?.h ?? 40)]]
  const fromNode = conn?.fromBinding?.nodeId ? nodeById.get(conn.fromBinding.nodeId) : null
  const toNode = conn?.toBinding?.nodeId ? nodeById.get(conn.toBinding.nodeId) : null
  const p0Fallback = rawPts[0]
  const p1Fallback = rawPts[1]
  const targetForFrom = toNode ? [toNode.x + toNode.w / 2, toNode.y + toNode.h / 2] : p1Fallback
  const p0 = fromNode ? resolveAnchorPoint(fromNode, conn.fromBinding.anchor, targetForFrom) : p0Fallback
  const p1 = toNode ? resolveAnchorPoint(toNode, conn.toBinding.anchor, p0) : p1Fallback
  return [p0, p1]
}

function quadrantOf(region) {
  const cx = region.x + region.w / 2
  const cy = region.y + region.h / 2
  const col = cx < 1 / 3 ? 'left' : (cx > 2 / 3 ? 'right' : 'center')
  const row = cy < 1 / 3 ? 'top' : (cy > 2 / 3 ? 'bottom' : 'middle')
  return row === 'middle' && col === 'center' ? 'center' : `${row}-${col}`
}

function rectOverlap(a, b) {
  const x1 = Math.max(a.x, b.x)
  const y1 = Math.max(a.y, b.y)
  const x2 = Math.min(a.x + a.w, b.x + b.w)
  const y2 = Math.min(a.y + a.h, b.y + b.h)
  if (x2 <= x1 || y2 <= y1) return null
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1, area: (x2 - x1) * (y2 - y1) }
}

export function seedBoardFromMemorial(memorial) {
  const rev = Array.isArray(memorial?.revisions) && memorial.revisions.length > 0
    ? memorial.revisions[memorial.revisions.length - 1]
    : null
  const nodes = []
  let z = 1
  const seenPaths = new Set()
  const imageItems = []

  const body = String(rev?.body ?? '').trim()
  const mdImgRe = /!\[([^\]]*)\]\(([^)\s]+)\)/g
  let m
  while ((m = mdImgRe.exec(body)) !== null) {
    const rawPath = (m[2] || '').trim()
    if (!rawPath || /^(?:data|blob):/i.test(rawPath) || seenPaths.has(rawPath)) continue
    seenPaths.add(rawPath)
    imageItems.push({ path: rawPath, alt: (m[1] || '').trim() })
  }
  for (const att of rev?.attachments ?? []) {
    if (att?.kind === 'image' && att.path && !seenPaths.has(att.path)) {
      seenPaths.add(att.path)
      imageItems.push({ path: att.path, alt: att.label || '' })
    }
  }
  const canvasItems = (rev?.attachments ?? []).filter(att => att?.kind === 'canvas' && att.path)

  let cursorX = 80
  const startY = 80

  if (body) {
    nodes.push(normalizeBoardNode({
      id: makeNodeId('md'),
      type: 'markdown',
      title: memorial?.title || 'Brief',
      text: body.slice(0, MAX_BOARD_TEXT_CHARS),
      x: cursorX,
      y: startY,
      w: 440,
      h: Math.min(540, Math.max(240, Math.round(body.length * 0.42))),
      zIndex: z++,
      color: 'slate',
    }, nodes.length))
    cursorX += 480
  }

  for (let i = 0; i < imageItems.length; i += 1) {
    const img = imageItems[i]
    const col = i % 2
    const row = Math.floor(i / 2)
    nodes.push(normalizeBoardNode({
      id: makeNodeId('img'),
      type: 'image',
      path: img.path,
      alt: img.alt,
      caption: img.alt,
      x: cursorX + col * 500,
      y: startY + row * 380,
      w: 460,
      h: 330,
      zIndex: z++,
      color: 'blue',
    }, nodes.length))
  }

  const canvasBaseY = startY + Math.ceil(imageItems.length / 2) * 380
  for (let i = 0; i < canvasItems.length; i += 1) {
    const c = canvasItems[i]
    nodes.push(normalizeBoardNode({
      id: makeNodeId('cvs'),
      type: 'canvas',
      path: c.path,
      title: c.label || c.path.split(/[\\/]/).pop() || 'Canvas',
      x: cursorX + i * 520,
      y: canvasBaseY,
      w: 480,
      h: 320,
      zIndex: z++,
      color: 'violet',
    }, nodes.length))
  }

  return normalizeBoard({
    schema: BOARD_SCHEMA,
    version: 1,
    title: memorial?.title || 'Board',
    viewport: { x: 0, y: 0, zoom: 1 },
    nodes: nodes.filter(Boolean),
    updatedAt: Date.now(),
  }, memorial?.title || 'Board', true)
}

export function applyBoardPatch(board, patch = {}, updatedAt = Date.now()) {
  const base = normalizeBoard(board) ?? createEmptyBoard(patch.title || 'Untitled Board')
  let nodes = base.nodes.slice()
  const byId = () => new Map(nodes.map(n => [n.id, n]))

  if (Array.isArray(patch.removeIds) && patch.removeIds.length > 0) {
    const drop = new Set(patch.removeIds.map(String))
    nodes = nodes.filter(n => !drop.has(n.id))
  }

  if (Array.isArray(patch.update) && patch.update.length > 0) {
    const idxMap = new Map(nodes.map((n, i) => [n.id, i]))
    for (const u of patch.update) {
      if (!isRecord(u) || typeof u.id !== 'string') continue
      const idx = idxMap.get(u.id)
      if (idx === undefined) continue
      const merged = normalizeBoardNode({ ...nodes[idx], ...u, id: nodes[idx].id, type: nodes[idx].type }, idx)
      if (merged) nodes[idx] = merged
    }
  }

  if (Array.isArray(patch.add) && patch.add.length > 0) {
    const map = byId()
    let maxZ = nodes.reduce((acc, n) => Math.max(acc, n.zIndex || 0), 0)
    let rightMostX = nodes.reduce((acc, n) => Math.max(acc, n.x + n.w), 40)
    const addedNodes = []
    for (const rawAdd of patch.add) {
      if (!isRecord(rawAdd)) continue
      const spec = { ...rawAdd }
      const def = defaultSizeForType(spec.type)
      const w = Number.isFinite(Number(spec.w)) ? Number(spec.w) : def.w
      const h = Number.isFinite(Number(spec.h)) ? Number(spec.h) : def.h
      if (typeof spec.placeRightOf === 'string' && map.has(spec.placeRightOf)) {
        const ref = map.get(spec.placeRightOf)
        spec.x = round2(ref.x + ref.w + (Number.isFinite(Number(spec.gap)) ? Number(spec.gap) : 64))
        spec.y = round2(ref.y)
      } else if (typeof spec.placeBelow === 'string' && map.has(spec.placeBelow)) {
        const ref = map.get(spec.placeBelow)
        spec.x = round2(ref.x)
        spec.y = round2(ref.y + ref.h + (Number.isFinite(Number(spec.gap)) ? Number(spec.gap) : 48))
      } else if (!Number.isFinite(Number(spec.x)) || !Number.isFinite(Number(spec.y))) {
        spec.x = round2(rightMostX + 64)
        spec.y = 80
      }
      if (!Number.isFinite(Number(spec.w))) spec.w = w
      if (!Number.isFinite(Number(spec.h))) spec.h = h
      if (!Number.isFinite(Number(spec.zIndex))) spec.zIndex = ++maxZ
      if (['rect', 'ellipse', 'arrow', 'line', 'freehand', 'sticky'].includes(spec.type) && spec.note && !spec.shortId) {
        spec.shortId = nextBoardShortId([...nodes, ...addedNodes])
      }
      const norm = normalizeBoardNode(spec, nodes.length + addedNodes.length)
      if (norm) {
        const count = nodes.length + addedNodes.length + 1
        if (count > MAX_BOARD_NODES) throw new BoardCapacityError('nodes', count, MAX_BOARD_NODES)
        addedNodes.push(norm)
        map.set(norm.id, norm)
        rightMostX = Math.max(rightMostX, norm.x + norm.w)
      }
    }
    nodes = [...nodes, ...addedNodes]
  }

  return normalizeBoard({
    ...base,
    title: typeof patch.title === 'string' && patch.title.trim() ? patch.title.trim() : base.title,
    viewport: isRecord(patch.viewport) ? normalizeViewport(patch.viewport) : base.viewport,
    nodes,
    updatedAt,
  }, base.title, true)
}

export function formatBoardFeedback(memorial, options = {}) {
  const board = memorial?.board
  if (!board || !Array.isArray(board.nodes)) return null
  const mode = options.mode === 'ask-only' ? 'ask-only' : 'revise'
  const extraNote = clampText(options.extraNote ?? '', MAX_BOARD_NOTE_CHARS)
  const selectedIds = Array.isArray(options.selectedNodeIds)
    ? new Set(options.selectedNodeIds.map(String).filter(Boolean))
    : null
  const nodeById = new Map(board.nodes.map(n => [n.id, n]))

  const scopeNodes = selectedIds && selectedIds.size > 0
    ? board.nodes.filter(n => selectedIds.has(n.id))
    : board.nodes

  const imageNodes = board.nodes.filter(n => n.type === 'image')
  const scopedImages = scopeNodes.filter(n => n.type === 'image')
  const annotationNodes = scopeNodes.filter(n => (
    ['rect', 'ellipse', 'line', 'arrow', 'freehand', 'sticky', 'text'].includes(n.type)
    && (n.note || n.text || n.label || n.fromBinding || n.toBinding || selectedIds?.has(n.id))
  ))
  const markdownNodes = scopeNodes.filter(n => n.type === 'markdown' && n.text)
  const canvasNodes = scopeNodes.filter(n => n.type === 'canvas')
  const frameNodes = scopeNodes.filter(n => n.type === 'frame')

  if (annotationNodes.length === 0 && scopedImages.length === 0 && markdownNodes.length === 0 && !extraNote) {
    return null
  }

  const pct = n => Math.round(Math.min(1, Math.max(0, Number(n) || 0)) * 100)
  const boardFsPath = typeof options.boardFsPath === 'string' && options.boardFsPath.trim() ? options.boardFsPath.trim() : ''
  const reviseGuidance = boardFsPath
    ? `Scope boundary: Address the spatial board annotations below. Update ${boardFsPath} directly (preserving updatedAt and unrelated cards/user marks) or use memorial_board (action="patch", memorialId="${memorial.id}"). Do not submit a document revision unless requested.`
    : `Scope boundary: Address the spatial board annotations below. For board changes, use memorial_board (action="patch", memorialId="${memorial.id}"). Preserve unrelated cards and user marks. Do not submit a document revision unless requested.`
  const lines = [
    `<memorial-feedback memorialId="${memorial.id}" title="${String(memorial.title || 'Board').replace(/"/g, "'")}" observedVersion="v${memorial.currentVersion || 1}" mode="${mode}" surface="board">`,
    mode === 'ask-only'
      ? 'Scope boundary: Read-only follow-up on the spatial canvas board below. Answer directly without changing the board or workspace files.'
      : reviseGuidance,
  ]

  if (boardFsPath) {
    lines.push(`Board file: ${boardFsPath}`)
  }
  if (memorial.boardPath) {
    lines.push(`${boardFsPath ? 'Workspace board mirror' : 'Board file'}: ${memorial.boardPath}`)
  }

  if (frameNodes.length > 0) {
    lines.push('Selected frames:')
    for (const f of frameNodes) {
      lines.push(`- Frame "${f.title}" (${f.id}, x=${f.x}, y=${f.y}, ${f.w}x${f.h})`)
    }
  }

  const touchedImages = new Map()
  for (const img of scopedImages) touchedImages.set(img.id, img)

  if (annotationNodes.length > 0) {
    lines.push('Board marks & notes:')
    for (const item of annotationNodes) {
      const tag = item.shortId ? `[${item.shortId}]` : `[${item.id}]`
      const intentPart = item.intent ? `[${item.intent}]` : ''
      const header = `- ${tag}${intentPart}[${item.type}]`
      lines.push(header)

      if ((item.type === 'arrow' || item.type === 'line') && (item.fromBinding || item.toBinding)) {
        const fromNode = item.fromBinding?.nodeId ? nodeById.get(item.fromBinding.nodeId) : null
        const toNode = item.toBinding?.nodeId ? nodeById.get(item.toBinding.nodeId) : null
        if (fromNode?.type === 'image') touchedImages.set(fromNode.id, fromNode)
        if (toNode?.type === 'image') touchedImages.set(toNode.id, toNode)
        const descOf = n => (n ? `${n.type} "${n.caption || n.alt || n.title || n.path || n.id}" (${n.id})` : 'free point')
        lines.push(`  Connection: ${descOf(fromNode)} -> ${descOf(toNode)}${item.label ? ` · label="${item.label}"` : ''}`)
      } else if (item.label) {
        lines.push(`  Label: ${item.label}`)
      }

      if (['rect', 'ellipse', 'freehand', 'arrow', 'line'].includes(item.type)) {
        for (const img of imageNodes) {
          const ov = rectOverlap(item, img)
          if (!ov) continue
          touchedImages.set(img.id, img)
          const region = {
            x: round3((ov.x - img.x) / Math.max(1, img.w)),
            y: round3((ov.y - img.y) / Math.max(1, img.h)),
            w: round3(ov.w / Math.max(1, img.w)),
            h: round3(ov.h / Math.max(1, img.h)),
          }
          const quad = quadrantOf(region)
          const altPart = img.alt ? ` alt="${img.alt.replace(/"/g, "'")}"` : ''
          lines.push(`  Image anchor: path="${img.path.replace(/"/g, "'")}"${altPart} node=${img.id} region=${quad} (x ${pct(region.x)}%-${pct(region.x + region.w)}%, y ${pct(region.y)}%-${pct(region.y + region.h)}%)`)
        }
      }

      const content = item.note || item.text || ''
      if (content) lines.push(`  Note: ${content}`)
    }
  }

  if (touchedImages.size > 0) {
    lines.push('Images on board:')
    for (const img of touchedImages.values()) {
      lines.push(`- [${img.id}] path="${img.path.replace(/"/g, "'")}"${img.caption || img.alt ? ` label="${(img.caption || img.alt).replace(/"/g, "'")}"` : ''} (${img.w}x${img.h} at x=${img.x}, y=${img.y})`)
    }
  }

  if (markdownNodes.length > 0) {
    lines.push('Markdown cards in scope:')
    for (const md of markdownNodes.slice(0, 6)) {
      lines.push(`- [${md.id}] ${md.title || 'Card'}: ${md.text.replace(/\s+/g, ' ').slice(0, 240)}`)
    }
  }

  if (canvasNodes.length > 0) {
    lines.push('Embedded canvas files:')
    for (const c of canvasNodes.slice(0, 6)) {
      lines.push(`- [${c.id}] path="${c.path}"${c.title ? ` title="${c.title}"` : ''}`)
    }
  }

  const snapshotShortIds = Array.isArray(options.snapshotShortIds)
    ? [...new Set(options.snapshotShortIds.map(s => clampText(s, 16)).filter(Boolean))]
    : []
  if (snapshotShortIds.length > 0 || options.hasBoardSnapshot) {
    const tagList = snapshotShortIds.length > 0 ? ` with [${snapshotShortIds.join(', ')}]` : ''
    lines.push(`Visual board snapshot attached: composite canvas render${tagList} showing the images, arrows, and annotations in spatial layout.`)
  }

  if (extraNote) lines.push(`Additional note: ${extraNote}`)
  lines.push('</memorial-feedback>')

  let text = lines.join('\n')
  if (Buffer.byteLength(text, 'utf8') > MAX_BOARD_FEEDBACK_BYTES) {
    text = text.slice(0, MAX_BOARD_FEEDBACK_BYTES)
  }
  const shortIds = annotationNodes.map(n => n.shortId).filter(Boolean)
  const summaryParts = [mode === 'ask-only' ? 'Board follow-up' : 'Board feedback']
  if (touchedImages.size > 0) summaryParts.push(`${touchedImages.size} image${touchedImages.size > 1 ? 's' : ''}`)
  if (annotationNodes.length > 0) summaryParts.push(`${annotationNodes.length} mark${annotationNodes.length > 1 ? 's' : ''}`)
  return {
    text,
    annotationIds: [],
    shortIds,
    summary: summaryParts.join(' · ').slice(0, 120),
    observedVersion: memorial.currentVersion || 1,
  }
}

function isWithinDir(rootDir, targetPath) {
  const root = resolve(rootDir)
  const target = resolve(targetPath)
  const rel = relative(root, target)
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)
}

export function resolveBoardFilePath(workspacePath, memorialId, title = '') {
  if (typeof workspacePath !== 'string' || !workspacePath.trim() || !isAbsolute(workspacePath)) return ''
  const slug = sanitizeBoardSlug(title || memorialId, sanitizeBoardSlug(memorialId, 'board'))
  const shortSuffix = String(memorialId || '').replace(/[^a-z0-9]/gi, '').slice(-6) || 'b1'
  const fileName = slug.endsWith(shortSuffix) ? `${slug}${BOARD_EXT}` : `${slug}-${shortSuffix}${BOARD_EXT}`
  return `${BOARDS_DIR}/${fileName}`
}

export async function syncBoardToDisk(workspacePath, relPath, board) {
  if (!workspacePath || !isAbsolute(workspacePath) || !relPath || !board) return ''
  const root = resolve(workspacePath)
  const abs = resolve(root, relPath)
  if (!isWithinDir(root, abs)) return ''
  const dir = dirname(abs)
  await mkdir(dir, { recursive: true })
  const realRoot = await realpath(root).catch(() => root)
  const realDir = await realpath(dir).catch(() => dir)
  if (!isWithinDir(realRoot, realDir) && realDir !== realRoot) return ''
  await writeFile(abs, `${JSON.stringify(board, null, 2)}\n`, 'utf8')
  return relPath
}

export async function readBoardFromDisk(workspacePath, relPath) {
  if (!workspacePath || !isAbsolute(workspacePath) || !relPath) return null
  const root = resolve(workspacePath)
  const abs = resolve(root, relPath)
  if (!isWithinDir(root, abs)) return null
  try {
    const raw = await readFile(abs, 'utf8')
    return normalizeBoard(JSON.parse(raw))
  } catch {
    return null
  }
}
