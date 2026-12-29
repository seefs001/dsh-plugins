import { randomBytes } from 'node:crypto'
import { watch } from 'node:fs'
import { lstat, open, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const DEFAULT_GH_OP_STATE_DIR = join(homedir(), '.local', 'state', 'gh-op-tty')

const SILENT_PROMOTE_MS = 1_000
const SIGN_PROMOTE_MS = 250
const SLOW_AUTH_EVENT_MS = 15_000
const WATCHDOG_INTERVAL_MS = 1_000
const DIR_PROBE_INTERVAL_MS = 10_000
const REFRESH_DEBOUNCE_MS = 40
const STALE_RUNTIME_MS = 600_000
const MAX_RECENT_CALLS = 20
const MAX_RECENT_TAIL_BYTES = 64 * 1024
const MAX_QUEUE_ITEMS = 16
const MAX_TRACKED_IDS = 64
const MAX_TITLE_CACHE = 128
const TITLE_CACHE_HIT_MS = 5_000
const TITLE_CACHE_MISS_MS = 15_000

const GH_PR_WRITE = new Set(['close', 'reopen', 'edit', 'comment', 'review', 'ready', 'revert', 'lock', 'unlock', 'update-branch'])
const GH_ISSUE_WRITE = new Set(['create', 'close', 'reopen', 'edit', 'comment', 'delete', 'transfer', 'pin', 'unpin', 'lock', 'unlock', 'develop'])
const GH_RELEASE_WRITE = new Set(['create', 'delete', 'delete-asset', 'edit', 'upload'])
const GH_REPO_WRITE = new Set(['create', 'delete', 'edit', 'fork', 'rename', 'archive', 'unarchive', 'sync', 'deploy-key', 'set-default'])
const GH_WORKFLOW_WRITE = new Set(['run', 'enable', 'disable', 'rerun', 'cancel', 'delete'])
const GH_MISC_WRITE = new Set(['create', 'delete', 'edit', 'set', 'add', 'remove', 'rm', 'update', 'merge', 'push', 'publish'])
const GIT_CALLER_RE = /^git\s+(push|pull|fetch|clone|commit|tag|ls-remote|submodule)\b/i
const GIT_FORCE_RE = /(?:^|\s)(?:-f|--force|--force-with-lease|--force-if-includes|--delete)(?=\s|$)/i
const API_WRITE_METHOD_RE = /(?:^|\s)(?:-X|--method)(?:=|\s+)(?:POST|PUT|PATCH|DELETE)\b|\b(?:POST|PUT|PATCH|DELETE)\b/i
const API_WRITE_FIELD_RE = /(?:^|\s)(?:-f|-F|--field|--raw-field|--input)(?:=|\s)/

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cleanText(value, maxLen = 120) {
  if (typeof value !== 'string') return ''
  const single = value.replace(/\s+/gu, ' ').trim()
  if (single.length <= maxLen) return single
  return `${single.slice(0, Math.max(0, maxLen - 1))}…`
}

function numOrZero(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

function intOrZero(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
}

function isPidAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 1) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error?.code === 'EPERM'
  }
}

function trimBoundedSet(set, maxSize) {
  while (set.size > maxSize) {
    const first = set.values().next().value
    if (first === undefined) break
    set.delete(first)
  }
}

function classifyGitCommand(cmd) {
  const clean = cleanText(cmd, 80)
  const lower = clean.toLowerCase()
  const hasCommit = /\bgit\b[^;&|]*\bcommit\b/.test(lower)
  const hasPush = /\bgit\b[^;&|]*\bpush\b/.test(lower)
  if (hasCommit && hasPush) return { kind: 'git-commit-push', risk: 'write', displayCmd: clean }
  if (hasPush) {
    return {
      kind: GIT_FORCE_RE.test(clean) ? 'git-push-force' : 'git-push',
      risk: 'write',
      displayCmd: clean,
    }
  }
  if (hasCommit) return { kind: 'git-commit', risk: 'write', displayCmd: clean }
  if (/\bgit\b[^;&|]*\btag\b/.test(lower)) return { kind: 'git-tag', risk: 'write', displayCmd: clean }
  if (/\bgit\b[^;&|]*\bpull\b/.test(lower)) return { kind: 'git-pull', risk: 'read', displayCmd: clean }
  if (/\bgit\b[^;&|]*\bfetch\b/.test(lower)) return { kind: 'git-fetch', risk: 'read', displayCmd: clean }
  if (/\bgit\b[^;&|]*\bclone\b/.test(lower)) return { kind: 'git-clone', risk: 'read', displayCmd: clean }
  if (/\bgit\b[^;&|]*\b(?:ls-remote|submodule)\b/.test(lower)) return { kind: 'git-remote', risk: 'read', displayCmd: clean }
  return { kind: 'git-other', risk: 'read', displayCmd: clean }
}

export function classifyGhAction(cmdSummary, parentCmd = '', caller = '') {
  const summary = cleanText(cmdSummary, 80)
  if (/^ssh(?:\s|$)/u.test(summary)) return { kind: 'ssh', risk: 'auth', displayCmd: summary }
  const cleanParent = cleanText(parentCmd, 80)
  if (cleanParent) {
    if (/\bgit\b/i.test(cleanParent)) return classifyGitCommand(cleanParent)
    return { kind: 'gh-other', risk: 'read', displayCmd: cleanParent }
  }

  const cleanCmd = summary || 'gh'
  const tokens = cleanCmd.split(/\s+/u).filter(Boolean)
  const start = tokens[0]?.toLowerCase() === 'gh' ? 1 : 0
  const group = (tokens[start] || '').toLowerCase()
  const sub = (tokens[start + 1] || '').toLowerCase()

  if (group === 'auth' && sub === 'git-credential') {
    const callerGit = GIT_CALLER_RE.exec(cleanText(caller, 80))
    if (callerGit) return classifyGitCommand(`git ${callerGit[1].toLowerCase()}`)
    return { kind: 'git-credential', risk: 'auth', displayCmd: cleanCmd }
  }
  if (group === 'auth') return { kind: 'gh-auth', risk: 'auth', displayCmd: cleanCmd }
  if (group === 'pr') {
    if (sub === 'merge') return { kind: 'gh-pr-merge', risk: 'write', displayCmd: cleanCmd }
    if (sub === 'create') return { kind: 'gh-pr-create', risk: 'write', displayCmd: cleanCmd }
    if (GH_PR_WRITE.has(sub)) return { kind: 'gh-pr-write', risk: 'write', displayCmd: cleanCmd }
    return { kind: 'gh-pr-read', risk: 'read', displayCmd: cleanCmd }
  }
  if (group === 'issue') {
    return { kind: GH_ISSUE_WRITE.has(sub) ? 'gh-issue-write' : 'gh-issue-read', risk: GH_ISSUE_WRITE.has(sub) ? 'write' : 'read', displayCmd: cleanCmd }
  }
  if (group === 'release') {
    return { kind: GH_RELEASE_WRITE.has(sub) ? 'gh-release-write' : 'gh-release-read', risk: GH_RELEASE_WRITE.has(sub) ? 'write' : 'read', displayCmd: cleanCmd }
  }
  if (group === 'repo') {
    return { kind: GH_REPO_WRITE.has(sub) ? 'gh-repo-write' : 'gh-repo-read', risk: GH_REPO_WRITE.has(sub) ? 'write' : 'read', displayCmd: cleanCmd }
  }
  if (group === 'workflow' || group === 'run') {
    return { kind: GH_WORKFLOW_WRITE.has(sub) ? 'gh-workflow-write' : 'gh-workflow-read', risk: GH_WORKFLOW_WRITE.has(sub) ? 'write' : 'read', displayCmd: cleanCmd }
  }
  if (group === 'api') {
    const isGraphql = sub === 'graphql'
    if (isGraphql) {
      const isMutation = /\bmutation\b/i.test(cleanCmd)
      return { kind: isMutation ? 'gh-api-write' : 'gh-api-read', risk: isMutation ? 'write' : 'read', displayCmd: cleanCmd }
    }
    const isWrite = API_WRITE_METHOD_RE.test(cleanCmd) || API_WRITE_FIELD_RE.test(cleanCmd)
    return { kind: isWrite ? 'gh-api-write' : 'gh-api-read', risk: isWrite ? 'write' : 'read', displayCmd: cleanCmd }
  }
  if (group === 'search') return { kind: 'gh-search', risk: 'read', displayCmd: cleanCmd }
  if (GH_MISC_WRITE.has(sub)) return { kind: 'gh-write', risk: 'write', displayCmd: cleanCmd }
  return { kind: 'gh-other', risk: 'read', displayCmd: cleanCmd }
}

async function readJsonFile(filePath) {
  try {
    const raw = await readFile(filePath, 'utf8')
    const parsed = JSON.parse(raw)
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

function normalizeActive(raw, ownerPid, daemonPid) {
  if (!isRecord(raw)) return null
  const requestId = cleanText(raw.requestId, 64)
  if (!requestId) return null
  const meta = isRecord(raw.callerMeta) ? raw.callerMeta : {}
  const caller = cleanText(raw.caller, 80) || 'gh'
  const cmdSummary = cleanText(raw.cmdSummary, 100) || 'gh'
  const parentCmd = cleanText(raw.parentCmd ?? meta.parentCmd, 100)
  return {
    requestId,
    ownerPid: intOrZero(ownerPid),
    daemonPid: intOrZero(daemonPid),
    caller,
    sessionId: cleanText(meta.sessionId ?? raw.sessionId, 80),
    sessionTitle: cleanText(meta.sessionTitle ?? raw.sessionTitle, 80),
    repo: cleanText(meta.repo ?? raw.repo, 120),
    pid: intOrZero(meta.pid ?? raw.pid),
    manual: Boolean(raw.manual ?? meta.manual),
    cmdSummary,
    parentCmd,
    action: classifyGhAction(cmdSummary, parentCmd, caller),
    startedAt: numOrZero(raw.startedAt),
    deadlineAt: numOrZero(raw.deadlineAt),
    authExpected: Boolean(raw.authExpected),
  }
}

function normalizeQueueItem(raw, ownerPid) {
  if (!isRecord(raw)) return null
  const requestId = cleanText(raw.requestId, 64)
  if (!requestId) return null
  const meta = isRecord(raw.callerMeta) ? raw.callerMeta : {}
  const caller = cleanText(raw.caller, 80) || 'gh'
  const cmdSummary = cleanText(raw.cmdSummary, 100) || 'gh'
  const parentCmd = cleanText(raw.parentCmd ?? meta.parentCmd, 100)
  return {
    requestId,
    ownerPid: intOrZero(ownerPid),
    caller,
    sessionId: cleanText(meta.sessionId ?? raw.sessionId, 80),
    sessionTitle: cleanText(meta.sessionTitle ?? raw.sessionTitle, 80),
    repo: cleanText(meta.repo ?? raw.repo, 120),
    manual: Boolean(raw.manual ?? meta.manual),
    cmdSummary,
    parentCmd,
    action: classifyGhAction(cmdSummary, parentCmd, caller),
    enqueuedAt: numOrZero(raw.enqueuedAt),
  }
}

function normalizeOutcome(raw) {
  if (!isRecord(raw)) return null
  const requestId = cleanText(raw.requestId, 64)
  const status = cleanText(raw.status, 32)
  if (!requestId || !status) return null
  const caller = cleanText(raw.caller, 80) || 'gh'
  const cmdSummary = cleanText(raw.cmdSummary, 100) || 'gh'
  const parentCmd = cleanText(raw.parentCmd, 100)
  return {
    requestId,
    status,
    caller,
    sessionId: cleanText(raw.sessionId, 80),
    sessionTitle: cleanText(raw.sessionTitle, 80),
    repo: cleanText(raw.repo, 120),
    manual: Boolean(raw.manual),
    cmdSummary,
    parentCmd,
    action: classifyGhAction(cmdSummary, parentCmd, caller),
    rc: typeof raw.rc === 'number' && Number.isSafeInteger(raw.rc) ? raw.rc : 0,
    durationMs: numOrZero(raw.durationMs),
    finishedAt: numOrZero(raw.finishedAt),
    cooldownSec: intOrZero(raw.cooldownSec),
    note: cleanText(raw.note, 80),
  }
}

function normalizeHistoryItem(raw) {
  if (!isRecord(raw)) return null
  const id = cleanText(raw.id ?? raw.requestId, 64)
  const status = cleanText(raw.status, 32)
  if (!status) return null
  const caller = cleanText(raw.caller, 80) || 'gh'
  const cmdSummary = cleanText(raw.cmdSummary, 100) || 'gh'
  const parentCmd = cleanText(raw.parentCmd, 100)
  return {
    id: id || `${numOrZero(raw.ts)}:${cleanText(raw.caller, 32)}`,
    ts: numOrZero(raw.ts),
    caller,
    sessionId: cleanText(raw.sessionId, 80),
    sessionTitle: cleanText(raw.sessionTitle, 80),
    repo: cleanText(raw.repo, 120),
    manual: Boolean(raw.manual),
    status,
    rc: typeof raw.rc === 'number' && Number.isSafeInteger(raw.rc) ? raw.rc : 0,
    durationMs: numOrZero(raw.durationMs),
    cmdSummary,
    parentCmd,
    action: classifyGhAction(cmdSummary, parentCmd, caller),
    cooldownSec: intOrZero(raw.cooldownSec),
    note: cleanText(raw.note, 80),
  }
}

async function readRecentCalls(callsJsonlPath, cache) {
  let info
  try {
    info = await stat(callsJsonlPath)
  } catch {
    if (cache) {
      cache.mtimeMs = -1
      cache.size = -1
      cache.items = []
    }
    return []
  }
  if (!info.isFile() || info.size === 0) {
    if (cache) {
      cache.mtimeMs = info.mtimeMs
      cache.size = info.size
      cache.items = []
    }
    return []
  }
  if (cache && cache.mtimeMs === info.mtimeMs && cache.size === info.size) {
    return cache.items
  }
  const offset = Math.max(0, info.size - MAX_RECENT_TAIL_BYTES)
  const readLen = info.size - offset
  let raw = ''
  let fh
  try {
    fh = await open(callsJsonlPath, 'r')
    const buf = Buffer.allocUnsafe(readLen)
    let filled = 0
    while (filled < readLen) {
      const { bytesRead } = await fh.read(buf, filled, readLen - filled, offset + filled)
      if (bytesRead <= 0) break
      filled += bytesRead
    }
    raw = buf.subarray(0, filled).toString('utf8')
  } catch {
    return []
  } finally {
    if (fh) await fh.close().catch(() => {})
  }
  if (!raw) {
    if (cache) {
      cache.mtimeMs = info.mtimeMs
      cache.size = info.size
      cache.items = []
    }
    return []
  }
  let text = raw
  if (offset > 0) {
    const firstNl = text.indexOf('\n')
    text = firstNl >= 0 ? text.slice(firstNl + 1) : ''
  }
  const lines = text.split(/\r?\n/u).filter(Boolean)
  const out = []
  for (let i = lines.length - 1; i >= 0 && out.length < MAX_RECENT_CALLS; i -= 1) {
    try {
      const parsed = JSON.parse(lines[i])
      const item = normalizeHistoryItem(parsed)
      if (item) out.push(item)
    } catch {}
  }
  if (cache) {
    cache.mtimeMs = info.mtimeMs
    cache.size = info.size
    cache.items = out
  }
  return out
}

async function isPrivateRegularOwnedDir(dirPath) {
  try {
    const info = await lstat(dirPath)
    if (info.isSymbolicLink() || !info.isDirectory()) return false
    if (typeof process.getuid === 'function' && info.uid !== process.getuid()) return false
    return (info.mode & 0o077) === 0
  } catch {
    return false
  }
}

export async function clearSharedGhCooldown(stateDir = process.env.DSH_GH_OP_STATE_DIR || DEFAULT_GH_OP_STATE_DIR) {
  if (!(await isPrivateRegularOwnedDir(stateDir))) return false
  const cooldownPath = join(stateDir, 'cooldown.json')
  try {
    const info = await lstat(cooldownPath)
    if (info.isSymbolicLink() || !info.isFile()) return false
    if (typeof process.getuid === 'function' && info.uid !== process.getuid()) return false
  } catch (error) {
    if (error?.code === 'ENOENT') return true
    return false
  }
  const tmpPath = join(stateDir, `.cooldown.clear.${process.pid}.${Date.now()}.${randomBytes(3).toString('hex')}.tmp`)
  const payload = JSON.stringify({
    schemaVersion: 1,
    cooldownUntilMs: 0,
    cooldownSec: 0,
    reason: 'cleared',
    caller: 'dsh-github-panel',
    cmdSummary: '',
    blockedCount: 0,
    updatedAt: Date.now(),
  })
  try {
    await writeFile(tmpPath, `${payload}\n`, { encoding: 'utf8', mode: 0o600 })
    await rename(tmpPath, cooldownPath)
    return true
  } catch {
    try { await unlink(tmpPath) } catch {}
    return false
  }
}

function snapshotSignature(snap) {
  return JSON.stringify({
    phase: snap.phase,
    running: snap.running,
    queue: snap.queue,
    cooldown: {
      active: snap.cooldown.active,
      untilMs: snap.cooldown.untilMs,
      blockedCount: snap.cooldown.blockedCount,
      caller: snap.cooldown.caller,
      reason: snap.cooldown.reason,
      sessionId: snap.cooldown.sessionId,
      sessionTitle: snap.cooldown.sessionTitle,
      cmdSummary: snap.cooldown.cmdSummary,
      parentCmd: snap.cooldown.parentCmd,
    },
    lastOutcome: snap.lastOutcome,
    recent: snap.recent.map(item => [item.id, item.sessionTitle, item.wasVisible]),
  })
}

export function createGhAuthMonitor({
  stateDir = process.env.DSH_GH_OP_STATE_DIR || DEFAULT_GH_OP_STATE_DIR,
  onEvent = null,
  logger = null,
  resolveSessionTitle = null,
} = {}) {
  const runtimeDir = join(stateDir, 'runtime')
  const cooldownPath = join(stateDir, 'cooldown.json')
  const callsJsonlPath = join(stateDir, 'calls.jsonl')

  let closed = false
  let stateWatcher = null
  let runtimeWatcher = null
  let dirProbeTimer = null
  let debounceTimer = null
  let promoteTimer = null
  let watchdogTimer = null
  let cooldownTimer = null
  let inflightRefresh = null
  let refreshQueued = false
  let lastRefreshedAt = 0
  let seq = 0
  let lastSig = ''

  const recentCache = { mtimeMs: -1, size: -1, items: [] }
  const listeners = new Set()
  const visibleRequestIds = new Set()
  const slowNotifiedIds = new Set()
  const emittedOutcomeIds = new Set()
  const titleCache = new Map()

  let snapshot = {
    schemaVersion: 1,
    seq: 0,
    now: Date.now(),
    phase: 'idle',
    active: null,
    running: [],
    queue: [],
    cooldown: {
      active: false,
      untilMs: 0,
      remainingSec: 0,
      reason: '',
      caller: '',
      sessionId: '',
      sessionTitle: '',
      cmdSummary: '',
      parentCmd: '',
      action: null,
      blockedCount: 0,
    },
    lastOutcome: null,
    recent: [],
  }

  async function resolveTitleMap(sessionIds, now) {
    const map = new Map()
    if (typeof resolveSessionTitle !== 'function' || sessionIds.size === 0) return map
    const toFetch = []
    for (const sid of sessionIds) {
      const cached = titleCache.get(sid)
      if (cached && cached.expiresAt > now) {
        if (cached.title) map.set(sid, cached.title)
        continue
      }
      toFetch.push(sid)
    }
    if (toFetch.length === 0) return map
    const resolved = await Promise.all(toFetch.map(async sid => {
      try {
        const raw = await resolveSessionTitle(sid)
        return [sid, cleanText(raw, 80)]
      } catch {
        return [sid, '']
      }
    }))
    if (closed) return map
    for (const [sid, title] of resolved) {
      if (titleCache.has(sid)) titleCache.delete(sid)
      titleCache.set(sid, { title, expiresAt: now + (title ? TITLE_CACHE_HIT_MS : TITLE_CACHE_MISS_MS) })
      while (titleCache.size > MAX_TITLE_CACHE) {
        const oldest = titleCache.keys().next().value
        if (oldest === undefined) break
        titleCache.delete(oldest)
      }
      if (title) map.set(sid, title)
    }
    return map
  }

  function clearPromoteTimer() {
    if (promoteTimer !== null) {
      clearTimeout(promoteTimer)
      promoteTimer = null
    }
  }

  function clearCooldownTimer() {
    if (cooldownTimer !== null) {
      clearTimeout(cooldownTimer)
      cooldownTimer = null
    }
  }

  function syncTimers(hasActive, cooldownUntilMs, now) {
    if (!hasActive) {
      if (watchdogTimer !== null) {
        clearInterval(watchdogTimer)
        watchdogTimer = null
      }
    } else if (watchdogTimer === null && !closed) {
      watchdogTimer = setInterval(() => {
        void refresh().catch(() => {})
      }, WATCHDOG_INTERVAL_MS)
      watchdogTimer.unref?.()
    }

    clearCooldownTimer()
    if (!hasActive && !closed && cooldownUntilMs > now) {
      const delay = Math.min(2_147_483_647, Math.max(25, cooldownUntilMs - now + 25))
      cooldownTimer = setTimeout(() => {
        cooldownTimer = null
        void refresh().catch(() => {})
      }, delay)
      cooldownTimer.unref?.()
    }
  }

  function scheduleRefresh(delayMs = REFRESH_DEBOUNCE_MS) {
    if (closed) return
    if (debounceTimer !== null) return
    debounceTimer = setTimeout(() => {
      debounceTimer = null
      void refresh().catch(() => {})
    }, delayMs)
    debounceTimer.unref?.()
  }

  function emitHostEvent(payload) {
    if (typeof onEvent !== 'function' || closed) return
    try {
      onEvent(payload)
    } catch (error) {
      logger?.warn?.(`github-panel: gh-auth event listener failed: ${error?.message ?? error}`)
    }
  }

  function attachWatchers() {
    if (closed) return
    if (!stateWatcher) {
      try {
        stateWatcher = watch(stateDir, (_eventType, fileName) => {
          const name = typeof fileName === 'string' ? fileName : ''
          if (!name || name === 'cooldown.json' || name === 'calls.jsonl' || name === 'runtime') {
            if (name === 'runtime' && !runtimeWatcher) attachWatchers()
            scheduleRefresh()
          }
        })
        stateWatcher.on('error', () => {
          stateWatcher?.close()
          stateWatcher = null
          ensureDirProbe()
        })
      } catch {
        stateWatcher = null
      }
    }
    if (!runtimeWatcher) {
      try {
        runtimeWatcher = watch(runtimeDir, () => {
          scheduleRefresh()
        })
        runtimeWatcher.on('error', () => {
          runtimeWatcher?.close()
          runtimeWatcher = null
          ensureDirProbe()
        })
      } catch {
        runtimeWatcher = null
      }
    }
    if (stateWatcher && runtimeWatcher && dirProbeTimer !== null) {
      clearInterval(dirProbeTimer)
      dirProbeTimer = null
    }
  }

  function ensureDirProbe() {
    if (closed || (stateWatcher && runtimeWatcher) || dirProbeTimer !== null) return
    dirProbeTimer = setInterval(() => {
      if (closed) return
      attachWatchers()
      if (stateWatcher || runtimeWatcher) void refresh().catch(() => {})
    }, DIR_PROBE_INTERVAL_MS)
    dirProbeTimer.unref?.()
  }

  async function loadAggregate() {
    if (closed) return null
    const now = Date.now()
    const [cooldownDoc, recentRaw] = await Promise.all([
      readJsonFile(cooldownPath),
      readRecentCalls(callsJsonlPath, recentCache),
    ])
    if (closed) return null
    const recent = recentRaw.map(item => ({ ...item }))

    let runtimeFiles = []
    try {
      const entries = await readdir(runtimeDir)
      runtimeFiles = entries.filter(name => name.endsWith('.json') && !name.startsWith('.'))
    } catch {}
    if (closed) return null

    const runtimeDocs = await Promise.all(
      runtimeFiles.map(name => readJsonFile(join(runtimeDir, name))),
    )
    if (closed) return null

    const liveActives = []
    const queue = []
    let latestOutcome = null

    for (const doc of runtimeDocs) {
      if (!doc) continue
      const ownerPid = intOrZero(doc.ownerPid)
      const daemonPid = intOrZero(doc.daemonPid)
      const updatedAt = numOrZero(doc.updatedAt)
      const alive = isPidAlive(daemonPid) && (updatedAt === 0 || now - updatedAt <= STALE_RUNTIME_MS)

      if (alive) {
        const activeItem = normalizeActive(doc.active, ownerPid, daemonPid)
        if (activeItem) liveActives.push(activeItem)
        if (Array.isArray(doc.queue)) {
          for (const rawQ of doc.queue) {
            if (queue.length >= MAX_QUEUE_ITEMS) break
            const qItem = normalizeQueueItem(rawQ, ownerPid)
            if (qItem) queue.push(qItem)
          }
        }
      }

      const outcome = normalizeOutcome(doc.lastOutcome)
      if (outcome && (!latestOutcome || outcome.finishedAt > latestOutcome.finishedAt)) {
        latestOutcome = outcome
      }
    }

    const newest = recent[0]
    if (newest?.action.kind === 'ssh' && (!latestOutcome || newest.ts > latestOutcome.finishedAt)) {
      latestOutcome = normalizeOutcome({ ...newest, requestId: newest.id, finishedAt: newest.ts })
    }
    liveActives.sort((a, b) => a.startedAt - b.startedAt)
    queue.sort((a, b) => a.enqueuedAt - b.enqueuedAt)

    const untilMs = cooldownDoc ? numOrZero(cooldownDoc.cooldownUntilMs) : 0
    const cooldownActive = untilMs > now
    const cooldownCaller = cooldownActive ? cleanText(cooldownDoc?.caller, 80) : ''
    const cooldownCmd = cooldownActive ? cleanText(cooldownDoc?.cmdSummary, 100) : ''
    const cooldownParentCmd = cooldownActive ? cleanText(cooldownDoc?.parentCmd, 100) : ''
    const cooldown = {
      active: cooldownActive,
      untilMs: cooldownActive ? untilMs : 0,
      remainingSec: cooldownActive ? Math.max(1, Math.ceil((untilMs - now) / 1000)) : 0,
      reason: cooldownActive ? cleanText(cooldownDoc?.reason, 40) : '',
      caller: cooldownCaller,
      sessionId: cooldownActive ? cleanText(cooldownDoc?.sessionId, 80) : '',
      sessionTitle: cooldownActive ? cleanText(cooldownDoc?.sessionTitle, 80) : '',
      cmdSummary: cooldownCmd,
      parentCmd: cooldownParentCmd,
      action: cooldownActive && (cooldownCmd || cooldownParentCmd)
        ? classifyGhAction(cooldownCmd, cooldownParentCmd, cooldownCaller)
        : null,
      blockedCount: cooldownActive ? intOrZero(cooldownDoc?.blockedCount) : 0,
    }

    const sessionIds = new Set()
    for (const item of liveActives) {
      if (item.sessionId) sessionIds.add(item.sessionId)
    }
    if (latestOutcome?.sessionId) sessionIds.add(latestOutcome.sessionId)
    if (cooldown.sessionId) sessionIds.add(cooldown.sessionId)
    for (const item of queue) {
      if (item.sessionId) sessionIds.add(item.sessionId)
    }
    for (const item of recent) {
      if (item.sessionId) sessionIds.add(item.sessionId)
    }
    const resolvedTitles = await resolveTitleMap(sessionIds, now)
    if (closed) return null
    const applyTitle = item => {
      if (!item || !item.sessionId) return
      const resolved = resolvedTitles.get(item.sessionId)
      if (resolved) item.sessionTitle = resolved
    }
    for (const item of liveActives) applyTitle(item)
    applyTitle(latestOutcome)
    applyTitle(cooldown)
    for (const item of queue) applyTitle(item)
    for (const item of recent) applyTitle(item)

    clearPromoteTimer()
    let nextPromotionMs = Infinity
    const running = liveActives.map(item => {
      const elapsedMs = item.startedAt > 0 ? Math.max(0, now - item.startedAt) : 0
      const delay = item.cmdSummary.startsWith('op-ssh-sign ') ? SIGN_PROMOTE_MS : SILENT_PROMOTE_MS
      const promoted = item.action.kind === 'ssh' || item.authExpected || elapsedMs >= delay || visibleRequestIds.has(item.requestId)
      if (promoted) {
        visibleRequestIds.add(item.requestId)
        trimBoundedSet(visibleRequestIds, MAX_TRACKED_IDS)
        if (item.action.kind !== 'ssh' && elapsedMs >= SLOW_AUTH_EVENT_MS && !slowNotifiedIds.has(item.requestId)) {
          slowNotifiedIds.add(item.requestId)
          trimBoundedSet(slowNotifiedIds, MAX_TRACKED_IDS)
          emitHostEvent({
            kind: 'authorizing_slow',
            requestId: item.requestId,
            caller: item.caller,
            sessionId: item.sessionId,
            sessionTitle: item.sessionTitle,
            repo: item.repo,
            cmdSummary: item.cmdSummary,
            parentCmd: item.parentCmd,
            action: item.action,
            elapsedMs,
          })
        }
      } else {
        nextPromotionMs = Math.min(nextPromotionMs, delay - elapsedMs)
      }
      return { ...item, promoted }
    })
    if (!closed && Number.isFinite(nextPromotionMs)) {
      promoteTimer = setTimeout(() => {
        promoteTimer = null
        void refresh().catch(() => {})
      }, Math.max(25, nextPromotionMs))
      promoteTimer.unref?.()
    }
    const activeView = running.find(item => item.promoted) ?? running[0] ?? null
    const phase = activeView
      ? (activeView.promoted ? 'authorizing' : 'running_silent')
      : (cooldown.active ? 'cooldown' : 'idle')

    for (const item of recent) item.wasVisible = visibleRequestIds.has(item.id)

    const lastOutcome = latestOutcome
      ? {
        ...latestOutcome,
        wasVisible: visibleRequestIds.has(latestOutcome.requestId),
      }
      : null

    if (
      lastOutcome
      && (lastOutcome.status === 'auth_failed' || lastOutcome.status === 'aborted')
      && !emittedOutcomeIds.has(lastOutcome.requestId)
      && (now - lastOutcome.finishedAt <= 30_000)
    ) {
      emittedOutcomeIds.add(lastOutcome.requestId)
      trimBoundedSet(emittedOutcomeIds, MAX_TRACKED_IDS)
      emitHostEvent({
        kind: lastOutcome.status === 'auth_failed' ? 'cooldown_started' : 'auth_aborted',
        requestId: lastOutcome.requestId,
        caller: lastOutcome.caller,
        sessionId: lastOutcome.sessionId,
        sessionTitle: lastOutcome.sessionTitle,
        repo: lastOutcome.repo,
        cmdSummary: lastOutcome.cmdSummary,
        parentCmd: lastOutcome.parentCmd,
        action: lastOutcome.action,
        cooldownSec: lastOutcome.cooldownSec,
      })
    }

    syncTimers(Boolean(activeView), cooldown.active ? cooldown.untilMs : 0, now)

    return {
      schemaVersion: 1,
      seq,
      now,
      phase,
      active: activeView,
      running,
      queue,
      cooldown,
      lastOutcome,
      recent,
    }
  }

  async function refresh() {
    if (closed) return snapshot
    if (inflightRefresh) {
      refreshQueued = true
      return await inflightRefresh
    }
    inflightRefresh = (async () => {
      try {
        do {
          if (closed) return snapshot
          refreshQueued = false
          const next = await loadAggregate()
          if (closed || !next) return snapshot
          lastRefreshedAt = Date.now()
          const sig = snapshotSignature(next)
          if (sig !== lastSig) {
            seq += 1
            lastSig = sig
            snapshot = { ...next, seq }
            for (const listener of listeners) {
              try { listener(snapshot) } catch {}
            }
          } else {
            snapshot = { ...next, seq }
          }
        } while (refreshQueued)
      } finally {
        inflightRefresh = null
      }
      return snapshot
    })()
    return await inflightRefresh
  }

  attachWatchers()
  if (!stateWatcher || !runtimeWatcher) ensureDirProbe()
  void refresh().catch(() => {})

  return {
    getSnapshot() {
      return snapshot
    },
    getLastRefreshedAt() {
      return lastRefreshedAt
    },
    refresh,
    subscribe(listener) {
      if (closed || typeof listener !== 'function') return () => {}
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    dispose() {
      closed = true
      listeners.clear()
      titleCache.clear()
      clearPromoteTimer()
      syncTimers(false, 0, 0)
      if (debounceTimer !== null) {
        clearTimeout(debounceTimer)
        debounceTimer = null
      }
      if (dirProbeTimer !== null) {
        clearInterval(dirProbeTimer)
        dirProbeTimer = null
      }
      try { stateWatcher?.close() } catch {}
      try { runtimeWatcher?.close() } catch {}
      stateWatcher = null
      runtimeWatcher = null
    },
  }
}
