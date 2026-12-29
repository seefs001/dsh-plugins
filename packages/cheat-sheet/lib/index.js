import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { attachDshFsHostRuntime } from './dsh-fs.js'
import { MOUNT_ID, createCheatSheetFsStore, prefsEqual } from './fs-store.js'
import { createRemoteSkillsFetcher, mergeHubAndRemoteSkills, resolveSessionRemoteContext } from './remote-skills.js'
import {
  DOMAIN_SPEC,
  InputError,
  applyManualBackfill,
  deleteRecipe,
  effectiveStickyForSession,
  explicitSkill,
  isSkillName,
  loadedSkill,
  recordUse,
  scanSessionSkillEvents,
  setMuted,
  setPinned,
  setSessionSticky,
  setSticky,
  upsertRecipe,
} from './state.js'

const DESCRIPTIONS_PATH = join(homedir(), '.agents', 'skills', 'short-descriptions.zh.json')
const OBSERVE_FLUSH_DEBOUNCE_MS = 500
const BACKFILL_MAX_SESSIONS = 200
const BACKFILL_CONCURRENCY = 4
const MAX_SESSION_ACTIVITY = 200
const MAX_BODY_BYTES = 64 * 1024
let descriptionsCache = null

async function readDescriptions() {
  try {
    const info = await stat(DESCRIPTIONS_PATH)
    const stamp = `${info.mtimeMs}:${info.size}`
    if (descriptionsCache && descriptionsCache.stamp === stamp) return descriptionsCache.value
    const descriptions = JSON.parse(await readFile(DESCRIPTIONS_PATH, 'utf8'))
    if (!descriptions || typeof descriptions !== 'object' || Array.isArray(descriptions)
      || Object.entries(descriptions).some(([key, value]) => !isSkillName(key) || typeof value !== 'string' || !value.trim())) {
      throw new Error('Expected skill names mapped to nonempty Chinese descriptions')
    }
    const value = { descriptions, descriptionsAvailable: true }
    descriptionsCache = { stamp, value }
    return value
  } catch {
    descriptionsCache = null
    return { descriptions: {}, descriptionsAvailable: false }
  }
}

async function scanManualHistory(sessionQuery, signal) {
  const records = await sessionQuery.filterSessions([], signal)
  if (signal.aborted) return null
  const targets = records
    .filter(record => record?.formatStatus !== 'migration-required' && typeof record?.header?.id === 'string')
    .slice(0, BACKFILL_MAX_SESSIONS)
  const counts = {}
  let cursor = 0
  const worker = async () => {
    while (!signal.aborted) {
      const index = cursor++
      if (index >= targets.length) return
      const sessionId = targets[index].header.id
      try {
        const snapshot = await sessionQuery.readSession(sessionId)
        if (signal.aborted) return
        const start = Number.isInteger(snapshot?.inheritedEventCount) && snapshot.inheritedEventCount > 0
          ? snapshot.inheritedEventCount
          : 0
        const events = Array.isArray(snapshot?.events) ? snapshot.events : []
        for (let i = start; i < events.length; i++) {
          const skillName = explicitSkill(events[i])
          if (skillName !== undefined) {
            counts[skillName] = (Object.hasOwn(counts, skillName) ? counts[skillName] : 0) + 1
          }
        }
      } catch {}
    }
  }
  const workers = Array.from({ length: Math.min(BACKFILL_CONCURRENCY, targets.length) }, worker)
  await Promise.all(workers)
  return signal.aborted ? null : counts
}

function publicState(state) {
  return {
    pinned: state.pinned,
    sticky: state.sticky ?? [],
    muted: state.muted ?? [],
    recipes: state.recipes ?? [],
    sessionSticky: state.sessionSticky ?? {},
    counts: state.counts,
    manualCounts: state.manualCounts,
    lastUsedAt: state.lastUsedAt ?? {},
  }
}

function parseQuery(req) {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    return url.searchParams
  } catch {
    return new URLSearchParams()
  }
}

export const name = 'cheat-sheet'
export const inject = ['storageDomain', 'tools']

function sendJson(res, status, value, headers = {}) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [key, headerValue] of Object.entries(headers)) res.setHeader(key, headerValue)
  res.end(JSON.stringify(value))
}

async function readOp(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) throw new InputError('Request body is too large')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new InputError('Invalid JSON') }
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

export async function apply(ctx) {
  const domain = await openDomain(ctx)
  let closed = false
  let tail = Promise.resolve()
  let sessionRev = 0

  const enqueue = fn => {
    const result = tail.then(fn)
    tail = result.catch(() => {})
    return result
  }

  const bus = attachDshFsHostRuntime(ctx)
  const fsStore = createCheatSheetFsStore({
    bus,
    logger: ctx.logger,
    getState: () => domain.global.get(),
    applyExternalPrefs: async (nextPrefs, meta = {}) => {
      if (closed) return
      const current = domain.global.get()
      if (!prefsEqual(current, nextPrefs)) {
        await domain.global.set({
          ...current,
          pinned: nextPrefs.pinned,
          sticky: nextPrefs.sticky,
          muted: nextPrefs.muted,
          recipes: nextPrefs.recipes,
        })
      }
      bus.emitChange({ mount: MOUNT_ID, rev: meta.rev, ...(meta.path ? { path: meta.path } : {}) })
    },
    enqueue,
  })

  const write = change => enqueue(async () => {
    if (closed) return domain.global.get()
    const current = domain.global.get()
    const next = change(current)
    if (next !== current) {
      await domain.global.set(next)
      if (!closed) {
        if (!prefsEqual(current, next)) {
          try {
            await fsStore.syncPrefsToDisk(next)
          } catch (error) {
            ctx.logger?.warn?.(`cheat-sheet: DSH-FS sync failed: ${error?.message ?? error}`)
          }
        } else if (next.sessionSticky !== current.sessionSticky) {
          sessionRev += 1
          bus.emitChange({ mount: MOUNT_ID, rev: sessionRev })
        }
        if (next.counts !== current.counts
          || next.manualCounts !== current.manualCounts
          || next.lastUsedAt !== current.lastUsedAt
          || next.manualBackfilled !== current.manualBackfilled) {
          try {
            await fsStore.syncUsageMirror(next)
          } catch (error) {
            ctx.logger?.warn?.(`cheat-sheet: usage mirror sync failed: ${error?.message ?? error}`)
          }
        }
      }
    }
    return domain.global.get()
  })

  const sessionActivity = new Map()
  const recordSessionActivity = (sessionId, skillName, mode, ts = Date.now()) => {
    if (typeof sessionId !== 'string' || !sessionId || !isSkillName(skillName)) return
    let entry = sessionActivity.get(sessionId)
    if (entry) {
      sessionActivity.delete(sessionId)
    } else {
      entry = { hydrated: false, items: new Map() }
    }
    const key = `${skillName}:${mode}`
    const prev = entry.items.get(key)
    if (prev) {
      prev.count += 1
      if (ts > prev.lastAt) prev.lastAt = ts
    } else {
      entry.items.set(key, { name: skillName, mode, count: 1, lastAt: ts })
    }
    sessionActivity.set(sessionId, entry)
    if (sessionActivity.size > MAX_SESSION_ACTIVITY) {
      const oldest = sessionActivity.keys().next().value
      if (oldest !== undefined) sessionActivity.delete(oldest)
    }
  }

  const getSessionSkills = async sessionId => {
    if (typeof sessionId !== 'string' || !sessionId.trim() || sessionId.length > 160) {
      throw new InputError('sessionId must be a non-empty string')
    }
    const sid = sessionId.trim()
    let entry = sessionActivity.get(sid)
    if (!entry || !entry.hydrated) {
      const query = ctx.get('sessionQuery')
      const items = new Map(entry?.items ?? [])
      if (query && typeof query.readSession === 'function') {
        try {
          const snapshot = await query.readSession(sid)
          const scanned = scanSessionSkillEvents(snapshot?.events, snapshot?.inheritedEventCount)
          for (const row of scanned) {
            const key = `${row.name}:${row.mode}`
            const existing = items.get(key)
            if (!existing) {
              items.set(key, { ...row })
            } else {
              items.set(key, {
                name: row.name,
                mode: row.mode,
                count: Math.max(existing.count, row.count),
                lastAt: Math.max(existing.lastAt, row.lastAt),
              })
            }
          }
        } catch {}
      }
      entry = { hydrated: true, items }
      sessionActivity.delete(sid)
      sessionActivity.set(sid, entry)
      if (sessionActivity.size > MAX_SESSION_ACTIVITY) {
        const oldest = sessionActivity.keys().next().value
        if (oldest !== undefined) sessionActivity.delete(oldest)
      }
    }
    const state = domain.global.get()
    const events = [...entry.items.values()]
      .toSorted((a, b) => b.lastAt - a.lastAt || b.count - a.count || a.name.localeCompare(b.name))
    const override = state.sessionSticky?.[sid] ?? { on: [], off: [] }
    return {
      sessionId: sid,
      events,
      sticky: effectiveStickyForSession(state, sid),
      globalSticky: state.sticky ?? [],
      sessionOverride: { on: override.on ?? [], off: override.off ?? [] },
    }
  }

  const remoteSkills = createRemoteSkillsFetcher({ ctx, logger: ctx.logger })

  const readSkillDetail = async (skillName, sessionId, explicitMachineId = '') => {
    if (!isSkillName(skillName)) throw new InputError('name must be a valid skill name')
    const sid = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : undefined
    const live = sid ? ctx.get('agents')?.get?.(sid) : undefined
    const presets = ctx.get('agentPresets')
    const scopedRegistry = live ? presets?.serviceFor?.(live, 'skills') : undefined
    const registry = scopedRegistry ?? ctx.get('skills')
    const remoteCtx = await resolveSessionRemoteContext(ctx, { sessionId: sid ?? '', machineId: explicitMachineId })
    if (!registry || typeof registry.get !== 'function') {
      if (remoteCtx.machineId) {
        const remote = await remoteSkills.readRemoteSkillDetail({ machineId: remoteCtx.machineId, skillName, cwd: remoteCtx.cwd })
        if (remote) return { found: true, summary: null, ...remote }
        return { found: false, name: skillName }
      }
      throw new InputError('skill registry unavailable')
    }
    let cwd = remoteCtx.cwd || undefined
    let environment
    const wd = ctx.get('workingDirectory')
    if (live?.session && wd && typeof wd.environment === 'function') {
      const env = wd.environment(live.session)
      if (env) {
        cwd = env.cwd
        environment = env.id
      }
    }
    if (!cwd && sid) {
      const query = ctx.get('sessionQuery')
      if (query && typeof query.observeSession === 'function') {
        try {
          const obs = await query.observeSession(sid)
          if (typeof obs?.header?.cwd === 'string' && obs.header.cwd) cwd = obs.header.cwd
        } catch {}
      }
    }
    if (explicitMachineId && remoteCtx.machineId) {
      const remote = await remoteSkills.readRemoteSkillDetail({ machineId: remoteCtx.machineId, skillName, cwd: cwd || '' })
      if (remote) {
        const { descriptions } = await readDescriptions()
        return {
          found: true,
          summary: Object.hasOwn(descriptions, remote.name) ? descriptions[remote.name] : null,
          ...remote,
        }
      }
    }
    let lease = null
    if (!live && typeof presets?.acquireScope === 'function') {
      try { lease = await presets.acquireScope() } catch { lease = null }
    }
    let skill
    try {
      const scope = live ?? lease?.key
      skill = await registry.get(skillName, {
        ...(cwd ? { cwd } : {}),
        ...(environment ? { environment } : {}),
        ...(scope !== undefined ? { scope } : {}),
        signal: AbortSignal.timeout(10_000),
      })
    } finally {
      await lease?.[Symbol.asyncDispose]?.()
    }
    if (!skill) {
      if (remoteCtx.machineId) {
        const remote = await remoteSkills.readRemoteSkillDetail({ machineId: remoteCtx.machineId, skillName, cwd: cwd || '' })
        if (remote) {
          const { descriptions } = await readDescriptions()
          return {
            found: true,
            summary: Object.hasOwn(descriptions, remote.name) ? descriptions[remote.name] : null,
            ...remote,
          }
        }
      }
      return { found: false, name: skillName }
    }
    const { descriptions } = await readDescriptions()
    return {
      found: true,
      name: skill.name,
      description: skill.description ?? '',
      whenToUse: skill.whenToUse ?? '',
      summary: Object.hasOwn(descriptions, skill.name) ? descriptions[skill.name] : null,
      content: skill.content ?? '',
      path: skill.path ?? null,
      source: skill.source ?? null,
      provider: skill.provider ?? null,
      resourceBase: skill.resourceBase ?? null,
      modelInvocable: skill.invocation?.modelInvocable !== false,
      userInvocable: skill.invocation?.userInvocable !== false,
    }
  }

  const listMergedSkills = async ({ sessionId = '', machineId = '', cwd = '', refresh = false } = {}) => {
    const sid = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : undefined
    const live = sid ? ctx.get('agents')?.get?.(sid) : undefined
    const presets = ctx.get('agentPresets')
    const scopedRegistry = live ? presets?.serviceFor?.(live, 'skills') : undefined
    const registry = scopedRegistry ?? ctx.get('skills')
    const remoteCtx = await resolveSessionRemoteContext(ctx, { sessionId: sid ?? '', machineId, cwd })
    let hubSkills = []
    if (registry && (typeof registry.list === 'function' || typeof registry.snapshot === 'function')) {
      let lease = null
      if (!live && typeof presets?.acquireScope === 'function') {
        try { lease = await presets.acquireScope() } catch { lease = null }
      }
      try {
        const scope = live ?? lease?.key
        const queryOpts = {
          ...(remoteCtx.cwd ? { cwd: remoteCtx.cwd } : {}),
          ...(scope !== undefined ? { scope } : {}),
          signal: AbortSignal.timeout(10_000),
        }
        const rawHub = typeof registry.list === 'function'
          ? await registry.list(queryOpts)
          : await registry.snapshot(queryOpts)
        const list = Array.isArray(rawHub) ? rawHub : (Array.isArray(rawHub?.skills) ? rawHub.skills : [])
        hubSkills = list.filter(s => s && typeof s.name === 'string').map(s => ({
          name: s.name,
          description: s.description ?? '',
          whenToUse: s.whenToUse ?? '',
          path: s.path ?? null,
          source: s.source ?? 'hub',
          provider: s.provider ?? 'hub',
          resourceBase: s.resourceBase ?? null,
          modelInvocable: s.invocation?.modelInvocable !== false,
          userInvocable: s.invocation?.userInvocable !== false,
        }))
      } catch {} finally {
        await lease?.[Symbol.asyncDispose]?.()
      }
    }
    const remoteResult = remoteCtx.machineId
      ? await remoteSkills.listRemoteSkills({ machineId: remoteCtx.machineId, cwd: remoteCtx.cwd, force: refresh })
      : { skills: [], machineId: null, machineLabel: null, offline: false, cached: false }
    const skills = mergeHubAndRemoteSkills(hubSkills, remoteResult.skills)
    return {
      skills,
      hubCount: hubSkills.length,
      remoteCount: remoteResult.skills.length,
      machineId: remoteResult.machineId,
      machineLabel: remoteResult.machineLabel,
      remoteOffline: remoteResult.offline,
      remoteCached: remoteResult.cached,
    }
  }

  const pendingUses = []
  let observeTimer = null
  const flushUses = () => {
    if (observeTimer !== null) {
      clearTimeout(observeTimer)
      observeTimer = null
    }
    if (pendingUses.length === 0) return tail
    const batch = pendingUses.splice(0, pendingUses.length)
    return write(state => batch.reduce((acc, item) => recordUse(acc, item.name, item.mode, item.ts), state))
  }
  ctx.effect(() => async () => {
    await flushUses().catch(() => {})
    closed = true
    remoteSkills.dispose()
    fsStore.dispose()
    await tail
    await domain.close()
  }, 'cheat-sheet: storage')

  try {
    const current = domain.global.get()
    const syncedPrefs = await fsStore.init(current)
    if (!closed && syncedPrefs && !prefsEqual(current, syncedPrefs)) {
      await domain.global.set({
        ...domain.global.get(),
        pinned: syncedPrefs.pinned,
        sticky: syncedPrefs.sticky,
        muted: syncedPrefs.muted,
        recipes: syncedPrefs.recipes,
      })
    }
  } catch (error) {
    ctx.logger?.warn?.(`cheat-sheet: DSH-FS init failed: ${error?.message ?? error}`)
  }

  const operate = async op => {
    if (op?.action === 'state') {
      await flushUses()
      return publicState(domain.global.get())
    }
    if (op?.action === 'pin') {
      await flushUses()
      return publicState(await write(state => setPinned(state, op.name, op.pinned)))
    }
    if (op?.action === 'sticky') {
      await flushUses()
      return publicState(await write(state => setSticky(state, op.name, op.sticky)))
    }
    if (op?.action === 'mute') {
      await flushUses()
      return publicState(await write(state => setMuted(state, op.name, op.muted)))
    }
    if (op?.action === 'session_sticky') {
      await flushUses()
      return publicState(await write(state => setSessionSticky(state, op.sessionId, op.name, op.active)))
    }
    if (op?.action === 'upsert_recipe') {
      await flushUses()
      return publicState(await write(state => upsertRecipe(state, op.recipe)))
    }
    if (op?.action === 'delete_recipe') {
      await flushUses()
      return publicState(await write(state => deleteRecipe(state, op.id)))
    }
    throw new InputError('action must be state, pin, sticky, mute, session_sticky, upsert_recipe, or delete_recipe')
  }

  const observe = (skillName, mode, sessionId) => {
    if (skillName === undefined || closed) return
    const ts = Date.now()
    if (sessionId) recordSessionActivity(sessionId, skillName, mode, ts)
    pendingUses.push({ name: skillName, mode, ts })
    if (observeTimer === null) {
      observeTimer = setTimeout(() => {
        observeTimer = null
        flushUses().catch(error => {
          ctx.logger.warn(`cheat-sheet: could not save skill usage: ${error.message}`)
        })
      }, OBSERVE_FLUSH_DEBOUNCE_MS)
      observeTimer.unref?.()
    }
  }
  ctx.on('session/event', (session, event) => {
    const sid = session?.id ?? session?.header?.id ?? null
    observe(explicitSkill(event), 'manual', sid)
  })
  ctx.on('tools/result', (exec, result) => {
    const sid = exec?.agent?.id ?? exec?.agent?.session?.id ?? exec?.sessionId ?? null
    observe(loadedSkill(exec, result), 'auto', sid)
  })

  let backfillStarted = false
  ctx.inject(['sessionQuery'], queryCtx => {
    if (backfillStarted || domain.global.get().manualBackfilled) return
    backfillStarted = true
    const abort = new AbortController()
    queryCtx.effect(() => () => { abort.abort() }, 'cheat-sheet: manual history backfill')
    void scanManualHistory(queryCtx.sessionQuery, abort.signal)
      .then(scanned => {
        if (scanned === null || abort.signal.aborted || closed) return
        return write(state => applyManualBackfill(state, scanned))
      })
      .catch(error => {
        if (!abort.signal.aborted) {
          ctx.logger.warn(`cheat-sheet: could not backfill manual skill usage: ${error?.message ?? error}`)
        }
      })
  })

  ctx.inject(['webServer', 'connection'], scope => {
    const register = (path, method, read, respond) => {
      scope.effect(() => scope.webServer.register({
        kind: 'exact', path,
        async handler(req, res, peer) {
          if (peer?.principal?.kind !== 'owner') {
            sendJson(res, peer === undefined ? 401 : 403, { message: 'Connection is not authorized' })
            return
          }
          if (req.method !== method) {
            sendJson(res, 405, { message: 'Method not allowed' }, { allow: method })
            return
          }
          try {
            const payload = await respond(await read(req), req)
            sendJson(res, 200, payload)
          } catch (error) {
            sendJson(res, error instanceof InputError ? 400 : 500, { message: error.message })
          }
        },
      }), `cheat-sheet: ${path}`)
    }
    const respondWithDescriptions = async op => ({ ...await operate(op), ...await readDescriptions() })
    register('/cheat-sheet/state', 'GET', () => ({ action: 'state' }), respondWithDescriptions)
    register('/cheat-sheet/op', 'POST', readOp, respondWithDescriptions)
    register('/cheat-sheet/manual-counts', 'GET', () => null, async () => {
      await flushUses()
      const state = domain.global.get()
      const desc = await readDescriptions()
      return {
        manualCounts: state.manualCounts,
        pinned: state.pinned,
        sticky: state.sticky ?? [],
        muted: state.muted ?? [],
        ...desc,
      }
    })
    register('/cheat-sheet/session-skills', 'GET', req => parseQuery(req).get('sessionId') ?? '', async sessionId => {
      await flushUses()
      return getSessionSkills(sessionId)
    })
    register('/cheat-sheet/skill', 'GET', req => {
      const q = parseQuery(req)
      return { name: q.get('name') ?? '', sessionId: q.get('sessionId') ?? '', machineId: q.get('machineId') ?? '' }
    }, async ({ name: skillName, sessionId, machineId }) => readSkillDetail(skillName, sessionId, machineId))
    register('/cheat-sheet/skills', 'GET', req => {
      const q = parseQuery(req)
      return {
        sessionId: q.get('sessionId') ?? '',
        machineId: q.get('machineId') ?? '',
        cwd: q.get('cwd') ?? '',
        refresh: q.get('refresh') === '1' || q.get('refresh') === 'true',
      }
    }, async opts => listMergedSkills(opts))
  })

  ctx.tools.register({
    name: 'cheat_sheet',
    host: 'independent',
    description: 'Read Skill Hub pins, sticky modes, muted skills, workflow recipes, and usage counts, or toggle pin/sticky/mute for a skill. Shared across sessions on this Host.',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: {
        action: { type: 'string', enum: ['state', 'pin', 'sticky', 'mute'], description: 'state reads all preferences and counts; pin/sticky/mute toggles a skill.' },
        name: { type: 'string', description: 'Skill name without leading slash (required for pin/sticky/mute).' },
        pinned: { type: 'boolean', description: 'true to pin, false to unpin (for pin).' },
        sticky: { type: 'boolean', description: 'true to enable global sticky, false to disable (for sticky).' },
        muted: { type: 'boolean', description: 'true to mute, false to unmute (for mute).' },
      },
      required: ['action'],
    },
    output: {
      schema: {
        type: 'object', additionalProperties: false,
        properties: {
          pinned: { type: 'array', items: { type: 'string' } },
          sticky: { type: 'array', items: { type: 'string' } },
          muted: { type: 'array', items: { type: 'string' } },
          recipes: { type: 'array', items: { type: 'object', additionalProperties: true } },
          sessionSticky: { type: 'object', additionalProperties: true },
          counts: { type: 'object', additionalProperties: true },
          manualCounts: { type: 'object', additionalProperties: true },
          lastUsedAt: { type: 'object', additionalProperties: true },
        },
        required: ['pinned', 'counts', 'manualCounts'],
      },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    execute: args => operate(args),
    isConcurrencySafe: args => args.action === 'state',
  })
}
