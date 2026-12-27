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
