import { AsyncLocalStorage } from 'node:async_hooks'
import { execFile, spawn } from 'node:child_process'
import { constants as fsConstants } from 'node:fs'
import { access, lstat, realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const GIT_TIMEOUT_MS = 5_000
const GH_TIMEOUT_MS = 15_000
const MAX_BUFFER = 2 * 1024 * 1024
const MAX_MENTIONS = 20
const MAX_OCCURRENCES = 10
const SNIPPET_BEFORE = 36
const SNIPPET_AFTER = 48
const DEFAULT_HOSTS = ['github.com']
const VALID_SEGMENT = /^[A-Za-z0-9._-]+$/
const RETRYABLE_EXEC_CODES = new Set(['ENOENT', 'EACCES', 'ENOEXEC', 'UNKNOWN'])
const MAX_EXEC_CACHE = 32
const GH_LOG_TIMEOUT_MS = 20_000
const MAX_LOG_READ_BYTES = 256 * 1024
const MAX_LOG_TAIL_BYTES = 6144
const MAX_LOG_TAIL_LINES = 80
const MAX_LOG_CACHE = 32
const MAX_FAILING_CHECKS = 20
const MAX_DETAILED_CHECKS = 5
const MAX_ANNOTATIONS = 10
const MAX_ANNOTATION_CHARS = 500
const MAX_DETAIL_BODY_BYTES = 64 * 1024
const MAX_DETAIL_COMMENTS = 20
const MAX_COMMENT_BODY_BYTES = 8 * 1024
const MAX_DETAIL_FILES = 50
const FAILING_CONCLUSIONS = new Set(['failure', 'action_required', 'timed_out', 'cancelled', 'startup_failure'])
const PASSING_CONCLUSIONS = new Set(['success', 'neutral', 'skipped'])
const ANSI_PATTERN = new RegExp(`${String.fromCharCode(27)}\\[[0-?]*[ -/]*[@-~]`, 'g')
const LOG_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z ?/
const LOCAL_HEAD_PREFIX = 'refs/heads/'
const REMOTE_REF_PREFIX = 'refs/remotes/'

const STRIPPED_GIT_ENV = new Set([
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG', 'GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT',
  'GIT_CEILING_DIRECTORIES', 'GIT_PREFIX', 'GIT_SHALLOW_FILE', 'GIT_GRAFT_FILE',
  'GIT_REPLACE_REF_BASE', 'GIT_ATTR_SOURCE', 'GIT_IMPLICIT_WORK_TREE', 'GIT_NAMESPACE',
  'GIT_SUPER_PREFIX', 'GIT_DISCOVERY_ACROSS_FILESYSTEM',
])

const SECRET_ENV_PATTERN = /(?:^DSH_|TOKEN|SECRET|PASSWORD|KEY)/i

const executableCache = new Map()
const executableInflight = new Map()
const jobLogTailCache = new Map()

function readEnvKey(env, name, platform = process.platform) {
  if (!env || typeof env !== 'object') return undefined
  if (env[name] !== undefined) return env[name]
  if (platform !== 'win32') return undefined
  const target = name.toUpperCase()
  for (const [key, value] of Object.entries(env)) {
    if (key.toUpperCase() === target) return value
  }
  return undefined
}

function getAbsolutePathDirs(env, platform = process.platform) {
  const rawPath = readEnvKey(env, 'PATH', platform)
  if (typeof rawPath !== 'string' || !rawPath) return []
  const pathMod = platform === 'win32' ? path.win32 : path.posix
  const sep = platform === 'win32' ? ';' : ':'
  const dirs = []
  for (const segment of rawPath.split(sep)) {
    const cleaned = platform === 'win32' && segment.startsWith('"') && segment.endsWith('"')
      ? segment.slice(1, -1)
      : segment
    if (!cleaned || !pathMod.isAbsolute(cleaned)) continue
    if (!dirs.includes(cleaned)) dirs.push(cleaned)
  }
  return dirs
}

function getPathExtensions(command, env, platform = process.platform) {
  if (platform !== 'win32') return ['']
  if (path.win32.extname(command) !== '') return ['']
  const raw = readEnvKey(env, 'PATHEXT', platform) ?? '.COM;.EXE;.BAT;.CMD'
  const exts = String(raw).split(';').map(ext => ext.trim()).filter(Boolean)
  return exts.length > 0 ? exts : ['.COM', '.EXE', '.BAT', '.CMD']
}

function createEnoent(command) {
  return Object.assign(new Error(`Executable not found in PATH: ${command}`), { code: 'ENOENT' })
}

async function defaultIsExecutableFile(filePath, platform = process.platform) {
  try {
    const info = await stat(filePath)
    if (!info.isFile()) return false
    await access(filePath, platform === 'win32' ? fsConstants.F_OK : fsConstants.X_OK)
    return true
  } catch {
    return false
  }
}

function executableCacheKey(command, env, platform = process.platform) {
  const pathVal = readEnvKey(env, 'PATH', platform) ?? ''
  const extVal = platform === 'win32' ? (readEnvKey(env, 'PATHEXT', platform) ?? '') : ''
  return `${platform}\0${command}\0${pathVal}\0${extVal}`
}

export function clearExecutableCache() {
  executableCache.clear()
  executableInflight.clear()
}

export async function resolveCliExecutable(command, options = {}) {
  const {
    env = process.env,
    platform = process.platform,
    isExecutableFile = defaultIsExecutableFile,
    cache = executableCache,
    inflight = executableInflight,
    signal,
  } = options
  signal?.throwIfAborted()
  if (typeof command !== 'string' || !command) throw createEnoent(String(command ?? ''))
  const pathMod = platform === 'win32' ? path.win32 : path.posix
  if (pathMod.isAbsolute(command)) {
    const ok = await isExecutableFile(command, platform)
    signal?.throwIfAborted()
    if (ok) return command
    throw createEnoent(command)
  }
  if (command.includes('/') || (platform === 'win32' && command.includes('\\'))) {
    throw createEnoent(command)
  }

  const key = executableCacheKey(command, env, platform)
  if (cache.has(key)) return cache.get(key)
  let lookup = inflight.get(key)
  if (!lookup) {
    lookup = (async () => {
      const dirs = getAbsolutePathDirs(env, platform)
      const exts = getPathExtensions(command, env, platform)
      for (const dir of dirs) {
        for (const ext of exts) {
          const candidate = pathMod.join(dir, `${command}${ext}`)
          if (await isExecutableFile(candidate, platform)) {
            if (cache.size >= MAX_EXEC_CACHE) {
              const oldest = cache.keys().next().value
              if (oldest !== undefined) cache.delete(oldest)
            }
            cache.set(key, candidate)
            return candidate
          }
        }
      }
      throw createEnoent(command)
    })().finally(() => {
      if (inflight.get(key) === lookup) inflight.delete(key)
    })
    inflight.set(key, lookup)
  }
  const resolved = await lookup
  signal?.throwIfAborted()
  return resolved
}

export async function execResolvedCli(command, args, execOptions = {}, deps = {}) {
  const {
    execFile: execFileFn = execFileAsync,
    resolveExecutable = resolveCliExecutable,
    cache = executableCache,
    inflight = executableInflight,
    platform = process.platform,
    isExecutableFile = defaultIsExecutableFile,
  } = deps
  const env = execOptions.env ?? process.env
  const key = executableCacheKey(command, env, platform)
  const resolveOpts = { env, platform, isExecutableFile, cache, inflight, signal: execOptions.signal }
  const resolved = await resolveExecutable(command, resolveOpts)
  const options = { ...execOptions, killSignal: execOptions.killSignal ?? 'SIGKILL' }
  try {
    return await execFileFn(resolved, args, options)
  } catch (error) {
    const code = error?.code ?? error?.cause?.code
    if (!RETRYABLE_EXEC_CODES.has(code) || execOptions.signal?.aborted) throw error
    cache.delete(key)
    inflight.delete(key)
    const retried = await resolveExecutable(command, resolveOpts)
    return await execFileFn(retried, args, options)
  }
}

export function buildGitEnv(baseEnv = process.env) {
  const env = {}
  for (const [key, value] of Object.entries(baseEnv)) {
    if (value === undefined) continue
    const upper = key.toUpperCase()
    if (STRIPPED_GIT_ENV.has(upper)) continue
    if (/^GIT_CONFIG_(?:KEY|VALUE)_\d+$/.test(upper)) continue
    env[key] = value
  }
  env.GIT_TERMINAL_PROMPT = '0'
  env.GIT_OPTIONAL_LOCKS = '0'
  env.GIT_NO_LAZY_FETCH = '1'
  env.LC_ALL = 'C'
  return env
}

const ghContextStorage = new AsyncLocalStorage()

export function runWithGhContext(context, fn) {
  const prev = ghContextStorage.getStore()
  const merged = prev ? { ...prev, ...context } : { ...context }
  return ghContextStorage.run(merged, fn)
}

export function buildGhEnv() {
  const env = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (value === undefined) continue
    if (SECRET_ENV_PATTERN.test(key)) continue
    env[key] = value
  }
  const ghCtx = ghContextStorage.getStore()
  env.GH_CALLER = ghCtx?.caller || 'dsh-github-panel'
  if (ghCtx?.manual) env.GH_OP_MANUAL = '1'
  if (ghCtx?.sessionId) env.GH_CALLER_SESSION = String(ghCtx.sessionId)
  if (ghCtx?.repo) env.GH_CALLER_REPO = String(ghCtx.repo)
  env.GH_PROMPT_DISABLED = '1'
  env.GH_NO_UPDATE_NOTIFIER = '1'
  env.NO_COLOR = '1'
  env.CLICOLOR = '0'
  env.PAGER = 'cat'
  env.GH_PAGER = 'cat'
  env.LC_ALL = 'C'
  return env
}

export function normalizeHosts(hosts) {
  const list = Array.isArray(hosts) && hosts.length > 0 ? hosts : DEFAULT_HOSTS
  const out = new Set()
  for (const item of list) {
    if (typeof item !== 'string') continue
    const clean = item.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '')
    if (clean) out.add(clean)
  }
  if (out.size === 0) out.add('github.com')
  return out
}

export function validateRepoTarget(host, owner, repo, allowedHosts = normalizeHosts()) {
  if (typeof host !== 'string' || typeof owner !== 'string' || typeof repo !== 'string') return null
  const cleanHost = host.trim().toLowerCase()
  const cleanOwner = owner.trim()
  const cleanRepo = repo.trim()
  if (!allowedHosts.has(cleanHost)) return null
  if (!VALID_SEGMENT.test(cleanOwner) || !VALID_SEGMENT.test(cleanRepo)) return null
  if (cleanOwner === '.' || cleanOwner === '..' || cleanRepo === '.' || cleanRepo === '..') return null
  return {
    host: cleanHost,
    owner: cleanOwner,
    repo: cleanRepo,
    fullName: `${cleanOwner}/${cleanRepo}`,
    url: `https://${cleanHost}/${cleanOwner}/${cleanRepo}`,
  }
}

export function parseGitHubRemoteUrl(rawUrl, allowedHosts = normalizeHosts()) {
  if (typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  let host = ''
  let pathPart = ''

  const scpMatch = /^(?:[^@\s/]+@)?([A-Za-z0-9.-]+):([^\s]+)$/.exec(trimmed)
  if (scpMatch && !trimmed.includes('://')) {
    host = scpMatch[1].toLowerCase()
    pathPart = scpMatch[2]
  } else {
    let parsed
    try {
      parsed = new URL(trimmed)
    } catch {
      return null
    }
    if (!['https:', 'http:', 'ssh:', 'git:'].includes(parsed.protocol)) return null
    const isHttp = parsed.protocol === 'https:' || parsed.protocol === 'http:'
    host = (isHttp && parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname).toLowerCase()
    pathPart = parsed.pathname
  }

  const cleanPath = pathPart.replace(/^\/+/, '').replace(/\/+$/, '').replace(/\.git$/i, '')
  const parts = cleanPath.split('/').filter(Boolean)
  if (parts.length !== 2) return null

  return validateRepoTarget(host, parts[0], parts[1], allowedHosts)
}

export function parseGitHubRepoInput(raw, defaultHost = 'github.com', allowedHosts = normalizeHosts()) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (trimmed.includes('://') || /^(?:[^@\s/]+@)?[A-Za-z0-9.-]+:[^\s]+$/.test(trimmed)) {
    return parseGitHubRemoteUrl(trimmed, allowedHosts)
  }
  const clean = trimmed.replace(/^\/+/, '').replace(/\/+$/, '').replace(/\.git$/i, '')
  const parts = clean.split('/').filter(Boolean)
  if (parts.length === 2) {
    return validateRepoTarget(defaultHost || 'github.com', parts[0], parts[1], allowedHosts)
  }
  if (parts.length === 3) {
    return validateRepoTarget(parts[0], parts[1], parts[2], allowedHosts)
  }
  return null
}

export function parseGitRemotesOutput(text) {
  const map = new Map()
  for (const line of String(text || '').split(/\r?\n/)) {
    const match = /^(\S+)\s+(\S+)\s+\((fetch|push)\)$/.exec(line.trim())
    if (!match) continue
    const [, name, url, kind] = match
    const existing = map.get(name) ?? {}
    existing[kind] = url
    map.set(name, existing)
  }
  return map
}

function matchRemotePrefix(refName, remotesMap) {
  if (typeof refName !== 'string' || !refName) return null
  let best = null
  for (const name of remotesMap.keys()) {
    if (!refName.startsWith(`${name}/`)) continue
    if (best === null || name.length > best.length) best = name
  }
  return best
}

export function parseBranchRemoteConfig(rawNullOutput) {
  const branchRemotes = new Map()
  const branchMerges = new Map()
  const branchPushRemotes = new Map()
  let pushDefault = null

  for (const record of String(rawNullOutput || '').split('\0')) {
    if (!record) continue
    const nl = record.indexOf('\n')
    if (nl < 0) continue
    const key = record.slice(0, nl)
    const value = record.slice(nl + 1).trim()
    if (!value) continue
    if (key === 'remote.pushdefault') {
      pushDefault = value
      continue
    }
    if (!key.startsWith('branch.')) continue
    const dot = key.lastIndexOf('.')
    if (dot <= 'branch.'.length) continue
    const branchName = key.slice('branch.'.length, dot)
    const field = key.slice(dot + 1)
    if (field === 'remote') branchRemotes.set(branchName, value)
    else if (field === 'merge') branchMerges.set(branchName, value)
    else if (field === 'pushremote') branchPushRemotes.set(branchName, value)
  }

  return { branchRemotes, branchMerges, branchPushRemotes, pushDefault }
}

function parseRemoteHeadRemotes(rawOutput, remotesMap) {
  const found = []
  for (const line of String(rawOutput || '').split(/\r?\n/)) {
    if (!line) continue
    const [ref = '', symref = ''] = line.split('\0')
    if (!symref || !ref.startsWith(REMOTE_REF_PREFIX)) continue
    const shortRef = ref.slice(REMOTE_REF_PREFIX.length)
    const remoteName = matchRemotePrefix(shortRef, remotesMap)
    if (!remoteName) continue
    if (shortRef.slice(remoteName.length + 1) === 'HEAD' && !found.includes(remoteName)) {
      found.push(remoteName)
    }
  }
  return found
}

function resolveBranchRemoteHints(branch, config, remoteHeadRemotes, remotesMap) {
  let configuredRemote = null
  if (branch) {
    let cursor = branch
    const visited = new Set()
    while (cursor && !visited.has(cursor)) {
      visited.add(cursor)
      const remote = config.branchRemotes.get(cursor)
      if (!remote) break
      if (remote !== '.') {
        configuredRemote = remote
        break
      }
      const merge = config.branchMerges.get(cursor)
      if (!merge || !merge.startsWith(LOCAL_HEAD_PREFIX)) break
      cursor = merge.slice(LOCAL_HEAD_PREFIX.length)
    }
  }

  const branchPushRemote = branch ? (config.branchPushRemotes.get(branch) ?? null) : null
  const trackedRemotes = []
  for (const preferred of ['main', 'master']) {
    const remote = config.branchRemotes.get(preferred)
    if (remote && remote !== '.' && remotesMap.has(remote) && !trackedRemotes.includes(remote)) {
      trackedRemotes.push(remote)
    }
  }
  for (const remote of config.branchRemotes.values()) {
    if (remote && remote !== '.' && remotesMap.has(remote) && !trackedRemotes.includes(remote)) {
      trackedRemotes.push(remote)
    }
  }

  return {
    configuredRemote,
    branchPushRemote,
    pushDefault: config.pushDefault,
    remoteHeadRemotes,
    trackedRemotes,
  }
}

export function selectGitHubRemote(remotesMap, upstreamRef, allowedHosts, hints = {}) {
  const candidates = []
  const addCandidate = name => {
    if (typeof name === 'string' && name && !candidates.includes(name)) candidates.push(name)
  }

  if (typeof upstreamRef === 'string' && upstreamRef.includes('/')) {
    const matched = matchRemotePrefix(upstreamRef, remotesMap)
    addCandidate(matched ?? upstreamRef.split('/')[0])
  }
  addCandidate(hints.configuredRemote)
  addCandidate(hints.branchPushRemote)
  addCandidate(hints.pushDefault)
  addCandidate('origin')
  addCandidate('upstream')
  for (const name of hints.remoteHeadRemotes ?? []) addCandidate(name)
  for (const name of hints.trackedRemotes ?? []) addCandidate(name)
  for (const name of remotesMap.keys()) addCandidate(name)

  for (const name of candidates) {
    const entry = remotesMap.get(name)
    if (!entry) continue
    const parsed = parseGitHubRemoteUrl(entry.fetch, allowedHosts) ?? parseGitHubRemoteUrl(entry.push, allowedHosts)
    if (parsed) return { ...parsed, remoteName: name }
  }
  return null
}

function isSameOrAncestorPath(ancestor, target) {
  const rel = path.relative(path.resolve(ancestor), path.resolve(target))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel))
}

async function isBareRepoShapedDir(dir) {
  try {
    const [headInfo, objectsInfo, refsInfo] = await Promise.all([
      stat(path.join(dir, 'HEAD')),
      stat(path.join(dir, 'objects')),
      stat(path.join(dir, 'refs')),
    ])
    return headInfo.isFile() && objectsInfo.isDirectory() && refsInfo.isDirectory()
  } catch {
    return false
  }
}

async function hasGitMarkerAt(dir) {
  try {
    await lstat(path.join(dir, '.git'))
    const info = await stat(path.join(dir, '.git'))
    return info.isDirectory() || info.isFile()
  } catch {
    return false
  }
}

async function hasEnclosingWorktreeMarker(cwd) {
  let cwdInfo
  try {
    cwdInfo = await stat(cwd)
  } catch {
    return false
  }
  if (!cwdInfo.isDirectory()) return false

  let dir = await realpath(cwd).catch(() => path.resolve(cwd))
  while (true) {
    if (path.basename(dir) === '.git') return false
    if (await hasGitMarkerAt(dir)) return true
    if (await isBareRepoShapedDir(dir)) return false
    const parent = path.dirname(dir)
    if (parent === dir) return false
    dir = parent
  }
}

async function runGitRaw(cwd, args, signal) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(GIT_TIMEOUT_MS)]) : AbortSignal.timeout(GIT_TIMEOUT_MS)
  const { stdout } = await execResolvedCli(
    'git',
    ['--no-optional-locks', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', ...args],
    { cwd, env: buildGitEnv(), maxBuffer: MAX_BUFFER, signal: combined, encoding: 'utf8' },
  )
  return stdout
}

async function runGit(cwd, args, signal) {
  const stdout = await runGitRaw(cwd, args, signal)
  return stdout.trim()
}

export async function resolveGitWorktreeRoot(cwd, signal) {
  if (typeof cwd !== 'string' || !cwd) return null
  if (!(await hasEnclosingWorktreeMarker(cwd))) return null
  let raw
  try {
    raw = await runGitRaw(cwd, [
      'rev-parse',
      '--is-inside-work-tree',
      '--is-bare-repository',
      '--is-inside-git-dir',
      '--absolute-git-dir',
      '--show-prefix',
      '--show-toplevel',
    ], signal)
  } catch {
    return null
  }
  const lines = raw.replace(/\r?\n$/, '').split(/\r?\n/)
  if (lines.length < 6) return null
  const [insideWorkTree, isBare, insideGitDir, gitDir, prefix, root] = lines
  if (insideWorkTree !== 'true' || isBare !== 'false' || insideGitDir !== 'false') return null
  if (!root || !gitDir) return null

  const canonicalRoot = await realpath(root).catch(() => path.resolve(root))
  const canonicalGitDir = await realpath(gitDir).catch(() => path.resolve(gitDir))
  const canonicalCwd = prefix ? path.resolve(canonicalRoot, prefix) : canonicalRoot
  if (isSameOrAncestorPath(canonicalGitDir, canonicalRoot) || isSameOrAncestorPath(canonicalGitDir, canonicalCwd)) {
    return null
  }
  if (!(await hasGitMarkerAt(canonicalRoot))) return null
  return root
}

export async function detectGitHubRepo(cwd, allowedHosts, signal) {
  const root = await resolveGitWorktreeRoot(cwd, signal)
  if (!root) return null

  const [remotesRes, branchRes, shaRes, upstreamRes, configRes, remoteRefsRes] = await Promise.allSettled([
    runGit(root, ['remote', '-v'], signal),
    runGit(root, ['symbolic-ref', '--quiet', 'HEAD'], signal),
    runGit(root, ['rev-parse', '--short', 'HEAD'], signal),
    runGit(root, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}'], signal),
    runGitRaw(root, ['config', '--null', '--get-regexp', '^(branch\\..*\\.(remote|merge|pushremote)|remote\\.pushdefault)$'], signal),
    runGitRaw(root, ['for-each-ref', '--format=%(refname)%00%(symref)', REMOTE_REF_PREFIX], signal),
  ])

  if (remotesRes.status !== 'fulfilled') return null
  const remotesMap = parseGitRemotesOutput(remotesRes.value)
  const rawHead = branchRes.status === 'fulfilled' ? branchRes.value : ''
  const branch = rawHead.startsWith(LOCAL_HEAD_PREFIX) ? rawHead.slice(LOCAL_HEAD_PREFIX.length) : null
  const shortSha = shaRes.status === 'fulfilled' && shaRes.value ? shaRes.value : null
  const upstream = upstreamRes.status === 'fulfilled' && upstreamRes.value ? upstreamRes.value : null
  const config = parseBranchRemoteConfig(configRes.status === 'fulfilled' ? configRes.value : '')
  const remoteHeadRemotes = parseRemoteHeadRemotes(remoteRefsRes.status === 'fulfilled' ? remoteRefsRes.value : '', remotesMap)
  const hints = resolveBranchRemoteHints(branch, config, remoteHeadRemotes, remotesMap)
  const selected = selectGitHubRemote(remotesMap, upstream, allowedHosts, hints)
  if (!selected) return null

  return {
    ...selected,
    root,
    branch,
    shortSha,
    detached: branch === null,
    upstream,
  }
}

export function classifyGhError(error, host) {
  const code = error?.code
  if (code === 'ENOENT') {
    return {
      authState: 'unavailable',
      message: 'GitHub CLI (gh) is not installed on the host.',
      loginCommand: null,
    }
  }
  if (error?.name === 'AbortError' || code === 'ABORT_ERR') {
    return {
      authState: 'unavailable',
      message: 'GitHub request timed out.',
      loginCommand: null,
    }
  }
  const stderr = typeof error?.stderr === 'string' ? error.stderr.trim() : ''
  const stdout = typeof error?.stdout === 'string' ? error.stdout.trim() : ''
  const detail = firstDiagnosticLine(stderr) || firstDiagnosticLine(stdout) || (error instanceof Error ? error.message : String(error))

  const combined = `${stderr}\n${stdout}\n${detail}`
  const cooldownMatch = /1Password authorization was recently cancelled;\s*cooling down\s*\((\d+)s\)/i.exec(combined)
  if (cooldownMatch) {
    return {
      authState: 'cooldown',
      cooldownSeconds: Number(cooldownMatch[1]),
      message: detail || '1Password authorization is cooling down.',
      loginCommand: null,
    }
  }
  if (/1Password[^\n]*(?:cancel|denied|biometric|locked)|(?:cancel|denied|biometric)[^\n]*1Password|认证已取消/i.test(combined)) {
    return {
      authState: 'cooldown',
      cooldownSeconds: 0,
      message: detail || '1Password authorization was cancelled.',
      loginCommand: null,
    }
  }
  if (/not logged into|gh auth login|authentication|bad credentials|requires authentication|HTTP 401/i.test(combined)) {
    return {
      authState: 'unauthenticated',
      message: detail || `Sign in to ${host} with GitHub CLI.`,
      loginCommand: `gh auth login --hostname ${host}`,
    }
  }
  if (/rate limit|secondary rate limit|HTTP 429|API rate limit exceeded/i.test(combined)) {
    return {
      authState: 'rate-limited',
      message: detail || 'GitHub API rate limit exceeded.',
      loginCommand: null,
    }
  }
  if (/Could not resolve to a Repository|NOT_FOUND|HTTP 404/i.test(combined)) {
    return {
      authState: 'not-found',
      message: detail || 'Repository not found or inaccessible.',
      loginCommand: null,
    }
  }
  return {
    authState: 'error',
    message: detail || 'Unable to query GitHub.',
    loginCommand: null,
  }
}

function firstDiagnosticLine(text) {
  if (!text) return ''
  for (const line of text.split(/\r?\n/)) {
    const clean = line.trim()
    if (!clean) continue
    if (clean.startsWith('{')) {
      try {
        const parsed = JSON.parse(text)
        if (typeof parsed?.message === 'string' && parsed.message) return parsed.message
        if (Array.isArray(parsed?.errors) && typeof parsed.errors[0]?.message === 'string') return parsed.errors[0].message
      } catch {}
    }
    return clean.slice(0, 260)
  }
  return ''
}

async function runGh(args, signal, timeoutMs = GH_TIMEOUT_MS) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs)
  const { stdout } = await execResolvedCli('gh', args, {
    env: buildGhEnv(),
    maxBuffer: MAX_BUFFER,
    signal: combined,
    encoding: 'utf8',
  })
  return stdout
}

async function runGhJson(args, signal) {
  const stdout = await runGh(args, signal)
  return JSON.parse(stdout)
}

async function runGhGraphqlTolerant(args, signal) {
  try {
    return await runGhJson(args, signal)
  } catch (error) {
    // external: gh api graphql exits non-zero when any individual alias has a GraphQL error even though partial data is on stdout
    const stdout = typeof error?.stdout === 'string' ? error.stdout.trim() : ''
    if (stdout.startsWith('{')) {
      try {
        const parsed = JSON.parse(stdout)
        if (parsed && typeof parsed === 'object' && 'data' in parsed) return parsed
      } catch {}
    }
    throw error
  }
}

const OVERVIEW_QUERY = `
query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    nameWithOwner
    description
    url
    isPrivate
    isArchived
    stargazerCount
    forkCount
    pushedAt
    viewerPermission
    primaryLanguage { name color }
    defaultBranchRef {
      name
    }
    openPrs: pullRequests(states: OPEN, first: 15, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes {
        number
        title
        url
        isDraft
        state
        createdAt
        updatedAt
        headRefName
        baseRefName
        reviewDecision
        additions
        deletions
        changedFiles
        author { login }
        comments { totalCount }
        labels(first: 5) { nodes { name color } }
        commits(last: 1) {
          nodes {
            commit {
              statusCheckRollup { state }
            }
          }
        }
      }
    }
    openIssues: issues(states: OPEN, first: 15, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes {
        number
        title
        url
        state
        createdAt
        updatedAt
        author { login }
        comments { totalCount }
        labels(first: 5) { nodes { name color } }
        assignees(first: 3) { nodes { login } }
      }
    }
    latestRelease {
      tagName
      name
      url
      publishedAt
      isPrerelease
      isDraft
    }
  }
}
`

function mapLabels(connection) {
  return (connection?.nodes ?? [])
    .filter(Boolean)
    .map(label => ({ name: label.name, color: label.color || null }))
}

function mapPullRequest(node) {
  const rollupState = node.commits?.nodes?.[0]?.commit?.statusCheckRollup?.state ?? null
  return {
    number: node.number,
    title: node.title,
    url: node.url,
    isDraft: Boolean(node.isDraft),
    state: node.state,
    createdAt: node.createdAt,
    updatedAt: node.updatedAt,
    headRefName: node.headRefName,
    baseRefName: node.baseRefName,
    reviewDecision: node.reviewDecision ?? null,
    additions: node.additions ?? 0,
    deletions: node.deletions ?? 0,
    changedFiles: node.changedFiles ?? 0,
    author: node.author?.login ?? 'ghost',
    commentsCount: node.comments?.totalCount ?? 0,
    labels: mapLabels(node.labels),
    checksState: rollupState,
  }
}

function mapIssue(node) {
  return {
    number: node.number,
    title: node.title,
    url: node.url,
    state: node.state,
    createdAt: node.createdAt,
    updatedAt: node.updatedAt,
    author: node.author?.login ?? 'ghost',
    commentsCount: node.comments?.totalCount ?? 0,
    labels: mapLabels(node.labels),
    assignees: (node.assignees?.nodes ?? []).filter(Boolean).map(user => user.login),
  }
}

function stripFencedCodeBlocks(text) {
  return String(text || '').replace(/```[\s\S]*?```/g, match => ' '.repeat(match.length))
}

function buildSnippet(rawText, matchIndex, matchLength) {
  const start = Math.max(0, matchIndex - SNIPPET_BEFORE)
  const end = Math.min(rawText.length, matchIndex + matchLength + SNIPPET_AFTER)
  const core = rawText.slice(start, end).replace(/\s+/g, ' ').trim()
  const prefix = start > 0 ? '…' : ''
  const suffix = end < rawText.length ? '…' : ''
  return `${prefix}${core}${suffix}`
}

function collectConversationEntries(events) {
  if (!Array.isArray(events)) return []
  const entries = []
  let index = 0
  for (const event of events) {
    if (!event || typeof event !== 'object') continue
    const seq = typeof event.seq === 'number' && Number.isSafeInteger(event.seq) ? event.seq : null
    if (event.type === 'user/message') {
      const sourceKind = event.data?.source?.kind
      if (sourceKind && sourceKind !== 'user' && sourceKind !== 'steering') continue
      const nodeKey = event.data?.id !== undefined ? `13:input-message${String(event.data.id)}` : null
      const blocks = event.data?.content
      if (Array.isArray(blocks)) {
        for (const block of blocks) {
          if (block?.type === 'text' && typeof block.text === 'string' && block.text) {
            entries.push({ index: index++, seq, role: 'user', nodeKey, turn: null, text: block.text })
          }
        }
      }
    } else if (event.type === 'assistant/message') {
      const turn = typeof event.data?.turn === 'number' && Number.isSafeInteger(event.data.turn) ? event.data.turn : null
      const step = typeof event.data?.step === 'number' && Number.isSafeInteger(event.data.step) ? event.data.step : null
      const nodeKey = turn !== null && step !== null ? `14:assistant-step${turn}:${step}` : null
      const blocks = event.data?.message?.content
      if (Array.isArray(blocks)) {
        for (const block of blocks) {
          if (block?.type === 'text' && typeof block.text === 'string' && block.text) {
            entries.push({ index: index++, seq, role: 'assistant', nodeKey, turn, text: block.text })
          }
        }
      }
    }
  }
  return entries
}

const REF_URL_PATH = /^\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(issues|pull)\/([1-9]\d{0,9})(?:\/.*)?$/i
const REF_CROSS_REPO = /^(?:(PR|pull\s+request|issue)\s+)?([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})#([1-9]\d{0,9})$/i
const REF_LOCAL = /^(?:(PR|pull\s+request|issue)\s+)?#?([1-9]\d{0,9})$/i

function kindHintFromPrefix(prefix) {
  if (!prefix) return 'auto'
  return /^issue/i.test(prefix) ? 'issue' : 'pr'
}

export function isDisallowedGitHubHostUrl(raw, allowedHosts = normalizeHosts()) {
  if (typeof raw !== 'string') return false
  const trimmed = raw.trim()
  if (!/^https?:\/\//i.test(trimmed)) return false
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
  if (!REF_URL_PATH.test(parsed.pathname)) return false
  const host = (parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname).toLowerCase()
  return !allowedHosts.has(host)
}

export function parseGitHubRefInput(raw, defaultTarget = null, allowedHosts = normalizeHosts()) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  if (/^https?:\/\//i.test(trimmed)) {
    let parsed
    try {
      parsed = new URL(trimmed)
    } catch {
      return null
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const pathMatch = REF_URL_PATH.exec(parsed.pathname)
    if (!pathMatch) return null
    const [, rawOwner, rawRepo, rawSegment, rawNum] = pathMatch
    const host = (parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname).toLowerCase()
    const target = validateRepoTarget(host, rawOwner, rawRepo, allowedHosts)
    if (!target) return null
    const number = Number.parseInt(rawNum, 10)
    if (!Number.isSafeInteger(number) || number <= 0) return null
    const segment = rawSegment.toLowerCase()
    return {
      key: `item:${target.host}/${target.fullName}#${number}`,
      host: target.host,
      owner: target.owner,
      repo: target.repo,
      fullName: target.fullName,
      number,
      kindHint: segment === 'pull' ? 'pr' : 'issue',
      url: `${target.url}/${segment}/${number}`,
    }
  }

  const crossMatch = REF_CROSS_REPO.exec(trimmed)
  if (crossMatch) {
    const [, prefix, rawOwner, rawRepo, rawNum] = crossMatch
    const host = defaultTarget?.host ?? 'github.com'
    const target = validateRepoTarget(host, rawOwner, rawRepo, allowedHosts)
    if (!target) return null
    const number = Number.parseInt(rawNum, 10)
    if (!Number.isSafeInteger(number) || number <= 0) return null
    const kindHint = kindHintFromPrefix(prefix)
    const segment = kindHint === 'pr' ? 'pull' : 'issues'
    return {
      key: `item:${target.host}/${target.fullName}#${number}`,
      host: target.host,
      owner: target.owner,
      repo: target.repo,
      fullName: target.fullName,
      number,
      kindHint,
      url: `${target.url}/${segment}/${number}`,
    }
  }

  if (defaultTarget) {
    const localMatch = REF_LOCAL.exec(trimmed)
    if (localMatch) {
      const [, prefix, rawNum] = localMatch
      const target = validateRepoTarget(defaultTarget.host, defaultTarget.owner, defaultTarget.repo, allowedHosts)
      if (!target) return null
      const number = Number.parseInt(rawNum, 10)
      if (!Number.isSafeInteger(number) || number <= 0) return null
      const kindHint = kindHintFromPrefix(prefix)
      const segment = kindHint === 'pr' ? 'pull' : 'issues'
      return {
        key: `item:${target.host}/${target.fullName}#${number}`,
        host: target.host,
        owner: target.owner,
        repo: target.repo,
        fullName: target.fullName,
        number,
        kindHint,
        url: `${target.url}/${segment}/${number}`,
      }
    }
  }

  return null
}

export function extractGitHubMentions(events, defaultTarget = null, allowedHosts = normalizeHosts()) {
  const entries = collectConversationEntries(events)
  if (entries.length === 0) return []

  const found = new Map()
  const occurrencesByKey = new Map()
  const seenMsgByKey = new Map()

  const record = (key, entry, convEntry, match) => {
    found.delete(key)
    found.set(key, entry)
    let seen = seenMsgByKey.get(key)
    if (!seen) {
      seen = new Set()
      seenMsgByKey.set(key, seen)
    }
    const msgId = convEntry.nodeKey ?? (convEntry.seq !== null ? `seq:${convEntry.seq}` : `idx:${convEntry.index}`)
    if (seen.has(msgId)) return
    seen.add(msgId)
    let list = occurrencesByKey.get(key)
    if (!list) {
      list = []
      occurrencesByKey.set(key, list)
    }
    list.push({
      seq: convEntry.seq,
      role: convEntry.role,
      nodeKey: convEntry.nodeKey,
      turn: convEntry.turn,
      matchText: match[0],
      snippet: buildSnippet(convEntry.text, match.index ?? 0, match[0].length),
    })
  }

  const urlPattern = /https?:\/\/([A-Za-z0-9.-]+(?::\d+)?)\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(issues|pull|actions\/runs)\/(\d+)(?=[/?#\s),.\]}"'`]|$)/gi
  const crossRepoPattern = /(?<![A-Za-z0-9._/@:-])([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})#([1-9]\d{0,6})\b/g
  const keywordNumPattern = /\b(?:PR|pull\s+request|issue)s?\s+#?([1-9]\d{0,6})\b/gi
  const bareHashPattern = /(?<![A-Za-z0-9_&#:/.-])#([1-9]\d{0,6})\b/g

  for (const convEntry of entries) {
    const rawText = convEntry.text
    for (const match of rawText.matchAll(urlPattern)) {
      const [, rawHost, rawOwner, rawRepo, segment, rawId] = match
      const target = validateRepoTarget(rawHost, rawOwner, rawRepo, allowedHosts)
      if (!target) continue
      const lowerSeg = segment.toLowerCase()
      if (lowerSeg === 'actions/runs') {
        const key = `run:${target.host}/${target.fullName}/${rawId}`
        record(key, {
          key,
          kind: 'run',
          explicit: true,
          ...target,
          runId: rawId,
          url: `${target.url}/actions/runs/${rawId}`,
        }, convEntry, match)
      } else {
        const number = Number.parseInt(rawId, 10)
        if (!Number.isSafeInteger(number) || number <= 0) continue
        const key = `item:${target.host}/${target.fullName}#${number}`
        record(key, {
          key,
          kind: lowerSeg === 'pull' ? 'pr' : 'issue',
          explicit: true,
          ...target,
          number,
          url: `${target.url}/${lowerSeg}/${number}`,
        }, convEntry, match)
      }
    }

    const prose = stripFencedCodeBlocks(rawText)
    const defaultHost = defaultTarget?.host ?? 'github.com'

    for (const match of prose.matchAll(crossRepoPattern)) {
      const [, rawOwner, rawRepo, rawNum] = match
      const target = validateRepoTarget(defaultHost, rawOwner, rawRepo, allowedHosts)
      if (!target) continue
      const number = Number.parseInt(rawNum, 10)
      if (!Number.isSafeInteger(number) || number <= 0) continue
      const key = `item:${target.host}/${target.fullName}#${number}`
      if (!found.has(key)) {
        record(key, {
          key,
          kind: 'auto',
          explicit: false,
          ...target,
          number,
          url: `${target.url}/issues/${number}`,
        }, convEntry, match)
      } else {
        record(key, found.get(key), convEntry, match)
      }
    }

    if (defaultTarget) {
      for (const pattern of [keywordNumPattern, bareHashPattern]) {
        for (const match of prose.matchAll(pattern)) {
          const number = Number.parseInt(match[1], 10)
          if (!Number.isSafeInteger(number) || number <= 0) continue
          const key = `item:${defaultTarget.host}/${defaultTarget.fullName}#${number}`
          if (!found.has(key)) {
            record(key, {
              key,
              kind: 'auto',
              explicit: false,
              host: defaultTarget.host,
              owner: defaultTarget.owner,
              repo: defaultTarget.repo,
              fullName: defaultTarget.fullName,
              number,
              url: `${defaultTarget.url}/issues/${number}`,
            }, convEntry, match)
          } else {
            record(key, found.get(key), convEntry, match)
          }
        }
      }
    }
  }

  return [...found.values()].toReversed().slice(0, MAX_MENTIONS).map(item => ({
    ...item,
    occurrences: (occurrencesByKey.get(item.key) ?? []).toReversed().slice(0, MAX_OCCURRENCES),
  }))
}

function buildMentionGraphqlQuery(refs) {
  const fields = refs.map((ref, idx) => `
    m${idx}: repository(owner: ${JSON.stringify(ref.owner)}, name: ${JSON.stringify(ref.repo)}) {
      nameWithOwner
      item: issueOrPullRequest(number: ${ref.number}) {
        __typename
        ... on Issue {
          number title url state stateReason createdAt updatedAt
          author { login }
          comments { totalCount }
          labels(first: 5) { nodes { name color } }
          assignees(first: 3) { nodes { login } }
        }
        ... on PullRequest {
          number title url state isDraft createdAt updatedAt
          headRefName baseRefName reviewDecision additions deletions changedFiles
          author { login }
          comments { totalCount }
          labels(first: 5) { nodes { name color } }
          commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
        }
      }
    }
  `).join('\n')
  return `query {\n${fields}\n}`
}

export async function resolveGitHubMentions(refs, signal, options = {}) {
  const { throwOnError = false } = options
  if (!Array.isArray(refs) || refs.length === 0) return []

  const itemRefs = refs.filter(ref => ref.kind !== 'run')
  if (itemRefs.length === 0) return []

  const resolvedByKey = new Map()

  const itemsByHost = new Map()
  for (const ref of itemRefs) {
    const list = itemsByHost.get(ref.host) ?? []
    list.push(ref)
    itemsByHost.set(ref.host, list)
  }

  const hostTasks = [...itemsByHost.entries()].map(async ([host, hostRefs]) => {
    const query = buildMentionGraphqlQuery(hostRefs)
    try {
      const payload = await runGhGraphqlTolerant([
        'api', 'graphql',
        '--hostname', host,
        '-f', `query=${query}`,
      ], signal)
      const data = payload?.data ?? {}
      hostRefs.forEach((ref, idx) => {
        const repoNode = data[`m${idx}`]
        const item = repoNode?.item
        if (!item) return
        const canonicalFull = repoNode.nameWithOwner || ref.fullName
        const [canonicalOwner, canonicalRepo] = canonicalFull.includes('/') ? canonicalFull.split('/') : [ref.owner, ref.repo]
        if (item.__typename === 'PullRequest') {
          resolvedByKey.set(ref.key, {
            kind: 'pr',
            host: ref.host,
            owner: canonicalOwner,
            repo: canonicalRepo,
            fullName: canonicalFull,
            ...mapPullRequest(item),
          })
        } else if (item.__typename === 'Issue') {
          resolvedByKey.set(ref.key, {
            kind: 'issue',
            host: ref.host,
            owner: canonicalOwner,
            repo: canonicalRepo,
            fullName: canonicalFull,
            ...mapIssue(item),
          })
        }
      })
    } catch (error) {
      if (throwOnError) throw error
      for (const ref of hostRefs) {
        if (!ref.explicit) continue
        resolvedByKey.set(ref.key, {
          kind: ref.kind === 'pr' ? 'pr' : 'issue',
          host: ref.host,
          owner: ref.owner,
          repo: ref.repo,
          fullName: ref.fullName,
          number: ref.number,
          title: `${ref.fullName}#${ref.number}`,
          url: ref.url,
          state: 'UNKNOWN',
          isDraft: false,
          author: '',
          updatedAt: null,
          labels: [],
          unresolved: true,
        })
      }
    }
  })

  if (throwOnError) await Promise.all(hostTasks)
  else await Promise.allSettled(hostTasks)

  const ordered = []
  for (const ref of itemRefs) {
    const resolved = resolvedByKey.get(ref.key)
    if (resolved) ordered.push({ ...resolved, refKey: ref.key })
  }
  return ordered
}

export async function fetchGitHubOverview(target, signal) {
  const gqlArgs = [
    'api', 'graphql',
    '--hostname', target.host,
    '-F', `owner=${target.owner}`,
    '-F', `name=${target.repo}`,
    '-f', `query=${OVERVIEW_QUERY}`,
  ]

  let payload
  try {
    payload = await runGhJson(gqlArgs, signal)
  } catch (reason) {
    const failure = classifyGhError(reason, target.host)
    return {
      linked: true,
      authState: failure.authState,
      error: failure.message,
      loginCommand: failure.loginCommand,
      fetchedAt: Date.now(),
      remote: target,
      repo: null,
      pullRequests: [],
      pullRequestsTotal: 0,
      issues: [],
      issuesTotal: 0,
      latestRelease: null,
    }
  }

  const repoNode = payload?.data?.repository
  if (!repoNode) {
    const msg = payload?.errors?.[0]?.message || 'Repository not found.'
    const failure = classifyGhError(new Error(msg), target.host)
    return {
      linked: true,
      authState: failure.authState,
      error: failure.message,
      loginCommand: failure.loginCommand,
      fetchedAt: Date.now(),
      remote: target,
      repo: null,
      pullRequests: [],
      pullRequestsTotal: 0,
      issues: [],
      issuesTotal: 0,
      latestRelease: null,
    }
  }

  const pullRequests = (repoNode.openPrs?.nodes ?? []).filter(Boolean).map(mapPullRequest)
  const issues = (repoNode.openIssues?.nodes ?? []).filter(Boolean).map(mapIssue)

  return {
    linked: true,
    authState: 'ready',
    error: null,
    loginCommand: null,
    fetchedAt: Date.now(),
    remote: target,
    repo: {
      fullName: repoNode.nameWithOwner,
      description: repoNode.description ?? '',
      url: repoNode.url,
      isPrivate: Boolean(repoNode.isPrivate),
      isArchived: Boolean(repoNode.isArchived),
      stars: repoNode.stargazerCount ?? 0,
      forks: repoNode.forkCount ?? 0,
      pushedAt: repoNode.pushedAt ?? null,
      defaultBranch: repoNode.defaultBranchRef?.name ?? null,
      primaryLanguage: repoNode.primaryLanguage ?? null,
      viewerPermission: repoNode.viewerPermission ?? null,
    },
    pullRequests,
    pullRequestsTotal: repoNode.openPrs?.totalCount ?? pullRequests.length,
    issues,
    issuesTotal: repoNode.openIssues?.totalCount ?? issues.length,
    latestRelease: repoNode.latestRelease ?? null,
  }
}

async function runGhTail(args, signal, timeoutMs = GH_LOG_TIMEOUT_MS) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs)
  const env = buildGhEnv()
  const command = await resolveCliExecutable('gh', { env, signal: combined })
  return await new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let stderr = ''
    let settled = false
    const finish = (error, value) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(value)
    }
    const child = spawn(command, args, {
      env,
      signal: combined,
      killSignal: 'SIGKILL',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    child.stdout.on('data', chunk => {
      chunks.push(chunk)
      size += chunk.length
      while (chunks.length > 1 && size - chunks[0].length >= MAX_LOG_READ_BYTES) {
        size -= chunks.shift().length
      }
    })
    child.stderr.on('data', chunk => {
      if (stderr.length < 4096) stderr += chunk.toString('utf8')
    })
    child.once('error', error => finish(error))
    child.once('close', code => {
      if (code === 0) finish(null, Buffer.concat(chunks).toString('utf8'))
      else finish(Object.assign(new Error(`gh exited with code ${code}`), { code, stderr }))
    })
  })
}

function tailJobLog(raw) {
  const lines = String(raw || '').replace(ANSI_PATTERN, '').split(/\r?\n/)
    .map(line => line.replace(LOG_TIMESTAMP_PATTERN, '').trimEnd())
  while (lines.length > 0 && !lines.at(-1)) lines.pop()
  const kept = []
  let bytes = 0
  for (let i = lines.length - 1; i >= 0 && kept.length < MAX_LOG_TAIL_LINES; i--) {
    const lineBytes = Buffer.byteLength(lines[i], 'utf8') + 1
    if (bytes + lineBytes > MAX_LOG_TAIL_BYTES) {
      if (kept.length === 0) kept.push(Buffer.from(lines[i], 'utf8').subarray(-(MAX_LOG_TAIL_BYTES - 1)).toString('utf8'))
      break
    }
    bytes += lineBytes
    kept.push(lines[i])
  }
  return kept.toReversed().join('\n')
}

function rememberJobLogTail(key, value) {
  jobLogTailCache.delete(key)
  jobLogTailCache.set(key, value)
  while (jobLogTailCache.size > MAX_LOG_CACHE) {
    const oldest = jobLogTailCache.keys().next().value
    if (oldest === undefined) break
    jobLogTailCache.delete(oldest)
  }
}

async function fetchJobLogTail(target, check, signal) {
  const cacheKey = check.completedAt ? `${target.host}/${target.fullName}:${check.id}:${check.completedAt}` : null
  if (cacheKey && jobLogTailCache.has(cacheKey)) {
    const cached = jobLogTailCache.get(cacheKey)
    rememberJobLogTail(cacheKey, cached)
    return cached
  }
  const raw = await runGhTail([
    'api', '--hostname', target.host,
    `repos/${target.owner}/${target.repo}/actions/jobs/${check.id}/logs`,
  ], signal)
  const tail = tailJobLog(raw)
  if (cacheKey && tail) rememberJobLogTail(cacheKey, tail)
  return tail || undefined
}

async function fetchCheckAnnotations(target, check, signal) {
  const list = await runGhJson([
    'api', '--hostname', target.host,
    `repos/${target.owner}/${target.repo}/check-runs/${check.id}/annotations?per_page=${MAX_ANNOTATIONS}`,
  ], signal)
  if (!Array.isArray(list)) return []
  return list.slice(0, MAX_ANNOTATIONS).map(item => ({
    path: typeof item?.path === 'string' ? item.path : '',
    line: Number.isSafeInteger(item?.start_line) ? item.start_line : null,
    level: typeof item?.annotation_level === 'string' ? item.annotation_level : 'failure',
    title: typeof item?.title === 'string' ? item.title.slice(0, 200) : '',
    message: String(item?.message ?? '').slice(0, MAX_ANNOTATION_CHARS),
  }))
}

function classifyCheckRun(run) {
  if (run?.status !== 'completed') return 'pending'
  if (FAILING_CONCLUSIONS.has(run.conclusion)) return 'failed'
  if (PASSING_CONCLUSIONS.has(run.conclusion)) return 'passed'
  return 'other'
}

function classifyStatus(status) {
  if (status?.state === 'failure' || status?.state === 'error') return 'failed'
  if (status?.state === 'pending') return 'pending'
  if (status?.state === 'success') return 'passed'
  return 'other'
}

export async function fetchGitHubPrChecks(target, prNumber, signal) {
  const base = `repos/${target.owner}/${target.repo}`
  const api = apiPath => runGhJson(['api', '--hostname', target.host, apiPath], signal)
  const pr = await api(`${base}/pulls/${prNumber}`)
  const sha = typeof pr?.head?.sha === 'string' ? pr.head.sha : ''
  if (!/^[0-9a-f]{7,64}$/i.test(sha)) throw new Error('Pull request head commit not found.')

  const [runsRes, statusRes] = await Promise.allSettled([
    api(`${base}/commits/${sha}/check-runs?per_page=100`),
    api(`${base}/commits/${sha}/status?per_page=100`),
  ])
  if (runsRes.status === 'rejected' && statusRes.status === 'rejected') throw runsRes.reason
  const runs = runsRes.status === 'fulfilled' && Array.isArray(runsRes.value?.check_runs) ? runsRes.value.check_runs : []
  const statuses = statusRes.status === 'fulfilled' && Array.isArray(statusRes.value?.statuses) ? statusRes.value.statuses : []

  const summary = { total: runs.length + statuses.length, failed: 0, pending: 0, passed: 0 }
  const failing = []
  for (const run of runs) {
    const state = classifyCheckRun(run)
    if (state in summary) summary[state]++
    if (state !== 'failed') continue
    failing.push({
      kind: 'check',
      id: Number.isSafeInteger(run.id) ? run.id : null,
      name: String(run.name ?? ''),
      conclusion: run.conclusion ?? null,
      detailsUrl: run.html_url || run.details_url || null,
      completedAt: run.completed_at ?? null,
      title: typeof run.output?.title === 'string' ? run.output.title.slice(0, 200) : '',
      actions: run.app?.slug === undefined || run.app?.slug === 'github-actions',
      annotationsCount: Number.isSafeInteger(run.output?.annotations_count) ? run.output.annotations_count : null,
    })
  }
  for (const status of statuses) {
    const state = classifyStatus(status)
    if (state in summary) summary[state]++
    if (state !== 'failed') continue
    failing.push({
      kind: 'status',
      id: null,
      name: String(status.context ?? ''),
      conclusion: status.state ?? null,
      detailsUrl: status.target_url || null,
      completedAt: status.updated_at ?? null,
      title: typeof status.description === 'string' ? status.description.slice(0, 200) : '',
      actions: false,
      annotationsCount: 0,
    })
  }

  const shown = failing.slice(0, MAX_FAILING_CHECKS)
  const detailed = shown.filter(check => check.kind === 'check' && check.id !== null && check.actions).slice(0, MAX_DETAILED_CHECKS)
  await Promise.all(detailed.map(async check => {
    const [annotations, logTail] = await Promise.all([
      check.annotationsCount === 0 ? Promise.resolve(undefined) : fetchCheckAnnotations(target, check, signal).catch(() => undefined),
      fetchJobLogTail(target, check, signal).catch(() => undefined),
    ])
    if (annotations?.length) check.annotations = annotations
    if (logTail) check.logTail = logTail
  }))

  return {
    number: prNumber,
    title: typeof pr?.title === 'string' ? pr.title : '',
    url: typeof pr?.html_url === 'string' ? pr.html_url : `${target.url}/pull/${prNumber}`,
    sha,
    remote: { host: target.host, owner: target.owner, repo: target.repo, fullName: target.fullName },
    summary,
    checks: shown.map(check => ({
      kind: check.kind,
      id: check.id,
      name: check.name,
      conclusion: check.conclusion,
      detailsUrl: check.detailsUrl,
      completedAt: check.completedAt,
      title: check.title,
      actions: Boolean(check.actions),
      ...(check.annotations ? { annotations: check.annotations } : {}),
      ...(check.logTail ? { logTail: check.logTail } : {}),
    })),
    truncated: failing.length > shown.length,
    fetchedAt: Date.now(),
  }
}

const PR_DETAIL_QUERY = `
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    nameWithOwner
    pullRequest(number: $number) {
      number
      title
      url
      state
      isDraft
      createdAt
      updatedAt
      mergedAt
      closedAt
      headRefName
      baseRefName
      reviewDecision
      additions
      deletions
      changedFiles
      body
      author { login }
      labels(first: 20) { nodes { name color } }
      assignees(first: 10) { nodes { login } }
      comments(last: ${MAX_DETAIL_COMMENTS}) {
        totalCount
        nodes {
          author { login }
          createdAt
          updatedAt
          body
        }
      }
      files(first: ${MAX_DETAIL_FILES}) {
        totalCount
        nodes {
          path
          additions
          deletions
          changeType
        }
      }
      commits(last: 1) {
        nodes {
          commit {
            oid
            statusCheckRollup { state }
          }
        }
      }
    }
  }
}
`

const ISSUE_DETAIL_QUERY = `
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    nameWithOwner
    issue(number: $number) {
      number
      title
      url
      state
      stateReason
      createdAt
      updatedAt
      closedAt
      body
      author { login }
      labels(first: 20) { nodes { name color } }
      assignees(first: 10) { nodes { login } }
      comments(last: ${MAX_DETAIL_COMMENTS}) {
        totalCount
        nodes {
          author { login }
          createdAt
          updatedAt
          body
        }
      }
    }
  }
}
`

function truncateUtf8(raw, maxBytes, suffix = '\n\n[... truncated ...]') {
  const str = typeof raw === 'string' ? raw : ''
  if (Buffer.byteLength(str, 'utf8') <= maxBytes) return { text: str, truncated: false }
  const suffixBytes = Buffer.byteLength(suffix, 'utf8')
  const budget = Math.max(0, maxBytes - suffixBytes)
  let buf = Buffer.from(str, 'utf8').subarray(0, budget)
  let end = buf.length
  while (end > 0 && (buf[end - 1] & 0xc0) === 0x80) end--
  if (end > 0) {
    const lead = buf[end - 1]
    const seqLen = (lead & 0x80) === 0 ? 1 : ((lead & 0xe0) === 0xc0 ? 2 : ((lead & 0xf0) === 0xe0 ? 3 : 4))
    if (buf.length - (end - 1) < seqLen) buf = buf.subarray(0, end - 1)
  }
  return { text: `${buf.toString('utf8')}${suffix}`, truncated: true }
}

function mapDetailComments(connection) {
  return (connection?.nodes ?? [])
    .filter(Boolean)
    .slice(-MAX_DETAIL_COMMENTS)
    .map(node => {
      const body = truncateUtf8(node.body ?? '', MAX_COMMENT_BODY_BYTES)
      return {
        author: node.author?.login ?? 'ghost',
        createdAt: node.createdAt ?? null,
        updatedAt: node.updatedAt ?? null,
        body: body.text,
        truncated: body.truncated,
      }
    })
}

function resolveDetailTarget(target, options) {
  const hosts = options?.allowedHosts instanceof Set
    ? options.allowedHosts
    : (Array.isArray(options?.allowedHosts)
      ? normalizeHosts(options.allowedHosts)
      : normalizeHosts(target?.host ? [target.host] : undefined))
  const validated = validateRepoTarget(target?.host, target?.owner, target?.repo, hosts)
  if (!validated) throw new Error('Repository is not an allowed GitHub target.')
  return validated
}

export async function fetchGitHubPrDetail(target, prNumber, signal, options = {}) {
  if (!Number.isSafeInteger(prNumber) || prNumber <= 0) {
    throw new Error('Invalid pull request number.')
  }
  const validated = resolveDetailTarget(target, options)
  const payload = await runGhGraphqlTolerant([
    'api', 'graphql',
    '--hostname', validated.host,
    '-f', `owner=${validated.owner}`,
    '-f', `name=${validated.repo}`,
    '-F', `number=${prNumber}`,
    '-f', `query=${PR_DETAIL_QUERY}`,
  ], signal)
  const repoNode = payload?.data?.repository
  if (!repoNode) {
    throw new Error(payload?.errors?.[0]?.message || 'Repository not found.')
  }
  const prNode = repoNode.pullRequest
  if (!prNode) {
    throw new Error(payload?.errors?.[0]?.message || `Pull request #${prNumber} not found in ${validated.fullName}.`)
  }
  const canonicalFull = repoNode.nameWithOwner || validated.fullName
  const [canonicalOwner, canonicalRepo] = canonicalFull.includes('/') ? canonicalFull.split('/') : [validated.owner, validated.repo]
  const body = truncateUtf8(prNode.body ?? '', MAX_DETAIL_BODY_BYTES)
  const comments = mapDetailComments(prNode.comments)
  const files = (prNode.files?.nodes ?? [])
    .filter(Boolean)
    .slice(0, MAX_DETAIL_FILES)
    .map(file => ({
      path: typeof file.path === 'string' ? file.path : '',
      additions: Number.isFinite(file.additions) ? file.additions : 0,
      deletions: Number.isFinite(file.deletions) ? file.deletions : 0,
      changeType: typeof file.changeType === 'string' ? file.changeType : null,
    }))
  const lastCommit = prNode.commits?.nodes?.[0]?.commit
  return {
    kind: 'pr',
    host: validated.host,
    owner: canonicalOwner,
    repo: canonicalRepo,
    fullName: canonicalFull,
    number: prNode.number,
    title: prNode.title ?? '',
    url: prNode.url ?? `${validated.url}/pull/${prNumber}`,
    state: prNode.state ?? 'UNKNOWN',
    isDraft: Boolean(prNode.isDraft),
    createdAt: prNode.createdAt ?? null,
    updatedAt: prNode.updatedAt ?? null,
    mergedAt: prNode.mergedAt ?? null,
    closedAt: prNode.closedAt ?? null,
    headRefName: prNode.headRefName ?? '',
    baseRefName: prNode.baseRefName ?? '',
    reviewDecision: prNode.reviewDecision ?? null,
    checksState: lastCommit?.statusCheckRollup?.state ?? null,
    headSha: lastCommit?.oid ?? null,
    additions: prNode.additions ?? 0,
    deletions: prNode.deletions ?? 0,
    changedFiles: prNode.changedFiles ?? 0,
    author: prNode.author?.login ?? 'ghost',
    labels: mapLabels(prNode.labels),
    assignees: (prNode.assignees?.nodes ?? []).filter(Boolean).map(user => user.login),
    body: body.text,
    bodyTruncated: body.truncated,
    commentsCount: prNode.comments?.totalCount ?? comments.length,
    comments,
    filesCount: prNode.files?.totalCount ?? files.length,
    files,
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubIssueDetail(target, issueNumber, signal, options = {}) {
  if (!Number.isSafeInteger(issueNumber) || issueNumber <= 0) {
    throw new Error('Invalid issue number.')
  }
  const validated = resolveDetailTarget(target, options)
  const payload = await runGhGraphqlTolerant([
    'api', 'graphql',
    '--hostname', validated.host,
    '-f', `owner=${validated.owner}`,
    '-f', `name=${validated.repo}`,
    '-F', `number=${issueNumber}`,
    '-f', `query=${ISSUE_DETAIL_QUERY}`,
  ], signal)
  const repoNode = payload?.data?.repository
  if (!repoNode) {
    throw new Error(payload?.errors?.[0]?.message || 'Repository not found.')
  }
  const issueNode = repoNode.issue
  if (!issueNode) {
    throw new Error(payload?.errors?.[0]?.message || `Issue #${issueNumber} not found in ${validated.fullName}.`)
  }
  const canonicalFull = repoNode.nameWithOwner || validated.fullName
  const [canonicalOwner, canonicalRepo] = canonicalFull.includes('/') ? canonicalFull.split('/') : [validated.owner, validated.repo]
  const body = truncateUtf8(issueNode.body ?? '', MAX_DETAIL_BODY_BYTES)
  const comments = mapDetailComments(issueNode.comments)
  return {
    kind: 'issue',
    host: validated.host,
    owner: canonicalOwner,
    repo: canonicalRepo,
    fullName: canonicalFull,
    number: issueNode.number,
    title: issueNode.title ?? '',
    url: issueNode.url ?? `${validated.url}/issues/${issueNumber}`,
    state: issueNode.state ?? 'UNKNOWN',
    stateReason: issueNode.stateReason ?? null,
    createdAt: issueNode.createdAt ?? null,
    updatedAt: issueNode.updatedAt ?? null,
    closedAt: issueNode.closedAt ?? null,
    author: issueNode.author?.login ?? 'ghost',
    labels: mapLabels(issueNode.labels),
    assignees: (issueNode.assignees?.nodes ?? []).filter(Boolean).map(user => user.login),
    body: body.text,
    bodyTruncated: body.truncated,
    commentsCount: issueNode.comments?.totalCount ?? comments.length,
    comments,
    fetchedAt: Date.now(),
  }
}
