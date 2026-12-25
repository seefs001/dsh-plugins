export const MAX_DRAFT_CHARS = 32_000
export const MAX_REFINE_CHARS = 2_000
export const MAX_CUSTOM_MODES = 24
export const MAX_CUSTOM_INSTRUCTION_CHARS = 8_000

const POTETO_FALLBACK_RULES = [
  'Rewrite the prompt so it states the concrete goal, a pass/fail done check, the proof to show (real command output, flow, stored value, or before/after measurement), what the user already knows, and hard constraints.',
  'Leave out step-by-step implementation plans, hand-written skill chains, and premature root-cause guesses unless the user explicitly confirmed them.',
  'Keep the prompt concise and direct: a few sharp sentences beat a bloated spec.',
  'If the task benefits from a pstack or DSH slash skill (such as /poteto-mode, /how, /why, /blast-radius, /interrogate, /in-your-own-words, /architect, /sharpen, /reframe), verify the skill exists via tools and suggest the single best fit in metadata instead of forcing a chain of skills.',
].join('\n')

const SHARPEN_FALLBACK_RULES = [
  'Make the task deeper, not bigger.',
  'Elevate the prompt to ask for what a top practitioner in the field would demand: starting from the rawest primary material instead of pre-digested summaries, applying specific domain methods/tools, and proving correctness with an objective external check.',
  'Ask the agent to prototype any choice an experiment can settle and recommend based on observed results, while reserving product and preference calls for the user.',
  'Do not inflate scope or add unrelated deliverables.',
].join('\n')

const CLEAR_RULES = [
  'Clarify structure, intent, constraints, and expected output while preserving the user exact scope and meaning.',
  'Remove filler, ambiguity, and tangled wording without turning a short question into an essay.',
  'Preserve all file paths, symbols, commands, URLs, and technical terms verbatim.',
].join('\n')

export const BUILTIN_MODES = Object.freeze([
  Object.freeze({
    id: 'poteto',
    builtin: true,
    skillName: 'poteto-help',
    extraRefRel: 'references/prompting.md',
    routeSkills: true,
    defaultUseTools: true,
    fallbackRules: POTETO_FALLBACK_RULES,
  }),
  Object.freeze({
    id: 'sharpen',
    builtin: true,
    skillName: 'sharpen',
    extraRefRel: '',
    routeSkills: false,
    defaultUseTools: true,
    fallbackRules: SHARPEN_FALLBACK_RULES,
  }),
  Object.freeze({
    id: 'clear',
    builtin: true,
    skillName: '',
    extraRefRel: '',
    routeSkills: false,
    defaultUseTools: false,
    fallbackRules: CLEAR_RULES,
  }),
])

export const BUILTIN_MODE_IDS = new Set(BUILTIN_MODES.map(m => m.id))

export const DEFAULT_SETTINGS = Object.freeze({
  defaultMode: 'poteto',
  includeContext: true,
  useTools: true,
  provider: '',
  model: '',
  reasoningEffort: '',
  customModes: Object.freeze([]),
})

function trimText(value, max) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, max)
}

function slugifyId(raw, fallbackIndex) {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 48)
  if (!cleaned || BUILTIN_MODE_IDS.has(cleaned)) return `custom-${fallbackIndex}`
  return cleaned
}

export function normalizeCustomMode(raw, index = 1) {
  if (!raw || typeof raw !== 'object') return null
  const name = trimText(raw.name, 48)
  const skillName = trimText(raw.skillName, 80).replace(/^\/+/, '')
  const instruction = trimText(raw.instruction, MAX_CUSTOM_INSTRUCTION_CHARS)
  if (!name || (!skillName && !instruction)) return null
  const description = trimText(raw.description, 140)
  const id = slugifyId(raw.id || name, index)
  return {
    id,
    builtin: false,
    name,
    description,
    skillName,
    instruction,
  }
}

export function normalizeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const customModes = []
  const seen = new Set(BUILTIN_MODE_IDS)
  if (Array.isArray(src.customModes)) {
    for (let i = 0; i < src.customModes.length && customModes.length < MAX_CUSTOM_MODES; i += 1) {
      const normalized = normalizeCustomMode(src.customModes[i], i + 1)
      if (!normalized) continue
      let candidateId = normalized.id
      let suffix = 2
      while (seen.has(candidateId)) {
        candidateId = `${normalized.id.slice(0, 40)}-${suffix}`
        suffix += 1
      }
      seen.add(candidateId)
      customModes.push({ ...normalized, id: candidateId })
    }
  }
  const requestedDefault = trimText(src.defaultMode, 64)
  const defaultMode = seen.has(requestedDefault) ? requestedDefault : 'poteto'
  const provider = trimText(src.provider, 120)
  const model = provider ? trimText(src.model, 200) : ''
  const reasoningEffort = provider && model ? trimText(src.reasoningEffort, 64) : ''
  return {
    defaultMode,
    includeContext: typeof src.includeContext === 'boolean' ? src.includeContext : true,
    useTools: typeof src.useTools === 'boolean' ? src.useTools : true,
    provider,
    model,
    reasoningEffort,
    customModes,
  }
}

export function listModes(settings) {
  const normalized = normalizeSettings(settings)
  return [
    ...BUILTIN_MODES.map(m => ({
      id: m.id,
      builtin: true,
      name: '',
      description: '',
      skillName: m.skillName,
      instruction: '',
      defaultUseTools: m.defaultUseTools,
    })),
    ...normalized.customModes.map(m => ({
      ...m,
      defaultUseTools: Boolean(m.skillName),
    })),
  ]
}

export function findMode(settings, modeId) {
  const normalized = normalizeSettings(settings)
  const wanted = trimText(modeId, 64) || normalized.defaultMode
  const builtin = BUILTIN_MODES.find(m => m.id === wanted)
  if (builtin) return builtin
  const custom = normalized.customModes.find(m => m.id === wanted)
  if (custom) {
    return {
      ...custom,
      extraRefRel: '',
      routeSkills: false,
      defaultUseTools: Boolean(custom.skillName),
      fallbackRules: custom.instruction || CLEAR_RULES,
    }
  }
  return BUILTIN_MODES[0]
}

export function extractLeadingSlashCommand(text) {
  const match = /^\s*(\/[a-zA-Z0-9][a-zA-Z0-9:_-]{0,63})(?=\s|$)/.exec(String(text ?? ''))
  return match ? match[1] : ''
}

export function buildOptimizationMessages({
  mode,
  invokedSkillBlock,
  skillContent,
  extraReference,
  availableSkills,
  draft,
  selectionOnly,
  contextTurns,
  workspaceName,
  cwd,
  useTools,
  previousResult,
  refineInstruction,
}) {
  const existingSlash = extractLeadingSlashCommand(draft)
  const guideParts = []

  if (useTools) {
    guideParts.push([
      'You have read-only tools (skill, list_skills, read_file, list_dir, search_files). USE THEM actively when helpful instead of guessing:',
      '- When a skill is invoked below (such as poteto-help, sharpen, reframe, or a custom skill), follow its real workflow for crafting/rewriting prompts: read its referenced files (such as references/prompting.md, references/recipes.md, docs/harness/dsh.md) via read_file, inspect installed skills via list_skills (including project verify-* or formal-verification skills), and load any skill you plan to recommend via skill({ name }) before recommending it.',
      '- When the draft mentions a bug, feature, package, component, or file in the workspace, use search_files / list_dir / read_file to ground the rewritten prompt in REAL file paths, symbols, and verification commands.',
      '- Batch independent read-only tool calls in parallel in the same turn and stay concise (aim for 1 to 4 tool turns).',
      '- NEVER execute, implement, or answer the user task itself. Your sole deliverable is the final rewritten prompt inside <prompt>...</prompt> and <meta>...</meta>.',
    ].join('\n'))
  }

  if (invokedSkillBlock) {
    guideParts.push(invokedSkillBlock)
  } else if (skillContent) {
    guideParts.push(`Installed skill reference (${mode.skillName}):\n${skillContent.slice(0, 8000)}`)
  }
  if (extraReference) {
    guideParts.push(`Prompting reference (${mode.extraRefRel}):\n${extraReference.slice(0, 6000)}`)
  }
  if (!invokedSkillBlock && !skillContent && mode.fallbackRules) {
    guideParts.push(`Optimization rules:\n${mode.fallbackRules}`)
  }
  if (mode.instruction) {
    guideParts.push(`Custom mode instructions:\n${mode.instruction}`)
  }

  const skillCatalogLines = mode.routeSkills && Array.isArray(availableSkills) && availableSkills.length > 0
    ? availableSkills
      .slice(0, 50)
      .map(s => `- /${s.name}${s.description ? `: ${s.description.slice(0, 120)}` : ''}`)
      .join('\n')
    : ''

  const system = [
    'You are an inline prompt optimizer agent inside DeepSeek Harness (DSH).',
    'Your sole job is to rewrite the user draft prompt before they send it to their coding agent. Never execute the task or answer the question itself.',
    '',
    'Hard rules:',
    '1. Match the language of the user draft unless the refinement instruction explicitly asks to translate.',
    '2. Preserve exact file paths, symbol names, commands, URLs, @file mentions, and concrete facts from the draft, and ground any new paths/commands/skills in verified tool observations.',
    '3. Never fabricate file paths, stack traces, test commands, or business decisions that were neither in the draft/context nor verified via your read-only tools.',
    '4. If a critical detail (such as a pass/fail verification criterion or product preference) cannot be verified from the workspace and is missing, keep the prompt clean and put at most 2 optional additions in metadata `missingChecks`.',
    selectionOnly
      ? '5. The user selected only a fragment of their draft. Rewrite ONLY that fragment so it drops cleanly back into place.'
      : existingSlash
        ? `5. The draft already starts with "${existingSlash}". Keep that leading command unless it clearly conflicts with the user intent.`
        : '5. Do NOT prepend a slash skill command inside <prompt> unless the prompt text specifically needs an inline skill reference; put the primary recommended slash skill in metadata `suggestedSkill` so the UI offers it as a one-click chip.',
    '6. Once you have finished your read-only checks, output ONLY the final <prompt>...</prompt> and <meta>...</meta> blocks with zero extra commentary.',
    '',
    ...guideParts,
    ...(skillCatalogLines ? ['', 'Installed user-invocable skills in this environment:', skillCatalogLines] : []),
    '',
    'Final response format (strictly follow these exact tags on your final answer, nothing before <prompt> or after </meta>):',
    '<prompt>',
    'Write only the rewritten prompt here.',
    '</prompt>',
    '<meta>',
    '{"suggestedSkill":"","suggestedSkillReason":"","missingChecks":[{"label":"","insertText":""}],"summary":""}',
    '</meta>',
    '',
    'Metadata constraints:',
    '- suggestedSkill: "" or one verified installed slash command like "/poteto-mode" (only when a slash skill genuinely fits and no slash command is already in the draft).',
    '- suggestedSkillReason: short reason (<= 56 chars, in the draft language) or "".',
    '- missingChecks: 0 to 2 genuinely helpful missing items; each has a short chip label (<= 24 chars) and a concrete single-line insertText template the user can append and fill in.',
    '- summary: 1 short sentence (<= 80 chars, in the draft language) summarizing the key improvement and any skill/codebase grounding used.',
  ].join('\n')

  const userParts = []
  if (workspaceName || cwd) {
    userParts.push(`Workspace: ${workspaceName || cwd}${cwd ? ` (cwd: ${cwd})` : ''}`)
  }
  if (Array.isArray(contextTurns) && contextTurns.length > 0) {
    const rendered = contextTurns
      .map(turn => `[${turn.role}]: ${turn.text}`)
      .join('\n')
    userParts.push(`Recent conversation context (reference only, do not answer it):\n${rendered}`)
  }
  userParts.push(
    selectionOnly
      ? `Original selected fragment to optimize:\n${draft}`
      : `Original draft prompt to optimize:\n${draft}`,
  )
  if (previousResult && refineInstruction) {
    userParts.push(`Previous optimized version:\n${previousResult}`)
    userParts.push(`User refinement request:\n${refineInstruction}`)
  } else if (refineInstruction) {
    userParts.push(`Additional user preference:\n${refineInstruction}`)
  }

  return {
    system,
    messages: [{ role: 'user', content: [{ type: 'text', text: userParts.join('\n\n') }] }],
  }
}

function trimPartialClosingTag(text, tag) {
  const maxCheck = Math.min(text.length, tag.length - 1)
  for (let len = maxCheck; len >= 1; len -= 1) {
    if (text.endsWith(tag.slice(0, len))) {
      return text.slice(0, text.length - len)
    }
  }
  return text
}

function stripSingleLeadingNewline(text) {
  if (text.startsWith('\r\n')) return text.slice(2)
  if (text.startsWith('\n')) return text.slice(1)
  return text
}

function stripOuterFence(text) {
  const trimmed = text.trim()
  const match = /^```(?:markdown|md|text|prompt)?\r?\n([\s\S]*?)\r?\n```$/.exec(trimmed)
  return match ? match[1].trim() : trimmed
}

export function extractStreamPreview(raw) {
  const src = String(raw ?? '')
  if (!src) return ''
  const openTag = '<prompt>'
  const closeTag = '</prompt>'
  const openIdx = src.indexOf(openTag)
  if (openIdx >= 0) {
    const afterOpen = stripSingleLeadingNewline(src.slice(openIdx + openTag.length))
    const closeIdx = afterOpen.indexOf(closeTag)
    if (closeIdx >= 0) {
      return afterOpen.slice(0, closeIdx).trimEnd()
    }
    return trimPartialClosingTag(afterOpen, closeTag)
  }
  const lead = src.trimStart()
  if (lead.startsWith('<') && lead.length < openTag.length && openTag.startsWith(lead)) {
    return ''
  }
  const metaIdx = src.indexOf('<meta>')
  if (metaIdx >= 0) return src.slice(0, metaIdx).trimEnd()
  return trimPartialClosingTag(src, '<meta>')
}

function sanitizeMeta(metaObj, existingSlash) {
  const out = {
    suggestedSkill: '',
    suggestedSkillReason: '',
    missingChecks: [],
    summary: '',
  }
  if (!metaObj || typeof metaObj !== 'object') return out
  if (!existingSlash && typeof metaObj.suggestedSkill === 'string') {
    const rawSkill = metaObj.suggestedSkill.trim()
    const normalizedSkill = rawSkill && !rawSkill.startsWith('/') ? `/${rawSkill}` : rawSkill
    if (/^\/[a-zA-Z0-9][a-zA-Z0-9:_-]{0,63}$/.test(normalizedSkill)) {
      out.suggestedSkill = normalizedSkill
      out.suggestedSkillReason = trimText(metaObj.suggestedSkillReason, 96)
    }
  }
  if (Array.isArray(metaObj.missingChecks)) {
    for (const item of metaObj.missingChecks) {
      if (out.missingChecks.length >= 2) break
      if (!item || typeof item !== 'object') continue
      const label = trimText(item.label, 48)
      const insertText = trimText(item.insertText, 240)
      if (!label || !insertText) continue
      out.missingChecks.push({ label, insertText })
    }
  }
  out.summary = trimText(metaObj.summary, 160)
  return out
}

export function parseOptimizeOutput(raw, originalDraft = '') {
  const src = String(raw ?? '').trim()
  const existingSlash = extractLeadingSlashCommand(originalDraft)
  const promptMatch = /<prompt>([\s\S]*?)<\/prompt>/.exec(src)
  const metaMatch = /<meta>([\s\S]*?)<\/meta>/.exec(src)

  let optimizedPrompt = ''
  if (promptMatch) {
    optimizedPrompt = promptMatch[1].trim()
  } else {
    const openIdx = src.indexOf('<prompt>')
    if (openIdx >= 0) {
      const rest = src.slice(openIdx + '<prompt>'.length)
      const metaIdx = rest.indexOf('<meta>')
      optimizedPrompt = (metaIdx >= 0 ? rest.slice(0, metaIdx) : rest).trim()
    } else {
      const metaIdx = src.indexOf('<meta>')
      const body = metaIdx >= 0 ? src.slice(0, metaIdx) : src
      optimizedPrompt = stripOuterFence(body)
    }
  }

  let parsedMeta = null
  if (metaMatch) {
    const metaText = metaMatch[1].trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
    try {
      parsedMeta = JSON.parse(metaText)
    } catch {
      const braceStart = metaText.indexOf('{')
      const braceEnd = metaText.lastIndexOf('}')
      if (braceStart >= 0 && braceEnd > braceStart) {
        try {
          parsedMeta = JSON.parse(metaText.slice(braceStart, braceEnd + 1))
        } catch {}
      }
    }
  }

  const meta = sanitizeMeta(parsedMeta, existingSlash)
  return {
    optimizedPrompt,
    ...meta,
  }
}
