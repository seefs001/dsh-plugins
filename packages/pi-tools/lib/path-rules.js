import { readFile, stat } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { minimatch } from 'minimatch'

const INSTRUCTION_FILENAMES = ['AGENTS.md', 'CLAUDE.md']
const MAX_INSTRUCTION_BYTES = 8 * 1024
const MAX_DIR_DEPTH = 12
const MAX_SEEN_PER_SESSION = 256

function toPosix(pathValue) {
  return String(pathValue ?? '').replaceAll('\\', '/')
}

function isInsideDir(targetPath, rootDir) {
  const rel = relative(rootDir, targetPath)
  return rel !== '' && !rel.startsWith('..') && !rel.startsWith('/') && !/^[A-Za-z]:/u.test(rel)
}

async function readInstructionFile(filePath) {
  let info
  try {
    info = await stat(filePath)
  } catch {
    return null
  }
  if (!info.isFile() || info.size === 0) return null
  try {
    const buf = await readFile(filePath)
    if (buf.includes(0)) return null
    const text = buf.length > MAX_INSTRUCTION_BYTES
      ? `${buf.subarray(0, MAX_INSTRUCTION_BYTES).toString('utf8')}\n[… truncated]`
      : buf.toString('utf8')
    return text.trim() || null
  } catch {
    return null
  }
}

export class PathRuleTracker {
  constructor() {
    this.seen = new WeakMap()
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
            const body = await readInstructionFile(docPath)
            if (!body) continue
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
