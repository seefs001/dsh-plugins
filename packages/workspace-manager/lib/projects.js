import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, posix, relative, resolve as resolvePath, sep } from 'node:path'
import {
  getDaemonRegistry,
  getMachineMetadata,
  readOptionalService,
  isRemoteMachineId,
  remoteMkdir,
  remoteReaddir,
  remoteStat,
  resolveSessionRemote,
  resolveWorkspaceRemote,
} from './daemon.js'

export const PROJECTS_PATH = '/workspace-manager/session-projects'
export const PROJECTS_TOOL_NAME = 'session_projects'
export const MAX_PROJECTS_PER_SESSION = 16
export const MAX_PROJECT_SESSIONS = 500

const MAX_LABEL_LEN = 120
const MAX_PATH_LEN = 4096
const MAX_SESSION_ID_LEN = 200
const MAX_PROBE_CACHE = 256
const PROBE_TTL_MS = 15_000
const PROBE_CONCURRENCY = 4
const INSTRUCTION_FILES = ['AGENTS.md', 'CLAUDE.md']
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const roWriteQueues = new Map()

export function workspaceMainPath(ctx, ws) {
  const envId = ws?.defaultEnvironmentId
  const wsRegForPath = readOptionalService(ctx, 'workspaceRegistry')
  if (envId && typeof wsRegForPath?.environments?.mainDirectory === 'function') {
    try {
      const dir = wsRegForPath.environments.mainDirectory(envId)
      if (typeof dir === 'string' && dir) return dir
    } catch {}
  }
  const remote = resolveWorkspaceRemote(ctx, ws)
  if (remote?.path) return remote.path
  return ''
}

export function resolveSessionWorkspace(ctx, sessionId, liveSession = null) {
  const wsReg = readOptionalService(ctx, 'workspaceRegistry')
  if (!wsReg || typeof sessionId !== 'string' || !sessionId) return null
  const findFor = sid => {
    if (typeof wsReg.resolveBySession === 'function') {
      try {
        const hit = wsReg.resolveBySession(sid)
        if (hit) return hit
      } catch {}
    }
    const items = typeof wsReg.list === 'function' ? wsReg.list() : []
    if (!Array.isArray(items)) return null
    return items.find(ws => Array.isArray(ws?.sessionIds) && ws.sessionIds.includes(sid)) ?? null
  }
  const direct = findFor(sessionId)
  if (direct) return direct
  const sessionsSvc = ctx?.get?.('sessions')
  const visited = new Set([sessionId])
  let current = liveSession ?? sessionsSvc?.get?.(sessionId) ?? null
  for (let depth = 0; depth < 8 && current; depth++) {
    const parentId = current?.header?.parentSession
    if (typeof parentId !== 'string' || !parentId || visited.has(parentId)) break
    visited.add(parentId)
    const parentWs = findFor(parentId)
    if (parentWs) return parentWs
    current = sessionsSvc?.get?.(parentId) ?? null
  }
  return null
}

export function resolveWorkspaceEnvironmentDirs(ctx, sessionId, options = {}) {
  const ws = resolveSessionWorkspace(ctx, sessionId, options.liveSession ?? null)
  const workspaceId = typeof ws?.id === 'string' ? ws.id : ''
  const workspaceTitle = typeof ws?.title === 'string' ? ws.title : ''
  const envId = typeof ws?.defaultEnvironmentId === 'string' ? ws.defaultEnvironmentId : ''
  const wsReg = readOptionalService(ctx, 'workspaceRegistry')
  if (!envId || typeof wsReg?.environments?.get !== 'function') {
    return { workspaceId, workspaceTitle, envId: '', dirs: [] }
  }
  let env = null
  try {
    env = wsReg.environments.get(envId)
  } catch {}
  const resources = Array.isArray(env?.resources) ? env.resources : []
  if (resources.length === 0) return { workspaceId, workspaceTitle, envId, dirs: [] }
  const exclude = new Set()
  const addExclude = value => {
    if (typeof value === 'string' && value) exclude.add(value)
  }
  const live = options.liveSession ?? ctx?.get?.('sessions')?.get?.(sessionId) ?? null
  if (live) {
    addExclude(live?.header?.cwd)
    try { addExclude(ctx?.get?.('workingDirectory')?.get?.(live)) } catch {}
  }
  if (Array.isArray(options.primaryPaths)) {
    for (const value of options.primaryPaths) addExclude(value)
  } else if (typeof options.primaryPath === 'string' && options.primaryPath) {
    addExclude(options.primaryPath)
  }
  if (exclude.size === 0) {
    const mainDir = resources[0]?.path
    if (typeof mainDir === 'string' && mainDir) exclude.add(mainDir)
  }
  const dirs = []
  const dirMachines = new Map()
  const seen = new Set()
  for (const resource of resources) {
    if (resource?.kind && resource.kind !== 'dir' && resource.kind !== 'daemon_dir' && resource.kind !== 'ephemeral_sandbox') continue
    const dirPath = resource?.path
    if (!isValidStoredPath(dirPath) || exclude.has(dirPath) || seen.has(dirPath)) continue
    seen.add(dirPath)
    dirs.push(dirPath)
    if (isRemoteMachineId(resource?.machineId)) dirMachines.set(dirPath, resource.machineId.trim())
  }
  const wsRemote = resolveWorkspaceRemote(ctx, ws)
  return {
    workspaceId,
    workspaceTitle,
    envId,
    dirs,
    dirMachines,
    ...(wsRemote?.machineId ? { machineId: wsRemote.machineId } : {}),
  }
}

export function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolvePath(custom) : join(homedir(), '.dsh')
}

export function safeSegment(raw, fallback = 'unknown') {
  const cleaned = String(raw ?? '').trim().replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120)
  return cleaned || fallback
}

export function isWithinDir(root, target) {
  if (typeof root !== 'string' || typeof target !== 'string' || root.includes('\0') || target.includes('\0')) return false
  const rel = relative(resolvePath(root), resolvePath(target))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

export async function writeRoAtomic(targetPath, text) {
  const abs = resolvePath(targetPath)
  const dir = dirname(abs)
  await mkdir(dir, { recursive: true })
  const digest = createHash('sha256').update(text).digest('hex')
  try {
    const prev = await readFile(abs, 'utf8')
    if (createHash('sha256').update(prev).digest('hex') === digest) return
  } catch {}
  const tmp = join(dir, `.${basename(abs)}.tmp.${process.pid}.${randomBytes(3).toString('hex')}`)
  try {
    await writeFile(tmp, text, { encoding: 'utf8', mode: 0o444 })
    if (process.platform === 'win32') await chmod(abs, 0o644).catch(() => {})
    await rename(tmp, abs)
    await chmod(abs, 0o444).catch(() => {})
  } catch (error) {
    await unlink(tmp).catch(() => {})
    throw error
  }
}

export function enqueueRoWrite(key, task) {
  const prev = roWriteQueues.get(key) ?? Promise.resolve()
  const run = prev.then(task).catch(() => {})
  roWriteQueues.set(key, run)
  run.finally(() => {
    if (roWriteQueues.get(key) === run) roWriteQueues.delete(key)
  })
  return run
}

export class ProjectsOpError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.name = 'ProjectsOpError'
    this.statusCode = statusCode
  }
}

export function isValidSessionId(value) {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= MAX_SESSION_ID_LEN
    && !FORBIDDEN_KEYS.has(value)
}

function sanitizeLabel(rawLabel, fallbackPath) {
  const cleaned = typeof rawLabel === 'string'
    ? rawLabel.replace(/[\r\n\0]+/g, ' ').trim().slice(0, MAX_LABEL_LEN)
    : ''
  if (cleaned) return cleaned
  const base = basename(fallbackPath).replace(/[\r\n\0]+/g, ' ').trim().slice(0, MAX_LABEL_LEN)
  return base || fallbackPath.slice(0, MAX_LABEL_LEN)
}

function isValidStoredPath(value) {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= MAX_PATH_LEN
    && !value.includes('\0')
    && isAbsolute(value)
}

export async function resolveSessionCwd(ctx, sessionId, liveSession = null) {
  const live = liveSession ?? ctx.get?.('sessions')?.get?.(sessionId)
  if (live) {
    const cwd = ctx.get?.('workingDirectory')?.get?.(live)
    if (isValidStoredPath(cwd)) return cwd
  }
  const snapshot = await ctx.get?.('sessionQuery')?.readSession?.(sessionId)
  if (!Array.isArray(snapshot?.events)) return ''
  const change = snapshot.events.findLast(event => event?.type === 'workspace-root/change')
  const cwd = change ? change.data?.cwd : snapshot.session?.cwd
  return isValidStoredPath(cwd) ? cwd : ''
}

export function normalizeProjectsState(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TypeError('workspace-manager projects state must be an object')
  }
  const source = raw.sessions
  if (source !== undefined && (source === null || typeof source !== 'object' || Array.isArray(source))) {
    throw new TypeError('workspace-manager projects state.sessions must be an object')
  }
  const entries = []
  for (const [sessionId, record] of Object.entries(source ?? {})) {
    if (!isValidSessionId(sessionId) || !record || typeof record !== 'object' || Array.isArray(record)) continue
    const seen = new Set()
    const dirs = []
    for (const item of Array.isArray(record.dirs) ? record.dirs : []) {
      if (dirs.length >= MAX_PROJECTS_PER_SESSION) break
      const rawPath = typeof item === 'string' ? item : item?.path
      if (!isValidStoredPath(rawPath) || seen.has(rawPath)) continue
      seen.add(rawPath)
      const addedAt = Number.isFinite(item?.addedAt) && item.addedAt > 0 ? Math.floor(item.addedAt) : 0
      const machineId = isRemoteMachineId(item?.machineId) ? item.machineId.trim() : ''
      dirs.push({
        path: rawPath,
        label: sanitizeLabel(item?.label, rawPath),
        addedAt,
        ...(machineId ? { machineId } : {}),
      })
    }
    if (dirs.length === 0) continue
    const updatedAt = Number.isFinite(record.updatedAt) && record.updatedAt > 0
      ? Math.floor(record.updatedAt)
      : dirs.reduce((max, item) => Math.max(max, item.addedAt), 0)
    entries.push([sessionId, { dirs, updatedAt }])
  }
  if (entries.length > MAX_PROJECT_SESSIONS) {
    entries.sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    entries.length = MAX_PROJECT_SESSIONS
  }
  const sessions = {}
  for (const [sessionId, record] of entries) sessions[sessionId] = record
  return { version: 1, sessions }
}

const STATE_SCHEMA = {
  parse: normalizeProjectsState,
  safeParse(value) {
    try { return { success: true, data: normalizeProjectsState(value) } } catch (error) { return { success: false, error } }
  },
}

export const PROJECTS_DOMAIN_SPEC = {
  name: 'workspace_manager_projects',
  version: 1,
  global: { schema: STATE_SCHEMA, initial: { version: 1, sessions: {} } },
  tables: {},
}

async function openProjectsDomain(ctx) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(PROJECTS_DOMAIN_SPEC)
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

function putLru(cache, key, value, maxSize) {
  cache.delete(key)
  cache.set(key, value)
  while (cache.size > maxSize) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

async function probeInstructionFiles(dirPath) {
  const checks = await Promise.all(INSTRUCTION_FILES.map(async file => {
    const full = join(dirPath, file)
    try {
      const info = await stat(full)
      return info.isFile() ? full : null
    } catch {
      return null
    }
  }))
  return checks.filter(Boolean)
}

function pruneSessionsMap(map) {
  if (map.size <= MAX_PROJECT_SESSIONS) return
  const ordered = [...map.entries()].toSorted((a, b) => b[1].updatedAt - a[1].updatedAt)
  map.clear()
  for (const [sessionId, record] of ordered.slice(0, MAX_PROJECT_SESSIONS)) {
    map.set(sessionId, record)
  }
}

function sessionsObjectFromMap(map) {
  pruneSessionsMap(map)
  const sessions = {}
  for (const [sessionId, record] of map.entries()) {
    if (record.dirs.length > 0) sessions[sessionId] = record
  }
  return { version: 1, sessions }
}

const TOOL_DESCRIPTION = [
  'Inspect workspace environment folders and manage session-scoped additional project directories alongside the current session primary workspace for cross-repository work.',
  'Session-mounted directories take effect immediately with sandbox write access under workspace-write, without modifying the shared workspace.',
  'Actions: list; add {path, label?} (absolute directory path); remove {path}; clear.',
].join(' ')

export function registerMultiProjectFeature(ctx, { rejected, readBody, sendJson, mapPool }) {
  let closed = false
  let tail = Promise.resolve()
  const cachedSessions = new Map()
  const clearedAtBySession = new Map()
  const probeCache = new Map()
  const grantsBySession = new WeakMap()
  const activeDisposers = new Set()
  let currentSandboxPolicy = null

  const primaryPathsFor = (sessionId, liveSession = null, primaryCanonical = '') => {
    const paths = []
    const live = liveSession ?? ctx.get?.('sessions')?.get?.(sessionId) ?? null
    const rawPrimary = (live ? ctx.get?.('workingDirectory')?.get?.(live) : '') || live?.header?.cwd || ''
    const headerCwd = live?.header?.cwd || ''
    for (const candidate of [rawPrimary, headerCwd, primaryCanonical]) {
      if (!candidate) continue
      paths.push(candidate)
      const hit = probeCache.get(candidate)
      if (hit?.canonical) paths.push(hit.canonical)
    }
    return paths
  }

  const workspaceEnvFor = (sessionId, liveSession = null, primaryPaths = null) => resolveWorkspaceEnvironmentDirs(ctx, sessionId, {
    liveSession,
    primaryPaths: Array.isArray(primaryPaths) ? primaryPaths : primaryPathsFor(sessionId, liveSession),
  })

  const WORKSPACE_PROJECTS_LOOKUP_KEY = Symbol.for('dsh-plugins.workspace-projects.v1')
  const lookupSessionDirs = sessionId => {
    if (typeof sessionId !== 'string' || !sessionId) return []
    const dirs = []
    const seen = new Set()
    const add = value => {
      if (typeof value !== 'string' || !isAbsolute(value) || seen.has(value)) return
      seen.add(value)
      dirs.push(value)
    }
    const wsInfo = workspaceEnvFor(sessionId)
    for (const dir of wsInfo.dirs) add(dir)
    const record = cachedSessions.get(sessionId)
    if (Array.isArray(record?.dirs)) {
      for (const item of record.dirs) add(item?.path)
    }
    return dirs
  }
  ctx.effect(() => {
    globalThis[WORKSPACE_PROJECTS_LOOKUP_KEY] = lookupSessionDirs
    return () => {
      if (globalThis[WORKSPACE_PROJECTS_LOOKUP_KEY] === lookupSessionDirs) {
        delete globalThis[WORKSPACE_PROJECTS_LOOKUP_KEY]
      }
    }
  }, 'workspace-manager: projects lookup bridge')

  const setClearedAt = (sessionId, timestamp) => {
    clearedAtBySession.delete(sessionId)
    clearedAtBySession.set(sessionId, timestamp)
    while (clearedAtBySession.size > MAX_PROJECT_SESSIONS) {
      const oldest = clearedAtBySession.keys().next().value
      if (oldest === undefined) break
      clearedAtBySession.delete(oldest)
    }
  }

  const exportMountsView = (sessionId, record = null, wsDirs = null) => {
    if (closed || !isValidSessionId(sessionId)) return
    const workspaceList = Array.isArray(wsDirs) ? wsDirs : workspaceEnvFor(sessionId).dirs
    const workspaceDirs = workspaceList.map(dirPath => ({
      path: dirPath,
      label: sanitizeLabel('', dirPath),
      source: 'workspace',
    }))
    const workspaceSet = new Set(workspaceList)
    const sessionDirs = Array.isArray(record?.dirs)
      ? record.dirs.map(item => ({ path: item.path, label: item.label, addedAt: item.addedAt, source: 'session' }))
      : []
    const dirs = [
      ...workspaceDirs,
      ...sessionDirs.filter(item => !workspaceSet.has(item.path)),
    ]
    const updatedAt = record && Number.isFinite(record.updatedAt)
      ? record.updatedAt
      : (clearedAtBySession.get(sessionId) ?? 0)
    const runRoot = join(getDshHomeDir(), 'run')
    const targetPath = join(runRoot, safeSegment(sessionId), 'view', 'workspaces', 'mounts.json')
    if (!isWithinDir(runRoot, targetPath)) return
    const payload = `${JSON.stringify({ version: 1, sessionId, updatedAt, dirs, workspaceDirs, sessionDirs }, null, 2)}\n`
    void enqueueRoWrite(targetPath, () => writeRoAtomic(targetPath, payload))
  }

  const syncCacheFromState = state => {
    cachedSessions.clear()
    for (const [sessionId, record] of Object.entries(state?.sessions ?? {})) {
      if (isValidSessionId(sessionId) && Array.isArray(record?.dirs) && record.dirs.length > 0) {
        cachedSessions.set(sessionId, {
          dirs: record.dirs.map(item => ({ ...item })),
          updatedAt: record.updatedAt ?? 0,
        })
      }
    }
    pruneSessionsMap(cachedSessions)
  }

  const probeDirectory = async (dirPath, force = false, machineId = null) => {
    const remoteMachineId = isRemoteMachineId(machineId) ? machineId.trim() : ''
    if (!isValidStoredPath(dirPath)) {
      return {
        status: 'unavailable',
        canonical: null,
        instructionFiles: [],
        checkedAt: Date.now(),
        ...(remoteMachineId ? { machineId: remoteMachineId } : {}),
      }
    }
    const cacheKey = remoteMachineId ? `${remoteMachineId}:${dirPath}` : dirPath
    const now = Date.now()
    if (!force) {
      const hit = probeCache.get(cacheKey)
      if (hit && now - hit.checkedAt < PROBE_TTL_MS) {
        putLru(probeCache, cacheKey, hit, MAX_PROBE_CACHE)
        return hit
      }
    }
    let result
    if (remoteMachineId) {
      const registry = getDaemonRegistry(ctx)
      const meta = getMachineMetadata(registry, remoteMachineId)
      if (!registry || meta.machineStatus === 'offline' || meta.machineStatus === 'revoked' || meta.machineStatus === 'archived') {
        result = {
          status: 'unavailable',
          canonical: dirPath,
          instructionFiles: [],
          checkedAt: now,
          ...meta,
          code: registry ? 'MACHINE_OFFLINE' : 'DAEMON_REGISTRY_UNAVAILABLE',
        }
      } else {
        try {
          const info = await remoteStat(registry, remoteMachineId, dirPath)
          if (!info.exists) {
            result = { status: 'missing', canonical: null, instructionFiles: [], checkedAt: now, ...meta }
          } else if (!info.isDirectory) {
            result = { status: 'not-directory', canonical: null, instructionFiles: [], checkedAt: now, ...meta }
          } else {
            const canonical = info.canonical || dirPath
            let instructionFiles = []
            try {
              const entries = await remoteReaddir(registry, remoteMachineId, canonical)
              const names = new Set(entries.filter(e => e.type !== 'directory').map(e => e.name))
              instructionFiles = INSTRUCTION_FILES.filter(file => names.has(file)).map(file => posix.join(canonical, file))
            } catch {}
            result = { status: 'directory', canonical, instructionFiles, checkedAt: now, ...meta }
          }
        } catch (error) {
          result = {
            status: 'unavailable',
            canonical: null,
            instructionFiles: [],
            checkedAt: now,
            ...meta,
            code: error?.code ?? 'DAEMON_ERROR',
          }
        }
      }
      putLru(probeCache, cacheKey, result, MAX_PROBE_CACHE)
      return result
    }
    try {
      const info = await stat(dirPath)
      if (!info.isDirectory()) {
        result = { status: 'not-directory', canonical: null, instructionFiles: [], checkedAt: now }
      } else {
        const canonical = await realpath(dirPath)
        const instructionFiles = await probeInstructionFiles(canonical)
        result = { status: 'directory', canonical, instructionFiles, checkedAt: now }
      }
    } catch (error) {
      if (error?.code === 'ENOENT') {
        result = { status: 'missing', canonical: null, instructionFiles: [], checkedAt: now }
      } else if (error?.code === 'ENOTDIR') {
        result = { status: 'not-directory', canonical: null, instructionFiles: [], checkedAt: now }
      } else {
        result = { status: 'unavailable', canonical: null, instructionFiles: [], checkedAt: now }
      }
    }
    putLru(probeCache, cacheKey, result, MAX_PROBE_CACHE)
    return result
  }

  const validateDirectoryInput = async (rawPath, machineId = null, options = {}) => {
    if (typeof rawPath !== 'string') throw new ProjectsOpError('Directory path must be a string')
    const trimmed = rawPath.trim()
    if (!trimmed) throw new ProjectsOpError('Directory path is required')
    if (trimmed.length > MAX_PATH_LEN) throw new ProjectsOpError('Directory path is too long')
    if (trimmed.includes('\0')) throw new ProjectsOpError('Directory path contains NUL byte')
    if (!isAbsolute(trimmed)) throw new ProjectsOpError('Directory path must be an absolute path')
    if (isRemoteMachineId(machineId)) {
      const remoteMachineId = machineId.trim()
      const registry = getDaemonRegistry(ctx)
      if (!registry) {
        throw new ProjectsOpError(`Remote daemon registry unavailable for machine "${remoteMachineId}"`, 503)
      }
      const meta = getMachineMetadata(registry, remoteMachineId)
      if (meta.machineStatus === 'offline' || meta.machineStatus === 'revoked' || meta.machineStatus === 'archived') {
        throw new ProjectsOpError(`Remote machine "${meta.machineLabel}" is ${meta.machineStatus}`, 503)
      }
      if (options.create === true) {
        await remoteMkdir(registry, remoteMachineId, trimmed)
      }
      const info = await remoteStat(registry, remoteMachineId, trimmed)
      if (!info.exists) throw new ProjectsOpError(`Remote directory does not exist on ${meta.machineLabel}: ${trimmed}`)
      if (!info.isDirectory) throw new ProjectsOpError(`Remote path is not a directory on ${meta.machineLabel}: ${trimmed}`)
      const canonical = info.canonical || trimmed
      if (!isValidStoredPath(canonical)) throw new ProjectsOpError('Resolved remote directory path is invalid')
      return canonical
    }
    let info
    try {
      info = await stat(trimmed)
    } catch (error) {
      if (error?.code === 'ENOENT') throw new ProjectsOpError(`Directory does not exist: ${trimmed}`)
      if (error?.code === 'ENOTDIR') throw new ProjectsOpError(`Path is not a directory: ${trimmed}`)
      throw new ProjectsOpError(`Cannot access directory: ${trimmed} (${error?.code ?? 'UNKNOWN'})`)
    }
    if (!info.isDirectory()) throw new ProjectsOpError(`Path is not a directory: ${trimmed}`)
    let canonical
    try {
      canonical = await realpath(trimmed)
    } catch (error) {
      throw new ProjectsOpError(`Cannot resolve directory: ${trimmed} (${error?.code ?? 'UNKNOWN'})`)
    }
    if (!isValidStoredPath(canonical)) throw new ProjectsOpError('Resolved directory path is invalid')
    return canonical
  }

  const resolveRawPrimaryCwd = async (sessionId, liveSession = null) => {
    const cwd = await resolveSessionCwd(ctx, sessionId, liveSession).catch(() => '')
    if (cwd) return cwd
    const live = liveSession ?? ctx.get?.('sessions')?.get?.(sessionId)
    if (isValidStoredPath(live?.header?.cwd)) return live.header.cwd
    const workspaces = ctx.workspaceRegistry?.list?.() ?? []
    const matched = workspaces.find(ws => Array.isArray(ws?.sessionIds) && ws.sessionIds.includes(sessionId))
    const matchedPath = matched ? workspaceMainPath(ctx, matched) : ''
    return isValidStoredPath(matchedPath) ? matchedPath : ''
  }

  const resolvePrimaryInfo = async (sessionId, liveSession = null) => {
    const remote = resolveSessionRemote(ctx, sessionId, liveSession)
    const raw = (await resolveRawPrimaryCwd(sessionId, liveSession)) || remote?.path || ''
    if (!raw) return { raw: '', canonical: '', machineId: remote?.machineId ?? '' }
    const probed = await probeDirectory(raw, false, remote?.machineId ?? null)
    return { raw, canonical: probed.canonical || raw, machineId: remote?.machineId ?? '' }
  }

  const defaultLabelFor = async canonicalPath => {
    const workspaces = ctx.workspaceRegistry?.list?.() ?? []
    for (const ws of workspaces) {
      const wsPath = workspaceMainPath(ctx, ws)
      if (!wsPath) continue
      if (wsPath === canonicalPath && typeof ws.title === 'string' && ws.title.trim()) {
        return sanitizeLabel(ws.title, canonicalPath)
      }
    }
    for (const ws of workspaces) {
      const wsPath = workspaceMainPath(ctx, ws)
      if (!wsPath || typeof ws.title !== 'string' || !ws.title.trim()) continue
      const cached = probeCache.get(wsPath)
      if (cached?.canonical === canonicalPath) return sanitizeLabel(ws.title, canonicalPath)
    }
    return sanitizeLabel('', canonicalPath)
  }

  const revokeSessionGrants = session => {
    if (!session) return
    const map = grantsBySession.get(session)
    if (!map) return
    for (const dispose of map.values()) dispose()
    map.clear()
    grantsBySession.delete(session)
  }

  const disposedSessions = new WeakSet()

  const isSessionLive = session => {
    if (!session || closed || disposedSessions.has(session)) return false
    const sessions = ctx.get?.('sessions')
    if (sessions && typeof sessions.get === 'function' && session.id) {
      return sessions.get(session.id) === session
    }
    return true
  }

  const revokeAllGrants = () => {
    for (const dispose of activeDisposers) dispose()
    activeDisposers.clear()
  }

  const reconcileSessionGrants = (session, verifiedDirs = null, primaryCanonical = '', wsDirs = null) => {
    if (!isSessionLive(session)) return
    const record = cachedSessions.get(session.id)
    const primaryPaths = primaryPathsFor(session.id, session, primaryCanonical)
    const workspaceList = Array.isArray(wsDirs) ? wsDirs : workspaceEnvFor(session.id, session, primaryPaths).dirs
    exportMountsView(session.id, record ?? null, workspaceList)
    const policy = currentSandboxPolicy
    if (!policy || typeof policy.registerWritableRoot !== 'function') return
    if (!record || record.dirs.length === 0) {
      revokeSessionGrants(session)
      return
    }
    const primarySet = new Set(primaryPaths)
    const workspaceSet = new Set(workspaceList)
    const desired = new Set()
    for (const item of record.dirs) {
      if (isRemoteMachineId(item.machineId)) continue
      if (primarySet.has(item.path) || workspaceSet.has(item.path)) continue
      if (verifiedDirs !== null) {
        if (verifiedDirs.has(item.path)) desired.add(item.path)
      } else {
        const hit = probeCache.get(item.path)
        if (hit && hit.status === 'directory' && hit.canonical === item.path) desired.add(item.path)
      }
    }
    if (desired.size === 0) {
      revokeSessionGrants(session)
      return
    }
    let map = grantsBySession.get(session)
    if (!map) {
      map = new Map()
      grantsBySession.set(session, map)
    }
    for (const [dir, dispose] of map) {
      if (!desired.has(dir)) {
        map.delete(dir)
        dispose()
      }
    }
    for (const dir of desired) {
      if (map.has(dir)) continue
      try {
        const rawDispose = policy.registerWritableRoot(session, dir)
        let done = false
        const dispose = () => {
          if (done) return
          done = true
          activeDisposers.delete(dispose)
          try { rawDispose?.() } catch {}
        }
        activeDisposers.add(dispose)
        map.set(dir, dispose)
      } catch {}
    }
    if (map.size === 0) grantsBySession.delete(session)
  }

  const ready = openProjectsDomain(ctx).then(domain => {
    if (!closed) {
      syncCacheFromState(domain.global.get())
      const liveSessions = ctx.get?.('sessions')?.list?.() ?? []
      for (const session of liveSessions) void prepareSession(session)
    }
    return domain
  })
  ready.catch(error => ctx.logger?.warn?.(`workspace-manager: cannot open projects storage: ${error?.message ?? error}`))

  const prepareSession = async (session, forceProbe = false) => {
    if (!isSessionLive(session)) return
    await ready.catch(() => null)
    if (!isSessionLive(session)) return
    const sessionRemote = resolveSessionRemote(ctx, session.id, session)
    const rawPrimary = ctx.get?.('workingDirectory')?.get?.(session) ?? session.header?.cwd ?? sessionRemote?.path ?? ''
    const primaryProbe = rawPrimary ? await probeDirectory(rawPrimary, false, sessionRemote?.machineId ?? null) : null
    if (!isSessionLive(session)) return
    const primaryCanonical = primaryProbe?.canonical || rawPrimary
    const wsInfo = workspaceEnvFor(session.id, session, primaryPathsFor(session.id, session, primaryCanonical))
    const record = cachedSessions.get(session.id)
    if ((!record || record.dirs.length === 0) && wsInfo.dirs.length === 0) {
      revokeSessionGrants(session)
      exportMountsView(session.id, null, [])
      return
    }
    const probeTargets = new Map()
    for (const dirPath of wsInfo.dirs) {
      probeTargets.set(dirPath, wsInfo.dirMachines?.get(dirPath) ?? wsInfo.machineId ?? sessionRemote?.machineId ?? '')
    }
    for (const item of record?.dirs ?? []) {
      probeTargets.set(item.path, item.machineId ?? sessionRemote?.machineId ?? '')
    }
    const verified = new Set()
    await mapPool([...probeTargets.entries()], PROBE_CONCURRENCY, async ([dirPath, targetMachine]) => {
      const probed = await probeDirectory(dirPath, forceProbe, targetMachine || null)
      if (!isRemoteMachineId(targetMachine) && probed.status === 'directory' && probed.canonical === dirPath) {
        verified.add(dirPath)
      }
    })
    if (isSessionLive(session)) reconcileSessionGrants(session, verified, primaryCanonical, wsInfo.dirs)
  }

  const buildSessionView = async (sessionId, liveSession = null, forceProbe = false) => {
    await ready
    const primary = await resolvePrimaryInfo(sessionId, liveSession)
    const primaryPaths = [primary.raw, primary.canonical, ...primaryPathsFor(sessionId, liveSession, primary.canonical)].filter(Boolean)
    const wsInfo = workspaceEnvFor(sessionId, liveSession, primaryPaths)
    const primaryMachineId = primary.machineId || wsInfo.machineId || ''
    const probedWorkspace = await mapPool(wsInfo.dirs, PROBE_CONCURRENCY, async dirPath => {
      const dirMachine = wsInfo.dirMachines?.get(dirPath) ?? primaryMachineId
      const info = await probeDirectory(dirPath, forceProbe, dirMachine || null)
      const label = await defaultLabelFor(dirPath)
      return {
        path: dirPath,
        label,
        source: 'workspace',
        status: info.status,
        instructionFiles: info.instructionFiles,
        ...(isRemoteMachineId(dirMachine) ? {
          machineId: dirMachine,
          machineLabel: info.machineLabel,
          machineStatus: info.machineStatus,
          machineOnline: info.machineOnline,
        } : {}),
      }
    })
    const record = cachedSessions.get(sessionId)
    const dirs = record ? record.dirs : []
    const probed = await mapPool(dirs, PROBE_CONCURRENCY, async item => {
      const itemMachine = item.machineId || primaryMachineId
      const info = await probeDirectory(item.path, forceProbe, itemMachine || null)
      return {
        path: item.path,
        label: item.label,
        addedAt: item.addedAt,
        source: 'session',
        status: info.status,
        instructionFiles: info.instructionFiles,
        ...(isRemoteMachineId(itemMachine) ? {
          machineId: itemMachine,
          machineLabel: info.machineLabel,
          machineStatus: info.machineStatus,
          machineOnline: info.machineOnline,
        } : {}),
      }
    })
    const primaryMachineMeta = isRemoteMachineId(primaryMachineId)
      ? getMachineMetadata(getDaemonRegistry(ctx), primaryMachineId)
      : null
    return {
      ok: true,
      sessionId,
      primaryCwd: primary.canonical || primary.raw,
      workspaceId: wsInfo.workspaceId,
      workspaceTitle: wsInfo.workspaceTitle,
      ...(primaryMachineMeta ? {
        machineId: primaryMachineMeta.machineId,
        machineLabel: primaryMachineMeta.machineLabel,
        machineStatus: primaryMachineMeta.machineStatus,
        machineOnline: primaryMachineMeta.machineOnline,
      } : {}),
      maxProjects: MAX_PROJECTS_PER_SESSION,
      workspaceProjects: probedWorkspace,
      projects: probed,
    }
  }

  const mutateSession = (sessionId, mutator, liveSession = null) => {
    const task = tail.then(async () => {
      if (closed) throw new ProjectsOpError('workspace-manager is unloading', 503)
      if (!isValidSessionId(sessionId)) throw new ProjectsOpError('Missing or invalid sessionId')
      const domain = await ready
      syncCacheFromState(domain.global.get())
      const primary = await resolvePrimaryInfo(sessionId, liveSession)
      const currentRecord = cachedSessions.get(sessionId)
      const currentDirs = currentRecord ? currentRecord.dirs.map(item => ({ ...item })) : []
      const outcome = await mutator(currentDirs, primary)
      const nextDirs = outcome.dirs
      const now = Date.now()
      if (nextDirs.length === 0) {
        cachedSessions.delete(sessionId)
        setClearedAt(sessionId, now)
      } else {
        clearedAtBySession.delete(sessionId)
        cachedSessions.set(sessionId, { dirs: nextDirs, updatedAt: now })
      }
      const nextState = sessionsObjectFromMap(cachedSessions)
      await domain.global.set(nextState)
      syncCacheFromState(domain.global.get())
      const activeSession = liveSession ?? ctx.get?.('sessions')?.get?.(sessionId) ?? null
      if (activeSession) await prepareSession(activeSession, true)
      else exportMountsView(sessionId, cachedSessions.get(sessionId) ?? null)
      const view = await buildSessionView(sessionId, activeSession, false)
      return { ...view, ...outcome.extra }
    })
    tail = task.catch(() => {})
    return task
  }

  const executeOp = async (op, sessionId, liveSession = null) => {
    const action = op?.action
    if (action === 'list') {
      if (!isValidSessionId(sessionId)) throw new ProjectsOpError('Missing or invalid sessionId')
      return await buildSessionView(sessionId, liveSession, true)
    }
    if (action === 'add') {
      if (!isValidSessionId(sessionId)) throw new ProjectsOpError('Missing or invalid sessionId')
      const primaryInfo = await resolvePrimaryInfo(sessionId, liveSession)
      const targetMachineId = isRemoteMachineId(op.machineId)
        ? op.machineId.trim()
        : (isRemoteMachineId(primaryInfo.machineId) ? primaryInfo.machineId : '')
      const canonical = await validateDirectoryInput(op.path, targetMachineId || null, { create: op.create === true })
      const explicitLabel = typeof op.label === 'string' && op.label.trim() ? op.label : ''
      const fallbackLabel = explicitLabel ? sanitizeLabel(explicitLabel, canonical) : await defaultLabelFor(canonical)
      const wsInfo = workspaceEnvFor(sessionId, liveSession, [primaryInfo.raw, primaryInfo.canonical].filter(Boolean))
      if (wsInfo.dirs.includes(canonical)) {
        await probeDirectory(canonical, true, targetMachineId || null)
        const view = await buildSessionView(sessionId, liveSession, false)
        return {
          ...view,
          added: { path: canonical, label: fallbackLabel, source: 'workspace', ...(targetMachineId ? { machineId: targetMachineId } : {}) },
          alreadyAttached: true,
          alreadyInWorkspace: true,
        }
      }
      return await mutateSession(sessionId, async (dirs, primary) => {
        if (primary.canonical && canonical === primary.canonical && (primary.machineId || '') === targetMachineId) {
          throw new ProjectsOpError('Directory is already the session primary workspace')
        }
        if (primary.raw && canonical === primary.raw && (primary.machineId || '') === targetMachineId) {
          throw new ProjectsOpError('Directory is already the session primary workspace')
        }
        const existingIndex = dirs.findIndex(item => item.path === canonical && (item.machineId || '') === targetMachineId)
        if (existingIndex >= 0) {
          const updated = {
            ...dirs[existingIndex],
            label: explicitLabel ? sanitizeLabel(explicitLabel, canonical) : dirs[existingIndex].label,
          }
          const next = dirs.slice()
          next[existingIndex] = updated
          await probeDirectory(canonical, true, targetMachineId || null)
          return { dirs: next, extra: { added: updated, alreadyAttached: true } }
        }
        if (dirs.length >= MAX_PROJECTS_PER_SESSION) {
          throw new ProjectsOpError(`At most ${MAX_PROJECTS_PER_SESSION} additional projects can be attached per session`)
        }
        const added = {
          path: canonical,
          label: fallbackLabel,
          addedAt: Date.now(),
          ...(targetMachineId ? { machineId: targetMachineId } : {}),
        }
        await probeDirectory(canonical, true, targetMachineId || null)
        return { dirs: [...dirs, added], extra: { added } }
      }, liveSession)
    }
    if (action === 'remove') {
      if (typeof op.path !== 'string' || !op.path.trim()) throw new ProjectsOpError('Directory path is required')
      const rawTarget = op.path.trim()
      const sessionRemote = resolveSessionRemote(ctx, sessionId, liveSession)
      const targetMachine = isRemoteMachineId(op.machineId)
        ? op.machineId.trim()
        : (sessionRemote?.machineId ?? '')
      let canonicalTarget = rawTarget
      if (!isRemoteMachineId(targetMachine) && isValidStoredPath(rawTarget)) {
        try { canonicalTarget = await realpath(rawTarget) } catch {}
      }
      return await mutateSession(sessionId, async dirs => {
        const next = dirs.filter(item => item.path !== rawTarget && item.path !== canonicalTarget)
        const removed = next.length !== dirs.length
        return { dirs: next, extra: { removed } }
      }, liveSession)
    }
    if (action === 'clear') {
      return await mutateSession(sessionId, async dirs => ({
        dirs: [],
        extra: { cleared: dirs.length },
      }), liveSession)
    }
    if (action === 'set') {
      if (!Array.isArray(op.paths)) throw new ProjectsOpError('paths must be an array')
      if (op.paths.length > MAX_PROJECTS_PER_SESSION) {
        throw new ProjectsOpError(`At most ${MAX_PROJECTS_PER_SESSION} additional projects can be attached per session`)
      }
      const sessionRemote = resolveSessionRemote(ctx, sessionId, liveSession)
      const validated = []
      const seen = new Set()
      for (const entry of op.paths) {
        const rawPath = typeof entry === 'string' ? entry : entry?.path
        const explicitLabel = typeof entry === 'object' && entry !== null && typeof entry.label === 'string' && entry.label.trim()
          ? entry.label
          : ''
        const entryMachine = typeof entry === 'object' && entry !== null && isRemoteMachineId(entry.machineId)
          ? entry.machineId.trim()
          : (sessionRemote?.machineId ?? '')
        const canonical = await validateDirectoryInput(rawPath, entryMachine || null)
        const key = `${entryMachine}:${canonical}`
        if (seen.has(key)) continue
        seen.add(key)
        const label = explicitLabel ? sanitizeLabel(explicitLabel, canonical) : await defaultLabelFor(canonical)
        validated.push({ path: canonical, label, ...(entryMachine ? { machineId: entryMachine } : {}) })
      }
      return await mutateSession(sessionId, async (prevDirs, primary) => {
        const wsSet = new Set(workspaceEnvFor(sessionId, liveSession, [primary.raw, primary.canonical].filter(Boolean)).dirs)
        const prevMap = new Map(prevDirs.map(item => [item.path, item]))
        const now = Date.now()
        const next = []
        for (const item of validated) {
          if ((primary.canonical && item.path === primary.canonical) || (primary.raw && item.path === primary.raw) || wsSet.has(item.path)) {
            continue
          }
          const prev = prevMap.get(item.path)
          next.push({
            path: item.path,
            label: item.label,
            addedAt: prev?.addedAt || now,
            ...(item.machineId ? { machineId: item.machineId } : {}),
          })
          await probeDirectory(item.path, true, item.machineId || null)
        }
        return { dirs: next, extra: {} }
      }, liveSession)
    }
    throw new ProjectsOpError('Unsupported action; expected list, add, remove, clear, or set')
  }

  const renderAttachedProjectsContext = context => {
    const session = context?.agent?.session ?? context?.session
    if (!session?.id) return ''
    const rawPrimary = ctx.get?.('workingDirectory')?.get?.(session) ?? session.header?.cwd ?? ''
    const primaryProbe = rawPrimary ? probeCache.get(rawPrimary) : null
    const primaryCanonical = primaryProbe?.canonical || rawPrimary
    const primaryPaths = primaryPathsFor(session.id, session, primaryCanonical)
    const primarySet = new Set(primaryPaths)
    const wsInfo = workspaceEnvFor(session.id, session, primaryPaths)
    const wsSet = new Set(wsInfo.dirs)
    const record = cachedSessions.get(session.id)
    const attached = Array.isArray(record?.dirs)
      ? record.dirs.filter(item => !primarySet.has(item.path) && !wsSet.has(item.path))
      : []
    const wsInstructionLines = []
    for (const dirPath of wsInfo.dirs) {
      const probe = probeCache.get(dirPath)
      if (probe && probe.status === 'directory' && probe.instructionFiles?.length > 0) {
        wsInstructionLines.push(`  - ${sanitizeLabel('', dirPath)}: ${probe.instructionFiles.join(', ')}`)
      }
    }
    if (attached.length === 0 && wsInstructionLines.length === 0) return ''
    const lines = []
    if (attached.length > 0) {
      lines.push('Multi-project conversation (session-mounted additional project directories):')
      if (primaryCanonical) {
        lines.push(`- Primary project: ${primaryCanonical}`)
      }
      lines.push('- Session-mounted projects (attached for this session only; writable under workspace-write; use absolute paths for cross-repository read, search, edit, and shell commands):')
      attached.forEach((item, index) => {
        const probe = probeCache.get(item.path)
        const notes = []
        if (probe && probe.status !== 'directory') {
          notes.push('currently unavailable on disk')
        } else if (probe?.instructionFiles?.length > 0) {
          notes.push(`project instructions: ${probe.instructionFiles.join(', ')}`)
        }
        const suffix = notes.length > 0 ? ` (${notes.join('; ')})` : ''
        lines.push(`  ${index + 1}. ${item.label}: ${item.path}${suffix}`)
      })
    }
    if (wsInstructionLines.length > 0) {
      lines.push('Workspace folder project instruction files (read on demand when working in those directories):')
      lines.push(...wsInstructionLines)
    }
    return lines.join('\n')
  }

  ctx.effect(() => async () => {
    closed = true
    revokeAllGrants()
    cachedSessions.clear()
    clearedAtBySession.clear()
    probeCache.clear()
    await tail
    const domain = await ready.catch(() => null)
    await domain?.close?.()
  }, 'workspace-manager: projects lifecycle')

  ctx.inject(['sandboxPolicy'], scope => {
    currentSandboxPolicy = scope.sandboxPolicy
    const liveSessions = ctx.get?.('sessions')?.list?.() ?? []
    for (const session of liveSessions) void prepareSession(session)
    scope.effect(() => () => {
      if (currentSandboxPolicy === scope.sandboxPolicy) currentSandboxPolicy = null
      revokeAllGrants()
    }, 'workspace-manager: sandbox writable roots')
  })

  ctx.on('session/created', session => {
    void prepareSession(session)
  })
  ctx.on('session/disposed', session => {
    if (session) disposedSessions.add(session)
    if (session?.id) clearedAtBySession.delete(session.id)
    revokeSessionGrants(session)
  })
  ctx.on('workspace/session-deleted', request => {
    const ids = (Array.isArray(request?.sessionIds) ? request.sessionIds : []).filter(id => typeof id === 'string' && id)
    for (const sid of ids) {
      clearedAtBySession.delete(sid)
      void executeOp({ action: 'clear' }, sid).catch(() => {})
    }
  })
  ctx.on('agent/created', async ({ agent }) => {
    if (agent?.session) await prepareSession(agent.session)
  })
  ctx.on('agent/pre-step', async ({ agent }, next) => {
    if (agent?.session) await prepareSession(agent.session, true)
    return next()
  })

  ctx.inject(['systemPrompt'], scope => {
    scope.on('system-prompt/assemble', async (_assembly, context, next) => {
      const session = context?.agent?.session ?? context?.session
      if (!session) return next()
      await prepareSession(session)
      const assembly = await next()
      const text = renderAttachedProjectsContext(context)
      const existing = assembly.contexts.find(entry => entry.name === 'workspace-manager:attached-projects')
      if (existing) {
        existing.text = text
        existing.interpolate = false
      } else if (text) {
        assembly.contexts.push({ name: 'workspace-manager:attached-projects', text, interpolate: false })
      }
      return assembly
    }, { prepend: true })
    const baseOrder = typeof scope.systemPrompt.getContextOrder === 'function'
      ? scope.systemPrompt.getContextOrder('WORKING_DIRECTORY')
      : 100
    scope.effect(() => scope.systemPrompt.context({
      name: 'workspace-manager:attached-projects',
      order: baseOrder + 5,
      required: true,
      interpolate: false,
      text: context => renderAttachedProjectsContext(context),
    }), 'workspace-manager: attached projects context')
  })

  ctx.inject(['tools'], toolCtx => {
    toolCtx.effect(() => toolCtx.tools.register({
      name: PROJECTS_TOOL_NAME,
      description: TOOL_DESCRIPTION,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['list', 'add', 'remove', 'clear'], description: 'Operation to perform.' },
          path: { type: 'string', description: 'Absolute directory path for add or remove.' },
          label: { type: 'string', description: 'Optional display label for add.' },
          machineId: { type: 'string', description: 'Optional paired daemon machineId for remote directories.' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const session = exec?.agent?.session
        if (!session?.id) throw new ProjectsOpError('session_projects requires an active session')
        return await executeOp(args ?? {}, session.id, session)
      },
    }), `workspace-manager: ${PROJECTS_TOOL_NAME} tool`)
  })

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: PROJECTS_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method === 'GET') {
        try {
          const url = new URL(req.url ?? PROJECTS_PATH, 'http://localhost')
          const sessionId = url.searchParams.get('sessionId') || ''
          if (!isValidSessionId(sessionId)) {
            return sendJson(res, 400, { ok: false, message: 'Missing or invalid sessionId' })
          }
          const view = await buildSessionView(sessionId, null, false)
          return sendJson(res, 200, view)
        } catch (error) {
          const code = error instanceof ProjectsOpError ? error.statusCode : 503
          return sendJson(res, code, { ok: false, message: error?.message ?? String(error) })
        }
      }
      if (req.method === 'POST') {
        if (req.headers['content-type']?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
          return sendJson(res, 415, { ok: false, message: 'JSON only' })
        }
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { ok: false, message: 'Request body too large' })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        if (!body || typeof body !== 'object') {
          return sendJson(res, 400, { ok: false, message: 'Invalid JSON body' })
        }
        try {
          const result = await executeOp(body, body.sessionId)
          return sendJson(res, 200, result)
        } catch (error) {
          const code = error instanceof ProjectsOpError ? error.statusCode : 500
          return sendJson(res, code, { ok: false, message: error?.message ?? String(error) })
        }
      }
      return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
    },
  }), 'workspace-manager: session projects api')
}
