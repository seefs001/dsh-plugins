import { CODEMODE_DESCRIPTION, createCodemodeToolDefinition as createNativeTool, sliceHead, sliceTail, writeOutputFile } from './pi.js'
import { borrowRunnerPool } from './moe-runner.js'

const DEFAULT_TOKENS = 2000
// external: Pi output estimator counts 4 UTF-16 code units per token
const TEXT_BUDGET = DEFAULT_TOKENS * 4
const MIN_ITEM_BUDGET = 48
const ITEM_HEAD_RATIO = 0.65
const ITEM_HEADER = /^(?:==> text \d+\/\d+ <==|<console_output>|Script error:)\n/

const HOST_DESCRIPTION = [
  CODEMODE_DESCRIPTION.replace('"max_output_tokens": 10000', `"max_output_tokens": ${DEFAULT_TOKENS}`),
  `Runtime: pure MoeJS sandbox with no Node or Web APIs (no \`require\`, \`import\`, \`fs\`, \`path\`, \`os\`, \`process\`, \`Buffer\`, \`fetch\`, or timers). Calls still running when the script ends are cancelled. Batch text defaults to ~${TEXT_BUDGET} characters with fair multi-item splitting so middle outputs stay visible, and oversized results link to the full output file.`,
  'Globals: `api(...)`, `ALL_TOOLS`, `searchTools()`, `describeTool()`, `describeNamespace()`, `text()`, `image()`, `console.*`, `exit()`, `store(key, value)` / `load(key)` (<=16 KB per key persists across turns; 256 KB max in-run) are top-level globals (NOT on `tools.*`). Reading a missing `tools.<name>` throws `TypeError` even with `?.`; check `"name" in tools` or call `await api(...)` first.',
].join('\n')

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

export async function budgetCodemodeItems(items, explicitMaxTokens, fallbackTruncate, joinAdjacentText) {
  if (explicitMaxTokens !== undefined) {
    return fallbackTruncate(joinAdjacentText(items), explicitMaxTokens)
  }
  const textItems = items.filter(item => item.type === 'text').map(item => item.text)
  if (textItems.length === 0) return { items }
  const combined = joinTextParts(textItems)
  if (combined.length <= TEXT_BUDGET) return { items: joinAdjacentText(items) }

  let path
  let footer
  try {
    path = await writeOutputFile('pi-codemode', '.txt', combined)
    footer = `\n\n[Full output: ${path} (read with offset/limit)]`
  } catch (error) {
    footer = `\n\n[Could not save the full output: ${error instanceof Error ? error.message : String(error)}]`
  }

  const preview = `${formatBudgetedText(textItems, TEXT_BUDGET)}${footer}`
  const images = items.filter(item => item.type === 'image')
  return {
    items: [{ type: 'text', text: preview }, ...images],
    ...(path ? { fullOutputPath: path } : {}),
  }
}

export function createCodemodeToolDefinition(options = {}) {
  const tool = createNativeTool(options)
  return {
    ...tool,
    description: HOST_DESCRIPTION,
    prepareLoadout(loadout) {
      const prepared = tool.prepareLoadout(loadout)
      if (prepared.descriptions && Object.hasOwn(prepared.descriptions, 'codemode')) {
        return {
          ...prepared,
          descriptions: { ...prepared.descriptions, codemode: HOST_DESCRIPTION },
        }
      }
      return prepared
    },
    async execute(id, args, signal, onUpdate, ctx) {
      const { executeCodemode } = await import('./generated/moe-execute.js')
      const runnerPool = options.runnerPool ?? borrowRunnerPool()
      try {
        return await executeCodemode(id, args, signal, onUpdate, ctx, {
          ...options,
          runnerPool,
          truncateOutput: budgetCodemodeItems,
        })
      } finally {
        if (!options.runnerPool) await runnerPool.close()
      }
    },
  }
}
