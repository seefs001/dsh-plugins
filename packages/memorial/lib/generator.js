import { collectSessionArtifacts } from './artifacts.js'
import { latestRevisionOf } from './state.js'

const MAX_TRANSCRIPT_CHARS = 28_000
const MAX_MESSAGE_CHARS = 3_600
const MAX_TURNS = 24

export const DEFAULT_GENERATE_PROMPT = [
  'Read the session transcript and artifacts below and write a clean, human-readable Memorial brief (奏折) in Markdown.',
  '',
  'Style and structure:',
  '1. Start with a single `# Title` line, then lead immediately with a 1-2 sentence blockquote conclusion and concrete impact.',
  '2. Write clear, scannable Markdown using headings, short paragraphs, bullet points, and Markdown tables. Avoid boilerplate and fluff.',
  '3. Include visual charts inline whenever architecture, flow, comparison, or metrics are clearer visually:',
  '   - Use ```chart blocks with JSON `{ "type": "hbar"|"bar"|"line"|"donut", "title": "...", "unit": "ms", "items": [{"label": "...", "value": 18}] }` for metrics or comparisons.',
  '   - Use ```mermaid blocks (`flowchart LR` or `flowchart TD`) for flows and architecture.',
  '   - Use ```svg blocks only when a custom diagram is genuinely clearer.',
  '4. End with a short "Verification & Gaps" section honestly distinguishing what was verified vs unverified. Never fabricate numbers or test passes.',
  '5. Only include a "Decision Needed" section if the user genuinely needs to pick an option.',
  '6. Match the user’s primary language in the session. Output clean Markdown directly (no outer wrapper commentary).',
].join('\n')

function extractTextBlocks(content) {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return content
    .filter(b => b?.type === 'text' && typeof b.text === 'string' && b.text.trim())
    .map(b => b.text.trim())
    .join('\n\n')
}

export function extractSessionContext(events) {
  const turns = []
  let lastRoute = null
  for (const ev of Array.isArray(events) ? events : []) {
    if (!ev || typeof ev !== 'object') continue
    if (ev.type === 'request/header') {
      const cfg = ev.data?.header?.config
      if (cfg?.provider && cfg?.model) {
        lastRoute = {
          provider: String(cfg.provider),
          model: String(cfg.model),
          ...(cfg.reasoningEffort ? { reasoningEffort: String(cfg.reasoningEffort) } : {}),
        }
      }
      continue
    }
    if (ev.type === 'user/message') {
      const kind = ev.data?.source?.kind
      if (kind !== undefined && kind !== 'user' && kind !== 'steering') continue
      const text = extractTextBlocks(ev.data?.content)
      if (text) turns.push({ role: 'User', text: text.slice(0, MAX_MESSAGE_CHARS) })
      continue
    }
    if (ev.type === 'assistant/message') {
      const msg = ev.data?.message ?? ev.data
      if (msg?.source?.provider && msg?.source?.model && !lastRoute) {
        lastRoute = { provider: String(msg.source.provider), model: String(msg.source.model) }
      }
      const text = extractTextBlocks(msg?.content)
      if (text) turns.push({ role: 'Assistant', text: text.slice(0, MAX_MESSAGE_CHARS) })
    }
  }
  const recent = turns.slice(-MAX_TURNS)
  const lines = []
  let total = 0
  for (let i = recent.length - 1; i >= 0; i -= 1) {
    const entry = `### ${recent[i].role}\n${recent[i].text}`
    if (total + entry.length > MAX_TRANSCRIPT_CHARS && lines.length > 0) break
    lines.unshift(entry)
    total += entry.length
  }
  return { transcript: lines.join('\n\n'), lastRoute }
}

export function parseGeneratedMemorial(rawText) {
  const text = String(rawText ?? '').replace(/\r\n?/g, '\n').trim()
  if (!text) throw new Error('Model returned empty output')

  const unwrapped = /^```(?:markdown|md)\s*\n([\s\S]*?)\n```\s*$/i.exec(text)?.[1]?.trim() || text

  if (unwrapped.startsWith('{') && unwrapped.endsWith('}')) {
    try {
      const parsed = JSON.parse(unwrapped)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed
      }
    } catch {}
  }

  let title = ''
  let body = unwrapped
  const firstHeading = /^#\s+(.+?)\s*(?:\n+|$)/.exec(unwrapped)
  if (firstHeading) {
    title = firstHeading[1].replace(/\*\*/g, '').trim()
    body = unwrapped.slice(firstHeading[0].length).trim() || unwrapped
  }

  return {
    title,
    body,
    summary: {},
    sections: [],
    evidence: [],
  }
}

export async function generateMemorialFromSession(ctx, { sessionId, existingMemorial, settings, override, signal }) {
  const llm = ctx.get?.('llm')
  if (!llm || typeof llm.stream !== 'function' || typeof llm.resolveCallConfig !== 'function') {
    throw new Error('DSH LLM service is unavailable in this host profile')
  }
  const sessionQuery = ctx.get?.('sessionQuery')
  if (!sessionQuery || typeof sessionQuery.readSession !== 'function') {
    throw new Error('DSH sessionQuery service is unavailable')
  }

  const record = await sessionQuery.readSession(sessionId)
  const events = Array.isArray(record?.events) ? record.events : []
  const { transcript, lastRoute } = extractSessionContext(events)
  const collected = await collectSessionArtifacts(ctx, sessionId)

  if (!transcript && collected.attachments.length === 0) {
    throw new Error('Session has no conversation text or artifacts to summarize')
  }

  const reqProvider = typeof override?.provider === 'string' ? override.provider.trim() : ''
  const reqModel = typeof override?.model === 'string' ? override.model.trim() : ''
  const reqEffort = typeof override?.reasoningEffort === 'string' ? override.reasoningEffort.trim() : ''

  let route = null
  if (reqProvider && reqModel && !reqProvider.startsWith('acp-')) {
    route = { provider: reqProvider, model: reqModel, ...(reqEffort ? { reasoningEffort: reqEffort } : {}) }
  } else if (settings?.provider && settings?.model && !settings.provider.startsWith('acp-')) {
    route = {
      provider: settings.provider,
      model: settings.model,
      ...(settings.reasoningEffort ? { reasoningEffort: settings.reasoningEffort } : {}),
    }
  } else if (lastRoute && !lastRoute.provider.startsWith('acp-')) {
    route = lastRoute
  }

  if (!route) {
    const catalog = await ctx.sessionController.modelCatalog?.()
    const firstGroup = catalog?.groups?.find(g => typeof g?.id === 'string' && !g.id.startsWith('acp-') && Array.isArray(g.models) && g.models.length > 0)
    if (firstGroup) {
      route = { provider: firstGroup.id, model: firstGroup.models[0].id }
    }
  }
  if (!route) {
    throw new Error('No model route available; configure a Memorial generator model in settings')
  }

  if (typeof llm.listProviders === 'function' && !llm.listProviders().some(p => p.id === route.provider)) {
    throw new Error(`Configured provider "${route.provider}" is unavailable; choose another model in Memorial settings`)
  }

  const resolvedRoute = await llm.resolveCallConfig(route, signal)
  const customPrompt = (typeof override?.customPrompt === 'string' && override.customPrompt.trim())
    ? override.customPrompt.trim()
    : (settings?.customPrompt?.trim() || '')
  const instructions = customPrompt || DEFAULT_GENERATE_PROMPT

  const prevRev = existingMemorial ? latestRevisionOf(existingMemorial) : null
  const artifactLines = collected.attachments.map(a => `- [${a.kind}] ${a.label}${a.path ? ` (${a.path})` : ''}${a.description ? `: ${a.description}` : ''}`)
  const promptParts = [
    instructions,
    '',
    `Session title: ${collected.sessionTitle || sessionId}`,
    ...(collected.cwd ? [`Workspace: ${collected.cwd}`] : []),
    ...(artifactLines.length > 0 ? ['', 'Existing session artifacts:', ...artifactLines] : []),
    ...(prevRev?.summary?.conclusion ? ['', `Previous memorial v${prevRev.version} summary: ${prevRev.summary.conclusion}`] : []),
    '',
    'Session transcript (most recent turns):',
    transcript || '(No text messages)',
  ]

  const blocks = new Map()
  let finish = null
  for await (const chunk of llm.stream({
    ...resolvedRoute,
    messages: [{ role: 'user', content: [{ type: 'text', text: promptParts.join('\n') }] }],
    purpose: 'memorial',
    signal,
  })) {
    signal?.throwIfAborted?.()
    if (chunk.type === 'text-delta') {
      blocks.set(chunk.index, (blocks.get(chunk.index) ?? '') + chunk.text)
    } else if (chunk.type === 'block-end' && chunk.block?.type === 'text') {
      blocks.set(chunk.index, chunk.block.text)
    } else if (chunk.type === 'finish') {
      finish = chunk.reason
    }
  }
  signal?.throwIfAborted?.()
  if (finish?.kind !== 'stop') {
    throw new Error(finish?.failure?.message ?? `Generation did not complete (${finish?.kind ?? 'missing finish'})`)
  }

  const output = [...blocks.entries()].toSorted((a, b) => a[0] - b[0]).map(([, v]) => v).join('\n\n')
  const parsed = parseGeneratedMemorial(output)

  return {
    parsed,
    collected,
    route: {
      provider: resolvedRoute.provider ?? route.provider,
      model: resolvedRoute.model ?? route.model,
      ...(resolvedRoute.reasoningEffort ? { reasoningEffort: resolvedRoute.reasoningEffort } : {}),
    },
  }
}
