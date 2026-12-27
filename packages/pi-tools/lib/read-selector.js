import { DEFAULT_MAX_BYTES, truncateHead } from './pi.js'

const MAX_DIR_ENTRIES = 200
const MAX_JSON_SELECTOR_BYTES = 16 * 1024 * 1024
const CONFLICT_CONTEXT = 3
const TAIL_COLON_RE = /^(.*):(?:tail=|-)(0*[1-9]\d*)$/u
const CONFLICTS_RE = /^(.*):conflicts$/iu
const RANGE_LIST_RE = /^(.*):(\d+(?:-\d*)?(?:,\d+(?:-\d*)?)*)$/u
const JSON_QUERY_RE = /^(.*)(?:\?|:)(\$(?:\.[A-Za-z0-9_$-]+|\[\d+\]|\[\*\])*)$/u

function isWindowsDrivePrefix(base) {
  return /^[A-Za-z]$/u.test(base)
}

function parseLineRanges(spec) {
  const ranges = []
  for (const part of spec.split(',')) {
    const dash = part.indexOf('-')
    if (dash === -1) {
      const n = Number(part)
      if (!Number.isInteger(n) || n < 1) return null
      ranges.push({ start: n, end: n })
      continue
    }
    const start = Number(part.slice(0, dash))
    const rawEnd = part.slice(dash + 1)
    if (!Number.isInteger(start) || start < 1) return null
    if (rawEnd === '') {
      ranges.push({ start, end: null })
      continue
    }
    const end = Number(rawEnd)
    if (!Number.isInteger(end) || end < start) return null
    ranges.push({ start, end })
  }
  return ranges.length > 0 ? ranges : null
}

export function parseReadSelector(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath) return { basePath: rawPath, selector: { kind: 'none' } }
  const jsonMatch = JSON_QUERY_RE.exec(rawPath)
  if (jsonMatch && jsonMatch[1] && !isWindowsDrivePrefix(jsonMatch[1])) {
    return { basePath: jsonMatch[1], selector: { kind: 'json', query: jsonMatch[2] } }
  }
  const conflictMatch = CONFLICTS_RE.exec(rawPath)
  if (conflictMatch && conflictMatch[1] && !isWindowsDrivePrefix(conflictMatch[1])) {
    return { basePath: conflictMatch[1], selector: { kind: 'conflicts' } }
  }
  const tailMatch = TAIL_COLON_RE.exec(rawPath)
  if (tailMatch && tailMatch[1] && !isWindowsDrivePrefix(tailMatch[1])) {
    const count = Number(tailMatch[2])
    if (Number.isInteger(count) && count > 0) {
      return { basePath: tailMatch[1], selector: { kind: 'tail', count } }
    }
  }
  const rangeMatch = RANGE_LIST_RE.exec(rawPath)
  if (rangeMatch && rangeMatch[1] && !isWindowsDrivePrefix(rangeMatch[1])) {
    const ranges = parseLineRanges(rangeMatch[2])
    if (ranges) {
      return { basePath: rangeMatch[1], selector: { kind: 'ranges', ranges } }
    }
  }
  return { basePath: rawPath, selector: { kind: 'none' } }
}

function splitLines(buffer) {
  return buffer.toString('utf8').replace(/\r\n/g, '\n').split('\n')
}

function evalJsonTokens(current, tokens, idx, walked) {
  if (idx >= tokens.length) return { ok: true, value: current }
  if (current === null || current === undefined) {
    return { ok: false, error: `Path ${walked} is ${String(current)}` }
  }
  const token = tokens[idx]
  if (token.kind === 'prop') {
    if (token.key === 'length' && (Array.isArray(current) || typeof current === 'string')) {
      return evalJsonTokens(current.length, tokens, idx + 1, `${walked}.length`)
    }
    if (typeof current !== 'object' || !Object.hasOwn(current, token.key)) {
      const keys = typeof current === 'object' && !Array.isArray(current)
        ? Object.keys(current).slice(0, 20).join(', ')
        : ''
      return {
        ok: false,
        error: `Key "${token.key}" not found at ${walked}${keys ? `. Available keys: ${keys}` : ''}`,
      }
    }
    return evalJsonTokens(current[token.key], tokens, idx + 1, `${walked}.${token.key}`)
  }
  if (token.kind === 'index') {
    if (!Array.isArray(current) || token.index < 0 || token.index >= current.length) {
      return {
        ok: false,
        error: `Index [${token.index}] out of range at ${walked} (length ${Array.isArray(current) ? current.length : 0})`,
      }
    }
    return evalJsonTokens(current[token.index], tokens, idx + 1, `${walked}[${token.index}]`)
  }
  if (token.kind === 'wildcard') {
    if (!Array.isArray(current)) {
      return { ok: false, error: `Wildcard [*] requires an array at ${walked}` }
    }
    if (idx === tokens.length - 1) return { ok: true, value: current }
    const projected = []
    for (let i = 0; i < current.length; i++) {
      const res = evalJsonTokens(current[i], tokens, idx + 1, `${walked}[${i}]`)
      if (!res.ok) return res
      projected.push(res.value)
    }
    return { ok: true, value: projected }
  }
  return { ok: true, value: current }
}

function queryJsonPath(root, query) {
  const tokens = []
  const tokenRe = /\.([A-Za-z0-9_$-]+)|\[(\d+|\*)\]/gu
  let match
  while ((match = tokenRe.exec(query)) !== null) {
    if (match[1] !== undefined) tokens.push({ kind: 'prop', key: match[1] })
    else if (match[2] === '*') tokens.push({ kind: 'wildcard' })
    else tokens.push({ kind: 'index', index: Number(match[2]) })
  }
  return evalJsonTokens(root, tokens, 0, '$')
}

function countLinesFast(buffer) {
  let count = 1
  for (let i = buffer.indexOf(10); i !== -1; i = buffer.indexOf(10, i + 1)) count++
  return count
}

function formatConflictSlices(lines, displayPath) {
  const blocks = []
  let i = 0
  while (i < lines.length) {
    if (!lines[i].startsWith('<<<<<<<')) {
      i++
      continue
    }
    const start = i
    let end = i
    while (end < lines.length && !lines[end].startsWith('>>>>>>>')) end++
    if (end >= lines.length) end = lines.length - 1
    const from = Math.max(0, start - CONFLICT_CONTEXT)
    const to = Math.min(lines.length - 1, end + CONFLICT_CONTEXT)
    blocks.push({ from, to, conflictStart: start + 1, conflictEnd: end + 1 })
    i = end + 1
  }
  if (blocks.length === 0) {
    return {
      text: `No merge conflict markers found in ${displayPath}.`,
      firstLine: 1,
      totalLines: lines.length,
    }
  }
  const sections = blocks.map((block, idx) => {
    const body = lines.slice(block.from, block.to + 1)
      .map((line, offset) => `${block.from + offset + 1}: ${line}`)
      .join('\n')
    return `[Conflict ${idx + 1}/${blocks.length}: lines ${block.conflictStart}-${block.conflictEnd}]\n${body}`
  })
  const truncated = truncateHead(sections.join('\n\n'))
  const note = truncated.truncated
    ? `\n\n[Output truncated at ${DEFAULT_MAX_BYTES} bytes; use read with explicit offset/limit for remaining conflicts.]`
    : ''
  return {
    text: `${truncated.content}${note}`,
    firstLine: blocks[0].conflictStart,
    totalLines: lines.length,
  }
}

export function applyReadSelector(buffer, selector, displayPath) {
  if (buffer.includes(0)) {
    return {
      isError: true,
      content: [{ type: 'text', text: `Cannot apply selector to binary file: ${displayPath}` }],
    }
  }

  if (selector.kind === 'json') {
    if (buffer.length > MAX_JSON_SELECTOR_BYTES) {
      return {
        isError: true,
        content: [{
          type: 'text',
          text: `JSON file too large for inline selector (${displayPath}: ${buffer.length} bytes exceeds ${MAX_JSON_SELECTOR_BYTES} bytes limit).`,
        }],
      }
    }
    let parsed
    try {
      parsed = JSON.parse(buffer.toString('utf8'))
    } catch (error) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Invalid JSON in ${displayPath}: ${error instanceof Error ? error.message : String(error)}` }],
      }
    }
    const queried = queryJsonPath(parsed, selector.query)
    if (!queried.ok) {
      return {
        isError: true,
        content: [{ type: 'text', text: `${displayPath}${selector.query}: ${queried.error}` }],
      }
    }
    const serialized = typeof queried.value === 'string'
      ? queried.value
      : JSON.stringify(queried.value, null, 2)
    const truncated = truncateHead(serialized)
    const suffix = truncated.truncated ? `\n\n[JSON query output truncated; narrow selector below ${selector.query}.]` : ''
    return {
      isError: false,
      content: [{ type: 'text', text: `[${displayPath} ${selector.query}]\n${truncated.content}${suffix}` }],
      firstLine: 1,
      totalLines: countLinesFast(buffer),
      truncation: truncated.truncated ? truncated : undefined,
    }
  }

  const lines = splitLines(buffer)
  const totalLines = lines.length

  if (selector.kind === 'conflicts') {
    const formatted = formatConflictSlices(lines, displayPath)
    return {
      isError: false,
      content: [{ type: 'text', text: formatted.text }],
      firstLine: formatted.firstLine,
      totalLines: formatted.totalLines,
    }
  }

  if (selector.kind === 'tail') {
    const startIdx = Math.max(0, totalLines - selector.count)
    const selected = lines.slice(startIdx)
    const truncated = truncateHead(selected.join('\n'))
    const header = `[${displayPath} lines ${startIdx + 1}-${totalLines} of ${totalLines}]`
    return {
      isError: false,
      content: [{ type: 'text', text: `${header}\n${truncated.content}` }],
      firstLine: startIdx + 1,
      totalLines,
      offset: startIdx + 1,
      limit: selected.length,
      truncation: truncated.truncated ? truncated : undefined,
    }
  }

  if (selector.kind === 'ranges') {
    if (selector.ranges.length === 1) {
      const [only] = selector.ranges
      if (only.start > totalLines) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Line ${only.start} is beyond end of file ${displayPath} (${totalLines} lines total).` }],
        }
      }
      const endLine = only.end === null ? totalLines : Math.min(only.end, totalLines)
      const selected = lines.slice(only.start - 1, endLine)
      const truncated = truncateHead(selected.join('\n'))
      const suffix = only.end === null && truncated.truncated
        ? `\n\n[More lines remain in ${displayPath}; use offset=${only.start + truncated.outputLines} to continue.]`
        : ''
      return {
        isError: false,
        content: [{ type: 'text', text: `${truncated.content}${suffix}` }],
        firstLine: only.start,
        totalLines,
        offset: only.start,
        limit: endLine - only.start + 1,
        truncation: truncated.truncated ? truncated : undefined,
      }
    }
    const parts = []
    for (const range of selector.ranges) {
      if (range.start > totalLines) {
        parts.push(`[lines ${range.start}-${range.end ?? totalLines}: beyond end of file (${totalLines} lines)]`)
        continue
      }
      const endLine = range.end === null ? totalLines : Math.min(range.end, totalLines)
      const body = lines.slice(range.start - 1, endLine).join('\n')
      parts.push(`[lines ${range.start}-${endLine}]\n${body}`)
    }
    const truncated = truncateHead(parts.join('\n\n'))
    return {
      isError: false,
      content: [{ type: 'text', text: truncated.content }],
      firstLine: Math.min(selector.ranges[0].start, totalLines),
      totalLines,
      truncation: truncated.truncated ? truncated : undefined,
    }
  }

  return null
}

export function formatDirectoryRead(displayPath, targetPath, rawEntries) {
  const sorted = rawEntries
    .map(entry => {
      if (typeof entry === 'string') return entry
      const isDir = typeof entry.isDirectory === 'function' ? entry.isDirectory() : entry.type === 'directory'
      return isDir ? `${entry.name}/` : entry.name
    })
    .toSorted((a, b) => a.localeCompare(b))
  const truncated = sorted.length > MAX_DIR_ENTRIES
  const shown = truncated ? sorted.slice(0, MAX_DIR_ENTRIES) : sorted
  const header = `[Directory ${displayPath}: ${sorted.length} entr${sorted.length === 1 ? 'y' : 'ies'}${truncated ? `, showing first ${MAX_DIR_ENTRIES}` : ''}]`
  const body = shown.length > 0 ? shown.join('\n') : '(empty directory)'
  return {
    content: [{ type: 'text', text: `${header}\n${body}` }],
    meta: {
      shape: 'paths',
      basePath: targetPath,
      paths: shown,
      total: sorted.length,
      truncated,
    },
  }
}
