import { createHash } from 'node:crypto'

const CREDENTIAL_SECTIONS = ['refs', 'records']
const CREDENTIALS_VERSION = '1'
const ENV_KEY_RE = /^(\s*)(export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=(.*)$/
const YAML_KEY_RE = /^( *)("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#'"&*!|>{}[\],?:%@`-][^:#]*?)\s*:(?:[ ]+(.*))?$/
const ANCHOR_RE = /^(?:-\s+)?(?:[^\s:#][^:#]*:\s+)?[&*]\S/
const EMPTY_SECTION_VALUES = new Set(['', '{}', 'null', '~'])

export class MergeError extends Error {
  constructor(file, reason) {
    super(`Cannot merge ${file} safely (${reason}); use Replace mode to overwrite the whole file`)
    this.name = 'MergeError'
  }
}

export function sha256Hex(content) {
  if (typeof content !== 'string') return null
  return createHash('sha256').update(content, 'utf8').digest('hex')
}

function splitLines(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text.split(/\r?\n/)
  const trailing = lines.length > 0 && lines.at(-1) === ''
  if (trailing) lines.pop()
  return { eol, lines, trailing }
}

function joinLines(lines, eol, trailing) {
  if (lines.length === 0) return ''
  return lines.join(eol) + (trailing ? eol : '')
}

function sameLines(a, b) {
  if (a.length !== b.length) return false
  return a.every((line, index) => line.trimEnd() === b[index].trimEnd())
}

function quoteState(value) {
  const trimmed = value.trimStart()
  const quote = trimmed[0]
  if (quote !== '"' && quote !== '\'' && quote !== '`') return null
  const rest = trimmed.slice(1)
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '\\' && quote === '"') {
      i++
      continue
    }
    if (rest[i] === quote) return null
  }
  return quote
}

function closesQuote(line, quote) {
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\' && quote === '"') {
      i++
      continue
    }
    if (line[i] === quote) return true
  }
  return false
}

function parseDotenv(text) {
  const { eol, lines, trailing } = splitLines(text)
  const items = []
  for (let i = 0; i < lines.length; i++) {
    const match = ENV_KEY_RE.exec(lines[i])
    if (!match) {
      items.push({ raw: lines[i] })
      continue
    }
    const entryLines = [lines[i]]
    const quote = quoteState(match[4])
    if (quote) {
      while (i + 1 < lines.length) {
        i++
        entryLines.push(lines[i])
        if (closesQuote(lines[i], quote)) break
      }
    }
    items.push({ key: match[3], exported: Boolean(match[2]), lines: entryLines })
  }
  return { eol, trailing, items }
}

function dotenvValue(entry) {
  const [first, ...rest] = entry.lines
  return [first.slice(first.indexOf('=') + 1), ...rest].join('\n').trim()
}

function withExportPrefix(entry, exported) {
  const [first, ...rest] = entry.lines
  const match = ENV_KEY_RE.exec(first)
  const prefix = exported ? 'export ' : ''
  return [`${match[1]}${prefix}${match[3]}=${match[4]}`, ...rest]
}

export function mergeDotenv(localText, backupText) {
  const local = parseDotenv(localText)
  const backup = parseDotenv(backupText)
  const backupEntries = new Map()
  for (const item of backup.items) {
    if (item.key) backupEntries.set(item.key, item)
  }
  const localKeys = new Set()
  const updatedKeys = new Set()
  const out = []
  let lastEntryIndex = -1
  for (const item of local.items) {
    if (!item.key) {
      out.push(item.raw)
      continue
    }
    localKeys.add(item.key)
    const next = backupEntries.get(item.key)
    if (next && dotenvValue(next) !== dotenvValue(item)) {
      updatedKeys.add(item.key)
      out.push(...withExportPrefix(next, item.exported))
    } else {
      out.push(...item.lines)
    }
    lastEntryIndex = out.length
  }
  const appended = []
  for (const [key, item] of backupEntries) {
    if (!localKeys.has(key)) appended.push(...item.lines)
  }
  if (appended.length > 0) {
    const insertAt = lastEntryIndex === -1 ? out.length : lastEntryIndex
    out.splice(insertAt, 0, ...appended)
  }
  const preserved = [...localKeys].filter(key => !backupEntries.has(key)).length
  const added = [...backupEntries.keys()].filter(key => !localKeys.has(key)).length
  const trailing = local.items.length === 0 ? backup.trailing : local.trailing || appended.length > 0
  return {
    content: joinLines(out, local.items.length === 0 ? backup.eol : local.eol, trailing),
    summary: { added, updated: updatedKeys.size, preserved },
  }
}

function indentOf(line) {
  return line.length - line.trimStart().length
}

function isBlankOrComment(line) {
  const trimmed = line.trim()
  return trimmed === '' || trimmed.startsWith('#')
}

function unquoteKey(raw) {
  if (raw.startsWith('"')) {
    try {
      return JSON.parse(raw)
    } catch {
      return raw.slice(1, -1)
    }
  }
  if (raw.startsWith('\'')) return raw.slice(1, -1).replaceAll('\'\'', '\'')
  return raw.trimEnd()
}

function stripInlineComment(value) {
  return (value ?? '').replace(/\s+#.*$/, '').trim()
}

function parseCredentialsYaml(text, file) {
  const fail = reason => {
    throw new MergeError(file, reason)
  }
  const { eol, lines, trailing } = splitLines(text)
  const preamble = []
  const blocks = []
  let current = null
  lines.forEach((line, index) => {
    if (/^\s*\t/.test(line)) fail(`tab indentation at line ${index + 1}`)
    if (/^(?:%|---|\.\.\.)(?:\s|$)/.test(line)) fail(`document marker at line ${index + 1}`)
    if (indentOf(line) === 0 && !isBlankOrComment(line)) {
      const match = YAML_KEY_RE.exec(line)
      if (!match) fail(`unsupported top-level syntax at line ${index + 1}`)
      const key = unquoteKey(match[2])
      if (blocks.some(block => block.key === key)) fail(`duplicate top-level key at line ${index + 1}`)
      current = { key, value: stripInlineComment(match[3]), header: line, body: [], startLine: index + 1 }
      blocks.push(current)
      return
    }
    if (!current) {
      if (!isBlankOrComment(line)) fail(`content before the first key at line ${index + 1}`)
      preamble.push(line)
      return
    }
    current.body.push(line)
  })

  const sections = new Map()
  for (const block of blocks) {
    if (block.key === 'version') {
      if (block.value !== CREDENTIALS_VERSION || block.body.some(line => !isBlankOrComment(line))) {
        fail('unsupported document version')
      }
      continue
    }
    if (!CREDENTIAL_SECTIONS.includes(block.key)) continue
    if (!EMPTY_SECTION_VALUES.has(block.value)) fail(`inline "${block.key}" value at line ${block.startLine}`)
    const section = parseSection(block, fail)
    if (block.value !== '' && section.entries.length > 0) fail(`inline "${block.key}" value at line ${block.startLine}`)
    sections.set(block.key, section)
  }
  if (blocks.length > 0 && !blocks.some(block => block.key === 'version')) fail('missing version key')
  return { eol, trailing, preamble, blocks, sections }
}

function parseSection(block, fail) {
  const items = []
  const entries = []
  const seen = new Set()
  let indent = null
  let current = null
  let pending = []
  block.body.forEach((line, offset) => {
    const lineNo = block.startLine + offset + 1
    if (isBlankOrComment(line)) {
      pending.push(line)
      return
    }
    const lineIndent = indentOf(line)
    if (indent === null) indent = lineIndent
    if (lineIndent < indent) fail(`inconsistent indentation at line ${lineNo}`)
    if (ANCHOR_RE.test(line.trimStart())) fail(`YAML anchor or alias at line ${lineNo}`)
    if (lineIndent > indent) {
      if (!current) fail(`unexpected indentation at line ${lineNo}`)
      current.lines.push(...pending, line)
      pending = []
      return
    }
    const match = YAML_KEY_RE.exec(line)
    if (!match) fail(`unsupported "${block.key}" entry syntax at line ${lineNo}`)
    for (const raw of pending) items.push({ raw })
    pending = []
    const key = unquoteKey(match[2])
    if (seen.has(key)) fail(`duplicate "${block.key}" entry at line ${lineNo}`)
    seen.add(key)
    current = { key, lines: [line] }
    items.push(current)
    entries.push(current)
  })
  for (const raw of pending) items.push({ raw })
  return { indent, items, entries }
}

function reindent(lines, from, to) {
  if (from === to) return [...lines]
  if (to > from) {
    const pad = ' '.repeat(to - from)
    return lines.map(line => (line.trim() === '' ? line : `${pad}${line}`))
  }
  const strip = new RegExp(`^ {0,${from - to}}`)
  return lines.map(line => line.replace(strip, ''))
}

function mergeSection(localSection, backupSection) {
  const backupIndent = backupSection?.indent ?? 2
  const indent = localSection?.indent ?? backupIndent
  const backupEntries = new Map()
  for (const entry of backupSection?.entries ?? []) {
    backupEntries.set(entry.key, reindent(entry.lines, backupIndent, indent))
  }
  const localKeys = new Set((localSection?.entries ?? []).map(entry => entry.key))
  const out = []
  let lastEntryIndex = -1
  let updated = 0
  let preserved = 0
  for (const item of localSection?.items ?? []) {
    if (!item.key) {
      out.push(item.raw)
      continue
    }
    const next = backupEntries.get(item.key)
    if (!next) {
      preserved++
      out.push(...item.lines)
    } else if (sameLines(next, item.lines)) {
      out.push(...item.lines)
    } else {
      updated++
      out.push(...next)
    }
    lastEntryIndex = out.length
  }
  const appended = []
  for (const [key, lines] of backupEntries) {
    if (!localKeys.has(key)) appended.push(...lines)
  }
  out.splice(lastEntryIndex === -1 ? out.length : lastEntryIndex, 0, ...appended)
  const added = [...backupEntries.keys()].filter(key => !localKeys.has(key)).length
  return { lines: out, added, updated, preserved, hasEntries: localKeys.size + added > 0 }
}

export function mergeCredentialsYaml(localText, backupText, file = '.credentials.yaml') {
  const local = parseCredentialsYaml(localText, `local ${file}`)
  const backup = parseCredentialsYaml(backupText, `backup ${file}`)
  const backupTotal = [...backup.sections.values()].reduce((n, section) => n + section.entries.length, 0)
  if (local.blocks.length === 0) {
    return { content: backupText, summary: { added: backupTotal, updated: 0, preserved: 0 } }
  }
  const summary = { added: 0, updated: 0, preserved: 0 }
  const out = [...local.preamble]
  const tally = merged => {
    summary.added += merged.added
    summary.updated += merged.updated
    summary.preserved += merged.preserved
  }
  for (const block of local.blocks) {
    if (!CREDENTIAL_SECTIONS.includes(block.key)) {
      out.push(block.header, ...block.body)
      continue
    }
    const merged = mergeSection(local.sections.get(block.key), backup.sections.get(block.key))
    tally(merged)
    const header = block.value === '' || !merged.hasEntries ? block.header : `${block.header.slice(0, block.header.indexOf(':'))}:`
    out.push(header, ...merged.lines)
  }
  const localKeys = new Set(local.blocks.map(block => block.key))
  const additions = []
  for (const block of backup.blocks) {
    if (localKeys.has(block.key)) continue
    if (CREDENTIAL_SECTIONS.includes(block.key)) {
      const merged = mergeSection(null, backup.sections.get(block.key))
      if (!merged.hasEntries) continue
      tally(merged)
      additions.push(`${block.key}:`, ...merged.lines)
    } else {
      additions.push(block.header, ...block.body)
    }
  }
  out.push(...additions)
  return {
    content: joinLines(out, local.eol, local.trailing || additions.length > 0),
    summary,
  }
}

export function mergeCredentialFile(specId, localText, backupText, file) {
  if (specId === 'dotenv') return mergeDotenv(localText, backupText)
  if (specId === 'credentials-yaml') return mergeCredentialsYaml(localText, backupText, file)
  throw new MergeError(file, 'no key-level merge strategy')
}
