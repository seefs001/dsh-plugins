import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, resolve as resolvePath, sep } from 'node:path'
import { evaluateWorkerCompletionWithDecisionModel } from '../decision-model.js'
import { setBoundedMap } from '../session-lifecycle.js'
import {
  AUTO_WAKE_DEBOUNCE_MS,
  AUTO_WAKE_MAX_CONSECUTIVE,
  BOT_QUIET_MARKER,
  buildWorkerFinalReply,
  capabilitiesForGrantTier,
  cleanSingleLine,
  evaluateAutoDoneEligibility,
  eventSeqOf,
  fenceQuotedText,
  findDeskByActiveSession,
  findFinalWorkerReplyIndex,
  formatRelayWorkerUpdateBlock,
  normalizeDispatchDefaults,
  parseWorkerReceipt,
  READ_ONLY_WORKER_DENIED_TOOLS,
  resolveDeskForEvent,
  resolveEffectiveGrantTier,
  shortHash,
  shouldQueueRetro,
  stripReadInlineSelectors,
  workerEvidence,
} from '../state.js'
import {
  AUTO_RELAY_SOURCE_KIND,
  cleanOptStr,
  DEDUPE_LIMIT,
  deepFreeze,
  probeWorkerGitFact,
  PROMPT_TIMEOUT_MS,
} from './parsers.js'
import { gcDoneRemoteWorktree } from './remote-daemon.js'

export function registerCosRelayEvents(cosRt) {
  const {
    ctx,
    store,
    consecutiveAutoRelaysByDesk,
    lastAutoRelayAtByDesk,
    pendingTurnModesByRpcId,
    autoRelayReasonsByDesk,
    autoRelayTimersByDesk,
    deferredAcpSettlements,
    activeAcpInteractionsBySession,
  } = cosRt

  const enqueueNoticeMessage = async (sessionId, text, source, { requestId = randomUUID() } = {}) => {
    let agent = ctx.get?.('agents')?.get?.(sessionId) ?? null
    if (!agent && typeof ctx.sessionController?.resolveAgent === 'function') {
      const resolved = await ctx.sessionController.resolveAgent(sessionId).catch(() => null)
      if (resolved && !('error' in resolved)) agent = resolved.agent ?? resolved
    }
    if (agent && typeof agent.followup === 'function') {
      const message = deepFreeze({
        id: randomUUID(),
        role: 'user',
        content: [{ type: 'text', text }],
        source: { ...source, rpcId: requestId },
      })
      agent.followup(message)
      await Promise.resolve(ctx.get?.('sessions')?.flush?.(agent.session)).catch(() => {})
      return { accepted: true }
    }
    return ctx.sessionController.prompt({
      requestId,
      sessionId,
      mode: 'queue',
      content: [{ type: 'text', text }],
      source,
    }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
  }

  const runAutoRelay = async (deskId, reasons) => {
    if (cosRt.closed) return
    await cosRt.ensureReady()
    const desk = cosRt.registry.desks.find(d => d.id === deskId)
    if (!desk || desk.paused) return
    const sid = desk.activeSessionId
    if (!sid || desk.autoWakePolicy === 'passive_only') return
    const [inbox, records] = await Promise.all([store.getInbox(desk.id), store.getDispatches(desk.id)])
    const ids = new Set(reasons)
    const curCount = consecutiveAutoRelaysByDesk.get(desk.id) ?? 0
    const candidates = cosRt.visibleWorkerInbox(desk.id, inbox, records)
      .filter(e => ids.has(e.id) && !e.dismissedAt && !e.consumedAt)
    let batch = candidates
    if (curCount >= AUTO_WAKE_MAX_CONSECUTIVE) {
      const priorWorkers = new Set(inbox.filter(e => e.kind === 'turn_ready'
        && e.relayOutcome !== 'not_requested' && e.relayOutcome !== 'queued').map(e => e.sessionId))
      const watched = candidates.filter(e => e.relayOutcome === 'queued')
      batch = watched.filter(e => !priorWorkers.has(e.sessionId))
      const blocked = watched.filter(e => priorWorkers.has(e.sessionId))
      if (blocked.length) await store.markWorkerRelay(desk.id, blocked.map(e => e.id), { relayOutcome: 'denied' })
    }
    if (!batch.length || cosRt.closed || !cosRt.registry.desks.some(d => d.id === desk.id && d.activeSessionId === sid && !d.paused && d.autoWakePolicy !== 'passive_only')) return
    const deliveredInboxIds = batch.map(e => e.id)
    const blockLines = []
    let usedChars = 0
    const MAX_RELAY_UPDATES_CHARS = 3200
    for (const e of batch.slice(-6)) {
      const formatted = formatRelayWorkerUpdateBlock(e) || `- ${e.summary}`
      if (usedChars > 0 && usedChars + formatted.length > MAX_RELAY_UPDATES_CHARS) break
      blockLines.push(formatted)
      usedChars += formatted.length + 1
    }
    if (batch.length > 6) blockLines.unshift(`${batch.length - 6} more updates in cos_overview.`)
    const hasTerminalReceipts = batch.some(e => typeof e.terminalReceipt === 'string' && e.terminalReceipt.trim())
    const promptText = [
      `[Chief of Staff Background Relay: ${desk.name} (${desk.id})]`,
      'Recent worker updates arrived for this desk (structured receipts, host git facts, and auto-stage transitions are host-verified when shown):',
      fenceQuotedText(blockLines.join('\n'), 'worker-updates'),
      hasTerminalReceipts
        ? `Consume the structured receipts and host facts directly without redundant cos_worker_inspect calls. An owner-approved push or restart action completed: do NOT reply with \`${BOT_QUIET_MARKER}\`; emit a concise 1-line terminal receipt containing the commit SHA (plus any exception or owner choice).`
        : `Consume the structured receipts and host facts directly without redundant cos_worker_inspect calls. Reply in 1-2 sentences with only the outcome and any decision-relevant exception or owner choice (omit routine check/file lists and do not repeat action-card items in prose). If nothing needs the user right now, reply with exact \`${BOT_QUIET_MARKER}\`.`,
      'Read-only relay. Do not control workers or write files. Only if a receipt is missing/conflicted or an anomaly is flagged, you may run at most 1-2 bounded read-only checks (cos_worker_inspect with includeGitFact: true, board_read, cos_wiki index/read/notes, or scoped read/grep within this batch worker cwd). Stop on any denial: report the card summary or request human review, never chase logs or change workspace. A missing receipt or a failed relay is not a worker failure.',
    ].join('\n')
    const requestId = randomUUID()
    cosRt.registerPendingTurnMode(requestId, sid, 'auto-relay', desk.id, {
      deliveredInboxIds,
      requireTerminalReceipt: hasTerminalReceipts,
    })
    if (curCount < AUTO_WAKE_MAX_CONSECUTIVE) consecutiveAutoRelaysByDesk.set(desk.id, curCount + 1)
    lastAutoRelayAtByDesk.set(desk.id, Date.now())
    cosRt.bumpRuntimeMetaRev()
    try {
      await store.markWorkerRelay(desk.id, deliveredInboxIds, { relayOutcome: 'pending' })
      const accepted = await enqueueNoticeMessage(
        sid,
        promptText,
        { kind: AUTO_RELAY_SOURCE_KIND, form: 'notice', summary: `Background relay (${desk.name})` },
        { requestId },
      )
      if (accepted?.accepted === false || accepted?.error) throw new Error('Relay prompt rejected')
    } catch (err) {
      pendingTurnModesByRpcId.delete(requestId)
      await store.markWorkerRelay(desk.id, deliveredInboxIds, { relayOutcome: 'failed' })
      ctx.logger?.warn?.(`chief-of-staff: auto-relay prompt failed (${desk.id}): ${err?.message ?? err}`)
    }
  }

  function scheduleAutoRelay(desk, entryId, watched = false) {
    if (cosRt.closed || !desk || desk.paused) return
    if (!desk.activeSessionId || desk.autoWakePolicy === 'passive_only') return
    if (!watched && (consecutiveAutoRelaysByDesk.get(desk.id) ?? 0) >= AUTO_WAKE_MAX_CONSECUTIVE) return
    const list = autoRelayReasonsByDesk.get(desk.id) ?? []
    list.push(entryId)
    autoRelayReasonsByDesk.set(desk.id, list)
    const existingTimer = autoRelayTimersByDesk.get(desk.id)
    if (existingTimer) clearTimeout(existingTimer)
    const timer = setTimeout(() => {
      autoRelayTimersByDesk.delete(desk.id)
      cosRt.bumpRuntimeMetaRev()
      const batch = (autoRelayReasonsByDesk.get(desk.id) ?? []).splice(0)
      autoRelayReasonsByDesk.delete(desk.id)
      if (batch.length > 0) {
        runAutoRelay(desk.id, batch).catch(err => {
          ctx.logger?.warn?.(`chief-of-staff: auto-relay failed (${desk.id}): ${err?.message ?? err}`)
        })
      }
    }, AUTO_WAKE_DEBOUNCE_MS)
    timer.unref?.()
    autoRelayTimersByDesk.set(desk.id, timer)
    cosRt.bumpRuntimeMetaRev()
  }

  const readWorkerEventsSnapshot = async targetSid => {
    if (!targetSid) return null
    const liveAgent = ctx.get?.('agents')?.get?.(targetSid)
    if (typeof liveAgent?.session?.snapshotEvents === 'function') {
      const evs = liveAgent.session.snapshotEvents()
      if (Array.isArray(evs)) return evs
    }
    const liveSess = ctx.get?.('sessions')?.get?.(targetSid)
    if (typeof liveSess?.snapshotEvents === 'function') {
      const evs = liveSess.snapshotEvents()
      if (Array.isArray(evs)) return evs
    }
    const sq = ctx.get?.('sessionQuery')
    if (typeof sq?.readSession === 'function') {
      const snap = await sq.readSession(targetSid).catch(() => null)
      if (Array.isArray(snap?.events)) return snap.events
    }
    return null
  }

  const isWorkerNotesTarget = (deskId, rawPath) => {
    if (!deskId || typeof rawPath !== 'string' || !rawPath.trim()) return false
    const stripped = stripReadInlineSelectors(rawPath).trim()
    const expanded = stripped.startsWith('~/') || stripped === '~'
      ? join(homedir(), stripped.slice(2))
      : stripped
    const notesDir = resolvePath(store.deskWorkerNotesDir(deskId))
    const candidate = isAbsolute(expanded) ? resolvePath(expanded) : null
    if (!candidate) return false
    const rel = relative(notesDir, candidate)
    return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
  }

  const isSessionScratchTarget = async (sessionId, rawPath) => {
    const seg = cosRt.safeSessionSegment(sessionId)
    if (!seg || typeof rawPath !== 'string' || !rawPath.trim() || rawPath.includes('\0')) return false
    const stripped = stripReadInlineSelectors(rawPath).trim()
    const expanded = stripped.startsWith('~/') || stripped === '~'
      ? join(homedir(), stripped.slice(2))
      : stripped
    if (!isAbsolute(expanded)) return false
    const dshHomeRoot = resolvePath(store.boardRoot, '..', '..')
    const scratchDir = await cosRt.canonicalizeNearestPath(join(dshHomeRoot, 'run', seg, 'scratch'))
    const candidate = await cosRt.canonicalizeNearestPath(expanded)
    if (!scratchDir || !candidate) return false
    const rel = relative(scratchDir, candidate)
    return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)
  }

  const collectWorkerCompletionSnapshot = async ({ desk, dispatch, sessionId, boardState, task, payload }) => {
    const events = sessionId ? await readWorkerEventsSnapshot(sessionId) : null
    let finalReply = null
    let finalReplySeq = null
    let parsedReceipt = null
    let replySnippet = null
    let lastTurnEndReason = null
    let mutatingToolCallsCount = 0
    if (Array.isArray(events) && events.length > 0) {
      const idx = findFinalWorkerReplyIndex(events)
      if (idx >= 0) {
        finalReplySeq = eventSeqOf(events[idx], idx)
        finalReply = buildWorkerFinalReply(events, { maxChars: 4000, index: idx })
        if (finalReply?.text) {
          parsedReceipt = parseWorkerReceipt(finalReply.text)
          if (!parsedReceipt) {
            replySnippet = cleanSingleLine(finalReply.text, 360)
          }
        }
      }
      const failedCallIds = new Set()
      for (const ev of events) {
        if (!ev || typeof ev !== 'object' || ev.type !== 'tool/result') continue
        const callId = typeof ev.data?.callId === 'string' ? ev.data.callId : (typeof ev.data?.id === 'string' ? ev.data.id : '')
        if (!callId) continue
        if (ev.data?.isError === true || ev.data?.denied === true || Boolean(ev.data?.error)) {
          failedCallIds.add(callId)
        }
      }
      for (const ev of events) {
        if (!ev || typeof ev !== 'object') continue
        if (ev.type === 'turn/end') {
          const rk = ev.data?.reason?.kind ?? null
          if (rk) lastTurnEndReason = { kind: rk }
        } else if (ev.type === 'tool/call') {
          const tName = typeof ev.data?.name === 'string' ? ev.data.name.trim() : ''
          if (READ_ONLY_WORKER_DENIED_TOOLS.has(tName)) {
            const callId = typeof ev.data?.callId === 'string' ? ev.data.callId : (typeof ev.data?.id === 'string' ? ev.data.id : '')
            if (callId && failedCallIds.has(callId)) continue
            const rawArgs = ev.data?.arguments ?? ev.data?.args
            let argObj = rawArgs && typeof rawArgs === 'object' ? rawArgs : null
            if (!argObj && typeof rawArgs === 'string' && rawArgs.trim().startsWith('{')) {
              try { argObj = JSON.parse(rawArgs) } catch {}
            }
            const targetPath = String(argObj?.path ?? argObj?.file_path ?? argObj?.filePath ?? argObj?.file ?? '')
            if (tName !== 'board_write' && (isWorkerNotesTarget(desk.id, targetPath) || await isSessionScratchTarget(sessionId, targetPath))) {
              continue
            }
            mutatingToolCallsCount += 1
          }
        }
      }
    }

    const gitFact = dispatch
      ? await probeWorkerGitFact(dispatch.remoteWorktreePath || dispatch.remoteCwd || dispatch.cwd, dispatch.baseHeadSha ?? null, dispatch.executionTarget ?? null, {
        ctx,
        machineId: dispatch.machineId ?? (dispatch.bindingMode === 'dshd' ? dispatch.targetHost : null),
        targetHost: dispatch.targetHost ?? null,
        baseDirtyFingerprint: dispatch.baseDirtyFingerprint ?? null,
      })
      : null

    const effectiveGrantTier = dispatch
      ? resolveEffectiveGrantTier({ grantTier: dispatch.grantTier ?? null, writePaths: dispatch.writePaths })
      : null
    const cardReceiptRequired = dispatch
      ? capabilitiesForGrantTier(effectiveGrantTier, dispatch.grantMeta ?? {}).includes('card_receipt')
      : true

    let cardReceipt = 'unknown'
    if (dispatch && !cardReceiptRequired) {
      cardReceipt = 'not_required'
    } else if (dispatch && (task || typeof payload?.taskRev === 'number')) {
      const curRev = typeof task?.version === 'number' ? task.version : payload?.taskRev
      const curNotes = Array.isArray(task?.notes) ? task.notes.length : payload?.noteCount
      const curEvs = Array.isArray(task?.evidences) ? task.evidences.length : payload?.evidenceCount
      const hasBoundRev = typeof dispatch.boundTaskRev === 'number'
      const hasBoundNotes = typeof dispatch.boundNoteCount === 'number'
      const hasBoundEvs = typeof dispatch.boundEvidenceCount === 'number'
      if (hasBoundRev || hasBoundNotes || hasBoundEvs) {
        const progressed = (hasBoundRev && typeof curRev === 'number' && curRev > dispatch.boundTaskRev)
          || (hasBoundNotes && typeof curNotes === 'number' && curNotes > dispatch.boundNoteCount)
          || (hasBoundEvs && typeof curEvs === 'number' && curEvs > dispatch.boundEvidenceCount)
        cardReceipt = progressed ? 'present' : 'missing'
      }
    }

    return {
      finalReply,
      finalReplySeq,
      parsedReceipt,
      replySnippet,
      lastTurnEndReason,
      mutatingToolCallsCount,
      gitFact,
      cardReceipt,
      boardState,
    }
  }

  const inFlightBoardStateKeys = new Set()

  const handleBoardStateChanged = async payload => {
    if (cosRt.closed || !payload || typeof payload !== 'object') return
    const syncNextState = payload.next?.state ?? ''
    const syncSid = payload.sessionId ?? ''
    const syncTaskId = payload.taskId ?? ''
    const syncReason = syncNextState === 'needs_attention' ? (payload.attentionReason ?? payload.next?.reason ?? '') : ''
    const syncEpoch = payload.turnEpoch ?? payload.epoch ?? payload.ts ?? ''
    const syncKey = `sync:${syncSid}:${syncTaskId}:${syncNextState}:${syncReason}:${syncEpoch}`
    if (inFlightBoardStateKeys.has(syncKey)) return
    inFlightBoardStateKeys.add(syncKey)
    let resolvedKey = null
    try {
      await cosRt.ensureReady()
      const sid = payload.sessionId ?? ''
      if (sid && findDeskByActiveSession(cosRt.registry, sid)) return
      const nextState = payload.next?.state ?? ''
      if (nextState !== 'needs_attention' && nextState !== 'ready') return
      if (nextState === 'ready' && sid && cosRt.hasAcpPendingBackgroundWork(sid)) {
        const prev = deferredAcpSettlements.get(sid) ?? {}
        setBoundedMap(deferredAcpSettlements, sid, { ...prev, statePayload: payload }, DEDUPE_LIMIT)
        return
      }

      const targetDesk = resolveDeskForEvent(cosRt.registry, {
        deskId: payload.deskId ?? null,
        projectId: payload.projectId ?? null,
      })
      if (!targetDesk) return

      const dispatches = await store.getDispatches(targetDesk.id)
      const deskDispatched = cosRt.dispatchFor(dispatches, targetDesk.id, payload)
      const attentionReason = nextState === 'needs_attention' ? payload.attentionReason ?? payload.next?.reason ?? null : null
      const turnKey = cosRt.workerTurnKey(targetDesk.id, deskDispatched, payload)
      const dedupeKey = `board:${turnKey}:${nextState}:${attentionReason ?? ''}`
      if (inFlightBoardStateKeys.has(dedupeKey)) return
      resolvedKey = dedupeKey
      inFlightBoardStateKeys.add(resolvedKey)

    const tb = cosRt.getTaskBoard()
    let boardState = null
    let taskInfo = null
    if (tb && (payload.taskId || deskDispatched?.taskId)) {
      boardState = await Promise.resolve(tb.getState()).catch(() => null)
      taskInfo = cosRt.resolveBoardTask(boardState, payload.taskId ?? deskDispatched?.taskId)
    }
    let stageCategory = typeof payload.stageCategory === 'string'
      ? payload.stageCategory
      : (taskInfo?.stage?.category ?? null)
    const isClosedTask = stageCategory === 'completed' || stageCategory === 'cancelled'
    if (isClosedTask && !deskDispatched) return

    let completionSnap = null
    let autoStageTransition = null
    let anomaly = null
    let receiptSource = null
    let completionJudge = null
    let silentArchiveByJudge = false
    let terminalReceiptLine = null
    let requiresTerminalReceipt = false
    if (nextState === 'ready' && deskDispatched && sid) {
      const issuedBy = deskDispatched.grantMeta?.issuedBy ?? null
      const isOwnerApprovedGrant = !issuedBy || ['owner_action_card', 'owner_turn', 'owner_turn_judged'].includes(issuedBy)
      const dispatchedGrantTier = resolveEffectiveGrantTier({
        grantTier: deskDispatched.grantTier ?? null,
        writePaths: deskDispatched.writePaths,
      })
      const isApprovedPush = dispatchedGrantTier === 'edit_commit_push'
      const isApprovedRestart = deskDispatched.grantMeta?.allowServiceRestart === true
      requiresTerminalReceipt = Boolean(isOwnerApprovedGrant && (isApprovedPush || isApprovedRestart))
      completionSnap = await collectWorkerCompletionSnapshot({
        desk: targetDesk,
        dispatch: deskDispatched,
        sessionId: sid,
        boardState,
        task: taskInfo?.task ?? null,
        payload,
      }).catch(() => null)
      if (completionSnap?.parsedReceipt) receiptSource = 'worker'

      const defaults = targetDesk.dispatchDefaults ?? normalizeDispatchDefaults({})
      const effectiveAutoDonePolicy = deskDispatched.autoDonePolicy ?? defaults.autoDonePolicy ?? 'auto'
      const task = taskInfo?.task ?? null
      const effectiveGrantTier = dispatchedGrantTier

      if (targetDesk.decisionModelSelection && completionSnap?.finalReply?.text) {
        completionJudge = await evaluateWorkerCompletionWithDecisionModel(ctx, {
          modelSelection: targetDesk.decisionModelSelection,
          identifier: payload.identifier ?? deskDispatched.identifier ?? '',
          title: task?.title ?? payload.title ?? deskDispatched.title ?? '',
          grantTier: effectiveGrantTier,
          gitFact: completionSnap.gitFact ?? null,
          existingReceipt: completionSnap.parsedReceipt ?? null,
          finalReplyText: completionSnap.finalReply.text,
          sessionId: sid,
        }).catch(() => null)
        if (completionJudge?.ok && !completionSnap.parsedReceipt && completionJudge.extractedReceipt) {
          completionSnap.parsedReceipt = completionJudge.extractedReceipt
          completionSnap.replySnippet = null
          receiptSource = 'decision_model'
        }
      }

      const isPrimaryOrSole = Boolean(
        task && (
          !task.primarySessionId
          || task.primarySessionId === sid
          || !Array.isArray(task.sessionIds)
          || !task.sessionIds.includes(task.primarySessionId)
        ),
      )
      if (tb && boardState && task && isPrimaryOrSole) {
        const stages = Array.isArray(boardState.stages) ? boardState.stages : []
        const stageById = new Map(stages.map(s => [s.id, s]))
        const openSubtasksCount = (boardState.tasks ?? []).filter(t => {
          if ((t.parentTaskId || t.parentId) !== task.id) return false
          const cat = stageById.get(t.statusId)?.category
          return cat !== 'completed' && cat !== 'cancelled'
        }).length
        const project = (boardState.projects ?? []).find(p => p.id === task.projectId) ?? null
        let decision = evaluateAutoDoneEligibility({
          dispatch: deskDispatched,
          task,
          project,
          stages,
          openSubtasksCount,
          workerOutcome: 'ready',
          lastTurnEndReason: completionSnap?.lastTurnEndReason ?? null,
          finalReplyChars: completionSnap?.finalReply?.returnedChars ?? 0,
          parsedReceipt: completionSnap?.parsedReceipt ?? null,
          gitFact: completionSnap?.gitFact ?? null,
          mutatingToolCallsCount: completionSnap?.mutatingToolCallsCount ?? 0,
          autoDonePolicy: effectiveAutoDonePolicy,
        })
        if (completionJudge?.ok && completionJudge.vetoAutoDone && decision.action === 'move_done') {
          const projectStages = stages.filter(s => !s.projectId || s.projectId === task.projectId)
          const reviewStage = projectStages.find(s => s.id === 'stg_review' || /\breview\b/i.test(s.name ?? '')) ?? null
          decision = {
            action: reviewStage && task.statusId !== reviewStage.id ? 'move_review' : 'none',
            targetStage: reviewStage,
            reason: 'decision_model_veto',
            anomaly: null,
          }
        }
        anomaly = decision.anomaly ?? null
        if (decision.targetStage && decision.action !== 'none' && task.statusId !== decision.targetStage.id) {
          const fromStageId = task.statusId
          try {
            await tb.runOp({
              action: 'update_task',
              taskId: task.id,
              expectedVersion: task.version,
              statusId: decision.targetStage.id,
            }, { actor: 'chief-of-staff-auto-done' })
            autoStageTransition = {
              from: fromStageId,
              to: decision.targetStage.id,
              toName: decision.targetStage.name,
              reason: decision.reason,
              ...(completionSnap?.gitFact?.headSha ? { headSha: completionSnap.gitFact.headSha } : {}),
              ...(completionSnap?.gitFact?.upstream ? { upstream: completionSnap.gitFact.upstream } : {}),
              at: Date.now(),
            }
            stageCategory = decision.targetStage.category ?? stageCategory
            if (decision.action === 'move_done') {
              const summaryLine = completionSnap?.parsedReceipt?.summary || completionSnap?.replySnippet || task.title
              const gitSuffix = completionSnap?.gitFact?.available && completionSnap.gitFact.headSha
                ? ` (${completionSnap.gitFact.upstream ? `${completionSnap.gitFact.upstream}@` : ''}${completionSnap.gitFact.headSha.slice(0, 7)})`
                : ''
              await tb.runOp({
                action: 'add_note',
                taskId: task.id,
                author: 'agent',
                body: `[${decision.reason}]${gitSuffix} ${cleanSingleLine(summaryLine, 260)}`,
              }, { actor: 'chief-of-staff-auto-done' }).catch(() => {})
              tb.acknowledgeSession?.(sid)
              await store.markDispatchSettled(targetDesk.id, sid, turnKey).catch(() => {})
              await gcDoneRemoteWorktree(ctx, deskDispatched, { prune: true, logger: ctx.logger }).catch(() => {})
            }
          } catch (err) {
            ctx.logger?.warn?.(`chief-of-staff: auto-stage skipped (${task.id}): ${err?.message ?? err}`)
          }
        }
        if (
          completionJudge?.ok
          && completionJudge.relayDecision === 'silent_archive'
          && !completionJudge.vetoAutoDone
          && !anomaly
          && stageCategory === 'completed'
          && targetDesk.autoWakePolicy !== 'active_relay'
          && !requiresTerminalReceipt
        ) {
          silentArchiveByJudge = true
        }
      }
      if (requiresTerminalReceipt) {
        const receiptIdent = payload.identifier ?? deskDispatched.identifier ?? payload.taskId ?? 'task'
        const commitSha = completionSnap?.gitFact?.available && completionSnap.gitFact.headSha
          ? completionSnap.gitFact.headSha.slice(0, 7)
          : (Array.isArray(completionSnap?.parsedReceipt?.commits) && completionSnap.parsedReceipt.commits[0]
              ? String(completionSnap.parsedReceipt.commits[0]).slice(0, 7)
              : (deskDispatched.baseHeadSha ? String(deskDispatched.baseHeadSha).slice(0, 7) : null))
        const refTag = completionSnap?.gitFact?.upstream
          || completionSnap?.parsedReceipt?.pushedRef
          || completionSnap?.gitFact?.branch
          || deskDispatched.grantMeta?.allowedBranch
          || null
        const actionTag = [isApprovedPush ? 'push' : null, isApprovedRestart ? 'restart' : null].filter(Boolean).join('+')
        const shaTag = commitSha ? `${refTag ? `${refTag}@` : ''}${commitSha}` : (refTag || 'no-sha')
        const briefOutcome = cleanSingleLine(
          completionSnap?.parsedReceipt?.summary || completionSnap?.replySnippet || task?.title || receiptIdent,
          160,
        )
        terminalReceiptLine = cleanSingleLine(`${receiptIdent} [${actionTag}] (${shaTag}): ${briefOutcome}`, 280)
      }
      if (completionSnap?.parsedReceipt || autoStageTransition) {
        await store.updateDispatchRecord(targetDesk.id, sid, {
          ...(completionSnap?.parsedReceipt ? { latestReceipt: completionSnap.parsedReceipt } : {}),
          ...(autoStageTransition ? { autoStageTransition } : {}),
        }).catch(() => {})
      }
    }

    const receiptValue = completionSnap?.cardReceipt && completionSnap.cardReceipt !== 'unknown'
      ? completionSnap.cardReceipt
      : undefined
    const evidence = workerEvidence({
      ...payload.next,
      ...payload,
      attentionReason,
      ...cosRt.completedTurns.get(turnKey),
      ...(receiptValue ? { receipt: receiptValue } : {}),
      ...(completionSnap?.parsedReceipt ? { workerReceipt: completionSnap.parsedReceipt } : {}),
    }, nextState)

    const ident = payload.identifier ?? payload.taskId ?? 'task'
    const autoTag = autoStageTransition ? `; autoStage=${autoStageTransition.toName || autoStageTransition.to}` : ''
    const anomalyTag = anomaly ? `; anomaly=${anomaly}` : ''
    const summary = nextState === 'needs_attention'
      ? `${ident} needs attention (${attentionReason ?? 'blocked'}${payload.detail ? `: ${cleanSingleLine(payload.detail, 80)}` : ''})`
      : (terminalReceiptLine
          ? terminalReceiptLine
          : (completionSnap?.parsedReceipt?.summary
              ? `${ident}: ${cleanSingleLine(completionSnap.parsedReceipt.summary, 180)} (worker=${evidence.workerOutcome}; receipt=${evidence.receipt}${autoTag}${anomalyTag})`
              : `${ident} finished a turn (${payload.audience === 'coordinator_only' ? 'coordinator-only' : 'ready'}; worker=${evidence.workerOutcome}; receipt=${evidence.receipt}${autoTag}${anomalyTag})`))
    let diagnostics = null
    if (nextState === 'needs_attention') {
      const rawDiag = payload.diagnostics && typeof payload.diagnostics === 'object'
        ? payload.diagnostics
        : (sid ? cosRt.lifecycle.bus.getDiagnostics(sid) : null)
      if (rawDiag) {
        diagnostics = {
          phase: rawDiag.phase === 'running' ? 'running' : 'startup',
          toolCallsCount: Number.isInteger(rawDiag.toolCallsCount) && rawDiag.toolCallsCount >= 0
            ? rawDiag.toolCallsCount
            : 0,
        }
      }
    }

    const watch = deskDispatched?.watch ?? (payload.watch === 'notify' ? 'notify' : 'inbox')
    const watched = nextState === 'ready' && Boolean(deskDispatched) && (watch === 'notify' || requiresTerminalReceipt)
    const effectiveAudience = anomaly || requiresTerminalReceipt
      ? 'owner'
      : (payload.audience === 'owner' ? 'owner' : 'coordinator_only')
    const urgent = (nextState === 'needs_attention' && effectiveAudience === 'owner') || Boolean(anomaly) || requiresTerminalReceipt
    const shouldWake = !silentArchiveByJudge && !targetDesk.paused && targetDesk.activeSessionId && (nextState !== 'ready' || deskDispatched) && (
      targetDesk.autoWakePolicy === 'active_relay'
      || (targetDesk.autoWakePolicy === 'passive_plus_urgent' && (urgent || watch === 'notify'))
    )
    const decisionJudgeMeta = completionJudge?.ok
      ? {
          model: completionJudge.model,
          relayDecision: completionJudge.relayDecision,
          ...(completionJudge.vetoAutoDone ? { vetoAutoDone: true } : {}),
          ...(completionJudge.vetoReason ? { vetoReason: completionJudge.vetoReason } : {}),
          ...(completionJudge.relayReason ? { relayReason: completionJudge.relayReason } : {}),
          latencyMs: completionJudge.latencyMs,
        }
      : null
    const { entry, deduplicated } = await store.appendInboxChecked(targetDesk.id, {
      dedupeKey,
      ...evidence,
      ...(completionSnap?.parsedReceipt ? { workerReceipt: completionSnap.parsedReceipt } : {}),
      ...(receiptSource ? { receiptSource } : {}),
      ...(decisionJudgeMeta ? { decisionJudge: decisionJudgeMeta } : {}),
      ...(completionSnap?.gitFact ? { hostGitFact: completionSnap.gitFact } : {}),
      ...(autoStageTransition ? { autoStageTransition } : {}),
      ...(anomaly ? { anomaly } : {}),
      ...(terminalReceiptLine ? { terminalReceipt: terminalReceiptLine } : {}),
      ...(completionSnap?.replySnippet ? { replySnippet: completionSnap.replySnippet } : {}),
      ...(completionSnap?.finalReplySeq != null ? { finalReplySeq: completionSnap.finalReplySeq } : {}),
      relayOutcome: silentArchiveByJudge ? 'quiet' : (watched && shouldWake ? 'queued' : 'not_requested'),
      kind: nextState === 'needs_attention' ? 'needs_attention' : 'turn_ready',
      deskId: targetDesk.id,
      audience: effectiveAudience,
      taskId: payload.taskId ?? null,
      identifier: payload.identifier ?? null,
      title: payload.title ?? null,
      projectId: payload.projectId ?? null,
      sessionId: sid || null,
      summary,
      watch,
      attentionReason,
      frictionSignals: payload.frictionSignals ?? null,
      ...(diagnostics ? { diagnostics } : {}),
      ts: payload.ts ?? Date.now(),
    })
      if (deduplicated) return
      cosRt.cachedFullState = null

      if (shouldWake) scheduleAutoRelay(targetDesk, entry.id, watched)
    } finally {
      inFlightBoardStateKeys.delete(syncKey)
      if (resolvedKey) inFlightBoardStateKeys.delete(resolvedKey)
    }
  }

  const handleBoardTaskCompleted = async payload => {
    if (cosRt.closed || !payload || typeof payload !== 'object') return
    await cosRt.ensureReady()
    const sid = payload.sessionId ?? ''
    if (sid && findDeskByActiveSession(cosRt.registry, sid)) return

    const targetDesk = resolveDeskForEvent(cosRt.registry, {
      deskId: payload.deskId ?? null,
      projectId: payload.projectId ?? null,
    })
    if (!targetDesk) return

    const dispatch = cosRt.dispatchFor(await store.getDispatches(targetDesk.id), targetDesk.id, payload)
    if (!dispatch) return
    if (sid && cosRt.hasAcpPendingBackgroundWork(sid)) {
      const prev = deferredAcpSettlements.get(sid) ?? {}
      setBoundedMap(deferredAcpSettlements, sid, { ...prev, completedPayload: payload }, DEDUPE_LIMIT)
      return
    }
    const turnKey = cosRt.workerTurnKey(targetDesk.id, dispatch, payload)
    if (!cosRt.trackSeenEvent(`done:${turnKey}`)) return
    if (!await store.markDispatchSettled(targetDesk.id, sid, turnKey)) return

    const evidence = workerEvidence(payload)
    const completion = {
      ...(evidence.workerOutcome !== 'unknown' ? { workerOutcome: evidence.workerOutcome } : {}),
      ...(evidence.receipt !== 'unknown' ? { receipt: evidence.receipt } : {}),
      ...(evidence.verificationBlocked ? { verificationBlocked: true } : {}),
      ...(evidence.recoveryPoint ? { recoveryPoint: evidence.recoveryPoint } : {}),
    }
    setBoundedMap(cosRt.completedTurns, turnKey, completion, DEDUPE_LIMIT)
    const existingInbox = await store.getInbox(targetDesk.id)
    const readyEntry = existingInbox.find(e => e.dedupeKey === `board:${turnKey}:ready:`)
    if (readyEntry && Object.keys(completion).some(field => readyEntry[field] !== completion[field])) {
      const summary = `${readyEntry.identifier ?? readyEntry.taskId ?? 'task'} finished a turn (worker=${completion.workerOutcome ?? readyEntry.workerOutcome}; receipt=${completion.receipt ?? readyEntry.receipt})`
      await store.updateInboxEntry(targetDesk.id, readyEntry.id, { ...completion, summary })
    }

    let nextRetroCount = (targetDesk.retroCounter ?? 0) + 1
    cosRt.registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== targetDesk.id) return d
        nextRetroCount = (d.retroCounter ?? 0) + 1
        return { ...d, retroCounter: nextRetroCount }
      }),
    }))

    const check = shouldQueueRetro(payload.frictionSignals, nextRetroCount)
    if (!check.shouldQueue) return
    const dup = existingInbox.some(e =>
      e.kind === 'retro_candidate'
      && !e.dismissedAt
      && e.taskId === (payload.taskId ?? null)
      && e.sessionId === (sid || null),
    )
    if (dup) return
    const ident = payload.identifier ?? payload.taskId ?? 'task'
    await store.appendInbox(targetDesk.id, {
      dedupeKey: `retro:${turnKey}`,
      kind: 'retro_candidate',
      deskId: targetDesk.id,
      audience: 'coordinator_only',
      taskId: payload.taskId ?? null,
      identifier: payload.identifier ?? null,
      title: payload.title ?? null,
      projectId: payload.projectId ?? null,
      sessionId: sid || null,
      summary: `Retro candidate for ${ident} (trigger: ${check.reason})`,
      attentionReason: check.reason,
      frictionSignals: payload.frictionSignals ?? null,
      ts: payload.ts ?? Date.now(),
    })
  }

  const handleRoutineDue = async payload => {
    if (cosRt.closed || !payload || typeof payload !== 'object') return
    await cosRt.ensureReady()
    const key = `routine:${payload.routineId ?? ''}:${Math.floor(Date.now() / 3_600_000)}`
    if (!cosRt.trackSeenEvent(key)) return
    const targetDesk = resolveDeskForEvent(cosRt.registry, { projectId: payload.projectId ?? null })
    if (!targetDesk) return
    await store.appendInbox(targetDesk.id, {
      kind: 'routine_due',
      deskId: targetDesk.id,
      audience: 'coordinator_only',
      taskId: null,
      identifier: payload.routineId ?? null,
      title: payload.title ?? null,
      projectId: payload.projectId ?? null,
      sessionId: null,
      summary: `Routine due: ${payload.title ?? payload.routineId ?? 'routine'}`,
      ts: Date.now(),
    })
  }

  const handleBoardTaskUnblocked = async payload => {
    if (cosRt.closed || !payload || typeof payload !== 'object' || !payload.taskId) return
    await cosRt.ensureReady()
    const sortedDeps = Array.isArray(payload.dependsOn)
      ? [...new Set(payload.dependsOn.filter(id => typeof id === 'string' && id.trim()))].toSorted()
      : []
    const depsHash = typeof payload.depsHash === 'string' && payload.depsHash.trim()
      ? payload.depsHash.trim()
      : shortHash(sortedDeps.join(','))
    const dedupeKey = typeof payload.dedupeKey === 'string' && payload.dedupeKey.trim()
      ? payload.dedupeKey.trim()
      : `unblocked:${payload.taskId}:${depsHash}`
    if (!cosRt.trackSeenEvent(dedupeKey)) return

    const targetDesk = resolveDeskForEvent(cosRt.registry, {
      deskId: payload.deskId ?? null,
      projectId: payload.projectId ?? null,
    })
    if (!targetDesk) return

    const existingInbox = await store.getInbox(targetDesk.id)
    if (existingInbox.some(e => e.kind === 'task_unblocked' && e.dedupeKey === dedupeKey)) return

    const ident = payload.identifier ?? payload.taskId ?? 'task'
    const doneIds = Array.isArray(payload.completedBy)
      ? payload.completedBy.map(d => d?.identifier || d?.id).filter(Boolean).join(', ')
      : ''
    const summary = doneIds
      ? `${ident} is unblocked and ready to dispatch (completed: ${doneIds})`
      : `${ident} is unblocked and ready to dispatch`

    const unblocked = await store.appendInbox(targetDesk.id, {
      kind: 'task_unblocked',
      deskId: targetDesk.id,
      audience: 'coordinator_only',
      taskId: payload.taskId ?? null,
      identifier: payload.identifier ?? null,
      title: payload.title ?? null,
      projectId: payload.projectId ?? null,
      sessionId: null,
      summary,
      watch: 'inbox',
      dedupeKey,
      ts: payload.ts ?? Date.now(),
    })
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()

    if (!targetDesk.paused) {
      const shouldWake = (
        targetDesk.autoWakePolicy === 'active_relay'
        || targetDesk.autoWakePolicy === 'passive_plus_urgent'
      )
      if (shouldWake) scheduleAutoRelay(targetDesk, unblocked.id)
    }
  }

  const findWhitelistedDispatchForSession = async (sid, preferredDeskId = null) => {
    if (!sid) return null
    const allDispatches = await store.getAllDispatches(cosRt.registry)
    let matched = null
    for (let i = allDispatches.length - 1; i >= 0; i -= 1) {
      const rec = allDispatches[i]
      if (rec?.sessionId !== sid) continue
      if (preferredDeskId && rec.deskId !== preferredDeskId) continue
      matched = rec
      break
    }
    if (!matched) return null
    const desk = cosRt.registry.desks.find(d => d.id === matched.deskId) ?? null
    if (!desk) return null
    return { desk, dispatch: matched }
  }

  const handleAcpInteractionOpen = async (payload, { suppressWake = false } = {}) => {
    if (cosRt.closed || !payload || typeof payload !== 'object') return
    await cosRt.ensureReady()
    const sid = cleanOptStr(payload.dshSessionId ?? payload.session?.native?.sessionId, 128)
    const interactionId = cleanOptStr(payload.id ?? payload.interaction?.id, 128)
    if (!sid || !interactionId) return
    if (findDeskByActiveSession(cosRt.registry, sid)) return
    const found = await findWhitelistedDispatchForSession(sid)
    if (!found) return
    const { desk: targetDesk, dispatch } = found
    const kind = cleanOptStr(payload.kind ?? payload.interaction?.kind, 32) || 'permission'
    const params = payload.interaction?.params
    const rawTitle = payload.title
      ?? params?.toolCall?.title
      ?? params?.title
      ?? params?.message
      ?? params?.question
      ?? params?.prompt
      ?? (Array.isArray(params?.questions) ? params.questions[0]?.question : null)
      ?? ''
    const title = cleanSingleLine(rawTitle, 160)
    const createdAt = Number(payload.createdAt ?? payload.interaction?.createdAt) || Date.now()
    const acpSessionId = cleanOptStr(payload.acpSessionId ?? payload.session?.id, 128) || null
    let sidMap = activeAcpInteractionsBySession.get(sid)
    if (!sidMap) {
      sidMap = new Map()
      activeAcpInteractionsBySession.set(sid, sidMap)
    }
    const alreadyTracked = sidMap.has(interactionId)
    sidMap.set(interactionId, {
      id: interactionId,
      acpSessionId,
      kind,
      title,
      createdAt,
      deskId: targetDesk.id,
    })
    cosRt.stallMonitor?.onAgentPaused?.(sid, `acp:${interactionId}`)
    const attentionReason = ['question', 'form', 'url'].includes(kind) ? 'waiting_question' : 'waiting_approval'
    const ident = dispatch.identifier ?? dispatch.taskId ?? 'task'
    const engineTag = dispatch.acpProviderId ? ` (${dispatch.acpProviderId})` : ''
    const summary = `${ident}${engineTag} waiting for ${attentionReason === 'waiting_question' ? 'input' : 'approval'}${title ? `: ${cleanSingleLine(title, 80)}` : ''}`
    const dedupeKey = `acp-interaction:${targetDesk.id}:${sid}:${interactionId}`
    const { entry, deduplicated } = await store.appendInboxChecked(targetDesk.id, {
      dedupeKey,
      kind: 'needs_attention',
      deskId: targetDesk.id,
      audience: 'owner',
      taskId: dispatch.taskId ?? null,
      identifier: dispatch.identifier ?? null,
      title: dispatch.title ?? null,
      projectId: dispatch.projectId ?? null,
      sessionId: sid,
      summary,
      watch: 'notify',
      attentionReason,
      ts: createdAt,
    })
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()
    if (!suppressWake && !deduplicated && !alreadyTracked && !targetDesk.paused) {
      const shouldWake = (
        targetDesk.autoWakePolicy === 'active_relay'
        || targetDesk.autoWakePolicy === 'passive_plus_urgent'
      )
      if (shouldWake) scheduleAutoRelay(targetDesk, entry.id)
    }
  }

  const handleAcpInteractionClose = async payload => {
    if (cosRt.closed || !payload || typeof payload !== 'object') return
    const sid = cleanOptStr(payload.dshSessionId ?? payload.session?.native?.sessionId, 128)
    const interactionId = cleanOptStr(payload.id ?? payload.interactionId, 128)
    if (!sid) return
    const sidMap = activeAcpInteractionsBySession.get(sid)
    const removed = interactionId ? sidMap?.get(interactionId) : null
    if (sidMap) {
      if (interactionId) sidMap.delete(interactionId)
      else sidMap.clear()
      if (sidMap.size === 0) activeAcpInteractionsBySession.delete(sid)
    }
    cosRt.stallMonitor?.onAgentResumed?.(sid, interactionId ? `acp:${interactionId}` : null)
    const deskId = removed?.deskId ?? (await findWhitelistedDispatchForSession(sid).catch(() => null))?.desk?.id ?? null
    if (deskId) {
      await store.consumeAcpInteractionAttention(deskId, { sessionId: sid, interactionId: interactionId || null })
        .catch(err => logAsyncError('consume-acp-interaction', err))
    }
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()
  }

  const handleAcpBackgroundTaskSettled = async payload => {
    if (cosRt.closed || !payload || typeof payload !== 'object') return
    const sid = cleanOptStr(payload.dshSessionId ?? payload.session?.native?.sessionId, 128)
    if (!sid) return
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()
    const deferred = deferredAcpSettlements.get(sid)
    if (!deferred) return
    if (cosRt.hasAcpPendingBackgroundWork(sid)) return
    deferredAcpSettlements.delete(sid)
    if (deferred.statePayload) {
      await handleBoardStateChanged(deferred.statePayload).catch(err => logAsyncError('deferred-state-changed', err))
    }
    if (deferred.completedPayload) {
      await handleBoardTaskCompleted(deferred.completedPayload).catch(err => logAsyncError('deferred-task-completed', err))
    }
  }

  async function reconcileAcpPendingInteractions(targetDeskId = null) {
    if (cosRt.closed) return
    const bridge = cosRt.getAcpWorkbenchBridge()
    if (!bridge || typeof bridge.listPendingInteractions !== 'function') return
    const allDispatches = await store.getAllDispatches(cosRt.registry).catch(() => [])
    const whitelistedSids = []
    const seenSids = new Set()
    for (const rec of allDispatches) {
      if (!rec?.sessionId) continue
      if (targetDeskId && rec.deskId !== targetDeskId) continue
      if (seenSids.has(rec.sessionId)) continue
      seenSids.add(rec.sessionId)
      whitelistedSids.push(rec.sessionId)
    }
    let liveList = []
    try {
      liveList = whitelistedSids.length > 0 ? bridge.listPendingInteractions({ sessionIds: whitelistedSids }) : []
    } catch {
      return
    }
    const liveKeys = new Set()
    for (const item of Array.isArray(liveList) ? liveList : []) {
      if (!item?.dshSessionId || !item?.id) continue
      liveKeys.add(`${item.dshSessionId}:${item.id}`)
      await handleAcpInteractionOpen(item, { suppressWake: true }).catch(() => {})
    }
    const staleInteractions = []
    for (const [sid, interMap] of activeAcpInteractionsBySession.entries()) {
      if (targetDeskId && !seenSids.has(sid)) continue
      for (const [iid] of interMap.entries()) {
        if (!liveKeys.has(`${sid}:${iid}`)) {
          staleInteractions.push({ dshSessionId: sid, id: iid })
        }
      }
    }
    for (const stale of staleInteractions) {
      await handleAcpInteractionClose(stale).catch(() => {})
    }
  }

  const logAsyncError = (label, err) => {
    ctx.logger?.warn?.(`chief-of-staff: ${label} failed: ${err?.message ?? err}`)
  }

  const attachBoardBridge = () => {
    if (cosRt.boardUnsub) return
    const tb = cosRt.getTaskBoard()
    if (!tb || typeof tb.onEvent !== 'function') return
    cosRt.boardUnsub = tb.onEvent((eventName, payload) => {
      if (eventName === 'task-board/session-state-changed') handleBoardStateChanged(payload).catch(err => logAsyncError('session-state-changed', err))
      else if (eventName === 'task-board/task-completed') handleBoardTaskCompleted(payload).catch(err => logAsyncError('task-completed', err))
      else if (eventName === 'task-board/task-unblocked') handleBoardTaskUnblocked(payload).catch(err => logAsyncError('task-unblocked', err))
      else if (eventName === 'task-board/routine-due') handleRoutineDue(payload).catch(err => logAsyncError('routine-due', err))
    })
  }

  ctx.on?.('task-board/session-state-changed', payload => {
    if (cosRt.boardUnsub) return
    handleBoardStateChanged(payload).catch(err => logAsyncError('session-state-changed', err))
  })

  ctx.on?.('task-board/task-completed', payload => {
    if (cosRt.boardUnsub) return
    handleBoardTaskCompleted(payload).catch(err => logAsyncError('task-completed', err))
  })

  ctx.on?.('task-board/task-unblocked', payload => {
    if (cosRt.boardUnsub) return
    handleBoardTaskUnblocked(payload).catch(err => logAsyncError('task-unblocked', err))
  })

  ctx.on?.('task-board/routine-due', payload => {
    if (cosRt.boardUnsub) return
    handleRoutineDue(payload).catch(err => logAsyncError('routine-due', err))
  })

  ctx.on?.('acp-workbench/interaction-open', payload => { handleAcpInteractionOpen(payload).catch(err => logAsyncError('acp-interaction-open', err)) })

  ctx.on?.('acp-workbench/interaction-close', payload => { handleAcpInteractionClose(payload).catch(err => logAsyncError('acp-interaction-close', err)) })

  ctx.on?.('acp-workbench/background-task-settled', payload => { handleAcpBackgroundTaskSettled(payload).catch(err => logAsyncError('acp-background-task-settled', err)) })

  Object.assign(cosRt, {
    attachBoardBridge,
    enqueueNoticeMessage,
    inFlightBoardStateKeys,
    isSessionScratchTarget,
    isWorkerNotesTarget,
    logAsyncError,
    readWorkerEventsSnapshot,
    reconcileAcpPendingInteractions,
    scheduleAutoRelay,
  })
}
