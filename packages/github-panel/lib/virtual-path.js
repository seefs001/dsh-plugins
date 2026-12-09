import { homedir } from 'node:os'
import path from 'node:path'
import { expandTildePath, getDshHomeDir, hasNulByte, isWithinDir } from './dsh-fs.js'

const VALID_OWNER_REPO = /^[A-Za-z0-9._-]+$/
const VALID_HOST = /^[a-z0-9][a-z0-9.-]*(?::\d{1,5})?$/
const VALID_REF_SEGMENT = /^[A-Za-z0-9._%+@-]+$/
const POSITIVE_INT = /^[1-9]\d{0,14}$/
const INVALID_GIT_REF = /[\s~^:?*[\\]|@{|\.\.|\/\//

function hasControlChar(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

const READ_TOOLS = new Set(['read', 'read_file'])
const LS_TOOLS = new Set(['ls', 'list_dir'])
const FIND_TOOLS = new Set(['find', 'find_by_name', 'glob'])
const GREP_TOOLS = new Set(['grep', 'grep_search'])
const BASH_TOOLS = new Set(['bash', 'run_command'])

const SHELL_GREP_CMDS = new Set(['rg', 'grep', 'egrep', 'fgrep', 'ag'])
const SHELL_PATTERN_FLAGS = new Set(['-e', '--regexp'])
const SHELL_GLOB_FLAGS = new Set(['-g', '--glob', '--include'])
const SHELL_VALUE_FLAGS = new Set([
  '-A', '-B', '-C', '-m', '-t', '-T', '-f', '-M', '-j', '-E',
  '--after-context', '--before-context', '--context', '--max-count',
  '--type', '--type-not', '--file', '--max-columns', '--threads',
  '--encoding', '--exclude', '--exclude-dir', '--iglob', '--replace',
])

function normalizeAllowedHosts(allowedHosts) {
  if (allowedHosts instanceof Set) return allowedHosts
  const out = new Set()
  if (Array.isArray(allowedHosts)) {
    for (const item of allowedHosts) {
      if (typeof item !== 'string') continue
      const clean = item.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '')
      if (clean) out.add(clean)
    }
  }
  if (out.size === 0) out.add('github.com')
  return out
}

function isValidGitRef(ref) {
  if (typeof ref !== 'string' || !ref || ref.length > 200) return false
  if (ref.startsWith('-') || ref.startsWith('.') || ref.startsWith('/')) return false
  if (ref.endsWith('.') || ref.endsWith('/') || ref.endsWith('.lock')) return false
  if (hasControlChar(ref) || INVALID_GIT_REF.test(ref)) return false
  for (const part of ref.split('/')) {
    if (!part || part === '.' || part === '..' || part.startsWith('.') || part.endsWith('.lock')) return false
  }
  return true
}

export function encodeTreeRefSegment(ref) {
  if (!isValidGitRef(ref)) return null
  const encoded = ref.replaceAll('%', '%25').replaceAll('/', '%2F')
  if (!encoded || !VALID_REF_SEGMENT.test(encoded)) return null
  if (encoded === '.' || encoded === '..' || encoded.startsWith('-') || encoded.startsWith('.')) return null
  return encoded
}

export function decodeTreeRefSegment(seg) {
  if (typeof seg !== 'string' || !seg || seg.length > 240) return null
  if (hasControlChar(seg) || seg.includes('/') || seg.includes('\\')) return null
  if (seg === '.' || seg === '..' || seg.includes('..')) return null
  if (seg.startsWith('-') || seg.startsWith('.') || !VALID_REF_SEGMENT.test(seg)) return null
  const decoded = seg.replace(/%2f/gi, '/').replace(/%25/g, '%')
  if (!isValidGitRef(decoded)) return null
  return decoded
}

function parsePositiveInt(raw, maxDigits = 9) {
  if (typeof raw !== 'string' || !POSITIVE_INT.test(raw) || raw.length > maxDigits) return null
  const value = Number(raw)
  return Number.isSafeInteger(value) && value > 0 ? value : null
}

function isValidSegment(segment) {
  return typeof segment === 'string'
    && segment.length > 0
    && segment !== '.'
    && segment !== '..'
    && VALID_OWNER_REPO.test(segment)
}

function isValidSubPathPart(part) {
  return typeof part === 'string'
    && part.length > 0
    && part !== '.'
    && part !== '..'
    && !hasControlChar(part)
    && !part.includes('\\')
    && !part.includes('/')
}

function extractRelativeSegments(rawPath, roRoot) {
  if (typeof rawPath !== 'string' || !rawPath || hasNulByte(rawPath) || hasControlChar(rawPath)) return null
  if (typeof roRoot !== 'string' || !roRoot || hasNulByte(roRoot)) return null

  const expanded = expandTildePath(rawPath.trim())
  const normalizedRoot = path.resolve(roRoot)
  const rootPosix = normalizedRoot.replaceAll('\\', '/').replace(/\/+$/, '')
  const rawPosix = expanded.replaceAll('\\', '/')

  if (rawPosix === rootPosix || rawPosix.startsWith(`${rootPosix}/`)) {
    const rawRel = rawPosix.slice(rootPosix.length).replace(/^\/+/, '').replace(/\/+$/, '')
    if (!rawRel) return []
    const rawParts = rawRel.split('/').filter(Boolean)
    if (rawParts.some(part => part === '..' || part === '.')) return null
    return rawParts
  }

  const resolved = path.resolve(expanded)
  if (!isWithinDir(normalizedRoot, resolved)) return null
  const rel = path.relative(normalizedRoot, resolved)
  if (!rel) return []
  const parts = rel.split(path.sep).filter(Boolean)
  if (parts.some(part => part === '..' || part === '.')) return null
  return parts
}

export function parseGitHubFsPath(rawPath, roRoot, allowedHosts) {
  const segments = extractRelativeSegments(rawPath, roRoot)
  if (segments === null) return null
  if (segments.length === 0) return { kind: 'root' }
  if (segments.length === 1 && segments[0] === '_SCHEMA.md') return { kind: 'schema' }

  const host = segments[0].toLowerCase()
  if (!VALID_HOST.test(host)) return null
  const hosts = normalizeAllowedHosts(allowedHosts)
  if (!hosts.has(host)) return { kind: 'disallowed_host', host }
  if (segments.length === 1) return { kind: 'host', host }

  const owner = segments[1]
  if (!isValidSegment(owner)) return null
  if (segments.length === 2) return { kind: 'owner', host, owner }

  if (segments.length === 3 && segments[2] === '_repos.json') {
    return { kind: 'owner_repos', host, owner }
  }

  const repo = segments[2]
  if (!isValidSegment(repo)) return null
  if (segments.length === 3) return { kind: 'repo_root', host, owner, repo }

  const rest = segments.slice(3)
  const head = rest[0]

  if (rest.length === 1) {
    if (head === 'overview.json') return { kind: 'overview', host, owner, repo }
    if (head === 'index.json') return { kind: 'index', host, owner, repo }
    if (head === 'prs') return { kind: 'prs_dir', host, owner, repo }
    if (head === 'issues') return { kind: 'issues_dir', host, owner, repo }
    if (head === 'releases') return { kind: 'releases_dir', host, owner, repo }
    if (head === 'tree') return { kind: 'tree_root', host, owner, repo }
    return null
  }

  if (head === 'prs') {
    if (rest.length === 2 && rest[1] === '_open.json') {
      return { kind: 'prs_dir', host, owner, repo }
    }
    const number = parsePositiveInt(rest[1], 9)
    if (!number) return null
    if (rest.length === 2) return { kind: 'pr_dir', host, owner, repo, number }
    if (rest.length === 3) {
      if (rest[2] === 'detail.md') return { kind: 'pr_detail', host, owner, repo, number }
      if (rest[2] === 'diff.patch') return { kind: 'pr_diff', host, owner, repo, number }
      if (rest[2] === 'reviews.md') return { kind: 'pr_reviews', host, owner, repo, number }
      if (rest[2] === 'checks.json') return { kind: 'pr_checks', host, owner, repo, number }
      if (rest[2] === 'logs') return { kind: 'pr_logs_dir', host, owner, repo, number }
      return null
    }
    if (rest.length === 4 && rest[2] === 'logs') {
      const logMatch = /^([1-9]\d{0,14})\.log$/.exec(rest[3])
      if (!logMatch) return null
      const jobId = parsePositiveInt(logMatch[1], 15)
      if (!jobId) return null
      return { kind: 'pr_log', host, owner, repo, number, jobId }
    }
    return null
  }

  if (head === 'issues') {
    if (rest.length === 2 && rest[1] === '_open.json') {
      return { kind: 'issues_dir', host, owner, repo }
    }
    const number = parsePositiveInt(rest[1], 9)
    if (!number) return null
    if (rest.length === 2) return { kind: 'issue_dir', host, owner, repo, number }
    if (rest.length === 3 && rest[2] === 'detail.md') {
      return { kind: 'issue_detail', host, owner, repo, number }
    }
    return null
  }

  if (head === 'releases') {
    if (rest.length === 2 && rest[1] === '_index.json') {
      return { kind: 'releases_dir', host, owner, repo }
    }
    if (rest.length === 2 && rest[1].endsWith('.md')) {
      const rawTagSeg = rest[1].slice(0, -3)
      if (!rawTagSeg || rawTagSeg === '_index') return null
      const tag = decodeTreeRefSegment(rawTagSeg)
      if (!tag) return null
      return { kind: 'release_detail', host, owner, repo, tag }
    }
    return null
  }

  if (head === 'tree') {
    const refSegment = rest[1]
    const ref = decodeTreeRefSegment(refSegment)
    if (!ref) return null
    const subParts = rest.slice(2)
    for (const part of subParts) {
      if (!isValidSubPathPart(part)) return null
    }
    return {
      kind: 'tree_entry',
      host,
      owner,
      repo,
      ref,
      refSegment,
      subPath: subParts.join('/'),
    }
  }

  return null
}

function resolveCandidatePath(raw, cwd) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || hasNulByte(trimmed)) return null
  const expanded = expandTildePath(trimmed)
  if (path.isAbsolute(expanded)) return path.resolve(expanded)
  if (!cwd) return null
  return path.resolve(expandTildePath(cwd), expanded)
}

function stripGlobSuffix(rawPath) {
  if (typeof rawPath !== 'string') return ''
  const idx = rawPath.search(/[*?[{]/)
  if (idx < 0) return rawPath
  const prefix = rawPath.slice(0, idx)
  const slash = Math.max(prefix.lastIndexOf('/'), prefix.lastIndexOf('\\'))
  return slash >= 0 ? prefix.slice(0, slash) : ''
}

function expandShellEnvVars(token) {
  let out = token
  if (out.includes('$HOME') || out.includes('${HOME}')) {
    const home = homedir()
    out = out.replaceAll('${HOME}', home).replaceAll('$HOME', home)
  }
  if (out.includes('$DSH_HOME') || out.includes('${DSH_HOME}')) {
    const dshHome = getDshHomeDir()
    out = out.replaceAll('${DSH_HOME}', dshHome).replaceAll('$DSH_HOME', dshHome)
  }
  return out
}

function tokenizeShellCommand(command) {
  const segments = []
  let current = []
  let token = ''
  let quote = ''
  let escaped = false

  const flushToken = () => {
    if (token.length > 0) {
      current.push(token)
      token = ''
    }
  }
  const flushSegment = () => {
    flushToken()
    if (current.length > 0) {
      segments.push(current)
      current = []
    }
  }

  for (let i = 0; i < command.length; i++) {
    const ch = command[i]
    if (escaped) {
      token += ch
      escaped = false
      continue
    }
    if (quote === "'") {
      if (ch === "'") quote = ''
      else token += ch
      continue
    }
    if (quote === '"') {
      if (ch === '"') quote = ''
      else if (ch === '\\' && i + 1 < command.length) {
        const next = command[i + 1]
        if (next === '"' || next === '\\' || next === '$' || next === '`') {
          token += next
          i++
        } else {
          token += ch
        }
      } else {
        token += ch
      }
      continue
    }
    if (ch === '\\') {
      escaped = true
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      continue
    }
    if (/\s/.test(ch)) {
      flushToken()
      continue
    }
    if (ch === ';' || ch === '|' || ch === '&' || ch === '\n' || ch === '(' || ch === ')') {
      flushSegment()
      if ((ch === '|' || ch === '&') && command[i + 1] === ch) i++
      continue
    }
    if (ch === '<' || ch === '>') {
      flushToken()
      if (command[i + 1] === ch) i++
      continue
    }
    token += ch
  }
  flushSegment()
  return segments
}

function extractBashSegmentIntents(tokens, effectiveCwd, normalizedRoot) {
  if (tokens.length === 0) return { nextCwd: effectiveCwd, intents: [] }

  let cmdIndex = 0
  while (cmdIndex < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[cmdIndex])) {
    cmdIndex++
  }
  if (cmdIndex >= tokens.length) return { nextCwd: effectiveCwd, intents: [] }

  const cmdBase = path.basename(tokens[cmdIndex])
  const argTokens = tokens.slice(cmdIndex + 1)

  if (cmdBase === 'cd') {
    const targetArg = argTokens.find(tok => tok && !tok.startsWith('-'))
    if (targetArg) {
      const resolvedDir = resolveCandidatePath(expandShellEnvVars(targetArg), effectiveCwd)
      if (resolvedDir) {
        const intents = isWithinDir(normalizedRoot, resolvedDir)
          ? [{ op: 'bash', path: resolvedDir }]
          : []
        return { nextCwd: resolvedDir, intents }
      }
    }
    return { nextCwd: effectiveCwd, intents: [] }
  }

  const isGrepCmd = SHELL_GREP_CMDS.has(cmdBase)
  let pattern
  let glob
  const matchedPaths = []
  let afterDoubleDash = false
  let expectFlagValue = ''

  for (const rawTok of argTokens) {
    if (expectFlagValue) {
      if (expectFlagValue === 'pattern' && !pattern) pattern = rawTok
      else if (expectFlagValue === 'glob' && !glob) glob = rawTok
      expectFlagValue = ''
      continue
    }

    if (!afterDoubleDash && rawTok === '--') {
      afterDoubleDash = true
      continue
    }

    if (!afterDoubleDash && rawTok.startsWith('-') && rawTok.length > 1) {
      if (isGrepCmd) {
        if (SHELL_PATTERN_FLAGS.has(rawTok)) {
          expectFlagValue = 'pattern'
          continue
        }
        if (rawTok.startsWith('--regexp=')) {
          if (!pattern) pattern = rawTok.slice('--regexp='.length)
          continue
        }
        if (rawTok.startsWith('-e') && rawTok.length > 2) {
          if (!pattern) pattern = rawTok.slice(2)
          continue
        }
        if (SHELL_GLOB_FLAGS.has(rawTok)) {
          expectFlagValue = 'glob'
          continue
        }
        if (rawTok.startsWith('--glob=')) {
          if (!glob) glob = rawTok.slice('--glob='.length)
          continue
        }
        if (rawTok.startsWith('--include=')) {
          if (!glob) glob = rawTok.slice('--include='.length)
          continue
        }
        if (SHELL_VALUE_FLAGS.has(rawTok)) {
          expectFlagValue = 'other'
          continue
        }
      }
      continue
    }

    const expanded = expandShellEnvVars(rawTok)
    const staticPart = stripGlobSuffix(expanded)
    const resolved = staticPart ? resolveCandidatePath(staticPart, effectiveCwd) : null
    if (resolved && isWithinDir(normalizedRoot, resolved)) {
      matchedPaths.push(resolved)
    } else if (isGrepCmd && pattern === undefined) {
      pattern = rawTok
    }
  }

  if (matchedPaths.length === 0 && effectiveCwd && isWithinDir(normalizedRoot, effectiveCwd)) {
    matchedPaths.push(effectiveCwd)
  }

  const intents = matchedPaths.map(targetPath => ({
    op: 'bash',
    path: targetPath,
    ...(isGrepCmd && pattern ? { pattern } : {}),
    ...(isGrepCmd && glob ? { glob } : {}),
  }))

  return { nextCwd: effectiveCwd, intents }
}

function readStringArg(args, keys) {
  if (!args || typeof args !== 'object') return ''
  for (const key of keys) {
    if (typeof args[key] === 'string' && args[key].trim()) return args[key].trim()
  }
  return ''
}

function dedupeIntents(intents) {
  const seen = new Set()
  const out = []
  for (const intent of intents) {
    const key = `${intent.op}\0${intent.path}\0${intent.pattern ?? ''}\0${intent.glob ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(intent)
  }
  return out
}

export function extractReadIntents(toolName, args, cwd, roRoot) {
  if (typeof toolName !== 'string' || !toolName || typeof roRoot !== 'string' || !roRoot) return []
  const normalizedRoot = path.resolve(roRoot)
  const resolvedCwd = typeof cwd === 'string' && cwd.trim() ? path.resolve(expandTildePath(cwd.trim())) : ''

  if (READ_TOOLS.has(toolName)) {
    const raw = readStringArg(args, ['file_path', 'path', 'filePath', 'Path'])
    const resolved = resolveCandidatePath(raw, resolvedCwd)
    if (!resolved || !isWithinDir(normalizedRoot, resolved)) return []
    return [{ op: 'read', path: resolved }]
  }

  if (LS_TOOLS.has(toolName)) {
    const raw = readStringArg(args, ['path', 'dir', 'directory', 'DirectoryPath'])
    const resolved = raw ? resolveCandidatePath(raw, resolvedCwd) : resolvedCwd
    if (!resolved || !isWithinDir(normalizedRoot, resolved)) return []
    return [{ op: 'ls', path: resolved }]
  }

  if (FIND_TOOLS.has(toolName)) {
    const rawPath = readStringArg(args, ['path', 'dir', 'directory', 'SearchDirectory'])
    const pattern = readStringArg(args, ['pattern', 'Pattern', 'glob'])
    const resolved = rawPath ? resolveCandidatePath(rawPath, resolvedCwd) : resolvedCwd
    if (resolved && isWithinDir(normalizedRoot, resolved)) {
      return [{ op: 'find', path: resolved, ...(pattern ? { pattern } : {}) }]
    }
    if (pattern) {
      const staticPrefix = stripGlobSuffix(pattern)
      const resolvedPrefix = staticPrefix ? resolveCandidatePath(staticPrefix, resolvedCwd) : null
      if (resolvedPrefix && isWithinDir(normalizedRoot, resolvedPrefix)) {
        return [{ op: 'find', path: resolvedPrefix, pattern }]
      }
    }
    return []
  }

  if (GREP_TOOLS.has(toolName)) {
    const rawPath = readStringArg(args, ['path', 'dir', 'directory', 'SearchPath'])
    const pattern = readStringArg(args, ['pattern', 'Query', 'query'])
    const glob = readStringArg(args, ['glob', 'include'])
    const resolved = rawPath ? resolveCandidatePath(rawPath, resolvedCwd) : resolvedCwd
    if (!resolved || !isWithinDir(normalizedRoot, resolved)) return []
    return [{
      op: 'grep',
      path: resolved,
      ...(pattern ? { pattern } : {}),
      ...(glob ? { glob } : {}),
    }]
  }

  if (BASH_TOOLS.has(toolName)) {
    const command = readStringArg(args, ['command', 'CommandLine'])
    if (!command) return []
    const cwdInRoot = Boolean(resolvedCwd && isWithinDir(normalizedRoot, resolvedCwd))
    if (!cwdInRoot && !command.includes('ro/github') && !command.includes(normalizedRoot)) {
      return []
    }
    const segments = tokenizeShellCommand(command)
    let effectiveCwd = resolvedCwd
    const collected = []
    for (const seg of segments) {
      const { nextCwd, intents } = extractBashSegmentIntents(seg, effectiveCwd, normalizedRoot)
      effectiveCwd = nextCwd
      for (const intent of intents) collected.push(intent)
    }
    return dedupeIntents(collected)
  }

  return []
}
