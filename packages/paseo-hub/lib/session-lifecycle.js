export const SESSION_LIFECYCLE_BUS_KEY = Symbol.for('dsh-plugins.session-lifecycle.v1')
export const SESSION_LIFECYCLE_VERSION = 1
export const ABNORMAL_ATTENTION_REASONS = new Set(['error', 'interrupted'])

const MAX_TRACKED_SESSIONS = 300

export function setBoundedMap(map, key, value, max = MAX_TRACKED_SESSIONS) {
  if (!map || key === undefined || key === null || key === '') return
  map.delete(key)
  map.set(key, value)
  while (map.size > max) {
    const oldest = map.keys().next().value
    if (oldest === undefined) break
    map.delete(oldest)
  }
}

export function addBoundedSet(set, value, max = MAX_TRACKED_SESSIONS) {
  if (!set || value === undefined || value === null || value === '') return
  set.delete(value)
  set.add(value)
  while (set.size > max) {
    const oldest = set.values().next().value
    if (oldest === undefined) break
    set.delete(oldest)
  }
}

export function normalizeArchivedSessionIds(request) {
  const raw = Array.isArray(request?.sessionIds)
    ? request.sessionIds
    : (typeof request?.sessionId === 'string' ? [request.sessionId] : [])
  const out = []
  for (const id of raw) {
    if (typeof id === 'string' && id) out.push(id)
  }
  return out
}

export function isReapingToCold(ctx, sessionId) {
  if (typeof sessionId !== 'string' || !sessionId) return false
  const sc = typeof ctx?.get === 'function' ? ctx.get('sessionController') : null
  if (typeof sc?.isReapingToCold === 'function') {
    try {
      return Boolean(sc.isReapingToCold(sessionId))
    } catch {
      return false
    }
  }
  return false
}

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

export function classifyColdSessionEvents(events) {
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
  if (agent?.status === 'idle') return false
  const inbox = agent?.inbox
  if (!inbox) return false
  if (Array.isArray(inbox.nextTurn) || Array.isArray(inbox.nextStep)) {
    return (inbox.nextTurn?.length ?? 0) > 0
  }
  return inbox.hasPending === true
}

export function hasActiveSubagents(ctx, agent) {
  if (!agent || agent.session?.header?.origin === 'subagent') return false
  const subagents = ctx?.get?.('subagents')
  if (typeof subagents?.capacityOf !== 'function') return false
  try {
    return (subagents.capacityOf(agent)?.running ?? 0) > 0
  } catch {
    return false
  }
}

function createBus() {
  const entries = new Map()
  const attention = new Map()
  const erroredTurns = new Map()
  const turnEpochs = new Map()
  const waitingSubagents = new Map()
  const diagnostics = new Map()
  const subscribers = new Map()
  const registrations = new Set()
  let owner = null
  let ownerCtx = null
  let ownerDisposers = []
  let attentionSeq = 0

  const emit = (eventName, payload) => {
    const set = subscribers.get(eventName)
    if (!set || set.size === 0) return
    for (const fn of Array.from(set)) {
      try {
        fn(payload)
      } catch {}
    }
  }

  const nextEpoch = sid => {
    const next = (turnEpochs.get(sid) ?? 0) + 1
    setBoundedMap(turnEpochs, sid, next)
    return next
  }

  const setEntry = (sid, next) => {
    if (!sid) return
    setBoundedMap(entries, sid, { ...next, updatedAt: Date.now() })
  }

  const getDiagRecord = sid => {
    let cur = diagnostics.get(sid)
    if (!cur) {
      cur = { turnsCount: 0, toolCallsCount: 0, assistantMessagesCount: 0 }
      setBoundedMap(diagnostics, sid, cur)
    } else {
      setBoundedMap(diagnostics, sid, cur)
    }
    return cur
  }

  const isRunning = (sid, live, ctxOverride = null) => {
    const activeCtx = ctxOverride ?? ownerCtx
    if (live?.status === 'running' || waitingSubagents.has(sid)) return true
    const subagents = activeCtx?.get?.('subagents')
    if (typeof subagents?.waitForTreeWork !== 'function' && hasActiveSubagents(activeCtx, live)) return true
    return false
  }

  const deferForSubagents = (sid, agent, session, event, epoch, ctxOverride = null) => {
    const activeCtx = ctxOverride ?? ownerCtx
    const subagents = activeCtx?.get?.('subagents')
    if (typeof subagents?.waitForTreeWork !== 'function') {
      if (entries.get(sid)?.state === 'running') setEntry(sid, { state: 'idle' })
      return false
    }
    setBoundedMap(waitingSubagents, sid, epoch)
    setEntry(sid, { state: 'running' })
    let waitPromise
    try {
      const waits = [Promise.resolve(subagents.waitForTreeWork(agent))]
      if (typeof agent.whenIdle === 'function') waits.push(Promise.resolve(agent.whenIdle()))
      waitPromise = Promise.all(waits)
    } catch {
      if (waitingSubagents.get(sid) === epoch) waitingSubagents.delete(sid)
      if (turnEpochs.get(sid) === epoch && entries.get(sid)?.state === 'running') {
        setEntry(sid, { state: 'idle' })
      }
      return false
    }
    void waitPromise.then(() => {
      if (!owner) return
      if (waitingSubagents.get(sid) === epoch) waitingSubagents.delete(sid)
      if (turnEpochs.get(sid) !== epoch) return
      const live = (ownerCtx ?? activeCtx)?.get?.('agents')?.get?.(sid)
      if (live !== agent) {
        if (entries.get(sid)?.state === 'running') setEntry(sid, { state: 'idle' })
        emit('subagents/detached', { sessionId: sid, epoch })
        return
      }
      if (live.status === 'running') {
        emit('subagents/resumed', { sessionId: sid, agent: live, epoch })
        return
      }
      setEntry(sid, { state: 'idle' })
      emit('turn/ready', {
        sessionId: sid,
        session: session ?? live.session ?? null,
        agent: live,
        event: event ?? null,
        epoch,
        deferredFromSubagents: true,
      })
    }, () => {
      if (!owner) return
      if (waitingSubagents.get(sid) === epoch) {
        waitingSubagents.delete(sid)
        if (turnEpochs.get(sid) === epoch && entries.get(sid)?.state === 'running') {
          setEntry(sid, { state: 'idle' })
        }
        emit('subagents/detached', { sessionId: sid, epoch })
      }
    })
    return true
  }

  const addAttention = (sid, key, kind, detail) => {
    if (!sid) return
    let map = attention.get(sid)
    if (!map) {
      map = new Map()
      attention.set(sid, map)
    }
    map.set(key, { kind, reason: kind, detail, updatedAt: Date.now() })
  }

  const clearAttention = (sid, key, kind) => {
    const map = attention.get(sid)
    if (!map || !map.delete(key)) return
    const remaining = map.size
    if (remaining === 0) {
      attention.delete(sid)
      const live = ownerCtx?.get?.('agents')?.get?.(sid)
      const running = isRunning(sid, live)
      const cur = entries.get(sid)
      if (!cur || cur.state === 'running' || cur.state === 'idle') {
        setEntry(sid, { state: running ? 'running' : 'idle' })
      }
    }
    emit('attention/close', { sessionId: sid, key, kind, remaining })
  }

  const trackAttentionRequest = (sid, key, kind, detail, request, next) => {
    const signal = request?.signal
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      signal?.removeEventListener?.('abort', done)
      if (sid) clearAttention(sid, key, kind)
    }
    if (sid) {
      addAttention(sid, key, kind, detail)
      emit('attention/open', { sessionId: sid, key, kind, reason: kind, detail, request, signal })
    }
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

  const detachOwner = () => {
    const list = ownerDisposers
    ownerDisposers = []
    owner = null
    ownerCtx = null
    for (const off of list) {
      try {
        if (typeof off === 'function') off()
      } catch {}
    }
  }

  const bindOwner = reg => {
    if (!reg || !reg.ctx || typeof reg.ctx.on !== 'function') return
    const ctx = reg.ctx
    owner = reg.token
    ownerCtx = ctx
    const disposers = []
    const on = (eventName, handler, opts) => {
      const off = opts ? ctx.on(eventName, handler, opts) : ctx.on(eventName, handler)
      if (typeof off === 'function') disposers.push(off)
    }

    on('approval/request', (request, next) => {
      const sid = request?.agent?.session?.id ?? request?.agent?.id ?? ''
      const key = `approval:${request?.callId ?? 'req'}:${++attentionSeq}`
      const detail = request?.toolName ? `Approval: ${request.toolName}` : 'Approval required'
      return trackAttentionRequest(sid, key, 'approval', detail, request, next)
    }, { prepend: true })

    on('user-questions/request', (request, next) => {
      const sid = request?.agent?.session?.id ?? request?.agent?.id ?? ''
      const key = `question:${request?.wait?.callId ?? 'req'}:${++attentionSeq}`
      return trackAttentionRequest(sid, key, 'question', 'Waiting for answer', request, next)
    }, { prepend: true })

    on('agent/error', payload => {
      const sid = payload?.agent?.session?.id ?? payload?.agent?.id ?? ''
      if (!sid) return
      const epoch = nextEpoch(sid)
      waitingSubagents.delete(sid)
      setBoundedMap(erroredTurns, sid, typeof payload?.turn === 'number' ? payload.turn : null)
      const message = payload?.error?.message ?? payload?.message ?? 'Agent error'
      const detail = String(message).slice(0, 140)
      setEntry(sid, { state: 'needs_attention', reason: 'error', detail })
      emit('turn/error', {
        sessionId: sid,
        agent: payload?.agent ?? null,
        turn: payload?.turn,
        step: payload?.step,
        detail,
        payload,
        epoch,
      })
    })

    on('agent/disposed', ({ agent }) => {
      const sid = agent?.session?.id ?? agent?.id ?? ''
      if (!sid) return
      const reaping = isReapingToCold(ctx, sid)
      const epoch = nextEpoch(sid)
      erroredTurns.delete(sid)
      const clearedAttention = attention.delete(sid)
      const clearedSubagents = waitingSubagents.delete(sid)
      if (entries.get(sid)?.state === 'running') {
        setEntry(sid, { state: 'idle' })
      }
      emit('agent/disposed', {
        sessionId: sid,
        agent,
        epoch,
        reapingToCold: reaping,
        clearedAttention,
        clearedSubagents,
      })
    })

    on('session/disposed', session => {
      const sid = session?.header?.id ?? session?.id ?? ''
      if (!sid) return
      const reaping = isReapingToCold(ctx, sid)
      emit('lifecycle/session-disposed', {
        sessionId: sid,
        session,
        reapingToCold: reaping,
      })
    })

    const purgeSessions = request => {
      const sessionIds = normalizeArchivedSessionIds(request)
      if (sessionIds.length === 0) return
      for (const sid of sessionIds) {
        entries.delete(sid)
        attention.delete(sid)
        erroredTurns.delete(sid)
        turnEpochs.delete(sid)
        waitingSubagents.delete(sid)
        diagnostics.delete(sid)
      }
      emit('session/archived', { sessionIds, request })
    }
    on('workspace/session-archived', purgeSessions)
    on('workspace/session-deleted', purgeSessions)

    on('session/event', (session, event) => {
      const sid = session?.id ?? session?.header?.id ?? ''
      if (!sid || session?.header?.origin === 'subagent') return
      const type = event?.type
      if (type === 'tool/call') {
        getDiagRecord(sid).toolCallsCount += 1
        return
      }
      if (type === 'assistant/message') {
        getDiagRecord(sid).assistantMessagesCount += 1
        return
      }
      if (type === 'turn/start') {
        const epoch = nextEpoch(sid)
        erroredTurns.delete(sid)
        waitingSubagents.delete(sid)
        getDiagRecord(sid).turnsCount += 1
        setEntry(sid, { state: 'running' })
        emit('turn/start', { sessionId: sid, session, event, epoch })
        return
      }
      if (type !== 'turn/end') return
      const epoch = nextEpoch(sid)
      waitingSubagents.delete(sid)
      const rawReason = event?.data?.reason
      const abnormal = classifyAbnormalTurnEnd(rawReason)
      if (abnormal) {
        erroredTurns.delete(sid)
        const prev = entries.get(sid)
        const detail = abnormal.detail || (abnormal.reason === 'error' && prev?.reason === 'error' ? prev.detail : undefined)
        setEntry(sid, { state: 'needs_attention', reason: abnormal.reason, ...(detail ? { detail } : {}) })
        emit('turn/end', {
          sessionId: sid,
          session,
          event,
          epoch,
          outcome: 'abnormal',
          reason: abnormal.reason,
          ...(detail ? { detail } : {}),
          rawReason,
        })
        return
      }
      const reasonKind = rawReason?.kind
      if (reasonKind === 'blocked') {
        erroredTurns.delete(sid)
        setEntry(sid, { state: 'needs_attention', reason: 'blocked' })
        emit('turn/end', { sessionId: sid, session, event, epoch, outcome: 'blocked', reason: 'blocked', rawReason })
        return
      }
      if (reasonKind === 'max-tokens') {
        erroredTurns.delete(sid)
        setEntry(sid, { state: 'needs_attention', reason: 'max_tokens' })
        emit('turn/end', { sessionId: sid, session, event, epoch, outcome: 'max_tokens', reason: 'max_tokens', rawReason })
        return
      }
      if (reasonKind === 'aborted' || reasonKind === 'forked') {
        erroredTurns.delete(sid)
        setEntry(sid, { state: 'idle' })
        emit('turn/end', { sessionId: sid, session, event, epoch, outcome: reasonKind, rawReason })
        return
      }
      const turn = event?.turn ?? event?.data?.turn
      if (erroredTurns.has(sid)) {
        const erroredTurn = erroredTurns.get(sid)
        if (erroredTurn === null || turn === undefined || erroredTurn === turn) {
          erroredTurns.delete(sid)
          emit('turn/end', { sessionId: sid, session, event, epoch, outcome: 'errored', rawReason })
          return
        }
      }
      const live = ctx.get?.('agents')?.get?.(sid)
      if (hasPendingInbox(live)) {
        setEntry(sid, { state: 'running' })
        emit('turn/end', { sessionId: sid, session, agent: live, event, epoch, outcome: 'pending_inbox', rawReason })
        if (typeof live?.whenIdle === 'function') {
          void Promise.resolve(live.whenIdle()).then(() => {
            if (!owner || turnEpochs.get(sid) !== epoch) return
            const currentLive = ownerCtx?.get?.('agents')?.get?.(sid)
            if (currentLive?.status === 'running') return
            if (hasActiveSubagents(ownerCtx, currentLive)) {
              deferForSubagents(sid, currentLive, session, event, epoch, ownerCtx)
              return
            }
            setEntry(sid, { state: 'idle' })
            emit('turn/ready', { sessionId: sid, session, agent: currentLive ?? live, event, epoch, deferredFromSubagents: false })
          }, () => {})
        }
        return
      }
      if (hasActiveSubagents(ctx, live)) {
        deferForSubagents(sid, live, session, event, epoch, ctx)
        emit('turn/end', { sessionId: sid, session, agent: live, event, epoch, outcome: 'waiting_subagents', rawReason })
        return
      }
      setEntry(sid, { state: 'idle' })
      emit('turn/end', { sessionId: sid, session, agent: live, event, epoch, outcome: 'completed', rawReason })
      emit('turn/ready', { sessionId: sid, session, agent: live, event, epoch, deferredFromSubagents: false })
    }, { global: true })

    ownerDisposers = disposers
  }

  const electOwner = () => {
    if (owner) return
    for (const reg of registrations) {
      if (reg.ctx && typeof reg.ctx.on === 'function') {
        bindOwner(reg)
        return
      }
    }
    entries.clear()
    attention.clear()
    erroredTurns.clear()
    turnEpochs.clear()
    waitingSubagents.clear()
    diagnostics.clear()
  }

  const subscribe = (eventName, fn) => {
    if (typeof fn !== 'function') return () => {}
    let set = subscribers.get(eventName)
    if (!set) {
      set = new Set()
      subscribers.set(eventName, set)
    }
    set.add(fn)
    return () => {
      set.delete(fn)
      if (set.size === 0) subscribers.delete(eventName)
    }
  }

  const attach = ctx => {
    const token = Symbol('session-lifecycle-owner')
    const reg = { token, ctx }
    const localUnsubs = new Set()
    let released = false

    const release = () => {
      if (released) return
      released = true
      for (const off of localUnsubs) {
        try { off() } catch {}
      }
      localUnsubs.clear()
      registrations.delete(reg)
      if (owner === token) {
        detachOwner()
        electOwner()
      } else if (registrations.size === 0) {
        entries.clear()
        attention.clear()
        erroredTurns.clear()
        turnEpochs.clear()
        waitingSubagents.clear()
        diagnostics.clear()
      }
    }

    registrations.add(reg)
    if (!owner && ctx && typeof ctx.on === 'function') {
      bindOwner(reg)
    }
    ctx?.effect?.(() => release, 'session-lifecycle: owner')

    return {
      bus,
      on(eventName, fn) {
        if (released) return () => {}
        const off = subscribe(eventName, fn)
        localUnsubs.add(off)
        return () => {
          localUnsubs.delete(off)
          off()
        }
      },
      dispose: release,
    }
  }

  const bus = {
    version: SESSION_LIFECYCLE_VERSION,
    attach,
    subscribe,
    getAttention(sid) {
      const map = attention.get(sid)
      if (!map || map.size === 0) return null
      const values = [...map.values()]
      return values[values.length - 1]
    },
    hasAttention(sid) {
      const map = attention.get(sid)
      return Boolean(map && map.size > 0)
    },
    getAttentionSessionIds() {
      return [...attention.keys()]
    },
    getEntry(sid) {
      return entries.get(sid) ?? null
    },
    getEpoch(sid) {
      return turnEpochs.get(sid) ?? 0
    },
    isWaitingSubagents(sid) {
      return waitingSubagents.has(sid)
    },
    isRunning(sid, live, ctxOverride = null) {
      return isRunning(sid, live, ctxOverride)
    },
    deferForSubagents(sid, agent, session, event, epoch, ctxOverride = null) {
      return deferForSubagents(sid, agent, session, event, epoch, ctxOverride)
    },
    getDiagnostics(sid) {
      const cur = diagnostics.get(sid)
      const toolCallsCount = cur?.toolCallsCount ?? 0
      const assistantMessagesCount = cur?.assistantMessagesCount ?? 0
      const turnsCount = cur?.turnsCount ?? 0
      const phase = toolCallsCount > 0 || assistantMessagesCount > 0 ? 'running' : 'startup'
      return { phase, toolCallsCount, assistantMessagesCount, turnsCount }
    },
    snapshotFor(sessionIds, ctxOverride = null) {
      const activeCtx = ctxOverride ?? ownerCtx
      const agents = activeCtx?.get?.('agents')
      const out = {}
      for (const sid of sessionIds) {
        if (!sid) continue
        const att = bus.getAttention(sid)
        if (att) {
          out[sid] = { state: 'needs_attention', reason: att.reason, detail: att.detail }
          continue
        }
        const live = agents?.get?.(sid)
        if (isRunning(sid, live, activeCtx)) {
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

  return bus
}

export function getSessionLifecycleBus() {
  const existing = globalThis[SESSION_LIFECYCLE_BUS_KEY]
  if (existing && existing.version === SESSION_LIFECYCLE_VERSION) return existing
  const created = createBus()
  globalThis[SESSION_LIFECYCLE_BUS_KEY] = created
  return created
}

export function attachSessionLifecycleBus(ctx) {
  return getSessionLifecycleBus().attach(ctx)
}
