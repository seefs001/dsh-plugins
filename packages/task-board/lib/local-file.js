import { realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, extname, isAbsolute, join, relative, resolve as resolvePath, sep } from 'node:path'
import { getDshHomeDir } from './dsh-fs.js'
import { readRemoteFilePreview, resolveDaemonRegistry } from './remote-daemon.js'
import { OpError, normalizeCwd } from './state.js'

const DSH_FS_URI_RE = /^dshfs:\/\/(fs|ro|run)(?:\/(.*))?$/u

export function isWithinOrEqualDir(rootDir, targetPath) {
  const rel = relative(rootDir, targetPath)
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

async function resolveRelativeWithinRoot(expanded, rootRaw) {
  let realRoot
  try {
    realRoot = await realpath(resolvePath(rootRaw))
  } catch {
    throw new OpError('Workspace directory not found', 'not_found', 404)
  }
  const candidate = resolvePath(realRoot, expanded)
  if (!isWithinOrEqualDir(realRoot, candidate)) {
    throw new OpError('File path escapes workspace directory', 'forbidden_path', 403)
  }
  let target
  try {
    target = await realpath(candidate)
  } catch (error) {
    if (error?.code === 'ENOENT') throw new OpError('File not found', 'not_found', 404)
    throw new OpError(`Cannot access file: ${error?.message ?? error}`, 'invalid_path', 400)
  }
  if (!isWithinOrEqualDir(realRoot, target)) {
    throw new OpError('File path escapes workspace directory', 'forbidden_path', 403)
  }
  return target
}

export async function resolveLocalFile(rawPath, rawCwd, fallbackRoots = []) {
  if (typeof rawPath !== 'string' || !rawPath.trim() || rawPath.length > 1024 || rawPath.includes('\0')) {
    throw new OpError('Valid file path is required', 'invalid_path', 400)
  }
  let expanded = rawPath.trim()
  const dshMatch = DSH_FS_URI_RE.exec(expanded)
  if (dshMatch) {
    const [, area, rawRest = ''] = dshMatch
    const segments = []
    for (const part of rawRest.replace(/\\/gu, '/').split('/')) {
      if (!part || part === '.') continue
      if (part === '..') throw new OpError('File path escapes DSH-FS directory', 'forbidden_path', 403)
      segments.push(part)
    }
    if (segments.length === 0) throw new OpError('Valid file path is required', 'invalid_path', 400)
    const areaRoot = join(getDshHomeDir(), area)
    const realTarget = await resolveRelativeWithinRoot(segments.join('/'), areaRoot)
    let info
    try {
      info = await stat(realTarget)
    } catch (error) {
      if (error?.code === 'ENOENT') throw new OpError('File not found', 'not_found', 404)
      throw new OpError(`Cannot stat file: ${error?.message ?? error}`, 'invalid_path', 400)
    }
    if (!info.isFile()) throw new OpError('Target is not a regular file', 'not_a_file', 400)
    const fileName = basename(realTarget)
    const ext = extname(fileName).toLowerCase()
    return { realTarget, info, fileName, ext }
  }
  if (expanded === '~') expanded = homedir()
  else if (expanded.startsWith('~/')) expanded = `${homedir()}${expanded.slice(1)}`

  let realTarget
  if (isAbsolute(expanded)) {
    const resolvedAbs = resolvePath(expanded)
    if (resolvedAbs === '/dev' || resolvedAbs.startsWith('/dev/') || resolvedAbs === '/proc' || resolvedAbs.startsWith('/proc/')) {
      throw new OpError('Path is not previewable', 'forbidden_path', 403)
    }
    try {
      realTarget = await realpath(resolvedAbs)
    } catch (error) {
      if (error?.code === 'ENOENT') throw new OpError('File not found', 'not_found', 404)
      throw new OpError(`Cannot access file: ${error?.message ?? error}`, 'invalid_path', 400)
    }
    if (realTarget === '/dev' || realTarget.startsWith('/dev/') || realTarget === '/proc' || realTarget.startsWith('/proc/')) {
      throw new OpError('Path is not previewable', 'forbidden_path', 403)
    }
  } else {
    const cwd = normalizeCwd(rawCwd)
    const fallbacks = (Array.isArray(fallbackRoots) ? fallbackRoots : [fallbackRoots])
      .map(r => normalizeCwd(r))
      .filter(Boolean)
    const isBoardSharedRel = expanded.replace(/^(?:\.\/)+/, '').startsWith('.dsh/shared/')
    if (cwd) {
      try {
        realTarget = await resolveRelativeWithinRoot(expanded, cwd)
      } catch (error) {
        if (error?.code === 'not_found' && isBoardSharedRel && fallbacks.length > 0) {
          let resolvedFallback = null
          for (const root of fallbacks) {
            if (root === cwd) continue
            try {
              resolvedFallback = await resolveRelativeWithinRoot(expanded, root)
              break
            } catch (fbErr) {
              if (fbErr?.code !== 'not_found') throw fbErr
            }
          }
          if (!resolvedFallback) throw error
          realTarget = resolvedFallback
        } else {
          throw error
        }
      }
    } else if (fallbacks.length > 0) {
      let lastErr = null
      for (const root of fallbacks) {
        try {
          realTarget = await resolveRelativeWithinRoot(expanded, root)
          lastErr = null
          break
        } catch (fbErr) {
          lastErr = fbErr
          if (fbErr?.code !== 'not_found') throw fbErr
        }
      }
      if (!realTarget) throw lastErr ?? new OpError('File not found', 'not_found', 404)
    } else {
      throw new OpError('Workspace directory (cwd) is required for relative file paths', 'invalid_path', 400)
    }
  }

  const info = await stat(realTarget)
  if (!info.isFile()) {
    throw new OpError('Target path is not a regular file', 'invalid_path', 400)
  }
  const fileName = basename(realTarget)
  const ext = extname(realTarget).toLowerCase()
  return { realTarget, info, fileName, ext }
}

export async function resolveRemoteOrLocalPreview({
  rawPath,
  rawCwd = '',
  fallbackRoots = [],
  machineId = null,
  ctx = null,
  daemonRegistry = null,
  readLocalPreview = null,
  maxPreviewBytes,
  imageMimeByExt,
  binaryExts,
  fileRawPath,
}) {
  const registry = daemonRegistry ?? resolveDaemonRegistry(ctx)
  const cleanMachine = typeof machineId === 'string' && machineId.trim() ? machineId.trim() : null
  if (cleanMachine && registry) {
    return readRemoteFilePreview(registry, {
      machineId: cleanMachine,
      filePath: rawPath,
      cwd: rawCwd,
      maxPreviewBytes,
      imageMimeByExt,
      binaryExts,
      fileRawPath,
    })
  }
  if (typeof readLocalPreview === 'function') {
    return readLocalPreview(rawPath, rawCwd, fallbackRoots)
  }
  return resolveLocalFile(rawPath, rawCwd, fallbackRoots)
}
