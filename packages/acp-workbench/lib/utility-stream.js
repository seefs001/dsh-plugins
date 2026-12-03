const DEFAULT_UTILITY_WINDOW = 128_000
const DEFAULT_COMPACTION_MAX_TOKENS = 16_384
const MIN_COMPACTION_MAX_TOKENS = 2048
const MIN_INPUT_TOKEN_BUDGET = 8000
const MIN_CHUNK_TOKEN_BUDGET = 4000
const MAX_TOOL_ARG_CHARS = 1200
const MAX_TOOL_RESULT_CHARS = 2500
const MAX_MESSAGE_TEXT_CHARS = 16_000
const MAX_DEV_TEXT_CHARS = 2000
const KEY_TOOL_ARG_FIELDS = new Set([
  'file_path', 'path', 'command', 'description', 'query', 'url', 'pattern',
  'glob', 'name', 'id', 'action', 'mode', 'offset', 'limit', 'start_line',
  'end_line', 'target', 'cwd', 'agent', 'provider', 'model', 'server', 'tool',
])
const FALLBACK_COMPACTION_INSTRUCTION = 'Condense the conversation transcript above into a concise structured engineering checkpoint preserving goals, files, errors, fixes, pending work, and critical context. Output only the checkpoint text.'
const ROLLING_SEGMENT_INSTRUCTION = [
  'You are condensing an earlier segment of a long AI coding session into an intermediate rolling summary.',
  'Merge any prior rolling summary with the new conversation segment below into one concise, factual engineering summary.',
  'Preserve user intent, explicit corrections, exact file paths, commands, error strings, fixes, decisions, pending work, and current state.',
  'Omit verbose code dumps and raw tool logs. Output concise Markdown bullets only and do not call any tool.',
].join('\n')

function sliceSafeHead(text, count) {
  if (count <= 0) return ''
  if (count >= text.length) return text
  const code = text.charCodeAt(count - 1)
  return code >= 0xd800 && code <= 0xdbff ? text.slice(0, count - 1) : text.slice(0, count)
}

function sliceSafeTail(text, count) {
  if (count <= 0) return ''
  if (count >= text.length) return text
  const start = text.length - count
  const code = text.charCodeAt(start)
  return code >= 0xdc00 && code <= 0xdfff ? text.slice(start + 1) : text.slice(start)
}

export function estimateConservativeTokens(text) {
  if (typeof text !== 'string' || !text.length) return 0
  let total = 0
  for (let i = 0; i < text.length; i++) {
    total += text.charCodeAt(i) > 0x7f ? 1.2 : 0.35
  }
  return Math.ceil(total)
}

function truncateMiddle(text, maxChars, marker = '\n[... omitted ...]\n') {
  if (typeof text !== 'string') return ''
  if (text.length <= maxChars) return text
  const available = Math.max(0, maxChars - marker.length)
  if (available <= 0) return sliceSafeHead(text, maxChars)
  const headChars = Math.floor(available * 0.65)
  const tailChars = available - headChars
  return `${sliceSafeHead(text, headChars)}${marker}${sliceSafeTail(text, tailChars)}`
}

function truncateToTokenBudget(text, maxTokens, marker = '\n[... omitted to fit compaction budget ...]\n') {
  if (estimateConservativeTokens(text) <= maxTokens) return text
  const markerTokens = estimateConservativeTokens(marker)
  const targetTokens = Math.max(256, maxTokens - markerTokens)
  let low = 0
  let high = text.length
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    const candidate = truncateMiddle(text, mid + marker.length, marker)
    if (estimateConservativeTokens(candidate) <= targetTokens + markerTokens) low = mid
    else high = mid - 1
  }
  return truncateMiddle(text, Math.max(128, low + marker.length), marker)
}

function compactToolArguments(rawArgs, maxChars) {
  if (typeof rawArgs !== 'string') return ''
  const trimmed = rawArgs.trim()
  if (trimmed.length <= maxChars) return trimmed
  try {
    const parsed = JSON.parse(trimmed)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const compact = {}
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'string') {
          const cap = KEY_TOOL_ARG_FIELDS.has(key) ? 400 : 180
          compact[key] = value.length <= cap ? value : `${truncateMiddle(value, cap, ' ... ')} (${value.length} chars)`
        } else if (Array.isArray(value)) {
          compact[key] = value.length <= 6 ? value : `[Array(${value.length})]`
        } else if (value && typeof value === 'object') {
          const serialized = JSON.stringify(value)
          compact[key] = serialized.length <= 180 ? value : `${sliceSafeHead(serialized, 180)}... (${serialized.length} chars)`
        } else {
          compact[key] = value
        }
      }
      const rendered = JSON.stringify(compact)
      return rendered.length <= maxChars ? rendered : truncateMiddle(rendered, maxChars, ' ... ')
    }
  } catch {
  }
  return truncateMiddle(trimmed, maxChars, ' ... ')
}

function extractPlainText(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const block of content) {
    if (block?.type === 'text' && typeof block.text === 'string' && block.text.length) parts.push(block.text)
  }
  return parts.join('\n')
}

function renderCompactionEntry(message) {
  if (!message || typeof message !== 'object') return ''
  const role = message.role
  const content = Array.isArray(message.content) ? message.content : []
  if (role === 'system') return ''
  if (role === 'user') {
    const parts = []
    for (const block of content) {
      if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
        parts.push(truncateMiddle(block.text.trim(), MAX_MESSAGE_TEXT_CHARS, '\n[... user text omitted ...]\n'))
      } else if (block?.type === 'image') {
        parts.push('[image attached]')
      }
    }
    return parts.length ? `[user]\n${parts.join('\n')}` : ''
  }
  if (role === 'assistant') {
    const parts = []
    for (const block of content) {
      if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
        parts.push(truncateMiddle(block.text.trim(), MAX_MESSAGE_TEXT_CHARS, '\n[... assistant text omitted ...]\n'))
      } else if (block?.type === 'tool-call') {
        const name = typeof block.name === 'string' ? block.name : 'tool'
        const args = compactToolArguments(typeof block.arguments === 'string' ? block.arguments : '', MAX_TOOL_ARG_CHARS)
        parts.push(`[tool_call ${name}(${args})]`)
      } else if (block?.type === 'image') {
        parts.push('[image]')
      }
    }
    return parts.length ? `[assistant]\n${parts.join('\n')}` : ''
  }
  if (role === 'tool') {
    const parts = []
    for (const block of content) {
      if (block?.type === 'text' && typeof block.text === 'string' && block.text.trim()) {
        parts.push(truncateMiddle(block.text.trim(), MAX_TOOL_RESULT_CHARS, '\n[... tool output omitted ...]\n'))
      } else if (block?.type === 'image') {
        parts.push('[image]')
      }
    }
    if (!parts.length) return ''
    const label = message.isError ? '[tool_result error]' : '[tool_result]'
    return `${label}\n${parts.join('\n')}`
  }
  if (role === 'developer') {
    const text = extractPlainText(content).trim()
    return text ? `[developer]\n${truncateMiddle(text, MAX_DEV_TEXT_CHARS, '\n[... omitted ...]\n')}` : ''
  }
  return ''
}

function extractCompactionParts(messages) {
  if (!Array.isArray(messages) || !messages.length) {
    return { history: [], instruction: FALLBACK_COMPACTION_INSTRUCTION }
  }
  const last = messages.at(-1)
  if (messages.length > 1 && last?.role === 'user') {
    const text = extractPlainText(last.content).trim()
    if (text) return { history: messages.slice(0, -1), instruction: text }
  }
  return { history: messages, instruction: FALLBACK_COMPACTION_INSTRUCTION }
}

function buildCompactionChunks(entries, chunkTokenBudget) {
  const chunks = []
  let current = []
  let currentTokens = 0
  for (const rawEntry of entries) {
    if (!rawEntry) continue
    const entry = estimateConservativeTokens(rawEntry) > chunkTokenBudget
      ? truncateToTokenBudget(rawEntry, chunkTokenBudget)
      : rawEntry
    const entryTokens = estimateConservativeTokens(entry) + 4
    if (current.length > 0 && currentTokens + entryTokens > chunkTokenBudget) {
      chunks.push(current.join('\n\n'))
      current = [entry]
      currentTokens = entryTokens
    } else {
      current.push(entry)
      currentTokens += entryTokens
    }
  }
  if (current.length > 0) chunks.push(current.join('\n\n'))
  return chunks.length ? chunks : ['(empty conversation history)']
}

function stripUnsupportedImages(messages) {
  if (!Array.isArray(messages)) return messages
  let changed = false
  const next = messages.map(message => {
    if (!message || !Array.isArray(message.content)) return message
    if (!message.content.some(block => block?.type === 'image')) return message
    changed = true
    return {
      ...message,
      content: message.content.map(block => (block?.type === 'image' ? { type: 'text', text: '[image omitted]' } : block)),
    }
  })
  return changed ? next : messages
}

async function resolveUtilityBudget(ctx, utility, options) {
  let info = null
  if (typeof ctx.llm?.resolveModelInfo === 'function') {
    try {
      info = await ctx.llm.resolveModelInfo(utility.provider, utility.model, options.signal)
    } catch {
      info = null
    }
  }
  const contextWindow = Number.isInteger(info?.context?.contextWindow) && info.context.contextWindow > 0
    ? info.context.contextWindow
    : DEFAULT_UTILITY_WINDOW
  const defaultMaxTokens = Number.isInteger(info?.defaultMaxTokens) && info.defaultMaxTokens > 0
    ? info.defaultMaxTokens
    : undefined
  const acceptsImages = Array.isArray(info?.inputModalities) ? info.inputModalities.includes('image') : true
  if (options.purpose === 'compaction') {
    const requestedMax = Number.isInteger(options.maxTokens) && options.maxTokens > 0
      ? options.maxTokens
      : defaultMaxTokens ?? DEFAULT_COMPACTION_MAX_TOKENS
    const modelCap = defaultMaxTokens ?? requestedMax
    const windowCap = Math.max(MIN_COMPACTION_MAX_TOKENS, Math.floor(contextWindow * 0.2))
    const maxTokens = Math.min(requestedMax, modelCap, windowCap)
    const inputTokenBudget = Math.max(MIN_INPUT_TOKEN_BUDGET, Math.floor((contextWindow - maxTokens) * 0.65))
    return { contextWindow, maxTokens, inputTokenBudget, acceptsImages }
  }
  const maxTokens = Number.isInteger(options.maxTokens) && options.maxTokens > 0 && defaultMaxTokens !== undefined
    ? Math.min(options.maxTokens, defaultMaxTokens)
    : options.maxTokens
  return { contextWindow, maxTokens, inputTokenBudget: contextWindow, acceptsImages }
}

async function collectStreamText(stream) {
  const order = []
  const blocks = new Map()
  let finish = null
  const ensure = (index, blockType) => {
    let entry = blocks.get(index)
    if (!entry) {
      entry = { blockType, text: '', done: false }
      blocks.set(index, entry)
      order.push(index)
    }
    return entry
  }
  for await (const chunk of stream) {
    if (!chunk || typeof chunk !== 'object') continue
    if (chunk.type === 'block-start') {
      ensure(chunk.index, chunk.blockType)
    } else if (chunk.type === 'text-delta') {
      const entry = ensure(chunk.index, 'text')
      if (!entry.done && typeof chunk.text === 'string') entry.text += chunk.text
    } else if (chunk.type === 'block-end') {
      const entry = ensure(chunk.index, chunk.block?.type ?? 'text')
      entry.blockType = chunk.block?.type ?? entry.blockType
      if (chunk.block?.type === 'text' && typeof chunk.block.text === 'string') entry.text = chunk.block.text
      entry.done = true
    } else if (chunk.type === 'finish') {
      finish = chunk.reason ?? null
    }
  }
  if (finish?.kind === 'error' || finish?.kind === 'aborted') {
    throw new Error(finish.failure?.message || `Utility compaction stream ${finish.kind}`)
  }
  if (finish?.kind === 'max-tokens') {
    throw new Error('Utility compaction intermediate summary truncated at token limit')
  }
  const text = order
    .map(index => blocks.get(index))
    .filter(entry => entry?.blockType === 'text' && entry.text.trim().length > 0)
    .map(entry => entry.text)
    .join('\n')
    .trim()
  if (!text) throw new Error('Utility compaction intermediate pass produced empty summary')
  return text
}

function buildUtilityCompactionRequest(utility, options, budget, text) {
  const next = {
    provider: utility.provider,
    model: utility.model,
    messages: [{ role: 'user', content: [{ type: 'text', text }] }],
    maxTokens: budget.maxTokens,
    purpose: options.purpose,
  }
  if (utility.reasoningEffort !== undefined) next.reasoningEffort = utility.reasoningEffort
  if (options.sessionId !== undefined) next.sessionId = options.sessionId
  if (options.signal !== undefined) next.signal = options.signal
  return next
}

async function* streamCompactionViaUtility(ctx, utility, options, budget) {
  const { history, instruction } = extractCompactionParts(options.messages)
  const entries = history.map(renderCompactionEntry).filter(Boolean)
  const instructionTokens = estimateConservativeTokens(instruction) + 512
  const singlePassBudget = Math.max(MIN_CHUNK_TOKEN_BUDGET, budget.inputTokenBudget - instructionTokens)
  const fullTranscript = entries.length ? entries.join('\n\n') : '(empty conversation history)'
  if (estimateConservativeTokens(fullTranscript) <= singlePassBudget) {
    const prompt = `<conversation-transcript>\n${fullTranscript}\n</conversation-transcript>\n\n${instruction}`
    yield* ctx.llm.stream(buildUtilityCompactionRequest(utility, options, budget, prompt))
    return
  }

  const rollingReserve = Math.min(12_000, Math.floor(budget.inputTokenBudget * 0.2))
  const chunkBudget = Math.max(MIN_CHUNK_TOKEN_BUDGET, budget.inputTokenBudget - instructionTokens - rollingReserve)
  const chunks = buildCompactionChunks(entries, chunkBudget)
  let rollingSummary = ''
  for (let i = 0; i < chunks.length - 1; i++) {
    options.signal?.throwIfAborted()
    const prior = rollingSummary
      ? `<prior-rolling-summary>\n${truncateToTokenBudget(rollingSummary, rollingReserve)}\n</prior-rolling-summary>\n\n`
      : ''
    const prompt = `${prior}<conversation-segment index="${i + 1}" total="${chunks.length}">\n${chunks[i]}\n</conversation-segment>\n\n${ROLLING_SEGMENT_INSTRUCTION}`
    rollingSummary = await collectStreamText(ctx.llm.stream(buildUtilityCompactionRequest(utility, options, budget, prompt)))
  }
  options.signal?.throwIfAborted()
  const prior = rollingSummary
    ? `<prior-rolling-summary>\n${truncateToTokenBudget(rollingSummary, rollingReserve)}\n</prior-rolling-summary>\n\n`
    : ''
  const finalPrompt = `${prior}<conversation-segment index="${chunks.length}" total="${chunks.length}">\n${chunks.at(-1)}\n</conversation-segment>\n\n${instruction}`
  yield* ctx.llm.stream(buildUtilityCompactionRequest(utility, options, budget, finalPrompt))
}

export async function* streamUtilityRequest(ctx, utility, options) {
  const budget = await resolveUtilityBudget(ctx, utility, options)
  if (options.purpose === 'compaction') {
    yield* streamCompactionViaUtility(ctx, utility, options, budget)
    return
  }
  const next = { ...options, provider: utility.provider, model: utility.model }
  if (utility.reasoningEffort !== undefined) next.reasoningEffort = utility.reasoningEffort
  else delete next.reasoningEffort
  if (budget.maxTokens !== undefined) next.maxTokens = budget.maxTokens
  if (!budget.acceptsImages && Array.isArray(next.messages)) {
    next.messages = stripUnsupportedImages(next.messages)
  }
  yield* ctx.llm.stream(next)
}
