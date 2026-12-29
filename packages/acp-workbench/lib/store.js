const CHUNK_SIZE = 64
const FLUSH_DEBOUNCE_MS = 2500
const MAX_DIFF_PAIR_CHARS = 32 * 1024
const MAX_DIFF_SIDE_CHARS = 32 * 1024
const MAX_NEW_TEXT_CHARS = 64 * 1024
const MAX_TOOL_TEXT_CHARS = 8 * 1024
const MAX_TOOL_FIELD_CHARS = 4 * 1024
const MAX_TOOL_TITLE_CHARS = 512
const MAX_DUP_RAW_OUTPUT_CHARS = 1024
const MAX_EVENT_BYTES = 16 * 1024
const MAX_EVENT_DATA_BYTES = MAX_EVENT_BYTES - 160
const MAX_COMPACT_DEPTH = 6
const DIFF_CONTEXT_LINES = 5
const DEFAULT_CHUNK_RETENTION_DAYS = 14
const DEFAULT_ARCHIVED_CHUNK_RETENTION_DAYS = 7
const DEFAULT_SESSION_RETENTION_DAYS = 30
const DEFAULT_MAX_CHUNK_BYTES = 16 * 1024 * 1024
const DAY_MS = 24 * 60 * 60 * 1000
const TERMINAL_TOOL_STATUS = new Set(['completed', 'failed', 'cancelled', 'canceled'])
const TURN_BOUNDARY_TYPES = new Set(['user-message', 'turn-result', 'turn-error', 'lifecycle'])
const ACTIVE_SESSION_STATES = new Set(['starting', 'idle', 'running', 'waiting', 'canceling'])

function truncateText(text, limit) {
  if (typeof text !== 'string' || text.length <= limit) return text
  const omitted = text.length - limit
  return `${text.slice(0, limit)}\n… [truncated ${omitted} chars]`
}

function compactValue(value, limit, depth = 0, maxArrayItems = Infinity) {
  if (typeof value === 'string') return truncateText(value, limit)
  if (!value || typeof value !== 'object' || depth >= MAX_COMPACT_DEPTH) return value
  if (Array.isArray(value)) {
    const truncated = value.length > maxArrayItems
    const source = truncated ? value.slice(0, maxArrayItems) : value
    let changed = truncated
    const next = source.map(item => {
      const compacted = compactValue(item, limit, depth + 1, maxArrayItems)
      if (compacted !== item) changed = true
      return compacted
    })
    return changed ? next : value
  }
  let changed = false
  const next = {}
  for (const [k, v] of Object.entries(value)) {
    const compacted = compactValue(v, limit, depth + 1, maxArrayItems)
    if (compacted !== v) changed = true
    next[k] = compacted
  }
  return changed ? next : value
}

function compactDiffWindow(oldText, newText) {
  if (oldText.length + newText.length <= MAX_DIFF_PAIR_CHARS) return { oldText, newText }
  const oldLines = oldText.split('\n')
  const newLines = newText.split('\n')
  const minLen = Math.min(oldLines.length, newLines.length)
  let prefix = 0
  while (prefix < minLen && oldLines[prefix] === newLines[prefix]) prefix++
  let suffix = 0
  while (
    suffix < minLen - prefix
    && oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) suffix++
  const start = Math.max(0, prefix - DIFF_CONTEXT_LINES)
  const oldEnd = Math.min(oldLines.length, oldLines.length - suffix + DIFF_CONTEXT_LINES)
  const newEnd = Math.min(newLines.length, newLines.length - suffix + DIFF_CONTEXT_LINES)
  const trimmedOld = oldLines.slice(start, oldEnd).join('\n')
  const trimmedNew = newLines.slice(start, newEnd).join('\n')
  return {
    oldText: truncateText(trimmedOld, MAX_DIFF_SIDE_CHARS),
    newText: truncateText(trimmedNew, MAX_DIFF_SIDE_CHARS),
  }
}

function compactDiffBlock(item) {
  if (!item || typeof item !== 'object' || item.type !== 'diff') return item
  const hasOld = typeof item.oldText === 'string'
  const hasNew = typeof item.newText === 'string'
  if (hasOld && hasNew && item.oldText.length + item.newText.length > MAX_DIFF_PAIR_CHARS) {
    const compacted = compactDiffWindow(item.oldText, item.newText)
    return { ...item, ...compacted, compacted: true }
  }
  if (!hasOld && hasNew && item.newText.length > MAX_NEW_TEXT_CHARS) {
    return { ...item, newText: truncateText(item.newText, MAX_NEW_TEXT_CHARS), compacted: true }
  }
  if (hasOld && !hasNew && item.oldText.length > MAX_NEW_TEXT_CHARS) {
    return { ...item, oldText: truncateText(item.oldText, MAX_NEW_TEXT_CHARS), compacted: true }
  }
  return item
}

function compactContentItem(item) {
  if (!item || typeof item !== 'object') return item
  if (item.type === 'diff') return compactDiffBlock(item)
  if (item.type === 'content' && typeof item.content?.text === 'string' && item.content.text.length > MAX_TOOL_TEXT_CHARS) {
    return {
      ...item,
      content: { ...item.content, text: truncateText(item.content.text, MAX_TOOL_TEXT_CHARS) },
      compacted: true,
    }
  }
  if (typeof item.text === 'string' && item.text.length > MAX_TOOL_TEXT_CHARS) {
    return { ...item, text: truncateText(item.text, MAX_TOOL_TEXT_CHARS), compacted: true }
  }
  return item
}

function hasToolTextContent(content) {
  if (!Array.isArray(content)) return false
  return content.some(item => (
    (item?.type === 'content' && typeof item.content?.text === 'string' && item.content.text.length > 0)
    || (typeof item?.text === 'string' && item.text.length > 0)
  ))
}

function isStructuredOutput(update, rawOutput) {
  if (!rawOutput || typeof rawOutput !== 'object') return false
  if (rawOutput.call_id === update.toolCallId && rawOutput.changes) return true
  if (Array.isArray(rawOutput.results) || Array.isArray(rawOutput.sources) || Array.isArray(rawOutput.urls)) return true
  return false
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function shouldKeepRawInput(update) {
  const raw = update?.rawInput
  if (!isPlainObject(raw)) return false
  return raw.call_id === update.toolCallId && (Boolean(raw.changes) || Array.isArray(raw.parsed_cmd))
}

function shrinkUpdateForBudget(update, textLimit) {
  const next = {}
  for (const key of ['sessionUpdate', 'toolCallId', 'status', 'name', 'kind', 'compactionId', 'planId', 'used', 'size']) {
    if (update[key] !== undefined) next[key] = update[key]
  }
  if (typeof update.title === 'string') next.title = truncateText(update.title, Math.min(MAX_TOOL_TITLE_CHARS, textLimit))
  if (Array.isArray(update.locations)) next.locations = compactValue(update.locations.slice(0, 16), Math.min(512, textLimit))
  if (Array.isArray(update.content)) {
    next.content = update.content.slice(0, 12).map(item => {
      if (!isPlainObject(item)) return compactValue(item, textLimit)
      if (item.type === 'diff') {
        return {
          ...item,
          ...(typeof item.oldText === 'string' ? { oldText: truncateText(item.oldText, textLimit) } : {}),
          ...(typeof item.newText === 'string' ? { newText: truncateText(item.newText, textLimit) } : {}),
          compacted: true,
        }
      }
      if (item.type === 'content' && typeof item.content?.text === 'string') {
        return { ...item, content: { ...item.content, text: truncateText(item.content.text, textLimit) }, compacted: true }
      }
      if (typeof item.text === 'string') {
        return { ...item, text: truncateText(item.text, textLimit), compacted: true }
      }
      return compactValue(item, textLimit, 0, 16)
    })
  } else if (update.content !== undefined) {
    next.content = compactValue(update.content, textLimit, 0, 16)
  }
  for (const field of ['args', 'rawInput', 'rawOutput', 'result', 'plan', 'summary', 'error']) {
    if (update[field] !== undefined) next[field] = compactValue(update[field], Math.min(1024, textLimit), 0, 16)
  }
  if (isPlainObject(update._meta)) {
    const meta = {}
    for (const [k, v] of Object.entries(update._meta)) {
      if (k === 'terminal_output' || k === 'terminal_output_delta') continue
      meta[k] = compactValue(v, Math.min(512, textLimit), 0, 8)
    }
    if (Object.keys(meta).length > 0) next._meta = meta
  }
  next.compacted = true
  return next
}

function minimalFallbackData(type, data) {
  if (type === 'notification' && data?.method === 'session/update' && isPlainObject(data.params?.update)) {
    const update = data.params.update
    const slim = { compacted: true }
    for (const key of ['sessionUpdate', 'toolCallId', 'status', 'name', 'kind', 'compactionId', 'planId']) {
      if (typeof update[key] === 'string' && update[key]) slim[key] = update[key].slice(0, 256)
    }
    if (typeof update.title === 'string') slim.title = truncateText(update.title, 256)
    return {
      method: data.method,
      params: {
        ...(typeof data.params.sessionId === 'string' ? { sessionId: data.params.sessionId } : {}),
        update: slim,
      },
    }
  }
  if (!isPlainObject(data)) return truncateText(String(data ?? ''), 2048)
  const slim = { compacted: true }
  for (const key of ['turnId', 'id', 'kind', 'state', 'reason', 'stopReason', 'code', 'method']) {
    if (typeof data[key] === 'string' || typeof data[key] === 'number' || typeof data[key] === 'boolean') {
      slim[key] = typeof data[key] === 'string' ? data[key].slice(0, 256) : data[key]
    }
  }
  for (const key of ['text', 'message']) {
    if (typeof data[key] === 'string') slim[key] = truncateText(data[key], 2048)
  }
  return slim
}

function enforceEventByteCap(type, data) {
  const rawJson = JSON.stringify(data)
  if (rawJson === undefined || Buffer.byteLength(rawJson, 'utf8') <= MAX_EVENT_DATA_BYTES) return data
  let candidate = data
  if (type === 'notification' && data?.method === 'session/update' && isPlainObject(data.params?.update)) {
    for (const textLimit of [2048, 512]) {
      candidate = {
        ...data,
        params: {
          ...data.params,
          update: shrinkUpdateForBudget(data.params.update, textLimit),
        },
      }
      if (Buffer.byteLength(JSON.stringify(candidate), 'utf8') <= MAX_EVENT_DATA_BYTES) return candidate
    }
  }
  for (const [strLimit, arrayLimit] of [[2048, 32], [512, 16], [128, 8]]) {
    const next = compactValue(candidate, strLimit, 0, arrayLimit)
    if (Buffer.byteLength(JSON.stringify(next), 'utf8') <= MAX_EVENT_DATA_BYTES) return next
    candidate = next
  }
  return minimalFallbackData(type, data)
}

function compactEventData(type, clonedData) {
  let result = clonedData
  if (type === 'notification' && clonedData?.method === 'session/update') {
    const update = clonedData.params?.update
    if (update) {
      if (update.sessionUpdate === 'available_commands_update' && Array.isArray(update.availableCommands)) {
        const slim = update.availableCommands.map(cmd => (cmd && typeof cmd === 'object' ? { name: cmd.name } : cmd))
        result = {
          ...clonedData,
          params: {
            ...clonedData.params,
            update: { ...update, availableCommands: slim },
          },
        }
      } else if (update.sessionUpdate === 'tool_call_update' || update.sessionUpdate === 'tool_call') {
        let nextUpdate = update
        let changed = false
        if (typeof update.title === 'string' && update.title.length > MAX_TOOL_TITLE_CHARS) {
          nextUpdate = { ...nextUpdate, title: truncateText(update.title, MAX_TOOL_TITLE_CHARS) }
          changed = true
        }
        if (Array.isArray(update.content)) {
          let contentChanged = false
          const nextContent = update.content.map(item => {
            const compacted = compactContentItem(item)
            if (compacted !== item) contentChanged = true
            return compacted
          })
          if (contentChanged) {
            nextUpdate = { ...nextUpdate, content: nextContent }
            changed = true
          }
        }
        const hasStructuredArgs = isPlainObject(nextUpdate.args) && Object.keys(nextUpdate.args).length > 0
        const dropRawInput = hasStructuredArgs && Object.hasOwn(nextUpdate, 'rawInput') && !shouldKeepRawInput(nextUpdate)
        if (dropRawInput) {
          const { rawInput: _omitted, ...rest } = nextUpdate
          nextUpdate = rest
          changed = true
        }
        const hasContentText = hasToolTextContent(nextUpdate.content)
        for (const field of ['args', 'rawInput', 'rawOutput', 'result']) {
          if (field === 'rawInput' && dropRawInput) continue
          if (nextUpdate[field] === undefined) continue
          const limit = field === 'rawOutput' && hasContentText && !isStructuredOutput(nextUpdate, nextUpdate.rawOutput)
            ? MAX_DUP_RAW_OUTPUT_CHARS
            : MAX_TOOL_FIELD_CHARS
          const compacted = compactValue(nextUpdate[field], limit)
          if (compacted !== nextUpdate[field]) {
            nextUpdate = { ...nextUpdate, [field]: compacted }
            changed = true
          }
        }
        if (changed) {
          result = {
            ...clonedData,
            params: {
              ...clonedData.params,
              update: nextUpdate,
            },
          }
        }
      }
    }
  }
  return enforceEventByteCap(type, result)
}

function toolCallUpdateInfo(event) {
  if (event?.type !== 'notification' || event.data?.method !== 'session/update') return null
  const update = event.data.params?.update
  if (update?.sessionUpdate !== 'tool_call_update' || typeof update.toolCallId !== 'string' || !update.toolCallId) return null
  return {
    callId: update.toolCallId,
    update,
    terminal: TERMINAL_TOOL_STATUS.has(update.status),
  }
}

function hasDiffBlock(content) {
  return Array.isArray(content) && content.some(item => item?.type === 'diff' && (typeof item.newText === 'string' || typeof item.oldText === 'string'))
}

function mergeSupersededToolEvent(olderEvent, newerEvent) {
  const prev = olderEvent.data.params.update
  const next = newerEvent.data.params.update
  const merged = { ...prev }
  for (const [key, value] of Object.entries(next)) {
    if (value !== undefined && value !== null) merged[key] = value
  }
  if (typeof prev.title === 'string' && prev.title.trim() && (typeof next.title !== 'string' || !next.title.trim())) {
    merged.title = prev.title
  }
  if (Array.isArray(prev.locations) && prev.locations.length > 0 && (!Array.isArray(next.locations) || next.locations.length === 0)) {
    merged.locations = prev.locations
  }
  if (isPlainObject(prev._meta) && isPlainObject(next._meta)) {
    merged._meta = { ...prev._meta, ...next._meta }
  }
  if (Array.isArray(prev.content) && prev.content.length > 0) {
    if (!Array.isArray(next.content) || next.content.length === 0) {
      merged.content = prev.content
    } else if (hasDiffBlock(prev.content) && !hasDiffBlock(next.content)) {
      const prevDiffs = prev.content.filter(item => item?.type === 'diff' && (typeof item.newText === 'string' || typeof item.oldText === 'string'))
      merged.content = [...prevDiffs, ...next.content]
    }
  }
  if (isPlainObject(merged.args) && Object.keys(merged.args).length > 0 && Object.hasOwn(merged, 'rawInput') && !shouldKeepRawInput(merged)) {
    delete merged.rawInput
  }
  const mergedData = enforceEventByteCap('notification', {
    ...newerEvent.data,
    params: {
      ...newerEvent.data.params,
      update: merged,
    },
  })
  return { ...newerEvent, data: mergedData }
}

function unpackChunkEvents(chunk) {
  if (!chunk || typeof chunk !== 'object') return []
  if (typeof chunk.packed === 'string') {
    try {
      const parsed = JSON.parse(chunk.packed)
      if (Array.isArray(parsed)) return parsed
    } catch {}
  }
  return Array.isArray(chunk.events) ? chunk.events : []
}

function chunkLastSeq(chunk) {
  if (!chunk || typeof chunk !== 'object') return 0
  if (Number.isInteger(chunk.lastSeq) && chunk.lastSeq >= 0) return chunk.lastSeq
  const events = unpackChunkEvents(chunk)
  return events.at(-1)?.seq ?? 0
}

function chunkStoredBytes(chunk) {
  if (typeof chunk?.packed === 'string') return Buffer.byteLength(chunk.packed, 'utf8') + 64
  return Buffer.byteLength(JSON.stringify(chunk), 'utf8')
}

function diffUpdateCallId(event) {
  if (event?.type !== 'notification' || event.data?.method !== 'session/update') return null
  const update = event.data.params?.update
  if (update?.sessionUpdate !== 'tool_call_update' || typeof update.toolCallId !== 'string' || !update.toolCallId) return null
  if (!Array.isArray(update.content) || !update.content.some(item => item?.type === 'diff' && (typeof item.newText === 'string' || typeof item.oldText === 'string'))) return null
  return update.toolCallId
}

function elideSupersededDiff(event) {
  const update = event.data.params.update
  const nextContent = update.content.map(item => (
    item?.type === 'diff' && (typeof item.newText === 'string' || typeof item.oldText === 'string')
      ? { type: 'diff', ...(item.path === undefined ? {} : { path: item.path }), superseded: true }
      : item
  ))
  return {
    ...event,
    data: {
      ...event.data,
      params: {
        ...event.data.params,
        update: { ...update, content: nextContent },
      },
    },
  }
}

const schema = check => ({
  parse(value) { if (!check(value)) throw new Error('Invalid ACP workbench storage record'); return value },
  safeParse(value) { try { return { success: true, data: this.parse(value) } } catch (error) { return { success: false, error } } },
})
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
export const DOMAIN_SPEC = {
  name: 'acp_workbench', version: 1, layout: 'per-record', compact: true,
  global: { schema: schema(v => object(v) && typeof v.initialized === 'boolean'), initial: { initialized: false } },
  tables: {
    checkout_links: { valueSchema: schema(v => object(v) && ['workspaceId', 'sessionId', 'ownerId', 'path', 'branch', 'baseCommit', 'repositoryRoot', 'marker'].every(k => typeof v[k] === 'string') && typeof v.ready === 'boolean') },
    scripts: { valueSchema: schema(v => object(v) && typeof v.terminalId === 'string' && typeof v.key === 'string' && typeof v.sessionId === 'string') },
    providers: { valueSchema: schema(v => object(v) && typeof v.id === 'string' && typeof v.command === 'string' && Array.isArray(v.args)) },
    sessions: { valueSchema: schema(v => object(v) && typeof v.id === 'string' && typeof v.cwd === 'string' && typeof v.providerId === 'string') },
    chunks: { valueSchema: schema(v => object(v) && typeof v.sessionId === 'string' && Array.isArray(v.events)) },
  },
}

function chunkSessionIdFromKey(key) {
  if (typeof key !== 'string') return ''
  const idx = key.lastIndexOf('_')
  return idx > 0 ? key.slice(0, idx) : ''
}

export function createChunkIndexLoader() {
  const index = new Map()
  const sessions = new Map()
  const providers = new Map()
  return {
    index,
    sessions,
    providers,
    onRecordLoaded(table, key, value) {
      if (!value) return
      if (table === 'sessions') {
        sessions.set(key, structuredClone(value))
        return
      }
      if (table === 'providers') {
        providers.set(key, structuredClone(value))
        return
      }
      if (table !== 'chunks') return
      const sessionId = typeof value.sessionId === 'string' && value.sessionId
        ? value.sessionId
        : chunkSessionIdFromKey(key)
      index.set(key, {
        sessionId,
        bytes: chunkStoredBytes(value),
        lastSeq: chunkLastSeq(value),
        updatedAt: Date.now(),
      })
    },
  }
}

export class WorkbenchStore {
  constructor(domain, onError, onProviderChange = null, initialChunkIndex = null) {
    this.domain = domain
    this.onError = onError
    this.onProviderChange = typeof onProviderChange === 'function' ? onProviderChange : null
    const preloaded = initialChunkIndex instanceof Map
      ? { index: initialChunkIndex, sessions: null, providers: null }
      : (initialChunkIndex && typeof initialChunkIndex === 'object' ? initialChunkIndex : null)
    const sessionsTable = domain.table('sessions')
    const providersTable = domain.table('providers')
    const chunksTable = domain.table('chunks')
    const canUsePreloaded = (map, table) => map instanceof Map && (typeof table.size !== 'number' || map.size === table.size)
    this.sessions = canUsePreloaded(preloaded?.sessions, sessionsTable)
      ? preloaded.sessions
      : new Map([...sessionsTable.entries()].map(([key, value]) => [key, structuredClone(value)]))
    this.providers = canUsePreloaded(preloaded?.providers, providersTable)
      ? preloaded.providers
      : new Map([...providersTable.entries()].map(([key, value]) => [key, structuredClone(value)]))
    this.nativeBySession = new Map()
    this.nativeByRoot = new Map()
    this.dirty = new Map()
    this.dirtySessions = new Set()
    this.chunks = new Map()
    const hasPreloadedChunks = canUsePreloaded(preloaded?.index, chunksTable)
    this.chunkIndex = hasPreloadedChunks ? preloaded.index : new Map()
    this.tail = Promise.resolve()
    this.failure = null
    for (const session of this.sessions.values()) this.indexNativeSession(session)
    if (!hasPreloadedChunks) {
      for (const [key, chunk] of chunksTable.entries()) {
        if (!chunk) continue
        const sessionId = typeof chunk.sessionId === 'string' && chunk.sessionId
          ? chunk.sessionId
          : chunkSessionIdFromKey(key)
        this.chunkIndex.set(key, {
          sessionId,
          bytes: chunkStoredBytes(chunk),
          lastSeq: chunkLastSeq(chunk),
          updatedAt: Date.now(),
        })
      }
    }
    for (const meta of this.chunkIndex.values()) {
      const session = this.sessions.get(meta.sessionId)
      if (session) session.eventSeq = Math.max(session.eventSeq ?? 0, meta.lastSeq ?? 0)
    }
  }

  assertWritable() {
    if (this.failure) throw new Error(`ACP history could not be saved: ${this.failure.message}`)
  }

  enqueue(operation) {
    const task = this.tail.then(async () => {
      const value = await operation()
      this.failure = null
      return value
    })
    this.tail = task.then(() => {}, error => {
      this.failure = error
      this.onError?.(error)
    })
    return task
  }

  async saveProvider(provider) {
    const copy = structuredClone(provider)
    await this.enqueue(() => this.domain.table('providers').put(copy.id, copy))
    this.providers.set(copy.id, copy)
    this.onProviderChange?.(copy.id, copy)
  }

  async removeProvider(id) {
    await this.enqueue(() => this.domain.table('providers').delete(id))
    this.providers.delete(id)
    this.onProviderChange?.(id, null)
  }

  indexNativeSession(session) {
    const native = session?.native
    if (!native) return
    if (typeof native.sessionId === 'string' && native.sessionId) {
      let bucket = this.nativeBySession.get(native.sessionId)
      if (!bucket) { bucket = new Set(); this.nativeBySession.set(native.sessionId, bucket) }
      bucket.add(session.id)
    }
    if (typeof native.rootSessionId === 'string' && native.rootSessionId) {
      let bucket = this.nativeByRoot.get(native.rootSessionId)
      if (!bucket) { bucket = new Set(); this.nativeByRoot.set(native.rootSessionId, bucket) }
      bucket.add(session.id)
    }
  }

  unindexNativeSession(session) {
    const native = session?.native
    if (!native) return
    if (typeof native.sessionId === 'string' && native.sessionId) {
      const bucket = this.nativeBySession.get(native.sessionId)
      if (bucket) {
        bucket.delete(session.id)
        if (bucket.size === 0) this.nativeBySession.delete(native.sessionId)
      }
    }
    if (typeof native.rootSessionId === 'string' && native.rootSessionId) {
      const bucket = this.nativeByRoot.get(native.rootSessionId)
      if (bucket) {
        bucket.delete(session.id)
        if (bucket.size === 0) this.nativeByRoot.delete(native.rootSessionId)
      }
    }
  }

  nativeSessions(sessionId, includeChildren = true) {
    const own = this.nativeBySession.get(sessionId)
    const rooted = includeChildren ? this.nativeByRoot.get(sessionId) : null
    if (!own?.size && !rooted?.size) return []
    const result = []
    const seen = new Set()
    if (own) {
      for (const id of own) {
        const session = this.sessions.get(id)
        if (session?.native?.sessionId === sessionId) { seen.add(id); result.push(session) }
      }
    }
    if (rooted) {
      for (const id of rooted) {
        if (seen.has(id)) continue
        const session = this.sessions.get(id)
        if (session?.native?.rootSessionId === sessionId) { seen.add(id); result.push(session) }
      }
    }
    return result
  }

  async saveSession(session) {
    this.dirtySessions.delete(session.id)
    const copy = structuredClone(session)
    await this.enqueue(() => this.domain.table('sessions').put(copy.id, copy))
    this.sessions.set(session.id, session)
    this.indexNativeSession(session)
  }

  scheduleSaveSession(session) {
    this.sessions.set(session.id, session)
    this.indexNativeSession(session)
    this.dirtySessions.add(session.id)
    if (!this.timer) {
      this.timer = setTimeout(() => { this.flush().catch(() => {}) }, FLUSH_DEBOUNCE_MS)
      this.timer.unref?.()
    }
  }

  append(session, type, data) {
    this.assertWritable()
    const seq = (session.eventSeq ?? 0) + 1
    const key = `${session.id}_${Math.floor((seq - 1) / CHUNK_SIZE)}`
    let chunk = this.chunks.get(key)
    if (!chunk) {
      const stored = this.domain.table('chunks').get(key)
      chunk = stored ? { sessionId: stored.sessionId, events: structuredClone(unpackChunkEvents(stored)) } : { sessionId: session.id, events: [] }
      this.chunks.set(key, chunk)
    }
    this.dirty.set(key, chunk)
    const at = new Date().toISOString()
    const cloned = structuredClone(data)
    const liveEvent = { seq, at, type, data: cloned }
    const compactedData = compactEventData(type, cloned)
    let persistedEvent = compactedData === cloned ? liveEvent : { seq, at, type, data: compactedData }
    const nextInfo = toolCallUpdateInfo(persistedEvent)
    const hasDiff = diffUpdateCallId(persistedEvent) !== null
    if (nextInfo) {
      let crossedBoundary = false
      for (let i = chunk.events.length - 1; i >= 0; i--) {
        const existing = chunk.events[i]
        if (TURN_BOUNDARY_TYPES.has(existing?.type)) crossedBoundary = true
        const prevInfo = toolCallUpdateInfo(existing)
        if (!prevInfo || prevInfo.callId !== nextInfo.callId) continue
        if (!crossedBoundary && !prevInfo.terminal) {
          persistedEvent = mergeSupersededToolEvent(existing, persistedEvent)
          chunk.events.splice(i, 1)
        } else if (hasDiff && diffUpdateCallId(existing) === nextInfo.callId) {
          chunk.events[i] = elideSupersededDiff(existing)
        }
      }
    }
    chunk.events.push(persistedEvent)
    session.eventSeq = seq
    session.updatedAt = at
    if (!this.timer) {
      this.timer = setTimeout(() => { this.flush().catch(() => {}) }, FLUSH_DEBOUNCE_MS)
      this.timer.unref?.()
    }
    return liveEvent
  }

  async flush() {
    clearTimeout(this.timer)
    this.timer = undefined
    if (this.dirty.size === 0 && this.dirtySessions.size === 0) return this.tail
    const pendingDirty = [...this.dirty]
    const pendingSessionIds = [...this.dirtySessions]
    const chunks = pendingDirty.map(([key, chunk]) => {
      const events = chunk.events.slice()
      const packed = JSON.stringify(events)
      const bytes = Buffer.byteLength(packed, 'utf8') + 64
      const lastSeq = events.at(-1)?.seq ?? 0
      return [key, { sessionId: chunk.sessionId, events: [], lastSeq, packed }, bytes]
    })
    this.dirty.clear()
    this.dirtySessions.clear()
    const sessionIds = new Set([...chunks.map(([, c]) => c.sessionId), ...pendingSessionIds])
    const sessions = [...sessionIds].map(id => structuredClone(this.sessions.get(id))).filter(Boolean)
    return this.enqueue(async () => {
      try {
        for (const [key, chunk, bytes] of chunks) {
          await this.domain.table('chunks').put(key, chunk)
          this.chunkIndex.set(key, {
            sessionId: chunk.sessionId,
            bytes,
            lastSeq: chunk.lastSeq ?? 0,
            updatedAt: Date.now(),
          })
        }
        for (const session of sessions) {
          await this.domain.table('sessions').put(session.id, session)
          const live = this.sessions.get(session.id)
          if (live) this.indexNativeSession(live)
        }
      } catch (error) {
        for (const [key, chunk] of pendingDirty) {
          if (!this.dirty.has(key)) this.dirty.set(key, chunk)
        }
        for (const id of pendingSessionIds) this.dirtySessions.add(id)
        throw error
      }
      for (const [key, chunk] of chunks) {
        if (this.dirty.has(key)) continue
        const seq = this.sessions.get(chunk.sessionId)?.eventSeq ?? 0
        if (key !== `${chunk.sessionId}_${Math.floor(Math.max(0, seq - 1) / CHUNK_SIZE)}`) this.chunks.delete(key)
      }
    })
  }

  evictSessionCache(sessionId) {
    const prefix = `${sessionId}_`
    for (const key of this.chunks.keys()) {
      if (key.startsWith(prefix) && !this.dirty.has(key)) this.chunks.delete(key)
    }
  }

  events(session, after = 0, limit = 80) {
    const count = Math.min(200, Math.max(1, Math.trunc(limit)))
    const from = Math.max(0, Math.trunc(after))
    const result = []
    for (let index = Math.floor(from / CHUNK_SIZE); index <= Math.floor(((session.eventSeq ?? 0) - 1) / CHUNK_SIZE); index++) {
      const key = `${session.id}_${index}`
      const cached = this.chunks.get(key)
      const list = cached ? cached.events : unpackChunkEvents(this.domain.table('chunks').get(key))
      for (const event of list) {
        if (event.seq > from) result.push(event)
        if (result.length >= count) return { events: result, next: result.at(-1).seq, total: session.eventSeq, more: result.at(-1).seq < session.eventSeq }
      }
    }
    return { events: result, next: result.at(-1)?.seq ?? from, total: session.eventSeq ?? 0, more: false }
  }

  async deleteChunkKeys(keys) {
    if (!keys.length) return 0
    for (const key of keys) {
      this.dirty.delete(key)
      this.chunks.delete(key)
      this.chunkIndex.delete(key)
    }
    const table = this.domain.table('chunks')
    await this.enqueue(async () => {
      if (typeof table.deleteMany === 'function') {
        await table.deleteMany(keys)
        return
      }
      for (const key of keys) await table.delete(key)
    })
    return keys.length
  }

  async deleteSessionChunks(sessionId) {
    const prefix = `${sessionId}_`
    const table = this.domain.table('chunks')
    const keySet = new Set()
    if (typeof table.keys === 'function') {
      for (const key of table.keys()) {
        if (typeof key === 'string' && key.startsWith(prefix) && chunkSessionIdFromKey(key) === sessionId) {
          keySet.add(key)
        }
      }
    }
    for (const [key, meta] of this.chunkIndex.entries()) {
      if (meta?.sessionId === sessionId) keySet.add(key)
    }
    for (const [key, chunk] of this.chunks.entries()) {
      if (chunk?.sessionId === sessionId) keySet.add(key)
    }
    for (const [key, chunk] of this.dirty.entries()) {
      if (chunk?.sessionId === sessionId) keySet.add(key)
    }
    return this.deleteChunkKeys([...keySet])
  }

  async pruneChunks({
    maxAgeDays = DEFAULT_CHUNK_RETENTION_DAYS,
    archivedMaxAgeDays = DEFAULT_ARCHIVED_CHUNK_RETENTION_DAYS,
    maxTotalBytes = DEFAULT_MAX_CHUNK_BYTES,
    activeSessionIds = new Set(),
    nowMs = Date.now(),
  } = {}) {
    if (maxAgeDays <= 0 && archivedMaxAgeDays <= 0 && maxTotalBytes <= 0) {
      return { deletedChunks: 0, deletedSessions: 0, freedBytes: 0 }
    }
    const groups = new Map()
    for (const [key, meta] of this.chunkIndex.entries()) {
      const sessionId = meta?.sessionId ?? ''
      let group = groups.get(sessionId)
      if (!group) {
        group = { sessionId, keys: [], bytes: 0 }
        groups.set(sessionId, group)
      }
      group.keys.push(key)
      group.bytes += meta?.bytes ?? 0
    }
    const keysToDelete = []
    let deletedSessions = 0
    let freedBytes = 0
    const remaining = []
    let remainingBytes = 0
    for (const group of groups.values()) {
      if (activeSessionIds.has(group.sessionId)) {
        remainingBytes += group.bytes
        continue
      }
      const session = this.sessions.get(group.sessionId)
      if (!session) {
        keysToDelete.push(...group.keys)
        deletedSessions += 1
        freedBytes += group.bytes
        continue
      }
      const archived = session.archived === true
      const stamp = Date.parse(archived ? (session.archivedAt ?? session.updatedAt ?? session.createdAt ?? '') : (session.updatedAt ?? session.createdAt ?? ''))
      const ageMs = Number.isFinite(stamp) ? Math.max(0, nowMs - stamp) : 0
      const limitDays = archived ? archivedMaxAgeDays : maxAgeDays
      if (limitDays > 0 && Number.isFinite(stamp) && ageMs >= limitDays * DAY_MS) {
        keysToDelete.push(...group.keys)
        deletedSessions += 1
        freedBytes += group.bytes
        continue
      }
      remaining.push({ ...group, archived, stamp: Number.isFinite(stamp) ? stamp : 0 })
      remainingBytes += group.bytes
    }
    if (maxTotalBytes > 0 && remainingBytes > maxTotalBytes) {
      remaining.sort((a, b) => (a.archived === b.archived ? a.stamp - b.stamp : a.archived ? -1 : 1))
      for (const group of remaining) {
        if (remainingBytes <= maxTotalBytes) break
        keysToDelete.push(...group.keys)
        deletedSessions += 1
        freedBytes += group.bytes
        remainingBytes -= group.bytes
      }
    }
    const deletedChunks = await this.deleteChunkKeys(keysToDelete)
    return { deletedChunks, deletedSessions, freedBytes }
  }

  async deleteSessionRecords(sessionIds) {
    const ids = [...new Set((Array.isArray(sessionIds) ? sessionIds : []).filter(id => typeof id === 'string' && id))]
    if (!ids.length) return { deletedSessions: 0, deletedChunks: 0 }
    const idSet = new Set(ids)
    const chunkKeySet = new Set()
    const chunksTable = this.domain.table('chunks')
    if (typeof chunksTable.keys === 'function') {
      for (const key of chunksTable.keys()) {
        if (typeof key === 'string' && idSet.has(chunkSessionIdFromKey(key))) chunkKeySet.add(key)
      }
    }
    for (const [key, meta] of this.chunkIndex.entries()) {
      if (idSet.has(meta?.sessionId)) chunkKeySet.add(key)
    }
    for (const [key, chunk] of this.chunks.entries()) {
      if (idSet.has(chunk?.sessionId)) chunkKeySet.add(key)
    }
    for (const [key, chunk] of this.dirty.entries()) {
      if (idSet.has(chunk?.sessionId)) chunkKeySet.add(key)
    }
    const deletedChunks = await this.deleteChunkKeys([...chunkKeySet])
    for (const id of ids) {
      const session = this.sessions.get(id)
      if (session) this.unindexNativeSession(session)
      this.sessions.delete(id)
      this.dirtySessions.delete(id)
    }
    const table = this.domain.table('sessions')
    await this.enqueue(async () => {
      if (typeof table.deleteMany === 'function') {
        await table.deleteMany(ids)
        return
      }
      for (const id of ids) await table.delete(id)
    })
    return { deletedSessions: ids.length, deletedChunks }
  }

  async pruneSessions({
    maxAgeDays = DEFAULT_SESSION_RETENTION_DAYS,
    activeSessionIds = new Set(),
    nowMs = Date.now(),
  } = {}) {
    if (maxAgeDays <= 0) return { deletedSessions: 0, deletedChunks: 0 }
    const staleIds = []
    for (const session of this.sessions.values()) {
      if (!session?.id) continue
      if (activeSessionIds.has(session.id) || this.dirtySessions.has(session.id)) continue
      if (ACTIVE_SESSION_STATES.has(session.state)) continue
      const archived = session.archived === true
      const stamp = Date.parse(archived ? (session.archivedAt ?? session.updatedAt ?? session.createdAt ?? '') : (session.updatedAt ?? session.createdAt ?? ''))
      if (!Number.isFinite(stamp)) continue
      if (Math.max(0, nowMs - stamp) >= maxAgeDays * DAY_MS) {
        staleIds.push(session.id)
      }
    }
    if (!staleIds.length) return { deletedSessions: 0, deletedChunks: 0 }
    return this.deleteSessionRecords(staleIds)
  }

  async close() {
    clearTimeout(this.timer)
    let failure
    try { await this.flush(); await this.tail } catch (error) { failure = error }
    await this.domain.close()
    if (failure) throw failure
  }
}
