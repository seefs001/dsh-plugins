import { AsyncLocalStorage } from 'node:async_hooks'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { assertRealpathWithin, getDshHomeDir, safePathSegment } from './dsh-fs.js'
import {
  cleanStr,
  clipText,
  createEnvelope,
  createEventId,
  isArtifactId,
  isRecord,
  normalizeOwnerNotice,
  redactValue,
  singleLine,
} from './envelope.js'
import { MAX_HOP, MODE_RANK, isValidRouterMode } from './loop-guard.js'
import { DESK_ID_RE } from './rules.js'
import { withBoardReceipt } from './board-receipts.js'
import {
  findTaskInState,
  matchProjectWhitelist,
  requestedProject,
  resolveDispatchTarget,
  taskBindings,
  taskIdentifierOf,
} from './board-targets.js'

export const CHIEF_OF_STAFF_BRIDGE_KEY = Symbol.for('dsh-plugins.chief-of-staff.v1')
export const TASK_BOARD_BRIDGE_KEY = Symbol.for('dsh-plugins.task-board.v1')
export const ARTIFACTS_BRIDGE_KEY = Symbol.for('dsh-plugins.artifacts.v1')

const ALWAYS_L3_OPS = new Set([
  'git_commit',
  'git_push',
  'git_merge',
  'git_rebase',
  'git_reset',
  'delete_branch',
  'github_comment',
  'github_write',
  'send_external_message',
  'publish',
  'deploy',
  'paseo_sync_apply',
  'rotate_webhook_secret',
  'delete_data',
  'delete_task',
  'edit_global_config',
  'restart_service',
  'read_credentials',
  'rotate_credentials',
  'edit_rules',
  'unlock_freeze',
])

const ALWAYS_L3_OP_RE = /^(?:git_|paseo_sync|delete_|remove_|drop_|purge_|restart|reboot|deploy|publish|send_external|github_|rotate_|read_cred|write_cred|edit_rules|unlock_)/iu

const SUPPORTED_ACT_OPS = new Set([
  'create_task',
  'append_note',
  'dispatch_task',
  'steer_worker',
  'run_routine',
  'ack_alert',
  'set_router_mode',
  'snooze_rule',
  'enqueue_desk_event',
  'emit_notice',
])

const DEFAULT_EVENT_LIMIT = 15
const MAX_EVENT_LIMIT = 50
const MAX_PROPOSALS = 100

export function resolveBridges(ctx) {
  const chiefOfStaff = ctx?.get?.('chiefOfStaff') ?? globalThis[CHIEF_OF_STAFF_BRIDGE_KEY] ?? null
  const taskBoard = ctx?.get?.('taskBoard') ?? globalThis[TASK_BOARD_BRIDGE_KEY] ?? null
  const artifacts = globalThis[ARTIFACTS_BRIDGE_KEY] ?? null
  return { chiefOfStaff, taskBoard, artifacts }
}

async function submitForReview({ chiefOfStaff, artifacts }, proposal, sessionId, exec) {
  if (typeof chiefOfStaff?.createArtifact === 'function') {
    const result = await chiefOfStaff.createArtifact(proposal, sessionId, exec)
    if (result?.ok && isArtifactId(result.artifactId)) return result.artifactId
  } else if (typeof artifacts?.submit === 'function') {
    const { title, body, options, linkedTaskId, decisionPrompt } = proposal
    const content = [
      body,
      ...(linkedTaskId ? ['', `Task: ${linkedTaskId}`] : []),
    ].join('\n')
    const result = await artifacts.submit({
      title,
      content,
      decision: { prompt: decisionPrompt, options },
      ...(sessionId ? { sessionId } : {}),
      ...(linkedTaskId ? { taskId: linkedTaskId } : {}),
    }, exec)
    if (isArtifactId(result?.id)) return result.id
  } else {
    return null
  }
  throw new Error('Artifact submission did not return a valid ID')
}

function normalizeOptionsList(options, recommendedOption) {
  const rec = cleanStr(recommendedOption)
  const cleanOpt = v => {
    const s = singleLine(v)
    return s && s !== '[object Object]' ? s : ''
  }
  if (!Array.isArray(options) || options.length === 0) {
    return [
      { title: 'Approve and proceed', description: 'Approve this proposal and run the requested action.', recommended: true },
      { title: 'Reject', description: 'Decline this request and take no action.', recommended: false },
    ]
  }
  return options.slice(0, 8).map((item, idx) => {
    if (typeof item === 'string') {
      const title = cleanOpt(item)
      return {
        title: title || `Option ${idx + 1}`,
        description: '',
        recommended: rec ? title === rec : idx === 0,
      }
    }
    const rawDesc = cleanOpt(item?.description || item?.summary || '')
    const title = cleanOpt(item?.title) || cleanOpt(item?.label) || cleanOpt(item?.name || item?.value) || rawDesc || `Option ${idx + 1}`
    return {
      title,
      description: rawDesc && rawDesc !== title ? rawDesc : '',
      recommended: typeof item?.recommended === 'boolean' ? item.recommended : (rec ? title === rec : idx === 0),
    }
  })
}

async function readJsonSafe(filePath) {
  try {
    const raw = await readFile(filePath, 'utf8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

async function readTextTailSafe(filePath, maxChars = 2400) {
  try {
    const raw = await readFile(filePath, 'utf8')
    if (raw.length <= maxChars) return raw
    return raw.slice(-maxChars)
  } catch {
    return ''
  }
}

export function createFacade(ctx, router) {
  const proposal = new AsyncLocalStorage()
  const submitProposalArtifact = (...args) => proposal.run(true, submitForReview, ...args)
  const localProposals = new Map()

  const recordLocalProposal = entry => {
    localProposals.set(entry.id, entry)
    while (localProposals.size > MAX_PROPOSALS) {
      const oldest = localProposals.keys().next().value
      if (oldest === undefined) break
      localProposals.delete(oldest)
    }
  }

  const normalizeModelOverride = raw => {
    if (!isRecord(raw)) return null
    const nested = isRecord(raw.modelSelection)
      ? raw.modelSelection
      : (isRecord(raw.model_selection) ? raw.model_selection : null)
    if (nested) {
      const provider = cleanStr(nested.provider)
      const model = cleanStr(nested.model)
      if (provider && model) {
        const reasoningEffort = cleanStr(nested.reasoningEffort || nested.reasoning_effort || nested.thinkingEffort || nested.effort)
        return { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) }
      }
    }
    const provider = cleanStr(raw.provider)
    const model = cleanStr(raw.model)
    const reasoningEffort = cleanStr(raw.reasoningEffort || raw.reasoning_effort || raw.thinkingEffort || raw.effort)
    if (provider && model) {
      return { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) }
    }
    if (!provider && model && model.includes('/')) {
      const slash = model.indexOf('/')
      const splitProvider = model.slice(0, slash).trim()
      const splitModel = model.slice(slash + 1).trim()
      if (splitProvider && splitModel) {
        return { provider: splitProvider, model: splitModel, ...(reasoningEffort ? { reasoningEffort } : {}) }
      }
    }
    return null
  }

  const normalizeWorkerTier = raw => {
    const tier = cleanStr(raw).toLowerCase()
    return tier === 'fast' || tier === 'default' ? tier : ''
  }

  const buildProposedActionItem = (op, target, params, taskId, dispatch = null, idempotencyKey = '') => {
    if (op === 'dispatch_task') {
      const resolvedTaskId = cleanStr(dispatch?.taskId || taskId || params.taskId)
      const resolvedIdentifier = cleanStr(dispatch?.identifier || params.identifier)
      const resolvedTitle = cleanStr(params.title || dispatch?.task?.title)
      const resolvedProjectId = cleanStr(dispatch?.project?.id || params.projectId || params.project)
      const resolvedCwd = cleanStr(dispatch?.cwd || params.cwd)
      const modelSelection = normalizeModelOverride(params)
      const workerTier = normalizeWorkerTier(params.workerTier ?? params.worker_tier)
      const readableLabel = clipText(singleLine(resolvedTitle || resolvedIdentifier || cleanStr(target) || 'task'), 120)
      const rawPriority = cleanStr(params.priority).toLowerCase()
      const priority = ['urgent', 'high', 'medium', 'low', 'none'].includes(rawPriority) ? rawPriority : ''
      const rawWatch = cleanStr(params.watch).toLowerCase()
      const watch = rawWatch === 'notify' ? 'notify' : (rawWatch === 'inbox' ? 'inbox' : '')
      const skills = Array.isArray(params.skills)
        ? params.skills.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()).slice(0, 16)
        : undefined
      const readPaths = Array.isArray(params.readPaths) ? params.readPaths : undefined
      const writePaths = Array.isArray(params.writePaths) ? params.writePaths : undefined
      const resolvedIdemKey = cleanStr(params.idempotencyKey || idempotencyKey)
      return {
        id: 'act_dispatch',
        op: 'dispatch',
        label: readableLabel,
        ...(resolvedTaskId ? { taskId: resolvedTaskId } : {}),
        ...(resolvedIdentifier ? { identifier: resolvedIdentifier } : {}),
        ...(resolvedTitle ? { title: resolvedTitle } : {}),
        ...(cleanStr(params.description) ? { description: cleanStr(params.description) } : {}),
        ...(resolvedProjectId ? { projectId: resolvedProjectId } : {}),
        ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
        ...(cleanStr(params.brief || params.prompt) ? { brief: cleanStr(params.brief || params.prompt) } : {}),
        ...(priority ? { priority } : {}),
        ...(watch ? { watch } : {}),
        ...(typeof params.useWorktree === 'boolean' ? { useWorktree: params.useWorktree } : {}),
        ...(cleanStr(params.branchName) ? { branchName: cleanStr(params.branchName) } : {}),
        ...(cleanStr(params.baseRef) ? { baseRef: cleanStr(params.baseRef) } : {}),
        ...(cleanStr(params.roleId) ? { roleId: cleanStr(params.roleId) } : {}),
        ...(skills !== undefined ? { skills } : {}),
        ...(readPaths !== undefined ? { readPaths } : {}),
        ...(writePaths !== undefined ? { writePaths } : {}),
        ...(resolvedIdemKey ? { idempotencyKey: resolvedIdemKey } : {}),
        ...(params.force === true ? { force: true } : {}),
        ...(params.allowDuplicate === true ? { allowDuplicate: true } : {}),
        ...(workerTier ? { workerTier } : {}),
        ...(modelSelection ? { modelSelection } : {}),
      }
    }
    if (op === 'steer_worker') {
      const rawBehavior = cleanStr(params.behavior).toLowerCase()
      const behavior = (rawBehavior === 'steer' || rawBehavior === 'interrupt' || rawBehavior === 'followup')
        ? rawBehavior
        : 'followup'
      const msg = cleanStr(params.message || params.text)
      const sessionId = cleanStr(params.sessionId)
      const steerTaskId = cleanStr(params.taskId || taskId || (!sessionId ? target : ''))
      const verbLabel = behavior === 'interrupt' ? 'Interrupt' : 'Steer'
      return {
        id: 'act_steer',
        op: 'steer',
        label: `${verbLabel} ${cleanStr(target || steerTaskId || sessionId) || 'worker'}`,
        ...(steerTaskId ? { taskId: steerTaskId } : {}),
        ...(sessionId ? { sessionId } : {}),
        ...(behavior !== 'followup' ? { behavior } : {}),
        ...(msg ? { message: msg } : (behavior === 'interrupt' ? {} : { message: 'Owner approved follow-up' })),
      }
    }
    if (op === 'run_routine') {
      return {
        id: 'act_routine',
        op: 'run_routine',
        label: `Run routine ${cleanStr(target || params.routineId) || 'routine'}`,
        routineId: cleanStr(target || params.routineId),
        ...(params.autoStart === true ? { autoStart: true } : {}),
        ...(params.watch === 'notify' || params.watch === 'inbox' ? { watch: params.watch } : {}),
      }
    }
    return null
  }

  const createApprovalProposal = async ({
    op,
    target,
    params,
    reason,
    deskId,
    linkedTaskId,
    origin,
    correlationId,
    hop,
    callerSessionId,
    exec,
    dispatch = null,
    idempotencyKey = '',
  }) => {
    const bridges = resolveBridges(ctx)
    const { chiefOfStaff } = bridges
    const displayTarget = cleanStr(dispatch?.identifier || target)
    const displayTaskTitle = cleanStr(dispatch?.task?.title || params.title)
    const titleSuffix = displayTarget && displayTaskTitle && displayTarget !== displayTaskTitle
      ? `${displayTarget} · ${clipText(singleLine(displayTaskTitle), 80)}`
      : (displayTarget || clipText(singleLine(displayTaskTitle), 80))
    const title = `[L3 Approval] ${op}${titleSuffix ? ` · ${titleSuffix}` : ''}`
    const summary = `Blocked "${op}" at L3 guardrail (${reason}). Owner approval is required before execution.`
    const body = [
      summary,
      '',
      `- Origin: ${origin}`,
      `- Operation: \`${op}\``,
      ...(displayTarget ? [`- Target: \`${displayTarget}\``] : []),
      ...(displayTaskTitle ? [`- Title: ${singleLine(displayTaskTitle)}`] : []),
      ...(dispatch?.project?.id ? [`- Project: \`${dispatch.project.id}\``] : []),
      ...(dispatch?.cwd ? [`- Directory: \`${dispatch.cwd}\``] : []),
      `- Correlation ID: \`${correlationId}\``,
      `- Hop: ${hop}`,
      `- Reason: ${reason}`,
      '',
      'Parameters (redacted):',
      '```json',
      JSON.stringify(redactValue(params), null, 2),
      '```',
    ].join('\n')

    let actionCardQueued = false
    let actionCardId = null
    let artifactId = null

    const mappedAction = buildProposedActionItem(op, target, params, linkedTaskId, dispatch, idempotencyKey)
    if (mappedAction && typeof chiefOfStaff?.proposeActionCard === 'function') {
      try {
        const res = await chiefOfStaff.proposeActionCard({
          deskId,
          ...(dispatch?.project?.id ? { projectId: dispatch.project.id } : {}),
          title,
          brief: summary,
          summary,
          origin,
          correlationId,
          actions: [mappedAction],
        }, callerSessionId)
        if (res?.ok) {
          actionCardQueued = res.deliveredToSession === true || Boolean(res.inboxEntryId)
          actionCardId = cleanStr(res.inboxEntryId || res.sessionId || '') || null
        }
      } catch {}
    }

    if (!actionCardQueued) {
      try {
        artifactId = await submitProposalArtifact(bridges, {
          deskId,
          title,
          summary,
          body,
          options: normalizeOptionsList(null),
          linkedTaskId,
          decisionPrompt: `Approve "${op}" requested by ${origin}?`,
        }, callerSessionId, exec)
      } catch {}
    }

    let proposalRef
    if (artifactId) {
      proposalRef = { kind: 'artifact', id: artifactId }
    } else if (actionCardQueued && actionCardId) {
      proposalRef = { kind: 'action_card', id: actionCardId }
    } else {
      const fallbackId = createEventId('prop')
      recordLocalProposal({
        id: fallbackId,
        title,
        summary,
        op,
        target: target || null,
        reason,
        origin,
        correlationId,
        status: 'pending_owner',
        createdAt: new Date().toISOString(),
      })
      proposalRef = { kind: 'router_proposal', id: fallbackId }
    }

    router.loopGuard.registerCorrelation({
      correlationId,
      hop,
      origin,
      taskId: linkedTaskId || null,
      artifactId,
      entityKey: `${proposalRef.kind}:${proposalRef.id}`,
    })

    const env = createEnvelope({
      type: 'grok.act.approval_required',
      source: origin,
      ownerDeskId: deskId,
      correlationId,
      hop,
      attention: 'wake_owner',
      entityRef: {
        kind: artifactId ? 'artifact' : 'proposal',
        ...(artifactId ? { sessionId: callerSessionId } : {}),
        id: proposalRef.id,
        identifier: displayTarget || op,
        taskId: linkedTaskId || null,
        ...(dispatch?.project?.id ? { projectId: dispatch.project.id } : {}),
      },
      discriminator: `${op}:${proposalRef.id}`,
      summary,
      payload: {
        origin,
        op,
        target: displayTarget || null,
        reason,
        proposalRef,
        actionCardQueued,
        artifactId,
      },
    })
    router.ingestEnvelope(env)

    return {
      ok: false,
      status: 'approval_required',
      level: 'L3',
      proposalRef,
      actionCardQueued,
      artifactId,
      ...(artifactId ? { sessionId: callerSessionId } : {}),
      reason,
      correlationId,
    }
  }

  const pulse = async (args = {}) => {
    const { chiefOfStaff, taskBoard, artifacts } = resolveBridges(ctx)
    const deskIdFilter = cleanStr(args.deskId)
    const rawWindow = args.windowMinutes
    const windowMinutes = typeof rawWindow === 'number' && Number.isFinite(rawWindow) && rawWindow > 0
      ? Math.min(1440, Math.trunc(rawWindow))
      : 60
    const includeDigest = args.includeDigest !== false
    const cutoff = Date.now() - windowMinutes * 60_000

    const desks = []
    let needsAttention = 0
    let running = 0
    let unblockedTodo = 0

    if (typeof chiefOfStaff?.listDesks === 'function' && typeof chiefOfStaff?.getOverview === 'function') {
      try {
        const list = await chiefOfStaff.listDesks()
        const filtered = deskIdFilter
          ? list.filter(d => d?.id === deskIdFilter)
          : list
        for (const desk of filtered.slice(0, 12)) {
          try {
            const ov = await chiefOfStaff.getOverview(desk.id, { includeWiki: false })
            const buckets = isRecord(ov?.buckets) ? ov.buckets : {}
            const na = Array.isArray(buckets.needsAttention) ? buckets.needsAttention.length : 0
            const rn = Array.isArray(buckets.running) ? buckets.running.length : 0
            const ut = Array.isArray(buckets.unblockedTodo) ? buckets.unblockedTodo.length : 0
            needsAttention += na
            running += rn
            unblockedTodo += ut
            desks.push({
              id: desk.id,
              name: cleanStr(desk.name || desk.id),
              paused: desk.paused === true,
              isDefault: desk.isDefault === true,
              boardConnected: ov?.boardConnected === true,
              inboxCount: Array.isArray(ov?.inbox) ? ov.inbox.length : 0,
              counts: { needsAttention: na, running: rn, unblockedTodo: ut },
            })
          } catch {}
        }
      } catch {}
    } else if (typeof taskBoard?.getRuntimeSnapshot === 'function') {
      try {
        const snap = await taskBoard.getRuntimeSnapshot()
        const sessions = isRecord(snap?.sessions) ? Object.values(snap.sessions) : []
        for (const s of sessions) {
          if (s?.state === 'needs_attention') needsAttention += 1
          else if (s?.state === 'running') running += 1
        }
        if (Array.isArray(snap?.idleTasks)) unblockedTodo = snap.idleTasks.length
      } catch {}
    }

    const alerts = router.getActiveAlerts(deskIdFilter || null)
    if (needsAttention === 0 && alerts.length > 0) needsAttention = alerts.length
    const digest = includeDigest
      ? router.getDigestEntries({ deskId: deskIdFilter || null, sinceTs: cutoff, limit: 20 })
      : []

    return redactValue({
      routerMode: router.loopGuard.getModeState().mode,
      desks,
      counts: {
        needsAttention,
        running,
        unblockedTodo,
      },
      topAlerts: alerts.slice(0, 10),
      recentDigest: digest,
      bridges: {
        chiefOfStaff: Boolean(chiefOfStaff),
        taskBoard: Boolean(taskBoard),
        artifacts: Boolean(artifacts),
      },
      updatedAt: new Date().toISOString(),
    })
  }

  const inspect = async (args = {}, exec) => {
    const kind = cleanStr(args.kind).toLowerCase()
    const ref = cleanStr(args.ref)
    const rawLimit = args.eventLimit
    const eventLimit = typeof rawLimit === 'number' && Number.isFinite(rawLimit) && rawLimit >= 0
      ? Math.min(MAX_EVENT_LIMIT, Math.trunc(rawLimit))
      : DEFAULT_EVENT_LIMIT
    if (!ref) {
      return { ok: false, error: 'missing_ref', message: 'ref is required', redacted: true }
    }
    if (kind === 'artifact' && !isArtifactId(args.ref)) {
      return { ok: false, error: 'invalid_ref', message: 'Expected a bare artifact ID', redacted: true }
    }
    const { taskBoard, artifacts } = resolveBridges(ctx)
    const recentEvents = eventLimit === 0 ? [] : router.getRecentEvents({ ref, limit: eventLimit })

    if (kind === 'task') {
      if (typeof taskBoard?.getState !== 'function') {
        return { ok: false, error: 'task_board_unavailable', message: 'task-board bridge is not available', recentEvents, redacted: true }
      }
      const state = await taskBoard.getState()
      const hit = findTaskInState(state, ref)
      if (!hit) {
        return { ok: false, error: 'not_found', message: `Task "${ref}" not found`, recentEvents, redacted: true }
      }
      const { task, project, stage } = hit
      const bindings = taskBindings(task)
      const snap = typeof taskBoard.getRuntimeSnapshot === 'function' ? await taskBoard.getRuntimeSnapshot() : null
      const runtimeBySession = {}
      for (const sid of bindings.sessions) {
        if (snap?.sessions?.[sid]) runtimeBySession[sid] = snap.sessions[sid]
      }
      const deps = Array.isArray(task.dependsOn)
        ? task.dependsOn.map(depId => {
            const depHit = findTaskInState(state, depId)
            return {
              id: depId,
              identifier: depHit ? taskIdentifierOf(depHit.task, depHit.project) : depId,
              title: depHit?.task?.title ?? null,
              stageCategory: depHit?.stage?.category ?? null,
            }
          })
        : []
      return redactValue({
        ok: true,
        kind: 'task',
        entity: {
          id: task.id,
          identifier: taskIdentifierOf(task, project),
          title: task.title,
          projectId: task.projectId,
          projectKey: project?.key ?? null,
          priority: task.priority ?? 'none',
          ...bindings,
          stageName: stage?.name ?? null,
          description: clipText(task.description || '', 800),
          notesCount: Array.isArray(task.notes) ? task.notes.length : 0,
          recentNotes: Array.isArray(task.notes) ? task.notes.slice(-3) : [],
        },
        status: stage?.name || 'unknown',
        stageCategory: stage?.category ?? null,
        deps,
        recentEvents,
        diagnostics: { runtimeBySession },
        openDecisions: [],
        redacted: true,
      })
    }

    if (kind === 'session') {
      const lifecycleBus = router.lifecycleBus
      const snap = lifecycleBus?.snapshotFor?.([ref], ctx)?.[ref] ?? { state: 'idle' }
      const diag = lifecycleBus?.getDiagnostics?.(ref) ?? null
      const dispatchMeta = typeof taskBoard?.getDispatchMeta === 'function' ? taskBoard.getDispatchMeta(ref) : null
      let sessionMeta = null
      const sq = ctx?.get?.('sessionQuery')
      if (typeof sq?.readSession === 'function') {
        try {
          const read = await sq.readSession(ref)
          if (read) {
            sessionMeta = {
              id: read.id ?? read.header?.id ?? ref,
              cwd: read.header?.cwd ?? read.cwd ?? null,
              origin: read.header?.origin ?? null,
            }
          }
        } catch {}
      }
      return redactValue({
        ok: true,
        kind: 'session',
        entity: {
          sessionId: ref,
          ...sessionMeta,
          dispatchMeta,
        },
        status: snap.state || 'idle',
        stageCategory: null,
        deps: [],
        recentEvents,
        diagnostics: { lifecycle: snap, counters: diag },
        openDecisions: [],
        redacted: true,
      })
    }

    if (kind === 'artifact') {
      if (typeof artifacts?.get !== 'function') {
        return { ok: false, error: 'artifacts_unavailable', message: 'Foldwork bridge is not available', recentEvents, redacted: true }
      }
      let hit
      try {
        hit = await artifacts.get(ref, exec)
      } catch {
        return { ok: false, error: 'artifact_read_failed', message: 'Could not read artifact', recentEvents, redacted: true }
      }
      if (hit?.id !== ref) {
        return { ok: false, error: 'not_found', message: `Artifact "${ref}" not found`, recentEvents, redacted: true }
      }
      return redactValue({
        ok: true,
        kind,
        entity: { id: hit.id, title: hit.title, url: hit.url, rev: hit.rev, reviewStatus: hit.reviewStatus },
        status: hit.reviewStatus || 'unknown',
        stageCategory: null,
        deps: [],
        recentEvents,
        diagnostics: { rev: hit.rev },
        openDecisions: [],
        redacted: true,
      })
    }

    if (kind === 'run') {
      const cached = router.getTrackedRun(ref)
      const paseoRoRoot = join(getDshHomeDir(), 'ro', 'paseo')
      let meta = null
      let journalTail = ''
      try {
        const safeId = safePathSegment(ref)
        const metaPath = await assertRealpathWithin(paseoRoRoot, join(paseoRoRoot, 'runs', safeId, 'meta.json'))
        meta = await readJsonSafe(metaPath)
        const journalPath = await assertRealpathWithin(paseoRoRoot, join(paseoRoRoot, 'runs', safeId, 'journal.jsonl'))
        journalTail = await readTextTailSafe(journalPath, 2000)
      } catch {}
      if (!cached && !meta) {
        return { ok: false, error: 'not_found', message: `Paseo run "${ref}" not found`, recentEvents, redacted: true }
      }
      return redactValue({
        ok: true,
        kind: 'run',
        entity: cached ?? meta,
        status: cleanStr(cached?.status || meta?.status) || 'unknown',
        stageCategory: null,
        deps: [],
        recentEvents,
        diagnostics: { meta, journalTail },
        openDecisions: [],
        redacted: true,
      })
    }

    if (kind === 'terminal') {
      const herdrRoRoot = join(getDshHomeDir(), 'ro', 'herdr')
      const terminalsDoc = await readJsonSafe(join(herdrRoRoot, 'terminals.json'))
      const terminals = Array.isArray(terminalsDoc?.terminals)
        ? terminalsDoc.terminals
        : (Array.isArray(terminalsDoc) ? terminalsDoc : [])
      const hit = terminals.find(t => t?.address === ref || t?.name === ref || t?.title === ref) ?? null
      const liveAtt = router.getTrackedHerdr(ref)
      let screenTail = ''
      const targetAddr = cleanStr(hit?.address || liveAtt?.address || ref)
      if (targetAddr) {
        try {
          const safeAddr = safePathSegment(targetAddr)
          const screenPath = await assertRealpathWithin(herdrRoRoot, join(herdrRoRoot, 'screens', `${safeAddr}.txt`))
          screenTail = await readTextTailSafe(screenPath, 2000)
        } catch {}
      }
      if (!hit && !liveAtt) {
        return { ok: false, error: 'not_found', message: `Herdr terminal "${ref}" not found`, recentEvents, redacted: true }
      }
      return redactValue({
        ok: true,
        kind: 'terminal',
        entity: hit ?? liveAtt,
        status: cleanStr(hit?.status?.state || hit?.state || liveAtt?.state) || 'unknown',
        stageCategory: null,
        deps: [],
        recentEvents,
        diagnostics: { attention: liveAtt, screenTail },
        openDecisions: [],
        redacted: true,
      })
    }

    return {
      ok: false,
      error: 'unsupported_kind',
      message: `Unsupported inspect kind "${kind}". Expected task, session, artifact, run, or terminal.`,
      redacted: true,
    }
  }

  const act = async (args = {}, callerSessionId = null, exec) => {
    const op = cleanStr(args.op)
    const target = cleanStr(args.target)
    const params = isRecord(args.params) ? args.params : {}
    const idempotencyKey = cleanStr(args.idempotencyKey)
    const origin = cleanStr(args.origin) || 'grok-bot'
    const correlationId = cleanStr(args.correlationId) || createEventId('corr')
    const explicitDeskId = cleanStr(params.deskId || args.deskId)
    const deskId = explicitDeskId || 'default'
    const action = {
      op, target, params, idempotencyKey, origin, correlationId, deskId, callerSessionId,
      hop: args.hop,
      requestedDeskId: explicitDeskId,
    }
    if (idempotencyKey && (op === 'create_task' || op === 'append_note')) {
      action.params = structuredClone(params)
      return withBoardReceipt({ ...action, rootDir: router.store.rootDir }, runWrite => executeAct(action, exec, runWrite))
    }
    return executeAct(action, exec)
  }

  const executeAct = async (action, exec, runWrite = write => write()) => {
    const { op, target, params, idempotencyKey, origin, correlationId, deskId, callerSessionId, hop } = action
    if (!op) {
      return { ok: false, error: 'missing_op', message: 'op is required', correlationId }
    }

    if ((op === 'dispatch_task' || op === 'create_task')
      && [params.projectId, params.project].some(ref => ref != null && typeof ref !== 'string')) {
      return { ok: false, error: 'invalid_params', message: 'Project references must be strings.', correlationId }
    }
    const { chiefOfStaff, taskBoard } = resolveBridges(ctx)
    const dispatch = op === 'dispatch_task'
      ? await resolveDispatchTarget({
          taskBoard,
          chiefOfStaff,
          deskId: action.requestedDeskId ? deskId : '',
          target,
          params,
        })
      : null
    if (dispatch?.error) return { ok: false, ...dispatch, correlationId }
    const effectiveDeskId = action.requestedDeskId || dispatch?.deskId || deskId
    const effectiveHop = router.loopGuard.resolveIncomingHop({ hop, correlationId })
    const mode = router.loopGuard.getModeState().mode
    const policy = router.store.getRules().policy

    const writeTask = (input, level) => runWrite(async () => {
      const res = await taskBoard.runOp(input, { author: 'agent', sessionId: callerSessionId ?? '' })
      const result = res?.result ?? res
      if (result == null) return { ok: false, error: 'task_write_unknown', correlationId }
      if (res?.ok === false || result?.ok === false) {
        return redactValue({ ok: false, error: res?.error || result?.error || 'task_write_failed', correlationId })
      }
      return redactValue({ ok: true, level, result, correlationId })
    })

    const escalate = async (reason, linkedTaskId = dispatch?.taskId ?? null) => createApprovalProposal({
      op,
      target,
      params: dispatch?.params ?? params,
      reason,
      deskId: effectiveDeskId,
      linkedTaskId,
      origin,
      correlationId,
      hop: effectiveHop,
      callerSessionId,
      exec,
      dispatch,
      idempotencyKey,
    })

    if (ALWAYS_L3_OPS.has(op) || ALWAYS_L3_OP_RE.test(op) || !SUPPORTED_ACT_OPS.has(op)) {
      return escalate(`operation "${op}" is permanently restricted to L3 owner approval`)
    }

    if (op === 'append_note') {
      const taskRef = target || cleanStr(params.taskId || params.task)
      const rawBody = cleanStr(params.body || params.text || params.note)
      if (!taskRef || !rawBody) {
        return { ok: false, error: 'invalid_params', message: 'append_note requires target/taskId and body', correlationId }
      }
      if (typeof taskBoard?.runOp !== 'function') {
        return { ok: false, error: 'task_board_unavailable', message: 'task-board bridge is not available', correlationId }
      }
      const prefixedBody = rawBody.startsWith(`[${origin}]`) ? rawBody : `[${origin}] ${rawBody}`
      const reply = await writeTask({
        action: 'add_note',
        taskId: taskRef,
        body: prefixedBody,
        author: 'agent',
      }, 'L1')
      if (!reply.ok) return reply
      router.loopGuard.registerCorrelation({ correlationId, hop: effectiveHop, origin, taskId: taskRef })
      router.ingestEnvelope(createEnvelope({
        type: 'grok.act.executed',
        source: origin,
        ownerDeskId: deskId,
        correlationId,
        hop: effectiveHop,
        attention: 'digest',
        entityRef: { kind: 'task', id: taskRef, identifier: taskRef },
        discriminator: `append_note:${taskRef}`,
        summary: `${origin} appended note to ${taskRef}`,
        payload: { origin, op, target: taskRef },
      }))
      return reply
    }

    if (op === 'ack_alert') {
      const ackTarget = target || cleanStr(params.alertId || params.sessionId || params.eventId)
      if (!ackTarget) {
        return { ok: false, error: 'invalid_params', message: 'ack_alert requires target/alertId/sessionId', correlationId }
      }
      const cleared = router.ackAlert(ackTarget)
      if (typeof taskBoard?.acknowledgeSession === 'function') {
        try { taskBoard.acknowledgeSession(ackTarget) } catch {}
      }
      router.ingestEnvelope(createEnvelope({
        type: 'grok.act.executed',
        source: origin,
        ownerDeskId: deskId,
        correlationId,
        hop: effectiveHop,
        attention: 'digest',
        entityRef: { kind: 'alert', id: ackTarget, identifier: ackTarget },
        discriminator: `ack_alert:${ackTarget}`,
        summary: `${origin} acknowledged alert ${ackTarget}`,
        payload: { origin, op, target: ackTarget, cleared },
      }))
      return { ok: true, level: 'L1', result: { acknowledged: ackTarget, cleared }, correlationId }
    }

    if (op === 'emit_notice') {
      const title = cleanStr(params.title || target)
      const summary = cleanStr(params.summary || params.body || params.text || title)
      if (!title && !summary) {
        return { ok: false, error: 'invalid_params', message: 'emit_notice requires title or summary', correlationId }
      }
      if (params.artifactId != null && !isArtifactId(params.artifactId)) {
        return { ok: false, error: 'invalid_params', message: 'Expected a bare artifact ID', correlationId }
      }
      const env = normalizeOwnerNotice({
        ...params,
        title: title || summary,
        summary,
        origin,
        source: cleanStr(params.source) || origin,
        ownerDeskId: effectiveDeskId,
        correlationId,
        hop: effectiveHop,
        sessionId: cleanStr(params.sessionId) || callerSessionId || null,
        dedupeKey: cleanStr(params.dedupeKey || idempotencyKey) || '',
      })
      const record = router.ingestEnvelope(env)
      return redactValue({
        ok: true,
        level: 'L1',
        result: {
          eventId: record?.eventId ?? env.eventId,
          noticeId: record?.noticeId ?? null,
          ...(env.payload.artifactId ? { artifactId: env.payload.artifactId, sessionId: env.entityRef.sessionId } : {}),
          severity: env.payload?.severity ?? 'warning',
          delivery: record?.noticeDelivery ?? env.payload?.delivery ?? 'dsh_only',
          barkStatus: record?.barkStatus ?? 'none',
        },
        correlationId,
      })
    }

    if (op === 'snooze_rule') {
      const ttlMinutes = typeof params.ttlMinutes === 'number'
        ? params.ttlMinutes
        : (typeof params.durationMinutes === 'number' ? params.durationMinutes : 60)
      const res = await router.store.addSnooze({
        ruleId: cleanStr(params.ruleId || target) || null,
        type: cleanStr(params.type) || null,
        source: cleanStr(params.source) || null,
        entityId: cleanStr(params.entityId) || null,
        deskId: cleanStr(params.deskId) || null,
        ttlMinutes,
        reason: cleanStr(params.reason),
        createdBy: origin,
      })
      if (!res.ok) {
        if (res.level === 'L3') return escalate(res.message)
        return { ok: false, error: res.code, message: res.message, correlationId }
      }
      router.ingestEnvelope(createEnvelope({
        type: 'grok.act.executed',
        source: origin,
        ownerDeskId: deskId,
        correlationId,
        hop: effectiveHop,
        attention: 'digest',
        entityRef: { kind: 'snooze', id: res.snooze.id, identifier: res.snooze.id },
        discriminator: `snooze:${res.snooze.id}`,
        summary: `${origin} added temporary snooze ${res.snooze.id}`,
        payload: { origin, op, snooze: res.snooze },
      }))
      return { ok: true, level: 'L1', result: res.snooze, correlationId }
    }

    if (op === 'set_router_mode') {
      const nextMode = cleanStr(params.mode || target).toLowerCase()
      if (!isValidRouterMode(nextMode)) {
        return { ok: false, error: 'invalid_mode', message: `Unsupported router mode "${nextMode}"`, correlationId }
      }
      if (MODE_RANK[nextMode] < MODE_RANK[mode]) {
        return escalate(
          mode === 'freeze'
            ? 'unlocking freeze mode is strictly restricted to local owner'
            : `loosening router mode from ${mode} to ${nextMode} requires owner approval`,
        )
      }
      const res = await router.setMode(nextMode, { actor: origin, reason: cleanStr(params.reason) || `Requested by ${origin}` })
      if (!res.ok) {
        if (res.level === 'L3') return escalate(res.message)
        return { ok: false, error: res.code, message: res.message, correlationId }
      }
      return { ok: true, level: 'L2', result: res.state, correlationId }
    }

    if (mode === 'freeze') {
      return escalate(`router mode is "freeze"; L2 operation "${op}" is blocked`)
    }
    const rawMaxHop = policy?.maxHop
    const maxHop = typeof rawMaxHop === 'number' && Number.isInteger(rawMaxHop) && rawMaxHop >= 1
      ? rawMaxHop
      : MAX_HOP
    if (effectiveHop >= maxHop) {
      return escalate(`hop limit reached (hop=${effectiveHop} >= ${maxHop}); automatic "${op}" blocked`)
    }

    if (op === 'enqueue_desk_event') {
      const subject = singleLine(params.subject || params.title || '').slice(0, 140)
      const rawBody = typeof params.body === 'string' ? params.body.trim().slice(0, 3800) : ''
      const rawSummary = singleLine(params.summary || subject || rawBody)
      if (!subject && !rawBody && !rawSummary) {
        return {
          ok: false,
          error: 'invalid_params',
          message: 'enqueue_desk_event requires title/subject or summary/body',
          correlationId,
        }
      }
      const trigger = cleanStr(params.trigger || params.triggerName) || null
      const triggerName = cleanStr(params.triggerName || params.trigger) || null
      const projectSlug = cleanStr(params.projectSlug) || null
      const rawType = cleanStr(params.eventType || params.type).toLowerCase()
      const eventType = /^paseo\.event\.[a-z0-9][a-z0-9._-]{0,63}$/u.test(rawType)
        ? rawType
        : (/^[a-z0-9][a-z0-9._-]{0,48}$/u.test(rawType) ? `paseo.event.${rawType}` : 'paseo.event.custom')
      const rawDesk = cleanStr(params.deskId || action.requestedDeskId || target)
      const requestedDeskId = rawDesk && DESK_ID_RE.test(rawDesk) ? rawDesk : null
      const requestedDelivery = params.delivery === 'inbox'
        ? 'inbox'
        : (params.delivery === 'wake_once' ? 'wake_once' : null)
      const rawDedupeKey = cleanStr(params.dedupeKey || idempotencyKey)
      const eventSource = cleanStr(params.source) === 'paseo-hub' || trigger || projectSlug || origin.toLowerCase().includes('paseo')
        ? 'paseo-hub'
        : origin
      const runId = cleanStr(params.runId) || null
      const cwd = cleanStr(params.cwd) || null
      const safeRefs = isRecord(params.refs) ? params.refs : null
      const env = createEnvelope({
        type: eventType,
        source: eventSource,
        ownerDeskId: requestedDeskId || cleanStr(policy?.defaultPaseoDeskId) || 'default',
        correlationId,
        hop: effectiveHop,
        ...(rawDedupeKey ? { dedupeKey: rawDedupeKey } : {}),
        discriminator: rawDedupeKey || `${trigger || eventType}:${subject || rawSummary.slice(0, 40)}`,
        attention: 'digest',
        entityRef: {
          kind: runId ? 'run' : 'desk_event',
          id: runId || cleanStr(params.taskId) || null,
          identifier: trigger || subject || eventType,
          projectId: cleanStr(params.projectId) || null,
          ...(projectSlug ? { projectSlug } : {}),
          sessionId: cleanStr(params.sessionId) || null,
          ...(cleanStr(params.taskId) ? { taskId: cleanStr(params.taskId) } : {}),
          stageCategory: null,
          isDispatched: false,
        },
        summary: rawSummary || subject || `${eventSource}: ${eventType}`,
        payload: {
          origin,
          op,
          projectSlug,
          trigger,
          triggerName,
          subject: subject || null,
          body: rawBody || null,
          runId,
          cwd,
          ...(safeRefs ? { refs: safeRefs } : {}),
        },
      })

      const ingested = typeof router.ingestEnvelopeWithMeta === 'function'
        ? router.ingestEnvelopeWithMeta(env, { skipDeskRoute: true })
        : null
      if (!ingested) {
        return { ok: false, error: 'router_closed', message: 'event-router is not active', correlationId }
      }
      const { record, ruleResult, guarded } = ingested
      if (guarded.reason === 'deduplicated') {
        return redactValue({
          ok: true,
          level: 'L1',
          delivered: false,
          deduplicated: true,
          reason: 'deduplicated',
          deskId: ruleResult.deskRoute?.deskId || requestedDeskId || cleanStr(policy?.defaultPaseoDeskId) || 'default',
          matchedRuleId: ruleResult.matchedRuleId,
          correlationId,
        })
      }
      if (ruleResult.snoozedBy) {
        return redactValue({
          ok: true,
          level: 'L1',
          delivered: false,
          suppressed: true,
          reason: 'snoozed',
          snoozedBy: ruleResult.snoozedBy,
          matchedRuleId: ruleResult.matchedRuleId,
          correlationId,
        })
      }
      if (guarded.reason === 'rule_silent' && !ruleResult.deskRoute) {
        return redactValue({
          ok: true,
          level: 'L1',
          delivered: false,
          suppressed: true,
          reason: 'rule_silent',
          matchedRuleId: ruleResult.matchedRuleId,
          correlationId,
        })
      }

      if (typeof router.deliverToDesk !== 'function') {
        return { ok: false, error: 'chief_of_staff_unavailable', message: 'desk delivery handler is unavailable', correlationId }
      }
      const delivered = await router.deliverToDesk({
        record,
        ruleResult,
        guarded,
        requestedDeskId,
        requestedDelivery,
        subject,
        body: rawBody,
        refs: safeRefs,
        forceDeliver: true,
      })
      if (!delivered.queued) {
        return redactValue({
          ok: false,
          error: delivered.error || delivered.reason || 'enqueue_failed',
          message: delivered.message || `Failed to enqueue desk event (${delivered.reason || 'unknown'})`,
          deskId: delivered.deskId,
          matchedRuleId: ruleResult.matchedRuleId,
          correlationId,
        })
      }
      router.loopGuard.registerCorrelation({
        correlationId,
        hop: effectiveHop,
        origin,
        entityKey: delivered.entryId ? `desk_event:${delivered.entryId}` : null,
      })
      return redactValue({
        ok: true,
        level: delivered.grantIssued ? 'L2' : 'L3',
        delivered: true,
        deduplicated: delivered.deduplicated === true,
        deskId: delivered.deskId,
        requestedDeskId: delivered.requestedDeskId,
        fallbackApplied: delivered.fallbackApplied === true,
        delivery: delivered.delivery,
        effectiveDelivery: delivered.effectiveDelivery,
        grantIssued: delivered.grantIssued === true,
        grantMode: delivered.grantMode,
        ...(delivered.downgradeReason ? { downgradeReason: delivered.downgradeReason } : {}),
        entryId: delivered.entryId ?? null,
        matchedRuleId: ruleResult.matchedRuleId,
        correlationId,
      })
    }

    if (op === 'create_task') {
      if (cleanStr(params.priority).toLowerCase() === 'urgent') {
        return escalate('creating an urgent priority task via external actor requires owner approval')
      }
      if (typeof taskBoard?.runOp !== 'function') {
        return { ok: false, error: 'task_board_unavailable', message: 'task-board bridge is not available', correlationId }
      }
      const projectRef = cleanStr(params.projectId) || cleanStr(params.project)
      const restricted = policy.allowedCreateProjects?.length > 0 && !policy.allowedCreateProjects.includes('*')
      const state = projectRef ? await taskBoard.getState?.() : null
      const projects = state?.projects ?? []
      const project = requestedProject(projects, params)
      if (projectRef && !project) {
        return { ok: false, error: 'project_mismatch', message: 'Cannot resolve a unique project.', correlationId }
      }
      if (restricted && !matchProjectWhitelist(projects, project, policy.allowedCreateProjects)) {
        return escalate(`project "${projectRef || '(default)'}" is outside allowedCreateProjects whitelist`)
      }
      const title = cleanStr(params.title || target)
      if (!title) {
        return { ok: false, error: 'invalid_params', message: 'create_task requires title', correlationId }
      }
      const statusId = cleanStr(params.stageId) || cleanStr(params.statusId)
      const reply = await writeTask({
        action: 'create_task',
        title,
        ...(cleanStr(params.description) ? { description: cleanStr(params.description) } : {}),
        ...(project ? { projectId: project.id } : {}),
        ...(cleanStr(params.priority) ? { priority: cleanStr(params.priority) } : {}),
        ...(statusId ? { statusId } : {}),
      }, 'L2')
      if (!reply.ok) return reply
      const createdTask = reply.result?.task
      const taskId = cleanStr(createdTask?.id) || null
      const ident = cleanStr(reply.result?.identifier || createdTask?.identifier || taskId) || title
      router.loopGuard.registerCorrelation({ correlationId, hop: effectiveHop, origin, taskId })
      router.ingestEnvelope(createEnvelope({
        type: 'grok.act.executed',
        source: origin,
        ownerDeskId: deskId,
        correlationId,
        hop: effectiveHop,
        attention: 'digest',
        entityRef: { kind: 'task', id: taskId, identifier: ident, projectId: cleanStr(createdTask?.projectId) || null },
        discriminator: `create_task:${taskId || ident}`,
        summary: `${origin} created task ${ident}`,
        payload: { origin, op, taskId, identifier: ident },
      }))
      return reply
    }

    if (op === 'dispatch_task') {
      const { taskId: linkedTaskId, project, projects } = dispatch
      const taskRef = dispatch.identifier || target || linkedTaskId
      if (params.force === true) {
        return escalate('dispatch_task with force=true bypasses prerequisite dependencies and requires L3 approval')
      }
      if (policy.allowGrokDispatchL2 !== true) {
        return escalate('3A policy active (allowGrokDispatchL2=false): dispatch_task requires owner approval')
      }
      if (!matchProjectWhitelist(projects, project, policy.allowedDispatchProjects)) {
        return escalate(`project "${project?.id || '(unspecified)'}" is not in policy.allowedDispatchProjects`)
      }
      if (typeof chiefOfStaff?.dispatchTask !== 'function') {
        return { ok: false, error: 'chief_of_staff_unavailable', message: 'chief-of-staff bridge is not available', correlationId }
      }
      try {
        const modelSelection = normalizeModelOverride(dispatch.params)
        const workerTier = normalizeWorkerTier(dispatch.params.workerTier ?? dispatch.params.worker_tier)
        const dispatchPayload = { ...dispatch.params }
        delete dispatchPayload.provider
        delete dispatchPayload.model
        delete dispatchPayload.reasoningEffort
        delete dispatchPayload.reasoning_effort
        delete dispatchPayload.thinkingEffort
        delete dispatchPayload.effort
        delete dispatchPayload.model_selection
        delete dispatchPayload.worker_tier
        if (modelSelection) dispatchPayload.modelSelection = modelSelection
        if (workerTier) dispatchPayload.workerTier = workerTier
        const res = await chiefOfStaff.dispatchTask({
          ...dispatchPayload,
          deskId: effectiveDeskId,
          force: false,
          ...(idempotencyKey ? { idempotencyKey } : {}),
        }, callerSessionId)
        const canonicalTaskId = linkedTaskId || cleanStr(res?.taskId) || null
        router.loopGuard.registerCorrelation({
          correlationId,
          hop: effectiveHop,
          origin,
          taskId: canonicalTaskId,
          sessionId: cleanStr(res?.sessionId) || null,
          entityKey: cleanStr(res?.taskId) && cleanStr(res?.taskId) !== canonicalTaskId ? `task:${cleanStr(res?.taskId)}` : null,
        })
        router.ingestEnvelope(createEnvelope({
          type: 'grok.act.executed',
          source: origin,
          ownerDeskId: cleanStr(res?.deskId) || effectiveDeskId,
          correlationId,
          hop: effectiveHop,
          attention: 'digest',
          entityRef: {
            kind: 'task',
            id: cleanStr(res?.taskId || linkedTaskId) || null,
            identifier: cleanStr(res?.identifier || taskRef) || null,
            sessionId: cleanStr(res?.sessionId) || null,
            isDispatched: true,
          },
          discriminator: `dispatch_task:${cleanStr(res?.sessionId || res?.taskId || taskRef)}`,
          summary: `${origin} dispatched ${cleanStr(res?.identifier || taskRef) || 'task'}`,
          payload: { origin, op, sessionId: res?.sessionId ?? null, taskId: res?.taskId ?? null },
        }))
        return redactValue({ ok: true, level: 'L2', result: res, correlationId })
      } catch (error) {
        if (['unmet_dependencies', 'duplicate_active_dispatch', 'changed', 'project_mismatch',
          'dispatch_precondition_failed', 'dispatch_outcome_unknown'].includes(error?.code)) {
          return redactValue({
            ok: false,
            error: error.code,
            code: error.code,
            message: error.message,
            ...(isRecord(error.extra) ? error.extra : {}),
            correlationId,
          })
        }
        throw error
      }
    }

    if (op === 'steer_worker') {
      if (typeof chiefOfStaff?.steerWorker !== 'function') {
        return { ok: false, error: 'chief_of_staff_unavailable', message: 'chief-of-staff bridge is not available', correlationId }
      }
      const rawBehavior = params.behavior
      let behavior = 'followup'
      if (rawBehavior !== undefined && rawBehavior !== null && rawBehavior !== '') {
        if (typeof rawBehavior !== 'string') {
          return { ok: false, error: 'invalid_params', message: 'steer_worker behavior must be one of: followup, steer, interrupt', correlationId }
        }
        const normBehavior = rawBehavior.trim().toLowerCase()
        if (normBehavior && normBehavior !== 'followup' && normBehavior !== 'steer' && normBehavior !== 'interrupt') {
          return {
            ok: false,
            error: 'invalid_params',
            message: `Unsupported steer_worker behavior "${rawBehavior.trim()}". Expected followup, steer, or interrupt`,
            correlationId,
          }
        }
        if (normBehavior) behavior = normBehavior
      }
      const message = cleanStr(params.message || params.text)
      const sessionId = cleanStr(params.sessionId)
      const taskId = cleanStr(params.taskId || (!sessionId ? target : ''))
      if (!sessionId && !taskId) {
        return { ok: false, error: 'invalid_params', message: 'steer_worker requires target/taskId/sessionId', correlationId }
      }
      if (behavior !== 'interrupt' && !message) {
        return { ok: false, error: 'invalid_params', message: 'steer_worker requires message unless behavior is "interrupt"', correlationId }
      }
      const isPureInterrupt = behavior === 'interrupt' && !message
      let res
      try {
        res = await chiefOfStaff.steerWorker({
          deskId,
          ...(sessionId ? { sessionId } : {}),
          ...(taskId ? { taskId } : {}),
          ...(message ? { message } : {}),
          behavior,
          verifyDispatched: true,
          allowClosed: isPureInterrupt,
        }, callerSessionId)
      } catch (error) {
        if (
          error?.code === 'worker_not_whitelisted'
          || error?.code === 'task_already_closed'
          || error?.code === 'session_archived'
          || error?.code === 'invalid_behavior'
          || error?.code === 'missing_message'
          || error?.code === 'missing_target'
        ) {
          return redactValue({
            ok: false,
            error: error.code,
            code: error.code,
            message: error.message,
            ...(isRecord(error.extra) ? error.extra : {}),
            correlationId,
          })
        }
        throw error
      }
      const resolvedSid = cleanStr(res?.sessionId) || sessionId || null
      const resolvedTaskId = cleanStr(res?.taskId) || taskId || null
      router.loopGuard.registerCorrelation({
        correlationId,
        hop: effectiveHop,
        origin,
        taskId: resolvedTaskId,
        sessionId: resolvedSid,
      })
      const verbSummary = behavior === 'interrupt'
        ? (message ? 'interrupted and redirected' : 'interrupted')
        : 'steered'
      router.ingestEnvelope(createEnvelope({
        type: 'grok.act.executed',
        source: origin,
        ownerDeskId: deskId,
        correlationId,
        hop: effectiveHop,
        attention: 'digest',
        entityRef: { kind: 'session', id: resolvedSid || resolvedTaskId || target, sessionId: resolvedSid, isDispatched: true },
        discriminator: `steer:${behavior}:${resolvedSid || resolvedTaskId || target}`,
        summary: `${origin} ${verbSummary} worker ${resolvedSid || resolvedTaskId || target}`,
        payload: {
          origin,
          op,
          behavior,
          sessionId: resolvedSid,
          taskId: resolvedTaskId,
          ...(behavior === 'interrupt'
            ? { cancelled: res?.cancelled === true, alreadyIdle: res?.alreadyIdle === true, prompted: res?.prompted === true }
            : { prompted: res?.prompted === true }),
        },
      }))
      return redactValue({ ok: true, level: 'L2', result: res, correlationId })
    }

    if (op === 'run_routine') {
      const routineId = cleanStr(target || params.routineId || params.id)
      if (!routineId) {
        return { ok: false, error: 'invalid_params', message: 'run_routine requires routineId', correlationId }
      }
      if (params.autoStart === true) return escalate('Starting a routine worker requires desk dispatch approval')
      if (typeof taskBoard?.runOp !== 'function') {
        return { ok: false, error: 'task_board_unavailable', message: 'task-board bridge is not available', correlationId }
      }
      const res = await taskBoard.runOp({
        action: 'run_routine',
        routineId,
      }, { author: 'agent', sessionId: callerSessionId ?? '' })
      router.loopGuard.registerCorrelation({ correlationId, hop: effectiveHop, origin, entityKey: `routine:${routineId}` })
      router.ingestEnvelope(createEnvelope({
        type: 'grok.act.executed',
        source: origin,
        ownerDeskId: deskId,
        correlationId,
        hop: effectiveHop,
        attention: 'digest',
        entityRef: { kind: 'routine', id: routineId, identifier: routineId },
        discriminator: `run_routine:${routineId}`,
        summary: `${origin} ran routine ${routineId}`,
        payload: { origin, op, routineId },
      }))
      return redactValue({ ok: true, level: 'L2', result: res?.result ?? res, correlationId })
    }

    return escalate(`unhandled operation "${op}"`)
  }

  const propose = async (args = {}, callerSessionId = null, exec) => {
    const title = cleanStr(args.title)
    const summary = cleanStr(args.summary)
    if (!title || !summary) {
      return { ok: false, status: 'failed', error: 'invalid_params', message: 'title and summary are required' }
    }
    const bridges = resolveBridges(ctx)
    const { chiefOfStaff } = bridges
    const deskId = cleanStr(args.deskId) || 'default'
    const linkedTaskId = cleanStr(args.linkedTaskId || args.taskId) || null
    const origin = cleanStr(args.origin) || 'grok-bot'
    const correlationId = cleanStr(args.correlationId) || createEventId('corr')
    const effectiveHop = router.loopGuard.resolveIncomingHop({ hop: args.hop, correlationId })
    const options = normalizeOptionsList(args.options, args.recommendedOption)
    const risks = Array.isArray(args.risks) ? args.risks.map(r => singleLine(r)).filter(Boolean) : []
    const bodyParts = [summary]
    if (risks.length > 0) {
      bodyParts.push('', '## Risks', ...risks.map(r => `- ${r}`))
    }
    const body = bodyParts.join('\n')

    let artifactId
    try {
      artifactId = await submitProposalArtifact(bridges, {
        deskId, title, summary, body, options, linkedTaskId,
      }, callerSessionId, exec)
    } catch (err) {
      if (err?.code !== 'artifacts_unavailable') {
        return { ok: false, status: 'failed', error: 'artifact_submission_failed', message: 'Could not submit proposal for review', correlationId }
      }
    }
    if (!artifactId) {
      return { ok: false, status: 'failed', error: 'artifacts_unavailable', message: 'Artifacts bridge is not available', correlationId }
    }

    let actionCardQueued = false
    if (Array.isArray(args.actions) && args.actions.length > 0 && typeof chiefOfStaff?.proposeActionCard === 'function') {
      try {
        const res = await chiefOfStaff.proposeActionCard({
          deskId,
          title,
          brief: summary,
          summary,
          origin,
          correlationId,
          actions: args.actions,
        }, callerSessionId)
        actionCardQueued = res?.ok === true && (res.deliveredToSession === true || Boolean(res.inboxEntryId))
      } catch {}
    }

    router.loopGuard.registerCorrelation({
      correlationId,
      hop: effectiveHop,
      origin,
      taskId: linkedTaskId,
      artifactId,
    })

    const env = createEnvelope({
      type: 'grok.act.approval_required',
      source: origin,
      ownerDeskId: deskId,
      correlationId,
      hop: effectiveHop,
      attention: 'wake_owner',
      entityRef: {
        kind: 'artifact',
        id: artifactId,
        identifier: artifactId,
        sessionId: callerSessionId,
        taskId: linkedTaskId,
      },
      discriminator: `propose:${artifactId}`,
      summary: `Proposal awaiting owner decision: ${title}`,
      payload: {
        origin,
        title,
        artifactId,
        actionCardQueued,
        risks,
      },
    })
    const outcome = router.ingestEnvelope(env)

    return redactValue({
      ok: true,
      artifactId,
      sessionId: callerSessionId,
      actionCardQueued,
      barkNotified: outcome?.barkNotified === true,
      status: 'pending_owner',
      correlationId,
    })
  }

  const DSH_FACADE_TOOL_NAMES = ['dsh_pulse', 'dsh_inspect', 'dsh_act', 'dsh_propose', 'dsh_notify']

  const registerTools = toolCtx => {
    const tools = toolCtx?.tools
    if (!tools || typeof tools.register !== 'function') return

    const subagentRestrictions = new Map()
    const restrictSubagent = agent => {
      if (!agent || agent.session?.header?.origin !== 'subagent') return
      if (subagentRestrictions.has(agent)) return
      if (typeof agent.ctx?.tools?.restrict !== 'function') return
      try {
        subagentRestrictions.set(agent, agent.ctx.tools.restrict({ deny: DSH_FACADE_TOOL_NAMES }))
      } catch {}
    }
    const releaseSubagent = agent => {
      const dispose = subagentRestrictions.get(agent)
      if (!dispose) return
      subagentRestrictions.delete(agent)
      try { dispose() } catch {}
    }

    toolCtx.effect(() => {
      const eventHost = typeof toolCtx?.on === 'function' ? toolCtx : ctx
      const offCreated = typeof eventHost?.on === 'function'
        ? eventHost.on('agent/created', ({ agent }) => restrictSubagent(agent))
        : null
      const offDisposed = typeof eventHost?.on === 'function'
        ? eventHost.on('agent/disposed', ({ agent }) => releaseSubagent(agent))
        : null
      for (const agent of ctx.get?.('agents')?.list?.() ?? []) {
        restrictSubagent(agent)
      }
      return () => {
        try { offCreated?.() } catch {}
        try { offDisposed?.() } catch {}
        for (const dispose of subagentRestrictions.values()) {
          try { dispose() } catch {}
        }
        subagentRestrictions.clear()
      }
    }, 'event-router: restrict dsh_* tools from subagents')

    toolCtx.effect(() => tools.register({
      name: 'dsh_pulse',
      host: 'independent',
      description: 'Get a compact, redacted pulse overview of DSH router mode, Chief of Staff desks, active alerts, running workers, unblocked tasks, and recent digest events.',
      parameters: {
        type: 'object',
        properties: {
          deskId: { type: 'string', description: 'Optional desk ID filter (defaults to all desks).' },
          windowMinutes: { type: 'number', minimum: 1, maximum: 1440, description: 'Digest lookback window in minutes (default 60).' },
          includeDigest: { type: 'boolean', description: 'Include recent digest events (default true).' },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args) {
        return pulse(args ?? {})
      },
    }), 'event-router: dsh_pulse tool')

    toolCtx.effect(() => tools.register({
      name: 'dsh_inspect',
      host: 'independent',
      description: 'Inspect one redacted DSH entity (task, session, artifact, paseo run, or herdr terminal) with its status, dependencies, recent events, and diagnostics.',
      parameters: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['task', 'session', 'artifact', 'run', 'terminal'], description: 'Entity kind to inspect.' },
          ref: { type: 'string', description: 'Entity ID, task identifier (e.g. DP-108), session ID, bare artifact ID, run ID, or terminal address.' },
          eventLimit: { type: 'number', minimum: 0, maximum: 50, description: 'Maximum number of recent router events to return (default 15; pass 0 to omit recent events).' },
        },
        required: ['kind', 'ref'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        return inspect(args ?? {}, exec)
      },
    }), 'event-router: dsh_inspect tool')

    toolCtx.effect(() => tools.register({
      name: 'dsh_act',
      host: 'independent',
      description: 'Execute a controlled DSH action (create_task, append_note, dispatch_task, steer_worker, run_routine, ack_alert, set_router_mode, snooze_rule, enqueue_desk_event, emit_notice) with code-level L1/L2/L3 guardrails that convert restricted operations into owner approval proposals.',
      parameters: {
        type: 'object',
        properties: {
          op: {
            type: 'string',
            description: 'Action name: create_task, append_note, dispatch_task, steer_worker, run_routine, ack_alert, set_router_mode, snooze_rule, enqueue_desk_event, or emit_notice. Any restricted or irreversible operation is intercepted at L3.',
          },
          target: { type: 'string', description: 'Optional target task ID/identifier, session ID, rule ID, alert ID, or mode.' },
          params: { type: 'object', description: 'dispatch_task accepts watch (notify or inbox; defaults to the desk setting). run_routine creates a task only; autoStart: true proposes a desk worker with optional watch for approval. steer_worker takes sessionId/taskId, optional behavior followup|steer|interrupt, and message; omit message with interrupt for pure abort.' },
          idempotencyKey: { type: 'string', description: 'Optional retry key. create_task and append_note replay a successful result for the same caller, desk, operation and arguments; changed arguments conflict. Also forwarded for dispatch and desk event deduplication.' },
          correlationId: { type: 'string', description: 'Optional correlation ID to chain causation and prevent echo loops.' },
          hop: { type: 'integer', minimum: 0, maximum: 10, description: 'Current cross-system hop count.' },
        },
        required: ['op'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return act(args ?? {}, sid, exec)
      },
    }), 'event-router: dsh_act tool')

    toolCtx.effect(() => tools.register({
      name: 'dsh_propose',
      host: 'independent',
      description: 'Submit an artifact for owner review with an optional Action Card and request a Bark alert. Submission does not grant approval.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Concise proposal title.' },
          summary: { type: 'string', description: 'Executive summary of the decision needed.' },
          options: {
            type: 'array',
            items: {
              oneOf: [
                { type: 'string' },
                {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    recommended: { type: 'boolean' },
                  },
                  required: ['title'],
                },
              ],
            },
            description: 'Candidate decision options.',
          },
          recommendedOption: { type: 'string', description: 'Recommended option title.' },
          risks: { type: 'array', items: { type: 'string' }, description: 'Key risks or trade-offs.' },
          linkedTaskId: { type: 'string', description: 'Optional linked task ID or identifier.' },
          actions: { type: 'array', items: { type: 'object' }, description: 'Optional cos_action items to attach as an Action Card.' },
          deskId: { type: 'string', description: 'Target Chief of Staff desk ID (default "default").' },
          correlationId: { type: 'string', description: 'Optional correlation ID for proposal tracking.' },
          hop: { type: 'integer', minimum: 0, maximum: 10, description: 'Current cross-system hop count.' },
        },
        required: ['title', 'summary'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return propose(args ?? {}, sid, exec)
      },
    }), 'event-router: dsh_propose tool')

    toolCtx.effect(() => tools.register({
      name: 'dsh_notify',
      host: 'independent',
      description: 'Send a redacted owner-facing conclusion or patrol alert to the DSH notice dock (warning defaults to DSH-only without Bark; critical wakes both DSH and Bark).',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Concise alert or patrol conclusion title.' },
          summary: { type: 'string', description: 'Short redacted summary of what needs the owner attention.' },
          severity: { type: 'string', enum: ['critical', 'warning', 'info'], description: 'critical (P0, DSH + Bark), warning (P1, defaults to DSH-only), or info (digest only).' },
          delivery: { type: 'string', enum: ['dsh_only', 'dsh_then_bark', 'both'], description: 'Optional delivery override.' },
          dedupeKey: { type: 'string', description: 'Optional stable key to aggregate repeated findings in place.' },
          source: { type: 'string', description: 'Optional source label (e.g. patrol, security-audit).' },
          sessionId: { type: 'string', description: 'Optional source session ID for one-click jump.' },
          taskId: { type: 'string', description: 'Optional task ID or identifier.' },
          artifactId: { type: 'string', pattern: '^[\\w-]{1,160}$', description: 'Optional bare artifact ID.' },
          forceShow: { type: 'boolean', description: 'Show in notice dock even if the owner is focused in the same session.' },
        },
        required: ['title', 'summary'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        const p = isRecord(args) ? args : {}
        return act({ op: 'emit_notice', origin: cleanStr(p.source) || 'agent', params: p }, sid)
      },
    }), 'event-router: dsh_notify tool')
  }

  return {
    pulse,
    inspect,
    act,
    propose,
    registerTools,
    submittingProposal: () => proposal.getStore() === true,
    getLocalProposals: () => [...localProposals.values()],
  }
}
