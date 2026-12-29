import { watch } from 'node:fs'
import { mkdir, readFile, realpath, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  assertRealpathWithin,
  createEchoSuppressor,
  getDshHomeDir,
  hasNulByte,
  writeFileAtomic,
} from './dsh-fs.js'
import { MAX_DESCRIPTION, RULE_MATCH_MODES, normalizeRulesList } from './smart-rules.js'

export const MOUNT_ID = 'prefs-session-groups'
export const PLUGIN_NAME = 'dsh-session-groups'
export const FILE_NAME = 'session-groups.yaml'
export const ERROR_FILE_NAME = 'session-groups.error.json'
export const SCHEMA_FILE_NAME = '_SCHEMA.md'
export const MIGRATED_FILE_NAME = '.migrated-session-groups.json'

const MAX_GROUPS = 200
const MAX_NAME = 80
const MAX_ID = 200
const WATCH_DEBOUNCE_MS = 120
const MAX_FILE_BYTES = 512 * 1024
const TOP_ALLOWED_KEYS = ['groups']
const GROUP_ALLOWED_KEYS = ['id', 'name', 'kind', 'description', 'autoAssign', 'ruleMatch', 'rules', 'sessionIds', 'pinned']
const YAML_SPECIAL_START_RE = /^[-?:,[\]{}#&*!|>'"%@`~]/
const YAML_BOOL_NULL_RE = /^(?:true|false|null|yes|no|on|off|~|\.inf|-\.inf|\.nan)$/i
const YAML_NUM_RE = /^[+-]?(?:0|[1-9]\d*|0x[0-9a-fA-F]+|0o[0-7]+)(?:\.\d+)?(?:[eE][+-]?\d+)?$/

export const PREFS_SCHEMA_MD = [
  '# prefs/_SCHEMA.md (read-only)',
  '',
  'One plugin per file (never shared across plugins):',
  '- `model-favorites.yaml` [rw, owner: dsh-model-favorites] - `{ favorites: [{ provider, model }] }` (max 200)',
  '- `session-groups.yaml` [rw, owner: dsh-session-groups] - `{ groups: [{ id, name (<=80), kind? (manual|smart), description? (<=200), autoAssign?, ruleMatch? (all|any), rules?, sessionIds, pinned }] }` (max 200 groups)',
  '- `cheat-sheet.yaml` [rw, owner: dsh-cheat-sheet] - `{ pinned: ["skill-a", "skill-b"] }`',
  '',
  'Read-only mirrors (managed via Web UI / profile configEditor / dedicated tools, never edit on disk):',
  '- `~/.dsh/ro/prefs/cheat-sheet-usage.json` - `{ counts, manualCounts, manualBackfilled }`',
  '- `~/.dsh/ro/config/{service-tiers,model-efforts,bark-notify}.yaml`, `auto-review/*`, `pi-tools-defaults.json`',
  '',
].join('\n')

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function hasControlChar(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i)
    if (code < 32 || code === 127) return true
  }
  return false
}

function formatYamlString(value) {
  const str = String(value)
  if (!str) return '""'
  if (/^\s|\s$/.test(str)) return JSON.stringify(str)
  if (hasControlChar(str) || /[\\"'`]/.test(str)) return JSON.stringify(str)
  if (YAML_SPECIAL_START_RE.test(str)) return JSON.stringify(str)
  if (str.includes(': ') || str.includes(' #') || str.endsWith(':')) return JSON.stringify(str)
  if (YAML_BOOL_NULL_RE.test(str) || YAML_NUM_RE.test(str)) return JSON.stringify(str)
  return str
}

export function serializeSessionGroupsYaml(groups) {
  const list = Array.isArray(groups) ? groups : []
  if (list.length === 0) return 'groups: []\n'
  const lines = ['groups:']
  for (const g of list) {
    const isSmart = g.kind === 'smart'
    lines.push(`  - id: ${formatYamlString(g.id)}`)
    lines.push(`    name: ${formatYamlString(g.name)}`)
    if (isSmart) {
      lines.push('    kind: smart')
    }
    if (typeof g.description === 'string' && g.description.trim()) {
      lines.push(`    description: ${formatYamlString(g.description.trim())}`)
    }
    if (!isSmart && g.autoAssign === true) {
      lines.push('    autoAssign: true')
    }
    if (isSmart) {
      lines.push(`    ruleMatch: ${g.ruleMatch === 'any' ? 'any' : 'all'}`)
      const rules = Array.isArray(g.rules) ? g.rules : []
      if (rules.length === 0) {
        lines.push('    rules: []')
      } else {
        lines.push('    rules:')
        for (const expr of rules) {
          lines.push(`      - ${formatYamlString(expr)}`)
        }
      }
    }
    const sessionIds = isSmart ? [] : (Array.isArray(g.sessionIds) ? g.sessionIds : [])
    if (sessionIds.length === 0) {
      lines.push('    sessionIds: []')
    } else {
      lines.push('    sessionIds:')
      for (const sid of sessionIds) {
        lines.push(`      - ${formatYamlString(sid)}`)
      }
    }
    const pinned = isSmart ? [] : (Array.isArray(g.pinned) ? g.pinned : [])
    if (pinned.length === 0) {
      lines.push('    pinned: []')
    } else {
      lines.push('    pinned:')
      for (const sid of pinned) {
        lines.push(`      - ${formatYamlString(sid)}`)
      }
    }
  }
  return `${lines.join('\n')}\n`
}

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false
  }
  return true
}

export function groupsEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    const ga = a[i]
    const gb = b[i]
    if (ga.id !== gb.id || ga.name !== gb.name) return false
    if ((ga.kind === 'smart' ? 'smart' : 'manual') !== (gb.kind === 'smart' ? 'smart' : 'manual')) return false
    if ((ga.description || '') !== (gb.description || '')) return false
    if (Boolean(ga.autoAssign) !== Boolean(gb.autoAssign)) return false
    if ((ga.ruleMatch || 'all') !== (gb.ruleMatch || 'all')) return false
    if (!arraysEqual(ga.rules ?? [], gb.rules ?? [])) return false
    if (!arraysEqual(ga.sessionIds, gb.sessionIds)) return false
    if (!arraysEqual(ga.pinned, gb.pinned)) return false
  }
  return true
}

function stripInlineComment(raw) {
  let inSingle = false
  let inDouble = false
  let escaped = false
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]
    if (inDouble) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inDouble = false
      continue
    }
    if (inSingle) {
      if (ch === "'") {
        if (raw[i + 1] === "'") i += 1
        else inSingle = false
      }
      continue
    }
    if (ch === '"') inDouble = true
    else if (ch === "'") inSingle = true
    else if (ch === '#' && (i === 0 || raw[i - 1] === ' ' || raw[i - 1] === '\t')) {
      return raw.slice(0, i).trimEnd()
    }
  }
  return raw.trimEnd()
}

function createFlowParser(source) {
  let pos = 0
  const len = source.length

  const skipWs = () => {
    while (pos < len) {
      const ch = source[pos]
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        pos += 1
        continue
      }
      if (ch === '#') {
        while (pos < len && source[pos] !== '\n') pos += 1
        continue
      }
      break
    }
  }

  const parseDoubleQuoted = () => {
    let out = ''
    pos += 1
    while (pos < len) {
      const ch = source[pos]
      if (ch === '"') {
        pos += 1
        return out
      }
      if (ch === '\\') {
        pos += 1
        if (pos >= len) throw new Error('Unterminated escape sequence in double-quoted string')
        const esc = source[pos]
        if (esc === '"') out += '"'
        else if (esc === '\\') out += '\\'
        else if (esc === '/') out += '/'
        else if (esc === "'") out += "'"
        else if (esc === 'n') out += '\n'
        else if (esc === 'r') out += '\r'
        else if (esc === 't') out += '\t'
        else if (esc === 'b') out += '\b'
        else if (esc === 'f') out += '\f'
        else if (esc === '0') out += '\0'
        else if (esc === 'u') {
          const hex = source.slice(pos + 1, pos + 5)
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new Error('Invalid \\u escape in string')
          out += String.fromCharCode(parseInt(hex, 16))
          pos += 4
        } else {
          throw new Error(`Unsupported escape sequence \\${esc}`)
        }
        pos += 1
        continue
      }
      out += ch
      pos += 1
    }
    throw new Error('Unterminated double-quoted string')
  }

  const parseSingleQuoted = () => {
    let out = ''
    pos += 1
    while (pos < len) {
      const ch = source[pos]
      if (ch === "'") {
        if (source[pos + 1] === "'") {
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
    throw new Error('Unterminated single-quoted string')
  }

  const parsePlain = stopChars => {
    const start = pos
    while (pos < len) {
      const ch = source[pos]
      if (stopChars.has(ch)) break
      if (ch === '#' && (pos === start || source[pos - 1] === ' ' || source[pos - 1] === '\t')) break
      pos += 1
    }
    const raw = source.slice(start, pos).trim()
    if (!raw) throw new Error('Unexpected empty YAML value')
    if (raw === 'true') return true
    if (raw === 'false') return false
    if (raw === 'null' || raw === '~') return null
    if (/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(raw)) {
      const num = Number(raw)
      if (Number.isFinite(num)) return num
    }
    return raw
  }

  const parseArray = () => {
    pos += 1
    const items = []
    skipWs()
    if (pos < len && source[pos] === ']') {
      pos += 1
      return items
    }
    for (;;) {
      skipWs()
      if (pos >= len) throw new Error('Unterminated flow array (missing "]")')
      if (source[pos] === ']') {
        pos += 1
        return items
      }
      items.push(parseValue(new Set([',', ']'])))
      skipWs()
      if (pos < len && source[pos] === ',') {
        pos += 1
        continue
      }
      if (pos < len && source[pos] === ']') {
        pos += 1
        return items
      }
      throw new Error('Expected "," or "]" in YAML flow array')
    }
  }

  const parseObject = () => {
    pos += 1
    const obj = {}
    skipWs()
    if (pos < len && source[pos] === '}') {
      pos += 1
      return obj
    }
    for (;;) {
      skipWs()
      if (pos >= len) throw new Error('Unterminated flow mapping (missing "}")')
      if (source[pos] === '}') {
        pos += 1
        return obj
      }
      let key
      if (source[pos] === '"') key = parseDoubleQuoted()
      else if (source[pos] === "'") key = parseSingleQuoted()
      else {
        const start = pos
        while (pos < len && !':,} \t\r\n'.includes(source[pos])) pos += 1
        key = source.slice(start, pos).trim()
      }
      if (!key) throw new Error('Expected key in YAML flow mapping')
      skipWs()
      if (pos >= len || source[pos] !== ':') throw new Error(`Expected ":" after key "${key}"`)
      pos += 1
      skipWs()
      if (Object.hasOwn(obj, key)) throw new Error(`Duplicate YAML key "${key}"`)
      obj[key] = parseValue(new Set([',', '}']))
      skipWs()
      if (pos < len && source[pos] === ',') {
        pos += 1
        continue
      }
      if (pos < len && source[pos] === '}') {
        pos += 1
        return obj
      }
      throw new Error('Expected "," or "}" in YAML flow mapping')
    }
  }

  const parseValue = stopChars => {
    skipWs()
    if (pos >= len) throw new Error('Unexpected end of YAML value')
    const ch = source[pos]
    if (ch === '"') return parseDoubleQuoted()
    if (ch === "'") return parseSingleQuoted()
    if (ch === '[') return parseArray()
    if (ch === '{') return parseObject()
    return parsePlain(stopChars)
  }

  return {
    parseRootValue() {
      const value = parseValue(new Set())
      skipWs()
      if (pos < len) throw new Error('Unexpected trailing characters in YAML value')
      return value
    },
  }
}

function parseYamlValue(raw) {
  const cleaned = stripInlineComment(raw).trim()
  if (!cleaned) return undefined
  return createFlowParser(cleaned).parseRootValue()
}

function splitKeyValue(text) {
  const match = /^([A-Za-z_][A-Za-z0-9_-]*)[ \t]*:(.*)$/.exec(text)
  if (!match) return null
  return { key: match[1], rest: match[2] }
}

function parseSessionGroupsYaml(rawText) {
  const clean = rawText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const trimmed = clean.trim()
  if (!trimmed) {
    return { ok: true, data: {}, lineByKey: new Map(), itemLines: [] }
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = createFlowParser(trimmed).parseRootValue()
      if (!isRecord(parsed)) {
        return { ok: false, line: 1, message: 'YAML root must be a key-value mapping.' }
      }
      const lineByKey = new Map()
      for (const k of Object.keys(parsed)) lineByKey.set(k, 1)
      return { ok: true, data: parsed, lineByKey, itemLines: [] }
    } catch (error) {
      return { ok: false, line: 1, message: error instanceof Error ? error.message : 'Invalid YAML mapping.' }
    }
  }

  const lines = clean.split('\n')
  const data = {}
  const lineByKey = new Map()
  const itemLines = []

  const isBlankOrComment = idx => {
    const line = lines[idx]
    return !line.trim() || line.trimStart().startsWith('#')
  }

  const parseNestedScalarList = (startIdx, minIndent) => {
    let idx = startIdx
    while (idx < lines.length && isBlankOrComment(idx)) idx += 1
    if (idx >= lines.length || /^\.\.\.[ \t]*$/.test(lines[idx])) {
      return { ok: true, value: null, nextIdx: idx }
    }
    const first = lines[idx]
    if (first.startsWith('\t')) {
      return { ok: false, line: idx + 1, message: 'Tabs are not allowed for YAML indentation.' }
    }
    const firstIndent = first.length - first.trimStart().length
    const firstContent = first.slice(firstIndent)
    if (firstIndent < minIndent || (firstContent !== '-' && !firstContent.startsWith('- '))) {
      return { ok: true, value: null, nextIdx: idx }
    }
    const seqIndent = firstIndent
    const arr = []
    while (idx < lines.length) {
      if (isBlankOrComment(idx)) {
        idx += 1
        continue
      }
      const line = lines[idx]
      const lineNo = idx + 1
      if (/^\.\.\.[ \t]*$/.test(line)) break
      if (line.startsWith('\t')) {
        return { ok: false, line: lineNo, message: 'Tabs are not allowed for YAML indentation.' }
      }
      const indent = line.length - line.trimStart().length
      const content = line.slice(indent)
      if (indent < seqIndent) break
      if (indent === seqIndent && content !== '-' && !content.startsWith('- ')) break
      if (indent !== seqIndent) {
        return { ok: false, line: lineNo, message: 'Inconsistent indentation in nested YAML list.' }
      }
      const rawVal = stripInlineComment(content.slice(1)).trim()
      if (!rawVal) {
        arr.push(null)
      } else {
        try {
          arr.push(parseYamlValue(rawVal))
        } catch (error) {
          return { ok: false, line: lineNo, message: error instanceof Error ? error.message : 'Invalid YAML list item.' }
        }
      }
      idx += 1
    }
    return { ok: true, value: arr, nextIdx: idx }
  }

  const parseMappingProperties = (startIdx, mapIndent, obj) => {
    let idx = startIdx
    while (idx < lines.length) {
      if (isBlankOrComment(idx)) {
        idx += 1
        continue
      }
      const propLine = lines[idx]
      const propLineNo = idx + 1
      if (/^\.\.\.[ \t]*$/.test(propLine)) break
      if (propLine.startsWith('\t')) {
        return { ok: false, line: propLineNo, message: 'Tabs are not allowed for YAML indentation.' }
      }
      const propIndent = propLine.length - propLine.trimStart().length
      if (propIndent < mapIndent) break
      if (propIndent > mapIndent) {
        return { ok: false, line: propLineNo, message: 'Unexpected nested indentation in group mapping.' }
      }
      const propKv = splitKeyValue(propLine.slice(propIndent))
      if (!propKv) {
        return { ok: false, line: propLineNo, message: 'Expected "key: value" inside group mapping.' }
      }
      if (Object.hasOwn(obj, propKv.key)) {
        return { ok: false, line: propLineNo, message: `Duplicate YAML key "${propKv.key}".` }
      }
      const propValRaw = stripInlineComment(propKv.rest).trim()
      idx += 1
      if (propValRaw) {
        try {
          obj[propKv.key] = parseYamlValue(propValRaw)
        } catch (error) {
          return { ok: false, line: propLineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${propKv.key}".` }
        }
        continue
      }
      const nested = parseNestedScalarList(idx, mapIndent)
      if (!nested.ok) return nested
      obj[propKv.key] = nested.value
      idx = nested.nextIdx
    }
    return { ok: true, nextIdx: idx }
  }

  let i = 0
  while (i < lines.length && isBlankOrComment(i)) i += 1
  if (i < lines.length && /^---[ \t]*$/.test(lines[i])) i += 1

  while (i < lines.length) {
    if (isBlankOrComment(i)) {
      i += 1
      continue
    }
    const rawLine = lines[i]
    const lineNo = i + 1
    if (/^\.\.\.[ \t]*$/.test(rawLine)) break
    if (rawLine.startsWith('\t')) {
      return { ok: false, line: lineNo, message: 'Tabs are not allowed for YAML indentation.' }
    }
    const indent = rawLine.length - rawLine.trimStart().length
    if (indent > 0) {
      return { ok: false, line: lineNo, message: 'Unexpected indentation at top level.' }
    }
    const kv = splitKeyValue(rawLine)
    if (!kv) {
      return { ok: false, line: lineNo, message: 'Invalid YAML line; expected "key: value".' }
    }
    const { key, rest } = kv
    if (Object.hasOwn(data, key)) {
      return { ok: false, line: lineNo, message: `Duplicate YAML key "${key}".` }
    }
    lineByKey.set(key, lineNo)
    const inlineValue = stripInlineComment(rest).trim()
    i += 1

    if (inlineValue) {
      try {
        data[key] = parseYamlValue(inlineValue)
      } catch (error) {
        return { ok: false, line: lineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${key}".` }
      }
      continue
    }

    let nextIdx = i
    while (nextIdx < lines.length && isBlankOrComment(nextIdx)) nextIdx += 1
    if (nextIdx >= lines.length || /^\.\.\.[ \t]*$/.test(lines[nextIdx])) {
      data[key] = null
      i = nextIdx
      continue
    }
    const nextLine = lines[nextIdx]
    if (nextLine.startsWith('\t')) {
      return { ok: false, line: nextIdx + 1, message: 'Tabs are not allowed for YAML indentation.' }
    }
    const nextIndent = nextLine.length - nextLine.trimStart().length
    const nextContent = nextLine.slice(nextIndent)
    if (nextContent !== '-' && !nextContent.startsWith('- ')) {
      data[key] = null
      i = nextIdx
      continue
    }

    const listIndent = nextIndent
    const arr = []
    i = nextIdx
    while (i < lines.length) {
      if (isBlankOrComment(i)) {
        i += 1
        continue
      }
      const seqLine = lines[i]
      const seqLineNo = i + 1
      if (/^\.\.\.[ \t]*$/.test(seqLine)) break
      if (seqLine.startsWith('\t')) {
        return { ok: false, line: seqLineNo, message: 'Tabs are not allowed for YAML indentation.' }
      }
      const seqIndent = seqLine.length - seqLine.trimStart().length
      const seqContent = seqLine.slice(seqIndent)
      if (seqIndent < listIndent) break
      if (seqIndent === listIndent && seqContent !== '-' && !seqContent.startsWith('- ')) break
      if (seqIndent !== listIndent) {
        return { ok: false, line: seqLineNo, message: 'Inconsistent indentation in YAML sequence.' }
      }

      const afterDashRaw = seqContent.slice(1)
      const afterDash = stripInlineComment(afterDashRaw).trim()
      i += 1

      if (!afterDash) {
        let childIdx = i
        while (childIdx < lines.length && isBlankOrComment(childIdx)) childIdx += 1
        if (childIdx >= lines.length) {
          arr.push(null)
          itemLines.push(seqLineNo)
          break
        }
        const childLine = lines[childIdx]
        if (childLine.startsWith('\t')) {
          return { ok: false, line: childIdx + 1, message: 'Tabs are not allowed for YAML indentation.' }
        }
        const childIndent = childLine.length - childLine.trimStart().length
        if (childIndent <= listIndent) {
          arr.push(null)
          itemLines.push(seqLineNo)
          i = childIdx
          continue
        }
        const childContent = childLine.slice(childIndent)
        if (!splitKeyValue(childContent)) {
          try {
            arr.push(parseYamlValue(childContent))
            itemLines.push(childIdx + 1)
          } catch (error) {
            return { ok: false, line: childIdx + 1, message: error instanceof Error ? error.message : 'Invalid YAML item.' }
          }
          i = childIdx + 1
          continue
        }
        const obj = {}
        const res = parseMappingProperties(childIdx, childIndent, obj)
        if (!res.ok) return res
        arr.push(obj)
        itemLines.push(seqLineNo)
        i = res.nextIdx
        continue
      }

      if (afterDash.startsWith('{') || afterDash.startsWith('[') || afterDash.startsWith('"') || afterDash.startsWith("'")) {
        try {
          arr.push(parseYamlValue(afterDash))
          itemLines.push(seqLineNo)
        } catch (error) {
          return { ok: false, line: seqLineNo, message: error instanceof Error ? error.message : 'Invalid YAML sequence item.' }
        }
        continue
      }

      const inlineKv = splitKeyValue(afterDash)
      if (!inlineKv) {
        try {
          arr.push(parseYamlValue(afterDash))
          itemLines.push(seqLineNo)
        } catch (error) {
          return { ok: false, line: seqLineNo, message: error instanceof Error ? error.message : 'Invalid YAML sequence item.' }
        }
        continue
      }

      const leadingSpacesAfterDash = afterDashRaw.length - afterDashRaw.trimStart().length
      const mapIndent = listIndent + 1 + leadingSpacesAfterDash
      const obj = {}
      const firstValRaw = stripInlineComment(inlineKv.rest).trim()
      if (firstValRaw) {
        try {
          obj[inlineKv.key] = parseYamlValue(firstValRaw)
        } catch (error) {
          return { ok: false, line: seqLineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${inlineKv.key}".` }
        }
      } else {
        const nested = parseNestedScalarList(i, mapIndent)
        if (!nested.ok) return nested
        obj[inlineKv.key] = nested.value
        i = nested.nextIdx
      }

      const restProps = parseMappingProperties(i, mapIndent, obj)
      if (!restProps.ok) return restProps
      arr.push(obj)
      itemLines.push(seqLineNo)
      i = restProps.nextIdx
    }
    data[key] = arr
  }

  return { ok: true, data, lineByKey, itemLines }
}

function makeError(path, code, extra = {}) {
  return { ok: false, error: { code, path, ...extra } }
}

function isValidId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_ID
    && !value.includes('\0') && !value.includes('\r') && !value.includes('\n')
}

export function validateSessionGroupsText(targetPath, rawText) {
  if (typeof rawText !== 'string') {
    return makeError(targetPath, 'invalid_yaml', {
      line: 1,
      field: 'groups',
      got: typeof rawText,
      allowed: ['UTF-8 YAML mapping with key "groups"'],
      hint: `${FILE_NAME} must be UTF-8 text.`,
    })
  }
  const totalBytes = Buffer.byteLength(rawText, 'utf8')
  if (totalBytes > MAX_FILE_BYTES) {
    return makeError(targetPath, 'size_limit_exceeded', {
      field: 'groups',
      got: totalBytes,
      allowed: `<= ${MAX_FILE_BYTES} bytes`,
      hint: `${FILE_NAME} exceeds the 512 KiB limit.`,
    })
  }
  const parsed = parseSessionGroupsYaml(rawText)
  if (!parsed.ok) {
    return makeError(targetPath, 'invalid_yaml', {
      line: parsed.line,
      field: 'groups',
      got: parsed.message,
      allowed: ['YAML mapping: groups: [{ id, name, sessionIds, pinned }]'],
      hint: `Fix YAML syntax in ${FILE_NAME} (see prefs/_SCHEMA.md).`,
    })
  }
  const { data, lineByKey, itemLines } = parsed
  for (const key of Object.keys(data)) {
    if (!TOP_ALLOWED_KEYS.includes(key)) {
      return makeError(targetPath, 'invalid_field', {
        line: lineByKey.get(key),
        field: key,
        got: data[key],
        allowed: TOP_ALLOWED_KEYS,
        hint: `Only "groups" is allowed in ${FILE_NAME}.`,
      })
    }
  }
  if (!Object.hasOwn(data, 'groups')) {
    return makeError(targetPath, 'missing_field', {
      line: 1,
      field: 'groups',
      got: null,
      allowed: ['YAML list of { id, name, sessionIds, pinned } entries (or [])'],
      hint: 'Set "groups" to a YAML list (or "groups: []" when empty).',
    })
  }
  if (!Array.isArray(data.groups)) {
    return makeError(targetPath, 'invalid_field', {
      line: lineByKey.get('groups'),
      field: 'groups',
      got: data.groups,
      allowed: ['YAML list of { id, name, sessionIds, pinned } entries (or [])'],
      hint: 'groups must be a YAML list (use "groups: []" for an empty list).',
    })
  }
  if (data.groups.length > MAX_GROUPS) {
    return makeError(targetPath, 'size_limit_exceeded', {
      line: lineByKey.get('groups'),
      field: 'groups',
      got: data.groups.length,
      allowed: `0..${MAX_GROUPS}`,
      hint: `At most ${MAX_GROUPS} groups are allowed.`,
    })
  }

  const seenGroupIds = new Set()
  const seenSessionsGlobal = new Set()
  const groups = []

  for (let idx = 0; idx < data.groups.length; idx += 1) {
    const rawGroup = data.groups[idx]
    const itemLine = itemLines[idx] ?? lineByKey.get('groups')
    if (!isRecord(rawGroup)) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}]`,
        got: rawGroup,
        allowed: ['{ id, name, sessionIds, pinned }'],
        hint: 'Each group must be a YAML mapping with id, name, sessionIds, and pinned.',
      })
    }
    for (const key of Object.keys(rawGroup)) {
      if (!GROUP_ALLOWED_KEYS.includes(key)) {
        const hint = key === 'pinnedSessionIds'
          ? 'Use "pinned" instead of "pinnedSessionIds". Allowed keys: id, name, sessionIds, pinned.'
          : `Unknown group key "${key}". Allowed keys: id, name, sessionIds, pinned.`
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].${key}`,
          got: rawGroup[key],
          allowed: GROUP_ALLOWED_KEYS,
          hint,
        })
      }
    }

    if (rawGroup.id === undefined || rawGroup.id === null) {
      return makeError(targetPath, 'missing_field', {
        line: itemLine,
        field: `groups[${idx}].id`,
        got: null,
        allowed: [`non-empty string (1..${MAX_ID} chars)`],
        hint: 'Each group requires a non-empty string "id".',
      })
    }
    if (!isValidId(rawGroup.id)) {
      return makeError(targetPath, 'invalid_id', {
        line: itemLine,
        field: `groups[${idx}].id`,
        got: rawGroup.id,
        allowed: [`single-line string (1..${MAX_ID} chars)`],
        hint: `Group id must be a non-empty single-line string (<= ${MAX_ID} chars).`,
      })
    }
    if (seenGroupIds.has(rawGroup.id)) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].id`,
        got: rawGroup.id,
        allowed: ['unique group id'],
        hint: `Duplicate group id "${rawGroup.id}".`,
      })
    }
    seenGroupIds.add(rawGroup.id)

    if (rawGroup.name === undefined || rawGroup.name === null) {
      return makeError(targetPath, 'missing_field', {
        line: itemLine,
        field: `groups[${idx}].name`,
        got: null,
        allowed: [`non-empty string (1..${MAX_NAME} chars)`],
        hint: 'Each group requires a non-empty string "name".',
      })
    }
    if (typeof rawGroup.name !== 'string' || rawGroup.name.includes('\0') || rawGroup.name.includes('\r') || rawGroup.name.includes('\n')) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].name`,
        got: rawGroup.name,
        allowed: [`single-line string (1..${MAX_NAME} chars)`],
        hint: `Group name must be a single-line string (1..${MAX_NAME} chars).`,
      })
    }
    const label = rawGroup.name.trim()
    if (!label) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].name`,
        got: rawGroup.name,
        allowed: [`non-empty string (1..${MAX_NAME} chars)`],
        hint: 'Group name must be non-empty.',
      })
    }
    if (label.length > MAX_NAME) {
      return makeError(targetPath, 'size_limit_exceeded', {
        line: itemLine,
        field: `groups[${idx}].name`,
        got: label.length,
        allowed: `1..${MAX_NAME}`,
        hint: `Group name must be at most ${MAX_NAME} characters.`,
      })
    }

    const rawKind = rawGroup.kind === undefined || rawGroup.kind === null ? 'manual' : rawGroup.kind
    if (rawKind !== 'manual' && rawKind !== 'smart') {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].kind`,
        got: rawKind,
        allowed: ['manual', 'smart'],
        hint: 'Group kind must be "manual" or "smart".',
      })
    }
    const isSmart = rawKind === 'smart'

    let description = ''
    if (rawGroup.description !== undefined && rawGroup.description !== null) {
      if (typeof rawGroup.description !== 'string' || rawGroup.description.includes('\0') || rawGroup.description.includes('\r') || rawGroup.description.includes('\n')) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].description`,
          got: rawGroup.description,
          allowed: [`single-line string (0..${MAX_DESCRIPTION} chars)`],
          hint: `Description must be a single-line string (<= ${MAX_DESCRIPTION} chars).`,
        })
      }
      description = rawGroup.description.trim()
      if (description.length > MAX_DESCRIPTION) {
        return makeError(targetPath, 'size_limit_exceeded', {
          line: itemLine,
          field: `groups[${idx}].description`,
          got: description.length,
          allowed: `0..${MAX_DESCRIPTION}`,
          hint: `Description must be at most ${MAX_DESCRIPTION} characters.`,
        })
      }
    }

    let autoAssign = false
    if (rawGroup.autoAssign !== undefined && rawGroup.autoAssign !== null) {
      if (typeof rawGroup.autoAssign !== 'boolean') {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].autoAssign`,
          got: rawGroup.autoAssign,
          allowed: ['true', 'false'],
          hint: 'autoAssign must be a boolean.',
        })
      }
      autoAssign = isSmart ? false : rawGroup.autoAssign
    }

    let ruleMatch = 'all'
    let rules = []
    if (isSmart) {
      const rawMatch = rawGroup.ruleMatch === undefined || rawGroup.ruleMatch === null ? 'all' : rawGroup.ruleMatch
      if (!RULE_MATCH_MODES.includes(rawMatch)) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].ruleMatch`,
          got: rawMatch,
          allowed: RULE_MATCH_MODES,
          hint: 'ruleMatch must be "all" or "any".',
        })
      }
      ruleMatch = rawMatch
      const checkedRules = normalizeRulesList(rawGroup.rules)
      if (!checkedRules.ok) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].rules`,
          got: rawGroup.rules,
          allowed: ['non-empty list of "<field> <op> <value>" expressions'],
          hint: checkedRules.error,
        })
      }
      rules = checkedRules.exprs
    } else {
      if (rawGroup.rules !== undefined && rawGroup.rules !== null && (!Array.isArray(rawGroup.rules) || rawGroup.rules.length > 0)) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].rules`,
          got: rawGroup.rules,
          allowed: ['omitted for manual groups'],
          hint: 'Set "kind: smart" to define rules on a group.',
        })
      }
    }

    const rawSessionIds = rawGroup.sessionIds === undefined ? [] : rawGroup.sessionIds
    if (!Array.isArray(rawSessionIds)) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].sessionIds`,
        got: rawSessionIds,
        allowed: ['YAML list of session ID strings (or [])'],
        hint: 'sessionIds must be a YAML list of session IDs (use "sessionIds: []" when empty).',
      })
    }
    if (isSmart && rawSessionIds.length > 0) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].sessionIds`,
        got: rawSessionIds,
        allowed: ['[]'],
        hint: 'Smart groups compute members dynamically and must keep sessionIds empty.',
      })
    }
    const sessionIds = []
    const localSessions = new Set()
    for (const sid of rawSessionIds) {
      if (!isValidId(sid)) {
        return makeError(targetPath, 'invalid_id', {
          line: itemLine,
          field: `groups[${idx}].sessionIds`,
          got: sid,
          allowed: [`single-line string (1..${MAX_ID} chars)`],
          hint: 'Each sessionId must be a non-empty string.',
        })
      }
      if (localSessions.has(sid)) continue
      if (seenSessionsGlobal.has(sid)) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].sessionIds`,
          got: sid,
          allowed: ['unique session ID across all groups'],
          hint: `Session "${sid}" appears in multiple groups; a session can belong to at most one group.`,
        })
      }
      localSessions.add(sid)
      seenSessionsGlobal.add(sid)
      sessionIds.push(sid)
    }

    const rawPinned = rawGroup.pinned === undefined ? [] : rawGroup.pinned
    if (!Array.isArray(rawPinned)) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].pinned`,
        got: rawPinned,
        allowed: ['YAML list of session IDs belonging to this group (or [])'],
        hint: 'pinned must be a YAML list of session IDs (use "pinned: []" when empty).',
      })
    }
    if (isSmart && rawPinned.length > 0) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `groups[${idx}].pinned`,
        got: rawPinned,
        allowed: ['[]'],
        hint: 'Smart groups must keep pinned empty.',
      })
    }
    const pinned = []
    const seenPinned = new Set()
    for (const sid of rawPinned) {
      if (!isValidId(sid)) {
        return makeError(targetPath, 'invalid_id', {
          line: itemLine,
          field: `groups[${idx}].pinned`,
          got: sid,
          allowed: sessionIds,
          hint: 'Each pinned entry must be a valid session ID in this group.',
        })
      }
      if (!localSessions.has(sid)) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `groups[${idx}].pinned`,
          got: sid,
          allowed: sessionIds,
          hint: `Pinned session "${sid}" is not in groups[${idx}].sessionIds.`,
        })
      }
      if (!seenPinned.has(sid)) {
        seenPinned.add(sid)
        pinned.push(sid)
      }
    }

    groups.push({
      id: rawGroup.id,
      name: label,
      kind: rawKind,
      ...(description ? { description } : {}),
      ...(autoAssign ? { autoAssign: true } : {}),
      ...(isSmart ? { ruleMatch, rules } : {}),
      sessionIds,
      pinned,
    })
  }

  const normalizedText = serializeSessionGroupsYaml(groups)
  return {
    ok: true,
    canonicalPath: targetPath,
    normalizedText,
    meta: { groups },
    receipt: { count: groups.length },
  }
}

export function createSessionGroupsFsStore({
  bus,
  logger,
  prefsDir,
  getState,
  applyExternalState,
  enqueue,
} = {}) {
  const configuredPrefsDir = prefsDir || join(getDshHomeDir(), 'fs', 'prefs')
  const echoSuppressor = createEchoSuppressor(5000)

  let canonicalPrefsDir = configuredPrefsDir
  let canonicalFilePath = join(configuredPrefsDir, FILE_NAME)
  let closed = false
  let initialized = false
  let mountRev = 0
  let watcher = null
  let watchTimer = null
  let unregisterMount = null

  const errorSidecarPath = () => join(canonicalPrefsDir, ERROR_FILE_NAME)

  const writeErrorSidecar = async error => {
    const target = await assertRealpathWithin(canonicalPrefsDir, errorSidecarPath())
    const payload = `${JSON.stringify({ ok: false, ...error }, null, 2)}\n`
    await writeFileAtomic(target, payload, { echoSuppressor })
  }

  const clearErrorSidecar = async () => {
    const target = await assertRealpathWithin(canonicalPrefsDir, errorSidecarPath())
    await unlink(target).catch(() => {})
  }

  const writeYaml = async groups => {
    const text = serializeSessionGroupsYaml(groups)
    await writeFileAtomic(canonicalFilePath, text, { echoSuppressor, skipIfUnchanged: true })
    return text
  }

  const processExternalChange = async () => {
    if (closed || !initialized) return
    let text
    try {
      text = await readFile(canonicalFilePath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        const current = getState?.() ?? { version: 1, groups: [] }
        await writeFileAtomic(canonicalFilePath, serializeSessionGroupsYaml(current.groups), { echoSuppressor })
        await clearErrorSidecar()
      }
      return
    }
    if (echoSuppressor.isEcho(canonicalFilePath, text)) return
    const current = getState?.() ?? { version: 1, groups: [] }
    if (text === serializeSessionGroupsYaml(current.groups)) {
      await clearErrorSidecar()
      return
    }
    const validation = validateSessionGroupsText(canonicalFilePath, text)
    if (!validation.ok) {
      await writeErrorSidecar(validation.error)
      return
    }
    await clearErrorSidecar()
    const nextGroups = validation.meta.groups
    await writeFileAtomic(canonicalFilePath, validation.normalizedText, { echoSuppressor, skipIfUnchanged: true })
    if (!groupsEqual(current.groups, nextGroups)) {
      await applyExternalState?.({ version: 1, groups: nextGroups }, {
        rev: ++mountRev,
        path: canonicalFilePath,
      })
    }
  }

  const scheduleWatchFlush = () => {
    if (closed) return
    if (watchTimer) clearTimeout(watchTimer)
    watchTimer = setTimeout(() => {
      watchTimer = null
      if (closed) return
      void enqueue(() => processExternalChange()).catch(error => {
        logger?.warn?.(`session-groups: watch sync failed: ${error?.message ?? error}`)
      })
    }, WATCH_DEBOUNCE_MS)
    watchTimer.unref?.()
  }

  const startWatcher = () => {
    if (closed || watcher) return
    try {
      watcher = watch(canonicalPrefsDir, { persistent: false }, (_eventType, rawName) => {
        if (closed) return
        if (rawName && rawName !== FILE_NAME) return
        scheduleWatchFlush()
      })
      watcher.on('error', error => {
        logger?.warn?.(`session-groups: directory watch error: ${error?.message ?? error}`)
      })
    } catch (error) {
      logger?.warn?.(`session-groups: cannot watch ${canonicalPrefsDir}: ${error?.message ?? error}`)
    }
  }

  const validateWrite = async input => {
    const rawTarget = String(input?.canonicalPath || input?.path || '')
    if (closed) {
      return makeError(rawTarget, 'unavailable', { hint: 'session-groups is unloading.' })
    }
    if (!rawTarget || hasNulByte(rawTarget)) {
      return makeError(rawTarget, 'invalid_path', { hint: 'Invalid target path.' })
    }
    let resolved
    try {
      resolved = await assertRealpathWithin(canonicalPrefsDir, rawTarget)
    } catch {
      return makeError(rawTarget, 'invalid_path', {
        allowed: [canonicalFilePath],
        hint: `Only ${FILE_NAME} is writable under ${MOUNT_ID}.`,
      })
    }
    if (resolved !== canonicalFilePath) {
      return makeError(resolved, 'invalid_path', {
        allowed: [canonicalFilePath],
        hint: `Only ${FILE_NAME} is writable under ${MOUNT_ID}.`,
      })
    }
    const result = validateSessionGroupsText(canonicalFilePath, input?.afterText)
    if (result.ok && typeof result.normalizedText === 'string') {
      echoSuppressor.record(canonicalFilePath, result.normalizedText)
    }
    return result
  }

  const commitWrite = input => enqueue(async () => {
    if (closed) throw new Error('session-groups is unloading')
    const rawTarget = String(input?.canonicalPath || input?.path || canonicalFilePath)
    const resolved = await assertRealpathWithin(canonicalPrefsDir, rawTarget)
    if (resolved !== canonicalFilePath) {
      return makeError(resolved, 'invalid_path', {
        allowed: [canonicalFilePath],
        hint: `Only ${FILE_NAME} is writable under ${MOUNT_ID}.`,
      })
    }
    let meta = input?.validation?.meta ?? input?.result?.meta ?? null
    let receipt = input?.validation?.receipt ?? input?.result?.receipt ?? null
    if (!meta) {
      const checked = validateSessionGroupsText(canonicalFilePath, input?.afterText)
      if (!checked.ok) return checked
      meta = checked.meta
      receipt = checked.receipt
    }
    if (typeof input?.afterText === 'string') {
      echoSuppressor.record(canonicalFilePath, input.afterText)
    }
    await clearErrorSidecar()
    const current = getState?.() ?? { version: 1, groups: [] }
    if (!groupsEqual(current.groups, meta.groups)) {
      await applyExternalState?.({ version: 1, groups: meta.groups }, {
        rev: ++mountRev,
        path: canonicalFilePath,
      })
    }
    return { ok: true, receipt: receipt ?? { count: meta.groups.length } }
  })

  const init = async domainState => {
    await mkdir(configuredPrefsDir, { recursive: true })
    if (closed) return domainState
    canonicalPrefsDir = await realpath(configuredPrefsDir)
    canonicalFilePath = join(canonicalPrefsDir, FILE_NAME)
    if (closed) return domainState

    const schemaPath = await assertRealpathWithin(canonicalPrefsDir, join(canonicalPrefsDir, SCHEMA_FILE_NAME))
    await writeFileAtomic(schemaPath, PREFS_SCHEMA_MD, {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })
    if (closed) return domainState

    const migratedPath = await assertRealpathWithin(canonicalPrefsDir, join(canonicalPrefsDir, MIGRATED_FILE_NAME))
    let hasMigratedMarker = false
    try {
      await readFile(migratedPath, 'utf8')
      hasMigratedMarker = true
    } catch {}

    let diskText = null
    try {
      diskText = await readFile(canonicalFilePath, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        logger?.warn?.(`session-groups: cannot read ${FILE_NAME}: ${error?.message ?? error}`)
      }
    }

    const domainGroups = Array.isArray(domainState?.groups) ? domainState.groups : []
    let resolvedGroups = domainGroups

    if (!hasMigratedMarker && domainGroups.length > 0) {
      const merged = []
      const seenGroups = new Set()
      const seenSessions = new Set()
      const pushGroup = g => {
        if (seenGroups.has(g.id) || merged.length >= MAX_GROUPS) return
        seenGroups.add(g.id)
        const isSmart = g.kind === 'smart'
        const sessionIds = []
        if (!isSmart) {
          for (const sid of g.sessionIds) {
            if (!seenSessions.has(sid)) {
              seenSessions.add(sid)
              sessionIds.push(sid)
            }
          }
        }
        const memberSet = new Set(sessionIds)
        const pinned = isSmart ? [] : g.pinned.filter(sid => memberSet.has(sid))
        merged.push({
          id: g.id,
          name: g.name,
          kind: isSmart ? 'smart' : 'manual',
          ...(g.description ? { description: g.description } : {}),
          ...(!isSmart && g.autoAssign ? { autoAssign: true } : {}),
          ...(isSmart ? { ruleMatch: g.ruleMatch === 'any' ? 'any' : 'all', rules: Array.isArray(g.rules) ? g.rules : [] } : {}),
          sessionIds,
          pinned,
        })
      }
      if (diskText !== null) {
        const diskCheck = validateSessionGroupsText(canonicalFilePath, diskText)
        if (diskCheck.ok) {
          for (const g of diskCheck.meta.groups) pushGroup(g)
        }
      }
      for (const g of domainGroups) pushGroup(g)

      await writeFileAtomic(canonicalFilePath, serializeSessionGroupsYaml(merged), { echoSuppressor })
      const verifyText = await readFile(canonicalFilePath, 'utf8')
      const verify = validateSessionGroupsText(canonicalFilePath, verifyText)
      if (!verify.ok) {
        throw new Error(`Migration verification failed for ${FILE_NAME}: ${verify.error.hint}`)
      }
      const marker = `${JSON.stringify({
        version: 1,
        migratedAt: new Date().toISOString(),
        sourceDomain: 'session_groups',
        itemCount: verify.meta.groups.length,
      }, null, 2)}\n`
      await writeFileAtomic(migratedPath, marker, { readOnly: true, echoSuppressor })
      await clearErrorSidecar()
      resolvedGroups = verify.meta.groups
    } else if (diskText !== null) {
      const diskCheck = validateSessionGroupsText(canonicalFilePath, diskText)
      if (diskCheck.ok) {
        await clearErrorSidecar()
        await writeFileAtomic(canonicalFilePath, diskCheck.normalizedText, {
          echoSuppressor,
          skipIfUnchanged: true,
        })
        resolvedGroups = diskCheck.meta.groups
      } else {
        await writeErrorSidecar(diskCheck.error)
        resolvedGroups = domainGroups
      }
    } else {
      resolvedGroups = hasMigratedMarker ? [] : domainGroups
      await writeFileAtomic(canonicalFilePath, serializeSessionGroupsYaml(resolvedGroups), { echoSuppressor })
      await clearErrorSidecar()
    }

    if (closed) return { version: 1, groups: resolvedGroups }
    initialized = true
    mountRev += 1

    if (bus && typeof bus.registerMount === 'function') {
      unregisterMount = bus.registerMount({
        id: MOUNT_ID,
        plugin: PLUGIN_NAME,
        scope: 'global-rw',
        root: canonicalFilePath,
        mode: 'rw',
        schemaFile: schemaPath,
        summary: 'Custom sidebar session groups and per-group pins (groups: [{ id, name, sessionIds, pinned }])',
        validateWrite,
        commitWrite,
        restore: async files => {
          if (closed || !Array.isArray(files) || files.length === 0) return
          for (const file of files) {
            if (!file || typeof file.targetPath !== 'string' || typeof file.content !== 'string') continue
            const check = validateSessionGroupsText(canonicalFilePath, file.content)
            if (!check.ok) {
              throw new Error(check.error?.hint || `Invalid ${FILE_NAME} content in restore`)
            }
            await writeFileAtomic(canonicalFilePath, file.content, { echoSuppressor })
            await clearErrorSidecar()
            mountRev += 1
            await enqueue(() => applyExternalState({ version: 1, groups: check.meta.groups }, { rev: mountRev, path: canonicalFilePath }))
          }
        },
      })
    }

    startWatcher()
    return { version: 1, groups: resolvedGroups }
  }

  const syncToDisk = async nextState => {
    if (closed || !initialized) return
    await writeYaml(nextState.groups)
    await clearErrorSidecar()
    bus?.emitChange?.({ mount: MOUNT_ID, rev: ++mountRev, path: canonicalFilePath })
  }

  const dispose = () => {
    closed = true
    if (watchTimer) {
      clearTimeout(watchTimer)
      watchTimer = null
    }
    if (watcher) {
      try { watcher.close() } catch {}
      watcher = null
    }
    if (unregisterMount) {
      try { unregisterMount() } catch {}
      unregisterMount = null
    }
    echoSuppressor.clear()
  }

  return {
    init,
    syncToDisk,
    validateWrite,
    commitWrite,
    dispose,
    getPrefsDir: () => canonicalPrefsDir,
    getFilePath: () => canonicalFilePath,
  }
}
