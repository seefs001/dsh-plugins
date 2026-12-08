import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { attachDshFsHostRuntime, attachWritableDirGrant } from './dsh-fs.js'
import { MOUNT_ID, createCheatSheetFsStore, pinnedEqual } from './fs-store.js'
import {
  DOMAIN_SPEC, InputError, applyManualBackfill, explicitSkill, isSkillName, loadedSkill, recordUse, setPinned,
} from './state.js'

const DESCRIPTIONS_PATH = join(homedir(), '.agents', 'skills', 'short-descriptions.zh.json')
const OBSERVE_FLUSH_DEBOUNCE_MS = 500
const BACKFILL_MAX_SESSIONS = 200
const BACKFILL_CONCURRENCY = 4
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
    counts: state.counts,
    manualCounts: state.manualCounts,
  }
}

export const name = 'cheat-sheet'
export const inject = ['storageDomain', 'webServer', 'connection', 'tools']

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
    if (size > 8192) throw new InputError('Request body is too large')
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
    applyExternalPinned: async (nextPinned, meta = {}) => {
      if (closed) return
      const current = domain.global.get()
      if (!pinnedEqual(current.pinned, nextPinned)) {
        await domain.global.set({ ...current, pinned: nextPinned })
      }
      bus.emitChange({ mount: MOUNT_ID, rev: meta.rev, ...(meta.path ? { path: meta.path } : {}) })
    },
    enqueue,
  })
  attachWritableDirGrant(ctx, () => fsStore.getPrefsDir())

  const write = change => enqueue(async () => {
    if (closed) return domain.global.get()
    const current = domain.global.get()
    const next = change(current)
    if (next !== current) {
      await domain.global.set(next)
      if (!closed) {
        if (!pinnedEqual(current.pinned, next.pinned)) {
          try {
            await fsStore.syncPinnedToDisk(next.pinned)
          } catch (error) {
            ctx.logger?.warn?.(`cheat-sheet: DSH-FS sync failed: ${error?.message ?? error}`)
          }
        }
        if (next.counts !== current.counts
          || next.manualCounts !== current.manualCounts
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
  const pendingUses = []
  let observeTimer = null
  const flushUses = () => {
    if (observeTimer !== null) {
      clearTimeout(observeTimer)
      observeTimer = null
    }
    if (pendingUses.length === 0) return tail
    const batch = pendingUses.splice(0, pendingUses.length)
    return write(state => batch.reduce((acc, item) => recordUse(acc, item.name, item.mode), state))
  }
  ctx.effect(() => async () => {
    await flushUses().catch(() => {})
    closed = true
    fsStore.dispose()
    await tail
    await domain.close()
  }, 'cheat-sheet: storage')

  try {
    const current = domain.global.get()
    const syncedPinned = await fsStore.init(current)
    if (!closed && Array.isArray(syncedPinned) && !pinnedEqual(current.pinned, syncedPinned)) {
      await domain.global.set({ ...domain.global.get(), pinned: syncedPinned })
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
    throw new InputError('action must be state or pin')
  }
  const observe = (skillName, mode) => {
    if (skillName === undefined || closed) return
    pendingUses.push({ name: skillName, mode })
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
  ctx.on('session/event', (_session, event) => { observe(explicitSkill(event), 'manual') })
  ctx.on('tools/result', (exec, result) => { observe(loadedSkill(exec, result), 'auto') })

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

  const register = (path, method, read, respond) => {
    ctx.effect(() => ctx.webServer.register({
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
          const payload = await respond(await read(req))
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
    return { manualCounts: domain.global.get().manualCounts }
  })

  ctx.tools.register({
    name: 'cheat_sheet',
    description: 'Read Skill cheat sheet pins and usage counts (including manual /name counts), or pin/unpin a skill by name. Shared across sessions on this Host. Counts are read-only and track live /name and native skill tool loads.',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: {
        action: { type: 'string', enum: ['state', 'pin'], description: 'state reads pins and counts; pin toggles a skill.' },
        name: { type: 'string', description: 'Skill name without leading slash (required for pin).' },
        pinned: { type: 'boolean', description: 'true to pin, false to unpin (required for pin).' },
      },
      required: ['action'],
    },
    output: {
      schema: {
        type: 'object', additionalProperties: false,
        properties: {
          pinned: { type: 'array', items: { type: 'string' } },
          counts: { type: 'object', additionalProperties: true },
          manualCounts: { type: 'object', additionalProperties: true },
        },
        required: ['pinned', 'counts', 'manualCounts'],
      },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    execute: args => operate(args),
    isConcurrencySafe: args => args.action === 'state',
  })
}
