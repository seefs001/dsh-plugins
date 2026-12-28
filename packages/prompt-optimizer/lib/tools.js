import { spawn } from 'node:child_process'
import { lstat, open, readdir, readFile, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const MAX_READ_LINES = 250
const DEFAULT_READ_LINES = 140
const MAX_READ_BYTES = 18 * 1024
const MAX_FILE_READ_BYTES = 1024 * 1024
const BINARY_SNIFF_BYTES = 8 * 1024
const MAX_DIR_ENTRIES = 120
const MAX_SEARCH_MATCHES = 40
const MAX_SEARCH_CHARS = 8 * 1024
const SKILL_TIMEOUT_MS = 8_000
const SEARCH_TIMEOUT_MS = 5_000

const SKIP_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build', '.turbo', '.cache'])

const SENSITIVE_NAME_RE = /(?:^|[\\/])(?:\.env(?:\.[^\\/]*)?|credentials(?:\.json)?|secrets?(?:\.[^\\/]*)?|raw-key-pins\.json|astrlink\.db.*|control-session(?:-dev)?\.json|id_rsa|id_ed25519|.*\.pem|.*\.key)$/i
const SENSITIVE_DIR_RE = /(?:com\.astrlink\.desktop|\.astrlink|\.ssh|\.aws|\.gnupg)/i
const RG_SENSITIVE_EXCLUDES = [
  '!.env',
  '!.env.*',
  '!*.pem',
  '!*.key',
  '!credentials',
  '!credentials.json',
  '!secret',
  '!secret.*',
  '!secrets',
  '!secrets.*',
  '!id_rsa',
  '!id_ed25519',
  '!raw-key-pins.json',
  '!astrlink.db*',
  '!control-session*.json',
  '!.ssh/**',
  '!.aws/**',
  '!.gnupg/**',
  '!.astrlink/**',
]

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

function shortPathLabel(rawPath, cwd) {
  if (!rawPath) return ''
  if (!isAbsolute(rawPath)) {
    if (!cwd) return rawPath
    const absFromCwd = resolve(cwd, rawPath)
    if (isWithinDir(cwd, absFromCwd)) {
      const rel = relative(cwd, absFromCwd)
      return rel || basename(cwd)
    }
    rawPath = absFromCwd
  }
  if (cwd && isWithinDir(cwd, rawPath)) {
    const rel = relative(cwd, rawPath)
    return rel || basename(cwd)
  }
  const home = homedir()
  if (isWithinDir(home, rawPath)) {
    return `~/${relative(home, rawPath)}`
  }
  return basename(rawPath)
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

function compileSimpleGlob(rawGlob) {
  if (typeof rawGlob !== 'string' || !rawGlob.trim()) return null
  const cleaned = rawGlob
    .trim()
    .replaceAll('\\', '/')
    .replace(/^(?:\.\/)+/, '')
    .replace(/\*{2,}/g, '**')
    .replace(/(?:\*\*\/)+/g, '**/')
  const hasSlash = cleaned.includes('/')
  let out = ''
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i]
    if (ch === '*') {
      if (cleaned[i + 1] === '*') {
        if (cleaned[i + 2] === '/') { out += '(?:.*/)?'; i += 2 }
        else { out += '.*'; i += 1 }
      } else {
        out += '[^/]*'
      }
    } else if (ch === '?') {
      out += '[^/]'
    } else if ('\\^$.|+()[]{}'.includes(ch)) {
      out += `\\${ch}`
    } else {
      out += ch
    }
  }
  const re = new RegExp(`^${out}$`, 'i')
  return relPath => {
    const posixRel = relPath.replaceAll('\\', '/')
    return re.test(hasSlash ? posixRel : basename(posixRel))
  }
}

async function readHeadBuffer(filePath, maxBytes) {
  let fh
  try {
    fh = await open(filePath, 'r')
    const buf = Buffer.allocUnsafe(maxBytes)
    let offset = 0
    while (offset < maxBytes) {
      const { bytesRead } = await fh.read(buf, offset, maxBytes - offset, offset)
      if (bytesRead <= 0) break
      offset += bytesRead
    }
    return buf.subarray(0, offset)
  } finally {
    await fh?.close().catch(() => {})
  }
}

function makeAbortError(reason) {
  if (reason instanceof Error && reason.name === 'AbortError') return reason
  const err = new Error(typeof reason === 'string' && reason ? reason : 'Operation aborted')
  err.name = 'AbortError'
  return err
}

function spawnRgSearch(rgArgs, searchRoot, signal) {
  return new Promise((resolvePromise, rejectPromise) => {
    let settled = false
    let timedOut = false
    let hitLimit = false
    let stdoutBuf = ''
    let stderrBuf = ''
    const hits = []

    const child = spawn('rg', rgArgs, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })

    const cleanup = () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onExternalAbort)
    }

    const finish = (err, value) => {
      if (settled) return
      settled = true
      cleanup()
      if (err) rejectPromise(err)
      else resolvePromise(value)
    }

    const killChild = () => {
      try { child.kill('SIGTERM') } catch {}
    }

    const onExternalAbort = () => {
      killChild()
      finish(makeAbortError(signal?.reason))
    }

    const timer = setTimeout(() => {
      timedOut = true
      killChild()
    }, SEARCH_TIMEOUT_MS)

    if (signal) {
      if (signal.aborted) {
        onExternalAbort()
        return
      }
      signal.addEventListener('abort', onExternalAbort, { once: true })
    }

    const pushLine = rawLine => {
      const line = rawLine.replace(/\r$/, '')
      if (!line) return
      const stripped = line.startsWith(searchRoot + sep) ? line.slice(searchRoot.length + 1) : line
      const colonIdx = stripped.indexOf(':')
      const filePart = colonIdx > 0 ? stripped.slice(0, colonIdx) : stripped
      if (isSensitivePath(filePart) || isSensitivePath(resolve(searchRoot, filePart))) return
      hits.push(stripped)
      if (hits.length >= MAX_SEARCH_MATCHES) {
        hitLimit = true
        killChild()
      }
    }

    child.stdout.setEncoding('utf8')
    child.stdout.on('data', chunk => {
      if (hitLimit || settled) return
      stdoutBuf += chunk
      let nl = stdoutBuf.indexOf('\n')
      while (nl !== -1) {
        pushLine(stdoutBuf.slice(0, nl))
        stdoutBuf = stdoutBuf.slice(nl + 1)
        if (hitLimit) break
        nl = stdoutBuf.indexOf('\n')
      }
    })

    child.stderr.setEncoding('utf8')
    child.stderr.on('data', chunk => {
      if (stderrBuf.length < 4096) stderrBuf += chunk.slice(0, 4096 - stderrBuf.length)
    })

    child.on('error', err => {
      finish(err)
    })

    child.on('close', code => {
      if (!hitLimit && stdoutBuf.trim()) pushLine(stdoutBuf)
      if (signal?.aborted) {
        finish(makeAbortError(signal.reason))
        return
      }
      if (timedOut) {
        finish(null, { kind: 'timeout', hits })
        return
      }
      if (hitLimit || code === 0 || code === 1) {
        finish(null, { kind: 'ok', hits })
        return
      }
      finish(null, { kind: 'error', code, stderr: stderrBuf.trim(), hits })
    })
  })
}

async function fallbackSearch(rootDir, pattern, glob, signal) {
  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(escaped, 'i')
  const globMatch = compileSimpleGlob(glob)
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
        const rel = relative(rootDir, full)
        if (globMatch && !globMatch(rel)) continue
        scannedFiles += 1
        try {
          const st = await lstat(full)
          if (st.size > 256 * 1024) continue
          const buf = await readFile(full)
          if (buf.includes(0)) continue
          const lines = buf.toString('utf8').split('\n')
          for (let i = 0; i < lines.length && hits.length < MAX_SEARCH_MATCHES; i += 1) {
            if (re.test(lines[i])) {
              hits.push(`${rel}:${i + 1}: ${lines[i].trim().slice(0, 220)}`)
            }
          }
        } catch {}
      }
    }
  }
  return hits
}

export function createOptimizerToolbox({ cwd, sessionId, withSkillScope, initialSkillDirs = [] }) {
  const pendingRoots = new Set()
  const pendingFiles = new Set()
  const realAllowedRoots = new Set()
  const realAllowedFiles = new Set()
  let rootsInitPromise = null
  let realCwdCache = null
  const dshHome = getDshHomeDir()
  pendingFiles.add(resolve(dshHome, 'pstack-models.md'))
  pendingFiles.add(resolve(dshHome, 'AGENTS.md'))

  const addRoot = dir => {
    if (typeof dir !== 'string' || !dir.trim()) return
    const abs = resolve(expandTilde(dir))
    if (!isSensitivePath(abs)) pendingRoots.add(abs)
  }

  const resolveAndCacheRoot = async dir => {
    const abs = resolve(expandTilde(dir))
    if (isSensitivePath(abs)) return
    try {
      const real = await realpath(abs)
      if (real && !isSensitivePath(real)) realAllowedRoots.add(real)
    } catch {}
  }

  const resolveAndCacheFile = async filePath => {
    const abs = resolve(expandTilde(filePath))
    if (isSensitivePath(abs)) return
    try {
      const real = await realpath(abs)
      if (real && !isSensitivePath(real)) realAllowedFiles.add(real)
    } catch {}
  }

  const ensureAllowedResolved = async () => {
    if (!rootsInitPromise) {
      rootsInitPromise = (async () => {
        const rootTasks = [...pendingRoots].map(dir => resolveAndCacheRoot(dir))
        const fileTasks = [...pendingFiles].map(file => resolveAndCacheFile(file))
        await Promise.all([...rootTasks, ...fileTasks])
        if (cwd) {
          try {
            realCwdCache = await realpath(resolve(expandTilde(cwd)))
          } catch {
            realCwdCache = resolve(expandTilde(cwd))
          }
        }
      })()
    }
    await rootsInitPromise
  }

  const addSkillTree = async dir => {
    addRoot(dir)
    await resolveAndCacheRoot(dir)
    const parent = dirname(dir)
    if (basename(parent) === 'skills') {
      addRoot(parent)
      await resolveAndCacheRoot(parent)
      const grand = dirname(parent)
      if (grand && grand !== homedir() && grand !== sep) {
        addRoot(grand)
        await resolveAndCacheRoot(grand)
      }
    }
  }

  const registerSkillBase = async skill => {
    const baseDir = skill?.resourceBase?.kind === 'directory' && typeof skill.resourceBase.path === 'string'
      ? skill.resourceBase.path
      : (typeof skill?.path === 'string' && skill.path ? dirname(skill.path) : '')
    if (!baseDir) return ''
    const absBase = resolve(baseDir)
    await addSkillTree(absBase)
    try {
      const realBase = await realpath(absBase)
      if (realBase && realBase !== absBase) await addSkillTree(realBase)
    } catch {}
    return absBase
  }

  if (cwd) addRoot(cwd)
  addRoot(join(homedir(), '.agents', 'skills'))
  addRoot(join(homedir(), '.agents', 'docs'))
  for (const dir of initialSkillDirs) addRoot(dir)

  const checkReadable = async rawPath => {
    await ensureAllowedResolved()
    const expanded = expandTilde(rawPath)
    if (!expanded) throw new Error('Path is required.')
    if (!isAbsolute(expanded) && !cwd) {
      throw new Error('No workspace directory is attached to this session.')
    }
    const candidate = isAbsolute(expanded)
      ? resolve(expanded)
      : resolve(cwd, expanded)
    if (isSensitivePath(candidate)) {
      throw new Error('Access denied for sensitive path.')
    }
    let resolvedReal
    try {
      resolvedReal = await realpath(candidate)
    } catch (error) {
      if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
        throw new Error(`Path not found: ${rawPath}`, { cause: error })
      }
      throw error
    }
    if (isSensitivePath(resolvedReal)) {
      throw new Error('Access denied for sensitive path.')
    }
    const allowed = realAllowedFiles.has(resolvedReal)
      || [...realAllowedRoots].some(root => isWithinDir(root, resolvedReal))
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
      const userInvocable = items.filter(
        item => item && typeof item.name === 'string' && item.name && item.invocation?.userInvocable !== false,
      )
      const isProj = item =>
        item.source === 'project-dsh'
        || item.source === 'project-agents'
        || Boolean(cwd && typeof item.path === 'string' && item.path && isWithinDir(cwd, item.path))
      let omittedPrinciples = 0
      const filtered = userInvocable
        .filter(item => {
          if (q) return `${item.name} ${item.description ?? ''}`.toLowerCase().includes(q)
          if (item.name.startsWith('principle-')) {
            omittedPrinciples += 1
            return false
          }
          return true
        })
        .toSorted((a, b) => {
          const ap = isProj(a) ? 0 : 1
          const bp = isProj(b) ? 0 : 1
          if (ap !== bp) return ap - bp
          return a.name.localeCompare(b.name)
        })
      const lines = filtered.slice(0, 200).map(item => {
        const tag = isProj(item) ? ' [project]' : ''
        const desc = item.description ? `: ${String(item.description).trim().slice(0, 120)}` : ''
        return `- /${item.name}${tag}${desc}`
      })
      if (!q && omittedPrinciples > 0) {
        lines.push(`- Plus ${omittedPrinciples} /principle-* skills (call list_skills(query="principle") to list them).`)
      }
      const totalCount = q ? filtered.length : (filtered.length + omittedPrinciples)
      const text = lines.length > 0
        ? `Found ${filtered.length} skills${omittedPrinciples > 0 ? ` (+ ${omittedPrinciples} /principle-* skills)` : ''}${filtered.length > 200 ? ' (showing first 200)' : ''}:\n${lines.join('\n')}`
        : 'No matching skills found.'
      return { isError: false, text, summary: `${totalCount} skills`, meta: { kind: 'skills', count: totalCount } }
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
      if (st.size > MAX_FILE_READ_BYTES) {
        const head = await readHeadBuffer(target, Math.min(st.size, BINARY_SNIFF_BYTES))
        if (head.includes(0)) {
          return { isError: true, text: `Cannot read binary file: ${shortPathLabel(target, cwd)}`, summary: 'binary file' }
        }
        return {
          isError: true,
          text: `File is too large to read (${st.size} bytes exceeds ${MAX_FILE_READ_BYTES} bytes limit). Use search_files to inspect specific matches.`,
          summary: 'file too large',
        }
      }
      const buf = await readFile(target)
      if (buf.includes(0)) {
        return { isError: true, text: `Cannot read binary file: ${shortPathLabel(target, cwd)}`, summary: 'binary file' }
      }
      const raw = buf.toString('utf8')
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
      await ensureAllowedResolved()
      const realCwd = realCwdCache ?? resolve(expandTilde(cwd))
      const searchRoot = args.path ? await checkReadable(args.path) : realCwd
      if (!isWithinDir(realCwd, searchRoot)) {
        return { isError: true, text: 'search_files is limited to the current workspace directory.', summary: 'outside workspace' }
      }
      const globFilter = typeof args.glob === 'string' && args.glob.trim() ? args.glob.trim() : ''
      const rgArgs = ['--no-heading', '--line-number', '--max-count', '8', '--max-columns', '220', '--color', 'never']
      for (const exclude of RG_SENSITIVE_EXCLUDES) {
        rgArgs.push('--glob', exclude)
      }
      if (globFilter) {
        rgArgs.push('--glob', globFilter)
      }
      rgArgs.push('--', pattern, searchRoot)
      let lines = []
      try {
        const outcome = await spawnRgSearch(rgArgs, searchRoot, signal)
        if (outcome.kind === 'timeout') {
          if (outcome.hits.length > 0) {
            lines = outcome.hits
          } else {
            return {
              isError: true,
              text: 'Search timed out; narrow the path or glob pattern.',
              summary: 'timed out',
            }
          }
        } else if (outcome.kind === 'error') {
          return {
            isError: true,
            text: outcome.stderr || `Search failed with exit code ${outcome.code}.`,
            summary: 'search error',
          }
        } else {
          lines = outcome.hits
        }
      } catch (err) {
        if (err?.code === 'ENOENT') {
          lines = await fallbackSearch(searchRoot, pattern, globFilter, signal)
        } else if (err?.name === 'AbortError') {
          if (signal?.aborted) throw err
          return {
            isError: true,
            text: 'Search timed out; narrow the path or glob pattern.',
            summary: 'timed out',
          }
        } else {
          return {
            isError: true,
            text: err instanceof Error ? err.message : String(err),
            summary: 'search error',
          }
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
