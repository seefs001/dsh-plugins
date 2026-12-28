export const MAX_DRAFT_CHARS = 32_000
export const MAX_REFINE_CHARS = 2_000
export const MAX_CUSTOM_MODES = 24
export const MAX_CUSTOM_INSTRUCTION_CHARS = 8_000

const MAX_CATALOG_SKILLS = 160
const MAX_RECOMMENDED_SKILLS = 4
const VALID_SKILL_ROLES = new Set(['primary', 'companion', 'alternative'])

const POTETO_FALLBACK_RULES = [
  'Act as /poteto-help: first pick the right installed slash skill(s) for the task (defaulting to /poteto-mode for non-trivial work, or naming a specific skill such as /how, /why, /interrogate, /blast-radius, /sharpen, /reframe, /in-your-own-words, /recall, /ketchup, /swarm, /arena, /no-prose when it fits better, plus project /verify-* or formal-verification skills when relevant).',
  'Rewrite the prompt so it is directly ready to send with the appropriate slash skill invocation(s) in place, stating the concrete goal, a pass/fail done check, the proof to show (real command output, flow, stored value, or before/after measurement), what the user already knows, and hard constraints.',
  'Leave out step-by-step implementation plans, redundant hand-written skill chains that /poteto-mode already handles, and premature root-cause guesses unless the user explicitly confirmed them.',
  'Keep the prompt concise and direct: a few sharp sentences beat a bloated spec.',
  'In metadata `recommendedSkills`, list each recommended installed skill with a clear short reason explaining why it fits this task.',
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
    extraRefRels: Object.freeze(['references/prompting.md', 'references/recipes.md']),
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

function isProjectSkill(skill) {
  if (!skill || typeof skill !== 'object') return false
  if (skill.isProject === true) return true
  return skill.source === 'project-dsh' || skill.source === 'project-agents'
}

function formatSkillCatalog(availableSkills) {
  if (!Array.isArray(availableSkills) || availableSkills.length === 0) return ''
  const regular = []
  let principleCount = 0
  for (const item of availableSkills) {
    if (!item || typeof item.name !== 'string' || !item.name) continue
    if (item.name.startsWith('principle-')) {
      principleCount += 1
      continue
    }
    regular.push(item)
  }
  const ordered = regular.toSorted((a, b) => {
    const aProj = isProjectSkill(a) ? 0 : 1
    const bProj = isProjectSkill(b) ? 0 : 1
    if (aProj !== bProj) return aProj - bProj
    return a.name.localeCompare(b.name)
  })
  const lines = ordered
    .slice(0, MAX_CATALOG_SKILLS)
    .map(s => {
      const tag = isProjectSkill(s) ? ' [project]' : ''
      const desc = s.description ? `: ${s.description.slice(0, 96)}` : ''
      return `- /${s.name}${tag}${desc}`
    })
  if (ordered.length > MAX_CATALOG_SKILLS) {
    lines.push(`- ... (${ordered.length - MAX_CATALOG_SKILLS} more skills; call list_skills with a query to inspect)`)
  }
  if (principleCount > 0) {
    lines.push(`- Plus ${principleCount} /principle-* one-rule skills (invoked on demand or steered by principle name; use list_skills(query="principle") if needed).`)
  }
  return lines.join('\n')
}

function formatEnvironmentState(envState) {
  if (!envState || typeof envState !== 'object') return ''
  const lines = []
  if (typeof envState.hasPstackModels === 'boolean') {
    lines.push(
      envState.hasPstackModels
        ? '- ~/.dsh/pstack-models.md: present (/setup-pstack has already been configured).'
        : '- ~/.dsh/pstack-models.md: missing (/setup-pstack has not run yet; roles use defaults until the user runs /setup-pstack).',
    )
  }
  if (Array.isArray(envState.projectVerifySkills)) {
    lines.push(
      envState.projectVerifySkills.length > 0
        ? `- Project app-verification skills installed: ${envState.projectVerifySkills.map(s => `/${s}`).join(', ')}.`
        : '- Project app-verification skills (verify-*): none found in this workspace (mention /create-verification-skill when the task needs scripted end-to-end proof).',
    )
  }
  if (Array.isArray(envState.projectFormalSkills)) {
    lines.push(
      envState.projectFormalSkills.length > 0
        ? `- Project formal-verification skills installed: ${envState.projectFormalSkills.map(s => `/${s}`).join(', ')} (mention /maintain-formal-verification-skill if covered code changes).`
        : '- Project formal-verification skills: none found in this workspace (mention /create-formal-verification-skill when the task targets races, concurrency, or invariants).',
    )
  }
  return lines.length > 0 ? `Detected pstack & workspace skill state:\n${lines.join('\n')}` : ''
}

export function buildOptimizationMessages({
  mode,
  invokedSkillBlock,
  skillContent,
  extraReference,
  extraReferences,
  availableSkills,
  envState,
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
  const routeSkills = Boolean(mode?.routeSkills)
  const guideParts = []

  if (useTools) {
    guideParts.push([
      'You have read-only tools (skill, list_skills, read_file, list_dir, search_files). USE THEM actively when helpful instead of guessing:',
      '- When a skill is invoked below (such as poteto-help, sharpen, reframe, or a custom skill), follow its real workflow for crafting/rewriting prompts: read any referenced files not already inlined below (such as docs/harness/dsh.md or references/*) via read_file, inspect installed skills via list_skills when needed, and load any specific skill you plan to recommend (other than poteto-help itself) via skill({ name }) before recommending it.',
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
  const refList = []
  if (Array.isArray(extraReferences) && extraReferences.length > 0) {
    for (const ref of extraReferences) {
      if (ref && typeof ref.content === 'string' && ref.content.trim()) {
        refList.push({ rel: ref.rel || mode.extraRefRel || 'reference', content: ref.content.trim() })
      }
    }
  } else if (extraReference) {
    refList.push({ rel: mode.extraRefRel || 'reference', content: String(extraReference).trim() })
  }
  for (const ref of refList) {
    guideParts.push(`Prompting reference (${ref.rel}):\n${ref.content.slice(0, 6000)}`)
  }
  if (!invokedSkillBlock && !skillContent && mode.fallbackRules) {
    guideParts.push(`Optimization rules:\n${mode.fallbackRules}`)
  }
  if (mode.instruction) {
    guideParts.push(`Custom mode instructions:\n${mode.instruction}`)
  }
  const envBlock = routeSkills ? formatEnvironmentState(envState) : ''
  if (envBlock) {
    guideParts.push(envBlock)
  }

  const skillCatalogLines = routeSkills ? formatSkillCatalog(availableSkills) : ''

  const rule5 = selectionOnly
    ? '5. The user selected only a fragment of their draft. Rewrite ONLY that fragment so it drops cleanly back into place.'
    : routeSkills
      ? existingSlash
        ? `5. Follow poteto-help's skill-routing and recipe style faithfully: the draft starts with "${existingSlash}". Keep it if it fits, or adjust/supplement it with better-fitting installed skills (such as a project /verify-* skill, /architect, /pstack-tdd, /how + /why, /interrogate, /blast-radius, /sharpen, /reframe). Always report every recommended skill and why it applies in metadata \`recommendedSkills\`.`
        : '5. Follow poteto-help\'s skill-routing and recipe style faithfully: include the appropriate slash skill invocation(s) directly inside <prompt> so the prompt is immediately ready to send (adapted from references/recipes.md, e.g. leading /poteto-mode for non-trivial tasks, a targeted standalone skill like /how + /why, /interrogate, /blast-radius, /sharpen, /reframe, /in-your-own-words, /recall, /ketchup, /swarm, /arena, /no-prose when it fits better, or /poteto-mode paired with a relevant project /verify-* skill, /architect, or /pstack-tdd). Do NOT invent redundant skill chains that /poteto-mode already runs automatically. Always explain WHICH skills to use and WHY in metadata `recommendedSkills`.'
      : existingSlash
        ? `5. The draft already starts with "${existingSlash}". Keep that leading command unless it clearly conflicts with the user intent.`
        : '5. Do NOT prepend a slash skill command inside <prompt> unless the prompt text specifically needs an inline skill reference; put any genuinely helpful slash skill in metadata `recommendedSkills` / `suggestedSkill`.'

  const system = [
    'You are an inline prompt optimizer agent inside DeepSeek Harness (DSH).',
    'Your sole job is to rewrite the user draft prompt before they send it to their coding agent. Never execute the task or answer the question itself.',
    '',
    'Hard rules:',
    '1. Match the language of the user draft unless the refinement instruction explicitly asks to translate.',
    '2. Preserve exact file paths, symbol names, commands, URLs, @file mentions, and concrete facts from the draft, and ground any new paths/commands/skills in verified tool observations.',
    '3. Never fabricate file paths, stack traces, test commands, or business decisions that were neither in the draft/context nor verified via your read-only tools.',
    '4. If a critical detail (such as a pass/fail verification criterion or product preference) cannot be verified from the workspace and is missing, keep the prompt clean and put at most 2 optional additions in metadata `missingChecks`.',
    rule5,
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
    '{"recommendedSkills":[{"name":"","reason":"","role":"primary"}],"suggestedSkill":"","suggestedSkillReason":"","missingChecks":[{"label":"","insertText":""}],"summary":""}',
    '</meta>',
    '',
    'Metadata constraints:',
    routeSkills
      ? '- recommendedSkills: 1 to 4 verified installed slash skills that fit this task (ordered primary first), mirroring what /poteto-help tells the user in chat. Each entry has `name` (e.g. "/poteto-mode", "/verify-dsh-plugins", "/how", "/why", "/interrogate"), `reason` (concise explanation <= 100 chars in the draft language saying WHY to use this skill here), and `role` ("primary" for the main entry command, "companion" for a skill paired in the same prompt or follow-up such as /verify-* or /why or /architect, "alternative" for an optional lighter/different skill the user might pick instead).'
      : '- recommendedSkills: [] or 1 to 3 verified installed slash skills only when clearly relevant, each with `name`, `reason` (<= 100 chars in the draft language), and `role` ("primary" | "companion" | "alternative").',
    '- suggestedSkill: match the first primary skill in `recommendedSkills` (e.g. "/poteto-mode"), or "" if none.',
    '- suggestedSkillReason: match the reason for `suggestedSkill` (<= 80 chars, in the draft language), or "".',
    '- missingChecks: 0 to 2 genuinely helpful missing items; each has a short chip label (<= 24 chars) and a concrete single-line insertText template the user can append and fill in.',
    '- summary: 1 short sentence (<= 100 chars, in the draft language) summarizing the skill choice, key improvement, and any workspace/pstack state note.',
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

function normalizeSlashSkill(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return /^\/[a-zA-Z0-9][a-zA-Z0-9:_-]{0,63}$/.test(normalized) ? normalized : ''
}

function sanitizeMeta(metaObj, existingSlash) {
  const out = {
    recommendedSkills: [],
    suggestedSkill: '',
    suggestedSkillReason: '',
    missingChecks: [],
    summary: '',
  }
  if (!metaObj || typeof metaObj !== 'object') return out
  const seenSkills = new Set()
  if (Array.isArray(metaObj.recommendedSkills)) {
    for (const item of metaObj.recommendedSkills) {
      if (out.recommendedSkills.length >= MAX_RECOMMENDED_SKILLS) break
      if (typeof item === 'string') {
        const skillName = normalizeSlashSkill(item)
        if (!skillName || seenSkills.has(skillName)) continue
        seenSkills.add(skillName)
        out.recommendedSkills.push({
          name: skillName,
          reason: '',
          role: out.recommendedSkills.length === 0 ? 'primary' : 'companion',
        })
        continue
      }
      if (!item || typeof item !== 'object') continue
      const skillName = normalizeSlashSkill(item.name ?? item.skill)
      if (!skillName || seenSkills.has(skillName)) continue
      seenSkills.add(skillName)
      const rawRole = typeof item.role === 'string' ? item.role.trim().toLowerCase() : ''
      const role = VALID_SKILL_ROLES.has(rawRole)
        ? rawRole
        : (out.recommendedSkills.length === 0 ? 'primary' : 'companion')
      out.recommendedSkills.push({
        name: skillName,
        reason: trimText(item.reason, 140),
        role,
      })
    }
  }
  const legacySkill = normalizeSlashSkill(metaObj.suggestedSkill)
  const legacyReason = trimText(metaObj.suggestedSkillReason, 140)
  if (legacySkill && !seenSkills.has(legacySkill) && out.recommendedSkills.length < MAX_RECOMMENDED_SKILLS) {
    seenSkills.add(legacySkill)
    out.recommendedSkills.unshift({
      name: legacySkill,
      reason: legacyReason,
      role: 'primary',
    })
  }
  if (!existingSlash) {
    const primary = out.recommendedSkills.find(item => item.role === 'primary') ?? out.recommendedSkills[0] ?? null
    if (primary) {
      out.suggestedSkill = primary.name
      out.suggestedSkillReason = trimText(primary.reason || legacyReason, 96)
    } else if (legacySkill) {
      out.suggestedSkill = legacySkill
      out.suggestedSkillReason = trimText(legacyReason, 96)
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
  out.summary = trimText(metaObj.summary, 180)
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
