import { collectSessionArtifacts } from './artifacts.js'
import { latestRevisionOf } from './state.js'

const MAX_TRANSCRIPT_CHARS = 28_000
const MAX_MESSAGE_CHARS = 3_600
const MAX_TURNS = 24

export const DEFAULT_GENERATE_PROMPT = [
  'Write a crisp, standalone Memorial brief (奏折) in Markdown for an end user or decision maker who has NOT read this chat and does NOT care about code implementation.',
  'The reader must grasp the full story (why it happened, what changed for them, key trade-offs, and current status) in under 60 seconds and be able to share it directly without editing.',
  '',
  'Skill Orchestration (execute in order when pstack skills are available in your workspace; otherwise follow the inline rules below):',
  '1. Framing (`principle-experience-first` + `principle-minimize-reader-load`): Frame everything from the user’s experience, observable behavior, and decisions. Cut cognitive load so every section earns its place.',
  '2. Structure (`technical-writing`): Ground any concept before leaning on it. Lead with the conclusion. Organize around clear cause -> outcome -> trade-offs -> status using short scannable `##` / `###` headings so the outline/TOC reads like a 60-second map.',
  '3. Honesty (`principle-prove-it-works`): Separate what is actually verified from what is inferred or still unverified. Never claim done on unverified behavior and never invent numbers.',
  '4. Final Polish (`unslop`): Before outputting or calling `memorial_submit`, run an editorial pass over the draft to remove every AI writing tell and any leaked engineering jargon.',
  '',
  'Strict Audience Rule (CRITICAL: the reader is a USER, NOT a code reviewer):',
  '- Explain user-visible behavior, real-world impact, plain-language causes, and product/workflow trade-offs.',
  '- NEVER dump code implementation details unless the user explicitly asked for a code-level technical spec: no file paths, no function/component/hook/variable names, no CSS classes or DOM selectors, no git commit hashes, no bundle sizes, no CLI flags, and no raw test logs.',
  '- Translate every technical cause into plain human reality:',
  '  - BAD: "Fixed conditional React.useId() in MermaidBlock, passed labels to MarkdownText in client.page.js, and bridged conversationStore via conversation.session.header.utilities (94.2 KiB, 201/201 tests)."',
  '  - GOOD: "之前点图表源码或含代码块的奏折会白屏，点工具里的打开奏折也没反应。现在查看源码、复制代码和一键跳进奏折页都已恢复正常。"',
  '',
  'Narrative structure (adapt headings to the user’s primary language; keep 3-5 short `##` headings for a clean Table of Contents):',
  '1. Title: Start with a single `# <Specific outcome title>` line. Never write generic titles like "Session Summary" or "Task Update".',
  '2. Bottom line first: Immediately follow the title with a 1-2 sentence blockquote (`>`) stating the conclusion, what changed for the user, and whether any decision is still open.',
  '3. `## 前因与问题` (Why & What Went Wrong): Explain in plain language why this came up and what felt broken or frustrating. State causes directly; never replay chat turns chronologically.',
  '4. `## 现在如何` (What Changed): Describe the new user experience clearly. Use a compact before/after table when 3+ behaviors changed.',
  '5. `## 方案与取舍` (Key Trade-offs): Explain why this approach won over alternatives in user/product terms.',
  '6. Visuals ONLY when clearer than prose:',
  '   - ```mermaid (`flowchart LR` or `flowchart TD`, <= 5 concise nodes, short labels <= 12 chars) for high-level user/system flow.',
  '   - ```chart with JSON `{ "type": "hbar"|"bar"|"line"|"donut", "title": "...", "unit": "ms", "items": [{"label": "...", "value": 18}] }` only for real measured numbers meaningful to the user.',
  '   - ```svg only when a custom diagram is clearly better.',
  '7. `## 现状与未确认项` (Status & Gaps): Briefly separate what is ready and verified from what still needs user confirmation, restart, or follow-up.',
  '8. `## 需要你拍板` (Decision Needed, include ONLY if a real unresolved choice exists): List concrete options, trade-offs, and one clear recommendation.',
  '',
  'Writing discipline (`unslop` pass):',
  '- Short declarative sentences. One thought per sentence. Active voice. Plain everyday words.',
  '- One consistent name per concept. Cut filler openers, hedging, "not just X, but Y", forced triads, and bold lead-ins that restate the sentence.',
  '- Never use em dashes (—, ——), mid-sentence colons as connectors, decorative emojis, or chatbot sign-offs.',
  '- Keep it standalone and shareable: omit session IDs, raw tool output, "as discussed above", or "the assistant did X".',
  '- Match the user’s primary language in the session. Output clean Markdown directly with no outer wrapper code fence or meta commentary.',
].join('\n')

function extractTextBlocks(content) {
  if (typeof content === 'string') return content.trim()
  if (!Array.isArray(content)) return ''
  return content
    .filter(b => b?.type === 'text' && typeof b.text === 'string' && b.text.trim())
    .map(b => b.text.trim())
    .join('\n\n')
}

function cleanRoute(raw) {
  if (!raw || typeof raw !== 'object') return null
  const provider = typeof raw.provider === 'string' ? raw.provider.trim() : ''
  const model = typeof raw.model === 'string' ? raw.model.trim() : ''
  if (!provider || !model) return null
  const effort = typeof raw.reasoningEffort === 'string' ? raw.reasoningEffort.trim() : ''
  return { provider, model, ...(effort ? { reasoningEffort: effort } : {}) }
}

function sameRoute(a, b) {
  return Boolean(a && b && a.provider === b.provider && a.model === b.model && (a.reasoningEffort ?? '') === (b.reasoningEffort ?? ''))
}

export function extractSessionContext(events) {
  const turns = []
  let lastUsed = null
  let pending = null
  let fallbackSource = null
  for (const ev of Array.isArray(events) ? events : []) {
    if (!ev || typeof ev !== 'object') continue
    if (ev.type === 'model/selection') {
      const sel = cleanRoute(ev.data)
      if (sel) pending = sel
      continue
    }
    if (ev.type === 'request/header') {
      const cfg = cleanRoute(ev.data?.header?.config)
      if (cfg) {
        lastUsed = cfg
        if (pending && sameRoute(pending, cfg)) pending = null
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
      const src = cleanRoute(msg?.source)
      if (src) fallbackSource = src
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
  return { transcript: lines.join('\n\n'), lastRoute: pending ?? lastUsed ?? fallbackSource }
}

export function resolveLiveSessionRoute(ctx, sessionId) {
  if (!sessionId) return null
  try {
    const agent = ctx.get?.('agents')?.get?.(sessionId)
    const cur = cleanRoute(agent?.model?.current?.())
    if (cur) return cur
  } catch {}
  try {
    const session = ctx.get?.('sessions')?.get?.(sessionId)
    const hdr = cleanRoute(session?.requestHeader?.()?.config)
    if (hdr) return hdr
  } catch {}
  return null
}

export async function resolveSessionRoute(ctx, sessionId, existingEvents) {
  const live = resolveLiveSessionRoute(ctx, sessionId)
  if (live) return live
  let events = existingEvents
  if (!Array.isArray(events) && sessionId) {
    const sq = ctx.get?.('sessionQuery')
    if (typeof sq?.readSession === 'function') {
      try {
        const rec = await sq.readSession(sessionId)
        events = Array.isArray(rec?.events) ? rec.events : []
      } catch {
        events = []
      }
    }
  }
  return extractSessionContext(events ?? []).lastRoute
}

export function resolveRouteLabel(catalog, route) {
  if (!route?.provider || !route?.model) return ''
  const groups = Array.isArray(catalog?.groups) ? catalog.groups : []
  const group = groups.find(g => g?.id === route.provider)
  const model = group?.models?.find(m => m?.id === route.model)
  const base = model?.name || route.model
  const effort = route.reasoningEffort
    ? (model?.reasoning?.efforts?.find(e => e.id === route.reasoningEffort)?.name || route.reasoningEffort)
    : ''
  return effort ? `${base} (${effort})` : base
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
  const { transcript, lastRoute: eventRoute } = extractSessionContext(events)
  const sessionRoute = resolveLiveSessionRoute(ctx, sessionId) ?? eventRoute
  const collected = await collectSessionArtifacts(ctx, sessionId)

  if (!transcript && collected.attachments.length === 0) {
    throw new Error('Session has no conversation text or artifacts to summarize')
  }

  const reqProvider = typeof override?.provider === 'string' ? override.provider.trim() : ''
  const reqModel = typeof override?.model === 'string' ? override.model.trim() : ''
  const reqEffort = typeof override?.reasoningEffort === 'string' ? override.reasoningEffort.trim() : ''

  const customPrompt = (typeof override?.customPrompt === 'string' && override.customPrompt.trim())
    ? override.customPrompt.trim()
    : (settings?.customPrompt?.trim() || '')
  const instructions = customPrompt || DEFAULT_GENERATE_PROMPT

  const catalog = await ctx.sessionController.modelCatalog?.().catch(() => ({ groups: [] }))

  let route = null
  if (reqProvider && reqModel && !reqProvider.startsWith('acp-')) {
    route = { provider: reqProvider, model: reqModel, ...(reqEffort ? { reasoningEffort: reqEffort } : {}) }
  } else if (settings?.provider && settings?.model && !settings.provider.startsWith('acp-')) {
    route = {
      provider: settings.provider,
      model: settings.model,
      ...(settings.reasoningEffort ? { reasoningEffort: settings.reasoningEffort } : {}),
    }
  } else if (sessionRoute && !sessionRoute.provider.startsWith('acp-')) {
    route = sessionRoute
  } else if (sessionRoute && sessionRoute.provider.startsWith('acp-')) {
    const nativeMatch = catalog?.groups?.find(g => typeof g?.id === 'string' && !g.id.startsWith('acp-') && g.models?.some(m => m?.id === sessionRoute.model))
    if (nativeMatch) {
      const matchedModel = nativeMatch.models.find(m => m?.id === sessionRoute.model)
      const validEffort = sessionRoute.reasoningEffort && matchedModel?.reasoning?.efforts?.some(e => e.id === sessionRoute.reasoningEffort)
        ? sessionRoute.reasoningEffort
        : undefined
      route = { provider: nativeMatch.id, model: sessionRoute.model, ...(validEffort ? { reasoningEffort: validEffort } : {}) }
    } else {
      const actionVerb = existingMemorial ? `update Memorial "${existingMemorial.title}" (current v${existingMemorial.currentVersion})` : 'create a new Memorial for this session'
      const agentPrompt = [
        `<memorial-generate action="${existingMemorial ? 'update' : 'create'}">`,
        `Please ${actionVerb} using your current session context and publish it via memorial_submit (or via dsh_mcp server="memorial" tool="memorial_submit").`,
        'Do not edit workspace files or run mutating commands; only summarize and submit the Markdown memorial.',
        '',
        instructions,
        '</memorial-generate>',
      ].join('\n')
      return {
        mode: 'session-agent',
        prompt: agentPrompt,
        collected,
        route: sessionRoute,
        routeLabel: resolveRouteLabel(catalog, sessionRoute),
      }
    }
  }

  if (!route) {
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

  const finalRoute = {
    provider: resolvedRoute.provider ?? route.provider,
    model: resolvedRoute.model ?? route.model,
    ...(resolvedRoute.reasoningEffort ? { reasoningEffort: resolvedRoute.reasoningEffort } : {}),
  }

  return {
    mode: 'background',
    parsed,
    collected,
    route: finalRoute,
    routeLabel: resolveRouteLabel(catalog, finalRoute),
  }
}
