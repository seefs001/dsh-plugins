import { mkdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  TREE_TTL_SECONDS,
  getGithubRoRoot,
  resolveIssueDetailPath,
  resolveIssuesOpenPath,
  resolveOwnerReposPath,
  resolvePrChecksPath,
  resolvePrDetailPath,
  resolvePrDiffPath,
  resolvePrLogPath,
  resolvePrLogsDir,
  resolvePrReviewsPath,
  resolvePrsOpenPath,
  resolveReleaseDetailPath,
  resolveReleasesIndexPath,
  resolveRepoOverviewPath,
  resolveTreeDir,
  resolveTreeFilePath,
} from './cache.js'
import { safePathSegment } from './dsh-fs.js'
import { classifyGhError, validateRepoTarget } from './github.js'
import { encodeTreeRefSegment, parseGitHubFsPath } from './virtual-path.js'

export const MATERIALIZE_TIMEOUT_MS = 20_000

const MAX_GREP_HYDRATE_FILES = 15
const GREP_HYDRATE_CONCURRENCY = 4
const SMALL_DIR_FALLBACK_MAX_BLOBS = 25
const MAX_FALLBACK_BLOB_SIZE = 128 * 1024
const MAX_LOGS_PREHYDRATE = 3
const COMMIT_SHA_PATTERN = /^[0-9a-f]{40}$/i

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

async function pathExists(filePath) {
  if (!filePath) return false
  try {
    await stat(filePath)
    return true
  } catch {
    return false
  }
}

async function runPool(items, concurrency, worker) {
  if (!Array.isArray(items) || items.length === 0) return
  let index = 0
  const limit = Math.min(concurrency, items.length)
  const runners = Array.from({ length: limit }, async () => {
    while (index < items.length) {
      const current = index++
      await worker(items[current], current)
    }
  })
  await Promise.all(runners)
}

function matchesSimpleGlob(filePath, globPattern) {
  if (typeof globPattern !== 'string' || !globPattern.trim()) return true
  const raw = globPattern.trim()
  const base = filePath.includes('/') ? filePath.slice(filePath.lastIndexOf('/') + 1) : filePath
  const target = raw.includes('/') ? filePath : base
  const escaped = raw.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('**/', '.*').replaceAll('*', '[^/]*').replaceAll('?', '.')
  try {
    return new RegExp(`^${escaped}$`).test(target)
  } catch {
    return true
  }
}

function formatDenyReason(error, host, route) {
  const failure = classifyGhError(error, host)
  const suffix = failure.loginCommand ? ` Run: ${failure.loginCommand}` : ''
  const scope = route?.owner && route?.repo ? `${route.host}/${route.owner}/${route.repo}` : (host || 'github')
  return `Unable to materialize GitHub resource (${scope}): ${failure.message}${suffix}`
}

export function createGitHubMaterializer({
  diskCache,
  getAllowedHosts,
  loaders,
  lifetimeSignal,
  logger,
}) {
  const inflight = new Map()

  function makeSharedSignal() {
    const signals = [AbortSignal.timeout(MATERIALIZE_TIMEOUT_MS)]
    if (lifetimeSignal) signals.push(lifetimeSignal)
    return AbortSignal.any(signals)
  }

  function dedupeRun(key, callerSignal, task) {
    if (callerSignal?.aborted) {
      return Promise.reject(callerSignal.reason ?? new Error('Aborted'))
    }
    const existing = inflight.get(key)
    if (existing) return raceWithSignal(existing, callerSignal)
    const promise = Promise.resolve().then(() => task(makeSharedSignal()))
    const cleanup = () => {
      if (inflight.get(key) === promise) inflight.delete(key)
    }
    promise.then(cleanup, cleanup)
    inflight.set(key, promise)
    return raceWithSignal(promise, callerSignal)
  }

  async function runWithStaleFallback(key, fallbackPath, host, route, callerSignal, task) {
    try {
      await dedupeRun(key, callerSignal, task)
      return { ok: true }
    } catch (error) {
      if (callerSignal?.aborted) throw error
      if (await pathExists(fallbackPath)) {
        logger?.debug?.(`github-panel: serving stale cache at ${fallbackPath} after error: ${error?.message ?? error}`)
        return { ok: true, stale: true }
      }
      return { ok: false, reason: formatDenyReason(error, host, route) }
    }
  }

  async function ensurePrDetailOnDisk(target, number, sig) {
    const detail = await loaders.loadPrDetail(target, number, false, sig)
    const written = await diskCache.readCachedPrDetail(target, number)
    if (!written || written.fetchedAt < (detail?.fetchedAt || 0)) {
      await diskCache.writePrDetail(target, detail)
    }
    return detail
  }

  async function ensurePrChecksOnDisk(target, number, sig) {
    const checks = await loaders.loadPrChecks(target, number, false, sig)
    const written = await diskCache.readCachedPrChecks(target, number)
    if (!written || written.fetchedAt < (checks?.fetchedAt || 0)) {
      await diskCache.writePrChecks(target, checks)
    }
    return checks
  }

  async function ensureIssueDetailOnDisk(target, number, sig) {
    const detail = await loaders.loadIssueDetail(target, number, false, sig)
    const written = await diskCache.readCachedIssueDetail(target, number)
    if (!written || written.fetchedAt < (detail?.fetchedAt || 0)) {
      await diskCache.writeIssueDetail(target, detail)
    }
    return detail
  }

  async function ensureOverview(target, callerSignal, route) {
    const cached = await diskCache.readCachedOverview(target)
    if (cached?.fresh) return { ok: true, overview: cached.data }
    const overviewPath = resolveRepoOverviewPath(target)
    try {
      const overview = await dedupeRun(
        `overview:${target.host}/${target.fullName.toLowerCase()}`,
        callerSignal,
        async sig => {
          const value = await loaders.loadOverview(target, false, sig)
          if (!value || value.authState !== 'ready' || !value.repo) {
            const msg = value?.error || 'Unable to fetch repository overview.'
            const err = new Error(value?.loginCommand ? `${msg} (${value.loginCommand})` : msg)
            throw err
          }
          const written = await diskCache.readCachedOverview(target)
          if (!written || written.fetchedAt < (value.fetchedAt || 0)) {
            await diskCache.writeOverview(target, value)
          }
          return value
        },
      )
      return { ok: true, overview }
    } catch (error) {
      if (callerSignal?.aborted) throw error
      if (cached?.data || await pathExists(overviewPath)) {
        return { ok: true, stale: true, overview: cached?.data ?? null }
      }
      return { ok: false, reason: formatDenyReason(error, target.host, route) }
    }
  }

  async function ensureTreeListing(target, ref, refSegment, subPath, callerSignal, route) {
    const existing = await diskCache.readTreeManifest(target, refSegment)
    const ttlMs = (existing?.ttlSeconds || TREE_TTL_SECONDS) * 1000
    if (existing?.data) {
      if (!existing.data.truncated && existing.fresh) {
        return { ok: true, manifest: existing.data }
      }
      if (existing.data.truncated) {
        const scopedTs = existing.data.scopedSubPaths?.[subPath]
        if (Number.isFinite(scopedTs) && Date.now() - scopedTs <= ttlMs) {
          return { ok: true, manifest: existing.data }
        }
      }
    }

    const fallbackPath = subPath
      ? resolveTreeFilePath(target, refSegment, subPath)
      : resolveTreeDir(target, refSegment)
    const key = `tree:${target.host}/${target.fullName.toLowerCase()}@${refSegment}:${existing?.data?.truncated ? subPath : ''}`
    try {
      const written = await dedupeRun(key, callerSignal, async sig => {
        const treeData = await loaders.loadRepoTree(target, ref, subPath, sig, {
          scopedOnly: Boolean(existing?.data?.truncated),
        })
        return await diskCache.writeTreeListing(target, refSegment, treeData)
      })
      return { ok: true, manifest: written?.manifest ?? (await diskCache.readTreeManifest(target, refSegment))?.data ?? null }
    } catch (error) {
      if (callerSignal?.aborted) throw error
      if (existing?.data && await pathExists(fallbackPath)) {
        return { ok: true, stale: true, manifest: existing.data }
      }
      return { ok: false, reason: formatDenyReason(error, target.host, route) }
    }
  }

  async function ensureTreeFile(target, ref, refSegment, subPath, callerSignal, route) {
    const manifestRec = await diskCache.readTreeManifest(target, refSegment)
    const manifest = manifestRec?.data ?? null
    const entry = manifest?.entries?.[subPath]
    const hydrated = await diskCache.isTreeFileHydrated(target, refSegment, subPath, manifest)
    if (hydrated) {
      const immutableRef = COMMIT_SHA_PATTERN.test(ref)
      const ttlMs = (manifestRec?.ttlSeconds || TREE_TTL_SECONDS) * 1000
      const fresh = immutableRef || (Number.isFinite(entry?.hydratedAt) && Date.now() - entry.hydratedAt <= ttlMs)
      if (fresh) return { ok: true }
    }

    const filePath = resolveTreeFilePath(target, refSegment, subPath)
    const key = `file:${target.host}/${target.fullName.toLowerCase()}@${refSegment}:${subPath}`
    try {
      await dedupeRun(key, callerSignal, async sig => {
        const result = await loaders.loadFileContent(target, ref, subPath, sig)
        if (result?.kind === 'dir') {
          await diskCache.writeTreeListing(target, refSegment, {
            ref,
            commitSha: null,
            truncated: true,
            scopedSubPath: subPath,
            entries: result.entries ?? [],
            fetchedAt: result.fetchedAt,
          })
          return
        }
        await diskCache.writeTreeFile(target, refSegment, subPath, result?.text ?? '', {
          ref,
          sha: result?.sha ?? null,
          size: result?.size,
          binary: Boolean(result?.binary),
          fetchedAt: result?.fetchedAt,
        })
      })
      return { ok: true }
    } catch (error) {
      if (callerSignal?.aborted) throw error
      if (hydrated && await pathExists(filePath)) {
        return { ok: true, stale: true }
      }
      return { ok: false, reason: formatDenyReason(error, target.host, route) }
    }
  }

  async function hydrateGrepCandidates(target, route, intent, callerSignal) {
    const listing = await ensureTreeListing(target, route.ref, route.refSegment, route.subPath, callerSignal, route)
    if (!listing.ok) return listing

    const manifest = listing.manifest
    if (route.subPath && manifest?.entries?.[route.subPath]?.type === 'blob') {
      return await ensureTreeFile(target, route.ref, route.refSegment, route.subPath, callerSignal, route)
    }

    let candidates = []
    if (intent.pattern) {
      try {
        const found = await dedupeRun(
          `codesearch:${target.host}/${target.fullName.toLowerCase()}:${route.subPath}:${intent.pattern}`,
          callerSignal,
          sig => loaders.searchRepoCode(target, intent.pattern, route.subPath, sig),
        )
        if (Array.isArray(found)) {
          const prefix = route.subPath ? `${route.subPath}/` : ''
          candidates = found.filter(filePath => {
            if (prefix && filePath !== route.subPath && !filePath.startsWith(prefix)) return false
            return matchesSimpleGlob(filePath, intent.glob)
          })
        }
      } catch (error) {
        if (callerSignal?.aborted) throw error
      }
    }

    if (candidates.length === 0 && manifest?.entries) {
      const prefix = route.subPath ? `${route.subPath}/` : ''
      const blobsInScope = []
      for (const [entryPath, entry] of Object.entries(manifest.entries)) {
        if (!entry || entry.type !== 'blob') continue
        if (prefix && !entryPath.startsWith(prefix)) continue
        if (!matchesSimpleGlob(entryPath, intent.glob)) continue
        blobsInScope.push({ path: entryPath, entry })
      }
      if (blobsInScope.length <= SMALL_DIR_FALLBACK_MAX_BLOBS) {
        candidates = blobsInScope
          .filter(item => item.entry.hydrated !== true && (item.entry.size ?? 0) <= MAX_FALLBACK_BLOB_SIZE)
          .map(item => item.path)
      }
    }

    const toHydrate = []
    for (const filePath of candidates) {
      if (toHydrate.length >= MAX_GREP_HYDRATE_FILES) break
      const alreadyHydrated = await diskCache.isTreeFileHydrated(target, route.refSegment, filePath, manifest)
      if (!alreadyHydrated) toHydrate.push(filePath)
    }

    await runPool(toHydrate, GREP_HYDRATE_CONCURRENCY, async filePath => {
      if (callerSignal?.aborted) return
      await ensureTreeFile(target, route.ref, route.refSegment, filePath, callerSignal, route).catch(() => {})
    })
    if (callerSignal?.aborted) throw (callerSignal.reason ?? new Error('Aborted'))
    return { ok: true }
  }

  async function materializeIntent(intent, callerSignal) {
    if (!intent || typeof intent.path !== 'string' || !intent.path) {
      return { ok: true, skipped: true }
    }
    const roRoot = getGithubRoRoot()
    const allowedHosts = getAllowedHosts()
    const route = parseGitHubFsPath(intent.path, roRoot, allowedHosts)
    if (!route) return { ok: true, skipped: true }

    if (route.kind === 'disallowed_host') {
      return {
        ok: false,
        reason: `GitHub host "${route.host}" is not in the allowed hosts list.`,
      }
    }

    if (route.kind === 'root') {
      await diskCache.writeSchema().catch(() => {})
      return { ok: true }
    }

    if (route.kind === 'schema') {
      await diskCache.writeSchema()
      return { ok: true }
    }

    if (route.kind === 'host') {
      await mkdir(join(roRoot, safePathSegment(route.host)), { recursive: true }).catch(() => {})
      return { ok: true }
    }

    if (route.kind === 'owner' || route.kind === 'owner_repos') {
      const cached = await diskCache.readCachedOwnerRepos(route.host, route.owner)
      if (cached?.fresh) return { ok: true }
      const fallback = resolveOwnerReposPath(route.host, route.owner)
      return await runWithStaleFallback(
        `owner_repos:${route.host}/${route.owner.toLowerCase()}`,
        fallback,
        route.host,
        route,
        callerSignal,
        async sig => {
          const data = await loaders.loadOwnerRepos(route.host, route.owner, sig)
          await diskCache.writeOwnerRepos(route.host, route.owner, data)
        },
      )
    }

    const target = validateRepoTarget(route.host, route.owner, route.repo, allowedHosts)
    if (!target) {
      return { ok: false, reason: `Repository "${route.host}/${route.owner}/${route.repo}" is not an allowed GitHub target.` }
    }

    if (route.kind === 'repo_root' || route.kind === 'overview') {
      return await ensureOverview(target, callerSignal, route)
    }

    if (route.kind === 'index') {
      const ov = await ensureOverview(target, callerSignal, route)
      if (!ov.ok) return ov
      await diskCache.ensureRepoIndex(target)
      return { ok: true }
    }

    if (route.kind === 'prs_dir') {
      const cached = await diskCache.readCachedPrsOpen(target)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `prs_open:${target.host}/${target.fullName.toLowerCase()}`,
        resolvePrsOpenPath(target),
        target.host,
        route,
        callerSignal,
        async sig => {
          const data = await loaders.loadPrList(target, sig)
          await diskCache.writePrsOpen(target, data)
        },
      )
    }

    if (route.kind === 'pr_dir') {
      const detailCached = await diskCache.readCachedPrDetail(target, route.number)
      const checksCached = await diskCache.readCachedPrChecks(target, route.number)
      const detailTask = detailCached?.fresh
        ? Promise.resolve({ ok: true })
        : runWithStaleFallback(
          `pr_detail:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
          resolvePrDetailPath(target, route.number),
          target.host,
          route,
          callerSignal,
          sig => ensurePrDetailOnDisk(target, route.number, sig),
        )
      const checksTask = checksCached?.fresh
        ? Promise.resolve({ ok: true })
        : runWithStaleFallback(
          `pr_checks:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
          resolvePrChecksPath(target, route.number),
          target.host,
          route,
          callerSignal,
          sig => ensurePrChecksOnDisk(target, route.number, sig),
        )
      const [detailRes, checksRes] = await Promise.all([detailTask, checksTask])
      if (detailRes.ok) return { ok: true }
      if (checksRes.ok) return { ok: true }
      return detailRes
    }

    if (route.kind === 'pr_detail') {
      const cached = await diskCache.readCachedPrDetail(target, route.number)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `pr_detail:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
        resolvePrDetailPath(target, route.number),
        target.host,
        route,
        callerSignal,
        sig => ensurePrDetailOnDisk(target, route.number, sig),
      )
    }

    if (route.kind === 'pr_diff') {
      const cached = await diskCache.readCachedPrDiff(target, route.number)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `pr_diff:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
        resolvePrDiffPath(target, route.number),
        target.host,
        route,
        callerSignal,
        async sig => {
          const data = await loaders.loadPrDiff(target, route.number, sig)
          await diskCache.writePrDiff(target, route.number, data)
        },
      )
    }

    if (route.kind === 'pr_reviews') {
      const cached = await diskCache.readCachedPrReviews(target, route.number)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `pr_reviews:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
        resolvePrReviewsPath(target, route.number),
        target.host,
        route,
        callerSignal,
        async sig => {
          const data = await loaders.loadPrReviews(target, route.number, sig)
          await diskCache.writePrReviews(target, route.number, data)
        },
      )
    }

    if (route.kind === 'pr_checks') {
      const cached = await diskCache.readCachedPrChecks(target, route.number)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `pr_checks:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
        resolvePrChecksPath(target, route.number),
        target.host,
        route,
        callerSignal,
        sig => ensurePrChecksOnDisk(target, route.number, sig),
      )
    }

    if (route.kind === 'pr_logs_dir') {
      let cachedChecks = await diskCache.readCachedPrChecks(target, route.number)
      if (!cachedChecks?.fresh) {
        const res = await runWithStaleFallback(
          `pr_checks:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
          resolvePrChecksPath(target, route.number),
          target.host,
          route,
          callerSignal,
          sig => ensurePrChecksOnDisk(target, route.number, sig),
        )
        if (!res.ok) return res
        cachedChecks = await diskCache.readCachedPrChecks(target, route.number)
      }
      const logsDir = resolvePrLogsDir(target, route.number)
      if (logsDir) await mkdir(logsDir, { recursive: true }).catch(() => {})
      const failingJobs = (cachedChecks?.data?.checks ?? [])
        .filter(item => item && (item.actions === true || (item.actions === undefined && item.kind === 'check')) && Number.isSafeInteger(item.id) && item.id > 0)
        .slice(0, MAX_LOGS_PREHYDRATE)
      await Promise.allSettled(failingJobs.map(async job => {
        const cachedLog = await diskCache.readCachedPrLog(target, route.number, job.id)
        if (cachedLog?.fresh) return
        await dedupeRun(
          `pr_log:${target.host}/${target.fullName.toLowerCase()}#${route.number}:${job.id}`,
          callerSignal,
          async sig => {
            const logData = await loaders.loadJobLog(target, job.id, sig)
            await diskCache.writePrLog(target, route.number, job.id, logData)
          },
        )
      }))
      return { ok: true }
    }

    if (route.kind === 'pr_log') {
      const cached = await diskCache.readCachedPrLog(target, route.number, route.jobId)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `pr_log:${target.host}/${target.fullName.toLowerCase()}#${route.number}:${route.jobId}`,
        resolvePrLogPath(target, route.number, route.jobId),
        target.host,
        route,
        callerSignal,
        async sig => {
          const logData = await loaders.loadJobLog(target, route.jobId, sig)
          await diskCache.writePrLog(target, route.number, route.jobId, logData)
        },
      )
    }

    if (route.kind === 'issues_dir') {
      const cached = await diskCache.readCachedIssuesOpen(target)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `issues_open:${target.host}/${target.fullName.toLowerCase()}`,
        resolveIssuesOpenPath(target),
        target.host,
        route,
        callerSignal,
        async sig => {
          const data = await loaders.loadIssueList(target, sig)
          await diskCache.writeIssuesOpen(target, data)
        },
      )
    }

    if (route.kind === 'issue_dir' || route.kind === 'issue_detail') {
      const cached = await diskCache.readCachedIssueDetail(target, route.number)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `issue_detail:${target.host}/${target.fullName.toLowerCase()}#${route.number}`,
        resolveIssueDetailPath(target, route.number),
        target.host,
        route,
        callerSignal,
        sig => ensureIssueDetailOnDisk(target, route.number, sig),
      )
    }

    if (route.kind === 'releases_dir') {
      const cached = await diskCache.readCachedReleasesIndex(target)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `releases:${target.host}/${target.fullName.toLowerCase()}`,
        resolveReleasesIndexPath(target),
        target.host,
        route,
        callerSignal,
        async sig => {
          const data = await loaders.loadReleases(target, sig)
          await diskCache.writeReleasesIndex(target, data)
        },
      )
    }

    if (route.kind === 'release_detail') {
      const cached = await diskCache.readCachedReleaseDetail(target, route.tag)
      if (cached?.fresh) return { ok: true }
      return await runWithStaleFallback(
        `release:${target.host}/${target.fullName.toLowerCase()}@${route.tag}`,
        resolveReleaseDetailPath(target, route.tag),
        target.host,
        route,
        callerSignal,
        async sig => {
          const data = await loaders.loadReleaseByTag(target, route.tag, sig)
          await diskCache.writeReleaseDetail(target, route.tag, data)
        },
      )
    }

    if (route.kind === 'tree_root') {
      const ov = await ensureOverview(target, callerSignal, route)
      if (!ov.ok) return ov
      const defaultBranch = ov.overview?.repo?.defaultBranch || 'main'
      const refSegment = encodeTreeRefSegment(defaultBranch)
      if (!refSegment) return { ok: false, reason: `Invalid default branch name "${defaultBranch}".` }
      return await ensureTreeListing(target, defaultBranch, refSegment, '', callerSignal, route)
    }

    if (route.kind === 'tree_entry') {
      if (intent.op === 'ls' || intent.op === 'find') {
        return await ensureTreeListing(target, route.ref, route.refSegment, route.subPath, callerSignal, route)
      }
      if (intent.op === 'grep' || (intent.op === 'bash' && intent.pattern)) {
        return await hydrateGrepCandidates(target, route, intent, callerSignal)
      }
      if (!route.subPath) {
        return await ensureTreeListing(target, route.ref, route.refSegment, '', callerSignal, route)
      }
      const manifestRec = await diskCache.readTreeManifest(target, route.refSegment)
      const entry = manifestRec?.data?.entries?.[route.subPath]
      if (entry?.type === 'tree') {
        return await ensureTreeListing(target, route.ref, route.refSegment, route.subPath, callerSignal, route)
      }
      return await ensureTreeFile(target, route.ref, route.refSegment, route.subPath, callerSignal, route)
    }

    return { ok: true, skipped: true }
  }

  function clear() {
    inflight.clear()
  }

  return {
    materializeIntent,
    clear,
  }
}
