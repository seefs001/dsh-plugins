import { createHash } from 'node:crypto'
import { basename, dirname, join, relative, sep } from 'node:path'

const MAX_TRACKED_READS = 256
const MAX_FIND_PATHS = 2048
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

function containsText(content, text) {
  return content?.some(block => block.type === 'text' && block.text.includes(text))
}

function isCallStillInContext(session, callId, text) {
  if (!callId || typeof session.deriveMessages !== 'function') return false
  const result = session.deriveMessages().findLast(message =>
    message.role === 'tool' && message.source?.kind === 'tool' && message.source.callId === callId,
  )
  return containsText(result?.content, text)
}

function isInInstructions(session, state, text) {
  if (typeof session.deriveMessages !== 'function') return false
  const generation = session.surface?.contentGeneration
  const size = session.surface?.nodes?.length
  if (generation === undefined || generation !== state.instructionGeneration) {
    state.instructions.clear()
    state.instructionGeneration = generation
    state.instructionCursor = 0
    state.surfaceSize = undefined
  }
  if (size === undefined || size !== state.surfaceSize) {
    const messages = session.deriveMessages()
    for (let i = state.instructionCursor; i < messages.length; i += 1) {
      const message = messages[i]
      if (message.role !== 'user' || message.source?.kind !== 'agent-instructions') continue
      for (const change of message.source.changes ?? []) {
        if (change.action === 'remove') state.instructions.delete(change.scope)
        else if (change.action === 'set' || change.action === 'replace') {
          state.instructions.set(change.scope, { digest: change.digest, content: message.content })
        }
      }
    }
    state.instructionCursor = messages.length
    state.surfaceSize = size
  }
  if (!state.instructions.size) return false
  const digest = sha1(text)
  for (const instruction of state.instructions.values()) {
    if (instruction.digest === digest && containsText(instruction.content, text)) return true
  }
  return false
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
        instructions: new Map(),
        instructionCursor: 0,
        surfaceSize: undefined,
      }
      this.sessions.set(session, state)
    }
    return state
  }

  observeFind(session, cwd, basePath, paths) {
    if (!session || !paths.length) return
    const state = this.stateOf(session)
    if (state.findCwd !== cwd) {
      state.findCwd = cwd
      state.findRoots = new Map()
    }
    const roots = state.findRoots
    for (const path of paths) {
      if (path.endsWith('/') || path.startsWith('../') || path.length > 4096) continue
      const previous = roots.get(path)
      roots.delete(path)
      roots.set(path, previous === undefined || previous === basePath ? basePath : null)
      if (roots.size > MAX_FIND_PATHS) roots.delete(roots.keys().next().value)
    }
  }

  async missingReadHint(session, cwd, target, access) {
    const state = this.sessions.get(session)
    const path = relative(cwd, target).split(sep).join('/')
    const base = state?.findCwd === cwd ? state.findRoots.get(path) : undefined
    if (base === null) return
    if (base && base !== cwd) {
      const candidate = join(base, path)
      if (candidate === target) return
      await access(candidate)
      return `Try ${JSON.stringify(relative(cwd, candidate))} (includes the earlier find search directory).`
    }

    const dir = dirname(target)
    const inSrc = basename(dir) === 'src'
    if (inSrc ? !target.endsWith('.js') : basename(target) !== 'index.js') return
    const pkg = inSrc ? dirname(dir) : dir
    if (basename(dirname(pkg)) !== 'packages') return
    const entry = join(pkg, 'lib', 'index.js')
    await access(entry)
    return `Found ${JSON.stringify(relative(cwd, entry))}. Check package.json to confirm the package entry point.`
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

    if (normalizedOffset === 1 && !truncated && isInInstructions(session, state, text)) {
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

    const key = `${path}\0${normalizedOffset}\0${normalizedLimit ?? ''}`
    const digest = sha256(text)
    const prev = state.reads.get(key)
    const generation = session.surface?.contentGeneration
    const repeated = prev?.digest === digest && (rootCallId
      ? prev.generation === generation
      : isCallStillInContext(session, prev.callId, text))
    if (repeated) {
      prev.generation = generation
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
        suppressBody: !rootCallId && text.length >= MIN_SUPPRESS_CHARS,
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
      generation,
      count: 1,
      callId: rootCallId ? null : (callId ?? null),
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

export function formatBatchRepeatNote(hits) {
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
  return `Unchanged reads: ${items.join(', ')}${extra}. Reuse visible output or store()/load().`
}
