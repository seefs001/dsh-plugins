export const HUB_SERVER = 'hub'
export const ANCESTRY_DEPTH_MAX = 32

export function formatError(error) {
  return error?.message ?? String(error)
}

export function hasPendingInbox(agent) {
  const inbox = agent?.inbox
  if (!inbox) return false
  if (inbox.hasPending === true) return true
  return (inbox.nextTurn?.length ?? 0) > 0 || (inbox.nextStep?.length ?? 0) > 0
}

export function hasActiveSubagents(ctx, agent) {
  if (!agent || agent.session?.header?.origin === 'subagent') return false
  const subagents = ctx.get?.('subagents')
  if (typeof subagents?.capacityOf !== 'function') return false
  try {
    return (subagents.capacityOf(agent)?.running ?? 0) > 0
  } catch {
    return false
  }
}

export async function stopRun(ctx, sessionId) {
  const agent = ctx.agents.get(sessionId)
  if (!agent) return
  const controller = ctx.sessionController
  let queueError
  if (hasPendingInbox(agent)) {
    try {
      const state = await controller.state({ sessionId }, AbortSignal.timeout(5000))
      const removals = await Promise.allSettled((state.queue ?? []).map(({ id }) =>
        controller.updateQueue({ sessionId, itemId: id, action: { kind: 'remove' } })))
      queueError = removals.find(result => result.status === 'rejected')?.reason
    } catch (error) {
      queueError = error
    }
  }
  if (agent.status === 'running') await controller.cancel({ sessionId })
  if (hasActiveSubagents(ctx, agent)) await stopActiveSubagents(ctx, agent)
  if (hasPendingInbox(agent)) throw queueError ?? new Error('The run still has queued input')
  const deadline = Date.now() + 5000
  while (agent.status === 'running' || hasActiveSubagents(ctx, agent)) {
    if (Date.now() >= deadline) throw new Error('The run has not stopped yet')
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  if (hasPendingInbox(agent)) throw new Error('The run received new queued input')
}

export async function stopActiveSubagents(ctx, agent) {
  if (!agent || agent.session?.header?.origin === 'subagent') return
  const subagents = ctx.get?.('subagents')
  if (!subagents) return
  if (typeof subagents.drainDescendants === 'function') {
    await Promise.resolve(subagents.drainDescendants([agent])).catch(() => {})
    return
  }
  if (typeof subagents.listDescendants === 'function') {
    try {
      const descendants = await subagents.listDescendants(agent.id)
      for (const child of Array.isArray(descendants) ? descendants : []) {
        const childId = child?.sessionId ?? child?.id
        if (typeof childId !== 'string') continue
        if (typeof subagents.interruptByUser === 'function') subagents.interruptByUser(childId)
        else if (typeof subagents.interrupt === 'function') subagents.interrupt(childId, { kind: 'user' })
      }
    } catch {}
  }
}

export function resolveHubRunSessionId(ctx, store, requestOrSessionId) {
  const sid = typeof requestOrSessionId === 'string'
    ? requestOrSessionId
    : (requestOrSessionId?.agent?.session?.id ?? requestOrSessionId?.agent?.id)
  if (store === undefined || typeof sid !== 'string' || !sid) return undefined
  if (store.bySession(sid) !== undefined) return sid
  const visited = new Set([sid])
  const readHeader = id => ctx.agents?.get?.(id)?.session?.header ?? ctx.get?.('sessions')?.get?.(id)?.header
  let header = (typeof requestOrSessionId === 'object' ? requestOrSessionId?.agent?.session?.header : undefined) ?? readHeader(sid)
  for (let depth = 0; depth < ANCESTRY_DEPTH_MAX && header?.origin === 'subagent'; depth++) {
    const parentId = header.parentSession
    if (typeof parentId !== 'string' || visited.has(parentId)) return undefined
    if (store.bySession(parentId) !== undefined) return parentId
    visited.add(parentId)
    header = readHeader(parentId)
  }
  return undefined
}

export function sanitizeEnv(env) {
  const result = {}
  for (const [key, value] of Object.entries(env ?? {})) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || key.toUpperCase().startsWith('DSH_')) continue
    if (typeof value !== 'string' || value.includes('\0')) continue
    result[key] = value
  }
  return result
}

export function sanitizeHeaders(headers) {
  const result = {}
  for (const [key, value] of Object.entries(headers ?? {})) {
    if (typeof key !== 'string' || !key.trim() || key.includes('\0')) continue
    if (typeof value !== 'string' || value.includes('\0')) continue
    result[key] = value
  }
  return result
}

export function abortableSleep(ms, signal) {
  if (signal?.aborted) return Promise.resolve()
  return new Promise(resolve => {
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort)
      resolve()
    }, ms)
    timer.unref?.()
    signal?.addEventListener?.('abort', onAbort, { once: true })
  })
}
