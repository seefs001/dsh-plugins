import { attachDshFsHostRuntime } from './dsh-fs.js'
import { createFacetCollector } from './facets.js'
import { MOUNT_ID, createSessionGroupsFsStore, groupsEqual } from './fs-store.js'
import { attachSessionLifecycleBus } from './session-lifecycle.js'
import {
  MAX_DESCRIPTION,
  RULE_FIELD_DEFS,
  RULE_MATCH_MODES,
  SMART_PRESETS,
  evaluateSmartGroup,
  groupUnavailableNamespaces,
  normalizeRulesList,
} from './smart-rules.js'
import { createTriageService } from './triage.js'

export const name = 'session-groups'
export const inject = ['storageDomain', 'webServer', 'connection']

export const STATE_PATH = '/session-groups/state'
export const OP_PATH = '/session-groups/op'
export const EVENTS_PATH = '/session-groups/events'
export const SMART_PATH = '/session-groups/smart'
export const SMART_OP_PATH = '/session-groups/smart/op'
export const TOOL_NAME = 'session_groups'
export const ACTIONS = ['list', 'create', 'rename', 'update_group', 'delete', 'move_group', 'add', 'add_many', 'remove', 'remove_many', 'pin']

const MAX_BODY_BYTES = 64 * 1024
const MAX_NAME = 80
const MAX_GROUPS = 200
const HEARTBEAT_MS = 25_000

export class OpError extends Error {
  constructor(message) {
    super(message)
    this.name = 'OpError'
  }
}

const isId = v => typeof v === 'string' && v.length > 0 && v.length <= 200

function normalizeDescription(value) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new OpError('description must be a string')
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, MAX_DESCRIPTION)
}

export function normalizeState(raw) {
  if (raw === null || typeof raw !== 'object' || !Array.isArray(raw.groups)) {
    throw new TypeError('session groups state must be an object with a groups array')
  }
  const seenGroups = new Set()
  const seenSessions = new Set()
  const groups = []
  for (const g of raw.groups) {
    if (g === null || typeof g !== 'object' || !isId(g.id) || seenGroups.has(g.id)) continue
    seenGroups.add(g.id)
    const isSmart = g.kind === 'smart'
    const label = typeof g.name === 'string' && g.name.trim() ? g.name.trim().slice(0, MAX_NAME) : 'Group'
    const description = typeof g.description === 'string'
      ? g.description.replace(/[\r\n]+/g, ' ').trim().slice(0, MAX_DESCRIPTION)
      : ''
    if (isSmart) {
      const checked = normalizeRulesList(Array.isArray(g.rules) ? g.rules : [])
      if (!checked.ok) continue
      const ruleMatch = g.ruleMatch === 'any' ? 'any' : 'all'
      groups.push({
        id: g.id,
        name: label,
        kind: 'smart',
        ...(description ? { description } : {}),
        ruleMatch,
        rules: checked.exprs,
        sessionIds: [],
        pinned: [],
      })
      continue
    }
    const sessionIds = []
    for (const id of Array.isArray(g.sessionIds) ? g.sessionIds : []) {
      if (isId(id) && !seenSessions.has(id)) { seenSessions.add(id); sessionIds.push(id) }
    }
    const members = new Set(sessionIds)
    const pinned = [...new Set(Array.isArray(g.pinned) ? g.pinned : [])].filter(id => members.has(id))
    const autoAssign = g.autoAssign === true
    groups.push({
      id: g.id,
      name: label,
      kind: 'manual',
      ...(description ? { description } : {}),
      ...(autoAssign ? { autoAssign: true } : {}),
      sessionIds,
      pinned,
    })
  }
  return { version: 1, groups }
}

export const STATE_SCHEMA = {
  parse: normalizeState,
  safeParse(value) {
    try { return { success: true, data: normalizeState(value) } } catch (error) { return { success: false, error } }
  },
}

export const DOMAIN_SPEC = {
  name: 'session_groups',
  version: 1,
  global: { schema: STATE_SCHEMA, initial: { version: 1, groups: [] } },
  tables: {},
}

const newGroupId = () => `g_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

function requireName(value) {
  const label = typeof value === 'string' ? value.trim() : ''
  if (!label) throw new OpError('name must be a non-empty string')
  return label.slice(0, MAX_NAME)
}

function requireGroup(state, groupId) {
  const group = state.groups.find(g => g.id === groupId)
  if (!group) throw new OpError(`group "${groupId}" does not exist`)
  return group
}

function requireManualGroup(state, groupId) {
  const group = requireGroup(state, groupId)
  if (group.kind === 'smart') throw new OpError('smart groups compute members dynamically and cannot hold manual sessions')
  return group
}

function requireSession(value) {
  if (!isId(value)) throw new OpError('sessionId must be a non-empty string')
  return value
}

function requireSessions(ids) {
  if (!Array.isArray(ids) || ids.length === 0) throw new OpError('sessionIds must be a non-empty array')
  return new Set(ids.map(requireSession))
}

function withoutSessions(groups, ids) {
  let changed = false
  const next = groups.map(g => {
    if (g.kind === 'smart' || !g.sessionIds.some(id => ids.has(id))) return g
    changed = true
    return { ...g, sessionIds: g.sessionIds.filter(id => !ids.has(id)), pinned: g.pinned.filter(id => !ids.has(id)) }
  })
  return changed ? next : groups
}

function diffGroupChange(before, after) {
  const changes = {}
  if (before.name !== after.name) changes.name = { from: before.name, to: after.name }
  if ((before.description ?? '') !== (after.description ?? '')) {
    changes.description = { from: before.description ?? '', to: after.description ?? '' }
  }
  if (before.kind === 'smart') {
    if (before.ruleMatch !== after.ruleMatch) {
      changes.ruleMatch = { from: before.ruleMatch, to: after.ruleMatch }
    }
    const prevRules = before.rules ?? []
    const nextRules = after.rules ?? []
    const prevSet = new Set(prevRules)
    const nextSet = new Set(nextRules)
    const added = nextRules.filter(r => !prevSet.has(r))
    const removed = prevRules.filter(r => !nextSet.has(r))
    if (added.length > 0 || removed.length > 0 || prevRules.length !== nextRules.length) {
      changes.rules = { beforeCount: prevRules.length, afterCount: nextRules.length, added, removed }
    }
  } else {
    if (Boolean(before.autoAssign) !== Boolean(after.autoAssign)) {
      changes.autoAssign = { from: Boolean(before.autoAssign), to: Boolean(after.autoAssign) }
    }
    const count = after.sessionIds?.length ?? 0
    changes.members = { beforeCount: count, afterCount: count, delta: 0 }
  }
  return changes
}

export function applyOp(state, op) {
  const action = op?.action
  switch (action) {
    case 'list':
      return { state, result: {} }
    case 'create': {
      if (state.groups.length >= MAX_GROUPS) throw new OpError(`at most ${MAX_GROUPS} groups`)
      const kind = op.kind === 'smart' ? 'smart' : 'manual'
      const description = normalizeDescription(op.description)
      if (kind === 'smart') {
        if (op.sessionId !== undefined || op.sessionIds !== undefined) {
          throw new OpError('smart groups do not accept manual sessionIds')
        }
        const ruleMatch = op.ruleMatch === undefined ? 'all' : op.ruleMatch
        if (!RULE_MATCH_MODES.includes(ruleMatch)) throw new OpError('ruleMatch must be "all" or "any"')
        const checked = normalizeRulesList(op.rules)
        if (!checked.ok) throw new OpError(checked.error)
        const group = {
          id: newGroupId(),
          name: requireName(op.name),
          kind: 'smart',
          ...(description ? { description } : {}),
          ruleMatch,
          rules: checked.exprs,
          sessionIds: [],
          pinned: [],
        }
        return { state: { ...state, groups: [...state.groups, group] }, result: { groupId: group.id } }
      }
      const autoAssign = op.autoAssign === true
      const group = {
        id: newGroupId(),
        name: requireName(op.name),
        kind: 'manual',
        ...(description ? { description } : {}),
        ...(autoAssign ? { autoAssign: true } : {}),
        sessionIds: [],
        pinned: [],
      }
      let groups = state.groups
      if (op.sessionId !== undefined) {
        const sessionId = requireSession(op.sessionId)
        groups = withoutSessions(groups, new Set([sessionId]))
        group.sessionIds.push(sessionId)
      } else if (op.sessionIds !== undefined) {
        if (!Array.isArray(op.sessionIds)) throw new OpError('sessionIds must be an array')
        const incoming = new Set(op.sessionIds.map(requireSession))
        groups = withoutSessions(groups, incoming)
        group.sessionIds.push(...incoming)
      }
      return { state: { ...state, groups: [...groups, group] }, result: { groupId: group.id } }
    }
    case 'rename': {
      const group = requireGroup(state, op.groupId)
      const label = requireName(op.name)
      if (group.name === label) return { state, result: {} }
      return { state: { ...state, groups: state.groups.map(g => g === group ? { ...g, name: label } : g) }, result: {} }
    }
    case 'update_group': {
      const group = requireGroup(state, op.groupId)
      const isSmart = group.kind === 'smart'
      const next = { ...group }
      if (op.name !== undefined) next.name = requireName(op.name)
      if (op.description !== undefined) {
        const desc = normalizeDescription(op.description)
        if (desc) next.description = desc
        else delete next.description
      }
      if (isSmart) {
        if (op.ruleMatch !== undefined) {
          if (!RULE_MATCH_MODES.includes(op.ruleMatch)) throw new OpError('ruleMatch must be "all" or "any"')
          next.ruleMatch = op.ruleMatch
        }
        if (op.rules !== undefined) {
          const checked = normalizeRulesList(op.rules)
          if (!checked.ok) throw new OpError(checked.error)
          next.rules = checked.exprs
        }
      } else if (op.autoAssign !== undefined) {
        if (typeof op.autoAssign !== 'boolean') throw new OpError('autoAssign must be a boolean')
        if (op.autoAssign) next.autoAssign = true
        else delete next.autoAssign
      }
      const changes = diffGroupChange(group, next)
      return { state: { ...state, groups: state.groups.map(g => g === group ? next : g) }, result: { groupId: next.id, changes } }
    }
    case 'delete': {
      const group = requireGroup(state, op.groupId)
      return { state: { ...state, groups: state.groups.filter(g => g !== group) }, result: {} }
    }
    case 'move_group': {
      const group = requireGroup(state, op.groupId)
      if (op.beforeGroupId !== undefined && op.beforeGroupId !== null) requireGroup(state, op.beforeGroupId)
      if (op.beforeGroupId === group.id) return { state, result: {} }
      const rest = state.groups.filter(g => g !== group)
      const at = op.beforeGroupId ? rest.findIndex(g => g.id === op.beforeGroupId) : rest.length
      rest.splice(at, 0, group)
      return { state: { ...state, groups: rest }, result: {} }
    }
    case 'add':
    case 'add_many': {
      const group = requireManualGroup(state, op.groupId)
      const moving = action === 'add' ? new Set([requireSession(op.sessionId)]) : requireSessions(op.sessionIds)
      for (const id of group.sessionIds) moving.delete(id)
      if (!moving.size) return { state, result: {} }
      const groups = withoutSessions(state.groups, moving)
        .map(g => g.id === group.id ? { ...g, sessionIds: [...g.sessionIds, ...moving] } : g)
      return { state: { ...state, groups }, result: {} }
    }
    case 'remove':
    case 'remove_many': {
      const ids = action === 'remove' ? new Set([requireSession(op.sessionId)]) : requireSessions(op.sessionIds)
      const groups = withoutSessions(state.groups, ids)
      return { state: groups === state.groups ? state : { ...state, groups }, result: {} }
    }
    case 'pin': {
      const sessionId = requireSession(op.sessionId)
      if (typeof op.pinned !== 'boolean') throw new OpError('pinned must be a boolean')
      const group = state.groups.find(g => g.kind !== 'smart' && g.sessionIds.includes(sessionId))
      if (!group) throw new OpError(`session "${sessionId}" is not in any group`)
      const isPinned = group.pinned.includes(sessionId)
      if (isPinned === op.pinned) return { state, result: {} }
      const pinned = op.pinned ? [sessionId, ...group.pinned] : group.pinned.filter(id => id !== sessionId)
      return { state: { ...state, groups: state.groups.map(g => g === group ? { ...g, pinned } : g) }, result: {} }
    }
    default:
      throw new OpError(`action must be one of ${ACTIONS.join(', ')}`)
  }
}

function diffManualMembership(prevGroups, nextGroups) {
  const prevOwner = new Map()
  const nextOwner = new Map()
  const prevGroupIds = new Set()
  const nextGroupIds = new Set()
  for (const g of prevGroups ?? []) {
    prevGroupIds.add(g.id)
    if (g.kind === 'smart') continue
    for (const sid of g.sessionIds ?? []) prevOwner.set(sid, g.id)
  }
  for (const g of nextGroups ?? []) {
    nextGroupIds.add(g.id)
    if (g.kind === 'smart') continue
    for (const sid of g.sessionIds ?? []) nextOwner.set(sid, g.id)
  }
  const added = []
  const removed = []
  for (const [sid, gid] of nextOwner) {
    if (prevOwner.get(sid) !== gid) added.push(sid)
  }
  for (const [sid, gid] of prevOwner) {
    const nextGid = nextOwner.get(sid)
    if (nextGid === undefined || nextGid !== gid) {
      removed.push({ sessionId: sid, fromGroupId: gid })
    }
  }
  const deletedGroupIds = [...prevGroupIds].filter(id => !nextGroupIds.has(id))
  return { added, removed, deletedGroupIds }
}

function sendJson(res, status, payload, headers = {}) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(JSON.stringify(payload))
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function openDomain(ctx) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(DOMAIN_SPEC)
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

const TOOL_DESCRIPTION = [
  'Manage the user\'s custom manual and smart rule-based session groups shown in the "Session groups" panel of the Web UI.',
  'A session belongs to at most one manual group; smart groups evaluate dynamic cross-plugin rules without moving manual members.',
  'Actions: list; create {name, kind?, description?, autoAssign?, ruleMatch?, rules?, sessionId?, sessionIds?}; rename {groupId, name};',
  'update_group {groupId, name?, description?, autoAssign?, ruleMatch?, rules?}; delete {groupId}; move_group {groupId, beforeGroupId?};',
  'add {groupId, sessionId}; add_many {groupId, sessionIds}; remove {sessionId}; remove_many {sessionIds}; pin {sessionId, pinned}.',
].join(' ')

export function apply(ctx, config) {
  let closed = false
  let tail = Promise.resolve()
  let openDomainRef = null
  let smartRev = 1
  const enableDshFs = Boolean(process.env.DSH_HOME?.trim())
    || typeof ctx?.on === 'function'
    || Boolean(ctx?.connection)
  const bus = enableDshFs ? attachDshFsHostRuntime(ctx) : null

  const enqueue = fn => {
    const task = tail.then(fn)
    tail = task.catch(() => {})
    return task
  }

  const streams = new Set()
  const broadcast = state => {
    if (streams.size === 0) return
    const frame = `data: ${JSON.stringify({ ...state, smartRev })}\n\n`
    for (const res of streams) {
      if (res.destroyed || res.writableEnded) { streams.delete(res); continue }
      try {
        if (res.writableLength > 1024 * 1024) { res.end(); streams.delete(res) }
        else res.write(frame)
      } catch {
        streams.delete(res)
      }
    }
  }

  const notifySmartChanged = () => {
    smartRev += 1
    if (openDomainRef) broadcast(openDomainRef.global.get())
  }

  const pendingAttentionBySession = new Map()
  let lifecycleRef = null
  const resolveAttentionKind = payload => {
    const intentKind = payload?.request?.questions?.[0]?.intent?.kind
    if (intentKind === 'plan' || intentKind === 'plan-review') return 'plan'
    if (payload?.kind === 'approval' || payload?.kind === 'question' || payload?.kind === 'plan') return payload.kind
    return null
  }
  const getPendingKind = sessionId => {
    const items = pendingAttentionBySession.get(sessionId)
    if (items && items.size > 0) {
      let latest = null
      for (const kind of items.values()) latest = kind
      return latest
    }
    const fallback = lifecycleRef?.getAttention?.(sessionId)
    if (!fallback) return null
    return fallback.kind === 'approval' || fallback.kind === 'question' || fallback.kind === 'plan'
      ? fallback.kind
      : null
  }

  const facetCollector = createFacetCollector(ctx, bus, { getPendingKind })

  const run = op => enqueue(async () => {
    if (closed) throw new OpError('session groups are unloading')
    const domain = await ready
    const current = domain.global.get()
    const { state, result } = applyOp(current, op)
    if (state !== current) {
      await domain.global.set(state)
      if (!op?._fromAi) {
        const diff = diffManualMembership(current.groups, state.groups)
        if (diff.added.length || diff.removed.length || diff.deletedGroupIds.length) {
          void triage.recordManualChanges(diff).catch(() => {})
        }
      }
      if (fsStore && !closed) {
        try {
          await fsStore.syncToDisk(state)
        } catch (error) {
          ctx.logger?.warn?.(`session-groups: DSH-FS sync failed: ${error?.message ?? error}`)
        }
      }
      smartRev += 1
      broadcast(state)
    }
    if (op?.action === 'update_group' && result?.changes) {
      const beforeGroup = current.groups.find(g => g.id === op.groupId)
      const afterGroup = state.groups.find(g => g.id === op.groupId)
      if (beforeGroup?.kind === 'smart' && afterGroup?.kind === 'smart') {
        try {
          const facetData = await facetCollector.collect(false)
          const groupedIds = new Set()
          for (const g of state.groups) {
            if (g.kind !== 'smart') for (const id of g.sessionIds) groupedIds.add(id)
          }
          const nowMs = Date.now()
          const prevMatched = evaluateSmartGroup(beforeGroup, facetData.sessions, facetData.facetsBySession, groupedIds, nowMs)
          const nextMatched = evaluateSmartGroup(afterGroup, facetData.sessions, facetData.facetsBySession, groupedIds, nowMs)
          const prevSet = new Set(prevMatched)
          const nextSet = new Set(nextMatched)
          result.changes.members = {
            beforeCount: prevMatched.length,
            afterCount: nextMatched.length,
            addedCount: nextMatched.filter(id => !prevSet.has(id)).length,
            removedCount: prevMatched.filter(id => !nextSet.has(id)).length,
          }
        } catch {}
      }
    }
    return { ...result, groups: state.groups }
  })

  const triage = createTriageService(ctx, {
    initialConfig: config,
    getGroups: () => openDomainRef?.global?.get?.()?.groups ?? [],
    applyManualOp: op => run(op),
    collectFacets: force => facetCollector.collect(force),
    onStateChange: notifySmartChanged,
  })

  const fsStore = enableDshFs
    ? createSessionGroupsFsStore({
        bus,
        logger: ctx.logger,
        getState: () => openDomainRef?.global?.get?.() ?? { version: 1, groups: [] },
        applyExternalState: async (nextState, meta = {}) => {
          if (closed || !openDomainRef) return
          const current = openDomainRef.global.get()
          if (!groupsEqual(current.groups, nextState.groups)) {
            await openDomainRef.global.set(nextState)
            const diff = diffManualMembership(current.groups, nextState.groups)
            if (diff.added.length || diff.removed.length || diff.deletedGroupIds.length) {
              void triage.recordManualChanges(diff).catch(() => {})
            }
            smartRev += 1
            broadcast(nextState)
          }
          bus?.emitChange?.({ mount: MOUNT_ID, rev: meta.rev, ...(meta.path ? { path: meta.path } : {}) })
        },
        enqueue,
      })
    : null

  const ready = openDomain(ctx).then(async domain => {
    openDomainRef = domain
    if (fsStore && !closed) {
      try {
        const synced = await fsStore.init(domain.global.get())
        if (!closed && synced && !groupsEqual(domain.global.get().groups, synced.groups)) {
          await domain.global.set(synced)
          broadcast(synced)
        }
      } catch (error) {
        ctx.logger?.warn?.(`session-groups: DSH-FS init failed: ${error?.message ?? error}`)
      }
    }
    return domain
  })
  ready.catch(error => ctx.logger?.warn?.(`session-groups: cannot open storage: ${error?.message ?? error}`))

  ctx.on('workspace/session-deleted', request => {
    const ids = (Array.isArray(request?.sessionIds) ? request.sessionIds : []).filter(id => typeof id === 'string' && id.trim())
    if (ids.length === 0 || closed) return
    void run({ action: 'remove_many', sessionIds: ids }).catch(() => {})
  })

  const buildSmartSnapshot = async (force = false) => {
    await tail
    const domain = await ready
    const groups = domain.global.get().groups
    const [facetData, triageSnap] = await Promise.all([
      facetCollector.collect(force),
      triage.getSnapshot(),
    ])
    const groupedIds = new Set()
    for (const g of groups) {
      if (g.kind !== 'smart') for (const id of g.sessionIds) groupedIds.add(id)
    }
    const matchesByGroup = {}
    const unavailableByGroup = {}
    const nowMs = Date.now()
    for (const g of groups) {
      if (g.kind !== 'smart') continue
      matchesByGroup[g.id] = evaluateSmartGroup(g, facetData.sessions, facetData.facetsBySession, groupedIds, nowMs)
      const missing = groupUnavailableNamespaces(g, facetData.availableNamespaces)
      if (missing.length > 0) unavailableByGroup[g.id] = missing
    }
    return {
      matchesByGroup,
      unavailableByGroup,
      facetsBySession: facetData.facetsBySession,
      availableNamespaces: facetData.availableNamespaces,
      catalog: facetData.catalog,
      fieldDefs: RULE_FIELD_DEFS,
      presets: SMART_PRESETS,
      suggestions: triageSnap.suggestions,
      triageBySession: triageSnap.triageBySession,
      settings: triageSnap.settings,
      smartRev,
    }
  }

  const applyPlan = async items => {
    if (!Array.isArray(items) || items.length === 0) throw new OpError('items must be a non-empty array')
    const byExisting = new Map()
    const byProposed = new Map()
    const metaBySid = new Map()
    for (const raw of items) {
      const sid = requireSession(raw?.sessionId)
      const targetGroupId = typeof raw?.targetGroupId === 'string' ? raw.targetGroupId.trim() : ''
      const proposedGroupName = typeof raw?.proposedGroupName === 'string' ? raw.proposedGroupName.trim().slice(0, MAX_NAME) : ''
      if (targetGroupId) {
        if (!byExisting.has(targetGroupId)) byExisting.set(targetGroupId, [])
        byExisting.get(targetGroupId).push(sid)
      } else if (proposedGroupName) {
        if (!byProposed.has(proposedGroupName)) byProposed.set(proposedGroupName, [])
        byProposed.get(proposedGroupName).push(sid)
      } else {
        continue
      }
      const rawConf = raw?.confidence
      const conf = typeof rawConf === 'number'
        ? (Number.isFinite(rawConf) ? rawConf : 0)
        : (typeof rawConf === 'string' && rawConf.trim() !== '' && Number.isFinite(Number(rawConf)) ? Number(rawConf) : 0)
      metaBySid.set(sid, {
        reason: typeof raw?.reason === 'string' ? raw.reason : '',
        confidence: conf,
      })
    }

    const aiEntries = []
    const createdGroupIds = []
    const appliedSessionIds = []

    for (const [groupId, sessionIds] of byExisting) {
      await run({ action: 'add_many', groupId, sessionIds, _fromAi: true })
      for (const sid of sessionIds) {
        appliedSessionIds.push(sid)
        aiEntries.push({ sessionId: sid, groupId, ...metaBySid.get(sid) })
      }
    }
    for (const [groupName, sessionIds] of byProposed) {
      const created = await run({ action: 'create', name: groupName, sessionIds, _fromAi: true })
      createdGroupIds.push(created.groupId)
      for (const sid of sessionIds) {
        appliedSessionIds.push(sid)
        aiEntries.push({ sessionId: sid, groupId: created.groupId, ...metaBySid.get(sid) })
      }
    }

    if (aiEntries.length > 0) {
      await triage.markAiAssignments(aiEntries)
      notifySmartChanged()
    }
    const domain = await ready
    return {
      groups: domain.global.get().groups,
      appliedCount: appliedSessionIds.length,
      appliedSessionIds,
      createdGroupIds,
    }
  }

  const lifecycle = attachSessionLifecycleBus(ctx)
  lifecycleRef = lifecycle
  lifecycle.on('attention/open', payload => {
    const sid = typeof payload?.sessionId === 'string' ? payload.sessionId : ''
    const kind = resolveAttentionKind(payload)
    if (!sid || !kind) return
    const key = typeof payload?.key === 'string' && payload.key ? payload.key : kind
    let map = pendingAttentionBySession.get(sid)
    if (!map) {
      map = new Map()
      pendingAttentionBySession.set(sid, map)
    }
    map.set(key, kind)
    facetCollector.invalidate()
    notifySmartChanged()
  })
  lifecycle.on('attention/close', payload => {
    const sid = typeof payload?.sessionId === 'string' ? payload.sessionId : ''
    if (!sid) return
    const map = pendingAttentionBySession.get(sid)
    if (!map) return
    const key = typeof payload?.key === 'string' ? payload.key : ''
    if (key) map.delete(key)
    if (!key || map.size === 0 || payload?.remaining === 0) pendingAttentionBySession.delete(sid)
    facetCollector.invalidate()
    notifySmartChanged()
  })
  lifecycle.on('agent/disposed', ({ sessionId }) => {
    if (typeof sessionId === 'string' && pendingAttentionBySession.delete(sessionId)) {
      facetCollector.invalidate()
      notifySmartChanged()
    }
  })
  lifecycle.on('turn/end', ({ sessionId }) => {
    if (typeof sessionId === 'string' && sessionId) {
      triage.scheduleSessionTriage(sessionId)
    }
  })
  lifecycle.on('session/archived', ({ sessionIds }) => {
    if (sessionIds.length > 0) {
      for (const sid of sessionIds) pendingAttentionBySession.delete(sid)
      facetCollector.invalidate()
      void triage.cleanupArchivedSessions(sessionIds).catch(() => {})
    }
  })

  ctx.effect(() => async () => {
    closed = true
    lifecycle.dispose()
    pendingAttentionBySession.clear()
    facetCollector.dispose()
    fsStore?.dispose()
    await triage.dispose()
    await tail
    const domain = await ready.catch(() => null)
    openDomainRef = null
    await domain?.close()
  }, 'session-groups: storage domain')

  const rejected = (res, peer) => {
    if (peer?.principal?.kind === 'owner') return false
    res.statusCode = peer === undefined ? 401 : 403
    res.end()
    return true
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      try {
        await tail
        const domain = await ready
        sendJson(res, 200, { groups: domain.global.get().groups, smartRev })
      } catch (error) {
        sendJson(res, 503, { message: `storage unavailable: ${error?.message ?? error}` })
      }
    },
  }), `session-groups: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OP_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
      const raw = await readBody(req)
      if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
      let op = null
      try { op = JSON.parse(raw) } catch {}
      try {
        sendJson(res, 200, await run(op))
      } catch (error) {
        sendJson(res, error instanceof OpError ? 400 : 500, { message: error?.message ?? String(error) })
      }
    },
  }), `session-groups: POST ${OP_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SMART_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      try {
        const force = String(req.url ?? '').includes('force=1')
        sendJson(res, 200, await buildSmartSnapshot(force))
      } catch (error) {
        sendJson(res, 503, { message: `smart snapshot unavailable: ${error?.message ?? error}` })
      }
    },
  }), `session-groups: GET ${SMART_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SMART_OP_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
      const raw = await readBody(req)
      if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
      let op = null
      try { op = JSON.parse(raw) } catch {}
      const ac = new AbortController()
      const onClose = () => { if (!res.writableEnded) ac.abort() }
      res.on('close', onClose)
      try {
        switch (op?.action) {
          case 'snapshot':
            sendJson(res, 200, await buildSmartSnapshot(Boolean(op.force)))
            break
          case 'organize':
            sendJson(res, 200, await triage.organizeUngrouped({
              sessionIds: op.sessionIds,
              allowNewGroups: op.allowNewGroups !== false,
              locale: op.locale,
              signal: ac.signal,
            }))
            break
          case 'apply_plan':
            sendJson(res, 200, await applyPlan(op.items))
            break
          case 'dismiss_suggestion':
            sendJson(res, 200, await triage.dismissSuggestions({
              sessionIds: op.sessionIds,
              recordRejection: op.recordRejection !== false,
            }))
            break
          case 'unlock_manual':
            sendJson(res, 200, await triage.unlockSession(op.sessionId))
            break
          case 'get_settings':
            sendJson(res, 200, await triage.getSettingsWithCatalog())
            break
          case 'save_settings':
            // external: cordis configEditor.edit reconciles this plugin; avoid awaiting in disposal tail
            sendJson(res, 200, await triage.saveSettings(op, ac.signal))
            break
          case 'preview_smart_rules': {
            const ruleMatch = op.ruleMatch === 'any' ? 'any' : 'all'
            const checked = normalizeRulesList(Array.isArray(op.rules) ? op.rules : [])
            if (!checked.ok) {
              sendJson(res, 200, { ok: false, error: checked.error })
              break
            }
            await tail
            const domain = await ready
            const groups = domain.global.get().groups
            const facetData = await facetCollector.collect(false)
            const groupedIds = new Set()
            for (const g of groups) {
              if (g.kind !== 'smart') for (const id of g.sessionIds) groupedIds.add(id)
            }
            const nowMs = Date.now()
            const nextMatched = evaluateSmartGroup({ kind: 'smart', ruleMatch, rules: checked.exprs }, facetData.sessions, facetData.facetsBySession, groupedIds, nowMs)
            const existing = typeof op.groupId === 'string' && op.groupId
              ? groups.find(g => g.id === op.groupId && g.kind === 'smart')
              : null
            const prevMatched = existing
              ? evaluateSmartGroup(existing, facetData.sessions, facetData.facetsBySession, groupedIds, nowMs)
              : []
            const prevSet = new Set(prevMatched)
            const nextSet = new Set(nextMatched)
            const sessionById = new Map(facetData.sessions.map(s => [s.id, s]))
            const titleOf = id => {
              const s = sessionById.get(id)
              return { id, title: s?.displayTitle || s?.title || '' }
            }
            const added = nextMatched.filter(id => !prevSet.has(id)).map(titleOf)
            const removed = prevMatched.filter(id => !nextSet.has(id)).map(titleOf)
            sendJson(res, 200, {
              ok: true,
              prevCount: prevMatched.length,
              nextCount: nextMatched.length,
              addedTotal: added.length,
              removedTotal: removed.length,
              added: added.slice(0, 8),
              removed: removed.slice(0, 8),
            })
            break
          }
          case 'create_preset': {
            const preset = SMART_PRESETS.find(p => p.id === op.presetId)
            if (!preset) throw new OpError(`unknown preset "${op.presetId}"`)
            const isZh = String(op.locale || '').startsWith('zh')
            const created = await run({
              action: 'create',
              kind: 'smart',
              name: typeof op.name === 'string' && op.name.trim() ? op.name.trim() : (isZh ? preset.nameZh : preset.nameEn),
              description: isZh ? preset.descriptionZh : preset.descriptionEn,
              ruleMatch: preset.ruleMatch,
              rules: preset.rules,
            })
            sendJson(res, 200, { ...created, smart: await buildSmartSnapshot(true) })
            break
          }
          default:
            throw new OpError('unknown smart action')
        }
      } catch (error) {
        sendJson(res, error instanceof OpError ? 400 : 500, { message: error?.message ?? String(error) })
      } finally {
        res.off('close', onClose)
      }
    },
  }), `session-groups: POST ${SMART_OP_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: EVENTS_PATH,
    handler: async (req, res, peer) => {
      if (rejected(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
      let domain
      try { domain = await ready } catch (error) {
        return sendJson(res, 503, { message: `storage unavailable: ${error?.message ?? error}` })
      }
      if (res.destroyed) return
      if (closed) return sendJson(res, 503, { message: 'session groups are unloading' })
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-store',
        connection: 'keep-alive',
        'x-accel-buffering': 'no',
      })
      res.write(`retry: 3000\ndata: ${JSON.stringify({ ...domain.global.get(), smartRev })}\n\n`)
      streams.add(res)
      let heartbeat = null
      const drop = () => { clearInterval(heartbeat); streams.delete(res) }
      heartbeat = setInterval(() => {
        if (res.destroyed || res.writableEnded) { drop(); return }
        res.write(': ping\n\n')
      }, HEARTBEAT_MS)
      heartbeat.unref?.()
      res.once('close', drop)
    },
  }), `session-groups: GET ${EVENTS_PATH}`)

  ctx.effect(() => () => {
    for (const res of streams) res.end()
    streams.clear()
  }, 'session-groups: close event streams')

  ctx.inject(['tools'], toolCtx => {
    toolCtx.effect(() => toolCtx.tools.register({
      name: TOOL_NAME,
      host: 'independent',
      description: TOOL_DESCRIPTION,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ACTIONS, description: 'Operation to perform.' },
          groupId: { type: 'string', description: 'Target group id (from list).' },
          beforeGroupId: { type: 'string', description: 'move_group: place before this group; omit to move last.' },
          name: { type: 'string', description: 'create/rename/update_group: group name.' },
          kind: { type: 'string', enum: ['manual', 'smart'], description: 'create: manual (default) or smart rule-based group.' },
          description: { type: 'string', description: 'create/update_group: optional description or AI triage hint (<=200 chars).' },
          autoAssign: { type: 'boolean', description: 'create/update_group: allow high-confidence AI auto-assignment for this manual group.' },
          ruleMatch: { type: 'string', enum: RULE_MATCH_MODES, description: 'create/update_group (smart): match all or any rule.' },
          rules: { type: 'array', items: { type: 'string' }, description: 'create/update_group (smart): rule expressions "<field> <op> <value>".' },
          sessionId: { type: 'string', description: 'Session id for add/remove/pin, or the first member for manual create.' },
          sessionIds: { type: 'array', items: { type: 'string' }, description: 'Session ids for add_many, remove_many or manual create.' },
          pinned: { type: 'boolean', description: 'pin: true to pin, false to unpin.' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args) {
        return await run(args)
      },
    }), `session-groups: ${TOOL_NAME} tool`)
  })
}
