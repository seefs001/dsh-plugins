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
import { MAX_FAVORITES, MAX_ID_LENGTH, favoriteKey } from './state.js'

export const MOUNT_ID = 'prefs-model-favorites'
export const PLUGIN_NAME = 'dsh-model-favorites'
export const FILE_NAME = 'model-favorites.yaml'
export const ERROR_FILE_NAME = 'model-favorites.error.json'
export const SCHEMA_FILE_NAME = '_SCHEMA.md'
export const MIGRATED_FILE_NAME = '.migrated-model-favorites.json'

const WATCH_DEBOUNCE_MS = 120
const MAX_FILE_BYTES = 256 * 1024
const TOP_ALLOWED_KEYS = ['favorites']
const ITEM_ALLOWED_KEYS = ['provider', 'model']
const YAML_SPECIAL_START_RE = /^[-?:,[\]{}#&*!|>'"%@`~]/
const YAML_BOOL_NULL_RE = /^(?:true|false|null|yes|no|on|off|~|\.inf|-\.inf|\.nan)$/i
const YAML_NUM_RE = /^[+-]?(?:0|[1-9]\d*|0x[0-9a-fA-F]+|0o[0-7]+)(?:\.\d+)?(?:[eE][+-]?\d+)?$/

export const PREFS_SCHEMA_MD = [
  '# prefs/_SCHEMA.md (read-only)',
  '',
  'One plugin per file (never shared across plugins):',
  '- `model-favorites.yaml` [rw, owner: dsh-model-favorites] - `{ favorites: [{ provider, model }] }` (max 200)',
  '- `session-groups.yaml` [rw, owner: dsh-session-groups] - `{ groups: [{ id, name (<=80), sessionIds, pinned }] }` (max 200 groups)',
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

export function serializeFavoritesYaml(favorites) {
  const list = Array.isArray(favorites) ? favorites : []
  if (list.length === 0) return 'favorites: []\n'
  const lines = ['favorites:']
  for (const item of list) {
    lines.push(`  - provider: ${formatYamlString(item.provider)}`)
    lines.push(`    model: ${formatYamlString(item.model)}`)
  }
  return `${lines.join('\n')}\n`
}

export function favoritesEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].provider !== b[i].provider || a[i].model !== b[i].model) return false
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

function parseFavoritesYaml(rawText) {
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
      if (seqContent !== '-' && !seqContent.startsWith('- ')) {
        return { ok: false, line: seqLineNo, message: 'Expected YAML sequence item starting with "- ".' }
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
        const childKv = splitKeyValue(childContent)
        if (!childKv) {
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
        const mapIndent = childIndent
        i = childIdx
        while (i < lines.length) {
          if (isBlankOrComment(i)) {
            i += 1
            continue
          }
          const propLine = lines[i]
          const propLineNo = i + 1
          if (propLine.startsWith('\t')) {
            return { ok: false, line: propLineNo, message: 'Tabs are not allowed for YAML indentation.' }
          }
          const propIndent = propLine.length - propLine.trimStart().length
          if (propIndent < mapIndent) break
          if (propIndent > mapIndent) {
            return { ok: false, line: propLineNo, message: 'Unexpected nested indentation in item mapping.' }
          }
          const propKv = splitKeyValue(propLine.slice(propIndent))
          if (!propKv) {
            return { ok: false, line: propLineNo, message: 'Expected "key: value" inside item mapping.' }
          }
          if (Object.hasOwn(obj, propKv.key)) {
            return { ok: false, line: propLineNo, message: `Duplicate YAML key "${propKv.key}".` }
          }
          const propValRaw = stripInlineComment(propKv.rest).trim()
          try {
            obj[propKv.key] = propValRaw ? parseYamlValue(propValRaw) : null
          } catch (error) {
            return { ok: false, line: propLineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${propKv.key}".` }
          }
          i += 1
        }
        arr.push(obj)
        itemLines.push(seqLineNo)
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
      try {
        obj[inlineKv.key] = firstValRaw ? parseYamlValue(firstValRaw) : null
      } catch (error) {
        return { ok: false, line: seqLineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${inlineKv.key}".` }
      }

      while (i < lines.length) {
        if (isBlankOrComment(i)) {
          i += 1
          continue
        }
        const propLine = lines[i]
        const propLineNo = i + 1
        if (/^\.\.\.[ \t]*$/.test(propLine)) break
        if (propLine.startsWith('\t')) {
          return { ok: false, line: propLineNo, message: 'Tabs are not allowed for YAML indentation.' }
        }
        const propIndent = propLine.length - propLine.trimStart().length
        if (propIndent < mapIndent) break
        if (propIndent > mapIndent) {
          return { ok: false, line: propLineNo, message: 'Unexpected nested indentation in item mapping.' }
        }
        const propKv = splitKeyValue(propLine.slice(propIndent))
        if (!propKv) {
          return { ok: false, line: propLineNo, message: 'Expected "key: value" inside item mapping.' }
        }
        if (Object.hasOwn(obj, propKv.key)) {
          return { ok: false, line: propLineNo, message: `Duplicate YAML key "${propKv.key}".` }
        }
        const propValRaw = stripInlineComment(propKv.rest).trim()
        try {
          obj[propKv.key] = propValRaw ? parseYamlValue(propValRaw) : null
        } catch (error) {
          return { ok: false, line: propLineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${propKv.key}".` }
        }
        i += 1
      }
      arr.push(obj)
      itemLines.push(seqLineNo)
    }
    data[key] = arr
  }

  return { ok: true, data, lineByKey, itemLines }
}

function makeError(path, code, extra = {}) {
  return { ok: false, error: { code, path, ...extra } }
}

function validateIdField(path, value, field, line) {
  if (value === undefined || value === null) {
    return makeError(path, 'missing_field', {
      ...(line ? { line } : {}),
      field,
      got: null,
      allowed: [`non-empty string (1..${MAX_ID_LENGTH} chars)`],
      hint: `${field} must be a non-empty string.`,
    })
  }
  if (typeof value !== 'string') {
    return makeError(path, 'invalid_field', {
      ...(line ? { line } : {}),
      field,
      got: value,
      allowed: [`non-empty string (1..${MAX_ID_LENGTH} chars)`],
      hint: `${field} must be a non-empty string (quote numeric or boolean strings).`,
    })
  }
  if (value.includes('\0') || value.includes('\r') || value.includes('\n')) {
    return makeError(path, 'invalid_field', {
      ...(line ? { line } : {}),
      field,
      got: value,
      allowed: [`single-line string (1..${MAX_ID_LENGTH} chars)`],
      hint: `${field} must not contain control or newline characters.`,
    })
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return makeError(path, 'invalid_field', {
      ...(line ? { line } : {}),
      field,
      got: value,
      allowed: [`non-empty string (1..${MAX_ID_LENGTH} chars)`],
      hint: `${field} must be a non-empty string.`,
    })
  }
  if (trimmed.length > MAX_ID_LENGTH) {
    return makeError(path, 'size_limit_exceeded', {
      ...(line ? { line } : {}),
      field,
      got: trimmed.length,
      allowed: `1..${MAX_ID_LENGTH}`,
      hint: `${field} must be at most ${MAX_ID_LENGTH} characters.`,
    })
  }
  return { ok: true, value: trimmed }
}

export function validateFavoritesText(targetPath, rawText) {
  if (typeof rawText !== 'string') {
    return makeError(targetPath, 'invalid_yaml', {
      line: 1,
      field: 'favorites',
      got: typeof rawText,
      allowed: ['UTF-8 YAML mapping with key "favorites"'],
      hint: 'model-favorites.yaml must be UTF-8 text.',
    })
  }
  const totalBytes = Buffer.byteLength(rawText, 'utf8')
  if (totalBytes > MAX_FILE_BYTES) {
    return makeError(targetPath, 'size_limit_exceeded', {
      field: 'favorites',
      got: totalBytes,
      allowed: `<= ${MAX_FILE_BYTES} bytes`,
      hint: 'model-favorites.yaml exceeds the 256 KiB limit.',
    })
  }
  const parsed = parseFavoritesYaml(rawText)
  if (!parsed.ok) {
    return makeError(targetPath, 'invalid_yaml', {
      line: parsed.line,
      field: 'favorites',
      got: parsed.message,
      allowed: ['YAML mapping: favorites: [{ provider, model }]'],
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
        hint: `Only "favorites" is allowed in ${FILE_NAME}.`,
      })
    }
  }
  if (!Object.hasOwn(data, 'favorites')) {
    return makeError(targetPath, 'missing_field', {
      line: 1,
      field: 'favorites',
      got: null,
      allowed: ['YAML list of { provider, model } entries (or [])'],
      hint: `Set "favorites" to a YAML list (or "favorites: []" when empty).`,
    })
  }
  if (!Array.isArray(data.favorites)) {
    return makeError(targetPath, 'invalid_field', {
      line: lineByKey.get('favorites'),
      field: 'favorites',
      got: data.favorites,
      allowed: ['YAML list of { provider, model } entries (or [])'],
      hint: 'favorites must be a YAML list (use "favorites: []" for an empty list).',
    })
  }

  const seen = new Set()
  const favorites = []
  for (let idx = 0; idx < data.favorites.length; idx += 1) {
    const rawItem = data.favorites[idx]
    const itemLine = itemLines[idx] ?? lineByKey.get('favorites')
    if (!isRecord(rawItem)) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `favorites[${idx}]`,
        got: rawItem,
        allowed: ['{ provider: string, model: string }'],
        hint: 'Each favorite entry must be a mapping with provider and model.',
      })
    }
    for (const key of Object.keys(rawItem)) {
      if (!ITEM_ALLOWED_KEYS.includes(key)) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `favorites[${idx}].${key}`,
          got: rawItem[key],
          allowed: ITEM_ALLOWED_KEYS,
          hint: 'Favorite entries only allow "provider" and "model".',
        })
      }
    }
    const providerCheck = validateIdField(targetPath, rawItem.provider, `favorites[${idx}].provider`, itemLine)
    if (!providerCheck.ok) return providerCheck
    const modelCheck = validateIdField(targetPath, rawItem.model, `favorites[${idx}].model`, itemLine)
    if (!modelCheck.ok) return modelCheck

    const key = favoriteKey(providerCheck.value, modelCheck.value)
    if (seen.has(key)) continue
    seen.add(key)
    favorites.push({ provider: providerCheck.value, model: modelCheck.value })
    if (favorites.length > MAX_FAVORITES) {
      return makeError(targetPath, 'size_limit_exceeded', {
        line: itemLine,
        field: 'favorites',
        got: favorites.length,
        allowed: `0..${MAX_FAVORITES}`,
        hint: `At most ${MAX_FAVORITES} favorite models are allowed.`,
      })
    }
  }

  const normalizedText = serializeFavoritesYaml(favorites)
  return {
    ok: true,
    canonicalPath: targetPath,
    normalizedText,
    meta: { favorites },
    receipt: { count: favorites.length },
  }
}

export function createModelFavoritesFsStore({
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

  const writeYaml = async favorites => {
    const text = serializeFavoritesYaml(favorites)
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
        const current = getState?.() ?? { version: 1, favorites: [] }
        await writeFileAtomic(canonicalFilePath, serializeFavoritesYaml(current.favorites), { echoSuppressor })
        await clearErrorSidecar()
      }
      return
    }
    if (echoSuppressor.isEcho(canonicalFilePath, text)) return
    const current = getState?.() ?? { version: 1, favorites: [] }
    if (text === serializeFavoritesYaml(current.favorites)) {
      await clearErrorSidecar()
      return
    }
    const validation = validateFavoritesText(canonicalFilePath, text)
    if (!validation.ok) {
      await writeErrorSidecar(validation.error)
      return
    }
    await clearErrorSidecar()
    const nextFavorites = validation.meta.favorites
    await writeFileAtomic(canonicalFilePath, validation.normalizedText, { echoSuppressor, skipIfUnchanged: true })
    if (!favoritesEqual(current.favorites, nextFavorites)) {
      await applyExternalState?.({ version: 1, favorites: nextFavorites }, {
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
        logger?.warn?.(`model-favorites: watch sync failed: ${error?.message ?? error}`)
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
        logger?.warn?.(`model-favorites: directory watch error: ${error?.message ?? error}`)
      })
    } catch (error) {
      logger?.warn?.(`model-favorites: cannot watch ${canonicalPrefsDir}: ${error?.message ?? error}`)
    }
  }

  const validateWrite = async input => {
    const rawTarget = String(input?.canonicalPath || input?.path || '')
    if (closed) {
      return makeError(rawTarget, 'unavailable', { hint: 'model-favorites is unloading.' })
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
    const result = validateFavoritesText(canonicalFilePath, input?.afterText)
    if (result.ok && typeof result.normalizedText === 'string') {
      echoSuppressor.record(canonicalFilePath, result.normalizedText)
    }
    return result
  }

  const commitWrite = input => enqueue(async () => {
    if (closed) throw new Error('model-favorites is unloading')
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
      const checked = validateFavoritesText(canonicalFilePath, input?.afterText)
      if (!checked.ok) return checked
      meta = checked.meta
      receipt = checked.receipt
    }
    if (typeof input?.afterText === 'string') {
      echoSuppressor.record(canonicalFilePath, input.afterText)
    }
    await clearErrorSidecar()
    const current = getState?.() ?? { version: 1, favorites: [] }
    if (!favoritesEqual(current.favorites, meta.favorites)) {
      await applyExternalState?.({ version: 1, favorites: meta.favorites }, {
        rev: ++mountRev,
        path: canonicalFilePath,
      })
    }
    return { ok: true, receipt: receipt ?? { count: meta.favorites.length } }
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
        logger?.warn?.(`model-favorites: cannot read ${FILE_NAME}: ${error?.message ?? error}`)
      }
    }

    const domainFavorites = Array.isArray(domainState?.favorites) ? domainState.favorites : []
    let resolvedFavorites = domainFavorites

    if (!hasMigratedMarker && domainFavorites.length > 0) {
      const merged = []
      const seen = new Set()
      if (diskText !== null) {
        const diskCheck = validateFavoritesText(canonicalFilePath, diskText)
        if (diskCheck.ok) {
          for (const item of diskCheck.meta.favorites) {
            const key = favoriteKey(item.provider, item.model)
            if (!seen.has(key) && merged.length < MAX_FAVORITES) {
              seen.add(key)
              merged.push(item)
            }
          }
        }
      }
      for (const item of domainFavorites) {
        const key = favoriteKey(item.provider, item.model)
        if (!seen.has(key) && merged.length < MAX_FAVORITES) {
          seen.add(key)
          merged.push(item)
        }
      }
      await writeFileAtomic(canonicalFilePath, serializeFavoritesYaml(merged), { echoSuppressor })
      const verifyText = await readFile(canonicalFilePath, 'utf8')
      const verify = validateFavoritesText(canonicalFilePath, verifyText)
      if (!verify.ok) {
        throw new Error(`Migration verification failed for ${FILE_NAME}: ${verify.error.hint}`)
      }
      const marker = `${JSON.stringify({
        version: 1,
        migratedAt: new Date().toISOString(),
        sourceDomain: 'model_favorites',
        itemCount: verify.meta.favorites.length,
      }, null, 2)}\n`
      await writeFileAtomic(migratedPath, marker, { readOnly: true, echoSuppressor })
      await clearErrorSidecar()
      resolvedFavorites = verify.meta.favorites
    } else if (diskText !== null) {
      const diskCheck = validateFavoritesText(canonicalFilePath, diskText)
      if (diskCheck.ok) {
        await clearErrorSidecar()
        await writeFileAtomic(canonicalFilePath, diskCheck.normalizedText, {
          echoSuppressor,
          skipIfUnchanged: true,
        })
        resolvedFavorites = diskCheck.meta.favorites
      } else {
        await writeErrorSidecar(diskCheck.error)
        resolvedFavorites = domainFavorites
      }
    } else {
      resolvedFavorites = hasMigratedMarker ? [] : domainFavorites
      await writeFileAtomic(canonicalFilePath, serializeFavoritesYaml(resolvedFavorites), { echoSuppressor })
      await clearErrorSidecar()
    }

    if (closed) return { version: 1, favorites: resolvedFavorites }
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
        summary: 'Starred favorite models in the model picker (favorites: [{ provider, model }])',
        validateWrite,
        commitWrite,
        restore: async files => {
          if (closed || !Array.isArray(files) || files.length === 0) return
          for (const file of files) {
            if (!file || typeof file.targetPath !== 'string' || typeof file.content !== 'string') continue
            const check = validateFavoritesText(canonicalFilePath, file.content)
            if (!check.ok) {
              throw new Error(check.error?.hint || `Invalid ${FILE_NAME} content in restore`)
            }
            await writeFileAtomic(canonicalFilePath, file.content, { echoSuppressor })
            await clearErrorSidecar()
            mountRev += 1
            await enqueue(() => applyExternalState({ version: 1, favorites: check.meta.favorites }, { rev: mountRev, path: canonicalFilePath }))
          }
        },
      })
    }

    startWatcher()
    return { version: 1, favorites: resolvedFavorites }
  }

  const syncToDisk = async nextState => {
    if (closed || !initialized) return
    await writeYaml(nextState.favorites)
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
