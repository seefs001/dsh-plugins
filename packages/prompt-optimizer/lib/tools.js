import { execFile } from 'node:child_process'
import { lstat, readdir, readFile, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const MAX_READ_LINES = 250
const DEFAULT_READ_LINES = 140
const MAX_READ_BYTES = 18 * 1024
const MAX_DIR_ENTRIES = 120
const MAX_SEARCH_MATCHES = 40
const MAX_SEARCH_CHARS = 8 * 1024
const SKILL_TIMEOUT_MS = 8_000
const SEARCH_TIMEOUT_MS = 5_000

const SKIP_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build', '.turbo', '.cache'])

const SENSITIVE_NAME_RE = /(?:^|[\\/])(?:\.env(?:\.[^\\/]*)?|credentials(?:\.json)?|secrets?(?:\.[^\\/]*)?|raw-key-pins\.json|astrlink\.db.*|control-session(?:-dev)?\.json|id_rsa|id_ed25519|.*\.pem|.*\.key)$/i
const SENSITIVE_DIR_RE = /(?:com\.astrlink\.desktop|\.astrlink|\.ssh|\.aws|\.gnupg)/i

export const OPTIMIZER_TOOL_SCHEMAS = Object.freeze([
  Object.freeze({
    name: 'skill',
    description: 'Load the full instructions and resource base directory of an installed DSH skill by exact name (for example poteto-help, poteto-mode, sharpen, reframe, how, why, blast-radius, verify-*).',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Exact skill name without leading slash.' },
      },
      required: ['name'],
      additionalProperties: false,
    },
  }),
  Object.freeze({
    name: 'list_skills',
    description: 'List installed user-invocable skills available in this workspace (including pstack skills and project verify-* / formal-verification skills).',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Optional case-insensitive filter across skill name and description.' },
      },
      additionalProperties: false,
    },
  }),
  Object.freeze({
    name: 'read_file',
    description: 'Read a text file from the current workspace, a loaded skill directory (such as references/prompting.md, references/recipes.md, docs/harness/dsh.md, sibling SKILL.md), or ~/.dsh/pstack-models.md.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute path, ~ path, or path relative to the workspace root.' },
        offset: { type: 'number', description: '1-based start line number (default 1).' },
        limit: { type: 'number', description: 'Maximum lines to read (default 140, max 250).' },
      },
      required: ['path'],
      additionalProperties: false,
    },
  }),
  Object.freeze({
    name: 'list_dir',
    description: 'List entries in a directory within the current workspace or loaded skill roots.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Directory path (defaults to workspace root).' },
      },
      additionalProperties: false,
    },
  }),
  Object.freeze({
    name: 'search_files',
    description: 'Search text or regex matches across files in the current workspace to ground the rewritten prompt in real file paths and symbols.',
    parameters: {
      type: 'object',
      properties: {
        pattern: { type: 'string', description: 'Search text or regex pattern.' },
        path: { type: 'string', description: 'Optional subdirectory relative to workspace root.' },
        glob: { type: 'string', description: 'Optional glob filter such as *.js or packages/side-chat/**.' },
      },
      required: ['pattern'],
      additionalProperties: false,
    },
  }),
])

export function formatSkillBlock(skill) {
  const basePath = skill.resourceBase?.kind === 'directory' && typeof skill.resourceBase.path === 'string'
    ? skill.resourceBase.path
    : (typeof skill.path === 'string' && skill.path ? dirname(skill.path) : '')
  const lines = [`<skill_content name="${skill.name}">`]
  if (basePath) {
    lines.push(
      '<skill_resources>',
      `Base directory for this skill: ${basePath}`,
      'Resolve relative paths mentioned by this skill against the base directory before calling read_file.',
      '</skill_resources>',
      '',
    )
  }
  lines.push('<skill_instructions>', String(skill.content ?? '').trim(), '</skill_instructions>', '</skill_content>')
  return lines.join('\n')
}

export function isWithinDir(root, target) {
  if (typeof root !== 'string' || typeof target !== 'string' || root.includes('\0') || target.includes('\0')) return false
  const rel = relative(resolve(root), resolve(target))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

function expandTilde(raw) {
  const s = String(raw ?? '').trim()
  if (s === '~') return homedir()
  if (s.startsWith('~/') || s.startsWith(`~${sep}`)) return join(homedir(), s.slice(2))
  return s
}

function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolve(custom) : join(homedir(), '.dsh')
}

function isSensitivePath(absPath) {
  return SENSITIVE_NAME_RE.test(absPath) || SENSITIVE_DIR_RE.test(absPath)
}

function shortPathLabel(absPath, cwd) {
  if (!absPath) return ''
  if (cwd && isWithinDir(cwd, absPath)) {
    const rel = relative(cwd, absPath)
    return rel || basename(cwd)
  }
  const home = homedir()
  if (isWithinDir(home, absPath)) {
    return `~/${relative(home, absPath)}`
  }
  return basename(absPath)
}

function parseJsonArgs(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw
  if (typeof raw !== 'string' || !raw.trim()) return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

async function fallbackSearch(rootDir, pattern, signal) {
  let re
  try {
    re = new RegExp(pattern, 'i')
  } catch {
    re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  }
  const hits = []
  const queue = [rootDir]
  let scannedFiles = 0

  while (queue.length > 0 && hits.length < MAX_SEARCH_MATCHES && scannedFiles < 300) {
    signal?.throwIfAborted()
    const dir = queue.shift()
    let entries = []
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (hits.length >= MAX_SEARCH_MATCHES) break
      if (entry.name.startsWith('.') && entry.name !== '.agents') continue
      const full = join(dir, entry.name)
      if (isSensitivePath(full)) continue
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) queue.push(full)
      } else if (entry.isFile()) {
        scannedFiles += 1
        try {
          const st = await lstat(full)
          if (st.size > 256 * 1024) continue
          const text = await readFile(full, 'utf8')
          if (text.includes('\0')) continue
          const lines = text.split('\n')
          for (let i = 0; i < lines.length && hits.length < MAX_SEARCH_MATCHES; i += 1) {
            if (re.test(lines[i])) {
              hits.push(`${relative(rootDir, full)}:${i + 1}: ${lines[i].trim().slice(0, 220)}`)
            }
          }
        } catch {}
      }
    }
  }
  return hits
}

export function createOptimizerToolbox({ cwd, sessionId, withSkillScope, initialSkillDirs = [] }) {
  const allowedRoots = new Set()
  const allowedFiles = new Set()
  const dshHome = getDshHomeDir()
  allowedFiles.add(resolve(dshHome, 'pstack-models.md'))
  allowedFiles.add(resolve(dshHome, 'AGENTS.md'))

  const addRoot = dir => {
    if (typeof dir !== 'string' || !dir.trim()) return
    const abs = resolve(expandTilde(dir))
    if (!isSensitivePath(abs)) allowedRoots.add(abs)
  }

  const addSkillTree = dir => {
    addRoot(dir)
    const parent = dirname(dir)
    if (basename(parent) === 'skills') {
      addRoot(parent)
      const grand = dirname(parent)
      if (grand && grand !== homedir() && grand !== sep) {
        addRoot(grand)
      }
    }
  }

  const registerSkillBase = async skill => {
    const baseDir = skill?.resourceBase?.kind === 'directory' && typeof skill.resourceBase.path === 'string'
      ? skill.resourceBase.path
      : (typeof skill?.path === 'string' && skill.path ? dirname(skill.path) : '')
    if (!baseDir) return ''
    const absBase = resolve(baseDir)
    addSkillTree(absBase)
    try {
      const realBase = await realpath(absBase)
      if (realBase && realBase !== absBase) addSkillTree(realBase)
    } catch {}
    return absBase
  }

  if (cwd) addRoot(cwd)
  addRoot(join(homedir(), '.agents', 'skills'))
  addRoot(join(homedir(), '.agents', 'docs'))
  for (const dir of initialSkillDirs) addRoot(dir)

  const checkReadable = async rawPath => {
    const expanded = expandTilde(rawPath)
    if (!expanded) throw new Error('Path is required.')
    const candidate = isAbsolute(expanded)
      ? resolve(expanded)
      : (cwd ? resolve(cwd, expanded) : resolve(expanded))
    if (isSensitivePath(candidate)) {
      throw new Error('Access denied for sensitive path.')
    }
    let resolvedReal = candidate
    try {
      resolvedReal = await realpath(candidate)
    } catch {}
    if (isSensitivePath(resolvedReal)) {
      throw new Error('Access denied for sensitive path.')
    }
    const allowed = allowedFiles.has(candidate)
      || allowedFiles.has(resolvedReal)
      || [...allowedRoots].some(root => isWithinDir(root, candidate) || isWithinDir(root, resolvedReal))
    if (!allowed) {
      throw new Error(`Path is outside allowed workspace and skill directories: ${rawPath}`)
    }
    return resolvedReal
  }

  const describeCall = (name, args) => {
    if (name === 'skill') return `/${String(args.name ?? '').replace(/^\/+/, '')}`
    if (name === 'list_skills') return args.query ? String(args.query).trim().slice(0, 40) : ''
    if (name === 'read_file') return shortPathLabel(expandTilde(args.path ?? ''), cwd) || String(args.path ?? '')
    if (name === 'list_dir') return args.path ? shortPathLabel(expandTilde(args.path), cwd) : (cwd ? basename(cwd) : '.')
    if (name === 'search_files') return String(args.pattern ?? '').slice(0, 48)
    return name
  }

  const execute = async (name, rawArgs, signal) => {
    const args = parseJsonArgs(rawArgs)
    signal?.throwIfAborted()

    if (name === 'skill') {
      const skillName = String(args.name ?? '').trim().replace(/^\/+/, '')
      if (!skillName) return { isError: true, text: 'Missing required parameter: name', summary: 'missing name' }
      const skill = await withSkillScope(sessionId, async (registry, { cwd: scwd, scope }) => {
        if (typeof registry.get !== 'function') return null
        const getSignal = signal
          ? AbortSignal.any([signal, AbortSignal.timeout(SKILL_TIMEOUT_MS)])
          : AbortSignal.timeout(SKILL_TIMEOUT_MS)
        return await registry.get(skillName, {
          ...(scwd ? { cwd: scwd } : {}),
          ...(scope !== undefined ? { scope } : {}),
          signal: getSignal,
        })
      }).catch(() => null)
      if (!skill) {
        return { isError: true, text: `Skill not found: ${skillName}`, summary: `not found: /${skillName}` }
      }
      await registerSkillBase(skill)
      const formatted = formatSkillBlock(skill)
      return {
        isError: false,
        text: formatted.slice(0, MAX_READ_BYTES),
        summary: '',
        meta: { kind: 'skill' },
      }
    }

    if (name === 'list_skills') {
      const q = String(args.query ?? '').trim().toLowerCase()
      const items = await withSkillScope(sessionId, async (registry, { cwd: scwd, scope }) => {
        if (typeof registry.list !== 'function') return []
        const listSignal = signal
          ? AbortSignal.any([signal, AbortSignal.timeout(SKILL_TIMEOUT_MS)])
          : AbortSignal.timeout(SKILL_TIMEOUT_MS)
        const list = await registry.list({
          ...(scwd ? { cwd: scwd } : {}),
          ...(scope !== undefined ? { scope } : {}),
          signal: listSignal,
        })
        return Array.isArray(list) ? list : []
      }).catch(() => [])
      const filtered = items
        .filter(item => item && typeof item.name === 'string' && item.name && item.invocation?.userInvocable !== false)
        .filter(item => {
          if (!q) return true
          return `${item.name} ${item.description ?? ''}`.toLowerCase().includes(q)
        })
        .toSorted((a, b) => a.name.localeCompare(b.name))
      const lines = filtered.slice(0, 80).map(item =>
        `- /${item.name}${item.description ? `: ${String(item.description).trim().slice(0, 140)}` : ''}`,
      )
      const text = lines.length > 0
        ? `Found ${filtered.length} skills${filtered.length > 80 ? ' (showing first 80)' : ''}:\n${lines.join('\n')}`
        : 'No matching skills found.'
      return { isError: false, text, summary: `${filtered.length} skills`, meta: { kind: 'skills', count: filtered.length } }
    }

    if (name === 'read_file') {
      const target = await checkReadable(args.path)
      const st = await lstat(target)
      if (st.isDirectory()) {
        const entries = await readdir(target, { withFileTypes: true })
        const list = entries
          .map(e => (e.isDirectory() ? `${e.name}/` : e.name))
          .toSorted((a, b) => a.localeCompare(b))
          .slice(0, MAX_DIR_ENTRIES)
        return {
          isError: false,
          text: `Directory ${shortPathLabel(target, cwd)} (${list.length} entries):\n${list.join('\n')}`,
          summary: `${list.length} entries`,
          meta: { kind: 'entries', count: list.length },
        }
      }
      const raw = await readFile(target, 'utf8')
      const allLines = raw.split('\n')
      const rawOffset = args.offset !== undefined && args.offset !== null ? Number(args.offset) : 1
      const offset = Number.isFinite(rawOffset) && rawOffset >= 1 ? Math.floor(rawOffset) : 1
      const rawLimit = args.limit !== undefined && args.limit !== null ? Number(args.limit) : DEFAULT_READ_LINES
      const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(MAX_READ_LINES, Math.floor(rawLimit)) : DEFAULT_READ_LINES
      const slice = allLines.slice(offset - 1, offset - 1 + limit)
      let out = slice.map((line, i) => `${offset + i}: ${line}`).join('\n')
      if (out.length > MAX_READ_BYTES) {
        out = `${out.slice(0, MAX_READ_BYTES)}\n[truncated]`
      }
      const remaining = allLines.length - (offset - 1 + slice.length)
      if (remaining > 0) {
        out += `\n[${remaining} more lines; call read_file with offset=${offset + slice.length}]`
      }
      return {
        isError: false,
        text: out || '(empty file)',
        summary: `${slice.length} lines`,
        meta: { kind: 'lines', count: slice.length },
      }
    }

    if (name === 'list_dir') {
      const rawDir = typeof args.path === 'string' && args.path.trim() ? args.path : cwd
      if (!rawDir) return { isError: true, text: 'No workspace directory is attached to this session.', summary: 'no workspace' }
      const target = await checkReadable(rawDir)
      const entries = await readdir(target, { withFileTypes: true })
      const names = entries
        .filter(e => !SKIP_DIRS.has(e.name))
        .map(e => (e.isDirectory() ? `${e.name}/` : e.name))
        .toSorted((a, b) => a.localeCompare(b))
        .slice(0, MAX_DIR_ENTRIES)
      return {
        isError: false,
        text: names.length > 0 ? names.join('\n') : '(empty directory)',
        summary: `${names.length} entries`,
        meta: { kind: 'entries', count: names.length },
      }
    }

    if (name === 'search_files') {
      const pattern = String(args.pattern ?? '').trim()
      if (!pattern) return { isError: true, text: 'Missing required parameter: pattern', summary: 'missing pattern' }
      if (!cwd) return { isError: true, text: 'No workspace directory is attached to this session.', summary: 'no workspace' }
      const searchRoot = args.path ? await checkReadable(args.path) : resolve(cwd)
      if (!isWithinDir(cwd, searchRoot)) {
        return { isError: true, text: 'search_files is limited to the current workspace directory.', summary: 'outside workspace' }
      }
      const rgArgs = ['--no-heading', '--line-number', '--max-count', '8', '--max-columns', '220', '--color', 'never']
      if (typeof args.glob === 'string' && args.glob.trim()) {
        rgArgs.push('--glob', args.glob.trim())
      }
      rgArgs.push('--', pattern, searchRoot)
      let lines = []
      try {
        const searchSignal = signal
          ? AbortSignal.any([signal, AbortSignal.timeout(SEARCH_TIMEOUT_MS)])
          : AbortSignal.timeout(SEARCH_TIMEOUT_MS)
        const { stdout } = await execFileAsync('rg', rgArgs, {
          maxBuffer: 256 * 1024,
          signal: searchSignal,
        })
        lines = stdout
          .trim()
          .split('\n')
          .filter(Boolean)
          .slice(0, MAX_SEARCH_MATCHES)
          .map(line => (line.startsWith(searchRoot + sep) ? line.slice(searchRoot.length + 1) : line))
      } catch (err) {
        if (err?.code === 'ENOENT') {
          lines = await fallbackSearch(searchRoot, pattern, signal)
        } else if (err?.code === 1) {
          lines = []
        } else if (err?.name === 'AbortError') {
          throw err
        } else {
          lines = await fallbackSearch(searchRoot, pattern, signal)
        }
      }
      const text = lines.length > 0
        ? lines.join('\n').slice(0, MAX_SEARCH_CHARS)
        : 'No matches found.'
      return { isError: false, text, summary: `${lines.length} matches`, meta: { kind: 'matches', count: lines.length } }
    }

    return { isError: true, text: `Unknown tool: ${name}`, summary: `unknown tool ${name}` }
  }

  return {
    registerSkillBase,
    describeCall,
    execute,
  }
}
