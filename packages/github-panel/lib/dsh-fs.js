import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export const BUS_KEY = Symbol.for('dsh-plugins.dsh-fs.bus.v1')
export const BUS_VERSION = 1

const MOUNTS_DEBOUNCE_MS = 80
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
