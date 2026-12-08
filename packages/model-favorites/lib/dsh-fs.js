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
const WRITE_TOOL_NAMES = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor'])
const PROTECTED_BASENAMES = new Set([
  '_SCHEMA.md',
  '.migrated.json',
  '_created.jsonl',
  'assets.json',
  'annotations.jsonl',
  'decision.json',
])

const mainRepoCache = new Map()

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

export async function resolveMainRepoRoot(cwd) {
  if (typeof cwd !== 'string' || !cwd || !isAbsolute(cwd)) return cwd ?? ''
  const key = resolve(cwd)
  if (mainRepoCache.has(key)) return mainRepoCache.get(key)
  let root = key
  try {
    const { stdout } = await execFileAsync('git', ['rev-parse', '--git-common-dir'], {
      cwd: key,
      timeout: 2000,
    })
    const common = stdout.trim()
    if (common) {
      const resolvedCommon = isAbsolute(common) ? resolve(common) : resolve(key, common)
      if (basename(resolvedCommon) === '.git') {
        root = dirname(resolvedCommon)
      } else {
        try {
          const { stdout: topOut } = await execFileAsync('git', ['rev-parse', '--show-toplevel'], {
            cwd: key,
            timeout: 2000,
          })
          const top = topOut.trim()
          root = top ? resolve(key, top) : dirname(resolvedCommon)
        } catch {
          root = dirname(resolvedCommon)
        }
      }
    }
  } catch {
    const marker = `${sep}.agents${sep}worktrees${sep}`
    const idx = key.indexOf(marker)
    if (idx > 0) root = key.slice(0, idx)
  }
  if (mainRepoCache.size >= MAX_REPO_CACHE) {
    const first = mainRepoCache.keys().next().value
    if (first !== undefined) mainRepoCache.delete(first)
  }
  mainRepoCache.set(key, root)
  return root
}

export function isProtectedReadOnlyPath(candidate, dshHome = getDshHomeDir()) {
  if (hasNulByte(candidate)) return false
  const abs = resolve(candidate)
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
  const changeListeners = new Set()
  const mountListeners = new Set()
  let writeTimer = null
  let writeChain = Promise.resolve()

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
      if (typeof entry.root !== 'string' || !entry.root) continue
      if (isWithinDir(entry.root, canonicalPath) && entry.root.length > bestLen) {
        best = entry
        bestLen = entry.root.length
      }
    }
    return best
  }

  return {
    version: BUS_VERSION,
    mounts,
    hostRuntime: {
      sandboxOwner: null,
      guardOwner: null,
      sseOwner: null,
      archiveOwner: null,
    },
    registerMount(descriptor) {
      if (!descriptor || typeof descriptor.id !== 'string' || !descriptor.id) {
        throw new Error('DSH-FS mount requires a non-empty id')
      }
      const normalized = {
        ...descriptor,
        root: typeof descriptor.root === 'string' ? resolve(descriptor.root) : '',
        mode: descriptor.mode === 'rw' ? 'rw' : 'ro',
      }
      mounts.set(normalized.id, normalized)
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
      const target = input?.canonicalPath || input?.path
      if (typeof target !== 'string' || !target) return { ok: true }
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
      if (isProtectedReadOnlyPath(target)) {
        return {
          ok: false,
          error: {
            code: 'read_only_path',
            path: target,
            hint: 'This path is a host-authoritative read-only projection or schema file and cannot be modified by an agent.',
          },
        }
      }
      const handler = resolveHandler(target)
      if (!handler) return { ok: true }
      if (handler.mode === 'ro') {
        return {
          ok: false,
          error: {
            code: 'read_only_path',
            path: target,
            hint: `Mount "${handler.id}" is read-only.`,
          },
        }
      }
      if (typeof handler.validateWrite === 'function') {
        return await handler.validateWrite(input)
      }
      return { ok: true }
    },
    async commitWrite(input) {
      const target = input?.canonicalPath || input?.path
      const handler = resolveHandler(target)
      if (!handler || typeof handler.commitWrite !== 'function') return undefined
      return await handler.commitWrite(input)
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

export function attachWritableDirGrant(ctx, getDir) {
  if (typeof ctx?.inject !== 'function') return
  ctx.inject(['sandboxPolicy'], scope => {
    if (typeof scope?.on !== 'function' || typeof scope?.effect !== 'function') return
    const grantsBySession = new WeakMap()
    const liveSessions = new Set()
    const activeDisposers = new Set()
    let disposed = false

    const releaseSession = session => {
      liveSessions.delete(session)
      const map = grantsBySession.get(session)
      if (!map) return
      grantsBySession.delete(session)
      for (const dispose of map.values()) {
        activeDisposers.delete(dispose)
        try { dispose() } catch {}
      }
    }

    const reconcileSession = async session => {
      if (disposed || !session || typeof scope.sandboxPolicy?.registerWritableRoot !== 'function') return
      const targetDir = typeof getDir === 'function' ? getDir() : getDir
      if (typeof targetDir !== 'string' || !targetDir) return
      liveSessions.add(session)
      const canonical = await ensureWritableCanonicalDir(targetDir)
      if (!canonical || disposed || !liveSessions.has(session)) return
      let map = grantsBySession.get(session)
      if (!map) {
        map = new Map()
        grantsBySession.set(session, map)
      }
      if (map.has(canonical)) return
      try {
        const dispose = scope.sandboxPolicy.registerWritableRoot(session, canonical)
        if (typeof dispose === 'function') {
          map.set(canonical, dispose)
          activeDisposers.add(dispose)
        }
      } catch {}
    }

    scope.on('session/created', session => { void reconcileSession(session) })
    scope.on('agent/created', ({ agent }) => { void reconcileSession(agent?.session) })
    scope.on('agent/pre-step', async ({ agent }, next) => {
      await reconcileSession(agent?.session)
      return next()
    })
    scope.on('session/disposed', session => { releaseSession(session) })
    scope.effect(() => () => {
      disposed = true
      for (const dispose of activeDisposers) {
        try { dispose() } catch {}
      }
      activeDisposers.clear()
      liveSessions.clear()
    }, 'dsh-fs: prefs writable root')
  })
}

export function attachDshFsHostRuntime(ctx) {
  const bus = getDshFsBus()
  const ownerToken = Symbol('dsh-fs-owner')

  if (!bus.hostRuntime.sandboxOwner && typeof ctx?.inject === 'function') {
    bus.hostRuntime.sandboxOwner = ownerToken
    ctx.inject(['sandboxPolicy'], scope => {
      if (typeof scope?.on !== 'function' || typeof scope?.effect !== 'function') return
      const grantsBySession = new WeakMap()
      const liveSessions = new Set()
      const activeDisposers = new Set()
      let disposed = false

      const releaseSession = session => {
        liveSessions.delete(session)
        const map = grantsBySession.get(session)
        if (!map) return
        grantsBySession.delete(session)
        for (const dispose of map.values()) {
          activeDisposers.delete(dispose)
          try { dispose() } catch {}
        }
      }

      const reconcileSession = async session => {
        if (disposed || !session || typeof scope.sandboxPolicy?.registerWritableRoot !== 'function') return
        liveSessions.add(session)
        const desired = new Set()
        for (const entry of bus.mounts.values()) {
          if (entry.mode === 'rw' && entry.scope === 'global-rw' && entry.root) {
            const grantDir = await resolveMountGrantDir(entry)
            if (grantDir) desired.add(grantDir)
          }
        }
        if (typeof session.id === 'string' && session.id) {
          desired.add(join(getDshHomeDir(), 'run', safePathSegment(session.id), 'scratch'))
        }
        const wd = scope.get?.('workingDirectory')
        const cwd = typeof wd?.get === 'function' ? wd.get(session) : session.header?.cwd
        if (typeof cwd === 'string' && isAbsolute(cwd)) {
          const mainRoot = await resolveMainRepoRoot(cwd)
          if (mainRoot && mainRoot !== resolve(cwd)) {
            desired.add(join(mainRoot, '.dsh', 'shared'))
          }
        }
        if (disposed || !liveSessions.has(session)) return
        const canonicalDesired = new Set()
        for (const dir of desired) {
          const canonical = await ensureWritableCanonicalDir(dir)
          if (canonical) canonicalDesired.add(canonical)
        }
        if (disposed || !liveSessions.has(session)) return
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
        if (bus.hostRuntime.sandboxOwner === ownerToken) bus.hostRuntime.sandboxOwner = null
      }, 'dsh-fs: sandbox writable roots')
    })
  }

  if (!bus.hostRuntime.archiveOwner && typeof ctx?.on === 'function' && typeof ctx?.effect === 'function') {
    bus.hostRuntime.archiveOwner = ownerToken
    ctx.on('workspace/session-archived', async request => {
      const ids = Array.isArray(request?.sessionIds)
        ? request.sessionIds
        : (typeof request?.sessionId === 'string' ? [request.sessionId] : [])
      const baseRun = join(getDshHomeDir(), 'run')
      for (const id of ids) {
        if (typeof id !== 'string' || !id) continue
        const target = join(baseRun, safePathSegment(id))
        if (isWithinDir(baseRun, target) && target !== baseRun) {
          await rm(target, { recursive: true, force: true }).catch(() => {})
        }
      }
    })
    ctx.effect(() => () => {
      if (bus.hostRuntime.archiveOwner === ownerToken) bus.hostRuntime.archiveOwner = null
    }, 'dsh-fs: archive cleanup')
  }

  if (!bus.hostRuntime.guardOwner && typeof ctx?.inject === 'function') {
    bus.hostRuntime.guardOwner = ownerToken
    ctx.inject(['tools'], scope => {
      if (typeof scope?.on !== 'function' || typeof scope?.effect !== 'function') {
        if (bus.hostRuntime.guardOwner === ownerToken) bus.hostRuntime.guardOwner = null
        return
      }
      scope.on('tools/pre-execute', async (exec, next) => {
        if (!exec || !WRITE_TOOL_NAMES.has(exec.name)) return next()
        const args = exec.arguments
        if (!args || typeof args !== 'object') return next()
        const rawPath = typeof args.path === 'string'
          ? args.path
          : (typeof args.file_path === 'string' ? args.file_path : (typeof args.filePath === 'string' ? args.filePath : ''))
        if (!rawPath) return next()
        const wd = scope.get?.('workingDirectory')
        const cwd = exec.agent?.session && typeof wd?.get === 'function'
          ? wd.get(exec.agent.session)
          : (wd?.defaultDirectory ?? process.cwd())
        let resolved
        try {
          resolved = await canonicalizeNearest(isAbsolute(rawPath) ? rawPath : resolve(cwd, rawPath))
        } catch {
          return next()
        }
        if (isProtectedReadOnlyPath(resolved)) {
          return {
            kind: 'deny',
            reason: formatValidationError({
              code: 'read_only_path',
              path: resolved,
              hint: 'This path is a host-authoritative read-only projection or schema file and cannot be modified by an agent.',
            }),
          }
        }
        return next()
      })
      scope.effect(() => () => {
        if (bus.hostRuntime.guardOwner === ownerToken) bus.hostRuntime.guardOwner = null
      }, 'dsh-fs: read-only write guard')
    })
  }

  if (!bus.hostRuntime.sseOwner && typeof ctx?.inject === 'function') {
    bus.hostRuntime.sseOwner = ownerToken
    ctx.inject(['webServer'], scope => {
      if (typeof scope?.webServer?.register !== 'function' || typeof scope?.effect !== 'function') {
        if (bus.hostRuntime.sseOwner === ownerToken) bus.hostRuntime.sseOwner = null
        return
      }
      const clients = new Set()
      const unsub = bus.subscribeChanges(event => {
        const frame = `data: ${JSON.stringify(event)}\n\n`
        for (const client of clients) {
          if (client.res.destroyed || client.res.writableEnded) {
            clients.delete(client)
            continue
          }
          if (client.filter && !client.filter.has(event.mount)) continue
          try {
            if (client.res.writableLength > 512 * 1024) {
              client.res.end()
              clients.delete(client)
            } else {
              client.res.write(frame)
            }
          } catch {
            clients.delete(client)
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
          res.write('retry: 3000\n: connected\n\n')
          const client = { res, filter }
          clients.add(client)
          let heartbeat = null
          const drop = () => {
            if (heartbeat) clearInterval(heartbeat)
            clients.delete(client)
          }
          heartbeat = setInterval(() => {
            if (res.destroyed || res.writableEnded) {
              drop()
              return
            }
            res.write(': ping\n\n')
          }, HEARTBEAT_MS)
          heartbeat.unref?.()
          res.once('close', drop)
        },
      })
      scope.effect(() => () => {
        unsub()
        unregister?.()
        for (const client of clients) {
          try { client.res.end() } catch {}
        }
        clients.clear()
        if (bus.hostRuntime.sseOwner === ownerToken) bus.hostRuntime.sseOwner = null
      }, `dsh-fs: GET ${DSH_FS_EVENTS_PATH}`)
    })
  }

  return bus
}
