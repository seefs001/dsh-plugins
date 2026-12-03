import { lstat, readdir, readFile, realpath, stat, unlink } from 'node:fs/promises'
import { basename, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const MAX_PREVIEW_BYTES = 256 * 1024
const CANVAS_FILE_RE = /\.canvas\.(?:tsx|html|svg)$/i
const TEXT_EXTS = new Set([
  '.md', '.markdown', '.txt', '.json', '.yaml', '.yml', '.toml',
  '.html', '.htm', '.svg', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs', '.css',
])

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

export async function collectSessionArtifacts(ctx, sessionId) {
  const sessionQuery = ctx.get?.('sessionQuery')
  let record = null
  if (typeof sessionQuery?.readSession === 'function') {
    try {
      record = await sessionQuery.readSession(sessionId)
    } catch {
      record = null
    }
  }
  const header = record?.header ?? {}
  const events = Array.isArray(record?.events) ? record.events : []
  const cwd = typeof header.cwd === 'string' ? header.cwd : ''
  const sessionTitle = typeof header.title === 'string' ? header.title.trim() : ''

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
          kind: CANVAS_FILE_RE.test(resolved) ? 'canvas' : 'file',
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
