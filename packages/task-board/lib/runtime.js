import {
  ABNORMAL_ATTENTION_REASONS,
  attachSessionLifecycleBus,
  classifyAbnormalTurnEnd,
  classifyColdSessionEvents,
  hasActiveSubagents,
  hasPendingInbox,
  setBoundedMap,
} from './session-lifecycle.js'

export { ABNORMAL_ATTENTION_REASONS, classifyAbnormalTurnEnd, hasPendingInbox }

const MAX_RUNTIME_ENTRIES = 300
const HYDRATE_CONCURRENCY = 6
const DISMISSIBLE_ATTENTION_REASONS = new Set(['max_tokens', 'blocked'])

export function createRuntimeTracker(ctx, options = {}) {
  const entries = new Map()
  const pendingReady = new Map()
  const frictionBySession = new Map()
  const hydrated = new Set()
  const hydrating = new Map()
  let disposed = false
  const lifecycle = attachSessionLifecycleBus(ctx)
  const bus = lifecycle.bus
  const beforeTurnReady = typeof options.beforeTurnReady === 'function' ? options.beforeTurnReady : null
  const onTurnStart = typeof options.onTurnStart === 'function' ? options.onTurnStart : null
  const onTurnReady = typeof options.onTurnReady === 'function' ? options.onTurnReady : null
  const onTurnAttention = typeof options.onTurnAttention === 'function' ? options.onTurnAttention : null
  const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : null
  const onChange = typeof options.onChange === 'function' ? options.onChange : null

  const runningSince = new Map()

  const resolveRunningSince = (sid, fallbackTs) => {
    const existing = runningSince.get(sid)
    if (Number.isFinite(existing)) return existing
    const ts = Number.isFinite(fallbackTs) ? fallbackTs : Date.now()
    setBoundedMap(runningSince, sid, ts, MAX_RUNTIME_ENTRIES)
    return ts
  }

  const getFriction = sid => {
    let cur = frictionBySession.get(sid)
    if (!cur) {
      cur = { turns: 0, errors: 0, interrupted: 0, staleBlocks: 0, lastErrorDetail: null }
      setBoundedMap(frictionBySession, sid, cur, MAX_RUNTIME_ENTRIES)
    } else {
      setBoundedMap(frictionBySession, sid, cur, MAX_RUNTIME_ENTRIES)
    }
    return cur
  }

  const frictionSnapshot = sid => {
    const cur = frictionBySession.get(sid)
    if (!cur) return { turns: 0, errors: 0, interrupted: 0, staleBlocks: 0, lastErrorDetail: null }
    return { ...cur }
  }

  const trimMap = map => {
    while (map.size > MAX_RUNTIME_ENTRIES) {
      const oldest = map.keys().next().value
      if (oldest === undefined) break
      map.delete(oldest)
    }
  }

  const trim = () => {
    trimMap(entries)
    trimMap(runningSince)
    trimMap(pendingReady)
    trimMap(frictionBySession)
    trimMap(hydrated)
  }

  const markHydrated = sid => {
    if (!sid) return
    hydrated.delete(sid)
    hydrated.add(sid)
    trimMap(hydrated)
  }

  const setEntry = (sid, next) => {
    if (!sid || disposed) return
    const prev = entries.get(sid) ?? null
    const now = Date.now()
    let startedAt
    if (next.state === 'running') {
      startedAt = prev?.state === 'running' && Number.isFinite(prev.startedAt)
        ? prev.startedAt
        : resolveRunningSince(sid, now)
    } else {
      runningSince.delete(sid)
    }
    const updated = { ...next, ...(startedAt !== undefined ? { startedAt } : {}), updatedAt: now }
    entries.delete(sid)
    entries.set(sid, updated)
    if (next.state === 'running' && prev?.state !== 'running') {
      getFriction(sid).turns += 1
    } else if (next.state === 'needs_attention' && next.reason === 'error' && (prev?.state !== 'needs_attention' || prev?.reason !== 'error')) {
      const f = getFriction(sid)
      f.errors += 1
      if (next.detail) f.lastErrorDetail = next.detail
    } else if (next.state === 'needs_attention' && next.reason === 'interrupted' && (prev?.state !== 'needs_attention' || prev?.reason !== 'interrupted')) {
      getFriction(sid).interrupted += 1
    }
    trim()
    if (onStateChange && (prev?.state !== updated.state || prev?.reason !== updated.reason || prev?.detail !== updated.detail)) {
      onStateChange(sid, prev, updated, frictionSnapshot(sid))
    }
    if (onChange) onChange(sid)
  }

  const isRunning = (sid, live) => bus.isRunning(sid, live, ctx)

  const completeTurnReady = (sid, live = ctx.get?.('agents')?.get?.(sid), epoch = bus.getEpoch(sid), skipBeforeTurnReady = false) => {
    if (disposed || bus.getEpoch(sid) !== epoch) return
    if (bus.hasAttention(sid)) {
      setBoundedMap(pendingReady, sid, { agent: live, epoch, skipBeforeTurnReady }, MAX_RUNTIME_ENTRIES)
      return
    }
    const markReady = () => {
      if (disposed || bus.getEpoch(sid) !== epoch) return
      if (bus.hasAttention(sid)) {
        setBoundedMap(pendingReady, sid, { agent: live, epoch, skipBeforeTurnReady: true }, MAX_RUNTIME_ENTRIES)
        return
      }
      setEntry(sid, { state: 'ready' })
      if (onTurnReady) void onTurnReady(sid)
    }
    if (!skipBeforeTurnReady && beforeTurnReady && beforeTurnReady(sid, live, markReady) === true) {
      setEntry(sid, { state: 'running' })
      return
    }
    markReady()
  }

  lifecycle.on('attention/open', ({ sessionId }) => {
    if (disposed || !sessionId) return
    if (onChange) onChange(sessionId)
  })

  lifecycle.on('attention/close', ({ sessionId, remaining }) => {
    if (disposed || !sessionId) return
    if (remaining > 0) {
      if (onChange) onChange(sessionId)
      return
    }
    const pending = pendingReady.get(sessionId)
    if (pending) {
      pendingReady.delete(sessionId)
      if (bus.getEpoch(sessionId) === pending.epoch) {
        const live = ctx.get?.('agents')?.get?.(sessionId)
        if (!live || live === pending.agent) {
          if (live && (live.status === 'running' || hasPendingInbox(live) || bus.isWaitingSubagents(sessionId))) {
            setEntry(sessionId, { state: 'running' })
            return
          }
          if (live && hasActiveSubagents(ctx, live)) {
            bus.deferForSubagents(sessionId, live, live.session ?? null, null, pending.epoch, ctx)
            setEntry(sessionId, { state: 'running' })
            return
          }
          completeTurnReady(sessionId, live, pending.epoch, pending.skipBeforeTurnReady)
          return
        }
      }
    }
    const agents = ctx.get?.('agents')
    const running = isRunning(sessionId, agents?.get?.(sessionId))
    const cur = entries.get(sessionId)
    if (cur && cur.state !== 'running' && cur.state !== 'idle') {
      if (onChange) onChange(sessionId)
      return
    }
    setEntry(sessionId, { state: running ? 'running' : 'idle' })
  })

  lifecycle.on('turn/error', ({ sessionId, detail }) => {
    if (disposed || !sessionId) return
    markHydrated(sessionId)
    pendingReady.delete(sessionId)
    setEntry(sessionId, { state: 'needs_attention', reason: 'error', detail })
    if (onTurnAttention) void onTurnAttention(sessionId, 'error')
  })

  lifecycle.on('agent/disposed', ({ sessionId, clearedAttention, clearedSubagents }) => {
    if (disposed || !sessionId) return
    const clearedPending = pendingReady.delete(sessionId)
    if (entries.get(sessionId)?.state === 'running') {
      setEntry(sessionId, { state: 'idle' })
    } else if ((clearedAttention || clearedSubagents || clearedPending) && onChange) {
      onChange(sessionId)
    }
  })

  lifecycle.on('session/archived', ({ sessionIds }) => {
    if (disposed) return
    for (const sid of sessionIds) {
      const removed = entries.delete(sid)
        | pendingReady.delete(sid)
        | frictionBySession.delete(sid)
        | hydrated.delete(sid)
      if (removed && onChange) onChange(sid)
    }
  })

  lifecycle.on('turn/start', ({ sessionId }) => {
    if (disposed || !sessionId) return
    markHydrated(sessionId)
    pendingReady.delete(sessionId)
    setEntry(sessionId, { state: 'running' })
    if (onTurnStart) void onTurnStart(sessionId)
  })

  lifecycle.on('turn/end', ({ sessionId, outcome, reason, detail }) => {
    if (disposed || !sessionId) return
    markHydrated(sessionId)
    pendingReady.delete(sessionId)
    if (outcome === 'abnormal') {
      const prev = entries.get(sessionId)
      const resolvedDetail = detail || (reason === 'error' && prev?.reason === 'error' ? prev.detail : undefined)
      setEntry(sessionId, { state: 'needs_attention', reason, ...(resolvedDetail ? { detail: resolvedDetail } : {}) })
      if (onTurnAttention) void onTurnAttention(sessionId, reason)
      return
    }
    if (outcome === 'blocked' || outcome === 'max_tokens') {
      setEntry(sessionId, { state: 'needs_attention', reason: outcome })
      if (onTurnAttention) void onTurnAttention(sessionId, outcome)
      return
    }
    if (outcome === 'aborted' || outcome === 'forked') {
      setEntry(sessionId, { state: 'idle' })
      return
    }
    if (outcome === 'errored') {
      if (onChange) onChange(sessionId)
      return
    }
    if (outcome === 'pending_inbox' || outcome === 'waiting_subagents') {
      setEntry(sessionId, { state: 'running' })
    }
  })

  lifecycle.on('turn/ready', ({ sessionId, agent, epoch }) => {
    if (disposed || !sessionId) return
    completeTurnReady(sessionId, agent ?? ctx.get?.('agents')?.get?.(sessionId), epoch)
  })

  lifecycle.on('subagents/detached', ({ sessionId }) => {
    if (disposed || !sessionId) return
    if (entries.get(sessionId)?.state === 'running') setEntry(sessionId, { state: 'idle' })
    else if (onChange) onChange(sessionId)
  })

  lifecycle.on('subagents/resumed', ({ sessionId }) => {
    if (disposed || !sessionId) return
    if (onChange) onChange(sessionId)
  })

  return {
    frictionOf(sid) {
      return sid ? frictionSnapshot(sid) : { turns: 0, errors: 0, interrupted: 0, staleBlocks: 0, lastErrorDetail: null }
    },
    diagnosticsOf(sid) {
      return sid ? bus.getDiagnostics(sid) : { phase: 'startup', toolCallsCount: 0, assistantMessagesCount: 0, turnsCount: 0 }
    },
    recordStaleBlock(sid) {
      if (!sid || disposed) return
      getFriction(sid).staleBlocks += 1
    },
    acknowledge(sid) {
      if (!sid) return
      if (bus.hasAttention(sid)) return
      const cur = entries.get(sid)
      if (!cur) return
      if (cur.state === 'ready' || (cur.state === 'needs_attention' && DISMISSIBLE_ATTENTION_REASONS.has(cur.reason))) {
        setEntry(sid, { state: 'idle' })
      }
    },
    snapshotFor(sessionIds) {
      const agents = ctx.get?.('agents')
      const out = {}
      for (const sid of sessionIds) {
        if (!sid) continue
        const cached = entries.get(sid)
        const att = bus.getAttention(sid)
        if (att) {
          const attUpdatedAt = Number.isFinite(att.updatedAt) ? att.updatedAt : cached?.updatedAt
          out[sid] = {
            state: 'needs_attention',
            reason: att.reason,
            detail: att.detail,
            ...(Number.isFinite(attUpdatedAt) ? { updatedAt: attUpdatedAt } : {}),
          }
          continue
        }
        const live = agents?.get?.(sid)
        if (isRunning(sid, live)) {
          const startedAt = resolveRunningSince(sid, cached?.startedAt ?? cached?.updatedAt)
          const updatedAt = Number.isFinite(cached?.updatedAt) ? cached.updatedAt : startedAt
          out[sid] = { state: 'running', startedAt, updatedAt }
          continue
        }
        runningSince.delete(sid)
        if (cached) {
          out[sid] = {
            state: cached.state === 'running' ? 'idle' : cached.state,
            ...(cached.reason ? { reason: cached.reason } : {}),
            ...(cached.detail ? { detail: cached.detail } : {}),
            ...(Number.isFinite(cached.updatedAt) ? { updatedAt: cached.updatedAt } : {}),
          }
        } else {
          out[sid] = { state: 'idle' }
        }
      }
      return out
    },
    snapshotAll(extraSessionIds = []) {
      const agents = ctx.get?.('agents')
      const allIds = new Set([...entries.keys(), ...bus.getAttentionSessionIds(), ...extraSessionIds])
      const out = {}
      const now = Date.now()
      for (const sid of allIds) {
        if (!sid) continue
        const cached = entries.get(sid)
        const cachedUpdatedAt = Number.isFinite(cached?.updatedAt) ? cached.updatedAt : undefined
        const att = bus.getAttention(sid)
        if (att) {
          const attUpdatedAt = Number.isFinite(att.updatedAt) ? att.updatedAt : (cachedUpdatedAt ?? now)
          const diag = bus.getDiagnostics(sid)
          out[sid] = {
            state: 'needs_attention',
            reason: att.reason,
            ...(att.detail ? { detail: att.detail } : {}),
            diagnostics: { phase: diag.phase, toolCallsCount: diag.toolCallsCount },
            updatedAt: attUpdatedAt,
          }
          continue
        }
        const live = agents?.get?.(sid)
        if (isRunning(sid, live)) {
          const startedAt = resolveRunningSince(sid, cached?.startedAt ?? cachedUpdatedAt ?? now)
          out[sid] = { state: 'running', startedAt, updatedAt: cachedUpdatedAt ?? now }
          continue
        }
        runningSince.delete(sid)
        if (cached) {
          const stateVal = cached.state === 'running' ? 'idle' : cached.state
          const diag = stateVal === 'needs_attention' ? bus.getDiagnostics(sid) : null
          out[sid] = {
            state: stateVal,
            ...(cached.reason ? { reason: cached.reason } : {}),
            ...(cached.detail ? { detail: cached.detail } : {}),
            ...(diag ? { diagnostics: { phase: diag.phase, toolCallsCount: diag.toolCallsCount } } : {}),
            ...(cachedUpdatedAt !== undefined ? { updatedAt: cachedUpdatedAt } : {}),
          }
        } else {
          out[sid] = { state: 'idle' }
        }
      }
      return out
    },
    async hydrateSessions(sessionIds = []) {
      if (disposed) return false
      const sessionQuery = ctx.get?.('sessionQuery')
      if (typeof sessionQuery?.readSession !== 'function') return false
      const agents = ctx.get?.('agents')
      const targets = []
      const seen = new Set()
      for (const sid of sessionIds) {
        if (!sid || seen.has(sid) || hydrated.has(sid) || entries.has(sid) || bus.hasAttention(sid)) continue
        seen.add(sid)
        if (isRunning(sid, agents?.get?.(sid))) {
          markHydrated(sid)
          continue
        }
        targets.push(sid)
      }
      if (targets.length === 0) return false
      let changed = false
      const runOne = sid => {
        const existing = hydrating.get(sid)
        if (existing) return existing
        const task = (async () => {
          try {
            const result = await sessionQuery.readSession(sid)
            if (disposed) return false
            if (hydrated.has(sid) || entries.has(sid) || bus.hasAttention(sid)) return false
            const live = ctx.get?.('agents')?.get?.(sid)
            if (isRunning(sid, live)) {
              markHydrated(sid)
              return false
            }
            markHydrated(sid)
            if ((result?.header?.origin ?? result?.session?.origin) === 'subagent') return false
            const abnormal = classifyColdSessionEvents(result?.events)
            if (!abnormal) return false
            setEntry(sid, {
              state: 'needs_attention',
              reason: abnormal.reason,
              ...(abnormal.detail ? { detail: abnormal.detail } : {}),
            })
            if (onTurnAttention) await onTurnAttention(sid, abnormal.reason)
            return true
          } catch {
            if (!disposed) markHydrated(sid)
            return false
          } finally {
            hydrating.delete(sid)
          }
        })()
        hydrating.set(sid, task)
        return task
      }
      for (let i = 0; i < targets.length; i += HYDRATE_CONCURRENCY) {
        const batch = targets.slice(i, i + HYDRATE_CONCURRENCY)
        const results = await Promise.all(batch.map(runOne))
        if (results.some(Boolean)) changed = true
      }
      return changed
    },
    dispose() {
      disposed = true
      lifecycle.dispose()
      entries.clear()
      runningSince.clear()
      pendingReady.clear()
      frictionBySession.clear()
      hydrated.clear()
      hydrating.clear()
    },
  }
}
