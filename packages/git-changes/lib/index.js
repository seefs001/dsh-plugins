import { execFile } from 'node:child_process'
import { access, stat } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export const name = 'git-changes'
export const COMMIT_PUSH_PATH = '/git-changes/commit-push'
export const STATUS_PATH = '/git-changes/status'

const MAX_BODY_BYTES = 16 * 1024
const MAX_STATUS_FILES = 30
const GIT_MAX_BUFFER = 1024 * 1024
const GIT_READ_TIMEOUT_MS = 10_000
const GIT_WRITE_TIMEOUT_MS = 30_000
const GIT_PUSH_TIMEOUT_MS = 60_000
const LLM_TIMEOUT_MS = 15_000
const MAX_STATUS_CHARS = 2000
const MAX_STAT_CHARS = 1500
const MAX_DIFF_CHARS = 6000
const MAX_SUBJECT_CHARS = 72
const DEFAULT_UTILITY_ROUTES = [
  { provider: 'responses', model: 'grok-4.7-build-fast', reasoningEffort: 'low' },
  { provider: 'deepseek-official', model: 'deepseek-flash' },
  { provider: 'chat', model: 'GLM-5.3-Flash-EXL3' },
]
const IN_PROGRESS_MARKERS = [
  'MERGE_HEAD',
  'REBASE_HEAD',
  'rebase-merge',
  'rebase-apply',
  'CHERRY_PICK_HEAD',
  'REVERT_HEAD',
  'BISECT_LOG',
]
const CONFLICT_CODES = new Set(['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'])
const STRIPPED_GIT_ENV = [
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG', 'GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT',
  'GIT_CEILING_DIRECTORIES', 'GIT_PREFIX', 'GIT_SHALLOW_FILE', 'GIT_GRAFT_FILE',
  'GIT_REPLACE_REF_BASE', 'GIT_ATTR_SOURCE', 'GIT_IMPLICIT_WORK_TREE', 'GIT_NAMESPACE',
  'GIT_SUPER_PREFIX', 'GIT_DISCOVERY_ACROSS_FILESYSTEM',
]
const CONVENTIONAL_RE = /^(feat|fix|refactor|docs|style|chore|perf|test|build|ci)(\([a-z0-9._/-]+\))?:\s+(.+)$/i
const COMMIT_SYSTEM_PROMPT = [
  'Write one concise English Conventional Commit subject line for the provided Git diff.',
  'Format: type(scope): subject or type: subject.',
  'Allowed types: feat, fix, refactor, docs, style, chore, perf, test, build, ci.',
  'Rules: imperative mood, lowercase start after colon, at most 72 characters, no trailing period, no quotes, no markdown, no body, no co-author trailers.',
  'Output only the single subject line.',
].join('\n')

class OpError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

export function buildGitEnv(baseEnv = process.env) {
  const env = { ...baseEnv }
  for (const key of STRIPPED_GIT_ENV) delete env[key]
  for (const key of Object.keys(env)) {
    if (/^GIT_CONFIG_(?:KEY|VALUE)_\d+$/i.test(key)) delete env[key]
  }
  env.GIT_TERMINAL_PROMPT = '0'
  env.GIT_OPTIONAL_LOCKS = '0'
  env.GIT_NO_LAZY_FETCH = '1'
  env.LC_ALL = 'C'
  return env
}

export function normalizeConfig(config) {
  const provider = typeof config?.provider === 'string' ? config.provider.trim() : ''
  const model = typeof config?.model === 'string' ? config.model.trim() : ''
  const reasoningEffort = typeof config?.reasoningEffort === 'string' ? config.reasoningEffort.trim() : ''
  const allowCreateUpstream = config?.allowCreateUpstream === true
  return { provider, model, reasoningEffort, allowCreateUpstream }
}

export function parsePorcelainEntries(porcelain) {
  const entries = []
  for (const line of String(porcelain ?? '').split(/\r?\n/)) {
    if (line.length < 4) continue
    const code = line.slice(0, 2)
    let filePath = line.slice(3).trim()
    const arrow = filePath.indexOf(' -> ')
    if (arrow >= 0) filePath = filePath.slice(arrow + 4)
    if (filePath.startsWith('"') && filePath.endsWith('"')) filePath = filePath.slice(1, -1)
    entries.push({ code, path: filePath })
  }
  return entries
}

export function hasConflictedEntries(entries) {
  return entries.some(entry => CONFLICT_CODES.has(entry.code))
}

function formatPorcelainStatus(code) {
  if (code === '??') return '?'
  if (CONFLICT_CODES.has(code)) return 'U'
  if (code.includes('R')) return 'R'
  if (code.includes('C')) return 'C'
  if (code.includes('A')) return 'A'
  if (code.includes('D')) return 'D'
  if (code.includes('M')) return 'M'
  return code.trim() || 'M'
}

function addNumstatZ(output, stats) {
  const parts = String(output ?? '').split('\0')
  for (let i = 0; i < parts.length; i++) {
    const item = parts[i]
    if (!item) continue
    const tab1 = item.indexOf('\t')
    const tab2 = tab1 >= 0 ? item.indexOf('\t', tab1 + 1) : -1
    if (tab1 < 0 || tab2 < 0) continue
    const added = Number.parseInt(item.slice(0, tab1), 10)
    const removed = Number.parseInt(item.slice(tab1 + 1, tab2), 10)
    let filePath = item.slice(tab2 + 1)
    if (filePath === '') {
      i += 2
      filePath = parts[i] ?? ''
    }
    if (!filePath) continue
    const prev = stats.get(filePath) ?? { added: 0, removed: 0 }
    if (Number.isFinite(added)) prev.added += added
    if (Number.isFinite(removed)) prev.removed += removed
    stats.set(filePath, prev)
  }
}

function trimSubject(text) {
  if (text.length <= MAX_SUBJECT_CHARS) return text
  const cut = text.slice(0, MAX_SUBJECT_CHARS).trimEnd()
  const lastSpace = cut.lastIndexOf(' ')
  return lastSpace >= 24 ? cut.slice(0, lastSpace).trimEnd() : cut
}

export function sanitizeCommitMessage(raw) {
  if (typeof raw !== 'string') return ''
  const cleaned = raw
    .replace(/^```[^\n]*\n?/u, '')
    .replace(/\n?```$/u, '')
    .trim()
  const firstLine = cleaned
    .split(/\r?\n/)
    .map(line => line.trim())
    .find(line => line.length > 0 && !/^co-authored-by:/i.test(line))
  if (!firstLine) return ''
  let subject = firstLine
    .replace(/^(?:commit\s+message|subject)\s*:\s*/i, '')
    .replace(/^['"`]+|['"`]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.。]+$/u, '')
    .trim()
  if (!subject || /co-authored-by:/i.test(subject)) return ''
  const match = CONVENTIONAL_RE.exec(subject)
  if (match) {
    const type = match[1].toLowerCase()
    const scope = match[2] ? match[2].toLowerCase() : ''
    const rest = match[3].trim()
    if (!rest) return ''
    subject = `${type}${scope}: ${rest}`
    return trimSubject(subject)
  }
  if (/^[a-z0-9]/i.test(subject) && subject.length >= 4) {
    return trimSubject(`chore: ${subject.charAt(0).toLowerCase()}${subject.slice(1)}`)
  }
  return ''
}

export function fallbackCommitMessage(entries) {
  const count = Array.isArray(entries) ? entries.length : 0
  if (count === 1 && entries[0]?.path) {
    const base = path.posix.basename(entries[0].path.replaceAll('\\', '/'))
    if (base) return trimSubject(`chore: update ${base}`)
  }
  return `chore: update ${Math.max(1, count)} ${count === 1 ? 'file' : 'files'}`
}

async function runGit(cwd, args, { timeoutMs = GIT_READ_TIMEOUT_MS, allowedCodes = [0], signal } = {}) {
  const combined = signal
    ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
    : AbortSignal.timeout(timeoutMs)
  try {
    const result = await execFileAsync('git', ['--no-optional-locks', ...args], {
      cwd,
      env: buildGitEnv(),
      maxBuffer: GIT_MAX_BUFFER,
      windowsHide: true,
      signal: combined,
    })
    return { stdout: result.stdout ?? '', stderr: result.stderr ?? '', exitCode: 0 }
  } catch (error) {
    const exitCode = typeof error?.code === 'number' ? error.code : null
    if (exitCode !== null && allowedCodes.includes(exitCode)) {
      return { stdout: error.stdout ?? '', stderr: error.stderr ?? '', exitCode }
    }
    if (combined.aborted) {
      throw new OpError(504, `git ${args[0]} timed out or was cancelled`)
    }
    const detail = String(error?.stderr ?? '').trim() || String(error?.stdout ?? '').trim() || error?.message || `git ${args[0]} failed`
    throw new OpError(409, detail)
  }
}

async function existsAsync(filePath) {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

async function resolveSessionCwd(ctx, sessionId) {
  const liveAgent = ctx.get?.('agents')?.get?.(sessionId)
  if (liveAgent?.session) {
    const liveCwd = ctx.get?.('workingDirectory')?.get?.(liveAgent.session) ?? liveAgent.session.header?.cwd ?? ''
    if (typeof liveCwd === 'string' && liveCwd) return liveCwd
  }
  const sessionQuery = ctx.get?.('sessionQuery')
  if (sessionQuery && typeof sessionQuery.readSession === 'function') {
    const record = await sessionQuery.readSession(sessionId)
    let cwd = typeof record?.header?.cwd === 'string' ? record.header.cwd : ''
    for (const event of record?.events ?? []) {
      if (event?.type === 'workspace-root/change' && typeof event.data?.cwd === 'string' && event.data.cwd) {
        cwd = event.data.cwd
      }
    }
    if (cwd) return cwd
  }
  throw new OpError(404, 'Could not resolve working directory for session')
}

async function resolveUtilityRoute(llm, cfg, signal) {
  if (!llm || typeof llm.listProviders !== 'function' || typeof llm.stream !== 'function') return null
  const providers = new Set(llm.listProviders().map(provider => provider.id))
  const candidates = cfg.provider && cfg.model
    ? [{ provider: cfg.provider, model: cfg.model, ...(cfg.reasoningEffort ? { reasoningEffort: cfg.reasoningEffort } : {}) }]
    : DEFAULT_UTILITY_ROUTES

  for (const candidate of candidates) {
    if (!providers.has(candidate.provider)) continue
    if (!(cfg.provider && cfg.model) && typeof llm.isModelInCatalog === 'function') {
      let inCatalog = false
      try { inCatalog = await llm.isModelInCatalog(candidate.provider, candidate.model) } catch {}
      if (!inCatalog) continue
    }
    if (typeof llm.resolveCallConfig === 'function') {
      try {
        return await llm.resolveCallConfig(candidate, signal)
      } catch {
        if (candidate.reasoningEffort) {
          try {
            return await llm.resolveCallConfig({ provider: candidate.provider, model: candidate.model }, signal)
          } catch {}
        }
        continue
      }
    }
    return candidate
  }
  return null
}

async function generateCommitMessage(ctx, cfg, promptText, signal) {
  const llm = ctx.get?.('llm')
  if (!llm) return ''
  const llmSignal = signal
    ? AbortSignal.any([signal, AbortSignal.timeout(LLM_TIMEOUT_MS)])
    : AbortSignal.timeout(LLM_TIMEOUT_MS)
  try {
    const route = await resolveUtilityRoute(llm, cfg, llmSignal)
    if (!route) return ''
    const blocks = new Map()
    let finish
    for await (const chunk of llm.stream({
      ...route,
      system: COMMIT_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: [{ type: 'text', text: promptText }] }],
      maxTokens: 120,
      purpose: 'git-changes-commit',
      signal: llmSignal,
    })) {
      llmSignal.throwIfAborted()
      if (chunk.type === 'text-delta') {
        blocks.set(chunk.index, (blocks.get(chunk.index) ?? '') + chunk.text)
      } else if (chunk.type === 'block-end' && chunk.block?.type === 'text') {
        blocks.set(chunk.index, chunk.block.text)
      } else if (chunk.type === 'finish') {
        finish = chunk.reason
      }
    }
    if (finish && finish.kind !== 'stop' && finish.kind !== 'max-tokens') return ''
    const output = [...blocks.entries()].toSorted((a, b) => a[0] - b[0]).map(([, text]) => text).join('\n')
    return sanitizeCommitMessage(output)
  } catch {
    return ''
  }
}

function buildDiffPrompt(branch, statusShort, diffStat, diffSnippet) {
  const parts = [`Branch: ${branch}`, '', 'git status --short:', statusShort.slice(0, MAX_STATUS_CHARS)]
  if (diffStat) parts.push('', 'git diff --stat:', diffStat.slice(0, MAX_STAT_CHARS))
  if (diffSnippet) parts.push('', 'git diff snippet:', diffSnippet.slice(0, MAX_DIFF_CHARS))
  return parts.join('\n')
}

async function readJsonBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.byteLength
    if (bytes > MAX_BODY_BYTES) throw new OpError(413, 'Request body is too large')
    chunks.push(chunk)
  }
  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new OpError(400, 'Request body must be valid JSON')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new OpError(400, 'Request body must be a JSON object')
  }
  return parsed
}

function sendJson(res, status, payload, headers = {}) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers,
  })
  res.end(JSON.stringify(payload))
}

export function apply(ctx, config = {}) {
  const cfg = normalizeConfig(config)
  const lifetime = new AbortController()
  const inFlightRepos = new Set()
  const tasks = new Set()

  ctx.effect(() => async () => {
    lifetime.abort()
    await Promise.allSettled(tasks)
  }, 'git-changes: pending operations')

  async function commitAndPush(body, callerSignal) {
    const signal = callerSignal ? AbortSignal.any([lifetime.signal, callerSignal]) : lifetime.signal
    const sessionId = body?.sessionId
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200) {
      throw new OpError(400, 'sessionId is required')
    }
    const shouldPush = body.push !== false
    const allowSetUpstream = body.setUpstream === true || cfg.allowCreateUpstream
    const explicitMessage = typeof body.message === 'string' && body.message.trim() ? sanitizeCommitMessage(body.message) : ''

    const cwd = await resolveSessionCwd(ctx, sessionId)
    if (!path.isAbsolute(cwd)) throw new OpError(400, 'Session working directory must be an absolute path')
    let cwdStat
    try { cwdStat = await stat(cwd) } catch {
      throw new OpError(404, 'Session working directory does not exist')
    }
    if (!cwdStat.isDirectory()) throw new OpError(400, 'Session working directory is not a directory')

    const rev = await runGit(cwd, [
      'rev-parse',
      '--is-inside-work-tree',
      '--is-bare-repository',
      '--is-inside-git-dir',
      '--absolute-git-dir',
      '--show-toplevel',
    ], { signal })
    const revLines = rev.stdout.trimEnd().split(/\r?\n/)
    const [insideWorkTree, isBare, insideGitDir, gitDir, repoRoot] = revLines
    if (revLines.length < 5 || insideWorkTree !== 'true' || isBare !== 'false' || insideGitDir !== 'false' || !gitDir || !repoRoot) {
      throw new OpError(409, 'Current session directory is not inside a Git work tree')
    }

    const lockKey = path.resolve(repoRoot)
    if (inFlightRepos.has(lockKey)) {
      throw new OpError(409, 'A commit and push operation is already running for this repository')
    }
    inFlightRepos.add(lockKey)
    try {
      const markerChecks = await Promise.all(
        IN_PROGRESS_MARKERS.map(marker => existsAsync(path.join(gitDir, marker))),
      )
      if (markerChecks.some(Boolean)) {
        throw new OpError(409, 'Finish or abort the in-progress Git merge, rebase, or cherry-pick before committing')
      }

      const branchRes = await runGit(repoRoot, ['symbolic-ref', '--quiet', '--short', 'HEAD'], {
        allowedCodes: [0, 1],
        signal,
      })
      const branch = branchRes.exitCode === 0 ? branchRes.stdout.trim() : ''
      if (!branch) {
        throw new OpError(409, 'Cannot commit on a detached HEAD; switch to a branch first')
      }

      const statusRes = await runGit(repoRoot, ['status', '--porcelain=v1'], { signal })
      const entries = parsePorcelainEntries(statusRes.stdout)
      if (entries.length === 0) {
        throw new OpError(409, 'Working tree is clean; nothing to commit')
      }
      if (hasConflictedEntries(entries)) {
        throw new OpError(409, 'Resolve merge conflicts before committing')
      }

      let hasUpstream = false
      let remote = null
      if (shouldPush) {
        const upstreamRes = await runGit(repoRoot, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'], {
          allowedCodes: [0, 128],
          signal,
        })
        const upstream = upstreamRes.exitCode === 0 ? upstreamRes.stdout.trim() : ''
        if (upstream) {
          hasUpstream = true
          const remoteRes = await runGit(repoRoot, ['config', '--get', `branch.${branch}.remote`], {
            allowedCodes: [0, 1],
            signal,
          })
          remote = remoteRes.exitCode === 0 && remoteRes.stdout.trim()
            ? remoteRes.stdout.trim()
            : upstream.split('/')[0]
        } else if (!allowSetUpstream) {
          throw new OpError(409, `Branch "${branch}" has no upstream tracking branch; push with -u first or enable allowCreateUpstream`, {
            code: 'NO_UPSTREAM',
            branch,
          })
        } else {
          const remotesRes = await runGit(repoRoot, ['remote'], { signal })
          const remotes = remotesRes.stdout.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
          if (remotes.includes('origin')) remote = 'origin'
          else if (remotes.length === 1) remote = remotes[0]
          else throw new OpError(409, `Branch "${branch}" has no upstream tracking branch and no default remote`)
        }
      }

      let commitMessage = explicitMessage
      let usedFallback = false
      if (!commitMessage) {
        const [statusShortRes, unstagedStatRes, stagedStatRes, unstagedDiffRes, stagedDiffRes] = await Promise.all([
          runGit(repoRoot, ['status', '--short'], { signal }).catch(() => ({ stdout: '' })),
          runGit(repoRoot, ['diff', '--stat'], { signal }).catch(() => ({ stdout: '' })),
          runGit(repoRoot, ['diff', '--cached', '--stat'], { signal }).catch(() => ({ stdout: '' })),
          runGit(repoRoot, ['diff', '--no-color', '-U2'], { signal }).catch(() => ({ stdout: '' })),
          runGit(repoRoot, ['diff', '--cached', '--no-color', '-U2'], { signal }).catch(() => ({ stdout: '' })),
        ])
        const combinedStat = [stagedStatRes.stdout.trim(), unstagedStatRes.stdout.trim()].filter(Boolean).join('\n')
        const combinedDiff = [stagedDiffRes.stdout.trim(), unstagedDiffRes.stdout.trim()].filter(Boolean).join('\n')
        const promptText = buildDiffPrompt(branch, statusShortRes.stdout.trim(), combinedStat, combinedDiff)
        commitMessage = await generateCommitMessage(ctx, cfg, promptText, signal)
        if (!commitMessage) {
          commitMessage = fallbackCommitMessage(entries)
          usedFallback = true
        }
      }

      await runGit(repoRoot, ['add', '-A'], { timeoutMs: GIT_WRITE_TIMEOUT_MS, signal })
      const stagedCheck = await runGit(repoRoot, ['diff', '--cached', '--quiet'], {
        allowedCodes: [0, 1],
        signal,
      })
      if (stagedCheck.exitCode === 0) {
        throw new OpError(409, 'Nothing staged to commit after git add -A')
      }

      await runGit(repoRoot, ['commit', '-m', commitMessage], { timeoutMs: GIT_WRITE_TIMEOUT_MS, signal })
      const commit = (await runGit(repoRoot, ['rev-parse', '--short', 'HEAD'], { signal })).stdout.trim()

      let pushed = false
      if (shouldPush) {
        try {
          const pushArgs = hasUpstream ? ['push'] : ['push', '-u', remote, branch]
          await runGit(repoRoot, pushArgs, { timeoutMs: GIT_PUSH_TIMEOUT_MS, signal })
          pushed = true
        } catch (pushError) {
          const detail = pushError instanceof Error ? pushError.message : String(pushError)
          throw new OpError(502, `Committed ${commit} ("${commitMessage}"), but git push failed: ${detail}`, {
            committed: true,
            pushed: false,
            commit,
            branch,
            message: commitMessage,
            remote,
          })
        }
      }

      return {
        ok: true,
        commit,
        branch,
        message: commitMessage,
        pushed,
        remote: shouldPush ? remote : null,
        usedFallback,
      }
    } finally {
      inFlightRepos.delete(lockKey)
    }
  }

  async function readStatusSnapshot(sessionId, callerSignal) {
    const signal = callerSignal ? AbortSignal.any([lifetime.signal, callerSignal]) : lifetime.signal
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200) {
      throw new OpError(400, 'sessionId is required')
    }
    const cwd = await resolveSessionCwd(ctx, sessionId)
    if (!path.isAbsolute(cwd)) throw new OpError(400, 'Session working directory must be an absolute path')
    let cwdStat
    try { cwdStat = await stat(cwd) } catch {
      throw new OpError(404, 'Session working directory does not exist')
    }
    if (!cwdStat.isDirectory()) throw new OpError(400, 'Session working directory is not a directory')

    const rev = await runGit(cwd, [
      'rev-parse',
      '--is-inside-work-tree',
      '--is-bare-repository',
      '--is-inside-git-dir',
      '--absolute-git-dir',
      '--show-toplevel',
    ], { signal })
    const revLines = rev.stdout.trimEnd().split(/\r?\n/)
    const [insideWorkTree, isBare, insideGitDir, gitDir, repoRoot] = revLines
    if (revLines.length < 5 || insideWorkTree !== 'true' || isBare !== 'false' || insideGitDir !== 'false' || !gitDir || !repoRoot) {
      throw new OpError(409, 'Current session directory is not inside a Git work tree')
    }

    const [branchRes, statusRes, unstagedNumRes, stagedNumRes] = await Promise.all([
      runGit(repoRoot, ['symbolic-ref', '--quiet', '--short', 'HEAD'], { allowedCodes: [0, 1], signal }),
      runGit(repoRoot, ['status', '--porcelain=v1'], { signal }),
      runGit(repoRoot, ['diff', '--numstat', '-z'], { signal }).catch(() => ({ stdout: '' })),
      runGit(repoRoot, ['diff', '--cached', '--numstat', '-z'], { signal }).catch(() => ({ stdout: '' })),
    ])
    const branch = branchRes.exitCode === 0 ? branchRes.stdout.trim() : ''
    const entries = parsePorcelainEntries(statusRes.stdout)
    const stats = new Map()
    addNumstatZ(unstagedNumRes.stdout, stats)
    addNumstatZ(stagedNumRes.stdout, stats)
    let untrackedCount = 0
    for (const entry of entries) {
      if (entry.code === '??') untrackedCount++
    }
    const files = entries.slice(0, MAX_STATUS_FILES).map(entry => {
      const statEntry = stats.get(entry.path)
      return {
        path: entry.path,
        status: formatPorcelainStatus(entry.code),
        added: statEntry?.added ?? 0,
        removed: statEntry?.removed ?? 0,
      }
    })
    return {
      ok: true,
      branch,
      totalFiles: entries.length,
      untrackedCount,
      remainingCount: Math.max(0, entries.length - MAX_STATUS_FILES),
      files,
    }
  }

  ctx.inject(['webServer'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: STATUS_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          res.writeHead(peer === undefined ? 401 : 403)
          res.end()
          return
        }
        if (req.method !== 'GET') {
          sendJson(res, 405, { ok: false, error: 'GET only' }, { allow: 'GET' })
          return
        }
        const requestAbort = new AbortController()
        const onClose = () => { if (!res.writableEnded) requestAbort.abort() }
        res.on?.('close', onClose)
        const sessionId = new URL(req.url ?? '/', 'http://127.0.0.1').searchParams.get('sessionId') ?? ''
        const task = readStatusSnapshot(sessionId, requestAbort.signal)
        tasks.add(task)
        try {
          sendJson(res, 200, await task)
        } catch (error) {
          const status = error instanceof OpError ? error.status : 500
          const extra = error instanceof OpError ? error.extra : {}
          const detail = error instanceof Error ? error.message : String(error)
          sendJson(res, status, { ok: false, ...extra, error: detail })
        } finally {
          tasks.delete(task)
          res.off?.('close', onClose)
        }
      },
    }), 'git-changes: status route')

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: COMMIT_PUSH_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          res.writeHead(peer === undefined ? 401 : 403)
          res.end()
          return
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'POST only' }, { allow: 'POST' })
          return
        }
        const requestAbort = new AbortController()
        const onClose = () => { if (!res.writableEnded) requestAbort.abort() }
        res.on?.('close', onClose)
        const task = (async () => {
          const body = await readJsonBody(req)
          return await commitAndPush(body, requestAbort.signal)
        })()
        tasks.add(task)
        try {
          const result = await task
          sendJson(res, 200, result)
        } catch (error) {
          const status = error instanceof OpError ? error.status : 500
          const extra = error instanceof OpError ? error.extra : {}
          const detail = error instanceof Error ? error.message : String(error)
          sendJson(res, status, { ok: false, ...extra, error: detail })
        } finally {
          tasks.delete(task)
          res.off?.('close', onClose)
        }
      },
    }), 'git-changes: commit and push route')
  })
}
