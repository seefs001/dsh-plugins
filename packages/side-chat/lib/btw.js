import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { chmod, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const MAX_THREADS = 64
const MAX_TURNS = 24
const MAX_QUESTION_CHARS = 32_000
const MAX_QUOTE_CHARS = 16_000
const MAX_BODY_BYTES = 128 * 1024
const roWriteQueues = new Map()

function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolve(custom) : join(homedir(), '.dsh')
}

function safeSegment(raw, fallback = 'unknown') {
  const cleaned = String(raw ?? '').trim().replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120)
  return cleaned || fallback
}

function isWithinDir(root, target) {
  if (typeof root !== 'string' || typeof target !== 'string' || root.includes('\0') || target.includes('\0')) return false
  const rel = relative(resolve(root), resolve(target))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

async function writeRoAtomic(targetPath, text) {
  const abs = resolve(targetPath)
  const dir = dirname(abs)
  await mkdir(dir, { recursive: true })
  const digest = createHash('sha256').update(text).digest('hex')
  try {
    const prev = await readFile(abs, 'utf8')
    if (createHash('sha256').update(prev).digest('hex') === digest) return
  } catch {}
  const tmp = join(dir, `.${basename(abs)}.tmp.${process.pid}.${randomBytes(3).toString('hex')}`)
  try {
    await writeFile(tmp, text, { encoding: 'utf8', mode: 0o444 })
    if (process.platform === 'win32') await chmod(abs, 0o644).catch(() => {})
    await rename(tmp, abs)
    await chmod(abs, 0o444).catch(() => {})
  } catch (error) {
    await unlink(tmp).catch(() => {})
    throw error
  }
}

function enqueueRoWrite(key, task) {
  const prev = roWriteQueues.get(key) ?? Promise.resolve()
  const run = prev.then(task).catch(() => {})
  roWriteQueues.set(key, run)
  run.finally(() => {
    if (roWriteQueues.get(key) === run) roWriteQueues.delete(key)
  })
  return run
}

function formatBtwThreadMarkdown(sessionId, thread) {
  const route = thread ? routeOf(thread.header) : null
  const updatedAt = thread && Number.isFinite(thread.updatedAt)
    ? new Date(thread.updatedAt).toISOString()
    : new Date().toISOString()
  const turns = Array.isArray(thread?.turns) ? thread.turns : []
  const lines = [
    '---',
    `sessionId: ${JSON.stringify(sessionId)}`,
    ...(route ? [`provider: ${JSON.stringify(route.provider)}`, `model: ${JSON.stringify(route.model)}`] : []),
    ...(route?.reasoningEffort ? [`reasoningEffort: ${JSON.stringify(route.reasoningEffort)}`] : []),
    ...(thread && Number.isFinite(thread.anchorSeq) ? [`anchorSeq: ${thread.anchorSeq}`] : []),
    `turnCount: ${turns.length}`,
    `updatedAt: ${JSON.stringify(updatedAt)}`,
    '---',
    '',
    '# /btw Side Chat Archive',
    '',
  ]
  if (turns.length === 0) {
    lines.push('_No active /btw turns._', '')
    return lines.join('\n')
  }
  turns.forEach((turn, idx) => {
    const stamp = Number.isFinite(turn.createdAt) ? new Date(turn.createdAt).toISOString() : ''
    lines.push(`## Turn ${idx + 1}${stamp ? ` (${stamp})` : ''}`, '')
    lines.push('### Question', '')
    if (typeof turn.quote === 'string' && turn.quote.trim() !== '') {
      for (const qLine of turn.quote.trim().split('\n')) lines.push(`> ${qLine}`)
      lines.push('')
    }
    lines.push(String(turn.question ?? '').trimEnd(), '')
    lines.push('### Answer', '')
    if (turn.reply) lines.push(turn.reply.trimEnd(), '')
    const notes = []
    if (turn.toolBlocked) notes.push('tool calls blocked in /btw')
    if (turn.truncated) notes.push('reply truncated at output token limit')
    if (notes.length > 0) lines.push(`_${notes.join('; ')}_`, '')
  })
  return `${lines.join('\n').trimEnd()}\n`
}

const BTW_REMINDER = [
  '<system-reminder>',
  'This is an ephemeral /btw side question from the user alongside the main conversation.',
  '- Answer directly and concisely from the existing conversation context only.',
  '- Do NOT call any tools, do NOT inspect or modify workspace files, and do NOT run commands. Tool execution is disabled for /btw.',
  '- If answering accurately requires reading additional files or running commands, state what is missing and stop.',
  '- Reply in the user\'s language.',
  '</system-reminder>',
].join('\n')

function sanitizeReminder(text) {
  return text.replace(/<\/system-reminder\s*>/gi, tag => `<\\${tag.slice(1)}`)
}

export function balancedPrefix(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return []
  let end = messages.length
  while (end > 0) {
    let toolStart = end
    while (toolStart > 0 && messages[toolStart - 1]?.role === 'tool') toolStart -= 1
    const toolCount = end - toolStart
    const prev = toolStart > 0 ? messages[toolStart - 1] : null
    if (prev?.role === 'assistant') {
      const calls = (prev.content ?? []).filter(block => block?.type === 'tool-call')
      if (calls.length > 0) {
        const answered = new Set()
        for (let i = toolStart; i < end; i += 1) {
          const id = messages[i]?.toolCallId
          if (typeof id === 'string' && id) answered.add(id)
        }
        const complete = calls.every(call => typeof call.id === 'string' && answered.has(call.id))
        if (complete) break
        end = toolStart - 1
        continue
      }
      if (toolCount > 0) {
        end = toolStart
        continue
      }
      break
    }
    if (toolCount > 0) {
      end = toolStart
      continue
    }
    break
  }
  return messages.slice(0, end)
}

export function buildBtwUserText(question, quote, isFirstTurn) {
  const parts = []
  if (isFirstTurn) parts.push(BTW_REMINDER)
  const cleanQuote = typeof quote === 'string' ? sanitizeReminder(quote.trim()) : ''
  if (cleanQuote) {
    parts.push(cleanQuote.split('\n').map(line => `> ${line}`).join('\n'))
  }
  parts.push(sanitizeReminder(question.trim()))
  return parts.join('\n\n')
}

export function formatCacheStats(usage) {
  if (!usage || typeof usage !== 'object') return null
  const input = Number.isFinite(usage.inputTokens) ? usage.inputTokens : 0
  const cacheRead = Number.isFinite(usage.cacheReadTokens) ? usage.cacheReadTokens : 0
  const cacheWrite = Number.isFinite(usage.cacheWriteTokens) ? usage.cacheWriteTokens : 0
  const output = Number.isFinite(usage.outputTokens) ? usage.outputTokens : 0
  const totalInput = input + cacheRead + cacheWrite
  const hitRatio = totalInput > 0 ? cacheRead / totalInput : null
  return {
    inputTokens: input,
    outputTokens: output,
    cacheReadTokens: cacheRead,
    cacheWriteTokens: cacheWrite,
    totalInputTokens: totalInput,
    hitRatio,
  }
}

export function validateText(value, label, max, required = true) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new Error(`${label} is required`)
    return ''
  }
  if (typeof value !== 'string') throw new Error(`${label} must be a string`)
  const trimmed = value.trim()
  if (required && !trimmed) throw new Error(`${label} is required`)
  if (trimmed.length > max) throw new Error(`${label} exceeds ${max} characters`)
  return trimmed
}

export async function readJsonBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.byteLength
    if (bytes > MAX_BODY_BYTES) throw new Error(`Request body exceeds ${MAX_BODY_BYTES} bytes`)
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw.trim()) return {}
  try {
    return JSON.parse(raw)
  } catch {
    throw new Error('Request body must be valid JSON')
  }
}

function publicTurn(turn) {
  return {
    id: turn.id,
    question: turn.question,
    quote: turn.quote,
    reply: turn.reply,
    reasoning: turn.reasoning,
    usage: turn.usage,
    cache: formatCacheStats(turn.usage),
    toolBlocked: turn.toolBlocked,
    truncated: turn.truncated === true,
    createdAt: turn.createdAt,
  }
}

function routeOf(header) {
  const config = header?.config
  if (!config) return null
  return {
    provider: config.provider,
    model: config.model,
    ...(config.reasoningEffort !== undefined ? { reasoningEffort: config.reasoningEffort } : {}),
  }
}

export class BtwRuntime {
  constructor(ctx) {
    this.ctx = ctx
    this.threads = new Map()
    this.inflight = new Map()
    this.generations = new Map()
  }

  bumpGeneration(sessionId) {
    const next = (this.generations.get(sessionId) ?? 0) + 1
    this.generations.delete(sessionId)
    this.generations.set(sessionId, next)
    if (this.generations.size > MAX_THREADS * 8) {
      for (const key of this.generations.keys()) {
        if (this.generations.size <= MAX_THREADS * 8) break
        if (!this.inflight.has(key) && !this.threads.has(key)) this.generations.delete(key)
      }
    }
    return next
  }

  abortInflight(sessionId) {
    const controller = this.inflight.get(sessionId)
    if (!controller) return
    this.inflight.delete(sessionId)
    controller.abort(new Error('Request was cancelled'))
  }

  touch(sessionId, thread) {
    this.threads.delete(sessionId)
    this.threads.set(sessionId, thread)
    while (this.threads.size > MAX_THREADS) {
      const oldest = this.threads.keys().next().value
      if (oldest === undefined) break
      this.threads.delete(oldest)
    }
  }

  disposeSession(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) return
    this.bumpGeneration(sessionId)
    this.abortInflight(sessionId)
    this.threads.delete(sessionId)
  }

  clearAll() {
    for (const id of new Set([...this.threads.keys(), ...this.inflight.keys()])) {
      this.bumpGeneration(id)
    }
    const controllers = [...this.inflight.values()]
    this.inflight.clear()
    for (const controller of controllers) {
      controller.abort(new Error('Request was cancelled'))
    }
    this.threads.clear()
  }

  async resolveLiveSession(sessionId) {
    const live = this.ctx.sessions.get(sessionId)
    if (live) return { session: live, agent: null }
    const resolved = await this.ctx.sessionController.resolveAgent(sessionId)
    if ('error' in resolved) {
      throw new Error(`Session unavailable: ${resolved.error?.message ?? resolved.error?.code ?? 'unknown'}`)
    }
    return { session: resolved.agent.session, agent: resolved.agent }
  }

  captureSnapshot(session) {
    const header = session.requestHeader()
    if (!header?.config?.provider || !header?.config?.model) {
      throw new Error('Send at least one message in the main conversation before using /btw')
    }
    const baseMessages = balancedPrefix(session.deriveMessages())
    if (baseMessages.length === 0) {
      throw new Error('The main conversation has no completed prefix for /btw yet')
    }
    return {
      sessionId: session.id,
      anchorSeq: session.seq,
      anchorGeneration: session.surface.contentGeneration,
      header,
      toolHistory: session.toolHistory(),
      baseMessages,
      turns: [],
      updatedAt: Date.now(),
    }
  }

  hasMainAdvanced(thread, session) {
    if (!thread || !session) return false
    return session.seq !== thread.anchorSeq || session.surface.contentGeneration !== thread.anchorGeneration
  }

  summarize(thread, session) {
    if (!thread) return null
    return {
      sessionId: thread.sessionId,
      route: routeOf(thread.header),
      anchorSeq: thread.anchorSeq,
      reusedPrefixMessages: thread.baseMessages.length,
      mainAdvanced: this.hasMainAdvanced(thread, session),
      turns: thread.turns.map(publicTurn),
      updatedAt: thread.updatedAt,
    }
  }

  getThread(sessionId) {
    const id = validateText(sessionId, 'sessionId', 200)
    const thread = this.threads.get(id)
    if (!thread) return null
    const live = this.ctx.sessions.get(id)
    return this.summarize(thread, live)
  }

  exportThreadArchive(sessionId, thread) {
    const runRoot = join(getDshHomeDir(), 'run')
    const targetPath = join(runRoot, safeSegment(sessionId), 'view', 'side-chat', 'thread.md')
    if (!isWithinDir(runRoot, targetPath)) return
    const markdown = formatBtwThreadMarkdown(sessionId, thread)
    void enqueueRoWrite(targetPath, () => writeRoAtomic(targetPath, markdown))
  }

  reset(sessionId) {
    const id = validateText(sessionId, 'sessionId', 200)
    this.bumpGeneration(id)
    this.abortInflight(id)
    this.threads.delete(id)
    this.exportThreadArchive(id, null)
    return { ok: true }
  }

  async ask({ sessionId, question, quote, syncLatest }, signal, emit) {
    const id = validateText(sessionId, 'sessionId', 200)
    const cleanQuestion = validateText(question, 'question', MAX_QUESTION_CHARS)
    const cleanQuote = validateText(quote, 'quote', MAX_QUOTE_CHARS, false)
    if (this.inflight.has(id)) {
      throw new Error('A /btw question is already streaming for this conversation')
    }
    const controller = new AbortController()
    const combinedSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal
    const gen = this.generations.get(id) ?? 0
    this.inflight.set(id, controller)
    try {
      const { session } = await this.resolveLiveSession(id)
      combinedSignal.throwIfAborted()
      if ((this.generations.get(id) ?? 0) !== gen) throw new Error('Request was cancelled')
      let thread = syncLatest ? null : this.threads.get(id)
      if (!thread) {
        thread = this.captureSnapshot(session)
      }
      if (thread.turns.length >= MAX_TURNS) {
        throw new Error(`This /btw thread reached ${MAX_TURNS} turns; clear it or continue in Side Chat`)
      }
      const answered = thread.turns.filter(turn => turn.assistantMessage)
      const isFirstTurn = answered.length === 0
      const userMessage = {
        role: 'user',
        content: [{ type: 'text', text: buildBtwUserText(cleanQuestion, cleanQuote, isFirstTurn) }],
      }
      const history = [
        ...thread.baseMessages,
        ...answered.flatMap(turn => [turn.userMessage, turn.assistantMessage]),
        userMessage,
      ]
      const request = {
        ...thread.header.config,
        messages: history,
        toolHistory: thread.toolHistory,
        ...(thread.header.tools !== undefined ? { tools: thread.header.tools } : {}),
        sessionId: session.id,
        signal: combinedSignal,
      }

      emit({
        type: 'meta',
        route: routeOf(thread.header),
        reusedPrefixMessages: thread.baseMessages.length,
        anchorSeq: thread.anchorSeq,
        mainAdvanced: this.hasMainAdvanced(thread, session),
      })

      const textByIndex = new Map()
      const reasoningByIndex = new Map()
      const completedBlocks = new Map()
      let usage = null
      let finish = null
      let toolBlocked = false

      for await (const chunk of this.ctx.llm.stream(request)) {
        combinedSignal.throwIfAborted()
        switch (chunk.type) {
          case 'text-delta':
            textByIndex.set(chunk.index, (textByIndex.get(chunk.index) ?? '') + chunk.text)
            emit({ type: 'delta', text: chunk.text })
            break
          case 'reasoning-delta':
            reasoningByIndex.set(chunk.index, (reasoningByIndex.get(chunk.index) ?? '') + chunk.text)
            emit({ type: 'reasoning', text: chunk.text })
            break
          case 'tool-call-delta':
            toolBlocked = true
            break
          case 'block-end':
            if (chunk.block?.type === 'tool-call') {
              toolBlocked = true
            } else if (chunk.block) {
              completedBlocks.set(chunk.index, chunk.block)
              if (chunk.block.type === 'text') textByIndex.set(chunk.index, chunk.block.text)
              if (chunk.block.type === 'reasoning') reasoningByIndex.set(chunk.index, chunk.block.text)
            }
            break
          case 'usage':
            usage = chunk.usage
            emit({ type: 'usage', usage, cache: formatCacheStats(usage) })
            break
          case 'finish':
            finish = chunk
            break
          default:
            break
        }
      }

      combinedSignal.throwIfAborted()
      if ((this.generations.get(id) ?? 0) !== gen) throw new Error('Request was cancelled')
      const reason = finish?.reason
      if (reason?.kind === 'error') {
        throw new Error(reason.failure?.message ?? 'Model request failed')
      }
      if (reason?.kind === 'aborted') {
        throw new Error('Request was cancelled')
      }
      if (reason === undefined) {
        throw new Error('The model stream ended before it finished')
      }
      const truncated = reason.kind === 'max-tokens'

      const orderedText = [...textByIndex.entries()]
        .toSorted((a, b) => a[0] - b[0])
        .map(([, value]) => value)
        .filter(Boolean)
        .join('\n\n')
      const orderedReasoning = [...reasoningByIndex.entries()]
        .toSorted((a, b) => a[0] - b[0])
        .map(([, value]) => value)
        .filter(Boolean)
        .join('\n\n')

      const orderedBlocks = [...completedBlocks.entries()]
        .toSorted((a, b) => a[0] - b[0])
        .map(([, block]) => block)
      if (orderedBlocks.length === 0 && orderedText) {
        orderedBlocks.push({ type: 'text', text: orderedText })
      }
      if (!orderedText.trim() && !toolBlocked) {
        throw new Error('The model returned no text')
      }

      const assistantSource = {
        provider: thread.header.config.provider,
        model: thread.header.config.model,
        ...(!toolBlocked && !truncated && finish.replayState !== undefined ? { replayState: finish.replayState } : {}),
      }
      const turn = {
        id: randomUUID(),
        question: cleanQuestion,
        quote: cleanQuote,
        userMessage,
        assistantMessage: {
          id: `btw-${randomUUID()}`,
          role: 'assistant',
          content: orderedBlocks.length > 0 ? orderedBlocks : [{ type: 'text', text: orderedText }],
          source: assistantSource,
        },
        reply: orderedText,
        reasoning: orderedReasoning,
        usage,
        toolBlocked,
        truncated,
        createdAt: Date.now(),
      }

      combinedSignal.throwIfAborted()
      if ((this.generations.get(id) ?? 0) !== gen) throw new Error('Request was cancelled')
      const result = publicTurn(turn)
      thread.turns.push(orderedText.trim() ? turn : result)
      thread.updatedAt = Date.now()
      this.touch(id, thread)
      this.exportThreadArchive(id, thread)

      emit({
        type: 'done',
        turn: result,
        thread: this.summarize(thread, session),
      })
    } finally {
      if (this.inflight.get(id) === controller) this.inflight.delete(id)
    }
  }
}
