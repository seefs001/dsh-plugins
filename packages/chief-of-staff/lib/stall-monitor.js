import {
  STALL_FOLLOWUP_MS,
  STALL_MODEL_WAIT_MS,
  STALL_SCAN_INTERVAL_MS,
  STALL_TOOL_QUIET_MS,
} from './state.js'

export const EXEMPT_WAIT_TOOLS = new Set([
  'ask_user_question',
  'wait_agent',
  'subagent',
  'spawn_agent',
  'exit_plan_mode',
])

export const MAX_TRACKED_STALL_SESSIONS = 300
export const STREAM_THROTTLE_MS = 2000

const positiveMs = (value, fallback) => (
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
)

function earliestTool(inFlightTools, excludeExempt = false) {
  let picked = null
  for (const tool of inFlightTools.values()) {
    if (excludeExempt && EXEMPT_WAIT_TOOLS.has(tool.name)) continue
    if (!picked || tool.startedAt < picked.startedAt) picked = tool
  }
  return picked
}

export function createWorkerStallMonitor({
  lifecycle = null,
  getTrackedWorkers = () => new Map(),
  isSessionRunning = () => false,
  onTransition = null,
  thresholds = {},
  now = () => Date.now(),
} = {}) {
  const modelWaitMs = positiveMs(thresholds.modelWaitMs, STALL_MODEL_WAIT_MS)
  const toolQuietMs = positiveMs(thresholds.toolQuietMs, STALL_TOOL_QUIET_MS)
  const followupMs = positiveMs(thresholds.followupMs, STALL_FOLLOWUP_MS)
  const scanIntervalMs = positiveMs(thresholds.scanIntervalMs, STALL_SCAN_INTERVAL_MS)

  const sessions = new Map()
  const activeSnapshot = new Map()
  let lastTickAt = now()
  let timer = null
  let closed = false

  const emitTransition = (sid, prevTier, nextTier, entry, meta) => {
    if (prevTier === nextTier) return
    if (nextTier === 'none' || !entry) activeSnapshot.delete(sid)
    else activeSnapshot.set(sid, entry)
    if (typeof onTransition === 'function') {
      try {
        onTransition({
          sessionId: sid,
          prevTier,
          tier: nextTier,
          entry: nextTier === 'none' ? null : entry,
          meta: meta ?? null,
        })
      } catch {}
    }
  }

  const clearStall = (st, sid) => {
    if (!st || st.stallTier === 'none') return
    const prev = st.stallTier
    st.stallTier = 'none'
    st.detectedAt = 0
    emitTransition(sid, prev, 'none', null, null)
  }

  const resetToIdle = sid => {
    const st = sessions.get(sid)
    if (!st) return
    clearStall(st, sid)
    st.phase = 'idle'
    st.phaseStartedAt = 0
    st.inFlightTools.clear()
    st.pausedIds.clear()
    st.wasExempt = false
    st.exemptReason = null
  }

  const ensureState = sid => {
    let st = sessions.get(sid)
    if (st) return st
    if (sessions.size >= MAX_TRACKED_STALL_SESSIONS) {
      let evictKey = null
      for (const [k, v] of sessions) {
        if (v.phase === 'idle') {
          evictKey = k
          break
        }
      }
      if (!evictKey) evictKey = sessions.keys().next().value
      if (evictKey) {
        resetToIdle(evictKey)
        sessions.delete(evictKey)
      }
    }
    st = {
      sessionId: sid,
      phase: 'idle',
      phaseStartedAt: 0,
      turnEpoch: 0,
      inFlightTools: new Map(),
      pausedIds: new Set(),
      lastStreamAt: 0,
      wasExempt: false,
      exemptReason: null,
      stallTier: 'none',
      detectedAt: 0,
    }
    sessions.set(sid, st)
    return st
  }

  const isTracked = sid => {
    if (!sid) return false
    const tracked = getTrackedWorkers()
    return tracked instanceof Map ? tracked.has(sid) : false
  }

  const syncPhaseStartedFromTools = (st, fallbackTs) => {
    const tool = earliestTool(st.inFlightTools, true) ?? earliestTool(st.inFlightTools, false)
    st.phaseStartedAt = tool ? tool.startedAt : fallbackTs
  }

  const onTurnStart = (sid, ts = now()) => {
    if (closed || !isTracked(sid)) return
    const st = ensureState(sid)
    clearStall(st, sid)
    st.phase = 'model_wait'
    st.turnEpoch += 1
    st.phaseStartedAt = ts
    st.inFlightTools.clear()
    st.wasExempt = false
    st.exemptReason = null
  }

  const onAssistantStream = (sid, ts = now()) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st || st.phase === 'idle') return
    if (st.stallTier === 'none' && ts - st.lastStreamAt < STREAM_THROTTLE_MS) return
    st.lastStreamAt = ts
    if (st.phase === 'model_wait') {
      st.phaseStartedAt = ts
      if (st.exemptReason === 'exempt_tool') {
        st.wasExempt = false
        st.exemptReason = null
      }
      clearStall(st, sid)
    }
  }

  const onAssistantMessage = (sid, ts = now()) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st || st.phase === 'idle') return
    if (st.inFlightTools.size === 0) {
      st.phase = 'model_wait'
      st.phaseStartedAt = ts
      if (st.exemptReason === 'exempt_tool') {
        st.wasExempt = false
        st.exemptReason = null
      }
    }
    clearStall(st, sid)
  }

  const onToolCall = (sid, { callId, name } = {}, ts = now()) => {
    if (closed || !isTracked(sid)) return
    const st = ensureState(sid)
    if (st.phase === 'idle') {
      st.turnEpoch += 1
    } else if (st.phase === 'model_wait') {
      clearStall(st, sid)
    }
    const id = typeof callId === 'string' && callId.trim()
      ? callId.trim()
      : `tool_${ts}_${st.inFlightTools.size}`
    const toolName = typeof name === 'string' && name.trim() ? name.trim() : 'tool'
    st.inFlightTools.set(id, { name: toolName, startedAt: ts })
    st.phase = 'tool_wait'
    if (st.exemptReason === 'exempt_tool' && !EXEMPT_WAIT_TOOLS.has(toolName)) {
      st.wasExempt = false
      st.exemptReason = null
    }
    syncPhaseStartedFromTools(st, ts)
  }

  const onToolResult = (sid, { callId } = {}, ts = now()) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st || st.phase === 'idle') return
    const id = typeof callId === 'string' && callId.trim() ? callId.trim() : ''
    if (id) st.inFlightTools.delete(id)
    else if (st.inFlightTools.size === 1) st.inFlightTools.clear()
    if (st.inFlightTools.size === 0) {
      st.phase = 'model_wait'
      st.phaseStartedAt = ts
      if (st.exemptReason === 'exempt_tool') {
        st.wasExempt = false
        st.exemptReason = null
      }
      clearStall(st, sid)
    } else {
      st.phase = 'tool_wait'
      if (st.exemptReason === 'exempt_tool' && ![...st.inFlightTools.values()].every(t => EXEMPT_WAIT_TOOLS.has(t.name))) {
        st.wasExempt = false
        st.exemptReason = null
      }
      syncPhaseStartedFromTools(st, ts)
      const silentMs = Math.max(0, ts - st.phaseStartedAt)
      if (silentMs < toolQuietMs) clearStall(st, sid)
    }
  }

  const onAgentPaused = (sid, pauseId) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st) return
    st.pausedIds.add(pauseId ?? '__default__')
    st.wasExempt = true
    st.exemptReason = 'paused'
    clearStall(st, sid)
  }

  const onAgentResumed = (sid, pauseId, ts = now()) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st) return
    if (pauseId !== undefined && pauseId !== null) st.pausedIds.delete(pauseId)
    else st.pausedIds.clear()
    if (st.pausedIds.size === 0 && st.phase !== 'idle') {
      st.phaseStartedAt = ts
      for (const tool of st.inFlightTools.values()) tool.startedAt = ts
      st.wasExempt = false
      st.exemptReason = null
    }
  }

  const onTurnEnd = sid => {
    if (!sid) return
    resetToIdle(sid)
  }

  const onSessionGone = sid => {
    if (!sid) return
    resetToIdle(sid)
    sessions.delete(sid)
  }

  const tick = (curNow = now()) => {
    if (closed) return
    const gap = curNow - lastTickAt
    lastTickAt = curNow
    if (gap > 3 * scanIntervalMs) {
      const sleepOffset = gap - scanIntervalMs
      for (const st of sessions.values()) {
        if (st.phase === 'idle') continue
        st.phaseStartedAt += sleepOffset
        for (const tool of st.inFlightTools.values()) {
          tool.startedAt += sleepOffset
        }
      }
    }

    const tracked = getTrackedWorkers()
    const trackedMap = tracked instanceof Map ? tracked : new Map()

    for (const sid of sessions.keys()) {
      if (!trackedMap.has(sid)) {
        resetToIdle(sid)
        sessions.delete(sid)
      }
    }

    for (const sid of trackedMap.keys()) {
      if (sessions.has(sid)) continue
      if (sessions.size >= MAX_TRACKED_STALL_SESSIONS) break
      if (isSessionRunning(sid)) {
        const st = ensureState(sid)
        st.phase = 'model_wait'
        st.turnEpoch = 1
        st.phaseStartedAt = curNow
      }
    }

    for (const [sid, st] of sessions) {
      const meta = trackedMap.get(sid)
      if (!meta) {
        resetToIdle(sid)
        sessions.delete(sid)
        continue
      }
      if (!isSessionRunning(sid)) {
        resetToIdle(sid)
        continue
      }
      if (st.phase === 'idle') {
        st.phase = 'model_wait'
        st.turnEpoch += 1
        st.phaseStartedAt = curNow
      }

      const hasAtt = Boolean(lifecycle?.bus?.hasAttention?.(sid))
      const waitingSub = Boolean(lifecycle?.bus?.isWaitingSubagents?.(sid))
      const allToolsExempt = st.phase === 'tool_wait'
        && st.inFlightTools.size > 0
        && [...st.inFlightTools.values()].every(t => EXEMPT_WAIT_TOOLS.has(t.name))
      const isPaused = st.pausedIds.size > 0

      const exemptReason = hasAtt
        ? 'attention'
        : isPaused
          ? 'paused'
          : waitingSub
            ? 'subagents'
            : allToolsExempt
              ? 'exempt_tool'
              : null

      if (exemptReason) {
        st.wasExempt = true
        st.exemptReason = exemptReason
        clearStall(st, sid)
        continue
      }

      if (st.wasExempt) {
        st.wasExempt = false
        st.exemptReason = null
        st.phaseStartedAt = curNow
        for (const tool of st.inFlightTools.values()) tool.startedAt = curNow
        continue
      }

      if (st.phase === 'tool_wait') {
        syncPhaseStartedFromTools(st, st.phaseStartedAt || curNow)
      }

      const silentMs = Math.max(0, curNow - st.phaseStartedAt)
      const longestTool = st.phase === 'tool_wait'
        ? (earliestTool(st.inFlightTools, true) ?? earliestTool(st.inFlightTools, false))
        : null

      let nextTier = 'none'
      if (silentMs >= followupMs) nextTier = 'waiting_followup'
      else if (st.phase === 'tool_wait' && silentMs >= toolQuietMs) nextTier = 'tool_quiet'
      else if (st.phase === 'model_wait' && silentMs >= modelWaitMs) nextTier = 'waiting'

      if (nextTier === 'none') {
        clearStall(st, sid)
        continue
      }

      const prevTier = st.stallTier
      const detectedAt = prevTier === nextTier && st.detectedAt > 0 ? st.detectedAt : curNow
      const snapEntry = {
        sessionId: sid,
        deskId: meta.deskId,
        taskId: meta.taskId ?? null,
        identifier: meta.identifier ?? null,
        tier: nextTier,
        phase: st.phase,
        silentMs,
        toolName: longestTool ? longestTool.name : null,
        inFlightToolCount: st.inFlightTools.size,
        turnEpoch: st.turnEpoch,
        detectedAt,
      }
      if (nextTier !== prevTier) {
        st.stallTier = nextTier
        st.detectedAt = detectedAt
        emitTransition(sid, prevTier, nextTier, snapEntry, meta)
      } else {
        activeSnapshot.set(sid, snapEntry)
      }
    }
  }

  const start = () => {
    if (closed || timer) return
    lastTickAt = now()
    timer = setInterval(() => {
      if (closed) return
      tick()
    }, scanIntervalMs)
    timer.unref?.()
  }

  const dispose = () => {
    closed = true
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    sessions.clear()
    activeSnapshot.clear()
  }

  const getSnapshot = (curNow = now()) => {
    const out = new Map()
    for (const [sid, entry] of activeSnapshot) {
      const st = sessions.get(sid)
      const liveSilentMs = st && st.phaseStartedAt > 0
        ? Math.max(entry.silentMs, Math.max(0, curNow - st.phaseStartedAt))
        : entry.silentMs
      out.set(sid, { ...entry, silentMs: liveSilentMs })
    }
    return out
  }

  return {
    start,
    dispose,
    tick,
    getSnapshot,
    onTurnStart,
    onAssistantStream,
    onAssistantMessage,
    onToolCall,
    onToolResult,
    onAgentPaused,
    onAgentResumed,
    onTurnEnd,
    onSessionGone,
  }
}
