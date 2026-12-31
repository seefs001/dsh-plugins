import { realpathSync } from 'node:fs'
import { lstat, readdir, readFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, posix, resolve } from 'node:path'
import {
  canonicalizeNearest,
  expandTildePath,
  formatValidationError,
  getDshFsBus,
  getDshHomeDir,
  hasNulByte,
  isProtectedReadOnlyPath,
  isWithinDir,
  safePathSegment,
  writeFileAtomic,
} from './dsh-fs.js'
import { applyReadSelector, formatDirectoryRead, parseReadSelector } from './read-selector.js'
import { DEFAULT_MAX_BYTES, formatSize, truncateHead } from './pi.js'

const DSH_FS_URI_RE = /^dshfs:\/\/(fs|ro|run)(?:\/(.*))?$/u
const HUB_VIRTUAL_PREFIX_RE = /^\/__dsh_hub__\/(fs|ro|run)(?:\/(.*))?$/u
const DAEMON_PROTECTED_SUBPATHS = ['identity.json', 'hub-pin.json', 'pty']
const PROTECTED_DSH_BASENAMES = new Set([
  '_SCHEMA.md',
  '.migrated.json',
  '_created.jsonl',
  'assets.json',
  'annotations.jsonl',
  'decision.json',
])
const MUTATING_TOOL_NAMES = new Set([
  'write',
  'edit',
  'apply_patch',
  'str_replace_editor',
  'write_file',
  'edit_file',
  'delete',
  'delete_file',
  'remove_file',
  'rm',
  'unlink',
])

export function getCoreDshFsService(ctx) {
  if (!ctx) return null
  let service = null
  if (typeof ctx.get === 'function') {
    try {
      service = ctx.get('dshFs') ?? null
    } catch {}
  }
  if (!service && Object.hasOwn(ctx, 'dshFs')) {
    service = ctx['dshFs'] ?? null
  }
  if (!service || typeof service !== 'object') return null
  const bus = getDshFsBus()
  if (service === bus) return null
  const hasCoreMethod = typeof service.handleRemoteRequest === 'function'
    || typeof service.readFile === 'function'
    || typeof service.writeFile === 'function'
    || (typeof service.validateWrite === 'function' && typeof service.registerMount !== 'function')
  return hasCoreMethod ? service : null
}

function normalizePosixPath(rawPath) {
  if (typeof rawPath !== 'string' || rawPath.includes('\0')) return null
  const unified = rawPath.replaceAll('\\', '/')
  const absolute = unified.startsWith('/')
  const parts = unified.split('/')
  const stack = []
  let escapedRoot = false
  for (const part of parts) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      if (stack.length > 0) stack.pop()
      else escapedRoot = true
      continue
    }
    stack.push(part)
  }
  const joined = stack.join('/')
  return { normalized: absolute ? `/${joined}` : joined, escapedRoot }
}

function isPosixWithinRoot(candidatePath, rootPath) {
  if (rootPath === '/') return candidatePath.startsWith('/')
  return candidatePath === rootPath || candidatePath.startsWith(`${rootPath}/`)
}

export function isDshFsUriLike(rawPath) {
  if (typeof rawPath !== 'string') return false
  return rawPath.startsWith('dshfs://') || rawPath.startsWith('/__dsh_hub__/')
}

export function parseDshFsUri(rawUri, { allowAreaRoot = false, sessionId = '' } = {}) {
  if (typeof rawUri !== 'string' || !rawUri) {
    return { ok: false, code: 'DSH_FS_INVALID_URI', message: 'DSH-FS URI must be a non-empty string.' }
  }
  if (rawUri.includes('\0')) {
    return { ok: false, code: 'DSH_FS_INVALID_URI', message: 'DSH-FS URI must not contain NUL bytes.' }
  }
  const match = DSH_FS_URI_RE.exec(rawUri) ?? HUB_VIRTUAL_PREFIX_RE.exec(rawUri)
  if (!match) {
    return {
      ok: false,
      code: 'DSH_FS_INVALID_URI',
      message: 'DSH-FS URI must start with dshfs://fs/, dshfs://ro/, or dshfs://run/.',
    }
  }
  const area = match[1]
  const rawRel = match[2] ?? ''
  const segments = rawRel.replaceAll('\\', '/').split('/')
  const clean = []
  for (const seg of segments) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      return {
        ok: false,
        code: 'DSH_FS_INVALID_URI',
        message: 'DSH-FS URI must not contain parent traversal (..).',
      }
    }
    clean.push(seg)
  }
  if (clean.length === 0 && !allowAreaRoot) {
    return {
      ok: false,
      code: 'DSH_FS_INVALID_URI',
      message: 'DSH-FS URI must address a concrete relative path.',
    }
  }
  const normalizedSession = typeof sessionId === 'string' && sessionId.trim() ? safePathSegment(sessionId, '') : ''
  if (area === 'run' && normalizedSession && clean.length > 0 && clean[0] !== 'scratch' && clean[0] !== 'view' && clean[0] !== normalizedSession) {
    return {
      ok: false,
      code: 'DSH_FS_FORBIDDEN',
      message: 'Cross-session DSH-FS access is not permitted.',
    }
  }
  const relativePath = clean.join('/')
  const isRunWritable = area === 'run' && (
    clean[0] === 'scratch'
    || (clean.length >= 2 && clean[0] !== 'view' && clean[1] === 'scratch')
  )
  return {
    ok: true,
    area,
    relativePath,
    segments: clean,
    writable: area === 'fs' || isRunWritable,
    normalizedUri: relativePath ? `dshfs://${area}/${relativePath}` : `dshfs://${area}/`,
  }
}

export function isProtectedDshFsBasename(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false
  const unified = candidate.replaceAll('\\', '/').replace(/\/+$/u, '')
  const base = posix.basename(unified)
  if (!base) return false
  if (PROTECTED_DSH_BASENAMES.has(base)) return true
  if (base.startsWith('.migrated') && base.endsWith('.json')) return true
  if (base.endsWith('.error.json') || base.endsWith('.conflict.md')) return true
  return false
}

function matchPathUnderAreaRoot(candidatePath, dshRoot) {
  if (typeof candidatePath !== 'string' || typeof dshRoot !== 'string' || !dshRoot) return null
  const normCandidate = normalizePosixPath(candidatePath)
  const normRoot = normalizePosixPath(dshRoot)
  if (!normCandidate || !normRoot || normCandidate.escapedRoot) return null
  for (const area of ['ro', 'fs', 'run']) {
    const areaRoot = `${normRoot.normalized}/${area}`
    if (normCandidate.normalized === areaRoot) {
      return { area, relativePath: '', normalizedUri: `dshfs://${area}/` }
    }
    if (normCandidate.normalized.startsWith(`${areaRoot}/`)) {
      const rel = normCandidate.normalized.slice(areaRoot.length + 1)
      return { area, relativePath: rel, normalizedUri: `dshfs://${area}/${rel}` }
    }
  }
  return null
}

function matchTildeDshPath(rawPath) {
  if (typeof rawPath !== 'string') return null
  const unified = rawPath.replaceAll('\\', '/')
  const match = /^~\/\.dsh\/(ro|fs|run)(?:\/(.*))?$/u.exec(unified)
  if (!match) return null
  const area = match[1]
  const rawRel = match[2] ?? ''
  const parsed = parseDshFsUri(`dshfs://${area}/${rawRel}`, { allowAreaRoot: true })
  return parsed.ok ? parsed : null
}

export function resolveDshFsTarget(rawPath, resolvedPath = '', options = {}) {
  const dshHome = options.dshHome ?? getDshHomeDir()
  const remoteHome = typeof options.remoteHome === 'string' && options.remoteHome ? options.remoteHome : ''

  if (typeof rawPath === 'string' && isDshFsUriLike(rawPath)) {
    const parsed = parseDshFsUri(rawPath, { allowAreaRoot: options.allowAreaRoot === true })
    return { isDshFs: true, explicitUri: true, parsed }
  }

  const tildeMatch = matchTildeDshPath(rawPath)
  if (tildeMatch) {
    return { isDshFs: true, explicitUri: false, parsed: tildeMatch }
  }

  const candidates = []
  if (typeof rawPath === 'string' && rawPath) {
    candidates.push(rawPath)
    const expanded = expandTildePath(rawPath)
    if (expanded !== rawPath) candidates.push(expanded)
  }
  if (typeof resolvedPath === 'string' && resolvedPath && !candidates.includes(resolvedPath)) {
    candidates.push(resolvedPath)
  }

  const roots = [dshHome]
  if (remoteHome) {
    roots.push(posix.join(remoteHome.replaceAll('\\', '/'), '.dsh'))
  }

  for (const candidate of candidates) {
    for (const root of roots) {
      const hit = matchPathUnderAreaRoot(candidate, root)
      if (hit) {
        const parsed = parseDshFsUri(hit.normalizedUri, { allowAreaRoot: true })
        return { isDshFs: true, explicitUri: false, parsed }
      }
    }
  }

  return { isDshFs: false, explicitUri: false, parsed: null }
}

export function checkReadOnlyDshFsViolation(rawPath, resolvedPath = '', options = {}) {
  const dshHome = options.dshHome ?? getDshHomeDir()
  const remoteHome = typeof options.remoteHome === 'string' && options.remoteHome ? options.remoteHome : ''
  const target = resolveDshFsTarget(rawPath, resolvedPath, { dshHome, remoteHome, allowAreaRoot: true })

  if (target.isDshFs) {
    if (!target.parsed.ok) {
      return {
        code: target.parsed.code,
        path: rawPath || resolvedPath,
        hint: target.parsed.message,
      }
    }
    if (target.parsed.area === 'ro') {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: target.parsed.normalizedUri,
        hint: 'Read-only DSH-FS area dshfs://ro/ cannot be modified or deleted.',
      }
    }
    if (!target.parsed.writable) {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: target.parsed.normalizedUri,
        hint: 'Session read-only view under dshfs://run/ cannot be modified or deleted.',
      }
    }
    if (isProtectedDshFsBasename(target.parsed.relativePath)) {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: target.parsed.normalizedUri,
        hint: 'Protected DSH-FS schema, error, or conflict file cannot be modified or deleted.',
      }
    }
    const rel = target.parsed.relativePath
    if (target.parsed.area === 'fs' && (rel.startsWith('memorials/') && rel.includes('/revisions/'))) {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: target.parsed.normalizedUri,
        hint: 'Memorial revision snapshots under dshfs://fs/memorials/ are read-only.',
      }
    }
    return null
  }

  for (const candidate of [rawPath, resolvedPath]) {
    if (typeof candidate !== 'string' || !candidate) continue
    const unified = candidate.replaceAll('\\', '/')
    if (/(?:^|\/)view\/?$/u.test(unified) || /\/\.dsh\/run\/[^/]+\/view(?:\/|$)/u.test(unified)) {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: candidate,
        hint: 'Session read-only view directory cannot be modified or deleted.',
      }
    }
    if (/(?:^|\/)\.dsh\/ro(?:\/|$)/u.test(unified)) {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: candidate,
        hint: 'Read-only host projection root (~/.dsh/ro) cannot be modified or deleted.',
      }
    }
    if (isProtectedDshFsBasename(unified)) {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: candidate,
        hint: 'Protected host schema, error, or conflict file cannot be modified or deleted.',
      }
    }
    if (!hasNulByte(candidate) && isProtectedReadOnlyPath(candidate, dshHome)) {
      return {
        code: 'DSH_FS_READ_ONLY',
        path: candidate,
        hint: 'Host-authoritative read-only projection or schema path cannot be modified or deleted.',
      }
    }
  }
  return null
}

function unwrapPolicyCandidate(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null
  const payload = candidate.payload && typeof candidate.payload === 'object' ? candidate.payload : candidate
  const hasGrant = typeof payload.grantTier === 'string' && payload.grantTier.length > 0
  const hasWritePaths = Array.isArray(payload.writePaths)
  const hasReadOnlyPaths = Array.isArray(payload.readOnlyPaths)
  if (!hasGrant && !hasWritePaths && !hasReadOnlyPaths) return null
  return payload
}

export function resolveExecutionPolicy(ctx, exec, fallbackWorkspaceRoot = '') {
  const session = exec?.agent?.session ?? exec?.session ?? null
  const header = session?.header ?? null
  const candidates = [
    exec?.policyEnvelope,
    exec?.executionPolicy,
    exec?.policy,
    exec?.host?.policyEnvelope,
    exec?.host?.executionPolicy,
    exec?.environment?.policyEnvelope,
    exec?.environment?.executionPolicy,
    exec?.agent?.policyEnvelope,
    exec?.agent?.executionPolicy,
    session?.policyEnvelope,
    session?.executionPolicy,
    session?.metadata?.policyEnvelope,
    session?.metadata?.executionPolicy,
    header?.policyEnvelope,
    header?.executionPolicy,
    header?.metadata?.policyEnvelope,
    header?.metadata?.executionPolicy,
  ]

  const sessionId = typeof session?.id === 'string' ? session.id : ''
  const wsReg = typeof ctx?.get === 'function' ? ctx.get('workspaceRegistry') : null
  if (wsReg && sessionId) {
    try {
      const ws = typeof wsReg.resolveBySession === 'function'
        ? wsReg.resolveBySession(sessionId)
        : (typeof wsReg.list === 'function'
          ? wsReg.list().find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
          : null)
      if (ws) {
        candidates.push(ws.policyEnvelope, ws.executionPolicy, ws.metadata?.policyEnvelope, ws.metadata?.executionPolicy)
        if (ws.defaultEnvironmentId && typeof wsReg.environments?.get === 'function') {
          const env = wsReg.environments.get(ws.defaultEnvironmentId)
          if (env) {
            candidates.push(env.policyEnvelope, env.executionPolicy, env.metadata?.policyEnvelope, env.metadata?.executionPolicy)
          }
        }
      }
    } catch {}
  }

  for (const candidate of candidates) {
    const unwrapped = unwrapPolicyCandidate(candidate)
    if (!unwrapped) continue
    const workspaceRoot = typeof unwrapped.workspaceRoot === 'string' && unwrapped.workspaceRoot
      ? unwrapped.workspaceRoot
      : fallbackWorkspaceRoot
    return { ...unwrapped, ...(workspaceRoot ? { workspaceRoot } : {}) }
  }
  return null
}

export function evaluatePolicyPathAccess(policy, targetPath, mode, daemonHomeDir) {
  if (!policy || typeof policy !== 'object') {
    return { allowed: true, normalizedPath: targetPath, matchedRoot: '' }
  }
  if (typeof targetPath !== 'string' || targetPath.includes('\0')) {
    return { allowed: false, reason: 'null_byte' }
  }
  if (typeof policy.expiresAtMs === 'number' && Number.isFinite(policy.expiresAtMs) && policy.expiresAtMs > 0 && Date.now() > policy.expiresAtMs) {
    return { allowed: false, reason: 'policy_expired', normalizedPath: targetPath }
  }

  if (isDshFsUriLike(targetPath)) {
    const parsed = parseDshFsUri(targetPath, { allowAreaRoot: mode === 'read' })
    if (!parsed.ok) {
      return { allowed: false, reason: 'path_traversal' }
    }
    if (mode === 'write' && !parsed.writable) {
      return { allowed: false, reason: 'remote_dshfs_ro_immutable', normalizedPath: parsed.normalizedUri }
    }
    if (mode === 'write' && policy.grantTier === 'read_only') {
      return { allowed: false, reason: 'read_only_grant', normalizedPath: parsed.normalizedUri }
    }
    return { allowed: true, normalizedPath: parsed.normalizedUri, matchedRoot: `dshfs://${parsed.area}` }
  }

  const workspaceRootRaw = typeof policy.workspaceRoot === 'string' ? policy.workspaceRoot : ''
  let workspaceRoot = ''
  if (workspaceRootRaw) {
    const normalizedWorkspace = normalizePosixPath(workspaceRootRaw)
    if (!normalizedWorkspace || normalizedWorkspace.escapedRoot || !normalizedWorkspace.normalized.startsWith('/')) {
      return { allowed: false, reason: 'outside_workspace' }
    }
    workspaceRoot = normalizedWorkspace.normalized
  }

  const unifiedTarget = targetPath.replaceAll('\\', '/')
  const rawCombined = unifiedTarget.startsWith('/')
    ? unifiedTarget
    : (workspaceRoot ? `${workspaceRoot}/${unifiedTarget}` : unifiedTarget)
  const resolvedTarget = normalizePosixPath(rawCombined)
  if (!resolvedTarget) {
    return { allowed: false, reason: 'null_byte' }
  }
  if (resolvedTarget.escapedRoot) {
    return { allowed: false, reason: 'path_traversal', normalizedPath: resolvedTarget.normalized }
  }
  const normalizedTarget = resolvedTarget.normalized

  if (typeof daemonHomeDir === 'string' && daemonHomeDir) {
    const normalizedDaemonHome = normalizePosixPath(daemonHomeDir)
    if (normalizedDaemonHome && normalizedDaemonHome.normalized.startsWith('/')) {
      for (const protectedSub of DAEMON_PROTECTED_SUBPATHS) {
        const protectedRoot = `${normalizedDaemonHome.normalized}/${protectedSub}`
        if (isPosixWithinRoot(normalizedTarget, protectedRoot)) {
          return { allowed: false, reason: 'protected_daemon_state', normalizedPath: normalizedTarget }
        }
      }
    }
  }

  if (workspaceRoot && !isPosixWithinRoot(normalizedTarget, workspaceRoot)) {
    return { allowed: false, reason: 'outside_workspace', normalizedPath: normalizedTarget }
  }

  if (mode === 'read') {
    return { allowed: true, normalizedPath: normalizedTarget, matchedRoot: workspaceRoot }
  }

  if (policy.grantTier === 'read_only') {
    return { allowed: false, reason: 'read_only_grant', normalizedPath: normalizedTarget }
  }

  if (Array.isArray(policy.readOnlyPaths)) {
    for (const rawRo of policy.readOnlyPaths) {
      if (typeof rawRo !== 'string' || !rawRo) continue
      const unifiedRo = rawRo.replaceAll('\\', '/')
      const roCombined = unifiedRo.startsWith('/') ? unifiedRo : (workspaceRoot ? `${workspaceRoot}/${unifiedRo}` : unifiedRo)
      const roResolved = normalizePosixPath(roCombined)
      if (roResolved && !roResolved.escapedRoot && isPosixWithinRoot(normalizedTarget, roResolved.normalized)) {
        return { allowed: false, reason: 'outside_write_paths', normalizedPath: normalizedTarget }
      }
    }
  }

  if (Array.isArray(policy.writePaths)) {
    for (const rawWriteRoot of policy.writePaths) {
      if (typeof rawWriteRoot !== 'string' || !rawWriteRoot) continue
      const unifiedWrite = rawWriteRoot.replaceAll('\\', '/')
      const writeCombined = unifiedWrite.startsWith('/')
        ? unifiedWrite
        : (workspaceRoot ? `${workspaceRoot}/${unifiedWrite}` : unifiedWrite)
      const writeResolved = normalizePosixPath(writeCombined)
      if (!writeResolved || writeResolved.escapedRoot) continue
      if (workspaceRoot && !isPosixWithinRoot(writeResolved.normalized, workspaceRoot)) continue
      if (isPosixWithinRoot(normalizedTarget, writeResolved.normalized)) {
        return { allowed: true, normalizedPath: normalizedTarget, matchedRoot: writeResolved.normalized }
      }
    }
    return { allowed: false, reason: 'outside_write_paths', normalizedPath: normalizedTarget }
  }

  return { allowed: true, normalizedPath: normalizedTarget, matchedRoot: workspaceRoot }
}

export function policyDenialToEnvelope(decision, policy, fallbackPath) {
  const path = decision.normalizedPath ?? fallbackPath
  const reasonHints = {
    null_byte: 'Target path contains a NUL byte.',
    path_traversal: 'Target path escapes the authorized root.',
    outside_workspace: 'Target path is outside the authorized workspace root.',
    read_only_grant: 'Session execution policy has grantTier "read_only"; writes are denied.',
    outside_write_paths: 'Target path is outside the authorized writePaths allowlist.',
    protected_daemon_state: 'Protected daemon state path cannot be accessed.',
    remote_dshfs_ro_immutable: 'Read-only DSH-FS area dshfs://ro/ cannot be modified.',
    policy_expired: 'ExecutionPolicyEnvelope has expired.',
  }
  const code = decision.reason === 'remote_dshfs_ro_immutable'
    ? 'DSH_FS_READ_ONLY'
    : (decision.reason === 'policy_expired' ? 'POLICY_EXPIRED' : 'POLICY_DENIED')
  return {
    code,
    reason: decision.reason,
    path,
    hint: reasonHints[decision.reason] ?? 'Write blocked by ExecutionPolicyEnvelope.',
    ...(Array.isArray(policy?.writePaths) && decision.reason === 'outside_write_paths' ? { allowed: [...policy.writePaths] } : {}),
  }
}

function canonicalizeNearestSync(candidate) {
  if (hasNulByte(candidate)) throw new Error('Invalid path containing NUL byte')
  const abs = resolve(candidate)
  const trailing = []
  let cursor = abs
  for (;;) {
    try {
      const real = realpathSync(cursor)
      return trailing.length === 0 ? real : join(real, ...trailing.toReversed())
    } catch {
      const parent = dirname(cursor)
      if (parent === cursor) return abs
      trailing.push(basename(cursor))
      cursor = parent
    }
  }
}

function validateRunSessionScope(parsed, sessionId) {
  if (parsed.area !== 'run') return { ok: true, safeSession: '' }
  const safeSession = typeof sessionId === 'string' && sessionId.trim() ? safePathSegment(sessionId, '') : ''
  const parts = parsed.relativePath ? parsed.relativePath.split('/').filter(Boolean) : []
  if (!safeSession) {
    return { ok: false, message: `Session scope is required for dshfs://run/ access: ${parsed.normalizedUri}` }
  }
  if (parts.length > 0 && parts[0] !== 'scratch' && parts[0] !== 'view' && parts[0] !== safeSession) {
    return { ok: false, message: `Cross-session DSH-FS access denied: ${parsed.normalizedUri}` }
  }
  return { ok: true, safeSession }
}

export function resolveHubPathForDshFs(parsed, sessionId = '', dshHome = getDshHomeDir()) {
  const areaRoot = join(dshHome, parsed.area)
  let effectiveRoot = areaRoot
  let rel = parsed.relativePath
  if (parsed.area === 'run') {
    const scopeCheck = validateRunSessionScope(parsed, sessionId)
    if (!scopeCheck.ok) {
      throw Object.assign(new Error(scopeCheck.message), { code: 'DSH_FS_FORBIDDEN' })
    }
    const safeSession = scopeCheck.safeSession
    effectiveRoot = join(areaRoot, safeSession)
    if (rel) {
      const parts = rel.split('/').filter(Boolean)
      rel = parts[0] === 'scratch' || parts[0] === 'view' ? parts.join('/') : parts.slice(1).join('/')
    }
  }
  const target = rel ? resolve(effectiveRoot, rel) : resolve(effectiveRoot)
  const canonicalRoot = canonicalizeNearestSync(effectiveRoot)
  const canonicalTarget = canonicalizeNearestSync(target)
  if (!isWithinDir(canonicalRoot, canonicalTarget)) {
    throw Object.assign(new Error(`DSH-FS path escapes area root: ${parsed.normalizedUri}`), {
      code: 'DSH_FS_FORBIDDEN',
    })
  }
  return { areaRoot: canonicalRoot, target: canonicalTarget }
}

function getMachineIdFromExec(exec, remoteInfo) {
  return exec?.host?.machineId
    ?? remoteInfo?.machineId
    ?? exec?.agent?.session?.machineId
    ?? exec?.agent?.session?.header?.machineId
    ?? exec?.host?.id
    ?? 'local'
}

export async function readViaCoreDshFs(ctx, parsed, { exec, remoteInfo, offset, limit } = {}) {
  const dshFs = getCoreDshFsService(ctx)
  const sessionId = exec?.agent?.session?.id ?? ''
  const machineId = getMachineIdFromExec(exec, remoteInfo)
  const uri = parsed.normalizedUri

  if (parsed.area === 'run') {
    const scopeCheck = validateRunSessionScope(parsed, sessionId)
    if (!scopeCheck.ok) {
      throw new Error(formatValidationError({ code: 'DSH_FS_FORBIDDEN', path: uri, hint: scopeCheck.message }))
    }
  }

  if (dshFs) {
    if (typeof dshFs.handleRemoteRequest === 'function') {
      const statRes = await dshFs.handleRemoteRequest(machineId, sessionId, { method: 'dshfs.stat', uri })
      if (statRes?.ok === false) {
        if (statRes.code === 'DSH_FS_NOT_FOUND') {
          throw Object.assign(new Error(`ENOENT: no such file or directory, open '${uri}'`), { code: 'ENOENT' })
        }
        throw new Error(formatValidationError({ code: statRes.code, path: uri, hint: statRes.message }))
      }
      if (statRes?.ok === true && statRes.exists === false) {
        throw Object.assign(new Error(`ENOENT: no such file or directory, open '${uri}'`), { code: 'ENOENT' })
      }
      if (statRes?.ok === true && statRes.kind === 'directory') {
        const listRes = await dshFs.handleRemoteRequest(machineId, sessionId, { method: 'dshfs.list', uri })
        if (listRes?.ok === false) {
          throw new Error(formatValidationError({ code: listRes.code, path: uri, hint: listRes.message }))
        }
        const entries = (listRes?.entries ?? []).map(item => ({
          name: item.name,
          type: item.kind === 'directory' ? 'directory' : 'file',
        }))
        return { kind: 'directory', entries, uri }
      }
      const readRes = await dshFs.handleRemoteRequest(machineId, sessionId, {
        method: 'dshfs.read',
        uri,
        ...(offset !== undefined ? { offset } : {}),
        ...(limit !== undefined ? { limit } : {}),
      })
      if (readRes?.ok === false) {
        if (readRes.code === 'DSH_FS_NOT_FOUND') {
          throw Object.assign(new Error(`ENOENT: no such file, open '${uri}'`), { code: 'ENOENT' })
        }
        throw new Error(formatValidationError({ code: readRes.code, path: uri, hint: readRes.message }))
      }
      return {
        kind: 'file',
        content: typeof readRes?.content === 'string' ? readRes.content : '',
        rev: readRes?.rev,
        uri,
      }
    }

    if (typeof dshFs.stat === 'function') {
      const info = await dshFs.stat(uri, { machineId, sessionId })
      if (info && info.exists === false) {
        throw Object.assign(new Error(`ENOENT: no such file, open '${uri}'`), { code: 'ENOENT' })
      }
      if (info && (info.kind === 'directory' || info.type === 'directory') && typeof dshFs.listDir === 'function') {
        const rawEntries = await dshFs.listDir(uri, { machineId, sessionId })
        const entries = (Array.isArray(rawEntries) ? rawEntries : []).map(item => ({
          name: typeof item === 'string' ? item : item.name,
          type: typeof item === 'string' ? 'file' : (item.kind === 'directory' || item.type === 'directory' ? 'directory' : 'file'),
        }))
        return { kind: 'directory', entries, uri }
      }
    }
    if (typeof dshFs.readFile === 'function') {
      const raw = await dshFs.readFile(uri, { machineId, sessionId, offset, limit })
      const content = typeof raw === 'string'
        ? raw
        : (Buffer.isBuffer(raw) ? raw.toString('utf8') : (typeof raw?.content === 'string' ? raw.content : ''))
      return { kind: 'file', content, rev: raw?.rev, uri }
    }
  }

  const { areaRoot, target } = resolveHubPathForDshFs(parsed, sessionId)
  const canonical = await canonicalizeNearest(target)
  if (!isWithinDir(await canonicalizeNearest(areaRoot), canonical)) {
    throw new Error(formatValidationError({ code: 'DSH_FS_FORBIDDEN', path: uri, hint: 'Path escapes DSH-FS area root.' }))
  }
  const info = await lstat(canonical)
  if (info.isDirectory()) {
    const rawEntries = await readdir(canonical, { withFileTypes: true })
    return {
      kind: 'directory',
      entries: rawEntries.map(entry => ({
        name: entry.name,
        type: entry.isDirectory() ? 'directory' : (entry.isFile() ? 'file' : 'other'),
      })),
      uri,
    }
  }
  const content = await readFile(canonical, 'utf8')
  return { kind: 'file', content, uri }
}

export async function writeViaCoreDshFs(ctx, parsed, text, { exec, remoteInfo, beforeText = null, expectedRev, cwd = '' } = {}) {
  const uri = parsed.normalizedUri
  const roViolation = checkReadOnlyDshFsViolation(uri, '', { remoteHome: remoteInfo?.home })
  if (roViolation) {
    return { committedFile: null, commitReceipt: null, interceptedError: roViolation }
  }
  const policy = resolveExecutionPolicy(ctx, exec, cwd)
  if (policy) {
    const decision = evaluatePolicyPathAccess(policy, uri, 'write', remoteInfo?.daemonHomeDir)
    if (!decision.allowed) {
      return {
        committedFile: null,
        commitReceipt: null,
        interceptedError: policyDenialToEnvelope(decision, policy, uri),
      }
    }
  }

  const dshFs = getCoreDshFsService(ctx)
  const sessionId = exec?.agent?.session?.id ?? ''
  const machineId = getMachineIdFromExec(exec, remoteInfo)

  if (parsed.area === 'run') {
    const scopeCheck = validateRunSessionScope(parsed, sessionId)
    if (!scopeCheck.ok) {
      return {
        committedFile: null,
        commitReceipt: null,
        interceptedError: {
          code: 'DSH_FS_FORBIDDEN',
          path: uri,
          hint: scopeCheck.message,
        },
      }
    }
  }

  const bus = getDshFsBus()
  const { areaRoot, target } = resolveHubPathForDshFs(parsed, sessionId)
  const canonicalArea = await canonicalizeNearest(areaRoot)
  const canonicalPath = await canonicalizeNearest(target)
  if (!isWithinDir(canonicalArea, canonicalPath)) {
    return {
      committedFile: null,
      commitReceipt: null,
      interceptedError: { code: 'DSH_FS_FORBIDDEN', path: uri, hint: 'Path escapes DSH-FS area root.' },
    }
  }
  const hasBusMount = typeof bus.resolveHandler === 'function' && Boolean(bus.resolveHandler(canonicalPath) ?? bus.resolveHandler(target))

  if (dshFs) {
    if (typeof dshFs.validateWrite === 'function') {
      const validation = await dshFs.validateWrite(uri, text, expectedRev)
      if (validation && validation.ok === false) {
        return {
          committedFile: null,
          commitReceipt: null,
          interceptedError: {
            code: validation.code ?? 'DSH_FS_VALIDATION_FAILED',
            path: uri,
            hint: validation.message ?? 'DSH-FS write rejected.',
            ...(Array.isArray(validation.allowed) ? { allowed: [...validation.allowed] } : {}),
            ...(validation.latestRev !== undefined ? { currentRev: validation.latestRev } : {}),
          },
        }
      }
    }
    if (!hasBusMount && typeof dshFs.writeFile === 'function') {
      const writeRes = await dshFs.writeFile(uri, text, { expectedRev, sessionId, machineId })
      if (writeRes && writeRes.ok === false) {
        return {
          committedFile: null,
          commitReceipt: null,
          interceptedError: {
            code: writeRes.code ?? 'DSH_FS_VALIDATION_FAILED',
            path: uri,
            hint: writeRes.message ?? 'DSH-FS write rejected.',
            ...(Array.isArray(writeRes.allowed) ? { allowed: [...writeRes.allowed] } : {}),
            ...(writeRes.latestRev !== undefined ? { currentRev: writeRes.latestRev } : {}),
          },
        }
      }
      const rev = writeRes?.committedRev ?? writeRes?.rev
      const reportPath = remoteInfo ? uri : canonicalPath
      return {
        committedFile: { path: reportPath, text, normalized: false },
        commitReceipt: rev !== undefined ? { canonicalPath: reportPath, rev } : { canonicalPath: reportPath },
        interceptedError: null,
      }
    }
    if (!hasBusMount && typeof dshFs.handleRemoteRequest === 'function') {
      const writeRes = await dshFs.handleRemoteRequest(machineId, sessionId, {
        method: 'dshfs.write',
        uri,
        content: text,
        ...(expectedRev !== undefined ? { expectedRev } : {}),
        mode: beforeText === null ? 'create' : 'update',
      })
      if (writeRes?.ok === false) {
        return {
          committedFile: null,
          commitReceipt: null,
          interceptedError: {
            code: writeRes.code ?? 'DSH_FS_VALIDATION_FAILED',
            path: uri,
            hint: writeRes.message ?? 'DSH-FS write rejected.',
            ...(Array.isArray(writeRes.allowed) ? { allowed: [...writeRes.allowed] } : {}),
            ...(writeRes.latestRev !== undefined ? { currentRev: writeRes.latestRev } : {}),
          },
        }
      }
      const committedUri = writeRes?.uri ?? uri
      const rev = writeRes?.committedRev
      const reportPath = remoteInfo ? committedUri : canonicalPath
      return {
        committedFile: { path: reportPath, text, normalized: false },
        commitReceipt: rev !== undefined ? { canonicalPath: reportPath, rev } : { canonicalPath: reportPath },
        interceptedError: null,
      }
    }
    if (!hasBusMount && typeof dshFs.commitWrite === 'function') {
      const committed = await dshFs.commitWrite(uri, text, expectedRev)
      const rev = committed?.committedRev
      const reportPath = remoteInfo ? uri : canonicalPath
      return {
        committedFile: { path: reportPath, text, normalized: false },
        commitReceipt: rev !== undefined ? { canonicalPath: reportPath, rev } : { canonicalPath: reportPath },
        interceptedError: null,
      }
    }
  }

  const validation = await bus.validateWrite({
    path: target,
    canonicalPath,
    beforeText,
    afterText: text,
    sessionId,
    cwd: canonicalArea,
  })
  if (validation && validation.ok === false) {
    return {
      committedFile: null,
      commitReceipt: null,
      interceptedError: validation.error ?? { code: 'DSH_FS_VALIDATION_FAILED', path: canonicalPath },
    }
  }
  const finalText = typeof validation?.normalizedText === 'string' ? validation.normalizedText : text
  const finalPath = typeof validation?.canonicalPath === 'string' ? validation.canonicalPath : canonicalPath
  await writeFileAtomic(finalPath, finalText)
  const committed = await bus.commitWrite({
    path: target,
    canonicalPath: finalPath,
    beforeText,
    afterText: finalText,
    sessionId,
    cwd: canonicalArea,
    validation,
  })
  if (committed?.ok === false) {
    const err = committed.error
    const currentRev = err?.currentRev ?? committed.currentRev
    return {
      committedFile: null,
      commitReceipt: null,
      interceptedError: {
        path: finalPath,
        code: committed.code ?? (currentRev == null ? 'commit_rejected' : 'rev_conflict'),
        ...(typeof err === 'string' ? { hint: err } : err),
        ...(currentRev == null ? {} : { currentRev }),
        ok: false,
      },
    }
  }
  const extra = { ...validation?.receipt, ...committed?.receipt }
  const reportPath = remoteInfo ? uri : finalPath
  return {
    committedFile: { path: reportPath, text: finalText, normalized: text !== finalText },
    commitReceipt: { canonicalPath: reportPath, ...extra },
    interceptedError: null,
  }
}

function resolveDshFsToolParsed(rawPath, { parsed, remoteInfo } = {}) {
  if (parsed && typeof parsed === 'object') return parsed
  const target = resolveDshFsTarget(rawPath, '', {
    remoteHome: remoteInfo?.home,
    allowAreaRoot: true,
  })
  if (target.isDshFs && target.parsed) return target.parsed
  return parseDshFsUri(rawPath, { allowAreaRoot: true })
}

export async function executeDshFsReadTool(ctx, input, { exec, remoteInfo, parsed: providedParsed } = {}) {
  const rawInput = typeof input.path === 'string' ? input.path : ''
  const selectorParsed = parseReadSelector(rawInput)
  const baseUri = selectorParsed.selector.kind !== 'none' ? selectorParsed.basePath : rawInput
  const parsed = resolveDshFsToolParsed(baseUri, {
    parsed: selectorParsed.selector.kind === 'none' ? providedParsed : undefined,
    remoteInfo,
  })
  if (!parsed.ok) {
    return {
      isError: true,
      content: [{ type: 'text', text: formatValidationError({ code: parsed.code, path: rawInput, hint: parsed.message }) }],
    }
  }
  const data = await readViaCoreDshFs(ctx, parsed, {
    exec,
    remoteInfo,
    offset: input.offset,
    limit: input.limit,
  })
  let resolvedPath = parsed.normalizedUri
  if (!remoteInfo) {
    try {
      resolvedPath = resolveHubPathForDshFs(parsed, exec?.agent?.session?.id ?? '').target
    } catch {}
  }
  if (data.kind === 'directory') {
    const listed = formatDirectoryRead(rawInput, resolvedPath, data.entries)
    return {
      content: listed.content,
      details: undefined,
      meta: listed.meta,
      structuredContent: listed.content[0].text,
      resolvedPath,
    }
  }
  const buffer = Buffer.from(data.content, 'utf8')
  if (selectorParsed.selector.kind !== 'none') {
    const applied = applyReadSelector(buffer, selectorParsed.selector, resolvedPath)
    if (applied.isError) return applied
    return {
      content: applied.content,
      details: applied.truncation ? { truncation: applied.truncation } : undefined,
      structuredContent: applied.content[0]?.text ?? '',
      selectorTarget: { path: resolvedPath, displayPath: baseUri, firstLine: applied.firstLine ?? 1 },
      readBuffer: buffer,
      resolvedPath,
    }
  }
  const startLine = Number.isInteger(input.offset) && input.offset >= 1 ? input.offset - 1 : 0
  const startLineDisplay = startLine + 1
  const allLines = data.content.split('\n')
  const totalFileLines = allLines.length
  if (startLine >= totalFileLines && data.content.length > 0) {
    throw new Error(`Offset ${input.offset} is beyond end of file (${totalFileLines} lines total)`)
  }
  const endLine = input.limit === undefined ? undefined : Math.min(startLine + input.limit, totalFileLines)
  const truncation = truncateHead(allLines.slice(startLine, endLine).join('\n'))
  let outputText = truncation.content
  let details
  if (truncation.truncated) {
    const endLineDisplay = startLineDisplay + truncation.outputLines - 1
    const nextOffset = endLineDisplay + 1
    outputText += truncation.truncatedBy === 'lines'
      ? `\n\n[Showing lines ${startLineDisplay}-${endLineDisplay} of ${totalFileLines}. Use offset=${nextOffset} to continue.]`
      : `\n\n[Showing lines ${startLineDisplay}-${endLineDisplay} of ${totalFileLines} (${formatSize(DEFAULT_MAX_BYTES)} limit). Use offset=${nextOffset} to continue.]`
    details = { truncation }
  } else if (input.limit !== undefined && startLine + input.limit < totalFileLines) {
    const remaining = totalFileLines - (startLine + input.limit)
    outputText += `\n\n[${remaining} more lines in file. Use offset=${startLine + input.limit + 1} to continue.]`
  }
  return {
    content: [{ type: 'text', text: outputText }],
    details,
    structuredContent: outputText,
    readBuffer: buffer,
    resolvedPath,
  }
}

export async function executeDshFsListTool(ctx, input, { exec, remoteInfo, parsed: providedParsed } = {}) {
  const rawInput = typeof input.path === 'string' ? input.path : ''
  const parsed = resolveDshFsToolParsed(rawInput, { parsed: providedParsed, remoteInfo })
  if (!parsed.ok) {
    return {
      isError: true,
      content: [{ type: 'text', text: formatValidationError({ code: parsed.code, path: rawInput, hint: parsed.message }) }],
    }
  }
  const data = await readViaCoreDshFs(ctx, parsed, { exec, remoteInfo })
  if (data.kind !== 'directory') {
    throw new Error(`Not a directory: ${parsed.normalizedUri}`)
  }
  const effectiveLimit = Math.max(1, Math.floor(input.limit ?? 500))
  const sorted = data.entries
    .map(entry => (entry.type === 'directory' ? `${entry.name}/` : entry.name))
    .toSorted((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
  const sliced = sorted.slice(0, effectiveLimit)
  const text = sliced.length === 0 ? '(empty directory)' : sliced.join('\n')
  return {
    content: [{ type: 'text', text }],
    details: sorted.length > effectiveLimit ? { entryLimitReached: effectiveLimit } : undefined,
    listedPaths: sliced,
    listedTotal: sorted.length,
  }
}

const BASH_WRITE_OP_RE = /(?:^|[;&|(\n]\s*|\s)(?:rm|rmdir|unlink|mv|cp|tee|truncate|touch|mkdir|chmod|chown|install|dd)\b|(?<![=->])(?:[0-9]+|&)?(?:>>|>(?!>)\|?)(?!&)(?!\s*\/dev\/null(?:[\s;&|)]|$))|\bsed\s+(?:-[A-Za-z]*i|--in-place)\b|\bperl\s+-[A-Za-z]*i\b/u
const BASH_SUBSHELL_C_RE = /(?:^|[;&|(\n\s])(?:\/[^\s"'=]*\/)?(?:sh|bash|zsh|dash|ksh)\s+(?:-[A-Za-z]*c|--command)\s+/gu
const BASH_RO_TARGET_RE = /dshfs:\/\/ro(?:\/|\b)|\/__dsh_hub__\/ro(?:\/|\b)|(?:^|[\s"'=])(?:~|\/[^\s"'=]*)\/\.dsh\/ro(?:\/|[\s"';&|]|$)|(?:^|[\s"'=])(?:~|\/[^\s"'=]*)\/\.dsh\/run\/[^/\s"'=]+\/view(?:\/|[\s"';&|]|$)|(?:^|[\s"'=/])(?:_SCHEMA\.md|[^\s"'=/]+\.error\.json|[^\s"'=/]+\.conflict\.md)(?:[\s"';&|]|$)/u

function stripShellQuotedAndHeredocs(command) {
  let out = ''
  let i = 0
  const n = command.length
  const pendingHeredocs = []
  let inSingle = false
  let inDouble = false
  while (i < n) {
    const ch = command[i]
    if (!inSingle && !inDouble && ch === '\n') {
      out += '\n'
      i += 1
      while (pendingHeredocs.length > 0 && i < n) {
        const delim = pendingHeredocs.shift()
        while (i < n) {
          const lineEnd = command.indexOf('\n', i)
          const nextIdx = lineEnd === -1 ? n : lineEnd + 1
          const line = command.slice(i, lineEnd === -1 ? n : lineEnd).replace(/^\t+/u, '')
          i = nextIdx
          if (line === delim) break
        }
      }
      continue
    }
    if (inSingle) {
      if (ch === "'") {
        inSingle = false
        out += "'"
      }
      i += 1
      continue
    }
    if (inDouble) {
      if (ch === '\\' && i + 1 < n) {
        i += 2
        continue
      }
      if (ch === '"') {
        inDouble = false
        out += '"'
      }
      i += 1
      continue
    }
    if (ch === '\\' && i + 1 < n) {
      out += ' '
      i += 2
      continue
    }
    if (ch === "'") {
      inSingle = true
      out += "'"
      i += 1
      continue
    }
    if (ch === '"') {
      inDouble = true
      out += '"'
      i += 1
      continue
    }
    if (ch === '<' && command[i + 1] === '<' && command[i + 2] !== '<') {
      const stripTabs = command[i + 2] === '-'
      let j = i + (stripTabs ? 3 : 2)
      while (j < n && (command[j] === ' ' || command[j] === '\t')) j += 1
      let delim = ''
      if (j < n && (command[j] === "'" || command[j] === '"')) {
        const q = command[j]
        j += 1
        const start = j
        while (j < n && command[j] !== q && command[j] !== '\n') j += 1
        delim = command.slice(start, j)
        if (j < n && command[j] === q) j += 1
      } else {
        const start = j
        while (j < n && !/[\s;&|<>()]/u.test(command[j])) j += 1
        delim = command.slice(start, j).replaceAll('\\', '')
      }
      if (delim) pendingHeredocs.push(delim)
      out += '<< '
      i = j
      continue
    }
    out += ch
    i += 1
  }
  return out
}

function extractSubshellCommandStrings(command) {
  const results = []
  const n = command.length
  let i = 0
  let inSingle = false
  let inDouble = false
  let unquotedPrefix = ''
  while (i < n) {
    const ch = command[i]
    if (inSingle) {
      if (ch === "'") inSingle = false
      i += 1
      continue
    }
    if (inDouble) {
      if (ch === '\\' && i + 1 < n) {
        i += 2
        continue
      }
      if (ch === '"') inDouble = false
      i += 1
      continue
    }
    if (ch === '\\' && i + 1 < n) {
      unquotedPrefix += ' '
      i += 2
      continue
    }
    if (ch === "'" || ch === '"') {
      const q = ch
      let j = i + 1
      let inner = ''
      while (j < n) {
        const c = command[j]
        if (q === '"' && c === '\\' && j + 1 < n) {
          inner += command[j + 1]
          j += 2
          continue
        }
        if (c === q) break
        inner += c
        j += 1
      }
      BASH_SUBSHELL_C_RE.lastIndex = 0
      let matched = false
      for (const m of unquotedPrefix.matchAll(BASH_SUBSHELL_C_RE)) {
        if (m.index + m[0].length === unquotedPrefix.length) {
          matched = true
          break
        }
      }
      if (matched && inner.trim()) results.push(inner)
      unquotedPrefix += q + q
      i = j < n ? j + 1 : n
      continue
    }
    unquotedPrefix += ch
    i += 1
  }
  return results
}

function hasBashWriteOperation(command, depth = 0) {
  const stripped = stripShellQuotedAndHeredocs(command)
  if (BASH_WRITE_OP_RE.test(stripped)) return true
  if (depth >= 2) return false
  for (const inner of extractSubshellCommandStrings(command)) {
    if (hasBashWriteOperation(inner, depth + 1)) return true
  }
  return false
}

export function checkBashDshFsAndPolicy(command, ctx, exec, cwd = '') {
  if (typeof command !== 'string' || !command.trim()) return null
  const hasWrite = hasBashWriteOperation(command)
  if (BASH_RO_TARGET_RE.test(command) && hasWrite) {
    return {
      code: 'DSH_FS_READ_ONLY',
      path: 'dshfs://ro',
      hint: 'Bash commands cannot modify or delete read-only DSH-FS projections, views, schemas, error, or conflict files.',
    }
  }
  const policy = resolveExecutionPolicy(ctx, exec, cwd)
  if (policy?.grantTier === 'read_only' && hasWrite) {
    return {
      code: 'POLICY_DENIED',
      reason: 'read_only_grant',
      path: cwd || policy.workspaceRoot || '',
      hint: 'Session execution policy has grantTier "read_only"; mutating shell commands are denied.',
    }
  }
  return null
}

function extractToolTargetPaths(toolName, args) {
  if (!args || typeof args !== 'object') return []
  const paths = []
  for (const key of ['path', 'file_path', 'filePath', 'target', 'destination', 'dest']) {
    if (typeof args[key] === 'string' && args[key].trim()) paths.push(args[key].trim())
  }
  if (Array.isArray(args.paths)) {
    for (const item of args.paths) {
      if (typeof item === 'string' && item.trim()) paths.push(item.trim())
    }
  }
  if (toolName === 'apply_patch' && typeof args.input === 'string') {
    for (const line of args.input.split(/\r?\n/u)) {
      const m = /^\*\*\* (?:Update|Add|Delete) File: (.+)$/u.exec(line)
      if (m?.[1]?.trim()) paths.push(m[1].trim())
      const mv = /^\*\*\* Move to: (.+)$/u.exec(line)
      if (mv?.[1]?.trim()) paths.push(mv[1].trim())
    }
  }
  return paths
}

const SHELL_TOOL_NAMES = new Set(['bash', 'shell', 'exec'])

function resolveToolsService(ctx) {
  if (!ctx || typeof ctx !== 'object') return null
  if (typeof ctx.get === 'function') {
    try {
      const value = ctx.get('tools')
      if (value && typeof value === 'object') return value
    } catch {}
  }
  try {
    const direct = Reflect.get(ctx, 'tools')
    if (direct && typeof direct === 'object') return direct
  } catch {}
  return null
}

function resolveWorkingDirectoryService(ctx) {
  if (!ctx || typeof ctx !== 'object') return null
  if (typeof ctx.get === 'function') {
    try {
      const value = ctx.get('workingDirectory')
      if (value && typeof value === 'object') return value
    } catch {}
  }
  try {
    const direct = Reflect.get(ctx, 'workingDirectory')
    if (direct && typeof direct === 'object') return direct
  } catch {}
  return null
}

export function evaluateRemoteDshFsMiddleware(ctx, context) {
  const exec = context?.execution && typeof context.execution === 'object' ? context.execution : context
  const toolName = typeof context?.toolName === 'string'
    ? context.toolName
    : (typeof exec?.name === 'string' ? exec.name : '')
  if (!toolName) return null
  const args = exec?.arguments ?? context?.arguments ?? context?.args ?? context?.input
  const wd = resolveWorkingDirectoryService(ctx)
  const session = exec?.agent?.session
  const cwd = exec?.host?.cwd
    ?? (session && typeof wd?.get === 'function' ? wd.get(session) : '')
    ?? wd?.defaultDirectory
    ?? ''
  if (SHELL_TOOL_NAMES.has(toolName)) {
    const command = typeof args?.command === 'string'
      ? args.command
      : (typeof args?.cmd === 'string' ? args.cmd : '')
    if (!command) return null
    return checkBashDshFsAndPolicy(command, ctx, exec, cwd)
  }
  if (!MUTATING_TOOL_NAMES.has(toolName)) return null
  const rawPaths = extractToolTargetPaths(toolName, args)
  if (rawPaths.length === 0) return null
  const dshHome = getDshHomeDir()
  const policy = resolveExecutionPolicy(ctx, exec, cwd)
  const isRemote = Boolean(exec?.host || context?.machineId)
  for (const rawPath of rawPaths) {
    const isUri = isDshFsUriLike(rawPath)
    const resolvedPath = isUri
      ? rawPath
      : (isAbsolute(rawPath) ? rawPath : (cwd ? posix.resolve(cwd.replaceAll('\\', '/'), rawPath.replaceAll('\\', '/')) : rawPath))
    const roError = checkReadOnlyDshFsViolation(rawPath, resolvedPath, { dshHome })
    if (roError) return roError
    if (!isRemote && !isUri && !policy) continue
    if (policy) {
      const decision = evaluatePolicyPathAccess(policy, isUri ? rawPath : resolvedPath, 'write')
      if (!decision.allowed) {
        return policyDenialToEnvelope(decision, policy, resolvedPath)
      }
    }
  }
  return null
}

export function createRemoteDshFsMiddleware(ctx) {
  return async (context, next) => {
    const denial = evaluateRemoteDshFsMiddleware(ctx, context)
    if (denial) {
      throw new Error(formatValidationError(denial))
    }
    return next()
  }
}

export function registerRemoteDshFsGuard(ctx) {
  const tools = resolveToolsService(ctx)
  if (typeof tools?.useMiddleware === 'function') {
    const middleware = createRemoteDshFsMiddleware(ctx)
    if (typeof ctx?.effect === 'function') {
      return ctx.effect(() => {
        const dispose = tools.useMiddleware(middleware)
        return () => {
          if (typeof dispose === 'function') dispose()
        }
      }, 'pi-tools: remote dsh-fs middleware')
    }
    return tools.useMiddleware(middleware)
  }
  if (typeof ctx?.on !== 'function') return () => {}
  return ctx.on('tools/pre-execute', async (exec, next) => {
    if (!exec || typeof exec.name !== 'string') return next()
    const denial = evaluateRemoteDshFsMiddleware(ctx, { toolName: exec.name, execution: exec })
    if (denial) {
      return { kind: 'deny', reason: formatValidationError(denial) }
    }
    return next()
  })
}
