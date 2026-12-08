import { createCodemodeToolDefinition as createNativeTool, sliceHead, sliceTail, writeOutputFile } from './pi.js'
import { borrowRunnerPool } from './moe-runner.js'

const DEFAULT_TOKENS = 2000
// external: Pi output estimator counts 4 UTF-16 code units per token
const TEXT_BUDGET = DEFAULT_TOKENS * 4
const MIN_ITEM_BUDGET = 48
const ITEM_HEAD_RATIO = 0.65
const ITEM_HEADER = /^(?:==> text \d+\/\d+ <==|<console_output>|Script error:)\n/

function describe(description) {
  return description
    .replace('QuickJS sandbox', 'MoeJS sandbox')
    .replace(
      'No Node, file system, network, or timers.',
      'No Node, file system, network, or timers (no `require`, `import`, `fs`, `path`, `os`, `process`, `Buffer`, or `fetch`).',
    )
    .replace(
      'Calls still running when the script ends are cancelled.',
      'Calls still running when the script ends are cancelled. Built-ins: `read` (text), `ls`, `find`, `grep`, `edit`, `write` resolve to strings (split `ls`/`find`/`grep` by `"\\n"`); `bash` resolves to `{ output, exit_code, truncated, full_output_path? }` (not `.stdout`). Accessing a missing `tools.<name>` throws `TypeError` even with `?.`; check `"name" in tools` first.',
    )
    .replace('"max_output_tokens": 10000', `"max_output_tokens": ${DEFAULT_TOKENS}`)
    .replace(
      '- Optional first line:',
      `- Batch text defaults to ~${TEXT_BUDGET} characters; multi-item batches split budget across every item so middle outputs stay visible, and oversized results link to the full output. Override on the first line:`,
    )
    .replace(
      '- `store(key, value)` and `load(key)` keep JSON values across codemode calls.',
      '- `store(key, value)` and `load(key)` keep small JSON values across codemode calls (<=16 KB per key persists across turns; 256 KB max in-run); reuse them instead of re-reading unchanged files.',
    )
    .replace(
      '- `ALL_TOOLS`, `await searchTools(query, { limit?, namespace? })`, `await describeTool(name)`, `await describeNamespace(name)`: find unlisted tools, such as MCP tools.',
      '- `ALL_TOOLS`, `await searchTools(query, { limit?, namespace? })`, `await describeTool(name)`, `await describeNamespace(name)`: top-level globals (NOT on `tools.*`) to find unlisted tools, such as MCP tools.',
    )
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
    description: describe(tool.description),
    prepareLoadout(loadout) {
      const prepared = tool.prepareLoadout(loadout)
      prepared.descriptions.codemode = describe(prepared.descriptions.codemode)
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
