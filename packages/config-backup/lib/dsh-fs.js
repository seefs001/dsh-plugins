import { lstat, readdir, readFile, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export const BUS_KEY = Symbol.for('dsh-plugins.dsh-fs.bus.v1')
export const MAX_DSH_FS_EXPORT_BYTES = 6 * 1024 * 1024

const BOARD_SCHEMA_FILES = new Set([
  'projects.yaml',
  'stages.yaml',
  'labels.yaml',
  'settings.yaml',
])

const PREFS_FILES = new Map([
  ['model-favorites.yaml', {
    id: 'prefs/model-favorites.yaml',
    prefix: 'prefs/model-favorites.yaml',
    mountIds: ['model-favorites', 'prefs-model-favorites', 'prefs/model-favorites'],
    plugin: 'dsh-model-favorites',
    entryId: 'model-favorites',
    domain: 'model_favorites',
    migratedDir: 'prefs',
    migratedTokens: ['model-favorites', 'model_favorites'],
  }],
  ['session-groups.yaml', {
    id: 'prefs/session-groups.yaml',
    prefix: 'prefs/session-groups.yaml',
    mountIds: ['session-groups', 'prefs-session-groups', 'prefs/session-groups'],
    plugin: 'dsh-session-groups',
    entryId: 'session-groups',
    domain: 'session_groups',
    migratedDir: 'prefs',
    migratedTokens: ['session-groups', 'session_groups'],
    defaultSelected: false,
  }],
  ['cheat-sheet.yaml', {
    id: 'prefs/cheat-sheet.yaml',
    prefix: 'prefs/cheat-sheet.yaml',
    mountIds: ['cheat-sheet', 'prefs-cheat-sheet', 'prefs/cheat-sheet'],
    plugin: 'dsh-cheat-sheet',
    entryId: 'cheat-sheet',
    domain: 'cheat_sheet',
    migratedDir: 'prefs',
    migratedTokens: ['cheat-sheet', 'cheat_sheet'],
  }],
])

export const DSH_FS_AREAS = [
  {
    id: 'board',
    prefix: 'board/',
    mountIds: ['board'],
    plugin: 'dsh-task-board',
    entryId: 'task-board',
    domain: 'task_board',
    migratedDir: 'board',
    migratedTokens: null,
  },
  {
    id: 'memorials',
    prefix: 'memorials/',
    mountIds: ['memorials'],
    plugin: 'dsh-memorial',
    entryId: 'memorial',
    domain: 'memorial',
    migratedDir: 'memorials',
    migratedTokens: null,
  },
  {
    id: 'roles',
    prefix: 'roles/',
    mountIds: ['roles'],
    plugin: 'dsh-roles',
    entryId: 'roles',
    domain: 'roles',
    migratedDir: 'roles',
    migratedTokens: null,
  },
  {
    id: 'snippets',
    prefix: 'snippets/',
    mountIds: ['snippets'],
    plugin: 'dsh-prompt-shortcut',
    entryId: 'prompt-shortcut',
    domain: 'prompt_shortcut',
    migratedDir: 'snippets',
    migratedTokens: null,
  },
  ...PREFS_FILES.values(),
]

const AREA_BY_ID = new Map(DSH_FS_AREAS.map(area => [area.id, area]))
const AREA_BY_DOMAIN = new Map(DSH_FS_AREAS.map(area => [area.domain, area]))

const SAFE_SEGMENT_RE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/
const MIGRATED_FILE_RE = /^\.migrated(?:[.-][^/]+)?\.json$/

const EXCLUDED_SEGMENTS = new Set([
  '_SCHEMA.md',
  '_created.jsonl',
  'assets.json',
  'annotations.jsonl',
  'decision.json',
  'revisions',
  'sessions',
  'paseo',
])

export function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolve(custom) : join(homedir(), '.dsh')
}

export function resolveDshHome(ctx) {
  const configured = typeof ctx?.profileContext?.home === 'string' ? ctx.profileContext.home.trim() : ''
  return configured ? resolve(configured) : getDshHomeDir()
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

function isBannedSegment(segment) {
  if (!segment || segment === '.' || segment === '..' || segment.startsWith('.')) return true
  if (EXCLUDED_SEGMENTS.has(segment)) return true
  if (segment.includes('.tmp.')) return true
  if (segment.endsWith('.error.json') || segment.endsWith('.conflict.md')) return true
  if (!SAFE_SEGMENT_RE.test(segment)) return true
  return false
}

export function matchDshFsAllowlist(relPath) {
  if (typeof relPath !== 'string' || !relPath || relPath.includes('\0') || relPath.includes('\\')) return null
  if (relPath.startsWith('/') || relPath.endsWith('/')) return null
  const parts = relPath.split('/')
  if (parts.length < 2 || parts.length > 5) return null
  for (const segment of parts) {
    if (isBannedSegment(segment)) return null
  }
  const [root, second, third, fourth, fifth] = parts

  if (root === 'board') {
    const area = AREA_BY_ID.get('board')
    if (parts.length === 3 && second === 'schema' && BOARD_SCHEMA_FILES.has(third)) {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 0 }
    }
    if (parts.length === 3 && second === 'tasks') {
      if (third.startsWith('new-')) return null
      if (third.endsWith('.md') && third.length > 3) {
        return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
      }
      if (third.endsWith('.notes.jsonl') && third.length > 12) {
        return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
      }
    }
    if (parts.length === 3 && second === 'routines') {
      if (third.startsWith('new-')) return null
      if (third.endsWith('.md') && third.length > 3) {
        return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
      }
    }
    return null
  }

  if (root === 'memorials') {
    const area = AREA_BY_ID.get('memorials')
    if (parts.length === 2 && second === '_index.yaml') {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 0 }
    }
    if (parts.length === 3 && !second.startsWith('new-')) {
      if (third === 'brief.md') {
        return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
      }
      if (third === 'board.json') {
        return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 2 }
      }
    }
    return null
  }

  if (root === 'roles') {
    const area = AREA_BY_ID.get('roles')
    if (parts.length === 2 && second === '_order.yaml') {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 0 }
    }
    if (parts.length === 3 && third === 'ROLE.md') {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
    }
    if (parts.length === 5 && third === 'skills' && fifth === 'SKILL.md' && fourth) {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
    }
    return null
  }

  if (root === 'snippets') {
    const area = AREA_BY_ID.get('snippets')
    if (parts.length === 2 && second === '_meta.yaml') {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 0 }
    }
    if (parts.length === 2 && second.endsWith('.md') && second.length > 3) {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
    }
    return null
  }

  if (root === 'prefs' && parts.length === 2) {
    const area = PREFS_FILES.get(second)
    if (area) {
      return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 0 }
    }
  }

  return null
}

export function areaForDomain(domainName) {
  return AREA_BY_DOMAIN.get(domainName) ?? null
}

export function areaById(id) {
  return AREA_BY_ID.get(id) ?? null
}

async function readDirEntries(dirPath) {
  try {
    return await readdir(dirPath, { withFileTypes: true })
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') return []
    throw error
  }
}

async function isRegularSafeFile(fsRoot, fullPath) {
  try {
    const info = await lstat(fullPath)
    if (info.isSymbolicLink() || !info.isFile()) return null
    const canonical = await assertRealpathWithin(fsRoot, fullPath)
    return { canonical, size: info.size }
  } catch {
    if (parts.length === 3 && second === 'routines') {
      if (third.startsWith('new-')) return null
      if (third.endsWith('.md') && third.length > 3) {
        return { relPath, area: area.id, plugin: area.plugin, domain: area.domain, priority: 1 }
      }
    }
    return null
  }
}

async function isSafeDirectory(fsRoot, fullPath) {
  try {
    const info = await lstat(fullPath)
    if (info.isSymbolicLink() || !info.isDirectory()) return false
    await assertRealpathWithin(fsRoot, fullPath)
    return true
  } catch {
    return false
  }
}

export async function detectInstalledDshFsPlugins(ctx, dshHome, openDomains) {
  const installed = new Set()
  const fsRoot = join(dshHome, 'fs')

  const matchMount = mount => {
    if (!mount || typeof mount !== 'object') return
    for (const area of DSH_FS_AREAS) {
      if (mount.plugin === area.plugin || (typeof mount.id === 'string' && area.mountIds.includes(mount.id))) {
        installed.add(area.plugin)
      }
    }
  }

  try {
    const raw = await readFile(join(dshHome, 'ro', 'mounts.json'), 'utf8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed?.mounts)) {
      for (const mount of parsed.mounts) matchMount(mount)
    }
  } catch {}

  const bus = globalThis[BUS_KEY]
  if (bus && typeof bus.listMounts === 'function') {
    try {
      const canonicalFsRoot = await canonicalizeNearest(fsRoot)
      const mounts = bus.listMounts()
      if (Array.isArray(mounts)) {
        for (const mount of mounts) {
          if (typeof mount?.root !== 'string') continue
          const canonicalMountRoot = await canonicalizeNearest(mount.root)
          if (isWithinDir(canonicalFsRoot, canonicalMountRoot)) {
            matchMount(mount)
          }
        }
      }
    } catch {}
  }

  if (openDomains && typeof openDomains.has === 'function') {
    for (const area of DSH_FS_AREAS) {
      if (openDomains.has(area.domain)) installed.add(area.plugin)
    }
  } else {
    const storageDomain = ctx?.get?.('storageDomain')
    if (storageDomain && typeof storageDomain.get === 'function') {
      for (const area of DSH_FS_AREAS) {
        if (storageDomain.get(area.domain)) installed.add(area.plugin)
      }
    }
  }

  const checkEntry = entry => {
    const opts = entry?.options
    if (!opts || opts.disabled === true) return
    for (const area of DSH_FS_AREAS) {
      if (opts.name === area.plugin || opts.id === area.entryId || opts.id === area.plugin) {
        installed.add(area.plugin)
      }
    }
  }

  const configEditor = ctx?.configEditor
  if (configEditor && typeof configEditor.entries === 'function') {
    for (const entry of configEditor.entries()) checkEntry(entry)
  }
  if (configEditor && typeof configEditor.configuration === 'function') {
    for (const row of configEditor.configuration()) checkEntry(row?.entry)
  }

  return installed
}

export async function detectMigratedAreas(dshHome) {
  const fsRoot = join(dshHome, 'fs')
  const migrated = new Set()
  const dirCache = new Map()

  const getEntries = async subDir => {
    if (dirCache.has(subDir)) return dirCache.get(subDir)
    const dirPath = join(fsRoot, subDir)
    const entries = await isSafeDirectory(fsRoot, dirPath) ? await readDirEntries(dirPath) : []
    const files = entries
      .filter(entry => entry.isFile() && MIGRATED_FILE_RE.test(entry.name))
      .map(entry => entry.name)
    dirCache.set(subDir, files)
    return files
  }

  for (const area of DSH_FS_AREAS) {
    const markerFiles = await getEntries(area.migratedDir)
    if (markerFiles.length === 0) continue
    if (!area.migratedTokens) {
      migrated.add(area.id)
      continue
    }
    let matched = false
    for (const name of markerFiles) {
      const lower = name.toLowerCase()
      if (area.migratedTokens.some(token => lower.includes(token))) {
        matched = true
        break
      }
      if (name === '.migrated.json') {
        try {
          const markerPath = await assertRealpathWithin(fsRoot, join(fsRoot, area.migratedDir, name))
          const parsed = JSON.parse(await readFile(markerPath, 'utf8'))
          if (
            parsed?.sourceDomain === area.domain
            || parsed?.plugin === area.plugin
            || (Array.isArray(parsed?.domains) && parsed.domains.includes(area.domain))
          ) {
            matched = true
            break
          }
          if (
            parsed && typeof parsed === 'object'
            && !parsed.sourceDomain && !parsed.plugin && !Array.isArray(parsed.domains)
          ) {
            const prefTarget = await isRegularSafeFile(fsRoot, join(fsRoot, ...area.prefix.split('/')))
            if (prefTarget) {
              matched = true
              break
            }
          }
        } catch {}
      }
    }
    if (matched) migrated.add(area.id)
  }

  return migrated
}

export async function scanAllowlistedDshFs(dshHome, installedPlugins) {
  const fsRoot = join(dshHome, 'fs')
  if (!(await isSafeDirectory(fsRoot, fsRoot))) return []

  const candidates = []
  const addCandidate = async relPath => {
    const spec = matchDshFsAllowlist(relPath)
    if (!spec) return
    if (installedPlugins && !installedPlugins.has(spec.plugin)) return
    const fullPath = join(fsRoot, ...relPath.split('/'))
    const fileInfo = await isRegularSafeFile(fsRoot, fullPath)
    if (!fileInfo) return
    candidates.push({
      ...spec,
      fullPath: fileInfo.canonical,
      size: fileInfo.size,
    })
  }

  if (!installedPlugins || installedPlugins.has('dsh-task-board')) {
    const boardSchemaDir = join(fsRoot, 'board', 'schema')
    if (await isSafeDirectory(fsRoot, boardSchemaDir)) {
      for (const fileName of BOARD_SCHEMA_FILES) {
        await addCandidate(`board/schema/${fileName}`)
      }
    }
    const boardTasksDir = join(fsRoot, 'board', 'tasks')
    if (await isSafeDirectory(fsRoot, boardTasksDir)) {
      for (const entry of await readDirEntries(boardTasksDir)) {
        if (!entry.isFile()) continue
        await addCandidate(`board/tasks/${entry.name}`)
      }
    }
    const boardRoutinesDir = join(fsRoot, 'board', 'routines')
    if (await isSafeDirectory(fsRoot, boardRoutinesDir)) {
      for (const entry of await readDirEntries(boardRoutinesDir)) {
        if (!entry.isFile()) continue
        await addCandidate(`board/routines/${entry.name}`)
      }
    }
  }

  if (!installedPlugins || installedPlugins.has('dsh-memorial')) {
    const memorialsDir = join(fsRoot, 'memorials')
    if (await isSafeDirectory(fsRoot, memorialsDir)) {
      await addCandidate('memorials/_index.yaml')
      for (const entry of await readDirEntries(memorialsDir)) {
        if (!entry.isDirectory() || isBannedSegment(entry.name) || entry.name.startsWith('new-')) continue
        const memDir = join(memorialsDir, entry.name)
        if (!(await isSafeDirectory(fsRoot, memDir))) continue
        await addCandidate(`memorials/${entry.name}/brief.md`)
        await addCandidate(`memorials/${entry.name}/board.json`)
      }
    }
  }

  if (!installedPlugins || installedPlugins.has('dsh-roles')) {
    const rolesDir = join(fsRoot, 'roles')
    if (await isSafeDirectory(fsRoot, rolesDir)) {
      await addCandidate('roles/_order.yaml')
      for (const entry of await readDirEntries(rolesDir)) {
        if (!entry.isDirectory() || isBannedSegment(entry.name)) continue
        const roleDir = join(rolesDir, entry.name)
        if (!(await isSafeDirectory(fsRoot, roleDir))) continue
        await addCandidate(`roles/${entry.name}/ROLE.md`)
        const skillsDir = join(roleDir, 'skills')
        if (await isSafeDirectory(fsRoot, skillsDir)) {
          for (const skillEntry of await readDirEntries(skillsDir)) {
            if (!skillEntry.isDirectory() || isBannedSegment(skillEntry.name)) continue
            const skillDir = join(skillsDir, skillEntry.name)
            if (!(await isSafeDirectory(fsRoot, skillDir))) continue
            await addCandidate(`roles/${entry.name}/skills/${skillEntry.name}/SKILL.md`)
          }
        }
      }
    }
  }

  if (!installedPlugins || installedPlugins.has('dsh-prompt-shortcut')) {
    const snippetsDir = join(fsRoot, 'snippets')
    if (await isSafeDirectory(fsRoot, snippetsDir)) {
      for (const entry of await readDirEntries(snippetsDir)) {
        if (!entry.isFile()) continue
        await addCandidate(`snippets/${entry.name}`)
      }
    }
  }

  const prefsDir = join(fsRoot, 'prefs')
  if (await isSafeDirectory(fsRoot, prefsDir)) {
    for (const [fileName, area] of PREFS_FILES) {
      if (installedPlugins && !installedPlugins.has(area.plugin)) continue
      await addCandidate(`prefs/${fileName}`)
    }
  }

  candidates.sort((a, b) => a.priority - b.priority || a.relPath.localeCompare(b.relPath))
  return candidates
}
