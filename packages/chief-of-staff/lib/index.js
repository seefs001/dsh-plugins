import { homedir } from 'node:os'
import { join } from 'node:path'
import { triagePrWatchSignal } from './decision-model.js'
import { createCosExtensions } from './extensions.js'
import { createPrWatchController, parsePrTargetInput, PR_WATCH_POLL_TICK_MS } from './pr-watch.js'
import {
  COS_BOARD_WIKI_REL_RE,
  COS_BOARD_WIKI_RO_HINT,
  COS_BOARD_WORKER_NOTE_REL_RE,
  CosHttpError,
} from './server/parsers.js'
import { CHIEF_OF_STAFF_BRIDGE_KEY } from './server/paths.js'
import { gcDoneRemoteWorktree, listRemoteWorktrees, sweepDoneRemoteWorktrees } from './server/remote-daemon.js'
import { DEFAULT_DESK_ID, findDeskById, normalizeDesk } from './state.js'
import { createCosStore } from './store.js'
import { initCosLifecycle, registerCosHooks } from './server/hooks.js'
import { registerCosViews } from './server/views.js'
import { registerCosRelayEvents } from './server/relay-events.js'
import { registerCosSchedulesLoops } from './server/schedules-loops.js'
import { registerCosDeskLifecycle } from './server/desk-lifecycle.js'
import { registerCosDispatchGuardrails } from './server/dispatch-guardrails.js'
import { registerCosDispatch } from './server/dispatch.js'
import { registerCosWorkerControl } from './server/worker-control.js'
import { registerCosTools } from './server/tools.js'
import { registerCosPrDisplays } from './server/pr-displays.js'
import { registerCosActionCards } from './server/action-cards.js'
import { registerCosRoutes } from './server/routes.js'

export const name = 'chief-of-staff'
export const inject = ['webServer', 'connection', 'sessionController', 'workingDirectory', 'systemPrompt']

export * from './server/paths.js'

export function apply(ctx) {
  const store = createCosStore()
  const workKeyBySession = new Map()
  const idleKeyBySession = new Map()
  const pendingReceipts = new Map()
  const activeTurnMode = new Map()
  const sessionComboGrants = new Map()
  const wikiLintSessions = new Set()
  const trackedWorkersBySession = new Map()
  const pendingTurnModesByRpcId = new Map()
  const pendingConsultBySession = new Map()
  const settledConsultIds = new Set()
  const grantTierByInboxId = new Map()
  const seenEventKeys = new Set()
  const consecutiveAutoRelaysByDesk = new Map()
  const autoRelayTimersByDesk = new Map()
  const autoRelayReasonsByDesk = new Map()
  const lastAutoRelayAtByDesk = new Map()
  const lastQuietAtByDesk = new Map()
  const dispatchTailByDesk = new Map()
  const lastDispatchAtByDesk = new Map()
  const inFlightDispatches = new Map()
  const inFlightActionCards = new Set()
  const recentNewTaskDispatches = new Map()
  const deskMailWakeWindowByPair = new Map()
  const runDispatchCounts = new Map()
  const inFlightDispatchCountByDesk = new Map()
  const dispatchGuardTailByDesk = new Map()
  const worktreeCreateLockByRepo = new Map()
  const inFlightAutoShiftByDesk = new Set()
  const activeAcpInteractionsBySession = new Map()
  const deferredAcpSettlements = new Map()
  const cosRt = {
    ctx,
    store,
    workKeyBySession,
    idleKeyBySession,
    pendingReceipts,
    activeTurnMode,
    sessionComboGrants,
    wikiLintSessions,
    trackedWorkersBySession,
    pendingTurnModesByRpcId,
    pendingConsultBySession,
    settledConsultIds,
    grantTierByInboxId,
    seenEventKeys,
    consecutiveAutoRelaysByDesk,
    autoRelayTimersByDesk,
    autoRelayReasonsByDesk,
    lastAutoRelayAtByDesk,
    lastQuietAtByDesk,
    dispatchTailByDesk,
    lastDispatchAtByDesk,
    inFlightDispatches,
    inFlightActionCards,
    recentNewTaskDispatches,
    deskMailWakeWindowByPair,
    runDispatchCounts,
    inFlightDispatchCountByDesk,
    dispatchGuardTailByDesk,
    worktreeCreateLockByRepo,
    inFlightAutoShiftByDesk,
    activeAcpInteractionsBySession,
    deferredAcpSettlements,
    closed: false,
    registry: {
    version: 3,
    defaultDeskId: DEFAULT_DESK_ID,
    desks: [normalizeDesk({ id: DEFAULT_DESK_ID, name: '全局总控', scope: 'all' }, DEFAULT_DESK_ID)],
    updatedAt: Date.now(),
  },
    sharedRulesCache: '',
    trackedWorkersDispatchesRev: -1,
    boardUnsub: null,
    hydratedBoardRef: null,
    runtimeMetaRev: 0,
    cachedFullState: null,
    actionCardsAvailable: false,
    extensions: null,
    prWatchController: null,
    stallMonitor: null,
    githubPollTimer: null,
    prWatchPollTimer: null,
    registryLoaded: false,
    lifecycle: null,
    ready: null,
  }

  initCosLifecycle(cosRt)
  registerCosViews(cosRt)
  registerCosRelayEvents(cosRt)
  registerCosSchedulesLoops(cosRt)
  registerCosDeskLifecycle(cosRt)
  registerCosDispatchGuardrails(cosRt)
  registerCosDispatch(cosRt)
  registerCosWorkerControl(cosRt)
  registerCosHooks(cosRt)
  registerCosTools(cosRt)
  registerCosPrDisplays(cosRt)
  registerCosActionCards(cosRt)

  cosRt.extensions = createCosExtensions({
    ctx,
    store,
    CosHttpError,
    getRegistry: () => cosRt.registry,
    setRegistry: next => {
      cosRt.registry = next
      cosRt.syncCosToolScopes()
    },
    getTaskBoard: cosRt.getTaskBoard,
    ensureReady: cosRt.ensureReady,
    resolveTargetDesk: cosRt.resolveTargetDesk,
    enqueueDeskEvent: cosRt.enqueueDeskEvent,
    handleDesksOp: cosRt.handleDesksAction,
    invalidateStateCache: () => {
      cosRt.cachedFullState = null
      cosRt.bumpRuntimeMetaRev()
    },
    readSessionModelSelection: cosRt.readSessionModelSelection,
    registerPendingConsultTurn: cosRt.registerPendingConsultTurn,
    cancelPendingConsultTurn: cosRt.cancelPendingConsultTurn,
    isConsultSettled: consultId => settledConsultIds.has(consultId),
    markConsultSettled: cosRt.markConsultSettled,
    withDeskGuardrailLock: cosRt.withDeskGuardrailLock,
    isConsultSideChatSession: sid => {
      if (!sid) return false
      const active = cosRt.getActiveTurnMode(sid)
      if (active?.mode === 'consult-sidechat') return true
      const pending = pendingConsultBySession.get(sid)
      return Boolean(pending && Date.now() <= pending.expiresAt)
    },
    withAdoptionLock: fn => cosRt.withDeskGuardrailLock('__cos_adopt__', fn),
    steerWorker: cosRt.steerWorker,
    dshHome: process.env.DSH_HOME || join(homedir(), '.dsh'),
  })

  cosRt.prWatchController = createPrWatchController({
    store,
    ensureReady: cosRt.ensureReady,
    getRegistry: () => cosRt.registry,
    resolveTargetDesk: cosRt.resolveTargetDesk,
    getGithubBridge: cosRt.getGithubPanelBridge,
    getEventRouterMode: cosRt.getEventRouterMode,
    getTaskBoard: cosRt.getTaskBoard,
    dispatchTask: cosRt.dispatchTask,
    steerWorker: cosRt.steerWorker,
    scheduleAutoRelay: cosRt.scheduleAutoRelay,
    createNeedsYouItem: (deskId, rawItem) => cosRt.extensions.createNeedsYouItem(deskId, rawItem),
    invalidateStateCache: () => {
      cosRt.cachedFullState = null
      cosRt.bumpRuntimeMetaRev()
    },
    resolveWorkerSessionCwd: async sessionId => {
      if (!sessionId) return ''
      const liveSession = ctx.get?.('agents')?.get?.(sessionId)?.session ?? ctx.get?.('sessions')?.get?.(sessionId)
      const liveCwd = cosRt.readLiveSessionCwd(liveSession)
      if (liveCwd) return liveCwd
      const sq = ctx.get?.('sessionQuery')
      if (typeof sq?.readSession === 'function') {
        const snap = await sq.readSession(sessionId).catch(() => null)
        const eventCwd = cosRt.extractLastWorkspaceRootCwd(snap?.events)
        if (eventCwd) return eventCwd
        if (typeof snap?.header?.cwd === 'string' && snap.header.cwd.trim()) return snap.header.cwd.trim()
      }
      return ''
    },
    isWorkerSettled: async (deskId, sessionId) => {
      if (!sessionId) return true
      const dispatches = await store.getDispatches(deskId).catch(() => [])
      const rec = dispatches.find(r => r.sessionId === sessionId)
      if (rec?.settledAt) return true
      return !cosRt.isWorkerRunning(sessionId)
    },
    resolveProjectForRepo: (desk, boardState, watch) => {
      const parsed = parsePrTargetInput(watch)
      if (!parsed) return null
      return cosRt.resolveProjectForPr(desk, boardState, parsed)
    },
    triageSignal: ({ desk, kind, repo, number, headSha, details }) => (
      desk?.decisionModelSelection
        ? triagePrWatchSignal(ctx, {
            modelSelection: desk.decisionModelSelection,
            kind,
            repo,
            number,
            headSha,
            details,
            sessionId: desk.activeSessionId ?? null,
          })
        : Promise.resolve(null)
    ),
    CosHttpError,
    logger: ctx.logger,
  })

  cosRt.githubPollTimer = setInterval(() => {
    if (cosRt.closed) return
    void cosRt.extensions.pollGithubSubscriptions().catch(() => {})
  }, 60_000)

  cosRt.githubPollTimer.unref?.()

  cosRt.prWatchPollTimer = setInterval(() => {
    if (cosRt.closed) return
    if (!cosRt.getGithubPanelBridge()) return
    void cosRt.prWatchController.pollDueWatches().catch(() => {})
  }, PR_WATCH_POLL_TICK_MS)

  cosRt.prWatchPollTimer.unref?.()

  registerCosRoutes(cosRt)
  cosRt.attachBoardBridge()
  cosRt.startReady()

  const chiefOfStaffService = {
    version: 1,
    async getOverview(deskIdOrOpts = null, opts = {}) {
      await cosRt.ensureReady()
      const isObj = deskIdOrOpts && typeof deskIdOrOpts === 'object' && !Array.isArray(deskIdOrOpts)
      const deskId = isObj ? (deskIdOrOpts.deskId ?? null) : (typeof deskIdOrOpts === 'string' ? deskIdOrOpts : null)
      const includeWiki = isObj ? deskIdOrOpts.includeWiki !== false : opts?.includeWiki !== false
      const desk = deskId
        ? cosRt.resolveTargetDesk({ deskId }, null)
        : findDeskById(cosRt.registry, cosRt.registry.defaultDeskId)
      if (!desk) throw new CosHttpError('No desk available', 404, 'desk_not_found')
      return cosRt.buildOverviewForDesk(desk.id, { includeWiki })
    },
    dispatchTask: (opts = {}, callerSessionId = null) => cosRt.dispatchTask(opts, callerSessionId),
    steerWorker: (opts = {}, callerSessionId = null) => cosRt.steerWorker(opts, callerSessionId),
    createArtifact: (opts = {}, callerSessionId = null, exec) => cosRt.createLinkedArtifact(opts, callerSessionId, exec),
    async listDesks() {
      await cosRt.ensureReady()
      return cosRt.registry.desks.map(d => ({ ...structuredClone(d), isDefault: d.id === cosRt.registry.defaultDeskId }))
    },
    proposeActionCard: (opts = {}, callerSessionId = null) => cosRt.proposeActionCard(opts, callerSessionId),
    enqueueEvent: (deskId, envelope = {}, opts = {}) => cosRt.enqueueDeskEvent(deskId, envelope, opts),
    listLoops: (opts = {}, callerSessionId = null) => cosRt.listDeskLoops(opts, callerSessionId),
    upsertLoop: (opts = {}, callerSessionId = null) => cosRt.upsertDeskLoop(opts, callerSessionId),
    toggleLoop: (opts = {}, callerSessionId = null) => cosRt.toggleDeskLoop(opts, callerSessionId),
    deleteLoop: (opts = {}, callerSessionId = null) => cosRt.deleteDeskLoop(opts, callerSessionId),
    actOnNeedsYou: (opts = {}) => cosRt.extensions.actOnNeedsYou(opts),
    manageSubscription: (opts = {}, callerSessionId = null, flags = {}) => cosRt.extensions.manageSubscription(opts, callerSessionId, flags),
    adoptSession: (opts = {}, callerSessionId = null) => cosRt.extensions.adoptSessionIntoDesk(opts, callerSessionId),
    listTemplates: () => cosRt.extensions.listAllTemplates(),
    proposeDesk: (opts = {}, callerSessionId = null) => cosRt.extensions.proposeDesk(opts, callerSessionId),
    managePrWatch: (opts = {}, callerSessionId = null, flags = {}) => cosRt.prWatchController.managePrWatch(opts, callerSessionId, flags),
    executeOwnerPrAction: (opts = {}, callerSessionId = null, flags = {}) => cosRt.executeOwnerPrAction(opts, callerSessionId, flags),
    getTaskEvidence: (opts = {}) => cosRt.getTaskEvidence(opts),
    async gcRemoteWorktrees(opts = {}) {
      await cosRt.ensureReady()
      if (opts?.dispatch) {
        return gcDoneRemoteWorktree(ctx, opts.dispatch, { prune: opts.prune !== false, force: opts.force === true, logger: ctx.logger })
      }
      const deskId = typeof opts?.deskId === 'string' && opts.deskId.trim() ? opts.deskId.trim() : null
      const desks = deskId ? [cosRt.resolveTargetDesk({ deskId }, null)] : cosRt.registry.desks
      const results = []
      for (const desk of desks) {
        const dispatches = await store.getDispatches(desk.id).catch(() => [])
        const swept = await sweepDoneRemoteWorktrees(ctx, dispatches, { prune: opts?.prune !== false, force: opts?.force === true, logger: ctx.logger })
        results.push(...swept.map(r => ({ deskId: desk.id, ...r })))
      }
      return { ok: true, results }
    },
    listRemoteWorktrees: (opts = {}) => listRemoteWorktrees(ctx, opts),
  }

  const registerCosBoardSubpath = bus => (typeof bus?.registerSubpath === 'function' ? bus.registerSubpath({
    mountId: 'board',
    id: 'chief-of-staff',
    prefix: 'chief-of-staff',
    mode: 'rw',
    isReadOnly: rel => (COS_BOARD_WIKI_REL_RE.test(rel) ? COS_BOARD_WIKI_RO_HINT : null),
    validateWrite: ({ canonicalPath, path, relativePath }) => {
      const rel = typeof relativePath === 'string' ? relativePath : ''
      const noteMatch = COS_BOARD_WORKER_NOTE_REL_RE.exec(rel)
      if (noteMatch && !noteMatch[2].includes('..') && !noteMatch[2].endsWith('.conflict.md')) return { ok: true }
      const target = canonicalPath || path || rel
      if (COS_BOARD_WIKI_REL_RE.test(rel)) return { ok: false, error: { code: 'read_only_path', path: target, hint: COS_BOARD_WIKI_RO_HINT } }
      return { ok: false, error: { code: 'invalid_id', path: target, hint: 'Unsupported path inside chief-of-staff board subpath. Write worker notes under worker-notes/*.md, or use cos_wiki to update the desk wiki.' } }
    },
  }) : null)

  let dshFsInjectFired = false

  let fallbackSubpathUnreg = null

  ctx.inject(['dshFs'], scope => {
    dshFsInjectFired = true
    fallbackSubpathUnreg?.()
    fallbackSubpathUnreg = null
    const unregister = registerCosBoardSubpath(scope.dshFs)
    if (typeof unregister === 'function') scope.effect(() => unregister, 'chief-of-staff: dsh-fs board subpath')
  })

  if (!dshFsInjectFired) {
    fallbackSubpathUnreg = registerCosBoardSubpath(ctx.get?.('dshFs'))
    if (typeof fallbackSubpathUnreg === 'function') {
      ctx.effect(() => () => { fallbackSubpathUnreg?.(); fallbackSubpathUnreg = null }, 'chief-of-staff: dsh-fs board subpath fallback')
    }
  }

  if (typeof ctx.provide === 'function') {
    ctx.provide('chiefOfStaff', chiefOfStaffService)
  }

  globalThis[CHIEF_OF_STAFF_BRIDGE_KEY] = chiefOfStaffService

  ctx.effect(() => () => {
    if (globalThis[CHIEF_OF_STAFF_BRIDGE_KEY] === chiefOfStaffService) {
      delete globalThis[CHIEF_OF_STAFF_BRIDGE_KEY]
    }
  }, 'chief-of-staff: bridge service')

  ctx.effect(() => () => {
    cosRt.closed = true
    cosRt.cachedFullState = null
    if (cosRt.githubPollTimer) {
      clearInterval(cosRt.githubPollTimer)
      cosRt.githubPollTimer = null
    }
    if (cosRt.prWatchPollTimer) {
      clearInterval(cosRt.prWatchPollTimer)
      cosRt.prWatchPollTimer = null
    }
    cosRt.stallMonitor.dispose()
    cosRt.extensions?.dispose?.()
    cosRt.inFlightBoardStateKeys.clear()
    wikiLintSessions.clear()
    trackedWorkersBySession.clear()
    cosRt.lifecycle.dispose()
    for (const timer of autoRelayTimersByDesk.values()) {
      clearTimeout(timer)
    }
    autoRelayTimersByDesk.clear()
    autoRelayReasonsByDesk.clear()
    consecutiveAutoRelaysByDesk.clear()
    lastAutoRelayAtByDesk.clear()
    lastQuietAtByDesk.clear()
    dispatchTailByDesk.clear()
    lastDispatchAtByDesk.clear()
    inFlightDispatches.clear()
    inFlightActionCards.clear()
    recentNewTaskDispatches.clear()
    deskMailWakeWindowByPair.clear()
    runDispatchCounts.clear()
    inFlightDispatchCountByDesk.clear()
    dispatchGuardTailByDesk.clear()
    inFlightAutoShiftByDesk.clear()
    activeAcpInteractionsBySession.clear()
    deferredAcpSettlements.clear()
    seenEventKeys.clear()
    cosRt.boardUnsub?.()
    cosRt.boardUnsub = null
    pendingReceipts.clear()
    cosRt.turnStarts.clear()
    cosRt.completedTurns.clear()
    activeTurnMode.clear()
    sessionComboGrants.clear()
    pendingTurnModesByRpcId.clear()
    grantTierByInboxId.clear()
    workKeyBySession.clear()
    idleKeyBySession.clear()
  }, 'chief-of-staff: cleanup')
}
