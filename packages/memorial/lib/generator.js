import { collectSessionArtifacts } from './artifacts.js'
import { latestRevisionOf } from './state.js'

const MAX_TRANSCRIPT_CHARS = 72_000
const MAX_MESSAGE_CHARS = 2_800
const MAX_PREV_BODY_CHARS = 16_000
const MAX_DIGEST_USER_CHARS = 320
const MAX_DIGEST_ASSISTANT_CHARS = 480

export const DEFAULT_GENERATE_PROMPT = [
  'Write a crisp, standalone, WHOLE-SESSION Memorial brief (全局奏折) in Markdown for an end user or decision maker who has NOT read this chat and does NOT care about code implementation.',
  'The reader must grasp the ENTIRE story of this session from start to finish (initial goal, earlier milestones and decisions, latest changes, trade-offs, and overall status) in under 60 seconds and be able to share it directly without editing.',
  '',
  'Whole-Session Scope Rule (CRITICAL: cover the ENTIRE session, NOT just the latest turn):',
  '- Unless a specific narrow topic/focus was explicitly requested, synthesize the FULL arc of the session from Turn 1 to the latest turn into one unified global brief.',
  '- NEVER summarize only the most recent 1-2 messages while dropping earlier goals, earlier deliverables, or earlier settled decisions.',
  '- Organize everything accomplished across the entire session by theme, capability, or user-visible outcome (NOT a turn-by-turn chronological log). Clearly reflect both earlier completed milestones and the latest additions/fixes.',
  '- When updating an existing memorial (v2, v3...), preserve all still-valid earlier conclusions and deliverables and merge the newest progress into one complete, self-contained global document rather than writing a narrow incremental patch note.',
  '',
  'Skill Orchestration (execute in order when pstack skills are available in your workspace; otherwise follow the inline rules below):',
  '1. Framing (`principle-experience-first` + `principle-minimize-reader-load`): Frame everything from the user’s experience, observable behavior, and decisions across the whole session. Cut cognitive load so every section earns its place.',
  '2. Structure (`technical-writing`): Ground any concept before leaning on it. Lead with the overall conclusion. Organize around whole-session background -> full set of outcomes -> key trade-offs -> overall status using 3-5 short scannable `##` / `###` headings so the outline/TOC reads like a 60-second global map.',
  '3. Honesty (`principle-prove-it-works`): Separate what is actually verified from what is inferred or still unverified across all milestones. Never claim done on unverified behavior and never invent numbers.',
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
  '1. Title: Start with a single `# <Specific whole-session outcome title>` line. Never write generic titles like "Session Summary" or "Task Update".',
  '2. Bottom line first: Immediately follow the title with a 1-2 sentence blockquote (`>`) stating the global conclusion across the whole session, the overall user-visible outcome, and whether any decision is still open.',
  '3. `## 全局背景与核心目标` (Global Context & Problems Solved): Explain in plain language what this entire session set out to solve, including both the original intent and key issues surfaced along the way. Synthesize causes directly; never replay chat turns chronologically.',
  '4. `## 整体成果与现状` (Full Outcomes Across the Session): Present ALL key user-visible capabilities, milestones, and fixes achieved from the start of the session through the latest update. Group related items cleanly (a compact table or grouped bullets works best when 3+ milestones exist).',
  '5. `## 关键方案与取舍` (Key Decisions & Trade-offs): Summarize the important product/workflow decisions settled across the session (earlier and recent) and why alternatives were rejected in plain user terms.',
  '6. Visuals ONLY when clearer than prose:',
  '   - Local screenshots, UI diffs, or generated images produced in this session: embed them directly with Markdown `![简短说明](path)` (and/or keep them in `attachments`) so the user can view them inline and annotate directly on top of them.',
  '   - ```mermaid (`flowchart LR` or `flowchart TD`, <= 5 concise nodes, short labels <= 12 chars) for high-level user/system flow.',
  '   - ```chart with JSON `{ "type": "hbar"|"bar"|"line"|"donut", "title": "...", "unit": "ms", "items": [{"label": "...", "value": 18}] }` only for real measured numbers meaningful to the user.',
  '   - ```svg only when a custom diagram is clearly better.',
  '7. `## 验证边界与待办` (Verification & Remaining Gaps): Briefly separate what is ready and verified from what still needs user confirmation, restart, or follow-up.',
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

function compactTurnDigest(turn, idx) {
  const limit = turn.role === 'User' ? MAX_DIGEST_USER_CHARS : MAX_DIGEST_ASSISTANT_CHARS
  const compact = turn.text.replace(/\s+/g, ' ').trim()
  const snippet = compact.length <= limit ? compact : `${compact.slice(0, limit)}…`
  return `[Turn ${idx + 1} · ${turn.role}] ${snippet}`
}

function buildWholeSessionTranscript(turns) {
  if (turns.length === 0) return ''
  const fullEntries = turns.map((turn, idx) => `### Turn ${idx + 1} · ${turn.role}\n${turn.text}`)
  const fullJoined = fullEntries.join('\n\n')
  if (fullJoined.length <= MAX_TRANSCRIPT_CHARS) return fullJoined

  const headBudget = Math.floor(MAX_TRANSCRIPT_CHARS * 0.22)
  const tailBudget = Math.floor(MAX_TRANSCRIPT_CHARS * 0.48)
  const midBudget = MAX_TRANSCRIPT_CHARS - headBudget - tailBudget

  const head = []
  let headChars = 0
  let headEnd = 0
  for (let i = 0; i < turns.length; i += 1) {
    const entry = fullEntries[i]
    if (head.length > 0 && headChars + entry.length > headBudget) break
    head.push(entry)
    headChars += entry.length + 2
    headEnd = i + 1
  }

  const tail = []
  let tailChars = 0
  let tailStart = turns.length
  for (let i = turns.length - 1; i >= headEnd; i -= 1) {
    const entry = fullEntries[i]
    if (tail.length > 0 && tailChars + entry.length > tailBudget) break
    tail.unshift(entry)
    tailChars += entry.length + 2
    tailStart = i
  }

  const middleLines = []
  let midChars = 0
  const midCount = Math.max(0, tailStart - headEnd)
  if (midCount > 0) {
    for (let i = headEnd; i < tailStart; i += 1) {
      const line = compactTurnDigest(turns[i], i)
      if (midChars + line.length + 1 > midBudget) {
        const remaining = tailStart - i
        if (remaining > 0) middleLines.push(`... (${remaining} earlier turn(s) omitted due to length cap)`)
        break
      }
      middleLines.push(line)
      midChars += line.length + 1
    }
  }

  const sections = [head.join('\n\n')]
  if (middleLines.length > 0) {
    sections.push(`### Middle Session Milestones (Turns ${headEnd + 1}–${tailStart}, condensed)\n${middleLines.join('\n')}`)
  }
  if (tail.length > 0) sections.push(tail.join('\n\n'))
  return sections.join('\n\n')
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
  return {
    transcript: buildWholeSessionTranscript(turns),
    turnCount: turns.length,
    lastRoute: pending ?? lastUsed ?? fallbackSource,
  }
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

function normalizeModelToken(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '')
}

function registeredNativeGroups(ctx, catalog) {
  const groups = Array.isArray(catalog?.groups) ? catalog.groups : []
  const llm = ctx?.get?.('llm')
  const registered = typeof llm?.listProviders === 'function'
    ? new Set(llm.listProviders().map(p => p?.id).filter(Boolean))
    : null
  return groups.filter(g => (
    typeof g?.id === 'string'
    && !g.id.startsWith('acp-')
    && Array.isArray(g.models)
    && g.models.length > 0
    && (!registered || registered.size === 0 || registered.has(g.id))
  ))
}

function matchNativeRoute(nativeGroups, candidate) {
  if (!candidate?.model) return null
  const rawId = candidate.model.trim()
  const leafId = rawId.includes('/') ? rawId.split('/').pop().trim() : rawId
  const norm = normalizeModelToken(leafId)

  const pickEffort = model => (
    candidate.reasoningEffort && model?.reasoning?.efforts?.some(e => e.id === candidate.reasoningEffort)
      ? candidate.reasoningEffort
      : undefined
  )

  for (const g of nativeGroups) {
    const exact = g.models.find(m => m?.id === rawId || m?.id === leafId)
    if (exact) {
      const effort = pickEffort(exact)
      return { provider: g.id, model: exact.id, ...(effort ? { reasoningEffort: effort } : {}) }
    }
  }
  if (!norm) return null
  for (const g of nativeGroups) {
    const fuzzy = g.models.find(m => {
      const mid = normalizeModelToken(m?.id)
      const mname = normalizeModelToken(m?.name)
      return mid === norm || mname === norm
        || (norm.length >= 4 && (mid.includes(norm) || mname.includes(norm)))
    })
    if (fuzzy) {
      const effort = pickEffort(fuzzy)
      return { provider: g.id, model: fuzzy.id, ...(effort ? { reasoningEffort: effort } : {}) }
    }
  }
  return null
}

function scoreFallbackModel(model) {
  const id = String(model?.id ?? '').toLowerCase()
  const name = String(model?.name ?? '').toLowerCase()
  const text = `${id} ${name}`
  if (/opus|gpt-6|gpt-5|sonnet|pro\b|sol\b|astra\b/.test(text) && !/flash|mini|lite|haiku/.test(text)) return 3
  if (!/flash|mini|lite|haiku/.test(text)) return 2
  return 1
}

export function resolveBackgroundRoute(ctx, catalog, { sessionRoute = null, settings = null, override = null } = {}) {
  const reqProvider = typeof override?.provider === 'string' ? override.provider.trim() : ''
  const reqModel = typeof override?.model === 'string' ? override.model.trim() : ''
  const reqEffort = typeof override?.reasoningEffort === 'string' ? override.reasoningEffort.trim() : ''
  if (reqProvider && reqModel && !reqProvider.startsWith('acp-')) {
    return { provider: reqProvider, model: reqModel, ...(reqEffort ? { reasoningEffort: reqEffort } : {}) }
  }
  if (settings?.provider && settings?.model && !settings.provider.startsWith('acp-')) {
    return {
      provider: settings.provider,
      model: settings.model,
      ...(settings.reasoningEffort ? { reasoningEffort: settings.reasoningEffort } : {}),
    }
  }
  if (sessionRoute && !sessionRoute.provider.startsWith('acp-')) {
    return sessionRoute
  }

  const nativeGroups = registeredNativeGroups(ctx, catalog)
  if (sessionRoute && sessionRoute.provider.startsWith('acp-')) {
    const matched = matchNativeRoute(nativeGroups, sessionRoute)
    if (matched) return matched
  }

  try {
    const defSel = cleanRoute(ctx?.get?.('agentDefaultModel')?.currentSelection?.())
    if (defSel && !defSel.provider.startsWith('acp-')) {
      const exists = nativeGroups.some(g => g.id === defSel.provider && g.models.some(m => m?.id === defSel.model))
      if (exists) return defSel
    }
  } catch {}

  let best = null
  let bestScore = -1
  for (const g of nativeGroups) {
    for (const m of g.models) {
      if (!m?.id) continue
      const score = scoreFallbackModel(m)
      if (score > bestScore) {
        bestScore = score
        best = { provider: g.id, model: m.id }
      }
    }
  }
  return best
}

export async function generateMemorialFromSession(ctx, { sessionId, existingMemorial, siblingTitles = [], settings, override, signal }) {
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
  const { transcript, turnCount, lastRoute: eventRoute } = extractSessionContext(events)
  const sessionRoute = resolveLiveSessionRoute(ctx, sessionId) ?? eventRoute
  const collected = await collectSessionArtifacts(ctx, sessionId)

  if (!transcript && collected.attachments.length === 0) {
    throw new Error('Session has no conversation text or artifacts to summarize')
  }

  const customPrompt = (typeof override?.customPrompt === 'string' && override.customPrompt.trim())
    ? override.customPrompt.trim()
    : (settings?.customPrompt?.trim() || '')
  const focusNote = typeof override?.focus === 'string' ? override.focus.trim().slice(0, 600) : ''
  const instructions = customPrompt || DEFAULT_GENERATE_PROMPT

  const catalog = await ctx.sessionController.modelCatalog?.().catch(() => ({ groups: [] }))
  const route = resolveBackgroundRoute(ctx, catalog, { sessionRoute, settings, override })
  if (!route) {
    throw new Error('No background LLM model available; configure a standard LLM provider or pick one in Settings -> Memorials')
  }

  if (typeof llm.listProviders === 'function' && !llm.listProviders().some(p => p.id === route.provider)) {
    throw new Error(`Configured provider "${route.provider}" is unavailable; choose another model in Memorial settings`)
  }

  const resolvedRoute = await llm.resolveCallConfig(route, signal)

  const prevRev = existingMemorial ? latestRevisionOf(existingMemorial) : null
  const cleanSiblings = Array.isArray(siblingTitles)
    ? siblingTitles.map(s => String(s ?? '').trim()).filter(Boolean)
    : []
  const artifactLines = collected.attachments.map(a => `- [${a.kind}] ${a.label}${a.path ? ` (${a.path})` : ''}${a.description ? `: ${a.description}` : ''}`)
  const prevBody = typeof prevRev?.body === 'string' && prevRev.body.trim()
    ? prevRev.body.trim().slice(0, MAX_PREV_BODY_CHARS)
    : ''
  const promptParts = [
    instructions,
    '',
    `Session title: ${collected.sessionTitle || sessionId}`,
    ...(collected.cwd ? [`Workspace: ${collected.cwd}`] : []),
    ...(focusNote
      ? ['', `Requested topic / focus for this brief (focus tightly on this requested scope): ${focusNote}`]
      : ['', 'Scope: Global whole-session brief covering ALL earlier and recent milestones from Turn 1 to the latest turn.']),
    ...(artifactLines.length > 0 ? ['', 'Existing session artifacts:', ...artifactLines] : []),
    ...(prevBody
      ? [
          '',
          `Previous memorial v${prevRev.version} (preserve still-valid earlier milestones and integrate new progress into one cohesive whole-session brief):`,
          prevBody,
        ]
      : (prevRev?.summary?.conclusion ? ['', `Previous memorial v${prevRev.version} summary: ${prevRev.summary.conclusion}`] : [])),
    ...(!existingMemorial && cleanSiblings.length > 0
      ? ['', `Existing memorials already in this session (give this new brief a distinct, specific title): ${cleanSiblings.join('; ')}`]
      : []),
    '',
    `Full session transcript (${turnCount} turn${turnCount === 1 ? '' : 's'} from start to latest; synthesize the complete arc, not only the last turns):`,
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
