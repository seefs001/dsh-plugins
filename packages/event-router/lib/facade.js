import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { assertRealpathWithin, getDshHomeDir, safePathSegment } from './dsh-fs.js'
import {
  cleanStr,
  clipText,
  createEnvelope,
  createEventId,
  isRecord,
  redactValue,
  singleLine,
} from './envelope.js'
import { MAX_HOP, MODE_RANK, isValidRouterMode } from './loop-guard.js'
import { DESK_ID_RE } from './rules.js'

export const CHIEF_OF_STAFF_BRIDGE_KEY = Symbol.for('dsh-plugins.chief-of-staff.v1')
export const TASK_BOARD_BRIDGE_KEY = Symbol.for('dsh-plugins.task-board.v1')
export const MEMORIAL_BRIDGE_KEY = Symbol.for('dsh-plugins.memorial.v1')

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
])

const DEFAULT_EVENT_LIMIT = 15
const MAX_EVENT_LIMIT = 50
const MAX_PROPOSALS = 100

export function resolveBridges(ctx) {
  const chiefOfStaff = ctx?.get?.('chiefOfStaff') ?? globalThis[CHIEF_OF_STAFF_BRIDGE_KEY] ?? null
  const taskBoard = ctx?.get?.('taskBoard') ?? globalThis[TASK_BOARD_BRIDGE_KEY] ?? null
  const memorial = ctx?.get?.('memorial') ?? globalThis[MEMORIAL_BRIDGE_KEY] ?? null
  return { chiefOfStaff, taskBoard, memorial }
}

function matchProjectWhitelist(projectRef, taskProject, allowedList) {
  if (!Array.isArray(allowedList) || allowedList.length === 0) return false
  if (allowedList.includes('*')) return true
  const candidates = [
    cleanStr(projectRef),
    cleanStr(taskProject?.id),
    cleanStr(taskProject?.key),
    cleanStr(taskProject?.name),
  ].filter(Boolean).map(v => v.toLowerCase())
  if (candidates.length === 0) return false
  const allowed = new Set(allowedList.map(v => cleanStr(v).toLowerCase()).filter(Boolean))
  return candidates.some(c => allowed.has(c))
}

function findTaskInState(state, ref) {
  const needle = cleanStr(ref)
  if (!needle || !isRecord(state)) return null
  const tasks = Array.isArray(state.tasks) ? state.tasks : []
  const projectsById = new Map((state.projects ?? []).map(p => [p.id, p]))
  const lower = needle.toLowerCase()
  for (const task of tasks) {
    if (!task) continue
    if (task.id === needle) return { task, project: projectsById.get(task.projectId) ?? null }
    const proj = projectsById.get(task.projectId)
    const ident = proj?.key && typeof task.number === 'number' ? `${proj.key}-${task.number}` : ''
    if (ident && ident.toLowerCase() === lower) return { task, project: proj ?? null }
  }
  return null
}

function resolveStageOfTask(state, task) {
  if (!task || !isRecord(state) || !Array.isArray(state.stages)) return null
  return state.stages.find(s => s?.id === task.stageId) ?? null
}

function taskIdentifierOf(task, project) {
  if (!task) return null
  if (project?.key && typeof task.number === 'number') return `${project.key}-${task.number}`
  return cleanStr(task.identifier || task.id) || null
}

function normalizeOptionsList(options, recommendedOption) {
  const rec = cleanStr(recommendedOption)
  if (!Array.isArray(options) || options.length === 0) {
    return [
      { title: 'Approve and proceed', description: 'Approve this proposal and run the requested action.', recommended: true },
      { title: 'Reject', description: 'Decline this request and take no action.', recommended: false },
    ]
  }
  return options.slice(0, 8).map((item, idx) => {
    if (typeof item === 'string') {
      const title = singleLine(item)
      return {
        title: title || `Option ${idx + 1}`,
        description: '',
        recommended: rec ? title === rec : idx === 0,
      }
    }
    const title = singleLine(item?.title || `Option ${idx + 1}`)
    return {
      title,
      description: singleLine(item?.description || ''),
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
  const localProposals = new Map()

  const recordLocalProposal = entry => {
    localProposals.set(entry.id, entry)
    while (localProposals.size > MAX_PROPOSALS) {
      const oldest = localProposals.keys().next().value
      if (oldest === undefined) break
      localProposals.delete(oldest)
    }
  }

  const buildProposedActionItem = (op, target, params, taskId) => {
    if (op === 'dispatch_task') {
      return {
        id: 'act_dispatch',
        op: 'dispatch',
        label: `Dispatch ${cleanStr(target || params.taskId || params.title) || 'task'}`,
        ...(taskId ? { taskId } : {}),
        ...(cleanStr(params.title) ? { title: cleanStr(params.title) } : {}),
        ...(cleanStr(params.description) ? { description: cleanStr(params.description) } : {}),
        ...(cleanStr(params.project || params.projectId) ? { project: cleanStr(params.project || params.projectId) } : {}),
        ...(cleanStr(params.brief || params.prompt) ? { brief: cleanStr(params.brief || params.prompt) } : {}),
        ...(params.useWorktree === true ? { useWorktree: true } : {}),
        ...(params.force === true ? { force: true } : {}),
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
  }) => {
    const { chiefOfStaff, memorial } = resolveBridges(ctx)
    const title = `[L3 Approval] ${op}${target ? ` · ${target}` : ''}`
    const summary = `Blocked "${op}" at L3 guardrail (${reason}). Owner approval is required before execution.`
    const body = [
      summary,
      '',
      `- Origin: ${origin}`,
      `- Operation: \`${op}\``,
      ...(target ? [`- Target: \`${target}\``] : []),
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
    let memorialId = null

    const mappedAction = buildProposedActionItem(op, target, params, linkedTaskId)
    if (mappedAction && typeof chiefOfStaff?.proposeActionCard === 'function') {
      try {
        const res = await chiefOfStaff.proposeActionCard({
          deskId,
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

    const needMemorial = !actionCardQueued || !mappedAction
    if (needMemorial) {
      const memOpts = {
        deskId,
        title,
        summary,
        body,
        options: normalizeOptionsList(null),
        taskId: linkedTaskId || null,
        linkedTaskId: linkedTaskId || null,
        decisionPrompt: `Approve "${op}" requested by ${origin}?`,
        author: 'agent',
      }
      if (typeof chiefOfStaff?.createMemorial === 'function') {
        try {
          const res = await chiefOfStaff.createMemorial(memOpts, callerSessionId)
          memorialId = cleanStr(res?.memId) || null
        } catch {}
      }
      if (!memorialId && typeof memorial?.createMemorial === 'function') {
        try {
          const res = await memorial.createMemorial(memOpts, { author: 'agent', taskId: linkedTaskId || null })
          memorialId = cleanStr(res?.memId || res?.id) || null
        } catch {}
      }
    }

    let proposalRef
    if (memorialId) {
      proposalRef = { kind: 'memorial', id: memorialId }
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
      memorialId: memorialId || null,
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
        kind: proposalRef.kind === 'memorial' ? 'memorial' : 'proposal',
        id: proposalRef.id,
        identifier: target || op,
        taskId: linkedTaskId || null,
      },
      discriminator: `${op}:${proposalRef.id}`,
      summary,
      payload: {
        origin,
        op,
        target: target || null,
        reason,
        proposalRef,
        actionCardQueued,
        memorialId,
      },
    })
    router.ingestEnvelope(env)

    return {
      ok: false,
      status: 'approval_required',
      level: 'L3',
      proposalRef,
      actionCardQueued,
      memorialId,
      reason,
      correlationId,
    }
  }

  const pulse = async (args = {}) => {
    const { chiefOfStaff, taskBoard, memorial } = resolveBridges(ctx)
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
    let pendingMemorials = 0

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
            const pm = Array.isArray(buckets.pendingMemorials) ? buckets.pendingMemorials.length : 0
            needsAttention += na
            running += rn
            unblockedTodo += ut
            pendingMemorials += pm
            desks.push({
              id: desk.id,
              name: cleanStr(desk.name || desk.id),
              paused: desk.paused === true,
              isDefault: desk.isDefault === true,
              boardConnected: ov?.boardConnected === true,
              inboxCount: Array.isArray(ov?.inbox) ? ov.inbox.length : 0,
              counts: { needsAttention: na, running: rn, unblockedTodo: ut, pendingMemorials: pm },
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

    if (pendingMemorials === 0 && typeof memorial?.getState === 'function') {
      try {
        const mState = await memorial.getState()
        const items = Array.isArray(mState?.memorials) ? mState.memorials : []
        pendingMemorials = items.filter(m => m && !m.frozen && m.reviewStatus !== 'done').length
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
        pendingMemorials,
      },
      topAlerts: alerts.slice(0, 10),
      recentDigest: digest,
      bridges: {
        chiefOfStaff: Boolean(chiefOfStaff),
        taskBoard: Boolean(taskBoard),
        memorial: Boolean(memorial),
      },
      updatedAt: new Date().toISOString(),
    })
  }

  const inspect = async (args = {}) => {
    const kind = cleanStr(args.kind).toLowerCase()
    const ref = cleanStr(args.ref)
    const rawLimit = args.eventLimit
    const eventLimit = typeof rawLimit === 'number' && Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(MAX_EVENT_LIMIT, Math.trunc(rawLimit))
      : DEFAULT_EVENT_LIMIT
    if (!ref) {
      return { ok: false, error: 'missing_ref', message: 'ref is required', redacted: true }
    }
    const { taskBoard, memorial } = resolveBridges(ctx)
    const recentEvents = router.getRecentEvents({ ref, limit: eventLimit })

    if (kind === 'task') {
      if (typeof taskBoard?.getState !== 'function') {
        return { ok: false, error: 'task_board_unavailable', message: 'task-board bridge is not available', recentEvents, redacted: true }
      }
      const state = await taskBoard.getState()
      const hit = findTaskInState(state, ref)
      if (!hit) {
        return { ok: false, error: 'not_found', message: `Task "${ref}" not found`, recentEvents, redacted: true }
      }
      const { task, project } = hit
      const stage = resolveStageOfTask(state, task)
      const snap = typeof taskBoard.getRuntimeSnapshot === 'function' ? await taskBoard.getRuntimeSnapshot() : null
      const linkedSessions = Array.isArray(task.sessions) ? task.sessions : (task.sessionId ? [task.sessionId] : [])
      const runtimeBySession = {}
      for (const sid of linkedSessions) {
        if (snap?.sessions?.[sid]) runtimeBySession[sid] = snap.sessions[sid]
      }
      const deps = Array.isArray(task.dependsOn)
        ? task.dependsOn.map(depId => {
            const depHit = findTaskInState(state, depId)
            const depStage = depHit ? resolveStageOfTask(state, depHit.task) : null
            return {
              id: depId,
              identifier: depHit ? taskIdentifierOf(depHit.task, depHit.project) : depId,
              title: depHit?.task?.title ?? null,
              stageCategory: depStage?.category ?? null,
            }
          })
        : []
      const openDecisions = []
      if (typeof memorial?.getState === 'function') {
        try {
          const mState = await memorial.getState()
          for (const m of mState?.memorials ?? []) {
            if (m && !m.frozen && (m.taskId === task.id || m.linkedTaskId === task.id)) {
              openDecisions.push({ id: m.id, title: m.title, reviewStatus: m.reviewStatus })
            }
          }
        } catch {}
      }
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
          stageId: task.stageId,
          stageName: stage?.name ?? null,
          description: clipText(task.description || '', 800),
          notesCount: Array.isArray(task.notes) ? task.notes.length : 0,
          recentNotes: Array.isArray(task.notes) ? task.notes.slice(-3) : [],
          sessions: linkedSessions,
        },
        status: stage?.name || 'unknown',
        stageCategory: stage?.category ?? null,
        deps,
        recentEvents,
        diagnostics: { runtimeBySession },
        openDecisions,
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

    if (kind === 'memorial') {
      if (typeof memorial?.getState !== 'function') {
        const local = localProposals.get(ref)
        if (local) {
          return redactValue({
            ok: true,
            kind: 'memorial',
            entity: local,
            status: local.status,
            stageCategory: null,
            deps: [],
            recentEvents,
            diagnostics: { source: 'router_proposal' },
            openDecisions: local.status === 'pending_owner' ? [local] : [],
            redacted: true,
          })
        }
        return { ok: false, error: 'memorial_unavailable', message: 'memorial bridge is not available', recentEvents, redacted: true }
      }
      const mState = await memorial.getState()
      const hit = (mState?.memorials ?? []).find(m => m?.id === ref)
      if (!hit) {
        return { ok: false, error: 'not_found', message: `Memorial "${ref}" not found`, recentEvents, redacted: true }
      }
      const openDecisions = !hit.frozen
        ? (hit.sections ?? []).filter(s => s?.type === 'decision').map(s => ({
            sectionId: s.id,
            title: s.title,
            prompt: s.prompt,
            options: (s.options ?? []).map(o => ({ id: o.id, title: o.title, recommended: Boolean(o.recommended) })),
          }))
        : []
      return redactValue({
        ok: true,
        kind: 'memorial',
        entity: {
          id: hit.id,
          title: hit.title,
          kind: hit.kind ?? 'doc',
          reviewStatus: hit.reviewStatus,
          frozen: hit.frozen === true,
          taskId: hit.taskId ?? null,
          sessionId: hit.sessionId ?? null,
          conclusion: hit.conclusion ?? hit.summary?.conclusion ?? '',
          pickedOptions: hit.pickedOptions ?? {},
        },
        status: hit.frozen ? 'decided' : (hit.reviewStatus || 'unread'),
        stageCategory: null,
        deps: [],
        recentEvents,
        diagnostics: { rev: hit.rev ?? 1, version: hit.currentVersion ?? 1 },
        openDecisions,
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
      message: `Unsupported inspect kind "${kind}". Expected task, session, memorial, run, or terminal.`,
      redacted: true,
    }
  }

  const act = async (args = {}, callerSessionId = null) => {
    const op = cleanStr(args.op)
    const target = cleanStr(args.target)
    const params = isRecord(args.params) ? args.params : {}
    const idempotencyKey = cleanStr(args.idempotencyKey)
    const origin = cleanStr(args.origin) || 'grok-bot'
    const correlationId = cleanStr(args.correlationId) || createEventId('corr')
    const deskId = cleanStr(params.deskId || args.deskId) || 'default'
    const effectiveHop = router.loopGuard.resolveIncomingHop({
      hop: args.hop,
      correlationId,
    })
    const mode = router.loopGuard.getModeState().mode
    const policy = router.store.getRules().policy

    if (!op) {
      return { ok: false, error: 'missing_op', message: 'op is required', correlationId }
    }

    const { chiefOfStaff, taskBoard } = resolveBridges(ctx)

    const escalate = async (reason, linkedTaskId = null) => createApprovalProposal({
      op,
      target,
      params,
      reason,
      deskId,
      linkedTaskId,
      origin,
      correlationId,
      hop: effectiveHop,
      callerSessionId,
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
      const res = await taskBoard.runOp({
        action: 'add_note',
        taskId: taskRef,
        body: prefixedBody,
        author: 'agent',
      }, { author: 'agent', sessionId: callerSessionId ?? '' })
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
      return redactValue({ ok: true, level: 'L1', result: res?.result ?? res, correlationId })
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
      const rawDesk = cleanStr(params.deskId || args.deskId || target)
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
      const projectRef = cleanStr(params.projectId || params.project)
      if (Array.isArray(policy.allowedCreateProjects) && policy.allowedCreateProjects.length > 0) {
        const tbState = typeof taskBoard.getState === 'function' ? await taskBoard.getState() : null
        const matchedProj = (tbState?.projects ?? []).find(p => p?.id === projectRef || p?.key === projectRef || p?.name === projectRef) ?? null
        if (!matchProjectWhitelist(projectRef, matchedProj, policy.allowedCreateProjects)) {
          return escalate(`project "${projectRef || '(default)'}" is outside allowedCreateProjects whitelist`)
        }
      }
      const title = cleanStr(params.title || target)
      if (!title) {
        return { ok: false, error: 'invalid_params', message: 'create_task requires title', correlationId }
      }
      const res = await taskBoard.runOp({
        action: 'create_task',
        title,
        ...(cleanStr(params.description) ? { description: cleanStr(params.description) } : {}),
        ...(projectRef ? { projectId: projectRef, project: projectRef } : {}),
        ...(cleanStr(params.priority) ? { priority: cleanStr(params.priority) } : {}),
        ...(cleanStr(params.stageId) ? { stageId: cleanStr(params.stageId) } : {}),
      }, { author: 'agent', sessionId: callerSessionId ?? '' })
      const createdTask = res?.result?.task ?? res?.task ?? null
      const taskId = cleanStr(createdTask?.id) || null
      const ident = cleanStr(res?.result?.identifier || createdTask?.identifier || taskId) || title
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
      return redactValue({ ok: true, level: 'L2', result: res?.result ?? res, correlationId })
    }

    if (op === 'dispatch_task') {
      const taskRef = cleanStr(target || params.taskId || params.task)
      let resolvedTask = null
      let resolvedProject = null
      if (taskRef && typeof taskBoard?.getState === 'function') {
        try {
          const hit = findTaskInState(await taskBoard.getState(), taskRef)
          resolvedTask = hit?.task ?? null
          resolvedProject = hit?.project ?? null
        } catch {}
      }
      const linkedTaskId = cleanStr(resolvedTask?.id || taskRef) || null
      if (params.force === true) {
        return escalate('dispatch_task with force=true bypasses prerequisite dependencies and requires L3 approval', linkedTaskId)
      }
      if (policy.allowGrokDispatchL2 !== true) {
        return escalate('3A policy active (allowGrokDispatchL2=false): dispatch_task requires owner approval', linkedTaskId)
      }
      const projectRef = cleanStr(params.projectId || params.project || resolvedProject?.id || resolvedProject?.key)
      if (!matchProjectWhitelist(projectRef, resolvedProject, policy.allowedDispatchProjects)) {
        return escalate(`project "${projectRef || '(unspecified)'}" is not in policy.allowedDispatchProjects`, linkedTaskId)
      }
      if (typeof chiefOfStaff?.dispatchTask !== 'function') {
        return { ok: false, error: 'chief_of_staff_unavailable', message: 'chief-of-staff bridge is not available', correlationId }
      }
      try {
        const res = await chiefOfStaff.dispatchTask({
          ...params,
          ...(taskRef ? { taskId: taskRef } : {}),
          deskId,
          force: false,
          ...(idempotencyKey ? { idempotencyKey } : {}),
        }, callerSessionId)
        const canonicalTaskId = cleanStr(resolvedTask?.id || res?.taskId || linkedTaskId) || null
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
          ownerDeskId: cleanStr(res?.deskId) || deskId,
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
        if (error?.code === 'unmet_dependencies' || error?.code === 'duplicate_active_dispatch') {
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

  const propose = async (args = {}, callerSessionId = null) => {
    const title = cleanStr(args.title)
    const summary = cleanStr(args.summary)
    if (!title || !summary) {
      return { ok: false, error: 'invalid_params', message: 'title and summary are required' }
    }
    const { chiefOfStaff, memorial } = resolveBridges(ctx)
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

    let memorialId = null
    if (typeof chiefOfStaff?.createMemorial === 'function') {
      try {
        const res = await chiefOfStaff.createMemorial({
          deskId,
          title,
          summary,
          body,
          options,
          taskId: linkedTaskId,
          linkedTaskId,
          author: 'agent',
        }, callerSessionId)
        memorialId = cleanStr(res?.memId) || null
      } catch {}
    }
    if (!memorialId && typeof memorial?.createMemorial === 'function') {
      try {
        const res = await memorial.createMemorial({
          title,
          summary,
          body,
          options,
          taskId: linkedTaskId,
          linkedTaskId,
          author: 'agent',
        }, { author: 'agent', taskId: linkedTaskId })
        memorialId = cleanStr(res?.memId || res?.id) || null
      } catch {}
    }
    if (!memorialId) {
      memorialId = createEventId('prop')
      recordLocalProposal({
        id: memorialId,
        title,
        summary,
        options,
        risks,
        linkedTaskId,
        origin,
        correlationId,
        status: 'pending_owner',
        createdAt: new Date().toISOString(),
      })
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
      memorialId,
    })

    const env = createEnvelope({
      type: 'grok.act.approval_required',
      source: origin,
      ownerDeskId: deskId,
      correlationId,
      hop: effectiveHop,
      attention: 'wake_owner',
      entityRef: {
        kind: 'memorial',
        id: memorialId,
        identifier: memorialId,
        taskId: linkedTaskId,
      },
      discriminator: `propose:${memorialId}`,
      summary: `Proposal awaiting owner decision: ${title}`,
      payload: {
        origin,
        title,
        memorialId,
        actionCardQueued,
        risks,
      },
    })
    const outcome = router.ingestEnvelope(env)

    return redactValue({
      ok: true,
      memorialId,
      actionCardQueued,
      barkNotified: outcome?.barkNotified === true,
      status: 'pending_owner',
      correlationId,
    })
  }

  const registerTools = toolCtx => {
    const tools = toolCtx?.tools
    if (!tools || typeof tools.register !== 'function') return

    toolCtx.effect(() => tools.register({
      name: 'dsh_pulse',
      description: 'Get a compact, redacted pulse overview of DSH router mode, Chief of Staff desks, active alerts, running workers, unblocked tasks, pending memorials, and recent digest events.',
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
      description: 'Inspect one redacted DSH entity (task, session, memorial, paseo run, or herdr terminal) with its status, dependencies, recent events, diagnostics, and open decisions.',
      parameters: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['task', 'session', 'memorial', 'run', 'terminal'], description: 'Entity kind to inspect.' },
          ref: { type: 'string', description: 'Entity ID, task identifier (e.g. DP-108), session ID, memorial ID, run ID, or terminal address.' },
          eventLimit: { type: 'number', minimum: 1, maximum: 50, description: 'Maximum number of recent router events to return (default 15).' },
        },
        required: ['kind', 'ref'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args) {
        return inspect(args ?? {})
      },
    }), 'event-router: dsh_inspect tool')

    toolCtx.effect(() => tools.register({
      name: 'dsh_act',
      description: 'Execute a controlled DSH action (create_task, append_note, dispatch_task, steer_worker, run_routine, ack_alert, set_router_mode, snooze_rule, enqueue_desk_event) with code-level L1/L2/L3 guardrails that convert restricted operations into owner approval proposals.',
      parameters: {
        type: 'object',
        properties: {
          op: {
            type: 'string',
            description: 'Action name: create_task, append_note, dispatch_task, steer_worker, run_routine, ack_alert, set_router_mode, snooze_rule, or enqueue_desk_event. Any restricted or irreversible operation is intercepted at L3.',
          },
          target: { type: 'string', description: 'Optional target task ID/identifier, session ID, rule ID, alert ID, or mode.' },
          params: { type: 'object', description: 'Operation-specific parameters (for steer_worker: sessionId/taskId, optional behavior followup|steer|interrupt, and message — omit message with interrupt for pure abort).' },
          idempotencyKey: { type: 'string', description: 'Optional idempotency key for write/dispatch operations.' },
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
        return act(args ?? {}, sid)
      },
    }), 'event-router: dsh_act tool')

    toolCtx.effect(() => tools.register({
      name: 'dsh_propose',
      description: 'Create an owner decision proposal (Memorial and optional Action Card) and wake the owner via Bark, pushing the decision back via webhook when resolved.',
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
          correlationId: { type: 'string', description: 'Optional correlation ID for decision callback tracking.' },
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
        return propose(args ?? {}, sid)
      },
    }), 'event-router: dsh_propose tool')
  }

  return {
    pulse,
    inspect,
    act,
    propose,
    registerTools,
    getLocalProposals: () => [...localProposals.values()],
  }
}
