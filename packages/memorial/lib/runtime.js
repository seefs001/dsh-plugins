const MAX_RUNTIME_ENTRIES = 300

export function createRuntimeTracker(ctx) {
  const entries = new Map()
  const attention = new Map()

  const trim = () => {
    while (entries.size > MAX_RUNTIME_ENTRIES) {
      const oldest = entries.keys().next().value
      if (oldest === undefined) break
      entries.delete(oldest)
    }
  }

  const setEntry = (sid, next) => {
    if (!sid) return
    entries.delete(sid)
    entries.set(sid, { ...next, updatedAt: Date.now() })
    trim()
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
    const running = agents?.get?.(sid)?.status === 'running'
    setEntry(sid, { state: running ? 'running' : 'idle' })
  }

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

  ctx.on?.('session/event', (session, event) => {
    const sid = session?.id ?? ''
    if (!sid || session?.header?.origin === 'subagent') return
    if (event?.type === 'turn/start') {
      if (!attention.has(sid)) setEntry(sid, { state: 'running' })
      return
    }
    if (event?.type === 'turn/end') {
      if (attention.has(sid)) return
      const kind = event?.data?.reason?.kind
      if (kind === 'error') {
        setEntry(sid, { state: 'needs_attention', reason: 'error', detail: String(event?.data?.reason?.message ?? 'Turn error').slice(0, 140) })
      } else if (kind === 'blocked') {
        setEntry(sid, { state: 'needs_attention', reason: 'blocked' })
      } else {
        setEntry(sid, { state: 'idle' })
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
        if (live?.status === 'running') {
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
