import { mkdir } from 'node:fs/promises'
import {
  BOT_QUIET_MARKER,
  evaluateAutoShiftTrigger,
  findDeskById,
  LOOP_ID_RE,
  LOOP_MAX_DISPATCHES_CAP,
  LOOP_MODES,
  LOOP_SHIFT_MAX_EVENTS_CAP,
  LOOP_SHIFT_MAX_RUNS_CAP,
  LOOP_SHIFT_MIN_EVENTS,
  loopScheduleKey,
  MAX_DESK_LOOPS,
  normalizeAutoShift,
  normalizeDeskLoop,
  normalizeLoopAllowedEngines,
  normalizeLoopAllowedProjects,
  normalizeScheduleIds,
  sanitizeDispatchGrant,
  SCHEDULE_KEY_RE,
  slugifyDeskId,
  TURN_MODE_TTL_MS,
} from '../state.js'
import {
  cleanOptStr,
  CosHttpError,
  parseLoopAllowedEnginesStrict,
  parseLoopAllowedProjectsStrict,
  parseScheduleTimingInput,
  summarizeScheduleTiming,
} from './parsers.js'

export function registerCosSchedulesLoops(cosRt) {
  const { store, ctx, inFlightAutoShiftByDesk } = cosRt

  const resolveDeskCwd = async desk => {
    if (desk.cwd) return desk.cwd
    if (desk.scope === 'projects' && desk.projectIds.length > 0) {
      const tb = cosRt.getTaskBoard()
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

  const resolveScheduleTimeZone = raw => {
    const candidate = typeof raw === 'string' && raw.trim()
      ? raw.trim()
      : (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
    return candidate === 'UTC' || candidate.includes('/') ? candidate : 'UTC'
  }

  const listHostSchedules = async sched => {
    if (!sched) return []
    if (typeof sched.catalog === 'function') {
      const items = await Promise.resolve(sched.catalog()).catch(() => [])
      return Array.isArray(items) ? items : []
    }
    if (typeof sched.list === 'function') {
      const res = await Promise.resolve(sched.list({ limit: 500, offset: 0 })).catch(() => null)
      return Array.isArray(res) ? res : (Array.isArray(res?.items) ? res.items : [])
    }
    return []
  }

  const findDeskSchedule = (items, deskId, kind) => {
    const deskMarker = `(${deskId})`
    const toolMarker = kind === 'wiki_lint' ? 'cos_wiki' : 'cos_overview'
    return items.find(item => {
      const prompt = typeof item?.prompt === 'string' ? item.prompt : ''
      return prompt.includes(deskMarker) && prompt.includes(toolMarker)
    }) ?? null
  }

  const formatHostScheduleEntry = (item, key = null, loopId = null) => ({
    id: item.id,
    key: key || null,
    ...(loopId ? { loopId } : {}),
    title: typeof item.title === 'string' ? item.title : '',
    kind: typeof item.kind === 'string' ? item.kind : null,
    status: typeof item.status === 'string' ? item.status : 'active',
    active: item.status === 'active',
    timing: summarizeScheduleTiming(item),
    nextRunAt: item.status === 'active' ? (item.scheduledAt ?? null) : null,
    scheduledAt: item.scheduledAt ?? null,
    targetKind: item.target?.kind ?? null,
    targetSessionId: item.target?.sessionId ?? null,
    lastDelivery: item.lastDelivery && typeof item.lastDelivery === 'object'
      ? {
          scheduledAt: item.lastDelivery.scheduledAt ?? null,
          deliveredAt: item.lastDelivery.deliveredAt ?? null,
          messageId: item.lastDelivery.messageId ?? null,
          targetSessionId: item.lastDelivery.targetSessionId ?? null,
        }
      : null,
    executionActive: item.executionActive === true,
    updatedAt: item.updatedAt ?? null,
    tracked: Boolean(key || loopId),
  })

  const collectDeskSchedules = async (desk, preloadedItems = null) => {
    const sched = ctx.get?.('schedule')
    if (!sched || !desk) return { available: false, items: [] }
    const allItems = Array.isArray(preloadedItems) ? preloadedItems : await listHostSchedules(sched)
    const byId = new Map()
    for (const item of allItems) {
      if (item && typeof item.id === 'string' && item.id) byId.set(item.id, item)
    }
    const otherDeskTrackedIds = new Set()
    for (const d of cosRt.registry.desks) {
      if (d.id === desk.id) continue
      for (const sid of Object.values(d.scheduleIds ?? {})) {
        if (sid) otherDeskTrackedIds.add(sid)
      }
      for (const l of d.loops ?? []) {
        if (l?.scheduleId) otherDeskTrackedIds.add(l.scheduleId)
      }
    }
    const loopIdByScheduleId = new Map()
    const trackedPairs = []
    for (const l of desk.loops ?? []) {
      if (!l?.scheduleId) continue
      loopIdByScheduleId.set(l.scheduleId, l.id)
      const key = loopScheduleKey(l.id)
      trackedPairs.push([key, l.scheduleId])
    }
    for (const [key, schedId] of Object.entries(desk.scheduleIds ?? {})) {
      if (schedId) trackedPairs.push([key, schedId])
    }
    const out = []
    const seenIds = new Set()
    for (const [key, schedId] of trackedPairs) {
      if (!schedId || seenIds.has(schedId)) continue
      let item = byId.get(schedId) ?? null
      if (!item && typeof sched.view === 'function') {
        const viewed = await Promise.resolve(sched.view({ id: schedId })).catch(() => null)
        if (viewed && typeof viewed.id === 'string' && viewed.code !== 'schedule_not_found') {
          item = viewed
        }
      }
      if (!item) continue
      seenIds.add(item.id)
      out.push(formatHostScheduleEntry(item, key, loopIdByScheduleId.get(item.id) ?? null))
    }
    const deskMarker = `(${desk.id})`
    for (const item of allItems) {
      if (!item?.id || seenIds.has(item.id) || otherDeskTrackedIds.has(item.id)) continue
      const matchesPrompt = typeof item.prompt === 'string' && item.prompt.includes(deskMarker)
      const matchesSession = Boolean(
        desk.activeSessionId
        && item.target?.kind === 'session'
        && item.target?.sessionId === desk.activeSessionId,
      )
      if (!matchesPrompt && !matchesSession) continue
      seenIds.add(item.id)
      out.push(formatHostScheduleEntry(item, null, null))
    }
    return { available: true, items: out }
  }

  const persistDeskScheduleMapping = async (deskId, scheduleKey, scheduleId, { nightlyCron = null, nightlyEnabled = null } = {}) => {
    if (!deskId || !scheduleKey || !scheduleId) return
    cosRt.registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== deskId) return d
        const nextIds = normalizeScheduleIds({ ...d.scheduleIds, [scheduleKey]: scheduleId })
        const nextTidy = scheduleKey === 'wiki_lint'
          ? {
              ...d.nightlyTidyUp,
              ...(typeof nightlyEnabled === 'boolean' ? { enabled: nightlyEnabled } : {}),
              ...(nightlyCron ? { cron: nightlyCron } : {}),
            }
          : d.nightlyTidyUp
        return { ...d, scheduleIds: nextIds, nightlyTidyUp: nextTidy }
      }),
    }))
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()
  }

  const scheduleLock = Symbol('desk schedules')

  const trackedSchedules = desk => new Set([
    ...Object.values(desk.scheduleIds ?? {}),
    ...(desk.loops ?? []).map(loop => loop.scheduleId),
  ].filter(Boolean))

  const rememberPausedSchedules = (desk, paused) => {
    const ids = { ...desk.scheduleIds }
    const known = trackedSchedules(desk)
    for (const id of paused) {
      if (!known.has(id)) ids['legacy-' + cosRt.displayDigest(id).slice(0, 20)] = id
    }
    const mapped = normalizeScheduleIds(ids)
    if (Object.keys(mapped).length !== Object.keys(ids).length) {
      throw new CosHttpError('Cannot retain ownership of all paused schedules', 409, 'schedule_handoff_failed')
    }
    return mapped
  }

  const pauseBeforeTakeover = async (desk, sid) => {
    const ids = trackedSchedules(desk)
    const sched = ctx.get?.('schedule')
    const conflict = () => new CosHttpError('Cannot confirm that previous desk schedules are paused', 409, 'schedule_handoff_failed')
    if (!sched && !ids.size) return ids
    if (!sched?.catalog || !sched.edit) throw conflict()
    const entries = await sched.catalog()
    if (!Array.isArray(entries)) throw conflict()
    const paused = new Set()
    for (const item of entries) {
      if (item.target?.kind !== 'session' || item.target.sessionId !== sid || item.status === 'ended') continue
      if (!ids.has(item.id) && !item.prompt?.includes(`(${desk.id})`)) continue
      if (item.executionActive) throw conflict()
      if (item.status !== 'paused') {
        const result = await sched.edit({ id: item.id, action: 'update', patch: { active: false } })
        if (result?.id !== item.id || result.status !== 'paused' || result.executionActive) throw conflict()
      }
      paused.add(item.id)
    }
    return paused
  }

  const foreignSchedule = (sid, ids) => cosRt.registry.desks.some(desk => {
    if (desk.activeSessionId === sid) return false
    const tracked = trackedSchedules(desk)
    return ids.some(id => tracked.has(id))
  })

  const retargetDeskSchedules = async (deskId, prevSid, nextSid) => {
    if (!deskId || !nextSid || prevSid === nextSid) return
    const sched = ctx.get?.('schedule')
    if (!sched || typeof sched.edit !== 'function') return
    const desk = cosRt.registry.desks.find(d => d.id === deskId)
    const trackedIds = new Set([
      ...Object.values(desk?.scheduleIds ?? {}).filter(Boolean),
      ...(desk?.loops ?? []).map(l => l?.scheduleId).filter(Boolean),
    ])
    if (!prevSid && trackedIds.size === 0) return
    const items = await listHostSchedules(sched)
    const byId = new Map()
    for (const item of items) {
      if (item && typeof item.id === 'string' && item.id) byId.set(item.id, item)
    }
    const toRetarget = new Map()
    for (const schedId of trackedIds) {
      let item = byId.get(schedId) ?? null
      if (!item && typeof sched.view === 'function') {
        const viewed = await Promise.resolve(sched.view({ id: schedId })).catch(() => null)
        if (viewed && typeof viewed.id === 'string' && viewed.code !== 'schedule_not_found') {
          item = viewed
        }
      }
      if (!item || item.status === 'ended') continue
      if (item.target?.kind !== 'session' || item.target?.sessionId === nextSid) continue
      toRetarget.set(item.id, item)
    }
    if (prevSid) {
      const deskMarker = `(${deskId})`
      for (const item of items) {
        if (!item?.id || toRetarget.has(item.id)) continue
        if (
          item.status === 'active'
          && item.target?.kind === 'session'
          && item.target?.sessionId === prevSid
          && typeof item.prompt === 'string'
          && item.prompt.includes(deskMarker)
        ) {
          toRetarget.set(item.id, item)
        }
      }
    }
    for (const item of toRetarget.values()) {
      await Promise.resolve(sched.edit({
        id: item.id,
        action: 'update',
        patch: { target: { kind: 'session', sessionId: nextSid } },
      })).catch(err => cosRt.logAsyncError('retarget-schedule', err))
    }
  }

  const upsertDeskSchedule = (...args) => cosRt.withDeskGuardrailLock(scheduleLock, () => upsertDeskScheduleLocked(...args))

  const upsertDeskScheduleLocked = async (opts = {}, callerSessionId = null, expected) => {
    await cosRt.ensureReady()
    const sched = ctx.get?.('schedule')
    if (!sched || typeof sched.create !== 'function') {
      throw new CosHttpError('Host schedule service is unavailable', 501, 'schedule_unavailable')
    }
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const rawKey = cleanOptStr(opts.key ?? opts.scheduleKey, 64)
    if (rawKey && !SCHEDULE_KEY_RE.test(rawKey)) {
      throw new CosHttpError('Invalid schedule key', 400, 'invalid_schedule_key')
    }
    const explicitId = cleanOptStr(opts.scheduleId, 128)
    const rawTitle = cleanOptStr(opts.title, 120)
    const rawPrompt = cleanOptStr(opts.prompt, 4000)
    const rawCron = cleanOptStr(opts.cron, 120)
    const timeZone = resolveScheduleTimeZone(opts.timeZone ?? opts.time_zone)
    let timing = null
    if (opts.timing !== undefined && opts.timing !== null) {
      const parsed = parseScheduleTimingInput(opts.timing)
      if (!parsed.ok) throw new CosHttpError(parsed.error, 400, 'invalid_schedule_timing')
      timing = parsed.timing
      if (timing.kind === 'cron' && !timing.cron.time_zone) {
        timing = { kind: 'cron', cron: { expression: timing.cron.expression, time_zone: timeZone } }
      } else if (timing.kind === 'daily' && !timing.daily.time_zone) {
        timing = { kind: 'daily', daily: { time: timing.daily.time, time_zone: timeZone } }
      } else if (timing.kind === 'weekly' && !timing.weekly.time_zone) {
        timing = { kind: 'weekly', weekly: { days: timing.weekly.days, time: timing.weekly.time, time_zone: timeZone } }
      } else if (timing.kind === 'at' && typeof timing.at === 'object' && !timing.at.time_zone) {
        timing = { kind: 'at', at: { date: timing.at.date, time: timing.at.time, time_zone: timeZone } }
      }
    } else if (rawCron) {
      timing = { kind: 'cron', cron: { expression: rawCron, time_zone: timeZone } }
    }

    const activated = await cosRt.activateDeskLocked({ deskId: targetDesk.id, sendInitialBrief: false })
    const activeSid = activated.sessionId
    const liveDesk = activated.desk ?? targetDesk
    const target = { kind: 'session', sessionId: activeSid }
    const existingItems = await listHostSchedules(sched)

    let resolvedId = explicitId || (rawKey ? (liveDesk.scheduleIds?.[rawKey] ?? '') : '')
    if (!resolvedId && (rawKey === 'wiki_lint' || rawKey === 'patrol')) {
      resolvedId = findDeskSchedule(existingItems, liveDesk.id, rawKey)?.id ?? ''
    }

    if (resolvedId && foreignSchedule(activeSid, [resolvedId])) {
      throw new CosHttpError('Schedule belongs to another desk', 409, 'schedule_owner_changed')
    }
    if (expected && (resolvedId || null) !== (expected.id || null)) {
      throw new CosHttpError('Schedule changed', 409, 'changed')
    }
    let result = null
    let updated = false
    if (resolvedId && typeof sched.edit === 'function') {
      const patch = {
        ...(rawTitle ? { title: rawTitle } : {}),
        ...(rawPrompt ? { prompt: rawPrompt } : {}),
        ...(timing ? { timing } : {}),
        target,
        ...(typeof opts.active === 'boolean' ? { active: opts.active } : {}),
      }
      const edited = await Promise.resolve(sched.edit({
        id: resolvedId,
        action: 'update',
        patch,
      }))
      if (edited && edited.code !== 'schedule_not_found' && edited.code !== 'schedule_conflict') {
        result = edited
        updated = true
      } else if (expected) {
        throw new CosHttpError('Schedule changed', 409, 'changed')
      } else if (explicitId && (!rawTitle || !rawPrompt || !timing)) {
        throw new CosHttpError(`Schedule "${explicitId}" not found`, 404, 'schedule_not_found')
      }
    }

    if (!result) {
      if (!rawTitle || !rawPrompt || !timing) {
        throw new CosHttpError('Creating a schedule requires title, prompt, and cron or timing', 400, 'invalid_schedule')
      }
      result = await Promise.resolve(sched.create({
        title: rawTitle,
        prompt: rawPrompt,
        timing,
        target,
      }))
      if (opts.active === false && result?.id && typeof sched.edit === 'function') {
        const pausedRes = await Promise.resolve(sched.edit({
          id: result.id,
          action: 'update',
          patch: { active: false },
        })).catch(() => null)
        if (pausedRes && pausedRes.id) result = pausedRes
      }
    }

    const finalId = result?.id || resolvedId
    const finalKey = rawKey || slugifyDeskId(rawTitle || finalId, 'sched')
    if (finalId) {
      const persistOpts = finalKey === 'wiki_lint'
        ? {
            nightlyCron: rawCron || (timing?.kind === 'cron' ? timing.cron.expression : null),
            nightlyEnabled: result?.status ? result.status === 'active' : (opts.active !== false),
          }
        : {}
      await persistDeskScheduleMapping(liveDesk.id, finalKey, finalId, persistOpts)
    }

    const formatted = result?.id ? formatHostScheduleEntry(result, finalKey) : null
    return {
      ok: true,
      deskId: liveDesk.id,
      key: finalKey,
      scheduleId: finalId,
      sessionId: activeSid,
      updated,
      schedule: formatted,
      created: result,
    }
  }

  const toggleDeskSchedule = (...args) => cosRt.withDeskGuardrailLock(scheduleLock, () => toggleDeskScheduleLocked(...args))

  const toggleDeskScheduleLocked = async (opts = {}, callerSessionId = null, expected) => {
    await cosRt.ensureReady()
    const sched = ctx.get?.('schedule')
    if (!sched || typeof sched.edit !== 'function') {
      throw new CosHttpError('Host schedule service is unavailable', 501, 'schedule_unavailable')
    }
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const rawKey = cleanOptStr(opts.key ?? opts.scheduleKey, 64)
    const explicitId = cleanOptStr(opts.scheduleId, 128)
    let targetId = explicitId || (rawKey ? (targetDesk.scheduleIds?.[rawKey] ?? '') : '')
    const deskSchedules = await collectDeskSchedules(targetDesk)
    let matched = deskSchedules.items.find(it => (targetId ? it.id === targetId : Boolean(rawKey && it.key === rawKey))) ?? null
    if (!matched && !targetId && (rawKey === 'wiki_lint' || rawKey === 'patrol')) {
      const all = await listHostSchedules(sched)
      const legacy = findDeskSchedule(all, targetDesk.id, rawKey)
      if (legacy?.id) {
        targetId = legacy.id
        matched = formatHostScheduleEntry(legacy, rawKey)
      }
    }
    if (!targetId && matched?.id) targetId = matched.id
    if (!targetId || !matched) {
      throw new CosHttpError(
        `Schedule "${explicitId || rawKey || ''}" is not associated with desk "${targetDesk.id}"`,
        404,
        'schedule_not_found',
      )
    }
    const nextActive = typeof opts.active === 'boolean'
      ? opts.active
      : (typeof opts.paused === 'boolean' ? !opts.paused : matched.status !== 'active')
    if (nextActive && (!targetDesk.activeSessionId || matched.targetSessionId !== targetDesk.activeSessionId)) {
      throw new CosHttpError('Activate the owning desk before resuming this schedule', 409, 'schedule_owner_changed')
    }
    if (expected && (targetId !== expected.id || nextActive !== expected.targetEnabled
      || matched.active !== expected.enabled)) {
      throw new CosHttpError('Schedule changed', 409, 'changed')
    }
    const edited = await Promise.resolve(sched.edit({
      id: targetId,
      action: 'update',
      patch: { active: nextActive },
    }))
    if (!edited || edited.code === 'schedule_not_found') {
      throw new CosHttpError(`Schedule "${targetId}" not found`, 404, 'schedule_not_found')
    }
    const resolvedKey = matched.key || rawKey || null
    const linkedLoop = (targetDesk.loops ?? []).find(l => l.scheduleId === targetId) ?? null
    if (resolvedKey === 'wiki_lint' || targetDesk.scheduleIds?.wiki_lint === targetId) {
      await persistDeskScheduleMapping(targetDesk.id, 'wiki_lint', targetId, { nightlyEnabled: nextActive })
    } else if (linkedLoop) {
      cosRt.registry = await store.updateRegistry(cur => ({
        ...cur,
        desks: cur.desks.map(d => {
          if (d.id !== targetDesk.id) return d
          return {
            ...d,
            loops: (d.loops ?? []).map(l => (l.id === linkedLoop.id ? { ...l, enabled: nextActive, updatedAt: Date.now() } : l)),
          }
        }),
      }))
      cosRt.cachedFullState = null
      cosRt.bumpRuntimeMetaRev()
    } else {
      cosRt.cachedFullState = null
      cosRt.bumpRuntimeMetaRev()
    }
    const formatted = edited.id ? formatHostScheduleEntry(edited, resolvedKey, linkedLoop?.id ?? null) : { ...matched, status: nextActive ? 'active' : 'paused', active: nextActive }
    return {
      ok: true,
      deskId: targetDesk.id,
      key: resolvedKey,
      ...(linkedLoop ? { loopId: linkedLoop.id } : {}),
      scheduleId: targetId,
      active: formatted.active,
      status: formatted.status,
      title: formatted.title,
      nextRunAt: formatted.nextRunAt,
      schedule: formatted,
    }
  }

  const buildLoopSchedulePrompt = (desk, loop) => [
    `[Chief of Staff Loop: ${loop.name} (desk=${desk.id}, loop=${loop.id})]`,
    `Execute the operational loop playbook at \`wiki/${loop.playbookPath}\` for desk "${desk.name}" (${desk.id}).`,
    `The host injects the latest playbook content from \`wiki/${loop.playbookPath}\` and enforces guardrail mode \`${loop.mode}\` automatically for this turn.`,
    `If nothing requires owner action, record silent notes/wiki updates if needed and reply exact ${BOT_QUIET_MARKER}.`,
  ].join('\n')

  const buildLoopScheduleTitle = (desk, loop) => `CoS Loop [${desk.name}] ${loop.name}`.slice(0, 120).trim()

  const listDeskLoops = async (opts = {}, callerSessionId = null) => {
    await cosRt.ensureReady()
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const sched = ctx.get?.('schedule')
    const [deskSched, wikiIndex] = await Promise.all([
      collectDeskSchedules(targetDesk),
      store.readWikiIndex(targetDesk.id, targetDesk.name),
    ])
    const schedById = new Map(deskSched.items.map(it => [it.id, it]))
    const pageSet = new Set(Array.isArray(wikiIndex?.pages) ? wikiIndex.pages : [])
    const loops = (targetDesk.loops ?? []).map(loop => {
      const bound = loop.scheduleId ? (schedById.get(loop.scheduleId) ?? null) : null
      return {
        ...loop,
        playbookExists: pageSet.has(loop.playbookPath),
        schedule: bound,
        scheduleActive: bound ? bound.active === true : false,
        nextRunAt: bound?.nextRunAt ?? null,
        orphaned: Boolean(loop.scheduleId && Boolean(sched) && !bound),
      }
    })
    return {
      ok: true,
      deskId: targetDesk.id,
      schedulesAvailable: Boolean(sched),
      loops,
      autoShift: targetDesk.autoShift,
    }
  }

  const upsertDeskLoop = async (opts = {}, callerSessionId = null, expected) => {
    await cosRt.ensureReady()
    const sched = ctx.get?.('schedule')
    if (!sched || typeof sched.create !== 'function') {
      throw new CosHttpError('Host schedule service is unavailable', 501, 'schedule_unavailable')
    }
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const rawId = cleanOptStr(opts.loopId ?? opts.id, 48)
    if (rawId && !LOOP_ID_RE.test(rawId)) {
      throw new CosHttpError('Invalid loopId (lowercase alphanumeric, - or _)', 400, 'invalid_loop_id')
    }
    const existing = rawId ? ((targetDesk.loops ?? []).find(l => l.id === rawId) ?? null) : null
    if (expected && (expected.isNew === Boolean(existing) || expected.enabled !== existing?.enabled)) {
      throw new CosHttpError('Loop changed', 409, 'changed')
    }
    const rawName = cleanOptStr(opts.name ?? opts.title, 80)
    if (!existing && !rawName && !rawId) {
      throw new CosHttpError('Creating a loop requires name or loopId', 400, 'invalid_loop')
    }
    let loopId = rawId
    if (!loopId) {
      const base = slugifyDeskId(rawName || 'loop', 'loop')
      loopId = base
      let n = 2
      while ((targetDesk.loops ?? []).some(l => l.id === loopId)) {
        loopId = `${base}-${n}`
        n += 1
      }
    }
    if (!existing && (targetDesk.loops ?? []).length >= MAX_DESK_LOOPS) {
      throw new CosHttpError(`Loop limit reached (${MAX_DESK_LOOPS}) for desk "${targetDesk.id}"`, 400, 'loop_limit')
    }
    const nextName = rawName || existing?.name || loopId
    const nextMode = opts.mode !== undefined ? cleanOptStr(opts.mode, 32) : (existing?.mode ?? 'report_only')
    if (!LOOP_MODES.includes(nextMode)) {
      throw new CosHttpError(`mode must be one of ${LOOP_MODES.join(', ')}`, 400, 'invalid_loop_mode')
    }
    const nextAllowedProjects = opts.allowedProjects !== undefined
      ? parseLoopAllowedProjectsStrict(opts.allowedProjects)
      : (existing?.allowedProjects ?? [])
    const nextAllowedEngines = opts.allowedEngines !== undefined
      ? parseLoopAllowedEnginesStrict(opts.allowedEngines)
      : (existing?.allowedEngines ?? [])
    if (nextMode === 'autonomy_l2' && nextAllowedProjects.length === 0) {
      throw new CosHttpError(
        'autonomy_l2_requires_allowed_projects: enabling autonomy_l2 requires an explicit non-empty allowedProjects whitelist',
        400,
        'autonomy_l2_requires_allowed_projects',
      )
    }
    let nextMaxDispatches = existing?.maxDispatchesPerRun ?? 1
    if (opts.maxDispatchesPerRun !== undefined) {
      const n = typeof opts.maxDispatchesPerRun === 'boolean' ? Number.NaN : Number(opts.maxDispatchesPerRun)
      if (!Number.isInteger(n) || n < 1 || n > LOOP_MAX_DISPATCHES_CAP) {
        throw new CosHttpError(`maxDispatchesPerRun must be an integer between 1 and ${LOOP_MAX_DISPATCHES_CAP}`, 400, 'invalid_loop')
      }
      nextMaxDispatches = n
    }
    const nextRequireWorktree = typeof opts.requireWorktree === 'boolean'
      ? opts.requireWorktree
      : (existing?.requireWorktree ?? true)
    const nextEnabled = typeof opts.enabled === 'boolean'
      ? opts.enabled
      : (typeof opts.active === 'boolean' ? opts.active : (existing?.enabled ?? true))

    let nextShiftRuns = existing?.autoShiftAfterRuns ?? null
    if (opts.autoShiftAfterRuns !== undefined) {
      if (opts.autoShiftAfterRuns === null || opts.autoShiftAfterRuns === '') {
        nextShiftRuns = null
      } else {
        const n = typeof opts.autoShiftAfterRuns === 'boolean' ? Number.NaN : Number(opts.autoShiftAfterRuns)
        if (!Number.isInteger(n) || n < 1 || n > LOOP_SHIFT_MAX_RUNS_CAP) {
          throw new CosHttpError(`autoShiftAfterRuns must be an integer between 1 and ${LOOP_SHIFT_MAX_RUNS_CAP}`, 400, 'invalid_loop')
        }
        nextShiftRuns = n
      }
    }
    let nextShiftEvents = existing?.autoShiftAfterEvents ?? null
    if (opts.autoShiftAfterEvents !== undefined) {
      if (opts.autoShiftAfterEvents === null || opts.autoShiftAfterEvents === '') {
        nextShiftEvents = null
      } else {
        const n = typeof opts.autoShiftAfterEvents === 'boolean' ? Number.NaN : Number(opts.autoShiftAfterEvents)
        if (!Number.isInteger(n) || n < LOOP_SHIFT_MIN_EVENTS || n > LOOP_SHIFT_MAX_EVENTS_CAP) {
          throw new CosHttpError(`autoShiftAfterEvents must be an integer between ${LOOP_SHIFT_MIN_EVENTS} and ${LOOP_SHIFT_MAX_EVENTS_CAP}`, 400, 'invalid_loop')
        }
        nextShiftEvents = n
      }
    }

    const rawCron = cleanOptStr(opts.cron, 120)
    const nextTimeZone = resolveScheduleTimeZone(opts.timeZone ?? opts.time_zone ?? existing?.timeZone)
    let nextTiming = null
    if (opts.timing !== undefined && opts.timing !== null) {
      const parsed = parseScheduleTimingInput(opts.timing)
      if (!parsed.ok) throw new CosHttpError(parsed.error, 400, 'invalid_schedule_timing')
      nextTiming = parsed.timing
    }
    const nextCron = rawCron
      || (nextTiming?.kind === 'cron' ? nextTiming.cron.expression : null)
      || existing?.cron
      || null
    if (!existing && !nextCron && !nextTiming) {
      throw new CosHttpError('Creating a loop requires cron or timing', 400, 'invalid_schedule_timing')
    }

    const now = Date.now()
    const draftLoop = normalizeDeskLoop({
      ...existing,
      id: loopId,
      name: nextName,
      enabled: nextEnabled,
      scheduleId: existing?.scheduleId ?? null,
      cron: nextCron,
      timeZone: nextTimeZone,
      mode: nextMode,
      allowedProjects: nextAllowedProjects,
      allowedEngines: nextAllowedEngines,
      maxDispatchesPerRun: nextMaxDispatches,
      requireWorktree: nextRequireWorktree,
      autoShiftAfterRuns: nextShiftRuns,
      autoShiftAfterEvents: nextShiftEvents,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }, loopId)

    const hasPlaybookBody = typeof opts.playbookContent === 'string'
    const playbook = await store.ensureLoopPlaybook(targetDesk.id, {
      loopId: draftLoop.id,
      name: draftLoop.name,
      mode: draftLoop.mode,
      allowedProjects: draftLoop.allowedProjects,
      cron: draftLoop.cron || '',
      content: hasPlaybookBody ? opts.playbookContent : null,
      overwrite: hasPlaybookBody,
    })

    const schedKey = loopScheduleKey(draftLoop.id)
    const schedOut = await upsertDeskSchedule({
      deskId: targetDesk.id,
      key: schedKey,
      ...(existing?.scheduleId ? { scheduleId: existing.scheduleId } : {}),
      title: buildLoopScheduleTitle(targetDesk, draftLoop),
      prompt: buildLoopSchedulePrompt(targetDesk, draftLoop),
      ...(nextTiming ? { timing: nextTiming } : (nextCron ? { cron: nextCron } : {})),
      timeZone: nextTimeZone,
      active: nextEnabled,
    }, callerSessionId)

    const finalLoop = normalizeDeskLoop({
      ...draftLoop,
      scheduleId: schedOut.scheduleId || existing?.scheduleId || null,
      enabled: schedOut.schedule ? schedOut.schedule.active === true : nextEnabled,
      updatedAt: Date.now(),
    }, draftLoop.id)

    cosRt.registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== targetDesk.id) return d
        const nextLoops = existing
          ? (d.loops ?? []).map(l => (l.id === finalLoop.id ? finalLoop : l))
          : [...(d.loops ?? []), finalLoop]
        const nextSchedIds = normalizeScheduleIds({
          ...d.scheduleIds,
          ...(finalLoop.scheduleId ? { [schedKey]: finalLoop.scheduleId } : {}),
        })
        return { ...d, loops: nextLoops, scheduleIds: nextSchedIds }
      }),
    }))
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()

    const savedDesk = findDeskById(cosRt.registry, targetDesk.id)
    const savedLoop = (savedDesk?.loops ?? []).find(l => l.id === finalLoop.id) ?? finalLoop
    return {
      ok: true,
      deskId: targetDesk.id,
      created: !existing,
      loop: {
        ...savedLoop,
        playbookExists: true,
        schedule: schedOut.schedule,
        scheduleActive: schedOut.schedule ? schedOut.schedule.active === true : savedLoop.enabled,
        nextRunAt: schedOut.schedule?.nextRunAt ?? null,
        orphaned: false,
      },
      scheduleId: savedLoop.scheduleId,
      schedule: schedOut.schedule,
      playbook: {
        path: playbook.path,
        fullPath: playbook.fullPath,
        rev: playbook.rev,
        created: playbook.created,
        updated: playbook.updated,
      },
    }
  }

  const toggleDeskLoop = async (opts = {}, callerSessionId = null, expected) => {
    await cosRt.ensureReady()
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const loopId = cleanOptStr(opts.loopId ?? opts.id, 48)
    if (!loopId || !LOOP_ID_RE.test(loopId)) {
      throw new CosHttpError('Valid loopId is required', 400, 'invalid_loop_id')
    }
    const existing = (targetDesk.loops ?? []).find(l => l.id === loopId) ?? null
    if (!existing) {
      throw new CosHttpError(`Loop "${loopId}" not found in desk "${targetDesk.id}"`, 404, 'loop_not_found')
    }
    const nextEnabled = typeof opts.enabled === 'boolean'
      ? opts.enabled
      : (typeof opts.active === 'boolean' ? opts.active : (typeof opts.paused === 'boolean' ? !opts.paused : !existing.enabled))

    if (expected && (expected.enabled !== existing.enabled || expected.targetEnabled !== nextEnabled)) {
      throw new CosHttpError('Loop changed', 409, 'changed')
    }
    let scheduleOut = null
    let scheduleId = existing.scheduleId
    if (scheduleId) {
      try {
        scheduleOut = await toggleDeskSchedule({
          deskId: targetDesk.id,
          scheduleId,
          key: loopScheduleKey(existing.id),
          active: nextEnabled,
        }, callerSessionId)
      } catch (err) {
        if (err instanceof CosHttpError && err.code === 'schedule_not_found' && nextEnabled && existing.cron) {
          const recreated = await upsertDeskSchedule({
            deskId: targetDesk.id,
            key: loopScheduleKey(existing.id),
            title: buildLoopScheduleTitle(targetDesk, existing),
            prompt: buildLoopSchedulePrompt(targetDesk, existing),
            cron: existing.cron,
            timeZone: existing.timeZone,
            active: true,
          }, callerSessionId)
          scheduleId = recreated.scheduleId
          scheduleOut = { schedule: recreated.schedule, active: true, status: recreated.schedule?.status ?? 'active' }
        } else {
          throw err
        }
      }
    } else if (nextEnabled && existing.cron) {
      const created = await upsertDeskSchedule({
        deskId: targetDesk.id,
        key: loopScheduleKey(existing.id),
        title: buildLoopScheduleTitle(targetDesk, existing),
        prompt: buildLoopSchedulePrompt(targetDesk, existing),
        cron: existing.cron,
        timeZone: existing.timeZone,
        active: true,
      }, callerSessionId)
      scheduleId = created.scheduleId
      scheduleOut = { schedule: created.schedule, active: true, status: created.schedule?.status ?? 'active' }
    }

    cosRt.registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== targetDesk.id) return d
        const nextLoops = (d.loops ?? []).map(l => (l.id === existing.id
          ? { ...l, enabled: nextEnabled, scheduleId: scheduleId ?? l.scheduleId, updatedAt: Date.now() }
          : l))
        const nextSchedIds = normalizeScheduleIds({
          ...d.scheduleIds,
          ...(scheduleId ? { [loopScheduleKey(existing.id)]: scheduleId } : {}),
        })
        return { ...d, loops: nextLoops, scheduleIds: nextSchedIds }
      }),
    }))
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()

    return {
      ok: true,
      deskId: targetDesk.id,
      loopId: existing.id,
      name: existing.name,
      enabled: nextEnabled,
      scheduleId: scheduleId ?? null,
      schedule: scheduleOut?.schedule ?? null,
    }
  }

  const deleteDeskLoop = async (opts = {}, callerSessionId = null, expected) => {
    await cosRt.ensureReady()
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const loopId = cleanOptStr(opts.loopId ?? opts.id, 48)
    if (!loopId || !LOOP_ID_RE.test(loopId)) {
      throw new CosHttpError('Valid loopId is required', 400, 'invalid_loop_id')
    }
    const existing = (targetDesk.loops ?? []).find(l => l.id === loopId) ?? null
    if (!existing) {
      throw new CosHttpError(`Loop "${loopId}" not found in desk "${targetDesk.id}"`, 404, 'loop_not_found')
    }
    const sched = ctx.get?.('schedule')
    if (expected && ((expected.scheduleId ?? null) !== (existing.scheduleId ?? null)
      || expected.enabled !== existing.enabled)) throw new CosHttpError('Loop changed', 409, 'changed')
    let deletedScheduleId = null
    if (existing.scheduleId && typeof sched?.edit === 'function') {
      const delRes = await Promise.resolve(sched.edit({ id: existing.scheduleId, action: 'delete' })).catch(() => null)
      if (delRes && delRes.deleted === true) deletedScheduleId = existing.scheduleId
    }
    const schedKey = loopScheduleKey(existing.id)
    cosRt.registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== targetDesk.id) return d
        const nextSchedIds = { ...d.scheduleIds }
        delete nextSchedIds[schedKey]
        return {
          ...d,
          loops: (d.loops ?? []).filter(l => l.id !== existing.id),
          scheduleIds: normalizeScheduleIds(nextSchedIds),
        }
      }),
    }))
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()
    return {
      ok: true,
      deskId: targetDesk.id,
      loopId: existing.id,
      deletedScheduleId,
      playbookPath: existing.playbookPath,
      playbookPreserved: true,
    }
  }

  const runDeskLoopNow = (...args) => cosRt.withDeskGuardrailLock(scheduleLock, () => runDeskLoopNowLocked(...args))

  const runDeskLoopNowLocked = async (opts = {}, callerSessionId = null) => {
    await cosRt.ensureReady()
    const sched = ctx.get?.('schedule')
    if (!sched || typeof sched.run !== 'function') {
      throw new CosHttpError('Host schedule run service is unavailable', 501, 'schedule_unavailable')
    }
    const targetDesk = cosRt.resolveTargetDesk(opts, callerSessionId)
    const loopId = cleanOptStr(opts.loopId ?? opts.id, 48)
    if (!loopId || !LOOP_ID_RE.test(loopId)) {
      throw new CosHttpError('Valid loopId is required', 400, 'invalid_loop_id')
    }
    const existing = (targetDesk.loops ?? []).find(l => l.id === loopId) ?? null
    if (!existing) {
      throw new CosHttpError(`Loop "${loopId}" not found in desk "${targetDesk.id}"`, 404, 'loop_not_found')
    }
    if (!existing.scheduleId) {
      throw new CosHttpError(`Loop "${loopId}" has no bound host schedule`, 409, 'loop_schedule_missing')
    }
    const current = await sched.view?.({ id: existing.scheduleId })
    if (!targetDesk.activeSessionId || current?.target?.sessionId !== targetDesk.activeSessionId) {
      throw new CosHttpError('Loop no longer targets the active desk session', 409, 'schedule_owner_changed')
    }
    const runRes = await Promise.resolve(sched.run({ id: existing.scheduleId }))
    if (!runRes || runRes.code === 'schedule_not_found') {
      throw new CosHttpError(`Bound schedule "${existing.scheduleId}" not found`, 404, 'schedule_not_found')
    }
    if (runRes.code === 'schedule_execution_pending') {
      throw new CosHttpError(
        `Loop "${loopId}" is already executing or inside the host 60s delivery floor`,
        409,
        'loop_execution_pending',
        { loopId: existing.id, scheduleId: existing.scheduleId },
      )
    }
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()
    return {
      ok: true,
      deskId: targetDesk.id,
      loopId: existing.id,
      scheduleId: existing.scheduleId,
      schedule: runRes.id ? formatHostScheduleEntry(runRes, loopScheduleKey(existing.id), existing.id) : null,
    }
  }

  const resolveMatchedLoopTurnState = (desk, scheduleIds) => {
    if (!desk || !Array.isArray(scheduleIds) || scheduleIds.length === 0) return null
    const idSet = new Set(scheduleIds)
    const matchedLoops = (desk.loops ?? []).filter(l => l?.scheduleId && idSet.has(l.scheduleId))
    if (matchedLoops.length === 0) return null
    const loopIds = matchedLoops.map(l => l.id)
    if (desk.paused) {
      return {
        matchedLoops,
        loopIds,
        effectiveMode: 'report_only',
        dispatchGrant: null,
        downgradeReason: 'desk_paused',
      }
    }
    const anyL2 = matchedLoops.some(l => l.mode === 'autonomy_l2')
    const allL2 = matchedLoops.every(l => l.mode === 'autonomy_l2')
    if (!allL2) {
      return {
        matchedLoops,
        loopIds,
        effectiveMode: 'report_only',
        dispatchGrant: null,
        downgradeReason: anyL2 ? 'mixed_batch_report_only' : null,
      }
    }
    let intersected = null
    for (const loop of matchedLoops) {
      const list = normalizeLoopAllowedProjects(loop.allowedProjects)
      if (list.length === 0) {
        intersected = []
        break
      }
      if (intersected === null) {
        intersected = [...list]
      } else {
        const nextSet = new Set(list.map(v => v.toLowerCase()))
        intersected = intersected.filter(v => nextSet.has(v.toLowerCase()))
      }
    }
    if (!intersected || intersected.length === 0) {
      return {
        matchedLoops,
        loopIds,
        effectiveMode: 'report_only',
        dispatchGrant: null,
        downgradeReason: 'empty_allowed_projects',
      }
    }
    let intersectedEngines = null
    for (const loop of matchedLoops) {
      const list = normalizeLoopAllowedEngines(loop.allowedEngines)
      if (list.length === 0) {
        intersectedEngines = []
        break
      }
      if (intersectedEngines === null) {
        intersectedEngines = [...list]
      } else {
        const nextSet = new Set(list.map(v => v.toLowerCase()))
        intersectedEngines = intersectedEngines.filter(v => nextSet.has(v.toLowerCase()))
      }
    }
    const now = Date.now()
    const maxDispatchesPerTurn = Math.max(
      1,
      Math.min(LOOP_MAX_DISPATCHES_CAP, ...matchedLoops.map(l => l.maxDispatchesPerRun ?? 1)),
    )
    const requireWorktree = matchedLoops.some(l => l.requireWorktree !== false)
    const dispatchGrant = sanitizeDispatchGrant({
      deskId: desk.id,
      allowedProjects: intersected,
      allowedEngines: intersectedEngines ?? [],
      maxDispatchesPerTurn,
      requireWorktree,
      source: 'cos-loop',
      eventId: null,
      ruleId: `loop:${loopIds.join(',')}`,
      issuedAt: now,
      expiresAt: now + TURN_MODE_TTL_MS,
    }, desk.id)
    if (!dispatchGrant) {
      return {
        matchedLoops,
        loopIds,
        effectiveMode: 'report_only',
        dispatchGrant: null,
        downgradeReason: 'invalid_l2_grant',
      }
    }
    return {
      matchedLoops,
      loopIds,
      effectiveMode: 'autonomy_l2',
      dispatchGrant,
      downgradeReason: null,
    }
  }

  const countSessionEvents = (session, sessionId) => {
    const snap = typeof session?.snapshotEvents === 'function' ? session.snapshotEvents() : null
    if (Array.isArray(snap)) return snap.length
    if (sessionId) {
      const live = ctx.get?.('agents')?.get?.(sessionId)?.session ?? ctx.get?.('sessions')?.get?.(sessionId)
      const liveSnap = typeof live?.snapshotEvents === 'function' ? live.snapshotEvents() : null
      if (Array.isArray(liveSnap)) return liveSnap.length
    }
    return 0
  }

  const handleLoopTurnCompleted = async ({ deskId, sessionId, loopIds = [], outcome = 'ok', aborted = false, sessionEventsCount = 0 }) => {
    if (cosRt.closed || !deskId || !Array.isArray(loopIds) || loopIds.length === 0) return
    await cosRt.ensureReady()
    const loopIdSet = new Set(loopIds)
    const now = Date.now()
    let updatedDesk = null
    cosRt.registry = await store.updateRegistry(cur => ({
      ...cur,
      desks: cur.desks.map(d => {
        if (d.id !== deskId) return d
        let matchedCount = 0
        const nextLoops = (d.loops ?? []).map(l => {
          if (!loopIdSet.has(l.id)) return l
          matchedCount += 1
          return {
            ...l,
            runCountSinceShift: (l.runCountSinceShift ?? 0) + 1,
            totalRunCount: (l.totalRunCount ?? 0) + 1,
            lastRunAt: now,
            lastRunOutcome: outcome,
            updatedAt: now,
          }
        })
        if (matchedCount === 0) {
          updatedDesk = d
          return d
        }
        const nextAutoShift = normalizeAutoShift({
          ...d.autoShift,
          loopRunsSinceShift: (d.autoShift?.loopRunsSinceShift ?? 0) + 1,
        })
        updatedDesk = { ...d, loops: nextLoops, autoShift: nextAutoShift }
        return updatedDesk
      }),
    }))
    cosRt.cachedFullState = null
    cosRt.bumpRuntimeMetaRev()

    const liveDesk = findDeskById(cosRt.registry, deskId)
    if (!liveDesk || liveDesk.id !== deskId || liveDesk.paused || aborted) return
    if (sessionId && liveDesk.activeSessionId !== sessionId) return
    const updatedMatched = (liveDesk.loops ?? []).filter(l => loopIdSet.has(l.id))
    if (updatedMatched.length === 0) return

    const trigger = evaluateAutoShiftTrigger({
      desk: liveDesk,
      matchedLoops: updatedMatched,
      sessionEventsCount,
    })
    if (!trigger.shouldShift || inFlightAutoShiftByDesk.has(liveDesk.id)) return

    inFlightAutoShiftByDesk.add(liveDesk.id)
    try {
      const shifted = await cosRt.shiftDesk({
        deskId: liveDesk.id,
        handoffNote: `Auto-shift triggered: ${trigger.detail || trigger.reason}`,
        sendKickoff: true,
        autoShiftReason: trigger.reason,
        autoShiftLoopId: trigger.loopId,
      })
      await store.appendInbox(liveDesk.id, {
        kind: 'loop_auto_shift',
        deskId: liveDesk.id,
        audience: 'coordinator_only',
        identifier: trigger.loopId || liveDesk.id,
        title: `Auto-shifted ${liveDesk.name}`,
        sessionId: shifted.sessionId,
        summary: trigger.detail || trigger.reason,
        watch: 'inbox',
        ts: Date.now(),
      })
      cosRt.cachedFullState = null
      cosRt.bumpRuntimeMetaRev()
      try {
        ctx.emit?.('chief-of-staff/loop-auto-shift', {
          deskId: liveDesk.id,
          loopId: trigger.loopId,
          reason: trigger.reason,
          previousSessionId: shifted.previousSessionId,
          sessionId: shifted.sessionId,
          sessionEventsCount,
          ts: Date.now(),
        })
      } catch {}
    } catch (err) {
      cosRt.logAsyncError('loop-auto-shift', err)
    } finally {
      inFlightAutoShiftByDesk.delete(liveDesk.id)
    }
  }

  Object.assign(cosRt, {
    collectDeskSchedules,
    countSessionEvents,
    deleteDeskLoop,
    foreignSchedule,
    handleLoopTurnCompleted,
    listDeskLoops,
    listHostSchedules,
    pauseBeforeTakeover,
    rememberPausedSchedules,
    resolveDeskCwd,
    resolveMatchedLoopTurnState,
    resolveScheduleTimeZone,
    retargetDeskSchedules,
    runDeskLoopNow,
    scheduleLock,
    toggleDeskLoop,
    toggleDeskSchedule,
    upsertDeskLoop,
    upsertDeskSchedule,
  })
}
