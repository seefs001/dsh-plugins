import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolve(custom) : join(homedir(), '.dsh')
}

export function safePathSegment(raw, fallback = 'unknown') {
  const text = typeof raw === 'string' ? raw.trim() : ''
  if (!text) return fallback
  const cleaned = text.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120)
  return cleaned || fallback
}

export function hasNulByte(value) {
  return typeof value !== 'string' || value.includes('\0')
}

export function isWithinDir(root, target) {
  if (hasNulByte(root) || hasNulByte(target)) return false
  const resolvedRoot = resolve(root)
  const resolvedTarget = resolve(target)
  const rel = relative(resolvedRoot, resolvedTarget)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

export function sha256(text) {
  return createHash('sha256').update(typeof text === 'string' ? text : String(text ?? '')).digest('hex')
}

export async function writeFileAtomic(targetPath, content, options = {}) {
  const { readOnly = false, skipIfUnchanged = false } = options
  const text = typeof content === 'string' ? content : String(content ?? '')
  const abs = resolve(targetPath)
  const dir = dirname(abs)
  await mkdir(dir, { recursive: true })
  if (skipIfUnchanged) {
    try {
      const existing = await readFile(abs, 'utf8')
      if (sha256(existing) === sha256(text)) return false
    } catch {}
  }
  const tmp = join(dir, `.${basename(abs)}.tmp.${process.pid}.${randomBytes(3).toString('hex')}`)
  const mode = readOnly ? 0o444 : 0o644
  try {
    await writeFile(tmp, text, { encoding: 'utf8', mode })
    if (process.platform === 'win32' && readOnly) {
      await chmod(abs, 0o644).catch(() => {})
    }
    await rename(tmp, abs)
    if (readOnly) {
      await chmod(abs, 0o444).catch(() => {})
    }
    return true
  } catch (error) {
    await unlink(tmp).catch(() => {})
    throw error
  }
}

export function annotationsViewDir(sessionId, dshHome = getDshHomeDir()) {
  const runRoot = join(resolve(dshHome), 'run')
  const viewDir = join(runRoot, safePathSegment(sessionId), 'view', 'annotations')
  if (!isWithinDir(runRoot, viewDir)) {
    throw new Error(`Invalid annotations view directory for session: ${sessionId}`)
  }
  return viewDir
}

export function serializeJsonl(items) {
  if (!Array.isArray(items) || items.length === 0) return ''
  return `${items.map(item => JSON.stringify(item)).join('\n')}\n`
}

export async function writeSessionProjection({ sessionId, pendingItems, allItems, updatedAt = 0 }) {
  const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
  if (!sid) return null
  const viewDir = annotationsViewDir(sid)
  const pendingPath = join(viewDir, 'pending.jsonl')
  const allPath = join(viewDir, 'all.json')
  const pendingPayload = serializeJsonl(pendingItems)
  const allPayload = `${JSON.stringify({
    version: 1,
    sessionId: sid,
    updatedAt: Number.isFinite(updatedAt) ? Math.floor(updatedAt) : 0,
    items: Array.isArray(allItems) ? allItems : [],
  }, null, 2)}\n`
  await Promise.all([
    writeFileAtomic(pendingPath, pendingPayload, { readOnly: true, skipIfUnchanged: true }),
    writeFileAtomic(allPath, allPayload, { readOnly: true, skipIfUnchanged: true }),
  ])
  return { viewDir, pendingPath, allPath }
}

export async function writeTurnBatchSnapshot({ sessionId, turn, items }) {
  const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
  if (!sid || !Array.isArray(items) || items.length === 0) return null
  const viewDir = annotationsViewDir(sid)
  const turnLabel = Number.isInteger(turn) && turn > 0 ? String(turn) : '0'
  const batchId = randomBytes(4).toString('hex')
  const batch = `turn-${turnLabel}-${batchId}`
  const path = join(viewDir, `${batch}.jsonl`)
  if (!isWithinDir(viewDir, path)) {
    throw new Error(`Invalid batch snapshot path: ${path}`)
  }
  const payload = serializeJsonl(items)
  await writeFileAtomic(path, payload, { readOnly: true })
  return { batch, path }
}
