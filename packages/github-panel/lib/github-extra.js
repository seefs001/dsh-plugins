import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildGhEnv, execResolvedCli, normalizeHosts, resolveCliExecutable, validateRepoTarget } from './github.js'

const loadHostTextDetection = async () => {
  try { return await import('@deepseek-ai/dsh-util-text-detection') } catch {}
  const anchor = process.env.DSH_INSTALL_DIR ? join(process.env.DSH_INSTALL_DIR, 'package.json') : process.argv[1]
  if (!anchor) return null
  try {
    const req = createRequire(anchor)
    try { return await import(pathToFileURL(req.resolve('@deepseek-ai/dsh-util-text-detection')).href) } catch {}
    const hostReq = createRequire(req.resolve('@deepseek-ai/dsh-workspace-changes/package.json'))
    return await import(pathToFileURL(hostReq.resolve('@deepseek-ai/dsh-util-text-detection')).href)
  } catch { return null }
}
const hostTextDetection = await loadHostTextDetection()
const BINARY_PROBE_BYTES = hostTextDetection?.BINARY_PROBE_BYTES ?? 8000

const GH_TIMEOUT_MS = 15_000
const GH_STREAM_TIMEOUT_MS = 20_000
const MAX_JSON_BUFFER = 4 * 1024 * 1024
const MAX_DIFF_BYTES = 512 * 1024
const MAX_JOB_LOG_BYTES = 256 * 1024
const MAX_FILE_BYTES = 512 * 1024
const MAX_REVIEW_COMMENT_BYTES = 8 * 1024
const MAX_RELEASE_BODY_BYTES = 64 * 1024
const MAX_RECURSIVE_TREE_ENTRIES = 4000
const MAX_CODE_SEARCH_PATHS = 20
const MAX_WATCH_FAILING_CHECKS = 20
const MAX_WATCH_COMMENT_EXCERPT = 600
const RUN_ID_URL_RE = /\/actions\/runs\/(\d+)/

const VALID_OWNER_SEGMENT = /^[A-Za-z0-9._-]+$/
const VALID_GH_LOGIN_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}[A-Za-z0-9])?(?:\[bot\])?$/

const PR_WATCH_SNAPSHOT_QUERY = `
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    nameWithOwner
    pullRequest(number: $number) {
      number
      url
      title
      state
      isDraft
      headRefName
      baseRefName
      headRefOid
      mergeable
      mergeStateStatus
      reviewDecision
      updatedAt
      author {
        login
        __typename
      }
      commits(last: 5) {
        nodes {
          commit {
            oid
            committedDate
            author {
              user { login }
              email
            }
            committer {
              user { login }
            }
            statusCheckRollup {
              state
              contexts(last: 50) {
                nodes {
                  __typename
                  ... on CheckRun {
                    databaseId
                    name
                    conclusion
                    status
                    detailsUrl
                    checkSuite {
                      app { slug }
                      workflowRun { databaseId }
                    }
                  }
                  ... on StatusContext {
                    id
                    context
                    state
                    targetUrl
                  }
                }
              }
            }
          }
        }
      }
      comments(last: 20) {
        nodes {
          id
          author {
            login
            __typename
          }
          body
          createdAt
          url
        }
      }
      reviews(last: 20) {
        nodes {
          id
          author {
            login
            __typename
          }
          state
          body
          submittedAt
          createdAt
          url
          comments(last: 10) {
            nodes {
              id
              author {
                login
                __typename
              }
              body
              createdAt
              url
            }
          }
        }
      }
    }
  }
}
`

function hasControlChar(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

const PR_REVIEWS_QUERY = `
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    nameWithOwner
    pullRequest(number: $number) {
      number
      title
      url
      reviewThreads(first: 50) {
        totalCount
        nodes {
          isResolved
          isOutdated
          path
          line
          originalLine
          diffSide
          comments(first: 20) {
            nodes {
              author { login }
              body
              createdAt
              updatedAt
              url
            }
          }
        }
      }
      reviews(last: 30) {
        totalCount
        nodes {
          author { login }
          state
          body
          submittedAt
          url
        }
      }
    }
  }
}
`

function resolveAllowedHosts(options, fallbackHost) {
  if (options?.allowedHosts instanceof Set) return options.allowedHosts
  if (Array.isArray(options?.allowedHosts)) return normalizeHosts(options.allowedHosts)
  return normalizeHosts(fallbackHost ? [fallbackHost] : undefined)
}

function resolveTarget(target, options) {
  const hosts = resolveAllowedHosts(options, target?.host)
  const validated = validateRepoTarget(target?.host, target?.owner, target?.repo, hosts)
  if (!validated) throw new Error('Repository is not an allowed GitHub target.')
  return validated
}

function resolveHostAndOwner(host, owner, options) {
  const cleanHost = typeof host === 'string' ? host.trim().toLowerCase() : ''
  const cleanOwner = typeof owner === 'string' ? owner.trim() : ''
  const hosts = resolveAllowedHosts(options, cleanHost)
  if (!cleanHost || !hosts.has(cleanHost)) {
    throw new Error(`GitHub host "${cleanHost || host}" is not in the allowed hosts list.`)
  }
  if (!cleanOwner || cleanOwner === '.' || cleanOwner === '..' || !VALID_OWNER_SEGMENT.test(cleanOwner)) {
    throw new Error('Invalid GitHub owner name.')
  }
  return { host: cleanHost, owner: cleanOwner }
}

function normalizePosixSubPath(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim().replaceAll('\\', '/').replace(/^\/+/, '').replace(/\/+$/, '')
  if (!trimmed) return ''
  const parts = trimmed.split('/').filter(Boolean)
  for (const part of parts) {
    if (part === '.' || part === '..' || hasControlChar(part)) {
      throw new Error(`Invalid repository path: ${raw}`)
    }
  }
  return parts.join('/')
}

function encodeRepoPath(subPath) {
  if (!subPath) return ''
  return subPath.split('/').filter(Boolean).map(encodeURIComponent).join('/')
}

function truncateUtf8Head(raw, maxBytes, suffix = '\n\n[... truncated ...]') {
  const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(typeof raw === 'string' ? raw : '', 'utf8')
  if (buf.length <= maxBytes) return { text: buf.toString('utf8'), truncated: false }
  const suffixBytes = Buffer.byteLength(suffix, 'utf8')
  const budget = Math.max(0, maxBytes - suffixBytes)
  let slice = buf.subarray(0, budget)
  let end = slice.length
  while (end > 0 && (slice[end - 1] & 0xc0) === 0x80) end--
  if (end > 0) {
    const lead = slice[end - 1]
    const seqLen = (lead & 0x80) === 0 ? 1 : ((lead & 0xe0) === 0xc0 ? 2 : ((lead & 0xf0) === 0xe0 ? 3 : 4))
    if (slice.length - (end - 1) < seqLen) slice = slice.subarray(0, end - 1)
  }
  return { text: `${slice.toString('utf8')}${suffix}`, truncated: true }
}

function truncateUtf8Tail(buf, maxBytes, prefix = '[... earlier output omitted ...]\n\n') {
  const prefixBytes = Buffer.byteLength(prefix, 'utf8')
  const budget = Math.max(0, maxBytes - prefixBytes)
  let slice = buf.length > budget ? buf.subarray(buf.length - budget) : buf
  let start = 0
  while (start < slice.length && (slice[start] & 0xc0) === 0x80) start++
  if (start > 0) slice = slice.subarray(start)
  return `${prefix}${slice.toString('utf8')}`
}

function isBinaryBuffer(buf) {
  if (typeof hostTextDetection?.isBinary === 'function') return hostTextDetection.isBinary(buf)
  return buf.subarray(0, BINARY_PROBE_BYTES).includes(0)
}

async function runGh(args, signal, timeoutMs = GH_TIMEOUT_MS, maxBuffer = MAX_JSON_BUFFER) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs)
  const { stdout } = await execResolvedCli('gh', args, {
    env: buildGhEnv(),
    maxBuffer,
    signal: combined,
    encoding: 'utf8',
  })
  return stdout
}

async function runGhJson(args, signal, timeoutMs = GH_TIMEOUT_MS) {
  const stdout = await runGh(args, signal, timeoutMs)
  return JSON.parse(stdout)
}

async function runGhGraphqlTolerant(args, signal, timeoutMs = GH_TIMEOUT_MS) {
  try {
    return await runGhJson(args, signal, timeoutMs)
  } catch (error) {
    // external: gh api graphql exits non-zero when any field has a GraphQL error even when partial data is on stdout
    const stdout = typeof error?.stdout === 'string' ? error.stdout.trim() : ''
    if (stdout.startsWith('{')) {
      try {
        const parsed = JSON.parse(stdout)
        if (parsed && typeof parsed === 'object' && 'data' in parsed) return parsed
      } catch {}
    }
    throw error
  }
}

async function runGhHeadBytes(args, signal, maxBytes, timeoutMs = GH_STREAM_TIMEOUT_MS) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs)
  const env = buildGhEnv()
  const command = await resolveCliExecutable('gh', { env, signal: combined })
  return await new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    let truncated = false
    let stderr = ''
    let settled = false
    const finish = (error, value) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(value)
    }
    const child = spawn(command, args, {
      env,
      signal: combined,
      killSignal: 'SIGKILL',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    child.stdout.on('data', chunk => {
      if (truncated) return
      const remaining = maxBytes + 1 - total
      if (chunk.length >= remaining) {
        chunks.push(chunk.subarray(0, Math.max(0, maxBytes - total)))
        total = maxBytes
        truncated = true
        child.kill('SIGKILL')
      } else {
        chunks.push(chunk)
        total += chunk.length
      }
    })
    child.stderr.on('data', chunk => {
      if (stderr.length < 4096) stderr += chunk.toString('utf8')
    })
    child.once('error', error => finish(error))
    child.once('close', code => {
      if (truncated || code === 0) {
        finish(null, { buffer: Buffer.concat(chunks), truncated })
      } else {
        finish(Object.assign(new Error(`gh exited with code ${code}`), { code, stderr }))
      }
    })
  })
}

async function runGhTailBytes(args, signal, maxBytes, timeoutMs = GH_STREAM_TIMEOUT_MS) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs)
  const env = buildGhEnv()
  const command = await resolveCliExecutable('gh', { env, signal: combined })
  return await new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let dropped = false
    let stderr = ''
    let settled = false
    const finish = (error, value) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(value)
    }
    const child = spawn(command, args, {
      env,
      signal: combined,
      killSignal: 'SIGKILL',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    child.stdout.on('data', chunk => {
      chunks.push(chunk)
      size += chunk.length
      while (chunks.length > 1 && size - chunks[0].length >= maxBytes) {
        size -= chunks.shift().length
        dropped = true
      }
    })
    child.stderr.on('data', chunk => {
      if (stderr.length < 4096) stderr += chunk.toString('utf8')
    })
    child.once('error', error => finish(error))
    child.once('close', code => {
      if (code === 0) {
        const buffer = Buffer.concat(chunks)
        finish(null, { buffer, truncated: dropped || buffer.length > maxBytes })
      } else {
        finish(Object.assign(new Error(`gh exited with code ${code}`), { code, stderr }))
      }
    })
  })
}

function mapContentsDirEntries(list) {
  if (!Array.isArray(list)) return []
  const out = []
  for (const item of list) {
    if (!item || typeof item.path !== 'string' || !item.path) continue
    let cleanPath
    try {
      cleanPath = normalizePosixSubPath(item.path)
    } catch {
      continue
    }
    if (!cleanPath) continue
    const type = item.type === 'dir' ? 'tree' : 'blob'
    out.push({
      path: cleanPath,
      type,
      sha: typeof item.sha === 'string' ? item.sha : null,
      size: Number.isFinite(item.size) ? item.size : 0,
    })
  }
  return out
}

export async function fetchGitHubOwnerRepos(host, owner, signal, options = {}) {
  const validated = resolveHostAndOwner(host, owner, options)
  const list = await runGhJson([
    'api', '--hostname', validated.host,
    `users/${encodeURIComponent(validated.owner)}/repos?sort=pushed&per_page=50`,
  ], signal)
  const repos = (Array.isArray(list) ? list : []).map(repo => ({
    name: typeof repo?.name === 'string' ? repo.name : '',
    fullName: typeof repo?.full_name === 'string' ? repo.full_name : `${validated.owner}/${repo?.name ?? ''}`,
    description: typeof repo?.description === 'string' ? repo.description : '',
    url: typeof repo?.html_url === 'string' ? repo.html_url : '',
    private: Boolean(repo?.private),
    archived: Boolean(repo?.archived),
    defaultBranch: typeof repo?.default_branch === 'string' ? repo.default_branch : null,
    language: typeof repo?.language === 'string' ? repo.language : null,
    stars: Number.isFinite(repo?.stargazers_count) ? repo.stargazers_count : 0,
    forks: Number.isFinite(repo?.forks_count) ? repo.forks_count : 0,
    openIssues: Number.isFinite(repo?.open_issues_count) ? repo.open_issues_count : 0,
    pushedAt: repo?.pushed_at ?? null,
    updatedAt: repo?.updated_at ?? null,
  })).filter(repo => repo.name)
  return {
    host: validated.host,
    owner: validated.owner,
    repos,
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubPrList(target, signal, options = {}) {
  const validated = resolveTarget(target, options)
  const list = await runGhJson([
    'api', '--hostname', validated.host,
    `repos/${validated.owner}/${validated.repo}/pulls?state=open&sort=updated&direction=desc&per_page=50`,
  ], signal)
  const pullRequests = (Array.isArray(list) ? list : []).map(pr => ({
    number: pr.number,
    title: typeof pr.title === 'string' ? pr.title : '',
    state: typeof pr.state === 'string' ? pr.state.toUpperCase() : 'OPEN',
    isDraft: Boolean(pr.draft),
    author: pr.user?.login ?? 'ghost',
    headRefName: pr.head?.ref ?? '',
    baseRefName: pr.base?.ref ?? '',
    labels: (pr.labels ?? []).map(label => label?.name).filter(Boolean),
    url: typeof pr.html_url === 'string' ? pr.html_url : `${validated.url}/pull/${pr.number}`,
    createdAt: pr.created_at ?? null,
    updatedAt: pr.updated_at ?? null,
  })).filter(pr => Number.isSafeInteger(pr.number) && pr.number > 0)
  return {
    host: validated.host,
    owner: validated.owner,
    repo: validated.repo,
    fullName: validated.fullName,
    pullRequests,
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubIssueList(target, signal, options = {}) {
  const validated = resolveTarget(target, options)
  const list = await runGhJson([
    'api', '--hostname', validated.host,
    `repos/${validated.owner}/${validated.repo}/issues?state=open&sort=updated&direction=desc&per_page=50`,
  ], signal)
  const issues = (Array.isArray(list) ? list : [])
    .filter(item => item && !item.pull_request && Number.isSafeInteger(item.number) && item.number > 0)
    .map(item => ({
      number: item.number,
      title: typeof item.title === 'string' ? item.title : '',
      state: typeof item.state === 'string' ? item.state.toUpperCase() : 'OPEN',
      author: item.user?.login ?? 'ghost',
      labels: (item.labels ?? []).map(label => label?.name).filter(Boolean),
      assignees: (item.assignees ?? []).map(user => user?.login).filter(Boolean),
      commentsCount: Number.isFinite(item.comments) ? item.comments : 0,
      url: typeof item.html_url === 'string' ? item.html_url : `${validated.url}/issues/${item.number}`,
      createdAt: item.created_at ?? null,
      updatedAt: item.updated_at ?? null,
    }))
  return {
    host: validated.host,
    owner: validated.owner,
    repo: validated.repo,
    fullName: validated.fullName,
    issues,
    fetchedAt: Date.now(),
  }
}

function isDiffTooLargeError(error) {
  const text = `${error?.stderr ?? ''}\n${error?.message ?? ''}`
  return /HTTP 406|exceeded the maximum number of files|diff.*too large/i.test(text)
}

function formatPrFilesDiffFallback(files, prNumber) {
  const parts = []
  let bytes = 0
  const footer = `\n# [... PR #${prNumber} exceeded GitHub diff API limit (HTTP 406); showing per-file patches from pulls/${prNumber}/files ...]\n`
  const budget = Math.max(0, MAX_DIFF_BYTES - Buffer.byteLength(footer, 'utf8'))
  for (const file of Array.isArray(files) ? files : []) {
    if (typeof file?.filename !== 'string' || !file.filename) continue
    const prev = typeof file.previous_filename === 'string' && file.previous_filename ? file.previous_filename : file.filename
    const status = typeof file.status === 'string' ? file.status : 'modified'
    const header = [
      `diff --git a/${prev} b/${file.filename}`,
      status === 'added' ? '--- /dev/null' : `--- a/${prev}`,
      status === 'removed' ? '+++ /dev/null' : `+++ b/${file.filename}`,
    ].join('\n')
    const patch = typeof file.patch === 'string' && file.patch
      ? file.patch
      : `# [${status}: +${file.additions ?? 0}/-${file.deletions ?? 0}, patch omitted by GitHub]`
    const block = `${header}\n${patch}\n`
    const blockBytes = Buffer.byteLength(block, 'utf8')
    if (bytes + blockBytes > budget) {
      if (parts.length === 0) {
        parts.push(truncateUtf8Head(Buffer.from(block, 'utf8'), budget, '').text)
      }
      break
    }
    parts.push(block)
    bytes += blockBytes
  }
  return `${parts.join('')}${footer}`
}

export async function fetchGitHubPrDiff(target, prNumber, signal, options = {}) {
  if (!Number.isSafeInteger(prNumber) || prNumber <= 0) {
    throw new Error('Invalid pull request number.')
  }
  const validated = resolveTarget(target, options)
  const suffix = '\n\n# [... diff truncated at 512 KiB ...]\n'
  let diff = ''
  let truncated = false
  try {
    const { buffer, truncated: streamTruncated } = await runGhHeadBytes([
      'api', '--hostname', validated.host,
      '-H', 'Accept: application/vnd.github.v3.diff',
      `repos/${validated.owner}/${validated.repo}/pulls/${prNumber}`,
    ], signal, MAX_DIFF_BYTES)
    const head = truncateUtf8Head(buffer, MAX_DIFF_BYTES, suffix)
    diff = streamTruncated && !head.truncated ? `${head.text}${suffix}` : head.text
    truncated = streamTruncated || head.truncated
  } catch (error) {
    if (!isDiffTooLargeError(error) || signal?.aborted) throw error
    const files = await runGhJson([
      'api', '--hostname', validated.host,
      `repos/${validated.owner}/${validated.repo}/pulls/${prNumber}/files?per_page=100`,
    ], signal)
    diff = formatPrFilesDiffFallback(files, prNumber)
    truncated = true
  }
  return {
    host: validated.host,
    owner: validated.owner,
    repo: validated.repo,
    fullName: validated.fullName,
    number: prNumber,
    diff,
    truncated,
    bytes: Buffer.byteLength(diff, 'utf8'),
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubPrReviews(target, prNumber, signal, options = {}) {
  if (!Number.isSafeInteger(prNumber) || prNumber <= 0) {
    throw new Error('Invalid pull request number.')
  }
  const validated = resolveTarget(target, options)
  const payload = await runGhGraphqlTolerant([
    'api', 'graphql',
    '--hostname', validated.host,
    '-f', `owner=${validated.owner}`,
    '-f', `name=${validated.repo}`,
    '-F', `number=${prNumber}`,
    '-f', `query=${PR_REVIEWS_QUERY}`,
  ], signal)
  const repoNode = payload?.data?.repository
  if (!repoNode) {
    throw new Error(payload?.errors?.[0]?.message || 'Repository not found.')
  }
  const prNode = repoNode.pullRequest
  if (!prNode) {
    throw new Error(payload?.errors?.[0]?.message || `Pull request #${prNumber} not found in ${validated.fullName}.`)
  }
  const canonicalFull = repoNode.nameWithOwner || validated.fullName
  const [canonicalOwner, canonicalRepo] = canonicalFull.includes('/')
    ? canonicalFull.split('/')
    : [validated.owner, validated.repo]

  const threads = (prNode.reviewThreads?.nodes ?? []).filter(Boolean).map(thread => ({
    isResolved: Boolean(thread.isResolved),
    isOutdated: Boolean(thread.isOutdated),
    path: typeof thread.path === 'string' ? thread.path : '',
    line: Number.isSafeInteger(thread.line) ? thread.line : null,
    originalLine: Number.isSafeInteger(thread.originalLine) ? thread.originalLine : null,
    diffSide: typeof thread.diffSide === 'string' ? thread.diffSide : null,
    comments: (thread.comments?.nodes ?? []).filter(Boolean).map(comment => {
      const body = truncateUtf8Head(comment.body ?? '', MAX_REVIEW_COMMENT_BYTES)
      return {
        author: comment.author?.login ?? 'ghost',
        body: body.text,
        truncated: body.truncated,
        createdAt: comment.createdAt ?? null,
        updatedAt: comment.updatedAt ?? null,
        url: comment.url ?? null,
      }
    }),
  }))

  const reviews = (prNode.reviews?.nodes ?? []).filter(Boolean).map(review => {
    const body = truncateUtf8Head(review.body ?? '', MAX_REVIEW_COMMENT_BYTES)
    return {
      author: review.author?.login ?? 'ghost',
      state: review.state ?? 'COMMENTED',
      body: body.text,
      truncated: body.truncated,
      submittedAt: review.submittedAt ?? null,
      url: review.url ?? null,
    }
  })

  return {
    host: validated.host,
    owner: canonicalOwner,
    repo: canonicalRepo,
    fullName: canonicalFull,
    number: prNode.number ?? prNumber,
    title: prNode.title ?? '',
    url: prNode.url ?? `${validated.url}/pull/${prNumber}`,
    threadsTotal: prNode.reviewThreads?.totalCount ?? threads.length,
    threads,
    reviewsTotal: prNode.reviews?.totalCount ?? reviews.length,
    reviews,
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubJobLog(target, jobId, signal, options = {}) {
  if (!Number.isSafeInteger(jobId) || jobId <= 0) {
    throw new Error('Invalid GitHub Actions job ID.')
  }
  const validated = resolveTarget(target, options)
  const { buffer, truncated } = await runGhTailBytes([
    'api', '--hostname', validated.host,
    `repos/${validated.owner}/${validated.repo}/actions/jobs/${jobId}/logs`,
  ], signal, MAX_JOB_LOG_BYTES)
  const prefix = '[... earlier log output omitted; showing last 256 KiB ...]\n\n'
  const log = truncated
    ? truncateUtf8Tail(buffer, MAX_JOB_LOG_BYTES, prefix)
    : buffer.toString('utf8')
  return {
    host: validated.host,
    owner: validated.owner,
    repo: validated.repo,
    fullName: validated.fullName,
    jobId,
    log,
    truncated,
    bytes: Buffer.byteLength(log, 'utf8'),
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubReleases(target, signal, options = {}) {
  const validated = resolveTarget(target, options)
  const list = await runGhJson([
    'api', '--hostname', validated.host,
    `repos/${validated.owner}/${validated.repo}/releases?per_page=30`,
  ], signal)
  const releases = (Array.isArray(list) ? list : []).map(rel => ({
    id: Number.isSafeInteger(rel?.id) ? rel.id : null,
    tagName: typeof rel?.tag_name === 'string' ? rel.tag_name : '',
    name: typeof rel?.name === 'string' ? rel.name : '',
    draft: Boolean(rel?.draft),
    prerelease: Boolean(rel?.prerelease),
    author: rel?.author?.login ?? 'ghost',
    targetCommitish: rel?.target_commitish ?? null,
    createdAt: rel?.created_at ?? null,
    publishedAt: rel?.published_at ?? null,
    url: typeof rel?.html_url === 'string' ? rel.html_url : '',
  })).filter(rel => rel.tagName)
  return {
    host: validated.host,
    owner: validated.owner,
    repo: validated.repo,
    fullName: validated.fullName,
    releases,
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubReleaseByTag(target, tag, signal, options = {}) {
  if (typeof tag !== 'string' || !tag.trim() || hasControlChar(tag)) {
    throw new Error('Invalid release tag.')
  }
  const cleanTag = tag.trim()
  const validated = resolveTarget(target, options)
  const rel = await runGhJson([
    'api', '--hostname', validated.host,
    `repos/${validated.owner}/${validated.repo}/releases/tags/${encodeURIComponent(cleanTag)}`,
  ], signal)
  const body = truncateUtf8Head(rel?.body ?? '', MAX_RELEASE_BODY_BYTES)
  const assets = (Array.isArray(rel?.assets) ? rel.assets : []).slice(0, 30).map(asset => ({
    name: typeof asset?.name === 'string' ? asset.name : '',
    size: Number.isFinite(asset?.size) ? asset.size : 0,
    downloadCount: Number.isFinite(asset?.download_count) ? asset.download_count : 0,
    url: typeof asset?.browser_download_url === 'string' ? asset.browser_download_url : '',
  })).filter(asset => asset.name)
  return {
    host: validated.host,
    owner: validated.owner,
    repo: validated.repo,
    fullName: validated.fullName,
    tagName: typeof rel?.tag_name === 'string' ? rel.tag_name : cleanTag,
    name: typeof rel?.name === 'string' ? rel.name : '',
    draft: Boolean(rel?.draft),
    prerelease: Boolean(rel?.prerelease),
    author: rel?.author?.login ?? 'ghost',
    targetCommitish: rel?.target_commitish ?? null,
    createdAt: rel?.created_at ?? null,
    publishedAt: rel?.published_at ?? null,
    url: typeof rel?.html_url === 'string' ? rel.html_url : `${validated.url}/releases/tag/${encodeURIComponent(cleanTag)}`,
    body: body.text,
    bodyTruncated: body.truncated,
    assets,
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubCurrentBranchPr(target, branch, signal, options = {}) {
  if (typeof branch !== 'string' || !branch.trim() || hasControlChar(branch)) return null
  const validated = resolveTarget(target, options)
  const headQuery = encodeURIComponent(`${validated.owner}:${branch.trim()}`)
  const list = await runGhJson([
    'api', '--hostname', validated.host,
    `repos/${validated.owner}/${validated.repo}/pulls?state=open&head=${headQuery}&per_page=5`,
  ], signal)
  const pr = Array.isArray(list) ? list.find(item => item && Number.isSafeInteger(item.number) && item.number > 0) : null
  if (!pr) return null
  return {
    number: pr.number,
    title: typeof pr.title === 'string' ? pr.title : '',
    state: typeof pr.state === 'string' ? pr.state.toUpperCase() : 'OPEN',
    isDraft: Boolean(pr.draft),
    author: pr.user?.login ?? 'ghost',
    headRefName: pr.head?.ref ?? branch.trim(),
    baseRefName: pr.base?.ref ?? '',
    url: typeof pr.html_url === 'string' ? pr.html_url : `${validated.url}/pull/${pr.number}`,
    updatedAt: pr.updated_at ?? null,
  }
}

export async function fetchGitHubRepoTree(target, ref, subPath = '', signal, options = {}) {
  if (typeof ref !== 'string' || !ref.trim() || hasControlChar(ref)) {
    throw new Error('Invalid git ref.')
  }
  const cleanRef = ref.trim()
  const cleanSubPath = normalizePosixSubPath(subPath)
  const validated = resolveTarget(target, options)

  const fetchScopedContents = async (commitSha = null) => {
    const encodedSub = encodeRepoPath(cleanSubPath)
    const endpoint = encodedSub
      ? `repos/${validated.owner}/${validated.repo}/contents/${encodedSub}?ref=${encodeURIComponent(cleanRef)}`
      : `repos/${validated.owner}/${validated.repo}/contents?ref=${encodeURIComponent(cleanRef)}`
    const payload = await runGhJson(['api', '--hostname', validated.host, endpoint], signal)
    if (!Array.isArray(payload)) {
      if (payload && typeof payload === 'object' && typeof payload.path === 'string') {
        return {
          ref: cleanRef,
          commitSha,
          truncated: true,
          scopedSubPath: cleanSubPath,
          entries: mapContentsDirEntries([payload]),
          fetchedAt: Date.now(),
        }
      }
      return {
        ref: cleanRef,
        commitSha,
        truncated: true,
        scopedSubPath: cleanSubPath,
        entries: [],
        fetchedAt: Date.now(),
      }
    }
    return {
      ref: cleanRef,
      commitSha,
      truncated: true,
      scopedSubPath: cleanSubPath,
      entries: mapContentsDirEntries(payload),
      fetchedAt: Date.now(),
    }
  }

  if (options?.scopedOnly) {
    return await fetchScopedContents(null)
  }

  const payload = await runGhJson([
    'api', '--hostname', validated.host,
    `repos/${validated.owner}/${validated.repo}/git/trees/${encodeURIComponent(cleanRef)}?recursive=1`,
  ], signal)
  const rawTree = Array.isArray(payload?.tree) ? payload.tree : []
  const commitSha = typeof payload?.sha === 'string' ? payload.sha : null

  if (payload?.truncated === true || rawTree.length > MAX_RECURSIVE_TREE_ENTRIES) {
    return await fetchScopedContents(commitSha)
  }

  const entries = []
  for (const item of rawTree) {
    if (!item || (item.type !== 'blob' && item.type !== 'tree')) continue
    let cleanPath
    try {
      cleanPath = normalizePosixSubPath(item.path)
    } catch {
      continue
    }
    if (!cleanPath) continue
    entries.push({
      path: cleanPath,
      type: item.type,
      sha: typeof item.sha === 'string' ? item.sha : null,
      size: Number.isFinite(item.size) ? item.size : 0,
    })
  }

  return {
    ref: cleanRef,
    commitSha,
    truncated: false,
    scopedSubPath: '',
    entries,
    fetchedAt: Date.now(),
  }
}

export async function fetchGitHubFileContent(target, ref, filePath, signal, options = {}) {
  if (typeof ref !== 'string' || !ref.trim() || hasControlChar(ref)) {
    throw new Error('Invalid git ref.')
  }
  const cleanRef = ref.trim()
  const cleanFilePath = normalizePosixSubPath(filePath)
  if (!cleanFilePath) throw new Error('Repository file path is required.')
  const validated = resolveTarget(target, options)
  const encodedPath = encodeRepoPath(cleanFilePath)
  const endpoint = `repos/${validated.owner}/${validated.repo}/contents/${encodedPath}?ref=${encodeURIComponent(cleanRef)}`

  const fetchRawFallback = async (metaSha = null, metaSize = null) => {
    const { buffer, truncated: streamTruncated } = await runGhHeadBytes([
      'api', '--hostname', validated.host,
      '-H', 'Accept: application/vnd.github.raw+json',
      endpoint,
    ], signal, MAX_FILE_BYTES)
    const size = Number.isFinite(metaSize) ? metaSize : buffer.length
    if (isBinaryBuffer(buffer)) {
      return {
        kind: 'file',
        binary: true,
        sha: metaSha,
        size,
        text: `[Binary file omitted: ${cleanFilePath} (${size} bytes)]\n`,
        truncated: false,
        fetchedAt: Date.now(),
      }
    }
    const suffix = '\n\n[... file truncated at 512 KiB ...]\n'
    const head = truncateUtf8Head(buffer, MAX_FILE_BYTES, suffix)
    const text = streamTruncated && !head.truncated ? `${head.text}${suffix}` : head.text
    return {
      kind: 'file',
      binary: false,
      sha: metaSha,
      size,
      text,
      truncated: streamTruncated || head.truncated,
      fetchedAt: Date.now(),
    }
  }

  let payload
  try {
    payload = await runGhJson([
      'api', '--hostname', validated.host,
      '-H', 'Accept: application/vnd.github+json',
      endpoint,
    ], signal)
  } catch (error) {
    const diag = `${error?.stderr ?? ''}\n${error?.stdout ?? ''}\n${error?.message ?? ''}`
    if (/too_large|blobs up to 1 MB/i.test(diag)) {
      return await fetchRawFallback(null, null)
    }
    throw error
  }

  if (Array.isArray(payload)) {
    return {
      kind: 'dir',
      ref: cleanRef,
      path: cleanFilePath,
      entries: mapContentsDirEntries(payload),
      fetchedAt: Date.now(),
    }
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error(`Unexpected response for ${cleanFilePath}.`)
  }

  const sha = typeof payload.sha === 'string' ? payload.sha : null
  const size = Number.isFinite(payload.size) ? payload.size : 0

  if (payload.type === 'symlink') {
    return {
      kind: 'file',
      binary: false,
      sha,
      size,
      text: `[Symlink -> ${payload.target ?? ''}]\n`,
      truncated: false,
      fetchedAt: Date.now(),
    }
  }

  if (payload.type === 'submodule') {
    return {
      kind: 'file',
      binary: false,
      sha,
      size,
      text: `[Submodule: ${payload.submodule_git_url ?? ''} @ ${sha ?? ''}]\n`,
      truncated: false,
      fetchedAt: Date.now(),
    }
  }

  if (payload.encoding !== 'base64' || typeof payload.content !== 'string') {
    return await fetchRawFallback(sha, size)
  }

  const buffer = Buffer.from(payload.content, 'base64')
  const actualSize = size || buffer.length
  if (isBinaryBuffer(buffer)) {
    return {
      kind: 'file',
      binary: true,
      sha,
      size: actualSize,
      text: `[Binary file omitted: ${cleanFilePath} (${actualSize} bytes)]\n`,
      truncated: false,
      fetchedAt: Date.now(),
    }
  }

  const suffix = '\n\n[... file truncated at 512 KiB ...]\n'
  const head = truncateUtf8Head(buffer, MAX_FILE_BYTES, suffix)
  return {
    kind: 'file',
    binary: false,
    sha,
    size: actualSize,
    text: head.text,
    truncated: head.truncated,
    fetchedAt: Date.now(),
  }
}

function extractSearchTokens(pattern) {
  if (typeof pattern !== 'string' || !pattern.trim()) return []
  const cleaned = pattern
    .replace(/\\(?:x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|[dDsSwWbBnrtv0-9])/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\\([^A-Za-z0-9])/g, '$1')
  const rawTokens = cleaned.match(/[A-Za-z0-9_]{2,}/g) ?? []
  const unique = []
  const seen = new Set()
  for (const tok of rawTokens) {
    const lower = tok.toLowerCase()
    if (seen.has(lower)) continue
    seen.add(lower)
    unique.push(tok)
  }
  unique.sort((a, b) => b.length - a.length)
  return unique.slice(0, 4)
}

export async function searchGitHubRepoCode(target, pattern, subPath = '', signal, options = {}) {
  const validated = resolveTarget(target, options)
  const tokens = extractSearchTokens(pattern)
  if (tokens.length === 0) return []
  const cleanSubPath = normalizePosixSubPath(subPath)
  const queryParts = [...tokens, `repo:${validated.owner}/${validated.repo}`]
  if (cleanSubPath) queryParts.push(`path:${cleanSubPath}`)
  const payload = await runGhJson([
    'api', '--hostname', validated.host,
    '-X', 'GET', 'search/code',
    '-f', `q=${queryParts.join(' ')}`,
    '-F', `per_page=${MAX_CODE_SEARCH_PATHS}`,
  ], signal)
  const items = Array.isArray(payload?.items) ? payload.items : []
  const paths = []
  const seen = new Set()
  for (const item of items) {
    if (typeof item?.path !== 'string' || !item.path) continue
    let cleanPath
    try {
      cleanPath = normalizePosixSubPath(item.path)
    } catch {
      continue
    }
    if (!cleanPath || seen.has(cleanPath)) continue
    seen.add(cleanPath)
    paths.push(cleanPath)
    if (paths.length >= MAX_CODE_SEARCH_PATHS) break
  }
  return paths
}

function parseIsoMs(raw) {
  if (typeof raw !== 'string' || !raw) return 0
  const parsed = Date.parse(raw)
  return Number.isFinite(parsed) ? parsed : 0
}

function cleanExcerpt(text, maxLen = MAX_WATCH_COMMENT_EXCERPT) {
  if (typeof text !== 'string') return ''
  const normalized = text.replace(/\r\n?/g, '\n').trim()
  if (normalized.length <= maxLen) return normalized
  return normalized.slice(0, maxLen)
}

function classifyWatchCheckRun(node) {
  const status = String(node?.status ?? '').toUpperCase()
  const conclusion = String(node?.conclusion ?? '').toUpperCase()
  if (status && status !== 'COMPLETED') return 'pending'
  if (!conclusion) return 'pending'
  if (conclusion === 'SUCCESS' || conclusion === 'NEUTRAL' || conclusion === 'SKIPPED') return 'passed'
  return 'failed'
}

function classifyWatchStatusContext(node) {
  const state = String(node?.state ?? '').toUpperCase()
  if (state === 'SUCCESS') return 'passed'
  if (state === 'PENDING' || state === 'EXPECTED' || !state) return 'pending'
  return 'failed'
}

function extractWorkflowRunId(node) {
  const direct = node?.checkSuite?.workflowRun?.databaseId
  if (Number.isSafeInteger(direct) && direct > 0) return direct
  const url = typeof node?.detailsUrl === 'string' ? node.detailsUrl : ''
  const match = RUN_ID_URL_RE.exec(url)
  if (!match) return null
  const parsed = Number.parseInt(match[1], 10)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

function normalizeCheckRollup(rollup) {
  const rawState = typeof rollup?.state === 'string' ? rollup.state.toUpperCase() : 'NONE'
  const validStates = new Set(['PENDING', 'SUCCESS', 'FAILURE', 'ERROR', 'EXPECTED', 'NONE'])
  const rollupState = validStates.has(rawState) ? rawState : 'NONE'
  const nodes = Array.isArray(rollup?.contexts?.nodes) ? rollup.contexts.nodes : []
  let passed = 0
  let failed = 0
  let pending = 0
  const failing = []
  for (const node of nodes) {
    if (!node || typeof node !== 'object') continue
    if (node.__typename === 'CheckRun') {
      const bucket = classifyWatchCheckRun(node)
      if (bucket === 'passed') passed += 1
      else if (bucket === 'pending') pending += 1
      else {
        failed += 1
        if (failing.length < MAX_WATCH_FAILING_CHECKS) {
          failing.push({
            kind: 'check',
            id: Number.isSafeInteger(node.databaseId) ? node.databaseId : null,
            runId: extractWorkflowRunId(node),
            name: String(node.name ?? ''),
            conclusion: typeof node.conclusion === 'string' ? node.conclusion : null,
            detailsUrl: typeof node.detailsUrl === 'string' ? node.detailsUrl : null,
            appSlug: typeof node.checkSuite?.app?.slug === 'string' ? node.checkSuite.app.slug : null,
          })
        }
      }
    } else if (node.__typename === 'StatusContext') {
      const bucket = classifyWatchStatusContext(node)
      if (bucket === 'passed') passed += 1
      else if (bucket === 'pending') pending += 1
      else {
        failed += 1
        if (failing.length < MAX_WATCH_FAILING_CHECKS) {
          failing.push({
            kind: 'status',
            id: null,
            runId: null,
            name: String(node.context ?? ''),
            conclusion: typeof node.state === 'string' ? node.state : null,
            detailsUrl: typeof node.targetUrl === 'string' ? node.targetUrl : null,
            appSlug: null,
          })
        }
      }
    }
  }
  const total = passed + failed + pending
  const terminalRollup = rollupState === 'SUCCESS' || rollupState === 'FAILURE' || rollupState === 'ERROR'
  const pendingRollup = rollupState === 'PENDING' || rollupState === 'EXPECTED'
  const terminal = total > 0
    ? (pending === 0 && !pendingRollup)
    : terminalRollup
  return {
    rollupState,
    terminal,
    total,
    passed,
    failed,
    pending,
    failing,
  }
}

export async function fetchGitHubViewerLogin(host = 'github.com', signal, options = {}) {
  const allowedHosts = options.allowedHosts ?? normalizeHosts()
  const cleanHost = typeof host === 'string' ? host.trim().toLowerCase() : 'github.com'
  if (!cleanHost || !allowedHosts.has(cleanHost)) {
    throw new Error(`Disallowed GitHub host: ${String(host ?? '')}`)
  }
  const stdout = await runGh(['api', 'user', '--hostname', cleanHost, '--jq', '.login'], signal)
  const login = stdout.trim()
  if (!login || hasControlChar(login) || !VALID_GH_LOGIN_RE.test(login)) {
    throw new Error(`Unable to determine GitHub viewer login for ${cleanHost}.`)
  }
  return { host: cleanHost, login }
}

export async function fetchGitHubPrWatchSnapshot(target, prNumber, signal, options = {}) {
  const validated = resolveTarget(target, options)
  if (!Number.isInteger(prNumber) || prNumber <= 0) {
    throw new Error('Pull request number must be a positive integer.')
  }
  const payload = await runGhGraphqlTolerant([
    'api', 'graphql',
    '--hostname', validated.host,
    '-f', `query=${PR_WATCH_SNAPSHOT_QUERY}`,
    '-F', `owner=${validated.owner}`,
    '-F', `name=${validated.repo}`,
    '-F', `number=${prNumber}`,
  ], signal)
  const pr = payload?.data?.repository?.pullRequest
  if (!pr) {
    const gqlErr = Array.isArray(payload?.errors) && payload.errors[0]?.message
      ? payload.errors[0].message
      : `Pull request #${prNumber} not found.`
    throw new Error(gqlErr)
  }
  const commitNodes = Array.isArray(pr.commits?.nodes) ? pr.commits.nodes : []
  const recentCommits = []
  let lastRollup = null
  for (const wrapper of commitNodes) {
    const commit = wrapper?.commit
    if (!commit || typeof commit !== 'object') continue
    if (commit.statusCheckRollup) lastRollup = commit.statusCheckRollup
    recentCommits.push({
      oid: typeof commit.oid === 'string' ? commit.oid : '',
      committedAtMs: parseIsoMs(commit.committedDate),
      authorLogin: typeof commit.author?.user?.login === 'string' ? commit.author.user.login : null,
      committerLogin: typeof commit.committer?.user?.login === 'string' ? commit.committer.user.login : null,
      authorEmail: typeof commit.author?.email === 'string' ? commit.author.email : null,
    })
  }
  const latestCommit = recentCommits[recentCommits.length - 1]
  const headSha = typeof pr.headRefOid === 'string' && pr.headRefOid
    ? pr.headRefOid
    : (latestCommit?.oid || '')

  const seenComments = new Set()
  const comments = []
  const pushComment = item => {
    if (!item?.id || seenComments.has(item.id)) return
    seenComments.add(item.id)
    comments.push(item)
  }

  for (const node of Array.isArray(pr.comments?.nodes) ? pr.comments.nodes : []) {
    if (!node?.id) continue
    pushComment({
      id: String(node.id),
      kind: 'issue_comment',
      authorLogin: typeof node.author?.login === 'string' ? node.author.login : '',
      authorTypename: typeof node.author?.__typename === 'string' ? node.author.__typename : 'User',
      bodyExcerpt: cleanExcerpt(node.body),
      createdAtMs: parseIsoMs(node.createdAt),
      url: typeof node.url === 'string' ? node.url : null,
    })
  }

  for (const rev of Array.isArray(pr.reviews?.nodes) ? pr.reviews.nodes : []) {
    if (!rev?.id) continue
    const reviewState = typeof rev.state === 'string' ? rev.state : undefined
    const bodyExcerpt = cleanExcerpt(rev.body)
    if (bodyExcerpt || (reviewState && reviewState !== 'COMMENTED' && reviewState !== 'PENDING')) {
      pushComment({
        id: String(rev.id),
        kind: 'review',
        authorLogin: typeof rev.author?.login === 'string' ? rev.author.login : '',
        authorTypename: typeof rev.author?.__typename === 'string' ? rev.author.__typename : 'User',
        ...(reviewState ? { state: reviewState } : {}),
        bodyExcerpt,
        createdAtMs: parseIsoMs(rev.submittedAt || rev.createdAt),
        url: typeof rev.url === 'string' ? rev.url : null,
      })
    }
    for (const rc of Array.isArray(rev.comments?.nodes) ? rev.comments.nodes : []) {
      if (!rc?.id) continue
      pushComment({
        id: String(rc.id),
        kind: 'review_comment',
        authorLogin: typeof rc.author?.login === 'string' ? rc.author.login : '',
        authorTypename: typeof rc.author?.__typename === 'string' ? rc.author.__typename : 'User',
        bodyExcerpt: cleanExcerpt(rc.body),
        createdAtMs: parseIsoMs(rc.createdAt),
        url: typeof rc.url === 'string' ? rc.url : null,
      })
    }
  }
  comments.sort((a, b) => a.createdAtMs - b.createdAtMs)

  const prState = pr.state === 'MERGED' || pr.state === 'CLOSED' ? pr.state : 'OPEN'
  const mergeable = pr.mergeable === 'MERGEABLE' || pr.mergeable === 'CONFLICTING' ? pr.mergeable : 'UNKNOWN'
  const reviewDecision = pr.reviewDecision === 'APPROVED' || pr.reviewDecision === 'CHANGES_REQUESTED' || pr.reviewDecision === 'REVIEW_REQUIRED'
    ? pr.reviewDecision
    : null

  return {
    host: validated.host,
    repo: typeof payload?.data?.repository?.nameWithOwner === 'string'
      ? payload.data.repository.nameWithOwner
      : validated.fullName,
    number: Number.isInteger(pr.number) ? pr.number : prNumber,
    url: typeof pr.url === 'string' ? pr.url : `${validated.url}/pull/${prNumber}`,
    title: typeof pr.title === 'string' ? pr.title : '',
    state: prState,
    isDraft: pr.isDraft === true,
    headRefName: typeof pr.headRefName === 'string' ? pr.headRefName : '',
    baseRefName: typeof pr.baseRefName === 'string' ? pr.baseRefName : '',
    headSha,
    mergeable,
    mergeStateStatus: typeof pr.mergeStateStatus === 'string' ? pr.mergeStateStatus : 'UNKNOWN',
    reviewDecision,
    author: {
      login: typeof pr.author?.login === 'string' ? pr.author.login : '',
      typename: typeof pr.author?.__typename === 'string' ? pr.author.__typename : 'User',
    },
    updatedAtMs: parseIsoMs(pr.updatedAt),
    recentCommits,
    checks: normalizeCheckRollup(lastRollup),
    comments,
    fetchedAtMs: Date.now(),
  }
}
