import { spawn } from 'node:child_process'
import {
  buildGhEnv,
  classifyGhError,
  execResolvedCli,
  normalizeHosts,
  resolveCliExecutable,
  validateRepoTarget,
} from './github.js'
import { fetchGitHubPrWatchSnapshot, fetchGitHubViewerLogin } from './github-extra.js'

const GH_READ_TIMEOUT_MS = 15_000
const GH_WRITE_TIMEOUT_MS = 25_000
const MAX_JSON_BUFFER = 2 * 1024 * 1024
const MAX_COMMENT_BODY_BYTES = 32 * 1024
const MAX_EXPECTED_ACCOUNTS = 32

const VALID_HEAD_SHA_RE = /^[0-9a-f]{40}$/i
const VALID_ACCOUNT_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}[A-Za-z0-9])?$/
const VALID_MERGE_METHODS = new Set(['squash', 'merge', 'rebase'])
const VALID_REVIEW_EVENTS = new Set(['APPROVE', 'REQUEST_CHANGES', 'COMMENT'])
const ALLOWED_APPROVAL_SOURCES = new Set(['cos_action_card', 'cos_needs_you_modal', 'github_panel_ui'])

export function normalizeExpectedAccountByHost(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  let count = 0
  for (const [rawHost, rawAccount] of Object.entries(raw)) {
    if (count >= MAX_EXPECTED_ACCOUNTS) break
    if (typeof rawHost !== 'string' || typeof rawAccount !== 'string') continue
    const host = rawHost.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '')
    const account = rawAccount.trim().replace(/^@+/, '')
    if (!host || !account) continue
    if (!/^[a-z0-9.-]+$/i.test(host) || !VALID_ACCOUNT_RE.test(account)) continue
    out[host] = account
    count += 1
  }
  return out
}

export function validateOwnerApproval(approval) {
  if (
    !approval
    || typeof approval !== 'object'
    || Array.isArray(approval)
    || approval.ownerInitiated !== true
    || !ALLOWED_APPROVAL_SOURCES.has(approval.source)
  ) {
    return {
      ok: false,
      status: 403,
      code: 'owner_approval_required',
      unknown: false,
      message: 'Owner approval is required for GitHub write actions.',
    }
  }
  return { ok: true }
}

function parseHttpStatusFromOutput(stderr, stdout) {
  const combined = `${stderr}\n${stdout}`
  const m = /HTTP\s+(\d{3})\b/i.exec(combined)
  if (m) {
    const num = Number.parseInt(m[1], 10)
    if (Number.isInteger(num) && num >= 400 && num <= 599) return num
  }
  for (const candidate of [stdout, stderr]) {
    const trimmed = typeof candidate === 'string' ? candidate.trim() : ''
    if (!trimmed.startsWith('{')) continue
    try {
      const parsed = JSON.parse(trimmed)
      const st = Number(parsed?.status)
      if (Number.isInteger(st) && st >= 400 && st <= 599) return st
    } catch {}
  }
  return null
}

function extractMessageFromOutput(stderr, stdout, fallback) {
  for (const candidate of [stdout, stderr]) {
    const trimmed = typeof candidate === 'string' ? candidate.trim() : ''
    if (!trimmed) continue
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (typeof parsed?.message === 'string' && parsed.message.trim()) return parsed.message.trim().slice(0, 300)
        if (Array.isArray(parsed?.errors) && typeof parsed.errors[0]?.message === 'string') {
          return parsed.errors[0].message.trim().slice(0, 300)
        }
      } catch {}
    }
    const line = trimmed.split(/\r?\n/).find(l => l.trim())
    if (line) return line.trim().slice(0, 300)
  }
  return fallback
}

async function runGhReadJson(args, signal) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(GH_READ_TIMEOUT_MS)]) : AbortSignal.timeout(GH_READ_TIMEOUT_MS)
  const { stdout } = await execResolvedCli('gh', args, {
    env: buildGhEnv(),
    maxBuffer: MAX_JSON_BUFFER,
    signal: combined,
    encoding: 'utf8',
  })
  return JSON.parse(stdout)
}

async function runGhWriteRequest({ args, bodyObj = null, host, signal, timeoutMs = GH_WRITE_TIMEOUT_MS }) {
  const env = buildGhEnv()
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs)
  let command
  try {
    command = await resolveCliExecutable('gh', { env, signal: combined })
  } catch (error) {
    const failure = classifyGhError(error, host)
    return {
      ok: false,
      status: error?.code === 'ENOENT' ? 503 : 502,
      code: failure.authState === 'cooldown' ? 'cooldown' : (failure.authState === 'unauthenticated' ? 'unauthenticated' : 'failed'),
      unknown: false,
      message: failure.message,
    }
  }

  let writeDispatched = false
  return await new Promise(resolve => {
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = result => {
      if (settled) return
      settled = true
      resolve(result)
    }
    const child = spawn(command, args, {
      env,
      signal: combined,
      killSignal: 'SIGKILL',
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    })
    child.stdout.on('data', chunk => {
      if (stdout.length < MAX_JSON_BUFFER) stdout += chunk.toString('utf8')
    })
    child.stderr.on('data', chunk => {
      if (stderr.length < 65_536) stderr += chunk.toString('utf8')
    })
    child.stdin.on('error', () => {})
    if (bodyObj !== null) {
      writeDispatched = true
      child.stdin.end(JSON.stringify(bodyObj), 'utf8')
    } else {
      writeDispatched = true
      child.stdin.end()
    }
    child.once('error', error => {
      if (error?.name === 'AbortError' || error?.code === 'ABORT_ERR' || combined.aborted) {
        finish({
          ok: false,
          status: 504,
          code: 'unknown',
          unknown: writeDispatched,
          message: 'GitHub write request timed out or was interrupted; remote state is unknown.',
        })
        return
      }
      const failure = classifyGhError(error, host)
      const isDeterministic = error?.code === 'ENOENT' || failure.authState === 'cooldown' || failure.authState === 'unauthenticated'
      finish({
        ok: false,
        status: isDeterministic ? 503 : 502,
        code: isDeterministic ? (failure.authState === 'unauthenticated' ? 'unauthenticated' : 'failed') : 'unknown',
        unknown: !isDeterministic && writeDispatched,
        message: failure.message,
      })
    })
    child.once('close', (exitCode, termSignal) => {
      if (termSignal || combined.aborted) {
        finish({
          ok: false,
          status: 504,
          code: 'unknown',
          unknown: true,
          message: 'GitHub write request terminated before completion; remote state is unknown.',
        })
        return
      }
      if (exitCode === 0) {
        const trimmed = stdout.trim()
        if (!trimmed) {
          finish({ ok: true, data: null })
          return
        }
        try {
          finish({ ok: true, data: JSON.parse(trimmed) })
        } catch {
          finish({
            ok: false,
            status: 502,
            code: 'unknown',
            unknown: true,
            message: 'GitHub write succeeded with unparseable response; verify remote state manually.',
          })
        }
        return
      }
      const httpStatus = parseHttpStatusFromOutput(stderr, stdout)
      const failure = classifyGhError({ stderr, stdout, message: `gh exited with code ${exitCode}` }, host)
      const msg = extractMessageFromOutput(stderr, stdout, failure.message)
      if (failure.authState === 'cooldown') {
        finish({
          ok: false,
          status: 503,
          code: 'cooldown',
          unknown: false,
          ...(typeof failure.cooldownSeconds === 'number' ? { retryAfterMs: failure.cooldownSeconds * 1000 } : {}),
          message: msg,
        })
        return
      }
      if (httpStatus === 401 || failure.authState === 'unauthenticated') {
        finish({ ok: false, status: 401, code: 'unauthenticated', unknown: false, message: msg })
        return
      }
      if (httpStatus === 409) {
        finish({ ok: false, status: 409, code: 'stale', unknown: false, message: msg })
        return
      }
      if (httpStatus === 400 || httpStatus === 403 || httpStatus === 404 || httpStatus === 422) {
        finish({ ok: false, status: httpStatus, code: 'failed', unknown: false, message: msg })
        return
      }
      finish({
        ok: false,
        status: httpStatus ?? 502,
        code: 'unknown',
        unknown: true,
        message: msg || 'GitHub write outcome is unknown; verify remote state before retrying.',
      })
    })
  })
}

async function verifyWriteContext({
  host = 'github.com',
  owner,
  repo,
  number,
  expectedAccount,
  approval,
  signal,
  enableWriteActions = true,
  allowedHosts = normalizeHosts(),
  expectedAccountByHost = {},
  getViewerLogin,
}) {
  if (enableWriteActions !== true) {
    return {
      ok: false,
      status: 403,
      code: 'github_write_disabled',
      unknown: false,
      message: 'GitHub write actions are disabled in github-panel settings.',
    }
  }
  const approvalCheck = validateOwnerApproval(approval)
  if (!approvalCheck.ok) return approvalCheck
  if (!Number.isInteger(number) || number <= 0) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'Pull request number must be a positive integer.' }
  }
  const target = validateRepoTarget(host || 'github.com', owner, repo, allowedHosts)
  if (!target) {
    return { ok: false, status: 403, code: 'failed', unknown: false, message: `Repository ${String(owner ?? '')}/${String(repo ?? '')} on host ${String(host ?? '')} is not allowed.` }
  }
  const viewerFn = typeof getViewerLogin === 'function'
    ? getViewerLogin
    : async ({ host: h, signal: s }) => {
      try {
        const res = await fetchGitHubViewerLogin(h, s, { allowedHosts })
        return { ok: true, host: res.host, login: res.login }
      } catch (error) {
        const failure = classifyGhError(error, h)
        return { ok: false, code: failure.authState === 'cooldown' ? 'cooldown' : 'unauthenticated', message: failure.message }
      }
    }
  const viewerRes = await viewerFn({ host: target.host, force: true, signal })
  if (!viewerRes?.ok || !viewerRes.login) {
    return {
      ok: false,
      status: viewerRes?.code === 'cooldown' ? 503 : 401,
      code: viewerRes?.code === 'cooldown' ? 'cooldown' : 'unauthenticated',
      unknown: false,
      message: viewerRes?.message || `Unable to verify GitHub authentication on ${target.host}.`,
    }
  }
  const effectiveExpected = typeof expectedAccount === 'string' && expectedAccount.trim()
    ? expectedAccount.trim().replace(/^@+/, '')
    : (expectedAccountByHost?.[target.host] || '')
  if (effectiveExpected && viewerRes.login.toLowerCase() !== effectiveExpected.toLowerCase()) {
    return {
      ok: false,
      status: 403,
      code: 'account_mismatch',
      unknown: false,
      expectedAccount: effectiveExpected,
      actualAccount: viewerRes.login,
      message: `Authenticated GitHub account "@${viewerRes.login}" does not match expected account "@${effectiveExpected}" on ${target.host}.`,
    }
  }
  return { ok: true, target, account: viewerRes.login }
}

async function fetchPrPrecheck(target, number, signal) {
  try {
    const pr = await runGhReadJson([
      'api', '--hostname', target.host,
      `repos/${target.owner}/${target.repo}/pulls/${number}`,
    ], signal)
    return {
      ok: true,
      state: typeof pr?.state === 'string' ? pr.state.toLowerCase() : '',
      draft: pr?.draft === true,
      merged: pr?.merged === true,
      headSha: typeof pr?.head?.sha === 'string' ? pr.head.sha : '',
      headRef: typeof pr?.head?.ref === 'string' ? pr.head.ref : '',
      baseRef: typeof pr?.base?.ref === 'string' ? pr.base.ref : '',
      mergeable: pr?.mergeable,
      mergeableState: typeof pr?.mergeable_state === 'string' ? pr.mergeable_state.toLowerCase() : '',
      url: typeof pr?.html_url === 'string' ? pr.html_url : `${target.url}/pull/${number}`,
    }
  } catch (error) {
    const failure = classifyGhError(error, target.host)
    return {
      ok: false,
      status: failure.authState === 'unauthenticated' ? 401 : (failure.authState === 'not-found' ? 404 : 502),
      code: failure.authState === 'cooldown' ? 'cooldown' : (failure.authState === 'unauthenticated' ? 'unauthenticated' : 'failed'),
      unknown: false,
      message: failure.message,
    }
  }
}

export async function commentPr(params = {}, runtime = {}) {
  const { host = 'github.com', owner, repo, number, body, expectedAccount, approval, signal } = params
  if (typeof body !== 'string' || !body.trim()) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'Comment body must be a non-empty string.' }
  }
  if (Buffer.byteLength(body, 'utf8') > MAX_COMMENT_BODY_BYTES) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'Comment body exceeds 32 KiB limit.' }
  }
  const verified = await verifyWriteContext({
    host, owner, repo, number, expectedAccount, approval, signal, ...runtime,
  })
  if (!verified.ok) return verified
  const { target, account } = verified
  const res = await runGhWriteRequest({
    args: [
      'api', '--hostname', target.host,
      '--method', 'POST',
      `repos/${target.owner}/${target.repo}/issues/${number}/comments`,
      '--input', '-',
    ],
    bodyObj: { body },
    host: target.host,
    signal,
  })
  if (!res.ok) return res
  return {
    ok: true,
    id: res.data?.id ?? null,
    url: typeof res.data?.html_url === 'string' ? res.data.html_url : `${target.url}/pull/${number}`,
    account,
    host: target.host,
    repo: target.fullName,
    number,
  }
}

export async function submitPrReview(params = {}, runtime = {}) {
  const {
    host = 'github.com',
    owner,
    repo,
    number,
    event,
    body = '',
    expectedHeadSha,
    expectedAccount,
    approval,
    signal,
  } = params
  if (!VALID_REVIEW_EVENTS.has(event)) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'Review event must be APPROVE, REQUEST_CHANGES, or COMMENT.' }
  }
  if (typeof expectedHeadSha !== 'string' || !VALID_HEAD_SHA_RE.test(expectedHeadSha.trim())) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'expectedHeadSha must be a 40-character commit SHA.' }
  }
  const cleanSha = expectedHeadSha.trim().toLowerCase()
  const cleanBody = typeof body === 'string' ? body.trim() : ''
  if (Buffer.byteLength(cleanBody, 'utf8') > MAX_COMMENT_BODY_BYTES) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'Review body exceeds 32 KiB limit.' }
  }
  if ((event === 'REQUEST_CHANGES' || event === 'COMMENT') && !cleanBody) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: `Review event ${event} requires a non-empty body.` }
  }
  const verified = await verifyWriteContext({
    host, owner, repo, number, expectedAccount, approval, signal, ...runtime,
  })
  if (!verified.ok) return verified
  const { target, account } = verified
  const precheck = await fetchPrPrecheck(target, number, signal)
  if (!precheck.ok) return precheck
  if (precheck.state !== 'open') {
    return {
      ok: false,
      status: 409,
      code: 'stale',
      unknown: false,
      currentState: precheck.state,
      message: `Pull request #${number} is not open (state: ${precheck.state}).`,
    }
  }
  if (precheck.headSha.toLowerCase() !== cleanSha) {
    return {
      ok: false,
      status: 409,
      code: 'stale',
      unknown: false,
      currentHeadSha: precheck.headSha,
      message: `Pull request #${number} head SHA changed (${precheck.headSha.slice(0, 7)} !== ${cleanSha.slice(0, 7)}).`,
    }
  }
  const payload = {
    commit_id: cleanSha,
    event,
    ...(cleanBody ? { body: cleanBody } : {}),
  }
  const res = await runGhWriteRequest({
    args: [
      'api', '--hostname', target.host,
      '--method', 'POST',
      `repos/${target.owner}/${target.repo}/pulls/${number}/reviews`,
      '--input', '-',
    ],
    bodyObj: payload,
    host: target.host,
    signal,
  })
  if (!res.ok) return res
  return {
    ok: true,
    id: res.data?.id ?? null,
    state: typeof res.data?.state === 'string' ? res.data.state : event,
    url: typeof res.data?.html_url === 'string' ? res.data.html_url : precheck.url,
    headSha: cleanSha,
    account,
    host: target.host,
    repo: target.fullName,
    number,
  }
}

export async function mergePr(params = {}, runtime = {}) {
  const {
    host = 'github.com',
    owner,
    repo,
    number,
    mergeMethod,
    expectedHeadSha,
    expectedAccount,
    commitTitle,
    commitMessage,
    allowFailingChecks = false,
    approval,
    signal,
  } = params
  if (!VALID_MERGE_METHODS.has(mergeMethod)) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'mergeMethod must be squash, merge, or rebase.' }
  }
  if (typeof expectedHeadSha !== 'string' || !VALID_HEAD_SHA_RE.test(expectedHeadSha.trim())) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'expectedHeadSha must be a 40-character commit SHA.' }
  }
  const cleanSha = expectedHeadSha.trim().toLowerCase()
  const verified = await verifyWriteContext({
    host, owner, repo, number, expectedAccount, approval, signal, ...runtime,
  })
  if (!verified.ok) return verified
  const { target, account } = verified
  const precheck = await fetchPrPrecheck(target, number, signal)
  if (!precheck.ok) return precheck
  if (precheck.merged) {
    return {
      ok: false,
      status: 409,
      code: 'stale',
      alreadyMerged: true,
      unknown: false,
      message: `Pull request #${number} is already merged.`,
    }
  }
  if (precheck.state !== 'open') {
    return {
      ok: false,
      status: 409,
      code: 'stale',
      unknown: false,
      currentState: precheck.state,
      message: `Pull request #${number} is not open (state: ${precheck.state}).`,
    }
  }
  if (precheck.draft) {
    return {
      ok: false,
      status: 409,
      code: 'failed',
      unknown: false,
      message: `Pull request #${number} is a draft and cannot be merged.`,
    }
  }
  if (precheck.headSha.toLowerCase() !== cleanSha) {
    return {
      ok: false,
      status: 409,
      code: 'stale',
      unknown: false,
      currentHeadSha: precheck.headSha,
      message: `Pull request #${number} head SHA changed (${precheck.headSha.slice(0, 7)} !== ${cleanSha.slice(0, 7)}).`,
    }
  }
  if (precheck.mergeable === false || precheck.mergeableState === 'dirty') {
    return {
      ok: false,
      status: 409,
      code: 'failed',
      unknown: false,
      message: `Pull request #${number} has merge conflicts.`,
    }
  }
  if (allowFailingChecks !== true) {
    try {
      const snap = await fetchGitHubPrWatchSnapshot(target, number, signal, { allowedHosts: runtime.allowedHosts })
      if (snap.headSha && snap.headSha.toLowerCase() !== cleanSha) {
        return {
          ok: false,
          status: 409,
          code: 'stale',
          unknown: false,
          currentHeadSha: snap.headSha,
          message: `Pull request #${number} head SHA changed (${snap.headSha.slice(0, 7)} !== ${cleanSha.slice(0, 7)}).`,
        }
      }
      if (snap.checks.failed > 0 || snap.checks.rollupState === 'FAILURE' || snap.checks.rollupState === 'ERROR') {
        return {
          ok: false,
          status: 409,
          code: 'failed',
          unknown: false,
          message: `Pull request #${number} has failing CI checks (${snap.checks.failed}).`,
        }
      }
    } catch (error) {
      const failure = classifyGhError(error, target.host)
      return {
        ok: false,
        status: failure.authState === 'unauthenticated' ? 401 : 502,
        code: failure.authState === 'cooldown' ? 'cooldown' : (failure.authState === 'unauthenticated' ? 'unauthenticated' : 'failed'),
        unknown: false,
        message: `Unable to verify CI checks before merge: ${failure.message}`,
      }
    }
  }

  const payload = {
    merge_method: mergeMethod,
    sha: cleanSha,
    ...(typeof commitTitle === 'string' && commitTitle.trim() ? { commit_title: commitTitle.trim().slice(0, 256) } : {}),
    ...(typeof commitMessage === 'string' && commitMessage.trim() ? { commit_message: commitMessage.trim().slice(0, 8192) } : {}),
  }
  const res = await runGhWriteRequest({
    args: [
      'api', '--hostname', target.host,
      '--method', 'PUT',
      `repos/${target.owner}/${target.repo}/pulls/${number}/merge`,
      '--input', '-',
    ],
    bodyObj: payload,
    host: target.host,
    signal,
  })
  if (!res.ok) return res
  return {
    ok: true,
    merged: res.data?.merged !== false,
    sha: typeof res.data?.sha === 'string' ? res.data.sha : null,
    message: typeof res.data?.message === 'string' ? res.data.message : 'Pull Request successfully merged',
    mergeMethod,
    headSha: cleanSha,
    account,
    host: target.host,
    repo: target.fullName,
    number,
    url: precheck.url,
  }
}

export async function rerunFailedChecks(params = {}, runtime = {}) {
  const { host = 'github.com', owner, repo, number, expectedHeadSha, expectedAccount, approval, signal } = params
  if (typeof expectedHeadSha !== 'string' || !VALID_HEAD_SHA_RE.test(expectedHeadSha.trim())) {
    return { ok: false, status: 400, code: 'failed', unknown: false, message: 'expectedHeadSha must be a 40-character commit SHA.' }
  }
  const cleanSha = expectedHeadSha.trim().toLowerCase()
  const verified = await verifyWriteContext({
    host, owner, repo, number, expectedAccount, approval, signal, ...runtime,
  })
  if (!verified.ok) return verified
  const { target, account } = verified
  let snapshot
  try {
    snapshot = await fetchGitHubPrWatchSnapshot(target, number, signal, { allowedHosts: runtime.allowedHosts })
  } catch (error) {
    const failure = classifyGhError(error, target.host)
    return {
      ok: false,
      status: failure.authState === 'unauthenticated' ? 401 : 502,
      code: failure.authState === 'cooldown' ? 'cooldown' : (failure.authState === 'unauthenticated' ? 'unauthenticated' : 'failed'),
      unknown: false,
      message: failure.message,
    }
  }
  if (snapshot.state !== 'OPEN') {
    return {
      ok: false,
      status: 409,
      code: 'stale',
      unknown: false,
      currentState: snapshot.state,
      message: `Pull request #${number} is not open (state: ${snapshot.state}).`,
    }
  }
  if (snapshot.headSha.toLowerCase() !== cleanSha) {
    return {
      ok: false,
      status: 409,
      code: 'stale',
      unknown: false,
      currentHeadSha: snapshot.headSha,
      message: `Pull request #${number} head SHA changed (${snapshot.headSha.slice(0, 7)} !== ${cleanSha.slice(0, 7)}).`,
    }
  }
  const runIds = [...new Set(
    snapshot.checks.failing
      .filter(c => c.kind === 'check' && Number.isSafeInteger(c.runId) && c.runId > 0)
      .map(c => c.runId),
  )]
  if (runIds.length === 0) {
    return {
      ok: false,
      status: 409,
      code: 'failed',
      unknown: false,
      message: 'No completed failed GitHub Actions workflow runs available to rerun.',
    }
  }
  const rerunRunIds = []
  const failedRunIds = []
  let hadUnknown = false
  let lastError = ''
  for (const runId of runIds) {
    const res = await runGhWriteRequest({
      args: [
        'api', '--hostname', target.host,
        '--method', 'POST',
        `repos/${target.owner}/${target.repo}/actions/runs/${runId}/rerun-failed-jobs`,
      ],
      bodyObj: null,
      host: target.host,
      signal,
    })
    if (res.ok) {
      rerunRunIds.push(runId)
    } else {
      failedRunIds.push({ runId, code: res.code, unknown: Boolean(res.unknown), message: res.message })
      if (res.unknown) hadUnknown = true
      lastError = res.message || lastError
    }
  }
  if (rerunRunIds.length === 0) {
    return {
      ok: false,
      status: hadUnknown ? 502 : 409,
      code: hadUnknown ? 'unknown' : 'failed',
      unknown: hadUnknown,
      failedRunIds,
      message: lastError || 'Failed to rerun GitHub Actions jobs.',
    }
  }
  return {
    ok: true,
    rerunRunIds,
    failedRunIds,
    account,
    host: target.host,
    repo: target.fullName,
    number,
    headSha: cleanSha,
  }
}
