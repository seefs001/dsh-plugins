export const MAX_DRAFT_CHARS = 32_000
export const MAX_REFINE_CHARS = 2_000
export const MAX_CUSTOM_MODES = 24
export const MAX_CUSTOM_INSTRUCTION_CHARS = 8_000

const MAX_CATALOG_SKILLS = 160
const MAX_RECOMMENDED_SKILLS = 4
const VALID_SKILL_ROLES = new Set(['primary', 'companion', 'alternative'])
const POTETO_KEEP_HEADINGS = new Set([
  'pick a skill',
  'playbooks and principles',
  'make pstack my own',
])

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

function compactPotetoSkillText(rawText) {
  const src = String(rawText ?? '')
  if (!src || !/^## Pick a skill\b/m.test(src)) return src
  const hasWrapper = src.includes('<skill_instructions>') && src.includes('</skill_instructions>')
  const body = hasWrapper
    ? src.slice(src.indexOf('<skill_instructions>') + '<skill_instructions>'.length, src.lastIndexOf('</skill_instructions>')).trim()
    : src
  const chunks = body.split(/(?=^## )/m)
  const kept = []
  for (const chunk of chunks) {
    const match = /^## ([^\r\n]+)/.exec(chunk)
    if (!match) continue
    if (POTETO_KEEP_HEADINGS.has(match[1].trim().toLowerCase())) {
      kept.push(chunk.trim())
    }
  }
  if (kept.length === 0) return src
  const compactBody = kept.join('\n\n')
  if (!hasWrapper) return compactBody
  const prefix = src.slice(0, src.indexOf('<skill_instructions>') + '<skill_instructions>'.length)
  const suffix = src.slice(src.lastIndexOf('</skill_instructions>'))
  return `${prefix}\n${compactBody}\n${suffix}`
}

function isProjectSkill(skill) {
  if (!skill || typeof skill !== 'object') return false
  if (skill.isProject === true) return true
  return skill.source === 'project-dsh' || skill.source === 'project-agents'
}

function formatSkillCatalog(availableSkills, alreadyDescribedText = '') {
  if (!Array.isArray(availableSkills) || availableSkills.length === 0) return ''
  const describedNames = new Set(
    (String(alreadyDescribedText ?? '').match(/\/[a-zA-Z0-9][a-zA-Z0-9:_-]*/g) ?? []).map(s => s.slice(1)),
  )
  const projectSkills = []
  const alreadyCovered = []
  const otherSkills = []
  let principleCount = 0
  for (const item of availableSkills) {
    if (!item || typeof item.name !== 'string' || !item.name) continue
    if (item.name.startsWith('principle-')) {
      principleCount += 1
      continue
    }
    if (isProjectSkill(item)) {
      projectSkills.push(item)
    } else if (describedNames.has(item.name)) {
      alreadyCovered.push(item)
    } else {
      otherSkills.push(item)
    }
  }
  projectSkills.sort((a, b) => a.name.localeCompare(b.name))
  alreadyCovered.sort((a, b) => a.name.localeCompare(b.name))
  otherSkills.sort((a, b) => a.name.localeCompare(b.name))

  const lines = []
  for (const s of projectSkills) {
    const desc = s.description ? `: ${s.description.slice(0, 80)}` : ''
    lines.push(`- /${s.name} [project]${desc}`)
  }
  if (alreadyCovered.length > 0) {
    lines.push(`- Verified pstack skills installed: ${alreadyCovered.map(s => `/${s.name}`).join(', ')}`)
  }
  const otherCap = Math.max(0, MAX_CATALOG_SKILLS - projectSkills.length - alreadyCovered.length)
  for (const s of otherSkills.slice(0, otherCap)) {
    const desc = s.description ? `: ${s.description.slice(0, 44)}` : ''
    lines.push(`- /${s.name}${desc}`)
  }
  if (otherSkills.length > otherCap) {
    lines.push(`- ... (${otherSkills.length - otherCap} more; call list_skills(query) if needed)`)
  }
  if (principleCount > 0) {
    lines.push(`- Plus ${principleCount} /principle-* skills (call list_skills(query="principle") if needed).`)
  }
  return lines.join('\n')
}

function formatEnvironmentState(envState) {
  if (!envState || typeof envState !== 'object') return ''
  const lines = []
  if (typeof envState.hasPstackModels === 'boolean') {
    lines.push(
      envState.hasPstackModels
        ? '- ~/.dsh/pstack-models.md: present.'
        : '- ~/.dsh/pstack-models.md: missing (mention /setup-pstack if setup or model budget matters).',
    )
  }
  if (Array.isArray(envState.projectVerifySkills)) {
    lines.push(
      envState.projectVerifySkills.length > 0
        ? `- Project verify skills: ${envState.projectVerifySkills.map(s => `/${s}`).join(', ')}.`
        : '- Project verify skills: none (mention /create-verification-skill when scripted e2e proof is needed).',
    )
  }
  if (Array.isArray(envState.projectFormalSkills)) {
    lines.push(
      envState.projectFormalSkills.length > 0
        ? `- Project formal-verification skills: ${envState.projectFormalSkills.map(s => `/${s}`).join(', ')} (mention /maintain-formal-verification-skill if covered code changed).`
        : '- Project formal-verification skills: none (mention /create-formal-verification-skill for races/invariants).',
    )
  }
  return lines.length > 0 ? `Workspace & pstack state:\n${lines.join('\n')}` : ''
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
    guideParts.push(
      routeSkills
        ? [
          'Read-only tools (search_files, list_dir, read_file, skill, list_skills) are available, but prioritize speed:',
          '- Everything needed for /poteto-help routing (skill table, prompting.md, recipes.md, installed skills, and workspace state) is ALREADY inlined below. Do NOT call read_file on docs/harness/dsh.md, references/*, or poteto-help/SKILL.md, and do NOT call list_skills or skill() just to verify skills already listed below.',
          '- Default to 0 tool calls and output <prompt> immediately when the draft and context already give enough detail. Only run at most 1 parallel batch of search_files / list_dir when grounding a specific ambiguous file path or package genuinely improves the prompt.',
          '- NEVER execute or answer the user task itself.',
        ].join('\n')
        : [
          'Read-only tools (search_files, list_dir, read_file, skill, list_skills) are available, but prioritize speed:',
          '- Default to 0 tool calls when the draft and context suffice. Only make at most 1 parallel tool turn to verify specific workspace paths, symbols, or an unfamiliar skill when genuinely helpful.',
          '- NEVER execute or answer the user task itself.',
        ].join('\n'),
    )
  }

  let skillGuideText = ''
  if (invokedSkillBlock) {
    skillGuideText = routeSkills && mode?.skillName === 'poteto-help'
      ? compactPotetoSkillText(invokedSkillBlock)
      : invokedSkillBlock
    guideParts.push(skillGuideText)
  } else if (skillContent) {
    skillGuideText = routeSkills && mode?.skillName === 'poteto-help'
      ? compactPotetoSkillText(skillContent).slice(0, 8000)
      : skillContent.slice(0, 8000)
    guideParts.push(`Installed skill reference (${mode.skillName}):\n${skillGuideText}`)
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

  const skillCatalogLines = routeSkills ? formatSkillCatalog(availableSkills, skillGuideText) : ''

  const rule4 = selectionOnly
    ? '4. Rewrite ONLY the selected fragment so it drops cleanly back into place.'
    : routeSkills
      ? existingSlash
        ? `4. Follow poteto-help routing and recipes: keep "${existingSlash}" if it fits, or adjust/supplement with better-fitting installed skills (e.g. project /verify-*, /architect, /pstack-tdd, /how + /why, /interrogate). Report every recommended skill and why in \`recommendedSkills\`.`
        : '4. Follow poteto-help routing and recipes: put the right installed slash skill(s) directly inside <prompt> (e.g. leading /poteto-mode for non-trivial work, standalone /how + /why, /interrogate, /blast-radius, /sharpen, /reframe, /in-your-own-words, /recall, /ketchup, /swarm, /arena, /no-prose when it fits better, or /poteto-mode paired with project /verify-*, /architect, /pstack-tdd). Avoid redundant chains /poteto-mode already handles. List every recommended skill and why in `recommendedSkills`.'
      : existingSlash
        ? `4. Keep the leading command "${existingSlash}" unless it clearly conflicts with user intent.`
        : '4. Do NOT prepend a slash skill command inside <prompt>; put any helpful skill in `recommendedSkills` / `suggestedSkill`.'

  const system = [
    'You are a fast inline prompt optimizer inside DeepSeek Harness (DSH). Rewrite the user draft before sending; never execute or answer the task.',
    '',
    'Hard rules:',
    '1. Match the draft language unless asked to translate.',
    '2. Preserve exact file paths, symbols, commands, URLs, and @file mentions; never fabricate unverified paths, stack traces, or commands.',
    '3. Keep the rewritten prompt concise and direct. Put at most 2 genuinely missing items in `missingChecks`.',
    rule4,
    '5. Output ONLY `<prompt>...</prompt>` and `<meta>...</meta>` with zero extra commentary.',
    '',
    ...guideParts,
    ...(skillCatalogLines ? ['', 'Installed user-invocable skills:', skillCatalogLines] : []),
    '',
    'Output format (strict tags, nothing before <prompt> or after </meta>):',
    '<prompt>',
    'Rewritten prompt only.',
    '</prompt>',
    '<meta>',
    '{"recommendedSkills":[{"name":"","reason":"","role":"primary"}],"suggestedSkill":"","suggestedSkillReason":"","missingChecks":[{"label":"","insertText":""}],"summary":""}',
    '</meta>',
    '',
    'Metadata rules:',
    routeSkills
      ? '- recommendedSkills: 1-4 verified installed slash skills (primary first), each `{name, reason (<=100 chars, draft language), role: "primary"|"companion"|"alternative"}`.'
      : '- recommendedSkills: [] or 1-3 relevant installed slash skills `{name, reason (<=100 chars), role}`.',
    '- suggestedSkill / suggestedSkillReason: match the first primary skill (or "").',
    '- missingChecks: 0-2 items `{label (<=24 chars), insertText}`.',
    '- summary: 1 short sentence (<=100 chars, draft language).',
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
