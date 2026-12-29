import { randomUUID } from 'node:crypto'

const COALESCE_QUIET_MS = 300
const COALESCE_MAX_MS = 1_200
const FOLLOW_LIMIT_MS = 30 * 60_000
const FOLLOW_REPLY_MAX_CHARS = 1_600
const MAX_FOLLOWING = 64

function latestAssistantReply(session) {
  if (!session || typeof session.snapshotEvents !== 'function') return ''
  const events = session.snapshotEvents()
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i]
    if (event?.type !== 'assistant/message') continue
    const parts = []
    for (const block of event.data?.message?.content ?? []) {
      if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
        parts.push(block.text.trim())
      }
    }
    if (parts.length > 0) {
      const joined = parts.join('\n\n')
      return joined.length > FOLLOW_REPLY_MAX_CHARS ? `${joined.slice(0, FOLLOW_REPLY_MAX_CHARS - 1)}…` : joined
    }
  }
  return ''
}

const DEFERRABLE_NEXT_STEP_KINDS = new Set([
  'user',
  'retry',
  'user-question-reply',
  'agent-message',
  'subagent-settled',
  'acp-delivery',
])

function isSubagentDelivery(message) {
  const kind = message?.source?.kind
  return kind === 'agent-message' || kind === 'subagent-settled'
}

function isDeferrableNextStep(message) {
  const kind = message?.source?.kind
  return typeof kind === 'string' && DEFERRABLE_NEXT_STEP_KINDS.has(kind)
}

function isUserSteer(message) {
  return message?.source?.kind === 'user'
}

function isPassiveContext(message) {
  const kind = message?.source?.kind
  const form = message?.source?.form
  return kind === 'runtime-context'
    || kind === 'skill-catalog'
    || form === 'catalog'
    || kind === 'agent-instructions'
    || kind === 'time-context'
    || kind === 'dsh-fs'
}

function supportsActiveSteering(native, active) {
  if (!active) return false
  if (active.session) return Boolean(active.session.agentMeta?.steering)
  const providerId = typeof active.provider === 'string' && active.provider.startsWith('acp-')
    ? active.provider.slice(4)
    : ''
  return Boolean(providerId && native.manager?.store?.providers?.get(providerId)?.advertised?.meta?.steering)
}

function waitSignalOrPromise(promise, signal) {
  if (!promise) return Promise.resolve()
  if (signal?.aborted) return Promise.reject(signal.reason ?? new Error('Native request canceled'))
  if (!signal) return promise
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new Error('Native request canceled'))
    signal.addEventListener('abort', onAbort, { once: true })
    Promise.resolve(promise).then(
      value => { signal.removeEventListener('abort', onAbort); resolve(value) },
      error => { signal.removeEventListener('abort', onAbort); reject(error) },
    )
  })
}

function filterContextDecision(native, agent, turn, step, provider, decision) {
  if (!Array.isArray(decision.messages) || decision.messages.length === 0) return decision
  const policy = typeof native.contextPolicyFor === 'function'
    ? native.contextPolicyFor(provider)
    : { agentInstructions: true, timeContext: true, nowledgeContext: true }
  const kept = []
  const dropped = []
  for (const message of decision.messages) {
    const kind = message?.source?.kind
    const form = message?.source?.form
    if (kind === 'skill-catalog' || form === 'catalog') {
      dropped.push({ kind: kind || 'catalog', action: 'dropped', reason: 'host-only', chars: messageChars(message), stage: 'pre-step' })
      continue
    }
    if (kind === 'agent-instructions' && policy.agentInstructions === false) {
      const label = contextLabelOf(message)
      dropped.push({ kind, ...(label ? { label } : {}), action: 'dropped', reason: 'policy-off', chars: messageChars(message), stage: 'pre-step' })
      continue
    }
    if (kind === 'time-context' && policy.timeContext === false) {
      dropped.push({ kind, action: 'dropped', reason: 'policy-off', chars: messageChars(message), stage: 'pre-step' })
      continue
    }
    kept.push(message)
  }
  if (step === 1 && !kept.some(message => !isPassiveContext(message))) {
    return { ...decision, messages: [] }
  }
  if (!dropped.length) return decision
  native.noteSuppressedContext?.(agent.id, turn, dropped)
  return { ...decision, messages: kept }
}

async function maybeInjectDshFsSnapshot(native, agent, decision, signal) {
  if (!decision || decision.kind !== 'enter') return decision
  if (!Array.isArray(decision.messages) || decision.messages.length === 0) return decision
  if (!decision.messages.some(message => !isPassiveContext(message))) return decision
  if (decision.messages.some(message => message?.source?.kind === 'dsh-fs')) {
    return decision
  }
  if (typeof native.buildDshFsSnapshotMessage !== 'function') return decision
  const snapshot = await native.buildDshFsSnapshotMessage(agent)
  if (!snapshot || signal?.aborted) return decision
  return { ...decision, messages: [snapshot, ...decision.messages] }
}

function messageChars(message) {
  let total = 0
  for (const block of message?.content ?? []) {
    if (block?.type === 'text' && typeof block.text === 'string') total += block.text.length
  }
  return total
}

function contextLabelOf(message) {
  const source = message?.source
  if (!source || typeof source !== 'object') return ''
  if (source.kind === 'agent-instructions' && Array.isArray(source.changes)) {
    const paths = []
    for (const entry of source.changes) {
      if (typeof entry?.path === 'string' && entry.path && !paths.includes(entry.path)) paths.push(entry.path)
    }
    return paths.join(', ').slice(0, 120)
  }
  return ''
}

function parentRelay(agent, message) {
  const { origin, parentSession } = agent.session.header
  return origin === 'subagent' && parentSession && message.source?.kind === 'agent-message'
    && message.source.form === 'relay' && message.source.senderSessionId === parentSession
}

function waitQuietBatch(ctx, native, agent, signal) {
  return new Promise(resolve => {
    let sawMore = false
    let quietTimer = null
    let maxTimer = null
    let done = false

    const finish = () => {
      if (done) return
      done = true
      clearTimeout(quietTimer)
      clearTimeout(maxTimer)
      stopInbox()
      stopSubEnd()
      signal.removeEventListener('abort', onAbort)
      resolve(sawMore)
    }

    const onAbort = () => finish()

    const armQuiet = () => {
      clearTimeout(quietTimer)
      quietTimer = setTimeout(finish, COALESCE_QUIET_MS)
    }

    const stopInbox = ctx.on('agent/inbox/inserted', ({ agent: target, message }) => {
      if (target !== agent) return
      sawMore = true
      if (!isSubagentDelivery(message)) {
        finish()
        return
      }
      if (!native.hasRunningChildren(agent)) {
        finish()
        return
      }
      armQuiet()
    })

    const stopSubEnd = ctx.on('subagent/end', () => {
      if (!native.hasRunningChildren(agent)) {
        clearTimeout(quietTimer)
        quietTimer = setTimeout(finish, 150)
      }
    })

    signal.addEventListener('abort', onAbort, { once: true })
    maxTimer = setTimeout(finish, COALESCE_MAX_MS)
    armQuiet()
  })
}

export function installContinuations(native, isRoute) {
  const { ctx, disposers } = native
  const coalescedIds = new Set()
  const pendingCleanups = new Set()
  const following = new Map()
  const pendingInterrupts = new Map()
  const internalInboxIds = new Set()

  const prependNextTurn = (agent, list) => {
    const nextTurn = agent.inbox?.nextTurn ?? []
    const toPrepend = list.filter(msg => !nextTurn.some(item => item.id === msg.id))
    if (!toPrepend.length) return
    if (typeof agent.inbox?.splice === 'function') {
      for (const msg of toPrepend) internalInboxIds.add(msg.id)
      try {
        agent.inbox.splice('next-turn', 0, 0, toPrepend)
      } finally {
        for (const msg of toPrepend) internalInboxIds.delete(msg.id)
      }
      return
    }
    for (const msg of toPrepend) agent.followup(msg)
  }

  const prependNextStep = (agent, list) => {
    const nextStep = agent.inbox?.nextStep ?? []
    const toPrepend = list.filter(msg => !nextStep.some(item => item.id === msg.id))
    if (!toPrepend.length) return
    if (typeof agent.inbox?.splice === 'function') {
      for (const msg of toPrepend) internalInboxIds.add(msg.id)
      try {
        agent.inbox.splice('next-step', 0, 0, toPrepend)
      } finally {
        for (const msg of toPrepend) internalInboxIds.delete(msg.id)
      }
      return
    }
    if (typeof agent.inbox?.prepend === 'function') {
      for (let i = toPrepend.length - 1; i >= 0; i -= 1) {
        const msg = toPrepend[i]
        internalInboxIds.add(msg.id)
        try { agent.inbox.prepend('next-step', msg) } finally { internalInboxIds.delete(msg.id) }
      }
      return
    }
    prependNextTurn(agent, toPrepend)
  }

  const wakeIdleAgent = agent => {
    if (native.closing || ctx.agents.get(agent.id) !== agent) return
    if (agent.status !== 'idle') return
    const nextTurn = agent.inbox?.nextTurn ?? []
    const nextStep = agent.inbox?.nextStep ?? []
    if (!nextTurn.length && !nextStep.length) return
    if (typeof agent.wake === 'function') {
      agent.wake()
      return
    }
    if (typeof agent.followup !== 'function') return
    const queued = nextTurn.length ? nextTurn.slice() : nextStep.slice()
    const checkQueue = nextTurn.length ? () => agent.inbox.nextTurn : () => agent.inbox.nextStep
    for (const item of queued) internalInboxIds.add(item.id)
    try {
      for (const item of queued) {
        if (checkQueue().some(existing => existing.id === item.id)) agent.inbox.remove(item.id)
      }
      for (const item of queued) agent.followup(item)
    } finally {
      for (const item of queued) internalInboxIds.delete(item.id)
    }
  }

  disposers.push(ctx.on('session/event', (_session, event) => {
    if (event?.type === 'user/message' && event.data?.id) coalescedIds.delete(event.data.id)
  }))

  const interruptForSteer = (agent, active, rawMessages, { alreadyClaimed = false } = {}) => {
    const list = (Array.isArray(rawMessages) ? rawMessages : [rawMessages]).filter(Boolean)
    if (!list.length || !agent || typeof agent.cancel !== 'function' || !agent.inbox || typeof agent.inbox.remove !== 'function') {
      return false
    }
    const existing = pendingInterrupts.get(agent.id)
    if (existing && existing.active === active) {
      for (const msg of list) {
        existing.steerIds.add(msg.id)
        if (alreadyClaimed && !agent.inbox.nextStep.some(item => item.id === msg.id) && !agent.inbox.nextTurn.some(item => item.id === msg.id)) {
          internalInboxIds.add(msg.id)
          try { agent.inbox.append('next-step', msg) } finally { internalInboxIds.delete(msg.id) }
        }
      }
      return true
    }

    const entry = {
      active,
      steerIds: new Set(list.map(msg => msg.id)),
      stopStatus: () => {},
      stopDisposed: () => {},
    }
    const cleanupEntry = () => {
      pendingCleanups.delete(cleanupEntry)
      entry.stopStatus()
      entry.stopDisposed()
      if (pendingInterrupts.get(agent.id) === entry) pendingInterrupts.delete(agent.id)
    }
    entry.stopDisposed = ctx.on('agent/disposed', ({ agent: target }) => {
      if (target === agent) cleanupEntry()
    })
    entry.stopStatus = ctx.on('agent/status', ({ agent: target, status }) => {
      if (target !== agent || status !== 'idle') return
      cleanupEntry()
      const promoted = []
      const seen = new Set()
      for (const msg of agent.inbox?.nextStep ?? []) {
        if ((entry.steerIds.has(msg.id) || isUserSteer(msg)) && !seen.has(msg.id)) {
          seen.add(msg.id)
          promoted.push(msg)
        }
      }
      if (!promoted.length) return
      for (const msg of promoted) {
        if (agent.inbox.nextStep.some(item => item.id === msg.id)) agent.inbox.remove(msg.id)
      }
      prependNextTurn(agent, promoted)
      queueMicrotask(() => {
        if (native.closing || ctx.agents.get(agent.id) !== agent) return
        if (agent.status !== 'idle' || !agent.inbox?.nextTurn?.length) return
        const first = agent.inbox.nextTurn[0]
        if (!first || !seen.has(first.id)) return
        wakeIdleAgent(agent)
      })
    })
    pendingInterrupts.set(agent.id, entry)
    pendingCleanups.add(cleanupEntry)

    agent.cancel({ kind: 'user' }, { keepInbox: true })
    if (pendingInterrupts.get(agent.id) !== entry) return true

    // external: latch ReactLoopAgent's wakeRequested flag via wakingAfterAbort while keeping steered messages in next-step until cancel settles.
    const anchor = list[0]
    if (anchor && typeof agent.followup === 'function') {
      internalInboxIds.add(anchor.id)
      try {
        if (!alreadyClaimed && agent.inbox.nextStep.some(item => item.id === anchor.id)) {
          agent.inbox.remove(anchor.id)
        }
        if (!agent.inbox.nextTurn.some(item => item.id === anchor.id)) {
          agent.followup(anchor)
          if (agent.inbox.nextTurn.some(item => item.id === anchor.id)) {
            agent.inbox.remove(anchor.id)
          }
        }
        if (!agent.inbox.nextStep.some(item => item.id === anchor.id) && !agent.inbox.nextTurn.some(item => item.id === anchor.id)) {
          agent.inbox.append('next-step', anchor)
        }
      } finally {
        internalInboxIds.delete(anchor.id)
      }
    }
    if (alreadyClaimed) {
      for (const msg of list.slice(1)) {
        if (!agent.inbox.nextStep.some(item => item.id === msg.id) && !agent.inbox.nextTurn.some(item => item.id === msg.id)) {
          internalInboxIds.add(msg.id)
          try { agent.inbox.append('next-step', msg) } finally { internalInboxIds.delete(msg.id) }
        }
      }
    }
    return true
  }

  const handleLiveUserSteer = async (agent, message) => {
    if (native.closing || ctx.agents.get(agent.id) !== agent) return
    if (!agent.inbox?.nextStep?.some(item => item.id === message.id)) return
    const active = native.active.get(agent.id)
    if (!active || active.cleaned || active.finalized || active.settled) return
    if (active.controller.signal.aborted) {
      const pending = pendingInterrupts.get(agent.id)
      if (pending && pending.active === active) pending.steerIds.add(message.id)
      return
    }
    if (!supportsActiveSteering(native, active)) {
      if (native.isDeferredWaiting?.(agent.id)) {
        const detached = await native.detachDeferredForAgent?.(agent.id).catch(() => false)
        if (detached) return
        if (native.closing || ctx.agents.get(agent.id) !== agent) return
        if (native.active.get(agent.id) !== active) return
        if (active.cleaned || active.finalized || active.settled || active.controller.signal.aborted) return
        if (!agent.inbox?.nextStep?.some(item => item.id === message.id)) return
      }
      interruptForSteer(agent, active, [message])
      return
    }
    const runSteer = async () => {
      if (!active.started && active.ready) await active.ready
      if (native.closing || ctx.agents.get(agent.id) !== agent) return
      if (!agent.inbox?.nextStep?.some(item => item.id === message.id)) return
      if (active.cleaned || active.finalized || active.settled || active.controller.signal.aborted) return
      if (active.steeredMessageIds?.has(message.id)) return
      if (!active.session?.agentMeta?.steering) {
        interruptForSteer(agent, active, [message])
        return
      }
      try {
        const steered = await native.steerActiveMessage?.(active, message, active.controller.signal)
        if (steered) return
      } catch (error) {
        native.manager?.log?.(`ACP steer fallback: ${error.message}`)
      }
      if (!active.cleaned && !active.finalized && !active.settled && !active.controller.signal.aborted) {
        interruptForSteer(agent, active, [message])
      }
    }
    active.steerChain = (active.steerChain ?? Promise.resolve()).then(runSteer, runSteer)
    await active.steerChain
  }

  const stopFollowing = childId => {
    const entry = following.get(childId)
    if (!entry) return
    clearTimeout(entry.timer)
    following.delete(childId)
  }

  const pendingWorkOf = childId => {
    const reasons = []
    if (native.pendingBackgroundWorkFor?.(childId)?.hasPending) reasons.push('background work')
    const live = ctx.agents.get(childId)
    if (live) {
      if (native.hasRunningChildren(live)) reasons.push('delegated agents')
      if ((live.inbox?.nextStep?.length ?? 0) > 0 || (live.inbox?.nextTurn?.length ?? 0) > 0) reasons.push('queued messages')
    }
    return reasons
  }

  const deliverFollowNotice = (parentId, summary, text) => {
    const parent = ctx.agents.get(parentId)
    if (!parent || typeof parent.followup !== 'function') return
    parent.followup({
      id: randomUUID(),
      role: 'user',
      source: { kind: 'acp-delivery', form: 'notice', summary },
      content: [{ type: 'text', text }],
    })
  }

  disposers.push(() => {
    for (const cleanup of Array.from(pendingCleanups)) cleanup()
    pendingCleanups.clear()
    for (const childId of Array.from(following.keys())) stopFollowing(childId)
  })

  disposers.push(ctx.on('subagent/end', info => {
    const childId = info?.id ?? info?.childId
    const parentId = info?.parentSessionId ?? info?.parentId
    if (!childId || !parentId) return
    native.scheduleAgentViewForSessionId?.(parentId)
    stopFollowing(childId)
    if (info?.stopReason !== 'completed') return
    const pending = pendingWorkOf(childId)
    if (pending.length === 0) return
    const childName = info.name ?? info.path ?? childId
    const timer = setTimeout(() => {
      if (!following.has(childId)) return
      stopFollowing(childId)
      deliverFollowNotice(
        parentId,
        `Subagent ${childName} still had pending work after follow timeout`,
        `Subagent ${childName} (${childId}) ended an earlier turn with pending ${pending.join(', ')} and did not finish settling within 30 minutes. Use list_agents or read_agent_result to inspect its current state.`,
      )
    }, FOLLOW_LIMIT_MS)
    timer.unref?.()
    following.delete(childId)
    following.set(childId, { childId, parentId, childName, sawRunning: false, timer })
    while (following.size > MAX_FOLLOWING) {
      const oldest = following.keys().next().value
      if (oldest === undefined) break
      stopFollowing(oldest)
    }
  }))

  disposers.push(ctx.on('agent/status', ({ agent, status }) => {
    const entry = following.get(agent?.id)
    if (!entry) return
    if (status === 'running') {
      entry.sawRunning = true
      return
    }
    if (status !== 'idle' || !entry.sawRunning) return
    const pending = pendingWorkOf(agent.id)
    if (pending.length > 0) {
      entry.sawRunning = false
      return
    }
    stopFollowing(agent.id)
    const reply = latestAssistantReply(agent.session)
    const body = reply
      ? `Subagent ${entry.childName} (${entry.childId}) finished its pending background work and settled.\n\nLatest response:\n${reply}`
      : `Subagent ${entry.childName} (${entry.childId}) finished its pending background work and is now idle.`
    deliverFollowNotice(entry.parentId, `Subagent ${entry.childName} finished background work`, body)
  }))

  const dropFollowingFor = sessionId => {
    if (!sessionId) return
    stopFollowing(sessionId)
    for (const [childId, entry] of following) {
      if (entry.parentId === sessionId) stopFollowing(childId)
    }
  }
  disposers.push(ctx.on('workspace/session-archived', ({ sessionId }) => {
    dropFollowingFor(sessionId)
  }))
  disposers.push(ctx.on('workspace/session-deleted', request => {
    for (const sessionId of request?.sessionIds ?? []) dropFollowingFor(sessionId)
  }))

  disposers.push(ctx.on('agent/inbox/inserted', ({ agent, message }) => {
    if (native.closing || !agent || !message || internalInboxIds.has(message.id)) return
    if (!isUserSteer(message) || !isRoute(agent.model?.current?.()?.provider)) return
    if (!agent.inbox?.nextStep?.some(item => item.id === message.id)) return
    queueMicrotask(() => {
      void handleLiveUserSteer(agent, message)
    })
  }))

  // external: DSH steering, send_message, subagent coalescing, and post-turn continuations run outermost after built-in context plugins so deferring or coalescing a turn leaves decision.messages truly empty.
  disposers.push(ctx.on('agent/pre-step', async ({ agent, turn, step, modelSelection, signal, messages }, next) => {
    const headerProvider = agent?.session?.requestHeader?.()?.config?.provider
    const decision = isRoute(headerProvider) && typeof native.runWithoutAutomaticCompaction === 'function'
      ? await native.runWithoutAutomaticCompaction(headerProvider, next)
      : await next()
    if (decision.kind !== 'enter' || !isRoute(modelSelection.provider)) return decision

    const active = native.active.get(agent.id)
    if (active && active.turn === turn && active.provider === modelSelection.provider) {
      const claimedList = (messages ?? []).filter(isDeferrableNextStep)
      if (!claimedList.length) return filterContextDecision(native, agent, turn, step, modelSelection.provider, decision)
      if (claimedList.some(isUserSteer) && active.steerChain) {
        await waitSignalOrPromise(active.steerChain, signal)
      }
      signal.throwIfAborted()
      const claimed = new Set(claimedList.map(message => message.id))
      const current = []
      const unsteeredHuman = []
      const deferredNonHuman = []
      for (const message of decision.messages) {
        if (!claimed.has(message.id)) {
          current.push(message)
          continue
        }
        if (isUserSteer(message)) {
          if (active.steeredMessageIds?.has(message.id)) {
            current.push(message)
            continue
          }
          if (supportsActiveSteering(native, active) && active.started && !active.cleaned && !active.finalized && !active.settled) {
            try {
              const steered = await native.steerActiveMessage?.(active, message, signal)
              if (steered) {
                current.push(message)
                continue
              }
            } catch (error) {
              if (signal.aborted) throw error
              native.manager?.log?.(`ACP steer fallback: ${error.message}`)
            }
          }
          unsteeredHuman.push(message)
        } else {
          deferredNonHuman.push(message)
        }
      }
      if (unsteeredHuman.length) {
        for (const message of deferredNonHuman) agent.followup(message)
        if (native.isDeferredWaiting?.(agent.id)) {
          const detached = await native.detachDeferredForAgent?.(agent.id).catch(() => false)
          if (detached) {
            prependNextTurn(agent, unsteeredHuman)
            return filterContextDecision(native, agent, turn, step, modelSelection.provider, { ...decision, messages: current })
          }
        }
        if (interruptForSteer(agent, active, unsteeredHuman, { alreadyClaimed: true })) {
          signal.throwIfAborted()
        } else {
          prependNextTurn(agent, unsteeredHuman)
        }
        return filterContextDecision(native, agent, turn, step, modelSelection.provider, { ...decision, messages: current })
      }
      for (const message of deferredNonHuman) agent.followup(message)
      return filterContextDecision(native, agent, turn, step, modelSelection.provider, { ...decision, messages: current })
    }

    if (!active && native.isFinishedTurn?.(agent.id, turn, modelSelection.provider)) {
      signal.throwIfAborted()
      const claimed = new Set((messages ?? []).filter(message => !isPassiveContext(message)).map(message => message.id))
      const deferredHuman = []
      const deferredOther = []
      for (const message of decision.messages) {
        const kind = message?.source?.kind
        const isOneShotPluginInjection = !claimed.has(message.id) && kind === 'task-board'
        if (!claimed.has(message.id) && !isOneShotPluginInjection) continue
        if (isOneShotPluginInjection) {
          deferredOther.push(message)
          continue
        }
        const steeredInfo = isUserSteer(message)
          ? native.consumeSteeredTurnMessage?.(agent.id, turn, modelSelection.provider, message.id)
          : null
        if (steeredInfo) {
          agent.session?.append?.('user/message', message, { surfaceOp: 'append' })
          native.noteSteeredMessageLogged?.(steeredInfo.acpSession, message.id)
          continue
        }
        if (isUserSteer(message)) deferredHuman.push(message)
        else deferredOther.push(message)
      }
      if (deferredHuman.length) prependNextTurn(agent, deferredHuman)
      for (const message of deferredOther) agent.followup(message)
      return { ...decision, messages: [] }
    }

    if (!active && step === 1 && messages.length > 0 && messages.every(isSubagentDelivery) && !messages.some(m => coalescedIds.has(m.id)) && native.hasRunningChildren(agent)) {
      const sawMore = await waitQuietBatch(ctx, native, agent, signal)
      signal.throwIfAborted()
      if (sawMore) {
        const held = messages.slice()
        const claimedIds = new Set(held.map(msg => msg.id))
        prependNextStep(agent, held)
        if (typeof agent.inbox?.prepend === 'function') {
          for (const msg of decision.messages) {
            if (msg?.source?.kind !== 'agent-instructions' || claimedIds.has(msg.id)) continue
            if (agent.inbox.nextStep?.some(item => item.id === msg.id)) continue
            internalInboxIds.add(msg.id)
            try { agent.inbox.prepend('next-step', msg) } finally { internalInboxIds.delete(msg.id) }
          }
        }
        for (const msg of held) coalescedIds.add(msg.id)
        let stopStatus = () => {}
        let stopDisposed = () => {}
        const stopListeners = () => {
          pendingCleanups.delete(releaseHeld)
          stopStatus()
          stopDisposed()
        }
        const releaseHeld = () => {
          stopListeners()
          for (const msg of held) coalescedIds.delete(msg.id)
        }
        stopStatus = ctx.on('agent/status', ({ agent: target, status }) => {
          if (target !== agent || status !== 'idle') return
          stopListeners()
          queueMicrotask(() => {
            if (native.closing || ctx.agents.get(agent.id) !== agent) {
              for (const msg of held) coalescedIds.delete(msg.id)
              return
            }
            wakeIdleAgent(agent)
          })
        })
        stopDisposed = ctx.on('agent/disposed', ({ agent: target }) => {
          if (target !== agent) return
          releaseHeld()
        })
        pendingCleanups.add(releaseHeld)
        return { ...decision, messages: [] }
      }
    }

    const filtered = filterContextDecision(native, agent, turn, step, modelSelection.provider, decision)
    return maybeInjectDshFsSnapshot(native, agent, filtered, signal)
  }, { prepend: true }))

  const receipts = new WeakMap()
  disposers.push(ctx.on('tools/execute', async (exec, next) => {
    if (exec.name !== 'send_message' || !exec.agent) return next()
    const admitted = new Set()
    const stop = ctx.on('agent/inbox/inserted', ({ agent, message }) => {
      if ((parentRelay(agent, message) || (message.source?.kind === 'agent-message' && message.source.senderSessionId === exec.agent.id)) && isRoute(agent.model.current()?.provider)) {
        admitted.add(message.id)
      }
    })
    try {
      const result = await next()
      if (!result.isError && admitted.has(result.value?.messageId)) receipts.set(exec, result.value.messageId)
      return result
    } finally {
      stop()
    }
  }))

  disposers.push(ctx.on('tools/post-execute', async (exec, result, next) => {
    const decision = await next()
    const id = receipts.get(exec)
    if (!id || result.isError || result.value?.messageId !== id || decision.kind !== 'accept' || 'value' in decision || 'content' in decision) return decision
    const content = [{ type: 'text', text: `DSH accepted follow-up ${id} for ACP agent ${exec.arguments.agent}. It will deliver automatically on the target's next turn; wait for its reply instead of polling.` }]
    if (!exec.parent) return { ...decision, content }
    // external: nested DSH tool calls return the core {messageId} value; deferred context reaches the parent model.
    const notice = { id: randomUUID(), role: 'user', source: { kind: 'acp-delivery', form: 'notice', summary: 'ACP follow-up accepted by DSH' }, content }
    return { ...decision, additionalContexts: [...decision.additionalContexts ?? [], notice] }
  }))
}
