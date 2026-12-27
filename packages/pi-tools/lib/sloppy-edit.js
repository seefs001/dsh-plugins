import { realpath } from 'node:fs/promises'
import { resolve } from 'node:path'
import { normalizeLineEnding, resolveEditBatch } from './edit-matcher.js'
import { withFileMutationQueue, withFileMutationQueues } from './pi.js'

const ESCAPED_CONTROL_RE = /^\\+(?:@@:|(?:\*\*\*\s+end\s+patch\s*$))/iu
const END_PATCH_RE = /^\*\*\*\s+end\s+patch\s*$/iu
const BEGIN_PATCH_RE = /^\*\*\*\s+begin\s+patch\s*$/iu
const UPDATE_FILE_RE = /^\*\*\*\s+update\s+file:\s*(.+?)\s*$/iu
const FENCE_RE = /^\s*(?:```|~~~)/u

export const SLOPPY_EDIT_DESCRIPTION = 'Edit one or more files using raw @@:open, @@:find and @@:rep/@@:repn/@@:before/@@:after blocks without JSON string escaping. Tolerates whitespace/indentation differences and supports a standalone … line to omit unchanged middle lines.'

export const SLOPPY_EDIT_GUIDELINES = [
  'Start with `@@:open path`, then one or more `@@:find` blocks followed by `@@:rep`, `@@:repn`, `@@:before`, or `@@:after`. Repeat `@@:open` to edit multiple files in one call.',
  'Every hunk matches the original file; keep hunks disjoint. Use a standalone `…` line in `@@:find` (and optionally in `@@:rep`) to omit unchanged middle lines.',
  'An empty `@@:rep` deletes the matched lines. Prefix literal source rows starting with `@@:` with one leading backslash (`\\@@:...`).',
]

export function sloppyEditDefinition() {
  return {
    name: 'edit',
    label: 'edit',
    description: SLOPPY_EDIT_DESCRIPTION,
    promptSnippet: 'Edit one or more files with raw @@:open / @@:find / @@:rep blocks',
    promptGuidelines: SLOPPY_EDIT_GUIDELINES,
    parameters: {
      type: 'object',
      properties: {
        input: {
          type: 'string',
          description: 'Raw edit script: `@@:open path`, followed by `@@:find` and `@@:rep`, `@@:repn`, `@@:before`, or `@@:after` sections.',
        },
      },
      required: ['input'],
      additionalProperties: false,
    },
  }
}

function parseHeader(line) {
  if (!line.startsWith('@@:')) return null
  const verb = line.slice(3)
  if (verb === 'find') return { kind: 'find' }
  if (verb === 'rep') return { kind: 'rep', all: false }
  if (verb === 'repn') return { kind: 'rep', all: true }
  if (verb === 'before') return { kind: 'insert', mode: 'before' }
  if (verb === 'after') return { kind: 'insert', mode: 'after' }
  if (verb === 'open') return { kind: 'open', rawPath: '' }
  if (verb.startsWith('open ')) return { kind: 'open', rawPath: verb.slice(5).trim() }
  if (verb.trim().length === 0 || /^[a-z]/iu.test(verb)) return { kind: 'invalid', verb }
  return null
}

function decodeBodyLine(line) {
  return ESCAPED_CONTROL_RE.test(line) ? line.slice(1) : line
}

function decodeOpenPath(raw) {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    try {
      const parsed = JSON.parse(trimmed)
      if (typeof parsed === 'string' && parsed.length > 0) return parsed
    } catch {
      return null
    }
  }
  return trimmed
}

function trimSpacingRows(anchorLines, addedLines) {
  if (addedLines.length <= 1) return addedLines
  let anchorTrailingBlanks = 0
  for (let i = anchorLines.length - 1; i >= 0 && anchorLines[i] === ''; i--) anchorTrailingBlanks++
  let end = addedLines.length
  while (end > 1 && addedLines[end - 1] === '' && (addedLines.length - end) < (addedLines.length - 1)) {
    const remainingTrailing = countTrailingBlanks(addedLines, end)
    if (remainingTrailing <= anchorTrailingBlanks) break
    end--
  }
  return addedLines.slice(0, end)
}

function countTrailingBlanks(lines, length) {
  let count = 0
  for (let i = length - 1; i >= 0 && lines[i] === ''; i--) count++
  return count
}

function stripOuterEnvelope(raw) {
  let lines = normalizeLineEnding(raw).split('\n')
  while (lines.length > 0 && lines[0].trim() === '') lines.shift()
  while (lines.length > 0 && lines.at(-1).trim() === '') lines.pop()
  if (lines.length >= 2 && FENCE_RE.test(lines[0]) && FENCE_RE.test(lines.at(-1))) {
    lines = lines.slice(1, -1)
    while (lines.length > 0 && lines[0].trim() === '') lines.shift()
    while (lines.length > 0 && lines.at(-1).trim() === '') lines.pop()
  }
  if (lines.length > 0 && BEGIN_PATCH_RE.test(lines[0])) lines.shift()
  if (lines.length > 0 && END_PATCH_RE.test(lines.at(-1))) lines.pop()
  return lines
}

function parseUpdatePatchFallback(lines) {
  const sections = []
  let current = null
  let hunkOld = null
  let hunkNew = null

  const flushHunk = () => {
    if (!current || (!hunkOld && !hunkNew)) return null
    if (hunkOld.length === 0 && hunkNew.length > 0) {
      return `Pure-addition patch hunk in ${current.path} has no context lines; include surrounding context lines or use @@:before/@@:after.`
    }
    if (hunkOld.length > 0) {
      current.operations.push({
        oldText: hunkOld.join('\n'),
        newText: hunkNew.join('\n'),
        replaceAll: false,
        wholeWordBareIdentifier: false,
        mode: 'replace',
        delete: hunkNew.length === 0,
      })
    }
    hunkOld = null
    hunkNew = null
    return null
  }

  for (const line of lines) {
    const updateMatch = UPDATE_FILE_RE.exec(line)
    if (updateMatch) {
      const flushErr = flushHunk()
      if (flushErr) return { ok: false, error: flushErr }
      const filePath = decodeOpenPath(updateMatch[1])
      if (!filePath) return { ok: false, error: 'Invalid *** Update File header: missing path.' }
      current = { path: filePath, operations: [] }
      sections.push(current)
      continue
    }
    if (!current) continue
    if (line.startsWith('@@')) {
      const flushErr = flushHunk()
      if (flushErr) return { ok: false, error: flushErr }
      hunkOld = []
      hunkNew = []
      continue
    }
    if (!hunkOld) {
      if (line.startsWith('--- ') || line.startsWith('+++ ') || line.startsWith('diff --git ') || line.startsWith('index ')) {
        continue
      }
      hunkOld = []
      hunkNew = []
    }
    if (line.startsWith(' ')) {
      const text = line.slice(1)
      hunkOld.push(text)
      hunkNew.push(text)
    } else if (line.startsWith('-')) {
      hunkOld.push(line.slice(1))
    } else if (line.startsWith('+')) {
      hunkNew.push(line.slice(1))
    } else if (line === '') {
      hunkOld.push('')
      hunkNew.push('')
    } else if (line.startsWith('\\ No newline at end of file')) {
      continue
    } else {
      return { ok: false, error: `Unexpected patch line in ${current.path}: ${JSON.stringify(line.slice(0, 80))}` }
    }
  }
  const finalFlushErr = flushHunk()
  if (finalFlushErr) return { ok: false, error: finalFlushErr }
  if (sections.length === 0) return null
  return mergeSections(sections)
}

function mergeSections(sections) {
  const merged = []
  const byPath = new Map()
  for (const section of sections) {
    if (section.operations.length === 0) {
      return { ok: false, error: `Section for ${section.path} has no edit operations.` }
    }
    let existing = byPath.get(section.path)
    if (!existing) {
      existing = { path: section.path, operations: [] }
      byPath.set(section.path, existing)
      merged.push(existing)
    }
    existing.operations.push(...section.operations)
  }
  return { ok: true, sections: merged }
}

export function parseSloppyInput(input) {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return { ok: false, error: 'Edit input is empty. Start with `@@:open path`, then `@@:find` and `@@:rep`/`@@:repn`/`@@:before`/`@@:after`.' }
  }
  const lines = stripOuterEnvelope(input)
  if (!lines.some(line => line.startsWith('@@:open'))) {
    const fallback = parseUpdatePatchFallback(lines)
    if (fallback) return fallback
    return { ok: false, error: 'Edit input must start with `@@:open path`, followed by `@@:find` and `@@:rep`/`@@:repn`/`@@:before`/`@@:after`.' }
  }

  const sections = []
  let currentSection = null
  let state = 'idle'
  let findLines = []
  let action = null
  let actionLines = []

  const flushOperation = () => {
    if (state === 'idle') return { ok: true }
    if (state === 'find') {
      if (findLines.every(l => l.trim() === '')) return { ok: true }
      return { ok: false, error: `Missing @@:rep, @@:repn, @@:before or @@:after after @@:find in ${currentSection.path}.` }
    }
    const decodedAnchor = findLines.map(decodeBodyLine)
    const oldText = decodedAnchor.join('\n')
    if (oldText.length === 0) {
      return { ok: false, error: `Empty @@:find block in ${currentSection.path}.` }
    }
    const decodedAdded = actionLines.map(decodeBodyLine)
    if (action.kind === 'insert') {
      const trimmed = trimSpacingRows([], decodedAdded)
      if (trimmed.length === 0) {
        return { ok: false, error: `Empty @@:${action.mode} block in ${currentSection.path}.` }
      }
      currentSection.operations.push({
        oldText,
        newText: trimmed.join('\n'),
        replaceAll: false,
        wholeWordBareIdentifier: false,
        mode: action.mode,
        delete: false,
      })
    } else {
      const isDelete = actionLines.every(l => l === '')
      const trimmed = isDelete ? [] : trimSpacingRows(decodedAnchor, decodedAdded)
      currentSection.operations.push({
        oldText,
        newText: isDelete ? '' : trimmed.join('\n'),
        replaceAll: action.all,
        wholeWordBareIdentifier: action.all,
        mode: 'replace',
        delete: isDelete,
      })
    }
    state = 'idle'
    findLines = []
    action = null
    actionLines = []
    return { ok: true }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (END_PATCH_RE.test(line)) {
      const flushed = flushOperation()
      if (!flushed.ok) return flushed
      break
    }
    const header = parseHeader(line)
    if (header) {
      if (header.kind === 'invalid') {
        return { ok: false, error: `Unknown directive "@@:${header.verb}" at line ${i + 1}. Valid directives are @@:open, @@:find, @@:rep, @@:repn, @@:before, @@:after.` }
      }
      if (header.kind === 'open') {
        const flushed = flushOperation()
        if (!flushed.ok) return flushed
        const filePath = decodeOpenPath(header.rawPath)
        if (!filePath) return { ok: false, error: `Missing file path after @@:open at line ${i + 1}.` }
        currentSection = { path: filePath, operations: [] }
        sections.push(currentSection)
        state = 'idle'
        continue
      }
      if (!currentSection) {
        return { ok: false, error: `Directive "${line}" at line ${i + 1} appeared before any @@:open path header.` }
      }
      if (header.kind === 'find') {
        const flushed = flushOperation()
        if (!flushed.ok) return flushed
        state = 'find'
        findLines = []
        action = null
        actionLines = []
        continue
      }
      if (header.kind === 'rep' || header.kind === 'insert') {
        if (state !== 'find') {
          return { ok: false, error: `Directive "${line}" at line ${i + 1} must follow @@:find.` }
        }
        state = 'action'
        action = header
        actionLines = []
        continue
      }
    }
    if (!currentSection) {
      if (line.trim() === '') continue
      return { ok: false, error: `Unexpected text before @@:open path at line ${i + 1}.` }
    }
    if (state === 'idle') {
      if (line.trim() === '') continue
      return { ok: false, error: `Unexpected line outside @@:find block in ${currentSection.path} at line ${i + 1}.` }
    }
    if (state === 'find') findLines.push(line)
    else actionLines.push(line)
  }

  const flushed = flushOperation()
  if (!flushed.ok) return flushed
  return mergeSections(sections)
}

const CASE_INSENSITIVE_PLATFORM = process.platform === 'darwin' || process.platform === 'win32'

async function canonicalLocalQueueKey(rawKey) {
  if (typeof rawKey !== 'string' || !rawKey || rawKey.startsWith('remote:')) return rawKey
  const resolved = resolve(rawKey)
  let canonical = resolved
  try {
    canonical = await realpath(resolved)
  } catch {}
  return CASE_INSENSITIVE_PLATFORM ? canonical.toLowerCase() : canonical
}

export async function runWithOrderedQueues(keys, withQueue, fn) {
  const uniqueRaw = [...new Set(keys.filter(key => typeof key === 'string' && key.length > 0))]
  if (uniqueRaw.length === 0) return fn()
  if (typeof withQueue?.withQueues === 'function') {
    return withQueue.withQueues(uniqueRaw, fn)
  }
  if (withQueue === withFileMutationQueues || withQueue === withFileMutationQueue) {
    if (uniqueRaw.every(key => !key.startsWith('remote:'))) {
      return withFileMutationQueues(uniqueRaw, fn)
    }
  }
  const deduped = new Map()
  for (const rawKey of uniqueRaw) {
    const canonical = await canonicalLocalQueueKey(rawKey)
    if (!deduped.has(canonical)) deduped.set(canonical, rawKey)
  }
  const ordered = [...deduped.entries()]
    .toSorted((a, b) => a[0].localeCompare(b[0]))
    .map(([, rawKey]) => rawKey)
  const run = index => (index >= ordered.length
    ? fn()
    : withQueue(ordered[index], () => run(index + 1)))
  return run(0)
}

export async function executeSloppyEdit({
  input,
  resolveFile,
  readFile,
  writeFile,
  withQueue,
  generateEditDiff,
  applyReplacementsToOriginal,
  matchOptions,
  signal,
}) {
  const parsed = parseSloppyInput(input)
  if (!parsed.ok) {
    return {
      isError: true,
      content: [{ type: 'text', text: parsed.error }],
      structuredContent: { ok: false, code: 'edit_parse', error: parsed.error },
    }
  }

  const throwIfAborted = () => {
    if (signal?.aborted) throw new Error('Operation aborted')
  }

  const resolvedTargets = []
  const byQueueKey = new Map()
  for (const section of parsed.sections) {
    throwIfAborted()
    const target = await resolveFile(section.path)
    if (target.error) {
      return {
        isError: true,
        content: [{ type: 'text', text: target.error }],
        structuredContent: { ok: false, code: 'edit_access', path: section.path, error: target.error },
      }
    }
    const groupKey = await canonicalLocalQueueKey(target.queueKey)
    let entry = byQueueKey.get(groupKey)
    if (!entry) {
      entry = { ...target, operations: [] }
      byQueueKey.set(groupKey, entry)
      resolvedTargets.push(entry)
    }
    entry.operations.push(...section.operations)
  }

  return runWithOrderedQueues(resolvedTargets.map(item => item.queueKey), withQueue, async () => {
    const staged = []
    const errors = []

    for (const target of resolvedTargets) {
      throwIfAborted()
      const buffer = await readFile(target.absolutePath)
      throwIfAborted()
      const resolved = resolveEditBatch(buffer, target.operations, {
        ...matchOptions,
        path: target.shown,
        labelPrefix: 'op',
      })
      if (!resolved.ok) {
        errors.push({ path: target.shown, error: resolved.error })
        continue
      }
      const editDiff = generateEditDiff(target.shown, resolved.normalizedContent, resolved.newContent, resolved.replacements)
      const finalContent = resolved.bom + (
        resolved.originalContent === resolved.normalizedContent
          ? resolved.newContent
          : applyReplacementsToOriginal(resolved.originalContent, resolved.replacements)
      )
      staged.push({
        target,
        buffer,
        resolved,
        editDiff,
        finalContent,
      })
    }

    if (errors.length > 0) {
      if (errors.length === 1) return errors[0].error
      const combined = errors.map(item => item.error.content[0]?.text ?? '').filter(Boolean).join('\n\n')
      return {
        isError: true,
        content: [{ type: 'text', text: combined }],
        structuredContent: {
          ok: false,
          code: 'edit_anchor',
          failed: errors.length,
          files: errors.map(item => item.error.structuredContent),
        },
      }
    }

    const landed = []
    for (const item of staged) {
      throwIfAborted()
      const writeResult = await writeFile(item.target, item.finalContent, item.buffer)
      if (writeResult?.error) {
        return {
          isError: true,
          content: [{ type: 'text', text: writeResult.errorText }],
          structuredContent: writeResult.error,
          landed,
        }
      }
      landed.push({
        path: item.target.shown,
        absolutePath: item.target.absolutePath,
        count: item.target.operations.length,
        diff: item.editDiff.diff,
        firstChangedLine: item.editDiff.firstChangedLine,
        writeResult,
      })
    }

    const combinedDiff = landed.map(item => (landed.length > 1 ? `=== ${item.path} ===\n${item.diff}` : item.diff)).join('\n\n')
    const totalOps = landed.reduce((sum, item) => sum + item.count, 0)
    return {
      isError: false,
      content: [{
        type: 'text',
        text: landed.length === 1
          ? `Successfully replaced ${totalOps} block(s) in ${landed[0].path}.`
          : `Successfully applied ${totalOps} edit(s) across ${landed.length} files.`,
      }],
      details: {
        diff: combinedDiff,
        firstChangedLine: landed[0]?.firstChangedLine,
        files: landed.map(({ path, count, firstChangedLine }) => ({ path, count, firstChangedLine })),
      },
      landed,
    }
  })
}
