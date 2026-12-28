import {
  STALL_FOLLOWUP_MS,
  STALL_LONG_TOOL_FOLLOWUP_MS,
  STALL_LONG_TOOL_QUIET_MS,
  STALL_MODEL_FOLLOWUP_MS,
  STALL_MODEL_HEAVY_FOLLOWUP_MS,
  STALL_MODEL_HEAVY_WAIT_MS,
  STALL_MODEL_WAIT_MS,
  STALL_SCAN_INTERVAL_MS,
  STALL_STARTUP_FOLLOWUP_MS,
  STALL_STARTUP_HEAVY_FOLLOWUP_MS,
  STALL_STARTUP_HEAVY_WAIT_MS,
  STALL_STARTUP_WAIT_MS,
  STALL_TOOL_FOLLOWUP_MS,
  STALL_TOOL_QUIET_MS,
} from './state.js'

export const EXEMPT_WAIT_TOOLS = new Set([
  'ask_user_question',
  'ask_question',
  'wait_agent',
  'subagent',
  'spawn_agent',
  'exit_plan_mode',
])

export const LONG_RUNNING_TOOLS = new Set([
  'bash',
  'run_command',
  'shell',
  'codemode',
  'computer_use',
  'e2e',
  'exec',
  'terminal',
])

export const MAX_TRACKED_STALL_SESSIONS = 300
export const STREAM_THROTTLE_MS = 2000

const HEAVY_REASONING_EFFORTS = new Set(['high', 'xhigh', 'max', 'extra'])

const positiveMs = (value, fallback) => (
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
)

function baseToolName(rawName) {
  if (typeof rawName !== 'string') return ''
  const clean = rawName.trim().toLowerCase()
  if (!clean) return ''
  const idx = clean.lastIndexOf('__')
  return idx >= 0 ? clean.slice(idx + 2) : clean
}

export function isExemptWaitTool(rawName) {
  const base = baseToolName(rawName)
  return Boolean(base && EXEMPT_WAIT_TOOLS.has(base))
}

export function isLongRunningTool(rawName, meta = null) {
  const base = baseToolName(rawName)
  if (base && LONG_RUNNING_TOOLS.has(base)) return true
  if (meta?.acpProviderId) return true
  return false
}

function isHeavyWorkerProfile(meta) {
  if (!meta || typeof meta !== 'object') return false
  if (meta.acpProviderId) return true
  if (typeof meta.engine === 'string' && meta.engine.trim() && meta.engine.trim().toLowerCase() !== 'dsh') return true
  const effort = typeof meta.reasoningEffort === 'string' ? meta.reasoningEffort.trim().toLowerCase() : ''
  return HEAVY_REASONING_EFFORTS.has(effort)
}

function earliestTool(inFlightTools, excludeExempt = false) {
  let picked = null
  for (const tool of inFlightTools.values()) {
    if (excludeExempt && isExemptWaitTool(tool.name)) continue
    if (!picked || tool.startedAt < picked.startedAt) picked = tool
  }
  return picked
}

export function createWorkerStallMonitor({
  lifecycle = null,
  getTrackedWorkers = () => new Map(),
  isSessionRunning = () => false,
  hasExternalAttention = () => false,
  getExternalActivityAt = () => null,
  onTransition = null,
  thresholds = {},
  now = () => Date.now(),
} = {}) {
  const hasExplicitModelWait = typeof thresholds.modelWaitMs === 'number' && Number.isFinite(thresholds.modelWaitMs) && thresholds.modelWaitMs > 0
  const hasExplicitToolQuiet = typeof thresholds.toolQuietMs === 'number' && Number.isFinite(thresholds.toolQuietMs) && thresholds.toolQuietMs > 0
  const hasExplicitFollowup = typeof thresholds.followupMs === 'number' && Number.isFinite(thresholds.followupMs) && thresholds.followupMs > 0
  const startupWaitMs = positiveMs(thresholds.startupWaitMs, hasExplicitModelWait ? thresholds.modelWaitMs : STALL_STARTUP_WAIT_MS)
  const startupFollowupMs = positiveMs(thresholds.startupFollowupMs, hasExplicitFollowup ? thresholds.followupMs : STALL_STARTUP_FOLLOWUP_MS)
  const startupHeavyWaitMs = positiveMs(thresholds.startupHeavyWaitMs, hasExplicitModelWait ? thresholds.modelWaitMs : STALL_STARTUP_HEAVY_WAIT_MS)
  const startupHeavyFollowupMs = positiveMs(thresholds.startupHeavyFollowupMs, hasExplicitFollowup ? thresholds.followupMs : STALL_STARTUP_HEAVY_FOLLOWUP_MS)
  const modelWaitMs = positiveMs(thresholds.modelWaitMs, STALL_MODEL_WAIT_MS)
  const modelFollowupMs = positiveMs(thresholds.modelFollowupMs, hasExplicitFollowup ? thresholds.followupMs : STALL_MODEL_FOLLOWUP_MS)
  const modelHeavyWaitMs = positiveMs(thresholds.modelHeavyWaitMs, hasExplicitModelWait ? thresholds.modelWaitMs : STALL_MODEL_HEAVY_WAIT_MS)
  const modelHeavyFollowupMs = positiveMs(thresholds.modelHeavyFollowupMs, hasExplicitFollowup ? thresholds.followupMs : STALL_MODEL_HEAVY_FOLLOWUP_MS)
  const toolQuietMs = positiveMs(thresholds.toolQuietMs, STALL_TOOL_QUIET_MS)
  const toolFollowupMs = positiveMs(thresholds.toolFollowupMs, hasExplicitFollowup ? thresholds.followupMs : STALL_TOOL_FOLLOWUP_MS)
  const longToolQuietMs = positiveMs(thresholds.longToolQuietMs, hasExplicitToolQuiet ? thresholds.toolQuietMs : STALL_LONG_TOOL_QUIET_MS)
  const longToolFollowupMs = positiveMs(thresholds.longToolFollowupMs, hasExplicitFollowup ? thresholds.followupMs : STALL_LONG_TOOL_FOLLOWUP_MS)
  const fallbackFollowupMs = positiveMs(thresholds.followupMs, STALL_FOLLOWUP_MS)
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
    st.hasProgress = false
    st.hadStallInTurn = false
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
      hasProgress: false,
      hadStallInTurn: false,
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
    st.hasProgress = false
    st.hadStallInTurn = false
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
    st.hasProgress = true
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
    st.hasProgress = true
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
    st.hasProgress = true
    const id = typeof callId === 'string' && callId.trim()
      ? callId.trim()
      : `tool_${ts}_${st.inFlightTools.size}`
    const toolName = typeof name === 'string' && name.trim() ? name.trim() : 'tool'
    st.inFlightTools.set(id, { name: toolName, startedAt: ts })
    st.phase = 'tool_wait'
    if (st.exemptReason === 'exempt_tool' && !isExemptWaitTool(toolName)) {
      st.wasExempt = false
      st.exemptReason = null
    }
    syncPhaseStartedFromTools(st, ts)
  }

  const onToolProgress = (sid, { callId } = {}, ts = now()) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st || st.phase === 'idle') return
    st.hasProgress = true
    const id = typeof callId === 'string' && callId.trim() ? callId.trim() : ''
    if (st.phase === 'tool_wait') {
      if (id && st.inFlightTools.has(id)) {
        st.inFlightTools.get(id).startedAt = ts
      } else {
        for (const tool of st.inFlightTools.values()) tool.startedAt = ts
      }
      syncPhaseStartedFromTools(st, ts)
      clearStall(st, sid)
    } else if (st.phase === 'model_wait') {
      st.phaseStartedAt = ts
      clearStall(st, sid)
    }
  }

  const onActivity = (sid, ts = now()) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st || st.phase === 'idle') return
    st.hasProgress = true
    st.phaseStartedAt = Math.max(st.phaseStartedAt, ts)
    if (st.phase === 'tool_wait') {
      for (const tool of st.inFlightTools.values()) {
        tool.startedAt = Math.max(tool.startedAt, ts)
      }
    }
    clearStall(st, sid)
  }

  const onToolResult = (sid, { callId } = {}, ts = now()) => {
    if (closed || !sid) return
    const st = sessions.get(sid)
    if (!st || st.phase === 'idle') return
    st.hasProgress = true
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
      if (st.exemptReason === 'exempt_tool' && ![...st.inFlightTools.values()].every(t => isExemptWaitTool(t.name))) {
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
    if (!sid) return { hadStall: false }
    const st = sessions.get(sid)
    const hadStall = Boolean(st?.hadStallInTurn)
    resetToIdle(sid)
    return { hadStall }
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

      const hasAtt = Boolean(lifecycle?.bus?.hasAttention?.(sid)) || Boolean(hasExternalAttention?.(sid))
      const waitingSub = Boolean(lifecycle?.bus?.isWaitingSubagents?.(sid))
      const allToolsExempt = st.phase === 'tool_wait'
        && st.inFlightTools.size > 0
        && [...st.inFlightTools.values()].every(t => isExemptWaitTool(t.name))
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

      const extActAt = typeof getExternalActivityAt === 'function' ? getExternalActivityAt(sid) : null
      if (typeof extActAt === 'number' && Number.isFinite(extActAt) && extActAt > st.phaseStartedAt && extActAt <= curNow) {
        st.hasProgress = true
        st.phaseStartedAt = extActAt
        if (st.phase === 'tool_wait') {
          for (const tool of st.inFlightTools.values()) {
            if (tool.startedAt < extActAt) tool.startedAt = extActAt
          }
        }
      }

      const silentMs = Math.max(0, curNow - st.phaseStartedAt)
      const longestTool = st.phase === 'tool_wait'
        ? (earliestTool(st.inFlightTools, true) ?? earliestTool(st.inFlightTools, false))
        : null
      const heavyProfile = isHeavyWorkerProfile(meta)
      const longTool = Boolean(longestTool && isLongRunningTool(longestTool.name, meta))
      let profile = heavyProfile ? 'heavy' : 'standard'
      let toolClass = null
      let warnThresholdMs
      let effectiveFollowupMs
      if (st.phase === 'tool_wait') {
        toolClass = longTool ? 'long_running' : 'standard'
        warnThresholdMs = longTool ? longToolQuietMs : toolQuietMs
        effectiveFollowupMs = longTool ? longToolFollowupMs : toolFollowupMs
      } else if (!st.hasProgress) {
        profile = heavyProfile ? 'startup_heavy' : 'startup'
        warnThresholdMs = heavyProfile ? startupHeavyWaitMs : startupWaitMs
        effectiveFollowupMs = heavyProfile ? startupHeavyFollowupMs : startupFollowupMs
      } else {
        warnThresholdMs = heavyProfile ? modelHeavyWaitMs : modelWaitMs
        effectiveFollowupMs = heavyProfile ? modelHeavyFollowupMs : modelFollowupMs
      }
      effectiveFollowupMs = Math.max(warnThresholdMs, effectiveFollowupMs || fallbackFollowupMs)

      let nextTier = 'none'
      if (silentMs >= effectiveFollowupMs) nextTier = 'waiting_followup'
      else if (st.phase === 'tool_wait' && silentMs >= warnThresholdMs) nextTier = 'tool_quiet'
      else if (st.phase === 'model_wait' && silentMs >= warnThresholdMs) nextTier = 'waiting'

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
        profile,
        ...(toolClass ? { toolClass } : {}),
        thresholdMs: nextTier === 'waiting_followup' ? effectiveFollowupMs : warnThresholdMs,
        followupThresholdMs: effectiveFollowupMs,
        silentMs,
        toolName: longestTool ? longestTool.name : null,
        inFlightToolCount: st.inFlightTools.size,
        turnEpoch: st.turnEpoch,
        detectedAt,
      }
      if (nextTier !== prevTier) {
        st.stallTier = nextTier
        st.detectedAt = detectedAt
        st.hadStallInTurn = true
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
    onToolProgress,
    onToolResult,
    onActivity,
    onAgentPaused,
    onAgentResumed,
    onTurnEnd,
    onSessionGone,
  }
}
