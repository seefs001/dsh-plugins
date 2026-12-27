import { open, stat } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { minimatch } from 'minimatch'

const INSTRUCTION_FILENAMES = ['AGENTS.md', 'CLAUDE.md']
const MAX_INSTRUCTION_BYTES = 8 * 1024
const MAX_DIR_DEPTH = 12
const MAX_SEEN_PER_SESSION = 256
const MAX_NEGATIVE_CACHE = 512
const NEGATIVE_CACHE_TTL_MS = 30_000

function toPosix(pathValue) {
  return String(pathValue ?? '').replaceAll('\\', '/')
}

function isInsideDir(targetPath, rootDir) {
  const rel = relative(rootDir, targetPath)
  return rel !== '' && !rel.startsWith('..') && !rel.startsWith('/') && !/^[A-Za-z]:/u.test(rel)
}

function trimIncompleteUtf8Tail(buf) {
  let end = buf.length
  if (end === 0) return buf
  let cont = 0
  while (end > 0 && (buf[end - 1] & 0xc0) === 0x80 && cont < 3) {
    end--
    cont++
  }
  if (end === 0) return buf.subarray(0, 0)
  const lead = buf[end - 1]
  let expected = 1
  if ((lead & 0x80) === 0) expected = 1
  else if ((lead & 0xe0) === 0xc0) expected = 2
  else if ((lead & 0xf0) === 0xe0) expected = 3
  else if ((lead & 0xf8) === 0xf0) expected = 4
  else return buf.subarray(0, end - 1)
  const actual = buf.length - (end - 1)
  return actual < expected ? buf.subarray(0, end - 1) : buf
}

async function readInstructionFile(filePath) {
  let info
  try {
    info = await stat(filePath)
  } catch {
    return null
  }
  if (!info.isFile() || info.size === 0) return null
  let fh
  try {
    fh = await open(filePath, 'r')
    const toRead = Math.min(info.size, MAX_INSTRUCTION_BYTES + 1)
    const buf = Buffer.allocUnsafe(toRead)
    let offset = 0
    while (offset < toRead) {
      const { bytesRead } = await fh.read(buf, offset, toRead - offset, offset)
      if (bytesRead <= 0) break
      offset += bytesRead
    }
    const filled = buf.subarray(0, offset)
    if (filled.includes(0)) return null
    const truncated = filled.length > MAX_INSTRUCTION_BYTES || info.size > MAX_INSTRUCTION_BYTES
    const slice = truncated ? trimIncompleteUtf8Tail(filled.subarray(0, MAX_INSTRUCTION_BYTES)) : filled
    const text = truncated ? `${slice.toString('utf8')}\n[… truncated]` : slice.toString('utf8')
    return text.trim() || null
  } catch {
    return null
  } finally {
    await fh?.close().catch(() => {})
  }
}

export class PathRuleTracker {
  constructor() {
    this.seen = new WeakMap()
    this.missing = new WeakMap()
  }

  seenFor(session) {
    if (!session || typeof session !== 'object') return null
    let set = this.seen.get(session)
    if (!set) {
      set = new Set()
      this.seen.set(session, set)
    }
    return set
  }

  missingFor(session) {
    if (!session || typeof session !== 'object') return null
    let map = this.missing.get(session)
    if (!map) {
      map = new Map()
      this.missing.set(session, map)
    }
    return map
  }

  isRecentlyMissing(session, docPath) {
    const map = this.missingFor(session)
    if (!map) return false
    const ts = map.get(docPath)
    if (ts === undefined) return false
    if (Date.now() - ts < NEGATIVE_CACHE_TTL_MS) return true
    map.delete(docPath)
    return false
  }

  markMissing(session, docPath) {
    const map = this.missingFor(session)
    if (!map) return
    if (map.size >= MAX_NEGATIVE_CACHE && !map.has(docPath)) {
      const oldest = map.keys().next().value
      if (oldest !== undefined) map.delete(oldest)
    }
    map.set(docPath, Date.now())
  }

  markIfNew(session, key) {
    const set = this.seenFor(session)
    if (!set) return false
    if (set.has(key)) return false
    if (set.size >= MAX_SEEN_PER_SESSION) {
      const oldest = set.values().next().value
      if (oldest !== undefined) set.delete(oldest)
    }
    set.add(key)
    return true
  }

  async collectForPaths({ session, cwd, toolName, paths, config }) {
    if (!session || !Array.isArray(paths) || paths.length === 0) return ''
    const rootDir = resolve(cwd || '.')
    const notes = []
    const autoDocs = config?.autoPathInstructions !== false
    const rules = Array.isArray(config?.pathRules) ? config.pathRules : []

    for (const rawTarget of paths) {
      if (typeof rawTarget !== 'string' || !rawTarget) continue
      const targetPath = resolve(rootDir, rawTarget)
      const relPosix = toPosix(relative(rootDir, targetPath))

      if (autoDocs && isInsideDir(targetPath, rootDir)) {
        const dirs = []
        let cursor = dirname(targetPath)
        let depth = 0
        while (depth < MAX_DIR_DEPTH && cursor !== rootDir && isInsideDir(cursor, rootDir)) {
          dirs.push(cursor)
          const parent = dirname(cursor)
          if (parent === cursor) break
          cursor = parent
          depth++
        }
        for (const dir of dirs.toReversed()) {
          for (const filename of INSTRUCTION_FILENAMES) {
            const docPath = join(dir, filename)
            if (docPath === targetPath) continue
            const key = `doc:${docPath}`
            if (this.seenFor(session)?.has(key)) continue
            if (this.isRecentlyMissing(session, docPath)) continue
            const body = await readInstructionFile(docPath)
            if (!body) {
              this.markMissing(session, docPath)
              continue
            }
            if (this.markIfNew(session, key)) {
              const relDoc = toPosix(relative(rootDir, docPath))
              notes.push(`<path-rule source="${relDoc}">\n${body}\n</path-rule>`)
            }
          }
        }
      }

      for (let idx = 0; idx < rules.length; idx++) {
        const entry = rules[idx]
        if (!entry || !Array.isArray(entry.globs) || !entry.rule) continue
        const allowedTools = Array.isArray(entry.tools) && entry.tools.length > 0
          ? entry.tools
          : ['read', 'edit', 'write']
        if (!allowedTools.includes(toolName)) continue
        const matched = entry.globs.some(glob => minimatch(relPosix, glob, { dot: true, matchBase: !glob.includes('/') }))
        if (!matched) continue
        const ruleId = entry.id || `rule-${idx + 1}`
        const key = `rule:${ruleId}`
        if (this.markIfNew(session, key)) {
          notes.push(`<path-rule id="${ruleId}">\n${entry.rule.trim()}\n</path-rule>`)
        }
      }
    }

    return notes.join('\n\n')
  }
}
