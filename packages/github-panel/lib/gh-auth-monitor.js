import { watch } from 'node:fs'
import { lstat, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const DEFAULT_GH_OP_STATE_DIR = join(homedir(), '.local', 'state', 'gh-op-tty')

const SILENT_PROMOTE_MS = 1_000
const SLOW_AUTH_EVENT_MS = 15_000
const WATCHDOG_INTERVAL_MS = 1_000
const DIR_PROBE_INTERVAL_MS = 10_000
const REFRESH_DEBOUNCE_MS = 40
const STALE_RUNTIME_MS = 600_000
const MAX_RECENT_CALLS = 20
const MAX_QUEUE_ITEMS = 16
const MAX_TRACKED_IDS = 64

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
  return {
    requestId,
    ownerPid: intOrZero(ownerPid),
    daemonPid: intOrZero(daemonPid),
    caller: cleanText(raw.caller, 80) || 'gh',
    sessionId: cleanText(meta.sessionId ?? raw.sessionId, 80),
    repo: cleanText(meta.repo ?? raw.repo, 120),
    pid: intOrZero(meta.pid ?? raw.pid),
    manual: Boolean(raw.manual ?? meta.manual),
    cmdSummary: cleanText(raw.cmdSummary, 100) || 'gh',
    startedAt: numOrZero(raw.startedAt),
    authExpected: Boolean(raw.authExpected),
  }
}

function normalizeQueueItem(raw, ownerPid) {
  if (!isRecord(raw)) return null
  const requestId = cleanText(raw.requestId, 64)
  if (!requestId) return null
  const meta = isRecord(raw.callerMeta) ? raw.callerMeta : {}
  return {
    requestId,
    ownerPid: intOrZero(ownerPid),
    caller: cleanText(raw.caller, 80) || 'gh',
    sessionId: cleanText(meta.sessionId ?? raw.sessionId, 80),
    repo: cleanText(meta.repo ?? raw.repo, 120),
    manual: Boolean(raw.manual ?? meta.manual),
    cmdSummary: cleanText(raw.cmdSummary, 100) || 'gh',
    enqueuedAt: numOrZero(raw.enqueuedAt),
  }
}

function normalizeOutcome(raw) {
  if (!isRecord(raw)) return null
  const requestId = cleanText(raw.requestId, 64)
  const status = cleanText(raw.status, 32)
  if (!requestId || !status) return null
  return {
    requestId,
    status,
    caller: cleanText(raw.caller, 80) || 'gh',
    sessionId: cleanText(raw.sessionId, 80),
    repo: cleanText(raw.repo, 120),
    manual: Boolean(raw.manual),
    cmdSummary: cleanText(raw.cmdSummary, 100) || 'gh',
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
  return {
    id: id || `${numOrZero(raw.ts)}:${cleanText(raw.caller, 32)}`,
    ts: numOrZero(raw.ts),
    caller: cleanText(raw.caller, 80) || 'gh',
    sessionId: cleanText(raw.sessionId, 80),
    repo: cleanText(raw.repo, 120),
    manual: Boolean(raw.manual),
    status,
    rc: typeof raw.rc === 'number' && Number.isSafeInteger(raw.rc) ? raw.rc : 0,
    durationMs: numOrZero(raw.durationMs),
    cmdSummary: cleanText(raw.cmdSummary, 100) || 'gh',
    cooldownSec: intOrZero(raw.cooldownSec),
    note: cleanText(raw.note, 80),
  }
}

async function readRecentCalls(callsJsonlPath) {
  let raw = ''
  try {
    raw = await readFile(callsJsonlPath, 'utf8')
  } catch {
    return []
  }
  if (!raw) return []
  const lines = raw.split(/\r?\n/u).filter(Boolean)
  const out = []
  for (let i = lines.length - 1; i >= 0 && out.length < MAX_RECENT_CALLS; i -= 1) {
    try {
      const parsed = JSON.parse(lines[i])
      const item = normalizeHistoryItem(parsed)
      if (item) out.push(item)
    } catch {}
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
  const tmpPath = join(stateDir, `.cooldown.clear.${process.pid}.${Date.now()}.tmp`)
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
    active: snap.active,
    queue: snap.queue,
    cooldown: {
      active: snap.cooldown.active,
      untilMs: snap.cooldown.untilMs,
      blockedCount: snap.cooldown.blockedCount,
      caller: snap.cooldown.caller,
      reason: snap.cooldown.reason,
    },
    lastOutcome: snap.lastOutcome,
    recentHead: snap.recent[0]?.id ?? '',
    recentLen: snap.recent.length,
  })
}

export function createGhAuthMonitor({
  stateDir = process.env.DSH_GH_OP_STATE_DIR || DEFAULT_GH_OP_STATE_DIR,
  onEvent = null,
  logger = null,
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
  let inflightRefresh = null
  let refreshQueued = false
  let seq = 0
  let lastSig = ''

  const listeners = new Set()
  const visibleRequestIds = new Set()
  const slowNotifiedIds = new Set()
  const emittedOutcomeIds = new Set()

  let snapshot = {
    schemaVersion: 1,
    seq: 0,
    now: Date.now(),
    phase: 'idle',
    active: null,
    queue: [],
    cooldown: {
      active: false,
      untilMs: 0,
      remainingSec: 0,
      reason: '',
      caller: '',
      cmdSummary: '',
      blockedCount: 0,
    },
    lastOutcome: null,
    recent: [],
  }

  function clearPromoteTimer() {
    if (promoteTimer !== null) {
      clearTimeout(promoteTimer)
      promoteTimer = null
    }
  }

  function syncWatchdog(shouldRun) {
    if (!shouldRun) {
      if (watchdogTimer !== null) {
        clearInterval(watchdogTimer)
        watchdogTimer = null
      }
      return
    }
    if (watchdogTimer !== null || closed) return
    watchdogTimer = setInterval(() => {
      void refresh()
    }, WATCHDOG_INTERVAL_MS)
    watchdogTimer.unref?.()
  }

  function scheduleRefresh(delayMs = REFRESH_DEBOUNCE_MS) {
    if (closed) return
    if (debounceTimer !== null) return
    debounceTimer = setTimeout(() => {
      debounceTimer = null
      void refresh()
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
      if (stateWatcher || runtimeWatcher) void refresh()
    }, DIR_PROBE_INTERVAL_MS)
    dirProbeTimer.unref?.()
  }

  async function loadAggregate() {
    const now = Date.now()
    const [cooldownDoc, recent] = await Promise.all([
      readJsonFile(cooldownPath),
      readRecentCalls(callsJsonlPath),
    ])

    let runtimeFiles = []
    try {
      const entries = await readdir(runtimeDir)
      runtimeFiles = entries.filter(name => name.endsWith('.json') && !name.startsWith('.'))
    } catch {}

    const runtimeDocs = await Promise.all(
      runtimeFiles.map(name => readJsonFile(join(runtimeDir, name))),
    )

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

    liveActives.sort((a, b) => a.startedAt - b.startedAt)
    const primaryActive = liveActives[0] ?? null
    for (let i = 1; i < liveActives.length && queue.length < MAX_QUEUE_ITEMS; i += 1) {
      const extra = liveActives[i]
      queue.push({
        requestId: extra.requestId,
        ownerPid: extra.ownerPid,
        caller: extra.caller,
        sessionId: extra.sessionId,
        repo: extra.repo,
        manual: extra.manual,
        cmdSummary: extra.cmdSummary,
        enqueuedAt: extra.startedAt,
      })
    }
    queue.sort((a, b) => a.enqueuedAt - b.enqueuedAt)

    const untilMs = cooldownDoc ? numOrZero(cooldownDoc.cooldownUntilMs) : 0
    const cooldownActive = untilMs > now
    const cooldown = {
      active: cooldownActive,
      untilMs: cooldownActive ? untilMs : 0,
      remainingSec: cooldownActive ? Math.max(1, Math.ceil((untilMs - now) / 1000)) : 0,
      reason: cooldownActive ? cleanText(cooldownDoc?.reason, 40) : '',
      caller: cooldownActive ? cleanText(cooldownDoc?.caller, 80) : '',
      cmdSummary: cooldownActive ? cleanText(cooldownDoc?.cmdSummary, 100) : '',
      blockedCount: cooldownActive ? intOrZero(cooldownDoc?.blockedCount) : 0,
    }

    let phase = 'idle'
    let activeView = null
    clearPromoteTimer()

    if (primaryActive) {
      const elapsedMs = primaryActive.startedAt > 0 ? Math.max(0, now - primaryActive.startedAt) : 0
      const promoted = primaryActive.authExpected || elapsedMs >= SILENT_PROMOTE_MS || visibleRequestIds.has(primaryActive.requestId)
      activeView = {
        ...primaryActive,
        promoted,
      }
      if (promoted) {
        phase = 'authorizing'
        visibleRequestIds.add(primaryActive.requestId)
        trimBoundedSet(visibleRequestIds, MAX_TRACKED_IDS)
        if (elapsedMs >= SLOW_AUTH_EVENT_MS && !slowNotifiedIds.has(primaryActive.requestId)) {
          slowNotifiedIds.add(primaryActive.requestId)
          trimBoundedSet(slowNotifiedIds, MAX_TRACKED_IDS)
          emitHostEvent({
            kind: 'authorizing_slow',
            requestId: primaryActive.requestId,
            caller: primaryActive.caller,
            sessionId: primaryActive.sessionId,
            repo: primaryActive.repo,
            cmdSummary: primaryActive.cmdSummary,
            elapsedMs,
          })
        }
      } else {
        phase = 'running_silent'
        const waitMs = Math.max(25, SILENT_PROMOTE_MS - elapsedMs)
        promoteTimer = setTimeout(() => {
          promoteTimer = null
          void refresh()
        }, waitMs)
        promoteTimer.unref?.()
      }
    } else if (cooldown.active) {
      phase = 'cooldown'
    }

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
        repo: lastOutcome.repo,
        cmdSummary: lastOutcome.cmdSummary,
        cooldownSec: lastOutcome.cooldownSec,
      })
    }

    syncWatchdog(Boolean(primaryActive || cooldown.active))

    return {
      schemaVersion: 1,
      seq,
      now,
      phase,
      active: activeView,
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
          if (closed) return snapshot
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
  void refresh()

  return {
    getSnapshot() {
      return snapshot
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
      clearPromoteTimer()
      syncWatchdog(false)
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
