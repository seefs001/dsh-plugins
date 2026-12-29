import {
  cleanSingleLine,
  findDeskByActiveSession,
  parseWorkerTier,
  resolveActionDisplay,
  sanitizeDisplay,
} from '../state.js'
import {
  cleanOptStr,
  cosActionDetailsSchema,
  CosHttpError,
  HIGH_RISK_PR_OPS,
  PR_ACTION_OPS,
  PR_WRITE_ACTION_OPS,
  toJsonClean,
} from './parsers.js'

export function registerCosActionCards(cosRt) {
  const { ctx, inFlightActionCards, store } = cosRt

  ctx.inject(['actionCards'], acCtx => {
    acCtx.on('session/event', (session, event) => {
      if (cosRt.closed || event?.type !== 'assistant/message' || event.data?.interrupted) return
      const id = event.data?.message?.id
      if (!id) return
      const proposals = acCtx.actionCards.view(session)?.proposals
      if (proposals && Object.hasOwn(proposals, id) && proposals[id].action === 'cos_action') {
        void cosRt.captureProposal(session.id, proposals[id]).catch(err => cosRt.logAsyncError('action-display', err))
      }
    })

    const executionDisplay = (item, facts, result, actual = {}, code) => {
      const before = facts?.code === 'missing' || facts?.code === 'unavailable'
        ? facts.first ?? facts.current : facts?.current ?? facts?.first
      let related = facts?.related
      if (!result.ok) return { before, related, outcome: 'failed', code: /^[a-z_]{1,64}$/.test(code ?? '') ? code : 'failed' }
      const after = { ...before, capturedAt: Date.now() }
      let outcome
      if (item.op === 'dispatch') {
        Object.assign(after, actual.display ?? {}, {
          id: result.taskId, identifier: result.identifier, isNew: false,
        })
        if (result.stageCategory) outcome = 'closed'
        else outcome = result.reconciled || actual.deduplicated ? 'already_dispatched' : 'dispatched'
        if (result.sessionId) {
          related = sanitizeDisplay({
            v: 1, kind: 'worker', id: result.sessionId, taskId: result.taskId,
            title: after.title, identifier: result.identifier, capturedAt: after.capturedAt,
          })
        }
      } else if (item.op === 'mark_done' || item.op === 'set_stage') {
        Object.assign(after, {
          statusId: actual.statusId ?? before?.statusId, stageName: actual.stage ?? before?.stageName,
          stageCategory: actual.category ?? before?.stageCategory, title: actual.title ?? before?.title,
        })
        outcome = result.reconciled || actual.alreadyAtTarget ? 'already_at_target' : 'stage_changed'
      } else if (item.op === 'steer') {
        Object.assign(after, actual.display)
        related = actual.related ?? related
        outcome = result.alreadyIdle ? 'idle' : result.cancelled ? 'interrupted' : result.prompted ? 'sent' : 'not_sent'
      } else if (item.op === 'run_routine') {
        after.title = actual.title || before?.title
        related = sanitizeDisplay({
          v: 1, kind: 'task', id: result.taskId, title: actual.taskTitle, identifier: result.identifier,
          projectId: before?.projectId, projectName: before?.projectName, capturedAt: after.capturedAt,
        })
        outcome = result.autoStartError ? 'start_failed' : result.autoStarted ? 'started' : 'task_created'
      } else if (item.op === 'open_artifact') {
        outcome = 'available'
      } else if (item.op === 'shift') {
        after.title = actual.desk?.name || before?.title
        outcome = 'shifted'
      } else if (item.op === 'delete_loop') {
        after.state = 'deleted'
        after.enabled = false
        outcome = 'deleted'
      } else if (item.op === 'pr_comment') {
        outcome = 'commented'
      } else if (item.op === 'pr_approve') {
        after.reviewDecision = 'APPROVED'
        outcome = 'approved'
      } else if (item.op === 'pr_merge') {
        after.state = 'MERGED'
        outcome = result.reconciled ? 'already_merged' : 'merged'
      } else if (item.op === 'pr_fix_ci') {
        if (result.sessionId) {
          related = sanitizeDisplay({
            v: 1, kind: 'worker', id: result.sessionId, taskId: result.taskId,
            title: after.title, identifier: result.identifier, capturedAt: after.capturedAt,
          })
        }
        outcome = 'dispatched'
      } else {
        const isLoop = item.op.endsWith('_loop')
        const enabled = isLoop ? result.enabled : actual.schedule?.active ?? result.active
        Object.assign(after, {
          id: isLoop ? result.loopId : result.scheduleId, isNew: false,
          title: actual.loop?.name || actual.schedule?.title || actual.name || actual.title || before?.title,
          enabled, state: enabled ? 'active' : 'paused', scheduleId: result.scheduleId,
          timing: before?.targetTiming ?? before?.timing,
          timingKind: before?.targetTimingKind ?? before?.timingKind,
          timezone: before?.targetTimezone ?? before?.timezone,
          nextRunAt: actual.loop?.nextRunAt ?? actual.schedule?.nextRunAt ?? result.nextRunAt,
          mode: result.mode ?? before?.mode, projectNames: before?.targetProjectNames ?? before?.projectNames,
        })
        outcome = item.op.startsWith('upsert_')
          ? (result.created || result.updated === false ? 'created' : 'updated')
          : (enabled ? 'enabled' : 'paused')
      }
      for (const key of Object.keys(after)) if (key.startsWith('target')) delete after[key]
      return { before, after: sanitizeDisplay(after), related, outcome }
    }

    const mergeDisplays = (prior, actions, facts, results) => {
      const displays = Object.create(null)
      for (const item of actions) {
        const id = item.id
        if (prior && Object.hasOwn(prior, id)) displays[id] = prior[id]
        else if (!results[id] && facts[id]?.current) displays[id] = { before: facts[id].current, related: facts[id].related }
      }
      return displays
    }

    const withSkipped = (displays, summary) => {
      const merged = { ...displays }
      for (const id of summary.supersededIds) merged[id] = { ...merged[id], outcome: 'skipped' }
      return merged
    }

    const runSingleActionItem = async (item, deskId, callerSessionId, runId = '', itemOverrides, facts) => {
      const finish = (actual, fields) => {
        const result = toJsonClean(fields)
        return { result, display: executionDisplay(item, facts, result, actual) }
      }
      if (item.op === 'dispatch') {
        const effectiveTier = itemOverrides?.workerTier || item.workerTier || undefined
        let taskRef = item.taskId || item.identifier || ''
        let expectedTarget = facts.current
        if (!taskRef && facts?.previous?.ok === false) {
          const priorRef = facts.previous.taskId || facts.previous.identifier || ''
          if (priorRef) {
            const tb = cosRt.getTaskBoard()
            const liveBoard = tb ? await Promise.resolve(tb.getState()).catch(() => null) : null
            const priorMatched = liveBoard ? cosRt.resolveBoardTask(liveBoard, priorRef) : null
            if (priorMatched?.task && (!facts.current?.projectId || priorMatched.task.projectId === facts.current.projectId)) {
              taskRef = priorMatched.task.id
              expectedTarget = {
                ...facts.current,
                id: priorMatched.task.id,
                identifier: priorMatched.identifier ?? facts.current?.identifier,
                projectId: priorMatched.task.projectId,
              }
            }
          }
        }
        const res = await cosRt.dispatchTask({
          ...(deskId ? { deskId } : {}),
          ...(runId ? { runId } : {}),
          ...(taskRef ? { taskId: taskRef } : {}),
          ...(item.title ? { title: item.title } : {}),
          ...(item.description ? { description: item.description } : {}),
          ...(item.projectId ? { projectId: item.projectId } : {}),
          ...(item.cwd ? { cwd: item.cwd } : {}),
          ...(item.brief ? { brief: item.brief } : {}),
          ...(item.priority ? { priority: item.priority } : {}),
          ...(item.watch ? { watch: item.watch } : {}),
          ...(typeof item.useWorktree === 'boolean' ? { useWorktree: item.useWorktree } : {}),
          ...(item.force === true ? { force: true } : {}),
          ...(item.allowDuplicate === true ? { allowDuplicate: true } : {}),
          ...(item.branchName ? { branchName: item.branchName } : {}),
          ...(item.baseRef ? { baseRef: item.baseRef } : {}),
          ...(item.idempotencyKey ? { idempotencyKey: item.idempotencyKey } : {}),
          ...(item.skills !== undefined ? { skills: item.skills } : {}),
          ...(effectiveTier ? { workerTier: effectiveTier } : {}),
          ...(item.engine ? { engine: item.engine } : {}),
          ...(item.acpModeId ? { acpModeId: item.acpModeId } : {}),
          ...(item.roleId ? { roleId: item.roleId } : {}),
          ...(item.readPaths ? { readPaths: item.readPaths } : {}),
          ...(item.writePaths ? { writePaths: item.writePaths } : {}),
          ...(item.grantTier ? { grantTier: item.grantTier } : {}),
          ...(item.allowedBranch ? { allowedBranch: item.allowedBranch } : {}),
          ...(item.grantReason ? { grantReason: item.grantReason } : {}),
          ...(item.autoDonePolicy ? { autoDonePolicy: item.autoDonePolicy } : {}),
          ...(typeof item.allowCardReceipt === 'boolean' ? { allowCardReceipt: item.allowCardReceipt } : {}),
          ...(item.allowServiceRestart === true ? { allowServiceRestart: true } : {}),
          ...(item.modelSelection ? { modelSelection: item.modelSelection } : {}),
        }, callerSessionId, { ownerInitiated: true, expected: expectedTarget })
        return finish(res, {
          ok: true,
          summary: res.identifier || res.taskId || item.title || 'dispatched',
          sessionId: res.sessionId || null,
          taskId: res.taskId || null,
          identifier: res.identifier || null,
          ...(res.cwd ? { cwd: res.cwd } : {}),
          workerTier: res.workerTier || 'default',
          ...(res.grantTier ? { grantTier: res.grantTier } : {}),
          ...(res.grantMeta?.allowedBranch ? { allowedBranch: res.grantMeta.allowedBranch } : {}),
          ...(res.autoDonePolicy ? { autoDonePolicy: res.autoDonePolicy } : {}),
          ...(res.engine ? { engine: res.engine } : {}),
          ...(res.acpProviderId ? { acpProviderId: res.acpProviderId } : {}),
          ...(res.acpModeId ? { acpModeId: res.acpModeId } : {}),
          ...(res.acpDegraded === true ? { acpDegraded: true } : {}),
          requestedWorkerTier: res.requestedWorkerTier ?? effectiveTier ?? res.recommendedWorkerTier,
          recommendedWorkerTier: res.recommendedWorkerTier,
          workerTierReason: res.workerTierReason,
          modelSelection: res.modelSelection,
          requestedModelSelection: res.requestedModelSelection,
          roleId: res.roleId,
          requestedRoleId: res.requestedRoleId,
          readPaths: res.readPaths,
          writePaths: res.writePaths,
          dispatchId: res.dispatchId,
          watch: res.watch,
          bookkeepingPending: res.bookkeepingPending,
          ...(res.workerTierFallback === true ? { workerTierFallback: true } : {}),
          useWorktree: res.useWorktree,
          branchName: res.branchName,
          baseRef: res.baseRef,
          requestedBaseRef: res.requestedBaseRef,
        })
      }
      if (item.op === 'mark_done') {
        const res = await cosRt.executeTaskAction({
          action: 'mark_done',
          ...(deskId ? { deskId } : {}),
          taskId: item.taskId || item.identifier,
        }, callerSessionId, facts.current)
        return finish(res, {
          ok: true,
          summary: res.stage || 'Done',
          taskId: res.taskId || null,
          identifier: res.identifier || item.identifier || null,
        })
      }
      if (item.op === 'set_stage') {
        const res = await cosRt.executeTaskAction({
          action: 'set_stage',
          ...(deskId ? { deskId } : {}),
          taskId: item.taskId || item.identifier,
          ...(item.statusId ? { statusId: item.statusId } : {}),
          ...(item.stage ? { stage: item.stage } : {}),
        }, callerSessionId, facts.current)
        return finish(res, {
          ok: true,
          summary: res.stage || item.stage || item.statusId,
          taskId: res.taskId || null,
          identifier: res.identifier || item.identifier || null,
        })
      }
      if (item.op === 'steer') {
        const callerDesk = callerSessionId ? findDeskByActiveSession(cosRt.registry, callerSessionId) : null
        if (callerDesk && deskId && callerDesk.id !== deskId) {
          throw new CosHttpError(
            'Target worker session/task is not in this desk dispatch whitelist',
            403,
            'worker_not_whitelisted',
            { deskId: callerDesk.id, requestedDeskId: deskId },
          )
        }
        const res = await cosRt.steerWorker({
          ...(deskId ? { deskId } : {}),
          ...(item.sessionId ? { sessionId: item.sessionId } : {}),
          ...(item.taskId || item.identifier ? { taskId: item.taskId || item.identifier } : {}),
          ...(item.message ? { message: item.message } : {}),
          ...(item.behavior ? { behavior: item.behavior } : {}),
        }, callerSessionId, {
          ownerInitiated: true, expected: facts.current, expectedTurnId: facts.expectedTurnId,
          clearQueueToken: facts.clearQueueToken, previous: facts.previous,
        })
        const actionBehavior = res?.behavior || item.behavior || 'followup'
        return finish(res, {
          ok: res.ok,
          ...(res.error ? { error: res.error } : {}),
          summary: res.identifier || actionBehavior,
          prompted: res.prompted === true,
          behavior: actionBehavior,
          ...(actionBehavior === 'interrupt' ? {
            cancelled: res.cancelled, alreadyIdle: res.alreadyIdle, stopStatus: res.stopStatus,
            sendStatus: res.sendStatus, turnId: res.turnId, clearedCount: res.clearedCount,
          } : {}),
          sessionId: res?.sessionId || item.sessionId || null,
          taskId: res?.taskId || item.taskId || null,
          identifier: res?.identifier || item.identifier || null,
        })
      }
      if (item.op === 'shift') {
        const res = await cosRt.shiftDesk({
          ...(deskId ? { deskId } : {}),
          handoffNote: item.handoffNote || '',
          sendKickoff: true,
          ...(item.modelSelection ? { modelSelection: item.modelSelection } : {}),
        }, callerSessionId)
        return finish(res, {
          ok: true,
          summary: res.desk?.name || res.deskId,
          sessionId: res.sessionId || null,
        })
      }
      if (item.op === 'run_routine') {
        const res = await cosRt.executeTaskAction({
          action: 'run_routine',
          ...(deskId ? { deskId } : {}),
          routineId: item.routineId,
          autoStart: item.autoStart,
          watch: item.watch,
        }, callerSessionId, facts.current)
        return finish(res, { ...res, summary: res.identifier || res.title || item.routineId })
      }
      if (item.op === 'open_artifact') {
        if (facts.code || facts.current?.id !== item.artifactId) throw new CosHttpError('Artifact unavailable', 404, 'missing')
        return finish({}, {
          ok: true,
          summary: item.artifactId,
          artifactId: item.artifactId,
        })
      }
      if (item.op === 'upsert_schedule') {
        const res = await cosRt.upsertDeskSchedule({
          ...(deskId ? { deskId } : {}),
          ...(item.scheduleId ? { scheduleId: item.scheduleId } : {}),
          ...(item.key ? { key: item.key } : {}),
          ...(item.title ? { title: item.title } : {}),
          ...(item.prompt ? { prompt: item.prompt } : {}),
          ...(item.cron ? { cron: item.cron } : {}),
          ...(item.timeZone ? { timeZone: item.timeZone } : {}),
          ...(item.timing ? { timing: item.timing } : {}),
          ...(typeof item.active === 'boolean' ? { active: item.active } : {}),
        }, callerSessionId, facts.current)
        return finish(res, {
          ok: true,
          summary: res.schedule?.title || res.key || res.scheduleId || 'schedule saved',
          scheduleId: res.scheduleId || null,
          key: res.key || null,
          status: res.schedule?.status || null,
          nextRunAt: res.schedule?.nextRunAt || null,
          updated: res.updated === true,
        })
      }
      if (item.op === 'toggle_schedule') {
        const res = await cosRt.toggleDeskSchedule({
          ...(deskId ? { deskId } : {}),
          ...(item.scheduleId ? { scheduleId: item.scheduleId } : {}),
          ...(item.key ? { key: item.key } : {}),
          ...(typeof item.active === 'boolean' ? { active: item.active } : {}),
        }, callerSessionId, facts.current)
        return finish(res, {
          ok: true,
          summary: `${res.title || res.key || res.scheduleId} (${res.active ? 'active' : 'paused'})`,
          scheduleId: res.scheduleId || null,
          key: res.key || null,
          active: res.active === true,
          status: res.status || null,
          nextRunAt: res.nextRunAt || null,
        })
      }
      if (item.op === 'upsert_loop') {
        const res = await cosRt.upsertDeskLoop({
          ...(deskId ? { deskId } : {}),
          ...(item.loopId ? { loopId: item.loopId } : {}),
          ...(item.name ? { name: item.name } : {}),
          ...(item.cron ? { cron: item.cron } : {}),
          ...(item.timeZone ? { timeZone: item.timeZone } : {}),
          ...(item.timing ? { timing: item.timing } : {}),
          ...(item.mode ? { mode: item.mode } : {}),
          ...(item.allowedProjects !== undefined ? { allowedProjects: item.allowedProjects } : {}),
          ...(item.allowedEngines !== undefined ? { allowedEngines: item.allowedEngines } : {}),
          ...(item.maxDispatchesPerRun !== undefined ? { maxDispatchesPerRun: item.maxDispatchesPerRun } : {}),
          ...(typeof item.requireWorktree === 'boolean' ? { requireWorktree: item.requireWorktree } : {}),
          ...(typeof item.enabled === 'boolean' ? { enabled: item.enabled } : {}),
          ...(item.autoShiftAfterRuns !== undefined ? { autoShiftAfterRuns: item.autoShiftAfterRuns } : {}),
          ...(item.autoShiftAfterEvents !== undefined ? { autoShiftAfterEvents: item.autoShiftAfterEvents } : {}),
          ...(item.playbookContent !== undefined ? { playbookContent: item.playbookContent } : {}),
        }, callerSessionId, facts.current)
        return finish(res, {
          ok: true,
          summary: `${res.loop?.name || res.loop?.id} (${res.loop?.mode || 'report_only'})`,
          loopId: res.loop?.id || null,
          scheduleId: res.scheduleId || null,
          playbookPath: res.playbook?.path || res.loop?.playbookPath || null,
          mode: res.loop?.mode || 'report_only',
          enabled: res.loop?.enabled === true,
          created: res.created === true,
        })
      }
      if (item.op === 'toggle_loop') {
        const res = await cosRt.toggleDeskLoop({
          ...(deskId ? { deskId } : {}),
          loopId: item.loopId,
          ...(typeof item.enabled === 'boolean' ? { enabled: item.enabled } : {}),
        }, callerSessionId, facts.current)
        return finish(res, {
          ok: true,
          summary: `${res.name || res.loopId} (${res.enabled ? 'enabled' : 'paused'})`,
          loopId: res.loopId,
          scheduleId: res.scheduleId || null,
          enabled: res.enabled === true,
        })
      }
      if (item.op === 'delete_loop') {
        const res = await cosRt.deleteDeskLoop({
          ...(deskId ? { deskId } : {}),
          loopId: item.loopId,
        }, callerSessionId, facts.current)
        return finish(res, {
          ok: true,
          summary: `${res.loopId} deleted`,
          loopId: res.loopId,
          playbookPreserved: res.playbookPreserved === true,
          deletedScheduleId: res.deletedScheduleId || null,
        })
      }
      if (PR_ACTION_OPS.has(item.op)) {
        const res = await cosRt.executeOwnerPrAction({
          ...(deskId ? { deskId } : {}),
          op: item.op,
          host: item.host,
          repo: item.repo,
          number: item.number,
          ...(item.body ? { body: item.body } : {}),
          ...(item.expectedHeadSha ? { expectedHeadSha: item.expectedHeadSha } : {}),
          ...(item.expectedAccount ? { expectedAccount: item.expectedAccount } : {}),
          ...(item.mergeMethod ? { mergeMethod: item.mergeMethod } : {}),
          ...(item.commitTitle ? { commitTitle: item.commitTitle } : {}),
          ...(item.commitMessage ? { commitMessage: item.commitMessage } : {}),
          ...(item.projectId ? { projectId: item.projectId } : {}),
          ...(item.taskId ? { taskId: item.taskId } : {}),
          ...(item.engine ? { engine: item.engine } : {}),
          ...(item.acpModeId ? { acpModeId: item.acpModeId } : {}),
          ...(typeof item.useWorktree === 'boolean' ? { useWorktree: item.useWorktree } : {}),
          ...(item.brief ? { brief: item.brief } : {}),
        }, callerSessionId, { source: 'cos_action_card', expected: facts.current })
        return finish(res, {
          ok: true,
          op: item.op,
          repo: res.repo || item.repo,
          host: res.host || item.host,
          number: res.number || item.number,
          ...(res.url ? { url: res.url } : {}),
          ...(res.account ? { account: res.account } : {}),
          ...(res.sha ? { sha: res.sha } : {}),
          ...(res.headSha ? { headSha: res.headSha } : {}),
          ...(res.mergeMethod ? { mergeMethod: res.mergeMethod } : {}),
          ...(res.sessionId ? { sessionId: res.sessionId } : {}),
          ...(res.taskId ? { taskId: res.taskId } : {}),
          ...(res.identifier ? { identifier: res.identifier } : {}),
          summary: item.op === 'pr_merge'
            ? `Merged ${item.repo}#${item.number} (${item.mergeMethod})`
            : (item.op === 'pr_approve'
                ? `Approved ${item.repo}#${item.number}`
                : (item.op === 'pr_comment'
                    ? `Commented on ${item.repo}#${item.number}`
                    : `Dispatched CI fix for ${item.repo}#${item.number}`)),
        })
      }
      throw new CosHttpError(`Unsupported action op "${item.op}"`, 400, 'unsupported_op')
    }

    const buildActionGroupMap = actions => {
      const counts = new Map()
      for (const item of actions) {
        if (item?.group) counts.set(item.group, (counts.get(item.group) ?? 0) + 1)
      }
      const groupOf = new Map()
      for (const item of actions) {
        if (item?.group && (counts.get(item.group) ?? 0) >= 2) {
          groupOf.set(item.id, item.group)
        }
      }
      return groupOf
    }

    const needsManualReview = result => result?.unknown === true || result?.stopStatus === 'unknown' || result?.sendStatus === 'unknown'
      || result?.code === 'dispatch_outcome_unknown'

    const summarizeActionCard = (actions, results, { staleRunning = false } = {}) => {
      const groupOf = buildActionGroupMap(actions)
      const completedGroups = new Set()
      for (const item of actions) {
        if (results[item.id]?.ok === true && groupOf.has(item.id)) {
          completedGroups.add(groupOf.get(item.id))
        }
      }
      const supersededIds = []
      const supersededSet = new Set()
      for (const item of actions) {
        if (results[item.id]?.ok !== true && groupOf.has(item.id) && completedGroups.has(groupOf.get(item.id))) {
          supersededIds.push(item.id)
          supersededSet.add(item.id)
        }
      }
      let completedCount = 0
      let failedCount = 0
      for (const item of actions) {
        if (results[item.id]?.ok === true) completedCount += 1
        else if (!supersededSet.has(item.id) && results[item.id]?.ok === false) failedCount += 1
      }
      const totalCount = actions.length
      const remainingRunnable = totalCount - completedCount - supersededIds.length
      const phase = remainingRunnable === 0 && failedCount === 0 && completedCount > 0
        ? 'done'
        : (completedCount > 0 ? 'partial' : (failedCount > 0 || staleRunning ? 'failed' : 'partial'))
      return {
        groupOf,
        completedGroups,
        supersededIds,
        supersededSet,
        completedCount,
        failedCount,
        totalCount,
        remainingRunnable,
        phase,
      }
    }

    acCtx.effect(() => {
      cosRt.actionCardsAvailable = true
      const offKind = acCtx.actionCards.register({
        action: 'cos_action',
        details: cosActionDetailsSchema,
        verbs: {
          execute: { global: true },
          execute_item: { global: true },
        },
        openPhases: ['partial', 'failed'],
        statusGuidance: 'These Chief of Staff action card receipts reflect direct owner-approved executions. Use these receipts as truth and do not re-run items that already succeeded or were superseded by a sibling in the same exclusive group. Inspect unknown outcomes and partially created tasks before proposing follow-up work; never replay them automatically.',
        statusFields: ['deskId', 'results', 'completedCount', 'failedCount', 'totalCount', 'supersededIds'],
        async reconcile(agent, proposal) {
          if (cosRt.closed) return
          await cosRt.ensureReady()
          const view = acCtx.actionCards.view?.(agent.session)
          const prevDecision = view?.decisions && Object.hasOwn(view.decisions, proposal.cardId)
            ? view.decisions[proposal.cardId]
            : undefined
          if (prevDecision?.phase === 'done' || prevDecision?.phase === 'dismissed') return
          const callerSid = agent?.session?.id ?? null
          const cardKey = `${callerSid || 'unknown'}:${proposal.cardId}`
          if (prevDecision?.phase === 'running' && inFlightActionCards.has(cardKey)) return
          const staleRunning = prevDecision?.phase === 'running' && !inFlightActionCards.has(cardKey)
          const prevResults = prevDecision?.data?.results && typeof prevDecision.data.results === 'object' && !Array.isArray(prevDecision.data.results)
            ? prevDecision.data.results
            : {}
          const results = {}
          for (const [k, v] of Object.entries(prevResults)) {
            if (v && typeof v === 'object' && !Array.isArray(v)) results[k] = toJsonClean(v)
          }
          const details = proposal.details
          const { desk: resolvedDesk } = cosRt.actionDesk(details.deskId, callerSid)
          if (!resolvedDesk || (prevDecision?.data?.deskId && prevDecision.data.deskId !== resolvedDesk.id)) return
          const targetDeskId = resolvedDesk.id
          const tb = cosRt.getTaskBoard()
          const [boardState, runtimeSnap, allDispatches] = await Promise.all([
            tb ? tb.getState().catch(() => null) : Promise.resolve(null),
            tb && typeof tb.getRuntimeSnapshot === 'function'
              ? Promise.resolve(tb.getRuntimeSnapshot()).catch(() => null)
              : Promise.resolve(null),
            store.getAllDispatches(cosRt.registry),
          ])
          const archivedSet = new Set(ctx.get?.('workspaceRegistry')?.archivedSessionIds ?? [])
          const indexes = await cosRt.readDisplaySources(details.actions, [resolvedDesk], {
            board: boardState, runtime: runtimeSnap, dispatches: allDispatches,
          })
          const { items: facts } = await cosRt.cardDisplays(callerSid, proposal.cardId, details, resolvedDesk, indexes.get(targetDeskId))
          const displays = mergeDisplays(prevDecision?.data?.displays, details.actions, facts, results)
          const running = details.actions.some(item => item.op === 'dispatch' && !item.idempotencyKey && !item.allowDuplicate)
            ? allDispatches.filter(rec => rec.deskId === targetDeskId && !rec.settledAt
                && !archivedSet.has(rec.sessionId) && cosRt.isWorkerRunning(rec.sessionId, runtimeSnap))
            : []
          if (staleRunning) {
            const interrupted = prevDecision.data?.runningItemId
            for (const item of details.actions) {
              if (results[item.id]?.ok || (item.id !== interrupted && !prevDecision.data?.runningItemIds?.includes(item.id))) continue
              const uncertain = !interrupted || item.id === interrupted
              results[item.id] = {
                ...results[item.id], ok: false, executionId: prevDecision.data.executionId,
                code: 'unavailable', ...(uncertain ? { unknown: true } : {}),
              }
              displays[item.id] = { ...displays[item.id], outcome: 'failed', code: 'unavailable' }
            }
          }
          const { groupOf, completedGroups } = summarizeActionCard(details.actions, results)
          let changed = false
          for (const item of details.actions) {
            const group = groupOf.get(item.id)
            if (results[item.id]?.ok === true || (group && completedGroups.has(group))) continue
            const fact = facts[item.id]
            const recordSuccess = fields => {
              results[item.id] = toJsonClean({ ok: true, reconciled: true, ...fields })
              if (group) completedGroups.add(group)
              changed = true
            }
            if (item.op === 'pr_merge' && fact?.current?.state === 'MERGED') {
              recordSuccess({
                merged: true,
                repo: item.repo,
                number: item.number,
                summary: `${item.repo}#${item.number} already merged`,
              })
              continue
            }
            if (fact.code || !fact.current || (fact.first?.id && fact.first.id !== fact.current.id)) continue
            const ref = item.taskId || item.identifier
            const matched = ref && cosRt.resolveBoardTask(boardState, ref)
            if (item.op === 'dispatch') {
              if (needsManualReview(results[item.id])) continue
              if (item.idempotencyKey || item.allowDuplicate) continue
              const existingTaskId = fact.current.id || results[item.id]?.taskId || null
              const rec = (ref || existingTaskId)
                ? running.findLast(r => r.taskId === existingTaskId)
                : cosRt.findActiveTitleDuplicate({
                    allDispatches: running,
                    boardState,
                    deskId: targetDeskId,
                    projectId: fact.current.projectId,
                    title: item.title,
                    archivedSet,
                  })?.rec
              if (!rec?.taskId) continue
              const source = Object.entries(view?.decisions ?? {}).find(([id, decision]) =>
                id !== proposal.cardId && decision?.action === 'cos_action' && decision.data?.deskId === targetDeskId
                && Object.values(decision.data.results ?? {}).some(result => result?.ok
                  && result.sessionId === rec.sessionId && result.taskId === rec.taskId
                  && (!rec.dispatchId || rec.dispatchId === result.dispatchId)))
              const identifier = matched?.identifier ?? rec.identifier
              recordSuccess({
                reconciledFromSessionId: rec.sessionId,
                reconciledFromCardId: source?.[0],
                sessionId: rec.sessionId,
                taskId: rec.taskId,
                identifier,
                dispatchId: rec.dispatchId,
                workerTier: rec.workerTier,
                ...(rec.engine ? { engine: rec.engine } : {}),
                ...(rec.acpProviderId ? { acpProviderId: rec.acpProviderId } : {}),
                ...(rec.acpModeId ? { acpModeId: rec.acpModeId } : {}),
                ...(rec.acpDegraded === true ? { acpDegraded: true } : {}),
                modelSelection: rec.modelSelection,
                workerTierFallback: rec.workerTierFallback,
                summary: `${identifier || item.title || rec.taskId} already dispatched`,
              })
            } else if ((item.op === 'mark_done' && matched?.stage?.category === 'completed')
              || (item.op === 'set_stage' && matched?.stage && matched.stage.id === fact.current.targetStatusId)) {
              recordSuccess({
                taskId: matched.task.id,
                identifier: matched.identifier,
                summary: matched.stage.name || 'Done',
              })
            }
          }

          const summary = summarizeActionCard(details.actions, results, { staleRunning })
          const prevSuperseded = Array.isArray(prevDecision?.data?.supersededIds)
            ? prevDecision.data.supersededIds.filter(id => typeof id === 'string')
            : []
          const metaChanged = Boolean(
            prevDecision && (
              prevDecision.phase !== summary.phase
              || prevSuperseded.join('\n') !== summary.supersededIds.join('\n')
            ),
          )
          if (!changed && !staleRunning && !metaChanged) return
          if (cosRt.closed || cosRt.actionDesk(details.deskId, callerSid).desk?.id !== targetDeskId) return
          for (const item of details.actions) {
            const result = results[item.id]
            if (!result?.ok || prevResults[item.id]?.ok) continue
            const source = view?.decisions?.[result.reconciledFromCardId]?.data
            const fromCard = source && Object.entries(source.results ?? {}).find(([, r]) =>
              r.ok && r.taskId === result.taskId && r.sessionId === result.sessionId)
            const record = result.sessionId && allDispatches.find(r =>
              r.deskId === targetDeskId && r.sessionId === result.sessionId && r.taskId === result.taskId)
            const display = fromCard ? source.displays?.[fromCard[0]]?.after : null
            const actual = display || (record ? {
              title: record.title ?? facts[item.id].current.title, useWorktree: record.useWorktree,
              branchName: record.branchName, baseRef: record.baseRef,
            } : null)
            displays[item.id] = executionDisplay(item, facts[item.id], result, { display: actual })
          }
          acCtx.actionCards.record(agent, {
            cardId: proposal.cardId,
            action: 'cos_action',
            phase: summary.phase,
            data: toJsonClean({
              deskId: targetDeskId,
              results,
              executionId: prevDecision?.data?.executionId,
              displays: withSkipped(displays, summary),
              completedCount: summary.completedCount,
              failedCount: summary.failedCount,
              totalCount: summary.totalCount,
              supersededIds: summary.supersededIds,
              runningItemId: null,
              runningItemIds: [],
            }),
          })
        },
        async act(agent, proposal, verb, payload) {
          await cosRt.ensureReady()
          const callerSid = agent?.session?.id ?? null
          const details = proposal.details
          const { desk: resolvedDesk } = cosRt.actionDesk(details.deskId, callerSid)
          if (!resolvedDesk) return { status: 'refused', reason: 'unavailable' }
          const targetDeskId = resolvedDesk.id
          const view = acCtx.actionCards.view?.(agent.session)
          const prevDecision = view?.decisions && Object.hasOwn(view.decisions, proposal.cardId)
            ? view.decisions[proposal.cardId]
            : undefined
          const prevResults = prevDecision?.data?.results && typeof prevDecision.data.results === 'object' && !Array.isArray(prevDecision.data.results)
            ? prevDecision.data.results
            : {}
          const results = {}
          for (const [k, v] of Object.entries(prevResults)) {
            if (v && typeof v === 'object' && !Array.isArray(v)) results[k] = toJsonClean(v)
          }
          if (prevDecision?.data?.deskId && prevDecision.data.deskId !== targetDeskId) {
            return { status: 'refused', reason: 'unavailable' }
          }
          const initialSummary = summarizeActionCard(details.actions, results)
          const actionsById = new Map(details.actions.map(a => [a.id, a]))
          let targets = details.actions
          const tierOverrides = new Map()
          if (verb === 'execute_item') {
            const itemId = typeof payload?.itemId === 'string' ? payload.itemId.trim() : ''
            const found = itemId ? actionsById.get(itemId) : null
            if (!found) return { status: 'refused', reason: 'invalid_selection' }
            if (initialSummary.supersededSet.has(found.id)) {
              return { status: 'refused', reason: 'invalid_selection' }
            }
            if (payload?.workerTier !== undefined) {
              const parsedOverride = parseWorkerTier(payload.workerTier)
              if (!parsedOverride.ok) return { status: 'refused', reason: 'invalid_selection' }
              if (parsedOverride.workerTier) tierOverrides.set(found.id, parsedOverride.workerTier)
            }
            targets = [found]
          } else if (verb === 'execute') {
            if (payload?.workerTierOverrides !== undefined) {
              if (!payload.workerTierOverrides || typeof payload.workerTierOverrides !== 'object' || Array.isArray(payload.workerTierOverrides)) {
                return { status: 'refused', reason: 'invalid_selection' }
              }
              for (const [itemId, rawTier] of Object.entries(payload.workerTierOverrides)) {
                if (!actionsById.has(itemId)) return { status: 'refused', reason: 'invalid_selection' }
                const parsedOverride = parseWorkerTier(rawTier)
                if (!parsedOverride.ok) return { status: 'refused', reason: 'invalid_selection' }
                if (parsedOverride.workerTier) tierOverrides.set(itemId, parsedOverride.workerTier)
              }
            }
            if (payload?.overrides !== undefined) {
              if (!payload.overrides || typeof payload.overrides !== 'object' || Array.isArray(payload.overrides)) {
                return { status: 'refused', reason: 'invalid_selection' }
              }
              for (const [itemId, entry] of Object.entries(payload.overrides)) {
                if (!actionsById.has(itemId) || !entry || typeof entry !== 'object' || Array.isArray(entry)) {
                  return { status: 'refused', reason: 'invalid_selection' }
                }
                if (entry.workerTier !== undefined) {
                  const parsedOverride = parseWorkerTier(entry.workerTier)
                  if (!parsedOverride.ok) return { status: 'refused', reason: 'invalid_selection' }
                  if (parsedOverride.workerTier) tierOverrides.set(itemId, parsedOverride.workerTier)
                }
              }
            }
            if (payload?.itemIds !== undefined) {
              if (!Array.isArray(payload.itemIds) || payload.itemIds.length === 0) {
                return { status: 'refused', reason: 'invalid_selection' }
              }
              const selected = []
              const seenIds = new Set()
              const seenGroups = new Set()
              for (const rawId of payload.itemIds) {
                const itemId = typeof rawId === 'string' ? rawId.trim() : ''
                const item = itemId ? actionsById.get(itemId) : null
                if (!item) return { status: 'refused', reason: 'invalid_selection' }
                if (seenIds.has(item.id)) continue
                seenIds.add(item.id)
                if (initialSummary.supersededSet.has(item.id)) {
                  return { status: 'refused', reason: 'invalid_selection' }
                }
                if (HIGH_RISK_PR_OPS.has(item.op)) {
                  const hasExplicitToken = typeof payload?.displayTokens?.[item.id] === 'string' && Boolean(payload.displayTokens[item.id].trim())
                  const explicitMulti = Array.isArray(payload?.explicitPrConfirmIds) && payload.explicitPrConfirmIds.includes(item.id)
                  if (!hasExplicitToken || (payload.itemIds.length > 1 && !explicitMulti)) {
                    return { status: 'refused', reason: 'invalid_selection' }
                  }
                }
                const g = initialSummary.groupOf.get(item.id)
                if (g) {
                  if (seenGroups.has(g)) return { status: 'refused', reason: 'invalid_selection' }
                  seenGroups.add(g)
                }
                selected.push(item)
              }
              if (selected.length === 0) return { status: 'refused', reason: 'invalid_selection' }
              targets = selected
            } else {
              const chosenPerGroup = new Map()
              for (const item of details.actions) {
                if (HIGH_RISK_PR_OPS.has(item.op)) continue
                const g = initialSummary.groupOf.get(item.id)
                if (!g || initialSummary.completedGroups.has(g) || results[item.id]?.ok === true) continue
                if (!chosenPerGroup.has(g)) {
                  chosenPerGroup.set(g, item.id)
                } else if (item.recommended === true) {
                  const cur = actionsById.get(chosenPerGroup.get(g))
                  if (cur?.recommended !== true) chosenPerGroup.set(g, item.id)
                }
              }
              targets = details.actions.filter(item => {
                if (HIGH_RISK_PR_OPS.has(item.op)) return false
                const g = initialSummary.groupOf.get(item.id)
                if (!g) return true
                if (initialSummary.completedGroups.has(g)) return false
                return chosenPerGroup.get(g) === item.id
              })
            }
          } else {
            return { status: 'refused', reason: 'unavailable' }
          }

          const executionId = cleanOptStr(payload?.executionId, 128) || undefined
          if (executionId !== payload?.executionId) return { status: 'refused', reason: 'invalid_selection' }
          const pendingTargets = targets.filter(item => results[item.id]?.ok !== true && !initialSummary.supersededSet.has(item.id))
          if (pendingTargets.some(({ id }) => needsManualReview(results[id]))) {
            return { status: 'refused', reason: 'unavailable' }
          }
          const indexes = await cosRt.readDisplaySources(details.actions, [resolvedDesk])
          const { items: facts } = await cosRt.cardDisplays(callerSid, proposal.cardId, details, resolvedDesk, indexes.get(targetDeskId))
          const displays = mergeDisplays(prevDecision?.data?.displays, details.actions, facts, results)
          if (pendingTargets.length === 0) {
            if (prevDecision && prevDecision.phase !== 'running') {
              return { status: 'settled', decision: prevDecision }
            }
            const settledSummary = summarizeActionCard(details.actions, results)
            const decision = {
              cardId: proposal.cardId,
              action: 'cos_action',
              phase: settledSummary.phase,
              data: toJsonClean({
                deskId: targetDeskId,
                results,
                executionId,
                displays: withSkipped(displays, settledSummary),
                completedCount: settledSummary.completedCount,
                failedCount: settledSummary.failedCount,
                totalCount: settledSummary.totalCount,
                supersededIds: settledSummary.supersededIds,
                runningItemId: null,
                runningItemIds: [],
              }),
            }
            if (!cosRt.closed) acCtx.actionCards.record(agent, decision)
            return { status: 'settled', decision }
          }

          const cardKey = `${callerSid || 'unknown'}:${proposal.cardId}`
          inFlightActionCards.add(cardKey)
          const recordProgress = (nextRunningItemId, remainingIds, batchDone) => {
            if (cosRt.closed) return
            const prog = summarizeActionCard(details.actions, results)
            acCtx.actionCards.record(agent, {
              cardId: proposal.cardId,
              action: 'cos_action',
              phase: 'running',
              data: toJsonClean({
                deskId: targetDeskId,
                results,
                executionId,
                displays: withSkipped(displays, prog),
                completedCount: prog.completedCount,
                failedCount: prog.failedCount,
                totalCount: prog.totalCount,
                supersededIds: prog.supersededIds,
                runningItemId: nextRunningItemId,
                runningItemIds: remainingIds,
                runningVerb: verb,
                runningCount: pendingTargets.length,
                runningBatchDone: batchDone,
              }),
            })
          }

          try {
            recordProgress(pendingTargets[0].id, pendingTargets.map(a => a.id), 0)
            for (let idx = 0; idx < pendingTargets.length; idx += 1) {
              const item = pendingTargets[idx]
              if (results[item.id]?.ok === true) continue
              let fact = facts[item.id]
              try {
                const live = cosRt.actionDesk(details.deskId, callerSid).desk
                if (cosRt.closed || live?.id !== targetDeskId) throw new CosHttpError('Desk unavailable', 403, 'forbidden')
                if (idx > 0) {
                  const fresh = await cosRt.readDisplaySources([item], [live])
                  const checked = resolveActionDisplay(item, live, fresh.get(targetDeskId))
                  fact = { ...checked, first: fact.first, token: checked.current && cosRt.confirmationToken(item, checked.current) }
                }
                if (fact.code || !fact.current) throw new CosHttpError('Target unavailable', 409, fact.code || 'unavailable', { unknown: false })
                const isPrWrite = PR_WRITE_ACTION_OPS.has(item.op)
                const token = isPrWrite
                  ? (typeof payload?.displayTokens?.[item.id] === 'string' ? payload.displayTokens[item.id] : '')
                  : (payload?.displayTokens?.[item.id] ?? (fact.first && cosRt.confirmationToken(item, fact.first)))
                const needsConfirmation = isPrWrite || item.op === 'delete_loop' || item.force || item.allowDuplicate
                  || item.behavior === 'interrupt' || (item.op === 'toggle_loop' && item.enabled === undefined)
                  || (item.op === 'toggle_schedule' && item.active === undefined)
                if ((!token && needsConfirmation) || (token && token !== fact.token) || fact.token !== facts[item.id].token) {
                  throw new CosHttpError('Target changed; review before retrying', 409, 'changed', { unknown: false })
                }
                if (item.op === 'steer' && item.behavior === 'interrupt') {
                  fact = {
                    ...fact,
                    expectedTurnId: payload?.turnIds?.[item.id],
                    clearQueueToken: payload?.clearQueues?.[item.id],
                    previous: results[item.id],
                  }
                } else if (item.op === 'dispatch' && results[item.id]) {
                  fact = {
                    ...fact,
                    previous: results[item.id],
                  }
                }
                const itemOv = tierOverrides.has(item.id) ? { workerTier: tierOverrides.get(item.id) } : null
                const executed = await runSingleActionItem(item, targetDeskId, callerSid, `action-card:${proposal.cardId}`, itemOv, fact)
                results[item.id] = executed.result
                displays[item.id] = executed.display
              } catch (err) {
                if (item.op === 'dispatch' && !item.idempotencyKey && !item.allowDuplicate
                  && err instanceof CosHttpError && err.code === 'duplicate_active_dispatch' && err.extra?.sessionId
                  && err.extra.deskId === targetDeskId && cosRt.isWorkerRunning(err.extra.sessionId)) {
                  results[item.id] = toJsonClean({
                    ok: true,
                    reconciled: true,
                    reconciledFromSessionId: err.extra.sessionId,
                    sessionId: err.extra.sessionId,
                    taskId: err.extra.taskId ?? null,
                    identifier: err.extra.identifier ?? null,
                    summary: `${err.extra.identifier ?? err.extra.taskId ?? 'task'} already dispatched`,
                  })
                  displays[item.id] = executionDisplay(item, fact, results[item.id])
                } else {
                  const code = err instanceof CosHttpError ? err.code : 'failed'
                  displays[item.id] = executionDisplay(item, fact, { ok: false }, null, code)
                  const previous = results[item.id]
                  const partial = code === 'dispatch_precondition_failed' || code === 'dispatch_outcome_unknown'
                  const explicitKnownFalse = err instanceof CosHttpError && err.extra?.unknown === false
                  const explicitUnknownTrue = err instanceof CosHttpError && err.extra?.unknown === true
                  const preservedTaskId = err instanceof CosHttpError && err.extra?.taskId
                    ? err.extra.taskId
                    : (item.op === 'dispatch' && previous?.taskId ? previous.taskId : undefined)
                  const preservedIdentifier = err instanceof CosHttpError && err.extra?.identifier
                    ? err.extra.identifier
                    : (item.op === 'dispatch' && previous?.identifier ? previous.identifier : undefined)
                  results[item.id] = {
                    ...(previous?.stopStatus || previous?.sendStatus ? previous : {}),
                    ok: false,
                    code,
                    ...(preservedTaskId ? { taskId: preservedTaskId } : {}),
                    ...(preservedIdentifier ? { identifier: preservedIdentifier } : {}),
                    ...(partial ? {
                      sessionId: err.extra?.sessionId ?? null,
                      dispatchId: err.extra?.dispatchId,
                      ...(typeof err.extra?.sessionRolledBack === 'boolean' ? { sessionRolledBack: err.extra.sessionRolledBack } : {}),
                    } : {}),
                    ...(explicitUnknownTrue || code === 'unknown' || code === 'dispatch_outcome_unknown'
                      || (!partial && !explicitKnownFalse && (!(err instanceof CosHttpError) || err.status >= 500))
                      ? { unknown: true } : {}),
                    error: cleanSingleLine(err?.message ?? String(err), 200),
                  }
                }
              }
              if (executionId) results[item.id].executionId = executionId
              else delete results[item.id].executionId
              const remainingItems = pendingTargets.slice(idx + 1).filter(next => results[next.id]?.ok !== true)
              if (remainingItems.length > 0 && !cosRt.closed) {
                recordProgress(remainingItems[0].id, remainingItems.map(a => a.id), idx + 1)
              }
            }

            const finalSummary = summarizeActionCard(details.actions, results)
            const decision = {
              cardId: proposal.cardId,
              action: 'cos_action',
              phase: finalSummary.phase,
              data: toJsonClean({
                deskId: targetDeskId,
                results,
                executionId,
                displays: withSkipped(displays, finalSummary),
                completedCount: finalSummary.completedCount,
                failedCount: finalSummary.failedCount,
                totalCount: finalSummary.totalCount,
                supersededIds: finalSummary.supersededIds,
                runningItemId: null,
                runningItemIds: [],
              }),
            }
            if (!cosRt.closed) acCtx.actionCards.record(agent, decision)
            return { status: 'settled', decision }
          } finally {
            inFlightActionCards.delete(cardKey)
          }
        },
      })
      return () => {
        cosRt.actionCardsAvailable = false
        offKind?.()
      }
    }, 'chief-of-staff: actionCards cos_action')
  })
}
