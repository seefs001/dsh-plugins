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
import { MAX_TRACKED_SKILLS, isSkillName } from './state.js'

export const MOUNT_ID = 'prefs-cheat-sheet'
export const PLUGIN_NAME = 'dsh-cheat-sheet'
export const FILE_NAME = 'cheat-sheet.yaml'
export const ERROR_FILE_NAME = 'cheat-sheet.error.json'
export const SCHEMA_FILE_NAME = '_SCHEMA.md'
export const MIGRATED_FILE_NAME = '.migrated-cheat-sheet.json'
export const USAGE_MIRROR_NAME = 'cheat-sheet-usage.json'

const WATCH_DEBOUNCE_MS = 120
const MAX_FILE_BYTES = 64 * 1024
const TOP_ALLOWED_KEYS = ['pinned']
const READONLY_USAGE_KEYS = new Set(['counts', 'manualCounts', 'manualBackfilled'])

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
  '- `~/.dsh/ro/config/{service-tiers,model-efforts,title-model,memorial,bark-notify}.yaml`, `auto-review/*`, `pi-tools-defaults.json`',
  '',
].join('\n')

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function serializeCheatSheetYaml(pinned) {
  const list = Array.isArray(pinned) ? pinned : []
  if (list.length === 0) return 'pinned: []\n'
  return `pinned:\n${list.map(name => `  - ${name}`).join('\n')}\n`
}

export function serializeUsageMirrorJson(state) {
  const payload = {
    counts: isRecord(state?.counts) ? state.counts : {},
    manualCounts: isRecord(state?.manualCounts) ? state.manualCounts : {},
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
  }

  return { ok: true, data, lineByKey, itemLines }
}

function makeError(path, code, extra = {}) {
  return { ok: false, error: { code, path, ...extra } }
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
  const { data, lineByKey, itemLines } = parsed
  for (const key of Object.keys(data)) {
    if (!TOP_ALLOWED_KEYS.includes(key)) {
      const hint = READONLY_USAGE_KEYS.has(key)
        ? `Only "pinned" is writable in ${FILE_NAME}. Usage counts are read-only at ~/.dsh/ro/prefs/${USAGE_MIRROR_NAME}.`
        : `Only "pinned" is allowed in ${FILE_NAME}.`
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
  if (!Array.isArray(data.pinned)) {
    return makeError(targetPath, 'invalid_field', {
      line: lineByKey.get('pinned'),
      field: 'pinned',
      got: data.pinned,
      allowed: ['YAML list of kebab-case skill names (or [])'],
      hint: 'pinned must be a YAML list (use "pinned: []" for an empty list).',
    })
  }

  const seen = new Set()
  const pinned = []
  for (let idx = 0; idx < data.pinned.length; idx += 1) {
    const entry = data.pinned[idx]
    const itemLine = itemLines[idx] ?? lineByKey.get('pinned')
    if (!isSkillName(entry)) {
      return makeError(targetPath, 'invalid_id', {
        line: itemLine,
        field: `pinned[${idx}]`,
        got: entry,
        allowed: ['^[a-z0-9]+(?:-[a-z0-9]+)*$'],
        hint: 'Each pinned entry must be a kebab-case skill name without a leading slash.',
      })
    }
    if (seen.has(entry)) continue
    seen.add(entry)
    pinned.push(entry)
    if (pinned.length > MAX_TRACKED_SKILLS) {
      return makeError(targetPath, 'size_limit_exceeded', {
        line: itemLine,
        field: 'pinned',
        got: pinned.length,
        allowed: `0..${MAX_TRACKED_SKILLS}`,
        hint: `At most ${MAX_TRACKED_SKILLS} pinned skills are allowed.`,
      })
    }
  }

  const normalizedText = serializeCheatSheetYaml(pinned)
  return {
    ok: true,
    canonicalPath: targetPath,
    normalizedText,
    meta: { pinned },
    receipt: { count: pinned.length },
  }
}

export function createCheatSheetFsStore({
  bus,
  logger,
  prefsDir,
  roPrefsDir,
  getState,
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

  const writePinnedYaml = async pinned => {
    const text = serializeCheatSheetYaml(pinned)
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
        const current = getState?.() ?? { pinned: [] }
        await writeFileAtomic(canonicalFilePath, serializeCheatSheetYaml(current.pinned), { echoSuppressor })
        await clearErrorSidecar()
      }
      return
    }
    if (echoSuppressor.isEcho(canonicalFilePath, text)) return
    const current = getState?.() ?? { pinned: [] }
    if (text === serializeCheatSheetYaml(current.pinned)) {
      await clearErrorSidecar()
      return
    }
    const validation = validateCheatSheetText(canonicalFilePath, text)
    if (!validation.ok) {
      await writeErrorSidecar(validation.error)
      return
    }
    await clearErrorSidecar()
    const nextPinned = validation.meta.pinned
    await writeFileAtomic(canonicalFilePath, validation.normalizedText, { echoSuppressor, skipIfUnchanged: true })
    if (!pinnedEqual(current.pinned, nextPinned)) {
      await applyExternalPinned?.(nextPinned, {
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
    const current = getState?.() ?? { pinned: [] }
    if (!pinnedEqual(current.pinned, meta.pinned)) {
      await applyExternalPinned?.(meta.pinned, {
        rev: ++mountRev,
        path: canonicalFilePath,
      })
    }
    return { ok: true, receipt: receipt ?? { count: meta.pinned.length } }
  })

  const init = async domainState => {
    await mkdir(configuredPrefsDir, { recursive: true })
    if (closed) return domainState.pinned
    canonicalPrefsDir = await realpath(configuredPrefsDir)
    canonicalFilePath = join(canonicalPrefsDir, FILE_NAME)
    await mkdir(configuredRoPrefsDir, { recursive: true })
    if (closed) return domainState.pinned
    const canonicalRoPrefsDir = await realpath(configuredRoPrefsDir)
    usageMirrorPath = join(canonicalRoPrefsDir, USAGE_MIRROR_NAME)
    if (closed) return domainState.pinned

    const schemaPath = await assertRealpathWithin(canonicalPrefsDir, join(canonicalPrefsDir, SCHEMA_FILE_NAME))
    await writeFileAtomic(schemaPath, PREFS_SCHEMA_MD, {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })
    if (closed) return domainState.pinned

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

    const domainPinned = Array.isArray(domainState?.pinned) ? domainState.pinned : []
    let resolvedPinned = domainPinned

    if (!hasMigratedMarker && domainPinned.length > 0) {
      const merged = []
      const seen = new Set()
      if (diskText !== null) {
        const diskCheck = validateCheatSheetText(canonicalFilePath, diskText)
        if (diskCheck.ok) {
          for (const skill of diskCheck.meta.pinned) {
            if (!seen.has(skill) && merged.length < MAX_TRACKED_SKILLS) {
              seen.add(skill)
              merged.push(skill)
            }
          }
        }
      }
      for (const skill of domainPinned) {
        if (!seen.has(skill) && merged.length < MAX_TRACKED_SKILLS) {
          seen.add(skill)
          merged.push(skill)
        }
      }
      await writeFileAtomic(canonicalFilePath, serializeCheatSheetYaml(merged), { echoSuppressor })
      const verifyText = await readFile(canonicalFilePath, 'utf8')
      const verify = validateCheatSheetText(canonicalFilePath, verifyText)
      if (!verify.ok) {
        throw new Error(`Migration verification failed for ${FILE_NAME}: ${verify.error.hint}`)
      }
      const marker = `${JSON.stringify({
        version: 1,
        migratedAt: new Date().toISOString(),
        sourceDomain: 'cheat_sheet',
        itemCount: verify.meta.pinned.length,
      }, null, 2)}\n`
      await writeFileAtomic(migratedPath, marker, { readOnly: true, echoSuppressor })
      await clearErrorSidecar()
      resolvedPinned = verify.meta.pinned
    } else if (diskText !== null) {
      const diskCheck = validateCheatSheetText(canonicalFilePath, diskText)
      if (diskCheck.ok) {
        await clearErrorSidecar()
        await writeFileAtomic(canonicalFilePath, diskCheck.normalizedText, {
          echoSuppressor,
          skipIfUnchanged: true,
        })
        resolvedPinned = diskCheck.meta.pinned
      } else {
        await writeErrorSidecar(diskCheck.error)
        resolvedPinned = domainPinned
      }
    } else {
      resolvedPinned = hasMigratedMarker ? [] : domainPinned
      await writeFileAtomic(canonicalFilePath, serializeCheatSheetYaml(resolvedPinned), { echoSuppressor })
      await clearErrorSidecar()
    }

    await syncUsageMirror(domainState)
    if (closed) return resolvedPinned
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
        summary: 'Pinned skills in the Skill cheat sheet (pinned: ["skill-a", ...])',
        validateWrite,
        commitWrite,
        restore: async files => {
          if (closed || !Array.isArray(files) || files.length === 0) return
          for (const file of files) {
            if (!file || typeof file.targetPath !== 'string' || typeof file.content !== 'string') continue
            await writeFileAtomic(canonicalFilePath, file.content, { echoSuppressor })
            const check = validateCheatSheetText(canonicalFilePath, file.content)
            if (check.ok) {
              await clearErrorSidecar()
              mountRev += 1
              await enqueue(() => applyExternalPinned(check.meta.pinned, { rev: mountRev, path: canonicalFilePath }))
            }
          }
        },
      })
    }

    startWatcher()
    return resolvedPinned
  }

  const syncPinnedToDisk = async pinned => {
    if (closed || !initialized) return
    await writePinnedYaml(pinned)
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
    syncPinnedToDisk,
    syncUsageMirror,
    validateWrite,
    commitWrite,
    dispose,
    getPrefsDir: () => canonicalPrefsDir,
    getFilePath: () => canonicalFilePath,
    getUsageMirrorPath: () => usageMirrorPath,
  }
}
