const MAX_RUNTIME_ENTRIES = 300

function hasPendingInbox(agent) {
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

export function createRuntimeTracker(ctx) {
  const entries = new Map()
  const attention = new Map()
  const turnEpochs = new Map()
  const waitingSubagents = new Map()
  let disposed = false

  const trimMap = map => {
    while (map.size > MAX_RUNTIME_ENTRIES) {
      const oldest = map.keys().next().value
      if (oldest === undefined) break
      map.delete(oldest)
    }
  }

  const trim = () => {
    trimMap(entries)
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
  }

  const isRunning = (sid, live) => {
    if (live?.status === 'running' || hasPendingInbox(live) || waitingSubagents.has(sid)) return true
    const subagents = ctx.get?.('subagents')
    if (typeof subagents?.waitForTreeWork !== 'function' && hasActiveSubagents(ctx, live)) return true
    return false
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
        return
      }
      if (live.status === 'running' || hasPendingInbox(live)) return
      setEntry(sid, { state: 'idle' })
    }, () => {
      if (disposed) return
      if (waitingSubagents.get(sid) === epoch) waitingSubagents.delete(sid)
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

  ctx.effect?.(() => () => {
    disposed = true
    entries.clear()
    attention.clear()
    turnEpochs.clear()
    waitingSubagents.clear()
  }, 'memorial: runtime tracker')

  ctx.on?.('approval/request', (request, next) => {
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

  ctx.on?.('user-questions/request', (request, next) => {
    const sid = request?.agent?.session?.id ?? request?.agent?.id ?? ''
    const key = `question:${request?.wait?.callId ?? Date.now()}`
    if (sid) addAttention(sid, key, 'question', 'Waiting for answer')
    const outcome = next()
    const done = () => { if (sid) clearAttention(sid, key) }
    request?.signal?.addEventListener?.('abort', done, { once: true })
    void Promise.resolve(outcome).then(done, done)
    return outcome
  }, { prepend: true })

  ctx.on?.('agent/disposed', ({ agent }) => {
    const sid = agent?.session?.id ?? agent?.id ?? ''
    if (!sid) return
    nextEpoch(sid)
    if (waitingSubagents.delete(sid) && entries.get(sid)?.state === 'running') {
      setEntry(sid, { state: 'idle' })
    }
  })

  ctx.on?.('session/event', (session, event) => {
    const sid = session?.id ?? ''
    if (!sid || session?.header?.origin === 'subagent') return
    if (event?.type === 'turn/start') {
      nextEpoch(sid)
      waitingSubagents.delete(sid)
      if (!attention.has(sid)) setEntry(sid, { state: 'running' })
      return
    }
    if (event?.type === 'turn/end') {
      if (attention.has(sid)) return
      const epoch = nextEpoch(sid)
      waitingSubagents.delete(sid)
      const reason = event?.data?.reason
      const kind = reason?.kind
      if (kind === 'error') {
        const rawMsg = reason?.error?.message ?? reason?.message ?? 'Turn error'
        setEntry(sid, { state: 'needs_attention', reason: 'error', detail: String(rawMsg).slice(0, 140) })
      } else if (kind === 'interrupted' || (kind === 'aborted' && (reason?.reason?.kind === 'disposed' || (reason?.reason?.kind === 'hook' && reason?.reason?.reason === 'deepseek-account/signed-out')))) {
        setEntry(sid, { state: 'needs_attention', reason: 'interrupted' })
      } else if (kind === 'blocked') {
        setEntry(sid, { state: 'needs_attention', reason: 'blocked' })
      } else if (kind === 'aborted' || kind === 'forked') {
        setEntry(sid, { state: 'idle' })
      } else {
        const live = ctx.get?.('agents')?.get?.(sid)
        if (hasPendingInbox(live)) {
          setEntry(sid, { state: 'running' })
        } else if (hasActiveSubagents(ctx, live)) {
          deferForSubagents(sid, live, epoch)
        } else {
          setEntry(sid, { state: 'idle' })
        }
      }
    }
  }, { global: true })

  return {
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
  }
}
