import { randomBytes } from 'node:crypto'
import { formatError, sanitizeEnv, sanitizeHeaders } from './shared.js'

const RUNS_KEPT = 300
const EVENTS_KEPT = 150
export const RUN_SECRETS_CREDENTIAL_KEY = 'paseo-hub/run-secrets'

const validator = parse => ({
  parse,
  safeParse(value) {
    try { return { success: true, data: parse(value) } } catch (error) { return { success: false, error } }
  },
})

const str = (value, label) => {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${label}: expected a non-empty string`)
  return value
}

const relationshipSchema = validator(value => {
  if (value === null) return null
  for (const key of ['daemonId', 'idempotencyKey', 'hubOrigin', 'webSocketUrl', 'createdAt']) str(value?.[key], key)
  if (!Array.isArray(value.permissions)) throw new Error('permissions: expected an array')
  return value
})

const runSchema = validator(value => {
  for (const key of ['key', 'sessionId', 'cwd', 'createdAt']) str(value?.[key], key)
  return value
})

const eventSchema = validator(value => {
  for (const key of ['id', 'at', 'kind', 'level', 'message']) str(value?.[key], key)
  return value
})

export const DOMAIN_SPEC = {
  name: 'paseo_hub',
  version: 1,
  layout: 'per-record',
  compact: true,
  global: { schema: relationshipSchema, initial: null },
  tables: { runs: { valueSchema: runSchema }, events: { valueSchema: eventSchema } },
}

export async function openDomain(ctx) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(DOMAIN_SPEC, { maxCachedRecords: Math.max(640, RUNS_KEPT * 2, EVENTS_KEPT * 2) })
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => {
        const timer = setTimeout(resolve, 250)
        timer.unref?.()
      })
    }
  }
}

export function stripRunSecrets(run) {
  if (!run || typeof run !== 'object') return run
  const clean = { ...run }
  if (clean.hub && typeof clean.hub === 'object' && typeof clean.hub.url === 'string') {
    clean.hub = { url: clean.hub.url }
  } else if (clean.hub != null) {
    clean.hub = null
  }
  if (!Array.isArray(clean.envKeys)) {
    clean.envKeys = clean.env && typeof clean.env === 'object' ? Object.keys(sanitizeEnv(clean.env)) : []
  }
  delete clean.env
  return clean
}

export function runIdentity(run) {
  if (!run) return null
  const field = value => typeof value === 'string' ? value.trim().slice(0, 200) || null : null
  return {
    title: field(run.title),
    projectSlug: field(run.projectSlug),
    trigger: field(run.trigger),
    createdAt: run.createdAt,
  }
}

export class Journal {
  constructor(domain, log, runs) {
    this.runs = runs
    this.table = domain.table('events')
    this.log = log
    this.seq = 0
    this.records = new Map()
    this.writeChain = Promise.resolve()
    for (const [id, event] of this.table.entries()) this.records.set(id, event)
  }

  enqueue(task) {
    const next = this.writeChain.then(task)
    this.writeChain = next.catch(() => {})
    return next
  }

  add({ kind, level = 'info', message, sessionId = null, detail = null, run }) {
    const at = new Date().toISOString()
    const id = `${Date.now().toString(36)}-${(this.seq++ % 1296).toString(36).padStart(2, '0')}-${randomBytes(3).toString('hex')}`
    const event = { id, at, kind, level, message: String(message).slice(0, 2000), sessionId, detail }
    if (sessionId) event.run = runIdentity(run ?? this.runs?.bySession(sessionId))
    void this.enqueue(async () => {
      await this.table.put(id, event)
      this.records.set(id, event)
      await this.trimLocked()
    }).catch(error => this.log?.('warn', `journal write failed: ${formatError(error)}`))
    return event
  }

  list() {
    return [...this.records.values()].map(event => {
      if (!event.sessionId || event.run) return event
      return { ...event, run: runIdentity(this.runs?.bySession(event.sessionId)) }
    }).toSorted((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id))
  }

  async trimLocked() {
    if (this.records.size <= EVENTS_KEPT) return
    const stale = [...this.records.values()]
      .toSorted((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id))
      .slice(EVENTS_KEPT)
      .map(event => event.id)
    if (!stale.length) return
    for (const id of stale) this.records.delete(id)
    if (typeof this.table.deleteMany === 'function') {
      await this.table.deleteMany(stale)
      return
    }
    for (const id of stale) await this.table.delete(id)
  }

  async trim() {
    await this.enqueue(() => this.trimLocked())
  }

  async clear() {
    await this.enqueue(async () => {
      const keys = typeof this.table.keys === 'function'
        ? [...this.table.keys()]
        : [...this.records.keys()]
      this.records.clear()
      if (!keys.length) return
      if (typeof this.table.deleteMany === 'function') {
        await this.table.deleteMany(keys)
        return
      }
      for (const id of keys) await this.table.delete(id)
    })
  }
}

export class RunSecretStore {
  constructor(credentials, log) {
    this.credentials = credentials ?? null
    this.log = log
    this.cache = new Map()
    this.hydrated = false
    this.hydrating = null
    this.writeChain = Promise.resolve()
  }

  enqueue(task) {
    const next = this.writeChain.then(task)
    this.writeChain = next.catch(() => {})
    return next
  }

  async hydrate() {
    if (this.hydrated) return
    if (this.hydrating) return this.hydrating
    this.hydrating = (async () => {
      if (typeof this.credentials?.readRecord !== 'function') {
        this.hydrated = true
        return
      }
      try {
        const record = await this.credentials.readRecord(RUN_SECRETS_CREDENTIAL_KEY)
        const sessions = record?.kind === 'grant' && record.payload && typeof record.payload.sessions === 'object'
          ? record.payload.sessions
          : null
        if (sessions) {
          for (const [sessionId, entry] of Object.entries(sessions)) {
            if (this.cache.has(sessionId) || !entry || typeof entry !== 'object') continue
            const hubHeaders = sanitizeHeaders(entry.hubHeaders)
            const env = sanitizeEnv(entry.env)
            if (Object.keys(hubHeaders).length > 0 || Object.keys(env).length > 0) {
              this.cache.set(sessionId, { hubHeaders, env })
            }
          }
        }
      } catch (error) {
        this.log?.('warn', `run secrets hydrate failed: ${formatError(error)}`)
      } finally {
        this.hydrated = true
        this.hydrating = null
      }
    })()
    return this.hydrating
  }

  getSync(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) return undefined
    return this.cache.get(sessionId)
  }

  getEnvSync(sessionId) {
    return this.getSync(sessionId)?.env
  }

  async getHubHeaders(sessionId) {
    await this.hydrate()
    return this.cache.get(sessionId)?.hubHeaders ?? {}
  }

  async getEnv(sessionId) {
    await this.hydrate()
    return this.cache.get(sessionId)?.env ?? {}
  }

  async set(sessionId, { hubHeaders = {}, env = {} } = {}) {
    if (typeof sessionId !== 'string' || !sessionId) return
    const cleanHeaders = sanitizeHeaders(hubHeaders)
    const cleanEnv = sanitizeEnv(env)
    if (Object.keys(cleanHeaders).length === 0 && Object.keys(cleanEnv).length === 0) {
      await this.delete(sessionId)
      return
    }
    this.cache.set(sessionId, { hubHeaders: cleanHeaders, env: cleanEnv })
    if (typeof this.credentials?.modifyRecord !== 'function') return
    await this.enqueue(async () => {
      await this.credentials.modifyRecord(RUN_SECRETS_CREDENTIAL_KEY, async current => {
        const existing = current?.kind === 'grant' && current.payload && typeof current.payload.sessions === 'object'
          ? { ...current.payload.sessions }
          : {}
        existing[sessionId] = { hubHeaders: cleanHeaders, env: cleanEnv }
        return { kind: 'grant', payload: { sessions: existing } }
      })
    }).catch(error => this.log?.('warn', `run secrets write failed: ${formatError(error)}`))
  }

  async delete(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) return
    await this.deleteMany([sessionId])
  }

  async deleteMany(sessionIds) {
    const ids = [...new Set((Array.isArray(sessionIds) ? sessionIds : []).filter(id => typeof id === 'string' && id))]
    if (ids.length === 0) return
    for (const id of ids) this.cache.delete(id)
    if (typeof this.credentials?.modifyRecord !== 'function') return
    await this.enqueue(async () => {
      let empty = false
      await this.credentials.modifyRecord(RUN_SECRETS_CREDENTIAL_KEY, async current => {
        const existing = current?.kind === 'grant' && current.payload && typeof current.payload.sessions === 'object'
          ? { ...current.payload.sessions }
          : null
        if (!existing) return undefined
        let changed = false
        for (const id of ids) {
          if (Object.hasOwn(existing, id)) {
            delete existing[id]
            changed = true
          }
        }
        if (!changed) return undefined
        if (Object.keys(existing).length === 0) {
          empty = true
          return { kind: 'grant', payload: { sessions: {} } }
        }
        return { kind: 'grant', payload: { sessions: existing } }
      })
      if (empty && typeof this.credentials?.deleteRecord === 'function') {
        await this.credentials.deleteRecord(RUN_SECRETS_CREDENTIAL_KEY).catch(() => {})
      }
    }).catch(error => this.log?.('warn', `run secrets delete failed: ${formatError(error)}`))
  }
}

export class RunStore {
  constructor(domain, secrets = null) {
    this.domain = domain
    this.table = domain.table('runs')
    this.secrets = secrets
    this.index = new Map()
    this.keyLocks = new Map()
    this.evictChain = Promise.resolve()
    for (const [, run] of this.table.entries()) this.index.set(run.sessionId, run)
  }

  byKey(key) { return this.table.get(key) }
  bySession(sessionId) { return this.index.get(sessionId) }
  sessions() { return [...this.index.keys()] }
  list() { return [...this.index.values()].toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)) }

  withKeyLock(key, task) {
    const prev = this.keyLocks.get(key) ?? Promise.resolve()
    const next = prev.catch(() => {}).then(task)
    this.keyLocks.set(key, next)
    const cleanup = () => {
      if (this.keyLocks.get(key) === next) this.keyLocks.delete(key)
    }
    void next.then(cleanup, cleanup)
    return next
  }

  async writeLocked(run) {
    const clean = stripRunSecrets(run)
    const previous = this.table.get(clean.key)
    await this.table.put(clean.key, clean)
    if (previous !== undefined && previous.sessionId !== clean.sessionId && this.index.get(previous.sessionId)?.key === clean.key) {
      this.index.delete(previous.sessionId)
    }
    this.index.set(clean.sessionId, clean)
    if (clean.archivedAt != null && this.secrets) {
      await this.secrets.delete(clean.sessionId).catch(() => {})
    }
    if (this.table.size > RUNS_KEPT) {
      await this.evictOverflow()
    }
    return clean
  }

  async evictOverflow() {
    const task = this.evictChain.then(async () => {
      if (this.table.size <= RUNS_KEPT) return
      const ordered = [...this.index.values()].toSorted((a, b) => {
        const aStamp = a.lastActivityAt ?? a.createdAt
        const bStamp = b.lastActivityAt ?? b.createdAt
        return bStamp.localeCompare(aStamp)
      })
      const overflow = ordered.slice(RUNS_KEPT)
      const stale = overflow.filter(old => old.archivedAt != null)
      const hardCap = RUNS_KEPT * 2
      if (this.table.size - stale.length > hardCap) {
        const staleKeys = new Set(stale.map(old => old.key))
        for (let i = ordered.length - 1; i >= RUNS_KEPT && this.table.size - stale.length > hardCap; i--) {
          const candidate = ordered[i]
          if (staleKeys.has(candidate.key)) continue
          stale.push(candidate)
          staleKeys.add(candidate.key)
        }
      }
      if (stale.length > 0) {
        const evictedSessions = stale.map(old => old.sessionId)
        for (const old of stale) this.index.delete(old.sessionId)
        await this.table.deleteMany(stale.map(old => old.key))
        if (this.secrets) await this.secrets.deleteMany(evictedSessions).catch(() => {})
      }
    })
    this.evictChain = task.catch(() => {})
    return task
  }

  async put(run) {
    return this.withKeyLock(run.key, () => this.writeLocked(run))
  }

  async update(sessionId, fn) {
    const initial = this.index.get(sessionId)
    if (initial === undefined) return undefined
    return this.withKeyLock(initial.key, async () => {
      const current = this.index.get(sessionId)
      if (current === undefined || current.key !== initial.key) return undefined
      const patch = await fn(current)
      if (patch === undefined || patch === null) return current
      const next = { ...current, ...patch, key: current.key, sessionId: current.sessionId }
      return this.writeLocked(next)
    })
  }

  async patch(sessionId, fn) {
    return this.update(sessionId, fn)
  }

  async remove(key, { expectedSessionId, restore } = {}) {
    return this.withKeyLock(key, async () => {
      const run = this.table.get(key)
      if (run === undefined) return false
      if (expectedSessionId !== undefined && run.sessionId !== expectedSessionId) return false
      if (restore && restore.key === key) await this.writeLocked(restore)
      else await this.table.delete(key)
      if (this.index.get(run.sessionId)?.key === key) {
        this.index.delete(run.sessionId)
      }
      if (this.secrets) {
        await this.secrets.delete(run.sessionId).catch(() => {})
      }
      return true
    })
  }

  async scrubLegacySecrets(archivedSessionIds = []) {
    const archivedSet = new Set(Array.isArray(archivedSessionIds) ? archivedSessionIds : [])
    const runs = [...this.index.values()]
    for (const run of runs) {
      const hasLegacyHubHeaders = run?.hub && typeof run.hub === 'object' && Object.hasOwn(run.hub, 'headers')
      const hasLegacyEnv = run && typeof run === 'object' && Object.hasOwn(run, 'env')
      if (!hasLegacyHubHeaders && !hasLegacyEnv) continue
      const isArchived = run.archivedAt != null || archivedSet.has(run.sessionId)
      const legacyHeaders = sanitizeHeaders(run.hub?.headers)
      const legacyEnv = sanitizeEnv(run.env)
      const hasSecrets = Object.keys(legacyHeaders).length > 0 || Object.keys(legacyEnv).length > 0
      if (!isArchived && hasSecrets && this.secrets && !this.secrets.getSync(run.sessionId)) {
        await this.secrets.set(run.sessionId, { hubHeaders: legacyHeaders, env: legacyEnv })
      }
      await this.withKeyLock(run.key, async () => {
        const latest = this.index.get(run.sessionId)
        if (!latest || latest.key !== run.key) return
        const clean = stripRunSecrets(latest)
        await this.table.put(clean.key, clean)
        this.index.set(clean.sessionId, clean)
      })
    }
  }
}
