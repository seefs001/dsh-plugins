import { randomBytes } from 'node:crypto'
import { lstat, mkdir, readdir, readFile, realpath, stat, unlink, writeFile } from 'node:fs/promises'
import { basename, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const MAX_PREVIEW_BYTES = 256 * 1024
export const MAX_ASSET_BYTES = 10 * 1024 * 1024
const CANVAS_FILE_RE = /\.canvas\.(?:tsx|html|svg)$/i
const IMAGE_FILE_RE = /\.(?:png|jpe?g|webp|gif|avif|bmp|ico)$/i
const SVG_FILE_RE = /\.svg$/i
const GIT_SEGMENT_RE = /(?:^|[\\/])\.git(?:[\\/]|$)/
const REMOTE_URL_RE = /^(?:https?|data|blob):/i
const TEXT_EXTS = new Set([
  '.md', '.markdown', '.txt', '.json', '.yaml', '.yml', '.toml',
  '.html', '.htm', '.svg', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs', '.css',
])
const ASSET_MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
}
const UPLOAD_ALLOWED_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.bmp', '.ico', '.svg',
  '.mp4', '.webm', '.pdf', '.md', '.txt',
])
const MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'image/bmp': '.bmp',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
  'image/svg+xml': '.svg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'application/pdf': '.pdf',
  'text/markdown': '.md',
  'text/plain': '.txt',
}

function classifyPathKind(filePath) {
  if (CANVAS_FILE_RE.test(filePath)) return 'canvas'
  if (IMAGE_FILE_RE.test(filePath) || SVG_FILE_RE.test(filePath)) return 'image'
  return 'file'
}

function collectImagePathsFromPayload(payload, includeScalarPath = false, out = []) {
  if (!payload || typeof payload !== 'object') return out
  const addCandidate = raw => {
    const p = typeof raw === 'string'
      ? raw.trim()
      : (raw && typeof raw === 'object' && typeof raw.path === 'string' ? raw.path.trim() : '')
    if (!p || REMOTE_URL_RE.test(p) || CANVAS_FILE_RE.test(p)) return
    if (IMAGE_FILE_RE.test(p) || SVG_FILE_RE.test(p)) out.push(p)
  }
  for (const key of ['files', 'images', 'savedPaths', 'outputPaths']) {
    if (Array.isArray(payload[key])) {
      for (const item of payload[key]) addCandidate(item)
    }
  }
  if (includeScalarPath) {
    addCandidate(payload.path)
    addCandidate(payload.file)
    addCandidate(payload.image)
  }
  return out
}

function extractToolResultImages(ev, cwd) {
  const data = ev.data ?? {}
  const toolName = String(data.toolName ?? data.name ?? '').toLowerCase()
  const isImageGenTool = toolName === 'openai_image'
    || toolName === 'grok_image'
    || toolName.endsWith('__openai_image')
    || toolName.endsWith('__grok_image')
  const rawPaths = []
  for (const field of [data.output, data.result, data.value]) {
    if (field && typeof field === 'object') {
      collectImagePathsFromPayload(field, isImageGenTool, rawPaths)
    } else if (typeof field === 'string' && field.trim().startsWith('{')) {
      try { collectImagePathsFromPayload(JSON.parse(field), isImageGenTool, rawPaths) } catch {}
    }
  }
  if (Array.isArray(data.content)) {
    for (const block of data.content) {
      if (block?.type !== 'text' || typeof block.text !== 'string') continue
      const trimmed = block.text.trim()
      if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) continue
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
          for (const item of parsed) collectImagePathsFromPayload(item, isImageGenTool, rawPaths)
        } else {
          collectImagePathsFromPayload(parsed, isImageGenTool, rawPaths)
        }
      } catch {}
    }
  }
  return rawPaths.map(raw => {
    const resolved = isAbsolute(raw) || !cwd ? raw : resolve(cwd, raw)
    return {
      kind: 'image',
      label: basename(resolved) || resolved,
      path: resolved,
    }
  })
}

function extractText(blocks) {
  if (typeof blocks === 'string') return blocks.trim()
  if (!Array.isArray(blocks)) return ''
  const parts = []
  for (const block of blocks) {
    if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
      parts.push(block.text.trim())
    }
  }
  return parts.join('\n\n')
}

function summarizeAssistantReply(text) {
  const clean = String(text ?? '').replace(/\r\n?/g, '\n').trim()
  if (!clean) return ''
  const lines = clean.split('\n').map(l => l.trim()).filter(Boolean)
  for (const line of lines) {
    const plain = line.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim()
    if (plain.length >= 8) return plain.slice(0, 260)
  }
  return clean.slice(0, 260)
}

async function discoverWorkspaceCanvases(cwd) {
  if (!cwd) return []
  const dir = join(cwd, '.dsh', 'canvases')
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    const out = []
    for (const entry of entries) {
      if (!entry.isFile() || !CANVAS_FILE_RE.test(entry.name)) continue
      out.push({
        kind: 'canvas',
        label: entry.name,
        path: join(dir, entry.name),
      })
      if (out.length >= 8) break
    }
    return out
  } catch {
    return []
  }
}

export async function readMemorialSession(ctx, sessionId) {
  const record = await ctx.get?.('sessionQuery')?.readSession?.(sessionId).catch(() => null)
  const events = record?.events ?? []
  const cwd = events.findLast(e => e.type === 'workspace-root/change')?.data?.cwd
    ?? record?.session?.cwd ?? (record ? ctx.get?.('workingDirectory')?.defaultDirectory : '')
  const sessionTitle = events.findLast(e => e.type === 'session/title')?.data?.title
  return { events, cwd: cwd || '', sessionTitle: sessionTitle || '' }
}

export async function collectSessionArtifacts(ctx, sessionId) {
  const { events, cwd, sessionTitle } = await readMemorialSession(ctx, sessionId)

  const attachments = []
  let latestAssistantText = ''
  let latestChanges = null

  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i]
    if (!ev || typeof ev !== 'object') continue

    if (ev.type === 'deliverables/presented') {
      const files = Array.isArray(ev.data?.files) ? ev.data.files : []
      for (const f of files) {
        if (!f || typeof f.path !== 'string' || !f.path.trim()) continue
        const resolved = isAbsolute(f.path) || !cwd ? f.path.trim() : resolve(cwd, f.path.trim())
        attachments.push({
          kind: classifyPathKind(resolved),
          label: basename(resolved) || resolved,
          path: resolved,
          ...(typeof f.description === 'string' && f.description.trim() ? { description: f.description.trim() } : {}),
        })
      }
      continue
    }

    if (ev.type === 'workspace/changes') {
      const seq = Number.isInteger(ev.seq) ? ev.seq : i
      const turn = Number.isInteger(ev.turn) ? ev.turn : (Number.isInteger(ev.data?.turn) ? ev.data.turn : undefined)
      const count = Array.isArray(ev.data?.files)
        ? ev.data.files.length
        : (Number.isInteger(ev.data?.fileCount) ? ev.data.fileCount : undefined)
      latestChanges = {
        kind: 'diff',
        label: count !== undefined ? `Workspace Changes (${count} files)` : 'Workspace Changes',
        seq,
        ...(turn !== undefined ? { turn } : {}),
        ...(count !== undefined ? { fileCount: count } : {}),
      }
      continue
    }

    if (ev.type === 'tool/call') {
      const toolName = ev.data?.name ?? ev.data?.toolName ?? ''
      const args = ev.data?.arguments ?? ev.data?.args ?? {}
      if (toolName === 'exit_plan_mode') {
        const planText = typeof args.plan === 'string'
          ? args.plan
          : (typeof args.content === 'string' ? args.content : '')
        if (planText.trim()) {
          const firstHeading = planText.split('\n').find(l => /^#+\s+/.test(l.trim()))
          const label = firstHeading
            ? firstHeading.replace(/^#+\s+/, '').trim().slice(0, 80)
            : 'Submitted Plan'
          attachments.push({
            kind: 'plan',
            label,
            callId: typeof ev.data?.callId === 'string' ? ev.data.callId : `plan-${i}`,
            inlineContent: planText,
          })
        }
      } else if (toolName === 'canvas_write' && typeof args.path === 'string' && args.path.trim()) {
        const rawPath = args.path.trim()
        const resolved = isAbsolute(rawPath) || !cwd ? rawPath : resolve(cwd, rawPath)
        attachments.push({
          kind: 'canvas',
          label: basename(resolved) || rawPath,
          path: resolved,
        })
      }
      continue
    }

    if (ev.type === 'tool/result') {
      const imgs = extractToolResultImages(ev, cwd)
      for (const img of imgs) attachments.push(img)
      continue
    }

    if (ev.type === 'assistant/message') {
      const txt = extractText(ev.data?.message?.content ?? ev.data?.content)
      if (txt) latestAssistantText = txt
    }
  }

  if (latestChanges) attachments.push(latestChanges)
  const canvases = await discoverWorkspaceCanvases(cwd)
  for (const item of canvases) attachments.push(item)

  return {
    sessionId,
    sessionTitle,
    cwd,
    attachments,
    latestAssistantText,
    fallbackConclusion: summarizeAssistantReply(latestAssistantText),
  }
}

export async function readArtifactPreview(cwd, targetPath, allowedPaths = new Set()) {
  if (typeof targetPath !== 'string' || !targetPath.trim()) {
    return { error: 'Attachment path is empty', status: 400 }
  }
  const resolved = isAbsolute(targetPath) || !cwd ? resolve(targetPath) : resolve(cwd, targetPath)

  let realTarget
  try {
    realTarget = await realpath(resolved)
  } catch {
    return { error: 'Artifact file not found on disk', status: 404 }
  }

  let permitted = allowedPaths.has(resolved) || allowedPaths.has(realTarget)
  if (!permitted && cwd) {
    try {
      const realRoot = await realpath(resolve(cwd))
      const rel = relative(realRoot, realTarget)
      if (rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))) {
        permitted = true
      }
    } catch {}
  }
  if (!permitted) {
    return { error: 'Artifact path is outside workspace and not declared on this memorial', status: 403 }
  }

  let info
  try {
    info = await stat(realTarget)
  } catch {
    return { error: 'Unable to inspect artifact file', status: 404 }
  }
  if (!info.isFile()) {
    return { error: 'Artifact target is not a regular file', status: 400 }
  }

  const ext = extname(realTarget).toLowerCase()
  const isText = TEXT_EXTS.has(ext) || CANVAS_FILE_RE.test(realTarget)
  if (!isText) {
    return {
      path: realTarget,
      name: basename(realTarget),
      kind: 'binary',
      size: info.size,
      content: '',
      truncated: false,
    }
  }

  const buf = await readFile(realTarget)
  const truncated = buf.byteLength > MAX_PREVIEW_BYTES
  const slice = truncated ? buf.subarray(0, MAX_PREVIEW_BYTES) : buf
  return {
    path: realTarget,
    name: basename(realTarget),
    kind: ext === '.md' || ext === '.markdown' ? 'markdown' : (CANVAS_FILE_RE.test(realTarget) ? 'canvas' : 'text'),
    size: info.size,
    content: slice.toString('utf8').replace(/\r\n?/g, '\n'),
    truncated,
  }
}

export async function deleteMemorialFiles(cwd, requestedPaths, allowedRawPaths = new Set()) {
  const deleted = []
  const missing = []
  const failed = []
  if (!Array.isArray(requestedPaths) || requestedPaths.length === 0) {
    return { deleted, missing, failed }
  }
  const allowedSet = new Set()
  for (const p of allowedRawPaths) {
    if (typeof p === 'string' && p.trim()) {
      const clean = p.trim()
      allowedSet.add(clean)
      allowedSet.add(isAbsolute(clean) || !cwd ? resolve(clean) : resolve(cwd, clean))
    }
  }
  let realRoot = null
  if (cwd) {
    try { realRoot = await realpath(resolve(cwd)) } catch { realRoot = null }
  }
  const seen = new Set()
  for (const item of requestedPaths) {
    if (typeof item !== 'string') continue
    const rawPath = item.trim()
    if (!rawPath || seen.has(rawPath)) continue
    seen.add(rawPath)
    if (seen.size > 64) break
    const resolved = isAbsolute(rawPath) || !cwd ? resolve(rawPath) : resolve(cwd, rawPath)
    if (!allowedSet.has(rawPath) && !allowedSet.has(resolved)) {
      failed.push({ path: rawPath, error: 'File is not linked to this memorial' })
      continue
    }
    if (!isAbsolute(rawPath) && cwd) {
      const preRel = relative(resolve(cwd), resolved)
      if (preRel.startsWith(`..${sep}`) || preRel === '..' || isAbsolute(preRel)) {
        failed.push({ path: rawPath, error: 'File resolves outside workspace' })
        continue
      }
    }
    let info
    try {
      info = await lstat(resolved)
    } catch (err) {
      if (err?.code === 'ENOENT') missing.push(rawPath)
      else failed.push({ path: rawPath, error: err?.message || 'Unable to inspect file' })
      continue
    }
    if (!info.isFile()) {
      failed.push({ path: rawPath, error: 'Target is not a regular file' })
      continue
    }
    let realTarget
    try {
      realTarget = await realpath(resolved)
    } catch (err) {
      failed.push({ path: rawPath, error: err?.message || 'Unable to resolve file path' })
      continue
    }
    if (/(?:^|[\\/])\.git(?:[\\/]|$)/.test(realTarget)) {
      failed.push({ path: rawPath, error: 'Refused to delete git metadata file' })
      continue
    }
    if (!isAbsolute(rawPath) && realRoot) {
      const rel = relative(realRoot, realTarget)
      if (rel.startsWith(`..${sep}`) || rel === '..' || isAbsolute(rel)) {
        failed.push({ path: rawPath, error: 'File resolves outside workspace' })
        continue
      }
    }
    try {
      await unlink(realTarget)
      deleted.push(rawPath)
    } catch (err) {
      if (err?.code === 'ENOENT') missing.push(rawPath)
      else failed.push({ path: rawPath, error: err?.message || 'Delete failed' })
    }
  }
  return { deleted, missing, failed }
}

export async function resolveMemorialAssetFile(cwd, targetPath, allowedPaths = new Set()) {
  if (typeof targetPath !== 'string') {
    return { error: 'Asset path is empty', status: 400 }
  }
  const clean = targetPath.trim()
  if (!clean || clean.includes('\0') || GIT_SEGMENT_RE.test(clean)) {
    return { error: 'Invalid asset path', status: 400 }
  }
  const resolved = isAbsolute(clean) || !cwd ? resolve(clean) : resolve(cwd, clean)
  if (GIT_SEGMENT_RE.test(resolved)) {
    return { error: 'Access to git metadata is forbidden', status: 403 }
  }

  let realTarget
  try {
    realTarget = await realpath(resolved)
  } catch {
    return { error: 'Asset file not found', status: 404 }
  }
  if (GIT_SEGMENT_RE.test(realTarget)) {
    return { error: 'Access to git metadata is forbidden', status: 403 }
  }

  let info
  try {
    info = await stat(realTarget)
  } catch {
    return { error: 'Asset file not found', status: 404 }
  }
  if (!info.isFile()) {
    return { error: 'Asset target is not a regular file', status: 400 }
  }

  let permitted = false
  if (cwd) {
    try {
      const realRoot = await realpath(resolve(cwd))
      const rel = relative(realRoot, realTarget)
      if (rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))) {
        permitted = true
      }
    } catch {}
  }

  if (!permitted && allowedPaths && typeof allowedPaths[Symbol.iterator] === 'function') {
    const normalizedAllowed = new Set()
    for (const raw of allowedPaths) {
      if (typeof raw !== 'string') continue
      const item = raw.trim()
      if (!item) continue
      normalizedAllowed.add(item)
      normalizedAllowed.add(isAbsolute(item) || !cwd ? resolve(item) : resolve(cwd, item))
    }
    if (normalizedAllowed.has(clean) || normalizedAllowed.has(resolved) || normalizedAllowed.has(realTarget)) {
      permitted = true
    } else {
      for (const candidate of normalizedAllowed) {
        if (candidate === clean || candidate === resolved) continue
        try {
          if ((await realpath(candidate)) === realTarget) {
            permitted = true
            break
          }
        } catch {}
      }
    }
  }

  if (!permitted) {
    return { error: 'Asset path is outside workspace and not allowed on this memorial', status: 403 }
  }

  const ext = extname(realTarget).toLowerCase()
  const mime = ASSET_MIME_MAP[ext]
  if (!mime) {
    return { error: 'Unsupported asset media type', status: 415 }
  }
  if (info.size > MAX_ASSET_BYTES) {
    return { error: `Asset exceeds ${MAX_ASSET_BYTES} bytes limit`, status: 413 }
  }

  return {
    path: realTarget,
    name: basename(realTarget),
    mime,
    size: info.size,
    isSvg: ext === '.svg',
  }
}

export async function saveUploadedAsset(cwd, { filename = '', mime = '', dataBase64 = '' } = {}) {
  const cleanCwd = typeof cwd === 'string' ? cwd.trim() : ''
  if (!cleanCwd) {
    return { error: 'Workspace path is required to store uploaded assets', status: 400 }
  }
  if (typeof dataBase64 !== 'string' || !dataBase64.trim()) {
    return { error: 'Uploaded file payload is empty', status: 400 }
  }

  let inferredMime = typeof mime === 'string' ? mime.split(';')[0].trim().toLowerCase() : ''
  let rawB64 = dataBase64.trim()
  const dataUrlMatch = /^data:([^;,]+);base64,([\s\S]+)$/i.exec(rawB64)
  if (dataUrlMatch) {
    if (!inferredMime) inferredMime = dataUrlMatch[1].trim().toLowerCase()
    rawB64 = dataUrlMatch[2].trim()
  }

  const buf = Buffer.from(rawB64, 'base64')
  if (buf.byteLength === 0) {
    return { error: 'Uploaded file is empty', status: 400 }
  }
  if (buf.byteLength > MAX_ASSET_BYTES) {
    return { error: `Uploaded file exceeds ${MAX_ASSET_BYTES} bytes limit`, status: 413 }
  }

  const rawName = typeof filename === 'string' ? basename(filename.trim()) : ''
  const nameExt = extname(rawName).toLowerCase()
  const ext = UPLOAD_ALLOWED_EXTS.has(nameExt) ? nameExt : (MIME_TO_EXT[inferredMime] ?? '')
  if (!ext || !UPLOAD_ALLOWED_EXTS.has(ext)) {
    return { error: 'Unsupported upload file type', status: 415 }
  }

  const rawStem = rawName ? rawName.slice(0, rawName.length - nameExt.length) : ''
  const cleanStem = rawStem
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 48) || 'asset'
  const displayName = rawName || `${cleanStem}${ext}`
  const rand4 = randomBytes(2).toString('hex')
  const dir = join(cleanCwd, '.dsh', 'memorial-assets')
  await mkdir(dir, { recursive: true })
  const fullPath = join(dir, `${Date.now()}-${rand4}-${cleanStem}${ext}`)
  await writeFile(fullPath, buf, { flag: 'wx' })

  const kind = IMAGE_FILE_RE.test(ext) || ext === '.svg' ? 'image' : 'file'
  const resolvedMime = ASSET_MIME_MAP[ext] ?? (ext === '.md' ? 'text/markdown' : 'text/plain')
  return {
    path: fullPath,
    relativePath: relative(cleanCwd, fullPath).replace(/\\/g, '/'),
    label: displayName,
    kind,
    mime: resolvedMime,
    size: buf.byteLength,
  }
}
