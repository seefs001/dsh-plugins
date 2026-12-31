import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { extractRecentOwnerMessages, judgeComboGrantAuthorization } from '../decision-model.js'
import { setBoundedMap } from '../session-lifecycle.js'
import {
  AUTO_DONE_POLICIES,
  buildWorkerKickoff,
  capabilitiesForGrantTier,
  computeEffectiveL2DispatchCap,
  DEFAULT_PROJECT_ID,
  getTaskDependencyInfo,
  isAcpBypassModeId,
  matchesAllowedProject,
  MAX_ACP_MODE_LEN,
  MAX_ENGINE_LEN,
  normalizeAcpModeId,
  normalizeDispatchDefaults,
  normalizeEngineRef,
  normalizeModelSelection,
  normalizeSkillList,
  parseDispatchGrantTier,
  parseDispatchSkills,
  parseWorkerTier,
  prependSkillsToPrompt,
  recommendWorkerTier,
  resolveBoardProjectByRef,
  resolveEffectiveGrantTier,
  resolveWorkerModelSelection,
  sanitizeDispatchGrant,
  sanitizeDisplay,
  taskBelongsToDesk,
  TURN_MODE_TTL_MS,
} from '../state.js'
import {
  cleanOptStr,
  CosHttpError,
  dispatchPaths,
  hashTitleKey,
  isAcpProvider,
  MAX_SESSION_CACHE,
  NEW_TASK_IDEMPOTENCY_TTL_MS,
  parseModelSelectionInput,
  probeWorkerGitFact,
  PROMPT_TIMEOUT_MS,
  ROLES_BRIDGE_KEY,
  WATCH_VALUES,
} from './parsers.js'
import { prepareDaemonDispatch, removeRemoteWorktree, signExecutionPolicyEnvelope } from './remote-daemon.js'

export function registerCosDispatch(cosRt) {
  const {
    ctx,
    inFlightDispatches,
    store,
    recentNewTaskDispatches,
    inFlightDispatchCountByDesk,
    runDispatchCounts,
    trackedWorkersBySession,
    sessionComboGrants,
  } = cosRt

  const dispatchTask = async (opts = {}, callerSessionId = null, internalOpts = {}) => {
    await cosRt.ensureReady()
    const tb = cosRt.getTaskBoard()
    if (!tb) throw new CosHttpError('dsh-task-board service is not active', 503, 'board_unavailable')
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const callerMode = !internalOpts?.ownerInitiated && callerSessionId ? cosRt.getActiveTurnMode(callerSessionId) : null
    if (callerMode?.mode === 'reply-only') {
      throw new CosHttpError(
        'REPLY_ONLY: This turn runs without tools; worker dispatch is blocked.',
        403,
        'reply_only_blocked',
      )
    }
    let activeGrant = null
    if (callerMode?.mode === 'auto-relay') {
      activeGrant = sanitizeDispatchGrant(callerMode.dispatchGrant, targetDesk.id)
      if (!activeGrant) {
        throw new CosHttpError(
          'AUTO_RELAY_READONLY: Background relay turns cannot dispatch workers without a valid L2 dispatch grant for this desk.',
          403,
          'auto_relay_readonly',
        )
      }
    } else if (callerMode?.mode === 'loop') {
      activeGrant = callerMode.loopMode === 'autonomy_l2'
        ? sanitizeDispatchGrant(callerMode.dispatchGrant, targetDesk.id)
        : null
      if (!activeGrant) {
        throw new CosHttpError(
          'LOOP_REPORT_ONLY: Scheduled loop runs in report_only mode (or lacks a valid L2 project whitelist); cos_dispatch is blocked.',
          403,
          'loop_report_only',
          { deskId: targetDesk.id, loopIds: callerMode.loopIds ?? [] },
        )
      }
    }
    const callerDepth = callerSessionId ? (tb.getDispatchMeta?.(callerSessionId)?.dispatchDepth ?? 0) : 0
    if (callerDepth >= targetDesk.maxDispatchDepth) {
      throw new CosHttpError(
        `nested_worker_depth_exceeded: depth ${callerDepth + 1} exceeds maxDispatchDepth ${targetDesk.maxDispatchDepth}`,
        403,
        'nested_worker_depth_exceeded',
      )
    }
    const nextDepth = callerDepth + 1
    let dispatchSkills
    if (opts.skills === undefined) {
      dispatchSkills = normalizeSkillList(targetDesk.skillsHint)
    } else {
      const parsedSkills = parseDispatchSkills(opts.skills)
      if (!parsedSkills.ok) throw new CosHttpError(parsedSkills.error, 400, 'invalid_skills')
      dispatchSkills = parsedSkills.skills
    }
    const parsedWorkerTier = parseWorkerTier(opts.workerTier)
    if (!parsedWorkerTier.ok) throw new CosHttpError(parsedWorkerTier.error, 400, 'invalid_worker_tier')
    const explicitModelSelection = parseModelSelectionInput(opts.modelSelection, 'modelSelection')
    const explicitEngine = opts.engine !== undefined && opts.engine !== null && opts.engine !== ''
      ? normalizeEngineRef(opts.engine)
      : null
    if (opts.engine !== undefined && opts.engine !== null && opts.engine !== '' && (!explicitEngine || String(opts.engine).trim().length > MAX_ENGINE_LEN)) {
      throw new CosHttpError(`engine must be a non-empty string of up to ${MAX_ENGINE_LEN} characters`, 400, 'invalid_engine')
    }
    const explicitAcpModeId = opts.acpModeId !== undefined && opts.acpModeId !== null && opts.acpModeId !== ''
      ? normalizeAcpModeId(opts.acpModeId)
      : null
    if (opts.acpModeId !== undefined && opts.acpModeId !== null && opts.acpModeId !== '' && (!explicitAcpModeId || String(opts.acpModeId).trim().length > MAX_ACP_MODE_LEN)) {
      throw new CosHttpError(`acpModeId must be a non-empty string of up to ${MAX_ACP_MODE_LEN} characters`, 400, 'invalid_acp_mode')
    }
    const hasAbsPath = list => Array.isArray(list) && list.some(p => typeof p === 'string' && isAbsolute(p.trim()))
    let pathBaseCwd = null
    if (hasAbsPath(opts.readPaths) || hasAbsPath(opts.writePaths)) {
      if (typeof opts.cwd === 'string' && opts.cwd.trim()) {
        pathBaseCwd = opts.cwd.trim()
      } else {
        const pathBoardState = await tb.getState()
        const pathProjects = pathBoardState.projects ?? []
        const rawPathTaskRef = typeof opts.taskId === 'string' && opts.taskId.trim()
          ? opts.taskId.trim()
          : (typeof opts.task === 'string' && opts.task.trim() ? opts.task.trim() : '')
        const matchedPathTask = rawPathTaskRef ? cosRt.resolveBoardTask(pathBoardState, rawPathTaskRef) : null
        const pathProjectRef = opts.projectId ?? opts.project ?? targetDesk.defaultProjectId
        const emptyPathMap = new Map()
        const pathProject = matchedPathTask
          ? pathProjects.find(p => p.id === matchedPathTask.task.projectId)
          : pathProjectRef
            ? resolveBoardProjectByRef(pathProjects, pathProjectRef)
            : (pathProjects.find(p => p.id === DEFAULT_PROJECT_ID && taskBelongsToDesk(targetDesk, cosRt.registry, { projectId: p.id }, emptyPathMap))
              ?? pathProjects.find(p => taskBelongsToDesk(targetDesk, cosRt.registry, { projectId: p.id }, emptyPathMap))
              ?? pathProjects[0])
        pathBaseCwd = pathProject?.cwd || targetDesk.cwd || null
      }
    }
    const readPaths = dispatchPaths(opts.readPaths, { baseCwd: pathBaseCwd, fieldName: 'readPaths' })
    const writePaths = dispatchPaths(opts.writePaths, { baseCwd: pathBaseCwd, fieldName: 'writePaths' })
    const parsedGrantTier = parseDispatchGrantTier(opts.grantTier)
    if (!parsedGrantTier.ok) throw new CosHttpError(parsedGrantTier.error, 400, 'invalid_grant_tier')
    const effectiveGrantTier = resolveEffectiveGrantTier({
      grantTier: parsedGrantTier.grantTier,
      writePaths,
    })
    const isElevatedComboGrant = effectiveGrantTier === 'edit_commit' || effectiveGrantTier === 'edit_commit_push'
    const allowServiceRestart = opts.allowServiceRestart === true
    const allowCardReceipt = typeof opts.allowCardReceipt === 'boolean' ? opts.allowCardReceipt : undefined
    const grantReason = cleanOptStr(opts.grantReason, 320) || null
    const allowedBranch = cleanOptStr(opts.allowedBranch, 128) || null
    if (allowedBranch && (!/^[A-Za-z0-9._/@-]+$/.test(allowedBranch) || allowedBranch.includes('..') || allowedBranch.startsWith('-'))) {
      throw new CosHttpError('allowedBranch contains invalid git branch characters', 400, 'invalid_allowed_branch')
    }
    if (effectiveGrantTier === 'read_only' && Array.isArray(writePaths) && writePaths.length > 0) {
      throw new CosHttpError('grantTier "read_only" conflicts with non-empty writePaths', 400, 'invalid_grant_scope')
    }
    if (isElevatedComboGrant && Array.isArray(writePaths) && writePaths.length === 0) {
      throw new CosHttpError(`grantTier "${effectiveGrantTier}" conflicts with read-only writePaths: []`, 400, 'invalid_grant_scope')
    }
    if (
      (callerMode?.mode === 'auto-relay' || callerMode?.mode === 'loop')
      && (isElevatedComboGrant || allowServiceRestart)
    ) {
      if (callerMode.mode === 'auto-relay') callerMode.hardDenied = true
      throw new CosHttpError(
        `COMBO_GRANT_OWNER_ONLY: grantTier "${effectiveGrantTier}" is prohibited in background ${callerMode.mode} turns.`,
        403,
        'combo_grant_owner_only',
        { deskId: targetDesk.id, grantTier: effectiveGrantTier },
      )
    }
    const dispatchDefaults = targetDesk.dispatchDefaults ?? normalizeDispatchDefaults({})
    const rawAutoDone = opts.autoDonePolicy !== undefined && opts.autoDonePolicy !== null && opts.autoDonePolicy !== ''
      ? String(opts.autoDonePolicy).trim()
      : ''
    if (rawAutoDone && !AUTO_DONE_POLICIES.includes(rawAutoDone)) {
      throw new CosHttpError(`autoDonePolicy must be one of ${AUTO_DONE_POLICIES.join(', ')}`, 400, 'invalid_auto_done_policy')
    }
    const effectiveAutoDonePolicy = rawAutoDone || dispatchDefaults.autoDonePolicy || 'auto'
    let effectiveGrantReason = grantReason
    let comboGrantJudgeResult = null
    if ((isElevatedComboGrant || allowServiceRestart) && !internalOpts?.ownerInitiated) {
      if (dispatchDefaults.comboGrantPolicy === 'action_card_only') {
        throw new CosHttpError(
          `COMBO_GRANT_REQUIRES_ACTION_CARD: desk "${targetDesk.id}" requires owner Action Card sign-off for grantTier "${effectiveGrantTier}".`,
          403,
          'combo_grant_requires_action_card',
          { deskId: targetDesk.id, grantTier: effectiveGrantTier },
        )
      }
      if (targetDesk.decisionModelSelection) {
        const judgeSid = callerSessionId || targetDesk.activeSessionId || null
        const callerEvents = judgeSid ? await cosRt.readWorkerEventsSnapshot(judgeSid) : null
        const ownerMessages = extractRecentOwnerMessages(callerEvents)
        comboGrantJudgeResult = await judgeComboGrantAuthorization(ctx, {
          modelSelection: targetDesk.decisionModelSelection,
          ownerMessages,
          grantTier: effectiveGrantTier,
          allowedBranch,
          allowServiceRestart,
          writePaths,
          taskTitle: typeof opts.title === 'string' ? opts.title.trim() : '',
          taskIdentifier: typeof opts.taskId === 'string' ? opts.taskId.trim() : (typeof opts.task === 'string' ? opts.task.trim() : ''),
          grantReason,
          sessionId: judgeSid,
        })
        if (comboGrantJudgeResult.ok && comboGrantJudgeResult.decision === 'deny') {
          throw new CosHttpError(
            `COMBO_GRANT_JUDGE_DENIED: decision model rejected grantTier "${effectiveGrantTier}" (${comboGrantJudgeResult.reason}).`,
            403,
            'combo_grant_judge_denied',
            { deskId: targetDesk.id, grantTier: effectiveGrantTier, decisionJudge: comboGrantJudgeResult },
          )
        }
        if (!comboGrantJudgeResult.ok || comboGrantJudgeResult.decision !== 'allow' || comboGrantJudgeResult.confidence !== 'high') {
          throw new CosHttpError(
            `COMBO_GRANT_REQUIRES_ACTION_CARD: decision model could not confirm explicit owner authorization for grantTier "${effectiveGrantTier}" (${comboGrantJudgeResult.reason}). Emit an Action Card for 1-click owner approval.`,
            403,
            'combo_grant_requires_action_card',
            { deskId: targetDesk.id, grantTier: effectiveGrantTier, decisionJudge: comboGrantJudgeResult },
          )
        }
        if (!effectiveGrantReason && comboGrantJudgeResult.reason) {
          effectiveGrantReason = comboGrantJudgeResult.reason
        }
      } else if (!effectiveGrantReason) {
        throw new CosHttpError(
          `COMBO_GRANT_REASON_REQUIRED: grantTier "${effectiveGrantTier}" requires a non-empty grantReason citing the owner's explicit authorization in this turn.`,
          400,
          'combo_grant_reason_required',
          { deskId: targetDesk.id, grantTier: effectiveGrantTier },
        )
      }
    }
    const recommendation = recommendWorkerTier({ ...opts, writePaths })
    const resolveAcpGuardrailedPlan = ({
      bridge,
      rawEngine,
      model = undefined,
      reasoningEffort = undefined,
      requestedModeId = null,
      modeWasExplicit = false,
    }) => {
      let resolved = bridge.resolveEngine({
        engine: rawEngine,
        ...(model ? { model } : {}),
        ...(reasoningEffort ? { reasoningEffort } : {}),
        ...(requestedModeId ? { modeId: requestedModeId } : {}),
      })
      if (!resolved?.ok && resolved?.code === 'invalid_mode' && !modeWasExplicit && requestedModeId) {
        resolved = bridge.resolveEngine({
          engine: rawEngine,
          ...(model ? { model } : {}),
          ...(reasoningEffort ? { reasoningEffort } : {}),
        })
      }
      if (!resolved?.ok) {
        const code = resolved?.code === 'unknown_engine'
          ? 'acp_engine_unavailable'
          : (resolved?.code === 'invalid_mode' ? 'invalid_acp_mode' : 'invalid_model_selection')
        const status = code === 'acp_engine_unavailable' ? 409 : 400
        return {
          ok: false,
          status,
          code,
          message: resolved?.message || `ACP engine "${rawEngine}" is unavailable`,
          extra: { engine: rawEngine, ...(requestedModeId ? { acpModeId: requestedModeId } : {}) },
        }
      }
      const providerInfo = (bridge.listProviders?.() ?? []).find(p => p.id === resolved.providerId) ?? null
      const modes = Array.isArray(providerInfo?.modes) ? providerInfo.modes : []
      const isReadOnly = Array.isArray(writePaths) && writePaths.length === 0
      let effectiveModeId = resolved.modeId ?? null
      let effectiveBypass = false
      let readonlyAdvisory = null
      if (effectiveModeId && isAcpBypassModeId(effectiveModeId)) {
        if (activeGrant) {
          return {
            ok: false,
            status: 403,
            code: 'l2_grant_engine_denied',
            message: 'L2_GRANT_ENGINE_DENIED: ACP bypass/yolo mode is prohibited under an autonomy_l2 grant.',
            extra: { deskId: targetDesk.id, engine: resolved.providerId, acpModeId: effectiveModeId },
          }
        }
        if (dispatchDefaults.allowAcpBypass !== true) {
          if (modeWasExplicit) {
            return {
              ok: false,
              status: 403,
              code: 'acp_bypass_denied',
              message: 'ACP_BYPASS_DENIED: bypass/yolo mode requires explicit desk dispatchDefaults.allowAcpBypass: true.',
              extra: { deskId: targetDesk.id, engine: resolved.providerId, acpModeId: effectiveModeId },
            }
          }
          effectiveModeId = null
        } else {
          effectiveBypass = true
        }
      }
      if (!effectiveModeId) {
        if (isReadOnly) {
          const planMode = modes.find(m => !m.isBypass && m.id.toLowerCase() === 'plan')
            ?? modes.find(m => !m.isBypass && /^(?:ask|read[-_]?only)$/iu.test(m.id))
            ?? null
          if (planMode) {
            effectiveModeId = planMode.id
          } else {
            const safeDefault = providerInfo?.defaultMode && !isAcpBypassModeId(providerInfo.defaultMode)
              ? providerInfo.defaultMode
              : null
            effectiveModeId = safeDefault ?? modes.find(m => !m.isBypass)?.id ?? null
            readonlyAdvisory = {
              code: 'acp_readonly_advisory',
              message: `ACP engine "${resolved.providerId}" does not advertise a read-only/plan mode; writePaths=[] is advisory because external CLI tools bypass DSH pre-execute hooks.`,
            }
          }
        } else {
          const safeDefault = providerInfo?.defaultMode && !isAcpBypassModeId(providerInfo.defaultMode)
            ? providerInfo.defaultMode
            : null
          effectiveModeId = safeDefault
            ?? modes.find(m => !m.isBypass && /^(?:accept[-_]?edits|acceptedits|default|auto|agent)$/iu.test(m.id))?.id
            ?? modes.find(m => !m.isBypass)?.id
            ?? null
        }
      }
      return {
        ok: true,
        acpPlan: {
          providerId: resolved.providerId,
          route: resolved.route,
          label: resolved.label,
          modelSelection: resolved.modelSelection,
          modeId: effectiveModeId,
          bypass: effectiveBypass,
          steering: resolved.steering === true,
        },
        readonlyAdvisory,
      }
    }

    let acpPlan = null
    let acpDegraded = false
    let acpDegradedWarning = null
    let acpReadonlyAdvisory = null
    let resolvedWorkerModel = null
    const baseTier = parsedWorkerTier.workerTier ?? recommendation.recommendedWorkerTier
    if (explicitModelSelection) {
      if (isAcpProvider(explicitModelSelection.provider)) {
        const acpBridge = cosRt.getAcpWorkbenchBridge()
        if (!acpBridge || typeof acpBridge.resolveEngine !== 'function') {
          throw new CosHttpError(
            `ACP engine "${explicitModelSelection.provider}" is unavailable (dsh-acp-workbench is not active).`,
            409,
            'acp_engine_unavailable',
            { provider: explicitModelSelection.provider },
          )
        }
        const checked = resolveAcpGuardrailedPlan({
          bridge: acpBridge,
          rawEngine: explicitModelSelection.provider,
          model: explicitModelSelection.model,
          reasoningEffort: explicitModelSelection.reasoningEffort,
          requestedModeId: explicitAcpModeId,
          modeWasExplicit: Boolean(explicitAcpModeId),
        })
        if (!checked.ok) throw new CosHttpError(checked.message, checked.status, checked.code, checked.extra)
        acpPlan = checked.acpPlan
        acpReadonlyAdvisory = checked.readonlyAdvisory
        resolvedWorkerModel = {
          workerTier: 'custom',
          requestedWorkerTier: baseTier,
          modelSelection: acpPlan.modelSelection,
          fallbackToDefault: false,
        }
      } else {
        resolvedWorkerModel = resolveWorkerModelSelection(targetDesk, {
          workerTier: baseTier,
          modelSelection: explicitModelSelection,
        })
      }
    } else if (explicitEngine) {
      if (explicitEngine.toLowerCase() === 'dsh') {
        resolvedWorkerModel = resolveWorkerModelSelection(targetDesk, {
          workerTier: baseTier,
          modelSelection: null,
        })
      } else {
        const acpBridge = cosRt.getAcpWorkbenchBridge()
        if (!acpBridge || typeof acpBridge.resolveEngine !== 'function') {
          throw new CosHttpError(
            `ACP engine "${explicitEngine}" is unavailable (dsh-acp-workbench is not active).`,
            409,
            'acp_engine_unavailable',
            { engine: explicitEngine },
          )
        }
        const checked = resolveAcpGuardrailedPlan({
          bridge: acpBridge,
          rawEngine: explicitEngine,
          requestedModeId: explicitAcpModeId,
          modeWasExplicit: Boolean(explicitAcpModeId),
        })
        if (!checked.ok) throw new CosHttpError(checked.message, checked.status, checked.code, checked.extra)
        acpPlan = checked.acpPlan
        acpReadonlyAdvisory = checked.readonlyAdvisory
        resolvedWorkerModel = {
          workerTier: 'custom',
          requestedWorkerTier: baseTier,
          modelSelection: acpPlan.modelSelection,
          fallbackToDefault: false,
        }
      }
    } else if (dispatchDefaults.defaultEngine && dispatchDefaults.defaultEngine.toLowerCase() !== 'dsh') {
      const acpBridge = cosRt.getAcpWorkbenchBridge()
      const requestedMode = explicitAcpModeId || dispatchDefaults.defaultAcpModeId || null
      const checked = acpBridge && typeof acpBridge.resolveEngine === 'function'
        ? resolveAcpGuardrailedPlan({
            bridge: acpBridge,
            rawEngine: dispatchDefaults.defaultEngine,
            requestedModeId: requestedMode,
            modeWasExplicit: Boolean(explicitAcpModeId),
          })
        : {
            ok: false,
            status: 409,
            code: 'acp_engine_unavailable',
            message: `Default ACP engine "${dispatchDefaults.defaultEngine}" is unavailable (dsh-acp-workbench is not active).`,
            extra: { engine: dispatchDefaults.defaultEngine },
          }
      if (checked.ok) {
        acpPlan = checked.acpPlan
        acpReadonlyAdvisory = checked.readonlyAdvisory
        resolvedWorkerModel = {
          workerTier: 'custom',
          requestedWorkerTier: baseTier,
          modelSelection: acpPlan.modelSelection,
          fallbackToDefault: false,
        }
      } else if (checked.code === 'acp_engine_unavailable' && dispatchDefaults.acpFallbackPolicy === 'fallback_default') {
        acpDegraded = true
        acpDegradedWarning = {
          code: 'acp_engine_degraded',
          message: `Default ACP engine "${dispatchDefaults.defaultEngine}" is unavailable; fell back to DSH default worker model.`,
        }
        resolvedWorkerModel = resolveWorkerModelSelection(targetDesk, {
          workerTier: baseTier,
          modelSelection: null,
        })
      } else {
        throw new CosHttpError(checked.message, checked.status, checked.code, checked.extra)
      }
    } else {
      resolvedWorkerModel = resolveWorkerModelSelection(targetDesk, {
        workerTier: baseTier,
        modelSelection: null,
      })
    }
    const resolvedEngineKey = acpPlan ? `acp:${acpPlan.providerId}` : 'dsh'
    const rawTaskRef = opts.taskId ?? opts.task ?? null
    const isExistingTask = Boolean(rawTaskRef)
    const cleanTitle = typeof opts.title === 'string' ? opts.title.trim() : ''
    if (!isExistingTask && !cleanTitle) {
      throw new CosHttpError('taskId (or title to create a new task) is required', 400, 'missing_task')
    }
    const initialBoardState = await tb.getState()
    const projects = initialBoardState.projects ?? []
    const preMatched = isExistingTask ? cosRt.resolveBoardTask(initialBoardState, rawTaskRef) : null
    if (isExistingTask && !preMatched) throw new CosHttpError('Task unavailable or ambiguous', 409, 'changed')
    const canonicalTaskId = preMatched?.task.id ?? null
    const projectRef = opts.projectId ?? opts.project ?? targetDesk.defaultProjectId
    const emptySessionDeskMap = new Map()
    const initialProject = isExistingTask
      ? projects.find(p => p.id === preMatched.task.projectId)
      : projectRef
        ? resolveBoardProjectByRef(projects, projectRef)
        : (projects.find(p => p.id === DEFAULT_PROJECT_ID && taskBelongsToDesk(targetDesk, cosRt.registry, { projectId: p.id }, emptySessionDeskMap))
          ?? projects.find(p => taskBelongsToDesk(targetDesk, cosRt.registry, { projectId: p.id }, emptySessionDeskMap))
          ?? projects[0])
    if (!initialProject || [opts.projectId, opts.project].some(ref =>
      ref != null && resolveBoardProjectByRef(projects, ref)?.id !== initialProject.id)) {
      throw new CosHttpError('Task and requested project must match', 409, 'project_mismatch')
    }
    const resolvedProjectId = initialProject.id
    const projectCwd = initialProject.cwd ?? null
    const assertTarget = state => {
      const project = state.projects?.find(p => p.id === resolvedProjectId)
      if (!project || (project.cwd ?? null) !== projectCwd
        || (activeGrant && !matchesAllowedProject(activeGrant.allowedProjects, project))) {
        throw new CosHttpError('Project changed', 409, 'changed')
      }
    }
    if (activeGrant) {
      const l2Check = await cosRt.validateL2DispatchGuardrails({
        grant: activeGrant,
        targetDesk,
        opts,
        callerSessionId,
        boardState: initialBoardState,
      })
      if (!l2Check.ok) {
        throw new CosHttpError(l2Check.message, l2Check.status, l2Check.code, l2Check.extra ?? null)
      }
      if (l2Check.targetProject.id !== resolvedProjectId) throw new CosHttpError('Project changed', 409, 'changed')
    }
    const expected = internalOpts.expected
    if (expected && ((expected.projectId && expected.projectId !== resolvedProjectId)
      || (isExistingTask && canonicalTaskId !== expected.id))) {
      throw new CosHttpError('Task changed', 409, 'changed')
    }
    const allowDuplicate = opts.allowDuplicate === true
    const explicitIdemKey = typeof opts.idempotencyKey === 'string' ? opts.idempotencyKey.trim() : ''
    if (explicitIdemKey.length > 160) throw new CosHttpError('Idempotency key too long', 400, 'invalid_idempotency_key')
    const defaults = targetDesk.dispatchDefaults ?? normalizeDispatchDefaults({})
    const execPlan = cosRt.extensions
      ? await cosRt.extensions.resolveExecutionForDispatch({
          desk: targetDesk,
          requestedTarget: opts.executionTarget,
          requestedHost: opts.targetHost,
          requestedMachineId: opts.targetMachineId ?? opts.machineId ?? opts.machineSelector?.machineId,
          requestedMachineTags: opts.targetMachineTags ?? opts.machineSelector?.tags,
          requestedUseWorktree: typeof opts.useWorktree === 'boolean' ? opts.useWorktree : undefined,
          offlinePolicy: opts.offlinePolicy ?? opts.machineSelector?.offlinePolicy ?? 'fail_fast',
        })
      : null
    if (execPlan?.failClosed) {
      throw new CosHttpError(execPlan.message, execPlan.status || 503, execPlan.code || 'MACHINE_OFFLINE', { deskId: targetDesk.id, executionTarget: execPlan.executionTarget, targetHost: execPlan.targetHost, machineId: execPlan.machineId })
    }
    if (execPlan?.queuedOffline) {
      if (isExistingTask && typeof tb?.startTaskSession === 'function') {
        const queued = await tb.startTaskSession({ taskId: canonicalTaskId, targetMachineId: execPlan.machineId, targetMachineTags: execPlan.targetMachineTags, offlinePolicy: 'queue_until_online', dispatchedBy: 'chief-of-staff', deskId: targetDesk.id, useWorktree: execPlan.useWorktree })
        if (queued?.queued) return { ...queued, deskId: targetDesk.id, executionTarget: execPlan.executionTarget }
      }
      return { ok: true, queued: true, status: 'queued_machine_offline', code: 'MACHINE_OFFLINE', deskId: targetDesk.id, taskId: canonicalTaskId, machineId: execPlan.machineId, targetHost: execPlan.targetHost, executionTarget: execPlan.executionTarget, message: execPlan.message }
    }
    const effectiveExecutionTarget = execPlan?.executionTarget ?? (defaults.useWorktree ? 'local_worktree' : 'local_direct')
    const effectiveTargetHost = execPlan?.targetHost ?? null
    const requestedExecutionTarget = execPlan?.requestedExecutionTarget ?? null
    const requestedTargetHost = execPlan?.requestedTargetHost ?? null
    const plannedExecHostHandle = execPlan?.execHostHandle ?? null
    const plannedDaemonMachineId = execPlan?.bindingMode === 'dshd' ? execPlan.machineId : null
    const effectiveUseWorktree = plannedExecHostHandle
      ? false
      : ((activeGrant && activeGrant.requireWorktree !== false)
        || (typeof opts.useWorktree === 'boolean'
          ? opts.useWorktree
          : (execPlan ? execPlan.useWorktree : defaults.useWorktree === true)))
    const explicitBranchName = cleanOptStr(opts.branchName, 128) || null
    const effectiveBaseRef = cleanOptStr(opts.baseRef, 128) || defaults.baseRef || null
    if (effectiveGrantTier === 'edit_commit_push' && !effectiveUseWorktree && !allowedBranch) {
      throw new CosHttpError(
        'COMBO_GRANT_BRANCH_REQUIRED: grantTier "edit_commit_push" without useWorktree: true requires an explicit allowedBranch.',
        400,
        'combo_grant_branch_required',
        { deskId: targetDesk.id, grantTier: effectiveGrantTier },
      )
    }
    if (opts.roleId != null && (typeof opts.roleId !== 'string' || !opts.roleId.trim() || opts.roleId.trim().length > 128)) {
      throw new CosHttpError('Invalid worker role', 400, 'dispatch_precondition_failed')
    }
    const roleId = cleanOptStr(opts.roleId, 128) || targetDesk.defaultRoleId || null
    const mode = opts.mode === 'blank' ? 'blank' : 'brief'
    const watch = opts.watch ?? defaults.watch
    if (!WATCH_VALUES.includes(watch)) throw new CosHttpError('watch must be inbox or notify', 400, 'invalid_watch')
    const pointerBrief = typeof opts.brief === 'string' && opts.brief.trim()
      ? opts.brief.trim()
      : (typeof opts.prompt === 'string' ? opts.prompt.trim() : '')
    const titleDupKey = isExistingTask ? '' : `new:${targetDesk.id}:${resolvedProjectId}:${hashTitleKey(cleanTitle)}`
    const idemKey = explicitIdemKey ? `idem:${targetDesk.id}:${explicitIdemKey}` : ''
    const idempotencyKeyHash = explicitIdemKey ? createHash('sha256').update(explicitIdemKey).digest('hex') : null
    const fingerprint = createHash('sha256').update(JSON.stringify({
      deskId: targetDesk.id, projectId: resolvedProjectId, taskId: canonicalTaskId,
      title: cleanTitle, description: opts.description ?? '', priority: opts.priority ?? '',
      spec: preMatched ? [preMatched.task.title, preMatched.task.description] : null,
      mode, watch, pointerBrief, readPaths, writePaths, dispatchSkills, roleId, allowDuplicate,
      grantTier: effectiveGrantTier, allowedBranch, allowCardReceipt: allowCardReceipt ?? null, allowServiceRestart,
      autoDonePolicy: effectiveAutoDonePolicy,
      workerTier: parsedWorkerTier.workerTier, modelSelection: resolvedWorkerModel.modelSelection,
      engine: resolvedEngineKey, acpModeId: acpPlan?.modeId ?? null,
      executionTarget: requestedExecutionTarget, targetHost: requestedTargetHost,
      useWorktree: effectiveUseWorktree, explicitBranchName, effectiveBaseRef,
      force: opts.force === true, cwd: opts.cwd ?? null, lang: opts.lang === 'en',
    })).digest('hex')
    const checkFingerprint = prior => {
      if (prior.fingerprint !== fingerprint) {
        throw new CosHttpError('Idempotency key already used with different parameters', 409, 'idempotency_conflict')
      }
    }
    const lockKeys = []
    if (idemKey) lockKeys.push(idemKey)
    if (!allowDuplicate) lockKeys.push(isExistingTask ? `task:${canonicalTaskId}` : titleDupKey)
    for (const key of lockKeys) {
      const flight = inFlightDispatches.get(key)
      if (!flight) continue
      if (key === idemKey) {
        checkFingerprint(flight)
        return { ...await flight.promise, deduplicated: true }
      }
      if (flight.deskId !== targetDesk.id) throw new CosHttpError('Task is active in another desk', 409, 'conflict')
      const prior = await flight.promise
      throw new CosHttpError('Task already has an active worker', 409, 'duplicate_active_dispatch', {
        taskId: prior.taskId, identifier: prior.identifier, sessionId: prior.sessionId,
        deskId: prior.deskId, projectId: resolvedProjectId, title: prior.title,
      })
    }
    const dispatchId = randomUUID()
    const executeLockedDispatch = async () => {
      const pending = await store.getPendingDispatches(targetDesk.id)
      const unresolved = pending.find(entry => !entry.record && (
        (idempotencyKeyHash && entry.idempotencyKeyHash === idempotencyKeyHash)
        || (!allowDuplicate && (isExistingTask ? entry.taskId === canonicalTaskId : entry.titleDupKey === titleDupKey))
      ))
      if (unresolved) {
        if (idempotencyKeyHash && unresolved.idempotencyKeyHash === idempotencyKeyHash) checkFingerprint(unresolved)
        throw new CosHttpError('Previous dispatch is unresolved. Inspect the bound task before retrying.', 409, 'dispatch_outcome_unknown', {
          dispatchId: unresolved.dispatchId, taskId: unresolved.taskId, sessionId: unresolved.sessionId ?? null,
        })
      }
      if (idemKey) {
        cosRt.pruneNewTaskIdempotencyCache()
        const cached = recentNewTaskDispatches.get(idemKey)
        if (cached && !cached.result.bookkeepingPending) {
          checkFingerprint(cached)
          return { ...cached.result, deduplicated: true }
        }
        const records = await store.getDispatches(targetDesk.id)
        const previous = records.findLast(rec => rec.idempotencyKeyHash === idempotencyKeyHash
          && (rec.bookkeepingPending || rec.createdAt + NEW_TASK_IDEMPOTENCY_TTL_MS > Date.now()
            || pending.some(entry => entry.dispatchId === rec.dispatchId)))
        if (previous) {
          checkFingerprint(previous)
          const receipt = { ...previous }
          delete receipt.idempotencyKeyHash
          delete receipt.fingerprint
          return { ...receipt, ...recommendation, useWorktree: previous.useWorktree === true, ok: true, deduplicated: true }
        }
      }
      const requestedCwd = typeof opts.cwd === 'string' ? opts.cwd.trim() : ''
      if (effectiveUseWorktree && ((!projectCwd && !requestedCwd && !targetDesk.cwd)
        || (!plannedDaemonMachineId && typeof ctx.get?.('worktrees')?.create !== 'function'))) {
        throw new CosHttpError('An isolated workspace requires a working directory and worktree support', 409, 'dispatch_precondition_failed')
      }
      if (roleId && typeof globalThis[ROLES_BRIDGE_KEY]?.assignSessionRole !== 'function') {
        throw new CosHttpError('Worker role assignment unavailable', 409, 'dispatch_precondition_failed')
      }
      if (acpPlan && plannedExecHostHandle) {
        throw new CosHttpError(
          `ACP engine "${acpPlan.providerId}" runs locally and cannot be combined with remote execution target "${effectiveExecutionTarget}".`,
          409,
          'dispatch_precondition_failed',
        )
      }
      let modelSel = resolvedWorkerModel.modelSelection
      if (modelSel) {
        const resolved = await cosRt.resolveModelForApply(modelSel, { strict: true })
        if (resolved?.selection) modelSel = resolved.selection
      }
      const effectiveMaxDispatchesPerRun = activeGrant
        ? computeEffectiveL2DispatchCap(defaults, activeGrant)
        : defaults.maxDispatchesPerRun
      const runKey = activeGrant
        ? (callerSessionId ? `desk:${targetDesk.id}:session:${callerSessionId}` : `desk:${targetDesk.id}:direct`)
        : (typeof opts.runId === 'string' && opts.runId.trim()
            ? `desk:${targetDesk.id}:run:${opts.runId.trim().slice(0, 128)}`
            : (callerSessionId ? `desk:${targetDesk.id}:session:${callerSessionId}` : `desk:${targetDesk.id}:direct`))

      let reservedSlot = false
      let dispatchSucceeded = false

      await cosRt.withDeskGuardrailLock(targetDesk.id, async () => {
        if (activeGrant) {
          const routerModeNow = await cosRt.getEventRouterMode()
          if (routerModeNow === 'freeze') {
            throw new CosHttpError(
              'ROUTER_FROZEN: event-router is in freeze mode; L2 background dispatch is blocked.',
              423,
              'ROUTER_FROZEN',
              { routerMode: routerModeNow, deskId: targetDesk.id },
            )
          }
        }
        const nowCheck = Date.now()
        cosRt.pruneRunDispatchCounts(nowCheck)
        if (defaults.maxConcurrentWorkers !== null) {
          const [deskDispatches, runtimeSnap] = await Promise.all([
            store.getDispatches(targetDesk.id),
            typeof tb.getRuntimeSnapshot === 'function'
              ? Promise.resolve(tb.getRuntimeSnapshot()).catch(() => null)
              : Promise.resolve(null),
          ])
          const archivedSet = new Set(ctx.get?.('workspaceRegistry')?.archivedSessionIds ?? [])
          const activeWorkers = deskDispatches.filter(rec => cosRt.isActiveDispatchRecord(rec, { now: nowCheck, runtimeSnap, archivedSet }))
          const inFlightCount = inFlightDispatchCountByDesk.get(targetDesk.id) ?? 0
          const totalActive = activeWorkers.length + inFlightCount
          if (totalActive >= defaults.maxConcurrentWorkers) {
            throw new CosHttpError(
              `max_concurrent_workers_exceeded: desk "${targetDesk.id}" already has ${totalActive}/${defaults.maxConcurrentWorkers} active worker(s). Wait for a worker to settle or raise dispatchDefaults.maxConcurrentWorkers.`,
              429,
              'max_concurrent_workers_exceeded',
              {
                deskId: targetDesk.id,
                activeCount: totalActive,
                maxConcurrentWorkers: defaults.maxConcurrentWorkers,
                activeSessions: activeWorkers.map(r => ({
                  sessionId: r.sessionId,
                  taskId: r.taskId ?? null,
                  identifier: r.identifier ?? null,
                })),
              },
            )
          }
        }
        if (effectiveMaxDispatchesPerRun !== null) {
          const curRun = runDispatchCounts.get(runKey)
          const curCount = curRun && curRun.expiresAt > nowCheck ? curRun.count : 0
          if (curCount >= effectiveMaxDispatchesPerRun) {
            throw new CosHttpError(
              `max_dispatches_per_run_exceeded: desk "${targetDesk.id}" reached ${curCount}/${effectiveMaxDispatchesPerRun} dispatches in this run.`,
              429,
              'max_dispatches_per_run_exceeded',
              {
                deskId: targetDesk.id,
                runCount: curCount,
                maxDispatchesPerRun: effectiveMaxDispatchesPerRun,
              },
            )
          }
          runDispatchCounts.set(runKey, { count: curCount + 1, expiresAt: nowCheck + TURN_MODE_TTL_MS })
        }
        inFlightDispatchCountByDesk.set(targetDesk.id, (inFlightDispatchCountByDesk.get(targetDesk.id) ?? 0) + 1)
        reservedSlot = true
      })

      try {
        let taskId = canonicalTaskId
        if (!isExistingTask) {
          if (!allowDuplicate) {
            const [preDispatches, preBoardState, preRuntime] = await Promise.all([
              store.getAllDispatches(cosRt.registry),
              tb.getState(),
              Promise.resolve(tb.getRuntimeSnapshot?.()).catch(() => null),
            ])
            assertTarget(preBoardState)
            const preArchivedSet = new Set(ctx.get?.('workspaceRegistry')?.archivedSessionIds ?? [])
            const dupHit = cosRt.findActiveTitleDuplicate({
              allDispatches: preDispatches.filter(rec => cosRt.isActiveDispatchRecord(rec, {
                runtimeSnap: preRuntime, archivedSet: preArchivedSet,
              })),
              boardState: preBoardState,
              deskId: targetDesk.id,
              projectId: resolvedProjectId,
              title: cleanTitle,
              archivedSet: preArchivedSet,
            })
            if (dupHit) {
              const dupTaskId = dupHit.taskInfo?.task?.id ?? dupHit.rec.taskId ?? null
              const dupIdent = dupHit.taskInfo?.identifier ?? dupHit.rec.identifier ?? dupTaskId ?? cleanTitle
              throw new CosHttpError(
                `duplicate_active_dispatch: "${cleanTitle}" (${dupIdent}) already has an active worker (${dupHit.rec.sessionId}). Steer the existing worker or pass allowDuplicate: true.`,
                409,
                'duplicate_active_dispatch',
                {
                  taskId: dupTaskId,
                  identifier: dupHit.taskInfo?.identifier ?? dupHit.rec.identifier ?? null,
                  title: dupHit.title,
                  sessionId: dupHit.rec.sessionId,
                  deskId: dupHit.rec.deskId ?? targetDesk.id,
                  projectId: dupHit.projectId,
                },
              )
            }
          }
          const created = await tb.runOp({
            action: 'create_task',
            title: cleanTitle,
            ...(opts.description ? { description: String(opts.description) } : {}),
            ...(resolvedProjectId ? { projectId: resolvedProjectId } : {}),
            ...(opts.priority ? { priority: opts.priority } : {}),
          }, { author: 'agent', sessionId: callerSessionId ?? targetDesk.activeSessionId })
          taskId = created?.result?.task?.id ?? null
          if (!taskId || created.result.task.projectId !== resolvedProjectId) {
            throw new CosHttpError('Created task project changed', 409, 'dispatch_precondition_failed', { taskId })
          }
          if (!allowDuplicate) {
            const taskKey = `task:${taskId}`
            if (inFlightDispatches.has(taskKey)) throw new CosHttpError('Task dispatch in progress', 409, 'conflict')
            lockKeys.push(taskKey)
            inFlightDispatches.set(taskKey, flight)
          }
        }
        const boardState = await tb.getState()
        assertTarget(boardState)
        const projectKeyById = new Map((boardState?.projects ?? []).map(p => [p.id, p.key || 'TASK']))
        const matchedInfo = cosRt.resolveBoardTask(boardState, taskId)
        const matchedTask = matchedInfo?.task ?? null
        const matchedIdent = matchedInfo?.identifier ?? null
        const effectiveTaskId = taskId
        if (!matchedTask || matchedTask.id !== taskId || matchedTask.projectId !== resolvedProjectId
          || (preMatched && (preMatched.task.title !== matchedTask.title || preMatched.task.description !== matchedTask.description))) {
          throw new CosHttpError('Task changed', 409, 'changed')
        }

        const [allDispatches, runtimeSnap] = await Promise.all([
          store.getAllDispatches(cosRt.registry),
          typeof tb.getRuntimeSnapshot === 'function'
            ? Promise.resolve(tb.getRuntimeSnapshot()).catch(() => null)
            : Promise.resolve(null),
        ])
        const archivedSet = new Set(ctx.get?.('workspaceRegistry')?.archivedSessionIds ?? [])
        const now = Date.now()

        if (isExistingTask && !allowDuplicate) {
          let activeDispatch = null
          for (let i = allDispatches.length - 1; i >= 0; i -= 1) {
            const rec = allDispatches[i]
            const matchesTarget = rec.taskId && matchedTask
              ? rec.taskId === effectiveTaskId
              : rec.taskId === effectiveTaskId || (matchedIdent && rec.identifier === matchedIdent)
            if (!matchesTarget) continue
            if (cosRt.isActiveDispatchRecord(rec, { now, runtimeSnap, archivedSet })) {
              activeDispatch = rec
              break
            }
          }
          if (activeDispatch?.deskId && activeDispatch.deskId !== targetDesk.id) {
            throw new CosHttpError('Task is active in another desk', 409, 'conflict')
          }
          if (activeDispatch) {
            const dupIdent = matchedIdent ?? activeDispatch.identifier ?? effectiveTaskId
            throw new CosHttpError(
              `duplicate_active_dispatch: ${dupIdent} already has an active worker (${activeDispatch.sessionId}). Steer the existing worker or pass allowDuplicate: true.`,
              409,
              'duplicate_active_dispatch',
              {
                taskId: effectiveTaskId,
                identifier: dupIdent,
                sessionId: activeDispatch.sessionId,
                deskId: activeDispatch.deskId ?? targetDesk.id,
              },
            )
          }
        }

        if (matchedTask && opts.force !== true) {
          const depInfo = getTaskDependencyInfo(boardState, matchedTask)
          if (depInfo.isBlockedByDeps) {
            const taskIdent = `${projectKeyById.get(matchedTask.projectId) || 'TASK'}-${matchedTask.number}`
            const unresolvedDependsOn = depInfo.unresolvedDependsOn.map(d => ({
              id: d.id,
              identifier: d.identifier,
              title: d.title,
              stage: d.stage,
              category: d.category,
            }))
            const cancelledDependsOn = depInfo.cancelledDependsOn.map(d => ({
              id: d.id,
              identifier: d.identifier,
              title: d.title,
              stage: d.stage,
              category: d.category,
            }))
            const summaryText = unresolvedDependsOn.map(d => `${d.identifier} (${d.stage || d.category})`).join(', ')
            throw new CosHttpError(
              `unmet_dependencies: ${taskIdent} has ${unresolvedDependsOn.length} unresolved prerequisite(s): ${summaryText}. Pass force: true to override.`,
              409,
              'unmet_dependencies',
              {
                taskId: matchedTask.id,
                identifier: taskIdent,
                unresolvedDependsOn,
                cancelledDependsOn,
              },
            )
          }
        }

        let explicitCwd = requestedCwd || null
        if (!explicitCwd) {
          if (matchedTask) {
            const proj = (boardState?.projects ?? []).find(p => p.id === matchedTask.projectId)
            if (proj?.cwd) explicitCwd = proj.cwd
          }
          if (!explicitCwd) {
            if (targetDesk.cwd) explicitCwd = targetDesk.cwd
            else {
              explicitCwd = store.deskDirOf(targetDesk.id)
              await mkdir(explicitCwd, { recursive: true })
            }
          }
        }

        const cwdConflicts = []
        if (!effectiveUseWorktree && explicitCwd) {
          const normTargetCwd = explicitCwd.replace(/\/+$/, '')
          const projectCwdById = new Map((boardState?.projects ?? []).map(p => [p.id, p.cwd || '']))
          for (const rec of allDispatches) {
            if (!cosRt.isActiveDispatchRecord(rec, { now, runtimeSnap, archivedSet })) continue
            const liveSess = ctx.get?.('agents')?.get?.(rec.sessionId)?.session ?? ctx.get?.('sessions')?.get?.(rec.sessionId)
            let workerCwd = cosRt.readLiveSessionCwd(liveSess)
            if (!workerCwd && rec.useWorktree !== true) {
              workerCwd = rec.cwd || (rec.projectId ? projectCwdById.get(rec.projectId) || '' : '')
            }
            if (!workerCwd) continue
            const normWorkerCwd = await cosRt.canonicalizeNearestPath(workerCwd)
            const normTargetCanonical = await cosRt.canonicalizeNearestPath(normTargetCwd)
            if (normWorkerCwd && normTargetCanonical && normWorkerCwd === normTargetCanonical) {
              cwdConflicts.push({
                sessionId: rec.sessionId,
                taskId: rec.taskId ?? null,
                identifier: rec.identifier ?? null,
                deskId: rec.deskId ?? null,
              })
            }
          }
        }

        let effectiveBranchName = explicitBranchName
        if (effectiveUseWorktree && !effectiveBranchName && defaults.branchPrefix) {
          const titleSlug = String(matchedTask?.title || cleanTitle || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 32)
          const identSlug = String(matchedIdent || effectiveTaskId || 'task')
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '')
          const suffix = Array.isArray(matchedTask?.sessionIds) && matchedTask.sessionIds.length > 0
            ? `-${Date.now().toString(36).slice(-4)}`
            : ''
          const leaf = titleSlug ? `${identSlug}-${titleSlug}${suffix}` : `${identSlug}${suffix}`
          effectiveBranchName = `${defaults.branchPrefix}/${leaf}`.slice(0, 120)
        }

        const loopGuardNote = activeGrant?.source === 'cos-loop'
          ? '[L2 Loop Guardrail] Work strictly inside the isolated git worktree and stop at uncommitted local edits (do not commit, push, merge, or perform external writes).'
          : ''
        const otherWrites = new Set()
        if (writePaths?.length) {
          for (const rec of allDispatches) {
            if (rec.projectId === resolvedProjectId && cosRt.isActiveDispatchRecord(rec, { now, runtimeSnap, archivedSet })) {
              for (const path of rec.writePaths ?? []) otherWrites.add(path)
            }
          }
          for (const other of new Set(inFlightDispatches.values())) {
            if (other !== flight && other.projectId === resolvedProjectId) {
              for (const path of other.writePaths ?? []) otherWrites.add(path)
            }
          }
        }
        const overlap = writePaths?.filter(path => otherWrites.has(path)) ?? []
        const overlapNotice = overlap.length
          ? 'Other workers have declared edits to these paths. Coordinate a single integrator before editing them: ' + JSON.stringify(overlap)
          : ''
        const sharedCtx = cosRt.extensions
          ? await cosRt.extensions.prepareWorkerSharedContext({
              desk: targetDesk,
              taskId: effectiveTaskId,
              identifier: matchedIdent,
              title: matchedTask?.title || cleanTitle,
              executionNote: execPlan?.executionNote || '',
            }).catch(() => null)
          : null
        const combinedBrief = [pointerBrief, loopGuardNote, overlapNotice, sharedCtx?.block].filter(Boolean).join('\n\n')
        const metadata = {
          dispatchId, fingerprint, ...(idempotencyKeyHash ? { idempotencyKeyHash } : {}),
          taskId: effectiveTaskId, projectId: resolvedProjectId, deskId: targetDesk.id,
        }
        const getCurrentTask = async () => {
          const live = await tb.getState()
          assertTarget(live)
          const current = cosRt.resolveBoardTask(live, effectiveTaskId)
          if (current?.task.id !== effectiveTaskId || current.task.projectId !== resolvedProjectId
            || current.task.title !== matchedTask.title || current.task.description !== matchedTask.description
            || (opts.force !== true && getTaskDependencyInfo(live, current.task).isBlockedByDeps)) {
            throw new CosHttpError('Task or prerequisites changed', 409, 'changed')
          }
          return { live, current }
        }
        await cosRt.acquireDispatchSlot(targetDesk.id)
        try {
          await store.prepareDispatch(targetDesk.id, {
            ...metadata, titleDupKey, createdAt: Date.now(),
          })
        } catch {
          throw new CosHttpError('Could not save dispatch intent. Worker not started.', 503, 'dispatch_precondition_failed', {
            dispatchId, taskId: effectiveTaskId, identifier: matchedIdent,
          })
        }
        let started
        let record
        let boundTask
        let inputs
        let prompting = false
        let acpPreparedRoute = null
        let remoteWorktree = null
        let signedPolicy = null
        const actualExecutionTarget = effectiveExecutionTarget
        let actualTargetHost = effectiveTargetHost
        let actualRemoteCwd = null
        const executionDegraded = execPlan?.degraded === true || acpDegraded
        const executionWarning = execPlan?.warning ?? acpDegradedWarning ?? null
        try {
          await getCurrentTask()
          const canonicalExplicitCwd = plannedDaemonMachineId ? explicitCwd : await cosRt.canonicalizeNearestPath(explicitCwd)
          if (plannedDaemonMachineId) {
            const wtBranch = effectiveBranchName || `${String(matchedIdent || dispatchId.slice(0, 8)).toLowerCase()}-wt`
            const prep = await prepareDaemonDispatch({ ctx, machineId: plannedDaemonMachineId, sessionId: dispatchId, repoPath: explicitCwd, useWorktree: effectiveUseWorktree, branchName: wtBranch, baseRef: effectiveBaseRef, grantTier: effectiveGrantTier, writePaths, readOnlyPaths: [store.deskWikiRoot?.(targetDesk.id)], workerNotesDir: store.deskWorkerNotesDir?.(targetDesk.id) ?? null, nmemAgentId: opts.nmemAgentId ?? targetDesk.nmemAgentId ?? null, expiresAtMs: opts.policyExpiresAtMs ?? null })
            signedPolicy = prep.signedPolicy
            remoteWorktree = prep.remoteWorktree
            actualRemoteCwd = prep.remoteCwd
          }
          const launchCwd = remoteWorktree?.path || explicitCwd
          const localUseWorktree = plannedDaemonMachineId ? false : effectiveUseWorktree
          const startSessionPayload = {
            taskId: effectiveTaskId,
            mode: 'blank',
            cwd: launchCwd,
            ...(modelSel ? { modelSelection: modelSel } : {}),
            ...(localUseWorktree ? { useWorktree: true } : {}),
            ...(localUseWorktree && effectiveBranchName ? { branchName: effectiveBranchName } : {}),
            ...(localUseWorktree && effectiveBaseRef ? { baseRef: effectiveBaseRef } : {}),
            ...(plannedDaemonMachineId ? { targetMachineId: plannedDaemonMachineId, policyEnvelope: signedPolicy?.envelope } : {}),
            dispatchedBy: 'chief-of-staff',
            deskId: targetDesk.id,
            dispatchDepth: nextDepth,
            watch,
            grantTier: effectiveGrantTier,
            autoDonePolicy: effectiveAutoDonePolicy,
            lang: opts.lang === 'en' ? 'en' : 'zh',
          }
          started = localUseWorktree
            ? await cosRt.withWorktreeCreateLock(canonicalExplicitCwd || explicitCwd, () => tb.startTaskSession(startSessionPayload))
            : await tb.startTaskSession(startSessionPayload)
          if (!started?.sessionId || started.taskId !== effectiveTaskId) throw new Error('Worker binding not confirmed')
          const sid = started.sessionId
          await store.bindPreparedDispatch(targetDesk.id, dispatchId, sid)
          if (plannedDaemonMachineId) {
            signedPolicy = await signExecutionPolicyEnvelope(ctx, { machineId: plannedDaemonMachineId, sessionId: sid, grantTier: effectiveGrantTier, writePaths: writePaths ?? [], readOnlyPaths: [store.deskWikiRoot?.(targetDesk.id)].filter(Boolean), workspaceRoot: launchCwd, dshFsRoots: { fs: 'dshfs://fs', ro: 'dshfs://ro', run: 'dshfs://run', workerNotesDir: store.deskWorkerNotesDir?.(targetDesk.id) ?? null }, nmemAgentId: opts.nmemAgentId ?? targetDesk.nmemAgentId ?? null, expiresAtMs: opts.policyExpiresAtMs ?? null })
          }
          const session = ctx.get?.('agents')?.get?.(sid)?.session ?? ctx.get?.('sessions')?.get?.(sid)
          const liveSessionCwd = cosRt.readLiveSessionCwd(session)
          const startedCwd = typeof started.cwd === 'string' && started.cwd.trim() ? started.cwd.trim() : ''
          const createdWorktree = cosRt.readSessionCreatedWorktree(session)
          const hasLiveWorkingDirService = Boolean(session && typeof ctx.get?.('workingDirectory')?.get === 'function')
          const cwd = plannedDaemonMachineId
            ? launchCwd
            : (hasLiveWorkingDirService ? (liveSessionCwd || startedCwd) : (startedCwd || liveSessionCwd))
          const canonicalCwd = plannedDaemonMachineId ? launchCwd : await cosRt.canonicalizeNearestPath(cwd)
          const canonicalWorktreePath = remoteWorktree?.path
            ? remoteWorktree.path
            : (typeof started.worktree?.path === 'string' && started.worktree.path.trim()
                ? await cosRt.canonicalizeNearestPath(started.worktree.path.trim())
                : (typeof createdWorktree?.path === 'string' && createdWorktree.path.trim()
                    ? await cosRt.canonicalizeNearestPath(createdWorktree.path.trim())
                    : ''))
          const useWorktree = Boolean(remoteWorktree)
            || started.useWorktree === true
            || started.worktreeCreated === true
            || started.worktree === true
            || (Boolean(canonicalWorktreePath) && canonicalWorktreePath === canonicalCwd)
          if (!canonicalCwd || effectiveUseWorktree !== useWorktree) throw new Error('Worker workspace not confirmed')
          if (!plannedDaemonMachineId) {
            const sameDirectory = canonicalCwd === canonicalExplicitCwd
            if (sameDirectory === useWorktree) throw new Error('Worker directory does not match requested isolation')
            if (hasLiveWorkingDirService && startedCwd) {
              const canonicalStartedCwd = await cosRt.canonicalizeNearestPath(startedCwd)
              if (canonicalStartedCwd && canonicalStartedCwd !== canonicalCwd) {
                throw new Error('Worker directory does not match requested isolation')
              }
            }
          }
          const reportedBranchName = useWorktree
            ? cleanOptStr(remoteWorktree?.branch ?? started.branchName ?? started.worktree?.branch ?? createdWorktree?.branch, 128)
            : null
          const baseRef = useWorktree ? cleanOptStr(remoteWorktree?.baseRef ?? started.baseRef ?? started.worktree?.baseRef, 128) : null
          if ((reportedBranchName && effectiveBranchName && reportedBranchName !== effectiveBranchName)
            || (baseRef && effectiveBaseRef && baseRef !== effectiveBaseRef)) throw new Error('Worker branch or base changed')
          const branchName = useWorktree ? (reportedBranchName || effectiveBranchName || null) : null
          if (plannedExecHostHandle) {
            const policySvc = ctx.get?.('execHostPolicy')
            const execHostsSvc = ctx.get?.('execHosts')
            let workerAgent = ctx.get?.('agents')?.get?.(sid) ?? null
            if (!workerAgent && typeof ctx.sessionController?.resolveAgent === 'function') {
              const resolved = await ctx.sessionController.resolveAgent(sid).catch(() => null)
              if (resolved && !('error' in resolved)) workerAgent = resolved.agent ?? resolved
            }
            if (!workerAgent || !policySvc || typeof policySvc.setAllowedHosts !== 'function'
              || typeof policySvc.setCurrentHost !== 'function' || typeof policySvc.currentHost !== 'function') {
              throw new Error(`Remote host "${plannedExecHostHandle}" cannot be bound: execHostPolicy or worker agent unavailable`)
            }
            let remoteCwd = null
            if (typeof execHostsSvc?.handle === 'function' && typeof execHostsSvc?.capabilities === 'function') {
              const caps = await execHostsSvc.capabilities(
                execHostsSvc.handle(plannedExecHostHandle),
                { signal: AbortSignal.timeout(PROMPT_TIMEOUT_MS) },
              )
              if (typeof caps?.cwd === 'string' && caps.cwd.startsWith('/')) remoteCwd = caps.cwd
            }
            if (!remoteCwd && typeof opts.cwd === 'string' && opts.cwd.trim().startsWith('/')) {
              remoteCwd = opts.cwd.trim()
            }
            if (!remoteCwd) {
              throw new Error(`Remote host "${plannedExecHostHandle}" did not report a usable remote working directory`)
            }
            const hostTarget = { kind: 'exec-host', id: plannedExecHostHandle, cwd: remoteCwd }
            policySvc.setAllowedHosts(workerAgent.session, [hostTarget])
            await policySvc.setCurrentHost(workerAgent, hostTarget, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
            const bound = policySvc.currentHost(workerAgent.session)
            if (bound?.kind !== 'exec-host' || bound.id !== plannedExecHostHandle) {
              throw new Error(`Remote host binding verification failed for "${plannedExecHostHandle}"`)
            }
            actualRemoteCwd = typeof bound.cwd === 'string' && bound.cwd ? bound.cwd : remoteCwd
            actualTargetHost = bound.id
          }
          if (roleId) {
            const assigned = await globalThis[ROLES_BRIDGE_KEY].assignSessionRole(sid, roleId)
            if (assigned === false || assigned?.ok === false || assigned?.error) throw new Error('Worker role unavailable')
          }
          const actualModel = await cosRt.readSessionModelSelection(sid) ?? normalizeModelSelection(started.modelSelection)
          if (modelSel && (actualModel?.provider !== modelSel.provider || actualModel.model !== modelSel.model
            || (modelSel.reasoningEffort && actualModel.reasoningEffort !== modelSel.reasoningEffort))) {
            throw new Error('Worker model selection not confirmed')
          }
          if (acpPlan) {
            const acpBridge = cosRt.getAcpWorkbenchBridge()
            if (!acpBridge || typeof acpBridge.prepareSession !== 'function') {
              throw new Error(`ACP bridge became unavailable before preparing ${acpPlan.providerId}`)
            }
            acpPreparedRoute = acpPlan.route
            const prep = await acpBridge.prepareSession({
              sessionId: sid,
              route: acpPlan.route,
              ...(acpPlan.modeId ? { modeId: acpPlan.modeId } : {}),
              bypass: acpPlan.bypass === true,
            })
            if (!prep?.ok) {
              throw new Error(prep?.message || `Failed to prepare ACP session (${prep?.code || 'prepare_failed'})`)
            }
          }
          const { live, current } = await getCurrentTask()
          if (!current.task.sessionIds?.includes(sid)) throw new Error('Worker is no longer bound to the task')
          let readProjection = false
          const pointer = async info => {
            const uid = info.task.id
            const id = info.identifier
            if (!/^[\w-]+-\d+$/.test(id)) throw new Error('Invalid task identifier')
            const path = join(store.boardRoot, 'tasks', id + '.md')
            let rev = info.task.rev
            if (!Number.isSafeInteger(rev)) {
              readProjection = true
              const card = await readFile(path, 'utf8')
              const header = card.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? ''
              if (header.match(/^uid: +(\S+)\s*$/m)?.[1] !== uid || header.match(/^id: +(\S+)\s*$/m)?.[1] !== id) {
                throw new Error('Task projection does not match the live binding')
              }
              rev = Number(header.match(/^rev: +(\d+)\s*$/m)?.[1])
              if (!Number.isSafeInteger(rev)) throw new Error('Task revision unavailable')
            }
            return { uid, id, path, rev }
          }
          boundTask = await pointer(current)
          inputs = await Promise.all([...new Set([current.task.parentId, ...(current.task.dependsOn ?? [])])]
            .filter(id => id && id !== effectiveTaskId)
            .map(id => cosRt.resolveBoardTask(live, id)).filter(Boolean).map(pointer))
          if (readProjection) {
            const { current: confirmed } = await getCurrentTask()
            if (!confirmed.task.sessionIds?.includes(sid) || confirmed.identifier !== boundTask.id
              || confirmed.task.version !== current.task.version || confirmed.task.rev !== current.task.rev) {
              throw new Error('Task binding changed while reading the board projection')
            }
          }
          const baselineGit = await probeWorkerGitFact(cwd, null, actualExecutionTarget, {
            ctx,
            machineId: plannedDaemonMachineId,
            targetHost: actualTargetHost,
            policyEnvelope: signedPolicy?.envelope ?? null,
          }).catch(() => null)
          const effectiveAllowedBranch = allowedBranch || (effectiveGrantTier === 'edit_commit_push' && useWorktree ? branchName : null)
          const grantMeta = {
            issuedBy: internalOpts?.ownerInitiated
              ? 'owner_action_card'
              : (activeGrant ? (activeGrant.source || 'router_grant') : (comboGrantJudgeResult?.ok ? 'owner_turn_judged' : 'owner_turn')),
            ...(effectiveAllowedBranch ? { allowedBranch: effectiveAllowedBranch } : {}),
            ...(effectiveGrantReason ? { reason: effectiveGrantReason } : {}),
            ...(allowCardReceipt === true ? { allowCardReceipt: true } : {}),
            ...(allowServiceRestart ? { allowServiceRestart: true } : {}),
          }
          record = {
            ...metadata, sessionId: sid, identifier: current.identifier,
            ...(writePaths !== undefined ? { writePaths } : {}),
            grantTier: effectiveGrantTier,
            grantMeta,
            autoDonePolicy: effectiveAutoDonePolicy,
            ...(baselineGit?.available && baselineGit.headSha ? { baseHeadSha: baselineGit.headSha } : {}),
            ...(baselineGit?.available && baselineGit.branch ? { baseBranch: baselineGit.branch } : {}),
            ...(baselineGit?.available && baselineGit.dirty === true ? { baseDirty: true } : {}),
            ...(baselineGit?.available && baselineGit.dirtyFingerprint ? { baseDirtyFingerprint: baselineGit.dirtyFingerprint } : {}),
            ...(typeof current.task.version === 'number' && Number.isInteger(current.task.version) ? { boundTaskRev: current.task.version } : {}),
            boundNoteCount: Array.isArray(current.task.notes) ? current.task.notes.length : 0,
            boundEvidenceCount: Array.isArray(current.task.evidences) ? current.task.evidences.length : 0,
            title: current.task.title, cwd,
            ...(actualRemoteCwd ? { remoteCwd: actualRemoteCwd } : {}),
            useWorktree, watch: started.watch ?? watch,
            dispatchDepth: started.dispatchDepth ?? nextDepth,
            ...(roleId ? { roleId } : {}),
            ...(branchName ? { branchName } : {}),
            ...(baseRef ? { baseRef } : {}),
            ...(actualExecutionTarget ? { executionTarget: actualExecutionTarget } : {}),
            ...(actualTargetHost ? { targetHost: actualTargetHost } : {}),
            ...(plannedDaemonMachineId ? { machineId: plannedDaemonMachineId, bindingMode: 'dshd', remoteRepoPath: explicitCwd } : {}),
            ...(remoteWorktree?.path ? { remoteWorktreePath: remoteWorktree.path } : {}),
            ...(signedPolicy?.spec?.policyId ? { policyId: signedPolicy.spec.policyId, policySigned: signedPolicy.signed === true } : {}),
            ...(requestedExecutionTarget ? { requestedExecutionTarget } : {}),
            ...(requestedTargetHost ? { requestedTargetHost } : {}),
            ...(executionDegraded ? { executionDegraded: true } : {}),
            ...(executionWarning ? { executionWarning } : {}),
            workerTier: resolvedWorkerModel.workerTier,
            ...(actualModel ? { modelSelection: actualModel } : {}),
            ...(resolvedWorkerModel.fallbackToDefault ? { workerTierFallback: true } : {}),
            engine: resolvedEngineKey,
            ...(acpPlan ? { acpProviderId: acpPlan.providerId } : {}),
            ...(acpPlan?.modeId ? { acpModeId: acpPlan.modeId } : {}),
            ...(acpDegraded ? { acpDegraded: true } : {}),
          }
          if (mode !== 'blank') {
            const prompt = prependSkillsToPrompt(buildWorkerKickoff({
              brief: combinedBrief, boundTask, inputs, readPaths, writePaths, dispatchId,
              baseRef: useWorktree ? effectiveBaseRef : null,
              grantTier: effectiveGrantTier,
              allowedBranch: effectiveAllowedBranch,
              allowCardReceipt,
              allowServiceRestart,
              autoDonePolicy: effectiveAutoDonePolicy,
            }), dispatchSkills)
            prompting = true
            const response = await ctx.sessionController.prompt({
              requestId: dispatchId, sessionId: sid, mode: 'queue', content: [{ type: 'text', text: prompt }],
            }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
            if (response?.accepted !== true) throw new Error('Worker prompt was not acknowledged')
          }
        } catch (err) {
          const startedSid = started?.sessionId ?? null
          const extra = { dispatchId, taskId: effectiveTaskId, identifier: matchedIdent, sessionId: startedSid }
          if (prompting) {
            dispatchSucceeded = true
            throw new CosHttpError('Prompt acceptance unknown. Inspect the bound session; do not resend.', 409, 'dispatch_outcome_unknown', extra)
          }
          if (acpPreparedRoute && startedSid) {
            try {
              cosRt.getAcpWorkbenchBridge()?.clearPreparedSession?.({
                sessionId: startedSid,
                route: acpPreparedRoute,
              })
            } catch {}
          }
          if (startedSid) {
            const cleanupErrors = []
            try {
              await Promise.resolve(tb.runOp({
                action: 'unlink_session',
                taskId: effectiveTaskId,
                sessionId: startedSid,
              }, { actor: 'chief-of-staff-rollback' }))
            } catch (error) {
              cleanupErrors.push(`unlink: ${error?.message ?? error}`)
              cosRt.logAsyncError('rollback-unlink-session', error)
            }
            const wsCtrl = ctx.get?.('workspaceController')
            const wsReg = ctx.get?.('workspaceRegistry')
            try {
              if (typeof wsCtrl?.archiveSession === 'function') {
                await Promise.resolve(wsCtrl.archiveSession({ sessionId: startedSid, stopActivity: true }))
              } else if (typeof wsReg?.archiveSession === 'function') {
                await Promise.resolve(wsReg.archiveSession(startedSid))
              } else {
                cleanupErrors.push('archive: unavailable')
              }
            } catch (error) {
              cleanupErrors.push(`archive: ${error?.message ?? error}`)
              cosRt.logAsyncError('rollback-archive-session', error)
            }
            if (remoteWorktree && plannedDaemonMachineId) {
              try {
                await removeRemoteWorktree(ctx, {
                  machineId: plannedDaemonMachineId,
                  repoPath: explicitCwd,
                  worktreePath: remoteWorktree.path,
                  force: true,
                  policyEnvelope: signedPolicy?.envelope ?? null,
                })
              } catch (error) {
                cleanupErrors.push(`remote-worktree: ${error?.message ?? error}`)
                cosRt.logAsyncError('rollback-remote-worktree-cleanup', error)
              }
            } else if (started?.worktreeCreated === true || started?.useWorktree === true || effectiveUseWorktree) {
              const worktreesSvc = ctx.get?.('worktrees')
              if (typeof worktreesSvc?.cleanupOf === 'function') {
                let timer = null
                try {
                  const scheduled = await Promise.resolve(worktreesSvc.cleanupOf(startedSid, null))
                  if (scheduled && Number.isInteger(scheduled.revision) && scheduled.status === 'scheduled') {
                    await Promise.race([
                      Promise.resolve(worktreesSvc.cleanupOf(startedSid, scheduled.revision)),
                      new Promise(resolve => {
                        timer = setTimeout(resolve, 5000)
                        timer.unref?.()
                      }),
                    ])
                  }
                } catch (error) {
                  cleanupErrors.push(`worktree: ${error?.message ?? error}`)
                  cosRt.logAsyncError('rollback-worktree-cleanup', error)
                } finally {
                  if (timer) clearTimeout(timer)
                }
              }
            }
            if (cleanupErrors.length === 0) {
              extra.sessionId = null
              extra.sessionRolledBack = true
            } else {
              extra.sessionRolledBack = false
              extra.cleanupErrors = cleanupErrors
            }
          }
          await store.cancelPreparedDispatch(targetDesk.id, dispatchId).catch(error => cosRt.logAsyncError('clear-dispatch', error))
          throw new CosHttpError(`Worker not started: ${err.message ?? err}`, 409, 'dispatch_precondition_failed', extra)
        }
        dispatchSucceeded = true
        const saved = await store.recordDispatch(targetDesk.id, record).catch(err => {
          cosRt.logAsyncError('record-dispatch', err)
          return null
        })
        if (record.sessionId) {
          trackedWorkersBySession.set(record.sessionId, {
            deskId: targetDesk.id,
            taskId: record.taskId ?? null,
            identifier: record.identifier ?? null,
            engine: record.engine ?? null,
            acpProviderId: record.acpProviderId ?? null,
            reasoningEffort: record.modelSelection?.reasoningEffort ?? null,
            workerTier: record.workerTier ?? null,
            grantTier: record.grantTier ?? effectiveGrantTier,
          })
          cosRt.trackedWorkersDispatchesRev = store.getRevisions().dispatchesRev
        }
        if ((isElevatedComboGrant || allowServiceRestart) && targetDesk.activeSessionId) {
          setBoundedMap(sessionComboGrants, targetDesk.activeSessionId, {
            authorityTier: 'owner_combo',
            grantTier: effectiveGrantTier,
            capabilities: capabilitiesForGrantTier(effectiveGrantTier, { allowCardReceipt, allowServiceRestart }),
            allowedProjects: [resolvedProjectId],
            allowedBranch: record.grantMeta?.allowedBranch ?? null,
            issuedBy: record.grantMeta?.issuedBy ?? 'owner_turn',
            reason: record.grantMeta?.reason ?? null,
            expiresAt: Date.now() + TURN_MODE_TTL_MS,
          }, MAX_SESSION_CACHE)
          cosRt.bumpRuntimeMetaRev()
        }
        const bookkeepingPending = !saved || saved.bookkeepingPending === true
        if (isExistingTask) {
          await store.consumeNeedsAttentionForTask(targetDesk.id, {
            taskId: record.taskId, identifier: record.identifier, excludeSessionId: record.sessionId,
          }).catch(err => cosRt.logAsyncError('consume-dispatched-attention', err))
          await store.consumeUnblockedForTask(targetDesk.id, {
            taskId: record.taskId, identifier: record.identifier,
          }).catch(err => cosRt.logAsyncError('consume-dispatched-unblocked', err))
          cosRt.cachedFullState = null
        }
        const display = sanitizeDisplay({
          v: 1, kind: 'task', id: record.taskId, identifier: record.identifier,
          title: record.title, projectId: resolvedProjectId, projectName: initialProject.name,
          deskId: targetDesk.id, deskName: targetDesk.name,
          workspaceName: record.cwd.split(/[\\/]/).filter(Boolean).pop(),
          useWorktree: record.useWorktree, workspaceConflict: cwdConflicts.length > 0,
          branchName: record.branchName, baseRef: record.baseRef, capturedAt: Date.now(),
        })
        const dispatchResult = {
          ...record, ...recommendation, display, ok: true, bookkeepingPending,
          prompted: mode !== 'blank', dispatchedBy: 'chief-of-staff',
          boundTask, inputs,
          ...(readPaths !== undefined ? { readPaths } : {}),
          ...(modelSel ? { requestedModelSelection: modelSel } : {}),
          ...(roleId ? { requestedRoleId: roleId } : {}),
          ...(effectiveUseWorktree && effectiveBaseRef ? { requestedBaseRef: effectiveBaseRef } : {}),
          ...(resolvedWorkerModel.fallbackToDefault ? { requestedWorkerTier: 'fast' } : {}),
          ...(mode !== 'blank' ? { skills: dispatchSkills } : {}),
          ...(cwdConflicts.length > 0
            ? {
                warnings: [{
                  code: 'concurrent_same_cwd',
                  message: `${cwdConflicts.length} active non-worktree worker(s) already running in ${explicitCwd}; consider useWorktree: true to avoid file edit collisions.`,
                  cwd: explicitCwd,
                  conflictingWorkers: cwdConflicts,
                }],
              }
            : {}),
        }

        if (overlap.length) {
          dispatchResult.warnings ??= []
          dispatchResult.warnings.push({ code: 'overlapping_write_paths', paths: overlap, message: overlapNotice })
        }
        if (executionWarning) {
          dispatchResult.warnings ??= []
          dispatchResult.warnings.push(executionWarning)
        }
        if (acpReadonlyAdvisory) {
          dispatchResult.warning = acpReadonlyAdvisory
          dispatchResult.warnings ??= []
          dispatchResult.warnings.push(acpReadonlyAdvisory)
        }
        if (signedPolicy?.envelope) dispatchResult.policyEnvelope = signedPolicy.envelope
        delete dispatchResult.idempotencyKeyHash
        delete dispatchResult.fingerprint
        if (idemKey) {
          recentNewTaskDispatches.set(idemKey, {
            result: dispatchResult, fingerprint,
            expiresAt: Date.now() + NEW_TASK_IDEMPOTENCY_TTL_MS,
          })
          cosRt.pruneNewTaskIdempotencyCache()
        }
        return dispatchResult
      } finally {
        if (reservedSlot) {
          const curInFlight = (inFlightDispatchCountByDesk.get(targetDesk.id) ?? 1) - 1
          if (curInFlight > 0) inFlightDispatchCountByDesk.set(targetDesk.id, curInFlight)
          else inFlightDispatchCountByDesk.delete(targetDesk.id)
          if (!dispatchSucceeded && effectiveMaxDispatchesPerRun !== null) {
            const curRun = runDispatchCounts.get(runKey)
            if (curRun) {
              const nextCnt = curRun.count - 1
              if (nextCnt > 0) runDispatchCounts.set(runKey, { ...curRun, count: nextCnt })
              else runDispatchCounts.delete(runKey)
            }
          }
        }
      }
    }

    const flight = {
      deskId: targetDesk.id, projectId: resolvedProjectId, writePaths, fingerprint,
      promise: Promise.resolve().then(executeLockedDispatch),
    }
    for (const key of lockKeys) inFlightDispatches.set(key, flight)
    try {
      return await flight.promise
    } finally {
      for (const key of lockKeys) {
        if (inFlightDispatches.get(key) === flight) inFlightDispatches.delete(key)
      }
    }
  }

  Object.assign(cosRt, {
    dispatchTask,
  })
}
