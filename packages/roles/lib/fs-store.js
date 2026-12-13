import { watch } from 'node:fs'
import { chmod, mkdir, readdir, readFile, rm } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { BUILTIN_ROLES } from './builtin.js'
import {
  assertRealpathWithin,
  canonicalizeNearest,
  createEchoSuppressor,
  isProtectedReadOnlyPath,
  safePathSegment,
  writeFileAtomic,
} from './dsh-fs.js'

const MAX_ROLES = 100
const MAX_SKILLS = 20
const MAX_SESSIONS = 2000
const WATCH_DEBOUNCE_MS = 120
const LIMITS = {
  name: 60,
  icon: 8,
  description: 300,
  prompt: 40_000,
  skillDescription: 500,
  whenToUse: 500,
  skillContent: 60_000,
}

const ROLE_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/
const SKILL_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const BUILTIN_IDS = new Set(BUILTIN_ROLES.map(b => b.builtin))
const ROLE_FRONTMATTER_KEYS = new Set(['rev', 'id', 'name', 'icon', 'description', 'builtin', 'localSkills', 'updatedAt'])
const SKILL_FRONTMATTER_KEYS = new Set(['name', 'description', 'whenToUse'])
const ORDER_KEYS = new Set(['order'])
const YAML_PLAIN_SPECIAL = /^(?:[-?:,[\]{}#&*!|>'"%@`]|true$|false$|null$|~$|[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$)/i

export const ROLES_SCHEMA_MD = [
  '# roles/_SCHEMA.md (read-only)',
  '',
  'Layout:',
  '- `_order.yaml` [rw] - ordered list of role IDs matching sidebar display order',
  '- `<roleId>/ROLE.md` [rw] - role metadata + system prompt body (`roleId`: `^[a-z0-9][a-z0-9_-]{0,63}$`, max 100 roles, body max 40,000 chars)',
  '- `<roleId>/skills/<skillName>/SKILL.md` [rw] - role-scoped inline skill (`skillName`: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, max 64 chars, max 20/role, body max 60,000 chars)',
  '- `sessions/<sessionId>.json` [rw] - `{ "roleId": "payment-auditor", "at": 1765159000000 }` (null or missing clears selection; host prunes oldest beyond 2,000 sessions)',
  '',
  '`ROLE.md` template:',
  '```markdown',
  '---',
  'rev: 1',
  'id: payment-auditor',
  'name: Payment Auditor',
  'icon: "🔍"',
  'description: Reviews payment flows for idempotency, race conditions, and ledger integrity.',
  'builtin: false',
  'localSkills: [security-review]',
  'updatedAt: 1765159000000',
  '---',
  '',
  'System prompt instructions in Markdown.',
  '```',
  '',
  '`SKILL.md` template:',
  '```markdown',
  '---',
  'name: idempotency',
  'description: One-line routing description (max 500 chars).',
  'whenToUse: Optional extra routing guidance (max 500 chars).',
  '---',
  '',
  'Full skill instructions in Markdown.',
  '```',
  '',
  'Rules:',
  '- Field limits: `name <= 60` chars, `icon <= 8` chars, `description <= 300` chars, `localSkills <= 20` items.',
  '- Inline skill names (`skills/<skillName>/`) and `localSkills` MUST NOT share the same name within a role.',
  '- `builtin: true` marks built-in roles (`code-reviewer`, `architect`, `debugger`, `tech-writer`) so Web UI `reset` / `restore_builtins` keep working.',
  '',
].join('\n')

function formatYamlString(value, { alwaysQuote = false } = {}) {
  const text = typeof value === 'string' ? value : ''
  if (alwaysQuote || !text) return JSON.stringify(text)
  if (
    text.trim() !== text
    || /[\r\n\t\0]/.test(text)
    || text.includes(': ')
    || text.endsWith(':')
    || text.includes(' #')
    || YAML_PLAIN_SPECIAL.test(text)
  ) {
    return JSON.stringify(text)
  }
  return text
}

export function serializeOrderYaml(roleIds) {
  const ids = Array.isArray(roleIds) ? roleIds : []
  if (ids.length === 0) return 'order: []\n'
  return `order:\n${ids.map(id => `  - ${id}`).join('\n')}\n`
}

export function serializeRoleMd(role, rev = 1) {
  const safeRev = Number.isInteger(rev) && rev >= 1 ? rev : 1
  const isBuiltin = typeof role.builtin === 'string' ? BUILTIN_IDS.has(role.builtin) : Boolean(role.builtin)
  const localSkills = Array.isArray(role.localSkills) ? role.localSkills : []
  const updatedAt = Number.isFinite(role.updatedAt) && role.updatedAt >= 0 ? Math.trunc(role.updatedAt) : 0
  const body = typeof role.prompt === 'string' ? role.prompt.replaceAll('\r\n', '\n') : ''
  const lines = [
    '---',
    `rev: ${safeRev}`,
    `id: ${role.id}`,
    `name: ${formatYamlString(role.name)}`,
    `icon: ${formatYamlString(role.icon ?? '', { alwaysQuote: true })}`,
    `description: ${formatYamlString(role.description ?? '')}`,
    `builtin: ${isBuiltin ? 'true' : 'false'}`,
    `localSkills: [${localSkills.map(name => JSON.stringify(name)).join(', ')}]`,
    `updatedAt: ${updatedAt}`,
    '---',
    '',
    body,
  ]
  return `${lines.join('\n')}\n`
}

export function serializeSkillMd(skill) {
  const body = typeof skill.content === 'string' ? skill.content.replaceAll('\r\n', '\n') : ''
  const lines = [
    '---',
    `name: ${JSON.stringify(skill.name)}`,
    `description: ${formatYamlString(skill.description)}`,
  ]
  if (typeof skill.whenToUse === 'string' && skill.whenToUse.trim()) {
    lines.push(`whenToUse: ${formatYamlString(skill.whenToUse.trim())}`)
  }
  lines.push('---', '', body)
  return `${lines.join('\n')}\n`
}

export function serializeSessionJson(sessionId, selection) {
  const safeId = safePathSegment(sessionId)
  const payload = {
    roleId: selection.roleId,
    at: Number.isFinite(selection.at) ? Math.trunc(selection.at) : Date.now(),
    ...(safeId !== sessionId ? { sessionId } : {}),
  }
  return `${JSON.stringify(payload, null, 2)}\n`
}

function parseDoubleQuoted(raw, line) {
  try {
    return { ok: true, value: JSON.parse(raw) }
  } catch {
    return { ok: false, line, hint: 'Invalid double-quoted YAML string.' }
  }
}

function parseSingleQuoted(raw, line) {
  if (raw.length < 2 || !raw.startsWith("'") || !raw.endsWith("'")) {
    return { ok: false, line, hint: 'Unterminated single-quoted YAML string.' }
  }
  const inner = raw.slice(1, -1)
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === "'") {
      if (inner[i + 1] === "'") i++
      else return { ok: false, line, hint: 'Unescaped single quote inside single-quoted YAML string.' }
    }
  }
  return { ok: true, value: inner.replaceAll("''", "'") }
}

function parseYamlScalar(raw, line, key) {
  const trimmed = raw.trim()
  if (key === 'localSkills' && SKILL_NAME_RE.test(trimmed)) return { ok: true, value: trimmed }
  if (trimmed === '') return { ok: true, value: null }
  if (trimmed.startsWith('"')) {
    if (!trimmed.endsWith('"') || trimmed.length < 2) {
      return { ok: false, line, hint: 'Unterminated double-quoted YAML string.' }
    }
    return parseDoubleQuoted(trimmed, line)
  }
  if (trimmed.startsWith("'")) {
    return parseSingleQuoted(trimmed, line)
  }
  if (trimmed.startsWith('[')) {
    return parseFlowArray(trimmed, line, key)
  }
  if (trimmed === 'true') return { ok: true, value: true }
  if (trimmed === 'false') return { ok: true, value: false }
  if (trimmed === 'null' || trimmed === '~') return { ok: true, value: null }
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) return { ok: true, value: Number(trimmed) }
  return { ok: true, value: trimmed }
}

function parseFlowArray(raw, line, key) {
  if (!raw.endsWith(']')) return { ok: false, line, hint: 'Unterminated YAML flow array (missing "]").' }
  const inner = raw.slice(1, -1).trim()
  if (!inner) return { ok: true, value: [] }
  const items = []
  let i = 0
  while (i < inner.length) {
    while (i < inner.length && /\s/.test(inner[i])) i++
    if (i >= inner.length) break
    let token = ''
    if (inner[i] === '"') {
      let j = i + 1
      let escaped = false
      while (j < inner.length) {
        const ch = inner[j]
        if (escaped) escaped = false
        else if (ch === '\\') escaped = true
        else if (ch === '"') break
        j++
      }
      if (j >= inner.length || inner[j] !== '"') return { ok: false, line, hint: 'Unterminated double-quoted item in YAML array.' }
      token = inner.slice(i, j + 1)
      i = j + 1
      while (i < inner.length && /\s/.test(inner[i])) i++
      if (i < inner.length) {
        if (inner[i] !== ',') return { ok: false, line, hint: 'Expected comma between YAML array items.' }
        i++
      }
    } else if (inner[i] === "'") {
      let j = i + 1
      while (j < inner.length) {
        if (inner[j] === "'") {
          if (inner[j + 1] === "'") j += 2
          else break
        } else {
          j++
        }
      }
      if (j >= inner.length || inner[j] !== "'") return { ok: false, line, hint: 'Unterminated single-quoted item in YAML array.' }
      token = inner.slice(i, j + 1)
      i = j + 1
      while (i < inner.length && /\s/.test(inner[i])) i++
      if (i < inner.length) {
        if (inner[i] !== ',') return { ok: false, line, hint: 'Expected comma between YAML array items.' }
        i++
      }
    } else {
      let j = i
      while (j < inner.length && inner[j] !== ',') j++
      token = inner.slice(i, j).trim()
      if (!token) return { ok: false, line, hint: 'Empty item in YAML flow array.' }
      i = j < inner.length ? j + 1 : j
    }
    const parsed = parseYamlScalar(token, line, key)
    if (!parsed.ok) return parsed
    items.push(parsed.value)
  }
  return { ok: true, value: items }
}

function parseFlatYamlMapping(yamlText, startLine = 1) {
  const lines = yamlText.replaceAll('\r\n', '\n').split('\n')
  const data = {}
  const fieldLines = {}
  let i = 0

  while (i < lines.length) {
    const rawLine = lines[i]
    const lineNum = startLine + i
    if (rawLine.trim() === '' || rawLine.trimStart().startsWith('#')) {
      i++
      continue
    }
    if (rawLine.startsWith('\t')) {
      return { ok: false, line: lineNum, hint: 'YAML indentation must use spaces, not tabs.' }
    }
    if (/^\s/.test(rawLine)) {
      return { ok: false, line: lineNum, hint: 'Unexpected indentation in YAML mapping.' }
    }
    const match = /^([A-Za-z_][A-Za-z0-9_-]*):(?:\s+(.*)|\s*)$/.exec(rawLine)
    if (!match) {
      return { ok: false, line: lineNum, hint: `Invalid YAML key-value syntax on line ${lineNum}.` }
    }
    const key = match[1]
    if (Object.hasOwn(data, key)) {
      return { ok: false, line: lineNum, hint: `Duplicate YAML key "${key}".` }
    }
    fieldLines[key] = lineNum
    const rest = match[2] ?? ''
    const trimmedRest = rest.trim()

    if (/^[|>][+-]?$/.test(trimmedRest)) {
      const folded = trimmedRest.startsWith('>')
      const chomp = trimmedRest.endsWith('-') ? 'strip' : trimmedRest.endsWith('+') ? 'keep' : 'clip'
      i++
      const blockLines = []
      let blockIndent = null
      while (i < lines.length) {
        const candidate = lines[i]
        if (candidate.trim() === '') {
          blockLines.push('')
          i++
          continue
        }
        const indentMatch = /^( +)/.exec(candidate)
        if (!indentMatch) break
        const indent = indentMatch[1].length
        if (blockIndent === null) blockIndent = indent
        if (indent < blockIndent) break
        blockLines.push(candidate.slice(blockIndent))
        i++
      }
      let trailingBlanks = 0
      while (blockLines.length > 0 && blockLines[blockLines.length - 1] === '') {
        blockLines.pop()
        trailingBlanks++
      }
      let text = folded ? blockLines.join(' ') : blockLines.join('\n')
      if (chomp === 'clip' && blockLines.length > 0) text += '\n'
      else if (chomp === 'keep') text += '\n'.repeat(trailingBlanks + (blockLines.length > 0 ? 1 : 0))
      data[key] = text
      continue
    }

    if (trimmedRest === '') {
      i++
      let nextNonEmpty = i
      while (nextNonEmpty < lines.length && (lines[nextNonEmpty].trim() === '' || lines[nextNonEmpty].trimStart().startsWith('#'))) {
        nextNonEmpty++
      }
      if (nextNonEmpty < lines.length && /^\s*-\s+/.test(lines[nextNonEmpty])) {
        const arr = []
        const baseIndent = /^(\s*)/.exec(lines[nextNonEmpty])[1].length
        i = nextNonEmpty
        while (i < lines.length) {
          const itemLine = lines[i]
          const itemLineNum = startLine + i
          if (itemLine.trim() === '' || itemLine.trimStart().startsWith('#')) {
            i++
            continue
          }
          if (itemLine.startsWith('\t')) {
            return { ok: false, line: itemLineNum, hint: 'YAML indentation must use spaces, not tabs.' }
          }
          const indentLen = /^(\s*)/.exec(itemLine)[1].length
          if (indentLen < baseIndent) break
          const seqMatch = /^\s*-\s+(.*)$/.exec(itemLine)
          if (!seqMatch) {
            if (indentLen === 0) break
            return { ok: false, line: itemLineNum, hint: `Expected "- <item>" in YAML list for "${key}".` }
          }
          const parsedItem = parseYamlScalar(seqMatch[1], itemLineNum, key)
          if (!parsedItem.ok) return parsedItem
          arr.push(parsedItem.value)
          i++
        }
        data[key] = arr
      } else {
        data[key] = null
      }
      continue
    }

    const parsed = parseYamlScalar(rest, lineNum, trimmedRest.startsWith('[') ? key : undefined)
    if (!parsed.ok) return parsed
    data[key] = parsed.value
    i++
  }

  return { ok: true, data, fieldLines }
}

function parseFrontmatterDocument(rawText) {
  if (typeof rawText !== 'string') {
    return { ok: false, line: 1, hint: 'File content must be a UTF-8 string.' }
  }
  const normalized = rawText.replaceAll('\r\n', '\n')
  if (!normalized.startsWith('---')) {
    return { ok: false, line: 1, hint: 'Markdown file must start with YAML frontmatter ("---").' }
  }
  const firstNewline = normalized.indexOf('\n')
  if (firstNewline === -1 || normalized.slice(3, firstNewline).trim() !== '') {
    return { ok: false, line: 1, hint: 'Opening frontmatter delimiter "---" must occupy the first line.' }
  }
  const lines = normalized.split('\n')
  let closeIndex = -1
  for (let idx = 1; idx < lines.length; idx++) {
    if (lines[idx].trim() === '---') {
      closeIndex = idx
      break
    }
  }
  if (closeIndex === -1) {
    return { ok: false, line: 1, hint: 'Missing closing frontmatter delimiter "---".' }
  }
  const yamlText = lines.slice(1, closeIndex).join('\n')
  const parsed = parseFlatYamlMapping(yamlText, 2)
  if (!parsed.ok) return parsed

  let bodyLines = lines.slice(closeIndex + 1)
  if (bodyLines.length > 0 && bodyLines[0] === '') bodyLines = bodyLines.slice(1)
  let body = bodyLines.join('\n')
  if (body.endsWith('\n')) body = body.slice(0, -1)
  return { ok: true, data: parsed.data, fieldLines: parsed.fieldLines, body, bodyStartLine: closeIndex + 2 }
}

function makeError(code, path, extra = {}) {
  return { ok: false, error: { code, path, ...extra } }
}

export function classifyRolesPath(rolesRoot, candidatePath) {
  const relRaw = relative(resolve(rolesRoot), resolve(candidatePath))
  const rel = relRaw.replaceAll('\\', '/')
  if (!rel || rel === '.' || rel.startsWith('../') || rel === '..') return { kind: 'outside', rel }
  const parts = rel.split('/')
  if (parts.some(p => !p || p === '.' || p === '..')) return { kind: 'unsupported', rel }

  if (parts.length === 1 && parts[0] === '_order.yaml') {
    return { kind: 'order', rel }
  }
  if (parts.length === 2 && parts[0] === 'sessions' && parts[1].endsWith('.json') && !parts[1].endsWith('.error.json')) {
    const stem = parts[1].slice(0, -'.json'.length)
    return { kind: 'session', rel, safeSessionId: stem }
  }
  if (parts.length === 2 && parts[1] === 'ROLE.md') {
    return { kind: 'role', rel, roleId: parts[0] }
  }
  if (parts.length === 4 && parts[1] === 'skills' && parts[3] === 'SKILL.md') {
    return { kind: 'skill', rel, roleId: parts[0], skillName: parts[2] }
  }
  return { kind: 'unsupported', rel }
}

function errorSidecarPath(targetPath) {
  const dir = dirname(targetPath)
  const base = basename(targetPath)
  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  return join(dir, `${stem}.error.json`)
}

function conflictSidecarPath(targetPath) {
  const dir = dirname(targetPath)
  const base = basename(targetPath)
  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  return join(dir, `${stem}.conflict.md`)
}

async function removeFileSafe(filePath) {
  if (process.platform === 'win32') {
    await chmod(filePath, 0o644).catch(() => {})
  }
  await rm(filePath, { force: true }).catch(() => {})
}

function validateOrderContent(text, targetPath, roles) {
  const parsed = parseFlatYamlMapping(text, 1)
  if (!parsed.ok) {
    return makeError('invalid_yaml', targetPath, { line: parsed.line, hint: parsed.hint })
  }
  for (const key of Object.keys(parsed.data)) {
    if (!ORDER_KEYS.has(key)) {
      return makeError('invalid_field', targetPath, {
        line: parsed.fieldLines[key],
        field: key,
        got: key,
        allowed: [...ORDER_KEYS],
        hint: '_order.yaml only allows the "order" key.',
      })
    }
  }
  if (!Object.hasOwn(parsed.data, 'order')) {
    return makeError('missing_field', targetPath, {
      line: 1,
      field: 'order',
      hint: '_order.yaml must contain an "order" list of role IDs.',
    })
  }
  const rawOrder = parsed.data.order
  if (!Array.isArray(rawOrder)) {
    return makeError('invalid_field', targetPath, {
      line: parsed.fieldLines.order,
      field: 'order',
      got: rawOrder,
      hint: '"order" must be a YAML array of role IDs.',
    })
  }
  const existingIds = roles.map(r => r.id)
  const existingSet = new Set(existingIds)
  const seen = new Set()
  const orderedIds = []
  for (const item of rawOrder) {
    if (typeof item !== 'string' || !ROLE_ID_RE.test(item)) {
      return makeError('invalid_id', targetPath, {
        line: parsed.fieldLines.order,
        field: 'order',
        got: item,
        allowed: existingIds,
        hint: 'Every entry in order must be a valid existing role ID.',
      })
    }
    if (!existingSet.has(item)) {
      return makeError('invalid_field', targetPath, {
        line: parsed.fieldLines.order,
        field: 'order',
        got: item,
        allowed: existingIds,
        hint: `Unknown role ID "${item}". Create ${item}/ROLE.md first or choose from existing role IDs.`,
      })
    }
    if (seen.has(item)) {
      return makeError('invalid_field', targetPath, {
        line: parsed.fieldLines.order,
        field: 'order',
        got: item,
        allowed: existingIds,
        hint: `Duplicate role ID "${item}" in order.`,
      })
    }
    seen.add(item)
    orderedIds.push(item)
  }
  for (const id of existingIds) {
    if (!seen.has(id)) orderedIds.push(id)
  }
  return {
    ok: true,
    kind: 'order',
    orderedIds,
    normalizedText: serializeOrderYaml(orderedIds),
  }
}

function validateRoleContent(roleId, text, targetPath, { roles, roleRevs, beforeText, checkBeforeRev = false, now = Date.now() }) {
  if (roleId === 'sessions') {
    return makeError('invalid_id', targetPath, {
      field: 'id',
      got: roleId,
      hint: '"sessions" is reserved for session selections and cannot be used as a role ID.',
    })
  }
  if (!ROLE_ID_RE.test(roleId)) {
    return makeError('invalid_id', targetPath, {
      field: 'id',
      got: roleId,
      hint: 'roleId must match ^[a-z0-9][a-z0-9_-]{0,63}$.',
    })
  }

  const parsed = parseFrontmatterDocument(text)
  if (!parsed.ok) {
    return makeError('invalid_yaml', targetPath, { line: parsed.line, hint: parsed.hint })
  }
  const { data, fieldLines, body, bodyStartLine } = parsed

  for (const key of Object.keys(data)) {
    if (!ROLE_FRONTMATTER_KEYS.has(key)) {
      return makeError('invalid_field', targetPath, {
        line: fieldLines[key],
        field: key,
        got: key,
        allowed: [...ROLE_FRONTMATTER_KEYS],
        hint: `Unknown ROLE.md frontmatter key "${key}". Inline skills belong in skills/<skillName>/SKILL.md.`,
      })
    }
  }

  const existing = roles.find(r => r.id === roleId) ?? null
  const currentRev = existing ? (roleRevs.get(roleId) ?? 1) : 0
  let nextRev

  if (existing) {
    if (checkBeforeRev && typeof beforeText === 'string') {
      const beforeParsed = parseFrontmatterDocument(beforeText)
      if (beforeParsed.ok && beforeParsed.data.rev !== undefined && beforeParsed.data.rev !== currentRev) {
        return makeError('rev_conflict', targetPath, {
          line: fieldLines.rev ?? 2,
          field: 'rev',
          got: beforeParsed.data.rev,
          currentRev,
          allowed: [currentRev],
          hint: `Keep rev: ${currentRev} unchanged; re-read the latest file before editing.`,
        })
      }
    }
    if (!Number.isInteger(data.rev) || data.rev !== currentRev) {
      return makeError('rev_conflict', targetPath, {
        line: fieldLines.rev ?? 2,
        field: 'rev',
        got: data.rev ?? null,
        currentRev,
        allowed: [currentRev],
        hint: `Keep rev: ${currentRev} unchanged when editing ROLE.md; the host increments rev on accept.`,
      })
    }
    nextRev = currentRev + 1
  } else {
    if (roles.length >= MAX_ROLES) {
      return makeError('size_limit_exceeded', targetPath, {
        field: 'roles',
        got: roles.length + 1,
        allowed: `1..${MAX_ROLES}`,
        hint: `At most ${MAX_ROLES} roles are allowed.`,
      })
    }
    if (data.rev !== undefined && data.rev !== null) {
      if (!Number.isInteger(data.rev) || data.rev < 1) {
        return makeError('invalid_field', targetPath, {
          line: fieldLines.rev,
          field: 'rev',
          got: data.rev,
          allowed: [1],
          hint: 'Omit rev or set rev: 1 when creating a new role.',
        })
      }
      if (data.rev !== 1) {
        return makeError('rev_conflict', targetPath, {
          line: fieldLines.rev,
          field: 'rev',
          got: data.rev,
          currentRev: 0,
          allowed: [1],
          hint: 'Omit rev or set rev: 1 when creating a new role.',
        })
      }
    }
    nextRev = 1
  }

  if (data.id !== undefined && data.id !== null) {
    if (typeof data.id !== 'string' || data.id !== roleId) {
      return makeError('invalid_field', targetPath, {
        line: fieldLines.id,
        field: 'id',
        got: data.id,
        allowed: [roleId],
        hint: `Frontmatter id must match directory name "${roleId}".`,
      })
    }
  }

  if (typeof data.name !== 'string' || !data.name.trim()) {
    return makeError('missing_field', targetPath, {
      line: fieldLines.name ?? 2,
      field: 'name',
      got: data.name ?? null,
      hint: `Role name must be a non-empty string (1..${LIMITS.name} chars).`,
    })
  }
  const roleName = data.name.trim()
  if (roleName.length > LIMITS.name) {
    return makeError('size_limit_exceeded', targetPath, {
      line: fieldLines.name,
      field: 'name',
      got: roleName.length,
      allowed: `1..${LIMITS.name}`,
      hint: `Role name must be at most ${LIMITS.name} characters.`,
    })
  }

  let icon = ''
  if (data.icon !== undefined && data.icon !== null) {
    if (typeof data.icon !== 'string') {
      return makeError('invalid_field', targetPath, {
        line: fieldLines.icon,
        field: 'icon',
        got: data.icon,
        hint: `Role icon must be a string (at most ${LIMITS.icon} chars).`,
      })
    }
    icon = data.icon.trim()
    if (icon.length > LIMITS.icon) {
      return makeError('size_limit_exceeded', targetPath, {
        line: fieldLines.icon,
        field: 'icon',
        got: icon.length,
        allowed: `0..${LIMITS.icon}`,
        hint: `Role icon must be at most ${LIMITS.icon} characters.`,
      })
    }
  }

  let description = ''
  if (data.description !== undefined && data.description !== null) {
    if (typeof data.description !== 'string') {
      return makeError('invalid_field', targetPath, {
        line: fieldLines.description,
        field: 'description',
        got: data.description,
        hint: `Role description must be a string (at most ${LIMITS.description} chars).`,
      })
    }
    description = data.description.trim()
    if (description.length > LIMITS.description) {
      return makeError('size_limit_exceeded', targetPath, {
        line: fieldLines.description,
        field: 'description',
        got: description.length,
        allowed: `0..${LIMITS.description}`,
        hint: `Role description must be at most ${LIMITS.description} characters.`,
      })
    }
  }

  let isBuiltin = existing ? Boolean(existing.builtin) : false
  if (data.builtin !== undefined && data.builtin !== null) {
    if (typeof data.builtin !== 'boolean') {
      return makeError('invalid_field', targetPath, {
        line: fieldLines.builtin,
        field: 'builtin',
        got: data.builtin,
        allowed: [true, false],
        hint: 'builtin must be a boolean (true or false).',
      })
    }
    isBuiltin = data.builtin
  }
  if (isBuiltin && !BUILTIN_IDS.has(roleId)) {
    return makeError('invalid_field', targetPath, {
      line: fieldLines.builtin,
      field: 'builtin',
      got: true,
      allowed: [false],
      hint: `Only built-in role IDs (${[...BUILTIN_IDS].join(', ')}) may set builtin: true.`,
    })
  }

  const localSkills = []
  if (data.localSkills !== undefined && data.localSkills !== null) {
    if (!Array.isArray(data.localSkills)) {
      return makeError('invalid_field', targetPath, {
        line: fieldLines.localSkills,
        field: 'localSkills',
        got: data.localSkills,
        hint: `localSkills must be an array of at most ${MAX_SKILLS} kebab-case skill names.`,
      })
    }
    if (data.localSkills.length > MAX_SKILLS) {
      return makeError('size_limit_exceeded', targetPath, {
        line: fieldLines.localSkills,
        field: 'localSkills',
        got: data.localSkills.length,
        allowed: `0..${MAX_SKILLS}`,
        hint: `localSkills can contain at most ${MAX_SKILLS} names.`,
      })
    }
    const inlineNames = new Set((existing?.skills ?? []).map(s => s.name))
    const seenLocal = new Set()
    for (const item of data.localSkills) {
      if (typeof item !== 'string' || item.length > 64 || !SKILL_NAME_RE.test(item)) {
        return makeError('invalid_id', targetPath, {
          line: fieldLines.localSkills,
          field: 'localSkills',
          got: item,
          hint: 'Each localSkills entry must be kebab-case (^[a-z0-9]+(?:-[a-z0-9]+)*$, max 64 chars).',
        })
      }
      if (seenLocal.has(item)) {
        return makeError('invalid_field', targetPath, {
          line: fieldLines.localSkills,
          field: 'localSkills',
          got: item,
          hint: `Duplicate skill "${item}" in localSkills.`,
        })
      }
      if (inlineNames.has(item)) {
        return makeError('invalid_field', targetPath, {
          line: fieldLines.localSkills,
          field: 'localSkills',
          got: item,
          hint: `Skill "${item}" conflicts with inline skill skills/${item}/SKILL.md on this role.`,
        })
      }
      seenLocal.add(item)
      localSkills.push(item)
    }
  }

  if (data.updatedAt !== undefined && data.updatedAt !== null) {
    if (typeof data.updatedAt !== 'number' || !Number.isFinite(data.updatedAt) || data.updatedAt < 0) {
      return makeError('invalid_field', targetPath, {
        line: fieldLines.updatedAt,
        field: 'updatedAt',
        got: data.updatedAt,
        hint: 'updatedAt must be a non-negative epoch millisecond number.',
      })
    }
  }

  if (!body.trim()) {
    return makeError('missing_field', targetPath, {
      line: bodyStartLine,
      field: 'prompt',
      got: '',
      hint: 'ROLE.md Markdown body (system prompt) must be non-empty.',
    })
  }
  if (body.length > LIMITS.prompt) {
    return makeError('size_limit_exceeded', targetPath, {
      line: bodyStartLine,
      field: 'prompt',
      got: body.length,
      allowed: `1..${LIMITS.prompt}`,
      hint: `Role prompt body must be at most ${LIMITS.prompt} characters.`,
    })
  }

  const rolePatch = {
    id: roleId,
    name: roleName,
    icon,
    description,
    prompt: body,
    localSkills,
    ...(isBuiltin ? { builtin: roleId } : {}),
    updatedAt: now,
  }
  const normalizedText = serializeRoleMd(rolePatch, nextRev)
  return {
    ok: true,
    kind: 'role',
    roleId,
    rolePatch,
    baseRev: currentRev,
    nextRev,
    isNew: !existing,
    normalizedText,
    receipt: { roleId, rev: nextRev },
  }
}

function validateSkillContent(roleId, skillName, text, targetPath, { roles }) {
  if (roleId === 'sessions' || !ROLE_ID_RE.test(roleId)) {
    return makeError('invalid_id', targetPath, {
      field: 'roleId',
      got: roleId,
      hint: 'roleId must match ^[a-z0-9][a-z0-9_-]{0,63}$ and cannot be "sessions".',
    })
  }
  if (!SKILL_NAME_RE.test(skillName) || skillName.length > 64) {
    return makeError('invalid_id', targetPath, {
      field: 'name',
      got: skillName,
      hint: 'skillName must be kebab-case (^[a-z0-9]+(?:-[a-z0-9]+)*$, max 64 chars).',
    })
  }

  const role = roles.find(r => r.id === roleId)
  if (!role) {
    return makeError('missing_field', targetPath, {
      field: 'roleId',
      got: roleId,
      allowed: roles.map(r => r.id),
      hint: `Role "${roleId}" does not exist. Create ${roleId}/ROLE.md before adding inline skills.`,
    })
  }

  if (Array.isArray(role.localSkills) && role.localSkills.includes(skillName)) {
    return makeError('invalid_field', targetPath, {
      field: 'name',
      got: skillName,
      hint: `Inline skill "${skillName}" conflicts with localSkills on role "${roleId}". Remove it from localSkills or choose another name.`,
    })
  }

  const exists = role.skills.some(s => s.name === skillName)
  if (!exists && role.skills.length >= MAX_SKILLS) {
    return makeError('size_limit_exceeded', targetPath, {
      field: 'skills',
      got: role.skills.length + 1,
      allowed: `1..${MAX_SKILLS}`,
      hint: `A role can have at most ${MAX_SKILLS} inline skills.`,
    })
  }

  const parsed = parseFrontmatterDocument(text)
  if (!parsed.ok) {
    return makeError('invalid_yaml', targetPath, { line: parsed.line, hint: parsed.hint })
  }
  const { data, fieldLines, body, bodyStartLine } = parsed

  for (const key of Object.keys(data)) {
    if (!SKILL_FRONTMATTER_KEYS.has(key)) {
      return makeError('invalid_field', targetPath, {
        line: fieldLines[key],
        field: key,
        got: key,
        allowed: [...SKILL_FRONTMATTER_KEYS],
        hint: `Unknown SKILL.md frontmatter key "${key}".`,
      })
    }
  }

  if (fieldLines.name && typeof data.name !== 'string') {
    const token = text.split('\n', fieldLines.name).at(-1).slice('name:'.length).trim()
    if (token === skillName) data.name = token
  }
  if (typeof data.name !== 'string' || !data.name.trim()) {
    return makeError('missing_field', targetPath, {
      line: fieldLines.name ?? 2,
      field: 'name',
      got: data.name ?? null,
      allowed: [skillName],
      hint: `SKILL.md frontmatter must set name: ${skillName}.`,
    })
  }
  if (data.name.trim() !== skillName) {
    return makeError('invalid_field', targetPath, {
      line: fieldLines.name,
      field: 'name',
      got: data.name,
      allowed: [skillName],
      hint: `Frontmatter name must match directory name "${skillName}".`,
    })
  }

  if (typeof data.description !== 'string' || !data.description.trim()) {
    return makeError('missing_field', targetPath, {
      line: fieldLines.description ?? 2,
      field: 'description',
      got: data.description ?? null,
      hint: `Skill description must be a non-empty string (1..${LIMITS.skillDescription} chars).`,
    })
  }
  const description = data.description.trim()
  if (description.length > LIMITS.skillDescription) {
    return makeError('size_limit_exceeded', targetPath, {
      line: fieldLines.description,
      field: 'description',
      got: description.length,
      allowed: `1..${LIMITS.skillDescription}`,
      hint: `Skill description must be at most ${LIMITS.skillDescription} characters.`,
    })
  }

  let whenToUse = ''
  if (data.whenToUse !== undefined && data.whenToUse !== null) {
    if (typeof data.whenToUse !== 'string') {
      return makeError('invalid_field', targetPath, {
        line: fieldLines.whenToUse,
        field: 'whenToUse',
        got: data.whenToUse,
        hint: `whenToUse must be a string (at most ${LIMITS.whenToUse} chars).`,
      })
    }
    whenToUse = data.whenToUse.trim()
    if (whenToUse.length > LIMITS.whenToUse) {
      return makeError('size_limit_exceeded', targetPath, {
        line: fieldLines.whenToUse,
        field: 'whenToUse',
        got: whenToUse.length,
        allowed: `0..${LIMITS.whenToUse}`,
        hint: `whenToUse must be at most ${LIMITS.whenToUse} characters.`,
      })
    }
  }

  if (!body.trim()) {
    return makeError('missing_field', targetPath, {
      line: bodyStartLine,
      field: 'content',
      got: '',
      hint: 'SKILL.md Markdown body (skill content) must be non-empty.',
    })
  }
  if (body.length > LIMITS.skillContent) {
    return makeError('size_limit_exceeded', targetPath, {
      line: bodyStartLine,
      field: 'content',
      got: body.length,
      allowed: `1..${LIMITS.skillContent}`,
      hint: `Skill content must be at most ${LIMITS.skillContent} characters.`,
    })
  }

  const skill = {
    name: skillName,
    description,
    ...(whenToUse ? { whenToUse } : {}),
    content: body,
  }
  return {
    ok: true,
    kind: 'skill',
    roleId,
    skill,
    normalizedText: serializeSkillMd(skill),
    receipt: { roleId, skill: skillName },
  }
}

function validateSessionContent(safeSessionId, text, targetPath, { roles, safeToSessionId, now = Date.now() }) {
  if (!safeSessionId || safeSessionId.length > 200) {
    return makeError('invalid_id', targetPath, {
      field: 'sessionId',
      got: safeSessionId,
      hint: 'Session filename stem must be 1..200 characters.',
    })
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return makeError('invalid_yaml', targetPath, {
      line: 1,
      hint: 'Session selection file must be valid JSON: { "roleId": "<roleId>" | null, "at": <epochMs> }.',
    })
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return makeError('invalid_field', targetPath, {
      line: 1,
      field: 'roleId',
      got: parsed,
      hint: 'Session selection must be a JSON object with "roleId" and optional "at".',
    })
  }

  const rawSessionId = typeof parsed.sessionId === 'string' && parsed.sessionId.length > 0 && parsed.sessionId.length <= 200
    ? parsed.sessionId
    : (safeToSessionId.get(safeSessionId) ?? safeSessionId)

  const roleId = parsed.roleId === undefined ? null : parsed.roleId
  if (roleId !== null) {
    if (typeof roleId !== 'string' || !ROLE_ID_RE.test(roleId)) {
      return makeError('invalid_id', targetPath, {
        field: 'roleId',
        got: roleId,
        allowed: [null, ...roles.map(r => r.id)],
        hint: 'roleId must be an existing role ID or null to clear the session selection.',
      })
    }
    if (!roles.some(r => r.id === roleId)) {
      return makeError('invalid_field', targetPath, {
        field: 'roleId',
        got: roleId,
        allowed: [null, ...roles.map(r => r.id)],
        hint: `Role "${roleId}" does not exist. Choose an existing role ID or null.`,
      })
    }
  }

  let at = now
  if (parsed.at !== undefined && parsed.at !== null) {
    if (typeof parsed.at !== 'number' || !Number.isFinite(parsed.at) || parsed.at < 0) {
      return makeError('invalid_field', targetPath, {
        field: 'at',
        got: parsed.at,
        hint: '"at" must be a non-negative epoch millisecond number.',
      })
    }
    at = Math.trunc(parsed.at)
  }

  return {
    ok: true,
    kind: 'session',
    sessionId: rawSessionId,
    safeSessionId,
    roleId,
    at,
    normalizedText: serializeSessionJson(rawSessionId, { roleId, at }),
    receipt: { sessionId: rawSessionId, roleId },
  }
}

export function createRolesFsStore({
  rolesRoot,
  getLibrary,
  getSessions,
  applyExternalMutation,
  enqueue,
  awaitReady,
  logger,
}) {
  const echoSuppressor = createEchoSuppressor(5000)
  const roleRevs = new Map()
  const safeToSessionId = new Map()
  const watchers = new Map()
  let recursiveWatcher = null
  let debounceTimer = null
  let pendingRels = new Set()
  let pendingFullScan = false
  let disposed = false

  const schemaPath = join(rolesRoot, '_SCHEMA.md')
  const orderPath = join(rolesRoot, '_order.yaml')
  const migratedPath = join(rolesRoot, '.migrated.json')
  const sessionsDir = join(rolesRoot, 'sessions')

  const roleDirOf = roleId => join(rolesRoot, roleId)
  const roleMdPathOf = roleId => join(rolesRoot, roleId, 'ROLE.md')
  const skillsDirOf = roleId => join(rolesRoot, roleId, 'skills')
  const skillDirOf = (roleId, skillName) => join(rolesRoot, roleId, 'skills', skillName)
  const skillMdPathOf = (roleId, skillName) => join(rolesRoot, roleId, 'skills', skillName, 'SKILL.md')
  const sessionFileOf = sessionId => join(sessionsDir, `${safePathSegment(sessionId)}.json`)

  const indexSessionId = sessionId => {
    safeToSessionId.set(safePathSegment(sessionId), sessionId)
  }

  const writeErrorSidecar = async (targetPath, errorEnvelope) => {
    const payload = `${JSON.stringify({ ok: false, ...errorEnvelope }, null, 2)}\n`
    await writeFileAtomic(errorSidecarPath(targetPath), payload, { readOnly: true, echoSuppressor }).catch(() => {})
  }

  const clearSidecars = async targetPath => {
    await removeFileSafe(errorSidecarPath(targetPath))
    await removeFileSafe(conflictSidecarPath(targetPath))
  }

  const ensureSchema = async () => {
    await mkdir(rolesRoot, { recursive: true })
    await mkdir(sessionsDir, { recursive: true })
    await writeFileAtomic(schemaPath, ROLES_SCHEMA_MD, {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })
  }

  const writeRoleFiles = async (role, prevRole = null, { forceRevBump = false } = {}) => {
    const prevRev = roleRevs.get(role.id)
    const metaChanged = !prevRole
      || prevRole.name !== role.name
      || prevRole.icon !== role.icon
      || prevRole.description !== role.description
      || prevRole.prompt !== role.prompt
      || prevRole.builtin !== role.builtin
      || prevRole.updatedAt !== role.updatedAt
      || JSON.stringify(prevRole.localSkills ?? []) !== JSON.stringify(role.localSkills ?? [])
    const nextRev = prevRev === undefined ? 1 : (metaChanged || forceRevBump ? prevRev + 1 : prevRev)
    roleRevs.set(role.id, nextRev)

    const rolePath = roleMdPathOf(role.id)
    if (prevRev === undefined || metaChanged || forceRevBump) {
      await writeFileAtomic(rolePath, serializeRoleMd(role, nextRev), { echoSuppressor })
      await clearSidecars(rolePath)
    }

    const nextSkillNames = new Set(role.skills.map(s => s.name))
    const prevSkillMap = new Map((prevRole?.skills ?? []).map(s => [s.name, s]))
    for (const skill of role.skills) {
      const prevSkill = prevSkillMap.get(skill.name)
      const changed = !prevSkill
        || prevSkill.description !== skill.description
        || (prevSkill.whenToUse ?? '') !== (skill.whenToUse ?? '')
        || prevSkill.content !== skill.content
      if (!prevRole || changed) {
        const sPath = skillMdPathOf(role.id, skill.name)
        await writeFileAtomic(sPath, serializeSkillMd(skill), { echoSuppressor })
        await clearSidecars(sPath)
      }
    }
    if (prevRole) {
      for (const oldSkill of prevRole.skills) {
        if (!nextSkillNames.has(oldSkill.name)) {
          await rm(skillDirOf(role.id, oldSkill.name), { recursive: true, force: true }).catch(() => {})
        }
      }
    }
  }

  const syncFullToDisk = async (library, sessions) => {
    await ensureSchema()
    for (const role of library.roles) {
      if (!roleRevs.has(role.id)) roleRevs.set(role.id, 1)
      await writeFileAtomic(roleMdPathOf(role.id), serializeRoleMd(role, roleRevs.get(role.id)), { echoSuppressor })
      for (const skill of role.skills) {
        await writeFileAtomic(skillMdPathOf(role.id, skill.name), serializeSkillMd(skill), { echoSuppressor })
      }
    }
    await writeFileAtomic(orderPath, serializeOrderYaml(library.roles.map(r => r.id)), { echoSuppressor })
    for (const [sessionId, sel] of sessions) {
      indexSessionId(sessionId)
      await writeFileAtomic(sessionFileOf(sessionId), serializeSessionJson(sessionId, sel), { echoSuppressor })
    }
  }

  const verifyDiskReadable = async (library, sessions) => {
    const orderRaw = await readFile(orderPath, 'utf8')
    const orderCheck = validateOrderContent(orderRaw, orderPath, library.roles)
    if (!orderCheck.ok) throw new Error(`Migration verification failed on _order.yaml: ${orderCheck.error.hint}`)

    for (const role of library.roles) {
      const rolePath = roleMdPathOf(role.id)
      const raw = await readFile(rolePath, 'utf8')
      const parsed = parseFrontmatterDocument(raw)
      if (!parsed.ok) throw new Error(`Migration verification failed on ${role.id}/ROLE.md: ${parsed.hint}`)
      for (const skill of role.skills) {
        const sPath = skillMdPathOf(role.id, skill.name)
        const sRaw = await readFile(sPath, 'utf8')
        const sParsed = parseFrontmatterDocument(sRaw)
        if (!sParsed.ok) throw new Error(`Migration verification failed on ${role.id}/skills/${skill.name}/SKILL.md: ${sParsed.hint}`)
      }
    }
    for (const [sessionId] of sessions) {
      const sRaw = await readFile(sessionFileOf(sessionId), 'utf8')
      const parsed = JSON.parse(sRaw)
      if (!parsed || typeof parsed.roleId !== 'string') {
        throw new Error(`Migration verification failed on session ${sessionId}`)
      }
    }
  }

  const loadRoleSkillsFromDisk = async (roleId, localSkills, existingSkills = []) => {
    const dir = skillsDirOf(roleId)
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return []
    }
    const localSet = new Set(localSkills ?? [])
    const existingOrder = new Map(existingSkills.map((s, idx) => [s.name, idx]))
    const skillDirs = entries
      .filter(e => e.isDirectory() && !e.name.startsWith('.') && SKILL_NAME_RE.test(e.name) && e.name.length <= 64)
      .map(e => e.name)
      .toSorted((a, b) => {
        const ia = existingOrder.get(a)
        const ib = existingOrder.get(b)
        if (ia !== undefined && ib !== undefined) return ia - ib
        if (ia !== undefined) return -1
        if (ib !== undefined) return 1
        return a.localeCompare(b)
      })

    const loaded = []
    for (const skillName of skillDirs) {
      if (loaded.length >= MAX_SKILLS) break
      const sPath = skillMdPathOf(roleId, skillName)
      let raw
      try {
        await assertRealpathWithin(rolesRoot, sPath)
        raw = await readFile(sPath, 'utf8')
      } catch {
        continue
      }
      if (localSet.has(skillName)) {
        await writeErrorSidecar(sPath, {
          code: 'invalid_field',
          path: sPath,
          field: 'name',
          got: skillName,
          hint: `Inline skill "${skillName}" conflicts with localSkills on role "${roleId}".`,
        })
        continue
      }
      const fakeRole = { id: roleId, skills: loaded, localSkills }
      const checked = validateSkillContent(roleId, skillName, raw, sPath, { roles: [fakeRole] })
      if (!checked.ok) {
        await writeErrorSidecar(sPath, checked.error)
        continue
      }
      await clearSidecars(sPath)
      loaded.push(checked.skill)
    }
    return loaded
  }

  const loadFullFromDisk = async fallbackLibrary => {
    await ensureSchema()
    const fallbackById = new Map((fallbackLibrary?.roles ?? []).map(r => [r.id, r]))
    let entries = []
    try {
      entries = await readdir(rolesRoot, { withFileTypes: true })
    } catch {}

    const loadedById = new Map()
    roleRevs.clear()

    const candidateDirs = entries
      .filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'sessions' && ROLE_ID_RE.test(e.name))
      .map(e => e.name)
      .toSorted((a, b) => a.localeCompare(b))

    for (const roleId of candidateDirs) {
      if (loadedById.size >= MAX_ROLES) break
      const rPath = roleMdPathOf(roleId)
      let raw
      try {
        await assertRealpathWithin(rolesRoot, rPath)
        raw = await readFile(rPath, 'utf8')
      } catch {
        continue
      }
      const parsed = parseFrontmatterDocument(raw)
      if (!parsed.ok) {
        await writeErrorSidecar(rPath, { code: 'invalid_yaml', path: rPath, line: parsed.line, hint: parsed.hint })
        const fb = fallbackById.get(roleId)
        if (fb) {
          loadedById.set(roleId, fb)
          roleRevs.set(roleId, 1)
        }
        continue
      }
      const hasValidRev = Number.isInteger(parsed.data.rev) && parsed.data.rev >= 1
      const diskRev = hasValidRev ? parsed.data.rev : 1
      const tempRoles = hasValidRev ? [{ id: roleId, skills: [] }] : []
      const tempRevs = hasValidRev ? new Map([[roleId, diskRev]]) : new Map()
      const checked = validateRoleContent(roleId, raw, rPath, {
        roles: tempRoles,
        roleRevs: tempRevs,
        now: typeof parsed.data.updatedAt === 'number' && Number.isFinite(parsed.data.updatedAt) ? parsed.data.updatedAt : 0,
      })
      if (!checked.ok) {
        await writeErrorSidecar(rPath, checked.error)
        const fb = fallbackById.get(roleId)
        if (fb) {
          loadedById.set(roleId, fb)
          roleRevs.set(roleId, diskRev)
        }
        continue
      }
      await clearSidecars(rPath)
      const fb = fallbackById.get(roleId)
      const skills = await loadRoleSkillsFromDisk(roleId, checked.rolePatch.localSkills, fb?.skills ?? [])
      const role = { ...checked.rolePatch, skills }
      if (!hasValidRev) {
        await writeFileAtomic(rPath, serializeRoleMd(role, diskRev), { echoSuppressor })
      }
      loadedById.set(roleId, role)
      roleRevs.set(roleId, diskRev)
    }

    let orderedRoles = [...loadedById.values()]
    try {
      const orderRaw = await readFile(orderPath, 'utf8')
      const orderCheck = validateOrderContent(orderRaw, orderPath, orderedRoles)
      if (orderCheck.ok) {
        orderedRoles = orderCheck.orderedIds.map(id => loadedById.get(id)).filter(Boolean)
        await clearSidecars(orderPath)
      } else {
        await writeErrorSidecar(orderPath, orderCheck.error)
      }
    } catch {
      await writeFileAtomic(orderPath, serializeOrderYaml(orderedRoles.map(r => r.id)), { echoSuppressor })
    }

    const loadedSessions = new Map()
    safeToSessionId.clear()
    let sessionEntries = []
    try {
      sessionEntries = await readdir(sessionsDir, { withFileTypes: true })
    } catch {}
    const roleIdSet = new Set(orderedRoles.map(r => r.id))
    const staleFiles = []
    for (const entry of sessionEntries) {
      if (!entry.isFile() || entry.name.startsWith('.') || !entry.name.endsWith('.json') || entry.name.endsWith('.error.json')) continue
      const safeId = entry.name.slice(0, -'.json'.length)
      const sPath = join(sessionsDir, entry.name)
      let raw
      try {
        await assertRealpathWithin(rolesRoot, sPath)
        raw = await readFile(sPath, 'utf8')
      } catch {
        continue
      }
      const checked = validateSessionContent(safeId, raw, sPath, {
        roles: orderedRoles,
        safeToSessionId,
        now: Date.now(),
      })
      if (!checked.ok) {
        await writeErrorSidecar(sPath, checked.error)
        continue
      }
      await clearSidecars(sPath)
      if (checked.roleId === null || !roleIdSet.has(checked.roleId)) {
        staleFiles.push(sPath)
        continue
      }
      indexSessionId(checked.sessionId)
      loadedSessions.set(checked.sessionId, { roleId: checked.roleId, at: checked.at })
    }

    if (loadedSessions.size > MAX_SESSIONS) {
      const sorted = [...loadedSessions.entries()].toSorted((a, b) => a[1].at - b[1].at)
      const excess = sorted.slice(0, loadedSessions.size - MAX_SESSIONS)
      for (const [sid] of excess) {
        loadedSessions.delete(sid)
        staleFiles.push(sessionFileOf(sid))
      }
    }
    for (const stalePath of staleFiles) {
      await removeFileSafe(stalePath)
    }

    return {
      library: { version: 1, roles: orderedRoles },
      sessions: loadedSessions,
    }
  }

  const initialize = async (domainLibrary, domainSessions) => {
    await ensureSchema()
    let hasMigrated = false
    try {
      const raw = await readFile(migratedPath, 'utf8')
      const parsed = JSON.parse(raw)
      if (parsed && parsed.version === 1) hasMigrated = true
    } catch {}

    if (!hasMigrated) {
      roleRevs.clear()
      for (const role of domainLibrary.roles) roleRevs.set(role.id, 1)
      await syncFullToDisk(domainLibrary, domainSessions)
      await verifyDiskReadable(domainLibrary, domainSessions)
      const marker = {
        version: 1,
        migratedAt: Date.now(),
        sourceDomain: 'roles',
        itemCount: domainLibrary.roles.length,
      }
      await writeFileAtomic(migratedPath, `${JSON.stringify(marker, null, 2)}\n`, {
        readOnly: true,
        echoSuppressor,
      })
      return {
        migrated: true,
        library: domainLibrary,
        sessions: domainSessions,
      }
    }

    const diskState = await loadFullFromDisk(domainLibrary)
    return {
      migrated: false,
      library: diskState.library,
      sessions: diskState.sessions,
    }
  }

  const syncOpChanges = async ({ prevLibrary, nextLibrary, select, prunedSessionIds }) => {
    const prevById = new Map(prevLibrary.roles.map(r => [r.id, r]))
    const nextById = new Map(nextLibrary.roles.map(r => [r.id, r]))

    for (const [oldId] of prevById) {
      if (!nextById.has(oldId)) {
        roleRevs.delete(oldId)
        await rm(roleDirOf(oldId), { recursive: true, force: true }).catch(() => {})
      }
    }

    for (const role of nextLibrary.roles) {
      const prevRole = prevById.get(role.id) ?? null
      await writeRoleFiles(role, prevRole)
    }

    const prevOrder = prevLibrary.roles.map(r => r.id).join('\0')
    const nextOrder = nextLibrary.roles.map(r => r.id).join('\0')
    if (prevOrder !== nextOrder) {
      await writeFileAtomic(orderPath, serializeOrderYaml(nextLibrary.roles.map(r => r.id)), { echoSuppressor })
      await clearSidecars(orderPath)
    }

    if (select) {
      if (select.roleId === null) {
        const target = sessionFileOf(select.sessionId)
        await removeFileSafe(target)
        await clearSidecars(target)
      } else {
        indexSessionId(select.sessionId)
        const target = sessionFileOf(select.sessionId)
        const sel = getSessions().get(select.sessionId) ?? { roleId: select.roleId, at: Date.now() }
        await writeFileAtomic(target, serializeSessionJson(select.sessionId, sel), { echoSuppressor })
        await clearSidecars(target)
      }
    }

    if (Array.isArray(prunedSessionIds)) {
      for (const sid of prunedSessionIds) {
        const target = sessionFileOf(sid)
        await removeFileSafe(target)
        await clearSidecars(target)
      }
    }

    await reconcileFallbackWatchers()
  }

  const validateWrite = async ({ path, canonicalPath, beforeText, afterText }) => {
    await awaitReady()
    const target = canonicalPath || path
    let resolved
    try {
      resolved = await assertRealpathWithin(rolesRoot, target)
    } catch {
      return makeError('invalid_path', target, {
        hint: 'Path must stay inside the roles directory without escaping via symlinks.',
      })
    }
    if (isProtectedReadOnlyPath(resolved)) {
      return makeError('read_only_path', resolved, {
        hint: 'Schema, migration marker, error, and conflict files are read-only.',
      })
    }
    const canonicalRoot = await canonicalizeNearest(rolesRoot)
    const kindInfo = classifyRolesPath(canonicalRoot, resolved)
    const roles = getLibrary().roles

    if (kindInfo.kind === 'order') {
      const res = validateOrderContent(afterText, resolved, roles)
      if (!res.ok) return res
      return { ok: true, canonicalPath: resolved, normalizedText: res.normalizedText, kind: 'order', orderedIds: res.orderedIds, receipt: { file: '_order.yaml', count: res.orderedIds.length } }
    }
    if (kindInfo.kind === 'role') {
      const res = validateRoleContent(kindInfo.roleId, afterText, resolved, {
        roles,
        roleRevs,
        beforeText,
        checkBeforeRev: true,
        now: Date.now(),
      })
      if (!res.ok) return res
      return {
        ok: true,
        canonicalPath: resolved,
        normalizedText: res.normalizedText,
        kind: 'role',
        roleId: res.roleId,
        rolePatch: res.rolePatch,
        baseRev: res.baseRev,
        nextRev: res.nextRev,
        isNew: res.isNew,
        receipt: res.receipt,
      }
    }
    if (kindInfo.kind === 'skill') {
      const res = validateSkillContent(kindInfo.roleId, kindInfo.skillName, afterText, resolved, { roles })
      if (!res.ok) return res
      return {
        ok: true,
        canonicalPath: resolved,
        normalizedText: res.normalizedText,
        kind: 'skill',
        roleId: res.roleId,
        skill: res.skill,
        receipt: res.receipt,
      }
    }
    if (kindInfo.kind === 'session') {
      const res = validateSessionContent(kindInfo.safeSessionId, afterText, resolved, {
        roles,
        safeToSessionId,
        now: Date.now(),
      })
      if (!res.ok) return res
      return {
        ok: true,
        canonicalPath: resolved,
        normalizedText: res.normalizedText,
        kind: 'session',
        sessionId: res.sessionId,
        roleId: res.roleId,
        at: res.at,
        receipt: res.receipt,
      }
    }
    return makeError('invalid_field', resolved, {
      hint: 'Unsupported path in roles mount. Allowed paths: _order.yaml, <roleId>/ROLE.md, <roleId>/skills/<skillName>/SKILL.md, sessions/<sessionId>.json.',
    })
  }

  const commitWrite = async ({ path, canonicalPath, afterText, validation, result }) => {
    await awaitReady()
    const target = canonicalPath || path
    const resolved = await canonicalizeNearest(target)

    return enqueue(async () => {
      if (disposed) return undefined
      const metaSource = validation ?? result
      const meta = metaSource && metaSource.ok === true
        ? metaSource
        : await validateWrite({ path, canonicalPath: resolved, afterText })
      if (!meta || meta.ok === false) return meta && meta.ok === false ? meta : undefined

      if (meta.kind === 'role') {
        const liveRole = getLibrary().roles.find(r => r.id === meta.roleId) ?? null
        const liveRev = liveRole ? (roleRevs.get(meta.roleId) ?? 1) : 0
        if (!meta.isNew) {
          if (!liveRole) {
            return makeError('invalid_id', resolved, {
              field: 'id',
              got: meta.roleId,
              hint: `Role "${meta.roleId}" was deleted concurrently.`,
            })
          }
          if (Number.isInteger(meta.baseRev) && liveRev !== meta.baseRev) {
            const liveText = serializeRoleMd(liveRole, liveRev)
            echoSuppressor.record(resolved, liveText)
            await writeFileAtomic(resolved, liveText, { skipIfUnchanged: true, echoSuppressor }).catch(() => {})
            return makeError('rev_conflict', resolved, {
              field: 'rev',
              got: meta.baseRev,
              currentRev: liveRev,
              allowed: [liveRev],
              hint: `Role changed concurrently (rev ${meta.baseRev} vs current ${liveRev}); re-read ROLE.md before editing.`,
            })
          }
        } else if (liveRole) {
          const liveText = serializeRoleMd(liveRole, liveRev)
          echoSuppressor.record(resolved, liveText)
          await writeFileAtomic(resolved, liveText, { skipIfUnchanged: true, echoSuppressor }).catch(() => {})
          return makeError('rev_conflict', resolved, {
            field: 'rev',
            got: 1,
            currentRev: liveRev,
            allowed: [liveRev],
            hint: `Role "${meta.roleId}" was created concurrently (current rev ${liveRev}); re-read ROLE.md before editing.`,
          })
        }
        if (typeof afterText === 'string') {
          echoSuppressor.record(target, afterText)
          echoSuppressor.record(resolved, afterText)
        }
        await clearSidecars(resolved)
        roleRevs.set(meta.roleId, meta.nextRev)
        let orderChanged = false
        await applyExternalMutation(
          (library, sessions) => {
            const idx = library.roles.findIndex(r => r.id === meta.roleId)
            const prevSkills = idx >= 0 ? library.roles[idx].skills : []
            const updatedRole = { ...meta.rolePatch, skills: prevSkills }
            const nextRoles = idx >= 0
              ? library.roles.map((r, i) => i === idx ? updatedRole : r)
              : [...library.roles, updatedRole]
            if (idx < 0) orderChanged = true
            return { library: { ...library, roles: nextRoles }, sessions, changed: true }
          },
          { rev: meta.nextRev, path: resolved },
        )
        if (orderChanged) {
          await writeFileAtomic(orderPath, serializeOrderYaml(getLibrary().roles.map(r => r.id)), { echoSuppressor })
        }
        await reconcileFallbackWatchers()
        return { ok: true, receipt: { roleId: meta.roleId, rev: meta.nextRev } }
      }

      if (typeof afterText === 'string') {
        echoSuppressor.record(target, afterText)
        echoSuppressor.record(resolved, afterText)
      }
      await clearSidecars(resolved)

      if (meta.kind === 'skill') {
        await applyExternalMutation(
          (library, sessions) => {
            const idx = library.roles.findIndex(r => r.id === meta.roleId)
            if (idx < 0) return { library, sessions, changed: false }
            const role = library.roles[idx]
            const sIdx = role.skills.findIndex(s => s.name === meta.skill.name)
            const nextSkills = sIdx >= 0
              ? role.skills.map((s, i) => i === sIdx ? meta.skill : s)
              : [...role.skills, meta.skill]
            const updatedRole = { ...role, skills: nextSkills, updatedAt: Date.now() }
            const nextRoles = library.roles.map((r, i) => i === idx ? updatedRole : r)
            return { library: { ...library, roles: nextRoles }, sessions, changed: true }
          },
          { path: resolved },
        )
        await reconcileFallbackWatchers()
        return { receipt: { roleId: meta.roleId, skill: meta.skill.name } }
      }

      if (meta.kind === 'order') {
        await applyExternalMutation(
          (library, sessions) => {
            const byId = new Map(library.roles.map(r => [r.id, r]))
            const nextRoles = []
            const seen = new Set()
            for (const id of meta.orderedIds) {
              const role = byId.get(id)
              if (role && !seen.has(id)) {
                seen.add(id)
                nextRoles.push(role)
              }
            }
            for (const role of library.roles) {
              if (!seen.has(role.id)) nextRoles.push(role)
            }
            const changed = nextRoles.map(r => r.id).join('\0') !== library.roles.map(r => r.id).join('\0')
            return { library: changed ? { ...library, roles: nextRoles } : library, sessions, changed }
          },
          { path: resolved },
        )
        return { receipt: { file: '_order.yaml' } }
      }

      if (meta.kind === 'session') {
        if (meta.roleId === null) {
          await removeFileSafe(resolved)
        } else {
          indexSessionId(meta.sessionId)
        }
        const pruned = []
        await applyExternalMutation(
          (library, sessions) => {
            const nextSessions = new Map(sessions)
            let changed = false
            if (meta.roleId === null) {
              if (nextSessions.delete(meta.sessionId)) changed = true
            } else {
              const prev = nextSessions.get(meta.sessionId)
              if (!prev || prev.roleId !== meta.roleId || prev.at !== meta.at) {
                nextSessions.set(meta.sessionId, { roleId: meta.roleId, at: meta.at })
                changed = true
              }
            }
            if (nextSessions.size > MAX_SESSIONS) {
              const sorted = [...nextSessions.entries()].toSorted((a, b) => a[1].at - b[1].at)
              for (const [sid] of sorted.slice(0, nextSessions.size - MAX_SESSIONS)) {
                nextSessions.delete(sid)
                pruned.push(sid)
                changed = true
              }
            }
            return { library, sessions: nextSessions, changed }
          },
          { path: resolved },
        )
        for (const sid of pruned) {
          await removeFileSafe(sessionFileOf(sid))
        }
        return { receipt: { sessionId: meta.sessionId, roleId: meta.roleId } }
      }

      return undefined
    })
  }

  const handleWatchedRoleFile = async (roleId, targetPath) => {
    let raw
    try {
      await assertRealpathWithin(rolesRoot, targetPath)
      raw = await readFile(targetPath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        const current = getLibrary()
        if (!current.roles.some(r => r.id === roleId)) return
        roleRevs.delete(roleId)
        await clearSidecars(targetPath)
        const prunedSessions = []
        await applyExternalMutation(
          (library, sessions) => {
            const nextRoles = library.roles.filter(r => r.id !== roleId)
            const nextSessions = new Map(sessions)
            for (const [sid, sel] of nextSessions) {
              if (sel.roleId === roleId) {
                nextSessions.delete(sid)
                prunedSessions.push(sid)
              }
            }
            return { library: { ...library, roles: nextRoles }, sessions: nextSessions, changed: true }
          },
          { path: targetPath },
        )
        for (const sid of prunedSessions) await removeFileSafe(sessionFileOf(sid))
        await writeFileAtomic(orderPath, serializeOrderYaml(getLibrary().roles.map(r => r.id)), { echoSuppressor })
      }
      return
    }

    if (echoSuppressor.isEcho(targetPath, raw)) return

    const roles = getLibrary().roles
    const existing = roles.find(r => r.id === roleId) ?? null
    if (existing) {
      const currentRev = roleRevs.get(roleId) ?? 1
      if (raw.replaceAll('\r\n', '\n') === serializeRoleMd(existing, currentRev)) {
        echoSuppressor.record(targetPath, raw)
        await clearSidecars(targetPath)
        return
      }
    }

    const res = validateRoleContent(roleId, raw, targetPath, {
      roles,
      roleRevs,
      now: Date.now(),
    })

    if (!res.ok) {
      if (res.error.code === 'rev_conflict' && existing) {
        const currentRev = roleRevs.get(roleId) ?? 1
        await writeFileAtomic(conflictSidecarPath(targetPath), raw, { readOnly: true, echoSuppressor }).catch(() => {})
        await writeFileAtomic(targetPath, serializeRoleMd(existing, currentRev), { echoSuppressor }).catch(() => {})
      }
      await writeErrorSidecar(targetPath, res.error)
      return
    }

    await clearSidecars(targetPath)
    roleRevs.set(roleId, res.nextRev)
    await writeFileAtomic(targetPath, res.normalizedText, { echoSuppressor })

    let orderChanged = false
    const diskSkills = res.isNew ? await loadRoleSkillsFromDisk(roleId, res.rolePatch.localSkills, []) : null
    await applyExternalMutation(
      (library, sessions) => {
        const idx = library.roles.findIndex(r => r.id === roleId)
        const skills = idx >= 0 ? library.roles[idx].skills : (diskSkills ?? [])
        const updatedRole = { ...res.rolePatch, skills }
        const nextRoles = idx >= 0
          ? library.roles.map((r, i) => i === idx ? updatedRole : r)
          : [...library.roles, updatedRole]
        if (idx < 0) orderChanged = true
        return { library: { ...library, roles: nextRoles }, sessions, changed: true }
      },
      { rev: res.nextRev, path: targetPath },
    )
    if (orderChanged) {
      await writeFileAtomic(orderPath, serializeOrderYaml(getLibrary().roles.map(r => r.id)), { echoSuppressor })
    }
  }

  const handleWatchedSkillFile = async (roleId, skillName, targetPath) => {
    let raw
    try {
      await assertRealpathWithin(rolesRoot, targetPath)
      raw = await readFile(targetPath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        await clearSidecars(targetPath)
        await applyExternalMutation(
          (library, sessions) => {
            const idx = library.roles.findIndex(r => r.id === roleId)
            if (idx < 0) return { library, sessions, changed: false }
            const role = library.roles[idx]
            if (!role.skills.some(s => s.name === skillName)) return { library, sessions, changed: false }
            const updatedRole = {
              ...role,
              skills: role.skills.filter(s => s.name !== skillName),
              updatedAt: Date.now(),
            }
            const nextRoles = library.roles.map((r, i) => i === idx ? updatedRole : r)
            return { library: { ...library, roles: nextRoles }, sessions, changed: true }
          },
          { path: targetPath },
        )
      }
      return
    }

    if (echoSuppressor.isEcho(targetPath, raw)) return

    const roles = getLibrary().roles
    const existingRole = roles.find(r => r.id === roleId)
    const existingSkill = existingRole?.skills.find(s => s.name === skillName)
    if (existingSkill && raw.replaceAll('\r\n', '\n') === serializeSkillMd(existingSkill)) {
      await clearSidecars(targetPath)
      return
    }

    const res = validateSkillContent(roleId, skillName, raw, targetPath, { roles })
    if (!res.ok) {
      await writeErrorSidecar(targetPath, res.error)
      return
    }

    await clearSidecars(targetPath)
    if (raw.replaceAll('\r\n', '\n') !== res.normalizedText) {
      await writeFileAtomic(targetPath, res.normalizedText, { echoSuppressor })
    }

    await applyExternalMutation(
      (library, sessions) => {
        const idx = library.roles.findIndex(r => r.id === roleId)
        if (idx < 0) return { library, sessions, changed: false }
        const role = library.roles[idx]
        const sIdx = role.skills.findIndex(s => s.name === skillName)
        const nextSkills = sIdx >= 0
          ? role.skills.map((s, i) => i === sIdx ? res.skill : s)
          : [...role.skills, res.skill]
        const updatedRole = { ...role, skills: nextSkills, updatedAt: Date.now() }
        const nextRoles = library.roles.map((r, i) => i === idx ? updatedRole : r)
        return { library: { ...library, roles: nextRoles }, sessions, changed: true }
      },
      { path: targetPath },
    )
  }

  const handleWatchedOrderFile = async () => {
    let raw
    try {
      await assertRealpathWithin(rolesRoot, orderPath)
      raw = await readFile(orderPath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        await writeFileAtomic(orderPath, serializeOrderYaml(getLibrary().roles.map(r => r.id)), { echoSuppressor })
      }
      return
    }

    if (echoSuppressor.isEcho(orderPath, raw)) return

    const roles = getLibrary().roles
    const res = validateOrderContent(raw, orderPath, roles)
    if (!res.ok) {
      await writeErrorSidecar(orderPath, res.error)
      return
    }

    await clearSidecars(orderPath)
    if (raw.replaceAll('\r\n', '\n') !== res.normalizedText) {
      await writeFileAtomic(orderPath, res.normalizedText, { echoSuppressor })
    }

    await applyExternalMutation(
      (library, sessions) => {
        const byId = new Map(library.roles.map(r => [r.id, r]))
        const nextRoles = []
        const seen = new Set()
        for (const id of res.orderedIds) {
          const role = byId.get(id)
          if (role && !seen.has(id)) {
            seen.add(id)
            nextRoles.push(role)
          }
        }
        for (const role of library.roles) {
          if (!seen.has(role.id)) nextRoles.push(role)
        }
        const changed = nextRoles.map(r => r.id).join('\0') !== library.roles.map(r => r.id).join('\0')
        return { library: changed ? { ...library, roles: nextRoles } : library, sessions, changed }
      },
      { path: orderPath },
    )
  }

  const handleWatchedSessionFile = async (safeSessionId, targetPath) => {
    let raw
    try {
      await assertRealpathWithin(rolesRoot, targetPath)
      raw = await readFile(targetPath, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        await clearSidecars(targetPath)
        const mappedId = safeToSessionId.get(safeSessionId) ?? safeSessionId
        await applyExternalMutation(
          (library, sessions) => {
            if (!sessions.has(mappedId)) return { library, sessions, changed: false }
            const nextSessions = new Map(sessions)
            nextSessions.delete(mappedId)
            return { library, sessions: nextSessions, changed: true }
          },
          { path: targetPath },
        )
      }
      return
    }

    if (echoSuppressor.isEcho(targetPath, raw)) return

    const res = validateSessionContent(safeSessionId, raw, targetPath, {
      roles: getLibrary().roles,
      safeToSessionId,
      now: Date.now(),
    })
    if (!res.ok) {
      await writeErrorSidecar(targetPath, res.error)
      return
    }

    await clearSidecars(targetPath)
    if (res.roleId === null) {
      await removeFileSafe(targetPath)
    } else {
      indexSessionId(res.sessionId)
    }

    const pruned = []
    await applyExternalMutation(
      (library, sessions) => {
        const nextSessions = new Map(sessions)
        let changed = false
        if (res.roleId === null) {
          if (nextSessions.delete(res.sessionId)) changed = true
        } else {
          const prev = nextSessions.get(res.sessionId)
          if (!prev || prev.roleId !== res.roleId || prev.at !== res.at) {
            nextSessions.set(res.sessionId, { roleId: res.roleId, at: res.at })
            changed = true
          }
        }
        if (nextSessions.size > MAX_SESSIONS) {
          const sorted = [...nextSessions.entries()].toSorted((a, b) => a[1].at - b[1].at)
          for (const [sid] of sorted.slice(0, nextSessions.size - MAX_SESSIONS)) {
            nextSessions.delete(sid)
            pruned.push(sid)
            changed = true
          }
        }
        return { library, sessions: nextSessions, changed }
      },
      { path: targetPath },
    )
    for (const sid of pruned) await removeFileSafe(sessionFileOf(sid))
  }

  const expandWatchBatch = async (rels, fullScan) => {
    const roleIds = new Set()
    const skillTargets = new Map()
    const sessionTargets = new Map()
    let checkOrder = fullScan

    const addRoleDir = async roleId => {
      roleIds.add(roleId)
      const sDir = skillsDirOf(roleId)
      try {
        const sEntries = await readdir(sDir, { withFileTypes: true })
        for (const e of sEntries) {
          if (e.isDirectory() && !e.name.startsWith('.') && SKILL_NAME_RE.test(e.name) && e.name.length <= 64) {
            skillTargets.set(`${roleId}/${e.name}`, { roleId, skillName: e.name, path: skillMdPathOf(roleId, e.name) })
          }
        }
      } catch {}
      const liveRole = getLibrary().roles.find(r => r.id === roleId)
      for (const s of liveRole?.skills ?? []) {
        skillTargets.set(`${roleId}/${s.name}`, { roleId, skillName: s.name, path: skillMdPathOf(roleId, s.name) })
      }
    }

    const addSessionsScan = async () => {
      try {
        const sEntries = await readdir(sessionsDir, { withFileTypes: true })
        for (const e of sEntries) {
          if (e.isFile() && !e.name.startsWith('.') && e.name.endsWith('.json') && !e.name.endsWith('.error.json')) {
            const safeId = e.name.slice(0, -'.json'.length)
            sessionTargets.set(safeId, join(sessionsDir, e.name))
          }
        }
      } catch {}
      for (const [sid] of getSessions()) {
        const safeId = safePathSegment(sid)
        sessionTargets.set(safeId, join(sessionsDir, `${safeId}.json`))
      }
    }

    if (fullScan) {
      try {
        const rootEntries = await readdir(rolesRoot, { withFileTypes: true })
        for (const e of rootEntries) {
          if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'sessions' && ROLE_ID_RE.test(e.name)) {
            await addRoleDir(e.name)
          }
        }
      } catch {}
      for (const role of getLibrary().roles) await addRoleDir(role.id)
      await addSessionsScan()
    } else {
      for (const rel of rels) {
        const parts = rel.split('/').filter(Boolean)
        if (parts.length === 0) continue
        if (parts[0] === '_order.yaml') {
          checkOrder = true
          continue
        }
        if (parts[0] === 'sessions') {
          if (parts.length === 2 && parts[1].endsWith('.json') && !parts[1].endsWith('.error.json')) {
            const safeId = parts[1].slice(0, -'.json'.length)
            sessionTargets.set(safeId, join(sessionsDir, parts[1]))
          } else {
            await addSessionsScan()
          }
          continue
        }
        const roleId = parts[0]
        if (!ROLE_ID_RE.test(roleId)) continue
        if (parts.length === 1) {
          await addRoleDir(roleId)
        } else if (parts.length === 2 && parts[1] === 'ROLE.md') {
          roleIds.add(roleId)
        } else if (parts.length === 2 && parts[1] === 'skills') {
          await addRoleDir(roleId)
        } else if (parts.length >= 3 && parts[1] === 'skills') {
          const skillName = parts[2]
          if (SKILL_NAME_RE.test(skillName) && skillName.length <= 64) {
            skillTargets.set(`${roleId}/${skillName}`, { roleId, skillName, path: skillMdPathOf(roleId, skillName) })
          }
        }
      }
    }

    return { roleIds, skillTargets, sessionTargets, checkOrder }
  }

  const flushWatchEvents = async () => {
    const batch = pendingRels
    const fullScan = pendingFullScan
    pendingRels = new Set()
    pendingFullScan = false
    if (disposed) return

    await enqueue(async () => {
      if (disposed) return
      const { roleIds, skillTargets, sessionTargets, checkOrder } = await expandWatchBatch(batch, fullScan)
      for (const roleId of [...roleIds].toSorted()) {
        await handleWatchedRoleFile(roleId, roleMdPathOf(roleId))
      }
      for (const target of skillTargets.values()) {
        await handleWatchedSkillFile(target.roleId, target.skillName, target.path)
      }
      if (checkOrder) {
        await handleWatchedOrderFile()
      }
      for (const [safeId, sPath] of sessionTargets) {
        await handleWatchedSessionFile(safeId, sPath)
      }
      await reconcileFallbackWatchers()
    })
  }

  const scheduleWatchEvent = rawRel => {
    if (disposed) return
    if (!rawRel) {
      pendingFullScan = true
    } else {
      const normalized = String(rawRel).replaceAll('\\', '/')
      const parts = normalized.split('/').filter(Boolean)
      if (parts.length === 0) {
        pendingFullScan = true
      } else {
        const base = parts[parts.length - 1]
        if (
          parts.some(p => p.startsWith('.'))
          || base === '_SCHEMA.md'
          || base.endsWith('.error.json')
          || base.endsWith('.conflict.md')
        ) {
          return
        }
        pendingRels.add(normalized)
      }
    }
    if (debounceTimer) clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      debounceTimer = null
      void flushWatchEvents().catch(error => {
        logger?.warn?.(`roles: fs watch flush failed: ${error?.message ?? error}`)
      })
    }, WATCH_DEBOUNCE_MS)
    debounceTimer.unref?.()
  }

  const attachSingleDirWatcher = (dirPath, relPrefix) => {
    if (disposed || watchers.has(dirPath)) return
    try {
      const watcher = watch(dirPath, { persistent: false }, (_eventType, filename) => {
        if (!filename) {
          scheduleWatchEvent(relPrefix || null)
          return
        }
        const name = String(filename)
        scheduleWatchEvent(relPrefix ? `${relPrefix}/${name}` : name)
      })
      watcher.on('error', () => {
        watchers.delete(dirPath)
        try { watcher.close() } catch {}
      })
      watchers.set(dirPath, watcher)
    } catch {}
  }

  const reconcileFallbackWatchers = async () => {
    if (disposed || recursiveWatcher) return
    const desired = new Map()
    desired.set(rolesRoot, '')
    desired.set(sessionsDir, 'sessions')
    try {
      const entries = await readdir(rolesRoot, { withFileTypes: true })
      for (const e of entries) {
        if (!e.isDirectory() || e.name.startsWith('.') || e.name === 'sessions' || !ROLE_ID_RE.test(e.name)) continue
        const rDir = roleDirOf(e.name)
        desired.set(rDir, e.name)
        const sDir = skillsDirOf(e.name)
        try {
          const sEntries = await readdir(sDir, { withFileTypes: true })
          desired.set(sDir, `${e.name}/skills`)
          for (const se of sEntries) {
            if (!se.isDirectory() || se.name.startsWith('.') || !SKILL_NAME_RE.test(se.name)) continue
            desired.set(skillDirOf(e.name, se.name), `${e.name}/skills/${se.name}`)
          }
        } catch {}
      }
    } catch {}

    if (disposed || recursiveWatcher) return
    for (const [dirPath, watcher] of watchers) {
      if (!desired.has(dirPath)) {
        watchers.delete(dirPath)
        try { watcher.close() } catch {}
      }
    }
    for (const [dirPath, relPrefix] of desired) {
      attachSingleDirWatcher(dirPath, relPrefix)
    }
  }

  const startWatching = async () => {
    if (disposed) return
    await ensureSchema()
    if (disposed) return
    try {
      recursiveWatcher = watch(rolesRoot, { recursive: true, persistent: false }, (_eventType, filename) => {
        scheduleWatchEvent(filename ? String(filename) : null)
      })
      recursiveWatcher.on('error', () => {
        if (!recursiveWatcher) return
        try { recursiveWatcher.close() } catch {}
        recursiveWatcher = null
        void reconcileFallbackWatchers()
      })
    } catch {
      recursiveWatcher = null
      await reconcileFallbackWatchers()
    }
  }

  const restoreFromBackup = async files => {
    if (disposed || !Array.isArray(files) || files.length === 0) return
    await enqueue(async () => {
      if (disposed) return
      const canonicalRolesRoot = await canonicalizeNearest(rolesRoot)
      for (const file of files) {
        if (!file || typeof file.targetPath !== 'string' || typeof file.content !== 'string') continue
        const safePath = await assertRealpathWithin(canonicalRolesRoot, file.targetPath)
        await writeFileAtomic(safePath, file.content, { echoSuppressor })
        await clearSidecars(safePath)
      }
      const diskState = await loadFullFromDisk(getLibrary())
      await applyExternalMutation(
        () => ({ library: diskState.library, sessions: diskState.sessions, changed: true }),
        { path: rolesRoot },
      )
      await reconcileFallbackWatchers()
    })
  }

  const dispose = () => {
    disposed = true
    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
    pendingRels.clear()
    if (recursiveWatcher) {
      try { recursiveWatcher.close() } catch {}
      recursiveWatcher = null
    }
    for (const watcher of watchers.values()) {
      try { watcher.close() } catch {}
    }
    watchers.clear()
    echoSuppressor.clear()
  }

  return {
    rolesRoot,
    schemaPath,
    initialize,
    syncOpChanges,
    validateWrite,
    commitWrite,
    restoreFromBackup,
    startWatching,
    dispose,
  }
}
