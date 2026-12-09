const MAX_RUNTIME_ENTRIES = 300
const DISMISSIBLE_ATTENTION_REASONS = new Set(['error', 'max_tokens', 'blocked'])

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
  let disposed = false
  const beforeTurnReady = typeof options.beforeTurnReady === 'function' ? options.beforeTurnReady : null
  const onTurnStart = typeof options.onTurnStart === 'function' ? options.onTurnStart : null
  const onTurnReady = typeof options.onTurnReady === 'function' ? options.onTurnReady : null
  const onTurnAttention = typeof options.onTurnAttention === 'function' ? options.onTurnAttention : null
  const onChange = typeof options.onChange === 'function' ? options.onChange : null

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
  }

  const nextEpoch = sid => {
    const next = (turnEpochs.get(sid) ?? 0) + 1
    turnEpochs.delete(sid)
    turnEpochs.set(sid, next)
    trimMap(turnEpochs)
    return next
  }

  const setEntry = (sid, next) => {
    if (!sid) return
    entries.delete(sid)
    entries.set(sid, { ...next, updatedAt: Date.now() })
    trim()
    if (onChange) onChange(sid)
  }

  const isRunning = (sid, live) => {
    if (live?.status === 'running' || hasPendingInbox(live) || waitingSubagents.has(sid)) return true
    const subagents = ctx.get?.('subagents')
    if (typeof subagents?.waitForTreeWork !== 'function' && hasActiveSubagents(ctx, live)) return true
    return false
  }

  const completeTurnReady = (sid, live = ctx.get?.('agents')?.get?.(sid), epoch = turnEpochs.get(sid)) => {
    const markReady = () => {
      if (disposed || turnEpochs.get(sid) !== epoch || attention.has(sid)) return
      setEntry(sid, { state: 'ready' })
      if (onTurnReady) void onTurnReady(sid)
    }
    if (beforeTurnReady && beforeTurnReady(sid, live, markReady) === true) {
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
      if (attention.has(sid)) return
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
    if (!sid) return
    let map = attention.get(sid)
    if (!map) {
      map = new Map()
      attention.set(sid, map)
    }
    map.set(key, { reason, detail })
    setEntry(sid, { state: 'needs_attention', reason, detail })
  }

  const clearAttention = (sid, key) => {
    const map = attention.get(sid)
    if (!map) return
    map.delete(key)
    if (map.size > 0) {
      const last = [...map.values()][map.size - 1]
      setEntry(sid, { state: 'needs_attention', reason: last.reason, detail: last.detail })
      return
    }
    attention.delete(sid)
    const agents = ctx.get?.('agents')
    const running = isRunning(sid, agents?.get?.(sid))
    setEntry(sid, { state: running ? 'running' : 'idle' })
  }

  ctx.on('approval/request', (request, next) => {
    const sid = request?.agent?.session?.id ?? request?.agent?.id ?? ''
    const key = `approval:${request?.callId ?? Date.now()}`
    const detail = request?.toolName ? `Approval: ${request.toolName}` : 'Approval required'
    if (sid) addAttention(sid, key, 'approval', detail)
    const outcome = next()
    const done = () => { if (sid) clearAttention(sid, key) }
    request?.signal?.addEventListener?.('abort', done, { once: true })
    void Promise.resolve(outcome).then(done, done)
    return outcome
  }, { prepend: true })

  ctx.on('user-questions/request', (request, next) => {
    const sid = request?.agent?.session?.id ?? request?.agent?.id ?? ''
    const key = `question:${request?.wait?.callId ?? Date.now()}`
    if (sid) addAttention(sid, key, 'question', 'Waiting for answer')
    const outcome = next()
    const done = () => { if (sid) clearAttention(sid, key) }
    request?.signal?.addEventListener?.('abort', done, { once: true })
    void Promise.resolve(outcome).then(done, done)
    return outcome
  }, { prepend: true })

  ctx.on('agent/error', payload => {
    const sid = payload?.agent?.session?.id ?? payload?.agent?.id ?? ''
    if (!sid) return
    nextEpoch(sid)
    waitingSubagents.delete(sid)
    if (typeof payload?.turn === 'number') erroredTurns.set(sid, payload.turn)
    const message = payload?.error?.message ?? payload?.message ?? 'Agent error'
    setEntry(sid, { state: 'needs_attention', reason: 'error', detail: String(message).slice(0, 140) })
    if (onTurnAttention) void onTurnAttention(sid, 'error')
  })

  ctx.on('agent/disposed', ({ agent }) => {
    const sid = agent?.session?.id ?? agent?.id ?? ''
    if (!sid) return
    nextEpoch(sid)
    if (waitingSubagents.delete(sid)) {
      if (entries.get(sid)?.state === 'running') setEntry(sid, { state: 'idle' })
      else if (onChange) onChange(sid)
    }
  })

  ctx.on('session/event', (session, event) => {
    const sid = session?.id ?? ''
    if (!sid || session?.header?.origin === 'subagent') return
    if (event?.type === 'turn/start') {
      nextEpoch(sid)
      waitingSubagents.delete(sid)
      if (!attention.has(sid)) setEntry(sid, { state: 'running' })
      if (onTurnStart) void onTurnStart(sid)
      return
    }
    if (event?.type !== 'turn/end') return
    if (attention.has(sid)) return
    const epoch = nextEpoch(sid)
    waitingSubagents.delete(sid)
    const reasonKind = event?.data?.reason?.kind
    if (reasonKind === 'error') {
      const prev = entries.get(sid)
      const detail = event?.data?.reason?.message || (prev?.reason === 'error' ? prev.detail : undefined)
      setEntry(sid, { state: 'needs_attention', reason: 'error', ...(detail ? { detail: String(detail).slice(0, 140) } : {}) })
      if (onTurnAttention) void onTurnAttention(sid, 'error')
      return
    }
    if (reasonKind === 'blocked') {
      setEntry(sid, { state: 'needs_attention', reason: 'blocked' })
      if (onTurnAttention) void onTurnAttention(sid, 'blocked')
      return
    }
    if (reasonKind === 'max-tokens') {
      setEntry(sid, { state: 'needs_attention', reason: 'max_tokens' })
      if (onTurnAttention) void onTurnAttention(sid, 'max_tokens')
      return
    }
    if (reasonKind === 'aborted' || reasonKind === 'interrupted' || reasonKind === 'forked') {
      setEntry(sid, { state: 'idle' })
      return
    }
    const turn = event?.turn ?? event?.data?.turn
    if (turn !== undefined && erroredTurns.get(sid) === turn) {
      erroredTurns.delete(sid)
      return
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
          out[sid] = {
            state: 'needs_attention',
            reason: last.reason,
            ...(last.detail ? { detail: last.detail } : {}),
            updatedAt,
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
    dispose() {
      disposed = true
      entries.clear()
      attention.clear()
      erroredTurns.clear()
      turnEpochs.clear()
      waitingSubagents.clear()
    },
  }
}
