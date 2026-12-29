import {
  computeEffectiveL2DispatchCap,
  isAcpBypassModeId,
  matchesAllowedEngine,
  matchesAllowedProject,
  normalizeAcpModeId,
  normalizeDispatchDefaults,
  normalizeEngineRef,
  normalizeModelSelection,
  resolveBoardProjectByRef,
  sanitizeDispatchGrant,
} from '../state.js'
import { DISPATCH_STAGGER_MS, isAcpProvider } from './parsers.js'

export function registerCosDispatchGuardrails(cosRt) {
  const { dispatchTailByDesk, lastDispatchAtByDesk, runDispatchCounts } = cosRt

  const acquireDispatchSlot = deskId => {
    const prev = dispatchTailByDesk.get(deskId) ?? Promise.resolve()
    const slot = prev.catch(() => {}).then(async () => {
      const lastAt = lastDispatchAtByDesk.get(deskId) ?? 0
      const waitMs = DISPATCH_STAGGER_MS - (Date.now() - lastAt)
      if (waitMs > 0) {
        await new Promise(resolve => {
          setTimeout(resolve, waitMs)
        })
      }
      lastDispatchAtByDesk.set(deskId, Date.now())
    })
    dispatchTailByDesk.set(deskId, slot)
    slot.finally(() => {
      if (dispatchTailByDesk.get(deskId) === slot) {
        dispatchTailByDesk.delete(deskId)
      }
    })
    return slot
  }

  const validateL2DispatchGuardrails = async ({
    grant,
    targetDesk,
    opts = {},
    callerSessionId = null,
    boardState = null,
  }) => {
    const cleanGrant = sanitizeDispatchGrant(grant, targetDesk?.id ?? null)
    if (!cleanGrant) {
      return {
        ok: false,
        status: 403,
        code: 'l2_grant_desk_mismatch',
        message: 'L2_GRANT_DESK_MISMATCH: active L2 dispatch grant does not authorize this desk.',
      }
    }
    const routerMode = await cosRt.getEventRouterMode()
    if (routerMode === 'freeze') {
      return {
        ok: false,
        status: 423,
        code: 'ROUTER_FROZEN',
        message: 'ROUTER_FROZEN: event-router is in freeze mode; L2 background dispatch is blocked.',
        extra: { routerMode, deskId: targetDesk.id },
      }
    }
    if (opts?.force === true) {
      return {
        ok: false,
        status: 403,
        code: 'l2_grant_force_denied',
        message: 'L2_GRANT_FORCE_DENIED: force: true is prohibited under a scoped L2 dispatch grant.',
        extra: { deskId: targetDesk.id },
      }
    }
    if (cleanGrant.requireWorktree !== false && opts?.useWorktree === false) {
      return {
        ok: false,
        status: 403,
        code: 'l2_grant_worktree_required',
        message: 'L2_GRANT_WORKTREE_REQUIRED: useWorktree: true is enforced by the active L2 dispatch grant and cannot be overridden to false.',
        extra: { deskId: targetDesk.id },
      }
    }
    const tb = cosRt.getTaskBoard()
    const resolvedBoard = boardState ?? (tb ? await tb.getState().catch(() => null) : null)
    const projects = Array.isArray(resolvedBoard?.projects) ? resolvedBoard.projects : []
    const rawTaskRef = opts?.taskId ?? opts?.task ?? null
    let targetProject = null
    let requestedLabel = ''
    if (rawTaskRef) {
      requestedLabel = String(rawTaskRef).trim()
      const taskInfo = cosRt.resolveBoardTask(resolvedBoard, rawTaskRef)
      if (!taskInfo?.task?.projectId) {
        return {
          ok: false,
          status: 403,
          code: 'l2_grant_project_denied',
          message: `L2_GRANT_PROJECT_DENIED: task "${requestedLabel}" could not be resolved to an authorized project in [${cleanGrant.allowedProjects.join(', ')}].`,
          extra: { deskId: targetDesk.id, allowedProjects: [...cleanGrant.allowedProjects] },
        }
      }
      targetProject = projects.find(p => p.id === taskInfo.task.projectId) ?? null
    } else {
      const projectRef = opts?.projectId ?? opts?.project ?? targetDesk.defaultProjectId ?? null
      requestedLabel = typeof projectRef === 'string' ? projectRef.trim() : ''
      targetProject = resolveBoardProjectByRef(projects, projectRef)
    }
    if (!targetProject || !matchesAllowedProject(cleanGrant.allowedProjects, targetProject)
      || [opts.projectId, opts.project].some(ref => ref != null && resolveBoardProjectByRef(projects, ref)?.id !== targetProject.id)) {
      return {
        ok: false,
        status: 403,
        code: 'l2_grant_project_denied',
        message: `L2_GRANT_PROJECT_DENIED: target project "${targetProject?.key || targetProject?.id || requestedLabel || 'unresolved'}" is not allowed by L2 grant [${cleanGrant.allowedProjects.join(', ')}].`,
        extra: {
          deskId: targetDesk.id,
          projectId: targetProject?.id ?? null,
          projectKey: targetProject?.key ?? null,
          allowedProjects: [...cleanGrant.allowedProjects],
        },
      }
    }
    if (typeof opts?.cwd === 'string' && opts.cwd.trim()) {
      const normReq = opts.cwd.trim().replace(/\/+$/, '')
      const normProj = typeof targetProject.cwd === 'string' ? targetProject.cwd.trim().replace(/\/+$/, '') : ''
      if (!normProj || normReq !== normProj) {
        return {
          ok: false,
          status: 403,
          code: 'l2_grant_cwd_denied',
          message: 'L2_GRANT_CWD_DENIED: explicit cwd override outside the authorized project directory is prohibited under an L2 dispatch grant.',
          extra: { deskId: targetDesk.id, projectId: targetProject.id },
        }
      }
    }
    const defaults = targetDesk.dispatchDefaults ?? normalizeDispatchDefaults({})
    const explicitL2Model = normalizeModelSelection(opts?.modelSelection)
    const explicitL2Engine = normalizeEngineRef(opts?.engine)
    let targetAcpEngine = null
    if (explicitL2Model) {
      if (isAcpProvider(explicitL2Model.provider)) targetAcpEngine = explicitL2Model.provider
    } else if (explicitL2Engine) {
      if (explicitL2Engine.toLowerCase() !== 'dsh') targetAcpEngine = explicitL2Engine
    } else if (defaults.defaultEngine && defaults.defaultEngine.toLowerCase() !== 'dsh') {
      const bridge = cosRt.getAcpWorkbenchBridge()
      const canResolveDefault = Boolean(bridge && bridge.resolveEngine?.({ engine: defaults.defaultEngine })?.ok)
      if (canResolveDefault || defaults.acpFallbackPolicy !== 'fallback_default') {
        targetAcpEngine = defaults.defaultEngine
      }
    }
    if (targetAcpEngine) {
      const bridge = cosRt.getAcpWorkbenchBridge()
      const resolved = bridge?.resolveEngine?.({ engine: targetAcpEngine }) ?? null
      const canonicalEngine = resolved?.ok ? resolved.providerId : targetAcpEngine
      const effectiveL2Worktree = (cleanGrant.requireWorktree !== false)
        || (typeof opts?.useWorktree === 'boolean' ? opts.useWorktree : defaults.useWorktree === true)
      const requestedMode = normalizeAcpModeId(opts?.acpModeId)
        || (!explicitL2Engine && !explicitL2Model ? defaults.defaultAcpModeId : null)
      const wantsBypass = Boolean(requestedMode && isAcpBypassModeId(requestedMode))
      const allowedEngines = Array.isArray(cleanGrant.allowedEngines) ? cleanGrant.allowedEngines : []
      if (
        allowedEngines.length === 0
        || !matchesAllowedEngine(allowedEngines, canonicalEngine)
        || !effectiveL2Worktree
        || wantsBypass
      ) {
        return {
          ok: false,
          status: 403,
          code: 'l2_grant_engine_denied',
          message: `L2_GRANT_ENGINE_DENIED: ACP engine "${canonicalEngine}" is blocked under autonomy_l2 (requires explicit allowedEngines whitelist, useWorktree: true, and bypass !== true).`,
          extra: {
            deskId: targetDesk.id,
            engine: canonicalEngine,
            allowedEngines: [...allowedEngines],
          },
        }
      }
    }
    const effectiveTurnCap = computeEffectiveL2DispatchCap(defaults, cleanGrant)
    const grantRunKey = callerSessionId
      ? `desk:${targetDesk.id}:session:${callerSessionId}`
      : `desk:${targetDesk.id}:direct`
    const nowCheck = Date.now()
    cosRt.pruneRunDispatchCounts(nowCheck)
    const curRun = runDispatchCounts.get(grantRunKey)
    const curCount = curRun && curRun.expiresAt > nowCheck ? curRun.count : 0
    if (curCount >= effectiveTurnCap) {
      return {
        ok: false,
        status: 429,
        code: 'max_dispatches_per_run_exceeded',
        message: `max_dispatches_per_run_exceeded: desk "${targetDesk.id}" reached ${curCount}/${effectiveTurnCap} L2 dispatches in this relay turn.`,
        extra: {
          deskId: targetDesk.id,
          runCount: curCount,
          maxDispatchesPerRun: effectiveTurnCap,
        },
      }
    }
    return {
      ok: true,
      grant: cleanGrant,
      targetProject,
      effectiveTurnCap,
      grantRunKey,
      forceWorktree: cleanGrant.requireWorktree !== false,
    }
  }

  Object.assign(cosRt, {
    acquireDispatchSlot,
    validateL2DispatchGuardrails,
  })
}
