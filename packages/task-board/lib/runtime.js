const MAX_RUNTIME_ENTRIES = 300
const HYDRATE_CONCURRENCY = 6
export const ABNORMAL_ATTENTION_REASONS = new Set(['error', 'interrupted'])
const DISMISSIBLE_ATTENTION_REASONS = new Set(['max_tokens', 'blocked'])

export function classifyAbnormalTurnEnd(reason) {
  if (!reason || typeof reason !== 'object') return null
  const kind = reason.kind
  if (kind === 'error') {
    const rawMsg = reason.error?.message ?? reason.message
    const detail = typeof rawMsg === 'string' && rawMsg.trim() ? rawMsg.trim().slice(0, 140) : undefined
    return { reason: 'error', ...(detail ? { detail } : {}) }
  }
  if (kind === 'interrupted') {
    return { reason: 'interrupted' }
  }
  if (kind === 'aborted') {
    const cause = reason.reason
    if (cause && typeof cause === 'object') {
      if (cause.kind === 'disposed') return { reason: 'interrupted' }
      if (cause.kind === 'hook' && cause.reason === 'deepseek-account/signed-out') {
        return { reason: 'interrupted', detail: 'Signed out of DeepSeek' }
      }
    }
  }
  return null
}

function classifyColdSessionEvents(events) {
  if (!Array.isArray(events) || events.length === 0) return null
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const ev = events[i]
    if (!ev || typeof ev !== 'object') continue
    if (ev.type === 'turn/end') {
      return classifyAbnormalTurnEnd(ev.data?.reason)
    }
    if (ev.type === 'turn/start') {
      return { reason: 'interrupted' }
    }
  }
  return null
}

export function hasPendingInbox(agent) {
  const inbox = agent?.inbox
  if (!inbox) return false
  if (inbox.hasPending === true) return true
  return (inbox.nextTurn?.length ?? 0) > 0 || (inbox.nextStep?.length ?? 0) > 0
}

function hasActiveSubagents(ctx, agent) {
  if (!agent || agent.session?.header?.origin === 'subagent') return false
  const subagents = ctx.get?.('subagents')
  if (typeof subagents?.capacityOf !== 'function') return false
  try {
    return (subagents.capacityOf(agent)?.running ?? 0) > 0
  } catch {
    return false
  }
}

export function createRuntimeTracker(ctx, options = {}) {
  const entries = new Map()
  const attention = new Map()
  const erroredTurns = new Map()
  const turnEpochs = new Map()
  const waitingSubagents = new Map()
  const pendingReady = new Map()
  const frictionBySession = new Map()
  const hydrated = new Set()
  const hydrating = new Map()
  let attentionSeq = 0
  let disposed = false
  const beforeTurnReady = typeof options.beforeTurnReady === 'function' ? options.beforeTurnReady : null
  const onTurnStart = typeof options.onTurnStart === 'function' ? options.onTurnStart : null
  const onTurnReady = typeof options.onTurnReady === 'function' ? options.onTurnReady : null
  const onTurnAttention = typeof options.onTurnAttention === 'function' ? options.onTurnAttention : null
  const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : null
  const onChange = typeof options.onChange === 'function' ? options.onChange : null

  const getFriction = sid => {
    let cur = frictionBySession.get(sid)
    if (!cur) {
      cur = { turns: 0, errors: 0, interrupted: 0, staleBlocks: 0, lastErrorDetail: null }
      frictionBySession.set(sid, cur)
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
    trimMap(erroredTurns)
    trimMap(turnEpochs)
    trimMap(waitingSubagents)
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

  const nextEpoch = sid => {
    const next = (turnEpochs.get(sid) ?? 0) + 1
    turnEpochs.delete(sid)
    turnEpochs.set(sid, next)
    trimMap(turnEpochs)
    return next
  }

  const setEntry = (sid, next) => {
    if (!sid || disposed) return
    const prev = entries.get(sid) ?? null
    const updated = { ...next, updatedAt: Date.now() }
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

  const isRunning = (sid, live) => {
    if (live?.status === 'running' || hasPendingInbox(live) || waitingSubagents.has(sid)) return true
    const subagents = ctx.get?.('subagents')
    if (typeof subagents?.waitForTreeWork !== 'function' && hasActiveSubagents(ctx, live)) return true
    return false
  }

  const completeTurnReady = (sid, live = ctx.get?.('agents')?.get?.(sid), epoch = turnEpochs.get(sid), skipBeforeTurnReady = false) => {
    if (disposed || turnEpochs.get(sid) !== epoch) return
    if (attention.has(sid)) {
      pendingReady.delete(sid)
      pendingReady.set(sid, { agent: live, epoch, skipBeforeTurnReady })
      trimMap(pendingReady)
      return
    }
    const markReady = () => {
      if (disposed || turnEpochs.get(sid) !== epoch) return
      if (attention.has(sid)) {
        pendingReady.delete(sid)
        pendingReady.set(sid, { agent: live, epoch, skipBeforeTurnReady: true })
        trimMap(pendingReady)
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

  const deferForSubagents = (sid, agent, epoch) => {
    const subagents = ctx.get?.('subagents')
    if (typeof subagents?.waitForTreeWork !== 'function') {
      setEntry(sid, { state: 'running' })
      return
    }
    waitingSubagents.delete(sid)
    waitingSubagents.set(sid, epoch)
    trimMap(waitingSubagents)
    setEntry(sid, { state: 'running' })
    let waitPromise
    try {
      const waits = [Promise.resolve(subagents.waitForTreeWork(agent))]
      if (typeof agent.whenIdle === 'function') waits.push(Promise.resolve(agent.whenIdle()))
      waitPromise = Promise.all(waits)
    } catch {
      if (waitingSubagents.get(sid) === epoch) waitingSubagents.delete(sid)
      return
    }
    void waitPromise.then(() => {
      if (disposed) return
      if (waitingSubagents.get(sid) === epoch) waitingSubagents.delete(sid)
      if (turnEpochs.get(sid) !== epoch) return
      const live = ctx.get?.('agents')?.get?.(sid)
      if (live !== agent) {
        if (entries.get(sid)?.state === 'running') setEntry(sid, { state: 'idle' })
        else if (onChange) onChange(sid)
        return
      }
      if (live.status === 'running' || hasPendingInbox(live)) {
        if (onChange) onChange(sid)
        return
      }
      completeTurnReady(sid, live, epoch)
    }, () => {
      if (disposed) return
      if (waitingSubagents.get(sid) === epoch) {
        waitingSubagents.delete(sid)
        if (onChange) onChange(sid)
      }
    })
  }

  const addAttention = (sid, key, reason, detail) => {
    if (!sid || disposed) return
    let map = attention.get(sid)
    if (!map) {
      map = new Map()
      attention.set(sid, map)
    }
    map.set(key, { reason, detail, updatedAt: Date.now() })
    if (onChange) onChange(sid)
  }

  const clearAttention = (sid, key) => {
    if (disposed) return
    const map = attention.get(sid)
    if (!map || !map.delete(key)) return
    if (map.size > 0) {
      if (onChange) onChange(sid)
      return
    }
    attention.delete(sid)
    const pending = pendingReady.get(sid)
    if (pending) {
      pendingReady.delete(sid)
      if (turnEpochs.get(sid) === pending.epoch) {
        const live = ctx.get?.('agents')?.get?.(sid)
        if (!live || live === pending.agent) {
          if (live && (live.status === 'running' || hasPendingInbox(live))) {
            setEntry(sid, { state: 'running' })
            return
          }
          if (live && hasActiveSubagents(ctx, live)) {
            deferForSubagents(sid, live, pending.epoch)
            return
          }
          completeTurnReady(sid, live, pending.epoch, pending.skipBeforeTurnReady)
          return
        }
      }
    }
    const agents = ctx.get?.('agents')
    const running = isRunning(sid, agents?.get?.(sid))
    const cur = entries.get(sid)
    if (cur && cur.state !== 'running' && cur.state !== 'idle') {
      if (onChange) onChange(sid)
      return
    }
    setEntry(sid, { state: running ? 'running' : 'idle' })
  }

  const trackAttentionRequest = (sid, key, reason, detail, request, next) => {
    const signal = request?.signal
    const done = () => {
      signal?.removeEventListener?.('abort', done)
      if (sid) clearAttention(sid, key)
    }
    if (sid) addAttention(sid, key, reason, detail)
    let outcome
    try {
      outcome = next()
    } catch (err) {
      done()
      throw err
    }
    if (signal?.aborted) {
      done()
      return outcome
    }
    signal?.addEventListener?.('abort', done, { once: true })
    void Promise.resolve(outcome).then(done, done)
    return outcome
  }

  ctx.on('approval/request', (request, next) => {
    const sid = request?.agent?.session?.id ?? request?.agent?.id ?? ''
    const key = `approval:${request?.callId ?? ++attentionSeq}`
    const detail = request?.toolName ? `Approval: ${request.toolName}` : 'Approval required'
    return trackAttentionRequest(sid, key, 'approval', detail, request, next)
  }, { prepend: true })

  ctx.on('user-questions/request', (request, next) => {
    const sid = request?.agent?.session?.id ?? request?.agent?.id ?? ''
    const key = `question:${request?.wait?.callId ?? ++attentionSeq}`
    return trackAttentionRequest(sid, key, 'question', 'Waiting for answer', request, next)
  }, { prepend: true })

  ctx.on('agent/error', payload => {
    const sid = payload?.agent?.session?.id ?? payload?.agent?.id ?? ''
    if (!sid || disposed) return
    markHydrated(sid)
    nextEpoch(sid)
    waitingSubagents.delete(sid)
    pendingReady.delete(sid)
    erroredTurns.set(sid, typeof payload?.turn === 'number' ? payload.turn : null)
    const message = payload?.error?.message ?? payload?.message ?? 'Agent error'
    setEntry(sid, { state: 'needs_attention', reason: 'error', detail: String(message).slice(0, 140) })
    if (onTurnAttention) void onTurnAttention(sid, 'error')
  })

  ctx.on('agent/disposed', ({ agent }) => {
    const sid = agent?.session?.id ?? agent?.id ?? ''
    if (!sid || disposed) return
    nextEpoch(sid)
    erroredTurns.delete(sid)
    const clearedAttention = attention.delete(sid)
    const clearedSubagents = waitingSubagents.delete(sid)
    const clearedPending = pendingReady.delete(sid)
    if (entries.get(sid)?.state === 'running') {
      setEntry(sid, { state: 'idle' })
    } else if ((clearedAttention || clearedSubagents || clearedPending) && onChange) {
      onChange(sid)
    }
  })

  ctx.on('session/event', (session, event) => {
    const sid = session?.id ?? ''
    if (!sid || disposed || session?.header?.origin === 'subagent') return
    if (event?.type === 'turn/start') {
      markHydrated(sid)
      nextEpoch(sid)
      erroredTurns.delete(sid)
      waitingSubagents.delete(sid)
      pendingReady.delete(sid)
      setEntry(sid, { state: 'running' })
      if (onTurnStart) void onTurnStart(sid)
      return
    }
    if (event?.type !== 'turn/end') return
    markHydrated(sid)
    const epoch = nextEpoch(sid)
    waitingSubagents.delete(sid)
    pendingReady.delete(sid)
    const abnormal = classifyAbnormalTurnEnd(event?.data?.reason)
    if (abnormal) {
      erroredTurns.delete(sid)
      const prev = entries.get(sid)
      const detail = abnormal.detail || (abnormal.reason === 'error' && prev?.reason === 'error' ? prev.detail : undefined)
      setEntry(sid, { state: 'needs_attention', reason: abnormal.reason, ...(detail ? { detail } : {}) })
      if (onTurnAttention) void onTurnAttention(sid, abnormal.reason)
      return
    }
    const reasonKind = event?.data?.reason?.kind
    if (reasonKind === 'blocked') {
      erroredTurns.delete(sid)
      setEntry(sid, { state: 'needs_attention', reason: 'blocked' })
      if (onTurnAttention) void onTurnAttention(sid, 'blocked')
      return
    }
    if (reasonKind === 'max-tokens') {
      erroredTurns.delete(sid)
      setEntry(sid, { state: 'needs_attention', reason: 'max_tokens' })
      if (onTurnAttention) void onTurnAttention(sid, 'max_tokens')
      return
    }
    if (reasonKind === 'aborted' || reasonKind === 'forked') {
      erroredTurns.delete(sid)
      setEntry(sid, { state: 'idle' })
      return
    }
    const turn = event?.turn ?? event?.data?.turn
    if (erroredTurns.has(sid)) {
      const erroredTurn = erroredTurns.get(sid)
      if (erroredTurn === null || turn === undefined || erroredTurn === turn) {
        erroredTurns.delete(sid)
        if (onChange) onChange(sid)
        return
      }
    }
    const live = ctx.get?.('agents')?.get?.(sid)
    if (hasPendingInbox(live)) {
      setEntry(sid, { state: 'running' })
      return
    }
    if (hasActiveSubagents(ctx, live)) {
      deferForSubagents(sid, live, epoch)
      return
    }
    completeTurnReady(sid, live, epoch)
  })

  return {
    frictionOf(sid) {
      return sid ? frictionSnapshot(sid) : { turns: 0, errors: 0, interrupted: 0, staleBlocks: 0, lastErrorDetail: null }
    },
    recordStaleBlock(sid) {
      if (!sid || disposed) return
      getFriction(sid).staleBlocks += 1
    },
    acknowledge(sid) {
      if (!sid) return
      if (attention.has(sid)) return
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
        const att = attention.get(sid)
        if (att && att.size > 0) {
          const last = [...att.values()][att.size - 1]
          out[sid] = { state: 'needs_attention', reason: last.reason, detail: last.detail }
          continue
        }
        const live = agents?.get?.(sid)
        if (isRunning(sid, live)) {
          out[sid] = { state: 'running' }
          continue
        }
        const cached = entries.get(sid)
        if (cached) {
          out[sid] = {
            state: cached.state === 'running' ? 'idle' : cached.state,
            ...(cached.reason ? { reason: cached.reason } : {}),
            ...(cached.detail ? { detail: cached.detail } : {}),
          }
        } else {
          out[sid] = { state: 'idle' }
        }
      }
      return out
    },
    snapshotAll(extraSessionIds = []) {
      const agents = ctx.get?.('agents')
      const allIds = new Set([...entries.keys(), ...attention.keys(), ...extraSessionIds])
      const out = {}
      const now = Date.now()
      for (const sid of allIds) {
        if (!sid) continue
        const cached = entries.get(sid)
        const updatedAt = Number.isFinite(cached?.updatedAt) ? cached.updatedAt : now
        const att = attention.get(sid)
        if (att && att.size > 0) {
          const last = [...att.values()][att.size - 1]
          const attUpdatedAt = Number.isFinite(last.updatedAt) ? last.updatedAt : updatedAt
          out[sid] = {
            state: 'needs_attention',
            reason: last.reason,
            ...(last.detail ? { detail: last.detail } : {}),
            updatedAt: attUpdatedAt,
          }
          continue
        }
        const live = agents?.get?.(sid)
        if (isRunning(sid, live)) {
          out[sid] = { state: 'running', updatedAt }
          continue
        }
        if (cached) {
          out[sid] = {
            state: cached.state === 'running' ? 'idle' : cached.state,
            ...(cached.reason ? { reason: cached.reason } : {}),
            ...(cached.detail ? { detail: cached.detail } : {}),
            updatedAt,
          }
        } else {
          out[sid] = { state: 'idle', updatedAt }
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
        if (!sid || seen.has(sid) || hydrated.has(sid) || entries.has(sid) || attention.has(sid)) continue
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
            if (hydrated.has(sid) || entries.has(sid) || attention.has(sid)) return false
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
      entries.clear()
      attention.clear()
      erroredTurns.clear()
      turnEpochs.clear()
      waitingSubagents.clear()
      pendingReady.clear()
      hydrated.clear()
      hydrating.clear()
    },
  }
}
