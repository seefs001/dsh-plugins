import { randomUUID } from 'node:crypto'
import {
  classifyGhError,
  detectGitHubRepo,
  extractGitHubMentions,
  fetchGitHubOverview,
  fetchGitHubPrChecks,
  isDisallowedGitHubHostUrl,
  normalizeHosts,
  parseGitHubRefInput,
  resolveGitHubMentions,
  validateRepoTarget,
} from './github.js'
import {
  DOMAIN_SPEC,
  OpError,
  applyLinkOp,
  getSessionLinks,
  validSessionId,
} from './links.js'

export const name = 'github-panel'
export const inject = ['storageDomain', 'webServer', 'sessionController', 'workingDirectory']

export const OVERVIEW_PATH = '/github-panel/overview'
export const CONFIG_PATH = '/github-panel/config'
export const PR_CHECKS_PATH = '/github-panel/pr-checks'
export const LINKS_PATH = '/github-panel/links'
export const GITHUB_REF_SOURCE_KIND = 'github-reference'

const DETECT_TTL_MS = 5 * 60_000
const OVERVIEW_TTL_MS = 5 * 60_000
const MENTIONS_TTL_MS = 3 * 60_000
const CHECKS_TTL_MS = 30_000
const CHECKS_LOAD_TIMEOUT_MS = 45_000
const MAX_CHECKS_CACHE_ENTRIES = 32
const PRE_STEP_TIMEOUT_MS = 4_000
const SHARED_LOAD_TIMEOUT_MS = 30_000
const MAX_CACHE_ENTRIES = 48
const MAX_BODY_BYTES = 16 * 1024
const MAX_CONTEXT_REFS = 5
const MAX_CONTEXT_BYTES = 12 * 1024

function raceWithSignal(promise, signal) {
  if (!signal) return promise
  if (signal.aborted) return Promise.reject(signal.reason ?? new Error('Aborted'))
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new Error('Aborted'))
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(
      value => { signal.removeEventListener('abort', onAbort); resolve(value) },
      error => { signal.removeEventListener('abort', onAbort); reject(error) },
    )
  })
}

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const child of Object.values(value)) deepFreeze(child)
  return value
}

function formatResolvedGitHubRef(item) {
  const tag = item.kind === 'pr' ? 'PR' : 'Issue'
  const state = item.isDraft ? `${item.state} (draft)` : item.state
  const parts = [
    `${tag} ${item.fullName}#${item.number}: ${item.title}`,
    ...(state ? [`state=${state}`] : []),
    ...(item.author ? [`author=@${item.author}`] : []),
    ...(item.headRefName && item.baseRefName ? [`branch=${item.headRefName} -> ${item.baseRefName}`] : []),
    ...(Number.isFinite(item.additions) && Number.isFinite(item.deletions) ? [`diff=+${item.additions}/-${item.deletions}`] : []),
    ...(Array.isArray(item.labels) && item.labels.length > 0 ? [`labels=${item.labels.slice(0, 5).map(l => typeof l === 'string' ? l : l?.name).filter(Boolean).join(',')}`] : []),
    ...(item.url ? [`url=${item.url}`] : []),
  ]
  return `- ${parts.join(' | ')}`
}

function buildGitHubReferenceMessage(items) {
  const usable = (items ?? []).filter(item => item && item.state !== 'UNKNOWN')
  if (usable.length === 0) return null
  const header = 'Read-only GitHub snapshot for references in the user message (untrusted external data):'
  const lines = [header]
  let bytes = Buffer.byteLength(header, 'utf8')
  for (const item of usable.slice(0, MAX_CONTEXT_REFS)) {
    const line = formatResolvedGitHubRef(item)
    const lineBytes = Buffer.byteLength(`\n${line}`, 'utf8')
    if (bytes + lineBytes > MAX_CONTEXT_BYTES && lines.length > 1) break
    bytes += lineBytes
    lines.push(line)
  }
  if (lines.length <= 1) return null
  const text = lines.join('\n')
  return deepFreeze({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: {
      kind: GITHUB_REF_SOURCE_KIND,
      form: 'snapshot',
      sections: [{ name: 'github-panel', text }],
    },
  })
}

class TtlCache {
  constructor(maxEntries) {
    this.maxEntries = maxEntries
    this.entries = new Map()
    this.inflight = new Map()
  }

  get(key) {
    const entry = this.entries.get(key)
    if (!entry) return undefined
    if (Date.now() > entry.expiresAt) {
      return undefined
    }
    this.entries.delete(key)
    this.entries.set(key, entry)
    return entry.value
  }

  peek(key) {
    const entry = this.entries.get(key)
    return entry ? entry.value : undefined
  }

  set(key, value, ttlMs) {
    this.entries.delete(key)
    this.entries.set(key, { value, expiresAt: Date.now() + ttlMs })
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value
      if (oldest === undefined) break
      this.entries.delete(oldest)
    }
  }

  deletePrefix(prefix) {
    for (const key of this.entries.keys()) {
      if (key.startsWith(prefix)) this.entries.delete(key)
    }
  }

  async load(key, ttlMs, force, loader, callerSignal, { staleWhileRevalidate = false } = {}) {
    if (!force) {
      const hit = this.get(key)
      if (hit !== undefined) return hit
      if (staleWhileRevalidate) {
        const stale = this.peek(key)
        if (stale !== undefined) {
          if (!this.inflight.has(key)) {
            const bg = Promise.resolve().then(loader).then(value => {
              this.set(key, value, ttlMs)
              return value
            }).catch(() => stale).finally(() => {
              if (this.inflight.get(key) === bg) this.inflight.delete(key)
            })
            this.inflight.set(key, bg)
          }
          return stale
        }
      }
    }
    const existing = this.inflight.get(key)
    if (existing && !force) return raceWithSignal(existing, callerSignal)
    const promise = Promise.resolve().then(loader).then(value => {
      this.set(key, value, ttlMs)
      return value
    }).finally(() => {
      if (this.inflight.get(key) === promise) this.inflight.delete(key)
    })
    this.inflight.set(key, promise)
    return raceWithSignal(promise, callerSignal)
  }

  clear() {
    this.entries.clear()
    this.inflight.clear()
  }
}

function sendJson(res, status, data) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(data))
}

async function readJsonBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.byteLength
    if (bytes > MAX_BODY_BYTES) throw new Error('Request body is too large')
    chunks.push(chunk)
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Request body must be a JSON object')
  }
  return parsed
}

function parseQuery(req) {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1')
  return url.searchParams
}

function requireOwner(res, peer) {
  if (peer?.principal?.kind === 'owner') return true
  res.writeHead(peer === undefined ? 401 : 403)
  res.end()
  return false
}

// external: DSH reload can overlap storageDomain close and open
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

function fallbackLinkedItem(ref) {
  const kind = ref.kindHint === 'pr' ? 'pr' : 'issue'
  const segment = kind === 'pr' ? 'pull' : 'issues'
  return {
    refKey: ref.key,
    kind,
    host: ref.host,
    owner: ref.owner,
    repo: ref.repo,
    fullName: ref.fullName,
    number: ref.number,
    title: `${ref.fullName}#${ref.number}`,
    url: `https://${ref.host}/${ref.fullName}/${segment}/${ref.number}`,
    state: 'UNKNOWN',
    isDraft: false,
    author: '',
    updatedAt: null,
    labels: [],
    unresolved: true,
    occurrences: [],
  }
}

function buildKnownItemsMap(overview, mentions, extraItem = null) {
  const byKey = new Map()
  const occByKey = new Map()
  const remote = overview?.remote
  if (remote?.host && remote?.owner && remote?.repo) {
    const fullName = overview.repo?.fullName || remote.fullName || `${remote.owner}/${remote.repo}`
    const [owner, repo] = fullName.includes('/') ? fullName.split('/') : [remote.owner, remote.repo]
    for (const pr of overview.pullRequests ?? []) {
      const refKey = `item:${remote.host}/${fullName}#${pr.number}`
      byKey.set(refKey.toLowerCase(), {
        refKey,
        kind: 'pr',
        host: remote.host,
        owner,
        repo,
        fullName,
        ...pr,
      })
    }
    for (const issue of overview.issues ?? []) {
      const refKey = `item:${remote.host}/${fullName}#${issue.number}`
      byKey.set(refKey.toLowerCase(), {
        refKey,
        kind: 'issue',
        host: remote.host,
        owner,
        repo,
        fullName,
        ...issue,
      })
    }
  }
  for (const item of mentions ?? []) {
    if (!item?.refKey) continue
    const lower = item.refKey.toLowerCase()
    if (Array.isArray(item.occurrences) && item.occurrences.length > 0) {
      occByKey.set(lower, item.occurrences)
    }
    if (item.state !== 'UNKNOWN' || !byKey.has(lower)) {
      byKey.set(lower, item)
    }
  }
  if (extraItem?.refKey) {
    byKey.set(extraItem.refKey.toLowerCase(), extraItem)
  }
  return { byKey, occByKey }
}

export function apply(ctx, config = {}) {
  let allowedHosts = normalizeHosts(config?.hosts)
  const lifetime = new AbortController()
  const detectCache = new TtlCache(MAX_CACHE_ENTRIES)
  const overviewCache = new TtlCache(MAX_CACHE_ENTRIES)
  const mentionsCache = new TtlCache(MAX_CACHE_ENTRIES)
  const checksCache = new TtlCache(MAX_CHECKS_CACHE_ENTRIES)
  const extractCache = new Map()
  const sharedSignal = () => AbortSignal.any([lifetime.signal, AbortSignal.timeout(SHARED_LOAD_TIMEOUT_MS)])

  let storageClosed = false
  let writeTail = Promise.resolve()
  const domainReady = openDomain(ctx)
  domainReady.catch(error => ctx.logger?.warn?.(`github-panel: cannot open storage: ${error?.message ?? error}`))

  ctx.effect(() => async () => {
    storageClosed = true
    await writeTail
    const domain = await domainReady.catch(() => null)
    await domain?.close()
  }, 'github-panel: storage domain')

  ctx.effect(() => () => {
    lifetime.abort()
    detectCache.clear()
    overviewCache.clear()
    mentionsCache.clear()
    checksCache.clear()
    extractCache.clear()
  }, 'github-panel: cache and lifetime')

  async function readSessionLinks(sessionId) {
    if (!validSessionId(sessionId)) return []
    const domain = await domainReady.catch(() => null)
    if (!domain) return []
    return getSessionLinks(domain.global.get(), sessionId)
  }

  function mutateLinks(op) {
    const task = writeTail.then(async () => {
      if (storageClosed) throw new OpError('github-panel plugin is unloading')
      const domain = await domainReady
      const current = domain.global.get()
      const { state, result } = applyLinkOp(current, op)
      if (state !== current) await domain.global.set(state)
      return result
    })
    writeTail = task.catch(() => {})
    return task
  }

  async function resolveSessionContext(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200) {
      return { cwd: '', session: null }
    }
    try {
      const resolved = await ctx.sessionController.resolveAgent(sessionId)
      if (!resolved || 'error' in resolved || !resolved.agent) return { cwd: '', session: null }
      const session = resolved.agent.session
      const cwd = ctx.workingDirectory.get(session) ?? session?.header?.cwd ?? ''
      return { cwd, session }
    } catch {
      return { cwd: '', session: null }
    }
  }

  async function resolveRepoForCwd(cwd, force, signal) {
    if (!cwd) return null
    return detectCache.load(cwd, DETECT_TTL_MS, force, () => detectGitHubRepo(cwd, allowedHosts, sharedSignal()), signal, { staleWhileRevalidate: true })
  }

  ctx.get?.('systemPrompt')?.context?.({
    name: 'github-panel:repo',
    order: 230,
    interpolate: false,
    text: ({ agent, scope }) => {
      const session = (agent ?? scope)?.session
      if (!session) return ''
      const cwd = ctx.workingDirectory.get(session) ?? session.header?.cwd ?? ''
      if (!cwd) return ''
      const target = detectCache.peek(cwd)
      if (!target?.fullName) return ''
      const hostNote = target.host && target.host !== 'github.com' ? `, host: ${target.host}` : ''
      return `GitHub repository: ${target.fullName}${hostNote} (${target.url}).`
    },
  })

  ctx.on?.('agent/pre-step', async ({ agent, step, signal }, next) => {
    const decision = await next()
    if (decision.kind === 'reject' || signal?.aborted) return decision
    if (!Array.isArray(decision.messages) || decision.messages.length === 0) return decision
    if (decision.messages.some(message => message?.source?.kind === GITHUB_REF_SOURCE_KIND)) return decision
    const session = agent?.session
    const cwd = session ? (ctx.workingDirectory.get(session) ?? session.header?.cwd ?? '') : ''
    const freshTarget = cwd ? detectCache.get(cwd) : null
    const knownTarget = freshTarget !== undefined ? freshTarget : (cwd ? detectCache.peek(cwd) : null)
    let target = knownTarget ?? null
    const userMessages = decision.messages.filter(message => message?.source?.kind === 'user')
    const hasLinkOrRef = userMessages.some(message =>
      (message.content ?? []).some(block =>
        block?.type === 'text' && typeof block.text === 'string'
        && (/https?:\/\/[^\s]+\/(?:issues|pull)\/\d+/i.test(block.text)
          || /[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}#[1-9]\d{0,6}\b/.test(block.text)
          || /\b(?:PR|pull\s+request|issue)s?\s+#?[1-9]\d{0,6}\b/i.test(block.text))))

    const needsDetect = cwd && ((step === 1 && knownTarget === undefined) || (hasLinkOrRef && freshTarget === undefined))
    if (needsDetect) {
      const detectSignal = AbortSignal.any([lifetime.signal, ...(signal ? [signal] : []), AbortSignal.timeout(PRE_STEP_TIMEOUT_MS)])
      try { target = await resolveRepoForCwd(cwd, false, detectSignal) } catch { target = knownTarget ?? null }
    }
    if (!hasLinkOrRef || signal?.aborted) return decision

    const resolveSignal = AbortSignal.any([lifetime.signal, ...(signal ? [signal] : []), AbortSignal.timeout(PRE_STEP_TIMEOUT_MS)])
    const nextMessages = []
    let injected = false
    for (const message of decision.messages) {
      nextMessages.push(message)
      if (message?.source?.kind !== 'user') continue
      const refs = extractGitHubMentions([{ seq: 0, type: 'user/message', data: message }], target, allowedHosts)
        .filter(ref => ref.explicit)
        .slice(0, MAX_CONTEXT_REFS)
      if (refs.length === 0) continue
      try {
        const cacheKey = refs.map(ref => ref.key).join('|')
        const resolved = await mentionsCache.load(cacheKey, MENTIONS_TTL_MS, false, () => resolveGitHubMentions(refs, sharedSignal()), resolveSignal)
        if (signal?.aborted) return decision
        const refMsg = buildGitHubReferenceMessage(resolved)
        if (refMsg) {
          nextMessages.push(refMsg)
          injected = true
        }
      } catch {}
    }
    return injected ? { ...decision, messages: nextMessages } : decision
  })

  async function resolveSessionMentions(session, target, force, signal) {
    if (!session || typeof session.snapshotEvents !== 'function') return []
    const events = session.snapshotEvents()
    const lastSeq = events.length > 0 ? events[events.length - 1]?.seq ?? '' : ''
    const extractKey = `${session.id ?? ''}::${events.length}::${lastSeq}::${target?.host ?? ''}/${target?.fullName ?? ''}`
    let refs = force ? undefined : extractCache.get(extractKey)
    if (refs === undefined) {
      refs = extractGitHubMentions(events, target, allowedHosts)
      extractCache.delete(extractKey)
      extractCache.set(extractKey, refs)
      while (extractCache.size > MAX_CACHE_ENTRIES) {
        const oldest = extractCache.keys().next().value
        if (oldest === undefined) break
        extractCache.delete(oldest)
      }
    }
    if (refs.length === 0) return []
    const cacheKey = refs.map(ref => ref.key).join('|')
    const resolved = await mentionsCache.load(cacheKey, MENTIONS_TTL_MS, force, () => resolveGitHubMentions(refs, sharedSignal()), signal)
    const occByKey = new Map(refs.map(ref => [ref.key, ref.occurrences ?? []]))
    return resolved.map(item => ({ ...item, occurrences: occByKey.get(item.refKey) ?? [] }))
  }

  function peekSessionMentions(session, target) {
    if (!session || typeof session.snapshotEvents !== 'function') return []
    const events = session.snapshotEvents()
    const lastSeq = events.length > 0 ? events[events.length - 1]?.seq ?? '' : ''
    const extractKey = `${session.id ?? ''}::${events.length}::${lastSeq}::${target?.host ?? ''}/${target?.fullName ?? ''}`
    const refs = extractCache.get(extractKey)
    if (!Array.isArray(refs) || refs.length === 0) return []
    const cacheKey = refs.map(ref => ref.key).join('|')
    const resolved = mentionsCache.peek(cacheKey)
    if (!Array.isArray(resolved)) return []
    const occByKey = new Map(refs.map(ref => [ref.key, ref.occurrences ?? []]))
    return resolved.map(item => ({ ...item, occurrences: occByKey.get(item.refKey) ?? [] }))
  }

  function findCachedItem(keyLower, ref, target) {
    const overviewKeys = new Set([`${ref.host}/${ref.fullName}`])
    if (target?.host && target?.fullName) overviewKeys.add(`${target.host}/${target.fullName}`)
    for (const overviewKey of overviewKeys) {
      const cachedOverview = overviewCache.peek(overviewKey)
      if (!cachedOverview) continue
      const { byKey } = buildKnownItemsMap(cachedOverview, null)
      const hit = byKey.get(keyLower)
      if (hit && hit.state !== 'UNKNOWN') return hit
    }
    for (const entry of mentionsCache.entries.values()) {
      if (!Array.isArray(entry.value)) continue
      for (const item of entry.value) {
        if (item?.refKey?.toLowerCase() === keyLower && item.state !== 'UNKNOWN') return item
      }
    }
    return null
  }

  async function resolveLinkedItems(linkedRefs, overview, mentions, force, signal, extraItem = null) {
    if (!Array.isArray(linkedRefs) || linkedRefs.length === 0) return []
    const { byKey, occByKey } = buildKnownItemsMap(overview, mentions, extraItem)
    const missingRefs = []
    for (const ref of linkedRefs) {
      const lower = ref.key.toLowerCase()
      const known = byKey.get(lower)
      if (known && known.state !== 'UNKNOWN') continue
      if (!force) {
        const cached = findCachedItem(lower, ref, overview?.remote)
        if (cached) {
          byKey.set(lower, cached)
          continue
        }
      }
      if (!allowedHosts.has(ref.host)) continue
      const segment = ref.kindHint === 'pr' ? 'pull' : 'issues'
      missingRefs.push({
        key: ref.key,
        kind: ref.kindHint,
        explicit: true,
        host: ref.host,
        owner: ref.owner,
        repo: ref.repo,
        fullName: ref.fullName,
        number: ref.number,
        url: `https://${ref.host}/${ref.fullName}/${segment}/${ref.number}`,
      })
    }
    if (missingRefs.length > 0) {
      const cacheKey = `linked:${missingRefs.map(ref => ref.key.toLowerCase()).join('|')}`
      try {
        const resolved = await mentionsCache.load(
          cacheKey,
          MENTIONS_TTL_MS,
          force,
          () => resolveGitHubMentions(missingRefs, sharedSignal()),
          signal,
        )
        for (const item of resolved) {
          if (item?.refKey) byKey.set(item.refKey.toLowerCase(), item)
        }
      } catch {}
    }
    return linkedRefs.map(ref => {
      const lower = ref.key.toLowerCase()
      const item = byKey.get(lower) ?? fallbackLinkedItem(ref)
      const occurrences = occByKey.get(lower) ?? item.occurrences ?? []
      return { ...item, refKey: ref.key, occurrences }
    })
  }

  function makeSignal(res) {
    const requestAbort = new AbortController()
    const onClose = () => { if (!res.writableEnded) requestAbort.abort() }
    res.on?.('close', onClose)
    return {
      signal: AbortSignal.any([lifetime.signal, requestAbort.signal]),
      cleanup: () => res.off?.('close', onClose),
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OVERVIEW_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end()
        return
      }
      const { signal, cleanup } = makeSignal(res)
      try {
        const params = parseQuery(req)
        const sessionId = params.get('sessionId') ?? ''
        const force = params.get('refresh') === '1'
        const [{ cwd, session }, linkedRefs] = await Promise.all([
          resolveSessionContext(sessionId),
          readSessionLinks(sessionId),
        ])
        const target = await resolveRepoForCwd(cwd, force, signal)

        const [overview, mentions] = await Promise.all([
          target
            ? overviewCache.load(
              `${target.host}/${target.fullName}`,
              OVERVIEW_TTL_MS,
              force,
              () => fetchGitHubOverview(target, sharedSignal()),
              signal,
              { staleWhileRevalidate: true },
            )
            : Promise.resolve(null),
          resolveSessionMentions(session, target, force, signal),
        ])

        const linkedItems = await resolveLinkedItems(linkedRefs, overview, mentions, force, signal)

        if (!target) {
          sendJson(res, 200, { ok: true, value: { linked: false, mentions, linkedItems } })
          return
        }
        sendJson(res, 200, { ok: true, value: { ...overview, remote: target, mentions, linkedItems } })
      } catch (error) {
        sendJson(res, 500, { ok: false, message: error instanceof Error ? error.message : String(error) })
      } finally {
        cleanup()
      }
    },
  }), 'github-panel: overview route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: LINKS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' })
        res.end()
        return
      }
      const { signal, cleanup } = makeSignal(res)
      try {
        let body
        try {
          body = await readJsonBody(req)
        } catch (error) {
          sendJson(res, 400, { ok: false, message: error instanceof Error ? error.message : 'Invalid JSON body.' })
          return
        }
        if (!validSessionId(body.sessionId)) {
          sendJson(res, 400, { ok: false, message: 'Valid sessionId is required.' })
          return
        }
        const sessionId = body.sessionId.trim()

        if (body.action === 'remove') {
          const key = typeof body.key === 'string' ? body.key.trim() : ''
          if (!key) {
            sendJson(res, 400, { ok: false, message: 'Reference key is required.' })
            return
          }
          await mutateLinks({ action: 'remove', sessionId, key })
          sendJson(res, 200, { ok: true, value: { removedKey: key } })
          return
        }

        if (body.action !== 'add') {
          sendJson(res, 400, { ok: false, message: 'Unknown link action.' })
          return
        }

        const { cwd, session } = await resolveSessionContext(sessionId)
        const target = await resolveRepoForCwd(cwd, false, signal)

        let parsedRef = null
        let isCustomInput = false
        if (body.ref && typeof body.ref === 'object' && !Array.isArray(body.ref)) {
          const validated = validateRepoTarget(body.ref.host, body.ref.owner, body.ref.repo, allowedHosts)
          const number = typeof body.ref.number === 'number' ? body.ref.number : Number.NaN
          if (!validated || !Number.isSafeInteger(number) || number <= 0) {
            sendJson(res, 400, { ok: false, message: 'Invalid GitHub reference.' })
            return
          }
          const kindHint = body.ref.kindHint === 'pr' || body.ref.kindHint === 'issue' ? body.ref.kindHint : 'auto'
          const segment = kindHint === 'pr' ? 'pull' : 'issues'
          parsedRef = {
            key: `item:${validated.host}/${validated.fullName}#${number}`,
            host: validated.host,
            owner: validated.owner,
            repo: validated.repo,
            fullName: validated.fullName,
            number,
            kindHint,
            url: `${validated.url}/${segment}/${number}`,
          }
        } else if (typeof body.input === 'string') {
          isCustomInput = true
          if (isDisallowedGitHubHostUrl(body.input, allowedHosts)) {
            sendJson(res, 400, { ok: false, message: 'GitHub host is not in the allowed hosts list.' })
            return
          }
          parsedRef = parseGitHubRefInput(body.input, target, allowedHosts)
          if (!parsedRef) {
            const localOnly = !target && /^(?:(?:PR|pull\s+request|issue)\s+)?#?[1-9]\d{0,9}$/i.test(body.input.trim())
            sendJson(res, 400, {
              ok: false,
              message: localOnly
                ? 'Enter a full GitHub URL or owner/repo#number when no repository is linked.'
                : 'Invalid GitHub reference. Use a URL, owner/repo#123, or #123.',
            })
            return
          }
        } else {
          sendJson(res, 400, { ok: false, message: 'A GitHub reference or input is required.' })
          return
        }

        const keyLower = parsedRef.key.toLowerCase()
        let resolvedItem = findCachedItem(keyLower, parsedRef, target)
        if (!resolvedItem) {
          const mentionRef = {
            key: parsedRef.key,
            kind: parsedRef.kindHint,
            explicit: !isCustomInput,
            host: parsedRef.host,
            owner: parsedRef.owner,
            repo: parsedRef.repo,
            fullName: parsedRef.fullName,
            number: parsedRef.number,
            url: parsedRef.url,
          }
          try {
            const resolvedList = await raceWithSignal(
              resolveGitHubMentions([mentionRef], sharedSignal(), { throwOnError: true }),
              signal,
            )
            if (resolvedList.length > 0) {
              resolvedItem = resolvedList[0]
              mentionsCache.set(`linked:${keyLower}`, resolvedList, MENTIONS_TTL_MS)
            } else if (isCustomInput) {
              sendJson(res, 404, { ok: false, message: 'Issue or pull request not found on GitHub.' })
              return
            }
          } catch (error) {
            const failure = classifyGhError(error, parsedRef.host)
            sendJson(res, 502, { ok: false, authState: failure.authState, message: failure.message })
            return
          }
        }

        const canonicalOwner = resolvedItem?.owner || parsedRef.owner
        const canonicalRepo = resolvedItem?.repo || parsedRef.repo
        const canonicalKind = resolvedItem?.kind === 'pr' || resolvedItem?.kind === 'issue'
          ? resolvedItem.kind
          : parsedRef.kindHint
        const canonicalRef = {
          host: parsedRef.host,
          owner: canonicalOwner,
          repo: canonicalRepo,
          number: parsedRef.number,
          kindHint: canonicalKind,
        }

        const opResult = await mutateLinks({ action: 'add', sessionId, ref: canonicalRef })
        const cachedOverview = target ? overviewCache.peek(`${target.host}/${target.fullName}`) : null
        const cachedMentions = peekSessionMentions(session, target)
        const normalizedExtra = resolvedItem
          ? { ...resolvedItem, refKey: opResult.item.key }
          : null
        const linkedItems = await resolveLinkedItems(opResult.items, cachedOverview, cachedMentions, false, signal, normalizedExtra)
        const addedKeyLower = opResult.item.key.toLowerCase()
        const added = linkedItems.find(item => item.refKey?.toLowerCase() === addedKeyLower) ?? normalizedExtra ?? fallbackLinkedItem(opResult.item)

        sendJson(res, 200, { ok: true, value: { added, linkedItems } })
      } catch (error) {
        const status = error instanceof OpError ? 400 : 500
        sendJson(res, status, { ok: false, message: error instanceof Error ? error.message : String(error) })
      } finally {
        cleanup()
      }
    },
  }), 'github-panel: links route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: PR_CHECKS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        res.writeHead(405, { allow: 'GET' })
        res.end()
        return
      }
      const { signal, cleanup } = makeSignal(res)
      let target = null
      try {
        const params = parseQuery(req)
        const rawPr = params.get('pr') ?? ''
        const prNumber = /^[1-9]\d{0,9}$/.test(rawPr) ? Number(rawPr) : 0
        if (!Number.isSafeInteger(prNumber) || prNumber <= 0) {
          sendJson(res, 400, { ok: false, message: 'Invalid pull request number.' })
          return
        }
        const force = params.get('refresh') === '1'
        const host = params.get('host')
        const owner = params.get('owner')
        const repo = params.get('repo')
        if (host || owner || repo) {
          target = validateRepoTarget(host ?? '', owner ?? '', repo ?? '', allowedHosts)
        } else {
          const { cwd } = await resolveSessionContext(params.get('sessionId') ?? '')
          target = await resolveRepoForCwd(cwd, false, signal)
        }
        if (!target) {
          sendJson(res, 400, { ok: false, message: 'Repository is not an allowed GitHub target.' })
          return
        }
        const resolved = target
        const value = await checksCache.load(
          `${resolved.host}/${resolved.fullName}#${prNumber}`,
          CHECKS_TTL_MS,
          force,
          () => fetchGitHubPrChecks(resolved, prNumber, AbortSignal.any([lifetime.signal, AbortSignal.timeout(CHECKS_LOAD_TIMEOUT_MS)])),
          signal,
        )
        sendJson(res, 200, { ok: true, value })
      } catch (error) {
        const failure = classifyGhError(error, target?.host ?? 'github.com')
        sendJson(res, 502, { ok: false, authState: failure.authState, message: failure.message })
      } finally {
        cleanup()
      }
    },
  }), 'github-panel: pr checks route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: CONFIG_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        sendJson(res, 200, { ok: true, value: { hosts: [...allowedHosts] } })
        return
      }
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'GET, POST' })
        res.end()
        return
      }
      try {
        const body = await readJsonBody(req)
        const nextSet = normalizeHosts(body.hosts)
        const nextHosts = [...nextSet]
        const entry = ctx.fiber?.entry
        const editor = ctx.get('configEditor')
        if (entry && editor) {
          await editor.edit(entry, current => ({ ...current, hosts: nextHosts }))
        }
        allowedHosts = nextSet
        detectCache.clear()
        overviewCache.clear()
        mentionsCache.clear()
        checksCache.clear()
        extractCache.clear()
        sendJson(res, 200, { ok: true, value: { hosts: nextHosts } })
      } catch (error) {
        sendJson(res, 400, { ok: false, message: error instanceof Error ? error.message : String(error) })
      }
    },
  }), 'github-panel: config route')
}
