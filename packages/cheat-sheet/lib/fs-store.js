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
import {
  MAX_RECIPES,
  MAX_RECIPE_PROMPT,
  MAX_RECIPE_SKILLS,
  MAX_RECIPE_TITLE,
  MAX_TRACKED_SKILLS,
  VALID_STAGES,
  isRecipeId,
  isSkillName,
} from './state.js'

export const MOUNT_ID = 'prefs-cheat-sheet'
export const PLUGIN_NAME = 'dsh-cheat-sheet'
export const FILE_NAME = 'cheat-sheet.yaml'
export const ERROR_FILE_NAME = 'cheat-sheet.error.json'
export const SCHEMA_FILE_NAME = '_SCHEMA.md'
export const MIGRATED_FILE_NAME = '.migrated-cheat-sheet.json'
export const USAGE_MIRROR_NAME = 'cheat-sheet-usage.json'

const WATCH_DEBOUNCE_MS = 120
const MAX_FILE_BYTES = 64 * 1024
const TOP_ALLOWED_KEYS = ['pinned', 'sticky', 'muted', 'recipes']
const RECIPE_ALLOWED_KEYS = ['id', 'title', 'stage', 'skills', 'prompt']
const READONLY_USAGE_KEYS = new Set(['counts', 'manualCounts', 'manualBackfilled', 'lastUsedAt'])

export const PREFS_SCHEMA_MD = [
  '# prefs/_SCHEMA.md (read-only)',
  '',
  'One plugin per file (never shared across plugins):',
  '- `model-favorites.yaml` [rw, owner: dsh-model-favorites] - `{ favorites: [{ provider, model }] }` (max 200)',
  '- `session-groups.yaml` [rw, owner: dsh-session-groups] - `{ groups: [{ id, name (<=80), sessionIds, pinned }] }` (max 200 groups)',
  '- `cheat-sheet.yaml` [rw, owner: dsh-cheat-sheet] - `{ pinned: ["skill-a"], sticky?: ["poteto-mode"], muted?: [...], recipes?: [{ id, title, stage, skills, prompt? }] }`',
  '',
  'Read-only mirrors (managed via Web UI / profile configEditor / dedicated tools, never edit on disk):',
  '- `~/.dsh/ro/prefs/cheat-sheet-usage.json` - `{ counts, manualCounts, manualBackfilled, lastUsedAt }`',
  '- `~/.dsh/ro/config/{service-tiers,model-efforts,bark-notify}.yaml`, `auto-review/*`, `pi-tools-defaults.json`',
  '',
].join('\n')

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function yamlString(value) {
  return JSON.stringify(String(value ?? ''))
}

function serializeSkillListBlock(key, list) {
  if (!Array.isArray(list) || list.length === 0) return `${key}: []`
  return `${key}:\n${list.map(name => `  - ${name}`).join('\n')}`
}

export function serializeCheatSheetYaml(prefsOrPinned) {
  const prefs = Array.isArray(prefsOrPinned)
    ? { pinned: prefsOrPinned, sticky: [], muted: [], recipes: [] }
    : {
      pinned: Array.isArray(prefsOrPinned?.pinned) ? prefsOrPinned.pinned : [],
      sticky: Array.isArray(prefsOrPinned?.sticky) ? prefsOrPinned.sticky : [],
      muted: Array.isArray(prefsOrPinned?.muted) ? prefsOrPinned.muted : [],
      recipes: Array.isArray(prefsOrPinned?.recipes) ? prefsOrPinned.recipes : [],
    }
  const blocks = [serializeSkillListBlock('pinned', prefs.pinned)]
  if (prefs.sticky.length > 0) blocks.push(serializeSkillListBlock('sticky', prefs.sticky))
  if (prefs.muted.length > 0) blocks.push(serializeSkillListBlock('muted', prefs.muted))
  if (prefs.recipes.length > 0) {
    const lines = ['recipes:']
    for (const recipe of prefs.recipes) {
      lines.push(`  - id: ${recipe.id}`)
      lines.push(`    title: ${yamlString(recipe.title)}`)
      lines.push(`    stage: ${recipe.stage}`)
      lines.push(`    skills: [${recipe.skills.join(', ')}]`)
      if (recipe.prompt) lines.push(`    prompt: ${yamlString(recipe.prompt)}`)
    }
    blocks.push(lines.join('\n'))
  }
  return `${blocks.join('\n')}\n`
}

export function serializeUsageMirrorJson(state) {
  const payload = {
    counts: isRecord(state?.counts) ? state.counts : {},
    manualCounts: isRecord(state?.manualCounts) ? state.manualCounts : {},
    lastUsedAt: isRecord(state?.lastUsedAt) ? state.lastUsedAt : {},
    manualBackfilled: state?.manualBackfilled === true,
  }
  return `${JSON.stringify(payload, null, 2)}\n`
}

export function pinnedEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function recipesEqual(a, b) {
  const listA = Array.isArray(a) ? a : []
  const listB = Array.isArray(b) ? b : []
  if (listA.length !== listB.length) return false
  for (let i = 0; i < listA.length; i += 1) {
    const x = listA[i]
    const y = listB[i]
    if (x.id !== y.id || x.title !== y.title || x.stage !== y.stage || (x.prompt ?? '') !== (y.prompt ?? '')) return false
    if (!pinnedEqual(x.skills, y.skills)) return false
  }
  return true
}

export function prefsEqual(a, b) {
  return pinnedEqual(a?.pinned ?? [], b?.pinned ?? [])
    && pinnedEqual(a?.sticky ?? [], b?.sticky ?? [])
    && pinnedEqual(a?.muted ?? [], b?.muted ?? [])
    && recipesEqual(a?.recipes ?? [], b?.recipes ?? [])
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

function parseCheatSheetYaml(rawText) {
  const clean = rawText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const trimmed = clean.trim()
  if (!trimmed) {
    return { ok: true, data: {}, lineByKey: new Map(), itemLinesByKey: new Map() }
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = createFlowParser(trimmed).parseRootValue()
      if (!isRecord(parsed)) {
        return { ok: false, line: 1, message: 'YAML root must be a key-value mapping.' }
      }
      const lineByKey = new Map()
      for (const k of Object.keys(parsed)) lineByKey.set(k, 1)
      return { ok: true, data: parsed, lineByKey, itemLinesByKey: new Map() }
    } catch (error) {
      return { ok: false, line: 1, message: error instanceof Error ? error.message : 'Invalid YAML mapping.' }
    }
  }

  const lines = clean.split('\n')
  const data = {}
  const lineByKey = new Map()
  const itemLinesByKey = new Map()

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
    const match = /^([A-Za-z_][A-Za-z0-9_-]*)[ \t]*:(.*)$/.exec(rawLine)
    if (!match) {
      return { ok: false, line: lineNo, message: 'Invalid YAML line; expected "key: value".' }
    }
    const key = match[1]
    if (Object.hasOwn(data, key)) {
      return { ok: false, line: lineNo, message: `Duplicate YAML key "${key}".` }
    }
    lineByKey.set(key, lineNo)
    const inlineValue = stripInlineComment(match[2]).trim()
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
    const itemLines = []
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
      const rawVal = stripInlineComment(seqContent.slice(1)).trim()
      const kvMatch = /^([A-Za-z_][A-Za-z0-9_-]*)[ \t]*:(.*)$/.exec(rawVal)
      if (kvMatch && !rawVal.startsWith('{') && !rawVal.startsWith('"') && !rawVal.startsWith("'")) {
        const obj = {}
        const firstKey = kvMatch[1]
        const firstInline = stripInlineComment(kvMatch[2]).trim()
        if (firstInline) {
          try {
            obj[firstKey] = parseYamlValue(firstInline)
          } catch (error) {
            return { ok: false, line: seqLineNo, message: error instanceof Error ? error.message : 'Invalid YAML mapping value.' }
          }
        } else {
          obj[firstKey] = null
        }
        i += 1
        while (i < lines.length) {
          if (isBlankOrComment(i)) {
            i += 1
            continue
          }
          const subLine = lines[i]
          const subLineNo = i + 1
          if (/^\.\.\.[ \t]*$/.test(subLine)) break
          if (subLine.startsWith('\t')) {
            return { ok: false, line: subLineNo, message: 'Tabs are not allowed for YAML indentation.' }
          }
          const subIndent = subLine.length - subLine.trimStart().length
          if (subIndent <= listIndent) break
          const subTrim = subLine.slice(subIndent)
          const subKv = /^([A-Za-z_][A-Za-z0-9_-]*)[ \t]*:(.*)$/.exec(subTrim)
          if (!subKv) {
            return { ok: false, line: subLineNo, message: 'Invalid YAML object field; expected "key: value".' }
          }
          const subKey = subKv[1]
          const subInline = stripInlineComment(subKv[2]).trim()
          i += 1
          if (subInline) {
            try {
              obj[subKey] = parseYamlValue(subInline)
            } catch (error) {
              return { ok: false, line: subLineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${subKey}".` }
            }
          } else {
            let subNext = i
            while (subNext < lines.length && isBlankOrComment(subNext)) subNext += 1
            if (subNext < lines.length) {
              const cand = lines[subNext]
              const candIndent = cand.length - cand.trimStart().length
              const candContent = cand.slice(candIndent)
              if (candIndent > subIndent && (candContent === '-' || candContent.startsWith('- '))) {
                const subArr = []
                i = subNext
                while (i < lines.length) {
                  if (isBlankOrComment(i)) { i += 1; continue }
                  const itLine = lines[i]
                  const itIndent = itLine.length - itLine.trimStart().length
                  const itContent = itLine.slice(itIndent)
                  if (itIndent !== candIndent || (itContent !== '-' && !itContent.startsWith('- '))) break
                  const itRaw = stripInlineComment(itContent.slice(1)).trim()
                  try {
                    subArr.push(itRaw ? parseYamlValue(itRaw) : null)
                  } catch (error) {
                    return { ok: false, line: i + 1, message: error instanceof Error ? error.message : 'Invalid YAML sequence item.' }
                  }
                  i += 1
                }
                obj[subKey] = subArr
                continue
              }
            }
            obj[subKey] = null
          }
        }
        arr.push(obj)
        itemLines.push(seqLineNo)
        continue
      }
      if (!rawVal) {
        arr.push(null)
      } else {
        try {
          arr.push(parseYamlValue(rawVal))
        } catch (error) {
          return { ok: false, line: seqLineNo, message: error instanceof Error ? error.message : 'Invalid YAML sequence item.' }
        }
      }
      itemLines.push(seqLineNo)
      i += 1
    }
    data[key] = arr
    itemLinesByKey.set(key, itemLines)
  }

  return { ok: true, data, lineByKey, itemLinesByKey }
}

function makeError(path, code, extra = {}) {
  return { ok: false, error: { code, path, ...extra } }
}

function validateSkillArrayField(targetPath, field, raw, line, itemLines) {
  if (!Array.isArray(raw)) {
    return makeError(targetPath, 'invalid_field', {
      line,
      field,
      got: raw,
      allowed: ['YAML list of kebab-case skill names (or [])'],
      hint: `${field} must be a YAML list (use "${field}: []" for an empty list).`,
    })
  }
  const seen = new Set()
  const out = []
  for (let idx = 0; idx < raw.length; idx += 1) {
    const entry = raw[idx]
    const itemLine = itemLines?.[idx] ?? line
    if (!isSkillName(entry)) {
      return makeError(targetPath, 'invalid_id', {
        line: itemLine,
        field: `${field}[${idx}]`,
        got: entry,
        allowed: ['^[a-z0-9]+(?:-[a-z0-9]+)*$'],
        hint: `Each ${field} entry must be a kebab-case skill name without a leading slash.`,
      })
    }
    if (seen.has(entry)) continue
    seen.add(entry)
    out.push(entry)
    if (out.length > MAX_TRACKED_SKILLS) {
      return makeError(targetPath, 'size_limit_exceeded', {
        line: itemLine,
        field,
        got: out.length,
        allowed: `0..${MAX_TRACKED_SKILLS}`,
        hint: `At most ${MAX_TRACKED_SKILLS} skills are allowed in ${field}.`,
      })
    }
  }
  return { ok: true, value: out }
}

function validateRecipesField(targetPath, raw, line, itemLines) {
  if (!Array.isArray(raw)) {
    return makeError(targetPath, 'invalid_field', {
      line,
      field: 'recipes',
      got: raw,
      allowed: ['YAML list of recipe objects { id, title, stage, skills, prompt? }'],
      hint: 'recipes must be a YAML list.',
    })
  }
  if (raw.length > MAX_RECIPES) {
    return makeError(targetPath, 'size_limit_exceeded', {
      line,
      field: 'recipes',
      got: raw.length,
      allowed: `0..${MAX_RECIPES}`,
      hint: `At most ${MAX_RECIPES} recipes are allowed.`,
    })
  }
  const out = []
  const seen = new Set()
  for (let idx = 0; idx < raw.length; idx += 1) {
    const item = raw[idx]
    const itemLine = itemLines?.[idx] ?? line
    if (!isRecord(item)) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `recipes[${idx}]`,
        got: item,
        allowed: RECIPE_ALLOWED_KEYS,
        hint: 'Each recipe must be a mapping with id, title, stage, skills, and optional prompt.',
      })
    }
    for (const key of Object.keys(item)) {
      if (!RECIPE_ALLOWED_KEYS.includes(key)) {
        return makeError(targetPath, 'invalid_field', {
          line: itemLine,
          field: `recipes[${idx}].${key}`,
          got: item[key],
          allowed: RECIPE_ALLOWED_KEYS,
          hint: `Unknown recipe field "${key}".`,
        })
      }
    }
    const id = typeof item.id === 'string' ? item.id.trim().toLowerCase() : ''
    if (!isRecipeId(id)) {
      return makeError(targetPath, 'invalid_id', {
        line: itemLine,
        field: `recipes[${idx}].id`,
        got: item.id,
        allowed: ['^[a-z0-9][a-z0-9_-]{0,47}$'],
        hint: 'Recipe id must be lowercase alphanumeric with hyphens or underscores.',
      })
    }
    const title = typeof item.title === 'string' ? item.title.trim() : ''
    if (!title || title.length > MAX_RECIPE_TITLE) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `recipes[${idx}].title`,
        got: item.title,
        allowed: `1..${MAX_RECIPE_TITLE} chars`,
        hint: `Recipe title must be 1..${MAX_RECIPE_TITLE} characters.`,
      })
    }
    const stage = typeof item.stage === 'string' ? item.stage : 'custom'
    if (!VALID_STAGES.has(stage)) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `recipes[${idx}].stage`,
        got: item.stage,
        allowed: [...VALID_STAGES],
        hint: 'Recipe stage must be one of plan, build, debug, docs, ship, custom.',
      })
    }
    if (!Array.isArray(item.skills) || item.skills.length === 0 || item.skills.length > MAX_RECIPE_SKILLS) {
      return makeError(targetPath, 'invalid_field', {
        line: itemLine,
        field: `recipes[${idx}].skills`,
        got: item.skills,
        allowed: `1..${MAX_RECIPE_SKILLS} kebab-case skill names`,
        hint: `Recipe skills must contain 1..${MAX_RECIPE_SKILLS} skill names.`,
      })
    }
    const skills = []
    const skillSeen = new Set()
    for (const sk of item.skills) {
      if (!isSkillName(sk)) {
        return makeError(targetPath, 'invalid_id', {
          line: itemLine,
          field: `recipes[${idx}].skills`,
          got: sk,
          allowed: ['^[a-z0-9]+(?:-[a-z0-9]+)*$'],
          hint: 'Each recipe skill must be a kebab-case skill name.',
        })
      }
      if (!skillSeen.has(sk)) {
        skillSeen.add(sk)
        skills.push(sk)
      }
    }
    const prompt = item.prompt === undefined || item.prompt === null ? '' : String(item.prompt).trim()
    if (prompt.length > MAX_RECIPE_PROMPT) {
      return makeError(targetPath, 'size_limit_exceeded', {
        line: itemLine,
        field: `recipes[${idx}].prompt`,
        got: prompt.length,
        allowed: `<= ${MAX_RECIPE_PROMPT} chars`,
        hint: `Recipe prompt exceeds ${MAX_RECIPE_PROMPT} characters.`,
      })
    }
    if (seen.has(id)) continue
    seen.add(id)
    out.push(prompt ? { id, title, stage, skills, prompt } : { id, title, stage, skills })
  }
  return { ok: true, value: out }
}

export function validateCheatSheetText(targetPath, rawText) {
  if (typeof rawText !== 'string') {
    return makeError(targetPath, 'invalid_yaml', {
      line: 1,
      field: 'pinned',
      got: typeof rawText,
      allowed: ['UTF-8 YAML mapping with key "pinned"'],
      hint: `${FILE_NAME} must be UTF-8 text.`,
    })
  }
  const totalBytes = Buffer.byteLength(rawText, 'utf8')
  if (totalBytes > MAX_FILE_BYTES) {
    return makeError(targetPath, 'size_limit_exceeded', {
      field: 'pinned',
      got: totalBytes,
      allowed: `<= ${MAX_FILE_BYTES} bytes`,
      hint: `${FILE_NAME} exceeds the 64 KiB limit.`,
    })
  }
  const parsed = parseCheatSheetYaml(rawText)
  if (!parsed.ok) {
    return makeError(targetPath, 'invalid_yaml', {
      line: parsed.line,
      field: 'pinned',
      got: parsed.message,
      allowed: ['YAML mapping: pinned: ["skill-a", "skill-b"]'],
      hint: `Fix YAML syntax in ${FILE_NAME} (see prefs/_SCHEMA.md).`,
    })
  }
  const { data, lineByKey, itemLinesByKey } = parsed
  for (const key of Object.keys(data)) {
    if (!TOP_ALLOWED_KEYS.includes(key)) {
      const hint = READONLY_USAGE_KEYS.has(key)
        ? `Usage counts are read-only at ~/.dsh/ro/prefs/${USAGE_MIRROR_NAME}. Writable keys in ${FILE_NAME}: ${TOP_ALLOWED_KEYS.join(', ')}.`
        : `Only ${TOP_ALLOWED_KEYS.join(', ')} are allowed in ${FILE_NAME}.`
      return makeError(targetPath, 'invalid_field', {
        line: lineByKey.get(key),
        field: key,
        got: data[key],
        allowed: TOP_ALLOWED_KEYS,
        hint,
      })
    }
  }
  if (!Object.hasOwn(data, 'pinned')) {
    return makeError(targetPath, 'missing_field', {
      line: 1,
      field: 'pinned',
      got: null,
      allowed: ['YAML list of kebab-case skill names (or [])'],
      hint: 'Set "pinned" to a YAML list of skill names (or "pinned: []" when empty).',
    })
  }
  const pinnedCheck = validateSkillArrayField(targetPath, 'pinned', data.pinned, lineByKey.get('pinned'), itemLinesByKey.get('pinned'))
  if (!pinnedCheck.ok) return pinnedCheck

  let sticky = []
  if (Object.hasOwn(data, 'sticky') && data.sticky !== null) {
    const stickyCheck = validateSkillArrayField(targetPath, 'sticky', data.sticky, lineByKey.get('sticky'), itemLinesByKey.get('sticky'))
    if (!stickyCheck.ok) return stickyCheck
    sticky = stickyCheck.value
  }

  let muted = []
  if (Object.hasOwn(data, 'muted') && data.muted !== null) {
    const mutedCheck = validateSkillArrayField(targetPath, 'muted', data.muted, lineByKey.get('muted'), itemLinesByKey.get('muted'))
    if (!mutedCheck.ok) return mutedCheck
    muted = mutedCheck.value.filter(name => !sticky.includes(name))
  }

  let recipes = []
  if (Object.hasOwn(data, 'recipes') && data.recipes !== null) {
    const recipesCheck = validateRecipesField(targetPath, data.recipes, lineByKey.get('recipes'), itemLinesByKey.get('recipes'))
    if (!recipesCheck.ok) return recipesCheck
    recipes = recipesCheck.value
  }

  const prefs = { pinned: pinnedCheck.value, sticky, muted, recipes }
  const normalizedText = serializeCheatSheetYaml(prefs)
  return {
    ok: true,
    canonicalPath: targetPath,
    normalizedText,
    meta: prefs,
    receipt: { count: prefs.pinned.length, sticky: prefs.sticky.length, muted: prefs.muted.length, recipes: prefs.recipes.length },
  }
}

export function createCheatSheetFsStore({
  bus,
  logger,
  prefsDir,
  roPrefsDir,
  getState,
  applyExternalPrefs,
  applyExternalPinned,
  enqueue,
} = {}) {
  const configuredPrefsDir = prefsDir || join(getDshHomeDir(), 'fs', 'prefs')
  const configuredRoPrefsDir = roPrefsDir || join(getDshHomeDir(), 'ro', 'prefs')
  const echoSuppressor = createEchoSuppressor(5000)

  let canonicalPrefsDir = configuredPrefsDir
  let canonicalFilePath = join(configuredPrefsDir, FILE_NAME)
  let usageMirrorPath = join(configuredRoPrefsDir, USAGE_MIRROR_NAME)
  let closed = false
  let initialized = false
  let mountRev = 0
  let watcher = null
  let watchTimer = null
  let unregisterMount = null

  const extractPrefs = state => ({
    pinned: Array.isArray(state?.pinned) ? state.pinned : [],
    sticky: Array.isArray(state?.sticky) ? state.sticky : [],
    muted: Array.isArray(state?.muted) ? state.muted : [],
    recipes: Array.isArray(state?.recipes) ? state.recipes : [],
  })

  const notifyExternal = async (nextPrefs, meta) => {
    if (typeof applyExternalPrefs === 'function') {
      await applyExternalPrefs(nextPrefs, meta)
    } else if (typeof applyExternalPinned === 'function') {
      await applyExternalPinned(nextPrefs.pinned, meta)
    }
  }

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

  const writePrefsYaml = async stateOrPrefs => {
    const text = serializeCheatSheetYaml(stateOrPrefs)
    await writeFileAtomic(canonicalFilePath, text, { echoSuppressor, skipIfUnchanged: true })
    return text
  }

  const syncUsageMirror = async state => {
    if (closed) return
    const payload = serializeUsageMirrorJson(state)
    await writeFileAtomic(usageMirrorPath, payload, { readOnly: true, skipIfUnchanged: true })
  }

  const processExternalChange = async () => {
    if (closed || !initialized) return
    let text
    try {
      text = await readFile(canonicalFilePath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        const current = extractPrefs(getState?.())
        await writeFileAtomic(canonicalFilePath, serializeCheatSheetYaml(current), { echoSuppressor })
        await clearErrorSidecar()
      }
      return
    }
    if (echoSuppressor.isEcho(canonicalFilePath, text)) return
    const current = extractPrefs(getState?.())
    if (text === serializeCheatSheetYaml(current)) {
      await clearErrorSidecar()
      return
    }
    const validation = validateCheatSheetText(canonicalFilePath, text)
    if (!validation.ok) {
      await writeErrorSidecar(validation.error)
      return
    }
    await clearErrorSidecar()
    const nextPrefs = validation.meta
    await writeFileAtomic(canonicalFilePath, validation.normalizedText, { echoSuppressor, skipIfUnchanged: true })
    if (!prefsEqual(current, nextPrefs)) {
      await notifyExternal(nextPrefs, {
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
        logger?.warn?.(`cheat-sheet: watch sync failed: ${error?.message ?? error}`)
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
        logger?.warn?.(`cheat-sheet: directory watch error: ${error?.message ?? error}`)
      })
    } catch (error) {
      logger?.warn?.(`cheat-sheet: cannot watch ${canonicalPrefsDir}: ${error?.message ?? error}`)
    }
  }

  const validateWrite = async input => {
    const rawTarget = String(input?.canonicalPath || input?.path || '')
    if (closed) {
      return makeError(rawTarget, 'unavailable', { hint: 'cheat-sheet is unloading.' })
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
    const result = validateCheatSheetText(canonicalFilePath, input?.afterText)
    if (result.ok && typeof result.normalizedText === 'string') {
      echoSuppressor.record(canonicalFilePath, result.normalizedText)
    }
    return result
  }

  const commitWrite = input => enqueue(async () => {
    if (closed) throw new Error('cheat-sheet is unloading')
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
      const checked = validateCheatSheetText(canonicalFilePath, input?.afterText)
      if (!checked.ok) return checked
      meta = checked.meta
      receipt = checked.receipt
    }
    if (typeof input?.afterText === 'string') {
      echoSuppressor.record(canonicalFilePath, input.afterText)
    }
    await clearErrorSidecar()
    const current = extractPrefs(getState?.())
    if (!prefsEqual(current, meta)) {
      await notifyExternal(meta, {
        rev: ++mountRev,
        path: canonicalFilePath,
      })
    }
    return { ok: true, receipt: receipt ?? { count: meta.pinned.length } }
  })

  const init = async domainState => {
    const domainPrefs = extractPrefs(domainState)
    await mkdir(configuredPrefsDir, { recursive: true })
    if (closed) return domainPrefs
    canonicalPrefsDir = await realpath(configuredPrefsDir)
    canonicalFilePath = join(canonicalPrefsDir, FILE_NAME)
    await mkdir(configuredRoPrefsDir, { recursive: true })
    if (closed) return domainPrefs
    const canonicalRoPrefsDir = await realpath(configuredRoPrefsDir)
    usageMirrorPath = join(canonicalRoPrefsDir, USAGE_MIRROR_NAME)
    if (closed) return domainPrefs

    const schemaPath = await assertRealpathWithin(canonicalPrefsDir, join(canonicalPrefsDir, SCHEMA_FILE_NAME))
    await writeFileAtomic(schemaPath, PREFS_SCHEMA_MD, {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })
    if (closed) return domainPrefs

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
        logger?.warn?.(`cheat-sheet: cannot read ${FILE_NAME}: ${error?.message ?? error}`)
      }
    }

    let resolvedPrefs = domainPrefs

    const hasDomainPrefs = domainPrefs.pinned.length > 0
      || domainPrefs.sticky.length > 0
      || domainPrefs.muted.length > 0
      || domainPrefs.recipes.length > 0

    if (!hasMigratedMarker && hasDomainPrefs) {
      let diskPrefs = { pinned: [], sticky: [], muted: [], recipes: [] }
      if (diskText !== null) {
        const diskCheck = validateCheatSheetText(canonicalFilePath, diskText)
        if (diskCheck.ok) diskPrefs = diskCheck.meta
      }
      const mergeSkillList = (diskList, domList) => {
        const out = []
        const seen = new Set()
        for (const skill of [...diskList, ...domList]) {
          if (!seen.has(skill) && out.length < MAX_TRACKED_SKILLS) {
            seen.add(skill)
            out.push(skill)
          }
        }
        return out
      }
      const mergeRecipeList = (diskList, domList) => {
        const out = []
        const seen = new Set()
        for (const recipe of [...diskList, ...domList]) {
          if (recipe?.id && !seen.has(recipe.id) && out.length < MAX_RECIPES) {
            seen.add(recipe.id)
            out.push(recipe)
          }
        }
        return out
      }
      const mergedPrefs = {
        pinned: mergeSkillList(diskPrefs.pinned, domainPrefs.pinned),
        sticky: mergeSkillList(diskPrefs.sticky, domainPrefs.sticky),
        muted: mergeSkillList(diskPrefs.muted, domainPrefs.muted),
        recipes: mergeRecipeList(diskPrefs.recipes, domainPrefs.recipes),
      }
      await writeFileAtomic(canonicalFilePath, serializeCheatSheetYaml(mergedPrefs), { echoSuppressor })
      const verifyText = await readFile(canonicalFilePath, 'utf8')
      const verify = validateCheatSheetText(canonicalFilePath, verifyText)
      if (!verify.ok) {
        throw new Error(`Migration verification failed for ${FILE_NAME}: ${verify.error.hint}`)
      }
      const marker = `${JSON.stringify({
        version: 1,
        migratedAt: new Date().toISOString(),
        sourceDomain: 'cheat_sheet',
        itemCount: verify.meta.pinned.length + verify.meta.sticky.length + verify.meta.muted.length + verify.meta.recipes.length,
      }, null, 2)}\n`
      await writeFileAtomic(migratedPath, marker, { readOnly: true, echoSuppressor })
      await clearErrorSidecar()
      resolvedPrefs = verify.meta
    } else if (diskText !== null) {
      const diskCheck = validateCheatSheetText(canonicalFilePath, diskText)
      if (diskCheck.ok) {
        await clearErrorSidecar()
        await writeFileAtomic(canonicalFilePath, diskCheck.normalizedText, {
          echoSuppressor,
          skipIfUnchanged: true,
        })
        resolvedPrefs = diskCheck.meta
      } else {
        await writeErrorSidecar(diskCheck.error)
        resolvedPrefs = domainPrefs
      }
    } else {
      resolvedPrefs = hasMigratedMarker ? { pinned: [], sticky: [], muted: [], recipes: [] } : domainPrefs
      await writeFileAtomic(canonicalFilePath, serializeCheatSheetYaml(resolvedPrefs), { echoSuppressor })
      await clearErrorSidecar()
    }

    await syncUsageMirror(domainState)
    if (closed) return resolvedPrefs
    initialized = true
    mountRev += 1

    if (bus && typeof bus.registerMount === 'function') {
      unregisterMount = bus.registerMount({
        id: MOUNT_ID,
        plugin: PLUGIN_NAME,
        scope: 'global-rw',
        root: canonicalFilePath,
        mode: 'rw',
        schemaFile: join(canonicalPrefsDir, SCHEMA_FILE_NAME),
        summary: 'Skill hub preferences (pinned, sticky, muted, workflow recipes) in cheat-sheet.yaml',
        validateWrite,
        commitWrite,
      })
    }
    startWatcher()
    return resolvedPrefs
  }

  const syncPrefsToDisk = async prefs => {
    if (closed || !initialized) return
    await writePrefsYaml(prefs)
    await clearErrorSidecar()
    mountRev += 1
    bus?.emitChange?.({ mount: MOUNT_ID, rev: mountRev, path: canonicalFilePath })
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
  }

  return {
    init,
    syncPrefsToDisk,
    syncPinnedToDisk: pinned => syncPrefsToDisk({ ...extractPrefs(getState?.()), pinned }),
    syncUsageMirror,
    validateWrite,
    commitWrite,
    dispose,
    getFilePath: () => canonicalFilePath,
    getUsageMirrorPath: () => usageMirrorPath,
  }
}
