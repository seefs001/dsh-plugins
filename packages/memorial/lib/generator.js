import { collectSessionArtifacts } from './artifacts.js'
import { latestRevisionOf } from './state.js'

const MAX_TRANSCRIPT_CHARS = 28_000
const MAX_MESSAGE_CHARS = 3_600
const MAX_TURNS = 24

export const DEFAULT_GENERATE_PROMPT = [
  'Read the session transcript and artifacts below and produce a concise, decision-ready Memorial brief (奏折) as a single JSON object.',
  '',
  'Rules:',
  '1. Lead with the conclusion and concrete user impact in plain, short sentences.',
  '2. State unverified surfaces and gaps honestly. Never mark something "verified" unless the transcript shows real execution or direct inspection.',
  '3. Leave summary.decisionPrompt empty and omit decision sections when no human decision is needed.',
  '4. Use only the four section types: "markdown", "comparison", "evidence-list", "decision". Keep sections focused and avoid filler or decorative KPI counts.',
  '5. Write in the primary language used by the user in the session.',
  '6. Output ONLY valid JSON matching the schema below, with no extra commentary outside the JSON.',
].join('\n')

const OUTPUT_SCHEMA_GUIDE = `JSON Schema:
{
  "title": "Short title",
  "summary": {
    "conclusion": "1-2 sentences main conclusion",
    "impact": "Concrete user impact and scope boundaries",
    "unverified": "What was not tested or remains unknown",
    "decisionPrompt": "Single decision needed from the user, or empty string if none"
  },
  "sections": [
    { "id": "sec-1", "type": "markdown", "title": "Section title", "body": "Concise markdown" },
    { "id": "sec-2", "type": "comparison", "title": "Options", "dimensions": ["Dim A", "Dim B"], "candidates": [{ "id": "c1", "title": "Option 1", "cells": ["Val A", "Unverified"] }] },
    { "id": "sec-3", "type": "evidence-list", "title": "Evidence", "evidenceIds": ["ev-1"] },
    { "id": "sec-4", "type": "decision", "title": "Decision", "prompt": "Pick one", "multiSelect": false, "options": [{ "id": "o1", "title": "Choice A", "description": "Tradeoff", "recommended": true }] }
  ],
  "evidence": [
    { "id": "ev-1", "claim": "Specific claim", "status": "verified|observed|reported|unverified|inconclusive|stale", "detail": "Command, file path, or gap note", "scope": "What this covers" }
  ]
}`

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
  const text = String(rawText ?? '').trim()
  if (!text) throw new Error('Model returned empty output')
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const candidate = fenced ? fenced[1].trim() : text
  const firstBrace = candidate.indexOf('{')
  const lastBrace = candidate.lastIndexOf('}')
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new Error('Model output did not contain a JSON object')
  }
  let parsed
  try {
    parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1))
  } catch (error) {
    throw new Error(`Invalid JSON returned by model: ${error.message}`, { cause: error })
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Model output must be a JSON object')
  }
  return parsed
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
  if (reqProvider && reqModel) {
    route = { provider: reqProvider, model: reqModel, ...(reqEffort ? { reasoningEffort: reqEffort } : {}) }
  } else if (settings?.provider && settings?.model) {
    route = {
      provider: settings.provider,
      model: settings.model,
      ...(settings.reasoningEffort ? { reasoningEffort: settings.reasoningEffort } : {}),
    }
  } else if (lastRoute) {
    route = lastRoute
  }

  if (!route) {
    const catalog = await ctx.sessionController.modelCatalog?.()
    const firstGroup = catalog?.groups?.find(g => Array.isArray(g.models) && g.models.length > 0)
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
    OUTPUT_SCHEMA_GUIDE,
    '',
    `Session title: ${collected.sessionTitle || sessionId}`,
    ...(collected.cwd ? [`Workspace: ${collected.cwd}`] : []),
    ...(artifactLines.length > 0 ? ['', 'Existing session artifacts:', ...artifactLines] : []),
    ...(prevRev?.summary?.conclusion ? ['', `Previous memorial v${prevRev.version} conclusion: ${prevRev.summary.conclusion}`] : []),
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
