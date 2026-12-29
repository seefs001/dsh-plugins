const CANCEL_KINDS = new Set(['user', 'parent', 'disposed', 'legacy'])

const CANCEL_MESSAGES = {
  user: 'Canceled by user',
  parent: 'Canceled by parent agent',
  disposed: 'Agent disposed',
  archived: 'Session archived',
  unloaded: 'Plugin unloaded',
  legacy: 'Canceled',
  aborted: 'Request canceled',
}

export function classifyCancelCause(error) {
  if (!error || typeof error !== 'object') return null
  if (CANCEL_KINDS.has(error.kind)) return { cause: error.kind, reason: null }
  if (error.kind === 'hook') {
    const reason = typeof error.reason === 'string' && error.reason.trim() ? error.reason.trim() : null
    return { cause: 'hook', reason }
  }
  if (error.name === 'AbortError') return { cause: 'aborted', reason: null }
  if (error instanceof Error) {
    if (error.message === 'Native request canceled') return { cause: 'aborted', reason: null }
    if (error.message === 'Native DSH session archived' || error.message === 'Native DSH session stopped' || error.message === 'session stopped') return { cause: 'archived', reason: null }
    if (error.message === 'Native DSH agent disposed') return { cause: 'disposed', reason: null }
    if (error.message === 'ACP integration unloaded') return { cause: 'unloaded', reason: null }
  }
  return null
}

function cleanString(value) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  return trimmed && trimmed !== '[object Object]' ? trimmed : ''
}

export function formatErrorMessage(error, fallback = '', depth = 0) {
  if (error == null || depth > 4) return fallback
  if (typeof error === 'string') return cleanString(error) || fallback
  if (typeof error === 'number' || typeof error === 'boolean' || typeof error === 'bigint') return String(error)
  if (typeof error !== 'object') return fallback
  const cancel = classifyCancelCause(error)
  if (cancel) {
    if (cancel.cause === 'hook') return cancel.reason ? `Canceled by hook: ${cancel.reason}` : 'Canceled by hook'
    return CANCEL_MESSAGES[cancel.cause] ?? fallback
  }
  const direct = cleanString(error.message)
  if (direct) return direct
  for (const key of ['error', 'failure', 'reason', 'detail', 'details', 'cause']) {
    if (error[key] !== undefined && error[key] !== error) {
      const nested = formatErrorMessage(error[key], '', depth + 1)
      if (nested) return nested
    }
  }
  if (Array.isArray(error.errors) && error.errors.length > 0) {
    const parts = error.errors.slice(0, 2).map(item => formatErrorMessage(item, '', depth + 1)).filter(Boolean)
    if (parts.length) return parts.join('; ')
  }
  const name = cleanString(error.name)
  const code = error.code !== undefined && error.code !== null && typeof error.code !== 'object' ? String(error.code) : ''
  const kind = cleanString(error.kind)
  if (name && name !== 'Error' && name !== 'Object') return code ? `${name} (${code})` : name
  if (kind) return code ? `${kind} (${code})` : kind
  if (code) return `Error (${code})`
  try {
    const serialized = JSON.stringify(error)
    if (serialized && serialized !== '{}' && serialized !== '[]') {
      return serialized.length > 240 ? `${serialized.slice(0, 239)}…` : serialized
    }
  } catch {}
  return fallback
}

export function formatRpcErrorMessage(rpcError, fallback = 'ACP request failed') {
  if (!rpcError || typeof rpcError !== 'object') return formatErrorMessage(rpcError, fallback)
  const base = formatErrorMessage(rpcError.message, '')
  const detail = rpcError.data !== undefined ? formatErrorMessage(rpcError.data, '') : ''
  if (base && detail && !base.includes(detail)) return `${base}: ${detail}`
  return base || detail || fallback
}

export function activityOf(session, runtime) {
  const run = session.native?.runs?.at(-1)
  const pending = runtime && !runtime.closing && !runtime.canceling
    ? [...runtime.interactions.values()].filter(item => !item.responding) : []
  const liveRun = run && (run.state === 'preparing' || run.state === 'running')
  const state = session.state
  const issue = formatErrorMessage(session.lastError, '')
    || formatErrorMessage(run?.error, '')
    || formatErrorMessage(session.turnError, '')
    || null
  let group = 'recent'
  if (session.archived || session.native?.retired) group = 'history'
  else if (pending.length) group = 'attention'
  else if (liveRun || ['starting', 'running', 'waiting', 'canceling'].includes(state)) group = 'working'
  else if (state === 'error' || session.lastError || ['failed', 'interrupted'].includes(run?.state) || session.turnError) group = 'review'
  return {
    group,
    pending: pending.length,
    request: pending[0]?.public.kind ?? null,
    runState: run?.state ?? null,
    issue,
    cancelCause: run?.state === 'interrupted' ? (run.cancelCause ?? null) : null,
    cancelReason: run?.state === 'interrupted' ? (formatErrorMessage(run.cancelReason, '') || null) : null,
    stopId: liveRun ? run.id : null,
  }
}

const MAX_RETRY_DELAY_MS = 600_000
const AGY_RETRY_LINE_RE = /Run:\s+attempt\s+(\d+)\s+failed\s+\((.+)\),\s+retrying\s+in\s+([0-9.a-z]+)\s*$/u
const STDERR_RETRY_RE = /(?:429|resource[_ ]exhausted|rate[_ -]?limit|too many requests).{0,160}(?:retry(?:ing)?(?:\s+in\s+([0-9.a-z]+))?|backoff)/iu

function parseGoDurationMs(raw) {
  if (typeof raw !== 'string' || !raw) return 0
  let total = 0
  let matched = false
  for (const match of raw.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h)/gu)) {
    const value = Number.parseFloat(match[1])
    if (!Number.isFinite(value) || value < 0) continue
    matched = true
    const unit = match[2]
    if (unit === 'ms') total += value
    else if (unit === 's') total += value * 1000
    else if (unit === 'm') total += value * 60_000
    else if (unit === 'h') total += value * 3_600_000
  }
  if (!matched) return 0
  return Math.min(MAX_RETRY_DELAY_MS, Math.max(0, Math.round(total)))
}

function summarizeRetryDetail(detail, status) {
  if (typeof detail !== 'string') return status ? `HTTP ${status}` : ''
  const clean = detail.replace(/\s+/gu, ' ').trim()
  if (!clean) return status ? `HTTP ${status}` : ''
  const colonIdx = clean.indexOf('): ')
  const body = colonIdx >= 0 ? clean.slice(colonIdx + 3).trim() : clean
  const concise = body.length > 140 ? `${body.slice(0, 139)}…` : body
  return concise || (status ? `HTTP ${status}` : '')
}

export function parseAgyRetryLine(line) {
  if (typeof line !== 'string' || !line.includes('retrying in ')) return null
  const match = AGY_RETRY_LINE_RE.exec(line)
  if (!match) return null
  const attempt = Number.parseInt(match[1], 10)
  if (!Number.isFinite(attempt) || attempt < 1) return null
  const rawDetail = match[2]
  const codeMatch = /(?:HTTP|\bcode)\s+(\d{3})\b/u.exec(rawDetail)
  const status = codeMatch ? Number.parseInt(codeMatch[1], 10) : null
  const isRateLimit = status === 429 || /ResourceExhausted|RESOURCE_EXHAUSTED|rate[_ -]?limit|quota/iu.test(rawDetail)
  return {
    attempt,
    status: Number.isFinite(status) ? status : null,
    kind: isRateLimit ? 'rate-limit' : 'transport',
    detail: summarizeRetryDetail(rawDetail, status),
    delayMs: parseGoDurationMs(match[3]),
  }
}

export function parseStderrRetryText(text, prevAttempt = 0) {
  if (typeof text !== 'string' || !text.trim()) return null
  let found = null
  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.trim()
    if (!line) continue
    const agyParsed = parseAgyRetryLine(line)
    if (agyParsed) {
      found = agyParsed
      continue
    }
    const match = STDERR_RETRY_RE.exec(line)
    if (!match) continue
    const attemptMatch = /attempt\s+(\d+)/iu.exec(line)
    const attempt = attemptMatch ? Number.parseInt(attemptMatch[1], 10) : (prevAttempt + 1)
    const codeMatch = /\b(429|500|502|503|504)\b/u.exec(line)
    const status = codeMatch ? Number.parseInt(codeMatch[1], 10) : null
    found = {
      attempt: Number.isFinite(attempt) && attempt >= 1 ? attempt : 1,
      status: Number.isFinite(status) ? status : 429,
      kind: 'rate-limit',
      detail: line.length > 140 ? `${line.slice(0, 139)}…` : line,
      delayMs: match[1] ? parseGoDurationMs(match[1]) : 0,
    }
  }
  return found
}
