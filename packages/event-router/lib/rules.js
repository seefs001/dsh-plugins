import { randomUUID } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import {
  attachDshFsHostRuntime,
  createEchoSuppressor,
  getDshFsBus,
  getDshHomeDir,
  writeFileAtomic,
} from './dsh-fs.js'
import { normalizeTriageModel } from './triage-model.js'
import {
  ATTENTION_LEVELS,
  cleanStr,
  isRecord,
  normalizeAttentionLevel,
  singleLine,
} from './envelope.js'
import { MODE_RANK, isValidRouterMode } from './loop-guard.js'

export const ROUTER_MOUNT_ID = 'router'
export const MAX_SNOOZE_HOURS = 24
export const MAX_SNOOZE_MS = MAX_SNOOZE_HOURS * 60 * 60 * 1000
export const MAX_SNOOZES = 100
export const MAX_RULES = 200
export const MAX_DISPATCHES_PER_TURN = 5
export const DESK_ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/u

const FORBIDDEN_SECRET_KEYS = new Set([
  'signingsecret',
  'bearertoken',
  'headervalue',
  'secret',
  'token',
  'apikey',
  'password',
])

export const DEFAULT_POLICY = Object.freeze({
  allowGrokDispatchL2: false,
  allowPaseoCosDispatchL2: false,
  defaultPaseoDeskId: 'default',
  triageModel: null,
  allowedDispatchProjects: [],
  allowedCreateProjects: [],
  maxSnoozeHours: MAX_SNOOZE_HOURS,
  dedupeWindowSec: 60,
  maxHop: 2,
  quietHours: Object.freeze({ enabled: false, start: '23:00', end: '08:00' }),
  webhookEnabled: false,
  webhookUrl: '',
  webhookAuthMode: 'hmac',
  webhookAuthHeader: 'Authorization',
  webhookTemplate: null,
  webhookRouteMap: {},
  barkDelayMs: 0,
  barkGroup: 'dsh',
  barkSound: '',
  noticeBarkStrategy: 'dsh_first',
  dshFirstBarkDelaySec: 20,
})

export const DEFAULT_RULES = Object.freeze([
  {
    id: 'suppress_non_dispatched_closed_task',
    enabled: true,
    match: {
      types: [
        'board.session.needs_attention',
        'board.session.ready',
        'board.session.state_changed',
        'board.task.completed',
      ],
      stageCategories: ['completed', 'cancelled'],
      isDispatched: false,
    },
    attention: 'silent',
  },
  {
    id: 'suppress_turn_start',
    enabled: true,
    match: {
      types: ['session.turn.start', 'board.session.state_changed'],
    },
    attention: 'silent',
  },
  {
    id: 'auto_exec_clear_and_unblock',
    enabled: true,
    match: {
      types: [
        'session.attention.close',
        'acp.interaction.close',
        'herdr.attention.clear',
        'board.task.unblocked',
      ],
    },
    attention: 'auto_exec',
  },
  {
    id: 'wake_on_unconfirmed_paseo_run',
    enabled: true,
    match: {
      types: ['paseo.run.finished'],
      unconfirmedOutputs: true,
    },
    attention: 'wake_owner',
  },
  {
    id: 'wake_on_approval_and_blocking',
    enabled: true,
    match: {
      types: [
        'grok.act.approval_required',
        'paseo.run.attention',
        'paseo.run.failed',
        'acp.interaction.open',
        'herdr.attention',
        'session.attention.open',
        'session.turn.error',
        'router.webhook.health',
      ],
    },
    attention: 'wake_owner',
  },
  {
    id: 'wake_on_board_needs_attention',
    enabled: true,
    match: {
      types: ['board.session.needs_attention'],
    },
    attention: 'wake_owner',
  },
  {
    id: 'digest_on_terminal_and_routine',
    enabled: true,
    match: {
      types: [
        'board.session.ready',
        'board.task.completed',
        'board.routine.due',
        'paseo.run.finished',
        'artifacts.submitted',
        'grok.act.executed',
      ],
    },
    attention: 'digest',
  },
])

export function getRouterFsDir() {
  return join(getDshHomeDir(), 'fs', 'router')
}

export function buildRouterSchemaDoc() {
  return [
    '# router/_SCHEMA.md (read-only)',
    '',
    'Event Router configuration and persisted runtime state under `~/.dsh/fs/router/`:',
    '- `rules.yaml` [rw] - 4-level attention rules (`silent | auto_exec | digest | wake_owner`), optional `noticeDelivery` (`none | dsh_only | dsh_then_bark | both`), default noise suppression (including `suppress_non_dispatched_closed_task`), Paseo/external desk routing (`match.triggers` / `match.projectSlugs` + `deskRoute`), notice Bark fallback policy (`noticeBarkStrategy: dsh_first | always_both | dsh_only`, `dshFirstBarkDelaySec: 5..300`), and L2 dispatch policies (`allowGrokDispatchL2`, `allowPaseoCosDispatchL2`, `defaultPaseoDeskId`, `allowedDispatchProjects`, `allowedCreateProjects`, outbound webhook non-secret fields).',
    '- `state.yaml` [rw] - persisted three-state circuit breaker (`mode: normal | quiet | freeze`), webhook pause state, and temporary `snoozes` (TTL <= 24h).',
    '- `_SCHEMA.md` [ro] - host-maintained schema documentation.',
    '',
    'Rule matching extensions:',
    '- `match.types`: exact event types (e.g. `paseo.run.failed`, `paseo.event.custom`) or trailing `.*` prefixes (`paseo.run.*`, `paseo.event.*`).',
    '- `match.triggers` (compat alias `match.triggerNames`): exact trigger slug/name list.',
    '- `match.projectSlugs`: exact Paseo project slug list.',
    '- Optional `deskRoute`: `{ deskId?: "default", delivery?: "wake_once" | "inbox", allowCosDispatchL2?: false, allowedProjects?: [], maxDispatchesPerTurn?: 1, requireWorktree?: true }`. Missing/unknown desks fall back to `default` (3A) without carrying L2 grants.',
    '',
    'Security contracts:',
    '1. Never write webhook signing secrets, Bearer tokens, or embedded URL credentials into `rules.yaml` or `state.yaml`; store them in DSH credentials (`event-router/webhook`).',
    '2. `mode: freeze` can only be unlocked locally by the owner (DSH Settings UI or owner-authenticated `POST /event-router/mode`). Agent writes attempting to lower `mode` out of `freeze` are rejected.',
    '3. Default Grok dispatch policy follows 3A (`allowGrokDispatchL2: false`): `dispatch_task` is intercepted at L3 and converted to an Action Card or artifact review request with a Bark alert. Set `policy.allowGrokDispatchL2: true` and list project IDs/keys in `policy.allowedDispatchProjects` to enable whitelisted L2 auto-dispatch.',
    '4. Paseo -> Chief of Staff L2 auto-dispatch follows 1A strict two-key fail-closed gating: default is L3 read-only triage. One-time in-memory `routerGrantToken` (TTL 30s, never persisted or logged) is minted ONLY when `policy.allowPaseoCosDispatchL2: true` AND `rule.deskRoute.allowCosDispatchL2: true` AND `rule.deskRoute.allowedProjects` is a non-empty explicit project list (wildcard `*` rejected) AND `delivery === "wake_once"` AND `mode === "normal"` AND `hop < policy.maxHop` AND not deduplicated/snoozed/quiet-hours.',
    '',
  ].join('\n')
}

function stripInlineComment(line) {
  let quote = ''
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (quote) {
      if (ch === '\\' && quote === '"') { i += 1; continue }
      if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === '\'') { quote = ch; continue }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd()
    }
  }
  return line.trimEnd()
}

function parseYamlScalar(raw) {
  const s = raw.trim()
  if (s === '' || s === 'null' || s === '~') return null
  if (s === 'true') return true
  if (s === 'false') return false
  if (s.startsWith('"') && s.endsWith('"')) {
    try { return JSON.parse(s) } catch { return s.slice(1, -1) }
  }
  if (s.startsWith('\'') && s.endsWith('\'')) {
    return s.slice(1, -1).replaceAll('\'\'', '\'')
  }
  if ((s.startsWith('[') && s.endsWith(']')) || (s.startsWith('{') && s.endsWith('}'))) {
    try { return JSON.parse(s) } catch {}
    if (s.startsWith('[') && s.endsWith(']')) {
      const inner = s.slice(1, -1).trim()
      if (!inner) return []
      return inner.split(',').map(part => parseYamlScalar(part))
    }
  }
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) {
    const num = Number(s)
    if (Number.isFinite(num)) return num
  }
  return s
}

function splitKeyValue(text) {
  let quote = ''
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote) {
      if (ch === '\\' && quote === '"') { i += 1; continue }
      if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === '\'') { quote = ch; continue }
    if (ch === ':' && (i + 1 === text.length || text[i + 1] === ' ')) {
      const rawKey = text.slice(0, i).trim()
      const key = (rawKey.startsWith('"') && rawKey.endsWith('"')) || (rawKey.startsWith('\'') && rawKey.endsWith('\''))
        ? String(parseYamlScalar(rawKey))
        : rawKey
      return { key, rest: text.slice(i + 1).trim() }
    }
  }
  return null
}

export function parseYaml(source) {
  const normalized = String(source ?? '').replace(/\r\n?/gu, '\n')
  const trimmedAll = normalized.trim()
  if (!trimmedAll) return {}
  if (trimmedAll.startsWith('{') || trimmedAll.startsWith('[')) {
    try { return JSON.parse(trimmedAll) } catch {}
  }

  const lines = []
  const rawLines = normalized.split('\n')
  for (let i = 0; i < rawLines.length; i += 1) {
    const raw = rawLines[i]
    const ws = raw.match(/^[ \t]*/u)[0]
    if (ws.includes('\t')) throw new Error(`YAML line ${i + 1}: tabs are not allowed`)
    const text = stripInlineComment(raw.slice(ws.length))
    if (!text.trim()) continue
    lines.push({ lineNo: i + 1, indent: ws.length, text: text.trim() })
  }
  if (lines.length === 0) return {}

  const parseBlock = (idx, minIndent) => {
    if (idx >= lines.length) return { value: null, nextIdx: idx }
    const first = lines[idx]
    if (first.indent < minIndent) return { value: null, nextIdx: idx }
    if (first.text === '-' || first.text.startsWith('- ')) {
      return parseSeq(idx, first.indent)
    }
    return parseMap(idx, first.indent)
  }

  const parseSeq = (startIdx, seqIndent) => {
    const arr = []
    let idx = startIdx
    while (idx < lines.length) {
      const cur = lines[idx]
      if (cur.indent < seqIndent) break
      if (cur.indent > seqIndent) throw new Error(`YAML line ${cur.lineNo}: unexpected indentation in list`)
      if (cur.text !== '-' && !cur.text.startsWith('- ')) break
      const after = cur.text === '-' ? '' : cur.text.slice(2).trim()
      if (!after) {
        const child = parseBlock(idx + 1, seqIndent + 1)
        arr.push(child.value)
        idx = child.nextIdx
        continue
      }
      const kv = splitKeyValue(after)
      if (kv) {
        const itemIndent = seqIndent + 2
        const obj = {}
        if (kv.rest === '') {
          const child = parseBlock(idx + 1, itemIndent + 1)
          obj[kv.key] = child.value
          idx = child.nextIdx
        } else {
          obj[kv.key] = parseYamlScalar(kv.rest)
          idx += 1
        }
        if (idx < lines.length && lines[idx].indent >= itemIndent) {
          const restMap = parseMap(idx, lines[idx].indent, obj)
          idx = restMap.nextIdx
        }
        arr.push(obj)
      } else {
        arr.push(parseYamlScalar(after))
        idx += 1
      }
    }
    return { value: arr, nextIdx: idx }
  }

  const parseMap = (startIdx, mapIndent, seed = {}) => {
    const obj = seed
    let idx = startIdx
    while (idx < lines.length) {
      const cur = lines[idx]
      if (cur.indent < mapIndent) break
      if (cur.indent > mapIndent) throw new Error(`YAML line ${cur.lineNo}: unexpected indentation in mapping`)
      if (cur.text === '-' || cur.text.startsWith('- ')) break
      const kv = splitKeyValue(cur.text)
      if (!kv) throw new Error(`YAML line ${cur.lineNo}: invalid mapping entry "${cur.text}"`)
      if (kv.rest === '') {
        if (idx + 1 < lines.length) {
          const next = lines[idx + 1]
          if (next.indent > mapIndent || (next.indent === mapIndent && (next.text === '-' || next.text.startsWith('- ')))) {
            const child = parseBlock(idx + 1, next.indent)
            obj[kv.key] = child.value
            idx = child.nextIdx
            continue
          }
        }
        obj[kv.key] = null
        idx += 1
      } else {
        obj[kv.key] = parseYamlScalar(kv.rest)
        idx += 1
      }
    }
    return { value: obj, nextIdx: idx }
  }

  return parseBlock(0, lines[0].indent).value
}

function formatScalar(val) {
  if (val === null || val === undefined) return 'null'
  if (typeof val === 'boolean') return val ? 'true' : 'false'
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'null'
  return JSON.stringify(String(val))
}

function formatKey(key) {
  return /^[A-Za-z_][A-Za-z0-9_-]*$/u.test(key) ? key : JSON.stringify(key)
}

export function serializeYaml(value, indent = 0) {
  const pad = ' '.repeat(indent)
  if (value === null || value === undefined || typeof value !== 'object') {
    return `${pad}${formatScalar(value)}`
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return `${pad}[]`
    const lines = []
    for (const item of value) {
      if (item === null || item === undefined || typeof item !== 'object') {
        lines.push(`${pad}- ${formatScalar(item)}`)
      } else if (Array.isArray(item)) {
        if (item.length === 0) lines.push(`${pad}- []`)
        else {
          lines.push(`${pad}-`)
          lines.push(serializeYaml(item, indent + 2))
        }
      } else {
        const entries = Object.entries(item)
        if (entries.length === 0) {
          lines.push(`${pad}- {}`)
        } else {
          const [firstK, firstV] = entries[0]
          if (firstV !== null && typeof firstV === 'object') {
            if (Array.isArray(firstV) && firstV.length === 0) {
              lines.push(`${pad}- ${formatKey(firstK)}: []`)
            } else if (!Array.isArray(firstV) && Object.keys(firstV).length === 0) {
              lines.push(`${pad}- ${formatKey(firstK)}: {}`)
            } else {
              lines.push(`${pad}- ${formatKey(firstK)}:`)
              lines.push(serializeYaml(firstV, indent + 4))
            }
          } else {
            lines.push(`${pad}- ${formatKey(firstK)}: ${formatScalar(firstV)}`)
          }
          for (let i = 1; i < entries.length; i += 1) {
            const [k, v] = entries[i]
            if (v !== null && typeof v === 'object') {
              if (Array.isArray(v) && v.length === 0) {
                lines.push(`${pad}  ${formatKey(k)}: []`)
              } else if (!Array.isArray(v) && Object.keys(v).length === 0) {
                lines.push(`${pad}  ${formatKey(k)}: {}`)
              } else {
                lines.push(`${pad}  ${formatKey(k)}:`)
                lines.push(serializeYaml(v, indent + 4))
              }
            } else {
              lines.push(`${pad}  ${formatKey(k)}: ${formatScalar(v)}`)
            }
          }
        }
      }
    }
    return lines.join('\n')
  }
  const entries = Object.entries(value)
  if (entries.length === 0) return `${pad}{}`
  const lines = []
  for (const [k, v] of entries) {
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v) && v.length === 0) {
        lines.push(`${pad}${formatKey(k)}: []`)
      } else if (!Array.isArray(v) && Object.keys(v).length === 0) {
        lines.push(`${pad}${formatKey(k)}: {}`)
      } else {
        lines.push(`${pad}${formatKey(k)}:`)
        lines.push(serializeYaml(v, indent + 2))
      }
    } else {
      lines.push(`${pad}${formatKey(k)}: ${formatScalar(v)}`)
    }
  }
  return lines.join('\n')
}

function normalizeStringArray(raw) {
  if (!Array.isArray(raw)) return []
  return [...new Set(raw.map(v => cleanStr(v)).filter(Boolean))]
}

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/u

export function normalizeQuietHours(raw) {
  if (!isRecord(raw)) return { enabled: false, start: '23:00', end: '08:00' }
  const start = HHMM_RE.test(cleanStr(raw.start)) ? cleanStr(raw.start) : '23:00'
  const end = HHMM_RE.test(cleanStr(raw.end)) ? cleanStr(raw.end) : '08:00'
  return {
    enabled: raw.enabled === true,
    start,
    end,
  }
}

function parseHhMmMinutes(value) {
  const m = HHMM_RE.exec(cleanStr(value))
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

export function isWithinQuietHours(quietHours, now = Date.now()) {
  if (!isRecord(quietHours) || quietHours.enabled !== true) return false
  const startMin = parseHhMmMinutes(quietHours.start)
  const endMin = parseHhMmMinutes(quietHours.end)
  if (startMin === null || endMin === null || startMin === endMin) return false
  const d = new Date(now)
  const curMin = d.getHours() * 60 + d.getMinutes()
  if (startMin < endMin) return curMin >= startMin && curMin < endMin
  return curMin >= startMin || curMin < endMin
}

export function normalizeDeskRoute(raw) {
  if (!isRecord(raw)) return null
  if (raw.enabled === false) return null
  const rawDeskId = cleanStr(raw.deskId)
  const deskId = rawDeskId && DESK_ID_RE.test(rawDeskId) ? rawDeskId : 'default'
  const delivery = raw.delivery === 'inbox' ? 'inbox' : 'wake_once'
  const allowCosDispatchL2 = raw.allowCosDispatchL2 === true
  const allowedProjects = normalizeStringArray(raw.allowedProjects).filter(p => p !== '*')
  const rawMax = raw.maxDispatchesPerTurn
  const maxDispatchesPerTurn = typeof rawMax === 'number' && Number.isInteger(rawMax) && rawMax >= 1 && rawMax <= MAX_DISPATCHES_PER_TURN
    ? rawMax
    : 1
  const requireWorktree = raw.requireWorktree !== false
  return {
    deskId,
    delivery,
    allowCosDispatchL2,
    allowedProjects,
    maxDispatchesPerTurn,
    requireWorktree,
  }
}

export function patchRuleMatch(current, patch) {
  if (!isRecord(patch)) return current
  const match = { ...current, ...patch }
  if (Object.hasOwn(patch, 'triggers') || Object.hasOwn(patch, 'triggerNames')) {
    match.triggers = patch.triggers
    match.triggerNames = patch.triggerNames
  }
  return match
}

export function normalizeRule(raw, idx = 0) {
  if (!isRecord(raw)) return null
  const id = singleLine(raw.id || `rule_${idx + 1}`)
  const title = singleLine(raw.title || '').slice(0, 120)
  const match = isRecord(raw.match) ? raw.match : {}
  const normalizedMatch = {}
  for (const listField of ['types', 'sources', 'stageCategories', 'deskIds', 'projectIds', 'projectSlugs', 'attentionReasons', 'outcomes']) {
    const arr = normalizeStringArray(match[listField])
    if (arr.length > 0) normalizedMatch[listField] = arr
  }
  const mergedTriggers = normalizeStringArray([
    ...(Array.isArray(match.triggers) ? match.triggers : []),
    ...(Array.isArray(match.triggerNames) ? match.triggerNames : []),
  ])
  if (mergedTriggers.length > 0) normalizedMatch.triggers = mergedTriggers
  if (typeof match.isDispatched === 'boolean') normalizedMatch.isDispatched = match.isDispatched
  if (typeof match.unconfirmedOutputs === 'boolean') normalizedMatch.unconfirmedOutputs = match.unconfirmedOutputs
  if (typeof match.summaryContains === 'string' && match.summaryContains.trim()) {
    normalizedMatch.summaryContains = match.summaryContains.trim().slice(0, 120)
  }
  const deskRoute = normalizeDeskRoute(raw.deskRoute)
  const rawNoticeDelivery = cleanStr(raw.noticeDelivery).toLowerCase()
  const noticeDelivery = ['none', 'dsh_only', 'dsh_then_bark', 'both'].includes(rawNoticeDelivery)
    ? rawNoticeDelivery
    : undefined
  return {
    id,
    ...(title ? { title } : {}),
    enabled: raw.enabled !== false,
    match: normalizedMatch,
    attention: normalizeAttentionLevel(raw.attention, 'digest'),
    ...(noticeDelivery ? { noticeDelivery } : {}),
    ...(deskRoute ? { deskRoute } : {}),
  }
}

export function buildRuleFromEvent(event, attention, options = {}) {
  const ev = isRecord(event) ? event : {}
  const type = singleLine(ev.type || '')
  const source = singleLine(ev.source || '')
  const scope = cleanStr(options.scope) || 'same_type'
  const match = {}
  if (type) match.types = [type]
  if (source) match.sources = [source]
  if (scope === 'same_project' && cleanStr(ev.entityRef?.projectId)) {
    match.projectIds = [cleanStr(ev.entityRef.projectId)]
  }
  if (scope === 'same_desk' && cleanStr(ev.ownerDeskId)) {
    match.deskIds = [cleanStr(ev.ownerDeskId)]
  }
  const slug = `${source || 'evt'}_${type || 'any'}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '_')
    .replace(/^_+|_+$/gu, '')
    .slice(0, 42)
  const level = normalizeAttentionLevel(attention, 'digest')
  const title = singleLine(options.title || '').slice(0, 120)
  return normalizeRule({
    id: cleanStr(options.id) || `user_${level}_${slug}_${randomUUID().slice(0, 6)}`,
    ...(title ? { title } : {}),
    enabled: true,
    match,
    attention: level,
  })
}

export function normalizeWebhookAuthMode(value) {
  const s = cleanStr(value).toLowerCase()
  if (s === 'bearer' || s === 'custom_header' || s === 'hmac+bearer' || s === 'hmac') return s
  return 'hmac'
}

export function normalizeRulesDoc(raw) {
  const doc = isRecord(raw) ? raw : {}
  const p = isRecord(doc.policy) ? doc.policy : {}
  const rawMaxHours = p.maxSnoozeHours
  const maxSnoozeHours = typeof rawMaxHours === 'number' && Number.isFinite(rawMaxHours) && rawMaxHours > 0
    ? Math.min(MAX_SNOOZE_HOURS, Math.trunc(rawMaxHours))
    : MAX_SNOOZE_HOURS
  const rawDelay = p.barkDelayMs
  const barkDelayMs = typeof rawDelay === 'number' && Number.isInteger(rawDelay) && rawDelay >= 0 && rawDelay <= 600_000
    ? rawDelay
    : 0
  const routeMap = {}
  if (isRecord(p.webhookRouteMap)) {
    for (const [k, v] of Object.entries(p.webhookRouteMap)) {
      const ck = cleanStr(k)
      const cv = cleanStr(v)
      if (ck && cv) routeMap[ck] = cv
    }
  }
  const rawDedupeSec = p.dedupeWindowSec
  const dedupeWindowSec = typeof rawDedupeSec === 'number' && Number.isFinite(rawDedupeSec) && rawDedupeSec >= 5 && rawDedupeSec <= 3600
    ? Math.trunc(rawDedupeSec)
    : 60
  const rawMaxHop = p.maxHop
  const maxHop = typeof rawMaxHop === 'number' && Number.isInteger(rawMaxHop) && rawMaxHop >= 1 && rawMaxHop <= 5
    ? rawMaxHop
    : 2
  const rawDefaultPaseoDeskId = cleanStr(p.defaultPaseoDeskId)
  const defaultPaseoDeskId = rawDefaultPaseoDeskId && DESK_ID_RE.test(rawDefaultPaseoDeskId)
    ? rawDefaultPaseoDeskId
    : 'default'
  const rawNoticeStrategy = cleanStr(p.noticeBarkStrategy).toLowerCase()
  const noticeBarkStrategy = ['dsh_first', 'always_both', 'dsh_only'].includes(rawNoticeStrategy)
    ? rawNoticeStrategy
    : 'dsh_first'
  const rawDshFirstDelay = p.dshFirstBarkDelaySec
  const dshFirstBarkDelaySec = typeof rawDshFirstDelay === 'number' && Number.isFinite(rawDshFirstDelay)
    && Math.trunc(rawDshFirstDelay) >= 5 && Math.trunc(rawDshFirstDelay) <= 300
    ? Math.trunc(rawDshFirstDelay)
    : 20
  const triageModel = normalizeTriageModel(p.triageModel)
  const policy = {
    allowGrokDispatchL2: p.allowGrokDispatchL2 === true,
    allowPaseoCosDispatchL2: p.allowPaseoCosDispatchL2 === true,
    defaultPaseoDeskId,
    triageModel,
    allowedDispatchProjects: normalizeStringArray(p.allowedDispatchProjects),
    allowedCreateProjects: normalizeStringArray(p.allowedCreateProjects),
    maxSnoozeHours,
    dedupeWindowSec,
    maxHop,
    quietHours: normalizeQuietHours(p.quietHours),
    webhookEnabled: p.webhookEnabled === true,
    webhookUrl: cleanStr(p.webhookUrl),
    webhookAuthMode: normalizeWebhookAuthMode(p.webhookAuthMode),
    webhookAuthHeader: singleLine(p.webhookAuthHeader || 'Authorization') || 'Authorization',
    webhookTemplate: isRecord(p.webhookTemplate) ? p.webhookTemplate : null,
    webhookRouteMap: routeMap,
    barkDelayMs,
    barkGroup: singleLine(p.barkGroup || 'dsh') || 'dsh',
    barkSound: singleLine(p.barkSound || ''),
    noticeBarkStrategy,
    dshFirstBarkDelaySec,
  }
  const rawRules = Array.isArray(doc.rules) ? doc.rules : DEFAULT_RULES
  const rules = rawRules
    .slice(0, MAX_RULES)
    .map((item, idx) => normalizeRule(item, idx))
    .filter(Boolean)
  return {
    version: 1,
    enabled: doc.enabled !== false,
    policy,
    rules,
  }
}

function getSnoozeExpiresAtMs(item) {
  if (!item || typeof item !== 'object') return NaN
  if (typeof item.expiresAtMs === 'number' && Number.isFinite(item.expiresAtMs)) return item.expiresAtMs
  return item.expiresAt ? Date.parse(item.expiresAt) : NaN
}

export function normalizeSnooze(raw) {
  if (!isRecord(raw)) return null
  const expiresAt = cleanStr(raw.expiresAt)
  const expMs = expiresAt
    ? Date.parse(expiresAt)
    : (typeof raw.expiresAtMs === 'number' && Number.isFinite(raw.expiresAtMs) ? raw.expiresAtMs : NaN)
  if (!Number.isFinite(expMs) || (raw.scope === 'entity' && !cleanStr(raw.entityId))) return null
  return {
    id: cleanStr(raw.id) || `snz_${randomUUID().slice(0, 8)}`,
    ...(raw.scope === 'entity' ? { scope: 'entity' } : {}),
    ruleId: cleanStr(raw.ruleId) || null,
    type: cleanStr(raw.type) || null,
    source: cleanStr(raw.source) || null,
    entityId: cleanStr(raw.entityId) || null,
    deskId: cleanStr(raw.deskId) || null,
    reason: singleLine(raw.reason || ''),
    createdBy: cleanStr(raw.createdBy) || 'owner',
    createdAt: cleanStr(raw.createdAt) || new Date().toISOString(),
    expiresAt: new Date(expMs).toISOString(),
    expiresAtMs: expMs,
  }
}

export function pruneExpiredSnoozes(snoozes, now = Date.now()) {
  if (!Array.isArray(snoozes) || snoozes.length === 0) return []
  const out = []
  for (let i = 0; i < snoozes.length; i += 1) {
    const item = snoozes[i]
    const ms = getSnoozeExpiresAtMs(item)
    if (Number.isFinite(ms) && ms > now) out.push(item)
  }
  return out.length > MAX_SNOOZES ? out.slice(-MAX_SNOOZES) : out
}

export function normalizeStateDoc(raw, now = Date.now()) {
  const doc = isRecord(raw) ? raw : {}
  const mode = isValidRouterMode(doc.mode) ? doc.mode : 'normal'
  const rawSnoozes = Array.isArray(doc.snoozes) ? doc.snoozes.map(normalizeSnooze).filter(Boolean) : []
  return {
    version: 1,
    mode,
    modeUpdatedAt: cleanStr(doc.modeUpdatedAt) || new Date(now).toISOString(),
    modeUpdatedBy: cleanStr(doc.modeUpdatedBy) || 'system',
    modeReason: singleLine(doc.modeReason || ''),
    webhookPaused: doc.webhookPaused === true,
    webhookPausedReason: singleLine(doc.webhookPausedReason || ''),
    snoozes: pruneExpiredSnoozes(rawSnoozes, now),
  }
}

function matchesTypePattern(pattern, eventType) {
  if (!pattern || !eventType) return false
  if (pattern === eventType) return true
  if (pattern.endsWith('.*') && pattern.length > 2) {
    return eventType.startsWith(pattern.slice(0, -1))
  }
  return false
}

function matchesRuleCondition(envelope, match) {
  if (!isRecord(match)) return true
  if (Array.isArray(match.types) && match.types.length > 0 && !match.types.some(pat => matchesTypePattern(pat, envelope.type))) {
    return false
  }
  if (Array.isArray(match.sources) && match.sources.length > 0 && !match.sources.includes(envelope.source)) {
    return false
  }
  if (Array.isArray(match.stageCategories) && match.stageCategories.length > 0) {
    const cat = cleanStr(envelope.entityRef?.stageCategory)
    if (!cat || !match.stageCategories.includes(cat)) return false
  }
  if (typeof match.isDispatched === 'boolean') {
    const dispatched = envelope.entityRef?.isDispatched === true
    if (dispatched !== match.isDispatched) return false
  }
  if (Array.isArray(match.deskIds) && match.deskIds.length > 0 && !match.deskIds.includes(envelope.ownerDeskId)) {
    return false
  }
  if (Array.isArray(match.projectIds) && match.projectIds.length > 0) {
    const pid = cleanStr(envelope.entityRef?.projectId)
    if (!pid || !match.projectIds.includes(pid)) return false
  }
  if (match.triggers || match.triggerNames) {
    const triggerList = [
      ...(Array.isArray(match.triggers) ? match.triggers : []),
      ...(Array.isArray(match.triggerNames) ? match.triggerNames : []),
    ].map(v => cleanStr(v)).filter(Boolean)
    if (triggerList.length > 0) {
      const candidates = [
        cleanStr(envelope.payload?.trigger),
        cleanStr(envelope.payload?.triggerName),
      ].filter(Boolean)
      if (candidates.length === 0 || !candidates.some(c => triggerList.includes(c))) return false
    }
  }
  if (Array.isArray(match.projectSlugs) && match.projectSlugs.length > 0) {
    const candidates = [
      cleanStr(envelope.payload?.projectSlug),
      cleanStr(envelope.entityRef?.projectSlug),
    ].filter(Boolean)
    if (candidates.length === 0 || !candidates.some(c => match.projectSlugs.includes(c))) return false
  }
  if (Array.isArray(match.attentionReasons) && match.attentionReasons.length > 0) {
    const reason = cleanStr(envelope.payload?.attentionReason || envelope.payload?.next?.reason)
    if (!reason || !match.attentionReasons.includes(reason)) return false
  }
  if (Array.isArray(match.outcomes) && match.outcomes.length > 0) {
    const outcome = cleanStr(envelope.payload?.outcome || envelope.payload?.status)
    if (!outcome || !match.outcomes.includes(outcome)) return false
  }
  if (typeof match.unconfirmedOutputs === 'boolean') {
    const rawUnconfirmed = envelope.payload?.unconfirmedOutputs
    const hasUnconfirmed = rawUnconfirmed === true || (Array.isArray(rawUnconfirmed) && rawUnconfirmed.length > 0)
    if (hasUnconfirmed !== match.unconfirmedOutputs) return false
  }
  if (typeof match.summaryContains === 'string' && match.summaryContains) {
    if (!String(envelope.summary || '').toLowerCase().includes(match.summaryContains.toLowerCase())) return false
  }
  return true
}

function matchesSnooze(envelope, matchedRuleId, snooze) {
  const hasSelector = Boolean(snooze.ruleId || snooze.type || snooze.source || snooze.entityId || snooze.deskId)
  if (!hasSelector) return false
  if (snooze.ruleId && snooze.ruleId !== matchedRuleId) return false
  if (snooze.type && snooze.type !== envelope.type) return false
  if (snooze.source && snooze.source !== envelope.source) return false
  if (snooze.deskId && snooze.deskId !== envelope.ownerDeskId) return false
  if (snooze.scope === 'entity') return Boolean(snooze.entityId) && envelope.entityRef?.id === snooze.entityId
  if (snooze.entityId) {
    const ref = envelope.entityRef ?? {}
    const matchesEntity = ref.id === snooze.entityId
      || ref.identifier === snooze.entityId
      || ref.sessionId === snooze.entityId
      || ref.taskId === snooze.entityId
    if (!matchesEntity) return false
  }
  return true
}

export function resolveDeskDelivery({ policy, mode, ruleResult, requestedDelivery, hop, maxHop, hopLimitReached }) {
  const route = ruleResult?.deskRoute
  let downgradeReason = null
  if (mode === 'quiet') downgradeReason = 'mode_quiet'
  else if (hop >= maxHop || hopLimitReached === true) downgradeReason = 'hop_limit_exceeded'
  else if (ruleResult?.quietHoursApplied === true) downgradeReason = 'quiet_hours'
  const effectiveDelivery = downgradeReason || route?.delivery === 'inbox' || requestedDelivery === 'inbox'
    ? 'inbox'
    : 'wake_once'
  const canMintL2 = Boolean(
    route && ruleResult.matchedRuleId
    && policy?.allowPaseoCosDispatchL2 === true
    && route.allowCosDispatchL2 === true
    && Array.isArray(route.allowedProjects) && route.allowedProjects.length > 0
    && effectiveDelivery === 'wake_once' && mode === 'normal'
    && hop < maxHop && !ruleResult.snoozedBy,
  )
  return { effectiveDelivery, downgradeReason, canMintL2 }
}

export function evaluateRules(envelope, rulesDoc, stateDoc, now = Date.now(), options = null) {
  const doc = rulesDoc ?? normalizeRulesDoc({})
  if (doc.enabled === false) {
    return { attention: 'silent', matchedRuleId: 'router_disabled', snoozedBy: null, deskRoute: null }
  }
  let attention = normalizeAttentionLevel(envelope.attention, 'digest')
  let matchedRuleId = null
  let deskRoute = null
  let noticeDelivery = null
  for (const rule of doc.rules ?? []) {
    if (!rule.enabled) continue
    if (matchesRuleCondition(envelope, rule.match)) {
      attention = normalizeAttentionLevel(rule.attention, attention)
      matchedRuleId = rule.id
      deskRoute = rule.deskRoute ? normalizeDeskRoute(rule.deskRoute) : null
      noticeDelivery = rule.noticeDelivery ?? null
      break
    }
  }

  const protectedSystemType = envelope.type === 'router.mode.changed'
    || envelope.type === 'router.webhook.health'
    || envelope.type === 'grok.act.approval_required'
  if (!protectedSystemType && Array.isArray(stateDoc?.snoozes) && stateDoc.snoozes.length > 0) {
    const prePruned = options?.snoozesPruned === true
    const snoozes = stateDoc.snoozes
    const startIdx = snoozes.length > MAX_SNOOZES ? snoozes.length - MAX_SNOOZES : 0
    for (let i = startIdx; i < snoozes.length; i += 1) {
      const snooze = snoozes[i]
      if (!prePruned) {
        const expMs = getSnoozeExpiresAtMs(snooze)
        if (!Number.isFinite(expMs) || expMs <= now) continue
      }
      if (matchesSnooze(envelope, matchedRuleId, snooze)) {
        return { attention: 'silent', matchedRuleId, snoozedBy: snooze.id, deskRoute: null, noticeDelivery: null }
      }
    }
  }
  if (!protectedSystemType && attention === 'wake_owner' && isWithinQuietHours(doc.policy?.quietHours, now)) {
    return { attention: 'digest', matchedRuleId, snoozedBy: null, quietHoursApplied: true, deskRoute, noticeDelivery }
  }
  return { attention, matchedRuleId, snoozedBy: null, deskRoute, noticeDelivery }
}

function containsForbiddenSecretKeys(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 8) return null
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = containsForbiddenSecretKeys(item, depth + 1)
      if (hit) return hit
    }
    return null
  }
  for (const [key, val] of Object.entries(value)) {
    if (FORBIDDEN_SECRET_KEYS.has(key.toLowerCase()) && cleanStr(val) !== '') {
      return key
    }
    const hit = containsForbiddenSecretKeys(val, depth + 1)
    if (hit) return hit
  }
  return null
}

function validateWebhookUrlField(rawUrl) {
  const u = cleanStr(rawUrl)
  if (!u) return null
  let parsed
  try { parsed = new URL(u) } catch { return 'policy.webhookUrl must be a valid URL' }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'policy.webhookUrl must use http or https'
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return 'policy.webhookUrl must not contain embedded credentials'
  }
  return null
}

export function validateRulesYamlContent(text) {
  let parsed
  try {
    parsed = parseYaml(text)
  } catch (error) {
    return { ok: false, code: 'invalid_yaml', hint: error?.message || 'Invalid YAML in rules.yaml' }
  }
  if (!isRecord(parsed)) {
    return { ok: false, code: 'invalid_schema', hint: 'rules.yaml must contain a top-level mapping' }
  }
  const secretKey = containsForbiddenSecretKeys(parsed)
  if (secretKey) {
    return {
      ok: false,
      code: 'secret_in_yaml',
      field: secretKey,
      hint: `Do not store "${secretKey}" in rules.yaml; store webhook secrets in DSH credentials (event-router/webhook).`,
    }
  }
  if (parsed.policy !== undefined && !isRecord(parsed.policy)) {
    return { ok: false, code: 'invalid_schema', field: 'policy', hint: 'policy must be a mapping' }
  }
  const urlErr = validateWebhookUrlField(parsed.policy?.webhookUrl)
  if (urlErr) {
    return { ok: false, code: 'invalid_schema', field: 'policy.webhookUrl', hint: urlErr }
  }
  if (parsed.policy?.defaultPaseoDeskId !== undefined && parsed.policy?.defaultPaseoDeskId !== null) {
    const rawDefaultDesk = cleanStr(parsed.policy.defaultPaseoDeskId)
    if (!rawDefaultDesk || !DESK_ID_RE.test(rawDefaultDesk)) {
      return {
        ok: false,
        code: 'invalid_schema',
        field: 'policy.defaultPaseoDeskId',
        hint: 'policy.defaultPaseoDeskId must match ^[a-z0-9][a-z0-9_-]{0,47}$',
      }
    }
  }
  if (parsed.policy?.triageModel !== undefined && parsed.policy?.triageModel !== null) {
    if (!normalizeTriageModel(parsed.policy.triageModel)) {
      return {
        ok: false,
        code: 'invalid_schema',
        field: 'policy.triageModel',
        hint: 'policy.triageModel must be { provider, model, reasoningEffort? } (non-ACP) or null',
      }
    }
  }
  if (parsed.rules !== undefined) {
    if (!Array.isArray(parsed.rules)) {
      return { ok: false, code: 'invalid_schema', field: 'rules', hint: 'rules must be a list' }
    }
    for (let i = 0; i < parsed.rules.length; i += 1) {
      const rule = parsed.rules[i]
      if (!isRecord(rule) || !ATTENTION_LEVELS.includes(rule.attention)) {
        return {
          ok: false,
          code: 'invalid_schema',
          field: `rules[${i}].attention`,
          hint: `Each rule must specify attention in ${ATTENTION_LEVELS.join(' | ')}`,
        }
      }
      if (rule.deskRoute !== undefined && rule.deskRoute !== null) {
        if (!isRecord(rule.deskRoute)) {
          return {
            ok: false,
            code: 'invalid_schema',
            field: `rules[${i}].deskRoute`,
            hint: 'deskRoute must be a mapping',
          }
        }
        const dr = rule.deskRoute
        if (dr.deskId !== undefined && dr.deskId !== null && !DESK_ID_RE.test(cleanStr(dr.deskId))) {
          return {
            ok: false,
            code: 'invalid_schema',
            field: `rules[${i}].deskRoute.deskId`,
            hint: 'deskRoute.deskId must match ^[a-z0-9][a-z0-9_-]{0,47}$',
          }
        }
        if (dr.delivery !== undefined && dr.delivery !== 'inbox' && dr.delivery !== 'wake_once') {
          return {
            ok: false,
            code: 'invalid_schema',
            field: `rules[${i}].deskRoute.delivery`,
            hint: 'deskRoute.delivery must be "inbox" or "wake_once"',
          }
        }
        if (dr.maxDispatchesPerTurn !== undefined) {
          const val = dr.maxDispatchesPerTurn
          if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > MAX_DISPATCHES_PER_TURN) {
            return {
              ok: false,
              code: 'invalid_schema',
              field: `rules[${i}].deskRoute.maxDispatchesPerTurn`,
              hint: `deskRoute.maxDispatchesPerTurn must be an integer between 1 and ${MAX_DISPATCHES_PER_TURN}`,
            }
          }
        }
        if (dr.allowedProjects !== undefined) {
          if (!Array.isArray(dr.allowedProjects)) {
            return {
              ok: false,
              code: 'invalid_schema',
              field: `rules[${i}].deskRoute.allowedProjects`,
              hint: 'deskRoute.allowedProjects must be a list of project IDs/keys/slugs',
            }
          }
          if (dr.allowedProjects.some(item => cleanStr(item) === '*')) {
            return {
              ok: false,
              code: 'invalid_schema',
              field: `rules[${i}].deskRoute.allowedProjects`,
              hint: 'deskRoute.allowedProjects must list explicit project IDs/keys/slugs (wildcard "*" is not allowed)',
            }
          }
        }
      }
    }
  }
  return { ok: true, value: normalizeRulesDoc(parsed) }
}

export function validateStateYamlContent(text, currentState) {
  let parsed
  try {
    parsed = parseYaml(text)
  } catch (error) {
    return { ok: false, code: 'invalid_yaml', hint: error?.message || 'Invalid YAML in state.yaml' }
  }
  if (!isRecord(parsed)) {
    return { ok: false, code: 'invalid_schema', hint: 'state.yaml must contain a top-level mapping' }
  }
  if (parsed.mode !== undefined && !isValidRouterMode(parsed.mode)) {
    return {
      ok: false,
      code: 'invalid_schema',
      field: 'mode',
      hint: 'mode must be normal, quiet, or freeze',
    }
  }
  if (currentState?.mode === 'freeze' && parsed.mode && parsed.mode !== 'freeze') {
    return {
      ok: false,
      code: 'freeze_unlock_owner_only',
      field: 'mode',
      hint: 'Unlocking freeze mode is only permitted via local owner UI or POST /event-router/mode.',
    }
  }
  const currentMode = isValidRouterMode(currentState?.mode) ? currentState.mode : 'normal'
  if (parsed.mode && MODE_RANK[parsed.mode] < MODE_RANK[currentMode]) {
    return {
      ok: false,
      code: 'mode_loosen_owner_only',
      field: 'mode',
      hint: `Loosening router mode (${currentMode} -> ${parsed.mode}) is only permitted via local owner UI or POST /event-router/mode.`,
    }
  }
  return { ok: true, value: normalizeStateDoc(parsed) }
}

export function createRouterStore(ctx, options = {}) {
  const rootDir = resolve(options.rootDir || getRouterFsDir())
  const rulesPath = join(rootDir, 'rules.yaml')
  const statePath = join(rootDir, 'state.yaml')
  const schemaPath = join(rootDir, '_SCHEMA.md')
  const echoSuppressor = createEchoSuppressor()

  let rulesDoc = normalizeRulesDoc({})
  let stateDoc = normalizeStateDoc({})
  let writeChain = Promise.resolve()
  let unregisterMount = null

  const queueWrite = fn => {
    const run = writeChain.then(fn, fn)
    writeChain = run.catch(() => {})
    return run
  }

  const persistRules = nextDocOrUpdater => queueWrite(async () => {
    const candidate = typeof nextDocOrUpdater === 'function' ? nextDocOrUpdater(rulesDoc) : nextDocOrUpdater
    const normalized = normalizeRulesDoc(candidate)
    const text = `${serializeYaml(normalized)}\n`
    await writeFileAtomic(rulesPath, text, { echoSuppressor, skipIfUnchanged: true })
    rulesDoc = normalized
    getDshFsBus().emitChange({ mount: ROUTER_MOUNT_ID, path: 'rules.yaml' })
    return rulesDoc
  })

  const persistState = nextStateOrUpdater => queueWrite(async () => {
    const candidate = typeof nextStateOrUpdater === 'function' ? nextStateOrUpdater(stateDoc) : nextStateOrUpdater
    const normalized = normalizeStateDoc(candidate)
    const text = `${serializeYaml(normalized)}\n`
    await writeFileAtomic(statePath, text, { echoSuppressor, skipIfUnchanged: true })
    stateDoc = normalized
    getDshFsBus().emitChange({ mount: ROUTER_MOUNT_ID, path: 'state.yaml' })
    return stateDoc
  })

  const init = async () => {
    await mkdir(rootDir, { recursive: true })
    await writeFileAtomic(schemaPath, `${buildRouterSchemaDoc()}\n`, {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })

    try {
      const rawRules = await readFile(rulesPath, 'utf8')
      const checked = validateRulesYamlContent(rawRules)
      if (checked.ok) rulesDoc = checked.value
    } catch {
      await persistRules(rulesDoc)
    }

    try {
      const rawState = await readFile(statePath, 'utf8')
      const parsed = parseYaml(rawState)
      if (isRecord(parsed)) stateDoc = normalizeStateDoc(parsed)
    } catch {
      await persistState(stateDoc)
    }

    if (ctx) {
      attachDshFsHostRuntime(ctx)
      const bus = getDshFsBus()
      unregisterMount = bus.registerMount({
        id: ROUTER_MOUNT_ID,
        plugin: 'dsh-event-router',
        scope: 'global-rw',
        root: rootDir,
        mode: 'rw',
        schemaFile: schemaPath,
        summary: 'Event router attention rules (rules.yaml) and persisted state/snoozes (state.yaml)',
        async validateWrite(input) {
          const target = cleanStr(input?.canonicalPath || input?.path)
          const base = basename(target)
          if (base !== 'rules.yaml' && base !== 'state.yaml') {
            return {
              ok: false,
              error: {
                code: 'unsupported_file',
                path: target,
                hint: 'Only rules.yaml and state.yaml are writable under ~/.dsh/fs/router/.',
              },
            }
          }
          const content = typeof input?.afterText === 'string'
            ? input.afterText
            : (typeof input?.content === 'string' ? input.content : null)
          if (content === null) {
            return {
              ok: false,
              error: {
                code: 'invalid_content',
                path: target,
                hint: 'Missing proposed file content.',
              },
            }
          }
          const checked = base === 'rules.yaml'
            ? validateRulesYamlContent(content)
            : validateStateYamlContent(content, stateDoc)
          if (!checked.ok) {
            return {
              ok: false,
              error: {
                code: checked.code,
                path: target,
                ...(checked.field ? { field: checked.field } : {}),
                hint: checked.hint,
              },
            }
          }
          return { ok: true }
        },
        commitWrite(input) {
          return queueWrite(async () => {
            const target = cleanStr(input?.canonicalPath || input?.path)
            const base = basename(target)
            let content = typeof input?.afterText === 'string'
              ? input.afterText
              : (typeof input?.content === 'string' ? input.content : null)
            if (content === null) {
              try { content = await readFile(target, 'utf8') } catch { return undefined }
            }
            if (base === 'rules.yaml') {
              const checked = validateRulesYamlContent(content)
              if (!checked.ok) {
                try {
                  await writeFileAtomic(rulesPath, `${serializeYaml(rulesDoc)}\n`, { echoSuppressor, skipIfUnchanged: true })
                } catch {}
                return { ok: false, error: checked }
              }
              rulesDoc = checked.value
              options.onRulesChange?.(rulesDoc)
              getDshFsBus().emitChange({ mount: ROUTER_MOUNT_ID, path: 'rules.yaml' })
              return { ok: true, mount: ROUTER_MOUNT_ID, path: 'rules.yaml' }
            }
            if (base === 'state.yaml') {
              const checked = validateStateYamlContent(content, stateDoc)
              if (!checked.ok) {
                try {
                  await writeFileAtomic(statePath, `${serializeYaml(stateDoc)}\n`, { echoSuppressor, skipIfUnchanged: true })
                } catch {}
                return { ok: false, error: checked }
              }
              stateDoc = checked.value
              options.onStateChange?.(stateDoc)
              getDshFsBus().emitChange({ mount: ROUTER_MOUNT_ID, path: 'state.yaml' })
              return { ok: true, mount: ROUTER_MOUNT_ID, path: 'state.yaml' }
            }
            return undefined
          })
        },
      })
    }

    return { rules: rulesDoc, state: stateDoc }
  }

  const addSnooze = async ({
    scope = null,
    ruleId = null,
    type = null,
    source = null,
    entityId = null,
    deskId = null,
    ttlMinutes = 60,
    reason = '',
    createdBy = 'owner',
  } = {}) => {
    if (scope === 'entity' && !cleanStr(entityId)) {
      return { ok: false, code: 'missing_entity', message: 'An entity is required for this snooze' }
    }
    const hasSelector = Boolean(cleanStr(ruleId) || cleanStr(type) || cleanStr(source) || cleanStr(entityId) || cleanStr(deskId))
    if (!hasSelector) {
      return { ok: false, code: 'missing_selector', message: 'Snooze requires at least one selector (ruleId, type, source, entityId, or deskId)' }
    }
    const maxHours = rulesDoc.policy?.maxSnoozeHours ?? MAX_SNOOZE_HOURS
    const maxMinutes = maxHours * 60
    const mins = typeof ttlMinutes === 'number' && Number.isFinite(ttlMinutes) ? ttlMinutes : 60
    if (mins <= 0 || mins > maxMinutes) {
      return {
        ok: false,
        code: 'snooze_ttl_exceeded',
        level: 'L3',
        message: `Snooze TTL must be between 1 and ${maxMinutes} minutes (<= ${maxHours}h)`,
      }
    }
    const now = Date.now()
    const expMs = now + Math.round(mins * 60_000)
    const entry = {
      id: `snz_${randomUUID().slice(0, 8)}`,
      ...(scope === 'entity' ? { scope } : {}),
      ruleId: cleanStr(ruleId) || null,
      type: cleanStr(type) || null,
      source: cleanStr(source) || null,
      entityId: cleanStr(entityId) || null,
      deskId: cleanStr(deskId) || null,
      reason: singleLine(reason),
      createdBy: cleanStr(createdBy) || 'owner',
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(expMs).toISOString(),
      expiresAtMs: expMs,
    }
    await persistState(cur => ({
      ...cur,
      snoozes: [...pruneExpiredSnoozes(cur.snoozes, now), entry].slice(-MAX_SNOOZES),
    }))
    return { ok: true, snooze: entry }
  }

  const removeSnooze = async (id, { clearAll = false } = {}) => {
    const now = Date.now()
    if (clearAll === true) {
      let removed = 0
      await persistState(cur => {
        const active = pruneExpiredSnoozes(cur.snoozes, now)
        removed = active.length
        return { ...cur, snoozes: [] }
      })
      return { ok: true, removed }
    }
    const targetId = cleanStr(id)
    if (!targetId) {
      return { ok: false, code: 'missing_snooze_id', message: 'Snooze id is required' }
    }
    let removed = 0
    await queueWrite(async () => {
      const active = pruneExpiredSnoozes(stateDoc.snoozes, now)
      const next = active.filter(item => item.id !== targetId)
      removed = active.length - next.length
      if (removed > 0) {
        const normalized = normalizeStateDoc({ ...stateDoc, snoozes: next })
        const text = `${serializeYaml(normalized)}\n`
        await writeFileAtomic(statePath, text, { echoSuppressor, skipIfUnchanged: true })
        stateDoc = normalized
        getDshFsBus().emitChange({ mount: ROUTER_MOUNT_ID, path: 'state.yaml' })
      }
    })
    return { ok: true, removed }
  }

  const dispose = () => {
    if (typeof unregisterMount === 'function') {
      try { unregisterMount() } catch {}
      unregisterMount = null
    }
    echoSuppressor.clear()
  }

  return {
    rootDir,
    rulesPath,
    statePath,
    schemaPath,
    init,
    getRules: () => rulesDoc,
    getState: (now = Date.now()) => ({
      ...stateDoc,
      snoozes: pruneExpiredSnoozes(stateDoc.snoozes, now),
    }),
    saveRules: persistRules,
    saveState: persistState,
    updatePolicy: patch => persistRules(cur => ({ ...cur, policy: { ...cur.policy, ...patch } })),
    addSnooze,
    removeSnooze,
    dispose,
  }
}
