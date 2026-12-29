import { randomUUID } from 'node:crypto'
import { existsSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { createRemoteBranchGit, resolveRemoteBinding } from './daemon-git.js'

export const name = 'branch-switcher'
export const inject = ['agents', 'commands', 'tools', 'subprocess', 'sandbox', 'sandboxPolicy', 'workingDirectory']
export const OP_PATH = '/branch-switcher/op'

const COMMAND = 'branch-switcher'
const SOURCE_KIND = 'branch-switcher'
const CONTEXT_SUMMARY_MAX_CHARS = 120

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const child of Object.values(value)) deepFreeze(child)
  return value
}

function boundSummary(summary) {
  const clean = String(summary ?? '').replace(/\s+/gu, ' ').trim()
  return clean.length <= CONTEXT_SUMMARY_MAX_CHARS
    ? clean
    : `${clean.slice(0, CONTEXT_SUMMARY_MAX_CHARS - 1)}…`
}

function injectBranchSwitchNotice(agent, previous, current, root) {
  if (!agent || previous === current) return
  const fromLabel = previous ? `"${previous}"` : 'detached HEAD'
  const toLabel = current ? `"${current}"` : 'detached HEAD'
  const summary = boundSummary(`Switched branch ${previous ?? 'detached HEAD'} -> ${current ?? 'detached HEAD'}`)
  const message = deepFreeze({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: `The local Git branch changed from ${fromLabel} to ${toLabel} in ${root}.` }],
    source: { kind: SOURCE_KIND, form: 'notice', summary, previous, current },
  })
  const pending = Array.isArray(agent.inbox?.nextStep)
    ? agent.inbox.nextStep.filter(item => item?.source?.kind === SOURCE_KIND)
    : []
  if (pending.length > 0 && typeof agent.inbox?.replace === 'function') {
    agent.inbox.replace(pending[0].id, message)
    for (const extra of pending.slice(1)) agent.inbox.remove?.(extra.id)
  } else if (typeof agent.inject === 'function') {
    agent.inject(message)
  }
}
const MAX_OUTPUT = 1024 * 1024
const MAX_BODY = 64 * 1024
const MAX_EXEC_CACHE = 16
const LOCAL_HEAD_PREFIX = 'refs/heads/'
const REMOTE_REF_PREFIX = 'refs/remotes/'
const FOR_EACH_REF_FORMAT = '%(refname:lstrip=2)%00%(upstream:short)%00%(upstream)%00%(upstream:track,nobracket)'
const IN_PROGRESS_MARKERS = [
  ['MERGE_HEAD', 'merge'],
  ['REBASE_HEAD', 'rebase'],
  ['rebase-merge', 'rebase'],
  ['rebase-apply', 'rebase'],
  ['CHERRY_PICK_HEAD', 'cherry-pick'],
  ['REVERT_HEAD', 'revert'],
  ['BISECT_LOG', 'bisect'],
  [path.join('sequencer', 'head'), 'cherry-pick'],
  [path.join('sequencer', 'todo'), 'cherry-pick'],
]
const FETCH_TIMEOUT_MS = 60_000
const RETRYABLE_EXEC_CODES = new Set(['ENOENT', 'EACCES', 'ENOEXEC', 'UNKNOWN'])
const STRIPPED_GIT_ENV = [
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG', 'GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT',
  'GIT_CEILING_DIRECTORIES', 'GIT_PREFIX', 'GIT_SHALLOW_FILE', 'GIT_GRAFT_FILE',
  'GIT_REPLACE_REF_BASE', 'GIT_ATTR_SOURCE', 'GIT_IMPLICIT_WORK_TREE', 'GIT_NAMESPACE',
  'GIT_SUPER_PREFIX', 'GIT_DISCOVERY_ACROSS_FILESYSTEM',
]

const executableCaches = new WeakMap()

export function buildGitEnv(baseEnv = process.env) {
  const env = Object.fromEntries(STRIPPED_GIT_ENV.map(key => [key, undefined]))
  for (const key of Object.keys(baseEnv ?? {})) {
    if (/^GIT_CONFIG_(?:KEY|VALUE)_\d+$/i.test(key)) env[key] = undefined
  }
  env.GIT_TERMINAL_PROMPT = '0'
  env.GIT_OPTIONAL_LOCKS = '0'
  env.GIT_NO_LAZY_FETCH = '1'
  env.LC_ALL = 'C'
  return env
}

export function buildAbsolutePathEnv(baseEnv = process.env, platform = process.platform) {
  const pathMod = platform === 'win32' ? path.win32 : path.posix
  const sep = platform === 'win32' ? ';' : ':'
  let pathKey = 'PATH'
  let rawPath = baseEnv?.PATH
  if (rawPath === undefined && platform === 'win32' && baseEnv) {
    const entry = Object.entries(baseEnv).find(([key]) => key.toUpperCase() === 'PATH')
    if (entry) [pathKey, rawPath] = entry
  }
  const dirs = []
  if (typeof rawPath === 'string' && rawPath) {
    for (const segment of rawPath.split(sep)) {
      const cleaned = platform === 'win32' && segment.startsWith('"') && segment.endsWith('"')
        ? segment.slice(1, -1)
        : segment
      if (!cleaned || !pathMod.isAbsolute(cleaned)) continue
      if (!dirs.includes(cleaned)) dirs.push(cleaned)
    }
  }
  const filteredPath = dirs.join(sep)
  return {
    env: rawPath === undefined ? undefined : { [pathKey]: filteredPath },
    key: `${platform}\0${filteredPath}`,
  }
}

function getExecutableCache(subprocess) {
  let cache = executableCaches.get(subprocess)
  if (!cache) {
    cache = new Map()
    executableCaches.set(subprocess, cache)
  }
  return cache
}

async function resolveGitExecutable(subprocess, signal) {
  const { env, key } = buildAbsolutePathEnv()
  const cache = getExecutableCache(subprocess)
  const cached = cache.get(key)
  if (cached) return { executable: cached, key, cache }
  const executable = await subprocess.resolveExecutable('git', env, signal)
  if (typeof executable !== 'string' || !executable || !path.isAbsolute(executable)) {
    throw Object.assign(new Error('Resolved git executable must be an absolute path'), { code: 'ENOENT' })
  }
  if (cache.size >= MAX_EXEC_CACHE) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(key, executable)
  return { executable, key, cache }
}

function isSameOrAncestorPath(ancestor, target) {
  const rel = path.relative(path.resolve(ancestor), path.resolve(target))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel))
}

function canonicalizePath(target) {
  try {
    return realpathSync(target)
  } catch {
    return path.resolve(target)
  }
}

async function resolveWorktreeInfo(git) {
  const output = (await git([
    'rev-parse',
    '--is-inside-work-tree',
    '--is-bare-repository',
    '--is-inside-git-dir',
    '--absolute-git-dir',
    '--show-prefix',
    '--show-toplevel',
  ])).text
  const lines = output.split(/\r?\n/)
  if (lines.length < 6) throw new Error('Current directory is not inside a Git work tree')
  const [insideWorkTree, isBare, insideGitDir, gitDir, prefix, root] = lines
  if (insideWorkTree !== 'true' || isBare !== 'false' || insideGitDir !== 'false' || !root || !gitDir) {
    throw new Error('Current directory is not inside a Git work tree')
  }
  const canonicalCwd = prefix ? path.resolve(root, prefix) : path.resolve(root)
  if (isSameOrAncestorPath(gitDir, root) || isSameOrAncestorPath(gitDir, canonicalCwd)) {
    throw new Error('Current directory is not inside a Git work tree')
  }
  return { root, gitDir }
}

function parseBranchListOutput(output) {
  const branches = []
  const tracking = {}
  let hasMetadata = false
  for (const line of output.split(/\r?\n/)) {
    if (!line) continue
    if (!line.includes('\0')) {
      branches.push(line)
      continue
    }
    hasMetadata = true
    const [branchName, upstreamShortRaw = '', upstreamRef = '', track = ''] = line.split('\0')
    if (!branchName) continue
    branches.push(branchName)
    if (!upstreamShortRaw && !upstreamRef) continue
    const upstream = upstreamShortRaw || (
      upstreamRef.startsWith(REMOTE_REF_PREFIX)
        ? upstreamRef.slice(REMOTE_REF_PREFIX.length)
        : upstreamRef.startsWith(LOCAL_HEAD_PREFIX)
          ? upstreamRef.slice(LOCAL_HEAD_PREFIX.length)
          : upstreamRef
    )
    const gone = track === 'gone'
    const aheadMatch = !gone ? /\bahead\s+(\d+)/.exec(track) : null
    const behindMatch = !gone ? /\bbehind\s+(\d+)/.exec(track) : null
    tracking[branchName] = {
      upstream,
      ahead: gone ? null : (aheadMatch ? Number(aheadMatch[1]) : 0),
      behind: gone ? null : (behindMatch ? Number(behindMatch[1]) : 0),
      gone,
    }
  }
  return { branches, tracking: hasMetadata ? tracking : null }
}

function detectRepoInProgress(gitDir) {
  for (const [marker, state] of IN_PROGRESS_MARKERS) {
    if (existsSync(path.join(gitDir, marker))) return state
  }
  return null
}

function parseGitVersion(text) {
  const match = /git version (\d+)\.(\d+)(?:\.(\d+))?/i.exec(text)
  if (!match) return null
  return {
    raw: match[0].replace(/^git version\s+/i, ''),
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: match[3] ? Number(match[3]) : 0,
  }
}

function supportsMergeTreeWriteTree(version) {
  if (!version) return false
  return version.major > 2 || (version.major === 2 && version.minor >= 38)
}

function parseWorktreeBranches(output) {
  const entries = []
  let currentPath = null
  let currentBranch = null
  const flush = () => {
    if (currentPath && currentBranch) {
      entries.push({ path: currentPath, branchRef: currentBranch })
    }
    currentPath = null
    currentBranch = null
  }
  for (const line of output.split(/\r?\n/)) {
    if (!line) {
      flush()
      continue
    }
    if (line.startsWith('worktree ')) currentPath = line.slice('worktree '.length)
    else if (line.startsWith('branch ')) currentBranch = line.slice('branch '.length)
  }
  flush()
  return entries
}

function parsePorcelainStatusZ(raw) {
  const dirty = new Set()
  const staged = new Set()
  const entries = raw.split('\0')
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]
    if (!entry || entry.length < 4) continue
    const x = entry[0]
    const y = entry[1]
    const file = entry.slice(3)
    if (!file) continue
    dirty.add(file)
    if (x !== ' ' && x !== '?' && x !== '!') staged.add(file)
    if (x === 'R' || x === 'C' || y === 'R' || y === 'C') {
      const orig = entries[i + 1]
      if (orig) {
        dirty.add(orig)
        if (x !== ' ' && x !== '?' && x !== '!') staged.add(orig)
        i++
      }
    }
  }
  return { dirty, staged }
}

function parseNullDelimitedPaths(raw) {
  const paths = new Set()
  for (const entry of raw.split('\0')) {
    if (entry) paths.add(entry)
  }
  return paths
}

function pathsOverlap(a, b) {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`)
}

function findOverlappingPaths(dirtySet, incomingSet) {
  const matched = new Set()
  for (const item of dirtySet) {
    for (const incoming of incomingSet) {
      if (pathsOverlap(item, incoming)) {
        matched.add(item)
        break
      }
    }
  }
  return [...matched].toSorted()
}

function parseMergeTreeOutput(raw) {
  const separatorIndex = raw.indexOf('\0\0')
  const header = separatorIndex >= 0 ? raw.slice(0, separatorIndex) : raw
  const tokens = header.split('\0')
  const treeOid = tokens[0] || ''
  const conflicts = [...new Set(tokens.slice(1).filter(Boolean))].toSorted()
  return { treeOid, conflicts }
}

function formatUpstreamLabel(remote, mergeRef) {
  const shortBranch = mergeRef.startsWith(LOCAL_HEAD_PREFIX)
    ? mergeRef.slice(LOCAL_HEAD_PREFIX.length)
    : mergeRef
  return remote === '.' ? shortBranch : `${remote}/${shortBranch}`
}

function revParseBranchUpstreamArgs(flag, branch) {
  return branch.startsWith('-')
    ? ['rev-parse', flag, '--end-of-options', `${branch}@{upstream}`]
    : ['rev-parse', flag, `${branch}@{upstream}`]
}

function hasStartedTurn(ctx, session, fallbackAgents) {
  const agents = ctx.get?.('agents') ?? fallbackAgents
  if (typeof agents?.turnBoundaryOf === 'function') {
    const boundary = agents.turnBoundaryOf(session)
    return boundary.lastTurn > 0 || boundary.openTurnStartSeq !== null
  }
  const events = typeof session?.snapshotEvents === 'function' ? session.snapshotEvents() : []
  return Array.isArray(events) && events.some(event => event.type === 'turn/start')
}

export class BranchSwitcher {
  constructor(signal, agents) {
    this.signal = signal
    this.agents = agents
  }

  async run(agent, args, callerSignal) {
    if (!agent) throw new Error('A Session is required')
    if (!args || !['list', 'check', 'switch', 'pull', 'create'].includes(args.action)) {
      throw new Error('Expected action: list, check, switch, pull, or create')
    }
    const operation = new AbortController()
    const signal = AbortSignal.any([this.signal, operation.signal, ...(callerSignal ? [callerSignal] : [])])
    const ctx = agent.ctx
    const session = agent.session
    const remoteBinding = resolveRemoteBinding(ctx, session)
    const workingDirectory = ctx.get('workingDirectory')
    const sandboxPolicy = ctx.get('sandboxPolicy')
    const subprocess = ctx.get('subprocess')
    if (!remoteBinding && (!workingDirectory || !sandboxPolicy || !subprocess)) {
      throw new Error('The Session execution environment requires working-directory, sandbox policy and subprocess providers')
    }
    const cwd = (workingDirectory ? workingDirectory.get(session) : '') || remoteBinding?.cwd || session?.header?.cwd || ''
    if (!cwd) {
      throw new Error('Could not resolve working directory for session')
    }
    const remoteGit = remoteBinding
      ? createRemoteBranchGit({
        daemonRegistry: remoteBinding.daemonRegistry,
        machineId: remoteBinding.machineId,
        cwd,
        signal,
        buildGitEnv,
        sessionId: session?.id ?? '',
      })
      : null
    const canonicalize = target => (remoteGit ? path.posix.resolve(target) : canonicalizePath(target))
    const checkInProgress = async dir => (remoteGit
      ? await remoteGit.detectInProgress(dir, IN_PROGRESS_MARKERS)
      : detectRepoInProgress(dir))
    const git = remoteGit ? remoteGit.git : async (argv, allowed = [0], opts = {}) => {
      const timeoutMs = typeof opts.timeoutMs === 'number' && opts.timeoutMs > 0 ? opts.timeoutMs : 15_000
      const timeout = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
      const policy = sandboxPolicy.resolve({ session })
      const env = buildGitEnv()
      const runOnce = async () => {
        const { executable, key, cache } = await resolveGitExecutable(subprocess, timeout)
        const command = [executable, '--no-optional-locks', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', ...argv]
        let confined = command
        if (policy.mode !== 'danger-full-access') {
          const sandbox = ctx.get('sandbox')
          if (!sandbox) throw new Error(`The Session execution environment requires a sandbox provider in ${policy.mode} mode`)
          confined = (await sandbox.confine(command, policy, timeout)).argv
        }
        timeout.throwIfAborted()
        let child
        try {
          child = subprocess.spawn({
            argv: confined, cwd, env, signal: timeout, graceMs: 1000,
            stdio: { stdin: 'ignore', stdout: { maxBytes: MAX_OUTPUT }, stderr: { maxBytes: MAX_OUTPUT } },
          })
          const outcome = await child.done
          timeout.throwIfAborted()
          const stdout = child.collected.stdout.readFrom(0)
          const stderr = child.collected.stderr.readFrom(0)
          if (!allowed.includes(outcome.exitCode)) throw new Error(stderr.text.trim() || `git ${argv[0]} failed (${outcome.signal ?? outcome.exitCode})`)
          if (stdout.lossy || stderr.lossy) throw new Error('Git output exceeded 1 MiB; narrow the repository branch list')
          return {
            text: opts.raw ? stdout.text : stdout.text.trimEnd(),
            stderr: stderr.text.trim(),
            exitCode: outcome.exitCode,
          }
        } catch (error) {
          throw { error, key, cache }
        } finally {
          if (child) {
            child.terminate()
            await child.waitForExit()
          }
        }
      }
      try {
        return await runOnce()
      } catch (wrapped) {
        const failure = wrapped && typeof wrapped === 'object' && 'error' in wrapped ? wrapped.error : wrapped
        const code = failure?.code ?? failure?.cause?.code
        if (!RETRYABLE_EXEC_CODES.has(code) || timeout.aborted || !wrapped?.cache) throw failure
        wrapped.cache.delete(wrapped.key)
        try {
          return await runOnce()
        } catch (retryWrapped) {
          throw retryWrapped && typeof retryWrapped === 'object' && 'error' in retryWrapped ? retryWrapped.error : retryWrapped
        }
      }
    }
    const current = async () => {
      const result = await git(['symbolic-ref', '--quiet', 'HEAD'], [0, 1])
      if (result.exitCode !== 0) return null
      const ref = result.text.trim()
      return ref.startsWith(LOCAL_HEAD_PREFIX) ? ref.slice(LOCAL_HEAD_PREFIX.length) : null
    }
    const readStatusSummary = async () => {
      if (remoteGit) {
        const remoteSummary = await remoteGit.tryStatusSummary()
        if (remoteSummary) return remoteSummary
      }
      const status = await git(['status', '--porcelain=v2', '--untracked-files=all'], [0, 1])
      if (status.exitCode !== 0) return null
      return { dirtyCount: status.text.split(/\r?\n/).filter(line => line && !line.startsWith('# ')).length }
    }
    if (args.action === 'list' && remoteGit) {
      const directList = await remoteGit.tryListBranches()
      if (directList) return directList
    }
    const { root, gitDir } = await resolveWorktreeInfo(git)
    if (args.action === 'list') {
      const branch = await current()
      const refs = (await git(['for-each-ref', '--sort=-committerdate', `--format=${FOR_EACH_REF_FORMAT}`, LOCAL_HEAD_PREFIX])).text
      const parsed = refs ? parseBranchListOutput(refs) : { branches: [], tracking: null }
      const branches = parsed.branches
      const summary = await readStatusSummary()
      return {
        root,
        cwd,
        ...(remoteGit ? { machineId: remoteGit.machineId } : {}),
        current: branch,
        branches: branch ? [branch, ...branches.filter(value => value !== branch)] : branches,
        ...summary,
        ...(parsed.tracking ? { tracking: parsed.tracking } : null),
      }
    }
    if (args.action === 'create') {
      if (typeof args.branch !== 'string' || !args.branch || args.branch.includes('\0') || args.branch.startsWith('-')) {
        throw new Error('A valid branch name is required')
      }
      const startPoint = typeof args.startPoint === 'string' && args.startPoint && !args.startPoint.includes('\0')
        ? args.startPoint
        : undefined
      return agent.runMaintenance(async maintenanceSignal => {
        const abort = () => { operation.abort(maintenanceSignal.reason) }
        maintenanceSignal.addEventListener('abort', abort, { once: true })
        try {
          maintenanceSignal.throwIfAborted()
          signal.throwIfAborted()
          const policy = sandboxPolicy?.resolve?.({ session })
          if (policy?.mode === 'read-only') throw new Error('Creating branches is unavailable in read-only mode')
          if (workingDirectory && workingDirectory.get(session) !== cwd) {
            throw new Error('The Session directory changed; refresh the branch list')
          }
          const previous = await current()
          const checkedOut = remoteGit
            ? await remoteGit.tryCheckoutBranch(args.branch, { create: true, startPoint })
            : null
          if (!checkedOut) {
            const createArgs = ['switch', '-c', args.branch, ...(startPoint ? ['--', startPoint] : [])]
            await git(createArgs)
          }
          const nextCurrent = await current()
          if (nextCurrent !== previous) injectBranchSwitchNotice(agent, previous, nextCurrent, root)
          return {
            root,
            cwd,
            ...(remoteGit ? { machineId: remoteGit.machineId } : {}),
            previous,
            current: nextCurrent,
            created: true,
          }
        } finally {
          maintenanceSignal.removeEventListener('abort', abort)
        }
      })
    }
    if (args.action === 'check') {
      const branch = await current()
      const target = typeof args.branch === 'string' && args.branch && !args.branch.includes('\0') ? args.branch : null
      const summary = await readStatusSummary()
      const counts = target && await git(['rev-list', '--left-right', '--count', `HEAD...refs/heads/${target}`, '--'], [0, 1, 128])
      const match = counts?.exitCode === 0 && /^(\d+)\s+(\d+)$/.exec(counts.text.trim())
      return {
        root,
        cwd,
        current: branch,
        branch: target,
        dirtyCount: summary?.dirtyCount ?? null,
        comparisonAvailable: Boolean(match),
        ahead: match ? Number(match[1]) : null,
        behind: match ? Number(match[2]) : null,
      }
    }
    if (args.action === 'pull') {
      if (typeof args.branch !== 'string' || !args.branch || args.branch.includes('\0')) {
        throw new Error('An existing local branch is required')
      }
      if ((args.root !== undefined && args.root !== root) || (args.cwd !== undefined && args.cwd !== cwd)) {
        throw new Error('Refresh the branch list before pulling')
      }
      const targetBranch = args.branch
      const targetRef = `${LOCAL_HEAD_PREFIX}${targetBranch}`
      return agent.runMaintenance(async maintenanceSignal => {
        const abort = () => { operation.abort(maintenanceSignal.reason) }
        maintenanceSignal.addEventListener('abort', abort, { once: true })
        try {
          maintenanceSignal.throwIfAborted()
          signal.throwIfAborted()
          const policy = sandboxPolicy?.resolve?.({ session })
          if (policy?.mode === 'read-only') throw new Error('Pulling upstream updates is unavailable in read-only mode')
          if (workingDirectory && workingDirectory.get(session) !== cwd) throw new Error('The Session directory changed; refresh the branch list')

          const inProgress = await checkInProgress(gitDir)
          if (inProgress) {
            return {
              status: 'blocked',
              reason: 'repo_in_progress',
              branch: targetBranch,
              inProgress,
              message: `Repository has an unfinished ${inProgress} operation in progress.`,
            }
          }
          const unmerged = await git(['ls-files', '--unmerged'], [0, 1])
          if (unmerged.exitCode === 0 && unmerged.text.trim()) {
            return {
              status: 'blocked',
              reason: 'repo_in_progress',
              branch: targetBranch,
              inProgress: 'unmerged',
              message: 'Repository has unresolved unmerged index entries.',
            }
          }

          const currentBranch = await current()
          const localRev = await git(['rev-parse', '--verify', '--quiet', `${targetRef}^{commit}`], [0, 1])
          if (localRev.exitCode !== 0 || !localRev.text.trim()) {
            if (currentBranch === targetBranch) {
              return {
                status: 'blocked',
                reason: 'unborn_branch',
                branch: targetBranch,
                message: `Branch "${targetBranch}" has no commits yet.`,
              }
            }
            throw new Error(`Local branch "${targetBranch}" does not exist`)
          }
          const localOid = localRev.text.trim()

          const remoteCfg = await git(['config', '--get', '--', `branch.${targetBranch}.remote`], [0, 1])
          const mergeCfg = await git(['config', '--get', '--', `branch.${targetBranch}.merge`], [0, 1])
          const remoteName = remoteCfg.exitCode === 0 ? remoteCfg.text.trim() : ''
          const mergeRef = mergeCfg.exitCode === 0 ? mergeCfg.text.trim() : ''
          if (!remoteName || !mergeRef) {
            return {
              status: 'blocked',
              reason: 'no_upstream',
              branch: targetBranch,
              message: `Branch "${targetBranch}" has no configured upstream tracking branch.`,
            }
          }

          const fallbackUpstream = formatUpstreamLabel(remoteName, mergeRef)
          let upstreamRef = ''
          let upstreamShort = fallbackUpstream

          if (remoteName === '.') {
            upstreamRef = mergeRef.startsWith('refs/') ? mergeRef : `${LOCAL_HEAD_PREFIX}${mergeRef}`
            upstreamShort = upstreamRef.startsWith(LOCAL_HEAD_PREFIX)
              ? upstreamRef.slice(LOCAL_HEAD_PREFIX.length)
              : upstreamRef
          } else {
            const fetchRef = mergeRef.startsWith('refs/') ? mergeRef : `${LOCAL_HEAD_PREFIX}${mergeRef}`
            maintenanceSignal.throwIfAborted()
            const fetched = await git(['fetch', '--no-tags', '--', remoteName, fetchRef], [0, 1, 128], { timeoutMs: FETCH_TIMEOUT_MS })
            if (fetched.exitCode !== 0) {
              const missing = /couldn't find remote ref|no such ref|remote ref .* does not exist/i.test(fetched.stderr)
              return {
                status: 'blocked',
                reason: missing ? 'upstream_missing' : 'fetch_failed',
                branch: targetBranch,
                upstream: fallbackUpstream,
                message: fetched.stderr || `Failed to fetch ${fallbackUpstream}`,
              }
            }
            const fullUpstream = await git(revParseBranchUpstreamArgs('--symbolic-full-name', targetBranch), [0, 1, 128])
            if (fullUpstream.exitCode !== 0 || !fullUpstream.text.trim()) {
              return {
                status: 'blocked',
                reason: 'upstream_missing',
                branch: targetBranch,
                upstream: fallbackUpstream,
                message: `Configured upstream "${fallbackUpstream}" is not available as a tracking ref.`,
              }
            }
            upstreamRef = fullUpstream.text.trim()
            const shortRes = await git(revParseBranchUpstreamArgs('--abbrev-ref', targetBranch), [0, 1, 128])
            if (shortRes.exitCode === 0 && shortRes.text.trim()) {
              upstreamShort = shortRes.text.trim()
            } else if (upstreamRef.startsWith(REMOTE_REF_PREFIX)) {
              upstreamShort = upstreamRef.slice(REMOTE_REF_PREFIX.length)
            }
          }

          const upstreamRev = await git(['rev-parse', '--verify', '--quiet', `${upstreamRef}^{commit}`], [0, 1])
          if (upstreamRev.exitCode !== 0 || !upstreamRev.text.trim()) {
            return {
              status: 'blocked',
              reason: 'upstream_missing',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              message: `Configured upstream "${upstreamShort}" could not be resolved.`,
            }
          }
          const upstreamOid = upstreamRev.text.trim()

          const counts = await git(['rev-list', '--left-right', '--count', `${localOid}...${upstreamOid}`], [0, 1, 128])
          const countMatch = counts.exitCode === 0 ? /^(\d+)\s+(\d+)$/.exec(counts.text.trim()) : null
          if (!countMatch) throw new Error(`Failed to compare ${targetBranch} with ${upstreamShort}`)
          const ahead = Number(countMatch[1])
          const behind = Number(countMatch[2])
          const isCurrent = currentBranch === targetBranch

          if (behind === 0) {
            return {
              status: 'up_to_date',
              strategy: 'none',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind: 0,
              pulledCount: 0,
              beforeOid: localOid,
              afterOid: localOid,
              isCurrent,
            }
          }

          const wtResult = await git(['worktree', 'list', '--porcelain'], [0, 1])
          if (wtResult.exitCode === 0 && wtResult.text) {
            const canonicalRoot = canonicalize(root)
            const otherWt = parseWorktreeBranches(wtResult.text).find(
              entry => entry.branchRef === targetRef && canonicalize(entry.path) !== canonicalRoot,
            )
            if (otherWt) {
              return {
                status: 'blocked',
                reason: 'checked_out_elsewhere',
                branch: targetBranch,
                upstream: upstreamShort,
                upstreamRef,
                ahead,
                behind,
                worktreePath: otherWt.path,
                message: `Branch "${targetBranch}" is checked out in another worktree (${otherWt.path}).`,
              }
            }
          }

          if (ahead === 0) {
            if (!isCurrent) {
              maintenanceSignal.throwIfAborted()
              const updated = await git([
                'update-ref',
                '-m',
                `branch-switcher: fast-forward ${targetBranch} to ${upstreamShort}`,
                targetRef,
                upstreamOid,
                localOid,
              ], [0, 1, 128])
              if (updated.exitCode !== 0) {
                return {
                  status: 'blocked',
                  reason: 'ref_changed',
                  branch: targetBranch,
                  upstream: upstreamShort,
                  upstreamRef,
                  ahead,
                  behind,
                  message: updated.stderr || `Branch "${targetBranch}" changed concurrently; refresh and retry.`,
                }
              }
              return {
                status: 'updated',
                strategy: 'fast-forward',
                branch: targetBranch,
                upstream: upstreamShort,
                upstreamRef,
                ahead: 0,
                behind: 0,
                pulledCount: behind,
                beforeOid: localOid,
                afterOid: upstreamOid,
                isCurrent: false,
              }
            }

            const statusRaw = (await git(['status', '--porcelain=v1', '-z', '--untracked-files=all'], [0], { raw: true })).text
            const { dirty } = parsePorcelainStatusZ(statusRaw)
            const incomingRaw = (await git(['diff', '--name-only', '-z', localOid, upstreamOid], [0], { raw: true })).text
            const incoming = parseNullDelimitedPaths(incomingRaw)
            const overlapping = findOverlappingPaths(dirty, incoming)
            if (overlapping.length > 0) {
              return {
                status: 'blocked',
                reason: 'dirty_worktree',
                branch: targetBranch,
                upstream: upstreamShort,
                upstreamRef,
                ahead: 0,
                behind,
                conflicts: overlapping,
                dirtyFiles: overlapping,
                message: `Uncommitted local changes overlap with incoming updates: ${overlapping.join(', ')}`,
              }
            }

            const headNow = await current()
            const headOidNow = (await git(['rev-parse', '--verify', 'HEAD'])).text.trim()
            if (headNow !== targetBranch || headOidNow !== localOid) {
              return {
                status: 'blocked',
                reason: 'ref_changed',
                branch: targetBranch,
                upstream: upstreamShort,
                upstreamRef,
                ahead: 0,
                behind,
                message: `Branch "${targetBranch}" changed concurrently; refresh and retry.`,
              }
            }

            maintenanceSignal.throwIfAborted()
            const merged = await git(['merge', '--ff-only', '--', upstreamOid], [0, 1, 128])
            if (merged.exitCode !== 0) {
              return {
                status: 'blocked',
                reason: 'dirty_worktree',
                branch: targetBranch,
                upstream: upstreamShort,
                upstreamRef,
                ahead: 0,
                behind,
                message: merged.stderr || `Fast-forward merge for "${targetBranch}" was rejected by Git.`,
              }
            }
            return {
              status: 'updated',
              strategy: 'fast-forward',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead: 0,
              behind: 0,
              pulledCount: behind,
              beforeOid: localOid,
              afterOid: upstreamOid,
              isCurrent: true,
            }
          }

          const versionOut = (await git(['--version'])).text
          const gitVersion = parseGitVersion(versionOut)
          if (!supportsMergeTreeWriteTree(gitVersion)) {
            return {
              status: 'blocked',
              reason: 'git_too_old',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              gitVersion: gitVersion?.raw ?? versionOut,
              message: `Safe conflict pre-check for diverged branches requires Git 2.38+ (found ${gitVersion?.raw ?? versionOut}).`,
            }
          }

          maintenanceSignal.throwIfAborted()
          const mergeTree = await git(
            ['merge-tree', '--write-tree', '--name-only', '-z', localOid, upstreamOid],
            [0, 1, 128, 129],
            { raw: true },
          )
          if (mergeTree.exitCode === 129) {
            return {
              status: 'blocked',
              reason: 'git_too_old',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              gitVersion: gitVersion?.raw ?? versionOut,
              message: `Git does not support merge-tree --write-tree (${gitVersion?.raw ?? versionOut}).`,
            }
          }
          if (mergeTree.exitCode === 128) {
            const unrelated = /unrelated histories/i.test(mergeTree.stderr)
            return {
              status: unrelated ? 'blocked' : 'conflict',
              reason: unrelated ? 'unrelated_histories' : 'merge_conflict',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              conflicts: [],
              message: mergeTree.stderr || `Cannot merge ${upstreamShort} into ${targetBranch}.`,
            }
          }
          const parsedTree = parseMergeTreeOutput(mergeTree.text)
          if (mergeTree.exitCode === 1) {
            return {
              status: 'conflict',
              reason: 'merge_conflict',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              conflicts: parsedTree.conflicts,
              message: parsedTree.conflicts.length > 0
                ? `Merge conflict with ${upstreamShort} in ${parsedTree.conflicts.join(', ')}`
                : `Merge conflict with ${upstreamShort}`,
            }
          }
          const mergedTreeOid = parsedTree.treeOid
          if (!mergedTreeOid) throw new Error('git merge-tree did not return a merged tree OID')

          const mergeMessage = `Merge ${upstreamShort} into ${targetBranch}`

          if (!isCurrent) {
            maintenanceSignal.throwIfAborted()
            const commitRes = await git(
              ['commit-tree', mergedTreeOid, '-p', localOid, '-p', upstreamOid, '-m', mergeMessage],
              [0, 1, 128],
            )
            if (commitRes.exitCode !== 0 || !commitRes.text.trim()) {
              throw new Error(commitRes.stderr || `Failed to create merge commit for "${targetBranch}"`)
            }
            const mergeCommitOid = commitRes.text.trim()
            const updated = await git([
              'update-ref',
              '-m',
              `branch-switcher: merge ${upstreamShort} into ${targetBranch}`,
              targetRef,
              mergeCommitOid,
              localOid,
            ], [0, 1, 128])
            if (updated.exitCode !== 0) {
              return {
                status: 'blocked',
                reason: 'ref_changed',
                branch: targetBranch,
                upstream: upstreamShort,
                upstreamRef,
                ahead,
                behind,
                message: updated.stderr || `Branch "${targetBranch}" changed concurrently; refresh and retry.`,
              }
            }
            return {
              status: 'updated',
              strategy: 'merge',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead: ahead + 1,
              behind: 0,
              pulledCount: behind,
              beforeOid: localOid,
              afterOid: mergeCommitOid,
              isCurrent: false,
            }
          }

          const statusRaw = (await git(['status', '--porcelain=v1', '-z', '--untracked-files=all'], [0], { raw: true })).text
          const { dirty, staged } = parsePorcelainStatusZ(statusRaw)
          if (staged.size > 0) {
            const stagedFiles = [...staged].toSorted()
            return {
              status: 'blocked',
              reason: 'dirty_worktree',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              conflicts: stagedFiles,
              dirtyFiles: stagedFiles,
              message: `Staged local changes must be committed or unstaged before merging: ${stagedFiles.join(', ')}`,
            }
          }

          const diffTreeRaw = (await git(['diff', '--name-only', '-z', localOid, mergedTreeOid], [0], { raw: true })).text
          const diffIncomingRaw = (await git(['diff', '--name-only', '-z', `${localOid}...${upstreamOid}`], [0], { raw: true })).text
          const incoming = new Set([
            ...parseNullDelimitedPaths(diffTreeRaw),
            ...parseNullDelimitedPaths(diffIncomingRaw),
          ])
          const overlapping = findOverlappingPaths(dirty, incoming)
          if (overlapping.length > 0) {
            return {
              status: 'blocked',
              reason: 'dirty_worktree',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              conflicts: overlapping,
              dirtyFiles: overlapping,
              message: `Uncommitted local changes overlap with incoming updates: ${overlapping.join(', ')}`,
            }
          }

          const headNow = await current()
          const headOidNow = (await git(['rev-parse', '--verify', 'HEAD'])).text.trim()
          if (headNow !== targetBranch || headOidNow !== localOid) {
            return {
              status: 'blocked',
              reason: 'ref_changed',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              message: `Branch "${targetBranch}" changed concurrently; refresh and retry.`,
            }
          }

          maintenanceSignal.throwIfAborted()
          const merged = await git(['merge', '--no-edit', '-m', mergeMessage, '--', upstreamOid], [0, 1, 128])
          if (merged.exitCode !== 0) {
            return {
              status: 'blocked',
              reason: 'dirty_worktree',
              branch: targetBranch,
              upstream: upstreamShort,
              upstreamRef,
              ahead,
              behind,
              message: merged.stderr || `Merge for "${targetBranch}" was rejected by Git.`,
            }
          }
          const afterOid = (await git(['rev-parse', '--verify', 'HEAD'])).text.trim()
          return {
            status: 'updated',
            strategy: 'merge',
            branch: targetBranch,
            upstream: upstreamShort,
            upstreamRef,
            ahead: ahead + 1,
            behind: 0,
            pulledCount: behind,
            beforeOid: localOid,
            afterOid,
            isCurrent: true,
          }
        } finally {
          maintenanceSignal.removeEventListener('abort', abort)
        }
      })
    }
    if (typeof args.branch !== 'string' || !args.branch || args.branch.includes('\0')) throw new Error('An existing local branch is required')
    if (typeof args.root !== 'string' || args.root !== root || (args.cwd !== undefined && args.cwd !== cwd) || !Object.hasOwn(args, 'current')) {
      throw new Error('Refresh the branch list before switching')
    }
    return agent.runMaintenance(async maintenanceSignal => {
      const abort = () => { operation.abort(maintenanceSignal.reason) }
      maintenanceSignal.addEventListener('abort', abort, { once: true })
      try {
        maintenanceSignal.throwIfAborted()
        signal.throwIfAborted()
        if (hasStartedTurn(ctx, session, this.agents)) throw new Error('Branches can only be switched before the first message')
        const policy = sandboxPolicy?.resolve?.({ session })
        if (policy?.mode === 'read-only') throw new Error('Branch switching is unavailable in read-only mode')
        if (workingDirectory && workingDirectory.get(session) !== cwd) throw new Error('The Session directory changed; refresh the branch list')
        if (await current() !== args.current) throw new Error('The current branch changed; refresh the branch list')
        if (args.branch !== args.current) {
          const checkedOut = remoteGit ? await remoteGit.tryCheckoutBranch(args.branch) : null
          if (!checkedOut) {
            await git(['show-ref', '--verify', '--quiet', `refs/heads/${args.branch}`])
            maintenanceSignal.throwIfAborted()
            await git(['switch', '--no-guess', '--', args.branch])
          }
        }
        const nextCurrent = await current()
        if (nextCurrent !== args.current) injectBranchSwitchNotice(agent, args.current, nextCurrent, root)
        return {
          root,
          cwd,
          ...(remoteGit ? { machineId: remoteGit.machineId } : {}),
          previous: args.current,
          current: nextCurrent,
        }
      } finally {
        maintenanceSignal.removeEventListener('abort', abort)
      }
    })
  }
}

async function readBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.byteLength
    if (bytes > MAX_BODY) throw new Error('Request body is too large')
    chunks.push(chunk)
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Request body must be a JSON object')
  }
  return parsed
}

export function apply(ctx) {
  const lifetime = new AbortController()
  const service = new BranchSwitcher(lifetime.signal, ctx.agents)
  const tasks = new Set()
  const run = (agent, args, signal) => {
    const task = service.run(agent, args, signal)
    tasks.add(task)
    task.finally(() => tasks.delete(task)).catch(() => {})
    return task
  }
  ctx.effect(() => async () => {
    lifetime.abort()
    await Promise.allSettled(tasks)
  }, 'branch-switcher: pending operations')
  ctx.inject(['webServer', 'connection', 'sessionController'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: OP_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          res.writeHead(peer === undefined ? 401 : 403)
          res.end()
          return
        }
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'POST' })
          res.end()
          return
        }
        const requestAbort = new AbortController()
        const onClose = () => { if (!res.writableEnded) requestAbort.abort() }
        res.on?.('close', onClose)
        let status = 200
        let body
        try {
          const { sessionId, ...args } = await readBody(req)
          if (typeof sessionId !== 'string' || !sessionId) throw new Error('sessionId is required')
          const resolved = await scope.sessionController.resolveAgent(sessionId)
          if ('error' in resolved || !resolved.agent) {
            status = 404
            body = { ok: false, message: resolved.error?.message ?? resolved.error?.code ?? 'Session is unavailable' }
          } else {
            body = { ok: true, value: await run(resolved.agent, args, requestAbort.signal) }
          }
        } catch (error) {
          status = 400
          body = { ok: false, message: error instanceof Error ? error.message : String(error) }
        } finally {
          res.off?.('close', onClose)
        }
        if (res.writableEnded || res.destroyed) return
        res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(body))
      },
    }), 'branch-switcher: owner HTTP operations')
  })
  ctx.effect(() => ctx.commands.register({
    name: COMMAND,
    description: 'List local branches, switch an existing branch before the first message, or safely pull configured upstream updates for a branch.',
    input: { hint: '{"action":"list"}, {"action":"switch","branch":"name","root":"...","current":"..."}, or {"action":"pull","branch":"name"}' },
    handler: async ({ agent, rawInput, signal }) => {
      try {
        return { kind: 'success', text: JSON.stringify(await run(agent, JSON.parse(rawInput), signal)) }
      } catch (error) {
        return { kind: 'error', text: error.message }
      }
    },
  }), 'branch-switcher: user command')
  ctx.effect(() => ctx.tools.register({
    name: 'branch_switcher',
    description: 'List local Git branches (action: list), switch an existing local branch before the first message (action: switch with branch, root, and current from list), or safely pull configured upstream updates for a branch after zero-side-effect conflict pre-check (action: pull with branch). Does not create branches, guess remotes, stash, reset, or leave partial merges.',
    parameters: { type: 'object', properties: {
      action: { type: 'string', enum: ['list', 'switch', 'pull', 'create'] }, branch: { type: 'string' },
      startPoint: { type: 'string' },
      root: { type: 'string' }, cwd: { type: 'string' },
      current: { oneOf: [{ type: 'string' }, { type: 'null' }] },
    }, required: ['action'], additionalProperties: false },
    output: { schema: { type: 'object' }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    timeoutMs: 120_000,
    execute: (args, exec) => run(exec.agent, args, exec.signal),
  }), 'branch-switcher: agent operation')
}
