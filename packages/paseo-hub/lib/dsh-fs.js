import { execFile } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, realpath, rename, rm, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export const BUS_KEY = Symbol.for('dsh-plugins.dsh-fs.bus.v1')
export const BUS_VERSION = 1
export const DSH_FS_EVENTS_PATH = '/dsh-fs/events'
export const DSH_FS_ERROR_PREFIX = 'DSH_FS_ERROR '
export const DSH_FS_COMMIT_PREFIX = 'DSH_FS_COMMIT '

const MAX_REPO_CACHE = 256
const MAX_ECHO_ENTRIES = 512
const MOUNTS_DEBOUNCE_MS = 80
const HEARTBEAT_MS = 25_000
const WRITE_TOOL_NAMES = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor', 'write_file', 'edit_file'])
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

export async function assertRealpathWithin(root, candidate) {
  if (hasNulByte(root) || hasNulByte(candidate)) {
    throw new Error('Path contains invalid NUL byte')
  }
  const canonicalRoot = await canonicalizeNearest(root)
  const resolvedTarget = await canonicalizeNearest(isAbsolute(candidate) ? candidate : resolve(canonicalRoot, candidate))
  if (!isWithinDir(canonicalRoot, resolvedTarget)) {
    throw new Error(`Path escapes boundary: ${candidate}`)
  }
  return resolvedTarget
}

export function sha256(text) {
  return createHash('sha256').update(typeof text === 'string' ? text : String(text ?? '')).digest('hex')
}

export function createEchoSuppressor(ttlMs = 5000) {
  const map = new Map()
  const prune = now => {
    for (const [key, entry] of map) {
      if (entry.expiresAt <= now) map.delete(key)
    }
    while (map.size > MAX_ECHO_ENTRIES) {
      const oldest = map.keys().next().value
      if (oldest === undefined) break
      map.delete(oldest)
    }
  }
  return {
    record(path, text) {
      if (typeof path !== 'string' || !path) return
      const now = Date.now()
      if (map.size >= MAX_ECHO_ENTRIES) prune(now)
      map.set(resolve(path), { hash: sha256(text), expiresAt: now + ttlMs })
    },
    isEcho(path, text) {
      if (typeof path !== 'string' || !path) return false
      const key = resolve(path)
      const entry = map.get(key)
      if (!entry) return false
      if (entry.expiresAt <= Date.now()) {
        map.delete(key)
        return false
      }
      return entry.hash === sha256(text)
    },
    clear() {
      map.clear()
    },
  }
}

export async function writeFileAtomic(targetPath, content, options = {}) {
  const { readOnly = false, echoSuppressor, skipIfUnchanged = false } = options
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
    if (echoSuppressor) {
      echoSuppressor.record(abs, text)
      try {
        echoSuppressor.record(await canonicalizeNearest(abs), text)
      } catch {}
    }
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
  const projectSharedRoot = resolvedProject ? join(resolvedProject, '.dsh', 'shared') : null
  return {
    dshHome,
    globalRwRoot,
    globalRoRoot,
    runRoot,
    runScratchRoot,
    runViewRoot,
    projectRoot: resolvedProject || null,
    projectSharedRoot,
  }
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

export function formatValidationError(envelope) {
  const payload = { ok: false, ...envelope }
  const code = typeof payload.code === 'string' ? payload.code : 'validation_error'
  const detail = payload.hint || (payload.field ? `Invalid field "${payload.field}"` : payload.path || 'Write rejected')
  return `DSH-FS validation failed (${code}): ${detail}\n${DSH_FS_ERROR_PREFIX}${JSON.stringify(payload)}`
}

export function formatCommitReceipt(receipt) {
  return `${DSH_FS_COMMIT_PREFIX}${JSON.stringify(receipt)}`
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

async function resolveMountGrantDir(entry) {
  const root = entry?.root
  if (typeof root !== 'string' || !root) return null
  try {
    const info = await stat(root)
    if (info.isFile()) return dirname(root)
    if (info.isDirectory()) return root
  } catch {}
  return /\.(?:yaml|yml|json|jsonl|md|txt)$/i.test(basename(root)) ? dirname(root) : root
}

async function ensureWritableCanonicalDir(dir) {
  try {
    await mkdir(dir, { recursive: true })
    const canonical = await realpath(dir)
    const info = await stat(canonical)
    return info.isDirectory() ? canonical : null
  } catch {
    return null
  }
}

function extractWritePaths(toolName, args) {
  if (!args || typeof args !== 'object') return []
  const out = []
  for (const key of ['path', 'file_path', 'filePath']) {
    if (typeof args[key] === 'string' && args[key].trim()) out.push(args[key].trim())
  }
  if (toolName === 'apply_patch') {
    for (const key of ['patch', 'input', 'diff', 'patchText']) {
      if (typeof args[key] !== 'string' || !args[key]) continue
      const re = /^\*\*\*\s+(?:Add File|Update File|Delete File|Move to):\s*(.+)$/gm
      let match
      while ((match = re.exec(args[key])) !== null) {
        const candidate = match[1].trim()
        if (candidate) out.push(candidate)
      }
    }
  }
  return out
}

export function attachDshFsHostRuntime(ctx) {
  const bus = getDshFsBus()
  const runtime = bus.hostRuntime
  const registrations = (runtime.registrations ??= new Set())
  const ownerFieldByRole = {
    sandbox: 'sandboxOwner',
    archive: 'archiveOwner',
    skills: 'skillsOwner',
    guard: 'guardOwner',
    sse: 'sseOwner',
    service: 'serviceOwner',
  }
  const roleNames = ['sandbox', 'archive', 'skills', 'guard', 'sse', 'service']
  const reg = {
    token: Symbol('dsh-fs-owner'),
    ctx,
    disposed: false,
    failedRoles: new Set(),
    roleCleanups: new Map(),
  }

  const normalizeIds = request => (
    Array.isArray(request?.sessionIds)
      ? request.sessionIds
      : (typeof request?.sessionId === 'string' ? [request.sessionId] : [])
  )

  const isEligible = (role, candidate) => {
    if (!candidate || candidate.disposed || candidate.failedRoles.has(role)) return false
    if (role === 'archive') return typeof candidate.ctx?.on === 'function'
    if (role === 'service') return typeof candidate.ctx?.provide === 'function'
    return typeof candidate.ctx?.inject === 'function'
  }

  const releaseRole = (role, targetReg, { markFailed = false, reelect = true, disposeCleanup = true } = {}) => {
    const ownerField = ownerFieldByRole[role]
    if (markFailed) targetReg.failedRoles.add(role)
    const cleanup = targetReg.roleCleanups.get(role)
    if (cleanup) {
      targetReg.roleCleanups.delete(role)
      if (disposeCleanup) {
        try { cleanup() } catch {}
      }
    }
    if (runtime[ownerField] === targetReg.token) {
      runtime[ownerField] = null
      if (reelect) electRole(role, targetReg)
    }
  }

  const bindSandboxRole = targetReg => {
    const ownerField = ownerFieldByRole.sandbox
    const targetCtx = targetReg.ctx
    const token = targetReg.token
    runtime[ownerField] = token
    const fork = targetCtx.inject(['sandboxPolicy'], scope => {
      if (targetReg.disposed) return
      if (runtime[ownerField] && runtime[ownerField] !== token) return
      if (!scope?.sandboxPolicy || typeof scope.sandboxPolicy.registerWritableRoot !== 'function') {
        releaseRole('sandbox', targetReg, { markFailed: true, disposeCleanup: false })
        return
      }
      runtime[ownerField] = token
      const grantsBySession = new WeakMap()
      const reconcileStateBySession = new WeakMap()
      const liveSessions = new Set()
      const activeDisposers = new Set()
      let disposed = false

      const releaseSession = session => {
        liveSessions.delete(session)
        const state = reconcileStateBySession.get(session)
        if (state) {
          state.epoch += 1
          state.dirty = false
          state.running = null
        }
        const map = grantsBySession.get(session)
        if (!map) return
        grantsBySession.delete(session)
        for (const dispose of map.values()) {
          activeDisposers.delete(dispose)
          try { dispose() } catch {}
        }
      }

      const reconcileSession = session => {
        if (disposed || !session || typeof scope.sandboxPolicy?.registerWritableRoot !== 'function') return Promise.resolve()
        liveSessions.add(session)
        let state = reconcileStateBySession.get(session)
        if (!state) {
          state = { running: null, dirty: false, epoch: 0 }
          reconcileStateBySession.set(session, state)
        }
        state.epoch += 1
        state.dirty = true
        if (state.running) return state.running
        let finished = false
        const promise = (async () => {
          try {
            while (state.dirty) {
              if (disposed || !liveSessions.has(session)) return
              const runEpoch = state.epoch
              state.dirty = false
              const desired = new Set()
              const mountsSnapshot = [...bus.mounts.values()]
              for (const entry of mountsSnapshot) {
                if (entry.mode === 'rw' && entry.scope === 'global-rw' && entry.root) {
                  const grantDir = await resolveMountGrantDir(entry)
                  if (disposed || !liveSessions.has(session)) return
                  if (state.epoch !== runEpoch) break
                  if (grantDir) desired.add(grantDir)
                }
              }
              if (disposed || !liveSessions.has(session)) return
              if (state.epoch !== runEpoch) continue
              if (typeof session.id === 'string' && session.id) {
                desired.add(join(getDshHomeDir(), 'run', safePathSegment(session.id), 'scratch'))
              }
              const wd = scope.get?.('workingDirectory')
              const cwd = typeof wd?.get === 'function' ? wd.get(session) : session.header?.cwd
              if (typeof cwd === 'string' && isAbsolute(cwd)) {
                const mainRoot = await resolveMainRepoRoot(cwd)
                if (disposed || !liveSessions.has(session)) return
                if (state.epoch !== runEpoch) continue
                if (mainRoot && mainRoot !== resolve(cwd)) {
                  desired.add(join(mainRoot, '.dsh', 'shared'))
                }
              }
              const canonicalDesired = new Set()
              for (const dir of desired) {
                const canonical = await ensureWritableCanonicalDir(dir)
                if (disposed || !liveSessions.has(session)) return
                if (state.epoch !== runEpoch) break
                if (canonical) canonicalDesired.add(canonical)
              }
              if (disposed || !liveSessions.has(session)) return
              if (state.epoch !== runEpoch) continue
              let map = grantsBySession.get(session)
              if (!map) {
                map = new Map()
                grantsBySession.set(session, map)
              }
              for (const [dir, dispose] of map) {
                if (!canonicalDesired.has(dir)) {
                  map.delete(dir)
                  activeDisposers.delete(dispose)
                  try { dispose() } catch {}
                }
              }
              for (const dir of canonicalDesired) {
                if (map.has(dir)) continue
                try {
                  const dispose = scope.sandboxPolicy.registerWritableRoot(session, dir)
                  if (typeof dispose === 'function') {
                    map.set(dir, dispose)
                    activeDisposers.add(dispose)
                  }
                } catch {}
              }
            }
          } finally {
            finished = true
            if (state.running === promise) state.running = null
          }
        })()
        if (!finished) state.running = promise
        return promise
      }

      scope.on('session/created', session => { void reconcileSession(session) })
      scope.on('agent/created', ({ agent }) => { void reconcileSession(agent?.session) })
      scope.on('agent/pre-step', async ({ agent }, next) => {
        await reconcileSession(agent?.session)
        return next()
      })
      scope.on('session/disposed', session => { releaseSession(session) })
      const unsubMounts = bus.subscribeMounts(() => {
        for (const session of liveSessions) void reconcileSession(session)
      })
      scope.effect(() => () => {
        disposed = true
        unsubMounts()
        for (const dispose of activeDisposers) {
          try { dispose() } catch {}
        }
        activeDisposers.clear()
        liveSessions.clear()
        if (runtime[ownerField] === token) {
          runtime[ownerField] = null
          electRole('sandbox', targetReg)
        }
      }, 'dsh-fs: sandbox writable roots')
    })
    if (runtime[ownerField] === token) {
      targetReg.roleCleanups.set('sandbox', () => {
        try { fork?.dispose?.() } catch {}
      })
    } else {
      try { fork?.dispose?.() } catch {}
    }
  }

  const bindArchiveRole = targetReg => {
    const ownerField = ownerFieldByRole.archive
    const targetCtx = targetReg.ctx
    const token = targetReg.token
    runtime[ownerField] = token
    const cleanupRunDirs = async request => {
      const ids = normalizeIds(request)
      const baseRun = join(getDshHomeDir(), 'run')
      for (const id of ids) {
        if (typeof id !== 'string' || !id) continue
        const target = join(baseRun, safePathSegment(id))
        if (isWithinDir(baseRun, target) && target !== baseRun) {
          await rm(target, { recursive: true, force: true }).catch(() => {})
        }
      }
    }
    const offArchived = targetCtx.on('workspace/session-archived', cleanupRunDirs)
    const offDeleted = targetCtx.on('workspace/session-deleted', cleanupRunDirs)
    targetReg.roleCleanups.set('archive', () => {
      if (typeof offArchived === 'function') {
        try { offArchived() } catch {}
      }
      if (typeof offDeleted === 'function') {
        try { offDeleted() } catch {}
      }
    })
  }

  const bindSkillsRole = targetReg => {
    const ownerField = ownerFieldByRole.skills
    const targetCtx = targetReg.ctx
    const token = targetReg.token
    runtime[ownerField] = token
    const fork = targetCtx.inject(['skills'], scope => {
      if (targetReg.disposed) return
      if (runtime[ownerField] && runtime[ownerField] !== token) return
      if (!scope?.skills || typeof scope.skills.list !== 'function') {
        releaseRole('skills', targetReg, { markFailed: true, disposeCleanup: false })
        return
      }
      runtime[ownerField] = token
      let lastDigest = new WeakMap()
      const syncStateBySession = new WeakMap()
      const liveSessions = new Set()
      let disposed = false

      const releaseSession = session => {
        if (!session) return
        liveSessions.delete(session)
        lastDigest.delete(session)
        const state = syncStateBySession.get(session)
        if (state) {
          state.epoch += 1
          state.dirty = false
          state.agent = null
          state.signal = undefined
          state.running = null
        }
      }

      const releaseSessionsByIds = request => {
        const idSet = new Set(normalizeIds(request))
        if (idSet.size === 0) return
        for (const session of liveSessions) {
          if (idSet.has(session?.id)) releaseSession(session)
        }
      }

      const syncSessionSkills = (agent, signal) => {
        const session = agent?.session
        if (disposed || !session?.id || typeof scope.skills?.list !== 'function') return Promise.resolve()
        liveSessions.add(session)
        let state = syncStateBySession.get(session)
        if (!state) {
          state = { running: null, dirty: false, epoch: 0, agent: null, signal: undefined }
          syncStateBySession.set(session, state)
        }
        state.agent = agent
        state.signal = signal
        state.epoch += 1
        state.dirty = true
        if (state.running) return state.running
        let finished = false
        const promise = (async () => {
          try {
            while (state.dirty) {
              if (disposed || !liveSessions.has(session)) return
              const runEpoch = state.epoch
              const currentAgent = state.agent
              const currentSignal = state.signal
              state.dirty = false
              if (!currentAgent || currentSignal?.aborted) continue
              const wd = scope.get?.('workingDirectory')
              const cwd = typeof wd?.get === 'function' ? wd.get(session) : (session.header?.cwd ?? wd?.defaultDirectory)
              let items
              try {
                items = await scope.skills.list({ scope: currentAgent, cwd, signal: currentSignal })
              } catch {
                continue
              }
              if (disposed || !liveSessions.has(session)) return
              if (state.epoch !== runEpoch) continue
              if (!Array.isArray(items)) continue
              const viewDir = join(getDshHomeDir(), 'run', safePathSegment(session.id), 'view', 'skills')
              const runtimeDir = join(viewDir, 'runtime')
              const manifest = items.map(item => ({
                name: item.name,
                description: item.description,
                ...(item.whenToUse ? { whenToUse: item.whenToUse } : {}),
                source: item.source,
                provider: item.provider,
                invocation: item.invocation,
                path: item.path || join(runtimeDir, `${safePathSegment(item.name)}.md`),
                ...(item.resourceBase ? { resourceBase: item.resourceBase } : {}),
                isRuntime: !item.path,
              }))
              const payload = `${JSON.stringify({ version: 1, skills: manifest }, null, 2)}\n`
              const digest = sha256(payload)
              if (lastDigest.get(session) === digest) continue
              const runtimeItems = items.filter(item => !item.path)
              const fetchedRuntime = await Promise.all(runtimeItems.map(async item => {
                const full = await scope.skills.get(item.name, { scope: currentAgent, cwd, signal: currentSignal }).catch(() => undefined)
                if (!full || typeof full.content !== 'string') return null
                const front = [
                  '---',
                  `name: ${JSON.stringify(full.name)}`,
                  `description: ${JSON.stringify(full.description ?? '')}`,
                  ...(full.whenToUse ? [`whenToUse: ${JSON.stringify(full.whenToUse)}`] : []),
                  `source: ${JSON.stringify(full.source ?? 'runtime')}`,
                  `provider: ${JSON.stringify(full.provider ?? '')}`,
                  '---',
                  '',
                  full.content,
                ].join('\n')
                return { file: join(runtimeDir, `${safePathSegment(full.name)}.md`), content: front }
              }))
              if (disposed || !liveSessions.has(session)) return
              if (state.epoch !== runEpoch) continue
              let wroteOk = true
              try {
                await writeFileAtomic(join(viewDir, 'index.json'), payload, { readOnly: true, skipIfUnchanged: true })
              } catch {
                wroteOk = false
              }
              for (const entry of fetchedRuntime) {
                if (!entry) continue
                if (disposed || !liveSessions.has(session)) return
                if (state.epoch !== runEpoch) break
                try {
                  await writeFileAtomic(entry.file, entry.content, {
                    readOnly: true,
                    skipIfUnchanged: true,
                  })
                } catch {
                  wroteOk = false
                }
              }
              if (disposed || !liveSessions.has(session)) return
              if (state.epoch !== runEpoch) continue
              if (wroteOk) lastDigest.set(session, digest)
            }
          } finally {
            finished = true
            if (state.running === promise) state.running = null
          }
        })()
        if (!finished) state.running = promise
        return promise
      }

      scope.on('agent/created', ({ agent, signal }) => { void syncSessionSkills(agent, signal) })
      scope.on('agent/pre-step', async ({ agent, signal }, next) => {
        void syncSessionSkills(agent, signal)
        return next()
      })
      scope.on('session/disposed', session => { releaseSession(session) })
      scope.on('workspace/session-archived', releaseSessionsByIds)
      scope.on('workspace/session-deleted', releaseSessionsByIds)
      scope.on('skills/change', () => {
        lastDigest = new WeakMap()
        bus.emitChange({ mount: 'skills', rev: Date.now() })
      })
      scope.effect(() => () => {
        disposed = true
        for (const session of liveSessions) releaseSession(session)
        liveSessions.clear()
        if (runtime[ownerField] === token) {
          runtime[ownerField] = null
          electRole('skills', targetReg)
        }
      }, 'dsh-fs: skills read-only view')
    })
    if (runtime[ownerField] === token) {
      targetReg.roleCleanups.set('skills', () => {
        try { fork?.dispose?.() } catch {}
      })
    } else {
      try { fork?.dispose?.() } catch {}
    }
  }

  const bindGuardRole = targetReg => {
    const ownerField = ownerFieldByRole.guard
    const targetCtx = targetReg.ctx
    const token = targetReg.token
    runtime[ownerField] = token
    const fork = targetCtx.inject(['tools'], scope => {
      if (targetReg.disposed) return
      if (runtime[ownerField] && runtime[ownerField] !== token) return
      if (!scope?.tools) {
        releaseRole('guard', targetReg, { markFailed: true, disposeCleanup: false })
        return
      }
      runtime[ownerField] = token
      scope.on('tools/pre-execute', async (exec, next) => {
        if (!exec || exec.host || !WRITE_TOOL_NAMES.has(exec.name)) return next()
        const rawPaths = extractWritePaths(exec.name, exec.arguments)
        if (rawPaths.length === 0) return next()
        const wd = scope.get?.('workingDirectory')
        const cwd = exec.agent?.session && typeof wd?.get === 'function'
          ? wd.get(exec.agent.session)
          : (wd?.defaultDirectory ?? process.cwd())
        const rawDshHome = getDshHomeDir()
        const canonicalDshHome = await canonicalizeNearest(rawDshHome).catch(() => rawDshHome)
        for (const rawPath of rawPaths) {
          const expanded = expandTildePath(rawPath)
          let resolved
          try {
            resolved = await canonicalizeNearest(isAbsolute(expanded) ? expanded : resolve(cwd, expanded))
          } catch {
            continue
          }
          if (isProtectedReadOnlyPath(expanded, rawDshHome) || isProtectedReadOnlyPath(resolved, rawDshHome) || isProtectedReadOnlyPath(resolved, canonicalDshHome)) {
            return {
              kind: 'deny',
              reason: formatValidationError({
                code: 'read_only_path',
                path: resolved,
                hint: 'This path is a host-authoritative read-only projection or schema file and cannot be modified by an agent.',
              }),
            }
          }
          const handler = bus.resolveHandler(resolved) ?? bus.resolveHandler(expanded)
          if (handler && handler.mode === 'ro') {
            return {
              kind: 'deny',
              reason: formatValidationError({
                code: 'read_only_path',
                path: resolved,
                hint: `Mount "${handler.id}" is read-only.`,
              }),
            }
          }
          const matchedSubpath = handler && typeof bus.resolveSubpathForPath === 'function'
            ? bus.resolveSubpathForPath(resolved, expanded)?.subpath
            : undefined
          if (matchedSubpath) {
            const roResult = matchedSubpath.mode === 'ro'
              ? (matchedSubpath.hint || `Subpath "${matchedSubpath.prefix}" under mount "${handler.id}" is read-only.`)
              : (typeof matchedSubpath.isReadOnly === 'function' ? matchedSubpath.isReadOnly(matchedSubpath.relativePath, resolved) : null)
            if (roResult) {
              return {
                kind: 'deny',
                reason: formatValidationError({
                  code: 'read_only_path',
                  path: resolved,
                  hint: typeof roResult === 'string'
                    ? roResult
                    : (typeof roResult?.hint === 'string' && roResult.hint) || matchedSubpath.hint || `Subpath "${matchedSubpath.prefix}" under mount "${handler.id}" is read-only.`,
                }),
              }
            }
          }
        }
        return next()
      })
      scope.effect(() => () => {
        if (runtime[ownerField] === token) {
          runtime[ownerField] = null
          electRole('guard', targetReg)
        }
      }, 'dsh-fs: read-only write guard')
    })
    if (runtime[ownerField] === token) {
      targetReg.roleCleanups.set('guard', () => {
        try { fork?.dispose?.() } catch {}
      })
    } else {
      try { fork?.dispose?.() } catch {}
    }
  }

  const bindSseRole = targetReg => {
    const ownerField = ownerFieldByRole.sse
    const targetCtx = targetReg.ctx
    const token = targetReg.token
    runtime[ownerField] = token
    const fork = targetCtx.inject(['webServer'], scope => {
      if (targetReg.disposed) return
      if (runtime[ownerField] && runtime[ownerField] !== token) return
      if (!scope?.webServer || typeof scope.webServer.register !== 'function') {
        releaseRole('sse', targetReg, { markFailed: true, disposeCleanup: false })
        return
      }
      runtime[ownerField] = token
      const clients = new Set()
      const unsub = bus.subscribeChanges(event => {
        const frame = `data: ${JSON.stringify(event)}\n\n`
        for (const client of clients) {
          if (client.res.destroyed || client.res.writableEnded) {
            client.drop()
            continue
          }
          if (client.filter && !client.filter.has(event.mount)) continue
          try {
            if (client.res.writableLength > 512 * 1024) {
              client.res.end()
              client.drop()
            } else {
              client.res.write(frame)
            }
          } catch {
            client.drop()
          }
        }
      })
      const unregister = scope.webServer.register({
        kind: 'exact',
        path: DSH_FS_EVENTS_PATH,
        handler: (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            res.statusCode = peer === undefined ? 401 : 403
            res.end()
            return
          }
          if (req.method !== 'GET') {
            res.writeHead(405, { allow: 'GET', 'content-type': 'application/json; charset=utf-8' })
            res.end(JSON.stringify({ message: 'GET only' }))
            return
          }
          const url = new URL(req.url ?? '/', 'http://local')
          const mountsParam = url.searchParams.get('mounts')
          const filter = mountsParam
            ? new Set(mountsParam.split(',').map(s => s.trim()).filter(Boolean))
            : null
          res.writeHead(200, {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-store',
            connection: 'keep-alive',
            'x-accel-buffering': 'no',
          })
          try {
            res.write('retry: 3000\n: connected\n\n')
          } catch {
            return
          }
          let heartbeat = null
          const client = { res, filter, drop: () => {} }
          const drop = () => {
            if (heartbeat) {
              clearInterval(heartbeat)
              heartbeat = null
            }
            clients.delete(client)
          }
          client.drop = drop
          clients.add(client)
          heartbeat = setInterval(() => {
            if (res.destroyed || res.writableEnded) {
              drop()
              return
            }
            try {
              res.write(': ping\n\n')
            } catch {
              drop()
            }
          }, HEARTBEAT_MS)
          heartbeat.unref?.()
          res.once('close', drop)
        },
      })
      scope.effect(() => () => {
        unsub()
        unregister?.()
        for (const client of clients) {
          client.drop()
          try { client.res.end() } catch {}
        }
        clients.clear()
        if (runtime[ownerField] === token) {
          runtime[ownerField] = null
          electRole('sse', targetReg)
        }
      }, `dsh-fs: GET ${DSH_FS_EVENTS_PATH}`)
    })
    if (runtime[ownerField] === token) {
      targetReg.roleCleanups.set('sse', () => {
        try { fork?.dispose?.() } catch {}
      })
    } else {
      try { fork?.dispose?.() } catch {}
    }
  }

  const bindServiceRole = targetReg => {
    const ownerField = ownerFieldByRole.service
    const targetCtx = targetReg.ctx
    const token = targetReg.token
    runtime[ownerField] = token
    let withdraw = null
    try {
      withdraw = targetCtx.provide('dshFs', bus)
    } catch {
      releaseRole('service', targetReg, { markFailed: true, disposeCleanup: false })
      return
    }
    if (runtime[ownerField] === token) {
      targetReg.roleCleanups.set('service', () => {
        try { withdraw?.() } catch {}
      })
    } else {
      try { withdraw?.() } catch {}
    }
  }

  const bindByRole = {
    sandbox: bindSandboxRole,
    archive: bindArchiveRole,
    skills: bindSkillsRole,
    guard: bindGuardRole,
    sse: bindSseRole,
    service: bindServiceRole,
  }

  function electRole(role, excludeReg = null) {
    const ownerField = ownerFieldByRole[role]
    if (runtime[ownerField]) return
    for (const candidate of registrations) {
      if (candidate === excludeReg || !isEligible(role, candidate)) continue
      bindByRole[role](candidate)
      if (runtime[ownerField]) return
    }
  }

  const releaseAll = () => {
    if (reg.disposed) return
    reg.disposed = true
    registrations.delete(reg)
    for (const role of roleNames) {
      releaseRole(role, reg, { reelect: true })
    }
  }

  registrations.add(reg)
  ctx?.effect?.(() => releaseAll, 'dsh-fs: host runtime owner')
  for (const role of roleNames) {
    electRole(role)
  }

  return bus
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
