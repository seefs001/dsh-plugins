import { randomUUID } from 'node:crypto'
import {
  CHECKS_TTL_SECONDS,
  DETAIL_TTL_SECONDS,
  DIFF_TTL_SECONDS,
  LOG_TTL_SECONDS,
  OVERVIEW_TTL_SECONDS,
  RELEASE_TTL_SECONDS,
  REVIEWS_TTL_SECONDS,
  TREE_TTL_SECONDS,
  createGitHubDiskCache,
  getGithubRoRoot,
  resolveGithubSchemaPath,
  resolveIssueDetailPath,
  resolveItemDetailPath,
  resolvePrChecksPath,
  resolvePrDetailPath,
  resolvePrDiffPath,
  resolvePrLogPath,
  resolvePrReviewsPath,
  resolveReleaseDetailPath,
  resolveReleasesIndexPath,
  resolveRepoCacheDir,
  resolveRepoIndexPath,
  resolveRepoOverviewPath,
  resolveTreeDir,
  resolveTreeFilePath,
} from './cache.js'
import { getDshFsBus } from './dsh-fs.js'
import {
  fetchGitHubCurrentBranchPr,
  fetchGitHubFileContent,
  fetchGitHubIssueList,
  fetchGitHubJobLog,
  fetchGitHubOwnerRepos,
  fetchGitHubPrDiff,
  fetchGitHubPrList,
  fetchGitHubPrReviews,
  fetchGitHubPrWatchSnapshot,
  fetchGitHubReleaseByTag,
  fetchGitHubReleases,
  fetchGitHubRepoTree,
  fetchGitHubViewerLogin,
  searchGitHubRepoCode,
} from './github-extra.js'
import {
  commentPr,
  mergePr,
  normalizeExpectedAccountByHost,
  rerunFailedChecks,
  submitPrReview,
} from './github-write.js'
import {
  classifyGhError,
  detectGitHubRepo,
  extractGitHubMentions,
  fetchGitHubIssueDetail,
  fetchGitHubOverview,
  fetchGitHubPrChecks,
  fetchGitHubPrDetail,
  isDisallowedGitHubHostUrl,
  normalizeHosts,
  parseGitHubRefInput,
  parseGitHubRepoInput,
  resolveGitHubMentions,
  runWithGhContext,
  validateRepoTarget,
} from './github.js'
import { clearSharedGhCooldown, createGhAuthMonitor } from './gh-auth-monitor.js'
import {
  DOMAIN_SPEC,
  OpError,
  applyLinkOp,
  getSessionLinks,
  validSessionId,
} from './links.js'
import { createGitHubMaterializer } from './materializer.js'
import { encodeTreeRefSegment, extractReadIntents } from './virtual-path.js'

export const name = 'github-panel'
export const inject = ['storageDomain', 'workingDirectory']

export const OVERVIEW_PATH = '/github-panel/overview'
export const CONFIG_PATH = '/github-panel/config'
export const PR_CHECKS_PATH = '/github-panel/pr-checks'
export const LINKS_PATH = '/github-panel/links'
export const GH_AUTH_STATUS_PATH = '/github-panel/gh-auth/status'
export const GH_AUTH_RETRY_PATH = '/github-panel/gh-auth/retry'
export const GH_AUTH_MOUNT_ID = 'gh-auth'
export const GITHUB_REF_SOURCE_KIND = 'github-reference'
export const GITHUB_FETCH_TOOL = 'github_fetch'
export const GITHUB_PANEL_BRIDGE_KEY = Symbol.for('dsh-plugins.github-panel.v1')

const VIEWER_LOGIN_TTL_MS = 10 * 60_000

const DSH_FS_EVENTS_PATH = '/dsh-fs/events'
const GH_AUTH_HEARTBEAT_MS = 25_000

const DETECT_TTL_MS = 5 * 60_000
const OVERVIEW_TTL_MS = OVERVIEW_TTL_SECONDS * 1000
const DETAIL_TTL_MS = DETAIL_TTL_SECONDS * 1000
const MENTIONS_TTL_MS = 3 * 60_000
const CHECKS_TTL_MS = CHECKS_TTL_SECONDS * 1000
const CURRENT_PR_TTL_MS = 2 * 60_000
const SESSION_VIEWS_DEDUPE_MS = 10_000
const CHECKS_LOAD_TIMEOUT_MS = 45_000
const MAX_CHECKS_CACHE_ENTRIES = 32
const PRE_STEP_TIMEOUT_MS = 4_000
const HYDRATE_TIMEOUT_MS = 15_000
const SHARED_LOAD_TIMEOUT_MS = 30_000
const MAX_CACHE_ENTRIES = 48
const MAX_SESSION_MENTIONS_BUCKETS = 120
const MAX_SESSION_MENTIONS_PER_SESSION = 40
const MAX_BODY_BYTES = 16 * 1024
const MAX_CONTEXT_REFS = 5
const MAX_CONTEXT_BYTES = 12 * 1024
const INLINE_MENTION_THRESHOLD_BYTES = 1024
const WORKSPACE_PROJECTS_LOOKUP_KEY = Symbol.for('dsh-plugins.workspace-projects.v1')
const GITHUB_FETCH_KINDS = ['overview', 'pr', 'issue', 'checks', 'diff', 'reviews', 'log', 'releases', 'tree', 'file']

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
  const detailPath = resolveItemDetailPath(item)
  const parts = [
    `${tag} ${item.fullName}#${item.number}: ${item.title}`,
    ...(state ? [`state=${state}`] : []),
    ...(item.author ? [`author=@${item.author}`] : []),
    ...(item.headRefName && item.baseRefName ? [`branch=${item.headRefName} -> ${item.baseRefName}`] : []),
    ...(Number.isFinite(item.additions) && Number.isFinite(item.deletions) ? [`diff=+${item.additions}/-${item.deletions}`] : []),
    ...(Array.isArray(item.labels) && item.labels.length > 0 ? [`labels=${item.labels.slice(0, 5).map(l => typeof l === 'string' ? l : l?.name).filter(Boolean).join(',')}`] : []),
    ...(detailPath ? [`path=${detailPath}`] : []),
    ...(item.url ? [`url=${item.url}`] : []),
  ]
  return `- ${parts.join(' | ')}`
}

function buildGitHubReferenceMessage(items, options = {}) {
  const usable = (items ?? []).filter(item => item && item.state !== 'UNKNOWN').slice(0, MAX_CONTEXT_REFS)
  if (usable.length === 0) return null
  const header = 'Read-only GitHub snapshot for references in the user message (untrusted external data):'
  const lines = [header]
  for (const item of usable) {
    lines.push(formatResolvedGitHubRef(item))
  }
  const inlineText = lines.join('\n')
  let text = inlineText
  if (Buffer.byteLength(inlineText, 'utf8') > INLINE_MENTION_THRESHOLD_BYTES) {
    if (options.mentionsPath) {
      const resolvedCacheRoot = options.cacheRoot || resolveRepoCacheDir(usable[0])
      const attrs = [
        `count="${usable.length}"`,
        `path=${JSON.stringify(options.mentionsPath)}`,
        ...(resolvedCacheRoot ? [`cacheRoot=${JSON.stringify(resolvedCacheRoot)}`] : []),
      ]
      text = `<github-mentions ${attrs.join(' ')} />`
    } else {
      const bounded = [header]
      let bytes = Buffer.byteLength(header, 'utf8')
      for (const line of lines.slice(1)) {
        const lineBytes = Buffer.byteLength(`\n${line}`, 'utf8')
        if (bytes + lineBytes > MAX_CONTEXT_BYTES && bounded.length > 1) break
        bytes += lineBytes
        bounded.push(line)
      }
      text = bounded.join('\n')
    }
  }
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

function formatOverviewSummary(overview, target) {
  const fullName = overview?.repo?.fullName || target?.fullName || ''
  const prsTotal = Number.isFinite(overview?.pullRequestsTotal) ? overview.pullRequestsTotal : (overview?.pullRequests?.length ?? 0)
  const issuesTotal = Number.isFinite(overview?.issuesTotal) ? overview.issuesTotal : (overview?.issues?.length ?? 0)
  const branch = overview?.repo?.defaultBranch ? `, default=${overview.repo.defaultBranch}` : ''
  const release = overview?.latestRelease?.tagName ? `, latest=${overview.latestRelease.tagName}` : ''
  return `${fullName}: ${prsTotal} open PRs, ${issuesTotal} open issues${branch}${release}`
}

function formatPrDetailSummary(item) {
  const state = item?.isDraft ? `${item.state} (draft)` : (item?.state ?? 'UNKNOWN')
  const branch = item?.headRefName && item?.baseRefName ? `, ${item.headRefName} -> ${item.baseRefName}` : ''
  const diff = Number.isFinite(item?.additions) && Number.isFinite(item?.deletions)
    ? `, +${item.additions}/-${item.deletions}`
    : ''
  const files = Number.isFinite(item?.changedFiles) ? `, ${item.changedFiles} files` : ''
  const review = item?.reviewDecision ? `, review=${item.reviewDecision}` : ''
  const checks = item?.checksState ? `, checks=${item.checksState}` : ''
  return `PR #${item?.number} [${state}]: ${item?.title ?? ''}${branch}${diff}${files}${review}${checks}`
}

function formatIssueDetailSummary(item) {
  const labels = Array.isArray(item?.labels)
    ? item.labels.slice(0, 5).map(label => (typeof label === 'string' ? label : label?.name)).filter(Boolean)
    : []
  const author = item?.author ? ` by @${item.author}` : ''
  const labelPart = labels.length > 0 ? ` [${labels.join(', ')}]` : ''
  return `Issue #${item?.number} [${item?.state ?? 'UNKNOWN'}]: ${item?.title ?? ''}${author}${labelPart}`
}

function formatChecksSummary(checks) {
  const summary = checks?.summary ?? { total: 0, passed: 0, failed: 0, pending: 0 }
  const sha = typeof checks?.sha === 'string' && checks.sha ? ` (${checks.sha.slice(0, 7)})` : ''
  const failingNames = Array.isArray(checks?.checks) && checks.checks.length > 0
    ? `; failing: ${checks.checks.slice(0, 5).map(c => c?.name).filter(Boolean).join(', ')}`
    : ''
  return `PR #${checks?.number} checks${sha}: ${summary.passed}/${summary.total} passed, ${summary.failed} failed, ${summary.pending} pending${failingNames}`
}

class TtlCache {
  constructor(maxEntries) {
    this.maxEntries = maxEntries
    this.entries = new Map()
    this.inflight = new Map()
    this.generation = 0
    this.nextEpoch = 0
    this.keyEpoch = new Map()
  }

  bumpKeyEpoch(key) {
    const next = ++this.nextEpoch
    this.keyEpoch.set(key, next)
    return next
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
    this.bumpKeyEpoch(key)
    this.entries.delete(key)
    this.entries.set(key, { value, expiresAt: Date.now() + ttlMs })
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value
      if (oldest === undefined) break
      this.entries.delete(oldest)
      if (!this.inflight.has(oldest)) this.keyEpoch.delete(oldest)
    }
  }

  delete(key) {
    this.entries.delete(key)
    this.inflight.delete(key)
    this.keyEpoch.delete(key)
  }

  deletePrefix(prefix) {
    for (const key of this.entries.keys()) {
      if (key.startsWith(prefix)) this.entries.delete(key)
    }
    for (const key of this.inflight.keys()) {
      if (key.startsWith(prefix)) this.inflight.delete(key)
    }
    for (const key of this.keyEpoch.keys()) {
      if (key.startsWith(prefix)) this.keyEpoch.delete(key)
    }
  }

  startFetch(key, ttlMs, loader) {
    const gen = this.generation
    const epoch = this.bumpKeyEpoch(key)
    const promise = Promise.resolve().then(loader).then(value => {
      if (
        gen === this.generation
        && epoch === this.keyEpoch.get(key)
        && this.inflight.get(key) === promise
      ) {
        this.set(key, value, ttlMs)
      }
      return value
    })
    const cleanup = () => {
      if (this.inflight.get(key) === promise) {
        this.inflight.delete(key)
        if (!this.entries.has(key)) this.keyEpoch.delete(key)
      }
    }
    promise.then(cleanup, cleanup)
    this.inflight.set(key, promise)
    return promise
  }

  async load(key, ttlMs, force, loader, callerSignal, { staleWhileRevalidate = false } = {}) {
    if (!force) {
      const hit = this.get(key)
      if (hit !== undefined) return hit
      if (staleWhileRevalidate) {
        const stale = this.peek(key)
        if (stale !== undefined) {
          if (!this.inflight.has(key)) {
            this.startFetch(key, ttlMs, loader).catch(() => {})
          }
          return stale
        }
      }
    }
    if (callerSignal?.aborted) {
      throw (callerSignal.reason ?? new Error('Aborted'))
    }
    const existing = this.inflight.get(key)
    if (existing && !force) return raceWithSignal(existing, callerSignal)
    const promise = this.startFetch(key, ttlMs, loader)
    return raceWithSignal(promise, callerSignal)
  }

  clear() {
    this.generation += 1
    this.entries.clear()
    this.inflight.clear()
    this.keyEpoch.clear()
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
  let enableWriteActions = config?.enableWriteActions !== false
  let expectedAccountByHost = normalizeExpectedAccountByHost(config?.expectedAccountByHost)
  const autoFetch = config?.autoFetch === true
  const lifetime = new AbortController()
  const detectCache = new TtlCache(MAX_CACHE_ENTRIES)
  const overviewCache = new TtlCache(MAX_CACHE_ENTRIES)
  const mentionsCache = new TtlCache(MAX_CACHE_ENTRIES)
  const checksCache = new TtlCache(MAX_CHECKS_CACHE_ENTRIES)
  const prDetailCache = new TtlCache(MAX_CACHE_ENTRIES)
  const issueDetailCache = new TtlCache(MAX_CACHE_ENTRIES)
  const currentPrCache = new TtlCache(MAX_CACHE_ENTRIES)
  const viewerLoginCache = new TtlCache(32)
  const extractCache = new Map()
  const sessionMentionsView = new Map()
  const sessionViewsHydrated = new Map()
  const sharedSignal = () => AbortSignal.any([lifetime.signal, AbortSignal.timeout(SHARED_LOAD_TIMEOUT_MS)])
  const bus = getDshFsBus()
  const diskCache = createGitHubDiskCache()
  const roRoot = getGithubRoRoot()
  void diskCache.writeSchema().catch(() => {})
  const disposeMount = bus.registerMount({
    id: 'github',
    plugin: 'dsh-github-panel',
    scope: 'global-ro',
    root: roRoot,
    mode: 'ro',
    schemaFile: resolveGithubSchemaPath(),
    summary: 'Demand-materialized read-only GitHub FS (<host>/<owner>/<repo>/{overview.json,prs/<n>/{detail.md,diff.patch,reviews.md,checks.json,logs/<jobId>.log},issues/<n>/detail.md,releases/<tag>.md,tree/<ref>/<path>}); session pointers in <run>/view/github/{repo,repos,current-pr,links,mentions}.json',
  })

  let storageClosed = false
  let writeTail = Promise.resolve()
  const initialRevision = Date.now()
  const MAX_LINK_REVISIONS = 500
  const linkRevisions = new Map()
  const linkRevision = id => linkRevisions.get(id.trim()) ?? initialRevision
  const setLinkRevision = (id, rev) => {
    const key = id.trim()
    if (!key) return
    linkRevisions.delete(key)
    linkRevisions.set(key, rev)
    while (linkRevisions.size > MAX_LINK_REVISIONS) {
      const oldest = linkRevisions.keys().next().value
      if (oldest === undefined) break
      linkRevisions.delete(oldest)
    }
  }
  const linkProjections = new Map()

  async function projectLinks({ sessionId, items, revision }, resolved) {
    const previous = linkProjections.get(sessionId) ?? Promise.resolve()
    const task = previous.then(() => {
      if (!storageClosed && revision === linkRevision(sessionId)) {
        return diskCache.writeSessionLinks(sessionId, items, resolved)
      }
    }).catch(() => {})
    linkProjections.set(sessionId, task)
    await task
    if (linkProjections.get(sessionId) === task) linkProjections.delete(sessionId)
  }
  const domainReady = openDomain(ctx)
  domainReady.then(domain => {
    const sessions = domain?.global?.get?.()?.sessions
    if (!sessions || typeof sessions !== 'object') return
    void Promise.allSettled(
      Object.entries(sessions).map(([sessionId, bucket]) =>
        validSessionId(sessionId) && Array.isArray(bucket?.items)
          ? projectLinks({ sessionId, items: bucket.items, revision: initialRevision })
          : Promise.resolve(),
      ),
    )
  }).catch(error => ctx.logger?.warn?.(`github-panel: cannot open storage: ${error?.message ?? error}`))

  ctx.effect(() => async () => {
    storageClosed = true
    disposeMount()
    await writeTail
    await Promise.all(linkProjections.values())
    const domain = await domainReady.catch(() => null)
    await domain?.close()
  }, 'github-panel: storage domain')

  ctx.effect(() => () => {
    lifetime.abort()
    detectCache.clear()
    overviewCache.clear()
    mentionsCache.clear()
    checksCache.clear()
    prDetailCache.clear()
    issueDetailCache.clear()
    currentPrCache.clear()
    viewerLoginCache.clear()
    extractCache.clear()
    sessionMentionsView.clear()
    sessionViewsHydrated.clear()
    linkRevisions.clear()
    materializer.clear()
  }, 'github-panel: cache and lifetime')

  async function readSessionLinks(sessionId) {
    const domain = validSessionId(sessionId) ? await domainReady.catch(() => null) : null
    await writeTail
    return {
      sessionId: sessionId.trim(),
      items: domain ? getSessionLinks(domain.global.get(), sessionId) : [],
      revision: linkRevision(sessionId),
      available: Boolean(domain),
    }
  }

  function mutateLinks(op) {
    const task = writeTail.then(async () => {
      if (storageClosed) throw new OpError('github-panel plugin is unloading')
      const domain = await domainReady
      const current = domain.global.get()
      const { state, result } = applyLinkOp(current, op)
      if (state !== current) {
        await domain.global.set(state)
        const changed = new Set([result.sessionId])
        for (const id of Object.keys(current.sessions)) {
          if (!(id in state.sessions)) changed.add(id)
        }
        for (const id of changed) {
          setLinkRevision(id, Math.max(Date.now(), linkRevision(id) + 1))
          if (id !== result.sessionId) {
            void projectLinks({ sessionId: id, items: [], revision: linkRevision(id) })
          }
        }
      }
      return { ...result, revision: linkRevision(result.sessionId) }
    })
    writeTail = task.catch(() => {})
    return task
  }

  async function resolveSessionContext(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200) {
      return { cwd: '', session: null }
    }
    try {
      const liveAgent = ctx.get?.('agents')?.get?.(sessionId)
      if (liveAgent?.session) {
        const session = liveAgent.session
        const cwd = ctx.workingDirectory.get(session) ?? session?.header?.cwd ?? ''
        return { cwd, session }
      }
      const liveSession = ctx.get?.('sessions')?.get?.(sessionId)
      if (liveSession) {
        const cwd = ctx.workingDirectory.get(liveSession) ?? liveSession?.header?.cwd ?? ''
        return { cwd, session: liveSession }
      }
      const sessionQuery = ctx.get?.('sessionQuery')
      if (typeof sessionQuery?.readSession === 'function') {
        const snapshot = await sessionQuery.readSession(sessionId)
        if (!snapshot?.session) return { cwd: '', session: null }
        const events = Array.isArray(snapshot.events) ? snapshot.events : []
        let cwd = ''
        for (let i = events.length - 1; i >= 0; i -= 1) {
          const ev = events[i]
          if (ev?.type === 'workspace-root/change' && typeof ev.data?.cwd === 'string' && ev.data.cwd) {
            cwd = ev.data.cwd
            break
          }
        }
        if (!cwd) cwd = snapshot.session.cwd ?? ''
        return {
          cwd,
          session: {
            id: snapshot.session.id ?? sessionId,
            header: snapshot.session,
            snapshotEvents: () => events,
          },
        }
      }
      const resolved = await ctx.get?.('sessionController')?.resolveAgent?.(sessionId)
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

  async function loadOverview(target, force, signal, { staleWhileRevalidate = false } = {}) {
    return overviewCache.load(
      `${target.host}/${target.fullName}`,
      OVERVIEW_TTL_MS,
      force,
      async () => {
        const value = await fetchGitHubOverview(target, sharedSignal())
        if (value?.authState === 'ready' && value.repo) {
          await diskCache.writeOverview(target, value).catch(() => {})
        }
        return value
      },
      signal,
      { staleWhileRevalidate },
    )
  }

  async function loadPrChecks(target, prNumber, force, signal) {
    return checksCache.load(
      `${target.host}/${target.fullName}#${prNumber}`,
      CHECKS_TTL_MS,
      force,
      async () => {
        const value = await fetchGitHubPrChecks(
          target,
          prNumber,
          AbortSignal.any([lifetime.signal, AbortSignal.timeout(CHECKS_LOAD_TIMEOUT_MS)]),
        )
        await diskCache.writePrChecks(target, value).catch(() => {})
        return value
      },
      signal,
    )
  }

  async function loadPrDetail(target, prNumber, force, signal) {
    return prDetailCache.load(
      `${target.host}/${target.fullName}#${prNumber}`,
      DETAIL_TTL_MS,
      force,
      async () => {
        const detail = await fetchGitHubPrDetail(target, prNumber, sharedSignal(), { allowedHosts })
        await diskCache.writePrDetail(target, detail).catch(() => {})
        return detail
      },
      signal,
    )
  }

  async function loadIssueDetail(target, issueNumber, force, signal) {
    return issueDetailCache.load(
      `${target.host}/${target.fullName}#${issueNumber}`,
      DETAIL_TTL_MS,
      force,
      async () => {
        const detail = await fetchGitHubIssueDetail(target, issueNumber, sharedSignal(), { allowedHosts })
        await diskCache.writeIssueDetail(target, detail).catch(() => {})
        return detail
      },
      signal,
    )
  }

  const materializer = createGitHubMaterializer({
    diskCache,
    getAllowedHosts: () => allowedHosts,
    loaders: {
      loadOverview,
      loadPrDetail,
      loadPrChecks,
      loadIssueDetail,
      loadOwnerRepos: (host, owner, sig) => fetchGitHubOwnerRepos(host, owner, sig, { allowedHosts }),
      loadPrList: (target, sig) => fetchGitHubPrList(target, sig, { allowedHosts }),
      loadIssueList: (target, sig) => fetchGitHubIssueList(target, sig, { allowedHosts }),
      loadPrDiff: (target, prNumber, sig) => fetchGitHubPrDiff(target, prNumber, sig, { allowedHosts }),
      loadPrReviews: (target, prNumber, sig) => fetchGitHubPrReviews(target, prNumber, sig, { allowedHosts }),
      loadJobLog: (target, jobId, sig) => fetchGitHubJobLog(target, jobId, sig, { allowedHosts }),
      loadReleases: (target, sig) => fetchGitHubReleases(target, sig, { allowedHosts }),
      loadReleaseByTag: (target, tag, sig) => fetchGitHubReleaseByTag(target, tag, sig, { allowedHosts }),
      loadRepoTree: (target, ref, subPath, sig, opts) => fetchGitHubRepoTree(target, ref, subPath, sig, { ...opts, allowedHosts }),
      loadFileContent: (target, ref, filePath, sig) => fetchGitHubFileContent(target, ref, filePath, sig, { allowedHosts }),
      searchRepoCode: (target, pattern, subPath, sig) => searchGitHubRepoCode(target, pattern, subPath, sig, { allowedHosts }),
    },
    lifetimeSignal: lifetime.signal,
    logger: ctx.logger,
  })

  function lookupExtraWorkspaceDirs(sessionId, primaryCwd = '') {
    if (!sessionId) return []
    const out = []
    const seen = new Set()
    const add = value => {
      const clean = typeof value === 'string' ? value.trim() : ''
      if (!clean || clean === primaryCwd || seen.has(clean)) return
      seen.add(clean)
      out.push(clean)
    }
    const wsReg = ctx.get?.('workspaceRegistry')
    if (typeof wsReg?.environments?.get === 'function') {
      try {
        const ws = typeof wsReg.resolveBySession === 'function'
          ? wsReg.resolveBySession(sessionId)
          : (wsReg.list?.() ?? []).find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
        const env = ws?.defaultEnvironmentId ? wsReg.environments.get(ws.defaultEnvironmentId) : null
        const resources = Array.isArray(env?.resources) ? env.resources : []
        const exclude = new Set([primaryCwd].filter(Boolean))
        const live = ctx.get?.('sessions')?.get?.(sessionId)
        if (live?.header?.cwd) exclude.add(live.header.cwd)
        if (exclude.size === 0 && typeof resources[0]?.path === 'string') exclude.add(resources[0].path)
        for (const resource of resources) {
          if (resource?.kind && resource.kind !== 'dir') continue
          if (typeof resource?.path === 'string' && !exclude.has(resource.path)) add(resource.path)
        }
      } catch {}
    }
    const lookup = globalThis[WORKSPACE_PROJECTS_LOOKUP_KEY]
    if (typeof lookup === 'function') {
      try {
        const dirs = lookup(sessionId)
        if (Array.isArray(dirs)) {
          for (const d of dirs) add(d)
        }
      } catch {}
    }
    return out
  }

  async function hydrateSessionViews(session) {
    if (!session || lifetime.signal.aborted) return
    const sessionId = typeof session.id === 'string' ? session.id.trim() : ''
    if (!validSessionId(sessionId)) return
    const primaryCwd = ctx.workingDirectory.get(session) ?? session.header?.cwd ?? ''
    const extraDirs = lookupExtraWorkspaceDirs(sessionId, primaryCwd)
    const dirs = []
    const seenDirs = new Set()
    for (const rawDir of [primaryCwd, ...extraDirs]) {
      const clean = typeof rawDir === 'string' ? rawDir.trim() : ''
      if (!clean || seenDirs.has(clean)) continue
      seenDirs.add(clean)
      dirs.push(clean)
    }
    if (dirs.length === 0) return

    const sigKey = dirs.join('\0')
    const prev = sessionViewsHydrated.get(sessionId)
    if (prev && prev.key === sigKey && Date.now() - prev.at < SESSION_VIEWS_DEDUPE_MS) return
    sessionViewsHydrated.delete(sessionId)
    sessionViewsHydrated.set(sessionId, { key: sigKey, at: Date.now() })
    while (sessionViewsHydrated.size > MAX_SESSION_MENTIONS_BUCKETS) {
      const oldest = sessionViewsHydrated.keys().next().value
      if (oldest === undefined) break
      sessionViewsHydrated.delete(oldest)
    }

    const detectSignal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(HYDRATE_TIMEOUT_MS)])
    const settled = await Promise.allSettled(
      dirs.map(async (dir, idx) => {
        const target = await resolveRepoForCwd(dir, false, detectSignal)
        return target ? { ...target, cwd: dir, primary: idx === 0 && dir === primaryCwd } : null
      }),
    )
    if (lifetime.signal.aborted) return

    const detectedRepos = []
    for (const res of settled) {
      if (res.status === 'fulfilled' && res.value) detectedRepos.push(res.value)
    }
    const primary = detectedRepos.find(item => item.primary) ?? detectedRepos[0] ?? null
    if (primary) {
      await diskCache.writeSessionRepo(sessionId, primary).catch(() => {})
    }
    if (detectedRepos.length > 0) {
      await diskCache.writeSessionRepos(sessionId, detectedRepos).catch(() => {})
    }
    if (!primary) return

    const branch = primary.branch ?? null
    if (!branch || primary.detached) {
      await diskCache.writeSessionCurrentPr(sessionId, { repo: primary, branch: null, pr: null }).catch(() => {})
      return
    }

    const cachedOverview = overviewCache.peek(`${primary.host}/${primary.fullName}`)
      ?? (await diskCache.readCachedOverview(primary))?.data
    const defaultBranch = cachedOverview?.repo?.defaultBranch ?? null
    const isDefault = defaultBranch ? branch === defaultBranch : (branch === 'main' || branch === 'master')
    if (isDefault) {
      await diskCache.writeSessionCurrentPr(sessionId, { repo: primary, branch, pr: null }).catch(() => {})
      return
    }

    const currentPrKey = `${primary.host}/${primary.fullName.toLowerCase()}@${branch}`
    if (!autoFetch) {
      const cachedPr = currentPrCache.peek(currentPrKey)
      if (cachedPr !== undefined && !lifetime.signal.aborted) {
        await diskCache.writeSessionCurrentPr(sessionId, { repo: primary, branch, pr: cachedPr }).catch(() => {})
      }
      return
    }

    try {
      const pr = await currentPrCache.load(
        currentPrKey,
        CURRENT_PR_TTL_MS,
        false,
        () => runWithGhContext(
          { caller: 'dsh-github-panel (当前分支 PR)', sessionId },
          () => fetchGitHubCurrentBranchPr(primary, branch, sharedSignal(), { allowedHosts }),
        ),
        detectSignal,
      )
      if (!lifetime.signal.aborted) {
        await diskCache.writeSessionCurrentPr(sessionId, { repo: primary, branch, pr }).catch(() => {})
      }
    } catch {}
  }

  ctx.on?.('session/created', session => {
    void hydrateSessionViews(session)
  })

  ctx.on?.('agent/created', ({ agent }) => {
    void hydrateSessionViews(agent?.session)
  })

  async function updateSessionMentionsView(sessionId, items, { replace = false } = {}) {
    if (!validSessionId(sessionId)) return null
    const id = sessionId.trim()
    let bucket = replace ? new Map() : (sessionMentionsView.get(id) ?? new Map())
    if (replace) {
      for (const item of items ?? []) {
        const key = item?.refKey || (item?.host && item?.fullName && item?.number ? `item:${item.host}/${item.fullName}#${item.number}` : '')
        if (!key) continue
        bucket.set(key.toLowerCase(), item)
        if (bucket.size >= MAX_SESSION_MENTIONS_PER_SESSION) break
      }
    } else {
      const next = new Map()
      for (const item of items ?? []) {
        const key = item?.refKey || (item?.host && item?.fullName && item?.number ? `item:${item.host}/${item.fullName}#${item.number}` : '')
        if (!key) continue
        next.set(key.toLowerCase(), item)
      }
      for (const [key, existing] of bucket) {
        if (next.size >= MAX_SESSION_MENTIONS_PER_SESSION) break
        if (!next.has(key)) next.set(key, existing)
      }
      bucket = next
    }
    sessionMentionsView.delete(id)
    sessionMentionsView.set(id, bucket)
    while (sessionMentionsView.size > MAX_SESSION_MENTIONS_BUCKETS) {
      const oldest = sessionMentionsView.keys().next().value
      if (oldest === undefined) break
      sessionMentionsView.delete(oldest)
    }
    return diskCache.writeSessionMentions(id, [...bucket.values()], Date.now())
  }

  async function hydrateResolvedItems(items, { includeChecks = true, maxItems = MAX_CONTEXT_REFS, timeoutMs = HYDRATE_TIMEOUT_MS } = {}) {
    if (!Array.isArray(items) || items.length === 0 || lifetime.signal.aborted) return
    const hydrateSignal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(timeoutMs)])
    const seen = new Set()
    const tasks = []
    for (const item of items) {
      if (tasks.length >= maxItems) break
      if (!item || item.state === 'UNKNOWN') continue
      if (item.kind !== 'pr' && item.kind !== 'issue') continue
      if (!Number.isSafeInteger(item.number) || item.number <= 0) continue
      const target = validateRepoTarget(item.host, item.owner, item.repo, allowedHosts)
      if (!target) continue
      const dedupeKey = `${item.kind}:${target.host}/${target.fullName.toLowerCase()}#${item.number}`
      if (seen.has(dedupeKey)) continue
      seen.add(dedupeKey)
      tasks.push((async () => {
        if (item.kind === 'pr') {
          const detailTask = (async () => {
            const cached = await diskCache.readCachedPrDetail(target, item.number)
            if (cached?.fresh) return
            const detail = await loadPrDetail(target, item.number, false, hydrateSignal)
            if (!(await diskCache.readCachedPrDetail(target, item.number))) {
              await diskCache.writePrDetail(target, detail)
            }
          })()
          const checksTask = includeChecks
            ? (async () => {
              const cached = await diskCache.readCachedPrChecks(target, item.number)
              if (cached?.fresh) return
              const checks = await loadPrChecks(target, item.number, false, hydrateSignal)
              if (!(await diskCache.readCachedPrChecks(target, item.number))) {
                await diskCache.writePrChecks(target, checks)
              }
            })()
            : Promise.resolve()
          await Promise.allSettled([detailTask, checksTask])
        } else {
          const cached = await diskCache.readCachedIssueDetail(target, item.number)
          if (cached?.fresh) return
          const detail = await loadIssueDetail(target, item.number, false, hydrateSignal)
          if (!(await diskCache.readCachedIssueDetail(target, item.number))) {
            await diskCache.writeIssueDetail(target, detail)
          }
        }
      })())
    }
    await Promise.allSettled(tasks)
  }

  ctx.inject(['systemPrompt'], scope => {
    scope.effect(() => scope.systemPrompt.context({
      name: 'github-panel:repo',
      order: 230,
      interpolate: false,
      text: ({ agent, scope: promptScope }) => {
        const session = (agent ?? promptScope)?.session
        if (!session) return ''
        const cwd = ctx.workingDirectory.get(session) ?? session.header?.cwd ?? ''
        if (!cwd) return ''
        const target = detectCache.peek(cwd)
        if (!target?.fullName) return ''
        const hostNote = target.host && target.host !== 'github.com' ? `, host: ${target.host}` : ''
        return `GitHub repository: ${target.fullName}${hostNote} (${target.url}).`
      },
    }), 'github-panel: repo context')
  })

  ctx.on?.('agent/pre-step', async ({ agent, signal }, next) => {
    const decision = await next()
    if (decision.kind === 'reject' || signal?.aborted) return decision
    const messages = Array.isArray(decision.messages) ? decision.messages : []
    const alreadyInjected = messages.some(message => message?.source?.kind === GITHUB_REF_SOURCE_KIND)
    const session = agent?.session
    const cwd = session ? (ctx.workingDirectory.get(session) ?? session.header?.cwd ?? '') : ''
    const freshTarget = cwd ? detectCache.get(cwd) : null
    const knownTarget = freshTarget !== undefined ? freshTarget : (cwd ? detectCache.peek(cwd) : null)
    let target = knownTarget ?? null
    const userMessages = alreadyInjected ? [] : messages.filter(message => message?.source?.kind === 'user')
    const hasLinkOrRef = userMessages.some(message =>
      (message.content ?? []).some(block =>
        block?.type === 'text' && typeof block.text === 'string'
        && (/https?:\/\/[^\s]+\/(?:issues|pull)\/\d+/i.test(block.text)
          || /[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}#[1-9]\d{0,6}\b/.test(block.text)
          || /\b(?:PR|pull\s+request|issue)s?\s+#?[1-9]\d{0,6}\b/i.test(block.text))))

    const needsDetect = cwd && (knownTarget === undefined || (hasLinkOrRef && freshTarget === undefined))
    if (needsDetect) {
      const detectSignal = AbortSignal.any([lifetime.signal, ...(signal ? [signal] : []), AbortSignal.timeout(PRE_STEP_TIMEOUT_MS)])
      try { target = await resolveRepoForCwd(cwd, false, detectSignal) } catch { target = knownTarget ?? null }
    }
    const sessionId = typeof session?.id === 'string' ? session.id : ''
    if (target && validSessionId(sessionId)) {
      void diskCache.writeSessionRepo(sessionId, target).catch(() => {})
    }
    if (alreadyInjected || messages.length === 0 || !hasLinkOrRef || signal?.aborted) return decision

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
        const resolved = autoFetch
          ? await mentionsCache.load(cacheKey, MENTIONS_TTL_MS, false, () => resolveGitHubMentions(refs, sharedSignal()), resolveSignal)
          : mentionsCache.peek(cacheKey)
        if (!Array.isArray(resolved) || signal?.aborted) continue
        const usable = resolved.filter(item => item && item.state !== 'UNKNOWN')
        let mentionsPath = null
        if (usable.length > 0) {
          if (validSessionId(sessionId)) {
            if (target) await diskCache.writeSessionRepo(sessionId, target).catch(() => {})
            mentionsPath = await updateSessionMentionsView(sessionId, usable).catch(() => null)
          }
          if (autoFetch) {
            void hydrateResolvedItems(usable, { includeChecks: true, maxItems: MAX_CONTEXT_REFS, timeoutMs: HYDRATE_TIMEOUT_MS })
          }
        }
        const refMsg = buildGitHubReferenceMessage(resolved, {
          mentionsPath,
          cacheRoot: target ? resolveRepoCacheDir(target) : (usable[0] ? resolveRepoCacheDir(usable[0]) : null),
        })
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

  async function resolveLinkedItems(linkedRefs, overview, mentions, force, signal, extraItem = null, { cacheOnly = false } = {}) {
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
      if (cacheOnly) continue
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

  async function resolveGhSessionTitle(sessionId) {
    if (!validSessionId(sessionId)) return ''
    const sid = sessionId.trim()
    try {
      const liveSession = ctx.get?.('agents')?.get?.(sid)?.session ?? ctx.get?.('sessions')?.get?.(sid)
      const liveTitle = liveSession?.displayTitle || liveSession?.title || liveSession?.header?.title
      if (typeof liveTitle === 'string' && liveTitle.trim()) return liveTitle.trim()
      const sessionQuery = ctx.get?.('sessionQuery')
      if (typeof sessionQuery?.readTitle === 'function') {
        const result = await sessionQuery.readTitle(sid)
        if (typeof result?.title === 'string' && result.title.trim()) return result.title.trim()
      }
    } catch {}
    return ''
  }

  let ghAuthClosed = false
  const ghAuthMonitor = createGhAuthMonitor({
    onEvent: payload => ctx.emit?.('github-panel/gh-auth', payload),
    logger: ctx.logger,
    resolveSessionTitle: resolveGhSessionTitle,
  })
  const unsubGhAuth = ghAuthMonitor.subscribe(snap => {
    if (ghAuthClosed) return
    bus.emitChange({ mount: GH_AUTH_MOUNT_ID, rev: snap.seq })
  })
  ctx.effect(() => () => {
    ghAuthClosed = true
    unsubGhAuth()
    ghAuthMonitor.dispose()
  }, 'github-panel: dispose gh auth monitor')

  function resolveBridgeAuthState() {
    const snap = ghAuthMonitor.getSnapshot()
    if (!snap) return 'unknown'
    if (snap.phase === 'cooldown' || snap.cooldown?.active) return 'cooldown'
    if (snap.lastOutcome?.status === 'aborted' && (Date.now() - (snap.lastOutcome.finishedAt ?? 0)) <= 60_000) {
      return 'cancelled'
    }
    return 'ready'
  }

  function combineBridgeSignal(signal) {
    return signal ? AbortSignal.any([lifetime.signal, signal]) : lifetime.signal
  }

  async function bridgeGetViewerLogin({ host = 'github.com', force = false, signal } = {}) {
    const cleanHost = typeof host === 'string' && host.trim() ? host.trim().toLowerCase() : 'github.com'
    if (!allowedHosts.has(cleanHost)) {
      return { ok: false, code: 'disallowed_host', message: `Host "${cleanHost}" is not in allowedHosts.` }
    }
    if (resolveBridgeAuthState() === 'cooldown') {
      const snap = ghAuthMonitor.getSnapshot()
      const retryAfterMs = Math.max(0, (snap?.cooldown?.untilMs ?? 0) - Date.now())
      return { ok: false, code: 'cooldown', retryAfterMs, message: '1Password authorization is cooling down.' }
    }
    try {
      const combined = combineBridgeSignal(signal)
      const result = await viewerLoginCache.load(
        cleanHost,
        VIEWER_LOGIN_TTL_MS,
        Boolean(force),
        () => runWithGhContext(
          { caller: 'dsh-github-panel (bridge viewer)', manual: Boolean(force) },
          () => fetchGitHubViewerLogin(cleanHost, combined, { allowedHosts }),
        ),
        combined,
      )
      return { ok: true, host: result.host, login: result.login }
    } catch (error) {
      const failure = classifyGhError(error, cleanHost)
      return {
        ok: false,
        code: failure.authState === 'cooldown' ? 'cooldown' : (failure.authState === 'unauthenticated' ? 'unauthenticated' : 'failed'),
        ...(typeof failure.cooldownSeconds === 'number' ? { retryAfterMs: failure.cooldownSeconds * 1000 } : {}),
        message: failure.message,
      }
    }
  }

  async function bridgeFetchPrWatchSnapshot({ host = 'github.com', owner, repo, number, signal } = {}) {
    const target = validateRepoTarget(host || 'github.com', owner, repo, allowedHosts)
    if (!target) {
      return { ok: false, code: 'disallowed_target', message: `Repository ${String(owner ?? '')}/${String(repo ?? '')} on host ${String(host ?? '')} is not allowed.` }
    }
    if (!Number.isInteger(number) || number <= 0) {
      return { ok: false, code: 'invalid_number', message: 'Pull request number must be a positive integer.' }
    }
    if (resolveBridgeAuthState() === 'cooldown') {
      const snap = ghAuthMonitor.getSnapshot()
      const retryAfterMs = Math.max(0, (snap?.cooldown?.untilMs ?? 0) - Date.now())
      return { ok: false, code: 'cooldown', retryAfterMs, message: '1Password authorization is cooling down.' }
    }
    try {
      const combined = combineBridgeSignal(signal)
      const snapshot = await runWithGhContext(
        { caller: 'dsh-github-panel (pr-watch)', repo: target.fullName, manual: false },
        () => fetchGitHubPrWatchSnapshot(target, number, combined, { allowedHosts }),
      )
      return { ok: true, snapshot }
    } catch (error) {
      const failure = classifyGhError(error, target.host)
      return {
        ok: false,
        code: failure.authState === 'cooldown'
          ? 'cooldown'
          : (failure.authState === 'rate-limited'
              ? 'rate_limited'
              : (failure.authState === 'unauthenticated'
                  ? 'unauthenticated'
                  : (failure.authState === 'not-found' ? 'not_found' : 'failed'))),
        ...(typeof failure.cooldownSeconds === 'number' ? { retryAfterMs: failure.cooldownSeconds * 1000 } : {}),
        message: failure.message,
      }
    }
  }

  function makeWriteRuntime() {
    return {
      enableWriteActions,
      allowedHosts,
      expectedAccountByHost,
      getViewerLogin: bridgeGetViewerLogin,
    }
  }

  async function runBridgeWrite(actionName, params, fn) {
    if (resolveBridgeAuthState() === 'cooldown') {
      const snap = ghAuthMonitor.getSnapshot()
      const retryAfterMs = Math.max(0, (snap?.cooldown?.untilMs ?? 0) - Date.now())
      return {
        ok: false,
        status: 503,
        code: 'cooldown',
        unknown: false,
        retryAfterMs,
        message: '1Password authorization is cooling down.',
      }
    }
    const repoLabel = params?.owner && params?.repo ? `${params.owner}/${params.repo}` : ''
    const combined = combineBridgeSignal(params?.signal)
    return await runWithGhContext(
      { caller: `dsh-github-panel (${actionName})`, repo: repoLabel, manual: true },
      () => fn({ ...params, signal: combined }, makeWriteRuntime()),
    )
  }

  const githubPanelBridge = Object.freeze({
    version: 1,
    capabilities() {
      return {
        read: true,
        write: enableWriteActions === true,
        allowedHosts: [...allowedHosts],
        expectedAccountByHost: { ...expectedAccountByHost },
        authState: resolveBridgeAuthState(),
      }
    },
    getViewerLogin: bridgeGetViewerLogin,
    fetchPrWatchSnapshot: bridgeFetchPrWatchSnapshot,
    commentPr: params => runBridgeWrite('pr_comment', params, commentPr),
    submitPrReview: params => runBridgeWrite('pr_review', params, submitPrReview),
    mergePr: params => runBridgeWrite('pr_merge', params, mergePr),
    rerunFailedChecks: params => runBridgeWrite('pr_rerun_checks', params, rerunFailedChecks),
  })

  globalThis[GITHUB_PANEL_BRIDGE_KEY] = githubPanelBridge
  ctx.effect(() => () => {
    if (globalThis[GITHUB_PANEL_BRIDGE_KEY] === githubPanelBridge) {
      delete globalThis[GITHUB_PANEL_BRIDGE_KEY]
    }
  }, 'github-panel: bridge service')

  ctx.inject(['webServer'], scope => {
    scope.effect(() => scope.webServer.register({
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
          const [{ cwd, session }, links] = await Promise.all([
            resolveSessionContext(sessionId),
            readSessionLinks(sessionId),
          ])
          const target = await resolveRepoForCwd(cwd, force, signal)
          const cacheOnly = !force && !autoFetch

          const loadCachedOverview = async repoTarget => {
            if (!repoTarget) return null
            const mem = overviewCache.peek(`${repoTarget.host}/${repoTarget.fullName}`)
            if (mem) return mem
            const disk = await diskCache.readCachedOverview(repoTarget)
            if (disk?.data?.repo) {
              return { linked: true, authState: 'ready', ...disk.data }
            }
            return {
              linked: true,
              authState: 'idle',
              repo: null,
              pullRequests: [],
              pullRequestsTotal: 0,
              issues: [],
              issuesTotal: 0,
              latestRelease: null,
            }
          }

          const runLoad = async () => {
            const [overview, mentions] = await Promise.all([
              target
                ? (cacheOnly
                  ? loadCachedOverview(target)
                  : loadOverview(target, force, signal, { staleWhileRevalidate: true }))
                : Promise.resolve(null),
              cacheOnly
                ? Promise.resolve(peekSessionMentions(session, target))
                : resolveSessionMentions(session, target, force, signal),
            ])
            const linkedItems = await resolveLinkedItems(links.items, overview, mentions, force, signal, null, { cacheOnly })
            return { overview, mentions, linkedItems }
          }

          const { overview, mentions, linkedItems } = !cacheOnly
            ? await runWithGhContext({
              caller: force ? 'dsh-github-panel (手动刷新)' : 'dsh-github-panel',
              sessionId: validSessionId(sessionId) ? sessionId.trim() : '',
              repo: target?.fullName || '',
              manual: force,
            }, runLoad)
            : await runLoad()
          const revision = linkRevision(sessionId)
          const linkData = revision === links.revision
            ? { linkRevision: revision, linkedItems }
            : { linkRevision: revision, linksStale: true }

          if (validSessionId(sessionId)) {
            if (target) void diskCache.writeSessionRepo(sessionId, target).catch(() => {})
            if (links.available && !linkData.linksStale) void projectLinks(links, linkedItems)
            if (mentions.length > 0 || sessionMentionsView.has(sessionId.trim())) {
              void updateSessionMentionsView(sessionId, mentions, { replace: true }).catch(() => {})
            }
          }

          if (!target) {
            sendJson(res, 200, { ok: true, value: { linked: false, mentions, ...linkData } })
            return
          }
          sendJson(res, 200, { ok: true, value: { ...overview, remote: target, mentions, ...linkData } })
        } catch (error) {
          sendJson(res, 500, { ok: false, message: error instanceof Error ? error.message : String(error) })
        } finally {
          cleanup()
        }
      },
    }), 'github-panel: overview route')

    scope.effect(() => scope.webServer.register({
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
            const opResult = await mutateLinks({ action: 'remove', sessionId, key })
            await projectLinks(opResult)
            sendJson(res, 200, { ok: true, value: {
              removedKey: key, linkRevision: opResult.revision, linkedItems: opResult.items.map(fallbackLinkedItem),
            } })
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
              const resolvedList = await runWithGhContext(
                {
                  caller: 'dsh-github-panel (关联条目)',
                  sessionId: validSessionId(sessionId) ? sessionId.trim() : '',
                  repo: parsedRef.fullName,
                  manual: true,
                },
                () => raceWithSignal(
                  resolveGitHubMentions([mentionRef], sharedSignal(), { throwOnError: true }),
                  signal,
                ),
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
          const linkedItems = await runWithGhContext(
            {
              caller: 'dsh-github-panel (关联条目)',
              sessionId: validSessionId(sessionId) ? sessionId.trim() : '',
              repo: target?.fullName || (canonicalRef.owner ? `${canonicalRef.owner}/${canonicalRef.repo}` : ''),
              manual: true,
            },
            () => resolveLinkedItems(opResult.items, cachedOverview, cachedMentions, false, signal, normalizedExtra, { cacheOnly: !autoFetch }),
          )
          const addedKeyLower = opResult.item.key.toLowerCase()
          const added = linkedItems.find(item => item.refKey?.toLowerCase() === addedKeyLower) ?? normalizedExtra ?? fallbackLinkedItem(opResult.item)

          if (target) void diskCache.writeSessionRepo(sessionId, target).catch(() => {})
          await projectLinks(opResult, linkedItems)
          if (autoFetch && added && added.state !== 'UNKNOWN') {
            void hydrateResolvedItems([added], { includeChecks: true, maxItems: 1, timeoutMs: HYDRATE_TIMEOUT_MS })
          }

          sendJson(res, 200, { ok: true, value: { added, linkedItems, linkRevision: opResult.revision } })
        } catch (error) {
          const status = error instanceof OpError ? 400 : 500
          sendJson(res, status, { ok: false, message: error instanceof Error ? error.message : String(error) })
        } finally {
          cleanup()
        }
      },
    }), 'github-panel: links route')

    scope.effect(() => scope.webServer.register({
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
          const sessionId = params.get('sessionId') ?? ''
          const host = params.get('host')
          const owner = params.get('owner')
          const repo = params.get('repo')
          let resolvedFromSession = false
          if (host || owner || repo) {
            target = validateRepoTarget(host ?? '', owner ?? '', repo ?? '', allowedHosts)
          } else {
            const { cwd } = await resolveSessionContext(sessionId)
            target = await resolveRepoForCwd(cwd, false, signal)
            resolvedFromSession = Boolean(target)
          }
          if (!target) {
            sendJson(res, 400, { ok: false, message: 'Repository is not an allowed GitHub target.' })
            return
          }
          const resolved = target
          if (resolvedFromSession && validSessionId(sessionId)) {
            void diskCache.writeSessionRepo(sessionId, resolved).catch(() => {})
          }
          const value = await runWithGhContext(
            {
              caller: 'dsh-github-panel (CI检查)',
              sessionId: validSessionId(sessionId) ? sessionId.trim() : '',
              repo: resolved.fullName,
              manual: true,
            },
            () => loadPrChecks(resolved, prNumber, force, signal),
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

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: CONFIG_PATH,
      handler: async (req, res, peer) => {
        if (!requireOwner(res, peer)) return
        if (req.method === 'GET') {
          sendJson(res, 200, {
            ok: true,
            value: {
              hosts: [...allowedHosts],
              enableWriteActions,
              expectedAccountByHost: { ...expectedAccountByHost },
            },
          })
          return
        }
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'GET, POST' })
          res.end()
          return
        }
        try {
          const body = await readJsonBody(req)
          const nextSet = body.hosts !== undefined ? normalizeHosts(body.hosts) : allowedHosts
          const nextHosts = [...nextSet]
          const nextEnableWrite = typeof body.enableWriteActions === 'boolean'
            ? body.enableWriteActions
            : enableWriteActions
          const nextExpectedByHost = body.expectedAccountByHost !== undefined
            ? normalizeExpectedAccountByHost(body.expectedAccountByHost)
            : expectedAccountByHost
          const entry = ctx.fiber?.entry
          const editor = ctx.get('configEditor')
          if (entry && editor) {
            await editor.edit(entry, current => ({
              ...current,
              hosts: nextHosts,
              enableWriteActions: nextEnableWrite,
              expectedAccountByHost: nextExpectedByHost,
            }))
          }
          allowedHosts = nextSet
          enableWriteActions = nextEnableWrite
          expectedAccountByHost = nextExpectedByHost
          detectCache.clear()
          overviewCache.clear()
          mentionsCache.clear()
          checksCache.clear()
          prDetailCache.clear()
          issueDetailCache.clear()
          currentPrCache.clear()
          viewerLoginCache.clear()
          extractCache.clear()
          sessionViewsHydrated.clear()
          materializer.clear()
          sendJson(res, 200, {
            ok: true,
            value: {
              hosts: nextHosts,
              enableWriteActions: nextEnableWrite,
              expectedAccountByHost: { ...nextExpectedByHost },
            },
          })
        } catch (error) {
          sendJson(res, 400, { ok: false, message: error instanceof Error ? error.message : String(error) })
        }
      },
    }), 'github-panel: config route')

    const sseOwnerToken = Symbol('github-panel.dsh-fs.sse')
    if (!bus.hostRuntime.sseOwner) {
      bus.hostRuntime.sseOwner = sseOwnerToken
      const clients = new Set()
      const unsubChanges = bus.subscribeChanges(event => {
        const frame = `data: ${JSON.stringify(event)}\n\n`
        for (const client of clients) {
          if (client.res.destroyed || client.res.writableEnded) {
            clients.delete(client)
            continue
          }
          if (client.filter && !client.filter.has(event.mount)) continue
          try {
            if (client.res.writableLength > 512 * 1024) {
              client.res.end()
              clients.delete(client)
            } else {
              client.res.write(frame)
            }
          } catch {
            clients.delete(client)
          }
        }
      })
      const unregisterSse = scope.webServer.register({
        kind: 'exact',
        path: DSH_FS_EVENTS_PATH,
        handler: (req, res, peer) => {
          if (!requireOwner(res, peer)) return
          if (req.method !== 'GET') {
            res.writeHead(405, { allow: 'GET', 'content-type': 'application/json; charset=utf-8' })
            res.end(JSON.stringify({ message: 'GET only' }))
            return
          }
          const params = parseQuery(req)
          const mountsParam = params.get('mounts')
          const filter = mountsParam
            ? new Set(mountsParam.split(',').map(s => s.trim()).filter(Boolean))
            : null
          res.writeHead(200, {
            'content-type': 'text/event-stream; charset=utf-8',
            'cache-control': 'no-store',
            connection: 'keep-alive',
            'x-accel-buffering': 'no',
          })
          res.write('retry: 3000\n: connected\n\n')
          const client = { res, filter }
          clients.add(client)
          let heartbeat = null
          const drop = () => {
            if (heartbeat !== null) {
              clearInterval(heartbeat)
              heartbeat = null
            }
            clients.delete(client)
          }
          heartbeat = setInterval(() => {
            if (res.destroyed || res.writableEnded) {
              drop()
              return
            }
            try { res.write(': ping\n\n') } catch { drop() }
          }, GH_AUTH_HEARTBEAT_MS)
          heartbeat.unref?.()
          res.once('close', drop)
        },
      })
      scope.effect(() => () => {
        unsubChanges()
        unregisterSse?.()
        for (const client of clients) {
          try { client.res.end() } catch {}
        }
        clients.clear()
        if (bus.hostRuntime.sseOwner === sseOwnerToken) bus.hostRuntime.sseOwner = null
      }, `github-panel: GET ${DSH_FS_EVENTS_PATH}`)
    }

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: GH_AUTH_STATUS_PATH,
      handler: async (req, res, peer) => {
        if (!requireOwner(res, peer)) return
        if (req.method !== 'GET') {
          res.writeHead(405, { allow: 'GET' })
          res.end()
          return
        }
        let force = false
        try {
          force = new URL(req.url || GH_AUTH_STATUS_PATH, 'http://localhost').searchParams.get('force') === '1'
        } catch {}
        const lastAt = typeof ghAuthMonitor.getLastRefreshedAt === 'function' ? ghAuthMonitor.getLastRefreshedAt() : 0
        if (force || Date.now() - lastAt >= 200) {
          await ghAuthMonitor.refresh()
        }
        sendJson(res, 200, { ok: true, value: ghAuthMonitor.getSnapshot() })
      },
    }), 'github-panel: gh auth status route')

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: GH_AUTH_RETRY_PATH,
      handler: async (req, res, peer) => {
        if (!requireOwner(res, peer)) return
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'POST' })
          res.end()
          return
        }
        const cleared = await clearSharedGhCooldown()
        await ghAuthMonitor.refresh()
        sendJson(res, 200, { ok: cleared, value: ghAuthMonitor.getSnapshot() })
      },
    }), 'github-panel: gh auth retry route')
  })

  async function resolveTargetDefaultRef(target, refArg, signal) {
    if (typeof refArg === 'string' && refArg.trim()) return refArg.trim()
    const memOverview = overviewCache.peek(`${target.host}/${target.fullName}`)
    if (memOverview?.repo?.defaultBranch) return memOverview.repo.defaultBranch
    const diskOverview = await diskCache.readCachedOverview(target)
    if (diskOverview?.data?.repo?.defaultBranch) return diskOverview.data.repo.defaultBranch
    const fetched = await loadOverview(target, false, signal)
    return fetched?.repo?.defaultBranch || 'main'
  }

  ctx.inject(['tools'], toolCtx => {
    toolCtx.on('tools/pre-execute', async (exec, next) => {
      if (!exec || typeof exec.name !== 'string') return next()
      const session = exec.agent?.session
      const cwd = session ? (ctx.workingDirectory.get(session) ?? session.header?.cwd ?? '') : ''
      const intents = extractReadIntents(exec.name, exec.arguments, cwd, roRoot)
      if (intents.length === 0) return next()
      const sessionId = typeof session?.header?.id === 'string' ? session.header.id : ''
      for (const intent of intents) {
        const result = await runWithGhContext(
          { caller: 'dsh-github-panel (按需读取)', sessionId },
          () => materializer.materializeIntent(intent, exec.signal),
        )
        if (!result.ok) {
          return { kind: 'deny', reason: result.reason }
        }
      }
      return next()
    })

    toolCtx.effect(() => toolCtx.tools.register({
      name: GITHUB_FETCH_TOOL,
      host: 'independent',
      description: 'Fetch or force-refresh read-only GitHub repository overview, PR/issue details, diffs, reviews, CI checks/logs, releases, or remote source trees/files into ~/.dsh/ro/github/ and return a summary with file path. Respects configured host allowlist; never mutates GitHub.',
      parameters: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: GITHUB_FETCH_KINDS,
            description: 'Resource to fetch: overview, pr, issue, checks, diff, reviews, log, releases, tree, or file.',
          },
          number: {
            type: 'integer',
            minimum: 1,
            description: 'Pull request or issue number (required for kind pr, issue, checks, diff, reviews, or log).',
          },
          repo: {
            type: 'string',
            description: 'Optional repository (owner/repo, host/owner/repo, or GitHub URL). Defaults to current session repo.',
          },
          ref: {
            type: 'string',
            description: 'Git branch, tag, or commit SHA (for kind tree or file; defaults to repository default branch).',
          },
          path: {
            type: 'string',
            description: 'Repository-relative path (required for kind file; optional subdirectory for kind tree).',
          },
          jobId: {
            type: 'integer',
            minimum: 1,
            description: 'GitHub Actions job ID (required for kind log).',
          },
          tag: {
            type: 'string',
            description: 'Release tag name (optional for kind releases; when provided, fetches that release detail).',
          },
          force: {
            type: 'boolean',
            description: 'Bypass cache TTL and fetch fresh data from GitHub (default: false).',
          },
        },
        required: ['kind'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            kind: { type: 'string' },
            repo: { type: 'string' },
            host: { type: 'string' },
            number: { type: 'integer' },
            ref: { type: 'string' },
            subPath: { type: 'string' },
            jobId: { type: 'integer' },
            tag: { type: 'string' },
            cached: { type: 'boolean' },
            fetchedAt: { type: 'integer' },
            ttlSeconds: { type: 'integer' },
            path: { type: 'string' },
            cacheRoot: { type: 'string' },
            indexPath: { type: 'string' },
            summary: { type: 'string' },
          },
          required: ['kind', 'repo', 'host', 'cached', 'fetchedAt', 'ttlSeconds', 'path', 'cacheRoot', 'summary'],
        },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      isConcurrencySafe: () => true,
      timeoutMs: 60_000,
      async execute(args, exec) {
        const sid = typeof exec?.agent?.session?.header?.id === 'string' ? exec.agent.session.header.id : ''
        return await runWithGhContext(
          { caller: 'dsh-github-panel (github_fetch)', sessionId: sid },
          async () => {
        const kind = args?.kind
        if (!GITHUB_FETCH_KINDS.includes(kind)) {
          throw new Error(`Expected kind to be one of ${GITHUB_FETCH_KINDS.join(', ')}.`)
        }
        const needsNumber = ['pr', 'issue', 'checks', 'diff', 'reviews', 'log'].includes(kind)
        const number = args?.number
        if (needsNumber && (!Number.isSafeInteger(number) || number <= 0)) {
          throw new Error(`A positive integer "number" is required for kind "${kind}".`)
        }
        const jobId = args?.jobId
        if (kind === 'log' && (!Number.isSafeInteger(jobId) || jobId <= 0)) {
          throw new Error('A positive integer "jobId" is required for kind "log".')
        }
        const rawPathArg = typeof args?.path === 'string' ? args.path.trim().replace(/^\/+/, '').replace(/\/+$/, '') : ''
        if (kind === 'file' && !rawPathArg) {
          throw new Error('A non-empty repository-relative "path" is required for kind "file".')
        }
        const force = args?.force === true
        const signal = AbortSignal.any([lifetime.signal, ...(exec?.signal ? [exec.signal] : [])])
        const session = exec?.agent?.session ?? null
        const sessionId = typeof session?.id === 'string' ? session.id : ''
        const cwd = session ? (ctx.workingDirectory.get(session) ?? session.header?.cwd ?? '') : ''

        let sessionTarget = cwd ? detectCache.peek(cwd) ?? null : null
        let target = null
        if (typeof args?.repo === 'string' && args.repo.trim()) {
          const rawRepo = args.repo.trim()
          const defaultHost = sessionTarget?.host
            ?? (allowedHosts.has('github.com') ? 'github.com' : ([...allowedHosts][0] ?? 'github.com'))
          target = parseGitHubRepoInput(rawRepo, defaultHost, allowedHosts)
          if (!target) {
            let disallowedHost = isDisallowedGitHubHostUrl(rawRepo, allowedHosts)
            if (!disallowedHost && /^https?:\/\//i.test(rawRepo)) {
              try {
                const parsed = new URL(rawRepo)
                const host = (parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname).toLowerCase()
                disallowedHost = Boolean(host) && !allowedHosts.has(host)
              } catch {}
            } else if (!disallowedHost) {
              const parts = rawRepo.replace(/^\/+/, '').replace(/\/+$/, '').split('/').filter(Boolean)
              if (parts.length === 3 && !allowedHosts.has(parts[0].toLowerCase())) {
                disallowedHost = true
              }
            }
            throw new Error(
              disallowedHost
                ? 'GitHub host is not in the allowed hosts list.'
                : 'Invalid or disallowed repository. Use owner/repo, host/owner/repo, or an allowed GitHub URL.',
            )
          }
        } else {
          sessionTarget = await resolveRepoForCwd(cwd, false, signal)
          target = sessionTarget
          if (!target) {
            throw new Error('No GitHub repository detected for the current workspace. Pass repo ("owner/repo") explicitly.')
          }
        }

        if (validSessionId(sessionId)) {
          await diskCache.writeSessionRepo(sessionId, sessionTarget ?? target).catch(() => {})
        }

        const cacheRoot = resolveRepoCacheDir(target)
        const indexPath = resolveRepoIndexPath(target)

        if (kind === 'overview') {
          if (!force) {
            const cached = await diskCache.readCachedOverview(target)
            if (cached?.fresh) {
              return {
                kind: 'overview',
                repo: cached.data?.repo?.fullName || target.fullName,
                host: target.host,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: formatOverviewSummary(cached.data, target),
              }
            }
          }
          const overview = await loadOverview(target, force, signal)
          if (!overview || overview.authState !== 'ready' || !overview.repo) {
            const msg = overview?.error || 'Unable to fetch GitHub overview.'
            throw new Error(overview?.loginCommand ? `${msg} (${overview.loginCommand})` : msg)
          }
          let written = await diskCache.readCachedOverview(target)
          if (!written || written.fetchedAt < (overview.fetchedAt || 0)) {
            written = await diskCache.writeOverview(target, overview)
          }
          return {
            kind: 'overview',
            repo: overview.repo.fullName || target.fullName,
            host: target.host,
            cached: false,
            fetchedAt: written?.fetchedAt ?? overview.fetchedAt ?? Date.now(),
            ttlSeconds: OVERVIEW_TTL_SECONDS,
            path: written?.path ?? resolveRepoOverviewPath(target),
            cacheRoot,
            indexPath,
            summary: formatOverviewSummary(overview, target),
          }
        }

        if (kind === 'pr') {
          if (!force) {
            const cached = await diskCache.readCachedPrDetail(target, number)
            if (cached?.fresh) {
              return {
                kind: 'pr',
                repo: `${cached.meta.owner || target.owner}/${cached.meta.repo || target.repo}`,
                host: cached.meta.host || target.host,
                number,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: formatPrDetailSummary(cached.meta),
              }
            }
          }
          try {
            const detail = await loadPrDetail(target, number, force, signal)
            let written = await diskCache.readCachedPrDetail(target, number)
            if (!written || written.fetchedAt < (detail.fetchedAt || 0)) {
              written = await diskCache.writePrDetail(target, detail)
            }
            return {
              kind: 'pr',
              repo: detail.fullName || target.fullName,
              host: detail.host || target.host,
              number,
              cached: false,
              fetchedAt: written?.fetchedAt ?? detail.fetchedAt ?? Date.now(),
              ttlSeconds: DETAIL_TTL_SECONDS,
              path: written?.path ?? resolvePrDetailPath(target, number),
              cacheRoot,
              indexPath,
              summary: formatPrDetailSummary(detail),
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        if (kind === 'issue') {
          if (!force) {
            const cached = await diskCache.readCachedIssueDetail(target, number)
            if (cached?.fresh) {
              return {
                kind: 'issue',
                repo: `${cached.meta.owner || target.owner}/${cached.meta.repo || target.repo}`,
                host: cached.meta.host || target.host,
                number,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: formatIssueDetailSummary(cached.meta),
              }
            }
          }
          try {
            const detail = await loadIssueDetail(target, number, force, signal)
            let written = await diskCache.readCachedIssueDetail(target, number)
            if (!written || written.fetchedAt < (detail.fetchedAt || 0)) {
              written = await diskCache.writeIssueDetail(target, detail)
            }
            return {
              kind: 'issue',
              repo: detail.fullName || target.fullName,
              host: detail.host || target.host,
              number,
              cached: false,
              fetchedAt: written?.fetchedAt ?? detail.fetchedAt ?? Date.now(),
              ttlSeconds: DETAIL_TTL_SECONDS,
              path: written?.path ?? resolveIssueDetailPath(target, number),
              cacheRoot,
              indexPath,
              summary: formatIssueDetailSummary(detail),
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        if (kind === 'checks') {
          if (!force) {
            const cached = await diskCache.readCachedPrChecks(target, number)
            if (cached?.fresh) {
              return {
                kind: 'checks',
                repo: cached.data?.remote?.fullName || target.fullName,
                host: cached.data?.remote?.host || target.host,
                number,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: formatChecksSummary(cached.data),
              }
            }
          }
          try {
            const checks = await loadPrChecks(target, number, force, signal)
            let written = await diskCache.readCachedPrChecks(target, number)
            if (!written || written.fetchedAt < (checks.fetchedAt || 0)) {
              written = await diskCache.writePrChecks(target, checks)
            }
            return {
              kind: 'checks',
              repo: checks.remote?.fullName || target.fullName,
              host: checks.remote?.host || target.host,
              number,
              cached: false,
              fetchedAt: written?.fetchedAt ?? checks.fetchedAt ?? Date.now(),
              ttlSeconds: CHECKS_TTL_SECONDS,
              path: written?.path ?? resolvePrChecksPath(target, number),
              cacheRoot,
              indexPath,
              summary: formatChecksSummary(checks),
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        if (kind === 'diff') {
          if (!force) {
            const cached = await diskCache.readCachedPrDiff(target, number)
            if (cached?.fresh) {
              return {
                kind: 'diff',
                repo: target.fullName,
                host: target.host,
                number,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: `PR #${number} diff (${cached.size} bytes)`,
              }
            }
          }
          try {
            const data = await fetchGitHubPrDiff(target, number, signal, { allowedHosts })
            const written = await diskCache.writePrDiff(target, number, data)
            return {
              kind: 'diff',
              repo: data.fullName || target.fullName,
              host: target.host,
              number,
              cached: false,
              fetchedAt: written?.fetchedAt ?? data.fetchedAt,
              ttlSeconds: DIFF_TTL_SECONDS,
              path: written?.path ?? resolvePrDiffPath(target, number),
              cacheRoot,
              indexPath,
              summary: `PR #${number} diff (${data.bytes} bytes${data.truncated ? ', truncated' : ''})`,
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        if (kind === 'reviews') {
          if (!force) {
            const cached = await diskCache.readCachedPrReviews(target, number)
            if (cached?.fresh) {
              return {
                kind: 'reviews',
                repo: `${cached.meta.owner || target.owner}/${cached.meta.repo || target.repo}`,
                host: cached.meta.host || target.host,
                number,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: `PR #${number} reviews: ${cached.meta.threadsCount ?? 0} threads, ${cached.meta.reviewsCount ?? 0} reviews`,
              }
            }
          }
          try {
            const data = await fetchGitHubPrReviews(target, number, signal, { allowedHosts })
            const written = await diskCache.writePrReviews(target, number, data)
            return {
              kind: 'reviews',
              repo: data.fullName || target.fullName,
              host: target.host,
              number,
              cached: false,
              fetchedAt: written?.fetchedAt ?? data.fetchedAt,
              ttlSeconds: REVIEWS_TTL_SECONDS,
              path: written?.path ?? resolvePrReviewsPath(target, number),
              cacheRoot,
              indexPath,
              summary: `PR #${number} reviews: ${data.threads.length} threads, ${data.reviews.length} reviews`,
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        if (kind === 'log') {
          if (!force) {
            const cached = await diskCache.readCachedPrLog(target, number, jobId)
            if (cached?.fresh) {
              return {
                kind: 'log',
                repo: target.fullName,
                host: target.host,
                number,
                jobId,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: `PR #${number} job ${jobId} log (${cached.size} bytes)`,
              }
            }
          }
          try {
            const data = await fetchGitHubJobLog(target, jobId, signal, { allowedHosts })
            const written = await diskCache.writePrLog(target, number, jobId, data)
            return {
              kind: 'log',
              repo: data.fullName || target.fullName,
              host: target.host,
              number,
              jobId,
              cached: false,
              fetchedAt: written?.fetchedAt ?? data.fetchedAt,
              ttlSeconds: LOG_TTL_SECONDS,
              path: written?.path ?? resolvePrLogPath(target, number, jobId),
              cacheRoot,
              indexPath,
              summary: `PR #${number} job ${jobId} log (${data.bytes} bytes${data.truncated ? ', tail' : ''})`,
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        if (kind === 'releases') {
          const tag = typeof args?.tag === 'string' && args.tag.trim() ? args.tag.trim() : ''
          if (tag) {
            if (!force) {
              const cached = await diskCache.readCachedReleaseDetail(target, tag)
              if (cached?.fresh) {
                return {
                  kind: 'releases',
                  repo: target.fullName,
                  host: target.host,
                  tag,
                  cached: true,
                  fetchedAt: cached.fetchedAt,
                  ttlSeconds: cached.ttlSeconds,
                  path: cached.path,
                  cacheRoot: cached.cacheRoot,
                  indexPath: cached.indexPath,
                  summary: `Release ${cached.meta.tagName || tag}${cached.meta.name ? `: ${cached.meta.name}` : ''}`,
                }
              }
            }
            try {
              const data = await fetchGitHubReleaseByTag(target, tag, signal, { allowedHosts })
              const written = await diskCache.writeReleaseDetail(target, tag, data)
              return {
                kind: 'releases',
                repo: data.fullName || target.fullName,
                host: target.host,
                tag: data.tagName || tag,
                cached: false,
                fetchedAt: written?.fetchedAt ?? data.fetchedAt,
                ttlSeconds: RELEASE_TTL_SECONDS,
                path: written?.path ?? resolveReleaseDetailPath(target, tag),
                cacheRoot,
                indexPath,
                summary: `Release ${data.tagName || tag}${data.name ? `: ${data.name}` : ''}`,
              }
            } catch (error) {
              const failure = classifyGhError(error, target.host)
              throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
            }
          }
          if (!force) {
            const cached = await diskCache.readCachedReleasesIndex(target)
            if (cached?.fresh) {
              return {
                kind: 'releases',
                repo: target.fullName,
                host: target.host,
                cached: true,
                fetchedAt: cached.fetchedAt,
                ttlSeconds: cached.ttlSeconds,
                path: cached.path,
                cacheRoot: cached.cacheRoot,
                indexPath: cached.indexPath,
                summary: `${target.fullName}: ${cached.data?.releases?.length ?? 0} releases`,
              }
            }
          }
          try {
            const data = await fetchGitHubReleases(target, signal, { allowedHosts })
            const written = await diskCache.writeReleasesIndex(target, data)
            return {
              kind: 'releases',
              repo: data.fullName || target.fullName,
              host: target.host,
              cached: false,
              fetchedAt: written?.fetchedAt ?? data.fetchedAt,
              ttlSeconds: RELEASE_TTL_SECONDS,
              path: written?.path ?? resolveReleasesIndexPath(target),
              cacheRoot,
              indexPath,
              summary: `${target.fullName}: ${data.releases.length} releases`,
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        const ref = await resolveTargetDefaultRef(target, args?.ref, signal)
        const refSegment = encodeTreeRefSegment(ref)
        if (!refSegment) {
          throw new Error(`Invalid git ref "${ref}".`)
        }

        if (kind === 'tree') {
          const targetPath = rawPathArg
            ? resolveTreeFilePath(target, refSegment, rawPathArg)
            : resolveTreeDir(target, refSegment)
          if (!targetPath) throw new Error(`Invalid tree path "${rawPathArg}".`)
          if (!force) {
            const manifestRec = await diskCache.readTreeManifest(target, refSegment)
            const ttlMs = (manifestRec?.ttlSeconds || TREE_TTL_SECONDS) * 1000
            const scopedTs = manifestRec?.data?.scopedSubPaths?.[rawPathArg]
            const freshHit = manifestRec?.data && (
              (!manifestRec.data.truncated && manifestRec.fresh)
              || (manifestRec.data.truncated && Number.isFinite(scopedTs) && Date.now() - scopedTs <= ttlMs)
            )
            if (freshHit) {
              return {
                kind: 'tree',
                repo: target.fullName,
                host: target.host,
                ref,
                ...(rawPathArg ? { subPath: rawPathArg } : {}),
                cached: true,
                fetchedAt: manifestRec.fetchedAt,
                ttlSeconds: manifestRec.ttlSeconds,
                path: targetPath,
                cacheRoot,
                indexPath,
                summary: `${target.fullName}@${ref}${rawPathArg ? `/${rawPathArg}` : ''}: ${Object.keys(manifestRec.data.entries ?? {}).length} entries`,
              }
            }
          }
          try {
            const treeData = await fetchGitHubRepoTree(target, ref, rawPathArg, signal, { allowedHosts })
            const written = await diskCache.writeTreeListing(target, refSegment, treeData)
            return {
              kind: 'tree',
              repo: target.fullName,
              host: target.host,
              ref,
              ...(rawPathArg ? { subPath: rawPathArg } : {}),
              cached: false,
              fetchedAt: written?.fetchedAt ?? treeData.fetchedAt,
              ttlSeconds: TREE_TTL_SECONDS,
              path: targetPath,
              cacheRoot,
              indexPath,
              summary: `${target.fullName}@${ref}${rawPathArg ? `/${rawPathArg}` : ''}: ${treeData.entries.length} entries${treeData.truncated ? ' (directory-scoped)' : ''}`,
            }
          } catch (error) {
            const failure = classifyGhError(error, target.host)
            throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
          }
        }

        const fileTargetPath = resolveTreeFilePath(target, refSegment, rawPathArg)
        if (!fileTargetPath) throw new Error(`Invalid repository file path "${rawPathArg}".`)
        if (!force) {
          const manifestRec = await diskCache.readTreeManifest(target, refSegment)
          const entry = manifestRec?.data?.entries?.[rawPathArg]
          const hydrated = await diskCache.isTreeFileHydrated(target, refSegment, rawPathArg, manifestRec?.data)
          const ttlMs = (manifestRec?.ttlSeconds || TREE_TTL_SECONDS) * 1000
          if (hydrated && Number.isFinite(entry?.hydratedAt) && Date.now() - entry.hydratedAt <= ttlMs) {
            return {
              kind: 'file',
              repo: target.fullName,
              host: target.host,
              ref,
              subPath: rawPathArg,
              cached: true,
              fetchedAt: entry.hydratedAt,
              ttlSeconds: TREE_TTL_SECONDS,
              path: fileTargetPath,
              cacheRoot,
              indexPath,
              summary: `${target.fullName}@${ref}:${rawPathArg} (${entry.bytes ?? entry.size ?? 0} bytes)`,
            }
          }
        }
        try {
          const fileRes = await fetchGitHubFileContent(target, ref, rawPathArg, signal, { allowedHosts })
          if (fileRes.kind === 'dir') {
            const written = await diskCache.writeTreeListing(target, refSegment, {
              ref,
              commitSha: null,
              truncated: true,
              scopedSubPath: rawPathArg,
              entries: fileRes.entries,
              fetchedAt: fileRes.fetchedAt,
            })
            return {
              kind: 'file',
              repo: target.fullName,
              host: target.host,
              ref,
              subPath: rawPathArg,
              cached: false,
              fetchedAt: written?.fetchedAt ?? fileRes.fetchedAt,
              ttlSeconds: TREE_TTL_SECONDS,
              path: fileTargetPath,
              cacheRoot,
              indexPath,
              summary: `${target.fullName}@${ref}:${rawPathArg} (directory, ${fileRes.entries.length} entries)`,
            }
          }
          const written = await diskCache.writeTreeFile(target, refSegment, rawPathArg, fileRes.text, {
            ref,
            sha: fileRes.sha,
            size: fileRes.size,
            binary: fileRes.binary,
            fetchedAt: fileRes.fetchedAt,
          })
          return {
            kind: 'file',
            repo: target.fullName,
            host: target.host,
            ref,
            subPath: rawPathArg,
            cached: false,
            fetchedAt: written?.fetchedAt ?? fileRes.fetchedAt,
            ttlSeconds: TREE_TTL_SECONDS,
            path: written?.path ?? fileTargetPath,
            cacheRoot,
            indexPath,
            summary: `${target.fullName}@${ref}:${rawPathArg} (${fileRes.size} bytes${fileRes.binary ? ', binary omitted' : (fileRes.truncated ? ', truncated' : '')})`,
          }
        } catch (error) {
          const failure = classifyGhError(error, target.host)
          throw new Error(failure.loginCommand ? `${failure.message} (${failure.loginCommand})` : failure.message, { cause: error })
        }
          },
        )
      },
    }), 'github-panel: github_fetch tool')
  })
}
