import { watch } from 'node:fs'
import { mkdir, readdir, readFile, rm, stat, unlink } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import {
  BOARD_COLORS,
  BOARD_NODE_TYPES,
  BOARD_SCHEMA,
  BoardCapacityError,
  MAX_BOARD_BYTES,
  MAX_BOARD_NODES,
  createEmptyBoard,
  normalizeBoard,
  resolveBoardFilePath,
  syncBoardToDisk,
} from './board.js'
import {
  assertRealpathWithin,
  canonicalizeNearest,
  createEchoSuppressor,
  getDshHomeDir,
  isProtectedReadOnlyPath,
  isWithinDir,
  writeFileAtomic,
} from './dsh-fs.js'
import {
  ATTACHMENT_KINDS,
  DISPATCH_MODES,
  EVIDENCE_STATUSES,
  MAX_ANNOTATIONS,
  MAX_ATTACHMENTS,
  MAX_BODY_BYTES,
  MAX_EVIDENCE,
  MAX_MEMORIALS,
  MAX_PATH_CHARS,
  MAX_REVISIONS,
  MAX_SECTIONS,
  MAX_SUMMARY_CHARS,
  MAX_TITLE_CHARS,
  MEMORIAL_KINDS,
  REVIEW_STATUSES,
  SECTION_TYPES,
  findMemorial,
  hasDecisionContent,
  latestRevisionOf,
  normalizeAttachment,
  normalizeState,
  pruneState,
  topSortOrderFor,
  stripLeadingH1,
} from './state.js'

const VALID_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,119}$/
const DRAFT_DIR_RE = /^new-[a-zA-Z0-9][a-zA-Z0-9._-]{0,80}$/
const AUTHORS = ['agent', 'user', 'collected']
const WATCH_DEBOUNCE_MS = 120
const MAX_CREATED_LOG = 200
const NUMBER_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/
const YAML_KEY_RE = /^([a-zA-Z0-9_.-]+|"[^"\\]*(?:\\.[^"\\]*)*"|'[^']*(?:''[^']*)*')\s*:(?:\s+(.*)|\s*)$/

export const MEMORIAL_SCHEMA_MD = [
  '# memorials/_SCHEMA.md (read-only)',
  '',
  'Layout (Host-global inbox; supports sessions with or without a Git workspace):',
  '- `_index.yaml` [rw] - global inbox ordering and pin flags (`items: [{ id, pinned, sortOrder }]`, max 160 memorials)',
  '- `<memId>/brief.md` [rw] - current revision Markdown + YAML frontmatter (authoritative doc)',
  '- `<memId>/board.json` [rw] - spatial board (`dsh-board/v1`, max 240 nodes, max 384 KiB; mirrored to `<workspacePath>/.dsh/boards/` when `workspacePath` is set)',
  '- `<memId>/annotations.jsonl` [ro] - user doc annotations (max 80; `shortId`, `observedVersion`, `targetId`, `quote`, `imageAnchor`, `intent`, `shape`, `state`, `enabled`)',
  '- `<memId>/decision.json` [ro] - user selections and freeze status `{ "pickedOptions": { "<sectionId>": ["opt_..."] }, "frozen": false, "frozenAt": null, "frozenVersion": null, "updatedAt": ... }`',
  '- `<memId>/revisions/v<N>.md` [ro] - immutable snapshots (max 6 retained; preserves `author`, `baseVersion`, `capturedAt`, `addressedAnnotations`)',
  '- `new-<slug>/brief.md` [create-only] - omit `rev`, `id`, `version`; host assigns `<memId>`',
  '- Read-only global settings mirror lives at `~/.dsh/ro/config/memorial.yaml`',
  '',
  '`brief.md` template (keep key order; do NOT repeat `# <title>` on first body line):',
  '```markdown',
  '---',
  'rev: 1',
  'id: mem_19',
  'kind: doc',
  'version: 1',
  'baseVersion: 0',
  'author: agent',
  'sessionId: s_91c',
  'sessionTitle: Investigate Stripe retry storm',
  'workspacePath: /Users/me/work/order-service',
  'title: Clear outcome-focused brief title',
  'conclusion: One-line bottom line for inbox sidebar',
  'summary:',
  '  impact: Prevents webhook queue saturation under 5x traffic spikes',
  '  unverified: Staging replay benchmark pending',
  '  decisionPrompt: Choose default DLQ retention window',
  'reviewStatus: needs-decision',
  'addressedAnnotationIds: []',
  'attachments:',
  '  - kind: image',
  '    label: Latency chart',
  '    path: .dsh/memorial-assets/latency.png',
  'decisions:',
  '  - id: sec_retry',
  '    title: Choose retry strategy',
  '    prompt: Pick default DLQ retention window',
  '    multiSelect: false',
  '    options:',
  '      - id: opt_7d',
  '        title: 7 days',
  '        description: Balanced storage and audit window',
  '        recommended: true',
  '      - id: opt_30d',
  '        title: 30 days',
  '        description: Extended compliance retention',
  'createdAt: 1765150000000',
  'updatedAt: 1765159000000',
  '---',
  '',
  '> One- or two-sentence global takeaway across the entire session.',
  '',
  '## 全局背景与核心目标',
  '...',
  '```',
  '',
  'Rules:',
  '- `kind`: `doc | board`. `reviewStatus`: `needs-decision | unread | done`.',
  '- `attachments[]` (max 24): `kind` is `file | image | plan | canvas | diff` (`plan` carries `inlineContent`, `diff` carries `seq`/`turn`/`fileCount`).',
  '- Before authoring a new brief or major revision, load the `dsh-memorial` skill for structure and tone.',
  '- When handling `<memorial-feedback mode="ask-only">`, reply in chat only and do NOT edit files.',
  '- When addressing `<memorial-feedback mode="revise">`, edit `brief.md` in place (preserving `rev`) and list resolved annotation IDs in `addressedAnnotationIds`.',
  '- For spatial boards (`surface="board"`), edit nodes by stable `id` in `board.json` (preserve `expectedBoardUpdatedAt` / `rev` and user marks/positions).',
  '- Frozen memorials (`frozen: true`, mirrored with `frozenVersion` and `frozenAt` in `brief.md` frontmatter when active): read-only for agents; `frozen` is human-only via the Web UI. Do not modify a frozen `brief.md` or `board.json` (writes reject with `memorial_frozen` and external disk edits are restored). Create a new derived `new-<slug>/brief.md` instead, or wait for the human to unfreeze it.',
  '',
].join('\n')

class YamlParseError extends Error {
  constructor(message, line = 1) {
    super(message)
    this.name = 'YamlParseError'
    this.line = line
  }
}

function isRecord(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function makeMemorialId(existingIds = new Set()) {
  for (let i = 0; i < 32; i += 1) {
    const candidate = `mem_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
    if (!existingIds.has(candidate)) return candidate
  }
  return `mem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

function stripYamlComment(raw) {
  let quote = ''
  let escaped = false
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]
    if (quote === '"') {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        quote = ''
      }
      continue
    }
    if (quote === "'") {
      if (ch === "'") {
        if (raw[i + 1] === "'") i += 1
        else quote = ''
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1]))) {
      return raw.slice(0, i).trimEnd()
    }
  }
  return raw.trimEnd()
}

function parseDoubleQuoted(raw, lineNo) {
  let out = ''
  let i = 1
  while (i < raw.length) {
    const ch = raw[i]
    if (ch === '"') {
      if (raw.slice(i + 1).trim()) {
        throw new YamlParseError('Unexpected characters after closing double quote', lineNo)
      }
      return out
    }
    if (ch === '\\') {
      i += 1
      if (i >= raw.length) throw new YamlParseError('Unterminated escape sequence', lineNo)
      const esc = raw[i]
      if (esc === 'n') out += '\n'
      else if (esc === 'r') out += '\r'
      else if (esc === 't') out += '\t'
      else if (esc === '"' || esc === '\\' || esc === '/') out += esc
      else if (esc === 'b') out += '\b'
      else if (esc === 'f') out += '\f'
      else if (esc === 'u') {
        const hex = raw.slice(i + 1, i + 5)
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new YamlParseError('Invalid unicode escape', lineNo)
        out += String.fromCharCode(Number.parseInt(hex, 16))
        i += 4
      } else {
        out += esc
      }
      i += 1
      continue
    }
    out += ch
    i += 1
  }
  throw new YamlParseError('Unterminated double-quoted string', lineNo)
}

function parseSingleQuoted(raw, lineNo) {
  let out = ''
  let i = 1
  while (i < raw.length) {
    const ch = raw[i]
    if (ch === "'") {
      if (raw[i + 1] === "'") {
        out += "'"
        i += 2
        continue
      }
      if (raw.slice(i + 1).trim()) {
        throw new YamlParseError('Unexpected characters after closing single quote', lineNo)
      }
      return out
    }
    out += ch
    i += 1
  }
  throw new YamlParseError('Unterminated single-quoted string', lineNo)
}

function parseFlow(raw, lineNo) {
  let pos = 0
  const skipWs = () => {
    while (pos < raw.length && /\s/.test(raw[pos])) pos += 1
  }
  const readDouble = () => {
    pos += 1
    let out = ''
    while (pos < raw.length) {
      const ch = raw[pos]
      if (ch === '"') {
        pos += 1
        return out
      }
      if (ch === '\\') {
        pos += 1
        if (pos >= raw.length) throw new YamlParseError('Unterminated escape in flow string', lineNo)
        const esc = raw[pos]
        if (esc === 'n') out += '\n'
        else if (esc === 'r') out += '\r'
        else if (esc === 't') out += '\t'
        else if (esc === '"' || esc === '\\' || esc === '/') out += esc
        else if (esc === 'b') out += '\b'
        else if (esc === 'f') out += '\f'
        else if (esc === 'u') {
          const hex = raw.slice(pos + 1, pos + 5)
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new YamlParseError('Invalid unicode escape', lineNo)
          out += String.fromCharCode(Number.parseInt(hex, 16))
          pos += 4
        } else {
          out += esc
        }
        pos += 1
        continue
      }
      out += ch
      pos += 1
    }
    throw new YamlParseError('Unterminated double-quoted string in flow collection', lineNo)
  }
  const readSingle = () => {
    pos += 1
    let out = ''
    while (pos < raw.length) {
      const ch = raw[pos]
      if (ch === "'") {
        if (raw[pos + 1] === "'") {
          out += "'"
          pos += 2
          continue
        }
        pos += 1
        return out
      }
      out += ch
      pos += 1
    }
    throw new YamlParseError('Unterminated single-quoted string in flow collection', lineNo)
  }
  const readValue = stopChars => {
    skipWs()
    if (pos >= raw.length) throw new YamlParseError('Unexpected end of flow collection', lineNo)
    const ch = raw[pos]
    if (ch === '[') return readArray()
    if (ch === '{') return readObject()
    if (ch === '"') return readDouble()
    if (ch === "'") return readSingle()
    const start = pos
    while (pos < raw.length && !stopChars.includes(raw[pos])) pos += 1
    return parseScalar(raw.slice(start, pos).trim(), lineNo)
  }
  const readArray = () => {
    pos += 1
    const arr = []
    skipWs()
    if (raw[pos] === ']') {
      pos += 1
      return arr
    }
    while (pos < raw.length) {
      arr.push(readValue(',]'))
      skipWs()
      if (raw[pos] === ',') {
        pos += 1
        skipWs()
        if (raw[pos] === ']') {
          pos += 1
          return arr
        }
        continue
      }
      if (raw[pos] === ']') {
        pos += 1
        return arr
      }
      throw new YamlParseError('Expected "," or "]" in flow sequence', lineNo)
    }
    throw new YamlParseError('Unclosed "[" in flow sequence', lineNo)
  }
  const readObject = () => {
    pos += 1
    const obj = {}
    skipWs()
    if (raw[pos] === '}') {
      pos += 1
      return obj
    }
    while (pos < raw.length) {
      skipWs()
      let key
      if (raw[pos] === '"') key = readDouble()
      else if (raw[pos] === "'") key = readSingle()
      else {
        const start = pos
        while (pos < raw.length && raw[pos] !== ':' && raw[pos] !== ',' && raw[pos] !== '}') pos += 1
        key = raw.slice(start, pos).trim()
      }
      skipWs()
      if (raw[pos] !== ':') throw new YamlParseError('Expected ":" in flow mapping', lineNo)
      pos += 1
      const val = readValue(',}')
      obj[key] = val
      skipWs()
      if (raw[pos] === ',') {
        pos += 1
        skipWs()
        if (raw[pos] === '}') {
          pos += 1
          return obj
        }
        continue
      }
      if (raw[pos] === '}') {
        pos += 1
        return obj
      }
      throw new YamlParseError('Expected "," or "}" in flow mapping', lineNo)
    }
    throw new YamlParseError('Unclosed "{" in flow mapping', lineNo)
  }
  const value = readValue('')
  skipWs()
  if (pos < raw.length) throw new YamlParseError('Unexpected trailing characters after flow collection', lineNo)
  return value
}

function parseScalar(raw, lineNo) {
  const s = raw.trim()
  if (!s || s === 'null' || s === 'Null' || s === 'NULL' || s === '~') return null
  if (s === 'true' || s === 'True' || s === 'TRUE') return true
  if (s === 'false' || s === 'False' || s === 'FALSE') return false
  if (s.startsWith('"')) return parseDoubleQuoted(s, lineNo)
  if (s.startsWith("'")) return parseSingleQuoted(s, lineNo)
  if (s.startsWith('[') || s.startsWith('{')) return parseFlow(s, lineNo)
  if (NUMBER_RE.test(s)) {
    const n = Number(s)
    if (Number.isFinite(n)) return n
  }
  return s
}

function parseKeyToken(rawKey, lineNo) {
  const trimmed = rawKey.trim()
  if (trimmed.startsWith('"')) return parseDoubleQuoted(trimmed, lineNo)
  if (trimmed.startsWith("'")) return parseSingleQuoted(trimmed, lineNo)
  return trimmed
}

function flowBalanceDelta(text) {
  let depth = 0
  let quote = ''
  let escaped = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote === '"') {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') quote = ''
      continue
    }
    if (quote === "'") {
      if (ch === "'") {
        if (text[i + 1] === "'") i += 1
        else quote = ''
      }
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '[' || ch === '{') depth += 1
    else if (ch === ']' || ch === '}') depth -= 1
  }
  return depth
}

function parseBlockScalar(rawLines, startIdx, header, parentIndent) {
  const m = /^([|>])([+-]?)(\d*)$/.exec(header.trim())
  if (!m) return null
  const style = m[1]
  const chomp = m[2]
  const explicitIndent = m[3] ? Number.parseInt(m[3], 10) : 0
  let idx = startIdx
  const collected = []
  let contentIndent = explicitIndent > 0 ? parentIndent + explicitIndent : -1
  while (idx < rawLines.length) {
    const line = rawLines[idx]
    if (/^\s*$/.test(line)) {
      collected.push({ blank: true, text: '' })
      idx += 1
      continue
    }
    const lead = line.match(/^ */)[0].length
    if (contentIndent < 0) {
      if (lead <= parentIndent) break
      contentIndent = lead
    }
    if (lead < contentIndent) break
    collected.push({ blank: false, text: line.slice(contentIndent) })
    idx += 1
  }
  let trailingBlanks = 0
  while (collected.length > 0 && collected[collected.length - 1].blank) {
    collected.pop()
    trailingBlanks += 1
  }
  let value = ''
  if (style === '|') {
    value = collected.map(item => (item.blank ? '' : item.text)).join('\n')
  } else {
    const out = []
    for (let i = 0; i < collected.length; i += 1) {
      const cur = collected[i]
      if (cur.blank) {
        out.push('\n')
        continue
      }
      const prev = i > 0 ? collected[i - 1] : null
      if (prev && !prev.blank) {
        const moreIndented = cur.text.startsWith(' ') || prev.text.startsWith(' ')
        out.push(moreIndented ? '\n' : ' ')
      }
      out.push(cur.text)
    }
    value = out.join('')
  }
  if (chomp === '+') {
    value += '\n'.repeat(trailingBlanks + (collected.length > 0 ? 1 : 0))
  } else if (chomp === '') {
    if (collected.length > 0) value += '\n'
  }
  return { value, nextIdx: idx }
}

export function parseYaml(source) {
  const normalized = String(source ?? '').replace(/\r\n?/g, '\n')
  const rawLines = normalized.split('\n')

  const isBlankOrComment = idx => {
    const raw = rawLines[idx]
    if (/^\s*$/.test(raw)) return true
    return raw.trimStart().startsWith('#')
  }

  const lineInfo = idx => {
    const raw = rawLines[idx]
    const ws = raw.match(/^[ \t]*/)[0]
    if (ws.includes('\t')) {
      throw new YamlParseError('Tabs are not allowed in YAML indentation', idx + 1)
    }
    const stripped = stripYamlComment(raw.slice(ws.length))
    return { lineNo: idx + 1, indent: ws.length, text: stripped }
  }

  const skipEmpty = idx => {
    while (idx < rawLines.length && isBlankOrComment(idx)) idx += 1
    return idx
  }

  const collectFlowText = (firstText, startIdx, lineNo) => {
    let combined = firstText
    let depth = flowBalanceDelta(combined)
    let idx = startIdx
    while (depth > 0 && idx < rawLines.length) {
      const next = stripYamlComment(rawLines[idx]).trim()
      if (next) {
        combined += ` ${next}`
        depth += flowBalanceDelta(next)
      }
      idx += 1
    }
    if (depth !== 0) throw new YamlParseError('Unclosed flow collection', lineNo)
    return { value: parseFlow(combined, lineNo), nextIdx: idx }
  }

  const parseValueExpr = (expr, nextIdx, parentIndent, lineNo) => {
    const trimmed = expr.trim()
    if (!trimmed) {
      const childIdx = skipEmpty(nextIdx)
      if (childIdx >= rawLines.length) return { value: null, nextIdx: childIdx }
      const child = lineInfo(childIdx)
      if (child.indent > parentIndent || (child.indent === parentIndent && (child.text === '-' || child.text.startsWith('- ')))) {
        return parseNode(childIdx)
      }
      return { value: null, nextIdx: childIdx }
    }
    if (/^[|>][+-]?\d*$/.test(trimmed)) {
      return parseBlockScalar(rawLines, nextIdx, trimmed, parentIndent)
    }
    if ((trimmed.startsWith('[') || trimmed.startsWith('{')) && flowBalanceDelta(trimmed) > 0) {
      return collectFlowText(trimmed, nextIdx, lineNo)
    }
    return { value: parseScalar(trimmed, lineNo), nextIdx }
  }

  const parseMappingEntries = (startIdx, mapIndent, initialObj = {}) => {
    const obj = initialObj
    let idx = skipEmpty(startIdx)
    while (idx < rawLines.length) {
      const info = lineInfo(idx)
      if (info.indent < mapIndent) break
      if (info.indent > mapIndent) {
        throw new YamlParseError('Unexpected indentation in YAML mapping', info.lineNo)
      }
      if (info.text === '-' || info.text.startsWith('- ')) break
      const m = YAML_KEY_RE.exec(info.text)
      if (!m) throw new YamlParseError(`Invalid YAML mapping entry: ${info.text}`, info.lineNo)
      const key = parseKeyToken(m[1], info.lineNo)
      const rest = m[2] ?? ''
      const parsed = parseValueExpr(rest, idx + 1, mapIndent, info.lineNo)
      obj[key] = parsed.value
      idx = skipEmpty(parsed.nextIdx)
    }
    return { value: obj, nextIdx: idx }
  }

  const parseSequence = (startIdx, seqIndent) => {
    const arr = []
    let idx = skipEmpty(startIdx)
    while (idx < rawLines.length) {
      const info = lineInfo(idx)
      if (info.indent < seqIndent) break
      if (info.indent > seqIndent) {
        throw new YamlParseError('Unexpected indentation in YAML sequence', info.lineNo)
      }
      if (info.text !== '-' && !info.text.startsWith('- ')) break
      const afterDash = info.text === '-' ? '' : info.text.slice(1)
      const leadingSpaces = afterDash.match(/^ */)[0].length
      const content = afterDash.slice(leadingSpaces)
      const itemIndent = seqIndent + 1 + Math.max(1, leadingSpaces)
      if (!content) {
        const childIdx = skipEmpty(idx + 1)
        if (childIdx >= rawLines.length) {
          arr.push(null)
          idx = childIdx
          continue
        }
        const child = lineInfo(childIdx)
        if (child.indent <= seqIndent) {
          arr.push(null)
          idx = childIdx
          continue
        }
        const parsed = parseNode(childIdx)
        arr.push(parsed.value)
        idx = skipEmpty(parsed.nextIdx)
        continue
      }
      const keyMatch = YAML_KEY_RE.exec(content)
      if (keyMatch) {
        const key = parseKeyToken(keyMatch[1], info.lineNo)
        const rest = keyMatch[2] ?? ''
        const firstVal = parseValueExpr(rest, idx + 1, itemIndent, info.lineNo)
        const obj = { [key]: firstVal.value }
        const fullObj = parseMappingEntries(firstVal.nextIdx, itemIndent, obj)
        arr.push(fullObj.value)
        idx = skipEmpty(fullObj.nextIdx)
        continue
      }
      const parsed = parseValueExpr(content, idx + 1, itemIndent, info.lineNo)
      arr.push(parsed.value)
      idx = skipEmpty(parsed.nextIdx)
    }
    return { value: arr, nextIdx: idx }
  }

  const parseNode = startIdx => {
    const idx = skipEmpty(startIdx)
    if (idx >= rawLines.length) return { value: null, nextIdx: idx }
    const info = lineInfo(idx)
    if (info.text === '-' || info.text.startsWith('- ')) {
      return parseSequence(idx, info.indent)
    }
    if (YAML_KEY_RE.test(info.text)) {
      return parseMappingEntries(idx, info.indent)
    }
    if ((info.text.startsWith('[') || info.text.startsWith('{')) && flowBalanceDelta(info.text) > 0) {
      return collectFlowText(info.text, idx + 1, info.lineNo)
    }
    return { value: parseScalar(info.text, info.lineNo), nextIdx: idx + 1 }
  }

  const firstIdx = skipEmpty(0)
  if (firstIdx >= rawLines.length) return {}
  const result = parseNode(firstIdx)
  const trailingIdx = skipEmpty(result.nextIdx)
  if (trailingIdx < rawLines.length) {
    const extra = lineInfo(trailingIdx)
    throw new YamlParseError(`Unexpected YAML content: ${extra.text}`, extra.lineNo)
  }
  return result.value
}

function hasControlChar(str, allowTabNewline = false) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i)
    if (allowTabNewline && (code === 9 || code === 10)) continue
    if (code < 32 || code === 127) return true
  }
  return false
}

function needsYamlQuotes(str) {
  if (str === '') return true
  if (/^\s|\s$/.test(str)) return true
  if (/^(?:null|Null|NULL|~|true|True|TRUE|false|False|FALSE|yes|Yes|YES|no|No|NO|on|On|ON|off|Off|OFF)$/.test(str)) return true
  if (NUMBER_RE.test(str)) return true
  if (/^[-?:,[\]{}#&*!|>'"%@`]/.test(str)) return true
  if (/[:]\s|:$|\s#/.test(str)) return true
  if (hasControlChar(str, false)) return true
  return false
}

function formatYamlScalar(value, indent) {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null'
  const str = String(value)
  if (str.includes('\n') && !hasControlChar(str, true)) {
    const pad = ' '.repeat(indent + 2)
    const chomp = str.endsWith('\n') ? '' : '-'
    const body = str.replace(/\n$/, '').split('\n').map(l => (l === '' ? '' : `${pad}${l}`)).join('\n')
    return `|${chomp}\n${body}`
  }
  return needsYamlQuotes(str) ? JSON.stringify(str) : str
}

function formatYamlKey(key) {
  return /^[a-zA-Z0-9_.-]+$/.test(key) ? key : JSON.stringify(key)
}

function formatYamlValue(value, indent) {
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const pad = ' '.repeat(indent)
    return value.map(item => {
      if (isRecord(item)) {
        const entries = Object.entries(item).filter(([, v]) => v !== undefined)
        if (entries.length === 0) return `${pad}- {}`
        return entries.map(([k, v], idx) => {
          const prefix = idx === 0 ? `${pad}- ` : `${pad}  `
          const keyPart = formatYamlKey(k)
          if (Array.isArray(v)) {
            if (v.length === 0) return `${prefix}${keyPart}: []`
            return `${prefix}${keyPart}:\n${formatYamlValue(v, indent + 4)}`
          }
          if (isRecord(v)) {
            const subEntries = Object.entries(v).filter(([, sv]) => sv !== undefined)
            if (subEntries.length === 0) return `${prefix}${keyPart}: {}`
            return `${prefix}${keyPart}:\n${formatYamlValue(v, indent + 4)}`
          }
          return `${prefix}${keyPart}: ${formatYamlScalar(v, indent + 2)}`
        }).join('\n')
      }
      if (Array.isArray(item)) {
        if (item.length === 0) return `${pad}- []`
        return `${pad}-\n${formatYamlValue(item, indent + 2)}`
      }
      return `${pad}- ${formatYamlScalar(item, indent)}`
    }).join('\n')
  }
  if (isRecord(value)) {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined)
    if (entries.length === 0) return '{}'
    const pad = ' '.repeat(indent)
    return entries.map(([k, v]) => {
      const keyPart = formatYamlKey(k)
      if (Array.isArray(v)) {
        if (v.length === 0) return `${pad}${keyPart}: []`
        return `${pad}${keyPart}:\n${formatYamlValue(v, indent + 2)}`
      }
      if (isRecord(v)) {
        const subEntries = Object.entries(v).filter(([, sv]) => sv !== undefined)
        if (subEntries.length === 0) return `${pad}${keyPart}: {}`
        return `${pad}${keyPart}:\n${formatYamlValue(v, indent + 2)}`
      }
      return `${pad}${keyPart}: ${formatYamlScalar(v, indent)}`
    }).join('\n')
  }
  return formatYamlScalar(value, indent)
}

export function stringifyYaml(value) {
  return `${formatYamlValue(value, 0)}\n`
}

export function parseFrontmatterDoc(rawText) {
  const clean = String(rawText ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = clean.split('\n')
  if (!/^---[ \t]*$/.test(lines[0] ?? '')) {
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line: 1,
        hint: 'Markdown file must begin with YAML frontmatter delimited by --- lines.',
      },
    }
  }
  let endLineIdx = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (/^---[ \t]*$/.test(lines[i])) {
      endLineIdx = i
      break
    }
  }
  if (endLineIdx < 0) {
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line: 1,
        hint: 'Missing closing --- delimiter for YAML frontmatter.',
      },
    }
  }
  const yamlText = lines.slice(1, endLineIdx).join('\n')
  let data
  try {
    data = parseYaml(yamlText)
  } catch (error) {
    const line = error instanceof YamlParseError ? error.line + 1 : 2
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line,
        hint: error?.message || 'Malformed YAML frontmatter.',
      },
    }
  }
  if (!isRecord(data)) {
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line: 2,
        hint: 'YAML frontmatter must be a mapping object.',
      },
    }
  }
  let bodyLines = lines.slice(endLineIdx + 1)
  if (bodyLines.length > 0 && bodyLines[0] === '') bodyLines = bodyLines.slice(1)
  const body = bodyLines.join('\n').replace(/\n+$/, '')
  return { ok: true, data, body }
}

function serializeAttachmentForYaml(att) {
  return {
    ...(att.id ? { id: att.id } : {}),
    kind: att.kind,
    label: att.label,
    ...(att.path ? { path: att.path } : {}),
    ...(att.description ? { description: att.description } : {}),
    ...(att.callId ? { callId: att.callId } : {}),
    ...(att.inlineContent ? { inlineContent: att.inlineContent } : {}),
    ...(att.seq !== undefined ? { seq: att.seq } : {}),
    ...(att.turn !== undefined ? { turn: att.turn } : {}),
    ...(att.fileCount !== undefined ? { fileCount: att.fileCount } : {}),
  }
}

function serializeDecisionForYaml(sec) {
  return {
    id: sec.id,
    title: sec.title,
    ...(sec.prompt ? { prompt: sec.prompt } : {}),
    multiSelect: Boolean(sec.multiSelect),
    options: (sec.options ?? []).map(opt => ({
      id: opt.id,
      title: opt.title,
      ...(opt.description ? { description: opt.description } : {}),
      recommended: Boolean(opt.recommended),
    })),
  }
}

function compactSummaryObject(summary) {
  const out = {}
  if (summary?.impact) out.impact = summary.impact
  if (summary?.unverified) out.unverified = summary.unverified
  if (summary?.decisionPrompt) out.decisionPrompt = summary.decisionPrompt
  return Object.keys(out).length > 0 ? out : undefined
}

export function serializeBriefMd(memorial) {
  const latestRev = latestRevisionOf(memorial)
  const sections = latestRev?.sections ?? []
  const decisions = sections.filter(s => s.type === 'decision').map(serializeDecisionForYaml)
  const otherSections = sections.filter(s => s.type !== 'decision')
  const evidence = latestRev?.evidence ?? []
  const attachments = (latestRev?.attachments ?? []).map(serializeAttachmentForYaml)
  const addressedAnnotationIds = (latestRev?.addressedAnnotations ?? []).map(a => a.id)
  const summaryObj = compactSummaryObject(latestRev?.summary)
  const frozen = Boolean(memorial.frozen)
  const frozenMeta = frozen
    ? {
        frozen: true,
        frozenVersion: Number.isInteger(memorial.frozenVersion) && memorial.frozenVersion > 0
          ? memorial.frozenVersion
          : (memorial.currentVersion || 1),
        frozenAt: typeof memorial.frozenAt === 'number' && Number.isFinite(memorial.frozenAt)
          ? memorial.frozenAt
          : (memorial.updatedAt ?? Date.now()),
      }
    : {}

  const frontmatter = {
    rev: Number.isInteger(memorial.rev) && memorial.rev > 0 ? memorial.rev : Math.max(1, memorial.currentVersion || 1),
    id: memorial.id,
    kind: memorial.kind === 'board' ? 'board' : 'doc',
    version: memorial.currentVersion || 1,
    baseVersion: Number.isInteger(latestRev?.baseVersion) ? latestRev.baseVersion : 0,
    author: latestRev?.author ?? 'agent',
    sessionId: memorial.sessionId ?? '',
    sessionTitle: memorial.sessionTitle ?? '',
    workspacePath: memorial.workspacePath ?? null,
    title: memorial.title ?? 'Memorial',
    conclusion: latestRev?.summary?.conclusion ?? '',
    ...(summaryObj ? { summary: summaryObj } : {}),
    reviewStatus: memorial.reviewStatus ?? 'unread',
    ...frozenMeta,
    addressedAnnotationIds,
    attachments,
    decisions,
    ...(otherSections.length > 0 ? { sections: otherSections } : {}),
    ...(evidence.length > 0 ? { evidence } : {}),
    ...(memorial.lastDispatch ? { lastDispatch: memorial.lastDispatch } : {}),
    createdAt: memorial.createdAt ?? Date.now(),
    updatedAt: memorial.updatedAt ?? Date.now(),
  }

  const body = String(latestRev?.body ?? '').replace(/\r\n?/g, '\n').trim()
  const yaml = stringifyYaml(frontmatter)
  return body ? `---\n${yaml}---\n\n${body}\n` : `---\n${yaml}---\n`
}

export function serializeRevisionMd(rev) {
  const sections = rev?.sections ?? []
  const decisions = sections.filter(s => s.type === 'decision').map(serializeDecisionForYaml)
  const otherSections = sections.filter(s => s.type !== 'decision')
  const evidence = rev?.evidence ?? []
  const attachments = (rev?.attachments ?? []).map(serializeAttachmentForYaml)
  const summaryObj = compactSummaryObject(rev?.summary)

  const frontmatter = {
    version: rev.version,
    baseVersion: Number.isInteger(rev.baseVersion) ? rev.baseVersion : 0,
    author: rev.author ?? 'agent',
    capturedAt: rev.capturedAt ?? Date.now(),
    addressedAnnotations: (rev.addressedAnnotations ?? []).map(a => ({ id: a.id, shortId: a.shortId })),
    conclusion: rev.summary?.conclusion ?? '',
    ...(summaryObj ? { summary: summaryObj } : {}),
    ...(attachments.length > 0 ? { attachments } : {}),
    ...(decisions.length > 0 ? { decisions } : {}),
    ...(otherSections.length > 0 ? { sections: otherSections } : {}),
    ...(evidence.length > 0 ? { evidence } : {}),
  }
  const body = String(rev?.body ?? '').replace(/\r\n?/g, '\n').trim()
  const yaml = stringifyYaml(frontmatter)
  return body ? `---\n${yaml}---\n\n${body}\n` : `---\n${yaml}---\n`
}

export function serializeIndexYaml(memorials) {
  const items = (memorials ?? []).slice(0, MAX_MEMORIALS).map(m => ({
    id: m.id,
    pinned: Boolean(m.pinned),
    sortOrder: typeof m.sortOrder === 'number' && Number.isFinite(m.sortOrder) ? Math.round(m.sortOrder) : null,
  }))
  return stringifyYaml({ items })
}

export function serializeAnnotationsJsonl(annotations) {
  const list = Array.isArray(annotations) ? annotations.slice(-MAX_ANNOTATIONS) : []
  if (list.length === 0) return ''
  return `${list.map(item => JSON.stringify(item)).join('\n')}\n`
}

export function serializeDecisionJson(memorial) {
  const frozen = Boolean(memorial?.frozen)
  return `${JSON.stringify({
    pickedOptions: memorial?.pickedOptions ?? {},
    frozen,
    frozenAt: frozen && typeof memorial?.frozenAt === 'number' && Number.isFinite(memorial.frozenAt) ? memorial.frozenAt : null,
    frozenVersion: frozen && Number.isInteger(memorial?.frozenVersion) && memorial.frozenVersion > 0 ? memorial.frozenVersion : null,
    updatedAt: memorial?.updatedAt ?? Date.now(),
  }, null, 2)}\n`
}

export function serializeBoardJson(board) {
  return `${JSON.stringify(board, null, 2)}\n`
}

export function serializeSettingsYaml(settings) {
  return stringifyYaml({
    provider: typeof settings?.provider === 'string' ? settings.provider : '',
    model: typeof settings?.model === 'string' ? settings.model : '',
    reasoningEffort: typeof settings?.reasoningEffort === 'string' ? settings.reasoningEffort : '',
    customPrompt: typeof settings?.customPrompt === 'string' ? settings.customPrompt : '',
    autoAdvanceOnReview: settings?.autoAdvanceOnReview === true,
  })
}

function validateBriefFrontmatter(data, body, targetPath, existing, mode) {
  const fail = (code, extra) => ({ ok: false, error: { code, path: targetPath, ...extra } })

  if (mode !== 'hydrate') {
    if (data.frozen) {
      return fail('read_only_field', {
        field: 'frozen',
        got: data.frozen,
        hint: 'frozen is a human-only field managed via the Web UI (Approve & Freeze / Unfreeze).',
      })
    }
    if (data.frozenAt !== undefined && data.frozenAt !== null) {
      return fail('read_only_field', {
        field: 'frozenAt',
        got: data.frozenAt,
        hint: 'frozenAt is a human-only read-only field managed via the Web UI.',
      })
    }
    if (data.frozenVersion !== undefined && data.frozenVersion !== null) {
      return fail('read_only_field', {
        field: 'frozenVersion',
        got: data.frozenVersion,
        hint: 'frozenVersion is a human-only read-only field managed via the Web UI.',
      })
    }
  }

  if (mode === 'update' && data.id !== undefined && String(data.id) !== existing.id) {
    return fail('invalid_field', {
      field: 'id',
      got: data.id,
      allowed: [existing.id],
      hint: `Cannot change memorial id in frontmatter; keep id: ${existing.id}.`,
    })
  }

  if (data.kind !== undefined && !MEMORIAL_KINDS.includes(data.kind)) {
    return fail('invalid_field', {
      field: 'kind',
      got: data.kind,
      allowed: MEMORIAL_KINDS,
      hint: `Set kind to one of: ${MEMORIAL_KINDS.join(', ')}.`,
    })
  }
  const kind = data.kind ?? existing?.kind ?? 'doc'

  if (data.reviewStatus !== undefined && !REVIEW_STATUSES.includes(data.reviewStatus)) {
    return fail('invalid_field', {
      field: 'reviewStatus',
      got: data.reviewStatus,
      allowed: REVIEW_STATUSES,
      hint: `Set reviewStatus to one of: ${REVIEW_STATUSES.join(', ')}.`,
    })
  }

  if (data.author !== undefined && !AUTHORS.includes(data.author)) {
    return fail('invalid_field', {
      field: 'author',
      got: data.author,
      allowed: AUTHORS,
      hint: `Set author to one of: ${AUTHORS.join(', ')}.`,
    })
  }

  if (data.title !== undefined && typeof data.title !== 'string') {
    return fail('invalid_field', {
      field: 'title',
      got: typeof data.title,
      hint: 'title must be a string.',
    })
  }
  if (typeof data.title === 'string' && data.title.trim().length > MAX_TITLE_CHARS) {
    return fail('size_limit_exceeded', {
      field: 'title',
      got: data.title.trim().length,
      hint: `title must be at most ${MAX_TITLE_CHARS} characters.`,
    })
  }

  if (data.workspacePath !== undefined && data.workspacePath !== null) {
    if (typeof data.workspacePath !== 'string' || data.workspacePath.includes('\0')) {
      return fail('invalid_field', {
        field: 'workspacePath',
        got: data.workspacePath,
        hint: 'workspacePath must be a string path or null.',
      })
    }
    if (data.workspacePath.trim().length > MAX_PATH_CHARS) {
      return fail('size_limit_exceeded', {
        field: 'workspacePath',
        got: data.workspacePath.trim().length,
        hint: `workspacePath must be at most ${MAX_PATH_CHARS} characters.`,
      })
    }
  }

  if (data.summary !== undefined && data.summary !== null && !isRecord(data.summary)) {
    return fail('invalid_field', {
      field: 'summary',
      got: typeof data.summary,
      hint: 'summary must be a YAML mapping with optional impact, unverified, decisionPrompt fields.',
    })
  }

  const conclusionRaw = typeof data.conclusion === 'string'
    ? data.conclusion
    : (typeof data.summary?.conclusion === 'string' ? data.summary.conclusion : '')
  if (conclusionRaw.length > MAX_SUMMARY_CHARS) {
    return fail('size_limit_exceeded', {
      field: 'conclusion',
      got: conclusionRaw.length,
      hint: `conclusion must be at most ${MAX_SUMMARY_CHARS} characters.`,
    })
  }

  const bodyBytes = Buffer.byteLength(body, 'utf8')
  if (bodyBytes > MAX_BODY_BYTES) {
    return fail('size_limit_exceeded', {
      field: 'body',
      got: bodyBytes,
      hint: `Markdown body exceeds ${MAX_BODY_BYTES} bytes (64 KiB) limit.`,
    })
  }

  if (kind === 'doc' && !body.trim() && !conclusionRaw.trim()) {
    return fail('missing_field', {
      field: 'body',
      hint: 'A doc memorial requires a non-empty Markdown body or conclusion.',
    })
  }

  const addressedIds = []
  if (data.addressedAnnotationIds !== undefined && data.addressedAnnotationIds !== null) {
    if (!Array.isArray(data.addressedAnnotationIds)) {
      return fail('invalid_field', {
        field: 'addressedAnnotationIds',
        got: typeof data.addressedAnnotationIds,
        hint: 'addressedAnnotationIds must be an array of annotation IDs.',
      })
    }
    const existingAnnIds = new Set((existing?.annotations ?? []).map(a => a.id))
    for (const rawId of data.addressedAnnotationIds) {
      const id = typeof rawId === 'string' ? rawId.trim() : ''
      if (!id || !existingAnnIds.has(id)) {
        return fail('invalid_field', {
          field: 'addressedAnnotationIds',
          got: rawId,
          allowed: [...existingAnnIds],
          hint: existing
            ? 'Every addressedAnnotationIds entry must match an existing annotation ID on this memorial.'
            : 'A newly created memorial has no existing annotations to address.',
        })
      }
      if (!addressedIds.includes(id)) addressedIds.push(id)
    }
  }

  const attachments = []
  if (data.attachments !== undefined && data.attachments !== null) {
    if (!Array.isArray(data.attachments)) {
      return fail('invalid_field', {
        field: 'attachments',
        got: typeof data.attachments,
        hint: 'attachments must be a list of attachment objects or paths.',
      })
    }
    if (data.attachments.length > MAX_ATTACHMENTS) {
      return fail('size_limit_exceeded', {
        field: 'attachments',
        got: data.attachments.length,
        hint: `At most ${MAX_ATTACHMENTS} attachments are allowed.`,
      })
    }
    for (let i = 0; i < data.attachments.length; i += 1) {
      const rawAtt = data.attachments[i]
      if (isRecord(rawAtt) && rawAtt.kind !== undefined && !ATTACHMENT_KINDS.includes(rawAtt.kind)) {
        return fail('invalid_field', {
          field: `attachments[${i}].kind`,
          got: rawAtt.kind,
          allowed: ATTACHMENT_KINDS,
          hint: `Attachment kind must be one of: ${ATTACHMENT_KINDS.join(', ')}.`,
        })
      }
      const norm = normalizeAttachment(rawAtt, i)
      if (!norm) {
        return fail('invalid_field', {
          field: `attachments[${i}]`,
          got: rawAtt,
          hint: 'Attachment requires a valid path (for file/image/canvas) or plan/diff payload.',
        })
      }
      attachments.push(norm)
    }
  }

  const sections = []
  const seenSecIds = new Set()
  if (data.sections !== undefined && data.sections !== null) {
    if (!Array.isArray(data.sections)) {
      return fail('invalid_field', {
        field: 'sections',
        got: typeof data.sections,
        hint: 'sections must be an array.',
      })
    }
    for (let i = 0; i < data.sections.length; i += 1) {
      const rawSec = data.sections[i]
      if (!isRecord(rawSec) || !SECTION_TYPES.includes(rawSec.type)) {
        return fail('invalid_field', {
          field: `sections[${i}].type`,
          got: rawSec?.type,
          allowed: SECTION_TYPES,
          hint: `Section type must be one of: ${SECTION_TYPES.join(', ')}.`,
        })
      }
      if (rawSec.id) seenSecIds.add(String(rawSec.id))
      sections.push(rawSec)
    }
  }

  if (data.decisions !== undefined && data.decisions !== null) {
    if (!Array.isArray(data.decisions)) {
      return fail('invalid_field', {
        field: 'decisions',
        got: typeof data.decisions,
        hint: 'decisions must be an array of decision blocks.',
      })
    }
    for (let i = 0; i < data.decisions.length; i += 1) {
      const rawDec = data.decisions[i]
      if (!isRecord(rawDec) || !Array.isArray(rawDec.options) || rawDec.options.length === 0) {
        return fail('invalid_field', {
          field: `decisions[${i}].options`,
          got: rawDec?.options,
          hint: 'Each decision block requires a non-empty options array.',
        })
      }
      const decId = typeof rawDec.id === 'string' && rawDec.id.trim() ? rawDec.id.trim() : `dec_${i + 1}`
      if (!seenSecIds.has(decId)) {
        seenSecIds.add(decId)
        sections.push({
          ...rawDec,
          id: decId,
          type: 'decision',
          title: typeof rawDec.title === 'string' && rawDec.title.trim() ? rawDec.title.trim() : 'Decision',
        })
      }
    }
  }

  if (sections.length > MAX_SECTIONS) {
    return fail('size_limit_exceeded', {
      field: 'sections',
      got: sections.length,
      hint: `At most ${MAX_SECTIONS} sections/decisions combined are allowed.`,
    })
  }

  const evidence = []
  if (data.evidence !== undefined && data.evidence !== null) {
    if (!Array.isArray(data.evidence)) {
      return fail('invalid_field', {
        field: 'evidence',
        got: typeof data.evidence,
        hint: 'evidence must be an array.',
      })
    }
    if (data.evidence.length > MAX_EVIDENCE) {
      return fail('size_limit_exceeded', {
        field: 'evidence',
        got: data.evidence.length,
        hint: `At most ${MAX_EVIDENCE} evidence items are allowed.`,
      })
    }
    for (let i = 0; i < data.evidence.length; i += 1) {
      const ev = data.evidence[i]
      if (!isRecord(ev) || !ev.claim) {
        return fail('missing_field', {
          field: `evidence[${i}].claim`,
          hint: 'Each evidence item requires a non-empty claim.',
        })
      }
      if (ev.status !== undefined && !EVIDENCE_STATUSES.includes(ev.status)) {
        return fail('invalid_field', {
          field: `evidence[${i}].status`,
          got: ev.status,
          allowed: EVIDENCE_STATUSES,
          hint: `Evidence status must be one of: ${EVIDENCE_STATUSES.join(', ')}.`,
        })
      }
      evidence.push(ev)
    }
  }

  if (data.lastDispatch !== undefined && data.lastDispatch !== null) {
    if (!isRecord(data.lastDispatch)) {
      return fail('invalid_field', {
        field: 'lastDispatch',
        got: typeof data.lastDispatch,
        hint: 'lastDispatch must be an object or null.',
      })
    }
    if (data.lastDispatch.mode !== undefined && !DISPATCH_MODES.includes(data.lastDispatch.mode)) {
      return fail('invalid_field', {
        field: 'lastDispatch.mode',
        got: data.lastDispatch.mode,
        allowed: DISPATCH_MODES,
        hint: `lastDispatch.mode must be one of: ${DISPATCH_MODES.join(', ')}.`,
      })
    }
  }

  return {
    ok: true,
    parsed: {
      kind,
      author: data.author ?? 'agent',
      title: typeof data.title === 'string' ? data.title.trim() : '',
      conclusion: conclusionRaw.trim(),
      summary: {
        conclusion: conclusionRaw.trim(),
        impact: typeof data.summary?.impact === 'string' ? data.summary.impact : '',
        unverified: typeof data.summary?.unverified === 'string' ? data.summary.unverified : '',
        decisionPrompt: typeof data.summary?.decisionPrompt === 'string' ? data.summary.decisionPrompt : '',
      },
      reviewStatus: data.reviewStatus,
      addressedIds,
      attachments,
      sections,
      evidence,
      sessionId: typeof data.sessionId === 'string' ? data.sessionId.trim() : undefined,
      sessionTitle: typeof data.sessionTitle === 'string' ? data.sessionTitle.trim() : undefined,
      workspacePath: data.workspacePath === undefined
        ? undefined
        : (data.workspacePath === null ? null : data.workspacePath.trim() || null),
      lastDispatch: data.lastDispatch === undefined ? undefined : data.lastDispatch,
      createdAt: typeof data.createdAt === 'number' && Number.isFinite(data.createdAt) ? data.createdAt : undefined,
      baseVersion: Number.isInteger(data.baseVersion) && data.baseVersion >= 0 ? data.baseVersion : undefined,
      body,
    },
  }
}

function validateBoardText(afterText, beforeText, targetPath, existing) {
  const fail = (code, extra) => ({ ok: false, error: { code, path: targetPath, ...extra } })
  const rawBytes = Buffer.byteLength(afterText, 'utf8')
  if (rawBytes > MAX_BOARD_BYTES) {
    return fail('size_limit_exceeded', {
      field: 'board',
      got: rawBytes,
      hint: `board.json exceeds ${MAX_BOARD_BYTES} bytes (384 KiB) limit.`,
    })
  }
  let parsed
  try {
    parsed = JSON.parse(afterText)
  } catch (error) {
    return fail('invalid_field', {
      field: 'json',
      hint: `board.json must be valid JSON: ${error?.message || 'parse error'}`,
    })
  }
  if (!isRecord(parsed)) {
    return fail('invalid_field', {
      field: 'board',
      got: typeof parsed,
      hint: 'board.json root must be a JSON object.',
    })
  }
  if (parsed.schema !== undefined && parsed.schema !== BOARD_SCHEMA) {
    return fail('invalid_field', {
      field: 'schema',
      got: parsed.schema,
      allowed: [BOARD_SCHEMA],
      hint: `board.json schema must be "${BOARD_SCHEMA}".`,
    })
  }
  if (!Array.isArray(parsed.nodes)) {
    return fail('missing_field', {
      field: 'nodes',
      hint: 'board.json requires a nodes array.',
    })
  }
  if (parsed.nodes.length > MAX_BOARD_NODES) {
    return fail('size_limit_exceeded', {
      field: 'nodes',
      got: parsed.nodes.length,
      hint: `Board supports at most ${MAX_BOARD_NODES} nodes.`,
    })
  }
  for (let i = 0; i < parsed.nodes.length; i += 1) {
    const n = parsed.nodes[i]
    if (!isRecord(n) || !BOARD_NODE_TYPES.includes(n.type)) {
      return fail('invalid_field', {
        field: `nodes[${i}].type`,
        got: n?.type,
        allowed: BOARD_NODE_TYPES,
        hint: `Board node type must be one of: ${BOARD_NODE_TYPES.join(', ')}.`,
      })
    }
    if (n.color !== undefined && !BOARD_COLORS.includes(n.color)) {
      return fail('invalid_field', {
        field: `nodes[${i}].color`,
        got: n.color,
        allowed: BOARD_COLORS,
        hint: `Board node color must be one of: ${BOARD_COLORS.join(', ')}.`,
      })
    }
    if (n.type === 'image' && (typeof n.path !== 'string' || !n.path.trim() || /^data:/i.test(n.path.trim()))) {
      return fail('invalid_field', {
        field: `nodes[${i}].path`,
        got: n.path,
        hint: 'Image node requires a non-empty file path (data: URLs are not allowed).',
      })
    }
    if (n.type === 'canvas' && (typeof n.path !== 'string' || !n.path.trim())) {
      return fail('missing_field', {
        field: `nodes[${i}].path`,
        hint: 'Canvas node requires a non-empty path.',
      })
    }
    if (n.type === 'freehand' && (!Array.isArray(n.points) || n.points.length < 2)) {
      return fail('invalid_field', {
        field: `nodes[${i}].points`,
        got: Array.isArray(n.points) ? n.points.length : typeof n.points,
        hint: 'Freehand node requires at least 2 coordinate points.',
      })
    }
  }

  const currentUpdatedAt = existing.board?.updatedAt ?? 0
  if (currentUpdatedAt > 0) {
    if (typeof beforeText === 'string' && beforeText.trim()) {
      try {
        const prevBoard = JSON.parse(beforeText)
        if (typeof prevBoard?.updatedAt === 'number' && prevBoard.updatedAt !== currentUpdatedAt) {
          return fail('rev_conflict', {
            field: 'updatedAt',
            got: prevBoard.updatedAt,
            currentUpdatedAt,
            hint: `Board changed concurrently (current updatedAt: ${currentUpdatedAt}); re-read board.json before editing.`,
          })
        }
      } catch {}
    }
    if (parsed.expectedBoardUpdatedAt !== undefined && parsed.expectedBoardUpdatedAt !== currentUpdatedAt) {
      return fail('rev_conflict', {
        field: 'expectedBoardUpdatedAt',
        got: parsed.expectedBoardUpdatedAt,
        currentUpdatedAt,
        hint: `Board updatedAt mismatch (expected ${currentUpdatedAt}); re-read board.json and retry.`,
      })
    }
    if (typeof parsed.updatedAt === 'number' && parsed.updatedAt !== currentUpdatedAt) {
      return fail('rev_conflict', {
        field: 'updatedAt',
        got: parsed.updatedAt,
        currentUpdatedAt,
        hint: `Keep board updatedAt (${currentUpdatedAt}) unchanged when editing; host increments it on accept.`,
      })
    }
  }

  const nextUpdatedAt = Math.max(Date.now(), currentUpdatedAt + 1)
  try {
    const normalized = normalizeBoard({ ...parsed, updatedAt: nextUpdatedAt }, existing.title, true)
    if (!normalized) {
      return fail('invalid_field', { field: 'board', hint: 'Board payload could not be normalized.' })
    }
    return { ok: true, board: normalized }
  } catch (error) {
    if (error instanceof BoardCapacityError) {
      return fail('size_limit_exceeded', {
        field: error.details?.unit || 'board',
        got: error.details?.actual,
        hint: error.message,
      })
    }
    return fail('invalid_field', { field: 'board', hint: error?.message || 'Invalid board payload.' })
  }
}

function validateIndexYamlText(afterText, targetPath, currentState) {
  const fail = (code, extra) => ({ ok: false, error: { code, path: targetPath, ...extra } })
  let parsed
  try {
    parsed = parseYaml(afterText)
  } catch (error) {
    return fail('invalid_yaml', {
      line: error instanceof YamlParseError ? error.line : 1,
      hint: error?.message || 'Malformed _index.yaml.',
    })
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.items)) {
    return fail('missing_field', {
      field: 'items',
      hint: '_index.yaml must contain an items array: items: [{ id, pinned, sortOrder }].',
    })
  }
  if (parsed.items.length > MAX_MEMORIALS) {
    return fail('size_limit_exceeded', {
      field: 'items',
      got: parsed.items.length,
      hint: `_index.yaml supports at most ${MAX_MEMORIALS} memorials.`,
    })
  }
  const existingIds = new Set(currentState.memorials.map(m => m.id))
  const seen = new Set()
  const items = []
  for (let i = 0; i < parsed.items.length; i += 1) {
    const row = parsed.items[i]
    if (!isRecord(row) || typeof row.id !== 'string' || !row.id.trim()) {
      return fail('invalid_field', {
        field: `items[${i}].id`,
        got: row?.id,
        hint: 'Each _index.yaml item requires a non-empty string id.',
      })
    }
    const id = row.id.trim()
    if (!existingIds.has(id)) {
      return fail('invalid_field', {
        field: `items[${i}].id`,
        got: id,
        allowed: [...existingIds],
        hint: `Unknown memorial id "${id}" in _index.yaml.`,
      })
    }
    if (seen.has(id)) {
      return fail('invalid_field', {
        field: `items[${i}].id`,
        got: id,
        hint: `Duplicate memorial id "${id}" in _index.yaml.`,
      })
    }
    if (row.pinned !== undefined && typeof row.pinned !== 'boolean') {
      return fail('invalid_field', {
        field: `items[${i}].pinned`,
        got: row.pinned,
        allowed: [true, false],
        hint: 'pinned must be a boolean.',
      })
    }
    if (row.sortOrder !== undefined && row.sortOrder !== null && (!Number.isInteger(row.sortOrder))) {
      return fail('invalid_field', {
        field: `items[${i}].sortOrder`,
        got: row.sortOrder,
        hint: 'sortOrder must be an integer or null.',
      })
    }
    seen.add(id)
    items.push({
      id,
      pinned: row.pinned === true,
      sortOrder: row.sortOrder === undefined ? i : row.sortOrder,
    })
  }
  return { ok: true, items }
}

function buildCreatedMemorial(memId, parsed, metaCtx = {}) {
  const now = Date.now()
  const title = parsed.title || 'Memorial'
  const cleanBody = parsed.kind === 'board' ? parsed.body : (parsed.body ? stripLeadingH1(parsed.body, title) : '')
  const sessionId = parsed.sessionId ?? metaCtx.sessionId ?? ''
  const sessionTitle = parsed.sessionTitle ?? metaCtx.sessionTitle ?? ''
  const workspacePath = parsed.workspacePath !== undefined
    ? parsed.workspacePath
    : (typeof metaCtx.cwd === 'string' && metaCtx.cwd.trim() ? metaCtx.cwd.trim().slice(0, MAX_PATH_CHARS) : null)
  const revision = {
    version: 1,
    capturedAt: now,
    author: parsed.author,
    body: cleanBody,
    summary: parsed.summary,
    sections: parsed.sections,
    evidence: parsed.evidence,
    attachments: parsed.attachments,
  }
  const board = parsed.kind === 'board' ? createEmptyBoard(title) : undefined
  const boardPath = board && workspacePath ? resolveBoardFilePath(workspacePath, memId, title) : ''
  const reviewStatus = parsed.reviewStatus ?? (hasDecisionContent(revision) ? 'needs-decision' : 'unread')
  return normalizeState({
    version: 1,
    rev: 1,
    settings: {},
    memorials: [{
      id: memId,
      rev: 1,
      kind: parsed.kind,
      sessionId,
      sessionTitle,
      workspacePath,
      title,
      reviewStatus,
      pinned: false,
      sortOrder: null,
      currentVersion: 1,
      revisions: [revision],
      pickedOptions: {},
      annotations: [],
      ...(board ? { board } : {}),
      ...(boardPath ? { boardPath } : {}),
      lastDispatch: parsed.lastDispatch ?? null,
      createdAt: parsed.createdAt ?? now,
      updatedAt: now,
    }],
  }).memorials[0]
}

function buildUpdatedMemorial(existing, parsed, metaCtx = {}) {
  const now = Date.now()
  const nextVersion = existing.currentVersion + 1
  const currentRev = Number.isInteger(existing.rev) && existing.rev > 0 ? existing.rev : existing.currentVersion
  const nextRev = currentRev + 1
  const title = parsed.title || existing.title
  const cleanBody = parsed.kind === 'board' ? parsed.body : (parsed.body ? stripLeadingH1(parsed.body, title) : '')
  const addressedSet = new Set(parsed.addressedIds)
  const addressedAnnotations = existing.annotations
    .filter(a => addressedSet.has(a.id))
    .map(a => ({ id: a.id, shortId: a.shortId }))
  const nextAnnotations = addressedSet.size > 0
    ? existing.annotations.map(a => (addressedSet.has(a.id) && a.state !== 'resolved' ? { ...a, state: 'resolved', updatedAt: now } : a))
    : existing.annotations
  const latestPrev = latestRevisionOf(existing)
  const revisionInput = {
    version: nextVersion,
    ...(parsed.author === 'user'
      ? { baseVersion: parsed.baseVersion && parsed.baseVersion > 0 && parsed.baseVersion < nextVersion ? parsed.baseVersion : (latestPrev?.baseVersion ?? existing.currentVersion) }
      : {}),
    capturedAt: now,
    author: parsed.author,
    body: cleanBody,
    summary: parsed.summary,
    addressedAnnotations,
    sections: parsed.sections,
    evidence: parsed.evidence,
    attachments: parsed.attachments,
  }
  const reviewStatus = parsed.reviewStatus ?? existing.reviewStatus
  const workspacePath = parsed.workspacePath !== undefined ? parsed.workspacePath : existing.workspacePath
  const board = parsed.kind === 'board' ? (existing.board ?? createEmptyBoard(title)) : existing.board
  const boardPath = existing.boardPath || (board && workspacePath ? resolveBoardFilePath(workspacePath, existing.id, title) : '')
  const lastDispatch = parsed.lastDispatch !== undefined ? parsed.lastDispatch : existing.lastDispatch
  return normalizeState({
    version: 1,
    rev: 1,
    settings: {},
    memorials: [{
      ...existing,
      rev: nextRev,
      kind: parsed.kind,
      sessionId: parsed.sessionId !== undefined ? parsed.sessionId : (existing.sessionId || metaCtx.sessionId || ''),
      sessionTitle: parsed.sessionTitle !== undefined ? parsed.sessionTitle : existing.sessionTitle,
      workspacePath,
      title,
      reviewStatus,
      currentVersion: nextVersion,
      pickedOptions: {},
      revisions: [...existing.revisions, revisionInput].slice(-MAX_REVISIONS),
      annotations: nextAnnotations,
      ...(board ? { board } : {}),
      ...(boardPath ? { boardPath } : {}),
      lastDispatch,
      updatedAt: now,
    }],
  }).memorials[0]
}

export function getMemorialsRoot(dshHome = getDshHomeDir()) {
  return join(dshHome, 'fs', 'memorials')
}

export function getSettingsMirrorPath(dshHome = getDshHomeDir()) {
  return join(dshHome, 'ro', 'config', 'memorial.yaml')
}

export function getMemorialDirPath(memorialId, dshHome = getDshHomeDir()) {
  return join(getMemorialsRoot(dshHome), memorialId)
}

function memorialReceipt(memorial, previous) {
  const { id, title, reviewStatus, rev, currentVersion } = memorial
  const renamed = previous && previous.title !== title
  const completed = previous && previous.reviewStatus !== 'done' && reviewStatus === 'done'
  return {
    id, rev, version: currentVersion,
    kind: 'memorial',
    identifier: id,
    title,
    reviewStatus,
    stageName: { 'needs-decision': '待拍板', unread: '未读', done: '已完成' }[reviewStatus],
    change: !previous ? 'created' : completed ? 'completed' : renamed ? 'renamed' : 'updated',
    ...(renamed ? { renamedFrom: previous.title } : {}),
  }
}

export function createMemorialFsStore({ readState, mutate, logger, dshHome = getDshHomeDir() }) {
  const root = getMemorialsRoot(dshHome)
  const schemaFile = join(root, '_SCHEMA.md')
  const indexFile = join(root, '_index.yaml')
  const migratedFile = join(root, '.migrated.json')
  const createdLogFile = join(root, '_created.jsonl')
  const settingsMirrorFile = getSettingsMirrorPath(dshHome)
  const echoSuppressor = createEchoSuppressor(5000)

  let canonicalRoot = resolve(root)
  let rootWatcher = null
  const dirWatchers = new Map()
  const pendingTimers = new Map()
  let watchChain = Promise.resolve()
  let disposed = false

  const writeErrorSidecar = async (targetPath, error) => {
    const dir = dirname(targetPath)
    const ext = targetPath.endsWith('.yaml') ? '.yaml' : (targetPath.endsWith('.json') ? '.json' : '.md')
    const stem = basename(targetPath, ext)
    const errPath = join(dir, `${stem}.error.json`)
    const payload = `${JSON.stringify({ ok: false, ...error }, null, 2)}\n`
    await writeFileAtomic(errPath, payload, { readOnly: true, echoSuppressor }).catch(() => {})
  }

  const clearErrorSidecar = async targetPath => {
    const dir = dirname(targetPath)
    const ext = targetPath.endsWith('.yaml') ? '.yaml' : (targetPath.endsWith('.json') ? '.json' : '.md')
    const stem = basename(targetPath, ext)
    const errPath = join(dir, `${stem}.error.json`)
    await unlink(errPath).catch(() => {})
  }

  const writeConflictSidecar = async (targetPath, rawContent) => {
    const dir = dirname(targetPath)
    const ext = targetPath.endsWith('.yaml') ? '.yaml' : (targetPath.endsWith('.json') ? '.json' : '.md')
    const stem = basename(targetPath, ext)
    const conflictPath = join(dir, `${stem}.conflict.md`)
    await writeFileAtomic(conflictPath, rawContent, { readOnly: false, echoSuppressor }).catch(() => {})
  }

  const appendCreatedLog = async entry => {
    let lines = []
    try {
      const existing = await readFile(createdLogFile, 'utf8')
      lines = existing.split('\n').filter(Boolean)
    } catch {}
    lines.push(JSON.stringify(entry))
    if (lines.length > MAX_CREATED_LOG) lines = lines.slice(-MAX_CREATED_LOG)
    await writeFileAtomic(createdLogFile, `${lines.join('\n')}\n`, { readOnly: true, echoSuppressor }).catch(() => {})
  }

  const writeMemorialToDisk = async (memorial, prev = null) => {
    if (!memorial || !VALID_ID_RE.test(memorial.id)) return
    const memDir = await assertRealpathWithin(root, join(root, memorial.id))
    await mkdir(memDir, { recursive: true })
    await writeFileAtomic(join(memDir, 'brief.md'), serializeBriefMd(memorial), {
      readOnly: false,
      skipIfUnchanged: true,
      echoSuppressor,
    })
    if (memorial.board) {
      await writeFileAtomic(join(memDir, 'board.json'), serializeBoardJson(memorial.board), {
        readOnly: false,
        skipIfUnchanged: true,
        echoSuppressor,
      })
      const boardChanged = !prev || prev.board?.updatedAt !== memorial.board.updatedAt
      if (boardChanged && memorial.workspacePath && isAbsolute(memorial.workspacePath)) {
        const relBoard = memorial.boardPath || resolveBoardFilePath(memorial.workspacePath, memorial.id, memorial.title)
        if (relBoard) {
          await syncBoardToDisk(memorial.workspacePath, relBoard, memorial.board).catch(() => {})
        }
      }
    }
    await writeFileAtomic(join(memDir, 'annotations.jsonl'), serializeAnnotationsJsonl(memorial.annotations), {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })
    await writeFileAtomic(join(memDir, 'decision.json'), serializeDecisionJson(memorial), {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })
    const revDir = join(memDir, 'revisions')
    await mkdir(revDir, { recursive: true })
    const keepFiles = new Set()
    for (const rev of (memorial.revisions ?? []).slice(-MAX_REVISIONS)) {
      const name = `v${rev.version}.md`
      keepFiles.add(name)
      await writeFileAtomic(join(revDir, name), serializeRevisionMd(rev), {
        readOnly: true,
        skipIfUnchanged: true,
        echoSuppressor,
      })
    }
    try {
      const existingFiles = await readdir(revDir)
      for (const fileName of existingFiles) {
        if (/^v\d+\.md$/.test(fileName) && !keepFiles.has(fileName)) {
          await unlink(join(revDir, fileName)).catch(() => {})
        }
      }
    } catch {}
  }

  const exportSettingsMirror = async settings => {
    await writeFileAtomic(settingsMirrorFile, serializeSettingsYaml(settings), {
      readOnly: true,
      skipIfUnchanged: true,
    }).catch(error => {
      logger?.warn?.(`memorial: failed to write settings mirror: ${error?.message ?? error}`)
    })
  }

  const syncStateToDisk = async (prevState, nextState) => {
    if (!nextState) return
    await mkdir(root, { recursive: true })
    if (!prevState || JSON.stringify(prevState.settings) !== JSON.stringify(nextState.settings)) {
      await exportSettingsMirror(nextState.settings)
    }
    const prevById = new Map((prevState?.memorials ?? []).map(m => [m.id, m]))
    const nextIds = new Set(nextState.memorials.map(m => m.id))
    for (const prev of prevById.values()) {
      if (!nextIds.has(prev.id) && VALID_ID_RE.test(prev.id)) {
        try {
          const delDir = await assertRealpathWithin(root, join(root, prev.id))
          if (delDir !== canonicalRoot) {
            await rm(delDir, { recursive: true, force: true })
          }
        } catch {}
      }
    }
    for (const memorial of nextState.memorials) {
      const prev = prevById.get(memorial.id)
      if (!prev || prev !== memorial) {
        await writeMemorialToDisk(memorial, prev ?? null)
      }
    }
    await writeFileAtomic(indexFile, serializeIndexYaml(nextState.memorials), {
      readOnly: false,
      skipIfUnchanged: true,
      echoSuppressor,
    })
  }

  const readRevisionSnapshotsFromDisk = async memDir => {
    const revDir = join(memDir, 'revisions')
    const out = []
    let entries
    try {
      entries = await readdir(revDir, { withFileTypes: true })
    } catch {
      return out
    }
    for (const entry of entries) {
      if (!entry.isFile()) continue
      const match = /^v(\d+)\.md$/.exec(entry.name)
      if (!match) continue
      try {
        const raw = await readFile(join(revDir, entry.name), 'utf8')
        const parsed = parseFrontmatterDoc(raw)
        if (!parsed.ok) continue
        const d = parsed.data
        const sections = Array.isArray(d.sections) ? d.sections.slice() : []
        if (Array.isArray(d.decisions)) {
          for (const dec of d.decisions) {
            if (isRecord(dec)) sections.push({ ...dec, type: 'decision' })
          }
        }
        out.push({
          version: Number.isInteger(d.version) && d.version > 0 ? d.version : Number.parseInt(match[1], 10),
          ...(Number.isInteger(d.baseVersion) && d.baseVersion > 0 ? { baseVersion: d.baseVersion } : {}),
          capturedAt: typeof d.capturedAt === 'number' ? d.capturedAt : Date.now(),
          author: AUTHORS.includes(d.author) ? d.author : 'agent',
          body: parsed.body,
          summary: {
            conclusion: typeof d.conclusion === 'string' ? d.conclusion : '',
            impact: typeof d.summary?.impact === 'string' ? d.summary.impact : '',
            unverified: typeof d.summary?.unverified === 'string' ? d.summary.unverified : '',
            decisionPrompt: typeof d.summary?.decisionPrompt === 'string' ? d.summary.decisionPrompt : '',
          },
          addressedAnnotations: Array.isArray(d.addressedAnnotations) ? d.addressedAnnotations : [],
          sections,
          evidence: Array.isArray(d.evidence) ? d.evidence : [],
          attachments: Array.isArray(d.attachments) ? d.attachments : [],
        })
      } catch {}
    }
    return out.toSorted((a, b) => a.version - b.version).slice(-MAX_REVISIONS)
  }

  const hydrateMemorialFromDisk = async (memId, fallback = null) => {
    if (!VALID_ID_RE.test(memId)) return null
    const memDir = join(root, memId)
    let briefRaw
    try {
      briefRaw = await readFile(join(memDir, 'brief.md'), 'utf8')
    } catch {
      return null
    }
    const fm = parseFrontmatterDoc(briefRaw)
    if (!fm.ok) return null
    const check = validateBriefFrontmatter(fm.data, fm.body, join(memDir, 'brief.md'), fallback, 'hydrate')
    if (!check.ok) return null
    const p = check.parsed
    const version = Number.isInteger(fm.data.version) && fm.data.version > 0 ? fm.data.version : (fallback?.currentVersion ?? 1)
    const docRev = Number.isInteger(fm.data.rev) && fm.data.rev > 0 ? fm.data.rev : Math.max(1, version)
    let annotations = fallback?.annotations ?? []
    try {
      const annRaw = await readFile(join(memDir, 'annotations.jsonl'), 'utf8')
      const parsedAnns = []
      for (const line of annRaw.split('\n')) {
        if (!line.trim()) continue
        try { parsedAnns.push(JSON.parse(line)) } catch {}
      }
      if (parsedAnns.length > 0 || !fallback) annotations = parsedAnns
    } catch {}
    let pickedOptions = fallback?.pickedOptions ?? {}
    let frozen = Boolean(fallback?.frozen)
    let frozenAt = frozen && typeof fallback?.frozenAt === 'number' && Number.isFinite(fallback.frozenAt) ? fallback.frozenAt : null
    let frozenVersion = frozen && Number.isInteger(fallback?.frozenVersion) && fallback.frozenVersion > 0 ? fallback.frozenVersion : null
    try {
      const decRaw = await readFile(join(memDir, 'decision.json'), 'utf8')
      const dec = JSON.parse(decRaw)
      if (isRecord(dec?.pickedOptions)) pickedOptions = dec.pickedOptions
      if (typeof dec?.frozen === 'boolean') {
        frozen = dec.frozen
        frozenAt = frozen && typeof dec.frozenAt === 'number' && Number.isFinite(dec.frozenAt) ? dec.frozenAt : null
        frozenVersion = frozen && Number.isInteger(dec.frozenVersion) && dec.frozenVersion > 0
          ? dec.frozenVersion
          : (frozen ? version : null)
      }
    } catch {}
    let board = fallback?.board
    try {
      const boardRaw = await readFile(join(memDir, 'board.json'), 'utf8')
      const parsedBoard = normalizeBoard(JSON.parse(boardRaw), p.title || fallback?.title || 'Board')
      if (parsedBoard) board = parsedBoard
    } catch {}
    const diskRevs = await readRevisionSnapshotsFromDisk(memDir)
    const addressedSet = new Set(p.addressedIds)
    const latestRev = {
      version,
      ...(p.author === 'user' && p.baseVersion && p.baseVersion > 0 && p.baseVersion < version ? { baseVersion: p.baseVersion } : {}),
      capturedAt: typeof fm.data.updatedAt === 'number' ? fm.data.updatedAt : Date.now(),
      author: p.author,
      body: p.body,
      summary: p.summary,
      addressedAnnotations: annotations.filter(a => addressedSet.has(a.id)).map(a => ({ id: a.id, shortId: a.shortId })),
      sections: p.sections,
      evidence: p.evidence,
      attachments: p.attachments,
    }
    const revMap = new Map()
    for (const r of fallback?.revisions ?? []) revMap.set(r.version, r)
    for (const r of diskRevs) revMap.set(r.version, r)
    revMap.set(latestRev.version, latestRev)
    const revisions = [...revMap.values()].toSorted((a, b) => a.version - b.version).slice(-MAX_REVISIONS)
    const workspacePath = p.workspacePath !== undefined ? p.workspacePath : (fallback?.workspacePath ?? null)
    const title = p.title || fallback?.title || 'Memorial'
    const boardPath = fallback?.boardPath || (board && workspacePath ? resolveBoardFilePath(workspacePath, memId, title) : '')
    return {
      id: memId,
      rev: docRev,
      kind: p.kind,
      sessionId: p.sessionId ?? fallback?.sessionId ?? '',
      sessionTitle: p.sessionTitle ?? fallback?.sessionTitle ?? '',
      workspacePath,
      title,
      reviewStatus: p.reviewStatus ?? fallback?.reviewStatus ?? 'unread',
      frozen,
      frozenAt,
      frozenVersion,
      pinned: fallback?.pinned ?? false,
      sortOrder: fallback?.sortOrder ?? null,
      currentVersion: version,
      revisions,
      pickedOptions,
      annotations,
      ...(board ? { board } : {}),
      ...(boardPath ? { boardPath } : {}),
      lastDispatch: p.lastDispatch !== undefined ? p.lastDispatch : (fallback?.lastDispatch ?? null),
      createdAt: p.createdAt ?? fallback?.createdAt ?? Date.now(),
      updatedAt: typeof fm.data.updatedAt === 'number' ? fm.data.updatedAt : (fallback?.updatedAt ?? Date.now()),
    }
  }

  const verifyExportedReadable = async memorials => {
    const idxRaw = await readFile(indexFile, 'utf8')
    const idxParsed = parseYaml(idxRaw)
    if (!isRecord(idxParsed) || !Array.isArray(idxParsed.items)) {
      throw new Error('Exported _index.yaml failed verification')
    }
    for (const memorial of memorials) {
      const briefRaw = await readFile(join(root, memorial.id, 'brief.md'), 'utf8')
      const fm = parseFrontmatterDoc(briefRaw)
      if (!fm.ok || fm.data.id !== memorial.id) {
        throw new Error(`Exported ${memorial.id}/brief.md failed verification`)
      }
      if (memorial.board) {
        const boardRaw = await readFile(join(root, memorial.id, 'board.json'), 'utf8')
        const parsedBoard = JSON.parse(boardRaw)
        if (parsedBoard?.schema !== BOARD_SCHEMA) {
          throw new Error(`Exported ${memorial.id}/board.json failed verification`)
        }
      }
    }
  }

  const classifyPath = async rawTarget => {
    let canonicalTarget
    try {
      canonicalTarget = await assertRealpathWithin(root, rawTarget)
    } catch {
      return { kind: 'outside', canonicalTarget: resolve(rawTarget) }
    }
    if (isProtectedReadOnlyPath(canonicalTarget, dshHome) || isProtectedReadOnlyPath(canonicalTarget, dirname(dirname(canonicalRoot)))) {
      return { kind: 'read_only', canonicalTarget }
    }
    const rel = relative(canonicalRoot, canonicalTarget)
    const parts = rel.split(sep).filter(Boolean)
    if (parts.length === 1 && parts[0] === '_index.yaml') {
      return { kind: 'index', canonicalTarget }
    }
    if (parts.length === 2 && parts[1] === 'brief.md') {
      if (parts[0].startsWith('new-')) {
        return { kind: 'create_brief', slugDir: parts[0], canonicalTarget }
      }
      return { kind: 'update_brief', memId: parts[0], canonicalTarget }
    }
    if (parts.length === 2 && parts[1] === 'board.json' && !parts[0].startsWith('new-')) {
      return { kind: 'update_board', memId: parts[0], canonicalTarget }
    }
    return { kind: 'unsupported', canonicalTarget }
  }

  const serializeHostText = (state, info) => {
    if (!state || !info) return null
    if (info.kind === 'index') return serializeIndexYaml(state.memorials)
    if (info.kind === 'update_brief') {
      const existing = findMemorial(state, info.memId)
      return existing ? serializeBriefMd(existing) : null
    }
    if (info.kind === 'update_board') {
      const existing = findMemorial(state, info.memId)
      return existing?.board ? serializeBoardJson(existing.board) : null
    }
    return null
  }

  const validateClassifiedWithState = async (info, currentState, input) => {
    const afterText = typeof input?.afterText === 'string' ? input.afterText : ''
    const beforeText = typeof input?.beforeText === 'string' ? input.beforeText : null

    if (info.kind === 'index') {
      const check = validateIndexYamlText(afterText, info.canonicalTarget, currentState)
      if (!check.ok) return check
      const orderMap = new Map(check.items.map(item => [item.id, item]))
      const updatedMemorials = currentState.memorials.map(m => {
        const entry = orderMap.get(m.id)
        return entry ? { ...m, pinned: entry.pinned, sortOrder: entry.sortOrder } : m
      })
      const preview = pruneState({ ...currentState, memorials: updatedMemorials })
      const normalizedText = serializeIndexYaml(preview.memorials)
      echoSuppressor.record(info.canonicalTarget, normalizedText)
      return {
        ok: true,
        canonicalPath: info.canonicalTarget,
        normalizedText,
        receipt: { count: check.items.length },
        staged: { kind: 'index', items: check.items },
      }
    }

    if (info.kind === 'create_brief') {
      if (!DRAFT_DIR_RE.test(info.slugDir)) {
        return {
          ok: false,
          error: {
            code: 'invalid_id',
            path: info.canonicalTarget,
            field: 'slug',
            got: info.slugDir,
            hint: 'New memorial draft directory must match new-<slug>/brief.md using alphanumeric, dot, underscore, or hyphen characters.',
          },
        }
      }
      const fm = parseFrontmatterDoc(afterText)
      if (!fm.ok) return { ok: false, error: { ...fm.error, path: info.canonicalTarget } }
      const check = validateBriefFrontmatter(fm.data, fm.body, info.canonicalTarget, null, 'create')
      if (!check.ok) return check
      const existingIds = new Set(currentState.memorials.map(m => m.id))
      const memId = makeMemorialId(existingIds)
      const memorial = buildCreatedMemorial(memId, check.parsed, {
        sessionId: input?.sessionId,
        cwd: input?.cwd,
      })
      const targetCanonical = join(canonicalRoot, memId, 'brief.md')
      const normalizedText = serializeBriefMd(memorial)
      await mkdir(dirname(targetCanonical), { recursive: true })
      echoSuppressor.record(targetCanonical, normalizedText)
      return {
        ok: true,
        canonicalPath: targetCanonical,
        normalizedText,
        receipt: memorialReceipt(memorial),
        staged: { kind: 'create_brief', memorial },
      }
    }

    if (info.kind === 'update_brief') {
      if (!VALID_ID_RE.test(info.memId)) {
        return {
          ok: false,
          error: {
            code: 'invalid_id',
            path: info.canonicalTarget,
            field: 'id',
            got: info.memId,
            hint: 'Invalid memorial ID format.',
          },
        }
      }
      const existing = findMemorial(currentState, info.memId)
      if (!existing) {
        return {
          ok: false,
          error: {
            code: 'invalid_id',
            path: info.canonicalTarget,
            field: 'id',
            got: info.memId,
            hint: 'Unknown memorial ID. To create a new memorial, write to new-<slug>/brief.md so the host assigns a canonical ID.',
          },
        }
      }
      if (existing.frozen) {
        return {
          ok: false,
          error: {
            code: 'memorial_frozen',
            path: info.canonicalTarget,
            frozenVersion: existing.frozenVersion,
            frozenAt: existing.frozenAt,
            hint: 'This memorial is approved and frozen. Do not modify it; create a new derived memorial under new-<slug>/brief.md or ask the human to unfreeze it in Web UI.',
          },
        }
      }
      const fm = parseFrontmatterDoc(afterText)
      if (!fm.ok) return { ok: false, error: { ...fm.error, path: info.canonicalTarget } }
      const currentRev = Number.isInteger(existing.rev) && existing.rev > 0 ? existing.rev : existing.currentVersion
      if (beforeText !== null && beforeText.trim()) {
        const beforeFm = parseFrontmatterDoc(beforeText)
        if (beforeFm.ok && beforeFm.data.rev !== currentRev) {
          return {
            ok: false,
            error: {
              code: 'rev_conflict',
              path: info.canonicalTarget,
              field: 'rev',
              got: beforeFm.data.rev ?? null,
              currentRev,
              hint: `File changed concurrently (current rev: ${currentRev}); re-read brief.md before editing.`,
            },
          }
        }
      }
      if (fm.data.rev !== currentRev) {
        return {
          ok: false,
          error: {
            code: 'rev_conflict',
            path: info.canonicalTarget,
            field: 'rev',
            got: fm.data.rev ?? null,
            currentRev,
            hint: `Keep rev: ${currentRev} unchanged when editing brief.md; host increments it on accept.`,
          },
        }
      }
      const check = validateBriefFrontmatter(fm.data, fm.body, info.canonicalTarget, existing, 'update')
      if (!check.ok) return check
      const updated = buildUpdatedMemorial(existing, check.parsed, {
        sessionId: input?.sessionId,
        cwd: input?.cwd,
      })
      const normalizedText = serializeBriefMd(updated)
      echoSuppressor.record(info.canonicalTarget, normalizedText)
      return {
        ok: true,
        canonicalPath: info.canonicalTarget,
        normalizedText,
        receipt: memorialReceipt(updated, existing),
        staged: {
          kind: 'update_brief',
          memorial: updated,
          baseRev: currentRev,
          addressedIds: check.parsed.addressedIds,
          hasExplicitLastDispatch: check.parsed.lastDispatch !== undefined,
        },
      }
    }

    if (info.kind === 'update_board') {
      if (!VALID_ID_RE.test(info.memId)) {
        return {
          ok: false,
          error: {
            code: 'invalid_id',
            path: info.canonicalTarget,
            field: 'id',
            got: info.memId,
            hint: 'Invalid memorial ID format.',
          },
        }
      }
      const existing = findMemorial(currentState, info.memId)
      if (!existing) {
        return {
          ok: false,
          error: {
            code: 'invalid_id',
            path: info.canonicalTarget,
            field: 'id',
            got: info.memId,
            hint: 'Unknown memorial ID for board.json.',
          },
        }
      }
      if (existing.frozen) {
        return {
          ok: false,
          error: {
            code: 'memorial_frozen',
            path: info.canonicalTarget,
            frozenVersion: existing.frozenVersion,
            frozenAt: existing.frozenAt,
            hint: 'This memorial is approved and frozen. Do not modify it; create a new derived memorial under new-<slug>/brief.md or ask the human to unfreeze it in Web UI.',
          },
        }
      }
      const check = validateBoardText(afterText, beforeText, info.canonicalTarget, existing)
      if (!check.ok) return check
      const normalizedText = serializeBoardJson(check.board)
      echoSuppressor.record(info.canonicalTarget, normalizedText)
      return {
        ok: true,
        canonicalPath: info.canonicalTarget,
        normalizedText,
        receipt: {
          ...memorialReceipt(existing, existing),
          boardUpdatedAt: check.board.updatedAt,
          nodeCount: check.board.nodes.length,
        },
        staged: {
          kind: 'update_board',
          memorialId: existing.id,
          baseBoardUpdatedAt: existing.board?.updatedAt ?? 0,
          board: check.board,
        },
      }
    }

    return { ok: true }
  }

  const validateWrite = async input => {
    const rawTarget = input?.canonicalPath || input?.path
    const info = await classifyPath(rawTarget)
    if (info.kind === 'outside') {
      return {
        ok: false,
        error: {
          code: 'invalid_path',
          path: info.canonicalTarget,
          hint: 'Target path escapes ~/.dsh/fs/memorials/.',
        },
      }
    }
    if (info.kind === 'read_only') {
      return {
        ok: false,
        error: {
          code: 'read_only_path',
          path: info.canonicalTarget,
          hint: 'This path is host-managed read-only and cannot be modified directly.',
        },
      }
    }
    if (info.kind === 'unsupported') {
      return {
        ok: false,
        error: {
          code: 'invalid_path',
          path: info.canonicalTarget,
          hint: 'Writable paths under memorials/ are _index.yaml, <memId>/brief.md, <memId>/board.json, and new-<slug>/brief.md.',
        },
      }
    }

    const currentState = await readState()
    return validateClassifiedWithState(info, currentState, input)
  }

  const commitWrite = async input => {
    const staged = input?.validation?.staged
    const targetPath = input?.canonicalPath || input?.path
    if (!staged) return undefined

    if (staged.kind === 'index') {
      const orderMap = new Map(staged.items.map(item => [item.id, item]))
      const { state } = await mutate(current => {
        const nextMemorials = current.memorials.map(m => {
          const entry = orderMap.get(m.id)
          return entry ? { ...m, pinned: entry.pinned, sortOrder: entry.sortOrder } : m
        })
        return {
          state: pruneState({ ...current, rev: current.rev + 1, memorials: nextMemorials }),
          result: { reordered: true },
        }
      }, { changePath: targetPath })
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt: { count: staged.items.length, rev: state.rev } }
    }

    if (staged.kind === 'create_brief') {
      let created = staged.memorial
      await mutate(current => {
        const rest = current.memorials.filter(m => m.id !== staged.memorial.id)
        created = {
          ...staged.memorial,
          pinned: false,
          sortOrder: topSortOrderFor(rest, false),
        }
        return {
          state: pruneState({ ...current, rev: current.rev + 1, memorials: [created, ...rest] }),
          result: { memorial: created, created: true },
        }
      }, { changePath: targetPath })
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt: memorialReceipt(created) }
    }

    if (staged.kind === 'update_brief') {
      let receipt
      let conflictErr = null
      await mutate(async current => {
        const live = findMemorial(current, staged.memorial.id)
        if (!live) {
          conflictErr = {
            ok: false,
            error: {
              code: 'invalid_id',
              path: targetPath,
              field: 'id',
              got: staged.memorial.id,
              hint: 'Memorial was deleted concurrently.',
            },
          }
          return { state: current, result: null }
        }
        const livePath = join(canonicalRoot, live.id, 'brief.md')
        if (live.frozen) {
          conflictErr = {
            ok: false,
            error: {
              code: 'memorial_frozen',
              path: targetPath,
              frozenVersion: live.frozenVersion,
              frozenAt: live.frozenAt,
              hint: 'This memorial is approved and frozen. Do not modify it; create a new derived memorial under new-<slug>/brief.md or ask the human to unfreeze it in Web UI.',
            },
          }
          const liveText = serializeBriefMd(live)
          echoSuppressor.record(livePath, liveText)
          await writeFileAtomic(livePath, liveText, { readOnly: false, skipIfUnchanged: true, echoSuppressor }).catch(() => {})
          return { state: current, result: null }
        }
        const liveRev = Number.isInteger(live.rev) && live.rev > 0 ? live.rev : live.currentVersion
        if (Number.isInteger(staged.baseRev) && liveRev !== staged.baseRev) {
          conflictErr = {
            ok: false,
            error: {
              code: 'rev_conflict',
              path: targetPath,
              field: 'rev',
              got: staged.baseRev,
              currentRev: liveRev,
              allowed: [liveRev],
              hint: `Memorial changed concurrently (rev ${staged.baseRev} vs current ${liveRev}); re-read brief.md before editing.`,
            },
          }
          const liveText = serializeBriefMd(live)
          echoSuppressor.record(livePath, liveText)
          await writeFileAtomic(livePath, liveText, { readOnly: false, skipIfUnchanged: true, echoSuppressor }).catch(() => {})
          return { state: current, result: null }
        }
        const now = Date.now()
        receipt = memorialReceipt(staged.memorial, live)
        const addressedSet = new Set(staged.addressedIds ?? [])
        const isAgentRevision = staged.memorial.revisions.at(-1)?.author === 'agent'
        const others = current.memorials.filter(m => m.id !== staged.memorial.id)
        const nextMemorials = current.memorials.map(m => {
          if (m.id !== staged.memorial.id) return m
          const annotations = addressedSet.size > 0
            ? m.annotations.map(a => (addressedSet.has(a.id) && a.state !== 'resolved' ? { ...a, state: 'resolved', updatedAt: now } : a))
            : m.annotations
          const nextSortOrder = !m.pinned && isAgentRevision
            ? topSortOrderFor(others, false)
            : m.sortOrder
          return {
            ...staged.memorial,
            pinned: m.pinned,
            sortOrder: nextSortOrder,
            frozen: Boolean(m.frozen),
            frozenAt: m.frozenAt ?? null,
            frozenVersion: m.frozenVersion ?? null,
            annotations,
            ...(m.board && !staged.memorial.board ? { board: m.board } : {}),
            ...(m.boardPath && !staged.memorial.boardPath ? { boardPath: m.boardPath } : {}),
            lastDispatch: staged.hasExplicitLastDispatch ? staged.memorial.lastDispatch : m.lastDispatch,
          }
        })
        return {
          state: pruneState({ ...current, rev: current.rev + 1, memorials: nextMemorials }),
          result: { memorial: staged.memorial },
        }
      }, { changePath: targetPath })
      if (conflictErr) return conflictErr
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt }
    }

    if (staged.kind === 'update_board') {
      let receipt
      let conflictErr = null
      await mutate(async current => {
        const target = findMemorial(current, staged.memorialId)
        if (!target) {
          conflictErr = {
            ok: false,
            error: {
              code: 'invalid_id',
              path: targetPath,
              field: 'id',
              got: staged.memorialId,
              hint: 'Memorial was deleted concurrently.',
            },
          }
          return { state: current, result: null }
        }
        const livePath = join(canonicalRoot, target.id, 'board.json')
        if (target.frozen) {
          conflictErr = {
            ok: false,
            error: {
              code: 'memorial_frozen',
              path: targetPath,
              frozenVersion: target.frozenVersion,
              frozenAt: target.frozenAt,
              hint: 'This memorial is approved and frozen. Do not modify it; create a new derived memorial under new-<slug>/brief.md or ask the human to unfreeze it in Web UI.',
            },
          }
          if (target.board) {
            const liveText = serializeBoardJson(target.board)
            echoSuppressor.record(livePath, liveText)
            await writeFileAtomic(livePath, liveText, { readOnly: false, skipIfUnchanged: true, echoSuppressor }).catch(() => {})
          }
          return { state: current, result: null }
        }
        const liveUpdatedAt = target.board?.updatedAt ?? 0
        if (typeof staged.baseBoardUpdatedAt === 'number' && liveUpdatedAt !== staged.baseBoardUpdatedAt) {
          conflictErr = {
            ok: false,
            error: {
              code: 'rev_conflict',
              path: targetPath,
              field: 'updatedAt',
              got: staged.baseBoardUpdatedAt,
              currentUpdatedAt: liveUpdatedAt,
              hint: `Board changed concurrently (current updatedAt: ${liveUpdatedAt}); re-read board.json before editing.`,
            },
          }
          if (target.board) {
            const liveText = serializeBoardJson(target.board)
            echoSuppressor.record(livePath, liveText)
            await writeFileAtomic(livePath, liveText, { readOnly: false, skipIfUnchanged: true, echoSuppressor }).catch(() => {})
          }
          return { state: current, result: null }
        }
        const boardPath = target.boardPath || (target.workspacePath ? resolveBoardFilePath(target.workspacePath, target.id, target.title) : '')
        const updated = {
          ...target,
          frozen: Boolean(target.frozen),
          frozenAt: target.frozenAt ?? null,
          frozenVersion: target.frozenVersion ?? null,
          board: staged.board,
          ...(boardPath ? { boardPath } : {}),
          updatedAt: Date.now(),
        }
        receipt = memorialReceipt(updated, target)
        return {
          state: pruneState({
            ...current,
            rev: current.rev + 1,
            memorials: current.memorials.map(m => (m.id === updated.id ? updated : m)),
          }),
          result: { memorial: updated },
        }
      }, { changePath: targetPath })
      if (conflictErr) return conflictErr
      await clearErrorSidecar(targetPath)
      return {
        ok: true,
        receipt: {
          ...receipt,
          boardUpdatedAt: staged.board.updatedAt,
          nodeCount: staged.board.nodes.length,
        },
      }
    }

    return undefined
  }

  const processExternalChange = async absPath => {
    if (disposed) return
    const info = await classifyPath(absPath)
    if (info.kind !== 'index' && info.kind !== 'create_brief' && info.kind !== 'update_brief' && info.kind !== 'update_board') {
      return
    }
    let diskText
    try {
      diskText = await readFile(info.canonicalTarget, 'utf8')
    } catch {
      return
    }
    if (echoSuppressor.isEcho(absPath, diskText) || echoSuppressor.isEcho(info.canonicalTarget, diskText)) {
      return
    }

    const restoreAuthoritativeOnConflict = async err => {
      if (err.code === 'rev_conflict') {
        await writeConflictSidecar(info.canonicalTarget, diskText)
      }
      await writeErrorSidecar(info.canonicalTarget, err)
      await mutate(async latestState => {
        if (latestState && info.memId) {
          const existing = findMemorial(latestState, info.memId)
          if (existing) {
            if (info.kind === 'update_brief') {
              const text = serializeBriefMd(existing)
              echoSuppressor.record(info.canonicalTarget, text)
              await writeFileAtomic(info.canonicalTarget, text, {
                readOnly: false,
                skipIfUnchanged: true,
                echoSuppressor,
              }).catch(() => {})
            } else if (info.kind === 'update_board' && existing.board) {
              const text = serializeBoardJson(existing.board)
              echoSuppressor.record(info.canonicalTarget, text)
              await writeFileAtomic(info.canonicalTarget, text, {
                readOnly: false,
                skipIfUnchanged: true,
                echoSuppressor,
              }).catch(() => {})
            }
          }
        }
        return { state: latestState, result: null }
      }).catch(() => {})
    }

    const currentState = await readState()
    const hostText = serializeHostText(currentState, info)
    if (hostText !== null && diskText.replaceAll('\r\n', '\n') === hostText) {
      echoSuppressor.record(info.canonicalTarget, diskText)
      await clearErrorSidecar(info.canonicalTarget)
      return
    }

    const validation = await validateClassifiedWithState(info, currentState, {
      path: info.canonicalTarget,
      canonicalPath: info.canonicalTarget,
      beforeText: null,
      afterText: diskText,
    })

    if (!validation || validation.ok === false) {
      const err = validation?.error ?? { code: 'validation_error', path: info.canonicalTarget }
      if (err.code === 'rev_conflict' || err.code === 'memorial_frozen') {
        await restoreAuthoritativeOnConflict(err)
      } else {
        await writeErrorSidecar(info.canonicalTarget, err)
      }
      return
    }

    const finalPath = validation.canonicalPath || info.canonicalTarget
    const finalText = typeof validation.normalizedText === 'string' ? validation.normalizedText : diskText
    const committed = await commitWrite({
      path: info.canonicalTarget,
      canonicalPath: finalPath,
      beforeText: null,
      afterText: finalText,
      validation,
    })
    if (committed && committed.ok === false) {
      const err = committed.error ?? { code: 'validation_error', path: info.canonicalTarget }
      if (err.code === 'rev_conflict' || err.code === 'memorial_frozen') {
        await restoreAuthoritativeOnConflict(err)
      } else {
        await writeErrorSidecar(info.canonicalTarget, err)
      }
      return
    }

    if (info.kind === 'create_brief') {
      const draftDir = dirname(info.canonicalTarget)
      if (draftDir !== canonicalRoot && isWithinDir(canonicalRoot, draftDir)) {
        await rm(draftDir, { recursive: true, force: true }).catch(() => {})
      }
      await appendCreatedLog({
        draftPath: info.canonicalTarget,
        canonicalPath: finalPath,
        id: validation.receipt?.id,
        rev: 1,
        version: 1,
        createdAt: Date.now(),
      })
    }
  }

  const scheduleWatchedPath = rawRel => {
    if (disposed || typeof rawRel !== 'string' || !rawRel) return
    const normalizedRel = rawRel.replaceAll('\\', '/')
    const base = basename(normalizedRel)
    if (!base || base.startsWith('.')) return
    if (base === '_SCHEMA.md' || base === '_created.jsonl' || base === 'annotations.jsonl' || base === 'decision.json') return
    if (base.endsWith('.error.json') || base.endsWith('.conflict.md')) return
    if (normalizedRel.includes('/revisions/')) return
    const absPath = join(canonicalRoot, normalizedRel)
    if (!isWithinDir(canonicalRoot, absPath)) return
    const prev = pendingTimers.get(absPath)
    if (prev) clearTimeout(prev)
    const timer = setTimeout(() => {
      pendingTimers.delete(absPath)
      watchChain = watchChain
        .then(() => processExternalChange(absPath))
        .catch(error => {
          logger?.warn?.(`memorial: watch sync error for ${normalizedRel}: ${error?.message ?? error}`)
        })
    }, WATCH_DEBOUNCE_MS)
    timer.unref?.()
    pendingTimers.set(absPath, timer)
  }

  const attachFallbackDirWatcher = async subdirName => {
    if (disposed || dirWatchers.has(subdirName)) return
    const subPath = join(canonicalRoot, subdirName)
    try {
      const info = await stat(subPath)
      if (disposed || dirWatchers.has(subdirName)) return
      if (!info.isDirectory()) return
      const w = watch(subPath, { persistent: false }, (_eventType, filename) => {
        if (typeof filename === 'string' && filename) {
          scheduleWatchedPath(join(subdirName, filename))
        }
      })
      w.on('error', () => {
        dirWatchers.delete(subdirName)
        try { w.close() } catch {}
      })
      dirWatchers.set(subdirName, w)
    } catch {}
  }

  const startWatching = async () => {
    if (disposed || rootWatcher) return
    await mkdir(root, { recursive: true })
    if (disposed || rootWatcher) return
    canonicalRoot = await canonicalizeNearest(root)
    if (disposed || rootWatcher) return
    try {
      rootWatcher = watch(canonicalRoot, { recursive: true, persistent: false }, (_eventType, filename) => {
        if (typeof filename === 'string' && filename) scheduleWatchedPath(filename)
      })
      rootWatcher.on('error', error => {
        logger?.warn?.(`memorial: fs.watch error: ${error?.message ?? error}`)
      })
    } catch {
      if (disposed || rootWatcher) return
      rootWatcher = watch(canonicalRoot, { persistent: false }, (_eventType, filename) => {
        if (typeof filename !== 'string' || !filename) return
        if (filename === '_index.yaml') {
          scheduleWatchedPath(filename)
        } else if (VALID_ID_RE.test(filename) || DRAFT_DIR_RE.test(filename)) {
          void attachFallbackDirWatcher(filename)
          scheduleWatchedPath(join(filename, 'brief.md'))
          scheduleWatchedPath(join(filename, 'board.json'))
        }
      })
      rootWatcher.on('error', () => {})
      try {
        const entries = await readdir(canonicalRoot, { withFileTypes: true })
        if (disposed) return
        for (const entry of entries) {
          if (disposed) return
          if (entry.isDirectory() && (VALID_ID_RE.test(entry.name) || DRAFT_DIR_RE.test(entry.name))) {
            await attachFallbackDirWatcher(entry.name)
            if (disposed) return
          }
        }
      } catch {}
    }
  }

  const initialize = async domain => {
    await mkdir(root, { recursive: true })
    canonicalRoot = await canonicalizeNearest(root)
    await writeFileAtomic(schemaFile, MEMORIAL_SCHEMA_MD, {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })
    const current = normalizeState(domain.global.get())
    await exportSettingsMirror(current.settings)

    let hasMigrated = false
    try {
      await stat(migratedFile)
      hasMigrated = true
    } catch {}

    if (!hasMigrated) {
      if (current.memorials.length > 0) {
        await syncStateToDisk(null, current)
        await verifyExportedReadable(current.memorials)
        const marker = `${JSON.stringify({
          version: 1,
          migratedAt: Date.now(),
          sourceDomain: 'memorial',
          itemCount: current.memorials.length,
        }, null, 2)}\n`
        await writeFileAtomic(migratedFile, marker, {
          readOnly: true,
          skipIfUnchanged: true,
          echoSuppressor,
        })
      } else {
        const hydrated = []
        try {
          const entries = await readdir(canonicalRoot, { withFileTypes: true })
          for (const entry of entries) {
            if (!entry.isDirectory() || !VALID_ID_RE.test(entry.name) || entry.name.startsWith('new-')) continue
            const item = await hydrateMemorialFromDisk(entry.name, null)
            if (item) hydrated.push(item)
          }
        } catch {}
        if (hydrated.length > 0) {
          const restored = pruneState({ ...current, rev: current.rev + 1, memorials: hydrated })
          await domain.global.set(restored)
          await writeFileAtomic(indexFile, serializeIndexYaml(restored.memorials), {
            readOnly: false,
            skipIfUnchanged: true,
            echoSuppressor,
          })
        } else {
          await writeFileAtomic(indexFile, serializeIndexYaml([]), {
            readOnly: false,
            skipIfUnchanged: true,
            echoSuppressor,
          })
        }
      }
    } else {
      const byId = new Map(current.memorials.map(m => [m.id, m]))
      let mergedChanged = false
      const diskIds = new Set()
      let entries = []
      try {
        entries = await readdir(canonicalRoot, { withFileTypes: true })
      } catch {}
      for (const entry of entries) {
        if (!entry.isDirectory() || !VALID_ID_RE.test(entry.name) || entry.name.startsWith('new-')) continue
        diskIds.add(entry.name)
        const existing = byId.get(entry.name) ?? null
        const hydrated = await hydrateMemorialFromDisk(entry.name, existing)
        if (!hydrated) continue
        if (!existing || hydrated.updatedAt > existing.updatedAt || (hydrated.rev ?? 0) > (existing.rev ?? 0)) {
          byId.set(entry.name, hydrated)
          mergedChanged = true
        }
      }
      try {
        const idxRaw = await readFile(indexFile, 'utf8')
        const idxParsed = parseYaml(idxRaw)
        if (isRecord(idxParsed) && Array.isArray(idxParsed.items)) {
          for (const row of idxParsed.items) {
            if (!isRecord(row) || typeof row.id !== 'string') continue
            const target = byId.get(row.id)
            if (!target) continue
            const nextPinned = row.pinned === true
            const nextSort = Number.isInteger(row.sortOrder) ? row.sortOrder : null
            if (target.pinned !== nextPinned || target.sortOrder !== nextSort) {
              byId.set(row.id, { ...target, pinned: nextPinned, sortOrder: nextSort })
              mergedChanged = true
            }
          }
        }
      } catch {}
      const finalState = mergedChanged
        ? pruneState({ ...current, rev: current.rev + 1, memorials: [...byId.values()] })
        : current
      if (mergedChanged) {
        await domain.global.set(finalState)
      }
      for (const memorial of finalState.memorials) {
        if (!diskIds.has(memorial.id)) {
          await writeMemorialToDisk(memorial)
        }
      }
      await writeFileAtomic(indexFile, serializeIndexYaml(finalState.memorials), {
        readOnly: false,
        skipIfUnchanged: true,
        echoSuppressor,
      })
    }

    if (!disposed) {
      await startWatching()
    }
  }

  const restoreFromBackup = async files => {
    if (disposed || !Array.isArray(files) || files.length === 0) return
    for (const file of files) {
      if (!file || typeof file.targetPath !== 'string' || typeof file.content !== 'string') continue
      const safePath = await assertRealpathWithin(canonicalRoot, file.targetPath)
      await writeFileAtomic(safePath, file.content, { echoSuppressor })
      await clearErrorSidecar(safePath)
    }
    const current = await readState()
    const byId = new Map(current.memorials.map(m => [m.id, m]))
    let entries = []
    try {
      entries = await readdir(canonicalRoot, { withFileTypes: true })
    } catch {}
    for (const entry of entries) {
      if (!entry.isDirectory() || !VALID_ID_RE.test(entry.name) || entry.name.startsWith('new-')) continue
      const existing = byId.get(entry.name) ?? null
      const hydrated = await hydrateMemorialFromDisk(entry.name, existing)
      if (hydrated) byId.set(entry.name, hydrated)
    }
    try {
      const idxRaw = await readFile(indexFile, 'utf8')
      const idxParsed = parseYaml(idxRaw)
      if (isRecord(idxParsed) && Array.isArray(idxParsed.items)) {
        for (const row of idxParsed.items) {
          if (!isRecord(row) || typeof row.id !== 'string') continue
          const target = byId.get(row.id)
          if (!target) continue
          byId.set(row.id, {
            ...target,
            pinned: row.pinned === true,
            sortOrder: Number.isInteger(row.sortOrder) ? row.sortOrder : null,
          })
        }
      }
    } catch {}
    await mutate(cur => ({
      state: pruneState({ ...cur, rev: cur.rev + 1, memorials: [...byId.values()] }),
      result: { restored: true },
    }), { skipDiskSync: true })
  }

  const dispose = () => {
    disposed = true
    for (const timer of pendingTimers.values()) clearTimeout(timer)
    pendingTimers.clear()
    if (rootWatcher) {
      try { rootWatcher.close() } catch {}
      rootWatcher = null
    }
    for (const w of dirWatchers.values()) {
      try { w.close() } catch {}
    }
    dirWatchers.clear()
    echoSuppressor.clear()
  }

  return {
    root,
    getCanonicalRoot: () => canonicalRoot,
    schemaFile,
    settingsMirrorFile,
    initialize,
    syncStateToDisk,
    exportSettingsMirror,
    validateWrite,
    commitWrite,
    restoreFromBackup,
    dispose,
  }
}
