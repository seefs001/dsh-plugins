import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { getDshHomeDir, isWithinDir, safePathSegment, writeFileAtomic } from './dsh-fs.js'

export const OVERVIEW_TTL_SECONDS = 300
export const DETAIL_TTL_SECONDS = 180
export const CHECKS_TTL_SECONDS = 30
export const MAX_CACHED_PRS = 100
export const MAX_CACHED_ISSUES = 100

const MAX_REPO_QUEUES = 128

function normalizeNumber(raw) {
  const num = typeof raw === 'number' ? raw : Number.parseInt(String(raw ?? ''), 10)
  return Number.isSafeInteger(num) && num > 0 ? num : null
}

function normalizeLabelNames(labels) {
  if (!Array.isArray(labels)) return []
  const out = []
  for (const label of labels) {
    const name = typeof label === 'string' ? label : (typeof label?.name === 'string' ? label.name : '')
    if (name) out.push(name)
  }
  return out
}

export function getGithubRoRoot() {
  return join(getDshHomeDir(), 'ro', 'github')
}

export function resolveRepoCacheDir(target) {
  if (!target?.host || !target?.owner || !target?.repo) return null
  return join(
    getGithubRoRoot(),
    safePathSegment(String(target.host).toLowerCase()),
    safePathSegment(String(target.owner).toLowerCase()),
    safePathSegment(String(target.repo).toLowerCase()),
  )
}

export function resolveRepoIndexPath(target) {
  const dir = resolveRepoCacheDir(target)
  return dir ? join(dir, 'index.json') : null
}

export function resolveRepoOverviewPath(target) {
  const dir = resolveRepoCacheDir(target)
  return dir ? join(dir, 'overview.json') : null
}

export function resolvePrDetailPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'prs', String(num), 'detail.md') : null
}

export function resolvePrChecksPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'prs', String(num), 'checks.json') : null
}

export function resolveIssueDetailPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'issues', String(num), 'detail.md') : null
}

export function resolveItemDetailPath(item) {
  if (!item) return null
  const kind = item.kind || item.kindHint
  if (kind === 'pr') return resolvePrDetailPath(item, item.number)
  if (kind === 'issue') return resolveIssueDetailPath(item, item.number)
  return null
}

export function resolveSessionViewDir(sessionId) {
  if (typeof sessionId !== 'string' || !sessionId.trim()) return null
  return join(getDshHomeDir(), 'run', safePathSegment(sessionId.trim()), 'view', 'github')
}

export function resolveSessionRepoPath(sessionId) {
  const dir = resolveSessionViewDir(sessionId)
  return dir ? join(dir, 'repo.json') : null
}

export function resolveSessionLinksPath(sessionId) {
  const dir = resolveSessionViewDir(sessionId)
  return dir ? join(dir, 'links.json') : null
}

export function resolveSessionMentionsPath(sessionId) {
  const dir = resolveSessionViewDir(sessionId)
  return dir ? join(dir, 'mentions.json') : null
}

function yamlValue(value) {
  if (typeof value === 'boolean' || typeof value === 'number') return String(value)
  if (value === null || value === undefined) return 'null'
  if (Array.isArray(value)) return JSON.stringify(value)
  return JSON.stringify(String(value))
}

function renderCommentsMarkdown(comments, totalCount) {
  const list = Array.isArray(comments) ? comments : []
  const total = Number.isFinite(totalCount) ? totalCount : list.length
  const lines = [`## Recent Comments (${list.length}/${total})`, '']
  if (list.length === 0) {
    lines.push('_No comments._', '')
    return lines.join('\n')
  }
  for (const comment of list) {
    const author = comment?.author || 'ghost'
    const stamp = comment?.createdAt || comment?.updatedAt || ''
    lines.push(`### @${author}${stamp ? ` (${stamp})` : ''}`, '')
    lines.push((typeof comment?.body === 'string' && comment.body.trim()) ? comment.body.trimEnd() : '_Empty comment._', '')
  }
  return lines.join('\n')
}

export function renderPrDetailMarkdown(detail, fetchedAt = detail?.fetchedAt || Date.now()) {
  const labels = normalizeLabelNames(detail?.labels)
  const frontmatter = [
    '---',
    `fetchedAt: ${yamlValue(Math.floor(fetchedAt))}`,
    `ttlSeconds: ${DETAIL_TTL_SECONDS}`,
    `host: ${yamlValue(detail.host)}`,
    `owner: ${yamlValue(detail.owner)}`,
    `repo: ${yamlValue(detail.repo)}`,
    `number: ${yamlValue(detail.number)}`,
    `title: ${yamlValue(detail.title ?? '')}`,
    `state: ${yamlValue(detail.state ?? 'UNKNOWN')}`,
    `isDraft: ${yamlValue(Boolean(detail.isDraft))}`,
    `author: ${yamlValue(detail.author ?? 'ghost')}`,
    `headRefName: ${yamlValue(detail.headRefName ?? '')}`,
    `baseRefName: ${yamlValue(detail.baseRefName ?? '')}`,
    ...(detail.reviewDecision ? [`reviewDecision: ${yamlValue(detail.reviewDecision)}`] : []),
    ...(detail.checksState ? [`checksState: ${yamlValue(detail.checksState)}`] : []),
    `additions: ${yamlValue(Number.isFinite(detail.additions) ? detail.additions : 0)}`,
    `deletions: ${yamlValue(Number.isFinite(detail.deletions) ? detail.deletions : 0)}`,
    `changedFiles: ${yamlValue(Number.isFinite(detail.changedFiles) ? detail.changedFiles : 0)}`,
    `labels: ${yamlValue(labels)}`,
    `url: ${yamlValue(detail.url ?? '')}`,
    '---',
  ]

  const bodyText = typeof detail.body === 'string' && detail.body.trim()
    ? detail.body.trimEnd()
    : '_No description provided._'

  const files = Array.isArray(detail.files) ? detail.files : []
  const filesTotal = Number.isFinite(detail.filesCount) ? detail.filesCount : (Number.isFinite(detail.changedFiles) ? detail.changedFiles : files.length)
  const fileLines = [`## Changed Files (${files.length}/${filesTotal})`, '']
  if (files.length === 0) {
    fileLines.push('_No changed files listed._', '')
  } else {
    for (const file of files) {
      const changeTag = file?.changeType ? ` [${file.changeType}]` : ''
      const adds = Number.isFinite(file?.additions) ? file.additions : 0
      const dels = Number.isFinite(file?.deletions) ? file.deletions : 0
      fileLines.push(`- \`${file?.path ?? ''}\` (+${adds}/-${dels})${changeTag}`)
    }
    if (filesTotal > files.length) {
      fileLines.push('', `_Showing ${files.length} of ${filesTotal} changed files._`)
    }
    fileLines.push('')
  }

  return [
    frontmatter.join('\n'),
    '',
    `# PR #${detail.number}: ${detail.title ?? ''}`,
    '',
    '## Description',
    '',
    bodyText,
    '',
    fileLines.join('\n'),
    renderCommentsMarkdown(detail.comments, detail.commentsCount),
  ].join('\n')
}

export function renderIssueDetailMarkdown(detail, fetchedAt = detail?.fetchedAt || Date.now()) {
  const labels = normalizeLabelNames(detail?.labels)
  const frontmatter = [
    '---',
    `fetchedAt: ${yamlValue(Math.floor(fetchedAt))}`,
    `ttlSeconds: ${DETAIL_TTL_SECONDS}`,
    `host: ${yamlValue(detail.host)}`,
    `owner: ${yamlValue(detail.owner)}`,
    `repo: ${yamlValue(detail.repo)}`,
    `number: ${yamlValue(detail.number)}`,
    `title: ${yamlValue(detail.title ?? '')}`,
    `state: ${yamlValue(detail.state ?? 'UNKNOWN')}`,
    `author: ${yamlValue(detail.author ?? 'ghost')}`,
    `labels: ${yamlValue(labels)}`,
    `url: ${yamlValue(detail.url ?? '')}`,
    '---',
  ]

  const bodyText = typeof detail.body === 'string' && detail.body.trim()
    ? detail.body.trimEnd()
    : '_No description provided._'

  return [
    frontmatter.join('\n'),
    '',
    `# Issue #${detail.number}: ${detail.title ?? ''}`,
    '',
    '## Description',
    '',
    bodyText,
    '',
    renderCommentsMarkdown(detail.comments, detail.commentsCount),
  ].join('\n')
}

export function parseFrontmatter(markdown) {
  if (typeof markdown !== 'string' || !markdown.startsWith('---\n')) return null
  const closeIdx = markdown.indexOf('\n---', 4)
  if (closeIdx < 0) return null
  const block = markdown.slice(4, closeIdx)
  const meta = {}
  for (const line of block.split('\n')) {
    const colon = line.indexOf(':')
    if (colon <= 0) continue
    const key = line.slice(0, colon).trim()
    const raw = line.slice(colon + 1).trim()
    if (!key) continue
    try {
      meta[key] = JSON.parse(raw)
    } catch {
      meta[key] = raw
    }
  }
  return meta
}

function sanitizeIndexBucket(rawBucket, includeChecks) {
  const out = {}
  if (!rawBucket || typeof rawBucket !== 'object' || Array.isArray(rawBucket)) return out
  for (const [rawKey, entry] of Object.entries(rawBucket)) {
    const num = normalizeNumber(entry?.number ?? rawKey)
    if (!num) continue
    const fetchedAt = Number.isFinite(entry?.fetchedAt) && entry.fetchedAt > 0 ? Math.floor(entry.fetchedAt) : 0
    const checksFetchedAt = includeChecks && Number.isFinite(entry?.checksFetchedAt) && entry.checksFetchedAt > 0
      ? Math.floor(entry.checksFetchedAt)
      : undefined
    out[String(num)] = {
      number: num,
      title: typeof entry?.title === 'string' ? entry.title : '',
      state: typeof entry?.state === 'string' ? entry.state : 'UNKNOWN',
      fetchedAt,
      ...(checksFetchedAt !== undefined ? { checksFetchedAt } : {}),
    }
  }
  return out
}

async function readIndexFile(indexPath, target) {
  try {
    const raw = await readFile(indexPath, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      version: 1,
      host: target.host,
      owner: target.owner,
      repo: target.repo,
      updatedAt: Number.isFinite(parsed?.updatedAt) ? Math.floor(parsed.updatedAt) : 0,
      prs: sanitizeIndexBucket(parsed?.prs, true),
      issues: sanitizeIndexBucket(parsed?.issues, false),
    }
  } catch {
    return {
      version: 1,
      host: target.host,
      owner: target.owner,
      repo: target.repo,
      updatedAt: 0,
      prs: {},
      issues: {},
    }
  }
}

async function pruneBucketLru(bucket, maxEntries, baseDir, useChecksTs) {
  const entries = Object.entries(bucket)
  if (entries.length <= maxEntries) return
  entries.sort((a, b) => {
    const tsA = useChecksTs ? Math.max(a[1].fetchedAt || 0, a[1].checksFetchedAt || 0) : (a[1].fetchedAt || 0)
    const tsB = useChecksTs ? Math.max(b[1].fetchedAt || 0, b[1].checksFetchedAt || 0) : (b[1].fetchedAt || 0)
    if (tsA !== tsB) return tsA - tsB
    return a[1].number - b[1].number
  })
  const excess = entries.slice(0, entries.length - maxEntries)
  for (const [key, entry] of excess) {
    delete bucket[key]
    const dir = join(baseDir, String(entry.number))
    if (isWithinDir(baseDir, dir) && dir !== baseDir) {
      await rm(dir, { recursive: true, force: true }).catch(() => {})
    }
  }
}

export function createGitHubDiskCache() {
  const repoQueues = new Map()

  function enqueueRepo(repoDir, task) {
    const prev = repoQueues.get(repoDir) ?? Promise.resolve()
    const next = prev.then(task, task)
    const tracked = next.finally(() => {
      if (repoQueues.get(repoDir) === tracked) repoQueues.delete(repoDir)
    })
    if (repoQueues.size >= MAX_REPO_QUEUES && !repoQueues.has(repoDir)) {
      const oldest = repoQueues.keys().next().value
      if (oldest !== undefined) repoQueues.delete(oldest)
    }
    repoQueues.set(repoDir, tracked)
    return next
  }

  async function writeOverview(target, overview) {
    if (!overview || overview.authState !== 'ready' || !overview.repo) return null
    const repoDir = resolveRepoCacheDir(target)
    if (!repoDir) return null
    const targetPath = join(repoDir, 'overview.json')
    const { fetchedAt: rawFetchedAt, ...rest } = overview
    const fetchedAt = Number.isFinite(rawFetchedAt) && rawFetchedAt > 0 ? Math.floor(rawFetchedAt) : Date.now()
    const payload = {
      fetchedAt,
      ttlSeconds: OVERVIEW_TTL_SECONDS,
      ...rest,
    }
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(targetPath, `${JSON.stringify(payload, null, 2)}\n`, { readOnly: true }),
    )
    return { path: targetPath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: OVERVIEW_TTL_SECONDS }
  }

  async function readCachedOverview(target) {
    const targetPath = resolveRepoOverviewPath(target)
    if (!targetPath) return null
    try {
      const raw = await readFile(targetPath, 'utf8')
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || !Number.isFinite(parsed.fetchedAt)) return null
      const ttlSeconds = Number.isFinite(parsed.ttlSeconds) && parsed.ttlSeconds > 0 ? parsed.ttlSeconds : OVERVIEW_TTL_SECONDS
      const fresh = Date.now() - parsed.fetchedAt <= ttlSeconds * 1000
      return {
        data: parsed,
        fetchedAt: Math.floor(parsed.fetchedAt),
        ttlSeconds,
        fresh,
        path: targetPath,
        cacheRoot: resolveRepoCacheDir(target),
        indexPath: resolveRepoIndexPath(target),
      }
    } catch {
      return null
    }
  }

  async function writePrDetail(target, detail) {
    const repoDir = resolveRepoCacheDir(target)
    const num = normalizeNumber(detail?.number)
    if (!repoDir || !num) return null
    const detailPath = join(repoDir, 'prs', String(num), 'detail.md')
    const indexPath = join(repoDir, 'index.json')
    const fetchedAt = Number.isFinite(detail.fetchedAt) && detail.fetchedAt > 0 ? Math.floor(detail.fetchedAt) : Date.now()
    const markdown = renderPrDetailMarkdown(detail, fetchedAt)
    await enqueueRepo(repoDir, async () => {
      await writeFileAtomic(detailPath, markdown, { readOnly: true })
      const index = await readIndexFile(indexPath, {
        host: detail.host || target.host,
        owner: detail.owner || target.owner,
        repo: detail.repo || target.repo,
      })
      const prev = index.prs[String(num)]
      index.prs[String(num)] = {
        number: num,
        title: typeof detail.title === 'string' ? detail.title : (prev?.title ?? ''),
        state: typeof detail.state === 'string' ? detail.state : (prev?.state ?? 'UNKNOWN'),
        fetchedAt,
        ...(prev?.checksFetchedAt ? { checksFetchedAt: prev.checksFetchedAt } : {}),
      }
      await pruneBucketLru(index.prs, MAX_CACHED_PRS, join(repoDir, 'prs'), true)
      index.updatedAt = Date.now()
      await writeFileAtomic(indexPath, `${JSON.stringify(index, null, 2)}\n`, { readOnly: true })
    })
    return { path: detailPath, cacheRoot: repoDir, indexPath, fetchedAt, ttlSeconds: DETAIL_TTL_SECONDS }
  }

  async function readCachedPrDetail(target, number) {
    const detailPath = resolvePrDetailPath(target, number)
    if (!detailPath) return null
    try {
      const raw = await readFile(detailPath, 'utf8')
      const meta = parseFrontmatter(raw)
      if (!meta || !Number.isFinite(meta.fetchedAt)) return null
      const ttlSeconds = Number.isFinite(meta.ttlSeconds) && meta.ttlSeconds > 0 ? meta.ttlSeconds : DETAIL_TTL_SECONDS
      const fresh = Date.now() - meta.fetchedAt <= ttlSeconds * 1000
      return {
        meta,
        fetchedAt: Math.floor(meta.fetchedAt),
        ttlSeconds,
        fresh,
        path: detailPath,
        cacheRoot: resolveRepoCacheDir(target),
        indexPath: resolveRepoIndexPath(target),
      }
    } catch {
      return null
    }
  }

  async function writePrChecks(target, checks) {
    const repoDir = resolveRepoCacheDir(target)
    const num = normalizeNumber(checks?.number)
    if (!repoDir || !num) return null
    const checksPath = join(repoDir, 'prs', String(num), 'checks.json')
    const indexPath = join(repoDir, 'index.json')
    const { fetchedAt: rawFetchedAt, number: _rawNum, ...rest } = checks
    const fetchedAt = Number.isFinite(rawFetchedAt) && rawFetchedAt > 0 ? Math.floor(rawFetchedAt) : Date.now()
    const payload = {
      fetchedAt,
      ttlSeconds: CHECKS_TTL_SECONDS,
      number: num,
      ...rest,
    }
    await enqueueRepo(repoDir, async () => {
      await writeFileAtomic(checksPath, `${JSON.stringify(payload, null, 2)}\n`, { readOnly: true })
      const index = await readIndexFile(indexPath, target)
      const prev = index.prs[String(num)]
      index.prs[String(num)] = {
        number: num,
        title: prev?.title || (typeof checks.title === 'string' ? checks.title : ''),
        state: prev?.state || 'UNKNOWN',
        fetchedAt: prev?.fetchedAt || fetchedAt,
        checksFetchedAt: fetchedAt,
      }
      await pruneBucketLru(index.prs, MAX_CACHED_PRS, join(repoDir, 'prs'), true)
      index.updatedAt = Date.now()
      await writeFileAtomic(indexPath, `${JSON.stringify(index, null, 2)}\n`, { readOnly: true })
    })
    return { path: checksPath, cacheRoot: repoDir, indexPath, fetchedAt, ttlSeconds: CHECKS_TTL_SECONDS }
  }

  async function readCachedPrChecks(target, number) {
    const checksPath = resolvePrChecksPath(target, number)
    if (!checksPath) return null
    try {
      const raw = await readFile(checksPath, 'utf8')
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || !Number.isFinite(parsed.fetchedAt)) return null
      const ttlSeconds = Number.isFinite(parsed.ttlSeconds) && parsed.ttlSeconds > 0 ? parsed.ttlSeconds : CHECKS_TTL_SECONDS
      const fresh = Date.now() - parsed.fetchedAt <= ttlSeconds * 1000
      return {
        data: parsed,
        fetchedAt: Math.floor(parsed.fetchedAt),
        ttlSeconds,
        fresh,
        path: checksPath,
        cacheRoot: resolveRepoCacheDir(target),
        indexPath: resolveRepoIndexPath(target),
      }
    } catch {
      return null
    }
  }

  async function writeIssueDetail(target, detail) {
    const repoDir = resolveRepoCacheDir(target)
    const num = normalizeNumber(detail?.number)
    if (!repoDir || !num) return null
    const detailPath = join(repoDir, 'issues', String(num), 'detail.md')
    const indexPath = join(repoDir, 'index.json')
    const fetchedAt = Number.isFinite(detail.fetchedAt) && detail.fetchedAt > 0 ? Math.floor(detail.fetchedAt) : Date.now()
    const markdown = renderIssueDetailMarkdown(detail, fetchedAt)
    await enqueueRepo(repoDir, async () => {
      await writeFileAtomic(detailPath, markdown, { readOnly: true })
      const index = await readIndexFile(indexPath, {
        host: detail.host || target.host,
        owner: detail.owner || target.owner,
        repo: detail.repo || target.repo,
      })
      index.issues[String(num)] = {
        number: num,
        title: typeof detail.title === 'string' ? detail.title : '',
        state: typeof detail.state === 'string' ? detail.state : 'UNKNOWN',
        fetchedAt,
      }
      await pruneBucketLru(index.issues, MAX_CACHED_ISSUES, join(repoDir, 'issues'), false)
      index.updatedAt = Date.now()
      await writeFileAtomic(indexPath, `${JSON.stringify(index, null, 2)}\n`, { readOnly: true })
    })
    return { path: detailPath, cacheRoot: repoDir, indexPath, fetchedAt, ttlSeconds: DETAIL_TTL_SECONDS }
  }

  async function readCachedIssueDetail(target, number) {
    const detailPath = resolveIssueDetailPath(target, number)
    if (!detailPath) return null
    try {
      const raw = await readFile(detailPath, 'utf8')
      const meta = parseFrontmatter(raw)
      if (!meta || !Number.isFinite(meta.fetchedAt)) return null
      const ttlSeconds = Number.isFinite(meta.ttlSeconds) && meta.ttlSeconds > 0 ? meta.ttlSeconds : DETAIL_TTL_SECONDS
      const fresh = Date.now() - meta.fetchedAt <= ttlSeconds * 1000
      return {
        meta,
        fetchedAt: Math.floor(meta.fetchedAt),
        ttlSeconds,
        fresh,
        path: detailPath,
        cacheRoot: resolveRepoCacheDir(target),
        indexPath: resolveRepoIndexPath(target),
      }
    } catch {
      return null
    }
  }

  async function writeSessionRepo(sessionId, target) {
    const repoPath = resolveSessionRepoPath(sessionId)
    const cacheRoot = resolveRepoCacheDir(target)
    if (!repoPath || !cacheRoot) return null
    const payload = {
      host: target.host,
      owner: target.owner,
      repo: target.repo,
      fullName: target.fullName || `${target.owner}/${target.repo}`,
      url: target.url || `https://${target.host}/${target.owner}/${target.repo}`,
      cacheRoot,
    }
    await writeFileAtomic(repoPath, `${JSON.stringify(payload, null, 2)}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
    })
    return repoPath
  }

  async function writeSessionLinks(sessionId, refs, resolvedItems = null) {
    const linksPath = resolveSessionLinksPath(sessionId)
    if (!linksPath) return null
    const resolvedByKey = new Map()
    for (const item of resolvedItems ?? []) {
      const key = item?.refKey || item?.key
      if (typeof key === 'string' && key) resolvedByKey.set(key.toLowerCase(), item)
    }
    const items = (refs ?? []).map(ref => {
      const key = ref.key || ref.refKey
      const resolved = typeof key === 'string' ? resolvedByKey.get(key.toLowerCase()) : null
      const kind = resolved?.kind === 'pr' || resolved?.kind === 'issue'
        ? resolved.kind
        : (ref.kindHint === 'pr' || ref.kindHint === 'issue' ? ref.kindHint : null)
      const cacheRoot = resolveRepoCacheDir(resolved ?? ref)
      const detailPath = kind === 'pr'
        ? resolvePrDetailPath(resolved ?? ref, ref.number)
        : (kind === 'issue' ? resolveIssueDetailPath(resolved ?? ref, ref.number) : null)
      const checksPath = kind === 'pr' ? resolvePrChecksPath(resolved ?? ref, ref.number) : null
      return {
        key,
        host: ref.host,
        owner: resolved?.owner || ref.owner,
        repo: resolved?.repo || ref.repo,
        fullName: resolved?.fullName || ref.fullName,
        number: ref.number,
        kindHint: kind ?? ref.kindHint ?? 'auto',
        addedAt: ref.addedAt ?? 0,
        ...(resolved?.title ? { title: resolved.title } : {}),
        ...(resolved?.state ? { state: resolved.state } : {}),
        ...(resolved?.url ? { url: resolved.url } : {}),
        ...(cacheRoot ? { cacheRoot } : {}),
        ...(detailPath ? { detailPath } : {}),
        ...(checksPath ? { checksPath } : {}),
      }
    })
    const payload = {
      version: 1,
      sessionId: sessionId.trim(),
      items,
    }
    await writeFileAtomic(linksPath, `${JSON.stringify(payload, null, 2)}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
    })
    return linksPath
  }

  async function writeSessionMentions(sessionId, items, fetchedAt = Date.now()) {
    const mentionsPath = resolveSessionMentionsPath(sessionId)
    if (!mentionsPath) return null
    const normalized = (items ?? []).filter(Boolean).map(item => {
      const cacheRoot = resolveRepoCacheDir(item)
      const detailPath = resolveItemDetailPath(item)
      const checksPath = item.kind === 'pr' ? resolvePrChecksPath(item, item.number) : null
      return {
        ...item,
        ...(cacheRoot ? { cacheRoot } : {}),
        ...(detailPath ? { detailPath } : {}),
        ...(checksPath ? { checksPath } : {}),
      }
    })
    const payload = {
      version: 1,
      sessionId: sessionId.trim(),
      fetchedAt: Math.floor(fetchedAt),
      items: normalized,
    }
    await writeFileAtomic(mentionsPath, `${JSON.stringify(payload, null, 2)}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
    })
    return mentionsPath
  }

  return {
    writeOverview,
    readCachedOverview,
    writePrDetail,
    readCachedPrDetail,
    writePrChecks,
    readCachedPrChecks,
    writeIssueDetail,
    readCachedIssueDetail,
    writeSessionRepo,
    writeSessionLinks,
    writeSessionMentions,
  }
}
