import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import {
  AUTO_WAKE_POLICIES,
  buildWorkerFinalReply,
  cleanSingleLine,
  DEFAULT_INSPECT_EVENTS,
  DEFAULT_INSPECT_MAX_CHARS,
  DESK_COLORS,
  DESK_ID_RE,
  DESK_SCOPES,
  eventSeqOf,
  findDeskById,
  findFinalWorkerReplyIndex,
  formatWorkerInspectEvent,
  isArtifactId,
  MAX_DESKS,
  MAX_DISPATCH_DEPTH_CAP,
  MAX_INSPECT_EVENTS,
  MAX_INSPECT_MAX_CHARS,
  MAX_INSPECT_NEIGHBORS,
  MIN_INSPECT_MAX_CHARS,
  normalizeDesk,
  normalizeScheduleIds,
  parseSteerBehavior,
  parseWorkerReceipt,
  projectClaimOwners,
  redactWorkerInspectText,
  resolveActionStage,
  sanitizeDisplay,
  slugifyDeskId,
  staggeredNightlyCron,
} from '../state.js'
import {
  buildDecisionBrief,
  cleanOptStr,
  CosHttpError,
  isSessionNotFoundError,
  makeProjectKey,
  normalizeDecisionOptions,
  parseAutoShiftInput,
  parseDispatchDefaultsInput,
  parseModelSelectionInput,
  probeWorkerGitFact,
  PROMPT_TIMEOUT_MS,
  summarizeSessionEvent,
  WATCH_VALUES,
} from './parsers.js'

export function registerCosWorkerControl(cosRt) {
  const {
    ctx,
    store,
    consecutiveAutoRelaysByDesk,
    lastAutoRelayAtByDesk,
    lastQuietAtByDesk,
    dispatchTailByDesk,
    lastDispatchAtByDesk,
    inFlightDispatchCountByDesk,
    dispatchGuardTailByDesk,
    inFlightAutoShiftByDesk,
    deskMailWakeWindowByPair,
    pendingReceipts,
    activeTurnMode,
    workKeyBySession,
    idleKeyBySession,
  } = cosRt

  const liveInterruptSnapshot = (sessionId, agent) => {
    const idle = agent.status === 'idle'
    const start = !idle && (cosRt.turnStarts.get(sessionId)
      ?? agent.session?.snapshotEvents?.().findLast(ev => ev.type === 'turn/start')?.seq)
    const turnId = idle ? `${sessionId}:idle` : Number.isInteger(start) ? `${sessionId}:${start}` : null
    const inbox = agent.inbox
    const queue = Array.isArray(inbox?.nextTurn) && Array.isArray(inbox?.nextStep)
      ? [...inbox.nextTurn, ...inbox.nextStep] : null
    const queueCount = !queue || (!queue.length && inbox.hasPending) ? null : queue.length
    const queueToken = queueCount && turnId && queue.every(item => item?.id)
      ? cosRt.displayDigest([turnId, inbox.nextTurn.length, queue.map(item => [item.id, item.content])]) : null
    return { turnId, queueCount, queueToken, canStop: Boolean(turnId), idle }
  }

  const controllerInterruptSnapshot = async sessionId => {
    if (typeof ctx.sessionController?.state !== 'function') {
      throw new CosHttpError('Cannot verify the worker turn.', 409, 'cancel_unavailable')
    }
    const state = await ctx.sessionController.state({ sessionId }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
    const idle = !state.running
    const start = !idle && cosRt.turnStarts.get(sessionId)
    const turnId = Number.isInteger(start) ? `${sessionId}:${start}`
      : Number.isInteger(state.cursor) ? `${sessionId}:cursor:${state.cursor}` : null
    return {
      turnId, idle, canStop: Boolean(turnId) && typeof ctx.sessionController.cancel === 'function',
      queueCount: Array.isArray(state.queue) ? state.queue.length : null, queueToken: null,
    }
  }

  const interruptPreview = async sessionId => {
    try {
      const agent = ctx.get?.('agents')?.get?.(sessionId)
      if (typeof agent?.cancel === 'function') {
        const snap = liveInterruptSnapshot(sessionId, agent)
        if (snap.canStop) return snap
      }
      return await controllerInterruptSnapshot(sessionId)
    } catch {
      return { canStop: false, queueCount: null, queueToken: null, turnId: null }
    }
  }

  const stopWorker = async (sessionId, { ownerInitiated, expected, expectedTurnId, clearQueueToken }) => {
    const clear = !ownerInitiated || clearQueueToken != null
    const agent = ctx.get?.('agents')?.get?.(sessionId)
    const live = typeof agent?.cancel === 'function' ? liveInterruptSnapshot(sessionId, agent) : null
    const direct = live && (!expected || live.canStop)
    const snap = direct ? live : await controllerInterruptSnapshot(sessionId)
    if (expected && (!snap.canStop || !expectedTurnId || expectedTurnId !== snap.turnId)) {
      throw new CosHttpError('Worker turn changed. Review the session again.', 409, 'changed')
    }
    if (ownerInitiated && clear && (!snap.queueToken || snap.queueToken !== clearQueueToken)) {
      throw new CosHttpError('Pending messages changed. Review the queue again.', 409, 'changed')
    }
    if (!direct && (!snap.canStop || (clear && snap.queueCount !== 0))) {
      throw new CosHttpError('This session cannot stop and clear pending messages atomically.', 409, 'cancel_unavailable')
    }
    const receipt = { turnId: snap.turnId, clearedCount: clear ? snap.queueCount : 0 }
    try {
      const acpBridge = cosRt.getAcpWorkbenchBridge()
      const acpStop = typeof acpBridge?.stopSession === 'function'
        ? await acpBridge.stopSession({ sessionId }).catch(() => null)
        : null
      if (direct && (clear || !snap.idle)) {
        await agent.cancel({ kind: 'user' }, { keepInbox: !clear })
      } else if (!snap.idle) {
        await ctx.sessionController.cancel({ sessionId })
      }
      const wasActive = !snap.idle || acpStop?.wasActive === true
      return { ...receipt, stopStatus: wasActive ? 'stopped' : 'idle' }
    } catch (err) {
      if (isSessionNotFoundError(err) && !clear) return { ...receipt, stopStatus: 'idle' }
      return { turnId: snap.turnId, clearedCount: null, stopStatus: 'unknown' }
    }
  }

  const steerWorker = async (opts = {}, callerSessionId = null, internalOpts = {}) => {
    await cosRt.ensureReady()
    const tb = cosRt.getTaskBoard()
    if (!tb) throw new CosHttpError('dsh-task-board service is not active', 503, 'board_unavailable')
    const parsedBehavior = parseSteerBehavior(opts.behavior)
    if (!parsedBehavior.ok) {
      throw new CosHttpError(parsedBehavior.error, 400, 'invalid_behavior')
    }
    const behavior = parsedBehavior.behavior
    const message = typeof opts.message === 'string' ? opts.message.trim() : ''
    if (behavior !== 'interrupt' && !message) {
      throw new CosHttpError('message is required unless behavior is "interrupt"', 400, 'missing_message')
    }
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const callerMode = !internalOpts?.ownerInitiated && callerSessionId ? cosRt.getActiveTurnMode(callerSessionId) : null
    if (callerMode?.mode === 'reply-only') {
      throw new CosHttpError(
        'REPLY_ONLY: This turn runs without tools; worker steering is blocked.',
        403,
        'reply_only_blocked',
      )
    }
    if (callerMode?.mode === 'auto-relay') {
      throw new CosHttpError(
        'AUTO_RELAY_READONLY: Background relay turns cannot steer or interrupt workers.',
        403,
        'auto_relay_readonly',
      )
    }
    if (callerMode?.mode === 'loop') {
      throw new CosHttpError(
        'LOOP_GUARDRAIL_DENIED: Scheduled loop turns cannot steer or interrupt workers.',
        403,
        'loop_report_only',
      )
    }
    const cleanSid = typeof opts.sessionId === 'string' ? opts.sessionId.trim() : ''
    const rawTaskRef = opts.taskId ?? opts.task ?? opts.identifier
    const cleanTask = typeof rawTaskRef === 'string' ? rawTaskRef.trim() : ''
    if (!cleanSid && !cleanTask) {
      throw new CosHttpError('sessionId or taskId is required', 400, 'missing_target')
    }
    const dispatches = await store.getDispatches(targetDesk.id)
    const boardState = await tb.getState().catch(() => null)
    const matchedTaskInfo = cleanTask ? cosRt.resolveBoardTask(boardState, cleanTask) : null
    const cleanTaskLower = cleanTask.toLowerCase()
    let matchedDispatch = null
    for (let i = dispatches.length - 1; i >= 0; i -= 1) {
      const rec = dispatches[i]
      if (cleanSid && rec.sessionId !== cleanSid) continue
      if (cleanTask) {
        const matchesTask = matchedTaskInfo && rec.taskId
          ? rec.taskId === matchedTaskInfo.task.id
          : rec.taskId === cleanTask || rec.identifier?.toLowerCase() === cleanTaskLower
        if (!matchesTask) continue
      }
      matchedDispatch = rec
      break
    }
    if (opts.verifyDispatched !== false && !matchedDispatch) {
      throw new CosHttpError(
        'Target worker session/task is not in this desk dispatch whitelist',
        403,
        'worker_not_whitelisted',
        {
          deskId: targetDesk.id,
          ...(cleanSid ? { sessionId: cleanSid } : {}),
          ...(cleanTask ? { taskId: cleanTask } : {}),
        },
      )
    }
    const targetSessionId = cleanSid
      || matchedDispatch?.sessionId
      || (opts.verifyDispatched === false ? (matchedTaskInfo?.task?.primarySessionId ?? matchedTaskInfo?.task?.sessionIds?.[0] ?? '') : '')
    if (!targetSessionId) {
      throw new CosHttpError('No linked worker session found for task', 404, 'not_found')
    }
    const targetTaskId = matchedTaskInfo?.task?.id ?? matchedDispatch?.taskId ?? (cleanTask || '')
    const resolvedTaskInfo = targetTaskId && boardState ? cosRt.resolveBoardTask(boardState, targetTaskId) : matchedTaskInfo
    const targetIdentifier = resolvedTaskInfo?.identifier ?? matchedDispatch?.identifier ?? null
    if (internalOpts.expected && (targetSessionId !== internalOpts.expected.id
      || (internalOpts.expected.taskId && targetTaskId !== internalOpts.expected.taskId))) {
      throw new CosHttpError('Worker changed', 409, 'changed')
    }
    const archivedSet = new Set(ctx.get?.('workspaceRegistry')?.archivedSessionIds ?? [])
    if (archivedSet.has(targetSessionId)) {
      throw new CosHttpError('Target worker session is archived', 409, 'session_archived', { sessionId: targetSessionId })
    }
    const isPureInterrupt = behavior === 'interrupt' && !message
    const allowClosed = opts.allowClosed === true || (isPureInterrupt && opts.allowClosed !== false)
    if (!allowClosed && resolvedTaskInfo) {
      const category = resolvedTaskInfo.stage?.category ?? null
      if (category === 'completed' || category === 'cancelled') {
        throw new CosHttpError(
          `Cannot steer worker for closed task ${resolvedTaskInfo.identifier} (${category})`,
          409,
          'task_already_closed',
          { taskId: resolvedTaskInfo.task.id, identifier: resolvedTaskInfo.identifier, stageCategory: category },
        )
      }
    }

    const result = {
      ok: true,
      deskId: targetDesk.id,
      sessionId: targetSessionId,
      taskId: resolvedTaskInfo?.task?.id ?? (targetTaskId || null),
      identifier: targetIdentifier,
      ...workerDisplay(targetDesk, targetSessionId, resolvedTaskInfo?.task ?? matchedDispatch, targetIdentifier),
      behavior,
      prompted: false,
    }
    if (behavior === 'interrupt') {
      const prior = internalOpts.previous
      if (prior?.stopStatus) {
        if (!message || prior.sendStatus !== 'failed' || !['idle', 'stopped'].includes(prior.stopStatus)
          || prior.sessionId !== targetSessionId || prior.taskId !== result.taskId) {
          throw new CosHttpError('Check the previous interruption before retrying.', 409, 'changed')
        }
        result.stopStatus = prior.stopStatus
        result.clearedCount = prior.clearedCount
        result.turnId = prior.turnId
      } else {
        Object.assign(result, await stopWorker(targetSessionId, internalOpts))
      }
      result.cancelled = result.stopStatus === 'stopped'
      result.alreadyIdle = result.stopStatus === 'idle'
      result.sendStatus = 'skipped'
      if (result.stopStatus === 'unknown') {
        return { ...result, ok: false, error: 'Stop not confirmed. Inspect the worker before continuing.' }
      }
      if (!message) return result
    }
    if (behavior === 'steer') {
      const acpBridge = cosRt.getAcpWorkbenchBridge()
      if (typeof acpBridge?.steerSession === 'function') {
        const hasAcpBinding = Boolean(
          matchedDispatch?.acpProviderId
          || acpBridge.getSessionDiagnostics?.(targetSessionId),
        )
        if (hasAcpBinding) {
          const steerRes = await acpBridge.steerSession({ sessionId: targetSessionId, text: message })
            .catch(() => ({ ok: false, delivered: 'not_active' }))
          if (steerRes?.ok === true && steerRes.delivered === 'steered') {
            result.mode = 'steer'
            result.prompted = true
            result.acpDelivered = 'steered'
            return result
          }
          if (steerRes?.delivered === 'unsupported') {
            result.mode = 'queue'
            result.acpFallback = 'unsupported'
          } else {
            result.mode = 'steer'
            result.acpFallback = steerRes?.delivered || 'not_active'
          }
        }
      }
    }
    if (!result.mode) result.mode = behavior === 'steer' ? 'steer' : 'queue'
    try {
      const sent = await ctx.sessionController.prompt({
        requestId: randomUUID(),
        sessionId: targetSessionId,
        mode: result.mode,
        content: [{ type: 'text', text: message }],
      }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
      if (sent?.accepted !== true) throw sent?.error ?? new Error('Message acceptance not confirmed')
      result.prompted = true
      if (behavior === 'interrupt') result.sendStatus = 'queued'
    } catch (err) {
      if (behavior !== 'interrupt') throw err
      const rejected = isSessionNotFoundError(err)
        || ['session/agent-busy', 'session/writer-held'].includes(err?.code ?? err?.error?.code)
      result.ok = false
      result.sendStatus = rejected ? 'failed' : 'unknown'
      result.error = rejected ? 'Message rejected. Retry sending only.' : 'Delivery not confirmed. Inspect the worker before continuing.'
    }
    return result
  }

  const workerDisplay = (desk, sessionId, task, identifier) => {
    const taskId = task?.taskId ?? task?.id
    const common = {
      v: 1, title: task?.title, identifier, projectId: task?.projectId,
      deskId: desk.id, deskName: desk.name, capturedAt: Date.now(),
    }
    const display = sanitizeDisplay({ ...common, kind: 'worker', id: sessionId, taskId })
    return {
      ...(display.title !== undefined ? { title: display.title } : {}),
      display,
      ...(taskId ? { related: sanitizeDisplay({ ...common, kind: 'task', id: taskId }) } : {}),
    }
  }

  const inspectWorker = async ({
    sessionId,
    taskId,
    limit,
    includeFinalReply,
    includeGitFact,
    seq,
    before,
    after,
    maxChars,
  } = {}, callerSessionId = null) => {
    await cosRt.ensureReady()
    const targetDesk = cosRt.resolveTargetDesk({}, callerSessionId)
    const cleanSid = typeof sessionId === 'string' ? sessionId.trim() : ''
    const cleanTask = typeof taskId === 'string' ? taskId.trim() : ''
    if (!cleanSid && !cleanTask) {
      throw new CosHttpError('sessionId or taskId is required', 400, 'missing_target')
    }
    let targetSeq = null
    if (seq !== undefined && seq !== null) {
      if (typeof seq !== 'number' || !Number.isInteger(seq) || seq < 0) {
        throw new CosHttpError('seq must be a non-negative integer', 400, 'invalid_seq')
      }
      targetSeq = seq
    }
    let beforeCount = 0
    let afterCount = 0
    if ((before !== undefined && before !== null) || (after !== undefined && after !== null)) {
      if (targetSeq === null) {
        throw new CosHttpError('before and after require seq', 400, 'invalid_inspect_window')
      }
      if (before !== undefined && before !== null) {
        if (typeof before !== 'number' || !Number.isInteger(before) || before < 0 || before > MAX_INSPECT_NEIGHBORS) {
          throw new CosHttpError(`before must be an integer between 0 and ${MAX_INSPECT_NEIGHBORS}`, 400, 'invalid_inspect_window')
        }
        beforeCount = before
      }
      if (after !== undefined && after !== null) {
        if (typeof after !== 'number' || !Number.isInteger(after) || after < 0 || after > MAX_INSPECT_NEIGHBORS) {
          throw new CosHttpError(`after must be an integer between 0 and ${MAX_INSPECT_NEIGHBORS}`, 400, 'invalid_inspect_window')
        }
        afterCount = after
      }
    }
    let effectiveMaxChars = DEFAULT_INSPECT_MAX_CHARS
    if (maxChars !== undefined && maxChars !== null) {
      if (typeof maxChars !== 'number' || !Number.isInteger(maxChars) || maxChars < 1) {
        throw new CosHttpError('maxChars must be a positive integer', 400, 'invalid_max_chars')
      }
      effectiveMaxChars = Math.max(MIN_INSPECT_MAX_CHARS, Math.min(MAX_INSPECT_MAX_CHARS, maxChars))
    }
    const wantFinalReply = includeFinalReply === true
    const tb = cosRt.getTaskBoard()
    const [dispatches, board] = await Promise.all([
      store.getDispatches(targetDesk.id),
      tb ? tb.getState().catch(() => null) : null,
    ])
    const target = cosRt.resolveBoardTask(board, cleanTask)
    let match = null
    for (let i = dispatches.length - 1; i >= 0; i -= 1) {
      const rec = dispatches[i]
      if (cleanSid && rec.sessionId !== cleanSid) continue
      if (cleanTask && (target && rec.taskId
        ? target.task.id !== rec.taskId
        : rec.taskId !== cleanTask && rec.identifier?.toLowerCase() !== cleanTask.toLowerCase())) continue
      match = rec
      break
    }
    const unavailable = ({ hardDeny = false } = {}) => {
      const mode = cosRt.getActiveTurnMode(callerSessionId)
      if (hardDeny && mode?.mode === 'auto-relay') mode.hardDenied = true
      return 'Stop inspection. Do not retry, change workspace or read other logs. Use the task summary or request human review; worker outcome is unknown.'
    }
    if (!match) {
      throw new CosHttpError(
        `Target worker session/task is not in this desk dispatch whitelist. ${unavailable({ hardDeny: true })}`,
        403,
        'worker_not_whitelisted',
      )
    }

    const targetSid = match.sessionId
    const rawLimit = typeof limit === 'number' && Number.isFinite(limit) ? Math.floor(limit) : DEFAULT_INSPECT_EVENTS
    const maxEvents = Math.max(1, Math.min(MAX_INSPECT_EVENTS, rawLimit || DEFAULT_INSPECT_EVENTS))
    let events = null
    const liveAgent = ctx.get?.('agents')?.get?.(targetSid)
    if (typeof liveAgent?.session?.snapshotEvents === 'function') {
      events = liveAgent.session.snapshotEvents()
    }
    if (!Array.isArray(events)) {
      const liveSess = ctx.get?.('sessions')?.get?.(targetSid)
      if (typeof liveSess?.snapshotEvents === 'function') events = liveSess.snapshotEvents()
    }
    if (!Array.isArray(events)) {
      const sq = ctx.get?.('sessionQuery')
      if (typeof sq?.readSession === 'function') {
        const snap = await sq.readSession(targetSid).catch(() => null)
        if (Array.isArray(snap?.events)) events = snap.events
      }
    }
    if (!Array.isArray(events)) {
      return {
        ok: false, code: 'worker_history_unavailable', message: unavailable(),
        deskId: targetDesk.id, sessionId: targetSid, taskId: match.taskId,
        identifier: match.identifier, ...(match.title !== undefined ? { title: match.title } : {}),
        workerOutcome: 'unknown',
      }
    }
    const allEvents = events
    let toolCallsCount = 0
    let assistantMessagesCount = 0
    let turnsCount = 0
    let lastTurnEndReason = null
    for (const ev of allEvents) {
      if (!ev || typeof ev !== 'object') continue
      if (ev.type === 'tool/call') toolCallsCount += 1
      else if (ev.type === 'assistant/message') {
        assistantMessagesCount += 1
      } else if (ev.type === 'turn/start') turnsCount += 1
      else if (ev.type === 'turn/end') {
        const rk = ev.data?.reason?.kind ?? null
        const rm = ev.data?.reason?.message ?? ev.data?.reason?.detail ?? ev.data?.reason?.error?.message ?? null
        const safeRm = rm ? cleanSingleLine(redactWorkerInspectText(rm).text, 160) : ''
        lastTurnEndReason = rk ? { kind: rk, ...(safeRm ? { message: safeRm } : {}) } : null
      }
    }
    const liveDiag = cosRt.lifecycle.bus.getDiagnostics(targetSid)
    const effectiveToolCalls = Math.max(toolCallsCount, liveDiag.toolCallsCount)
    const effectiveAssistantMsgs = Math.max(assistantMessagesCount, liveDiag.assistantMessagesCount)
    const phase = effectiveToolCalls > 0 || effectiveAssistantMsgs > 0 ? 'running' : 'startup'
    const tailOffset = Math.max(0, allEvents.length - maxEvents)
    const recentEvents = allEvents.slice(tailOffset).map((ev, i) => summarizeSessionEvent(ev, tailOffset + i + 1))

    const finalReplyIdx = findFinalWorkerReplyIndex(allEvents)
    const finalReplySeq = finalReplyIdx >= 0 ? eventSeqOf(allEvents[finalReplyIdx], finalReplyIdx) : null
    const finalReply = wantFinalReply
      ? buildWorkerFinalReply(allEvents, { maxChars: effectiveMaxChars, index: finalReplyIdx })
      : undefined

    let inspectedEvent
    let neighbors
    if (targetSeq !== null) {
      let targetIdx = -1
      if (
        targetSeq < allEvents.length
        && allEvents[targetSeq]
        && typeof allEvents[targetSeq] === 'object'
        && eventSeqOf(allEvents[targetSeq], targetSeq) === targetSeq
      ) {
        targetIdx = targetSeq
      } else {
        targetIdx = allEvents.findIndex((ev, idx) => ev && typeof ev === 'object' && eventSeqOf(ev, idx) === targetSeq)
      }
      if (targetIdx < 0) {
        const rangeHint = allEvents.length > 0
          ? `seq range: ${eventSeqOf(allEvents[0], 0)}..${eventSeqOf(allEvents[allEvents.length - 1], allEvents.length - 1)}`
          : 'eventsCount: 0'
        throw new CosHttpError(
          `Event seq ${targetSeq} not found in worker session (${rangeHint})`,
          404,
          'event_not_found',
        )
      }
      inspectedEvent = formatWorkerInspectEvent(allEvents, targetIdx, { maxChars: effectiveMaxChars })
      if (beforeCount > 0 || afterCount > 0) {
        const beforeStart = Math.max(0, targetIdx - beforeCount)
        const beforeEvents = allEvents.slice(beforeStart, targetIdx)
          .map((ev, i) => summarizeSessionEvent(ev, beforeStart + i + 1))
        const afterStart = targetIdx + 1
        const afterEvents = allEvents.slice(afterStart, afterStart + afterCount)
          .map((ev, i) => summarizeSessionEvent(ev, afterStart + i + 1))
        neighbors = { before: beforeEvents, after: afterEvents }
      }
    }

    const current = cosRt.resolveBoardTask(board, match.taskId)
    const identifier = current?.identifier ?? match.identifier
    const rawRuntimeSnap = tb ? await tb.getRuntimeSnapshot().catch(() => null) : null
    const runtimeSnap = cosRt.augmentRuntimeSnapshotWithAcp(rawRuntimeSnap, dispatches)
    const acpBridge = cosRt.getAcpWorkbenchBridge()
    let acp = null
    if (acpBridge && typeof acpBridge.getSessionDiagnostics === 'function') {
      try {
        acp = acpBridge.getSessionDiagnostics(targetSid) ?? null
      } catch {
        acp = null
      }
    }
    const runtime = runtimeSnap?.sessions?.[targetSid] ?? null
    const gitFact = includeGitFact === true
      ? await probeWorkerGitFact(match.remoteWorktreePath || match.remoteCwd || match.cwd, match.baseHeadSha ?? null, match.executionTarget ?? null, {
        ctx,
        machineId: match.machineId ?? (match.bindingMode === 'dshd' ? match.targetHost : null),
        targetHost: match.targetHost ?? null,
        baseDirtyFingerprint: match.baseDirtyFingerprint ?? null,
      })
      : undefined
    const parsedFinalReceipt = finalReply?.text ? parseWorkerReceipt(finalReply.text) : null

    return {
      ok: true,
      deskId: targetDesk.id,
      sessionId: targetSid,
      taskId: match.taskId,
      identifier,
      ...workerDisplay(targetDesk, targetSid, current?.task ?? match, identifier),
      dispatch: match,
      phase,
      toolCallsCount: effectiveToolCalls,
      assistantMessagesCount: effectiveAssistantMsgs,
      turnsCount: Math.max(turnsCount, liveDiag.turnsCount),
      lastTurnEndReason,
      runtime,
      acp,
      ...(match.latestReceipt || parsedFinalReceipt ? { latestReceipt: match.latestReceipt ?? parsedFinalReceipt } : {}),
      ...(gitFact ? { gitFact } : {}),
      eventsCount: allEvents.length,
      finalReplySeq,
      recentEvents,
      ...(wantFinalReply ? { finalReply } : {}),
      ...(inspectedEvent ? { event: inspectedEvent } : {}),
      ...(neighbors ? { neighbors } : {}),
    }
  }

  const handleDesksAction = async body => {
    await cosRt.ensureReady()
    const action = String(body.action ?? '').trim()

    if (action === 'create') {
      if (cosRt.registry.desks.length >= MAX_DESKS) {
        throw new CosHttpError(`Desk limit reached (${MAX_DESKS})`, 400, 'desk_limit')
      }
      const rawName = typeof body.name === 'string' ? body.name.trim() : ''
      if (!rawName) throw new CosHttpError('Desk name is required', 400, 'missing_name')
      let id = ''
      if (typeof body.id === 'string' && body.id.trim()) {
        id = body.id.trim()
        if (!DESK_ID_RE.test(id)) throw new CosHttpError('Invalid desk id (lowercase alphanumeric, - or _)', 400, 'invalid_desk_id')
        if (cosRt.registry.desks.some(d => d.id === id)) throw new CosHttpError(`Desk "${id}" already exists`, 409, 'duplicate_desk_id')
      } else {
        const base = slugifyDeskId(rawName)
        id = base
        let n = 2
        while (cosRt.registry.desks.some(d => d.id === id)) {
          id = `${base}-${n}`
          n += 1
        }
      }

      const scope = DESK_SCOPES.includes(body.scope) ? body.scope : 'standalone'
      const requestedProjects = scope === 'projects' && Array.isArray(body.projectIds)
        ? [...new Set(body.projectIds.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim()))]
        : []

      const owners = projectClaimOwners(cosRt.registry)
      const conflicts = []
      for (const pid of requestedProjects) {
        const owner = owners.get(pid)
        if (owner) conflicts.push({ projectId: pid, ownerDeskId: owner.id, ownerDeskName: owner.name })
      }
      if (conflicts.length > 0 && body.transferOwnership !== true) {
        throw new CosHttpError(
          `Project(s) already claimed by another desk: ${conflicts.map(c => `${c.projectId} (${c.ownerDeskName})`).join(', ')}`,
          409,
          'project_already_claimed',
          { conflicts },
        )
      }

      const color = typeof body.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(body.color.trim())
        ? body.color.trim()
        : DESK_COLORS[cosRt.registry.desks.length % DESK_COLORS.length]
      let defaultProjectId = typeof body.defaultProjectId === 'string' && body.defaultProjectId.trim()
        ? body.defaultProjectId.trim()
        : (requestedProjects[0] ?? null)
      const finalProjectIds = [...requestedProjects]
      const customCwd = typeof body.cwd === 'string' && body.cwd.trim() ? body.cwd.trim() : null

      if (body.autoCreateProject === true) {
        const tb = cosRt.getTaskBoard()
        if (!tb) throw new CosHttpError('dsh-task-board service is not active', 503, 'board_unavailable')
        const boardState = await tb.getState()
        const existingKeys = new Set((boardState?.projects ?? []).map(p => p.key))
        const projKey = typeof body.projectKey === 'string' && body.projectKey.trim()
          ? body.projectKey.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
          : makeProjectKey(rawName, existingKeys)
        const projCwd = customCwd || store.deskDirOf(id)
        await mkdir(projCwd, { recursive: true })
        const createdProj = await tb.runOp({
          action: 'create_project',
          name: rawName,
          key: projKey,
          cwd: projCwd,
          color,
        }, { author: 'user' })
        const newProjId = createdProj?.result?.project?.id ?? null
        if (newProjId) {
          defaultProjectId = newProjId
          if (scope === 'projects' && !finalProjectIds.includes(newProjId)) {
            finalProjectIds.push(newProjId)
          }
        }
      }

      const defaultModelSelection = parseModelSelectionInput(body.defaultModelSelection, 'defaultModelSelection')
      const defaultWorkerModelSelection = parseModelSelectionInput(body.defaultWorkerModelSelection, 'defaultWorkerModelSelection')
      const fastWorkerModelSelection = parseModelSelectionInput(body.fastWorkerModelSelection, 'fastWorkerModelSelection')
      const decisionModelSelection = parseModelSelectionInput(body.decisionModelSelection, 'decisionModelSelection')
      const dispatchDefaults = parseDispatchDefaultsInput(body.dispatchDefaults)
      const autoShift = parseAutoShiftInput(body.autoShift)

      const newDesk = normalizeDesk({
        ...body,
        id,
        name: rawName,
        color,
        scope,
        projectIds: finalProjectIds,
        defaultProjectId,
        cwd: customCwd,
        ...(defaultModelSelection !== undefined ? { defaultModelSelection } : {}),
        ...(defaultWorkerModelSelection !== undefined ? { defaultWorkerModelSelection } : {}),
        ...(fastWorkerModelSelection !== undefined ? { fastWorkerModelSelection } : {}),
        ...(decisionModelSelection !== undefined ? { decisionModelSelection } : {}),
        ...(dispatchDefaults !== undefined ? { dispatchDefaults } : {}),
        ...(autoShift !== undefined ? { autoShift } : {}),
      }, id)

      const transferSet = new Set(conflicts.map(c => c.projectId))
      cosRt.registry = await store.updateRegistry(cur => ({
        ...cur,
        desks: [
          ...cur.desks.map(d => {
            if (transferSet.size === 0 || d.scope !== 'projects') return d
            const nextPids = d.projectIds.filter(pid => !transferSet.has(pid))
            return {
              ...d,
              projectIds: nextPids,
              defaultProjectId: nextPids.includes(d.defaultProjectId) ? d.defaultProjectId : (nextPids[0] ?? null),
            }
          }),
          newDesk,
        ],
      }))
      const saved = findDeskById(cosRt.registry, id)
      return { ok: true, desk: saved, registry: cosRt.registry }
    }

    if (action === 'update') {
      const targetId = String(body.deskId ?? body.id ?? '').trim()
      if (body.autoWakePolicy !== undefined && !AUTO_WAKE_POLICIES.includes(body.autoWakePolicy)) {
        throw new CosHttpError(`autoWakePolicy must be one of ${AUTO_WAKE_POLICIES.join(', ')}`, 400, 'invalid_policy')
      }
      if (body.maxDispatchDepth !== undefined) {
        const d = Number(body.maxDispatchDepth)
        if (!Number.isInteger(d) || d < 1 || d > MAX_DISPATCH_DEPTH_CAP) {
          throw new CosHttpError(`maxDispatchDepth must be between 1 and ${MAX_DISPATCH_DEPTH_CAP}`, 400, 'invalid_depth')
        }
      }
      const nextDefaultModel = parseModelSelectionInput(body.defaultModelSelection, 'defaultModelSelection')
      const nextDefaultWorkerModel = parseModelSelectionInput(body.defaultWorkerModelSelection, 'defaultWorkerModelSelection')
      const nextFastWorkerModel = parseModelSelectionInput(body.fastWorkerModelSelection, 'fastWorkerModelSelection')
      const nextDecisionModel = parseModelSelectionInput(body.decisionModelSelection, 'decisionModelSelection')

      let mergedDesk = null
      let prevDeskName = ''
      cosRt.registry = await store.updateRegistry(cur => {
        const existing = cur.desks.find(d => d.id === targetId)
        if (!existing) throw new CosHttpError(`Desk "${targetId}" not found`, 404, 'desk_not_found')
        prevDeskName = existing.name

        const nextScope = body.scope !== undefined && DESK_SCOPES.includes(body.scope) ? body.scope : existing.scope
        const nextProjects = nextScope === 'projects'
          ? (Array.isArray(body.projectIds)
            ? [...new Set(body.projectIds.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim()))]
            : existing.projectIds)
          : []

        const owners = projectClaimOwners(cur, existing.id)
        const conflicts = []
        for (const pid of nextProjects) {
          const owner = owners.get(pid)
          if (owner) conflicts.push({ projectId: pid, ownerDeskId: owner.id, ownerDeskName: owner.name })
        }
        if (conflicts.length > 0 && body.transferOwnership !== true) {
          throw new CosHttpError(
            `Project(s) already claimed by another desk: ${conflicts.map(c => `${c.projectId} (${c.ownerDeskName})`).join(', ')}`,
            409,
            'project_already_claimed',
            { conflicts },
          )
        }

        const nextDispatchDefaults = body.dispatchDefaults !== undefined
          ? parseDispatchDefaultsInput(body.dispatchDefaults, existing.dispatchDefaults)
          : existing.dispatchDefaults
        const nextAutoShift = body.autoShift !== undefined
          ? parseAutoShiftInput(body.autoShift, existing.autoShift)
          : existing.autoShift
        const nextScheduleIds = body.scheduleIds !== undefined
          ? normalizeScheduleIds(body.scheduleIds)
          : existing.scheduleIds

        mergedDesk = normalizeDesk({
          ...existing,
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.color !== undefined ? { color: body.color } : {}),
          scope: nextScope,
          projectIds: nextProjects,
          ...(body.defaultProjectId !== undefined ? { defaultProjectId: body.defaultProjectId } : {}),
          ...(body.cwd !== undefined ? { cwd: body.cwd } : {}),
          ...(body.focusPrompt !== undefined ? { focusPrompt: body.focusPrompt } : {}),
          ...(body.skillsHint !== undefined ? { skillsHint: body.skillsHint } : {}),
          ...(body.defaultRoleId !== undefined ? { defaultRoleId: body.defaultRoleId } : {}),
          ...(nextDefaultModel !== undefined ? { defaultModelSelection: nextDefaultModel } : {}),
          ...(nextDefaultWorkerModel !== undefined ? { defaultWorkerModelSelection: nextDefaultWorkerModel } : {}),
          ...(nextFastWorkerModel !== undefined ? { fastWorkerModelSelection: nextFastWorkerModel } : {}),
          ...(nextDecisionModel !== undefined ? { decisionModelSelection: nextDecisionModel } : {}),
          ...(body.autoWakePolicy !== undefined ? { autoWakePolicy: body.autoWakePolicy } : {}),
          ...(body.maxDispatchDepth !== undefined ? { maxDispatchDepth: Number(body.maxDispatchDepth) } : {}),
          ...(typeof body.foldSettledDispatched === 'boolean' ? { foldSettledDispatched: body.foldSettledDispatched } : {}),
          ...(typeof body.paused === 'boolean' ? { paused: body.paused } : {}),
          ...(body.nightlyTidyUp !== undefined ? { nightlyTidyUp: { ...existing.nightlyTidyUp, ...body.nightlyTidyUp } } : {}),
          ...(body.githubExpectedAccount !== undefined ? { githubExpectedAccount: body.githubExpectedAccount } : {}),
          dispatchDefaults: nextDispatchDefaults,
          autoShift: nextAutoShift,
          scheduleIds: nextScheduleIds,
        }, existing.id)

        const transferSet = new Set(conflicts.map(c => c.projectId))
        return {
          ...cur,
          desks: cur.desks.map(d => {
            if (d.id === existing.id) return mergedDesk
            if (transferSet.size > 0 && d.scope === 'projects') {
              const nextPids = d.projectIds.filter(pid => !transferSet.has(pid))
              return {
                ...d,
                projectIds: nextPids,
                defaultProjectId: nextPids.includes(d.defaultProjectId) ? d.defaultProjectId : (nextPids[0] ?? null),
              }
            }
            return d
          }),
        }
      })
      if (mergedDesk?.paused) cosRt.clearDeskAutoRelayTimer(mergedDesk.id)
      if (mergedDesk && prevDeskName && mergedDesk.name !== prevDeskName && mergedDesk.activeSessionId) {
        const prevPrefix = `总控 · ${cleanSingleLine(prevDeskName, 48) || mergedDesk.id}`
        await cosRt.ensureDeskSessionTitle(mergedDesk.activeSessionId, mergedDesk, { onlyIfPrefixMatches: prevPrefix })
      }
      cosRt.cachedFullState = null
      return { ok: true, desk: findDeskById(cosRt.registry, mergedDesk.id), registry: cosRt.registry }
    }

    if (action === 'pause') {
      const targetId = String(body.deskId ?? body.id ?? '').trim()
      const existing = cosRt.registry.desks.find(d => d.id === targetId)
      if (!existing) throw new CosHttpError(`Desk "${targetId}" not found`, 404, 'desk_not_found')
      const nextPaused = typeof body.paused === 'boolean' ? body.paused : !existing.paused
      cosRt.registry = await store.updateRegistry(cur => ({
        ...cur,
        desks: cur.desks.map(d => (d.id === existing.id ? { ...d, paused: nextPaused } : d)),
      }))
      if (nextPaused) cosRt.clearDeskAutoRelayTimer(existing.id)
      return { ok: true, desk: findDeskById(cosRt.registry, existing.id), registry: cosRt.registry }
    }

    if (action === 'delete') {
      const targetId = String(body.deskId ?? body.id ?? '').trim()
      const existing = cosRt.registry.desks.find(d => d.id === targetId)
      if (!existing) throw new CosHttpError(`Desk "${targetId}" not found`, 404, 'desk_not_found')
      if (cosRt.registry.desks.length <= 1) {
        throw new CosHttpError('Cannot delete the last remaining Chief of Staff desk', 400, 'cannot_delete_last_desk')
      }
      cosRt.clearDeskAutoRelayTimer(existing.id)
      consecutiveAutoRelaysByDesk.delete(existing.id)
      lastAutoRelayAtByDesk.delete(existing.id)
      lastQuietAtByDesk.delete(existing.id)
      dispatchTailByDesk.delete(existing.id)
      lastDispatchAtByDesk.delete(existing.id)
      inFlightDispatchCountByDesk.delete(existing.id)
      dispatchGuardTailByDesk.delete(existing.id)
      inFlightAutoShiftByDesk.delete(existing.id)
      cosRt.clearDeskRunDispatchCounts(existing.id)
      const schedSvc = ctx.get?.('schedule')
      if (typeof schedSvc?.edit === 'function') {
        for (const l of existing.loops ?? []) {
          if (l?.scheduleId) {
            await Promise.resolve(schedSvc.edit({ id: l.scheduleId, action: 'delete' })).catch(() => {})
          }
        }
      }
      for (const pairKey of deskMailWakeWindowByPair.keys()) {
        if (pairKey.startsWith(`${existing.id}->`) || pairKey.endsWith(`->${existing.id}`)) {
          deskMailWakeWindowByPair.delete(pairKey)
        }
      }
      const staleSids = [existing.activeSessionId, ...(existing.historySessionIds ?? [])].filter(Boolean)
      for (const sid of staleSids) {
        pendingReceipts.delete(sid)
        activeTurnMode.delete(sid)
        workKeyBySession.delete(sid)
        idleKeyBySession.delete(sid)
      }
      cosRt.registry = await store.updateRegistry(cur => {
        const remaining = cur.desks.filter(d => d.id !== existing.id)
        const nextDefault = cur.defaultDeskId === existing.id
          ? (remaining.find(d => d.scope === 'all')?.id ?? remaining[0].id)
          : cur.defaultDeskId
        return { ...cur, defaultDeskId: nextDefault, desks: remaining }
      })
      const archived = await store.archiveDeskDir(existing.id)
      if (existing.activeSessionId) {
        await cosRt.syncDeskSessionPin(null, existing.activeSessionId)
      }
      cosRt.cachedFullState = null
      cosRt.bumpRuntimeMetaRev()
      return { ok: true, deletedId: existing.id, archived, registry: cosRt.registry }
    }

    throw new CosHttpError(`Unsupported desks action "${action}"`, 400, 'unsupported_action')
  }

  const createLinkedArtifact = async (opts = {}, callerSessionId = null, exec) => {
    await cosRt.ensureReady()
    const targetDesk = cosRt.resolveTargetDesk({ deskId: opts.deskId }, callerSessionId)
    const title = typeof opts.title === 'string' ? opts.title.trim() : ''
    if (!title) throw new CosHttpError('title is required', 400, 'missing_title')
    const artifacts = cosRt.getArtifactsBridge()
    if (typeof artifacts?.submit !== 'function') {
      throw new CosHttpError('Enable dsh-artifacts to submit decision briefs for review.', 503, 'artifacts_unavailable')
    }
    const sessionId = callerSessionId || targetDesk.activeSessionId || undefined
    const options = normalizeDecisionOptions(opts.options)
    const created = await artifacts.submit({
      title,
      content: buildDecisionBrief({ ...opts, title }, targetDesk),
      decision: {
        prompt: opts.decisionPrompt, multiSelect: opts.multiSelect === true,
        options,
      },
      sessionId, taskId: opts.taskId ?? opts.linkedTaskId,
      ...(opts.txId ? { txId: opts.txId } : {}),
    }, exec)
    const artifactId = created?.id
    if (!isArtifactId(artifactId)) throw new CosHttpError('Invalid artifact ID returned by dsh-artifacts', 502, 'invalid_artifact_id')

    const linkedTask = created.linked?.id ?? null
    const related = linkedTask && sanitizeDisplay({
      v: 1, kind: 'task', id: linkedTask, identifier: created.linked.identifier,
      title: created.linked.title, capturedAt: Date.now(),
    })
    if (cosRt.extensions) {
      const recommendedOptionId = cleanOptStr(opts.recommendedOptionId, 48)
        || options.find(opt => opt.recommended)?.id
        || (options.length ? options[0].id : null)
      const summarySource = typeof opts.summary === 'string' && opts.summary.trim()
        ? opts.summary
        : (typeof opts.decisionPrompt === 'string' && opts.decisionPrompt.trim()
            ? opts.decisionPrompt
            : (typeof opts.body === 'string' ? opts.body : ''))
      await cosRt.extensions.createNeedsYouItem(targetDesk.id, {
        kind: 'decision',
        title,
        summary: cleanOptStr(summarySource, 4000) || `Decision brief submitted (${artifactId})`,
        options: options.map((opt, idx) => ({
          id: opt.id || `opt_${idx + 1}`,
          label: opt.title,
          ...(opt.description ? { summary: opt.description } : {}),
          ...(opt.recommended ? { recommended: true } : {}),
        })),
        recommendedOptionId,
        refs: {
          artifactId,
          ...(linkedTask ? { taskId: linkedTask } : {}),
          ...(created.linked?.identifier ? { identifier: created.linked.identifier } : {}),
          ...(sessionId ? { sessionId } : {}),
        },
        sourceKey: `artifact:${artifactId}`,
      }).catch(() => {})
    }
    return {
      ok: true,
      deskId: targetDesk.id,
      artifactId,
      title: created.title,
      url: created.url,
      rev: created.rev,
      reviewStatus: created.reviewStatus,
      display: sanitizeDisplay({
        v: 1, kind: 'artifact', id: artifactId, title: created.title, state: created.reviewStatus,
        deskId: targetDesk.id, deskName: targetDesk.name, capturedAt: Date.now(),
      }),
      ...(related ? { related } : {}),
      linkedTask,
    }
  }

  const runReplyOnlyWikiLint = async desk => {
    const [wikiIndex, pendingNotes] = await Promise.all([
      store.readWikiIndex(desk.id, desk.name),
      store.getWorkerNotes(desk.id, { limit: 12 }).catch(() => []),
    ])
    const notesBlock = pendingNotes.length > 0
      ? [
          '',
          `Pending worker-notes to synthesize (${pendingNotes.length}):`,
          ...pendingNotes.map(n => `- ${n.name}: ${n.title} — ${cleanSingleLine(n.preview, 200)}`),
        ]
      : []
    const prompt = [
      `You are running a tool-free (reply-only) Chief of Staff Wiki Tidy-up for desk "${desk.name}" (${desk.id}).`,
      'All inputs are provided below. Do NOT invoke any tools.',
      'Return ONLY a JSON object: {"ops":[{"op":"superseded"|"update"|"add","line":1,"hash":"abcd","text":"...","note":"..."}]}',
      'Rules: never retire/remove lines tagged [keep]; use superseded instead of retire; never semantically replace a line via update; every added entry must include a YYYY-MM-DD date.',
      ...notesBlock,
      '',
      'Current wiki/index.md (line#hash):',
      wikiIndex.numbered,
    ].join('\n')
    return {
      ok: true,
      deskId: desk.id,
      mode: 'reply-only',
      rev: wikiIndex.rev,
      cron: desk.nightlyTidyUp?.cron ?? staggeredNightlyCron(desk.id),
      numberedIndex: wikiIndex.numbered,
      pendingWorkerNotes: pendingNotes,
      promptPreview: prompt,
    }
  }

  const executeTaskAction = async (body, callerSessionId = null, expected) => {
    await cosRt.ensureReady()
    const tb = cosRt.getTaskBoard()
    if (!tb) throw new CosHttpError('Task Board is unavailable', 503, 'board_unavailable')
    const targetDesk = cosRt.resolveTargetDesk(body, callerSessionId)
    const action = typeof body.action === 'string' ? body.action.trim() : ''
    const dismissRelatedInbox = async (taskId, sessionId, includeRetro = false, acknowledge = false) => {
      const inbox = await store.getInbox(targetDesk.id)
      const ids = inbox
        .filter(e => !e.dismissedAt
          && (includeRetro || e.kind !== 'retro_candidate')
          && (acknowledge && sessionId
            ? e.sessionId === sessionId && (!taskId || e.taskId === taskId)
            : ((taskId && e.taskId === taskId) || (sessionId && e.sessionId === sessionId))))
        .map(e => e.id)
      if (ids.length > 0) await store.markInboxConsumed(targetDesk.id, ids, { dismiss: true, acknowledge })
    }

    if (action === 'mark_done' || action === 'cancel_task' || action === 'set_stage') {
      const taskRef = typeof body.taskId === 'string' && body.taskId.trim()
        ? body.taskId.trim()
        : (typeof body.identifier === 'string' ? body.identifier.trim() : '')
      if (!taskRef) throw new CosHttpError('taskId is required', 400, 'invalid_task_id')
      const boardState = await tb.getState()
      const match = cosRt.resolveBoardTask(boardState, taskRef)
      if (!match) throw new CosHttpError(`Task "${taskRef}" not found`, 404, 'task_not_found')
      const { task, identifier } = match
      const targetStage = resolveActionStage({ ...body, op: action }, task, boardState.stages ?? [])
      if (!targetStage) throw new CosHttpError('Target stage not found for project', 400, 'stage_not_found')
      if (expected && (task.id !== expected.id || task.projectId !== expected.projectId
        || task.statusId !== expected.statusId || targetStage.id !== expected.targetStatusId)) {
        throw new CosHttpError('Task or stage changed', 409, 'changed')
      }
      if (task.statusId !== targetStage.id) {
        await tb.runOp({ action: 'update_task', taskId: task.id, statusId: targetStage.id }, { actor: 'chief-of-staff-ui' })
      }
      if (targetStage.category === 'completed' || targetStage.category === 'cancelled') {
        for (const sid of Array.isArray(task.sessionIds) ? task.sessionIds : []) {
          tb.acknowledgeSession?.(sid)
          await store.markDispatchSettled(targetDesk.id, sid)
        }
        await dismissRelatedInbox(task.id, null, false)
      }
      cosRt.bumpRuntimeMetaRev()
      cosRt.cachedFullState = null
      return {
        ok: true,
        deskId: targetDesk.id,
        taskId: task.id,
        identifier,
        alreadyAtTarget: task.statusId === targetStage.id,
        title: task.title,
        statusId: targetStage.id,
        stage: targetStage.name,
        category: targetStage.category,
      }
    }

    if (action === 'acknowledge') {
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
      const taskId = typeof body.taskId === 'string' ? body.taskId.trim() : ''
      if (!sessionId && !taskId) throw new CosHttpError('sessionId or taskId is required', 400, 'invalid_target')
      if (sessionId) tb.acknowledgeSession?.(sessionId)
      await dismissRelatedInbox(taskId || null, sessionId || null, false, true)
      cosRt.bumpRuntimeMetaRev()
      cosRt.cachedFullState = null
      return { ok: true, deskId: targetDesk.id, sessionId: sessionId || null, taskId: taskId || null }
    }

    if (action === 'delete_task') {
      const taskId = typeof body.taskId === 'string' ? body.taskId.trim() : ''
      if (!taskId) throw new CosHttpError('taskId is required', 400, 'invalid_task_id')
      await tb.runOp({ action: 'delete_task', taskId }, { actor: 'chief-of-staff-ui' })
      await dismissRelatedInbox(taskId, null, true)
      cosRt.bumpRuntimeMetaRev()
      cosRt.cachedFullState = null
      return { ok: true, deskId: targetDesk.id, taskId }
    }

    if (action === 'run_routine') {
      const routineId = typeof body.routineId === 'string' ? body.routineId.trim() : ''
      if (!routineId) throw new CosHttpError('routineId is required', 400, 'invalid_routine_id')
      if (body.autoStart !== undefined && typeof body.autoStart !== 'boolean') {
        throw new CosHttpError('autoStart must be boolean', 400, 'invalid_auto_start')
      }
      if (body.watch !== undefined && !WATCH_VALUES.includes(body.watch)) {
        throw new CosHttpError('watch must be inbox or notify', 400, 'invalid_watch')
      }
      const opRes = await tb.runOp({ action: 'run_routine', routineId }, { actor: 'chief-of-staff-ui' })
      cosRt.bumpRuntimeMetaRev()
      cosRt.cachedFullState = null
      const result = opRes?.result ?? opRes
      if (!result?.task?.id) throw new CosHttpError('Routine did not return a task', 502, 'routine_task_missing')
      let worker
      let startError
      if (body.autoStart && !result.autoStarted && !result.autoStartError) {
        try {
          worker = await cosRt.dispatchTask({
            deskId: targetDesk.id,
            taskId: result.task.id,
            watch: body.watch,
            ...(result.routine?.useWorktree ? { useWorktree: true } : {}),
            ...(result.routine?.modelSelection ? { modelSelection: result.routine.modelSelection } : {}),
          }, callerSessionId, { ownerInitiated: true })
        } catch (err) {
          startError = err.code ?? 'dispatch_failed'
        }
      }
      return {
        ok: true,
        deskId: targetDesk.id,
        routineId,
        title: result.routine?.title,
        taskId: result.task.id,
        taskTitle: result.task.title,
        identifier: result.identifier ?? null,
        sessionId: worker?.sessionId ?? result.sessionId ?? null,
        autoStarted: Boolean(worker) || result.autoStarted === true,
        autoStartError: Boolean(startError || result.autoStartError),
        ...(startError ? { code: startError } : {}),
        ...(worker ? { watch: worker.watch } : {}),
      }
    }

    throw new CosHttpError(`Unsupported task action "${action}"`, 400, 'unsupported_action')
  }

  Object.assign(cosRt, {
    createLinkedArtifact,
    executeTaskAction,
    handleDesksAction,
    inspectWorker,
    interruptPreview,
    runReplyOnlyWikiLint,
    steerWorker,
  })
}
