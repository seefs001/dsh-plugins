import { diffTotals, writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'

export const MACHINE_KINDS = new Set(['laptop', 'desktop', 'mini', 'workstation', 'cloud', 'container', 'board', 'server'])
export const PLATFORM_LABELS = { darwin: 'macOS', linux: 'Linux', win32: 'Windows' }

export function runLabel(run, sessionId, t, fmt) {
  const title = run?.title || [run?.projectSlug, run?.trigger].filter(Boolean).join(' / ')
  const fallback = `${t('unnamedRun')} · ${sessionId.replace(/^session-/, '').slice(-6)}`
  return [title || fallback, run?.createdAt && fmt(run.createdAt)].filter(Boolean).join(' · ')
}

export function readStorage(kind, key, fallback = null) {
  try {
    const store = kind === 'local'
      ? (globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null))
      : (typeof sessionStorage !== 'undefined' ? sessionStorage : null)
    const value = store?.getItem?.(key)
    return value == null ? fallback : value
  } catch {
    return fallback
  }
}

export function writeStorage(kind, key, value) {
  try {
    const store = kind === 'local'
      ? (globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null))
      : (typeof sessionStorage !== 'undefined' ? sessionStorage : null)
    if (value == null) store?.removeItem?.(key)
    else store?.setItem?.(key, String(value))
  } catch {}
}

export async function copyToClipboard(text) {
  if (typeof writeClipboard === 'function') {
    try { return (await writeClipboard(text)) !== false } catch {}
  }
  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {}
  }
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
  const active = document.activeElement
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  try {
    document.body.appendChild(area)
    area.select()
    return Boolean(document.execCommand('copy'))
  } catch {
    return false
  } finally {
    area.remove()
    if (typeof HTMLElement !== 'undefined' && active instanceof HTMLElement) active.focus({ preventScroll: true })
  }
}

export async function request(path, init) {
  const res = await fetch(path, {
    ...init,
    headers: {
      accept: 'application/json',
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
    },
  })
  let body = null
  try { body = await res.json() } catch {}
  if (!res.ok) throw new Error(body?.message ?? `HTTP ${res.status}`)
  return body
}

export async function apiRequest(args, formatBadResponse) {
  const res = await fetch('paseo-hub/api', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(args),
  })
  let result
  try { result = await res.json() } catch {
    throw new Error(typeof formatBadResponse === 'function' ? formatBadResponse(res.status) : `HTTP ${res.status}`)
  }
  if (!res.ok) {
    const issues = (result.issues ?? []).map(issue => `${(issue.path ?? []).join('.')}: ${issue.message}`)
    const error = new Error([
      result.message ?? `HTTP ${res.status}`,
      result.requiredScope,
      ...issues,
      result.requestId ? `requestId: ${result.requestId}` : '',
    ].filter(Boolean).join('\n'))
    error.status = res.status
    throw error
  }
  return result
}

export const qs = params => Object.entries(params)
  .filter(([, v]) => v !== '' && v != null && v !== 'all')
  .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
  .join('&')

export function randomUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const b = new Uint8Array(16)
    crypto.getRandomValues(b)
    b[6] = (b[6] & 0x0f) | 0x40
    b[8] = (b[8] & 0x3f) | 0x80
    const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const formatLatency = ms => {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return null
  if (ms < 1) return '<1 ms'
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${(ms / 1000).toFixed(1)} s`
}

export const latencyTone = ms => {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return 'idle'
  if (ms < 120) return 'ok'
  if (ms < 350) return 'warn'
  return 'slow'
}

export function calcDiffTotals(diffs) {
  if (!diffs?.length || typeof diffTotals !== 'function') return null
  const tot = diffTotals(diffs)
  return { added: tot?.added ?? tot?.additions ?? 0, removed: tot?.removed ?? tot?.deletions ?? 0 }
}

export function diffFileLists(prevRaw, nextRaw) {
  const parseFiles = raw => {
    if (typeof raw !== 'string' || !raw.trim()) return null
    try {
      const obj = JSON.parse(raw)
      if (obj && typeof obj === 'object' && Array.isArray(obj.files)) {
        return obj.files.filter(f => f && typeof f.path === 'string' && typeof f.content === 'string')
      }
    } catch {}
    return null
  }
  const prevFiles = parseFiles(prevRaw)
  const nextFiles = parseFiles(nextRaw)
  if (nextFiles && (prevRaw === null || prevFiles)) {
    const prevMap = new Map((prevFiles ?? []).map(f => [f.path, f.content]))
    const nextMap = new Map(nextFiles.map(f => [f.path, f.content]))
    const diffs = []
    for (const [path, content] of nextMap) {
      if (!prevMap.has(path)) diffs.push({ path, oldText: null, newText: content })
      else if (prevMap.get(path) !== content) diffs.push({ path, oldText: prevMap.get(path), newText: content })
    }
    if (prevFiles) {
      for (const [path, content] of prevMap) {
        if (!nextMap.has(path)) diffs.push({ path, oldText: content, newText: '' })
      }
    }
    return diffs
  }
  if (prevRaw !== null && prevRaw === nextRaw) return []
  return [{ path: 'configuration.json', oldText: prevRaw, newText: nextRaw }]
}

function stripInlineComment(raw) {
  let quote = ''
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]
    if (quote) {
      if (ch === '\\' && quote === '"') { i += 1; continue }
      if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === '\'') { quote = ch; continue }
    if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1]))) return raw.slice(0, i).trim()
  }
  return raw.trim()
}

function parseScalar(raw) {
  const s = stripInlineComment(raw)
  if (!s) return ''
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith('\'') && s.endsWith('\''))) {
    if (s.startsWith('"')) {
      try { return JSON.parse(s) } catch {}
    }
    return s.slice(1, -1)
  }
  if (s === 'true') return true
  if (s === 'false') return false
  if (s === 'null' || s === '~') return null
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s)
  return s
}

function splitFlowEntries(inner) {
  const items = []
  let buf = ''
  let quote = ''
  let depth = 0
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i]
    if (quote) {
      buf += ch
      if (ch === '\\' && quote === '"' && i + 1 < inner.length) { i += 1; buf += inner[i]; continue }
      if (ch === quote) quote = ''
      continue
    }
    if (ch === '"' || ch === '\'') { quote = ch; buf += ch; continue }
    if (ch === '[' || ch === '{') { depth += 1; buf += ch; continue }
    if (ch === ']' || ch === '}') { depth = Math.max(0, depth - 1); buf += ch; continue }
    if (ch === ',' && depth === 0) {
      if (buf.trim()) items.push(buf.trim())
      buf = ''
      continue
    }
    buf += ch
  }
  if (buf.trim()) items.push(buf.trim())
  return items
}

function parseFlowArray(raw) {
  const s = stripInlineComment(raw)
  if (!s.startsWith('[') || !s.endsWith(']')) return null
  const inner = s.slice(1, -1).trim()
  if (!inner) return []
  return splitFlowEntries(inner).map(parseScalar)
}

function parseFlowMap(raw) {
  const s = stripInlineComment(raw)
  if (!s.startsWith('{') || !s.endsWith('}')) return null
  const inner = s.slice(1, -1).trim()
  const out = {}
  if (!inner) return out
  for (const part of splitFlowEntries(inner)) {
    const idx = part.indexOf(':')
    if (idx <= 0) continue
    const key = String(parseScalar(part.slice(0, idx))).trim()
    const valRaw = part.slice(idx + 1).trim()
    const arr = parseFlowArray(valRaw)
    out[key] = arr !== null ? arr : parseScalar(valRaw)
  }
  return out
}

export function parseTriggerYamlMeta(yaml) {
  const empty = { name: '', events: [], hasManualRun: false, hasWebhook: false, inputs: [], targetChoices: null }
  if (typeof yaml !== 'string' || !yaml.trim()) return empty
  const lines = yaml.split(/\r?\n/)
  let name = ''
  const events = []
  const inputs = []
  let targetSelect = ''
  const targetChoices = []

  let topSection = null
  let currentInput = null
  let inInputChoices = false
  let inputIndent = -1
  let inRunTargets = false
  let targetsIndent = -1
  let inTargetChoices = false
  let targetChoicesIndent = -1
  let currentTarget = null

  for (const rawLine of lines) {
    if (!rawLine.trim() || /^\s*#/.test(rawLine)) continue
    const indent = rawLine.length - rawLine.trimStart().length
    const trimmed = rawLine.trim()

    if (indent === 0) {
      currentInput = null
      inInputChoices = false
      inRunTargets = false
      inTargetChoices = false
      currentTarget = null
      const topMatch = /^([A-Za-z0-9_.-]+)\s*:(.*)$/.exec(trimmed)
      if (!topMatch) { topSection = null; continue }
      const [, key, rest] = topMatch
      topSection = key
      if (key === 'name') {
        name = String(parseScalar(rest))
      } else if (key === 'on' && rest.trim()) {
        const flow = parseFlowMap(rest)
        if (flow) {
          for (const ev of Object.keys(flow)) events.push(ev)
        } else {
          const single = String(parseScalar(rest))
          if (single) events.push(single)
        }
      }
      continue
    }

    if (topSection === 'on') {
      const evMatch = /^(['"]?)([a-z][a-z0-9_-]*\.[a-z][a-z0-9_-]*)\1\s*:/u.exec(trimmed)
      if (evMatch && indent <= 4 && !events.includes(evMatch[2])) {
        events.push(evMatch[2])
      }
      continue
    }

    if (topSection === 'inputs') {
      if (currentInput && indent <= inputIndent) {
        currentInput = null
        inInputChoices = false
      }
      if (!currentInput) {
        const fieldMatch = /^([a-z][a-z0-9_-]*)\s*:(.*)$/u.exec(trimmed)
        if (!fieldMatch) continue
        inputIndent = indent
        const [, fieldName, rest] = fieldMatch
        const entry = { name: fieldName, type: 'string', required: false, hasDefault: false, defaultValue: undefined, choices: [] }
        const flow = parseFlowMap(rest)
        if (flow) {
          if (typeof flow.type === 'string') entry.type = flow.type
          if (flow.required === true) entry.required = true
          if (Object.hasOwn(flow, 'default')) { entry.hasDefault = true; entry.defaultValue = flow.default }
          if (Array.isArray(flow.choices)) entry.choices = flow.choices
          inputs.push(entry)
        } else {
          currentInput = entry
          inputs.push(entry)
        }
        continue
      }
      if (inInputChoices && trimmed.startsWith('-')) {
        currentInput.choices.push(parseScalar(trimmed.slice(1)))
        continue
      }
      inInputChoices = false
      const propMatch = /^([a-z_]+)\s*:(.*)$/u.exec(trimmed)
      if (!propMatch) continue
      const [, propKey, propRest] = propMatch
      if (propKey === 'type') currentInput.type = String(parseScalar(propRest))
      else if (propKey === 'required') currentInput.required = parseScalar(propRest) === true
      else if (propKey === 'default') {
        currentInput.hasDefault = true
        currentInput.defaultValue = parseScalar(propRest)
      } else if (propKey === 'choices') {
        const arr = parseFlowArray(propRest)
        if (arr !== null) currentInput.choices = arr
        else inInputChoices = true
      }
      continue
    }

    if (topSection === 'run') {
      if (inRunTargets && indent <= targetsIndent) {
        inRunTargets = false
        inTargetChoices = false
        currentTarget = null
      }
      if (!inRunTargets) {
        if (/^targets\s*:/.test(trimmed)) {
          inRunTargets = true
          targetsIndent = indent
        }
        continue
      }
      if (inTargetChoices && indent <= targetChoicesIndent) {
        inTargetChoices = false
        currentTarget = null
      }
      if (!inTargetChoices) {
        const selectMatch = /^select\s*:(.*)$/.exec(trimmed)
        if (selectMatch) { targetSelect = String(parseScalar(selectMatch[1])); continue }
        if (/^choices\s*:/.test(trimmed)) {
          inTargetChoices = true
          targetChoicesIndent = indent
        }
        continue
      }
      if (currentTarget && indent <= currentTarget.indent) {
        currentTarget = null
      }
      if (!currentTarget) {
        const choiceMatch = /^([a-z][a-z0-9_-]*)\s*:(.*)$/u.exec(trimmed)
        if (!choiceMatch) continue
        const [, choiceId, rest] = choiceMatch
        const flow = parseFlowMap(rest)
        if (flow) {
          targetChoices.push({ id: choiceId, daemon: String(flow.daemon ?? ''), cwd: String(flow.cwd ?? '') })
        } else {
          currentTarget = { id: choiceId, daemon: '', cwd: '', indent }
          targetChoices.push(currentTarget)
        }
        continue
      }
      const targetProp = /^(daemon|cwd)\s*:(.*)$/.exec(trimmed)
      if (targetProp) currentTarget[targetProp[1]] = String(parseScalar(targetProp[2]))
    }
  }

  return {
    name,
    events,
    hasManualRun: events.includes('manual.run'),
    hasWebhook: events.includes('webhook.received'),
    inputs,
    targetChoices: targetChoices.length > 0
      ? { select: targetSelect, choices: targetChoices.map(({ id, daemon, cwd }) => ({ id, daemon, cwd })) }
      : null,
  }
}

export function buildDefaultInputs(inputs) {
  const obj = {}
  for (const field of inputs ?? []) {
    if (field.hasDefault) obj[field.name] = field.defaultValue
    else if (field.choices?.length > 0) obj[field.name] = field.choices[0]
    else if (field.type === 'number') obj[field.name] = 0
    else if (field.type === 'boolean') obj[field.name] = false
    else obj[field.name] = ''
  }
  return obj
}

export function resolveMcpEndpoint(data, apiOrigin) {
  if (typeof data?.mcp?.url === 'string' && data.mcp.url.trim()) return data.mcp.url.trim()
  const base = (apiOrigin || data?.api?.origin || data?.hubOrigin || '').trim()
  if (!base) return null
  return `${base.replace(/\/+$/, '')}/api/mcp`
}
