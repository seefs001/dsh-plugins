import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  AUTO_RELAY_DENIED_TOOLS,
  AUTO_WAKE_DEBOUNCE_MS,
  AUTO_WAKE_MAX_CONSECUTIVE,
  AUTO_WAKE_POLICIES,
  BOT_QUIET_MARKER,
  DEFAULT_DESK_ID,
  DESK_COLORS,
  DESK_ID_RE,
  DESK_SCOPES,
  MAX_DESKS,
  MAX_DISPATCH_DEPTH_CAP,
  TURN_MODE_TTL_MS,
  buildCoSSystemPrompt,
  buildShiftHandoffPrompt,
  buildTurnContextDelta,
  cleanSingleLine,
  collectOverviewBucketsForDesk,
  findDeskByActiveSession,
  findDeskById,
  isQuietBotResult,
  normalizeDesk,
  projectClaimOwners,
  resolveDeskForEvent,
  resolveDeskForProject,
  shouldQueueRetro,
  shortHash,
  slugifyDeskId,
  staggeredNightlyCron,
} from './state.js'
import { createCosStore } from './store.js'

export const name = 'chief-of-staff'
export const inject = ['webServer', 'connection', 'sessionController', 'workingDirectory', 'systemPrompt']

export const STATE_PATH = '/chief-of-staff/state'
export const DESKS_PATH = '/chief-of-staff/desks'
export const ACTIVATE_PATH = '/chief-of-staff/activate'
export const SHIFT_PATH = '/chief-of-staff/shift'
export const DISPATCH_PATH = '/chief-of-staff/dispatch'
export const STEER_PATH = '/chief-of-staff/steer'
export const CONSUME_INBOX_PATH = '/chief-of-staff/consume-inbox'
export const WIKI_PATH = '/chief-of-staff/wiki'
export const RETRO_PATH = '/chief-of-staff/retro'
export const SCHEDULE_PATH = '/chief-of-staff/schedule'
export const SETTINGS_PATH = '/chief-of-staff/settings'
export const MEMORIAL_PATH = '/chief-of-staff/memorial'
export const TASK_ACTION_PATH = '/chief-of-staff/task-action'

const SOURCE_KIND = 'chief-of-staff'
const AUTO_RELAY_SOURCE_KIND = 'chief-of-staff-auto-relay'
const REPLY_ONLY_SOURCE_KIND = 'chief-of-staff-reply-only'
const TASK_BOARD_BRIDGE_KEY = Symbol.for('dsh-plugins.task-board.v1')
const ROLES_BRIDGE_KEY = Symbol.for('dsh-plugins.roles.v1')
const COS_TOOLS = new Set(['cos_overview', 'cos_dispatch', 'cos_steer', 'cos_shift', 'cos_wiki', 'cos_memorial'])
const MAX_BODY_BYTES = 128 * 1024
const PROMPT_TIMEOUT_MS = 30_000
const DEDUPE_LIMIT = 400

class CosHttpError extends Error {
  constructor(message, status = 400, code = 'bad_request', extra = null) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value
  for (const v of Object.values(value)) deepFreeze(v)
  return Object.freeze(value)
}

function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  })
  res.end(JSON.stringify(payload))
}

function matchesEtag(headerVal, etag) {
  if (typeof headerVal !== 'string' || !headerVal.trim()) return false
  return headerVal.split(',').some(tag => {
    const clean = tag.trim().replace(/^W\//, '')
    return clean === '*' || clean === etag
  })
}

function sendError(res, err, fallbackStatus = 400) {
  const status = err instanceof CosHttpError ? err.status : fallbackStatus
  const code = err instanceof CosHttpError ? err.code : 'error'
  const extra = err instanceof CosHttpError && err.extra ? err.extra : {}
  sendJson(res, status, { ok: false, code, message: err?.message ?? String(err), ...extra })
}

function requireOwner(res, peer) {
  if (peer?.principal?.kind === 'owner') return true
  sendJson(res, peer === undefined ? 401 : 403, { ok: false, code: 'forbidden', message: 'Owner access required' })
  return false
}

async function readJsonBody(req, res) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > MAX_BODY_BYTES) {
      sendJson(res, 413, { ok: false, code: 'body_too_large', message: 'Request body exceeds limit' })
      return null
    }
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      sendJson(res, 400, { ok: false, code: 'invalid_json', message: 'JSON object required' })
      return null
    }
    return parsed
  } catch {
    sendJson(res, 400, { ok: false, code: 'invalid_json', message: 'Malformed JSON body' })
    return null
  }
}

function extractLastAssistantText(event) {
  const blocks = event?.data?.message?.content ?? event?.data?.content ?? event?.data?.output ?? null
  if (typeof blocks === 'string') return blocks
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter(b => b && typeof b === 'object' && b.type === 'text' && typeof b.text === 'string')
    .map(b => b.text)
    .join('\n')
}

function makeProjectKey(rawName, existingKeys) {
  const ascii = String(rawName ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 4)
  const base = ascii.length >= 2 ? ascii : 'DSK'
  if (!existingKeys.has(base)) return base
  for (let i = 2; i <= 99; i += 1) {
    const candidate = `${base.slice(0, 4)}${i}`
    if (!existingKeys.has(candidate)) return candidate
  }
  return `D${shortHash(String(Date.now())).toUpperCase()}`
}

export function apply(ctx) {
  const store = createCosStore()
  let closed = false
  let registry = {
    version: 3,
    defaultDeskId: DEFAULT_DESK_ID,
    desks: [normalizeDesk({ id: DEFAULT_DESK_ID, name: '全局总控', scope: 'all' }, DEFAULT_DESK_ID)],
    updatedAt: Date.now(),
  }
  let sharedRulesCache = ''

  const workKeyBySession = new Map()
  const idleKeyBySession = new Map()
  const pendingReceipts = new Map()
  const activeTurnMode = new Map()
  const pendingTurnModesByRpcId = new Map()
  const seenEventKeys = new Set()
  const consecutiveAutoRelaysByDesk = new Map()
  const autoRelayTimersByDesk = new Map()
  const autoRelayReasonsByDesk = new Map()
  const lastAutoRelayAtByDesk = new Map()
  const lastQuietAtByDesk = new Map()
  let boardUnsub = null
  let hydratedBoardRef = null
  let runtimeMetaRev = 0
  let cachedFullState = null

  const bumpRuntimeMetaRev = () => {
    runtimeMetaRev += 1
  }

  const getTaskBoard = () => ctx.get?.('taskBoard') ?? globalThis[TASK_BOARD_BRIDGE_KEY] ?? null

  const setActiveTurnMode = (sid, mode, deskId) => {
    if (!sid) return
    const now = Date.now()
    activeTurnMode.set(sid, { mode, deskId, startedAt: now, expiresAt: now + TURN_MODE_TTL_MS })
  }

  const registerPendingTurnMode = (requestId, sid, mode, deskId) => {
    if (!requestId || !sid) return
    const now = Date.now()
    for (const [k, v] of pendingTurnModesByRpcId) {
      if (now > v.expiresAt) pendingTurnModesByRpcId.delete(k)
    }
    pendingTurnModesByRpcId.set(requestId, { sid, mode, deskId, expiresAt: now + TURN_MODE_TTL_MS })
  }

  const consumePendingTurnMode = (requestId, sid) => {
    if (!requestId) return null
    const entry = pendingTurnModesByRpcId.get(requestId)
    if (!entry) return null
    pendingTurnModesByRpcId.delete(requestId)
    if (Date.now() > entry.expiresAt || (sid && entry.sid !== sid)) return null
    return entry
  }

  const getActiveTurnMode = sid => {
    if (!sid) return null
    const entry = activeTurnMode.get(sid)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      activeTurnMode.delete(sid)
      return null
    }
    return entry
  }

  const clearDeskAutoRelayTimer = deskId => {
    const t = autoRelayTimersByDesk.get(deskId)
    if (t) {
      clearTimeout(t)
      autoRelayTimersByDesk.delete(deskId)
      bumpRuntimeMetaRev()
    }
    autoRelayReasonsByDesk.delete(deskId)
  }

  const trackSeenEvent = key => {
    if (seenEventKeys.has(key)) return false
    seenEventKeys.add(key)
    while (seenEventKeys.size > DEDUPE_LIMIT) {
      const oldest = seenEventKeys.keys().next().value
      if (oldest === undefined) break
      seenEventKeys.delete(oldest)
    }
    return true
  }

  const hydrateBoardDispatches = async () => {
    const tb = getTaskBoard()
    if (!tb || typeof tb.hydrateDispatchedMeta !== 'function') return 0
    if (hydratedBoardRef === tb) return 0
    const all = await store.getAllDispatches(registry).catch(() => [])
    const unsettled = all.filter(item => !item.settledAt)
    hydratedBoardRef = tb
    if (unsettled.length === 0) return 0
    return tb.hydrateDispatchedMeta(unsettled)
  }

  const ready = (async () => {
    const loaded = await store.initialize()
    const rules = await store.readSharedRules()
    if (!closed) {
      registry = loaded
      sharedRulesCache = rules
      await hydrateBoardDispatches()
    }
    return loaded
  })()
  ready.catch(err => ctx.logger?.warn?.(`chief-of-staff: init failed: ${err?.message ?? err}`))

  const ensureReady = async () => {
    await ready
    attachBoardBridge()
    await hydrateBoardDispatches()
    return registry
  }

  const resolveTargetDesk = (opts = {}, callerSessionId = null, { strictDeskId = false } = {}) => {
    const explicitId = typeof opts.deskId === 'string' && opts.deskId.trim() ? opts.deskId.trim() : ''
    if (explicitId) {
      const found = registry.desks.find(d => d.id === explicitId)
      if (found) return found
      if (strictDeskId) throw new CosHttpError(`Desk "${explicitId}" not found`, 404, 'desk_not_found')
    }
    if (callerSessionId) {
      const byCaller = findDeskByActiveSession(registry, callerSessionId)
      if (byCaller) return byCaller
    }
    const projId = typeof opts.projectId === 'string' && opts.projectId.trim() ? opts.projectId.trim() : ''
    if (projId) {
      const byProj = resolveDeskForProject(registry, projId)
      if (byProj) return byProj
    }
    return findDeskById(registry, registry.defaultDeskId)
  }

  const isSessionAlive = async sessionId => {
    if (!sessionId) return false
    const archived = ctx.get?.('workspaceRegistry')?.archivedSessionIds
    if (Array.isArray(archived) && archived.includes(sessionId)) return false
    if (ctx.get?.('agents')?.get?.(sessionId)) return true
    const sessionQuery = ctx.get?.('sessionQuery')
    if (typeof sessionQuery?.readSession === 'function') {
      try {
        const snap = await sessionQuery.readSession(sessionId)
        return Boolean(snap && (snap.header || Array.isArray(snap.events)))
      } catch {
        return false
      }
    }
    return true
  }

  const buildDeskView = async (desk, boardState, runtimeSnap, allDispatches) => {
    const [inbox, wikiIndex] = await Promise.all([
      store.getInbox(desk.id),
      store.readWikiIndex(desk.id, desk.name),
    ])
    const buckets = collectOverviewBucketsForDesk(desk, registry, boardState, runtimeSnap, allDispatches)
    const unconsumedInbox = inbox.filter(e => !e.consumedAt && !e.dismissedAt)
    const ownerAlertKeys = new Set(
      buckets.needsAttention.map(r => r.taskId || r.sessionId).filter(Boolean),
    )
    for (const e of unconsumedInbox) {
      if (e.audience !== 'owner') continue
      ownerAlertKeys.add(e.taskId || e.sessionId || e.id)
    }
    const retroQueue = inbox.filter(e => e.kind === 'retro_candidate' && !e.dismissedAt)
    const ownerAlertCount = ownerAlertKeys.size
    return {
      desk,
      buckets,
      inbox,
      unconsumedInbox,
      ownerAlertCount,
      retroQueue,
      wiki: {
        root: wikiIndex.root,
        path: wikiIndex.path,
        rev: wikiIndex.rev,
        pages: wikiIndex.pages,
        preview: wikiIndex.content.slice(0, 1200),
      },
      autoRelay: {
        policy: desk.autoWakePolicy,
        paused: desk.paused,
        consecutiveAutoRelays: consecutiveAutoRelaysByDesk.get(desk.id) ?? 0,
        maxConsecutive: AUTO_WAKE_MAX_CONSECUTIVE,
        lastAutoRelayAt: lastAutoRelayAtByDesk.get(desk.id) ?? null,
        lastQuietAt: lastQuietAtByDesk.get(desk.id) ?? null,
        pendingDebounce: autoRelayTimersByDesk.has(desk.id),
      },
    }
  }

  const computeStateFingerprint = async (selectedDeskId = null) => {
    await ensureReady()
    const tb = getTaskBoard()
    const [runtimeSnap, rulesMeta] = await Promise.all([
      tb ? tb.getRuntimeSnapshot().catch(() => null) : Promise.resolve(null),
      store.getSharedRulesMeta(),
    ])
    const revs = store.getRevisions()
    const normDeskId = selectedDeskId || registry.defaultDeskId
    const rtDigest = runtimeSnap
      ? shortHash(JSON.stringify([
        runtimeSnap.rev ?? 0,
        runtimeSnap.sessions ?? null,
        runtimeSnap.idleTasks ?? null,
        runtimeSnap.dueRoutines ?? null,
      ]))
      : 'none'
    const raw = [
      tb ? 1 : 0,
      normDeskId,
      registry.updatedAt ?? 0,
      revs.stateRev,
      revs.registryRev,
      revs.inboxRev,
      revs.dispatchesRev,
      revs.wikiRev,
      rulesMeta.exists ? `${rulesMeta.mtimeMs}:${rulesMeta.size}` : '0',
      runtimeMetaRev,
      rtDigest,
    ].join('|')
    return { etag: `"cos-${shortHash(raw)}"`, tb, runtimeSnap }
  }

  const buildFullState = async (selectedDeskId = null, preloaded = null) => {
    await ensureReady()
    const tb = preloaded ? preloaded.tb : getTaskBoard()
    const [boardState, runtimeSnap, allDispatches, rules] = await Promise.all([
      tb ? tb.getState().catch(() => null) : Promise.resolve(null),
      preloaded && 'runtimeSnap' in preloaded
        ? Promise.resolve(preloaded.runtimeSnap)
        : (tb ? tb.getRuntimeSnapshot().catch(() => null) : Promise.resolve(null)),
      store.getAllDispatches(registry),
      store.readSharedRules(),
    ])
    sharedRulesCache = rules
    const deskViews = await Promise.all(
      registry.desks.map(d => buildDeskView(d, boardState, runtimeSnap, allDispatches)),
    )
    const totalOwnerAlertCount = deskViews.reduce(
      (acc, v) => acc + (v.desk.paused ? 0 : v.ownerAlertCount),
      0,
    )
    const allBoardProjects = (boardState?.projects ?? []).map(p => ({
      id: p.id,
      key: p.key,
      name: p.name,
      cwd: p.cwd ?? null,
      color: p.color ?? null,
    }))
    const allBoardStages = (boardState?.stages ?? []).map(s => ({
      id: s.id,
      projectId: s.projectId ?? null,
      name: s.name,
      category: s.category,
      color: s.color ?? null,
      position: Number(s.position) || 0,
    }))
    const projectClaimMap = {}
    for (const d of registry.desks) {
      if (d.scope === 'projects') {
        for (const pid of d.projectIds) {
          projectClaimMap[pid] = { deskId: d.id, deskName: d.name, deskColor: d.color }
        }
      } else if (d.scope === 'standalone' && d.defaultProjectId) {
        projectClaimMap[d.defaultProjectId] = { deskId: d.id, deskName: d.name, deskColor: d.color }
      }
    }
    const picked = (selectedDeskId && deskViews.find(v => v.desk.id === selectedDeskId))
      ?? deskViews.find(v => v.desk.id === registry.defaultDeskId)
      ?? deskViews[0]
    return {
      boardConnected: Boolean(tb),
      registry,
      defaultDeskId: registry.defaultDeskId,
      desks: deskViews,
      totalOwnerAlertCount,
      allBoardProjects,
      allBoardStages,
      projectClaimMap,
      sharedRulesPath: store.sharedRulesPath,
      ...picked,
    }
  }

  const buildOverviewForDesk = async deskId => {
    await ensureReady()
    const desk = findDeskById(registry, deskId)
    const tb = getTaskBoard()
    const [boardState, runtimeSnap, allDispatches, rules] = await Promise.all([
      tb ? tb.getState().catch(() => null) : Promise.resolve(null),
      tb ? tb.getRuntimeSnapshot().catch(() => null) : Promise.resolve(null),
      store.getAllDispatches(registry),
      store.readSharedRules(),
    ])
    sharedRulesCache = rules
    const view = await buildDeskView(desk, boardState, runtimeSnap, allDispatches)
    return {
      boardConnected: Boolean(tb),
      ...view,
    }
  }

  const runAutoRelay = async (deskId, reasons) => {
    if (closed) return
    await ensureReady()
    const desk = registry.desks.find(d => d.id === deskId)
    if (!desk || desk.paused) return
    const sid = desk.activeSessionId
    if (!sid || desk.autoWakePolicy === 'passive_only') return
    const curCount = consecutiveAutoRelaysByDesk.get(desk.id) ?? 0
    if (curCount >= AUTO_WAKE_MAX_CONSECUTIVE) return
    const summaryLines = reasons.slice(0, 6).map(r => `- ${r}`).join('\n')
    const promptText = [
      `[Chief of Staff Background Relay: ${desk.name} (${desk.id})]`,
      'Recent worker updates arrived for this desk:',
      summaryLines,
      `Summarize only what changed and what the user must decide. If nothing needs the user right now, reply with exact \`${BOT_QUIET_MARKER}\`.`,
      'Tools that dispatch tasks or write workspace files are blocked in this relay turn.',
    ].join('\n')
    const requestId = randomUUID()
    registerPendingTurnMode(requestId, sid, 'auto-relay', desk.id)
    consecutiveAutoRelaysByDesk.set(desk.id, curCount + 1)
    lastAutoRelayAtByDesk.set(desk.id, Date.now())
    bumpRuntimeMetaRev()
    try {
      await ctx.sessionController.prompt({
        requestId,
        sessionId: sid,
        mode: 'queue',
        content: [{ type: 'text', text: promptText }],
        source: { kind: AUTO_RELAY_SOURCE_KIND, form: 'notice', summary: `Background relay (${desk.name})` },
      }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
    } catch (err) {
      pendingTurnModesByRpcId.delete(requestId)
      ctx.logger?.warn?.(`chief-of-staff: auto-relay prompt failed (${desk.id}): ${err?.message ?? err}`)
    }
  }

  const scheduleAutoRelay = (desk, reasonLine) => {
    if (closed || !desk || desk.paused) return
    if (!desk.activeSessionId || desk.autoWakePolicy === 'passive_only') return
    if ((consecutiveAutoRelaysByDesk.get(desk.id) ?? 0) >= AUTO_WAKE_MAX_CONSECUTIVE) return
    const list = autoRelayReasonsByDesk.get(desk.id) ?? []
    list.push(reasonLine)
    autoRelayReasonsByDesk.set(desk.id, list)
    const existingTimer = autoRelayTimersByDesk.get(desk.id)
    if (existingTimer) clearTimeout(existingTimer)
    const timer = setTimeout(() => {
      autoRelayTimersByDesk.delete(desk.id)
      bumpRuntimeMetaRev()
      const batch = (autoRelayReasonsByDesk.get(desk.id) ?? []).splice(0)
      autoRelayReasonsByDesk.delete(desk.id)
      if (batch.length > 0) void runAutoRelay(desk.id, batch)
    }, AUTO_WAKE_DEBOUNCE_MS)
    timer.unref?.()
    autoRelayTimersByDesk.set(desk.id, timer)
    bumpRuntimeMetaRev()
  }

  const handleBoardStateChanged = async payload => {
    if (closed || !payload || typeof payload !== 'object') return
    await ensureReady()
    const sid = payload.sessionId ?? ''
    if (sid && findDeskByActiveSession(registry, sid)) return
    const nextState = payload.next?.state ?? ''
    if (nextState !== 'needs_attention' && nextState !== 'ready') return
    const key = `state:${sid}:${nextState}:${payload.attentionReason ?? ''}:${payload.ts ?? ''}`
    if (!trackSeenEvent(key)) return

    const targetDesk = resolveDeskForEvent(registry, {
      deskId: payload.deskId ?? null,
      projectId: payload.projectId ?? null,
    })
    if (!targetDesk) return

    const ident = payload.identifier ?? payload.taskId ?? 'task'
    const summary = nextState === 'needs_attention'
      ? `${ident} needs attention (${payload.attentionReason ?? 'blocked'}${payload.detail ? `: ${cleanSingleLine(payload.detail, 80)}` : ''})`
      : `${ident} finished a turn (${payload.audience === 'coordinator_only' ? 'coordinator-only' : 'ready'})`

    await store.appendInbox(targetDesk.id, {
      kind: nextState === 'needs_attention' ? 'needs_attention' : 'turn_ready',
      deskId: targetDesk.id,
      audience: payload.audience === 'owner' ? 'owner' : 'coordinator_only',
      taskId: payload.taskId ?? null,
      identifier: payload.identifier ?? null,
      title: payload.title ?? null,
      projectId: payload.projectId ?? null,
      sessionId: sid || null,
      summary,
      watch: payload.watch === 'notify' ? 'notify' : 'inbox',
      attentionReason: payload.attentionReason ?? null,
      frictionSignals: payload.frictionSignals ?? null,
      ts: payload.ts ?? Date.now(),
    })

    if (!targetDesk.paused) {
      const shouldWake = (
        targetDesk.autoWakePolicy === 'active_relay'
        || (targetDesk.autoWakePolicy === 'passive_plus_urgent' && (payload.audience === 'owner' || payload.watch === 'notify'))
      )
      if (shouldWake) scheduleAutoRelay(targetDesk, summary)
    }
  }

  const handleBoardTaskCompleted = async payload => {
    if (closed || !payload || typeof payload !== 'object') return
    await ensureReady()
    const sid = payload.sessionId ?? ''
    if (sid && findDeskByActiveSession(registry, sid)) return
    const key = `done:${sid}:${payload.outcome ?? ''}:${payload.ts ?? ''}`
    if (!trackSeenEvent(key)) return

    const targetDesk = resolveDeskForEvent(registry, {
      deskId: payload.deskId ?? null,
      projectId: payload.projectId ?? null,
    })
    if (!targetDesk) return

    if (sid) {
      await store.markDispatchSettled(targetDesk.id, sid)
    }

    let nextRetroCount = (targetDesk.retroCounter ?? 0) + 1
    registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== targetDesk.id) return d
        nextRetroCount = (d.retroCounter ?? 0) + 1
        return { ...d, retroCounter: nextRetroCount }
      }),
    }))

    const check = shouldQueueRetro(payload.frictionSignals, nextRetroCount)
    if (!check.shouldQueue) return
    const existingInbox = await store.getInbox(targetDesk.id)
    const dup = existingInbox.some(e =>
      e.kind === 'retro_candidate'
      && !e.dismissedAt
      && e.taskId === (payload.taskId ?? null)
      && e.sessionId === (sid || null),
    )
    if (dup) return
    const ident = payload.identifier ?? payload.taskId ?? 'task'
    await store.appendInbox(targetDesk.id, {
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
    if (closed || !payload || typeof payload !== 'object') return
    await ensureReady()
    const key = `routine:${payload.routineId ?? ''}:${Math.floor(Date.now() / 3_600_000)}`
    if (!trackSeenEvent(key)) return
    const targetDesk = resolveDeskForEvent(registry, { projectId: payload.projectId ?? null })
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

  const attachBoardBridge = () => {
    if (boardUnsub) return
    const tb = getTaskBoard()
    if (!tb || typeof tb.onEvent !== 'function') return
    boardUnsub = tb.onEvent((eventName, payload) => {
      if (eventName === 'task-board/session-state-changed') void handleBoardStateChanged(payload)
      else if (eventName === 'task-board/task-completed') void handleBoardTaskCompleted(payload)
      else if (eventName === 'task-board/routine-due') void handleRoutineDue(payload)
    })
  }
  attachBoardBridge()

  ctx.on?.('task-board/session-state-changed', payload => { void handleBoardStateChanged(payload) })
  ctx.on?.('task-board/task-completed', payload => { void handleBoardTaskCompleted(payload) })
  ctx.on?.('task-board/routine-due', payload => { void handleRoutineDue(payload) })

  const resolveDeskCwd = async desk => {
    if (desk.cwd) return desk.cwd
    if (desk.scope === 'projects' && desk.projectIds.length > 0) {
      const tb = getTaskBoard()
      const boardState = tb ? await tb.getState().catch(() => null) : null
      const proj = (boardState?.projects ?? []).find(p => desk.projectIds.includes(p.id) && p.cwd)
      if (proj?.cwd) return proj.cwd
    }
    if (desk.scope === 'standalone') {
      const dir = store.deskDirOf(desk.id)
      await mkdir(dir, { recursive: true })
      return dir
    }
    return store.boardRoot
  }

  const applyDeskSessionDefaults = async (sessionId, desk) => {
    if (desk.defaultRoleId) {
      const rolesBridge = globalThis[ROLES_BRIDGE_KEY]
      if (typeof rolesBridge?.assignSessionRole === 'function') {
        try {
          await rolesBridge.assignSessionRole(sessionId, desk.defaultRoleId)
        } catch (err) {
          ctx.logger?.warn?.(`chief-of-staff: failed to assign role ${desk.defaultRoleId}: ${err?.message ?? err}`)
        }
      }
    }
    if (desk.defaultModelSelection) {
      try {
        let agent = ctx.get?.('agents')?.get?.(sessionId) ?? null
        if (!agent && typeof ctx.sessionController.resolveAgent === 'function') {
          const resolved = await ctx.sessionController.resolveAgent(sessionId)
          if (resolved && !('error' in resolved)) agent = resolved.agent
        }
        if (agent?.model?.select) {
          await ctx.get?.('llm')?.resolveCallConfig?.(desk.defaultModelSelection)
          agent.model.select(desk.defaultModelSelection)
        }
      } catch (err) {
        ctx.logger?.warn?.(`chief-of-staff: failed to apply desk model selection: ${err?.message ?? err}`)
      }
    }
  }

  const createFreshCosSession = async (desk, { titleSuffix = '' } = {}) => {
    const cwd = await resolveDeskCwd(desk)
    const wsCtrl = ctx.get?.('workspaceController')
    const wsCreated = await Promise.resolve(wsCtrl?.create?.({ path: cwd })).catch(() => null)
    const workspaceId = wsCreated?.workspace?.workspaceId ?? null
    const requestedSessionId = `session-${randomUUID()}`
    const created = await ctx.sessionController.create(
      workspaceId ? { workspaceId, sessionId: requestedSessionId } : { cwd, sessionId: requestedSessionId },
    )
    const sessionId = created?.sessionId || requestedSessionId
    const stamp = new Date().toISOString().slice(0, 10)
    const title = titleSuffix
      ? `总控 · ${desk.name} · ${titleSuffix}`
      : `总控 · ${desk.name} · ${stamp}`
    await Promise.resolve(ctx.sessionController.rename?.({ sessionId, title })).catch(() => {})
    await applyDeskSessionDefaults(sessionId, desk)
    return { sessionId, cwd }
  }

  const activateDesk = async ({ deskId, projectId, sessionId: explicitSid, createNew = false, sendInitialBrief = false } = {}) => {
    await ensureReady()
    const targetDesk = resolveTargetDesk({ deskId, projectId }, null, { strictDeskId: Boolean(deskId) })
    let targetSid = typeof explicitSid === 'string' && explicitSid.trim() ? explicitSid.trim() : ''
    let created = false
    let selfHealed = false

    if (createNew || !targetSid) {
      if (!createNew && targetDesk.activeSessionId) {
        const alive = await isSessionAlive(targetDesk.activeSessionId)
        if (alive) {
          targetSid = targetDesk.activeSessionId
        } else {
          const fresh = await createFreshCosSession(targetDesk)
          targetSid = fresh.sessionId
          created = true
          selfHealed = true
        }
      } else {
        const fresh = await createFreshCosSession(targetDesk)
        targetSid = fresh.sessionId
        created = true
      }
    }

    const prevSid = targetDesk.activeSessionId
    const otherOwner = findDeskByActiveSession(registry, targetSid)
    if (prevSid !== targetSid || (otherOwner && otherOwner.id !== targetDesk.id)) {
      registry = await store.updateRegistry(cur => ({
        ...cur,
        desks: cur.desks.map(d => {
          if (d.id === targetDesk.id) {
            const nextHistory = prevSid && prevSid !== targetSid
              ? [prevSid, ...d.historySessionIds.filter(id => id !== prevSid && id !== targetSid)]
              : d.historySessionIds.filter(id => id !== targetSid)
            return { ...d, activeSessionId: targetSid, historySessionIds: nextHistory }
          }
          if (d.activeSessionId === targetSid) {
            return {
              ...d,
              activeSessionId: null,
              historySessionIds: [targetSid, ...d.historySessionIds.filter(id => id !== targetSid)],
            }
          }
          return d
        }),
      }))
      consecutiveAutoRelaysByDesk.set(targetDesk.id, 0)
      bumpRuntimeMetaRev()
      workKeyBySession.delete(targetSid)
      idleKeyBySession.delete(targetSid)
      if (otherOwner && otherOwner.id !== targetDesk.id) {
        clearDeskAutoRelayTimer(otherOwner.id)
      }
    }

    const updatedDesk = findDeskById(registry, targetDesk.id)
    if (sendInitialBrief || selfHealed) {
      const ov = await buildOverviewForDesk(updatedDesk.id)
      const handoff = buildShiftHandoffPrompt({
        desk: updatedDesk,
        buckets: ov.buckets,
        wikiIndexPreview: ov.wiki.preview,
        wikiRoot: ov.wiki.root,
        unconsumedInbox: ov.unconsumedInbox,
        retroCandidates: ov.retroQueue,
      })
      await ctx.sessionController.prompt({
        requestId: randomUUID(),
        sessionId: targetSid,
        mode: 'queue',
        content: [{ type: 'text', text: handoff }],
        source: { kind: SOURCE_KIND, form: 'notice', summary: `${updatedDesk.name} shift kickoff` },
      }, AbortSignal.timeout(PROMPT_TIMEOUT_MS)).catch(() => {})
    }

    return { ok: true, deskId: updatedDesk.id, sessionId: targetSid, previousSessionId: prevSid, created, selfHealed, desk: updatedDesk }
  }

  const shiftDesk = async ({ deskId, handoffNote = '', sendKickoff = true } = {}, callerSessionId = null) => {
    await ensureReady()
    const targetDesk = resolveTargetDesk({ deskId }, callerSessionId, { strictDeskId: Boolean(deskId) })
    const prevSid = targetDesk.activeSessionId
    let carriedQueued = 0

    const queuedUserTexts = []
    if (prevSid) {
      const prevAgent = ctx.get?.('agents')?.get?.(prevSid)
      const nextTurnQueue = Array.isArray(prevAgent?.inbox?.nextTurn) ? prevAgent.inbox.nextTurn : []
      for (const item of nextTurnQueue) {
        const kind = item?.source?.kind ?? ''
        if (kind === SOURCE_KIND || kind === AUTO_RELAY_SOURCE_KIND || kind === REPLY_ONLY_SOURCE_KIND) continue
        const text = Array.isArray(item?.content)
          ? item.content.filter(c => c?.type === 'text' && typeof c.text === 'string').map(c => c.text).join('\n').trim()
          : ''
        if (text) queuedUserTexts.push({ id: item.id, text })
      }
    }

    const fresh = await createFreshCosSession(targetDesk, {
      titleSuffix: `Shift ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
    })
    const newSid = fresh.sessionId
    registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== targetDesk.id) return d
        const nextHistory = prevSid && prevSid !== newSid
          ? [prevSid, ...d.historySessionIds.filter(id => id !== prevSid && id !== newSid)]
          : d.historySessionIds.filter(id => id !== newSid)
        return { ...d, activeSessionId: newSid, historySessionIds: nextHistory }
      }),
    }))
    const updatedDesk = findDeskById(registry, targetDesk.id)
    consecutiveAutoRelaysByDesk.set(updatedDesk.id, 0)
    bumpRuntimeMetaRev()
    clearDeskAutoRelayTimer(updatedDesk.id)
    if (prevSid) {
      pendingReceipts.delete(prevSid)
      activeTurnMode.delete(prevSid)
      workKeyBySession.delete(prevSid)
      idleKeyBySession.delete(prevSid)
    }

    const ov = await buildOverviewForDesk(updatedDesk.id)
    const inFlightDispatched = (getTaskBoard()?.listDispatchedSessions?.('chief-of-staff', updatedDesk.id) ?? []).length

    if (sendKickoff) {
      const handoff = buildShiftHandoffPrompt({
        desk: updatedDesk,
        buckets: ov.buckets,
        wikiIndexPreview: ov.wiki.preview,
        wikiRoot: ov.wiki.root,
        unconsumedInbox: ov.unconsumedInbox,
        retroCandidates: ov.retroQueue,
      })
      const fullHandoff = handoffNote.trim()
        ? `${handoff}\n\nShift handoff note: ${cleanSingleLine(handoffNote, 240)}`
        : handoff
      await ctx.sessionController.prompt({
        requestId: randomUUID(),
        sessionId: newSid,
        mode: 'queue',
        content: [{ type: 'text', text: fullHandoff }],
        source: { kind: SOURCE_KIND, form: 'notice', summary: `${updatedDesk.name} shift handoff` },
      }, AbortSignal.timeout(PROMPT_TIMEOUT_MS)).catch(() => {})
    }

    if (queuedUserTexts.length > 0 && prevSid) {
      const prevAgent = ctx.get?.('agents')?.get?.(prevSid)
      for (const q of queuedUserTexts) {
        try {
          await ctx.sessionController.prompt({
            requestId: randomUUID(),
            sessionId: newSid,
            mode: 'queue',
            content: [{ type: 'text', text: q.text }],
          }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
          prevAgent?.inbox?.remove?.(q.id)
          carriedQueued += 1
        } catch {}
      }
    }

    return {
      ok: true,
      deskId: updatedDesk.id,
      sessionId: newSid,
      previousSessionId: prevSid,
      handedOverWorkers: inFlightDispatched,
      carriedQueuedMessages: carriedQueued,
      desk: updatedDesk,
    }
  }

  const dispatchTask = async (opts = {}, callerSessionId = null) => {
    await ensureReady()
    const tb = getTaskBoard()
    if (!tb) throw new CosHttpError('dsh-task-board service is not active', 503, 'board_unavailable')
    const targetDesk = resolveTargetDesk(opts, callerSessionId, { strictDeskId: Boolean(opts.deskId) })
    const callerDepth = callerSessionId ? (tb.getDispatchMeta?.(callerSessionId)?.dispatchDepth ?? 0) : 0
    if (callerDepth >= targetDesk.maxDispatchDepth) {
      throw new CosHttpError(
        `nested_worker_depth_exceeded: depth ${callerDepth + 1} exceeds maxDispatchDepth ${targetDesk.maxDispatchDepth}`,
        403,
        'nested_worker_depth_exceeded',
      )
    }
    const nextDepth = callerDepth + 1
    let taskId = opts.taskId ?? opts.task ?? null
    let resolvedProjectId = opts.projectId ?? opts.project ?? targetDesk.defaultProjectId ?? null
    if (!taskId && typeof opts.title === 'string' && opts.title.trim()) {
      const created = await tb.runOp({
        action: 'create_task',
        title: opts.title.trim(),
        ...(opts.description ? { description: String(opts.description) } : {}),
        ...(resolvedProjectId ? { projectId: resolvedProjectId } : {}),
        ...(opts.priority ? { priority: opts.priority } : {}),
      }, { author: 'agent', sessionId: callerSessionId ?? targetDesk.activeSessionId })
      taskId = created?.result?.task?.id ?? null
      resolvedProjectId = created?.result?.task?.projectId ?? resolvedProjectId
    }
    if (!taskId) throw new CosHttpError('taskId (or title to create a new task) is required', 400, 'missing_task')

    let explicitCwd = typeof opts.cwd === 'string' && opts.cwd.trim() ? opts.cwd.trim() : null
    if (!explicitCwd) {
      const boardState = await tb.getState().catch(() => null)
      const matchedTask = (boardState?.tasks ?? []).find(t => t.id === taskId || `${(boardState?.projects ?? []).find(p => p.id === t.projectId)?.key}-${t.number}` === taskId)
      if (matchedTask) {
        resolvedProjectId = matchedTask.projectId ?? resolvedProjectId
        const proj = (boardState?.projects ?? []).find(p => p.id === matchedTask.projectId)
        if (proj?.cwd) explicitCwd = proj.cwd
      }
      if (!explicitCwd) {
        if (targetDesk.cwd) explicitCwd = targetDesk.cwd
        else if (targetDesk.scope === 'standalone') {
          explicitCwd = store.deskDirOf(targetDesk.id)
          await mkdir(explicitCwd, { recursive: true })
        }
      }
    }

    const pointerBrief = typeof opts.brief === 'string' && opts.brief.trim()
      ? opts.brief.trim()
      : (typeof opts.prompt === 'string' && opts.prompt.trim() ? opts.prompt.trim() : undefined)
    const modelSel = opts.modelSelection ?? targetDesk.defaultWorkerModelSelection ?? undefined
    const roleId = opts.roleId ?? targetDesk.defaultRoleId ?? undefined

    const started = await tb.startTaskSession({
      taskId,
      mode: opts.mode === 'blank' ? 'blank' : 'brief',
      ...(pointerBrief ? { prompt: pointerBrief } : {}),
      ...(explicitCwd ? { cwd: explicitCwd } : {}),
      ...(modelSel ? { modelSelection: modelSel } : {}),
      ...(roleId ? { roleId } : {}),
      ...(opts.useWorktree === true ? { useWorktree: true } : {}),
      ...(opts.branchName ? { branchName: opts.branchName } : {}),
      dispatchedBy: 'chief-of-staff',
      deskId: targetDesk.id,
      dispatchDepth: nextDepth,
      watch: opts.watch === 'notify' ? 'notify' : 'inbox',
      lang: opts.lang === 'en' ? 'en' : 'zh',
    })

    await store.recordDispatch(targetDesk.id, {
      sessionId: started.sessionId,
      deskId: targetDesk.id,
      taskId: started.taskId,
      identifier: started.identifier,
      projectId: resolvedProjectId,
      dispatchDepth: started.dispatchDepth,
      watch: started.watch,
    })

    return {
      ok: true,
      deskId: targetDesk.id,
      taskId: started.taskId,
      identifier: started.identifier,
      sessionId: started.sessionId,
      cwd: started.cwd,
      watch: started.watch,
      dispatchDepth: started.dispatchDepth,
      dispatchedBy: started.dispatchedBy,
    }
  }

  const handleDesksAction = async body => {
    await ensureReady()
    const action = String(body.action ?? '').trim()

    if (action === 'create') {
      if (registry.desks.length >= MAX_DESKS) {
        throw new CosHttpError(`Desk limit reached (${MAX_DESKS})`, 400, 'desk_limit')
      }
      const rawName = typeof body.name === 'string' ? body.name.trim() : ''
      if (!rawName) throw new CosHttpError('Desk name is required', 400, 'missing_name')
      let id = ''
      if (typeof body.id === 'string' && body.id.trim()) {
        id = body.id.trim()
        if (!DESK_ID_RE.test(id)) throw new CosHttpError('Invalid desk id (lowercase alphanumeric, - or _)', 400, 'invalid_desk_id')
        if (registry.desks.some(d => d.id === id)) throw new CosHttpError(`Desk "${id}" already exists`, 409, 'duplicate_desk_id')
      } else {
        const base = slugifyDeskId(rawName)
        id = base
        let n = 2
        while (registry.desks.some(d => d.id === id)) {
          id = `${base}-${n}`
          n += 1
        }
      }

      const scope = DESK_SCOPES.includes(body.scope) ? body.scope : 'standalone'
      const requestedProjects = scope === 'projects' && Array.isArray(body.projectIds)
        ? [...new Set(body.projectIds.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim()))]
        : []

      const owners = projectClaimOwners(registry)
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
        : DESK_COLORS[registry.desks.length % DESK_COLORS.length]
      let defaultProjectId = typeof body.defaultProjectId === 'string' && body.defaultProjectId.trim()
        ? body.defaultProjectId.trim()
        : (requestedProjects[0] ?? null)
      const finalProjectIds = [...requestedProjects]
      const customCwd = typeof body.cwd === 'string' && body.cwd.trim() ? body.cwd.trim() : null

      if (body.autoCreateProject === true) {
        const tb = getTaskBoard()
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

      const newDesk = normalizeDesk({
        ...body,
        id,
        name: rawName,
        color,
        scope,
        projectIds: finalProjectIds,
        defaultProjectId,
        cwd: customCwd,
      }, id)

      const transferSet = new Set(conflicts.map(c => c.projectId))
      registry = await store.updateRegistry(cur => ({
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
      const saved = findDeskById(registry, id)
      return { ok: true, desk: saved, registry }
    }

    if (action === 'update') {
      const targetId = String(body.deskId ?? body.id ?? '').trim()
      const existing = registry.desks.find(d => d.id === targetId)
      if (!existing) throw new CosHttpError(`Desk "${targetId}" not found`, 404, 'desk_not_found')

      const nextScope = body.scope !== undefined && DESK_SCOPES.includes(body.scope) ? body.scope : existing.scope
      const nextProjects = nextScope === 'projects'
        ? (Array.isArray(body.projectIds)
          ? [...new Set(body.projectIds.filter(p => typeof p === 'string' && p.trim()).map(p => p.trim()))]
          : existing.projectIds)
        : []

      const owners = projectClaimOwners(registry, existing.id)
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

      if (body.autoWakePolicy !== undefined && !AUTO_WAKE_POLICIES.includes(body.autoWakePolicy)) {
        throw new CosHttpError(`autoWakePolicy must be one of ${AUTO_WAKE_POLICIES.join(', ')}`, 400, 'invalid_policy')
      }
      if (body.maxDispatchDepth !== undefined) {
        const d = Number(body.maxDispatchDepth)
        if (!Number.isInteger(d) || d < 1 || d > MAX_DISPATCH_DEPTH_CAP) {
          throw new CosHttpError(`maxDispatchDepth must be between 1 and ${MAX_DISPATCH_DEPTH_CAP}`, 400, 'invalid_depth')
        }
      }

      const merged = normalizeDesk({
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
        ...(body.defaultModelSelection !== undefined ? { defaultModelSelection: body.defaultModelSelection } : {}),
        ...(body.defaultWorkerModelSelection !== undefined ? { defaultWorkerModelSelection: body.defaultWorkerModelSelection } : {}),
        ...(body.autoWakePolicy !== undefined ? { autoWakePolicy: body.autoWakePolicy } : {}),
        ...(body.maxDispatchDepth !== undefined ? { maxDispatchDepth: Number(body.maxDispatchDepth) } : {}),
        ...(typeof body.foldSettledDispatched === 'boolean' ? { foldSettledDispatched: body.foldSettledDispatched } : {}),
        ...(typeof body.paused === 'boolean' ? { paused: body.paused } : {}),
        ...(body.nightlyTidyUp !== undefined ? { nightlyTidyUp: { ...existing.nightlyTidyUp, ...body.nightlyTidyUp } } : {}),
      }, existing.id)

      const transferSet = new Set(conflicts.map(c => c.projectId))
      registry = await store.updateRegistry(cur => ({
        ...cur,
        desks: cur.desks.map(d => {
          if (d.id === existing.id) return merged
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
      }))
      if (merged.paused) clearDeskAutoRelayTimer(merged.id)
      return { ok: true, desk: findDeskById(registry, merged.id), registry }
    }

    if (action === 'pause') {
      const targetId = String(body.deskId ?? body.id ?? '').trim()
      const existing = registry.desks.find(d => d.id === targetId)
      if (!existing) throw new CosHttpError(`Desk "${targetId}" not found`, 404, 'desk_not_found')
      const nextPaused = typeof body.paused === 'boolean' ? body.paused : !existing.paused
      registry = await store.updateRegistry(cur => ({
        ...cur,
        desks: cur.desks.map(d => (d.id === existing.id ? { ...d, paused: nextPaused } : d)),
      }))
      if (nextPaused) clearDeskAutoRelayTimer(existing.id)
      return { ok: true, desk: findDeskById(registry, existing.id), registry }
    }

    if (action === 'delete') {
      const targetId = String(body.deskId ?? body.id ?? '').trim()
      const existing = registry.desks.find(d => d.id === targetId)
      if (!existing) throw new CosHttpError(`Desk "${targetId}" not found`, 404, 'desk_not_found')
      if (registry.desks.length <= 1) {
        throw new CosHttpError('Cannot delete the last remaining Chief of Staff desk', 400, 'cannot_delete_last_desk')
      }
      clearDeskAutoRelayTimer(existing.id)
      if (existing.activeSessionId) {
        pendingReceipts.delete(existing.activeSessionId)
        activeTurnMode.delete(existing.activeSessionId)
        workKeyBySession.delete(existing.activeSessionId)
        idleKeyBySession.delete(existing.activeSessionId)
      }
      registry = await store.updateRegistry(cur => {
        const remaining = cur.desks.filter(d => d.id !== existing.id)
        const nextDefault = cur.defaultDeskId === existing.id
          ? (remaining.find(d => d.scope === 'all')?.id ?? remaining[0].id)
          : cur.defaultDeskId
        return { ...cur, defaultDeskId: nextDefault, desks: remaining }
      })
      const archived = await store.archiveDeskDir(existing.id)
      return { ok: true, deletedId: existing.id, archived, registry }
    }

    throw new CosHttpError(`Unsupported desks action "${action}"`, 400, 'unsupported_action')
  }

  const createLinkedMemorial = async ({ deskId, title, summary, options = [], taskId = null } = {}, callerSessionId = null) => {
    await ensureReady()
    const targetDesk = resolveTargetDesk({ deskId }, callerSessionId)
    const cleanTitle = typeof title === 'string' ? title.trim() : ''
    if (!cleanTitle) throw new CosHttpError('title is required', 400, 'missing_title')
    const memId = `mem_${Date.now().toString(36)}_${shortHash(randomUUID())}`
    const memDir = join(store.home, 'fs', 'memorials', memId)
    await mkdir(memDir, { recursive: true })
    const isoDate = new Date().toISOString().slice(0, 10)
    const optionLines = Array.isArray(options) && options.length > 0
      ? ['## Options', ...options.map((o, idx) => `- Option ${idx + 1}: ${String(o)}`)]
      : []
    const md = [
      '---',
      'rev: 1',
      `id: ${memId}`,
      `title: ${JSON.stringify(cleanTitle)}`,
      `createdAt: ${Date.now()}`,
      '---',
      '',
      `# ${cleanTitle}`,
      '',
      `Created by Chief of Staff desk \`${targetDesk.name}\` (${targetDesk.id}) on ${isoDate}.`,
      '',
      String(summary ?? '').trim() || 'Decision brief awaiting owner review.',
      '',
      ...optionLines,
      '',
    ].join('\n')
    const briefPath = join(memDir, 'brief.md')
    await writeFile(briefPath, md, 'utf8')
    let linkedTask = null
    const tb = getTaskBoard()
    if (tb && taskId) {
      try {
        const res = await tb.runOp({
          action: 'link_resource',
          taskId,
          kind: 'memorial',
          ref: memId,
          subtype: 'doc',
          title: cleanTitle,
        }, { author: 'agent', sessionId: callerSessionId ?? targetDesk.activeSessionId })
        linkedTask = res?.result?.task?.id ?? taskId
      } catch {}
    }
    return { ok: true, deskId: targetDesk.id, memId, briefPath, linkedTask }
  }

  const runReplyOnlyWikiLint = async desk => {
    const wikiIndex = await store.readWikiIndex(desk.id, desk.name)
    const prompt = [
      `You are running a tool-free (reply-only) Chief of Staff Wiki Tidy-up for desk "${desk.name}" (${desk.id}).`,
      'All inputs are provided below. Do NOT invoke any tools.',
      'Return ONLY a JSON object: {"ops":[{"op":"superseded"|"retire"|"update"|"add","line":1,"hash":"abcd","text":"...","note":"..."}]}',
      'Rules: never retire/remove lines tagged [keep]; never retire more than 25% of bullet lines; every added entry must include a YYYY-MM-DD date.',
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
      promptPreview: prompt,
    }
  }

  ctx.systemPrompt.section({
    name: 'chief-of-staff:active-desk',
    order: 4,
    interpolate: false,
    replacement: 'The active Chief of Staff desk rules updated. Follow the updated desk orchestration instructions below.',
    retirement: 'This session is no longer an active Chief of Staff desk session. Earlier Chief of Staff rules no longer apply.',
    text: ({ agent, scope }) => {
      const sid = (agent ?? scope)?.session?.id
      if (typeof sid !== 'string' || !sid) return ''
      const ownerDesk = findDeskByActiveSession(registry, sid)
      if (!ownerDesk) return ''
      return buildCoSSystemPrompt({
        desk: ownerDesk,
        wikiRoot: store.deskWikiDirOf(ownerDesk.id),
        sharedRules: sharedRulesCache,
      })
    },
  })

  ctx.on?.('agent/pre-step', async ({ agent, turn, signal }, next) => {
    const decision = await next()
    if (decision.kind === 'reject' || signal?.aborted) return decision
    if (!Array.isArray(decision.messages)) return decision
    const sid = agent?.session?.id ?? ''
    if (!sid) return decision
    const ownerDesk = findDeskByActiveSession(registry, sid)
    if (!ownerDesk) return decision
    if (getActiveTurnMode(sid)?.mode === 'reply-only') return decision
    if (decision.messages.some(m => m?.source?.kind === SOURCE_KIND)) return decision

    let ov
    try {
      ov = await buildOverviewForDesk(ownerDesk.id)
    } catch {
      return decision
    }
    if (signal?.aborted) return decision

    const existingReceipt = pendingReceipts.get(sid)
    const deliveredInboxIds = existingReceipt?.inboxIdSet ?? new Set()
    const unseenInbox = deliveredInboxIds.size > 0
      ? ov.inbox.filter(e => !deliveredInboxIds.has(e.id))
      : ov.inbox

    const delta = buildTurnContextDelta({
      desk: ownerDesk,
      buckets: ov.buckets,
      inbox: unseenInbox,
      prevWorkKey: existingReceipt ? existingReceipt.nextWorkKey : (workKeyBySession.get(sid) ?? ''),
      prevIdleKey: existingReceipt ? existingReceipt.nextIdleKey : (idleKeyBySession.get(sid) ?? ''),
    })
    if (!delta.text) return decision

    const mergedInboxIds = new Set(deliveredInboxIds)
    for (const id of delta.inboxIds) mergedInboxIds.add(id)

    pendingReceipts.set(sid, {
      deskId: ownerDesk.id,
      turn,
      inboxIdSet: mergedInboxIds,
      nextWorkKey: delta.nextWorkKey,
      nextIdleKey: delta.nextIdleKey,
      given: () => {
        workKeyBySession.set(sid, delta.nextWorkKey)
        idleKeyBySession.set(sid, delta.nextIdleKey)
        const idsToConsume = [...mergedInboxIds]
        if (idsToConsume.length > 0) {
          cachedFullState = null
          void store.markInboxConsumed(ownerDesk.id, idsToConsume)
        }
      },
    })

    const notice = deepFreeze({
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text: delta.text }],
      source: { kind: SOURCE_KIND, form: 'notice', summary: `Sync ${ownerDesk.name} radar` },
    })
    return {
      ...decision,
      messages: [notice, ...decision.messages],
    }
  })

  ctx.on?.('session/disposed', session => {
    const sid = session?.id ?? ''
    if (!sid) return
    pendingReceipts.delete(sid)
    activeTurnMode.delete(sid)
    workKeyBySession.delete(sid)
    idleKeyBySession.delete(sid)
  })

  ctx.on?.('session/event', (session, event) => {
    const sid = session?.id ?? ''
    if (!sid) return
    const type = event?.type
    if (type === 'turn/start') {
      activeTurnMode.delete(sid)
      const sourceKind = event?.data?.source?.kind ?? ''
      const ownerDesk = findDeskByActiveSession(registry, sid)
      if (sourceKind === AUTO_RELAY_SOURCE_KIND) setActiveTurnMode(sid, 'auto-relay', ownerDesk?.id ?? DEFAULT_DESK_ID)
      else if (sourceKind === REPLY_ONLY_SOURCE_KIND) setActiveTurnMode(sid, 'reply-only', ownerDesk?.id ?? DEFAULT_DESK_ID)
      return
    }
    if (type === 'user/message') {
      const source = event?.data?.source
      const sourceKind = source?.kind ?? ''
      const rpcId = source?.rpcId ?? ''
      const ownerDesk = findDeskByActiveSession(registry, sid)
      const pendingMode = rpcId ? consumePendingTurnMode(rpcId, sid) : null
      if (pendingMode) {
        setActiveTurnMode(sid, pendingMode.mode, pendingMode.deskId)
      } else if (sourceKind === AUTO_RELAY_SOURCE_KIND) {
        setActiveTurnMode(sid, 'auto-relay', ownerDesk?.id ?? DEFAULT_DESK_ID)
      } else if (sourceKind === REPLY_ONLY_SOURCE_KIND) {
        setActiveTurnMode(sid, 'reply-only', ownerDesk?.id ?? DEFAULT_DESK_ID)
      } else if (sourceKind === 'user') {
        activeTurnMode.delete(sid)
        if (ownerDesk && (consecutiveAutoRelaysByDesk.get(ownerDesk.id) ?? 0) !== 0) {
          consecutiveAutoRelaysByDesk.set(ownerDesk.id, 0)
          bumpRuntimeMetaRev()
        }
      }
      return
    }
    if (type === 'turn/end') {
      const reasonKind = event?.data?.reason?.kind ?? ''
      const aborted = reasonKind === 'error' || reasonKind === 'aborted' || reasonKind === 'interrupted'
      const receipt = pendingReceipts.get(sid)
      pendingReceipts.delete(sid)
      if (receipt && !aborted) {
        try { receipt.given() } catch {}
      }
      const modeEntry = getActiveTurnMode(sid)
      activeTurnMode.delete(sid)
      if (modeEntry && (modeEntry.mode === 'auto-relay' || modeEntry.mode === 'reply-only')) {
        const replyText = extractLastAssistantText(event)
        if (isQuietBotResult(replyText)) {
          lastQuietAtByDesk.set(modeEntry.deskId, Date.now())
          bumpRuntimeMetaRev()
        }
      }
    }
  })

  ctx.inject(['tools'], toolCtx => {
    toolCtx.effect(() => toolCtx.on('tools/pre-execute', async (exec, next) => {
      const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? ''
      const modeEntry = sid ? getActiveTurnMode(sid) : null
      if (modeEntry?.mode === 'reply-only') {
        return {
          kind: 'deny',
          reason: 'REPLY_ONLY: Wiki lint runs without tools; output only the structured JSON tidy-up plan.',
        }
      }
      if (modeEntry?.mode === 'auto-relay' && AUTO_RELAY_DENIED_TOOLS.has(exec.name)) {
        return {
          kind: 'deny',
          reason: 'AUTO_RELAY_READONLY: Background relay turns cannot dispatch workers or mutate files; summarize status and await user decision.',
        }
      }
      if (COS_TOOLS.has(exec.name)) {
        const ownerDesk = sid ? findDeskByActiveSession(registry, sid) : null
        if (!ownerDesk) {
          return {
            kind: 'deny',
            reason: 'COS_SCOPE_DENIED: Chief of Staff orchestration tools are restricted to an active Chief of Staff desk session.',
          }
        }
        if (exec.name === 'cos_dispatch') {
          const depth = getTaskBoard()?.getDispatchMeta?.(sid)?.dispatchDepth ?? 0
          if (depth >= ownerDesk.maxDispatchDepth) {
            return {
              kind: 'deny',
              reason: `nested_worker_depth_exceeded: depth ${depth + 1} exceeds host limit ${ownerDesk.maxDispatchDepth}`,
            }
          }
        }
      }
      return next()
    }), 'chief-of-staff: host tool guard')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_overview',
      description: 'Read live radar scoped strictly to the current Chief of Staff desk: needs-attention items, running workers, idle-started tasks, ready items, unconsumed inbox delta, due routines, retro candidates, and desk Wiki index.',
      isConcurrencySafe: () => true,
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(_args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        const desk = resolveTargetDesk({}, sid)
        return buildOverviewForDesk(desk.id)
      },
    }), 'chief-of-staff: cos_overview tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_dispatch',
      description: 'Dispatch a deliverable task from the current Chief of Staff desk into a fresh task-bound DSH session routed to project or desk cwd (with logical desk ownership across shifts). Pass concise context pointers in brief rather than pasting full docs.',
      parameters: {
        type: 'object',
        properties: {
          taskId: { type: 'string', description: 'Existing task id or identifier (e.g. NA-12).' },
          title: { type: 'string', description: 'Create a new task with this title when taskId is omitted.' },
          description: { type: 'string', description: 'Spec body when creating a new task.' },
          project: { type: 'string', description: 'Project id, key, or name (defaults to desk defaultProjectId).' },
          priority: { type: 'string', enum: ['urgent', 'high', 'medium', 'low', 'none'] },
          brief: { type: 'string', description: 'Concise kickoff prompt with context pointers (wiki paths, files, goal, ruled-out items).' },
          watch: { type: 'string', enum: ['inbox', 'notify'], description: 'Default inbox (coordinator-only on normal finish); notify allows single-turn relay.' },
          roleId: { type: 'string', description: 'Optional role id to assign to the worker session.' },
          useWorktree: { type: 'boolean', description: 'Launch worker in an isolated git worktree.' },
          branchName: { type: 'string', description: 'Optional branch name when useWorktree is true.' },
          modelSelection: {
            type: 'object',
            properties: {
              provider: { type: 'string' },
              model: { type: 'string' },
              reasoningEffort: { type: 'string' },
            },
            required: ['provider', 'model'],
            additionalProperties: false,
          },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return dispatchTask(args ?? {}, sid)
      },
    }), 'chief-of-staff: cos_dispatch tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_steer',
      description: 'Send a follow-up steering message to a task-bound worker session.',
      parameters: {
        type: 'object',
        properties: {
          taskId: { type: 'string', description: 'Task id or identifier.' },
          sessionId: { type: 'string', description: 'Explicit linked session id.' },
          message: { type: 'string', description: 'Follow-up instruction for the worker.' },
        },
        required: ['message'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args) {
        const tb = getTaskBoard()
        if (!tb) throw new Error('dsh-task-board service is not active')
        return tb.steerTaskSession(args ?? {})
      },
    }), 'chief-of-staff: cos_steer tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_shift',
      description: 'Rotate the current Chief of Staff desk to a fresh clean session while handing over all in-flight dispatched workers and carrying concise desk digest + Wiki index pointer.',
      parameters: {
        type: 'object',
        properties: {
          handoffNote: { type: 'string', description: 'Short handoff note for the incoming shift.' },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return shiftDesk({ handoffNote: args?.handoffNote ?? '', sendKickoff: true }, sid)
      },
    }), 'chief-of-staff: cos_shift tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_wiki',
      description: 'Read, ingest dated/commit-cited claims, or apply host-validated tidy-up plans to the current desk isolated Wiki.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['index', 'read', 'ingest', 'lint_preview', 'apply_tidy_up'] },
          page: { type: 'string', description: 'Relative markdown path under desk wiki/ (e.g. decisions/architecture.md).' },
          title: { type: 'string' },
          claim: { type: 'string' },
          date: { type: 'string', description: 'YYYY-MM-DD' },
          commitRef: { type: 'string', description: 'e.g. dsh-plugins@abc1234' },
          keep: { type: 'boolean' },
          summaryForIndex: { type: 'string' },
          expectedRev: { type: 'string' },
          ops: { type: 'array', items: { type: 'object' } },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        const desk = resolveTargetDesk({}, sid)
        switch (args?.action) {
          case 'index':
            return store.readWikiIndex(desk.id, desk.name)
          case 'read':
            return store.readWikiPage(desk.id, args.page)
          case 'ingest':
            return store.ingestWikiEntry(desk.id, args)
          case 'lint_preview':
            return runReplyOnlyWikiLint(desk)
          case 'apply_tidy_up':
            return store.applyWikiTidyUp(desk.id, { expectedRev: args.expectedRev, ops: args.ops })
          default:
            throw new Error(`Unknown cos_wiki action: ${args?.action}`)
        }
      },
    }), 'chief-of-staff: cos_wiki tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_memorial',
      description: 'Create a structured Memorial decision brief under ~/.dsh/fs/memorials/ and optionally link it to a task card for owner sign-off.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          summary: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          taskId: { type: 'string' },
        },
        required: ['title'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return createLinkedMemorial(args ?? {}, sid)
      },
    }), 'chief-of-staff: cos_memorial tool')
  })

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'GET only' }, { allow: 'GET' })
      try {
        const url = new URL(req.url || STATE_PATH, 'http://localhost')
        const deskId = url.searchParams.get('deskId') || null
        const fp = await computeStateFingerprint(deskId)
        if (matchesEtag(req.headers?.['if-none-match'], fp.etag)) {
          if (!res.writableEnded && !res.destroyed) {
            res.writeHead(304, {
              etag: fp.etag,
              'cache-control': 'no-cache',
            })
            res.end()
          }
          return
        }
        if (cachedFullState && cachedFullState.etag === fp.etag) {
          sendJson(res, 200, cachedFullState.payload, { etag: fp.etag })
          return
        }
        const full = await buildFullState(deskId, { tb: fp.tb, runtimeSnap: fp.runtimeSnap })
        const payload = { ok: true, ...full }
        cachedFullState = { etag: fp.etag, payload }
        sendJson(res, 200, payload, { etag: fp.etag })
      } catch (err) {
        sendError(res, err, 500)
      }
    },
  }), `chief-of-staff: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: DESKS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const out = await handleDesksAction(body)
        sendJson(res, 200, out)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${DESKS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ACTIVATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await activateDesk(body)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${ACTIVATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SHIFT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await shiftDesk({
          deskId: body.deskId,
          handoffNote: typeof body.handoffNote === 'string' ? body.handoffNote : '',
          sendKickoff: body.sendKickoff !== false,
        })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${SHIFT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: DISPATCH_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await ensureReady()
        const targetDesk = resolveTargetDesk(body, null, { strictDeskId: Boolean(body.deskId) })
        const result = await dispatchTask({ ...body, deskId: targetDesk.id }, targetDesk.activeSessionId)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${DISPATCH_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STEER_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const tb = getTaskBoard()
        if (!tb) throw new CosHttpError('dsh-task-board service is not active', 503, 'board_unavailable')
        const result = await tb.steerTaskSession(body)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${STEER_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: CONSUME_INBOX_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await ensureReady()
        const targetDesk = resolveTargetDesk(body, null, { strictDeskId: Boolean(body.deskId) })
        const inbox = await store.getInbox(targetDesk.id)
        const unconsumedList = inbox.filter(e => !e.consumedAt && !e.dismissedAt)
        const ids = body.all === true
          ? unconsumedList.map(e => e.id)
          : (Array.isArray(body.ids) ? body.ids.filter(id => unconsumedList.some(e => e.id === id)) : [])
        const picked = unconsumedList.filter(e => ids.includes(e.id))
        let sent = false
        let deliveredSessionId = targetDesk.activeSessionId ?? null
        if (body.sendToDesk === true && picked.length > 0) {
          if (!deliveredSessionId || !(await isSessionAlive(deliveredSessionId))) {
            const activated = await activateDesk({
              deskId: targetDesk.id,
              createNew: true,
              sendInitialBrief: false,
            })
            deliveredSessionId = activated.sessionId
          }
          const lines = picked.map(e => {
            const ref = e.identifier ?? e.taskId ?? targetDesk.id
            const titlePart = e.title ? `（${cleanSingleLine(e.title, 60)}）` : ''
            return `- ${ref}${titlePart}：${cleanSingleLine(e.summary, 140)}`
          }).join('\n')
          try {
            await ctx.sessionController.prompt({
              requestId: randomUUID(),
              sessionId: deliveredSessionId,
              mode: 'queue',
              content: [{ type: 'text', text: `请同步并汇总「${targetDesk.name}」以下任务动态，并说明是否需要我拍板：\n${lines}` }],
            }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
            sent = true
          } catch (promptErr) {
            throw new CosHttpError(promptErr?.message || 'Failed to send updates to active desk session', 502, 'prompt_failed')
          }
        }
        const next = await store.markInboxConsumed(targetDesk.id, ids, { dismiss: body.dismiss === true })
        cachedFullState = null
        sendJson(res, 200, {
          ok: true,
          deskId: targetDesk.id,
          consumed: ids.length,
          sent,
          sessionId: deliveredSessionId,
          inbox: next,
        })
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${CONSUME_INBOX_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: WIKI_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await ensureReady()
        const targetDesk = resolveTargetDesk(body, null, { strictDeskId: Boolean(body.deskId) })
        let out
        if (body.action === 'index') out = await store.readWikiIndex(targetDesk.id, targetDesk.name)
        else if (body.action === 'read') out = await store.readWikiPage(targetDesk.id, body.page)
        else if (body.action === 'ingest') out = await store.ingestWikiEntry(targetDesk.id, body)
        else if (body.action === 'lint_preview') out = await runReplyOnlyWikiLint(targetDesk)
        else if (body.action === 'apply_tidy_up') out = await store.applyWikiTidyUp(targetDesk.id, { expectedRev: body.expectedRev, ops: body.ops })
        else throw new CosHttpError(`Unsupported wiki action "${body.action ?? ''}"`, 400, 'unsupported_action')
        sendJson(res, out?.ok === false ? 409 : 200, { ok: out?.ok !== false, deskId: targetDesk.id, ...out })
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${WIKI_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: RETRO_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await ensureReady()
        const targetDesk = resolveTargetDesk(body, null, { strictDeskId: Boolean(body.deskId) })
        if (body.action === 'dismiss' && body.id) {
          const next = await store.markInboxConsumed(targetDesk.id, [body.id], { dismiss: true })
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, inbox: next })
        }
        if (body.action === 'trigger') {
          const activated = targetDesk.activeSessionId
            ? { sessionId: targetDesk.activeSessionId }
            : await activateDesk({ deskId: targetDesk.id, createNew: true })
          const ident = body.identifier || body.taskId || 'task'
          const targetSid = body.sessionId || ''
          const promptText = [
            `请对「${targetDesk.name}」席位下的任务 ${ident}${targetSid ? `（会话 ${targetSid}）` : ''} 派发一个只读复盘子代理做 Retro：`,
            '1. 通过 session_event_read / session_trace 检查卡点、失败原因与摩擦点；',
            '2. 将可复用的教训以带日期与 commit 引用的形式写入本席位 wiki/retros/ 并更新 wiki/index.md；',
            '3. 若发现值得优化的环境、规则或工具缺口，整理成具体提案发给我确认。',
          ].join('\n')
          await ctx.sessionController.prompt({
            requestId: randomUUID(),
            sessionId: activated.sessionId,
            mode: 'queue',
            content: [{ type: 'text', text: promptText }],
          }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
          if (body.id) await store.markInboxConsumed(targetDesk.id, [body.id], { dismiss: true })
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, sessionId: activated.sessionId })
        }
        if (body.action === 'enqueue') {
          const existingInbox = await store.getInbox(targetDesk.id)
          const existing = existingInbox.find(e =>
            e.kind === 'retro_candidate'
            && !e.dismissedAt
            && e.taskId === (body.taskId ?? null)
            && e.sessionId === (body.sessionId ?? null),
          )
          if (existing) return sendJson(res, 200, { ok: true, deskId: targetDesk.id, entry: existing, deduplicated: true })
          const entry = await store.appendInbox(targetDesk.id, {
            kind: 'retro_candidate',
            deskId: targetDesk.id,
            audience: 'coordinator_only',
            taskId: body.taskId ?? null,
            identifier: body.identifier ?? null,
            title: body.title ?? null,
            projectId: body.projectId ?? null,
            sessionId: body.sessionId ?? null,
            summary: body.summary || `Manual retro requested for ${body.identifier ?? body.taskId ?? 'session'}`,
            attentionReason: body.reason || 'manual',
          })
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, entry })
        }
        throw new CosHttpError(`Unsupported retro action "${body.action ?? ''}"`, 400, 'unsupported_action')
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${RETRO_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SCHEDULE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await ensureReady()
        const targetDesk = resolveTargetDesk(body, null, { strictDeskId: Boolean(body.deskId) })
        const sched = ctx.get?.('schedule')
        if (body.action === 'list') {
          if (!sched || typeof sched.list !== 'function') {
            return sendJson(res, 200, { ok: true, available: false, items: [] })
          }
          const items = await Promise.resolve(sched.list()).catch(() => [])
          return sendJson(res, 200, { ok: true, available: true, items: Array.isArray(items) ? items : (items?.items ?? []) })
        }
        if (body.action === 'register_wiki_lint' || body.action === 'register_patrol') {
          if (!sched || typeof sched.create !== 'function') {
            return sendJson(res, 501, { ok: false, code: 'schedule_unavailable', message: 'Host schedule service is unavailable' })
          }
          const isLint = body.action === 'register_wiki_lint'
          const defaultCron = isLint
            ? (targetDesk.nightlyTidyUp?.cron ?? staggeredNightlyCron(targetDesk.id))
            : staggeredNightlyCron(targetDesk.id, 9, '*')
          const cron = typeof body.cron === 'string' && body.cron.trim() ? body.cron.trim() : defaultCron
          const cwd = await resolveDeskCwd(targetDesk)
          const created = await sched.create({
            name: isLint
              ? `CoS [${targetDesk.name}] Weekly Wiki Tidy-up`
              : `CoS [${targetDesk.name}] Desk Patrol`,
            cron,
            cwd,
            prompt: isLint
              ? `Run Chief of Staff Wiki Tidy-up for desk "${targetDesk.name}" (${targetDesk.id}) using cos_wiki (action: "lint_preview") and apply safe structured updates via cos_wiki (action: "apply_tidy_up"). Reply ${BOT_QUIET_MARKER} if no owner action is needed.`
              : `Run cos_overview for desk "${targetDesk.name}" (${targetDesk.id}) to inspect blocked tasks, idle-started tasks, and due routines. If nothing requires owner action, reply exact ${BOT_QUIET_MARKER}.`,
          })
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, cron, created })
        }
        throw new CosHttpError(`Unsupported schedule action "${body.action ?? ''}"`, 400, 'unsupported_action')
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${SCHEDULE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SETTINGS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await ensureReady()
        const targetDesk = resolveTargetDesk(body, null, { strictDeskId: Boolean(body.deskId) })
        const out = await handleDesksAction({ ...body, action: 'update', deskId: targetDesk.id })
        sendJson(res, 200, out)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${SETTINGS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: MEMORIAL_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await createLinkedMemorial(body)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${MEMORIAL_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: TASK_ACTION_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await ensureReady()
        const tb = getTaskBoard()
        if (!tb) throw new CosHttpError('Task Board is unavailable', 503, 'board_unavailable')
        const targetDesk = resolveTargetDesk(body, null, { strictDeskId: Boolean(body.deskId) })
        const action = typeof body.action === 'string' ? body.action.trim() : ''
        const dismissRelatedInbox = async (taskId, sessionId, includeRetro = false) => {
          const inbox = await store.getInbox(targetDesk.id)
          const ids = inbox
            .filter(e => !e.dismissedAt
              && (includeRetro || e.kind !== 'retro_candidate')
              && ((taskId && e.taskId === taskId) || (sessionId && e.sessionId === sessionId)))
            .map(e => e.id)
          if (ids.length > 0) await store.markInboxConsumed(targetDesk.id, ids, { dismiss: true })
        }

        if (action === 'mark_done' || action === 'cancel_task' || action === 'set_stage') {
          const taskId = typeof body.taskId === 'string' ? body.taskId.trim() : ''
          if (!taskId) throw new CosHttpError('taskId is required', 400, 'invalid_task_id')
          const boardState = await tb.getState()
          const task = (boardState?.tasks ?? []).find(t => t.id === taskId)
          if (!task) throw new CosHttpError(`Task "${taskId}" not found`, 404, 'task_not_found')
          const stages = boardState?.stages ?? []
          const ownStages = stages.filter(s => s.projectId === task.projectId)
          const scopedStages = ownStages.length > 0 ? ownStages : stages.filter(s => s.projectId === null)
          let targetStage = null
          if (action === 'mark_done') targetStage = scopedStages.find(s => s.category === 'completed') ?? null
          else if (action === 'cancel_task') targetStage = scopedStages.find(s => s.category === 'cancelled') ?? null
          else {
            const statusId = typeof body.statusId === 'string' ? body.statusId.trim() : ''
            targetStage = scopedStages.find(s => s.id === statusId) ?? null
          }
          if (!targetStage) throw new CosHttpError('Target stage not found for project', 400, 'stage_not_found')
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
          bumpRuntimeMetaRev()
          cachedFullState = null
          return sendJson(res, 200, {
            ok: true,
            deskId: targetDesk.id,
            taskId: task.id,
            statusId: targetStage.id,
            stage: targetStage.name,
            category: targetStage.category,
          })
        }

        if (action === 'acknowledge') {
          const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
          const taskId = typeof body.taskId === 'string' ? body.taskId.trim() : ''
          if (!sessionId && !taskId) throw new CosHttpError('sessionId or taskId is required', 400, 'invalid_target')
          if (sessionId) tb.acknowledgeSession?.(sessionId)
          await dismissRelatedInbox(taskId || null, sessionId || null, false)
          bumpRuntimeMetaRev()
          cachedFullState = null
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, sessionId: sessionId || null, taskId: taskId || null })
        }

        if (action === 'delete_task') {
          const taskId = typeof body.taskId === 'string' ? body.taskId.trim() : ''
          if (!taskId) throw new CosHttpError('taskId is required', 400, 'invalid_task_id')
          await tb.runOp({ action: 'delete_task', taskId }, { actor: 'chief-of-staff-ui' })
          await dismissRelatedInbox(taskId, null, true)
          bumpRuntimeMetaRev()
          cachedFullState = null
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, taskId })
        }

        if (action === 'run_routine') {
          const routineId = typeof body.routineId === 'string' ? body.routineId.trim() : ''
          if (!routineId) throw new CosHttpError('routineId is required', 400, 'invalid_routine_id')
          const opRes = await tb.runOp({ action: 'run_routine', routineId }, { actor: 'chief-of-staff-ui' })
          bumpRuntimeMetaRev()
          cachedFullState = null
          return sendJson(res, 200, {
            ok: true,
            deskId: targetDesk.id,
            routineId,
            taskId: opRes?.task?.id ?? null,
            identifier: opRes?.identifier ?? null,
          })
        }

        throw new CosHttpError(`Unsupported task action "${action}"`, 400, 'unsupported_action')
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${TASK_ACTION_PATH}`)

  ctx.effect(() => () => {
    closed = true
    cachedFullState = null
    for (const timer of autoRelayTimersByDesk.values()) {
      clearTimeout(timer)
    }
    autoRelayTimersByDesk.clear()
    autoRelayReasonsByDesk.clear()
    boardUnsub?.()
    boardUnsub = null
    pendingReceipts.clear()
    activeTurnMode.clear()
    pendingTurnModesByRpcId.clear()
  }, 'chief-of-staff: cleanup')
}
