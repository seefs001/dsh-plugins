import { watch } from 'node:fs'
import { lstat, mkdir, open, readdir, readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export const CANVAS_EXT = '.canvas.tsx'
export const HTML_EXT = '.canvas.html'
export const SVG_EXT = '.canvas.svg'
export const CANVAS_EXTENSIONS = [CANVAS_EXT, HTML_EXT, SVG_EXT]
export const DEFAULT_DIR = '.dsh/canvases'
export const MAX_CANVASES = 50

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'out',
  '.next',
  'build',
  'target',
  '.turbo',
  '.cache',
  'coverage',
  '.pnpm-store',
  '.venv',
  'venv',
  '__pycache__',
])

export function getArtifactKind(filePath) {
  if (typeof filePath !== 'string') return 'react'
  if (filePath.endsWith(HTML_EXT)) return 'html'
  if (filePath.endsWith(SVG_EXT)) return 'svg'
  return 'react'
}

export function inferKindFromPath(inputPath, fallbackKind = 'react') {
  if (typeof inputPath === 'string') {
    if (inputPath.endsWith(HTML_EXT)) return 'html'
    if (inputPath.endsWith(SVG_EXT)) return 'svg'
    if (inputPath.endsWith(CANVAS_EXT)) return 'react'
  }
  return fallbackKind
}

export function isCanvasFileName(name) {
  return typeof name === 'string' && CANVAS_EXTENSIONS.some(ext => name.endsWith(ext))
}

export function stripCanvasExtension(name) {
  for (const ext of CANVAS_EXTENSIONS) {
    if (name.endsWith(ext)) return name.slice(0, -ext.length)
  }
  return name
}

export function isWithinDirectory(rootDir, targetPath) {
  const root = resolve(rootDir)
  const target = resolve(targetPath)
  const rel = relative(root, target)
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)
}

async function assertRealpathWithin(rootDir, targetPath, { allowMissingLeaf = false, allowEqual = false } = {}) {
  const realRoot = await realpath(resolve(rootDir))
  if (allowMissingLeaf) {
    try {
      const info = await lstat(targetPath)
      if (info.isSymbolicLink()) {
        const realTarget = await realpath(targetPath)
        if (!isWithinDirectory(realRoot, realTarget)) {
          throw new Error('Canvas path must stay within the session workspace directory.')
        }
        return realTarget
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
  }
  let cur = targetPath
  let equalOk = allowEqual
  for (;;) {
    try {
      const realCur = await realpath(cur)
      if (isWithinDirectory(realRoot, realCur) || (equalOk && realCur === realRoot)) return realCur
      throw new Error('Canvas path must stay within the session workspace directory.')
    } catch (error) {
      if (!allowMissingLeaf || error?.code !== 'ENOENT') throw error
      const parent = dirname(cur)
      if (parent === cur) throw error
      cur = parent
      equalOk = true
    }
  }
}

export function normalizeSlug(name) {
  const raw = String(name ?? '')
    .trim()
    .replace(/\.canvas\.(?:tsx|html|svg)$/i, '')
    .replace(/\.(?:tsx|html|svg)$/i, '')
  const cleaned = raw
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64)
  return cleaned || 'untitled'
}

function extFromKind(kind) {
  if (kind === 'html') return HTML_EXT
  if (kind === 'svg') return SVG_EXT
  return CANVAS_EXT
}

export function resolveCanvasPath(cwd, inputPath, kind) {
  if (typeof cwd !== 'string' || !cwd.trim() || !isAbsolute(cwd)) {
    throw new Error('Workspace directory (cwd) must be an absolute path.')
  }
  const root = resolve(cwd)
  const raw = typeof inputPath === 'string' ? inputPath.trim() : ''
  if (!raw || raw.includes('\0')) throw new Error('Canvas path or name is required.')

  const defaultExt = extFromKind(kind)
  let target
  if (isAbsolute(raw)) {
    target = resolve(raw)
  } else if (raw.includes('/') || raw.includes('\\') || (raw.includes('.') && !isCanvasFileName(raw))) {
    target = resolve(root, raw)
  } else if (isCanvasFileName(raw)) {
    const ext = CANVAS_EXTENSIONS.find(e => raw.endsWith(e)) ?? defaultExt
    target = resolve(root, DEFAULT_DIR, `${normalizeSlug(raw)}${ext}`)
  } else {
    target = resolve(root, DEFAULT_DIR, `${normalizeSlug(raw)}${defaultExt}`)
  }

  if (!isCanvasFileName(target)) {
    throw new Error(`Canvas file must end with "${CANVAS_EXT}", "${HTML_EXT}", or "${SVG_EXT}".`)
  }
  if (!isWithinDirectory(root, target)) {
    throw new Error('Canvas path must stay within the session workspace directory.')
  }
  return target
}

export function deriveTitle(filePath, source = '') {
  const kind = getArtifactKind(filePath)
  if (kind === 'html' || kind === 'svg') {
    const titleTag = /<title[^>]*>([^<]+)<\/title>/i.exec(source)
    if (titleTag?.[1]?.trim()) return titleTag[1].trim().slice(0, 80)
    const h1Html = /<h1[^>]*>([^<]+)<\/h1>/i.exec(source)
    if (h1Html?.[1]?.trim()) return h1Html[1].trim().slice(0, 80)
  } else {
    const h1 = /<H1[^>]*>([^<{]+)<\/H1>/.exec(source)
    if (h1?.[1]?.trim()) return h1[1].trim().slice(0, 80)
  }
  const stem = stripCanvasExtension(basename(filePath))
  return stem
    .split(/[-_]+/)
    .filter(Boolean)
    .map(part => (part === part.toUpperCase() ? part : part[0].toUpperCase() + part.slice(1)))
    .join(' ') || stem
}

async function scanDir(dir, depth, maxDepth, found) {
  if (depth > maxDepth || found.length >= MAX_CANVASES) return
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }
  entries.sort((a, b) => a.name.localeCompare(b.name))
  for (const entry of entries) {
    if (found.length >= MAX_CANVASES) return
    const full = join(dir, entry.name)
    if (entry.isFile() && isCanvasFileName(entry.name)) {
      found.push(full)
    } else if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      if (entry.name.startsWith('.') && entry.name !== '.dsh') continue
      await scanDir(full, depth + 1, maxDepth, found)
    }
  }
}

export async function discoverCanvasFiles(cwd) {
  if (typeof cwd !== 'string' || !cwd.trim() || !isAbsolute(cwd)) return []
  const root = resolve(cwd)
  const found = []
  const seen = new Set()

  const defaultDir = join(root, DEFAULT_DIR)
  try {
    const entries = await readdir(defaultDir, { withFileTypes: true })
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (entry.isFile() && isCanvasFileName(entry.name)) {
        const full = join(defaultDir, entry.name)
        seen.add(full)
        found.push(full)
      }
    }
  } catch {}

  const rest = []
  await scanDir(root, 0, 4, rest)
  for (const full of rest) {
    if (!seen.has(full) && found.length < MAX_CANVASES) {
      seen.add(full)
      found.push(full)
    }
  }
  return found
}

export async function readCanvasFile(cwd, filePath) {
  const full = resolveCanvasPath(cwd, filePath)
  await assertRealpathWithin(cwd, full)
  const [source, info] = await Promise.all([readFile(full, 'utf8'), stat(full)])
  const rel = relative(resolve(cwd), full).split(sep).join('/')
  return {
    path: full,
    relativePath: rel,
    name: basename(full),
    kind: getArtifactKind(full),
    title: deriveTitle(full, source),
    source,
    mtimeMs: info.mtimeMs,
    size: info.size,
  }
}

export async function writeCanvasFile(cwd, inputPath, source, kind, { exclusive, checkSource } = {}) {
  const full = resolveCanvasPath(cwd, inputPath, kind)
  await assertRealpathWithin(cwd, full, { allowMissingLeaf: true })
  await mkdir(dirname(full), { recursive: true })
  await assertRealpathWithin(cwd, dirname(full), { allowEqual: true })
  if (checkSource) {
    const file = await open(full, 'r+')
    try {
      checkSource(await file.readFile('utf8'))
      const bytes = Buffer.from(source)
      let offset = 0
      while (offset < bytes.length) {
        const { bytesWritten } = await file.write(bytes, offset, bytes.length - offset, offset)
        if (!bytesWritten) throw new Error('Incomplete canvas write')
        offset += bytesWritten
      }
      await file.truncate(bytes.length)
    } finally {
      await file.close()
    }
  } else {
    await writeFile(full, source, { encoding: 'utf8', flag: exclusive ? 'wx' : 'w' })
  }
  return readCanvasFile(cwd, full)
}

export async function deleteCanvasFile(cwd, inputPath) {
  const full = resolveCanvasPath(cwd, inputPath)
  await assertRealpathWithin(cwd, dirname(full), { allowEqual: true })
  try {
    await unlink(full)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  return full
}

export async function canvasFileExists(cwd, targetPath) {
  try {
    await lstat(targetPath)
    return true
  } catch (error) {
    if (error?.code === 'ENOENT') return false
    throw error
  }
}

export async function uniqueCanvasPath(cwd, inputPath, kind, { dir } = {}) {
  const base = dir
    ? resolveCanvasPath(cwd, join(dir, `${normalizeSlug(inputPath)}${extFromKind(kind)}`), kind)
    : resolveCanvasPath(cwd, inputPath, kind)
  if (!await canvasFileExists(cwd, base)) return base
  const stem = stripCanvasExtension(basename(base))
  const ext = CANVAS_EXTENSIONS.find(e => base.endsWith(e)) ?? extFromKind(kind)
  const parent = dirname(base)
  for (let index = 2; index <= 99; index++) {
    const candidate = join(parent, `${stem}-${index}${ext}`)
    if (!isWithinDirectory(cwd, candidate)) {
      throw new Error('Canvas path must stay within the session workspace directory.')
    }
    if (!await canvasFileExists(cwd, candidate)) return candidate
  }
  throw new Error(`Could not find a free name for "${basename(base)}".`)
}

export async function renameCanvasFile(cwd, oldInputPath, newInputName) {
  const oldFull = resolveCanvasPath(cwd, oldInputPath)
  await assertRealpathWithin(cwd, oldFull)
  const raw = typeof newInputName === 'string' ? newInputName.trim() : ''
  if (!raw || raw.includes('\0')) throw new Error('New canvas name is required.')
  const oldExt = CANVAS_EXTENSIONS.find(e => oldFull.endsWith(e)) ?? CANVAS_EXT
  const newExt = CANVAS_EXTENSIONS.find(e => raw.endsWith(e)) ?? oldExt
  const newFull = raw.includes('/') || raw.includes('\\')
    ? resolveCanvasPath(cwd, isCanvasFileName(raw) ? raw : `${raw}${newExt}`)
    : resolve(dirname(oldFull), `${normalizeSlug(raw)}${newExt}`)
  if (!isCanvasFileName(newFull) || !isWithinDirectory(cwd, newFull)) {
    throw new Error('Canvas path must stay within the session workspace directory.')
  }
  await assertRealpathWithin(cwd, newFull, { allowMissingLeaf: true })
  if (newFull === oldFull) return { oldPath: oldFull, newPath: newFull, changed: false }
  if (await canvasFileExists(cwd, newFull)) {
    throw new Error(`Canvas "${basename(newFull)}" already exists.`)
  }
  await mkdir(dirname(newFull), { recursive: true })
  await assertRealpathWithin(cwd, dirname(newFull), { allowEqual: true })
  await rename(oldFull, newFull)
  return { oldPath: oldFull, newPath: newFull, changed: true }
}

export function createWorkspaceWatcher(cwd, onChange) {
  const root = resolve(cwd)
  const watched = new Map()
  let timer = null

  const schedule = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      onChange()
    }, 180)
  }

  const syncDirs = dirs => {
    const next = new Set(dirs)
    for (const [dir, handle] of watched) {
      if (!next.has(dir)) {
        try { handle.close() } catch {}
        watched.delete(dir)
      }
    }
    for (const dir of next) {
      if (watched.has(dir)) continue
      try {
        const handle = watch(dir, { persistent: false }, (_event, filename) => {
          if (!filename || isCanvasFileName(String(filename)) || String(filename) === '.dsh' || String(filename) === 'canvases') {
            schedule()
          }
        })
        handle.on('error', () => {
          try { handle.close() } catch {}
          watched.delete(dir)
        })
        watched.set(dir, handle)
      } catch {}
    }
  }

  return {
    sync(filePaths = []) {
      const dirs = [root, join(root, '.dsh'), join(root, DEFAULT_DIR)]
      for (const file of filePaths) dirs.push(dirname(file))
      syncDirs(dirs)
    },
    close() {
      clearTimeout(timer)
      for (const handle of watched.values()) {
        try { handle.close() } catch {}
      }
      watched.clear()
    },
  }
}

const LINE_DIFF_CELLS = 200_000
const LINE_DIFF_SHOWN = 240

function collapseLineDiff(raw, added, removed) {
  const lines = []
  let next = 0
  for (let i = 0; i < raw.length && lines.length < LINE_DIFF_SHOWN; i++) {
    if (raw[i].type === 'context') continue
    const start = Math.max(0, i - 2)
    if (next < start && lines.length) lines.push({ type: 'hunk', content: '...' })
    next = Math.max(next, start)
    const end = Math.min(raw.length, i + 3)
    while (next < end && lines.length < LINE_DIFF_SHOWN) lines.push(raw[next++])
  }
  return { added, removed, lines }
}

function oneSidedLineDiff(a, start, hiA, b, hiB) {
  const removed = hiA - start
  const added = hiB - start
  if (removed === 0 && added === 0) return { added: 0, removed: 0, lines: [] }
  const lines = []
  for (let edge = Math.max(0, start - 2); edge < start; edge++) {
    lines.push({ type: 'context', oldLine: edge + 1, newLine: edge + 1, content: a[edge] })
  }
  const suffix = Math.min(2, a.length - hiA)
  const fits = removed + added + lines.length + suffix <= LINE_DIFF_SHOWN
  const room = LINE_DIFF_SHOWN - lines.length - (fits ? suffix : 0)
  const showRemoved = Math.min(removed, room)
  for (let i = 0; i < showRemoved; i++) {
    lines.push({ type: 'removed', oldLine: start + i + 1, content: a[start + i] })
  }
  const showAdded = Math.min(added, room - showRemoved)
  for (let i = 0; i < showAdded; i++) {
    lines.push({ type: 'added', newLine: start + i + 1, content: b[start + i] })
  }
  if (fits) {
    for (let i = 0; i < suffix; i++) {
      lines.push({ type: 'context', oldLine: hiA + i + 1, newLine: hiB + i + 1, content: a[hiA + i] })
    }
  }
  return { added, removed, lines }
}

function boundedLineDiff(a, start, hiA, b, hiB) {
  const m = hiA - start
  const n = hiB - start
  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[start + i] === b[start + j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const raw = []
  for (let edge = Math.max(0, start - 2); edge < start; edge++) {
    raw.push({ type: 'context', oldLine: edge + 1, newLine: edge + 1, content: a[edge] })
  }
  let i = 0
  let j = 0
  let added = 0
  let removed = 0
  while (i < m && j < n) {
    if (a[start + i] === b[start + j]) {
      raw.push({ type: 'context', oldLine: start + i + 1, newLine: start + j + 1, content: a[start + i] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'removed', oldLine: start + i + 1, content: a[start + i] })
      removed++
      i++
    } else {
      raw.push({ type: 'added', newLine: start + j + 1, content: b[start + j] })
      added++
      j++
    }
  }
  while (i < m) {
    raw.push({ type: 'removed', oldLine: start + i + 1, content: a[start + i] })
    removed++
    i++
  }
  while (j < n) {
    raw.push({ type: 'added', newLine: start + j + 1, content: b[start + j] })
    added++
    j++
  }
  const suffixEnd = Math.min(a.length, hiA + 2)
  for (let edge = hiA; edge < suffixEnd; edge++) {
    raw.push({ type: 'context', oldLine: edge + 1, newLine: hiB + (edge - hiA) + 1, content: a[edge] })
  }
  return collapseLineDiff(raw, added, removed)
}

export function computeLineDiff(beforeSource, afterSource) {
  if (beforeSource === afterSource) return { added: 0, removed: 0, lines: [] }
  const a = beforeSource ? beforeSource.split('\n') : []
  const b = afterSource ? afterSource.split('\n') : []
  let start = 0
  const prefixLimit = Math.min(a.length, b.length)
  while (start < prefixLimit && a[start] === b[start]) start++
  let hiA = a.length
  let hiB = b.length
  if (a.length * b.length > LINE_DIFF_CELLS) {
    while (hiA > start && hiB > start && a[hiA - 1] === b[hiB - 1]) {
      hiA--
      hiB--
    }
  }
  if (hiA === start || hiB === start) return oneSidedLineDiff(a, start, hiA, b, hiB)
  if ((hiA - start) * (hiB - start) > LINE_DIFF_CELLS) {
    return {
      added: b.length,
      removed: a.length,
      lines: [
        ...a.slice(0, 60).map((content, idx) => ({ type: 'removed', oldLine: idx + 1, content })),
        ...b.slice(0, 60).map((content, idx) => ({ type: 'added', newLine: idx + 1, content })),
      ],
    }
  }
  return boundedLineDiff(a, start, hiA, b, hiB)
}
