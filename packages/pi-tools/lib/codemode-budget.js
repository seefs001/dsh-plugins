import { MAX_STORE_TOTAL_CHARS, MAX_STORE_VALUE_CHARS } from '@earendil-works/pi-codemode'
import { CODEMODE_DESCRIPTION, createCodemodeToolDefinition as createNativeTool, sliceHead, sliceTail, writeOutputFile } from './pi.js'
import { borrowRunnerPool } from './moe-runner.js'

const DEFAULT_TOKENS = 2000
// external: Pi output estimator counts 4 UTF-16 code units per token
const TEXT_BUDGET = DEFAULT_TOKENS * 4
const MIN_ITEM_BUDGET = 48
const ITEM_HEAD_RATIO = 0.65
const SPILL_PRETTY_LINE_LIMIT = 32 * 1024
const MAX_UNION_VARIANTS = 4
const MAX_NESTED_UNION_CHARS = 140
const MAX_LISTED_CLASSIFIERS = 6
const ITEM_HEADER = /^(?:==> text \d+\/\d+ <==|<console_output>|Script error:)\n/
const DOCS_REFERENCE_RE = /When a script does not work as described: [^\n]+\./u
const CLASSIFIER_PROMPT_GUIDELINE = 'When a classifier model is available in codemode, use models.classify() with Promise.all to filter, triage, categorize, score, or denoise bulk items inside the script instead of returning raw bulk output.'

const HOST_DESCRIPTION = [
  CODEMODE_DESCRIPTION
    .replace('Before first use,', 'For unfamiliar tools,')
    .replace('"max_output_tokens": 10000', `"max_output_tokens": ${DEFAULT_TOKENS}`),
  'Use direct tools for a single read/edit/bash call; use codemode when batching 2+ calls or filtering large output. Use `Promise.allSettled` for independent reads so one missing path cannot abort the batch. Filter `r.status === "fulfilled" ? r.value : String(r.reason)` before output. Unfinished calls are cancelled on exit.',
  `MoeJS: tools.read truncates at 50 KB / 2000 lines with a trailing [...] notice (never JSON.parse >50 KB or >2000-line files via tools.read; filter with tools.bash). Batch text shares ~${TEXT_BUDGET} chars by default; overflow links to a file. Only successful scripts commit store() writes. load(key) returns undefined on a miss. store(): ${MAX_STORE_VALUE_CHARS} JSON chars/value, ${MAX_STORE_TOTAL_CHARS} chars total including keys. Use session scratch for larger data.`,
  'Helpers (including ALL_TOOLS ([{name,description}]), searchTools, describeTool, describeNamespace) are globals, not tools. Missing tools throw even with `?.`; check `"name" in tools` first.',
].join('\n')

function resolveLocalRef(schema, root) {
  const seen = new Set()
  let current = schema
  while (current && typeof current === 'object' && !seen.has(current)) {
    const ref = current.$ref
    if (typeof ref !== 'string' || !ref.startsWith('#/')) break
    seen.add(current)
    let target = root
    for (const part of ref.slice(2).split('/')) {
      const key = part.replaceAll('~1', '/').replaceAll('~0', '~')
      if (!target || typeof target !== 'object' || !Object.hasOwn(target, key)) {
        target = undefined
        break
      }
      target = target[key]
    }
    if (!target || typeof target !== 'object') break
    current = target
  }
  return current
}

function describeObjectFields(schema, root, depth) {
  const resolved = resolveLocalRef(schema, root)
  if (!resolved || typeof resolved !== 'object') return undefined
  const { type, properties, required } = resolved
  if (type !== 'object' || !properties || typeof properties !== 'object') return undefined
  const requiredNames = new Set(Array.isArray(required) ? required : [])
  const fields = Object.entries(properties).map(([name, field]) => {
    const constValue = resolveLocalRef(field, root)?.const
    let nested
    if (constValue !== undefined) {
      nested = JSON.stringify(constValue)
    } else if (depth > 0) {
      nested = describeObjectFields(field, root, depth - 1) ?? describeUnionObjectFields(field, root)
    }
    return `${name}${requiredNames.has(name) ? '' : '?'}${nested ? `: ${nested}` : ''}`
  })
  return `{ ${fields.join(', ')} }`
}

function describeUnionObjectFields(schema, root) {
  const resolved = resolveLocalRef(schema, root)
  if (!resolved || typeof resolved !== 'object') return undefined
  const variants = resolved.anyOf ?? resolved.oneOf
  if (!Array.isArray(variants) || variants.length === 0 || variants.length > MAX_UNION_VARIANTS) return undefined
  const described = variants.map(variant => describeObjectFields(variant, root, 0))
  if (!described.every(fields => fields !== undefined)) return undefined
  const joined = described.join(' | ')
  return joined.length <= MAX_NESTED_UNION_CHARS ? joined : undefined
}

function formatSpillContent(text) {
  const trimmed = text.trim()
  if ((trimmed.startsWith('{') || trimmed.startsWith('[')) && text.length > SPILL_PRETTY_LINE_LIMIT) {
    if (text.split('\n').some(line => line.length > SPILL_PRETTY_LINE_LIMIT)) {
      try {
        return JSON.stringify(JSON.parse(trimmed), null, 2)
      } catch {}
    }
  }
  return text
}

function joinTextParts(parts) {
  const out = []
  let last = ''
  for (const part of parts) {
    if (last !== '' && !last.endsWith('\n')) {
      out.push('\n')
      last = '\n'
    }
    out.push(part)
    if (part !== '') last = part
  }
  return out.join('')
}

function allocateItemBudgets(lengths, totalBudget) {
  const order = lengths.map((_, index) => index).toSorted((a, b) => lengths[a] - lengths[b])
  const limits = Array.from({ length: lengths.length })
  let remaining = totalBudget
  let left = lengths.length
  for (let i = 0; i < order.length; i++) {
    const index = order[i]
    const share = Math.floor(remaining / left)
    if (lengths[index] <= share) {
      limits[index] = lengths[index]
      remaining -= lengths[index]
      left--
    } else {
      const base = Math.floor(remaining / left)
      let extra = remaining - base * left
      for (let j = i; j < order.length; j++) {
        limits[order[j]] = base + (extra > 0 ? 1 : 0)
        if (extra > 0) extra--
      }
      break
    }
  }
  return limits
}

function truncateItem(text, limit) {
  if (text.length <= limit) return text
  const headerMatch = ITEM_HEADER.exec(text)
  const header = headerMatch ? headerMatch[0] : ''
  const body = text.slice(header.length)
  const bodyBudget = limit - header.length
  if (bodyBudget <= 0) return sliceHead(text, limit)
  const maxMarkerLen = `\n… (${body.length} chars omitted) …\n`.length
  if (bodyBudget >= maxMarkerLen + 80) {
    const avail = bodyBudget - maxMarkerLen
    const headLen = Math.ceil(avail * ITEM_HEAD_RATIO)
    const tailLen = avail - headLen
    const head = sliceHead(body, headLen)
    const tail = sliceTail(body, tailLen)
    const omitted = body.length - head.length - tail.length
    return `${header}${head}\n… (${omitted} chars omitted) …\n${tail}`
  }
  if (bodyBudget > 1) return `${header}${sliceHead(body, bodyBudget - 1)}…`
  return sliceHead(text, limit)
}

export function formatBudgetedText(textItems, budget = TEXT_BUDGET) {
  if (textItems.length <= 1) {
    const combined = textItems[0] ?? ''
    if (combined.length <= budget) return combined
    const half = Math.floor(budget / 2)
    return `${sliceHead(combined, half)}\n… output omitted …\n${sliceTail(combined, budget - half)}`
  }
  const available = budget - (textItems.length - 1)
  if (available < textItems.length * MIN_ITEM_BUDGET) {
    const combined = joinTextParts(textItems)
    const half = Math.floor(budget / 2)
    return `${sliceHead(combined, half)}\n… output omitted …\n${sliceTail(combined, budget - half)}`
  }
  const limits = allocateItemBudgets(textItems.map(item => item.length), available)
  return textItems.map((item, index) => truncateItem(item, limits[index])).join('\n')
}

export async function budgetCodemodeItems(items, explicitMaxTokens, fallbackTruncate, joinAdjacentText, output) {
  if (explicitMaxTokens !== undefined && !output) {
    return fallbackTruncate(joinAdjacentText(items), explicitMaxTokens)
  }
  const textItems = items.filter(item => item.type === 'text').map(item => item.text)
  const combined = joinTextParts(textItems)
  const budget = explicitMaxTokens === undefined ? TEXT_BUDGET : explicitMaxTokens * 4
  output?.inspect(textItems, items.length - textItems.length, combined.length, combined.length > budget)
  if (textItems.length === 0) return { items }
  if (combined.length <= budget) return { items: joinAdjacentText(items) }

  let path
  let footer
  try {
    const file = await writeOutputFile('pi-codemode', '.txt', formatSpillContent(combined))
    if (!output || await output.canRead(file)) path = file
    footer = path
      ? `\n\n[Full output: ${path} (read with offset/limit; use bash/python for >50KB JSON)]`
      : '\n\n[Full output unavailable under the current read policy.]'
  } catch (error) {
    footer = output
      ? '\n\n[Full output unavailable. Return a smaller selection.]'
      : `\n\n[Could not save the full output: ${error instanceof Error ? error.message : String(error)}]`
  }

  const previewBudget = output ? Math.max(Math.floor(budget * 0.75) - footer.length, 2) : budget
  const preview = `${formatBudgetedText(textItems, previewBudget)}${footer}`
  const images = items.filter(item => item.type === 'image')
  return {
    items: [{ type: 'text', text: preview }, ...images],
    ...(path ? { fullOutputPath: path } : {}),
  }
}

let cachedNativeDocsReference

function normalizeClassifiers(classifiers) {
  if (!Array.isArray(classifiers)) return []
  const seen = new Set()
  const out = []
  for (const entry of classifiers) {
    if (!entry || typeof entry !== 'object') continue
    const provider = typeof entry.provider === 'string' ? entry.provider.trim() : ''
    const id = typeof entry.id === 'string' && entry.id.trim()
      ? entry.id.trim()
      : (typeof entry.model === 'string' ? entry.model.trim() : '')
    if (!provider || !id) continue
    const key = `${provider}/${id}`
    if (seen.has(key)) continue
    seen.add(key)
    const input = Array.isArray(entry.input) && entry.input.length > 0
      ? [...new Set(entry.input.filter(item => item === 'text' || item === 'image'))]
      : ['text']
    if (input.length === 0) input.push('text')
    out.push({ provider, id, input, supportsImage: input.includes('image') })
  }
  return out
}

function extractNativeDocsReference(nativeDescription) {
  if (typeof nativeDescription !== 'string') return ''
  const match = DOCS_REFERENCE_RE.exec(nativeDescription)
  return match ? match[0] : ''
}

export function getNativeCodemodeDocsReference() {
  if (cachedNativeDocsReference === undefined) {
    cachedNativeDocsReference = extractNativeDocsReference(createNativeTool({ models: false }).description)
  }
  return cachedNativeDocsReference
}

function formatClassifierList(classifiers) {
  const shown = classifiers.slice(0, MAX_LISTED_CLASSIFIERS)
  const items = shown.map(model => `\`${model.provider}/${model.id}\` (${model.input.join(', ')})`)
  const overflow = classifiers.length - shown.length
  return overflow > 0 ? `${items.join(', ')}, +${overflow} more` : items.join(', ')
}

export function formatCodemodeModelsDescription(classifiers, { allowGeneric = false, docsReference = '' } = {}) {
  const normalized = normalizeClassifiers(classifiers)
  if (normalized.length === 0 && !allowGeneric) return ''
  const hasVision = normalized.some(model => model.supportsImage)
  const classifySig = hasVision
    ? '`await models.classify(model, { state, images?, questions })`'
    : '`await models.classify(model, { state, questions })`'
  const availableNote = normalized.length > 0 ? ` — available: ${formatClassifierList(normalized)}` : ''
  const imageHint = hasVision ? ' Pass `images: [await tools.read({ path })]` only to `image`-capable models.' : ''
  const docsHint = docsReference ? ` ${docsReference}` : ''
  return [
    `\`models\`: classifier runtime (\`await models.getAvailableOfType("classifier")\`, ${classifySig})${availableNote}. Use with \`Promise.all\` (auto-queued, max 4 concurrent) for batch semantic filtering, triage, categorization, scoring, or denoising over many items before returning concise results.`,
    `\`questions\`: \`{ <id>: { type: "choice", instructions, criteria: { <label>: <meaning> } } | { type: "score", instructions, criteria: [<low>, ..., <high>] } | { type: "bool", instructions, criteria: { true: <meaning>, false: <meaning> } } }\`; check \`result.stopReason === "stop"\` then read \`result.answers.<id>\` (\`.choice\`/\`.score\`/\`.probability\`).${imageHint}${docsHint}`,
  ].join('\n')
}

export function formatCodemodeModelsContext(classifiers, { docsReference = '' } = {}) {
  const normalized = normalizeClassifiers(classifiers)
  if (normalized.length === 0) return ''
  const shown = normalized.slice(0, MAX_LISTED_CLASSIFIERS)
  const lines = shown.map(model => `- \`${model.provider}/${model.id}\` (input: ${model.input.join(', ')})`)
  const overflow = normalized.length - shown.length
  if (overflow > 0) lines.push(`- (+${overflow} more via \`models.getAvailableOfType("classifier")\`)`)
  const first = normalized[0]
  const hasVision = normalized.some(model => model.supportsImage)
  const imageHint = hasVision ? ' Models with `image` input also accept `images: [await tools.read({ path })]`.' : ''
  const docsHint = docsReference ? ` ${docsReference}` : ''
  return [
    'Codemode classifiers (available inside `codemode` via `models.classify(model, { state, questions })`):',
    ...lines,
    `Use with \`Promise.all\` (max 4 concurrent, auto-queued) for batch semantic filtering, triage, categorization, scoring, or denoising (files, logs, issues, PRs, messages) before returning concise output. Select via \`const [clf] = await models.getAvailableOfType("classifier")\` or \`{ provider: ${JSON.stringify(first.provider)}, id: ${JSON.stringify(first.id)} }\`.`,
    `Questions: \`choice\` (\`criteria: { label: meaning }\` -> \`.choice\`, \`.confidence\`, \`.probabilities\`), \`score\` (\`criteria: [low, ..., high]\` -> \`.score\`, \`.confidence\`), \`bool\` (\`criteria: { true: meaning, false: meaning }\` -> \`.probability\`). Check \`result.stopReason === "stop"\`.${imageHint}${docsHint}`,
  ].join('\n')
}

export function createCodemodeToolDefinition(options = {}) {
  const hasExplicitClassifiers = Array.isArray(options.classifiers)
  const classifiers = hasExplicitClassifiers ? normalizeClassifiers(options.classifiers) : []
  const hasModelsGuidance = hasExplicitClassifiers ? classifiers.length > 0 : Boolean(options.models)
  const tool = createNativeTool({ ...options, models: Boolean(options.models) })
  const docsReference = options.includeDocsRef ? extractNativeDocsReference(tool.description) : ''
  const modelsDesc = hasModelsGuidance
    ? formatCodemodeModelsDescription(classifiers, { allowGeneric: !hasExplicitClassifiers, docsReference })
    : ''
  const desc = modelsDesc ? `${HOST_DESCRIPTION}\n${modelsDesc}` : HOST_DESCRIPTION
  const promptGuidelines = hasModelsGuidance
    ? [...(tool.promptGuidelines ?? []), CLASSIFIER_PROMPT_GUIDELINE]
    : [...(tool.promptGuidelines ?? [])]
  return {
    ...tool,
    description: desc,
    promptGuidelines,
    prepareLoadout(loadout) {
      const prepared = tool.prepareLoadout(loadout)
      if (!prepared.descriptions) return prepared
      const descriptions = { ...prepared.descriptions }
      if (Object.hasOwn(descriptions, 'codemode') || loadout?.declared?.some(candidate => candidate?.name === 'codemode')) {
        descriptions.codemode = desc
      }
      for (const candidate of loadout?.callable ?? []) {
        if (!candidate?.name || !candidate.outputSchema || !Object.hasOwn(descriptions, candidate.name)) continue
        const rich = describeObjectFields(candidate.outputSchema, candidate.outputSchema, 1)
        if (!rich) continue
        const current = descriptions[candidate.name]
        const updated = current.replace(
          /(\n\nCodemode: `tools\.[^`]+\(args\)` resolves to )`[^`]+`(\.)$/u,
          (_, prefix, suffix) => `${prefix}\`${rich}\`${suffix}`,
        )
        if (updated !== current) descriptions[candidate.name] = updated
      }
      return { ...prepared, descriptions }
    },
    async execute(id, args, signal, onUpdate, ctx) {
      const { executeCodemode } = await import('./generated/moe-execute.js')
      const runnerPool = options.runnerPool ?? borrowRunnerPool()
      try {
        return await executeCodemode(id, args, signal, onUpdate, ctx, {
          ...options,
          runnerPool,
          truncateOutput: options.output
            ? (...items) => budgetCodemodeItems(...items, options.output)
            : budgetCodemodeItems,
        })
      } finally {
        if (!options.runnerPool) await runnerPool.close()
      }
    },
  }
}
