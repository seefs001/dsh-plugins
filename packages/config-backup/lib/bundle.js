import { randomUUID } from 'node:crypto'
import { lstat, mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import {
  CREDENTIAL_FILES,
  HOME_FILES,
  classifyDomain,
  discoverOpenDomains,
  domainHasGlobal,
  domainTableNames,
  domainVersion,
  selectDomainTables,
} from './catalog.js'
import { BUNDLE_FORMAT, BUNDLE_VERSION, BackupError, decryptBundle, encryptBundle, isEncryptedEnvelope } from './crypto.js'
import {
  collectSecretPaths,
  deepEqual,
  diffTables,
  diffText,
  diffValues,
  expandHomePaths,
  expandHomePathsInText,
  getAtPath,
  isPlainObject,
  mergeLayers,
  normalizeHomePaths,
  normalizeHomePathsInText,
  restorePreservedSecrets,
  stripSecretsBySchema,
} from './diff.js'
import {
  BUS_KEY,
  MAX_DSH_FS_EXPORT_BYTES,
  areaById,
  areaForDomain,
  assertRealpathWithin,
  canonicalizeNearest,
  detectInstalledDshFsPlugins,
  detectMigratedAreas,
  matchDshFsAllowlist,
  resolveDshHome,
  scanAllowlistedDshFs,
} from './dsh-fs.js'
import { diffCredentialKeys, mergeCredentialFile, sha256Hex } from './merge-files.js'
import { checkCoverage, checkReview, configHash, domainHash, domainState, indexBundle, reviewId } from './review.js'

const SELF_ENTRY_ID = 'config-backup'
const RETIRED_04_TITLE_PLUGINS = new Set([
  '@deepseek-ai/dsh-session-title-first-prompt-llm',
  '@deepseek-ai/dsh-session-title-all-prompts-llm',
])
const RETIRED_04_TRANSLATOR_KEYS = ['deepseekTimeoutMs', 'deepseekMaxOutputTokens', 'deepseekMaxConcurrency', 'deepseekBaseURL']
const RETIRED_04_PTC_KEYS = ['executionMode', 'scriptPersistence', 'replScoped']

function detectRetiredHostConfig(_ctx, pluginName, desired) {
  if (!isPlainObject(desired)) return null
  if (RETIRED_04_TITLE_PLUGINS.has(pluginName) && ('provider' in desired || 'model' in desired)) {
    return 'Config contains retired provider/model keys (DSH 0.4+ configures title models via auxiliary-model-session-title)'
  }
  if (pluginName === '@deepseek-ai/dsh-compaction-basic' && 'compactionRetries' in desired) {
    return 'Config contains retired compactionRetries key removed in DSH 0.4+'
  }
  if (pluginName === '@deepseek-ai/dsh-experimental-translator' && RETIRED_04_TRANSLATOR_KEYS.some(k => k in desired)) {
    return 'Config contains retired translator deepseek* keys removed in DSH 0.4+'
  }
  if (pluginName === '@deepseek-ai/dsh-ptc-runtime-node' && RETIRED_04_PTC_KEYS.some(k => k in desired)) {
    return 'Config contains retired PTC mode keys (executionMode/scriptPersistence/replScoped) removed in DSH 0.4.0-alpha.2'
  }
  if (pluginName === '@deepseek-ai/dsh-cua' && isPlainObject(desired.standaloneRunCode?.runtime) && RETIRED_04_PTC_KEYS.some(k => k in desired.standaloneRunCode.runtime)) {
    return 'Config contains retired CUA standaloneRunCode.runtime PTC mode keys removed in DSH 0.4.0-alpha.2'
  }
  if (pluginName === '@deepseek-ai/dsh-session-query-sqlite' && 'openAt' in desired) {
    return 'Config contains retired session-query-sqlite openAt key (search moved to session-search-sqlite in DSH 0.4.0-alpha.2)'
  }
  if (pluginName === '@deepseek-ai/dsh-experimental-timeline' && 'reportReasoningEffort' in desired) {
    return 'Config contains retired timeline reportReasoningEffort key removed in DSH 0.4+'
  }
  return null
}
const STALE_MESSAGE = 'Changed on disk since preview; re-preview before applying'
const MAX_DOMAIN_EXPORT_BYTES = 2 * 1024 * 1024

async function readOptionalUtf8(filePath) {
  try {
    return await readFile(filePath, 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return null
    throw error
  }
}

async function writeAtomic(filePath, content, mode) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = join(dirname(filePath), `.${basename(filePath)}.tmp.${randomUUID().slice(0, 8)}`)
  try {
    const handle = await open(tmp, 'wx', mode)
    try {
      await handle.writeFile(content, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await rename(tmp, filePath)
  } catch (error) {
    await rm(tmp, { force: true }).catch(() => {})
    throw error
  }
}

async function resolveSafeDshFsTarget(fsRoot, relPath) {
  const rawTarget = join(fsRoot, ...relPath.split('/'))
  const canonicalRoot = await canonicalizeNearest(fsRoot)
  const expectedTarget = join(canonicalRoot, ...relPath.split('/'))
  const verified = await assertRealpathWithin(fsRoot, rawTarget)
  if (verified !== expectedTarget) {
    throw new Error(`Refusing to follow symbolic link inside ~/.dsh/fs: ${relPath}`)
  }
  try {
    const info = await lstat(rawTarget)
    if (info.isSymbolicLink()) throw new Error(`Refusing to access symbolic link: ${relPath}`)
    if (info.isDirectory()) throw new Error(`Target path is a directory: ${relPath}`)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  return verified
}

async function writeDshFsAtomic(fsRoot, relPath, content) {
  const targetBefore = await resolveSafeDshFsTarget(fsRoot, relPath)
  await mkdir(dirname(targetBefore), { recursive: true })
  const targetAfter = await resolveSafeDshFsTarget(fsRoot, relPath)
  await writeAtomic(targetAfter, content, 0o644)
}

function formatBytesShort(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes ?? 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function byteLength(value) {
  return Buffer.byteLength(typeof value === 'string' ? value : JSON.stringify(value), 'utf8')
}

function schemaOf(entry) {
  const schema = entry?.fiber?.runtime?.Config
  return schema !== undefined && typeof schema.toJSON === 'function' ? schema : undefined
}

function hasEffectiveOverride(override, inherited) {
  if (!isPlainObject(override) || Object.keys(override).length === 0) return false
  return !deepEqual(mergeLayers(inherited, override), inherited)
}

function pickGlobalKeys(value, keys) {
  if (!isPlainObject(value) || !Array.isArray(keys) || keys.length === 0) return value
  const out = {}
  for (const key of keys) {
    if (Object.hasOwn(value, key)) out[key] = structuredClone(value[key])
  }
  return out
}

function readDomainSnapshot(domain, rule, { partialGlobalKeys = null } = {}) {
  const availableTables = domainTableNames(domain)
  const includedTables = selectDomainTables(rule, availableTables)
  const hasGlobal = rule.includeGlobal && domainHasGlobal(domain)
  const rawGlobal = hasGlobal ? structuredClone(domain.global.get()) : undefined
  const globalValue = hasGlobal && Array.isArray(partialGlobalKeys) && partialGlobalKeys.length > 0
    ? pickGlobalKeys(rawGlobal, partialGlobalKeys)
    : rawGlobal
  const tables = {}
  let recordCount = 0
  for (const table of includedTables) {
    const entries = Object.fromEntries([...domain.table(table).entries()].map(([k, v]) => [k, structuredClone(v)]))
    tables[table] = entries
    recordCount += Object.keys(entries).length
  }
  const payload = {
    name: domain.name,
    version: domainVersion(domain),
    hasGlobal,
    ...(hasGlobal ? { global: globalValue } : {}),
    ...(Array.isArray(partialGlobalKeys) && partialGlobalKeys.length > 0 ? { partialGlobalKeys } : {}),
    includedTables,
    tables,
  }
  return { payload, recordCount, availableTables }
}

function formatStamp(date) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
}

function resolveCredentialMode(request, tableMode) {
  if (request.credentialMode !== undefined && request.credentialMode !== tableMode) {
    throw new BackupError('INVALID_MODE', 'Credential mode must match table mode')
  }
  return tableMode
}

function resolveCredentialTarget(spec, current, backupContent, mode) {
  if (mode === 'replace' || current === null) {
    return {
      content: backupContent,
      summary: null,
      keyDiff: diffCredentialKeys(spec.id, current, backupContent, mode, spec.relPath),
    }
  }
  const merged = mergeCredentialFile(spec.id, current, backupContent, spec.relPath)
  return {
    ...merged,
    keyDiff: merged.summary
      ? {
        addedKeys: merged.summary.addedKeys ?? [],
        updatedKeys: merged.summary.updatedKeys ?? [],
        removedKeys: merged.summary.removedKeys ?? [],
        preservedKeys: merged.summary.preservedKeys ?? [],
      }
      : diffCredentialKeys(spec.id, current, backupContent, mode, spec.relPath),
  }
}

function isEmptyHomePatch(content) {
  if (content === null) return true
  const stripped = content.replace(/^\s*#.*$/gm, '').trim()
  return stripped === '' || stripped === '[]'
}

export async function inspectInventory(ctx) {
  const home = resolveDshHome(ctx)
  const profileName = ctx.profileContext.name
  const configs = []
  for (const { entry, inherited, override } of ctx.configEditor.configuration()) {
    const id = entry.options.id
    if (id === SELF_ENTRY_ID) continue
    if (!hasEffectiveOverride(override, inherited)) continue
    const schema = schemaOf(entry)
    const secretPaths = schema ? collectSecretPaths(schema, override) : []
    configs.push({
      id,
      name: entry.options.name,
      keys: Object.keys(override).toSorted(),
      secretCount: secretPaths.length,
      bytes: byteLength(override),
      defaultSelected: true,
    })
  }
  configs.sort((a, b) => a.id.localeCompare(b.id))

  const storageDomain = ctx.get('storageDomain')
  const openDomains = discoverOpenDomains(storageDomain)
  const [installedDshFsPlugins, migratedAreas] = await Promise.all([
    detectInstalledDshFsPlugins(ctx, home, openDomains),
    detectMigratedAreas(home),
  ])
  const scannedDshFs = await scanAllowlistedDshFs(home, installedDshFsPlugins)
  const dshFs = []
  const dshFsWarnings = []
  const scannedAreaIds = new Set()
  let dshFsUsedBytes = 0
  let dshFsTotalBytes = 0
  for (const entry of scannedDshFs) {
    const content = await readOptionalUtf8(entry.fullPath)
    if (content === null) continue
    const entryBytes = byteLength({
      relPath: entry.relPath,
      area: entry.area,
      plugin: entry.plugin,
      content,
    })
    dshFsTotalBytes += entryBytes
    const oversized = dshFsUsedBytes + entryBytes > MAX_DSH_FS_EXPORT_BYTES
    if (oversized) {
      dshFsWarnings.push(`Skipped ~/.dsh/fs/${entry.relPath} (${formatBytesShort(entryBytes)}): exceeds the ${formatBytesShort(MAX_DSH_FS_EXPORT_BYTES)} DSH-FS backup budget`)
    } else {
      dshFsUsedBytes += entryBytes
      scannedAreaIds.add(entry.area)
    }
    const areaMeta = areaById(entry.area)
    dshFs.push({
      relPath: entry.relPath,
      area: entry.area,
      plugin: entry.plugin,
      bytes: entryBytes,
      lines: content.split('\n').length,
      oversized,
      defaultSelected: !oversized && areaMeta?.defaultSelected !== false,
    })
  }
  dshFs.sort((a, b) => a.relPath.localeCompare(b.relPath))

  const domains = []
  for (const [domainName, domain] of openDomains) {
    const rule = classifyDomain(domainName)
    if (!rule) continue
    const migratedArea = areaForDomain(domainName)
    const migratedToDshFs = Boolean(migratedArea && migratedAreas.has(migratedArea.id) && scannedAreaIds.has(migratedArea.id))
    const partialGlobalKeys = migratedToDshFs && Array.isArray(rule.globalKeysWhenMigrated) && rule.globalKeysWhenMigrated.length > 0
      ? rule.globalKeysWhenMigrated
      : null
    const { payload, recordCount, availableTables } = readDomainSnapshot(domain, rule, { partialGlobalKeys })
    const bytes = byteLength(payload)
    const oversized = bytes > MAX_DOMAIN_EXPORT_BYTES
    const fullyMigrated = migratedToDshFs && !partialGlobalKeys
    domains.push({
      name: domainName,
      version: payload.version,
      category: rule.category,
      defaultSelected: oversized || fullyMigrated ? false : rule.defaultSelected,
      hasGlobal: payload.hasGlobal,
      includedTables: payload.includedTables,
      excludedTables: availableTables.filter(table => !payload.includedTables.includes(table)),
      recordCount,
      bytes,
      oversized,
      migratedToDshFs: fullyMigrated,
      restartRecommended: Boolean(rule.restartRecommended),
      noteKey: fullyMigrated ? 'migratedToDshFs' : (rule.noteKey ?? null),
    })
  }
  const categoryRank = { plugin: 0, host: 1, optional: 2, other: 3 }
  domains.sort((a, b) => (categoryRank[a.category] ?? 9) - (categoryRank[b.category] ?? 9) || a.name.localeCompare(b.name))

  const homeFiles = []
  for (const spec of HOME_FILES) {
    const content = await readOptionalUtf8(join(home, spec.relPath))
    if (content === null) continue
    if (spec.id === 'home-patch' && isEmptyHomePatch(content)) continue
    homeFiles.push({
      id: spec.id,
      relPath: spec.relPath,
      bytes: byteLength(content),
      lines: content.split('\n').length,
      defaultSelected: spec.defaultSelected,
    })
  }

  const credentials = []
  for (const spec of CREDENTIAL_FILES) {
    const content = await readOptionalUtf8(join(home, spec.relPath))
    if (content === null || content.trim() === '') continue
    credentials.push({
      id: spec.id,
      relPath: spec.relPath,
      bytes: byteLength(content),
      lines: content.split('\n').length,
      defaultSelected: false,
    })
  }

  return {
    profile: profileName,
    homeDir: home,
    platform: process.platform,
    configs,
    domains,
    homeFiles,
    credentials,
    dshFs,
    dshFsBudgetBytes: MAX_DSH_FS_EXPORT_BYTES,
    dshFsTotalBytes,
    dshFsWarnings,
  }
}

export async function buildExportBundle(ctx, request = {}, safety = null) {
  const home = resolveDshHome(ctx)
  const osHome = homedir()
  const includeSecrets = Boolean(request.includeSecrets)
  const includeCredentials = Boolean(request.includeCredentials)
  const includeDshFs = request.includeDshFs !== false
  const normalizeHome = request.normalizeHome !== false
  const passphrase = typeof request.passphrase === 'string' ? request.passphrase : ''
  const selectedConfigs = Array.isArray(request.configIds) ? new Set(request.configIds) : null
  const selectedDomains = Array.isArray(request.domainNames) ? new Set(request.domainNames) : null
  const selectedHomeFiles = Array.isArray(request.homeFileIds) ? new Set(request.homeFileIds) : null
  const selectedCredentials = Array.isArray(request.credentialIds) ? new Set(request.credentialIds) : null
  const selectedDshFs = Array.isArray(request.dshFsPaths) ? new Set(request.dshFsPaths) : null

  const transform = value => (normalizeHome ? normalizeHomePaths(value, osHome) : value)

  const configs = []
  for (const { entry, inherited, override } of ctx.configEditor.configuration()) {
    const id = entry.options.id
    if (id === SELF_ENTRY_ID) continue
    if (selectedConfigs && !selectedConfigs.has(id)) continue
    const schema = schemaOf(entry)
    const hasOverride = hasEffectiveOverride(override, inherited)
    if (safety) {
      const current = entry.options.config ?? {}
      const { desired } = resolveDesiredConfig(safety.source.get(`config:${id}`), current, inherited, safety.expand)
      const secrets = schema ? collectSecretPaths(schema, current) : []
      safety.configs.set(id, {
        hash: configHash(entry, current, inherited),
        hasOverride,
        hasSecrets: secrets.some(path => !deepEqual(getAtPath(current, path), getAtPath(desired, path))),
      })
      if (!schema) continue
    }
    if (!hasOverride) continue
    let exportedOverride = structuredClone(override)
    let redactedSecretPaths = []
    if (!includeSecrets && schema) {
      const stripped = stripSecretsBySchema(schema, exportedOverride)
      exportedOverride = stripped.value
      redactedSecretPaths = stripped.secretPaths
    }
    configs.push({
      id,
      name: entry.options.name,
      override: transform(exportedOverride),
      redactedSecretPaths,
    })
  }
  configs.sort((a, b) => a.id.localeCompare(b.id))

  const storageDomain = ctx.get('storageDomain')
  const openDomains = discoverOpenDomains(storageDomain)
  const [installedDshFsPlugins, migratedAreas] = await Promise.all([
    detectInstalledDshFsPlugins(ctx, home, openDomains),
    detectMigratedAreas(home),
  ])

  const dshFs = []
  const warnings = []
  const skippedDshFs = []
  const includedMigratedDomains = new Set()
  if (includeDshFs) {
    const scannedDshFs = await scanAllowlistedDshFs(home, installedDshFsPlugins)
    let dshFsUsedBytes = 0
    for (const entry of scannedDshFs) {
      if (selectedDshFs && !selectedDshFs.has(entry.relPath)) continue
      const rawContent = await readOptionalUtf8(entry.fullPath)
      if (rawContent === null) continue
      const content = normalizeHome ? normalizeHomePathsInText(rawContent, osHome) : rawContent
      const exportedItem = {
        relPath: entry.relPath,
        area: entry.area,
        plugin: entry.plugin,
        content,
      }
      const entryBytes = byteLength(exportedItem)
      if (dshFsUsedBytes + entryBytes > MAX_DSH_FS_EXPORT_BYTES) {
        skippedDshFs.push({
          relPath: entry.relPath,
          area: entry.area,
          plugin: entry.plugin,
          bytes: entryBytes,
          reason: 'exceeds_budget',
        })
        warnings.push(`Skipped ~/.dsh/fs/${entry.relPath} (${formatBytesShort(entryBytes)}): exceeds the ${formatBytesShort(MAX_DSH_FS_EXPORT_BYTES)} DSH-FS backup budget`)
        continue
      }
      dshFsUsedBytes += entryBytes
      dshFs.push(exportedItem)
      if (migratedAreas.has(entry.area)) {
        includedMigratedDomains.add(entry.domain)
      }
    }
    dshFs.sort((a, b) => a.relPath.localeCompare(b.relPath))
  }

  const domains = []
  const deduplicatedDomains = []
  for (const [domainName, domain] of openDomains) {
    const rule = classifyDomain(domainName)
    if (!rule) continue
    const isMigrated = includedMigratedDomains.has(domainName)
    const partialGlobalKeys = isMigrated && Array.isArray(rule.globalKeysWhenMigrated) && rule.globalKeysWhenMigrated.length > 0
      ? rule.globalKeysWhenMigrated
      : null
    if (isMigrated && !partialGlobalKeys) {
      deduplicatedDomains.push(domainName)
      if (selectedDomains?.has(domainName)) {
        warnings.push(`Skipped legacy storage domain "${domainName}": already exported via migrated ~/.dsh/fs/ files`)
      }
      continue
    }
    if (selectedDomains) {
      if (!selectedDomains.has(domainName)) continue
    } else if (!rule.defaultSelected) {
      continue
    }
    const { payload } = readDomainSnapshot(domain, rule, { partialGlobalKeys })
    if (byteLength(payload) > MAX_DOMAIN_EXPORT_BYTES) {
      if (safety) continue
      throw new BackupError('DOMAIN_TOO_LARGE', `Domain "${domainName}" exceeds the 2 MB export limit`, 400)
    }
    domains.push({
      name: payload.name,
      version: payload.version,
      hasGlobal: payload.hasGlobal,
      ...(payload.hasGlobal ? { global: transform(payload.global) } : {}),
      ...(payload.partialGlobalKeys ? { partialGlobalKeys: payload.partialGlobalKeys } : {}),
      includedTables: payload.includedTables,
      tables: transform(payload.tables),
    })
  }
  domains.sort((a, b) => a.name.localeCompare(b.name))

  const homeFiles = []
  for (const spec of HOME_FILES) {
    if (selectedHomeFiles && !selectedHomeFiles.has(spec.id)) continue
    const content = await readOptionalUtf8(join(home, spec.relPath))
    if (content === null) continue
    if (!safety && spec.id === 'home-patch' && isEmptyHomePatch(content)) continue
    homeFiles.push({
      id: spec.id,
      relPath: spec.relPath,
      content,
    })
  }

  const credentials = []
  if (includeCredentials) {
    for (const spec of CREDENTIAL_FILES) {
      if (selectedCredentials && !selectedCredentials.has(spec.id)) continue
      const content = await readOptionalUtf8(join(home, spec.relPath))
      if (content === null || content.trim() === '') continue
      credentials.push({
        id: spec.id,
        relPath: spec.relPath,
        content,
      })
    }
  }

  const now = new Date()
  const payload = {
    format: BUNDLE_FORMAT,
    version: BUNDLE_VERSION,
    encrypted: false,
    exportedAt: now.toISOString(),
    source: {
      profile: ctx.profileContext.name,
      platform: process.platform,
    },
    options: {
      includeSecrets,
      includeCredentials: credentials.length > 0,
      normalizeHome,
    },
    configs,
    domains,
    homeFiles,
    credentials,
    dshFs,
  }

  const output = passphrase ? await encryptBundle(payload, passphrase) : payload
  const safeProfile = String(ctx.profileContext.name || 'dsh').replace(/[^a-zA-Z0-9_-]+/g, '-')
  const filename = `dsh-config-backup-${safeProfile}-${formatStamp(now)}.json`
  return {
    filename,
    encrypted: Boolean(passphrase),
    bytes: byteLength(output),
    stats: {
      configs: configs.length,
      domains: domains.length,
      homeFiles: homeFiles.length,
      credentials: credentials.length,
      dshFs: dshFs.length,
    },
    warnings,
    ...(skippedDshFs.length > 0 ? { skippedDshFs } : {}),
    ...(deduplicatedDomains.length > 0 ? { deduplicatedDomains } : {}),
    bundle: output,
  }
}

async function unwrapBundle(rawBundle, passphrase) {
  if (!isPlainObject(rawBundle)) {
    throw new BackupError('INVALID_BUNDLE', 'Backup file must be a JSON object', 400)
  }
  if (rawBundle.format !== BUNDLE_FORMAT) {
    throw new BackupError('INVALID_BUNDLE', 'File is not a dsh-config-backup archive', 400)
  }
  if (rawBundle.version !== BUNDLE_VERSION) {
    throw new BackupError('UNSUPPORTED_VERSION', `Unsupported backup version: ${rawBundle.version}`, 400)
  }
  const encrypted = isEncryptedEnvelope(rawBundle)
  const payload = encrypted ? await decryptBundle(rawBundle, passphrase) : rawBundle
  if (!isPlainObject(payload) || payload.format !== BUNDLE_FORMAT || payload.version !== BUNDLE_VERSION) {
    throw new BackupError('INVALID_BUNDLE', 'Decrypted backup payload is malformed', 400)
  }
  return { payload, encrypted }
}

function resolveDesiredConfig(item, current, inherited, expand) {
  const importedOverride = expand(structuredClone(item.override ?? {}))
  let desired = mergeLayers(inherited, importedOverride)
  const redactedPaths = Array.isArray(item.redactedSecretPaths) ? item.redactedSecretPaths : []
  const restored = restorePreservedSecrets(desired, current, redactedPaths)
  desired = restored.value
  return { desired, preservedSecrets: restored.preservedCount, redactedPaths }
}

export async function previewImport(ctx, request = {}) {
  const { payload, encrypted } = await unwrapBundle(request.bundle, request.passphrase)
  const tableMode = request.tableMode === 'replace' ? 'replace' : 'merge'
  const credentialMode = resolveCredentialMode(request, tableMode)
  const shouldExpand = payload.options?.normalizeHome !== false
  const osHome = homedir()
  const expand = value => (shouldExpand ? expandHomePaths(value, osHome) : value)
  const home = resolveDshHome(ctx)

  indexBundle(payload)
  const configMap = new Map()
  for (const row of ctx.configEditor.configuration()) {
    configMap.set(row.entry.options.id, row)
  }

  const configs = []
  for (const item of Array.isArray(payload.configs) ? payload.configs : []) {
    if (!item || typeof item.id !== 'string' || item.id === SELF_ENTRY_ID) continue
    const live = configMap.get(item.id)
    if (!live) {
      configs.push({
        id: item.id,
        name: item.name ?? item.id,
        status: 'uninstalled',
        reason: 'Plugin entry is not installed in this profile',
        changes: [],
        truncated: 0,
        preservedSecrets: 0,
        defaultSelected: false,
      })
      continue
    }
    const current = structuredClone(live.entry.options.config ?? {})
    const { desired, preservedSecrets, redactedPaths } = resolveDesiredConfig(item, current, live.inherited, expand)
    const retiredReason = detectRetiredHostConfig(ctx, live.entry.options.name, desired)
    if (retiredReason) {
      configs.push({
        id: item.id,
        name: live.entry.options.name,
        baseSha256: configHash(live.entry, current, live.inherited),
        status: 'incompatible',
        reason: retiredReason,
        changes: [],
        truncated: 0,
        preservedSecrets,
        redactedCount: redactedPaths.length,
        defaultSelected: false,
      })
      continue
    }
    const schema = schemaOf(live.entry)
    const secretPaths = [
      ...(schema ? collectSecretPaths(schema, current) : []),
      ...(schema ? collectSecretPaths(schema, desired) : []),
      ...redactedPaths,
    ]
    const unchanged = deepEqual(current, desired)
    const isNew = !hasEffectiveOverride(live.override, live.inherited) && !unchanged
    const diff = unchanged ? { changes: [], truncated: 0 } : diffValues(current, desired, secretPaths)
    configs.push({
      id: item.id,
      name: live.entry.options.name,
      baseSha256: configHash(live.entry, current, live.inherited),
      status: unchanged ? 'unchanged' : isNew ? 'new' : 'modified',
      changes: diff.changes,
      truncated: diff.truncated,
      preservedSecrets,
      redactedCount: redactedPaths.length,
      defaultSelected: !unchanged,
    })
  }

  const storageDomain = ctx.get('storageDomain')
  const domains = []
  for (const item of Array.isArray(payload.domains) ? payload.domains : []) {
    if (!item || typeof item.name !== 'string') continue
    const live = storageDomain?.get?.(item.name)
    if (!live) {
      domains.push({
        name: item.name,
        version: item.version ?? 1,
        status: 'uninstalled',
        reason: 'Storage domain is not active in this profile',
        changes: [],
        truncated: 0,
        tableSummary: { added: 0, modified: 0, removed: 0 },
        restartRecommended: false,
        defaultSelected: false,
      })
      continue
    }
    const liveVersion = domainVersion(live)
    const compatibleVersions = live.unit?.descriptor?.compatibleVersions ?? []
    const itemVersion = Number.isInteger(item.version) ? item.version : 1
    if (itemVersion !== liveVersion && !compatibleVersions.includes(itemVersion)) {
      domains.push({
        name: item.name,
        version: itemVersion,
        liveVersion,
        status: 'incompatible',
        reason: `Schema version mismatch (backup v${itemVersion}, host v${liveVersion})`,
        changes: [],
        truncated: 0,
        tableSummary: { added: 0, modified: 0, removed: 0 },
        restartRecommended: false,
        defaultSelected: false,
      })
      continue
    }

    const rule = classifyDomain(item.name) ?? { restartRecommended: true }
    const changes = []
    let truncated = 0
    let hasGlobalDiff = false
    const state = domainState(live, item)
    if (state.hasGlobal) {
      const currentGlobal = state.global
      const partialKeys = Array.isArray(item.partialGlobalKeys) && item.partialGlobalKeys.length > 0 ? item.partialGlobalKeys : null
      const expandedGlobal = expand(structuredClone(item.global))
      const nextGlobal = partialKeys && isPlainObject(currentGlobal) && isPlainObject(expandedGlobal)
        ? { ...structuredClone(currentGlobal), ...pickGlobalKeys(expandedGlobal, partialKeys) }
        : expandedGlobal
      if (!deepEqual(currentGlobal, nextGlobal)) {
        hasGlobalDiff = true
        const gDiff = diffValues(currentGlobal, nextGlobal)
        changes.push(...gDiff.changes.map(entry => ({ ...entry, path: `global.${entry.path}` })))
        truncated += gDiff.truncated
      }
    }

    const beforeTables = state.tables
    const afterTables = {}
    for (const tableName of Object.keys(beforeTables)) {
      afterTables[tableName] = expand(structuredClone(item.tables[tableName]))
    }
    const tDiff = diffTables(beforeTables, afterTables, tableMode)
    const remainingSlots = Math.max(0, 80 - changes.length)
    changes.push(...tDiff.changes.slice(0, remainingSlots))
    truncated += tDiff.truncated + Math.max(0, tDiff.changes.length - remainingSlots)

    const hasTableDiff = tDiff.added > 0 || tDiff.modified > 0 || tDiff.removed > 0
    const unchanged = !hasGlobalDiff && !hasTableDiff
    domains.push({
      name: item.name,
      version: itemVersion,
      hasGlobal: state.hasGlobal,
      baseSha256: domainHash(state),
      plugin: areaForDomain(item.name)?.plugin,
      includedTables: Object.keys(afterTables).toSorted(),
      status: unchanged ? 'unchanged' : 'modified',
      changes,
      truncated,
      tableSummary: { added: tDiff.added, modified: tDiff.modified, removed: tDiff.removed },
      restartRecommended: Boolean(rule.restartRecommended),
      defaultSelected: !unchanged && tDiff.removed === 0,
    })
  }

  const allowedHomeMap = new Map(HOME_FILES.map(spec => [spec.id, spec]))
  const homeFiles = []
  for (const item of Array.isArray(payload.homeFiles) ? payload.homeFiles : []) {
    if (!item || typeof item.id !== 'string' || typeof item.content !== 'string') continue
    const spec = allowedHomeMap.get(item.id)
    if (!spec) continue
    const current = await readOptionalUtf8(join(home, spec.relPath))
    const unchanged = current === item.content
    const diff = unchanged ? { added: 0, removed: 0, lines: [], truncated: 0 } : diffText(current ?? '', item.content)
    homeFiles.push({
      id: spec.id,
      relPath: spec.relPath,
      status: unchanged ? 'unchanged' : current === null ? 'new' : 'modified',
      baseSha256: sha256Hex(current),
      added: diff.added,
      removed: diff.removed,
      lines: diff.lines,
      truncated: diff.truncated,
      defaultSelected: !unchanged,
    })
  }

  const allowedCredMap = new Map(CREDENTIAL_FILES.map(spec => [spec.id, spec]))
  const credentials = []
  for (const item of Array.isArray(payload.credentials) ? payload.credentials : []) {
    if (!item || typeof item.id !== 'string' || typeof item.content !== 'string') continue
    const spec = allowedCredMap.get(item.id)
    if (!spec) continue
    const current = await readOptionalUtf8(join(home, spec.relPath))
    const base = {
      id: spec.id,
      relPath: spec.relPath,
      mode: credentialMode,
      baseSha256: sha256Hex(current),
      currentLines: current ? current.split('\n').length : 0,
      backupLines: item.content.split('\n').length,
      defaultSelected: false,
    }
    try {
      const target = resolveCredentialTarget(spec, current, item.content, credentialMode)
      const unchanged = current === target.content
      credentials.push({
        ...base,
        status: unchanged ? 'unchanged' : current === null ? 'new' : 'modified',
        mergeSummary: target.summary,
        keyDiff: target.keyDiff ?? null,
      })
    } catch {
      credentials.push({
        ...base,
        status: 'incompatible',
        reason: 'Cannot safely merge this credential file',
        mergeSummary: null,
        keyDiff: null,
      })
    }
  }

  const installedDshFsPlugins = await detectInstalledDshFsPlugins(ctx, home)
  const fsRoot = join(home, 'fs')
  const dshFs = []
  const seenDshFs = new Set()
  for (const item of Array.isArray(payload.dshFs) ? payload.dshFs : []) {
    if (!item || typeof item.relPath !== 'string' || typeof item.content !== 'string') continue
    if (seenDshFs.has(item.relPath)) continue
    seenDshFs.add(item.relPath)
    const spec = matchDshFsAllowlist(item.relPath)
    if (!spec) {
      dshFs.push({
        relPath: item.relPath,
        area: typeof item.area === 'string' ? item.area : 'unknown',
        plugin: typeof item.plugin === 'string' ? item.plugin : 'unknown',
        status: 'incompatible',
        reason: 'Path is not allowed by the DSH-FS backup allowlist',
        baseSha256: null,
        added: 0,
        removed: 0,
        lines: [],
        truncated: 0,
        defaultSelected: false,
      })
      continue
    }
    if (!installedDshFsPlugins.has(spec.plugin)) {
      dshFs.push({
        relPath: spec.relPath,
        area: spec.area,
        plugin: spec.plugin,
        status: 'uninstalled',
        reason: `Plugin "${spec.plugin}" is not installed in this profile`,
        baseSha256: null,
        added: 0,
        removed: 0,
        lines: [],
        truncated: 0,
        defaultSelected: false,
      })
      continue
    }
    let targetPath
    try {
      targetPath = await resolveSafeDshFsTarget(fsRoot, spec.relPath)
    } catch (error) {
      dshFs.push({
        relPath: spec.relPath,
        area: spec.area,
        plugin: spec.plugin,
        status: 'incompatible',
        reason: error?.message ?? 'Path escapes ~/.dsh/fs boundary',
        baseSha256: null,
        added: 0,
        removed: 0,
        lines: [],
        truncated: 0,
        defaultSelected: false,
      })
      continue
    }
    const current = await readOptionalUtf8(targetPath)
    const nextContent = shouldExpand ? expandHomePathsInText(item.content, osHome) : item.content
    const unchanged = current === nextContent
    const diff = unchanged ? { added: 0, removed: 0, lines: [], truncated: 0 } : diffText(current ?? '', nextContent)
    dshFs.push({
      relPath: spec.relPath,
      area: spec.area,
      plugin: spec.plugin,
      status: unchanged ? 'unchanged' : current === null ? 'new' : 'modified',
      baseSha256: sha256Hex(current),
      added: diff.added,
      removed: diff.removed,
      lines: diff.lines,
      truncated: diff.truncated,
      defaultSelected: !unchanged,
    })
  }

  const allItems = [...configs, ...domains, ...homeFiles, ...credentials, ...dshFs]
  const summary = {
    total: allItems.length,
    actionable: allItems.filter(i => i.status === 'new' || i.status === 'modified').length,
    unchanged: allItems.filter(i => i.status === 'unchanged').length,
    uninstalled: allItems.filter(i => i.status === 'uninstalled').length,
    incompatible: allItems.filter(i => i.status === 'incompatible').length,
  }

  return {
    meta: {
      reviewId: reviewId(ctx, request.bundle, tableMode, credentialMode),
      exportedAt: payload.exportedAt ?? null,
      source: { profile: payload.source?.profile, platform: payload.source?.platform },
      options: {
        includeSecrets: payload.options?.includeSecrets,
        includeCredentials: payload.options?.includeCredentials,
        normalizeHome: shouldExpand,
      },
      encrypted,
      tableMode,
      credentialMode,
    },
    summary,
    configs,
    domains,
    homeFiles,
    credentials,
    dshFs,
  }
}

export async function prepareReplacement(ctx, request) {
  const { payload } = await unwrapBundle(request.bundle, request.passphrase)
  if (request.tableMode !== 'replace') throw new BackupError('INVALID_MODE', 'Expected replace mode')
  const { selected, source } = checkReview(ctx, request, payload, request.tableMode, resolveCredentialMode(request, request.tableMode), true)
  const configs = new Map()
  const snapshot = await buildExportBundle(ctx, {
    configIds: [...selected('config')],
    domainNames: [...selected('domain')],
    homeFileIds: [...selected('homeFile')],
    dshFsPaths: [...selected('dshFs')],
    normalizeHome: false,
    includeCredentials: false,
    includeSecrets: false,
  }, { configs, source, expand: value => payload.options?.normalizeHome === false ? value : expandHomePaths(value, homedir()) })
  if (snapshot.bytes > 10 * 1024 * 1024) throw new BackupError('SNAPSHOT_TOO_LARGE', 'Select fewer items')
  return { ...snapshot, ...checkCoverage(request, source, snapshot, configs) }
}

export async function applyImport(ctx, request = {}) {
  const { payload } = await unwrapBundle(request.bundle, request.passphrase)
  const tableMode = request.tableMode === 'replace' ? 'replace' : 'merge'
  const credentialMode = resolveCredentialMode(request, tableMode)
  const { selected, hashes } = checkReview(ctx, request, payload, tableMode, credentialMode)
  const shouldExpand = payload.options?.normalizeHome !== false
  const osHome = homedir()
  const expand = value => (shouldExpand ? expandHomePaths(value, osHome) : value)
  const home = resolveDshHome(ctx)

  const selectedConfigs = selected('config')
  const selectedDomains = selected('domain')
  const selectedHomeFiles = selected('homeFile')
  const selectedCredentials = selected('credential')
  const selectedDshFs = selected('dshFs')

  const results = []
  const restartItems = []

  const allowedHomeMap = new Map(HOME_FILES.map(spec => [spec.id, spec]))
  for (const item of Array.isArray(payload.homeFiles) ? payload.homeFiles : []) {
    if (!item || !selectedHomeFiles.has(item.id) || typeof item.content !== 'string') continue
    const spec = allowedHomeMap.get(item.id)
    if (!spec) continue
    try {
      if (sha256Hex(await readOptionalUtf8(join(home, spec.relPath))) !== hashes.get(`homeFile:${spec.id}`)) {
        results.push({ kind: 'homeFile', id: spec.id, status: 'stale', message: STALE_MESSAGE })
        continue
      }
      await writeAtomic(join(home, spec.relPath), item.content, 0o644)
      results.push({ kind: 'homeFile', id: spec.id, status: 'applied' })
      if (spec.id === 'home-patch') restartItems.push(spec.relPath)
    } catch {
      results.push({ kind: 'homeFile', id: spec.id, status: 'failed' })
    }
  }

  for (const item of Array.isArray(payload.configs) ? payload.configs : []) {
    if (!item || !selectedConfigs.has(item.id) || item.id === SELF_ENTRY_ID) continue
    const entry = ctx.configEditor.entries().find(row => row.options.id === item.id)
    if (!entry) {
      results.push({ kind: 'config', id: item.id, status: 'skipped', message: 'Not installed in this profile' })
      continue
    }
    try {
      await ctx.configEditor.edit(entry, (current, inherited) => {
        if (configHash(entry, current ?? {}, inherited) !== hashes.get(`config:${item.id}`)) {
          throw new BackupError('STALE_CONFIG', STALE_MESSAGE)
        }
        const { desired } = resolveDesiredConfig(item, current, inherited, expand)
        return desired
      })
      results.push({ kind: 'config', id: item.id, status: 'applied' })
    } catch (error) {
      results.push({ kind: 'config', id: item.id, status: error?.code === 'STALE_CONFIG' ? 'stale' : 'failed' })
    }
  }

  const storageDomain = ctx.get('storageDomain')
  for (const item of Array.isArray(payload.domains) ? payload.domains : []) {
    if (!item || !selectedDomains.has(item.name)) continue
    const live = storageDomain?.get?.(item.name)
    if (!live) {
      results.push({ kind: 'domain', id: item.name, status: 'skipped', message: 'Domain is not active in this profile' })
      continue
    }
    const liveVersion = domainVersion(live)
    const compatibleVersions = live.unit?.descriptor?.compatibleVersions ?? []
    const itemVersion = Number.isInteger(item.version) ? item.version : 1
    if (itemVersion !== liveVersion && !compatibleVersions.includes(itemVersion)) {
      results.push({ kind: 'domain', id: item.name, status: 'skipped', message: `Version mismatch (backup v${itemVersion}, host v${liveVersion})` })
      continue
    }
    try {
      const state = domainState(live, item)
      if (domainHash(state) !== hashes.get(`domain:${item.name}`)) {
        results.push({ kind: 'domain', id: item.name, status: 'stale', message: STALE_MESSAGE })
        continue
      }
      if (state.hasGlobal && item.global !== undefined) {
        const currentGlobal = state.global
        const partialKeys = Array.isArray(item.partialGlobalKeys) && item.partialGlobalKeys.length > 0 ? item.partialGlobalKeys : null
        const expandedGlobal = expand(structuredClone(item.global))
        const nextGlobal = partialKeys && isPlainObject(currentGlobal) && isPlainObject(expandedGlobal)
          ? { ...structuredClone(currentGlobal), ...pickGlobalKeys(expandedGlobal, partialKeys) }
          : expandedGlobal
        if (!deepEqual(currentGlobal, nextGlobal)) {
          await live.global.set(nextGlobal)
        }
      }
      for (const [tableName, before] of Object.entries(state.tables)) {
        const table = live.table(tableName)
        if (!deepEqual(before, Object.fromEntries(table.entries()))) {
          throw new BackupError('STALE_DOMAIN', STALE_MESSAGE)
        }
        const nextRecords = expand(structuredClone(item.tables[tableName]))
        if (tableMode === 'replace') {
          const toDelete = Object.keys(before).filter(key => !Object.hasOwn(nextRecords, key))
          if (toDelete.length > 0) await table.deleteMany(toDelete)
        }
        for (const [key, value] of Object.entries(nextRecords)) {
          if (!deepEqual(table.get(key), Object.hasOwn(before, key) ? before[key] : undefined)) {
            throw new BackupError('STALE_DOMAIN', STALE_MESSAGE)
          }
          if (!deepEqual(table.get(key), value)) {
            await table.put(key, value)
          }
        }
      }
      results.push({ kind: 'domain', id: item.name, status: 'applied' })
      const rule = classifyDomain(item.name)
      if (rule?.restartRecommended) restartItems.push(item.name)
    } catch (error) {
      results.push({ kind: 'domain', id: item.name, status: error?.code === 'STALE_DOMAIN' ? 'stale' : 'failed' })
    }
  }

  const allowedCredMap = new Map(CREDENTIAL_FILES.map(spec => [spec.id, spec]))
  for (const item of Array.isArray(payload.credentials) ? payload.credentials : []) {
    if (!item || !selectedCredentials.has(item.id) || typeof item.content !== 'string') continue
    const spec = allowedCredMap.get(item.id)
    if (!spec) continue
    try {
      const filePath = join(home, spec.relPath)
      const current = await readOptionalUtf8(filePath)
      if (sha256Hex(current) !== hashes.get(`credential:${spec.id}`)) {
        results.push({ kind: 'credential', id: spec.id, status: 'stale', message: STALE_MESSAGE })
        continue
      }
      const target = resolveCredentialTarget(spec, current, item.content, credentialMode)
      if (target.content !== current) await writeAtomic(filePath, target.content, 0o600)
      results.push({ kind: 'credential', id: spec.id, status: 'applied' })
      restartItems.push(spec.relPath)
    } catch {
      results.push({ kind: 'credential', id: spec.id, status: 'failed' })
    }
  }

  if (selectedDshFs.size > 0 && Array.isArray(payload.dshFs)) {
    const installedDshFsPlugins = await detectInstalledDshFsPlugins(ctx, home)
    const fsRoot = join(home, 'fs')
    const seenDshFs = new Set()
    const pendingByArea = new Map()
    for (const item of payload.dshFs) {
      if (!item || typeof item.relPath !== 'string' || !selectedDshFs.has(item.relPath) || typeof item.content !== 'string') continue
      if (seenDshFs.has(item.relPath)) continue
      seenDshFs.add(item.relPath)
      const spec = matchDshFsAllowlist(item.relPath)
      if (!spec) {
        results.push({ kind: 'dshFs', id: item.relPath, status: 'skipped', message: 'Path is not allowed by the DSH-FS backup allowlist' })
        continue
      }
      if (!installedDshFsPlugins.has(spec.plugin)) {
        results.push({ kind: 'dshFs', id: spec.relPath, status: 'skipped', message: `Plugin "${spec.plugin}" is not installed in this profile` })
        continue
      }
      try {
        const targetPath = await resolveSafeDshFsTarget(fsRoot, spec.relPath)
        const current = await readOptionalUtf8(targetPath)
        if (sha256Hex(current) !== hashes.get(`dshFs:${spec.relPath}`)) {
          results.push({ kind: 'dshFs', id: spec.relPath, status: 'stale', message: STALE_MESSAGE })
          continue
        }
        const nextContent = shouldExpand ? expandHomePathsInText(item.content, osHome) : item.content
        if (nextContent === current) {
          results.push({ kind: 'dshFs', id: spec.relPath, status: 'applied' })
          continue
        }
        let bucket = pendingByArea.get(spec.area)
        if (!bucket) {
          bucket = []
          pendingByArea.set(spec.area, bucket)
        }
        bucket.push({ relPath: spec.relPath, targetPath, content: nextContent })
      } catch {
        results.push({ kind: 'dshFs', id: spec.relPath, status: 'failed' })
      }
    }

    const dshFsBus = globalThis[BUS_KEY]
    for (const [areaId, files] of pendingByArea) {
      const area = areaById(areaId)
      let restoredViaBus = false
      if (dshFsBus && typeof dshFsBus.restoreMount === 'function' && Array.isArray(area?.mountIds)) {
        for (const mountId of area.mountIds) {
          try {
            const outcome = await dshFsBus.restoreMount(mountId, files)
            if (outcome?.supported) {
              restoredViaBus = true
              for (const file of files) {
                results.push({ kind: 'dshFs', id: file.relPath, status: 'applied' })
              }
              break
            }
          } catch {
            restoredViaBus = true
            for (const file of files) {
              results.push({ kind: 'dshFs', id: file.relPath, status: 'failed' })
            }
            break
          }
        }
      }
      if (!restoredViaBus) {
        let wroteAny = false
        for (const file of files) {
          try {
            await writeDshFsAtomic(fsRoot, file.relPath, file.content)
            wroteAny = true
            results.push({ kind: 'dshFs', id: file.relPath, status: 'applied' })
          } catch {
            results.push({ kind: 'dshFs', id: file.relPath, status: 'failed' })
          }
        }
        if (wroteAny) restartItems.push(`dsh-fs:${areaId}`)
      }
    }
  }

  const reported = new Set(results.map(row => `${row.kind}:${row.id}`))
  for (const { kind, id } of request.selection) {
    if (!reported.has(`${kind}:${id}`)) results.push({ kind, id, status: 'skipped' })
  }
  return {
    applied: results.filter(r => r.status === 'applied').length,
    skipped: results.filter(r => r.status === 'skipped').length,
    failed: results.filter(r => r.status === 'failed').length,
    stale: results.filter(r => r.status === 'stale').length,
    restartRecommended: restartItems.length > 0,
    restartItems: [...new Set(restartItems)],
    results,
  }
}
