import { execFile } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export const BUS_KEY = Symbol.for('dsh-plugins.dsh-fs.bus.v1')
export const BUS_VERSION = 1

const MAX_REPO_CACHE = 256
const MOUNTS_DEBOUNCE_MS = 80
const MAX_TRACE_EVENTS = 200
const MAX_TRACE_BYTES = 256 * 1024
const MAX_TRACE_LINE_BYTES = 8 * 1024
const NUMBER_RE = /^[+-]?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/
const PROTECTED_BASENAMES = new Set([
  '_SCHEMA.md',
  '.migrated.json',
  '_created.jsonl',
  'assets.json',
  'annotations.jsonl',
  'decision.json',
])

export function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolve(custom) : join(homedir(), '.dsh')
}

export function isDshFsDiskEnabled() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  if (custom) return true
  return !process.env.NODE_TEST_CONTEXT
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

export async function canonicalizeNearest(candidate) {
  if (hasNulByte(candidate)) throw new Error('Invalid path containing NUL byte')
  const abs = resolve(candidate)
  const trailing = []
  let cursor = abs
  for (;;) {
    try {
      const real = await realpath(cursor)
      return trailing.length === 0 ? real : join(real, ...trailing.toReversed())
    } catch {
      const parent = dirname(cursor)
      if (parent === cursor) return abs
      trailing.push(basename(cursor))
      cursor = parent
    }
  }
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

export async function removeFileSafe(targetPath) {
  if (hasNulByte(targetPath) || !targetPath) return
  const abs = resolve(targetPath)
  if (process.platform === 'win32') {
    await chmod(abs, 0o644).catch(() => {})
  }
  await unlink(abs).catch(() => {})
}

function fallbackRepoRoot(key) {
  const marker = `${sep}.agents${sep}worktrees${sep}`
  const idx = key.indexOf(marker)
  return idx > 0 ? key.slice(0, idx) : key
}

async function worktreeIdentity(cwd) {
  for (let dir = cwd; ; dir = dirname(dir)) {
    try {
      const info = await stat(join(dir, '.git'), { bigint: true })
      return `${dir}:${info.dev}:${info.ino}:${info.isFile() ? info.ctimeNs : ''}`
    } catch (error) {
      if (error?.code !== 'ENOENT' || dirname(dir) === dir) return null
    }
  }
}

async function refreshMainRepoRoot(cwd, entry) {
  const identity = await worktreeIdentity(cwd)
  if (identity && entry.identity === identity) return entry.root
  entry.root = null
  const fallback = fallbackRepoRoot(cwd)
  try {
    const options = { cwd, timeout: 2000 }
    const { stdout } = await execFileAsync('git', ['rev-parse', '--git-common-dir'], options)
    const common = stdout.trim()
    if (!common) return fallback
    const resolvedCommon = resolve(cwd, common)
    let root = dirname(resolvedCommon)
    if (basename(resolvedCommon) !== '.git') {
      const { stdout: topOut } = await execFileAsync('git', ['rev-parse', '--show-toplevel'], options)
      const top = topOut.trim()
      if (!top) return fallback
      root = resolve(cwd, top)
    }
    if (identity !== await worktreeIdentity(cwd)) return fallbackRepoRoot(cwd)
    entry.identity = identity
    entry.root = root
    return root
  } catch {
    return fallback
  }
}

export async function resolveMainRepoRoot(cwd) {
  if (typeof cwd !== 'string' || !cwd || !isAbsolute(cwd)) return cwd ?? ''
  const key = resolve(cwd)
  const cache = getDshFsBus().hostRuntime.mainRepoCache ??= new Map()
  let entry = cache.get(key)
  if (entry?.pending) return entry.pending
  if (!entry) {
    if (cache.size >= MAX_REPO_CACHE) cache.delete(cache.keys().next().value)
    entry = {}
    cache.set(key, entry)
  }
  entry.pending = refreshMainRepoRoot(key, entry).finally(() => {
    entry.pending = null
    if (!entry.root && cache.get(key) === entry) cache.delete(key)
  })
  return entry.pending
}

export function peekMainRepoRoot(cwd) {
  if (typeof cwd !== 'string' || !cwd) return ''
  const key = resolve(cwd)
  return getDshFsBus().hostRuntime.mainRepoCache?.get(key)?.root ?? fallbackRepoRoot(key)
}

export function resolveDshFsRoots({ sessionId, cwd, mainRepoRoot } = {}) {
  const dshHome = getDshHomeDir()
  const globalRwRoot = join(dshHome, 'fs')
  const globalRoRoot = join(dshHome, 'ro')
  const runRoot = sessionId ? join(dshHome, 'run', safePathSegment(sessionId)) : null
  const runScratchRoot = runRoot ? join(runRoot, 'scratch') : null
  const runViewRoot = runRoot ? join(runRoot, 'view') : null
  const resolvedProject = mainRepoRoot || (cwd ? peekMainRepoRoot(cwd) : '')
  const projectDshRoot = resolvedProject ? join(resolvedProject, '.dsh') : null
  const projectSharedRoot = resolvedProject ? join(resolvedProject, '.dsh', 'shared') : null
  return {
    dshHome,
    globalRwRoot,
    globalRoRoot,
    runRoot,
    runScratchRoot,
    runViewRoot,
    projectRoot: resolvedProject || null,
    projectDshRoot,
    projectSharedRoot,
  }
}

export async function ensureDshFsDirectories({ sessionId, rootSessionId, parentSessionId, cwd, mainRepoRoot, forceDisk = false } = {}) {
  if (!forceDisk && !isDshFsDiskEnabled()) return []
  const dshHome = getDshHomeDir()
  const resolvedProject = mainRepoRoot || (typeof cwd === 'string' && isAbsolute(cwd) ? await resolveMainRepoRoot(cwd) : '')
  const candidates = [
    join(dshHome, 'fs'),
    join(dshHome, 'ro'),
    ...(resolvedProject && isAbsolute(resolvedProject) ? [join(resolvedProject, '.dsh')] : []),
    ...(typeof sessionId === 'string' && sessionId ? [join(dshHome, 'run', safePathSegment(sessionId))] : []),
    ...(typeof rootSessionId === 'string' && rootSessionId && rootSessionId !== sessionId
      ? [join(dshHome, 'run', safePathSegment(rootSessionId))]
      : []),
    ...(typeof parentSessionId === 'string' && parentSessionId && parentSessionId !== sessionId && parentSessionId !== rootSessionId
      ? [join(dshHome, 'run', safePathSegment(parentSessionId))]
      : []),
  ]
  const ensured = []
  const seen = new Set()
  for (const dir of candidates) {
    const abs = resolve(dir)
    if (seen.has(abs)) continue
    seen.add(abs)
    try {
      await mkdir(abs, { recursive: true })
      ensured.push(abs)
    } catch {}
  }
  return ensured
}

export function expandTildePath(candidate) {
  if (typeof candidate !== 'string' || !candidate) return candidate
  if (candidate === '~') return homedir()
  if (candidate.startsWith('~/') || candidate.startsWith('~\\')) {
    return join(homedir(), candidate.slice(2))
  }
  return candidate
}

export function isProtectedReadOnlyPath(candidate, dshHome = getDshHomeDir()) {
  if (hasNulByte(candidate)) return false
  const abs = resolve(expandTildePath(candidate))
  const roRoot = join(dshHome, 'ro')
  if (isWithinDir(roRoot, abs)) return true
  const runRoot = join(dshHome, 'run')
  if (isWithinDir(runRoot, abs)) {
    const rel = relative(runRoot, abs)
    const parts = rel.split(sep).filter(Boolean)
    if (parts.length < 2 || parts[1] !== 'scratch') return true
  }
  const base = basename(abs)
  if (PROTECTED_BASENAMES.has(base)) return true
  if (base.startsWith('.migrated') && base.endsWith('.json')) return true
  if (base.endsWith('.error.json') || base.endsWith('.conflict.md')) return true
  const memorialsRoot = join(dshHome, 'fs', 'memorials')
  if (isWithinDir(memorialsRoot, abs)) {
    const rel = relative(memorialsRoot, abs)
    const parts = rel.split(sep).filter(Boolean)
    if (parts.length >= 2 && parts[1] === 'revisions') return true
  }
  const normalized = abs.replaceAll('\\', '/')
  if (normalized.includes('/.dsh/canvases/.meta/')) return true
  if (normalized.includes('/.dsh/fs/memorials/') && normalized.includes('/revisions/')) return true
  return false
}

function createBus() {
  const mounts = new Map()
  const subpaths = new Map()
  const changeListeners = new Set()
  const mountListeners = new Set()
  let writeTimer = null
  let writeChain = Promise.resolve()

  const normalizeSubpathPrefix = raw => {
    if (typeof raw !== 'string' || hasNulByte(raw)) return ''
    const cleaned = raw.replaceAll('\\', '/').replace(/^\/+|\/+$/g, '')
    if (!cleaned) return ''
    const parts = cleaned.split('/')
    if (parts.some(seg => !seg || seg === '.' || seg === '..')) return ''
    return parts.join('/')
  }

  const resolveSubpath = (mountId, relativePath) => {
    if (typeof mountId !== 'string' || !mountId || typeof relativePath !== 'string' || !relativePath || hasNulByte(relativePath)) {
      return undefined
    }
    const table = subpaths.get(mountId)
    if (!table || table.size === 0) return undefined
    const rel = relativePath.replaceAll('\\', '/').replace(/^\/+|\/+$/g, '')
    if (!rel) return undefined
    const parts = rel.split('/')
    if (parts.some(seg => !seg || seg === '.' || seg === '..')) return undefined
    let best
    let bestLen = -1
    for (const entry of table.values()) {
      if (rel === entry.prefix || rel.startsWith(`${entry.prefix}/`)) {
        if (entry.prefix.length > bestLen || (entry.prefix.length === bestLen && best && entry.id.localeCompare(best.id) < 0)) {
          best = entry
          bestLen = entry.prefix.length
        }
      }
    }
    return best ? { ...best, relativePath: rel } : undefined
  }

  const resolveSubpathForMount = (handler, canonicalPath, rawTarget) => {
    if (!handler || typeof handler.id !== 'string' || !handler.id) return undefined
    const pairs = [
      [handler.canonicalRoot, canonicalPath],
      [handler.root, canonicalPath],
      [handler.root, rawTarget],
    ]
    for (const [baseRoot, targetPath] of pairs) {
      if (typeof baseRoot !== 'string' || !baseRoot || typeof targetPath !== 'string' || !targetPath) continue
      if (!isWithinDir(baseRoot, targetPath)) continue
      const rel = relative(baseRoot, targetPath).split(sep).join('/')
      if (!rel) return undefined
      return resolveSubpath(handler.id, rel)
    }
    return undefined
  }

  const snapshotMounts = () => [...mounts.values()]
    .map(({ id, plugin, scope, root, mode, schemaFile, summary }) => ({
      id,
      plugin,
      scope,
      root,
      mode,
      ...(schemaFile ? { schemaFile } : {}),
      summary,
    }))
    .toSorted((a, b) => a.id.localeCompare(b.id))

  const flushMountsFile = () => {
    const target = join(getDshHomeDir(), 'ro', 'mounts.json')
    const payload = `${JSON.stringify({ version: 1, mounts: snapshotMounts() }, null, 2)}\n`
    writeChain = writeChain
      .then(() => writeFileAtomic(target, payload, { readOnly: true, skipIfUnchanged: true }))
      .catch(() => {})
    return writeChain
  }

  const scheduleMountsFlush = () => {
    if (writeTimer) clearTimeout(writeTimer)
    writeTimer = setTimeout(() => {
      writeTimer = null
      void flushMountsFile()
    }, MOUNTS_DEBOUNCE_MS)
    writeTimer.unref?.()
  }

  const notifyMounts = () => {
    const snap = snapshotMounts()
    for (const listener of mountListeners) {
      try { listener(snap) } catch {}
    }
  }

  const resolveHandler = canonicalPath => {
    if (typeof canonicalPath !== 'string' || !canonicalPath) return undefined
    let best
    let bestLen = -1
    for (const entry of mounts.values()) {
      for (const candidateRoot of [entry.root, entry.canonicalRoot]) {
        if (typeof candidateRoot !== 'string' || !candidateRoot) continue
        if (isWithinDir(candidateRoot, canonicalPath) && candidateRoot.length > bestLen) {
          best = entry
          bestLen = candidateRoot.length
        }
      }
    }
    return best
  }

  const resolveSubpathForPath = (canonicalPath, rawTarget) => {
    const handler = resolveHandler(canonicalPath) ?? (rawTarget ? resolveHandler(rawTarget) : undefined)
    if (!handler) return undefined
    const subpath = resolveSubpathForMount(handler, canonicalPath, rawTarget)
    return subpath ? { handler, subpath } : undefined
  }

  return {
    version: BUS_VERSION,
    mounts,
    subpaths,
    hostRuntime: {
      sandboxOwner: null,
      guardOwner: null,
      sseOwner: null,
      archiveOwner: null,
      skillsOwner: null,
      serviceOwner: null,
    },
    registerSubpath(descriptor) {
      if (!descriptor || typeof descriptor.mountId !== 'string' || !descriptor.mountId) {
        throw new Error('DSH-FS subpath extension requires a non-empty mountId')
      }
      if (typeof descriptor.id !== 'string' || !descriptor.id) {
        throw new Error('DSH-FS subpath extension requires a non-empty id')
      }
      const prefix = normalizeSubpathPrefix(descriptor.prefix)
      if (!prefix) {
        throw new Error('DSH-FS subpath extension requires a valid relative prefix')
      }
      const normalized = {
        ...descriptor,
        mountId: descriptor.mountId,
        id: descriptor.id,
        prefix,
        mode: descriptor.mode === 'ro' ? 'ro' : 'rw',
      }
      let table = subpaths.get(normalized.mountId)
      if (!table) {
        table = new Map()
        subpaths.set(normalized.mountId, table)
      }
      table.set(normalized.id, normalized)
      return () => {
        const current = subpaths.get(normalized.mountId)
        if (current && current.get(normalized.id) === normalized) {
          current.delete(normalized.id)
          if (current.size === 0) subpaths.delete(normalized.mountId)
        }
      }
    },
    listSubpaths(mountId) {
      const entries = typeof mountId === 'string' && mountId
        ? [...(subpaths.get(mountId)?.values() ?? [])]
        : [...subpaths.values()].flatMap(table => [...table.values()])
      return entries
        .map(({ mountId: mid, id, prefix, mode, hint }) => ({
          mountId: mid,
          id,
          prefix,
          mode,
          ...(typeof hint === 'string' && hint ? { hint } : {}),
        }))
        .toSorted((a, b) => a.mountId.localeCompare(b.mountId) || a.prefix.localeCompare(b.prefix) || a.id.localeCompare(b.id))
    },
    resolveSubpath,
    resolveSubpathForPath,
    registerMount(descriptor) {
      if (!descriptor || typeof descriptor.id !== 'string' || !descriptor.id) {
        throw new Error('DSH-FS mount requires a non-empty id')
      }
      const normalized = {
        ...descriptor,
        root: typeof descriptor.root === 'string' ? resolve(descriptor.root) : '',
        canonicalRoot: typeof descriptor.root === 'string' ? resolve(descriptor.root) : '',
        mode: descriptor.mode === 'rw' ? 'rw' : 'ro',
      }
      mounts.set(normalized.id, normalized)
      if (normalized.root) {
        void canonicalizeNearest(normalized.root).then(real => {
          if (mounts.get(normalized.id) === normalized && real && real !== normalized.canonicalRoot) {
            normalized.canonicalRoot = real
          }
        }).catch(() => {})
      }
      scheduleMountsFlush()
      notifyMounts()
      return () => {
        if (mounts.get(normalized.id) === normalized) {
          mounts.delete(normalized.id)
          scheduleMountsFlush()
          notifyMounts()
        }
      }
    },
    listMounts: snapshotMounts,
    flushMountsFile,
    resolveHandler,
    async validateWrite(input) {
      const rawTarget = input?.canonicalPath || input?.path
      if (typeof rawTarget !== 'string' || !rawTarget) return { ok: true }
      const target = expandTildePath(rawTarget)
      if (hasNulByte(target)) {
        return {
          ok: false,
          error: {
            code: 'invalid_path',
            path: target,
            hint: 'Path must not contain NUL bytes.',
          },
        }
      }
      const canonicalTarget = await canonicalizeNearest(target).catch(() => resolve(target))
      const rawDshHome = getDshHomeDir()
      const canonicalDshHome = await canonicalizeNearest(rawDshHome).catch(() => rawDshHome)
      if (isProtectedReadOnlyPath(target, rawDshHome) || isProtectedReadOnlyPath(canonicalTarget, rawDshHome) || isProtectedReadOnlyPath(canonicalTarget, canonicalDshHome)) {
        return {
          ok: false,
          error: {
            code: 'read_only_path',
            path: canonicalTarget,
            hint: 'This path is a host-authoritative read-only projection or schema file and cannot be modified by an agent.',
          },
        }
      }
      const handler = resolveHandler(canonicalTarget) ?? resolveHandler(target)
      if (!handler) return { ok: true }
      if (handler.mode === 'ro') {
        return {
          ok: false,
          error: {
            code: 'read_only_path',
            path: canonicalTarget,
            hint: `Mount "${handler.id}" is read-only.`,
          },
        }
      }
      const subpath = resolveSubpathForMount(handler, canonicalTarget, target)
      if (subpath) {
        if (subpath.mode === 'ro') {
          return {
            ok: false,
            error: {
              code: 'read_only_path',
              path: canonicalTarget,
              hint: subpath.hint || `Subpath "${subpath.prefix}" under mount "${handler.id}" is read-only.`,
            },
          }
        }
        if (typeof subpath.validateWrite === 'function') {
          const res = await subpath.validateWrite({
            ...input,
            canonicalPath: canonicalTarget,
            mountId: handler.id,
            relativePath: subpath.relativePath,
          })
          if (res !== undefined && res !== null) return res
        } else {
          return { ok: true }
        }
      }
      if (typeof handler.validateWrite === 'function') {
        return await handler.validateWrite({
          ...input,
          canonicalPath: canonicalTarget,
          ...(subpath ? { subpathHandled: true } : {}),
        })
      }
      return { ok: true }
    },
    async commitWrite(input) {
      const rawTarget = input?.canonicalPath || input?.path
      if (typeof rawTarget !== 'string' || !rawTarget) return undefined
      const target = expandTildePath(rawTarget)
      const canonicalTarget = await canonicalizeNearest(target).catch(() => resolve(target))
      const handler = resolveHandler(canonicalTarget) ?? resolveHandler(target)
      if (!handler) return undefined
      const subpath = resolveSubpathForMount(handler, canonicalTarget, target)
      if (subpath) {
        if (typeof subpath.commitWrite === 'function') {
          return await subpath.commitWrite({
            ...input,
            canonicalPath: canonicalTarget,
            mountId: handler.id,
            relativePath: subpath.relativePath,
          })
        }
        return undefined
      }
      if (typeof handler.commitWrite !== 'function') return undefined
      return await handler.commitWrite({ ...input, canonicalPath: canonicalTarget })
    },
    async restoreMount(mountId, files) {
      const entry = mounts.get(mountId)
      if (!entry || typeof entry.restore !== 'function') return { ok: false, supported: false }
      await entry.restore(files)
      return { ok: true, supported: true }
    },
    emitChange(event) {
      if (!event || typeof event.mount !== 'string') return
      const payload = {
        mount: event.mount,
        rev: event.rev ?? Date.now(),
        ...(event.path ? { path: event.path } : {}),
        ts: Date.now(),
      }
      for (const listener of changeListeners) {
        try { listener(payload) } catch {}
      }
    },
    subscribeChanges(listener) {
      changeListeners.add(listener)
      return () => changeListeners.delete(listener)
    },
    subscribeMounts(listener) {
      mountListeners.add(listener)
      return () => mountListeners.delete(listener)
    },
  }
}

export function getDshFsBus() {
  const existing = globalThis[BUS_KEY]
  if (existing && existing.version === BUS_VERSION) return existing
  const created = createBus()
  globalThis[BUS_KEY] = created
  return created
}

export function formatDshFsIndex({ sessionId, cwd, mainRepoRoot, includeCodemodeNote = false } = {}) {
  const bus = getDshFsBus()
  const roots = resolveDshFsRoots({ sessionId, cwd, mainRepoRoot })
  const normRoot = value => resolve(value).replace(/^\/private(\/(?:var|tmp)\b)/, '$1')
  const sessionRoots = [cwd, mainRepoRoot, roots.projectRoot]
    .filter(p => typeof p === 'string' && isAbsolute(p))
    .map(normRoot)
  const mounts = bus.listMounts().filter(entry => {
    if (entry.scope !== 'workspace-rw' || !entry.root) return true
    if (sessionRoots.length === 0) return false
    const entryNorm = normRoot(entry.root)
    return sessionRoots.some(sr => entryNorm === sr || isWithinDir(sr, entryNorm))
  })
  const mountLines = mounts.map(entry => {
    const tag = `[${entry.mode}]`
    const schemaHint = entry.schemaFile ? ` (schema: ${entry.schemaFile})` : ''
    return `- ${entry.id} ${tag} ${entry.root}${schemaHint}: ${entry.summary}`
  })
  const lines = [
    '<dsh-fs>',
    'DSH host state is exposed as local files under resolved absolute roots:',
    `- Global writable (cross-session): ${roots.globalRwRoot}`,
    `- Global read-only projections (host-authoritative): ${roots.globalRoRoot}`,
    ...(roots.projectSharedRoot ? [`- Project shared (main repo, shared across worktrees): ${roots.projectSharedRoot}`] : []),
    ...(roots.runScratchRoot ? [`- Session scratch (writable): ${roots.runScratchRoot}`] : []),
    ...(roots.runViewRoot ? [`- Session read-only views: ${roots.runViewRoot}`] : []),
    '',
    'Mounted areas (read the listed schema file BEFORE your first write to files governed by an area):',
    ...(mountLines.length > 0 ? mountLines : ['- (no plugin areas mounted yet)']),
    '',
    'Contracts:',
    '1. Read the listed schema file once before creating or editing files governed by a writable area.',
    `2. Never edit files under \`${roots.globalRoRoot}\`${roots.runViewRoot ? `, \`${roots.runViewRoot}\`` : ''}, \`_SCHEMA.md\`, \`*.error.json\`, or \`*.conflict.md\`.`,
    '3. Keep existing `rev` intact when editing frontmatter; the host increments it on accept.',
    '4. Prefer targeted edits over full-file rewrites. Create new numbered records as `new-<slug>.md`; the host assigns the canonical ID.',
    '5. After writing via external tools without sync validation, check `<stem>.error.json`. If `*.conflict.md` appears, merge against the latest `rev`.',
    '6. Use files for reading state, searching, and structured edits. Keep dedicated tools for side effects, blocking actions, and profile-scoped bridges (spawning/steering/interrupting agents, asking the user, plan approval, web search, image generation, Paseo sync/dispatch, adding writable project roots, switching Git branches, message-actions).',
    '</dsh-fs>',
  ]
  if (includeCodemodeNote && roots.runScratchRoot) {
    lines.push(
      '',
      `In \`codemode\`, batch multi-file reads/edits with \`Promise.allSettled\`, filter large \`.jsonl\` files inside the script before returning summaries, and save large intermediate values under \`${roots.runScratchRoot}/<key>.json\` instead of \`store()\`. Sync validation rejects invalid writes by throwing an Error containing a single-line \`DSH_FS_ERROR <json>\` envelope with \`allowed\` values that you can parse in \`try/catch\` and fix in the same script.`,
    )
  }
  return lines.join('\n')
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasControlChar(str, allowTabNewline = false) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i)
    if (allowTabNewline && (code === 9 || code === 10)) continue
    if (code < 32 || code === 127) return true
  }
  return false
}

function needsYamlQuotes(str) {
  if (str === '') return true
  if (/^\s|\s$/.test(str)) return true
  if (/^(?:null|Null|NULL|~|true|True|TRUE|false|False|FALSE|yes|Yes|YES|no|No|NO|on|On|ON|off|Off|OFF)$/.test(str)) return true
  if (NUMBER_RE.test(str)) return true
  if (/^[-?:,[\]{}#&*!|>'"%@`]/.test(str)) return true
  if (/[:]\s|:$|\s#/.test(str)) return true
  if (hasControlChar(str, false)) return true
  return false
}

function formatYamlScalar(value, indent) {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null'
  const str = String(value)
  if (str.includes('\n') && !hasControlChar(str, true)) {
    const pad = ' '.repeat(indent + 2)
    const chomp = str.endsWith('\n') ? '' : '-'
    const body = str.replace(/\n$/, '').split('\n').map(l => (l === '' ? '' : `${pad}${l}`)).join('\n')
    return `|${chomp}\n${body}`
  }
  return needsYamlQuotes(str) ? JSON.stringify(str) : str
}

function formatYamlKey(key) {
  return /^[a-zA-Z0-9_.-]+$/.test(key) ? key : JSON.stringify(key)
}

function formatYamlValue(value, indent) {
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const pad = ' '.repeat(indent)
    return value.map(item => {
      if (isRecord(item)) {
        const entries = Object.entries(item).filter(([, v]) => v !== undefined)
        if (entries.length === 0) return `${pad}- {}`
        return entries.map(([k, v], idx) => {
          const prefix = idx === 0 ? `${pad}- ` : `${pad}  `
          const keyPart = formatYamlKey(k)
          if (Array.isArray(v)) {
            if (v.length === 0) return `${prefix}${keyPart}: []`
            return `${prefix}${keyPart}:\n${formatYamlValue(v, indent + 4)}`
          }
          if (isRecord(v)) {
            const subEntries = Object.entries(v).filter(([, sv]) => sv !== undefined)
            if (subEntries.length === 0) return `${prefix}${keyPart}: {}`
            return `${prefix}${keyPart}:\n${formatYamlValue(v, indent + 4)}`
          }
          return `${prefix}${keyPart}: ${formatYamlScalar(v, indent + 2)}`
        }).join('\n')
      }
      if (Array.isArray(item)) {
        if (item.length === 0) return `${pad}- []`
        return `${pad}-\n${formatYamlValue(item, indent + 2)}`
      }
      return `${pad}- ${formatYamlScalar(item, indent)}`
    }).join('\n')
  }
  if (isRecord(value)) {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined)
    if (entries.length === 0) return '{}'
    const pad = ' '.repeat(indent)
    return entries.map(([k, v]) => {
      const keyPart = formatYamlKey(k)
      if (Array.isArray(v)) {
        if (v.length === 0) return `${pad}${keyPart}: []`
        return `${pad}${keyPart}:\n${formatYamlValue(v, indent + 2)}`
      }
      if (isRecord(v)) {
        const subEntries = Object.entries(v).filter(([, sv]) => sv !== undefined)
        if (subEntries.length === 0) return `${pad}${keyPart}: {}`
        return `${pad}${keyPart}:\n${formatYamlValue(v, indent + 2)}`
      }
      return `${pad}${keyPart}: ${formatYamlScalar(v, indent)}`
    }).join('\n')
  }
  return formatYamlScalar(value, indent)
}

export function stringifyYaml(value) {
  return `${formatYamlValue(value, 0)}\n`
}

export function acpRoDir(dshHome = getDshHomeDir()) {
  return join(resolve(dshHome), 'ro', 'acp')
}

function summarizeAdvertised(advertised) {
  if (!isRecord(advertised)) return undefined
  const out = {}
  if (typeof advertised.at === 'string' && advertised.at) out.at = advertised.at
  if (Array.isArray(advertised.inputModalities) && advertised.inputModalities.length) {
    out.inputModalities = advertised.inputModalities.filter(item => typeof item === 'string')
  }
  if (isRecord(advertised.meta)) {
    const meta = {}
    for (const key of [
      'agentLabel',
      'steering',
      'promptQueueing',
      'systemPromptAppend',
      'piRpc',
      'additionalDirectories',
      'embeddedContext',
      'grokBuild',
      'xaiFork',
      'authLogout',
    ]) {
      if (advertised.meta[key] !== undefined) meta[key] = advertised.meta[key]
    }
    if (isRecord(advertised.meta.tier) && typeof advertised.meta.tier.name === 'string') {
      meta.tier = {
        name: advertised.meta.tier.name,
        ...(typeof advertised.meta.tier.id === 'string' ? { id: advertised.meta.tier.id } : {}),
      }
    }
    if (Object.keys(meta).length) out.meta = meta
  }
  if (isRecord(advertised.modes)) {
    const modes = {}
    if (typeof advertised.modes.configId === 'string') modes.configId = advertised.modes.configId
    if (typeof advertised.modes.currentModeId === 'string') modes.currentModeId = advertised.modes.currentModeId
    if (Array.isArray(advertised.modes.options)) {
      modes.options = advertised.modes.options
        .filter(item => item && typeof item.value === 'string')
        .map(item => ({
          value: item.value,
          ...(typeof item.name === 'string' && item.name ? { name: item.name } : {}),
        }))
    }
    if (Object.keys(modes).length) out.modes = modes
  }
  if (Array.isArray(advertised.models)) {
    out.models = advertised.models
      .filter(item => item && typeof item.id === 'string')
      .map(item => ({
        id: item.id,
        ...(typeof item.name === 'string' && item.name ? { name: item.name } : {}),
        ...(Number.isFinite(item.contextWindow) && item.contextWindow > 0 ? { contextWindow: item.contextWindow } : {}),
        ...(Array.isArray(item.efforts) && item.efforts.length
          ? { efforts: item.efforts.map(e => (typeof e === 'string' ? e : e?.value)).filter(Boolean) }
          : {}),
      }))
  }
  return Object.keys(out).length ? out : undefined
}

export function serializeProviderYaml(provider) {
  const advertised = summarizeAdvertised(provider?.advertised)
  const doc = {
    id: String(provider?.id ?? ''),
    label: String(provider?.label ?? ''),
    command: String(provider?.command ?? ''),
    args: Array.isArray(provider?.args) ? provider.args.map(arg => String(arg)) : [],
    models: Array.isArray(provider?.models)
      ? provider.models
        .filter(item => item && typeof item.id === 'string')
        .map(item => ({ id: item.id, name: typeof item.name === 'string' && item.name ? item.name : item.id }))
      : [],
    ...(Array.isArray(provider?.hiddenModels) && provider.hiddenModels.length ? { hiddenModels: provider.hiddenModels } : {}),
    ...(isRecord(provider?.legacyModes) && Object.keys(provider.legacyModes).length ? { legacyModes: provider.legacyModes } : {}),
    ...(isRecord(provider?.contextPolicy) && Object.keys(provider.contextPolicy).length ? { contextPolicy: provider.contextPolicy } : {}),
    ...(Array.isArray(provider?.additionalDirectories) && provider.additionalDirectories.length
      ? { additionalDirectories: provider.additionalDirectories }
      : {}),
    ...(Array.isArray(provider?.excludedMcpServers) && provider.excludedMcpServers.length
      ? { excludedMcpServers: provider.excludedMcpServers }
      : {}),
    ...(typeof provider?.systemPromptAppend === 'string' && provider.systemPromptAppend
      ? { systemPromptAppend: provider.systemPromptAppend }
      : {}),
    ...(isRecord(provider?.defaults) && Object.keys(provider.defaults).length ? { defaults: provider.defaults } : {}),
    ...(advertised ? { advertised } : {}),
  }
  return stringifyYaml(doc)
}

export async function writeProviderProjection(provider, dshHome = getDshHomeDir()) {
  if (!provider || typeof provider.id !== 'string' || !provider.id) return false
  const dir = join(acpRoDir(dshHome), 'providers')
  const target = join(dir, `${safePathSegment(provider.id)}.yaml`)
  if (!isWithinDir(dir, target)) return false
  return writeFileAtomic(target, serializeProviderYaml(provider), { readOnly: true, skipIfUnchanged: true })
}

export async function removeProviderProjection(providerId, dshHome = getDshHomeDir()) {
  if (typeof providerId !== 'string' || !providerId) return
  const dir = join(acpRoDir(dshHome), 'providers')
  const target = join(dir, `${safePathSegment(providerId)}.yaml`)
  if (!isWithinDir(dir, target)) return
  await removeFileSafe(target)
}

export async function writeTemplatesProjection(templates, dshHome = getDshHomeDir()) {
  const target = join(acpRoDir(dshHome), 'templates.json')
  const payload = `${JSON.stringify({ version: 1, templates: Array.isArray(templates) ? templates : [] }, null, 2)}\n`
  return writeFileAtomic(target, payload, { readOnly: true, skipIfUnchanged: true })
}

export async function writeUsageProjection(providers, updatedAt = new Date().toISOString(), dshHome = getDshHomeDir()) {
  const byId = {}
  const sorted = (Array.isArray(providers) ? providers : [])
    .filter(item => item && typeof item.id === 'string' && item.subscription)
    .toSorted((a, b) => a.id.localeCompare(b.id))
  for (const provider of sorted) {
    byId[provider.id] = provider.subscription
  }
  const target = join(acpRoDir(dshHome), 'usage.json')
  const payload = `${JSON.stringify({ version: 1, updatedAt, providers: byId }, null, 2)}\n`
  return writeFileAtomic(target, payload, { readOnly: true, skipIfUnchanged: true })
}

export function agentsViewDir(rootSessionId, dshHome = getDshHomeDir()) {
  const runRoot = join(resolve(dshHome), 'run')
  const dir = join(runRoot, safePathSegment(rootSessionId), 'view', 'agents')
  if (!isWithinDir(runRoot, dir)) {
    throw new Error(`Invalid agents view directory for session: ${rootSessionId}`)
  }
  return dir
}

export function formatAgentResultMarkdown(status, replies) {
  const lines = [
    `# ${status.name}`,
    '',
    `- sessionId: ${status.sessionId}`,
    `- status: ${status.status}`,
    `- provider: ${status.provider ?? 'unknown'}`,
    `- model: ${status.model ?? 'default'}`,
    `- cwd: ${status.cwd ?? 'none'}`,
    `- pendingInteractions: ${status.pendingInteractions ?? 0}`,
    '',
  ]
  if (!Array.isArray(replies) || replies.length === 0) {
    lines.push('_No assistant replies yet._', '')
    return lines.join('\n')
  }
  for (const reply of replies) {
    const turnLabel = Number.isInteger(reply?.turn) ? `Turn ${reply.turn}` : 'Reply'
    lines.push(`## ${turnLabel}`, '', typeof reply?.text === 'string' ? reply.text : '', '')
  }
  return lines.join('\n')
}

function compactTraceEvent(event) {
  const raw = JSON.stringify(event)
  if (Buffer.byteLength(raw, 'utf8') <= MAX_TRACE_LINE_BYTES) return raw
  const update = event?.data?.params?.update
  const summary = {
    seq: event?.seq ?? null,
    at: event?.at ?? null,
    type: event?.type ?? 'unknown',
    ...(event?.data?.turnId ? { turnId: event.data.turnId } : {}),
    ...(event?.data?.method ? { method: event.data.method } : {}),
    ...(update?.sessionUpdate ? { sessionUpdate: update.sessionUpdate } : {}),
    ...(update?.toolCallId ? { toolCallId: update.toolCallId } : {}),
    ...(update?.status ? { status: update.status } : {}),
    truncated: true,
    originalBytes: Buffer.byteLength(raw, 'utf8'),
  }
  return JSON.stringify(summary)
}

export function serializeBoundedTraceJsonl(events, maxEvents = MAX_TRACE_EVENTS, maxBytes = MAX_TRACE_BYTES) {
  if (!Array.isArray(events) || events.length === 0) return ''
  const slice = events.slice(-maxEvents)
  const kept = []
  let totalBytes = 0
  for (let i = slice.length - 1; i >= 0; i -= 1) {
    const line = compactTraceEvent(slice[i])
    const lineBytes = Buffer.byteLength(line, 'utf8') + 1
    if (kept.length > 0 && totalBytes + lineBytes > maxBytes) break
    if (kept.length === 0 && lineBytes > maxBytes) {
      kept.push(line)
      break
    }
    kept.push(line)
    totalBytes += lineBytes
  }
  kept.reverse()
  return kept.length > 0 ? `${kept.join('\n')}\n` : ''
}

export async function writeAgentTreeProjection({ rootSessionId, tree, agentSnapshots, dshHome = getDshHomeDir() }) {
  if (typeof rootSessionId !== 'string' || !rootSessionId) return
  const baseDir = agentsViewDir(rootSessionId, dshHome)
  const tasks = []
  if (tree) {
    const treePath = join(baseDir, 'tree.json')
    if (isWithinDir(baseDir, treePath)) {
      tasks.push(writeFileAtomic(treePath, `${JSON.stringify(tree, null, 2)}\n`, {
        readOnly: true,
        skipIfUnchanged: true,
      }))
    }
  }
  for (const snapshot of Array.isArray(agentSnapshots) ? agentSnapshots : []) {
    if (!snapshot?.status?.name) continue
    const dirName = safePathSegment(snapshot.status.name)
    const agentDir = join(baseDir, dirName)
    if (!isWithinDir(baseDir, agentDir)) continue
    const statusPath = join(agentDir, 'status.json')
    const resultPath = join(agentDir, 'result.md')
    tasks.push(writeFileAtomic(statusPath, `${JSON.stringify(snapshot.status, null, 2)}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
    }))
    tasks.push(writeFileAtomic(resultPath, formatAgentResultMarkdown(snapshot.status, snapshot.replies), {
      readOnly: true,
      skipIfUnchanged: true,
    }))
    if (typeof snapshot.traceText === 'string') {
      const tracePath = join(agentDir, 'trace.jsonl')
      tasks.push(writeFileAtomic(tracePath, snapshot.traceText, {
        readOnly: true,
        skipIfUnchanged: true,
      }))
    }
  }
  await Promise.allSettled(tasks)
}
