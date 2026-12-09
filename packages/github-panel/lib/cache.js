import { mkdir, open, readdir, readFile, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { getDshHomeDir, isWithinDir, safePathSegment, sha256, writeFileAtomic } from './dsh-fs.js'
import { encodeTreeRefSegment } from './virtual-path.js'

export const OVERVIEW_TTL_SECONDS = 300
export const DETAIL_TTL_SECONDS = 180
export const CHECKS_TTL_SECONDS = 30
export const LIST_TTL_SECONDS = 180
export const DIFF_TTL_SECONDS = 180
export const REVIEWS_TTL_SECONDS = 180
export const LOG_TTL_SECONDS = 600
export const RELEASE_TTL_SECONDS = 600
export const TREE_TTL_SECONDS = 300
export const MAX_CACHED_PRS = 100
export const MAX_CACHED_ISSUES = 100
export const MAX_CACHED_TREES = 4
export const MAX_TREE_PLACEHOLDERS = 4000
export const MAX_TREE_HYDRATED_BYTES = 32 * 1024 * 1024

const MAX_REPO_QUEUES = 128
const PLACEHOLDER_CONCURRENCY = 32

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

function hasControlChar(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

function isValidRefSegment(refSegment) {
  if (typeof refSegment !== 'string' || !refSegment || refSegment.length > 240) return false
  if (refSegment === '.' || refSegment === '..' || refSegment.includes('..')) return false
  if (refSegment.startsWith('.') || refSegment.startsWith('-')) return false
  if (refSegment.includes('/') || refSegment.includes('\\') || hasControlChar(refSegment)) return false
  return true
}

function splitCleanSubPath(subPath) {
  if (typeof subPath !== 'string' || !subPath) return null
  const normalized = subPath.replaceAll('\\', '/').replace(/^\/+/, '').replace(/\/+$/, '')
  if (!normalized) return null
  const parts = normalized.split('/').filter(Boolean)
  if (parts.length === 0) return null
  for (const part of parts) {
    if (part === '.' || part === '..' || hasControlChar(part)) return null
  }
  return parts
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

export function getGithubRoRoot() {
  return join(getDshHomeDir(), 'ro', 'github')
}

export function resolveGithubSchemaPath() {
  return join(getGithubRoRoot(), '_SCHEMA.md')
}

export function resolveOwnerDir(host, owner) {
  if (!host || !owner) return null
  return join(
    getGithubRoRoot(),
    safePathSegment(String(host).toLowerCase()),
    safePathSegment(String(owner).toLowerCase()),
  )
}

export function resolveOwnerReposPath(host, owner) {
  const dir = resolveOwnerDir(host, owner)
  return dir ? join(dir, '_repos.json') : null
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

export function resolvePrsOpenPath(target) {
  const dir = resolveRepoCacheDir(target)
  return dir ? join(dir, 'prs', '_open.json') : null
}

export function resolvePrDetailPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'prs', String(num), 'detail.md') : null
}

export function resolvePrDiffPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'prs', String(num), 'diff.patch') : null
}

export function resolvePrReviewsPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'prs', String(num), 'reviews.md') : null
}

export function resolvePrChecksPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'prs', String(num), 'checks.json') : null
}

export function resolvePrLogsDir(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'prs', String(num), 'logs') : null
}

export function resolvePrLogPath(target, number, jobId) {
  const logsDir = resolvePrLogsDir(target, number)
  const job = normalizeNumber(jobId)
  return logsDir && job ? join(logsDir, `${job}.log`) : null
}

export function resolveIssuesOpenPath(target) {
  const dir = resolveRepoCacheDir(target)
  return dir ? join(dir, 'issues', '_open.json') : null
}

export function resolveIssueDetailPath(target, number) {
  const dir = resolveRepoCacheDir(target)
  const num = normalizeNumber(number)
  return dir && num ? join(dir, 'issues', String(num), 'detail.md') : null
}

export function resolveReleasesIndexPath(target) {
  const dir = resolveRepoCacheDir(target)
  return dir ? join(dir, 'releases', '_index.json') : null
}

export function resolveReleaseDetailPath(target, tag) {
  const dir = resolveRepoCacheDir(target)
  if (!dir || typeof tag !== 'string' || !tag.trim()) return null
  const encoded = encodeTreeRefSegment(tag.trim()) ?? safePathSegment(tag.trim())
  if (!encoded || encoded === '_index') return null
  const releasesDir = join(dir, 'releases')
  const filePath = join(releasesDir, `${encoded}.md`)
  return isWithinDir(releasesDir, filePath) ? filePath : null
}

export function resolveTreeDir(target, refSegment) {
  const dir = resolveRepoCacheDir(target)
  if (!dir || !isValidRefSegment(refSegment)) return null
  const treeRoot = join(dir, 'tree')
  const treeDir = join(treeRoot, refSegment)
  return isWithinDir(treeRoot, treeDir) && treeDir !== treeRoot ? treeDir : null
}

export function resolveTreeManifestPath(target, refSegment) {
  const dir = resolveRepoCacheDir(target)
  if (!dir || !isValidRefSegment(refSegment)) return null
  const safe = safePathSegment(refSegment)
  const fileStem = safe === refSegment ? safe : `${safe}-${sha256(refSegment).slice(0, 8)}`
  const manifestsDir = join(dir, '_trees')
  const manifestPath = join(manifestsDir, `${fileStem}.json`)
  return isWithinDir(manifestsDir, manifestPath) ? manifestPath : null
}

export function resolveTreeFilePath(target, refSegment, subPath) {
  const treeDir = resolveTreeDir(target, refSegment)
  const parts = splitCleanSubPath(subPath)
  if (!treeDir || !parts) return null
  const filePath = join(treeDir, ...parts)
  return isWithinDir(treeDir, filePath) && filePath !== treeDir ? filePath : null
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

export function resolveSessionReposPath(sessionId) {
  const dir = resolveSessionViewDir(sessionId)
  return dir ? join(dir, 'repos.json') : null
}

export function resolveSessionCurrentPrPath(sessionId) {
  const dir = resolveSessionViewDir(sessionId)
  return dir ? join(dir, 'current-pr.json') : null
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

export function renderGithubSchemaMarkdown() {
  return [
    '# Read-Only Demand-Materialized GitHub Filesystem',
    '',
    'Root: `~/.dsh/ro/github/` (read-only, materialized automatically when accessed via `read`, `ls`, `find`, `glob`, `grep`, or `bash`).',
    '',
    '## Layer 1: Repository & Collaboration Metadata',
    '',
    '- `<host>/<owner>/_repos.json`: Recent repositories for an owner or organization.',
    '- `<host>/<owner>/<repo>/overview.json`: Repository metadata, default branch, open PR/issue counts, and latest release.',
    '- `<host>/<owner>/<repo>/index.json`: Local cache index of materialized PRs and issues.',
    '- `<host>/<owner>/<repo>/prs/_open.json`: Open pull requests sorted by updated time.',
    '- `<host>/<owner>/<repo>/prs/<number>/detail.md`: PR description, metadata frontmatter, changed files, and recent comments.',
    '- `<host>/<owner>/<repo>/prs/<number>/diff.patch`: Unified PR diff (UTF-8 safe cap at 512 KiB).',
    '- `<host>/<owner>/<repo>/prs/<number>/reviews.md`: Inline review threads (with resolved/outdated status) and review summaries.',
    '- `<host>/<owner>/<repo>/prs/<number>/checks.json`: Failing CI checks, annotations, log tails, and `logPath` pointers.',
    '- `<host>/<owner>/<repo>/prs/<number>/logs/<jobId>.log`: Full Actions job log tail (capped at last 256 KiB).',
    '- `<host>/<owner>/<repo>/issues/_open.json`: Open issues sorted by updated time (excluding PRs).',
    '- `<host>/<owner>/<repo>/issues/<number>/detail.md`: Issue description, metadata frontmatter, and recent comments.',
    '- `<host>/<owner>/<repo>/releases/_index.json`: Recent releases for the repository.',
    '- `<host>/<owner>/<repo>/releases/<tag>.md`: Release notes and assets for `<tag>` (encode `/` in tags as `%2F`).',
    '',
    '## Layer 2: Remote Source Tree Virtualization',
    '',
    '- `<host>/<owner>/<repo>/tree/<ref>/...`: Demand-materialized read-only source tree at any branch, tag, or commit SHA.',
    '- Encode `/` in branch or tag names as `%2F` so `<ref>` stays a single path segment (for example `tree/feat%2Fauth/src/index.ts`).',
    '- `ls` and `find` materialize directory layouts and lightweight placeholders without downloading file contents.',
    '- `read` hydrates individual files on demand (up to 512 KiB; binary files are replaced with a size summary).',
    '- `grep` runs GitHub Code Search first and hydrates matching files before local search executes.',
    '',
    '## Session Pointers (`<run>/view/github/`)',
    '',
    '- `repo.json`: Detected primary GitHub repository for the session workspace.',
    '- `repos.json`: All detected GitHub repositories across primary and attached workspace directories.',
    '- `current-pr.json`: Open PR for the current non-default branch (with direct paths to `detail.md`, `diff.patch`, `reviews.md`, and `checks.json`).',
    '- `links.json` and `mentions.json`: Linked and referenced PRs/issues in the conversation.',
    '',
    '## Refreshing Cached Data',
    '',
    'All paths respect host allowlists and never mutate GitHub. Call `github_fetch` with `force: true` to bypass cache TTL for any resource.',
    '',
  ].join('\n')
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

export function renderPrReviewsMarkdown(reviewsData, fetchedAt = reviewsData?.fetchedAt || Date.now()) {
  const threads = Array.isArray(reviewsData?.threads) ? reviewsData.threads : []
  const reviews = Array.isArray(reviewsData?.reviews) ? reviewsData.reviews : []
  const resolvedCount = threads.filter(thread => thread?.isResolved).length
  const frontmatter = [
    '---',
    `fetchedAt: ${yamlValue(Math.floor(fetchedAt))}`,
    `ttlSeconds: ${REVIEWS_TTL_SECONDS}`,
    `host: ${yamlValue(reviewsData.host)}`,
    `owner: ${yamlValue(reviewsData.owner)}`,
    `repo: ${yamlValue(reviewsData.repo)}`,
    `number: ${yamlValue(reviewsData.number)}`,
    `title: ${yamlValue(reviewsData.title ?? '')}`,
    `threadsCount: ${yamlValue(threads.length)}`,
    `resolvedThreadsCount: ${yamlValue(resolvedCount)}`,
    `reviewsCount: ${yamlValue(reviews.length)}`,
    `url: ${yamlValue(reviewsData.url ?? '')}`,
    '---',
  ]

  const lines = [
    frontmatter.join('\n'),
    '',
    `# PR #${reviewsData.number} Reviews: ${reviewsData.title ?? ''}`,
    '',
    `## Review Threads (${resolvedCount}/${threads.length} resolved)`,
    '',
  ]

  if (threads.length === 0) {
    lines.push('_No inline review threads._', '')
  } else {
    for (const thread of threads) {
      const locLine = thread.line ?? thread.originalLine
      const location = `${thread.path || '(unknown file)'}${locLine ? `:${locLine}` : ''}`
      const flags = [
        thread.isResolved ? 'RESOLVED' : 'UNRESOLVED',
        ...(thread.isOutdated ? ['OUTDATED'] : []),
        ...(thread.diffSide ? [thread.diffSide] : []),
      ]
      lines.push(`### \`${location}\` [${flags.join(', ')}]`, '')
      const comments = Array.isArray(thread.comments) ? thread.comments : []
      if (comments.length === 0) {
        lines.push('_No comments in thread._', '')
      } else {
        for (const comment of comments) {
          const author = comment?.author || 'ghost'
          const stamp = comment?.createdAt || comment?.updatedAt || ''
          lines.push(`**@${author}**${stamp ? ` (${stamp})` : ''}:`, '')
          lines.push((typeof comment?.body === 'string' && comment.body.trim()) ? comment.body.trimEnd() : '_Empty comment._', '')
        }
      }
    }
  }

  lines.push(`## Reviews (${reviews.length})`, '')
  if (reviews.length === 0) {
    lines.push('_No reviews submitted._', '')
  } else {
    for (const review of reviews) {
      const author = review?.author || 'ghost'
      const state = review?.state || 'COMMENTED'
      const stamp = review?.submittedAt ? ` (${review.submittedAt})` : ''
      lines.push(`### @${author} [${state}]${stamp}`, '')
      lines.push((typeof review?.body === 'string' && review.body.trim()) ? review.body.trimEnd() : '_No review comment._', '')
    }
  }

  return lines.join('\n')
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

export function renderReleaseMarkdown(release, fetchedAt = release?.fetchedAt || Date.now()) {
  const frontmatter = [
    '---',
    `fetchedAt: ${yamlValue(Math.floor(fetchedAt))}`,
    `ttlSeconds: ${RELEASE_TTL_SECONDS}`,
    `host: ${yamlValue(release.host)}`,
    `owner: ${yamlValue(release.owner)}`,
    `repo: ${yamlValue(release.repo)}`,
    `tagName: ${yamlValue(release.tagName ?? '')}`,
    `name: ${yamlValue(release.name ?? '')}`,
    `draft: ${yamlValue(Boolean(release.draft))}`,
    `prerelease: ${yamlValue(Boolean(release.prerelease))}`,
    `author: ${yamlValue(release.author ?? 'ghost')}`,
    `publishedAt: ${yamlValue(release.publishedAt ?? null)}`,
    `targetCommitish: ${yamlValue(release.targetCommitish ?? null)}`,
    `url: ${yamlValue(release.url ?? '')}`,
    '---',
  ]

  const heading = release.name && release.name !== release.tagName
    ? `# Release ${release.tagName}: ${release.name}`
    : `# Release ${release.tagName}`
  const bodyText = typeof release.body === 'string' && release.body.trim()
    ? release.body.trimEnd()
    : '_No release notes provided._'

  const lines = [frontmatter.join('\n'), '', heading, '', bodyText, '']
  const assets = Array.isArray(release.assets) ? release.assets : []
  if (assets.length > 0) {
    lines.push(`## Assets (${assets.length})`, '')
    for (const asset of assets) {
      const sizePart = Number.isFinite(asset.size) ? ` (${asset.size} bytes)` : ''
      lines.push(`- \`${asset.name}\`${sizePart}${asset.url ? ` — ${asset.url}` : ''}`)
    }
    lines.push('')
  }
  return lines.join('\n')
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

async function readJsonCacheEntry(filePath, defaultTtlSeconds, extraMeta = {}) {
  if (!filePath) return null
  try {
    const raw = await readFile(filePath, 'utf8')
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !Number.isFinite(parsed.fetchedAt)) return null
    const ttlSeconds = Number.isFinite(parsed.ttlSeconds) && parsed.ttlSeconds > 0 ? parsed.ttlSeconds : defaultTtlSeconds
    const fresh = Date.now() - parsed.fetchedAt <= ttlSeconds * 1000
    return {
      data: parsed,
      fetchedAt: Math.floor(parsed.fetchedAt),
      ttlSeconds,
      fresh,
      path: filePath,
      ...extraMeta,
    }
  } catch {
    return null
  }
}

async function readMarkdownCacheEntry(filePath, defaultTtlSeconds, extraMeta = {}) {
  if (!filePath) return null
  try {
    const raw = await readFile(filePath, 'utf8')
    const meta = parseFrontmatter(raw)
    if (!meta || !Number.isFinite(meta.fetchedAt)) return null
    const ttlSeconds = Number.isFinite(meta.ttlSeconds) && meta.ttlSeconds > 0 ? meta.ttlSeconds : defaultTtlSeconds
    const fresh = Date.now() - meta.fetchedAt <= ttlSeconds * 1000
    return {
      meta,
      fetchedAt: Math.floor(meta.fetchedAt),
      ttlSeconds,
      fresh,
      path: filePath,
      ...extraMeta,
    }
  } catch {
    return null
  }
}

async function readMtimeCacheEntry(filePath, ttlSeconds, extraMeta = {}) {
  if (!filePath) return null
  try {
    const info = await stat(filePath)
    if (!info.isFile()) return null
    const fetchedAt = Math.floor(info.mtimeMs)
    const fresh = Date.now() - fetchedAt <= ttlSeconds * 1000
    return {
      fetchedAt,
      ttlSeconds,
      fresh,
      size: info.size,
      path: filePath,
      ...extraMeta,
    }
  } catch {
    return null
  }
}

async function ensureDirSafe(dirPath, rootDir) {
  if (!isWithinDir(rootDir, dirPath)) return
  try {
    await mkdir(dirPath, { recursive: true })
  } catch (error) {
    if (error?.code === 'EEXIST' || error?.code === 'ENOTDIR') {
      if (dirPath !== rootDir) {
        await rm(dirPath, { recursive: true, force: true }).catch(() => {})
        await mkdir(dirPath, { recursive: true }).catch(() => {})
      }
    }
  }
}

async function createPlaceholderIfMissing(filePath, treeDir) {
  if (!isWithinDir(treeDir, filePath) || filePath === treeDir) return
  try {
    const handle = await open(filePath, 'wx', 0o444)
    await handle.close()
  } catch (error) {
    if (error?.code === 'EEXIST') return
    if (error?.code === 'ENOENT') {
      await ensureDirSafe(dirname(filePath), treeDir)
      try {
        const handle = await open(filePath, 'wx', 0o444)
        await handle.close()
      } catch {}
    }
  }
}

async function loadAllTreeManifests(repoDir) {
  const manifestsDir = join(repoDir, '_trees')
  let files
  try {
    files = await readdir(manifestsDir)
  } catch {
    return []
  }
  const results = []
  for (const file of files) {
    if (!file.endsWith('.json')) continue
    const manifestPath = join(manifestsDir, file)
    if (!isWithinDir(manifestsDir, manifestPath)) continue
    try {
      const raw = await readFile(manifestPath, 'utf8')
      const data = JSON.parse(raw)
      if (data && typeof data === 'object' && typeof data.refSegment === 'string') {
        results.push({ file, path: manifestPath, data })
      }
    } catch {}
  }
  return results
}

async function pruneTreeLru(repoDir, keepRefSegment) {
  const manifests = await loadAllTreeManifests(repoDir)
  if (manifests.length <= MAX_CACHED_TREES) return
  const evictable = manifests
    .filter(item => item.data.refSegment !== keepRefSegment)
    .toSorted((a, b) => {
      const tsA = Number.isFinite(a.data.lastAccessedAt) ? a.data.lastAccessedAt : (a.data.fetchedAt || 0)
      const tsB = Number.isFinite(b.data.lastAccessedAt) ? b.data.lastAccessedAt : (b.data.fetchedAt || 0)
      return tsA - tsB
    })
  const excessCount = manifests.length - MAX_CACHED_TREES
  const treeRoot = join(repoDir, 'tree')
  for (const item of evictable.slice(0, excessCount)) {
    const oldTreeDir = join(treeRoot, item.data.refSegment)
    if (isWithinDir(treeRoot, oldTreeDir) && oldTreeDir !== treeRoot) {
      await rm(oldTreeDir, { recursive: true, force: true }).catch(() => {})
    }
    await rm(item.path, { force: true }).catch(() => {})
  }
}

async function enforceHydratedBudget(repoDir, activeManifest, activeManifestPath, protectSubPath) {
  const manifests = await loadAllTreeManifests(repoDir)
  const byPath = new Map()
  for (const item of manifests) {
    byPath.set(item.path, item.data)
  }
  byPath.set(activeManifestPath, activeManifest)

  let totalBytes = 0
  const candidates = []
  for (const [manifestPath, manifest] of byPath.entries()) {
    const entries = manifest?.entries
    if (!entries || typeof entries !== 'object') continue
    for (const [subPath, entry] of Object.entries(entries)) {
      if (!entry || entry.type !== 'blob' || entry.hydrated !== true) continue
      const bytes = Number.isFinite(entry.bytes) && entry.bytes >= 0
        ? entry.bytes
        : (Number.isFinite(entry.size) && entry.size >= 0 ? entry.size : 0)
      totalBytes += bytes
      if (manifestPath === activeManifestPath && subPath === protectSubPath) continue
      if (bytes <= 0) continue
      candidates.push({
        manifestPath,
        manifest,
        refSegment: manifest.refSegment,
        subPath,
        bytes,
        hydratedAt: Number.isFinite(entry.hydratedAt) ? entry.hydratedAt : 0,
      })
    }
  }

  if (totalBytes <= MAX_TREE_HYDRATED_BYTES) return

  candidates.sort((a, b) => a.hydratedAt - b.hydratedAt)
  const dirtyManifestPaths = new Set()
  const treeRoot = join(repoDir, 'tree')

  for (const item of candidates) {
    if (totalBytes <= MAX_TREE_HYDRATED_BYTES) break
    const treeDir = join(treeRoot, item.refSegment)
    const parts = splitCleanSubPath(item.subPath)
    if (parts && isWithinDir(treeRoot, treeDir) && treeDir !== treeRoot) {
      const targetFile = join(treeDir, ...parts)
      if (isWithinDir(treeDir, targetFile) && targetFile !== treeDir) {
        await writeFileAtomic(targetFile, '', { readOnly: true }).catch(() => {})
      }
    }
    const entry = item.manifest.entries[item.subPath]
    if (entry) {
      entry.hydrated = false
      entry.bytes = 0
      delete entry.hydratedAt
      dirtyManifestPaths.add(item.manifestPath)
    }
    totalBytes -= item.bytes
  }

  for (const dirtyPath of dirtyManifestPaths) {
    if (dirtyPath === activeManifestPath) continue
    const manifest = byPath.get(dirtyPath)
    if (manifest) {
      await writeFileAtomic(dirtyPath, `${JSON.stringify(manifest, null, 2)}\n`, { readOnly: true }).catch(() => {})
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

  async function writeSchema() {
    const schemaPath = resolveGithubSchemaPath()
    await writeFileAtomic(schemaPath, renderGithubSchemaMarkdown(), {
      readOnly: true,
      skipIfUnchanged: true,
    })
    return schemaPath
  }

  async function ensureRepoIndex(target) {
    const repoDir = resolveRepoCacheDir(target)
    if (!repoDir) return null
    const indexPath = join(repoDir, 'index.json')
    await enqueueRepo(repoDir, async () => {
      try {
        await stat(indexPath)
        return
      } catch {}
      const index = await readIndexFile(indexPath, target)
      index.updatedAt = Date.now()
      await writeFileAtomic(indexPath, `${JSON.stringify(index, null, 2)}\n`, { readOnly: true })
    })
    return indexPath
  }

  async function writeOwnerRepos(host, owner, data) {
    const ownerDir = resolveOwnerDir(host, owner)
    const targetPath = resolveOwnerReposPath(host, owner)
    if (!ownerDir || !targetPath || !data) return null
    const { fetchedAt: rawFetchedAt, ...rest } = data
    const fetchedAt = Number.isFinite(rawFetchedAt) && rawFetchedAt > 0 ? Math.floor(rawFetchedAt) : Date.now()
    const payload = {
      fetchedAt,
      ttlSeconds: LIST_TTL_SECONDS,
      ...rest,
    }
    await enqueueRepo(ownerDir, () =>
      writeFileAtomic(targetPath, `${JSON.stringify(payload, null, 2)}\n`, { readOnly: true }),
    )
    return { path: targetPath, fetchedAt, ttlSeconds: LIST_TTL_SECONDS }
  }

  async function readCachedOwnerRepos(host, owner) {
    const targetPath = resolveOwnerReposPath(host, owner)
    return await readJsonCacheEntry(targetPath, LIST_TTL_SECONDS)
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
    return await readJsonCacheEntry(targetPath, OVERVIEW_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writePrsOpen(target, data) {
    const repoDir = resolveRepoCacheDir(target)
    if (!repoDir || !data) return null
    const targetPath = join(repoDir, 'prs', '_open.json')
    const { fetchedAt: rawFetchedAt, ...rest } = data
    const fetchedAt = Number.isFinite(rawFetchedAt) && rawFetchedAt > 0 ? Math.floor(rawFetchedAt) : Date.now()
    const payload = {
      fetchedAt,
      ttlSeconds: LIST_TTL_SECONDS,
      ...rest,
    }
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(targetPath, `${JSON.stringify(payload, null, 2)}\n`, { readOnly: true }),
    )
    return { path: targetPath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: LIST_TTL_SECONDS }
  }

  async function readCachedPrsOpen(target) {
    const targetPath = resolvePrsOpenPath(target)
    return await readJsonCacheEntry(targetPath, LIST_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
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
    return await readMarkdownCacheEntry(detailPath, DETAIL_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writePrDiff(target, number, diffData) {
    const repoDir = resolveRepoCacheDir(target)
    const num = normalizeNumber(number ?? diffData?.number)
    if (!repoDir || !num) return null
    const diffPath = join(repoDir, 'prs', String(num), 'diff.patch')
    const text = typeof diffData === 'string' ? diffData : (typeof diffData?.diff === 'string' ? diffData.diff : '')
    const fetchedAt = Number.isFinite(diffData?.fetchedAt) && diffData.fetchedAt > 0 ? Math.floor(diffData.fetchedAt) : Date.now()
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(diffPath, text, { readOnly: true }),
    )
    return { path: diffPath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: DIFF_TTL_SECONDS }
  }

  async function readCachedPrDiff(target, number) {
    const diffPath = resolvePrDiffPath(target, number)
    return await readMtimeCacheEntry(diffPath, DIFF_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writePrReviews(target, number, reviewsData) {
    const repoDir = resolveRepoCacheDir(target)
    const num = normalizeNumber(number ?? reviewsData?.number)
    if (!repoDir || !num || !reviewsData) return null
    const reviewsPath = join(repoDir, 'prs', String(num), 'reviews.md')
    const fetchedAt = Number.isFinite(reviewsData.fetchedAt) && reviewsData.fetchedAt > 0
      ? Math.floor(reviewsData.fetchedAt)
      : Date.now()
    const markdown = renderPrReviewsMarkdown({ ...reviewsData, number: num }, fetchedAt)
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(reviewsPath, markdown, { readOnly: true }),
    )
    return { path: reviewsPath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: REVIEWS_TTL_SECONDS }
  }

  async function readCachedPrReviews(target, number) {
    const reviewsPath = resolvePrReviewsPath(target, number)
    return await readMarkdownCacheEntry(reviewsPath, REVIEWS_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writePrChecks(target, checks) {
    const repoDir = resolveRepoCacheDir(target)
    const num = normalizeNumber(checks?.number)
    if (!repoDir || !num) return null
    const checksPath = join(repoDir, 'prs', String(num), 'checks.json')
    const indexPath = join(repoDir, 'index.json')
    const { fetchedAt: rawFetchedAt, number: _rawNum, checks: rawChecks, ...rest } = checks
    const fetchedAt = Number.isFinite(rawFetchedAt) && rawFetchedAt > 0 ? Math.floor(rawFetchedAt) : Date.now()
    const enrichedChecks = Array.isArray(rawChecks)
      ? rawChecks.map(item => {
        if (!item || typeof item !== 'object') return item
        const isActions = item.actions === true || (item.actions === undefined && item.kind === 'check')
        if (isActions && Number.isSafeInteger(item.id) && item.id > 0) {
          const logPath = resolvePrLogPath(target, num, item.id)
          if (logPath) return { ...item, logPath }
        }
        return item
      })
      : rawChecks
    const payload = {
      fetchedAt,
      ttlSeconds: CHECKS_TTL_SECONDS,
      number: num,
      ...rest,
      ...(enrichedChecks !== undefined ? { checks: enrichedChecks } : {}),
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
    return await readJsonCacheEntry(checksPath, CHECKS_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writePrLog(target, number, jobId, logData) {
    const repoDir = resolveRepoCacheDir(target)
    const num = normalizeNumber(number)
    const job = normalizeNumber(jobId ?? logData?.jobId)
    if (!repoDir || !num || !job) return null
    const logPath = join(repoDir, 'prs', String(num), 'logs', `${job}.log`)
    const text = typeof logData === 'string' ? logData : (typeof logData?.log === 'string' ? logData.log : '')
    const fetchedAt = Number.isFinite(logData?.fetchedAt) && logData.fetchedAt > 0 ? Math.floor(logData.fetchedAt) : Date.now()
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(logPath, text, { readOnly: true }),
    )
    return { path: logPath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: LOG_TTL_SECONDS }
  }

  async function readCachedPrLog(target, number, jobId) {
    const logPath = resolvePrLogPath(target, number, jobId)
    return await readMtimeCacheEntry(logPath, LOG_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writeIssuesOpen(target, data) {
    const repoDir = resolveRepoCacheDir(target)
    if (!repoDir || !data) return null
    const targetPath = join(repoDir, 'issues', '_open.json')
    const { fetchedAt: rawFetchedAt, ...rest } = data
    const fetchedAt = Number.isFinite(rawFetchedAt) && rawFetchedAt > 0 ? Math.floor(rawFetchedAt) : Date.now()
    const payload = {
      fetchedAt,
      ttlSeconds: LIST_TTL_SECONDS,
      ...rest,
    }
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(targetPath, `${JSON.stringify(payload, null, 2)}\n`, { readOnly: true }),
    )
    return { path: targetPath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: LIST_TTL_SECONDS }
  }

  async function readCachedIssuesOpen(target) {
    const targetPath = resolveIssuesOpenPath(target)
    return await readJsonCacheEntry(targetPath, LIST_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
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
    return await readMarkdownCacheEntry(detailPath, DETAIL_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writeReleasesIndex(target, data) {
    const repoDir = resolveRepoCacheDir(target)
    if (!repoDir || !data) return null
    const targetPath = join(repoDir, 'releases', '_index.json')
    const { fetchedAt: rawFetchedAt, ...rest } = data
    const fetchedAt = Number.isFinite(rawFetchedAt) && rawFetchedAt > 0 ? Math.floor(rawFetchedAt) : Date.now()
    const payload = {
      fetchedAt,
      ttlSeconds: RELEASE_TTL_SECONDS,
      ...rest,
    }
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(targetPath, `${JSON.stringify(payload, null, 2)}\n`, { readOnly: true }),
    )
    return { path: targetPath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: RELEASE_TTL_SECONDS }
  }

  async function readCachedReleasesIndex(target) {
    const targetPath = resolveReleasesIndexPath(target)
    return await readJsonCacheEntry(targetPath, RELEASE_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function writeReleaseDetail(target, tag, release) {
    const repoDir = resolveRepoCacheDir(target)
    const releasePath = resolveReleaseDetailPath(target, tag || release?.tagName)
    if (!repoDir || !releasePath || !release) return null
    const fetchedAt = Number.isFinite(release.fetchedAt) && release.fetchedAt > 0 ? Math.floor(release.fetchedAt) : Date.now()
    const markdown = renderReleaseMarkdown(release, fetchedAt)
    await enqueueRepo(repoDir, () =>
      writeFileAtomic(releasePath, markdown, { readOnly: true }),
    )
    return { path: releasePath, cacheRoot: repoDir, indexPath: join(repoDir, 'index.json'), fetchedAt, ttlSeconds: RELEASE_TTL_SECONDS }
  }

  async function readCachedReleaseDetail(target, tag) {
    const releasePath = resolveReleaseDetailPath(target, tag)
    return await readMarkdownCacheEntry(releasePath, RELEASE_TTL_SECONDS, {
      cacheRoot: resolveRepoCacheDir(target),
      indexPath: resolveRepoIndexPath(target),
    })
  }

  async function readTreeManifest(target, refSegment) {
    const manifestPath = resolveTreeManifestPath(target, refSegment)
    const treeDir = resolveTreeDir(target, refSegment)
    if (!manifestPath || !treeDir) return null
    try {
      const raw = await readFile(manifestPath, 'utf8')
      const data = JSON.parse(raw)
      if (!data || typeof data !== 'object' || typeof data.entries !== 'object') return null
      const fetchedAt = Number.isFinite(data.fetchedAt) ? Math.floor(data.fetchedAt) : 0
      const ttlSeconds = Number.isFinite(data.ttlSeconds) && data.ttlSeconds > 0 ? data.ttlSeconds : TREE_TTL_SECONDS
      const fresh = fetchedAt > 0 && Date.now() - fetchedAt <= ttlSeconds * 1000
      return {
        data,
        fresh,
        fetchedAt,
        ttlSeconds,
        path: manifestPath,
        treeDir,
      }
    } catch {
      return null
    }
  }

  async function isTreeFileHydrated(target, refSegment, subPath, existingManifest = null) {
    const filePath = resolveTreeFilePath(target, refSegment, subPath)
    if (!filePath) return false
    const manifest = existingManifest ?? (await readTreeManifest(target, refSegment))?.data
    if (!manifest || typeof manifest.entries !== 'object') return false
    const parts = splitCleanSubPath(subPath)
    if (!parts) return false
    const entry = manifest.entries[parts.join('/')]
    if (!entry || entry.type !== 'blob' || entry.hydrated !== true) return false
    try {
      const info = await stat(filePath)
      return info.isFile()
    } catch {
      return false
    }
  }

  async function writeTreeListing(target, refSegment, treeData) {
    const repoDir = resolveRepoCacheDir(target)
    const treeDir = resolveTreeDir(target, refSegment)
    const manifestPath = resolveTreeManifestPath(target, refSegment)
    if (!repoDir || !treeDir || !manifestPath || !treeData) return null

    const now = Number.isFinite(treeData.fetchedAt) && treeData.fetchedAt > 0 ? Math.floor(treeData.fetchedAt) : Date.now()
    const rawEntries = Array.isArray(treeData.entries) ? treeData.entries.slice(0, MAX_TREE_PLACEHOLDERS) : []

    let resultManifest = null
    await enqueueRepo(repoDir, async () => {
      let existing = null
      try {
        existing = JSON.parse(await readFile(manifestPath, 'utf8'))
      } catch {}

      const prevEntries = existing?.entries && typeof existing.entries === 'object' ? existing.entries : {}
      const truncated = Boolean(treeData.truncated)
      const scopedSubPath = typeof treeData.scopedSubPath === 'string' ? treeData.scopedSubPath : ''
      const nextEntries = truncated ? { ...prevEntries } : {}
      const dirsToCreate = new Set([treeDir])
      const placeholdersToCreate = []
      const staleToReset = []

      if (scopedSubPath) {
        const scopedDir = resolveTreeFilePath(target, refSegment, scopedSubPath)
        if (scopedDir) dirsToCreate.add(scopedDir)
      }

      for (const item of rawEntries) {
        const parts = splitCleanSubPath(item?.path)
        if (!parts) continue
        const cleanPath = parts.join('/')
        const absPath = resolveTreeFilePath(target, refSegment, cleanPath)
        if (!absPath) continue

        if (item.type === 'tree') {
          nextEntries[cleanPath] = {
            type: 'tree',
            sha: typeof item.sha === 'string' ? item.sha : null,
          }
          dirsToCreate.add(absPath)
          continue
        }

        if (item.type !== 'blob') continue
        const prev = prevEntries[cleanPath]
        const nextSha = typeof item.sha === 'string' ? item.sha : null
        const sameSha = Boolean(prev && prev.type === 'blob' && prev.hydrated === true && prev.sha && nextSha && prev.sha === nextSha)

        if (sameSha) {
          nextEntries[cleanPath] = {
            type: 'blob',
            sha: nextSha,
            size: Number.isFinite(item.size) ? item.size : (prev.size ?? 0),
            hydrated: true,
            hydratedAt: prev.hydratedAt ?? now,
            bytes: Number.isFinite(prev.bytes) ? prev.bytes : 0,
            ...(prev.binary ? { binary: true } : {}),
          }
        } else {
          nextEntries[cleanPath] = {
            type: 'blob',
            sha: nextSha,
            size: Number.isFinite(item.size) ? item.size : 0,
            hydrated: false,
            bytes: 0,
          }
          dirsToCreate.add(dirname(absPath))
          if (prev?.hydrated === true) {
            staleToReset.push(absPath)
          } else {
            placeholdersToCreate.push(absPath)
          }
        }
      }

      if (truncated) {
        const entryKeys = Object.keys(nextEntries)
        if (entryKeys.length > MAX_TREE_PLACEHOLDERS) {
          for (const key of entryKeys) {
            if (Object.keys(nextEntries).length <= MAX_TREE_PLACEHOLDERS) break
            if (nextEntries[key]?.hydrated !== true) delete nextEntries[key]
          }
        }
      } else {
        for (const oldPath of Object.keys(prevEntries)) {
          if (oldPath in nextEntries) continue
          const staleAbs = resolveTreeFilePath(target, refSegment, oldPath)
          if (staleAbs && isWithinDir(treeDir, staleAbs) && staleAbs !== treeDir) {
            await rm(staleAbs, { recursive: true, force: true }).catch(() => {})
          }
        }
      }

      await mkdir(treeDir, { recursive: true })
      const sortedDirs = [...dirsToCreate].toSorted((a, b) => a.length - b.length)
      await runPool(sortedDirs, PLACEHOLDER_CONCURRENCY, dirPath => ensureDirSafe(dirPath, treeDir))
      await runPool(staleToReset, PLACEHOLDER_CONCURRENCY, absPath =>
        writeFileAtomic(absPath, '', { readOnly: true }).catch(() => {}),
      )
      await runPool(placeholdersToCreate, PLACEHOLDER_CONCURRENCY, absPath =>
        createPlaceholderIfMissing(absPath, treeDir),
      )

      const prevScoped = existing?.scopedSubPaths && typeof existing.scopedSubPaths === 'object'
        ? { ...existing.scopedSubPaths }
        : {}
      if (truncated) prevScoped[scopedSubPath] = now
      else prevScoped[''] = now

      resultManifest = {
        version: 1,
        host: target.host,
        owner: target.owner,
        repo: target.repo,
        ref: typeof treeData.ref === 'string' ? treeData.ref : (existing?.ref ?? refSegment),
        refSegment,
        commitSha: treeData.commitSha ?? existing?.commitSha ?? null,
        fetchedAt: truncated && Number.isFinite(existing?.fetchedAt) && existing.fetchedAt > 0 ? existing.fetchedAt : now,
        ttlSeconds: TREE_TTL_SECONDS,
        lastAccessedAt: now,
        truncated,
        scopedSubPaths: prevScoped,
        entries: nextEntries,
      }

      await writeFileAtomic(manifestPath, `${JSON.stringify(resultManifest, null, 2)}\n`, { readOnly: true })
      await pruneTreeLru(repoDir, refSegment)
    })

    return {
      path: treeDir,
      manifestPath,
      cacheRoot: repoDir,
      indexPath: join(repoDir, 'index.json'),
      fetchedAt: now,
      ttlSeconds: TREE_TTL_SECONDS,
      manifest: resultManifest,
    }
  }

  async function writeTreeFile(target, refSegment, subPath, content, meta = {}) {
    const repoDir = resolveRepoCacheDir(target)
    const treeDir = resolveTreeDir(target, refSegment)
    const manifestPath = resolveTreeManifestPath(target, refSegment)
    const parts = splitCleanSubPath(subPath)
    const filePath = parts ? resolveTreeFilePath(target, refSegment, parts.join('/')) : null
    if (!repoDir || !treeDir || !manifestPath || !filePath || !parts) return null

    const cleanPath = parts.join('/')
    const text = typeof content === 'string' ? content : String(content ?? '')
    const bytes = Buffer.byteLength(text, 'utf8')
    const now = Number.isFinite(meta.fetchedAt) && meta.fetchedAt > 0 ? Math.floor(meta.fetchedAt) : Date.now()

    await enqueueRepo(repoDir, async () => {
      try {
        const existingStat = await stat(filePath)
        if (existingStat.isDirectory() && isWithinDir(treeDir, filePath) && filePath !== treeDir) {
          await rm(filePath, { recursive: true, force: true }).catch(() => {})
        }
      } catch {}

      await writeFileAtomic(filePath, text, { readOnly: true })

      let manifest = null
      try {
        manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
      } catch {}

      if (!manifest || typeof manifest !== 'object' || typeof manifest.entries !== 'object') {
        manifest = {
          version: 1,
          host: target.host,
          owner: target.owner,
          repo: target.repo,
          ref: typeof meta.ref === 'string' ? meta.ref : refSegment,
          refSegment,
          commitSha: null,
          fetchedAt: 0,
          ttlSeconds: TREE_TTL_SECONDS,
          lastAccessedAt: now,
          truncated: false,
          scopedSubPaths: {},
          entries: {},
        }
      }

      for (let i = 1; i < parts.length; i++) {
        const dirKey = parts.slice(0, i).join('/')
        if (!manifest.entries[dirKey]) {
          manifest.entries[dirKey] = { type: 'tree', sha: null }
        }
      }

      const prev = manifest.entries[cleanPath]
      manifest.entries[cleanPath] = {
        type: 'blob',
        sha: typeof meta.sha === 'string' ? meta.sha : (prev?.sha ?? null),
        size: Number.isFinite(meta.size) ? meta.size : bytes,
        hydrated: true,
        hydratedAt: now,
        bytes,
        ...(meta.binary ? { binary: true } : {}),
      }
      manifest.lastAccessedAt = now

      await enforceHydratedBudget(repoDir, manifest, manifestPath, cleanPath)
      await writeFileAtomic(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { readOnly: true })
      await pruneTreeLru(repoDir, refSegment)
    })

    return {
      path: filePath,
      cacheRoot: repoDir,
      indexPath: join(repoDir, 'index.json'),
      fetchedAt: now,
      ttlSeconds: TREE_TTL_SECONDS,
      bytes,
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
      ...(target.branch ? { branch: target.branch } : {}),
      cacheRoot,
    }
    await writeFileAtomic(repoPath, `${JSON.stringify(payload, null, 2)}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
    })
    return repoPath
  }

  async function writeSessionRepos(sessionId, repos) {
    const reposPath = resolveSessionReposPath(sessionId)
    if (!reposPath) return null
    const items = (Array.isArray(repos) ? repos : []).filter(Boolean).map(entry => {
      const cacheRoot = resolveRepoCacheDir(entry)
      return {
        cwd: entry.cwd ?? entry.root ?? '',
        primary: Boolean(entry.primary),
        host: entry.host,
        owner: entry.owner,
        repo: entry.repo,
        fullName: entry.fullName || `${entry.owner}/${entry.repo}`,
        url: entry.url || `https://${entry.host}/${entry.owner}/${entry.repo}`,
        branch: entry.branch ?? null,
        shortSha: entry.shortSha ?? null,
        detached: Boolean(entry.detached),
        ...(cacheRoot ? { cacheRoot } : {}),
      }
    })
    const payload = {
      version: 1,
      sessionId: sessionId.trim(),
      repos: items,
    }
    await writeFileAtomic(reposPath, `${JSON.stringify(payload, null, 2)}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
    })
    return reposPath
  }

  async function writeSessionCurrentPr(sessionId, data) {
    const currentPrPath = resolveSessionCurrentPrPath(sessionId)
    if (!currentPrPath || !data) return null
    const repoTarget = data.repo ?? null
    const pr = data.pr ?? null
    const cacheRoot = repoTarget ? resolveRepoCacheDir(repoTarget) : null
    const paths = pr && repoTarget
      ? {
        detailPath: resolvePrDetailPath(repoTarget, pr.number),
        diffPath: resolvePrDiffPath(repoTarget, pr.number),
        reviewsPath: resolvePrReviewsPath(repoTarget, pr.number),
        checksPath: resolvePrChecksPath(repoTarget, pr.number),
        logsDir: resolvePrLogsDir(repoTarget, pr.number),
      }
      : null
    const payload = {
      version: 1,
      sessionId: sessionId.trim(),
      branch: data.branch ?? null,
      repo: repoTarget
        ? {
          host: repoTarget.host,
          owner: repoTarget.owner,
          repo: repoTarget.repo,
          fullName: repoTarget.fullName || `${repoTarget.owner}/${repoTarget.repo}`,
          url: repoTarget.url || `https://${repoTarget.host}/${repoTarget.owner}/${repoTarget.repo}`,
          ...(cacheRoot ? { cacheRoot } : {}),
        }
        : null,
      pr: pr ? { ...pr, ...(paths ? { paths } : {}) } : null,
      checkedAt: Number.isFinite(data.checkedAt) ? Math.floor(data.checkedAt) : Date.now(),
    }
    await writeFileAtomic(currentPrPath, `${JSON.stringify(payload, null, 2)}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
    })
    return currentPrPath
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
    writeSchema,
    ensureRepoIndex,
    writeOwnerRepos,
    readCachedOwnerRepos,
    writeOverview,
    readCachedOverview,
    writePrsOpen,
    readCachedPrsOpen,
    writePrDetail,
    readCachedPrDetail,
    writePrDiff,
    readCachedPrDiff,
    writePrReviews,
    readCachedPrReviews,
    writePrChecks,
    readCachedPrChecks,
    writePrLog,
    readCachedPrLog,
    writeIssuesOpen,
    readCachedIssuesOpen,
    writeIssueDetail,
    readCachedIssueDetail,
    writeReleasesIndex,
    readCachedReleasesIndex,
    writeReleaseDetail,
    readCachedReleaseDetail,
    writeTreeListing,
    readTreeManifest,
    isTreeFileHydrated,
    writeTreeFile,
    writeSessionRepo,
    writeSessionRepos,
    writeSessionCurrentPr,
    writeSessionLinks,
    writeSessionMentions,
  }
}
