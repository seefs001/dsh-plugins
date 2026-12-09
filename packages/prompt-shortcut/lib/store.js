import { watch } from 'node:fs'
import { mkdir, readdir, readFile, realpath, unlink } from 'node:fs/promises'
import { basename, join, relative, sep } from 'node:path'
import {
  assertRealpathWithin,
  createEchoSuppressor,
  getDshHomeDir,
  hasNulByte,
  isProtectedReadOnlyPath,
  sha256,
  writeFileAtomic,
} from './dsh-fs.js'

export const MAX_ITEMS = 200
export const MAX_ID = 64
export const MAX_TITLE = 120
export const MAX_BODY = 16_000
export const MAX_BODY_BYTES = 256 * 1024
export const SAFE_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/
export const META_FILENAME = '_meta.yaml'
export const SCHEMA_FILENAME = '_SCHEMA.md'
export const MIGRATED_FILENAME = '.migrated.json'

const WATCH_DEBOUNCE_MS = 120
const RESERVED_WIN_RE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i
const YAML_SPECIAL_START_RE = /^[-?:,[\]{}#&*!|>'"%@`~]/
const YAML_BOOL_NULL_RE = /^(?:true|false|null|yes|no|on|off|~|\.inf|-\.inf|\.nan)$/i
const YAML_NUM_RE = /^[+-]?(?:0|[1-9]\d*|0x[0-9a-fA-F]+|0o[0-7]+)(?:\.\d+)?(?:[eE][+-]?\d+)?$/
const SNIPPET_ALLOWED_KEYS = ['rev', 'id', 'title', 'pinnedAt', 'usedAt']
const SNIPPET_KEY_SET = new Set(SNIPPET_ALLOWED_KEYS)
const META_ALLOWED_KEYS = ['sampleHidden', 'order']
const META_KEY_SET = new Set(META_ALLOWED_KEYS)

export const SCHEMA_MD = [
  '# snippets/_SCHEMA.md (read-only)',
  '',
  'Layout:',
  '- `_meta.yaml` [rw] - `{ sampleHidden: boolean, order: ["<safeId>", ...] }`',
  '- `<safeId>.md` [rw] - prompt shortcut item (`safeId`: `^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$`, max 200 items, body max 16,000 chars / 256 KiB)',
  '',
  'Snippet template:',
  '```markdown',
  '---',
  'rev: 1',
  'id: pr-review-checklist',
  'title: PR Review Checklist',
  'pinnedAt: 1765159000000',
  'usedAt: 1765159500000',
  '---',
  '',
  'Full prompt shortcut body in Markdown or plain text.',
  '```',
  '',
  'Rules:',
  '- `title <= 120` chars; `pinnedAt` and `usedAt` are epoch milliseconds or `0` (drives Pinned / Recent / Mine grouping in UI).',
  '- Legacy IDs containing path separators or unsafe characters are mapped deterministically to a safe filename while preserving logical `id` in frontmatter.',
  '',
].join('\n')

export const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v)

export function normalizeItem(raw) {
  if (!isRecord(raw)) return null
  const id = typeof raw.id === 'string' ? raw.id.replace(/[\r\n]/g, '').replaceAll('\0', '').trim().slice(0, MAX_ID) : ''
  const body = typeof raw.body === 'string' ? raw.body.replace(/\r\n?/g, '\n').slice(0, MAX_BODY) : ''
  if (!id || !body.trim()) return null
  const rawTitle = typeof raw.title === 'string' ? raw.title.replace(/[\r\n]/g, ' ').replaceAll('\0', '').trim() : ''
  const fallbackTitle = body.trim().split('\n', 1)[0].replaceAll('\0', '').trim()
  const title = (rawTitle || fallbackTitle).slice(0, MAX_TITLE)
  if (!title) return null
  const pinnedAt = Number.isSafeInteger(raw.pinnedAt) && raw.pinnedAt > 0 ? raw.pinnedAt : 0
  const usedAt = Number.isSafeInteger(raw.usedAt) && raw.usedAt > 0 ? raw.usedAt : 0
  return { id, title, body, pinnedAt, usedAt }
}

export function normalizeState(raw) {
  const s = isRecord(raw) ? raw : {}
  const seen = new Set()
  const items = []
  for (const entry of Array.isArray(s.items) ? s.items : []) {
    const clean = normalizeItem(entry)
    if (!clean || seen.has(clean.id)) continue
    seen.add(clean.id)
    items.push(clean)
    if (items.length >= MAX_ITEMS) break
  }
  return {
    version: 1,
    items,
    sampleHidden: s.sampleHidden === true,
  }
}

export function isValidSafeId(value) {
  if (typeof value !== 'string' || !value || hasNulByte(value)) return false
  if (!SAFE_ID_RE.test(value)) return false
  if (/\.conflict$/i.test(value) || /\.error$/i.test(value)) return false
  if (RESERVED_WIN_RE.test(value)) return false
  return true
}

export function toSafeId(logicalId) {
  const id = typeof logicalId === 'string' ? logicalId.trim() : ''
  if (!id) throw new Error('Snippet id must be a non-empty string')
  if (isValidSafeId(id)) return id
  const hash = sha256(id).slice(0, 8)
  let stem = id
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/\.conflict$/i, '')
    .replace(/\.error$/i, '')
    .replace(/^[^a-zA-Z0-9]+/, '')
    .replace(/[-._]+$/, '')
  if (!stem || RESERVED_WIN_RE.test(stem)) stem = 'snippet'
  const maxStem = MAX_ID - 1 - hash.length
  if (stem.length > maxStem) {
    stem = stem.slice(0, maxStem).replace(/[-._]+$/, '') || 'snippet'
  }
  return `${stem}-${hash}`
}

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

export function serializeSnippetFile(item, rev) {
  return [
    '---',
    `rev: ${rev}`,
    `id: ${formatYamlString(item.id)}`,
    `title: ${formatYamlString(item.title)}`,
    `pinnedAt: ${item.pinnedAt}`,
    `usedAt: ${item.usedAt}`,
    '---',
    '',
    `${item.body}\n`,
  ].join('\n')
}

export function serializeMetaYaml(sampleHidden, order) {
  const lines = [`sampleHidden: ${sampleHidden ? 'true' : 'false'}`]
  if (order.length === 0) {
    lines.push('order: []')
  } else {
    lines.push('order:')
    for (const safeId of order) {
      lines.push(`  - ${formatYamlString(safeId)}`)
    }
  }
  return `${lines.join('\n')}\n`
}

function parseDoubleQuoted(raw) {
  let out = ''
  let i = 1
  while (i < raw.length) {
    const ch = raw[i]
    if (ch === '"') {
      const tail = raw.slice(i + 1).trim()
      if (tail && !tail.startsWith('#')) throw new Error('Unexpected trailing characters after double-quoted string')
      return out
    }
    if (ch === '\\') {
      i += 1
      if (i >= raw.length) throw new Error('Unterminated escape sequence in double-quoted string')
      const esc = raw[i]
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
      else if (esc === 'x') {
        const hex = raw.slice(i + 1, i + 3)
        if (!/^[0-9a-fA-F]{2}$/.test(hex)) throw new Error('Invalid \\x escape in string')
        out += String.fromCharCode(parseInt(hex, 16))
        i += 2
      } else if (esc === 'u') {
        const hex = raw.slice(i + 1, i + 5)
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new Error('Invalid \\u escape in string')
        out += String.fromCharCode(parseInt(hex, 16))
        i += 4
      } else if (esc === 'U') {
        const hex = raw.slice(i + 1, i + 9)
        if (!/^[0-9a-fA-F]{8}$/.test(hex)) throw new Error('Invalid \\U escape in string')
        out += String.fromCodePoint(parseInt(hex, 16))
        i += 8
      } else {
        throw new Error(`Unsupported escape sequence \\${esc}`)
      }
      i += 1
      continue
    }
    out += ch
    i += 1
  }
  throw new Error('Unterminated double-quoted string')
}

function parseSingleQuoted(raw) {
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
      const tail = raw.slice(i + 1).trim()
      if (tail && !tail.startsWith('#')) throw new Error('Unexpected trailing characters after single-quoted string')
      return out
    }
    out += ch
    i += 1
  }
  throw new Error('Unterminated single-quoted string')
}

function stripInlineComment(raw) {
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i] === '#' && (i === 0 || raw[i - 1] === ' ' || raw[i - 1] === '\t')) {
      return raw.slice(0, i).trimEnd()
    }
  }
  return raw.trimEnd()
}

function parseFlowArray(raw) {
  let inSingle = false
  let inDouble = false
  let escaped = false
  let closeIdx = -1
  for (let i = 1; i < raw.length; i += 1) {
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
    else if (ch === '[' || ch === '{') throw new Error('Nested flow collections are not allowed')
    else if (ch === ']') {
      closeIdx = i
      break
    }
  }
  if (closeIdx < 0) throw new Error('Unterminated flow sequence')
  const tail = raw.slice(closeIdx + 1).trim()
  if (tail && !tail.startsWith('#')) throw new Error('Unexpected trailing characters after flow sequence')
  const inner = raw.slice(1, closeIdx).trim()
  if (!inner) return []
  const parts = []
  let start = 0
  inSingle = false
  inDouble = false
  escaped = false
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i]
    if (inDouble) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inDouble = false
      continue
    }
    if (inSingle) {
      if (ch === "'") {
        if (inner[i + 1] === "'") i += 1
        else inSingle = false
      }
      continue
    }
    if (ch === '"') inDouble = true
    else if (ch === "'") inSingle = true
    else if (ch === ',') {
      parts.push(inner.slice(start, i))
      start = i + 1
    }
  }
  parts.push(inner.slice(start))
  const result = []
  for (let idx = 0; idx < parts.length; idx += 1) {
    const token = parts[idx].trim()
    if (!token) {
      if (idx === parts.length - 1) continue
      throw new Error('Empty item in flow sequence')
    }
    result.push(parseYamlScalar(token))
  }
  return result
}

function parseYamlScalar(raw) {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  if (trimmed.startsWith('"')) return parseDoubleQuoted(trimmed)
  if (trimmed.startsWith("'")) return parseSingleQuoted(trimmed)
  if (trimmed.startsWith('[')) return parseFlowArray(trimmed)
  if (trimmed.startsWith('{')) throw new Error('Nested flow mappings are not supported')
  const plain = stripInlineComment(trimmed)
  if (!plain) return undefined
  if (plain === 'true') return true
  if (plain === 'false') return false
  if (plain === 'null' || plain === '~') return null
  if (/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(plain)) {
    const num = Number(plain)
    if (Number.isFinite(num)) return num
  }
  return plain
}

function parseSimpleYamlMap(yamlText, startLine = 1) {
  const clean = yamlText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const trimmedAll = clean.trim()
  if (trimmedAll.startsWith('{') && trimmedAll.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmedAll)
      if (!isRecord(parsed)) {
        return { ok: false, line: startLine, message: 'YAML root must be a key-value mapping.' }
      }
      const lineByKey = new Map()
      for (const k of Object.keys(parsed)) lineByKey.set(k, startLine)
      return { ok: true, data: parsed, lineByKey }
    } catch (error) {
      return { ok: false, line: startLine, message: error instanceof Error ? error.message : 'Invalid YAML mapping.' }
    }
  }

  const lines = clean.split('\n')
  const data = {}
  const lineByKey = new Map()
  let currentListKey = null

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = startLine + i
    const rawLine = lines[i]
    if (!rawLine.trim() || rawLine.trimStart().startsWith('#')) continue
    if (rawLine.startsWith('\t')) {
      return { ok: false, line: lineNo, message: 'Tabs are not allowed for YAML indentation.' }
    }
    const indent = rawLine.length - rawLine.trimStart().length
    const content = rawLine.slice(indent)

    if (indent > 0 || (content.startsWith('- ') || content === '-')) {
      if (!currentListKey) {
        return { ok: false, line: lineNo, message: 'Unexpected indentation or sequence item without a parent key.' }
      }
      if (content !== '-' && !content.startsWith('- ')) {
        return { ok: false, line: lineNo, message: 'Expected a YAML sequence item starting with "- ".' }
      }
      if (!Array.isArray(data[currentListKey])) data[currentListKey] = []
      const itemRaw = content.slice(1).trim()
      try {
        const val = parseYamlScalar(itemRaw)
        data[currentListKey].push(val === undefined ? '' : val)
      } catch (error) {
        return { ok: false, line: lineNo, message: error instanceof Error ? error.message : 'Invalid YAML sequence value.' }
      }
      continue
    }

    currentListKey = null
    const match = /^([A-Za-z_][A-Za-z0-9_-]*)[ \t]*:(.*)$/.exec(content)
    if (!match) {
      return { ok: false, line: lineNo, message: 'Invalid YAML line; expected "key: value".' }
    }
    const key = match[1]
    if (Object.hasOwn(data, key)) {
      return { ok: false, line: lineNo, message: `Duplicate YAML key "${key}".` }
    }
    lineByKey.set(key, lineNo)
    const rest = match[2].trim()
    if (!rest || rest.startsWith('#')) {
      data[key] = undefined
      currentListKey = key
      continue
    }
    try {
      data[key] = parseYamlScalar(rest)
    } catch (error) {
      return { ok: false, line: lineNo, message: error instanceof Error ? error.message : `Invalid YAML value for "${key}".` }
    }
  }

  return { ok: true, data, lineByKey }
}

export function parseSnippetText(rawText) {
  if (typeof rawText !== 'string') {
    return { ok: false, line: 1, message: 'Snippet content must be UTF-8 text.' }
  }
  const normalized = rawText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  if (!/^---[ \t]*$/.test(lines[0] ?? '')) {
    return { ok: false, line: 1, message: 'Missing opening --- YAML frontmatter delimiter.' }
  }
  let closeIdx = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (/^(?:---|\.\.\.)[ \t]*$/.test(lines[i])) {
      closeIdx = i
      break
    }
  }
  if (closeIdx < 0) {
    return { ok: false, line: 1, message: 'Missing closing --- YAML frontmatter delimiter.' }
  }
  const fmText = lines.slice(1, closeIdx).join('\n')
  const fm = parseSimpleYamlMap(fmText, 2)
  if (!fm.ok) return fm

  const bodyLines = lines.slice(closeIdx + 1)
  if (bodyLines.length > 0 && bodyLines[0] === '') {
    bodyLines.shift()
  }
  if (normalized.endsWith('\n') && bodyLines.length > 0 && bodyLines[bodyLines.length - 1] === '') {
    bodyLines.pop()
  }
  const body = bodyLines.join('\n')
  return { ok: true, frontmatter: fm.data, lineByKey: fm.lineByKey, body }
}

function makeError(path, code, extra = {}) {
  return {
    ok: false,
    error: {
      code,
      path,
      ...extra,
    },
  }
}

function itemsEqual(a, b) {
  if (a.sampleHidden !== b.sampleHidden || a.items.length !== b.items.length) return false
  for (let i = 0; i < a.items.length; i += 1) {
    const x = a.items[i]
    const y = b.items[i]
    if (x.id !== y.id || x.title !== y.title || x.body !== y.body || x.pinnedAt !== y.pinnedAt || x.usedAt !== y.usedAt) {
      return false
    }
  }
  return true
}

function extractBeforeRev(beforeText) {
  if (typeof beforeText !== 'string' || !beforeText) return null
  const parsed = parseSnippetText(beforeText)
  if (!parsed.ok) return null
  const rev = parsed.frontmatter.rev
  return Number.isSafeInteger(rev) && rev >= 1 ? rev : null
}

function reorderItemsBySafeIds(items, order) {
  const bySafeId = new Map()
  for (const item of items) {
    bySafeId.set(toSafeId(item.id), item)
  }
  const next = []
  const placed = new Set()
  for (const safeId of order) {
    const item = bySafeId.get(safeId)
    if (item && !placed.has(safeId)) {
      placed.add(safeId)
      next.push(item)
    }
  }
  for (const item of items) {
    const safeId = toSafeId(item.id)
    if (!placed.has(safeId)) {
      placed.add(safeId)
      next.push(item)
    }
  }
  return next.slice(0, MAX_ITEMS)
}

export function createSnippetStore({ bus, logger, rootDir } = {}) {
  const configuredRoot = rootDir || join(getDshHomeDir(), 'fs', 'snippets')
  const echoSuppressor = createEchoSuppressor(5000)
  const revBySafeId = new Map()
  const pendingFiles = new Set()

  let canonicalRoot = configuredRoot
  let domainRef = null
  let state = { version: 1, items: [], sampleHidden: false }
  let storeRev = 0
  let closed = false
  let initialized = false
  let tail = Promise.resolve()
  let watcher = null
  let watchTimer = null
  let pendingFullScan = false
  let unregisterMount = null

  const findExistingBySafeId = safeId => state.items.find(item => toSafeId(item.id) === safeId) ?? null

  const errorSidecarPath = stem => join(canonicalRoot, `${stem}.error.json`)
  const conflictSidecarPath = stem => join(canonicalRoot, `${stem}.conflict.md`)

  const writeErrorSidecar = async (stem, error) => {
    const target = await assertRealpathWithin(canonicalRoot, errorSidecarPath(stem))
    const payload = `${JSON.stringify({ ok: false, ...error }, null, 2)}\n`
    await writeFileAtomic(target, payload, { echoSuppressor })
  }

  const clearErrorSidecar = async stem => {
    const target = await assertRealpathWithin(canonicalRoot, errorSidecarPath(stem))
    await unlink(target).catch(() => {})
  }

  const persistDomain = async nextState => {
    if (!domainRef || closed) return
    const current = domainRef.global.get()
    if (!itemsEqual(current, nextState)) {
      await domainRef.global.set(nextState)
    }
  }

  const validateMetaContent = (canonicalPath, afterText) => {
    if (typeof afterText !== 'string') {
      return makeError(canonicalPath, 'invalid_yaml', {
        field: 'meta',
        got: typeof afterText,
        allowed: ['YAML mapping with sampleHidden and order'],
        hint: 'Provide valid UTF-8 YAML for _meta.yaml.',
      })
    }
    const totalBytes = Buffer.byteLength(afterText, 'utf8')
    if (totalBytes > MAX_BODY_BYTES) {
      return makeError(canonicalPath, 'size_limit_exceeded', {
        field: 'meta',
        got: totalBytes,
        allowed: `<= ${MAX_BODY_BYTES} bytes`,
        hint: '_meta.yaml must not exceed 256 KiB.',
      })
    }
    const parsed = parseSimpleYamlMap(afterText, 1)
    if (!parsed.ok) {
      return makeError(canonicalPath, 'invalid_yaml', {
        line: parsed.line,
        field: 'meta',
        got: parsed.message,
        allowed: ['YAML mapping with sampleHidden and order'],
        hint: 'Fix YAML syntax in _meta.yaml (keys: sampleHidden, order).',
      })
    }
    const { data, lineByKey } = parsed
    for (const key of Object.keys(data)) {
      if (!META_KEY_SET.has(key)) {
        return makeError(canonicalPath, 'invalid_field', {
          line: lineByKey.get(key),
          field: key,
          got: data[key],
          allowed: META_ALLOWED_KEYS,
          hint: 'Only sampleHidden and order are allowed in _meta.yaml.',
        })
      }
    }
    if (data.sampleHidden === undefined) {
      return makeError(canonicalPath, 'missing_field', {
        field: 'sampleHidden',
        got: null,
        allowed: [true, false],
        hint: 'Set sampleHidden to boolean true or false in _meta.yaml.',
      })
    }
    if (typeof data.sampleHidden !== 'boolean') {
      return makeError(canonicalPath, 'invalid_field', {
        line: lineByKey.get('sampleHidden'),
        field: 'sampleHidden',
        got: data.sampleHidden,
        allowed: [true, false],
        hint: 'sampleHidden must be boolean true or false.',
      })
    }
    if (data.order === undefined) {
      return makeError(canonicalPath, 'missing_field', {
        field: 'order',
        got: null,
        allowed: ['YAML list of <safeId> strings (or [])'],
        hint: 'Set order to a YAML list of snippet safeIds (or []).',
      })
    }
    if (!Array.isArray(data.order)) {
      return makeError(canonicalPath, 'invalid_field', {
        line: lineByKey.get('order'),
        field: 'order',
        got: data.order,
        allowed: ['YAML list of <safeId> strings (or [])'],
        hint: 'order must be a YAML list of snippet safeIds.',
      })
    }
    if (data.order.length > MAX_ITEMS) {
      return makeError(canonicalPath, 'size_limit_exceeded', {
        line: lineByKey.get('order'),
        field: 'order',
        got: data.order.length,
        allowed: `0..${MAX_ITEMS}`,
        hint: `At most ${MAX_ITEMS} items are allowed in order.`,
      })
    }
    const cleanOrder = []
    const seen = new Set()
    for (const entry of data.order) {
      if (typeof entry !== 'string' || !isValidSafeId(entry)) {
        return makeError(canonicalPath, 'invalid_id', {
          line: lineByKey.get('order'),
          field: 'order',
          got: entry,
          allowed: ['^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$'],
          hint: 'Each entry in order must be a valid snippet safeId.',
        })
      }
      if (!seen.has(entry)) {
        seen.add(entry)
        cleanOrder.push(entry)
      }
    }
    const reordered = reorderItemsBySafeIds(state.items, cleanOrder)
    const canonicalOrder = reordered.map(item => toSafeId(item.id))
    const normalizedText = serializeMetaYaml(data.sampleHidden, canonicalOrder)
    return {
      ok: true,
      normalizedText,
      canonicalPath,
      meta: {
        kind: 'meta',
        sampleHidden: data.sampleHidden,
        order: cleanOrder,
      },
      receipt: {
        kind: 'meta',
        sampleHidden: data.sampleHidden,
        count: canonicalOrder.length,
      },
    }
  }

  const validateSnippetContent = (canonicalPath, stem, afterText, beforeText = null, options = {}) => {
    const allowAnyRev = options.allowAnyRev === true
    if (!isValidSafeId(stem)) {
      return makeError(canonicalPath, 'invalid_id', {
        field: 'path',
        got: stem,
        allowed: ['^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$'],
        hint: 'Snippet filename must be <safeId>.md matching ^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$.',
      })
    }
    if (typeof afterText !== 'string') {
      return makeError(canonicalPath, 'invalid_yaml', {
        line: 1,
        field: 'frontmatter',
        got: typeof afterText,
        allowed: ['UTF-8 Markdown with YAML frontmatter'],
        hint: 'Snippet content must be UTF-8 text.',
      })
    }
    const totalBytes = Buffer.byteLength(afterText, 'utf8')
    if (totalBytes > MAX_BODY_BYTES + 4096) {
      return makeError(canonicalPath, 'size_limit_exceeded', {
        field: 'body',
        got: totalBytes,
        allowed: `<= ${MAX_BODY_BYTES} bytes`,
        hint: 'Snippet file exceeds the 256 KiB limit.',
      })
    }
    const parsed = parseSnippetText(afterText)
    if (!parsed.ok) {
      return makeError(canonicalPath, 'invalid_yaml', {
        line: parsed.line,
        field: 'frontmatter',
        got: parsed.message,
        allowed: ['YAML frontmatter delimited by --- with keys rev, id, title, pinnedAt, usedAt'],
        hint: 'Fix YAML frontmatter syntax (see snippets/_SCHEMA.md).',
      })
    }
    const { frontmatter: fm, lineByKey, body } = parsed
    for (const key of Object.keys(fm)) {
      if (!SNIPPET_KEY_SET.has(key)) {
        return makeError(canonicalPath, 'invalid_field', {
          line: lineByKey.get(key),
          field: key,
          got: fm[key],
          allowed: SNIPPET_ALLOWED_KEYS,
          hint: 'Allowed snippet frontmatter keys are rev, id, title, pinnedAt, and usedAt.',
        })
      }
    }

    const existing = allowAnyRev ? null : findExistingBySafeId(stem)
    const currentRev = existing ? (revBySafeId.get(stem) ?? 1) : 0
    let nextRev = 1

    if (allowAnyRev) {
      if (fm.rev !== undefined) {
        if (typeof fm.rev !== 'number' || !Number.isSafeInteger(fm.rev) || fm.rev < 1) {
          return makeError(canonicalPath, 'invalid_field', {
            line: lineByKey.get('rev'),
            field: 'rev',
            got: fm.rev,
            allowed: ['positive integer >= 1'],
            hint: 'rev must be a positive integer.',
          })
        }
        nextRev = fm.rev
      }
    } else if (existing) {
      if (fm.rev === undefined || fm.rev === null) {
        return makeError(canonicalPath, 'rev_conflict', {
          line: 1,
          field: 'rev',
          got: null,
          allowed: [currentRev],
          currentRev,
          hint: `Keep rev: ${currentRev} unchanged in frontmatter; the host increments it on accept.`,
        })
      }
      if (typeof fm.rev !== 'number' || !Number.isSafeInteger(fm.rev) || fm.rev < 1) {
        return makeError(canonicalPath, 'invalid_field', {
          line: lineByKey.get('rev'),
          field: 'rev',
          got: fm.rev,
          allowed: [currentRev],
          hint: `rev must be positive integer ${currentRev} (keep unchanged on edit).`,
        })
      }
      if (fm.rev !== currentRev) {
        return makeError(canonicalPath, 'rev_conflict', {
          line: lineByKey.get('rev'),
          field: 'rev',
          got: fm.rev,
          allowed: [currentRev],
          currentRev,
          hint: `Stale rev ${fm.rev}; current rev is ${currentRev}. Re-read the file and retry with rev: ${currentRev}.`,
        })
      }
      const beforeRev = extractBeforeRev(beforeText)
      if (beforeRev !== null && beforeRev !== currentRev) {
        return makeError(canonicalPath, 'rev_conflict', {
          line: lineByKey.get('rev'),
          field: 'rev',
          got: beforeRev,
          allowed: [currentRev],
          currentRev,
          hint: `File changed concurrently (current rev is ${currentRev}). Re-read the file and retry.`,
        })
      }
      nextRev = currentRev + 1
    } else {
      if (state.items.length >= MAX_ITEMS) {
        return makeError(canonicalPath, 'size_limit_exceeded', {
          field: 'items',
          got: state.items.length + 1,
          allowed: `1..${MAX_ITEMS}`,
          hint: `Maximum ${MAX_ITEMS} snippets reached. Delete an existing snippet first.`,
        })
      }
      if (fm.rev !== undefined) {
        if (typeof fm.rev !== 'number' || !Number.isSafeInteger(fm.rev) || fm.rev < 1) {
          return makeError(canonicalPath, 'invalid_field', {
            line: lineByKey.get('rev'),
            field: 'rev',
            got: fm.rev,
            allowed: [1],
            hint: 'New snippet files should omit rev or set rev: 1.',
          })
        }
        if (fm.rev !== 1) {
          return makeError(canonicalPath, 'rev_conflict', {
            line: lineByKey.get('rev'),
            field: 'rev',
            got: fm.rev,
            allowed: [1],
            currentRev: 0,
            hint: 'New snippet files should omit rev or set rev: 1.',
          })
        }
      }
      nextRev = 1
    }

    if (fm.id === undefined || fm.id === null || fm.id === '') {
      return makeError(canonicalPath, 'missing_field', {
        line: lineByKey.get('id'),
        field: 'id',
        got: fm.id ?? null,
        allowed: [existing ? existing.id : stem],
        hint: `Set frontmatter id (for example: id: ${existing ? existing.id : stem}).`,
      })
    }
    if (typeof fm.id !== 'string') {
      return makeError(canonicalPath, 'invalid_field', {
        line: lineByKey.get('id'),
        field: 'id',
        got: fm.id,
        allowed: [existing ? existing.id : stem],
        hint: 'id must be a non-empty string.',
      })
    }
    const id = fm.id.trim()
    if (!id) {
      return makeError(canonicalPath, 'missing_field', {
        line: lineByKey.get('id'),
        field: 'id',
        got: fm.id,
        allowed: [existing ? existing.id : stem],
        hint: 'id must be a non-empty string.',
      })
    }
    if (hasNulByte(id) || /[\r\n]/.test(id)) {
      return makeError(canonicalPath, 'invalid_id', {
        line: lineByKey.get('id'),
        field: 'id',
        got: id,
        allowed: [existing ? existing.id : stem],
        hint: 'id must not contain control characters or newlines.',
      })
    }
    if (id.length > MAX_ID) {
      return makeError(canonicalPath, 'size_limit_exceeded', {
        line: lineByKey.get('id'),
        field: 'id',
        got: id.length,
        allowed: `1..${MAX_ID}`,
        hint: `id must be at most ${MAX_ID} characters.`,
      })
    }
    const mappedSafeId = toSafeId(id)
    if (mappedSafeId !== stem) {
      return makeError(canonicalPath, 'invalid_id', {
        line: lineByKey.get('id'),
        field: 'id',
        got: id,
        allowed: [existing ? existing.id : stem],
        hint: `Frontmatter id "${id}" maps to "${mappedSafeId}.md", not "${stem}.md". Set id: ${stem} or write to ${mappedSafeId}.md.`,
      })
    }
    if (existing && existing.id !== id) {
      return makeError(canonicalPath, 'invalid_id', {
        line: lineByKey.get('id'),
        field: 'id',
        got: id,
        allowed: [existing.id],
        hint: `Keep existing logical id "${existing.id}" unchanged; create a new file for a new id.`,
      })
    }

    if (fm.title === undefined || fm.title === null || fm.title === '') {
      return makeError(canonicalPath, 'missing_field', {
        line: lineByKey.get('title'),
        field: 'title',
        got: fm.title ?? null,
        allowed: [`non-empty string (<= ${MAX_TITLE} chars)`],
        hint: `Provide a non-empty title (at most ${MAX_TITLE} characters).`,
      })
    }
    if (typeof fm.title !== 'string') {
      return makeError(canonicalPath, 'invalid_field', {
        line: lineByKey.get('title'),
        field: 'title',
        got: fm.title,
        allowed: [`non-empty string (<= ${MAX_TITLE} chars)`],
        hint: 'title must be a string.',
      })
    }
    const title = fm.title.trim()
    if (!title) {
      return makeError(canonicalPath, 'missing_field', {
        line: lineByKey.get('title'),
        field: 'title',
        got: fm.title,
        allowed: [`non-empty string (<= ${MAX_TITLE} chars)`],
        hint: 'title must not be blank.',
      })
    }
    if (hasNulByte(title) || /[\r\n]/.test(title)) {
      return makeError(canonicalPath, 'invalid_field', {
        line: lineByKey.get('title'),
        field: 'title',
        got: title,
        allowed: [`single-line string (<= ${MAX_TITLE} chars)`],
        hint: 'title must be a single line without control characters.',
      })
    }
    if (title.length > MAX_TITLE) {
      return makeError(canonicalPath, 'size_limit_exceeded', {
        line: lineByKey.get('title'),
        field: 'title',
        got: title.length,
        allowed: `1..${MAX_TITLE}`,
        hint: `title must be at most ${MAX_TITLE} characters.`,
      })
    }

    let pinnedAt = 0
    if (fm.pinnedAt !== undefined) {
      if (typeof fm.pinnedAt !== 'number' || !Number.isSafeInteger(fm.pinnedAt) || fm.pinnedAt < 0) {
        return makeError(canonicalPath, 'invalid_field', {
          line: lineByKey.get('pinnedAt'),
          field: 'pinnedAt',
          got: fm.pinnedAt,
          allowed: ['integer >= 0 (epoch ms or 0)'],
          hint: 'Set pinnedAt to epoch milliseconds (integer >= 0) or 0.',
        })
      }
      pinnedAt = fm.pinnedAt
    }

    let usedAt = 0
    if (fm.usedAt !== undefined) {
      if (typeof fm.usedAt !== 'number' || !Number.isSafeInteger(fm.usedAt) || fm.usedAt < 0) {
        return makeError(canonicalPath, 'invalid_field', {
          line: lineByKey.get('usedAt'),
          field: 'usedAt',
          got: fm.usedAt,
          allowed: ['integer >= 0 (epoch ms or 0)'],
          hint: 'Set usedAt to epoch milliseconds (integer >= 0) or 0.',
        })
      }
      usedAt = fm.usedAt
    }

    if (!body.trim()) {
      return makeError(canonicalPath, 'missing_field', {
        field: 'body',
        got: '',
        allowed: [`non-empty text (<= ${MAX_BODY} chars / 256 KiB)`],
        hint: 'Snippet body must not be empty.',
      })
    }
    if (body.length > MAX_BODY) {
      return makeError(canonicalPath, 'size_limit_exceeded', {
        field: 'body',
        got: body.length,
        allowed: `1..${MAX_BODY} chars`,
        hint: `Snippet body must be at most ${MAX_BODY} characters.`,
      })
    }
    const bodyBytes = Buffer.byteLength(body, 'utf8')
    if (bodyBytes > MAX_BODY_BYTES) {
      return makeError(canonicalPath, 'size_limit_exceeded', {
        field: 'body',
        got: bodyBytes,
        allowed: `<= ${MAX_BODY_BYTES} bytes`,
        hint: 'Snippet body must be at most 256 KiB.',
      })
    }

    const item = { id, title, body, pinnedAt, usedAt }
    const normalizedText = serializeSnippetFile(item, nextRev)
    return {
      ok: true,
      normalizedText,
      canonicalPath,
      meta: {
        kind: 'snippet',
        safeId: stem,
        item,
        baseRev: existing ? currentRev : 0,
        rev: nextRev,
        isNew: !existing,
      },
      receipt: {
        id: item.id,
        safeId: stem,
        rev: nextRev,
      },
    }
  }

  const validatePathAndContent = async ({ path: rawPath, canonicalPath: inputCanonical, beforeText, afterText }) => {
    const candidate = inputCanonical || rawPath
    if (typeof candidate !== 'string' || !candidate || hasNulByte(candidate)) {
      return makeError(String(candidate ?? ''), 'invalid_id', {
        field: 'path',
        got: candidate ?? null,
        allowed: [META_FILENAME, '<safeId>.md'],
        hint: 'Target path is invalid.',
      })
    }
    let resolved
    try {
      resolved = await assertRealpathWithin(canonicalRoot, candidate)
    } catch {
      return makeError(candidate, 'invalid_id', {
        field: 'path',
        got: candidate,
        allowed: [META_FILENAME, '<safeId>.md'],
        hint: 'Path must stay within the snippets directory.',
      })
    }
    if (isProtectedReadOnlyPath(resolved)) {
      return makeError(resolved, 'read_only_path', {
        field: 'path',
        got: basename(resolved),
        allowed: [META_FILENAME, '<safeId>.md'],
        hint: 'This file is host-authoritative read-only and cannot be edited by an agent.',
      })
    }
    const rel = relative(canonicalRoot, resolved)
    if (!rel || rel.includes(sep) || rel.includes('/') || rel.includes('\\')) {
      return makeError(resolved, 'invalid_id', {
        field: 'path',
        got: rel,
        allowed: [META_FILENAME, '<safeId>.md'],
        hint: 'Files must live directly under snippets/ as _meta.yaml or <safeId>.md.',
      })
    }
    if (rel === META_FILENAME) {
      return validateMetaContent(resolved, afterText)
    }
    if (rel.endsWith('.md')) {
      const stem = rel.slice(0, -3)
      return validateSnippetContent(resolved, stem, afterText, beforeText)
    }
    return makeError(resolved, 'invalid_id', {
      field: 'path',
      got: rel,
      allowed: [META_FILENAME, '<safeId>.md'],
      hint: 'Only _meta.yaml and <safeId>.md files are allowed under snippets/.',
    })
  }

  const writeMetaFile = async nextState => {
    const metaPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, META_FILENAME))
    const order = nextState.items.map(item => toSafeId(item.id))
    const content = serializeMetaYaml(nextState.sampleHidden, order)
    await writeFileAtomic(metaPath, content, { echoSuppressor, skipIfUnchanged: true })
  }

  const syncDiffToDisk = async (prevState, nextState) => {
    const prevById = new Map(prevState.items.map(item => [item.id, item]))
    const nextById = new Map(nextState.items.map(item => [item.id, item]))

    for (const [id] of prevById) {
      if (nextById.has(id)) continue
      const safeId = toSafeId(id)
      const target = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, `${safeId}.md`))
      await unlink(target).catch(() => {})
      await clearErrorSidecar(safeId)
      revBySafeId.delete(safeId)
    }

    for (const item of nextState.items) {
      const prev = prevById.get(item.id)
      const changed = !prev
        || prev.title !== item.title
        || prev.body !== item.body
        || prev.pinnedAt !== item.pinnedAt
        || prev.usedAt !== item.usedAt
      if (!changed) continue
      const safeId = toSafeId(item.id)
      const nextRev = (revBySafeId.get(safeId) ?? 0) + 1
      revBySafeId.set(safeId, nextRev)
      const target = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, `${safeId}.md`))
      await writeFileAtomic(target, serializeSnippetFile(item, nextRev), { echoSuppressor })
      await clearErrorSidecar(safeId)
    }

    const prevOrder = prevState.items.map(item => toSafeId(item.id))
    const nextOrder = nextState.items.map(item => toSafeId(item.id))
    const metaChanged = prevState.sampleHidden !== nextState.sampleHidden
      || prevOrder.length !== nextOrder.length
      || prevOrder.some((v, idx) => v !== nextOrder[idx])
    if (metaChanged) {
      await writeMetaFile(nextState)
      await clearErrorSidecar('_meta')
    }
  }

  const loadFromDisk = async () => {
    let sampleHidden = false
    let metaOrder = []
    let hasMetaFile = false
    let metaValid = true
    const metaPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, META_FILENAME))
    try {
      const metaText = await readFile(metaPath, 'utf8')
      hasMetaFile = true
      const parsedMeta = validateMetaContent(metaPath, metaText)
      if (parsedMeta.ok) {
        sampleHidden = parsedMeta.meta.sampleHidden
        metaOrder = parsedMeta.meta.order
        await clearErrorSidecar('_meta')
      } else {
        metaValid = false
        await writeErrorSidecar('_meta', parsedMeta.error)
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        logger?.warn?.(`prompt-shortcut: cannot read ${META_FILENAME}: ${error?.message ?? error}`)
      }
    }

    const entries = await readdir(canonicalRoot).catch(() => [])
    const mdFiles = entries
      .filter(name => name.endsWith('.md') && name !== SCHEMA_FILENAME && !name.endsWith('.conflict.md'))
      .toSorted((a, b) => a.localeCompare(b))

    const loadedBySafeId = new Map()
    const loadedRevs = new Map()
    const seenLogicalIds = new Set()

    for (const fileName of mdFiles) {
      const stem = fileName.slice(0, -3)
      if (!isValidSafeId(stem)) continue
      let fullPath
      try {
        fullPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, fileName))
      } catch {
        continue
      }
      let text
      try {
        text = await readFile(fullPath, 'utf8')
      } catch {
        continue
      }
      const check = validateSnippetContent(fullPath, stem, text, null, { allowAnyRev: true })
      if (!check.ok) {
        await writeErrorSidecar(stem, check.error)
        continue
      }
      const { item, rev } = check.meta
      if (seenLogicalIds.has(item.id)) {
        await writeErrorSidecar(stem, {
          code: 'invalid_id',
          path: fullPath,
          field: 'id',
          got: item.id,
          allowed: [stem],
          hint: `Duplicate snippet logical id "${item.id}".`,
        })
        continue
      }
      seenLogicalIds.add(item.id)
      loadedBySafeId.set(stem, item)
      loadedRevs.set(stem, rev)
      await clearErrorSidecar(stem)
    }

    const ordered = []
    const placed = new Set()
    for (const safeId of metaOrder) {
      const item = loadedBySafeId.get(safeId)
      if (item && !placed.has(safeId)) {
        placed.add(safeId)
        ordered.push(item)
        if (ordered.length >= MAX_ITEMS) break
      }
    }
    for (const [safeId, item] of loadedBySafeId) {
      if (ordered.length >= MAX_ITEMS) break
      if (!placed.has(safeId)) {
        placed.add(safeId)
        ordered.push(item)
      }
    }

    revBySafeId.clear()
    for (const item of ordered) {
      const safeId = toSafeId(item.id)
      revBySafeId.set(safeId, loadedRevs.get(safeId) ?? 1)
    }

    return {
      state: { version: 1, items: ordered, sampleHidden },
      hasMetaFile,
      metaValid,
      diskFileCount: loadedBySafeId.size,
    }
  }

  const migrateFromDomain = async domainState => {
    const existingDisk = await loadFromDisk()
    const mergedItems = [...existingDisk.state.items]
    const seenIds = new Set(mergedItems.map(item => item.id))
    const seenSafeIds = new Set(mergedItems.map(item => toSafeId(item.id)))
    const toExport = []

    for (const item of domainState.items) {
      if (mergedItems.length >= MAX_ITEMS) break
      const safeId = toSafeId(item.id)
      if (seenIds.has(item.id) || seenSafeIds.has(safeId)) continue
      seenIds.add(item.id)
      seenSafeIds.add(safeId)
      mergedItems.push(item)
      toExport.push({ item, safeId })
    }

    for (const { item, safeId } of toExport) {
      const target = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, `${safeId}.md`))
      await writeFileAtomic(target, serializeSnippetFile(item, 1), { echoSuppressor })
      revBySafeId.set(safeId, 1)
    }

    const sampleHidden = existingDisk.hasMetaFile ? existingDisk.state.sampleHidden : domainState.sampleHidden
    const nextState = { version: 1, items: mergedItems, sampleHidden }
    await writeMetaFile(nextState)

    const metaPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, META_FILENAME))
    const metaCheck = validateMetaContent(metaPath, await readFile(metaPath, 'utf8'))
    if (!metaCheck.ok) {
      throw new Error(`Migration verification failed for ${META_FILENAME}: ${metaCheck.error.hint}`)
    }
    for (const item of nextState.items) {
      const safeId = toSafeId(item.id)
      const filePath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, `${safeId}.md`))
      const raw = await readFile(filePath, 'utf8')
      const parsed = parseSnippetText(raw)
      if (!parsed.ok || parsed.frontmatter.id !== item.id || parsed.body !== item.body) {
        throw new Error(`Migration verification failed for ${safeId}.md`)
      }
    }

    const migratedPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, MIGRATED_FILENAME))
    const marker = `${JSON.stringify({
      version: 1,
      migratedAt: new Date().toISOString(),
      sourceDomain: 'prompt_shortcut',
      itemCount: nextState.items.length,
    }, null, 2)}\n`
    await writeFileAtomic(migratedPath, marker, { readOnly: true, echoSuppressor })

    return nextState
  }

  const processExternalChanges = async (filenames, fullScan) => {
    if (closed || !initialized) return
    const mdCandidates = new Set()
    let checkMeta = false

    if (fullScan) {
      checkMeta = true
      const entries = await readdir(canonicalRoot).catch(() => [])
      for (const name of entries) {
        if (name.endsWith('.md') && name !== SCHEMA_FILENAME && !name.endsWith('.conflict.md')) {
          mdCandidates.add(name)
        }
      }
      for (const item of state.items) {
        mdCandidates.add(`${toSafeId(item.id)}.md`)
      }
    } else {
      for (const name of filenames) {
        if (name === META_FILENAME) checkMeta = true
        else if (name.endsWith('.md') && name !== SCHEMA_FILENAME && !name.endsWith('.conflict.md')) {
          mdCandidates.add(name)
        }
      }
    }

    let changed = false
    let metaNeedsRewrite = false
    let lastChangedPath = null

    for (const fileName of [...mdCandidates].toSorted((a, b) => a.localeCompare(b))) {
      if (closed) return
      const stem = fileName.slice(0, -3)
      if (!isValidSafeId(stem)) continue
      let fullPath
      try {
        fullPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, fileName))
      } catch {
        continue
      }
      let text
      try {
        text = await readFile(fullPath, 'utf8')
      } catch (error) {
        if (error?.code === 'ENOENT') {
          const existing = findExistingBySafeId(stem)
          if (existing) {
            state = { ...state, items: state.items.filter(item => toSafeId(item.id) !== stem) }
            revBySafeId.delete(stem)
            await clearErrorSidecar(stem)
            changed = true
            metaNeedsRewrite = true
            lastChangedPath = fullPath
          } else {
            await clearErrorSidecar(stem)
          }
        }
        continue
      }

      if (echoSuppressor.isEcho(fullPath, text)) continue

      const existing = findExistingBySafeId(stem)
      const currentRev = existing ? (revBySafeId.get(stem) ?? 1) : 0
      if (existing && text.replaceAll('\r\n', '\n') === serializeSnippetFile(existing, currentRev)) {
        echoSuppressor.record(fullPath, text)
        await clearErrorSidecar(stem)
        continue
      }

      const validation = validateSnippetContent(fullPath, stem, text, null)
      if (!validation.ok) {
        if (validation.error.code === 'rev_conflict' && existing) {
          const conflictPath = await assertRealpathWithin(canonicalRoot, conflictSidecarPath(stem))
          await writeFileAtomic(conflictPath, text, { echoSuppressor })
          await writeFileAtomic(fullPath, serializeSnippetFile(existing, currentRev), { echoSuppressor })
        }
        await writeErrorSidecar(stem, validation.error)
        continue
      }

      const { item, rev: nextRev, isNew } = validation.meta
      if (isNew) {
        state = { ...state, items: [item, ...state.items].slice(0, MAX_ITEMS) }
        metaNeedsRewrite = true
      } else {
        state = {
          ...state,
          items: state.items.map(cur => (toSafeId(cur.id) === stem ? item : cur)),
        }
      }
      revBySafeId.set(stem, nextRev)
      await writeFileAtomic(fullPath, validation.normalizedText, { echoSuppressor, skipIfUnchanged: true })
      await clearErrorSidecar(stem)
      changed = true
      lastChangedPath = fullPath
    }

    if (checkMeta && !closed) {
      const metaPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, META_FILENAME))
      let metaText = null
      try {
        metaText = await readFile(metaPath, 'utf8')
      } catch (error) {
        if (error?.code === 'ENOENT') {
          await writeMetaFile(state)
          await clearErrorSidecar('_meta')
        }
      }
      if (metaText !== null && !echoSuppressor.isEcho(metaPath, metaText)) {
        const validation = validateMetaContent(metaPath, metaText)
        if (!validation.ok) {
          await writeErrorSidecar('_meta', validation.error)
        } else {
          await clearErrorSidecar('_meta')
          const nextItems = reorderItemsBySafeIds(state.items, validation.meta.order)
          const nextState = {
            version: 1,
            items: nextItems,
            sampleHidden: validation.meta.sampleHidden,
          }
          if (!itemsEqual(state, nextState)) {
            state = nextState
            changed = true
            lastChangedPath = metaPath
          }
          metaNeedsRewrite = false
          await writeFileAtomic(metaPath, validation.normalizedText, { echoSuppressor, skipIfUnchanged: true })
        }
      }
    }

    if (metaNeedsRewrite && !closed) {
      await writeMetaFile(state)
      await clearErrorSidecar('_meta')
    }

    if (changed && !closed) {
      await persistDomain(state)
      storeRev += 1
      bus?.emitChange?.({ mount: 'snippets', rev: storeRev, path: lastChangedPath ?? undefined })
    }
  }

  const scheduleWatchFlush = () => {
    if (closed) return
    if (watchTimer) clearTimeout(watchTimer)
    watchTimer = setTimeout(() => {
      watchTimer = null
      const batch = [...pendingFiles]
      const fullScan = pendingFullScan
      pendingFiles.clear()
      pendingFullScan = false
      if (!fullScan && batch.length === 0) return
      tail = tail
        .then(() => processExternalChanges(batch, fullScan))
        .catch(error => {
          logger?.warn?.(`prompt-shortcut: watch sync failed: ${error?.message ?? error}`)
        })
    }, WATCH_DEBOUNCE_MS)
    watchTimer.unref?.()
  }

  const startWatcher = () => {
    if (closed || watcher) return
    try {
      watcher = watch(canonicalRoot, { persistent: false }, (_eventType, rawName) => {
        if (closed) return
        const name = typeof rawName === 'string' ? rawName : ''
        if (!name) {
          pendingFullScan = true
          scheduleWatchFlush()
          return
        }
        if (
          name.startsWith('.')
          || name === SCHEMA_FILENAME
          || name.endsWith('.error.json')
          || name.endsWith('.conflict.md')
        ) {
          return
        }
        if (name !== META_FILENAME && !name.endsWith('.md')) return
        pendingFiles.add(name)
        scheduleWatchFlush()
      })
      watcher.on('error', error => {
        logger?.warn?.(`prompt-shortcut: directory watch error: ${error?.message ?? error}`)
      })
    } catch (error) {
      logger?.warn?.(`prompt-shortcut: cannot watch ${canonicalRoot}: ${error?.message ?? error}`)
    }
  }

  const init = async domain => {
    domainRef = domain
    await mkdir(configuredRoot, { recursive: true })
    if (closed) return
    canonicalRoot = await realpath(configuredRoot)
    if (closed) return

    const schemaPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, SCHEMA_FILENAME))
    await writeFileAtomic(schemaPath, SCHEMA_MD, { readOnly: true, skipIfUnchanged: true, echoSuppressor })
    if (closed) return

    const migratedPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, MIGRATED_FILENAME))
    let hasMigratedMarker = false
    try {
      await readFile(migratedPath, 'utf8')
      hasMigratedMarker = true
    } catch {}

    const domainState = normalizeState(domain?.global?.get?.())
    const domainHasData = domainState.items.length > 0 || domainState.sampleHidden === true

    if (!hasMigratedMarker && domainHasData) {
      state = await migrateFromDomain(domainState)
      await persistDomain(state)
    } else {
      const disk = await loadFromDisk()
      state = disk.state
      if (!disk.hasMetaFile || disk.metaValid) {
        await writeMetaFile(state)
      }
      await persistDomain(state)
    }

    if (closed) return
    initialized = true
    storeRev += 1

    if (bus && typeof bus.registerMount === 'function') {
      unregisterMount = bus.registerMount({
        id: 'snippets',
        plugin: 'dsh-prompt-shortcut',
        scope: 'global-rw',
        root: canonicalRoot,
        mode: 'rw',
        schemaFile: schemaPath,
        summary: 'Personal prompt shortcuts (_meta.yaml and <safeId>.md)',
        validateWrite: input => validateWrite(input),
        commitWrite: input => commitWrite(input),
        restore: files => {
          const task = tail.then(async () => {
            if (closed || !Array.isArray(files) || files.length === 0) return
            for (const file of files) {
              if (!file || typeof file.targetPath !== 'string' || typeof file.content !== 'string') continue
              const safePath = await assertRealpathWithin(canonicalRoot, file.targetPath)
              await writeFileAtomic(safePath, file.content, { echoSuppressor })
              const base = basename(safePath)
              const stem = base.endsWith('.yaml') ? base.slice(0, -5) : (base.endsWith('.md') ? base.slice(0, -3) : base)
              await clearErrorSidecar(stem)
            }
            const disk = await loadFromDisk()
            state = disk.state
            storeRev += 1
            await persistDomain(state)
            bus?.emitChange?.({ mount: 'snippets', rev: storeRev, path: canonicalRoot })
          })
          tail = task.catch(() => {})
          return task
        },
      })
    }

    startWatcher()
  }

  const validateWrite = async input => {
    if (closed) {
      return makeError(String(input?.canonicalPath || input?.path || ''), 'unavailable', {
        hint: 'prompt-shortcut is unloading.',
      })
    }
    await tail
    if (closed) {
      return makeError(String(input?.canonicalPath || input?.path || ''), 'unavailable', {
        hint: 'prompt-shortcut is unloading.',
      })
    }
    const result = await validatePathAndContent(input ?? {})
    if (result.ok && typeof result.normalizedText === 'string') {
      echoSuppressor.record(result.canonicalPath, result.normalizedText)
    }
    return result
  }

  const commitWrite = input => {
    const task = tail.then(async () => {
      if (closed) throw new Error('prompt-shortcut is unloading')
      const resolvedPath = await assertRealpathWithin(canonicalRoot, input?.canonicalPath || input?.path)
      let meta = input?.validation?.meta ?? input?.result?.meta ?? null
      let receipt = input?.validation?.receipt ?? input?.result?.receipt ?? null
      if (!meta) {
        const checked = await validatePathAndContent({
          path: input?.path,
          canonicalPath: resolvedPath,
          beforeText: input?.beforeText,
          afterText: input?.afterText,
        })
        if (!checked.ok) return checked
        meta = checked.meta
        receipt = checked.receipt
      }

      if (meta.kind === 'snippet') {
        const { safeId, item, rev: nextRev, baseRev, isNew } = meta
        const live = findExistingBySafeId(safeId)
        const liveRev = live ? (revBySafeId.get(safeId) ?? 1) : 0
        if (!isNew) {
          if (!live) {
            return makeError(resolvedPath, 'invalid_id', {
              field: 'id',
              got: item.id,
              hint: `Snippet "${item.id}" was deleted concurrently.`,
            })
          }
          if (Number.isInteger(baseRev) && liveRev !== baseRev) {
            const liveText = serializeSnippetFile(live, liveRev)
            echoSuppressor.record(resolvedPath, liveText)
            await writeFileAtomic(resolvedPath, liveText, { skipIfUnchanged: true, echoSuppressor }).catch(() => {})
            return makeError(resolvedPath, 'rev_conflict', {
              field: 'rev',
              got: baseRev,
              allowed: [liveRev],
              currentRev: liveRev,
              hint: `Snippet changed concurrently (rev ${baseRev} vs current ${liveRev}). Re-read the file and retry with rev: ${liveRev}.`,
            })
          }
        } else if (live) {
          const liveText = serializeSnippetFile(live, liveRev)
          echoSuppressor.record(resolvedPath, liveText)
          await writeFileAtomic(resolvedPath, liveText, { skipIfUnchanged: true, echoSuppressor }).catch(() => {})
          return makeError(resolvedPath, 'rev_conflict', {
            field: 'rev',
            got: 1,
            allowed: [liveRev],
            currentRev: liveRev,
            hint: `Snippet "${safeId}" was created concurrently (current rev ${liveRev}). Re-read the file and retry.`,
          })
        }
        if (typeof input?.afterText === 'string') {
          echoSuppressor.record(resolvedPath, input.afterText)
        }
        const exists = Boolean(live)
        if (exists) {
          state = {
            ...state,
            items: state.items.map(cur => (toSafeId(cur.id) === safeId ? item : cur)),
          }
        } else {
          const combined = [item, ...state.items]
          const evicted = combined.slice(MAX_ITEMS)
          state = {
            ...state,
            items: combined.slice(0, MAX_ITEMS),
          }
          for (const dropped of evicted) {
            const droppedSafeId = toSafeId(dropped.id)
            const droppedPath = await assertRealpathWithin(canonicalRoot, join(canonicalRoot, `${droppedSafeId}.md`))
            await unlink(droppedPath).catch(() => {})
            await clearErrorSidecar(droppedSafeId)
            revBySafeId.delete(droppedSafeId)
          }
          await writeMetaFile(state)
        }
        revBySafeId.set(safeId, nextRev)
        await clearErrorSidecar(safeId)
      } else if (meta.kind === 'meta') {
        if (typeof input?.afterText === 'string') {
          echoSuppressor.record(resolvedPath, input.afterText)
        }
        const nextItems = reorderItemsBySafeIds(state.items, meta.order)
        state = {
          version: 1,
          items: nextItems,
          sampleHidden: meta.sampleHidden,
        }
        await clearErrorSidecar('_meta')
      }

      await persistDomain(state)
      storeRev += 1
      bus?.emitChange?.({ mount: 'snippets', rev: storeRev, path: resolvedPath })
      return { ok: true, receipt }
    })
    tail = task.catch(() => {})
    return task
  }

  const mutate = changeFn => {
    const task = tail.then(async () => {
      if (closed) throw new Error('prompt-shortcut is unloading')
      const prev = state
      const rawNext = changeFn(prev)
      const next = rawNext === prev ? prev : normalizeState(rawNext)
      if (next !== prev && !itemsEqual(prev, next)) {
        await syncDiffToDisk(prev, next)
        state = next
        await persistDomain(state)
        storeRev += 1
        bus?.emitChange?.({ mount: 'snippets', rev: storeRev })
      }
      return state
    })
    tail = task.catch(() => {})
    return task
  }

  const readState = async () => {
    await tail
    return state
  }

  const dispose = async () => {
    closed = true
    if (watchTimer) {
      clearTimeout(watchTimer)
      watchTimer = null
    }
    pendingFiles.clear()
    if (watcher) {
      try { watcher.close() } catch {}
      watcher = null
    }
    if (unregisterMount) {
      try { unregisterMount() } catch {}
      unregisterMount = null
    }
    echoSuppressor.clear()
    await tail
  }

  return {
    init,
    readState,
    getState: () => state,
    getRoot: () => canonicalRoot,
    mutate,
    validateWrite,
    commitWrite,
    dispose,
  }
}
