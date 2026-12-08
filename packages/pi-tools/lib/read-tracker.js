import { createHash } from 'node:crypto'

const MAX_TRACKED_READS = 256
const MAX_DISPLAY_REPEATS = 5
const MIN_SUPPRESS_CHARS = 160

const sha256 = text => createHash('sha256').update(text).digest('hex')
const sha1 = text => createHash('sha1').update(text).digest('hex')

function countLines(text) {
  if (!text) return 0
  let count = 1
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) count += 1
  }
  return count
}

function measureContentTextChars(content) {
  if (!Array.isArray(content)) return 0
  let total = 0
  for (const block of content) {
    if (block?.type === 'text' && typeof block.text === 'string') total += block.text.length
  }
  return total
}

function isCallStillInContext(session, callId, textChars) {
  if (!callId) return false
  if (!session || typeof session.deriveMessages !== 'function') return true
  const minLiveChars = Math.max(64, Math.floor(textChars * 0.85))
  for (const message of session.deriveMessages()) {
    if (message?.role !== 'tool' || message?.source?.kind !== 'tool') continue
    if (message.source.callId !== callId) continue
    return measureContentTextChars(message.content) >= minLiveChars
  }
  return false
}

function instructionDigestsOf(session, state) {
  if (!session || typeof session.deriveMessages !== 'function') return new Map()
  const generation = session.surface?.contentGeneration ?? -1
  if (state.instructionGeneration === generation) return state.instructionDigests
  const digests = new Map()
  for (const message of session.deriveMessages()) {
    if (message.role !== 'user' || message.source?.kind !== 'agent-instructions') continue
    for (const change of message.source.changes ?? []) {
      if (change?.action === 'set' && typeof change.digest === 'string') {
        digests.set(change.digest, change.path || 'agent-instructions')
      } else if (change?.action === 'clear' && typeof change.digest === 'string') {
        digests.delete(change.digest)
      }
    }
  }
  state.instructionGeneration = generation
  state.instructionDigests = digests
  return digests
}

function formatSliceLabel(path, offset, limit) {
  if (offset === 1 && limit === undefined) return path
  if (limit === undefined) return `${path}:${offset}+`
  return `${path}:${offset}-${offset + limit - 1}`
}

export class ReadTracker {
  constructor() {
    this.sessions = new WeakMap()
    this.batches = new Map()
  }

  stateOf(session) {
    let state = this.sessions.get(session)
    if (!state) {
      state = {
        reads: new Map(),
        instructionGeneration: undefined,
        instructionDigests: new Map(),
      }
      this.sessions.set(session, state)
    }
    return state
  }

  beginBatch(rootCallId) {
    if (!rootCallId) return
    this.batches.set(rootCallId, [])
  }

  takeBatch(rootCallId) {
    if (!rootCallId) return []
    const items = this.batches.get(rootCallId) ?? []
    this.batches.delete(rootCallId)
    return items
  }

  invalidate(session, resolvedPath) {
    if (!session || !resolvedPath) return
    const state = this.sessions.get(session)
    if (!state) return
    const prefix = `${resolvedPath}\0`
    for (const key of state.reads.keys()) {
      if (key.startsWith(prefix)) state.reads.delete(key)
    }
  }

  observeRead(session, { path, displayPath, offset, limit, text, truncated, rootCallId, callId }) {
    if (!session || !path || typeof text !== 'string' || text.length === 0) return null
    const state = this.stateOf(session)
    const label = displayPath || path
    const normalizedOffset = Number.isInteger(offset) && offset >= 1 ? offset : 1
    const normalizedLimit = Number.isInteger(limit) && limit >= 1 ? limit : undefined
    const lines = countLines(text)

    if (normalizedOffset === 1 && !truncated) {
      const instructionDigests = instructionDigestsOf(session, state)
      if (instructionDigests.size > 0) {
        const instDigest = sha1(text.trim())
        if (instructionDigests.has(instDigest)) {
          const hit = {
            label,
            offset: normalizedOffset,
            limit: normalizedLimit,
            reason: 'agent-instructions',
            count: 1,
            chars: text.length,
            lines,
            suppressBody: !rootCallId && text.length >= MIN_SUPPRESS_CHARS,
          }
          if (rootCallId) this.batches.get(rootCallId)?.push(hit)
          return hit
        }
      }
    }

    const key = `${path}\0${normalizedOffset}\0${normalizedLimit ?? ''}`
    const digest = sha256(text)
    const prev = state.reads.get(key)
    if (prev && prev.digest === digest) {
      const stillInContext = !rootCallId && isCallStillInContext(session, prev.callId, prev.textChars)
      if (!rootCallId && !stillInContext) {
        prev.callId = callId ?? null
        prev.textChars = text.length
        prev.count = 1
        state.reads.delete(key)
        state.reads.set(key, prev)
        return null
      }
      prev.count += 1
      state.reads.delete(key)
      state.reads.set(key, prev)
      const hit = {
        label,
        offset: normalizedOffset,
        limit: normalizedLimit,
        reason: 'session',
        count: prev.count,
        chars: text.length,
        lines,
        suppressBody: stillInContext && text.length >= MIN_SUPPRESS_CHARS,
      }
      if (rootCallId) this.batches.get(rootCallId)?.push(hit)
      return hit
    }

    if (prev) state.reads.delete(key)
    else if (state.reads.size >= MAX_TRACKED_READS) {
      const oldest = state.reads.keys().next().value
      if (oldest !== undefined) state.reads.delete(oldest)
    }
    state.reads.set(key, {
      digest,
      count: 1,
      callId: rootCallId ? null : (callId ?? null),
      textChars: text.length,
    })
    return null
  }
}

export function formatDirectRepeatNote(hit) {
  if (!hit) return ''
  if (hit.reason === 'agent-instructions') {
    if (hit.suppressBody) {
      return `[Skipped duplicate read: ${hit.label} (${hit.lines} lines, ${hit.chars} chars) is identical to content already injected in agent instructions. Reuse existing context without re-reading.]`
    }
    return '[Note: identical to content already injected in agent instructions; reuse without re-reading.]'
  }
  if (hit.suppressBody) {
    const slice = formatSliceLabel(hit.label, hit.offset, hit.limit)
    return `[Unchanged since earlier read in this session (${hit.count}x): ${slice} (${hit.lines} lines, ${hit.chars} chars) is already in context. Reuse prior output or read a different offset/limit.]`
  }
  return `[Note: unchanged since an earlier read in this session (${hit.count}x); reuse prior output or store()/load() in codemode.]`
}

export function formatBatchRepeatNote(hits, storeKeys = []) {
  if (!Array.isArray(hits) || hits.length === 0) return ''
  const dedup = new Map()
  for (const hit of hits) {
    const id = formatSliceLabel(hit.label, hit.offset, hit.limit)
    const existing = dedup.get(id)
    if (!existing || hit.count > existing.count) dedup.set(id, hit)
  }
  const items = [...dedup.entries()].slice(0, MAX_DISPLAY_REPEATS).map(([id, hit]) =>
    hit.reason === 'agent-instructions' ? `${id} (already in agent-instructions)` : `${id} (${hit.count}x)`,
  )
  const extra = dedup.size > MAX_DISPLAY_REPEATS ? ` +${dedup.size - MAX_DISPLAY_REPEATS} more` : ''
  const storeHint = storeKeys.length > 0 ? ` Active store keys: ${storeKeys.slice(0, 12).join(', ')}.` : ''
  return `Note: repeated unchanged read(s): ${items.join(', ')}${extra}. Reuse prior output or store()/load() across codemode calls.${storeHint}`
}
