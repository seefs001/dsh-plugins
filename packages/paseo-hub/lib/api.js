import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { safePathSegment } from './dsh-fs.js'
import {
  MAX_BUNDLE_FILES,
  MAX_BUNDLE_TOTAL_BYTES,
  MAX_PASEO_FILE_CHARS,
  createPaseoFsStore,
  formatTriggerYamlWithHeader,
  normalizeTriggerFilename,
} from './fs-store.js'
import { normalizeHubOrigin } from './hub.js'
import { resolveHostname } from './machine.js'

const CREDENTIAL_KEY = 'paseo-hub/api'
const WRITE_ACTIONS = new Set(['install-trigger', 'install-configuration', 'dispatch', 'rotate-webhook-secret'])
const SYNC_APPROVAL_ACTIONS = new Set(['apply', 'rotate-webhook-secret'])
const LEGACY_APPROVAL_ACTIONS = new Set(['install-trigger', 'install-configuration', 'rotate-webhook-secret'])
export const API_ACTIONS = [
  'status',
  'check',
  'projects',
  'triggers',
  'get-trigger',
  'trigger-schema',
  'resources',
  'setup-resources',
  'validate-trigger',
  'install-trigger',
  'rotate-webhook-secret',
  'validate-configuration',
  'install-configuration',
  'dispatch',
  'run-journal',
]
export const SYNC_ACTIONS = ['status', 'check', 'pull', 'validate', 'apply', 'dispatch', 'rotate-webhook-secret']
const MAX_DIFF_FILES = 10
const MAX_DIFF_CHARS = 32 * 1024
const MAX_TOOL_RENDER_BYTES = 24 * 1024
const MAX_PULL_PAGES = 100

function clipDiff(value) {
  const s = typeof value === 'string' ? value : ''
  return s.length <= MAX_DIFF_CHARS ? s : `${s.slice(0, MAX_DIFF_CHARS)}\n…[truncated]`
}

function makeDiffEntry(path, oldText, newText) {
  if (oldText !== null && oldText === newText) return null
  return {
    path,
    oldText: oldText === null ? null : clipDiff(oldText),
    newText: clipDiff(newText),
  }
}

function computeFileListDiffs(prevFiles, nextFiles) {
  const diffs = []
  const prevMap = new Map((Array.isArray(prevFiles) ? prevFiles : []).map(file => [file.path, file.content ?? '']))
  const nextMap = new Map((Array.isArray(nextFiles) ? nextFiles : []).map(file => [file.path, file.content ?? '']))
  for (const [path, newContent] of nextMap) {
    if (diffs.length >= MAX_DIFF_FILES) break
    const hasPrev = prevMap.has(path)
    const entry = makeDiffEntry(path, hasPrev ? prevMap.get(path) : null, newContent)
    if (entry) diffs.push(entry)
  }
  if (Array.isArray(prevFiles)) {
    for (const [path, oldContent] of prevMap) {
      if (diffs.length >= MAX_DIFF_FILES) break
      if (!nextMap.has(path)) {
        diffs.push({ path, oldText: clipDiff(oldContent), newText: '' })
      }
    }
  }
  return diffs
}

async function readExistingText(filePath) {
  try {
    return await readFile(filePath, 'utf8')
  } catch {
    return null
  }
}

function extractTriggerNameFromYaml(yaml) {
  const match = /^\s*name\s*:\s*['"]?([^'"\r\n#]+)['"]?\s*$/mu.exec(typeof yaml === 'string' ? yaml : '')
  return match ? match[1].trim() : ''
}

const ENDPOINTS = {
  credential: ['GET', '/api/v1/credential', null],
  projects: ['GET', '/api/v1/projects', 'projects:read'],
  triggers: ['GET', '/api/v1/triggers', 'configuration:validate'],
  'trigger-schema': ['GET', '/api/trigger-schema.json', null],
  resources: ['GET', '/api/v1/configuration-resources', 'configuration:validate'],
  'setup-resources': ['GET', '/api/v1/setup-resources', 'configuration:validate'],
  'validate-trigger': ['POST', '/api/v1/triggers/validate', 'configuration:validate'],
  'install-trigger': ['POST', '/api/v1/triggers/install', 'configuration:install'],
  'rotate-webhook-secret': ['POST', '/api/v1/triggers/webhook-secret', 'configuration:install'],
  'validate-configuration': ['POST', '/api/v1/configurations/validate', 'configuration:validate'],
  'install-configuration': ['POST', '/api/v1/configurations/install', 'configuration:install'],
  dispatch: ['POST', '/api/v1/manual-runs', 'runs:dispatch'],
  'run-journal': ['POST', '/api/v1/runs/journal', 'projects:read'],
}

const text = (value, field, max = 200) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`${field}: expected a non-empty string (max ${max} characters)`)
  return value.trim()
}

const redact = (value, secret) => {
  if (!secret) return value
  if (typeof value === 'string') return value.replaceAll(secret, '[credential removed]')
  if (Array.isArray(value)) return value.map(item => redact(item, secret))
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k.replaceAll(secret, '[credential removed]'), redact(v, secret)]))
  return value
}

const pageOf = (items, args) => {
  const pageSize = Math.max(1, Math.min(100, Number.parseInt(args.pageSize, 10) || 20))
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  const page = Math.max(1, Math.min(pages, Number.parseInt(args.page, 10) || 1))
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize, pages }
}

const stripOrigin = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  const copy = { ...value }
  delete copy.origin
  return copy
}

const arrayCounts = value => {
  if (!value || typeof value !== 'object') return {}
  return Object.fromEntries(Object.entries(value).filter(([, item]) => Array.isArray(item)).map(([key, item]) => [key, item.length]))
}

const parseExecArguments = raw => {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch {}
  }
  return null
}

function summarizeTriggerMeta(item) {
  return {
    id: item.id,
    name: item.name,
    enabled: item.enabled,
    format: item.format,
    ...item.revisionId ? { revisionId: item.revisionId } : {},
    ...item.version ? { version: item.version } : {},
  }
}

export function renderBoundedJson(value) {
  const full = JSON.stringify(value)
  if (Buffer.byteLength(full, 'utf8') <= MAX_TOOL_RENDER_BYTES) {
    return [{ type: 'text', text: full }]
  }
  const pointer = '~/.dsh/fs/paseo/ or ~/.dsh/ro/paseo/'
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const trimmed = { ...value, truncated: true, fullDataLocation: pointer }
    if (Array.isArray(trimmed.diffs)) {
      trimmed.diffs = trimmed.diffs.map(entry => ({
        path: entry?.path ?? null,
        truncated: true,
      }))
    }
    if (typeof trimmed.yaml === 'string' && trimmed.yaml.length > 2048) {
      trimmed.yaml = `${trimmed.yaml.slice(0, 2048)}\n…[truncated; inspect local file under ~/.dsh/fs/paseo/]`
    }
    if (trimmed.trigger && typeof trimmed.trigger === 'object' && typeof trimmed.trigger.yaml === 'string' && trimmed.trigger.yaml.length > 2048) {
      trimmed.trigger = {
        ...trimmed.trigger,
        yaml: `${trimmed.trigger.yaml.slice(0, 2048)}\n…[truncated; pull trigger to ~/.dsh/fs/paseo/triggers/]`,
      }
    }
    if (Array.isArray(trimmed.entries) && trimmed.entries.length > 10) {
      trimmed.entryCount = trimmed.entries.length
      trimmed.entries = trimmed.entries.slice(0, 10)
    }
    if (Array.isArray(trimmed.files) && trimmed.files.length > 0) {
      trimmed.fileCount = trimmed.files.length
      trimmed.files = trimmed.files.slice(0, 20).map(file => ({ path: file?.path ?? null, bytes: typeof file?.content === 'string' ? Buffer.byteLength(file.content, 'utf8') : 0 }))
    }
    if (trimmed.schema && typeof trimmed.schema === 'object') {
      trimmed.schema = { truncated: true, note: 'Pull schema via paseo_sync { action: "pull", target: "schema" } to inspect ~/.dsh/ro/paseo/trigger-schema.json.' }
    }
    const stage1 = JSON.stringify(trimmed)
    if (Buffer.byteLength(stage1, 'utf8') <= MAX_TOOL_RENDER_BYTES) {
      return [{ type: 'text', text: stage1 }]
    }
    for (const listKey of ['items', 'pulled', 'skipped', 'paths', 'entries']) {
      if (Array.isArray(trimmed[listKey]) && trimmed[listKey].length > 15) {
        trimmed[`${listKey}Total`] = trimmed[listKey].length
        trimmed[listKey] = trimmed[listKey].slice(0, 15)
      }
    }
    const stage2 = JSON.stringify(trimmed)
    if (Buffer.byteLength(stage2, 'utf8') <= MAX_TOOL_RENDER_BYTES) {
      return [{ type: 'text', text: stage2 }]
    }
    const compact = {
      ok: value.ok ?? null,
      action: value.action ?? null,
      target: value.target ?? null,
      origin: value.origin ?? null,
      path: value.path ?? null,
      metaPath: value.metaPath ?? null,
      statusPath: value.statusPath ?? null,
      schemaPath: value.schemaPath ?? null,
      total: value.total ?? null,
      entryCount: value.entryCount ?? null,
      truncated: true,
      fullDataLocation: pointer,
    }
    return [{ type: 'text', text: JSON.stringify(compact) }]
  }
  const fallback = {
    truncated: true,
    fullDataLocation: pointer,
    preview: full.slice(0, 4096),
  }
  return [{ type: 'text', text: JSON.stringify(fallback) }]
}

export class ApiError extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

export const apiFailure = error => ({ message: error?.message ?? String(error), ...(error instanceof ApiError ? error.extra : {}) })

export function remoteMutationApproval(exec) {
  const name = exec?.name
  if (name !== 'paseo_sync' && name !== 'paseo_hub_write') return null
  const args = parseExecArguments(exec?.arguments)
  const action = typeof args?.action === 'string' ? args.action : ''
  if (name === 'paseo_sync' && !SYNC_APPROVAL_ACTIONS.has(action)) return null
  if (name === 'paseo_hub_write' && !LEGACY_APPROVAL_ACTIONS.has(action)) return null

  if (action === 'rotate-webhook-secret') {
    const target = args?.trigger || args?.triggerId || args?.projectSlug || 'webhook trigger'
    const en = `Rotate the remote Paseo Hub webhook secret for ${target}. The existing secret will stop working immediately.`
    const zh = `轮换远端 Paseo Hub 触发器 ${target} 的 Webhook 密钥，旧密钥将立即失效。`
    return { kind: 'ask', reason: en, displayReason: { en, zh } }
  }
  const target = args?.path || args?.trigger || args?.projectSlug || (action === 'install-configuration' ? 'legacy configuration' : 'trigger YAML')
  const en = `Install remote Paseo Hub configuration (${target}). This replaces or activates the remote trigger immediately.`
  const zh = `将配置（${target}）安装到远端 Paseo Hub，生效后将立即替换或激活远端触发器。`
  return { kind: 'ask', reason: en, displayReason: { en, zh } }
}

export class HubApi {
  constructor(credentials, journal, options = {}) {
    this.credentials = credentials
    this.journal = journal
    this.fsStore = options.fsStore ?? null
    this.getDaemonSnapshot = typeof options.getDaemonSnapshot === 'function' ? options.getDaemonSnapshot : null
  }

  daemonSummary() {
    const snap = this.getDaemonSnapshot?.()
    if (!snap || typeof snap !== 'object') return null
    return {
      state: snap.state ?? null,
      hubOrigin: snap.hubOrigin ?? null,
      daemonId: snap.daemonId ?? null,
      slug: snap.slug ?? null,
      permissions: Array.isArray(snap.permissions) ? snap.permissions : [],
      enrolledAt: snap.enrolledAt ?? null,
      connectedAt: snap.connectedAt ?? null,
      lastError: snap.lastError ?? null,
    }
  }

  async credential() {
    const record = await this.credentials.readRecord(CREDENTIAL_KEY)
    return record?.kind === 'grant' && typeof record.payload?.apiKey === 'string' ? record.payload : null
  }

  async status() {
    const saved = await this.credential()
    return { configured: saved !== null, origin: saved?.origin ?? null, toolWrites: saved?.toolWrites === true }
  }

  async configure(args) {
    const origin = normalizeHubOrigin(args.origin)
    const previous = await this.credential()
    const apiKey = args.apiKey?.trim() || (previous?.origin === origin ? previous.apiKey : '')
    text(apiKey, 'API key', 8192)
    if (/\s/u.test(apiKey)) throw new Error('API key must not contain whitespace')
    await this.credentials.modifyRecord(CREDENTIAL_KEY, async () => ({
      kind: 'grant', payload: { origin, apiKey, toolWrites: args.toolWrites === true },
    }))
    if (previous?.origin !== origin) {
      await this.fsStore?.clearStatusSnapshot?.().catch(() => {})
    }
    this.journal.add({ kind: 'api.credential', message: `Organization API credential saved for ${origin}` })
    return this.status()
  }

  async forget() {
    await this.credentials.deleteRecord(CREDENTIAL_KEY)
    await this.fsStore?.clearStatusSnapshot?.().catch(() => {})
    this.journal.add({ kind: 'api.credential', message: 'Organization API credential removed locally (not revoked in Hub)' })
    return this.status()
  }

  async request(saved, action, body, signal, options = {}) {
    const [method, basePath, scope] = ENDPOINTS[action]
    const origin = options.origin ?? saved?.origin
    const apiKey = saved?.apiKey ?? ''
    const path = options.path ?? basePath
    const url = options.query ? `${origin}${path}?${options.query}` : `${origin}${path}`
    const timeoutSignal = AbortSignal.timeout(30_000)
    const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal
    let response
    let rawText = ''
    try {
      response = await fetch(url, {
        method,
        redirect: 'error',
        headers: {
          accept: 'application/json',
          ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: combinedSignal,
      })
      rawText = await response.text()
    } catch (error) {
      if (signal?.aborted) {
        throw new ApiError('Hub API request canceled; check Hub before retrying a write.', 499)
      }
      if (timeoutSignal.aborted || error?.name === 'TimeoutError') {
        throw new ApiError(`Hub API request timed out (${action}); check Hub before retrying a write.`, 504)
      }
      const cleanMessage = apiKey
        ? String(error?.message ?? error).replaceAll(apiKey, '[credential removed]')
        : String(error?.message ?? error)
      throw new ApiError(`Hub API request failed (${action}): ${cleanMessage}`, 502)
    }
    let payload = null
    let jsonError = null
    if (rawText.trim()) {
      try {
        payload = JSON.parse(rawText)
      } catch (error) {
        jsonError = error
      }
    }
    if (apiKey && payload !== null) payload = redact(payload, apiKey)
    if (!response.ok) {
      const snippet = apiKey
        ? rawText.trim().slice(0, 300).replaceAll(apiKey, '[credential removed]')
        : rawText.trim().slice(0, 300)
      const detail = payload?.detail ?? payload?.title ?? payload?.message ?? (snippet || `Hub HTTP ${response.status}`)
      throw new ApiError(detail, response.status, {
        ...(payload?.code !== undefined ? { code: payload.code } : {}),
        ...(payload?.requestId !== undefined ? { requestId: payload.requestId } : {}),
        ...(payload?.issues !== undefined ? { issues: payload.issues } : {}),
        ...(payload?.currentRevisionId !== undefined ? { currentRevisionId: payload.currentRevisionId } : {}),
        ...(payload?.currentVersion !== undefined ? { currentVersion: payload.currentVersion } : {}),
        ...(scope ? { requiredScope: scope } : {}),
      })
    }
    if (jsonError !== null || payload === null) {
      throw new ApiError(`Hub API did not return JSON (${action}, HTTP ${response.status}).`, 502)
    }
    return payload
  }

  async recordStatusSnapshot(patch) {
    if (!this.fsStore) return
    await this.fsStore.writeStatusSnapshot(patch, { merge: true }).catch(() => {})
  }

  async run(args, { source = 'page', signal, skipSnapshot = false } = {}) {
    if (!API_ACTIONS.includes(args?.action)) throw new Error('Unknown Hub API action')
    const { action } = args
    if (action === 'status') {
      const status = await this.status()
      if (!skipSnapshot) {
        const daemon = this.daemonSummary()
        await this.recordStatusSnapshot({ origin: status.origin, api: status, ...(daemon ? { daemon } : {}) })
      }
      return status
    }
    const saved = await this.credential()
    if (action === 'trigger-schema') {
      const origin = saved?.origin ?? this.daemonSummary()?.hubOrigin ?? null
      if (!origin) throw new Error('Configure an organization API key or connect a daemon in Paseo Hub first')
      const schema = await this.request(saved, 'trigger-schema', undefined, signal, { origin })
      return { origin, schema }
    }
    if (!saved) throw new Error('Configure an organization API key in Paseo Hub → Hub API first')
    if (source === 'agent' && WRITE_ACTIONS.has(action) && !saved.toolWrites) throw new ApiError('Agent writes are disabled; enable them in Paseo Hub → Hub API.', 403)
    if (action === 'check') {
      let credential = null
      try {
        credential = await this.request(saved, 'credential', undefined, signal)
      } catch (error) {
        if (error?.status !== 404 && error?.status !== 405) throw error
      }
      let out
      if (credential !== null) {
        out = { origin: saved.origin, credential, scopes: credential.scopes }
      } else {
        const results = await Promise.all(['projects', 'triggers', 'resources'].map(async op => {
          try {
            const result = await this.request(saved, op, undefined, signal)
            return { action: op, ok: true, counts: arrayCounts(result) }
          } catch (error) { return { action: op, ok: false, ...apiFailure(error) } }
        }))
        out = { origin: saved.origin, results, note: 'Read checks only; write scopes are verified by Hub on use.' }
      }
      if (!skipSnapshot) {
        const daemon = this.daemonSummary()
        await this.recordStatusSnapshot({
          origin: saved.origin,
          api: { configured: true, origin: saved.origin, toolWrites: saved.toolWrites === true },
          ...(daemon ? { daemon } : {}),
          check: stripOrigin(out),
        })
      }
      return out
    }
    let body
    if (action === 'validate-trigger') {
      text(args.yaml, 'yaml', MAX_PASEO_FILE_CHARS)
      body = { yaml: args.yaml }
    } else if (action === 'install-trigger') {
      text(args.yaml, 'yaml', MAX_PASEO_FILE_CHARS)
      body = {
        yaml: args.yaml,
        ...(args.expectedRevisionId ? { expectedRevisionId: text(args.expectedRevisionId, 'expectedRevisionId', 100) } : {}),
      }
    } else if (action === 'run-journal') {
      body = { triggerRunId: text(args.triggerRunId, 'triggerRunId', 100) }
    } else if (action.endsWith('-configuration')) {
      const projectSlug = typeof args.projectSlug === 'string' && args.projectSlug.trim()
        ? text(args.projectSlug, 'projectSlug', 100)
        : undefined
      if (!Array.isArray(args.files) || args.files.length < 1 || args.files.length > MAX_BUNDLE_FILES) {
        throw new Error(`files: expected 1–${MAX_BUNDLE_FILES} configuration files`)
      }
      let totalBytes = 0
      const files = args.files.map(file => {
        text(file.path, 'file.path', 512)
        if (typeof file.content !== 'string') throw new Error(`file.content: expected a string up to ${MAX_PASEO_FILE_CHARS} bytes`)
        const bytes = Buffer.byteLength(file.content, 'utf8')
        if (bytes > MAX_PASEO_FILE_CHARS) throw new Error(`file.content: exceeds ${MAX_PASEO_FILE_CHARS} bytes`)
        totalBytes += bytes
        if (totalBytes > MAX_BUNDLE_TOTAL_BYTES) {
          throw new Error(`files: combined configuration bundle exceeds the ${MAX_BUNDLE_TOTAL_BYTES}-byte limit`)
        }
        return { path: file.path, content: file.content }
      })
      body = {
        ...(projectSlug ? { projectSlug } : {}),
        files,
      }
    } else if (action === 'rotate-webhook-secret') {
      let triggerId = typeof args.triggerId === 'string' && args.triggerId.trim() ? text(args.triggerId, 'triggerId', 100) : ''
      if (!triggerId && typeof args.trigger === 'string' && args.trigger.trim()) {
        const fetched = await this.run({ action: 'get-trigger', name: args.trigger.trim() }, { source, signal, skipSnapshot: true })
        triggerId = typeof fetched?.trigger?.id === 'string' && fetched.trigger.id.trim()
          ? fetched.trigger.id.trim()
          : args.trigger.trim()
      }
      body = { triggerId: text(triggerId, 'triggerId', 100) }
    } else if (action === 'dispatch') {
      if (args.expectedOrigin != null && args.expectedOrigin !== saved.origin) {
        throw new ApiError('Hub changed. Select the trigger again before dispatching.', 409)
      }
      const projectSlug = typeof args.projectSlug === 'string' && args.projectSlug.trim()
        ? text(args.projectSlug, 'projectSlug', 100)
        : 'default'
      const actor = typeof args.actor === 'string' && args.actor.trim()
        ? text(args.actor, 'actor')
        : (this.daemonSummary()?.slug || resolveHostname() || process.env.USER || process.env.USERNAME || 'dsh')
      const deliveryKey = typeof args.deliveryKey === 'string' && args.deliveryKey.trim()
        ? text(args.deliveryKey, 'deliveryKey')
        : `dsh-${randomUUID()}`
      body = {
        projectSlug,
        trigger: text(args.trigger, 'trigger'),
        actor,
        deliveryKey,
        ...(args.expectedVersionId ? { expectedVersionId: text(args.expectedVersionId, 'expectedVersionId') } : {}),
        input: args.input ?? '',
      }
    }
    try {
      if (action === 'get-trigger') {
        const name = text(args.name, 'name')
        try {
          const trigger = await this.request(saved, 'triggers', undefined, signal, { path: `/api/v1/triggers/${encodeURIComponent(name)}` })
          return { origin: saved.origin, trigger }
        } catch (error) {
          if (error?.status !== 404 && error?.status !== 405) throw error
          const listed = await this.request(saved, 'triggers', undefined, signal)
          const trigger = listed.triggers?.find(item => item.name === name || item.id === name)
          if (!trigger) throw new ApiError(`Trigger not found: ${name}`, 404)
          return { origin: saved.origin, trigger }
        }
      }
      if (action === 'triggers') {
        const pageSize = Math.max(1, Math.min(100, Number.parseInt(args.pageSize, 10) || 20))
        const includeYaml = args.includeYaml === true
        const hasCursor = typeof args.cursor === 'string' && args.cursor.trim().length > 0
        const cursor = hasCursor ? args.cursor.trim() : null
        const page = Math.max(1, Number.parseInt(args.page, 10) || 1)
        const params = new URLSearchParams({ includeYaml: includeYaml ? 'true' : 'false', limit: String(pageSize) })
        const q = String(args.query ?? '').trim()
        if (q) params.set('query', q)
        if (cursor) params.set('cursor', cursor)
        else if (page > 1) params.set('cursor', Buffer.from(String((page - 1) * pageSize), 'utf8').toString('base64url'))
        const result = await this.request(saved, 'triggers', undefined, signal, { query: params.toString() })
        const list = result.triggers
        if (!Array.isArray(list)) throw new ApiError('Invalid Hub response: missing triggers', 502)
        const mapItem = item => ({
          ...summarizeTriggerMeta(item),
          ...(includeYaml && typeof item.yaml === 'string' ? { yaml: item.yaml } : {}),
        })
        let out
        if (typeof result.total === 'number') {
          const pages = Math.max(1, Math.ceil(result.total / pageSize))
          const items = list.map(mapItem)
          out = {
            origin: saved.origin,
            items,
            total: result.total,
            ...(hasCursor ? {} : { page: Math.min(page, pages) }),
            pageSize,
            pages,
            cursor,
            nextCursor: result.nextCursor ?? null,
          }
        } else {
          const lower = q.toLowerCase()
          const filtered = list
            .filter(item => !lower || [item.name, item.id].some(v => v?.toLowerCase().includes(lower)))
            .map(mapItem)
          out = hasCursor
            ? { origin: saved.origin, items: filtered, total: filtered.length, pageSize, cursor, nextCursor: result.nextCursor ?? null }
            : { origin: saved.origin, ...pageOf(filtered, args), cursor: null, nextCursor: result.nextCursor ?? null }
        }
        if (!skipSnapshot) {
          const snapItems = (out.items ?? []).map(summarizeTriggerMeta)
          await this.recordStatusSnapshot({ origin: saved.origin, triggers: { ok: true, ...stripOrigin(out), items: snapItems } })
        }
        return out
      }
      let priorTriggerYaml = null
      let priorTriggerName = ''
      if (source === 'agent' && action === 'install-trigger') {
        priorTriggerName = (typeof args.trigger === 'string' && args.trigger.trim()) || extractTriggerNameFromYaml(args.yaml)
        if (priorTriggerName) {
          try {
            const prev = await this.request(saved, 'triggers', undefined, signal, { path: `/api/v1/triggers/${encodeURIComponent(priorTriggerName)}` })
            if (typeof prev?.yaml === 'string') priorTriggerYaml = prev.yaml
          } catch {}
        }
      }
      const result = await this.request(saved, action, body, signal)
      let diffs = null
      if (source === 'agent' && action === 'install-trigger') {
        const diffPath = `triggers/${normalizeTriggerFilename(result.name || priorTriggerName || 'trigger')}`
        const entry = makeDiffEntry(diffPath, priorTriggerYaml, args.yaml)
        diffs = entry ? [entry] : []
      } else if (source === 'agent' && action === 'install-configuration') {
        diffs = computeFileListDiffs(null, body.files)
      }
      if (action === 'projects') {
        const q = String(args.query ?? '').toLowerCase()
        const list = result.projects
        if (!Array.isArray(list)) throw new ApiError('Invalid Hub response: missing projects', 502)
        const filtered = list.filter(item => !q || [item.name, item.slug, item.id].some(v => v?.toLowerCase().includes(q)))
        const out = { origin: saved.origin, ...pageOf(filtered, args) }
        if (!skipSnapshot) {
          await this.recordStatusSnapshot({ origin: saved.origin, projects: { ok: true, ...stripOrigin(out) } })
        }
        return out
      }
      if (action === 'resources' && !skipSnapshot) {
        await this.recordStatusSnapshot({ origin: saved.origin, resources: { ok: true, ...result } })
      } else if (action === 'setup-resources' && !skipSnapshot) {
        await this.recordStatusSnapshot({ origin: saved.origin, setupResources: { ok: true, ...result } })
      } else if (action === 'run-journal' && !skipSnapshot && this.fsStore) {
        await this.fsStore.writeRunJournal(body.triggerRunId, result).catch(() => {})
      }
      if (WRITE_ACTIONS.has(action) || action.startsWith('validate-')) {
        const label = result.name ?? result.configuredTriggerName ?? result.projectSlug ?? (action === 'rotate-webhook-secret' ? body.triggerId : '')
        this.journal.add({ kind: `api.${action}`, message: `${source}: ${action} ${label}`, detail: action === 'dispatch' ? { triggerRunId: result.triggerRunId, deliveryKey: body.deliveryKey } : null })
      }
      return { origin: saved.origin, ...result, ...(diffs !== null ? { diffs } : {}) }
    } catch (error) {
      this.journal.add({ kind: `api.${action}`, level: 'error', message: `${source}: ${action} failed (HTTP ${error.status ?? 'unknown'})` })
      throw error
    }
  }
}

function settledSection(settled) {
  if (settled.status === 'fulfilled') return { ok: true, ...stripOrigin(settled.value) }
  return { ok: false, ...apiFailure(settled.reason) }
}

async function fetchAllTriggersWithYaml(api, args, signal) {
  const allItems = []
  const seenCursors = new Set()
  let cursor = typeof args.cursor === 'string' && args.cursor.trim() ? args.cursor.trim() : null
  let origin = null
  let total = null
  let lastNextCursor = null

  for (let pageIndex = 0; pageIndex < MAX_PULL_PAGES; pageIndex++) {
    const listed = await api.run({
      action: 'triggers',
      includeYaml: true,
      pageSize: 100,
      ...(args.query ? { query: args.query } : {}),
      ...(cursor ? { cursor } : { page: 1 }),
    }, { source: 'agent', signal, skipSnapshot: true })
    origin = listed.origin
    if (typeof listed.total === 'number') total = listed.total
    const batch = Array.isArray(listed.items) ? listed.items : []
    allItems.push(...batch)
    const nextCursor = typeof listed.nextCursor === 'string' && listed.nextCursor.trim() ? listed.nextCursor.trim() : null
    lastNextCursor = nextCursor
    if (!nextCursor || seenCursors.has(nextCursor) || batch.length === 0) break
    seenCursors.add(nextCursor)
    cursor = nextCursor
  }

  return { origin, items: allItems, total: total ?? allItems.length, nextCursor: lastNextCursor }
}

export async function runPaseoSync(api, fsStore, args, { signal } = {}) {
  if (!SYNC_ACTIONS.includes(args?.action)) throw new Error('Unknown paseo_sync action')
  const { action } = args

  if (action === 'status' || action === 'check') {
    const apiStatus = await api.status()
    const daemon = api.daemonSummary()
    if (!apiStatus.configured) {
      if (action === 'check') throw new Error('Configure an organization API key in Paseo Hub → Hub API first')
      const path = await fsStore.writeStatusSnapshot({
        origin: null,
        api: apiStatus,
        ...(daemon ? { daemon } : {}),
        remote: null,
      })
      return {
        ok: true,
        action,
        configured: false,
        origin: null,
        toolWrites: false,
        ...(daemon ? { daemon } : {}),
        path,
      }
    }
    const checkResult = action === 'check'
      ? await api.run({ action: 'check' }, { source: 'agent', signal, skipSnapshot: true })
      : null
    const listArgs = {
      ...(args.query ? { query: args.query } : {}),
      ...(args.cursor ? { cursor: args.cursor } : {}),
      page: args.page ?? 1,
      pageSize: args.pageSize ?? 100,
    }
    const [projectsRes, triggersRes, resourcesRes, setupRes] = await Promise.allSettled([
      api.run({ action: 'projects', ...listArgs }, { source: 'agent', signal, skipSnapshot: true }),
      api.run({ action: 'triggers', ...listArgs }, { source: 'agent', signal, skipSnapshot: true }),
      api.run({ action: 'resources' }, { source: 'agent', signal, skipSnapshot: true }),
      api.run({ action: 'setup-resources' }, { source: 'agent', signal, skipSnapshot: true }),
    ])
    const projectsSnap = settledSection(projectsRes)
    const triggersSnap = settledSection(triggersRes)
    const resourcesSnap = settledSection(resourcesRes)
    const setupSnap = settledSection(setupRes)
    const path = await fsStore.writeStatusSnapshot({
      origin: apiStatus.origin,
      api: apiStatus,
      ...(daemon ? { daemon } : {}),
      ...(checkResult ? { check: stripOrigin(checkResult) } : {}),
      projects: projectsSnap,
      triggers: triggersSnap,
      resources: resourcesSnap,
      setupResources: setupSnap,
    }, { merge: true })
    return {
      ok: true,
      action,
      configured: apiStatus.configured,
      origin: apiStatus.origin,
      toolWrites: apiStatus.toolWrites,
      ...(daemon ? { daemon } : {}),
      ...(checkResult ? { check: stripOrigin(checkResult) } : {}),
      summary: {
        projects: projectsSnap.ok
          ? {
              ok: true,
              total: projectsSnap.total ?? projectsSnap.items?.length ?? 0,
              items: (projectsSnap.items ?? []).slice(0, 20).map(p => ({ id: p.id, slug: p.slug, name: p.name })),
            }
          : projectsSnap,
        triggers: triggersSnap.ok
          ? {
              ok: true,
              total: triggersSnap.total ?? triggersSnap.items?.length ?? 0,
              nextCursor: triggersSnap.nextCursor ?? null,
              items: (triggersSnap.items ?? []).slice(0, 20).map(summarizeTriggerMeta),
            }
          : triggersSnap,
        resources: resourcesSnap.ok ? { ok: true, counts: arrayCounts(resourcesSnap) } : resourcesSnap,
        setupResources: setupSnap.ok ? { ok: true, counts: arrayCounts(setupSnap) } : setupSnap,
      },
      path,
    }
  }

  if (action === 'pull') {
    const target = args.target
      || (args.runId ? 'journal'
        : args.trigger ? 'trigger'
          : args.projectSlug ? 'bundle' : 'triggers')

    if (target === 'schema') {
      const { origin, schema } = await api.run({ action: 'trigger-schema' }, { source: 'agent', signal, skipSnapshot: true })
      const path = await fsStore.writeTriggerSchema(schema)
      return {
        ok: true,
        action: 'pull',
        target: 'schema',
        origin,
        path,
      }
    }

    if (target === 'journal') {
      const runId = text(args.runId, 'runId', 100)
      const result = await api.run({ action: 'run-journal', triggerRunId: runId }, { source: 'agent', signal, skipSnapshot: true })
      const written = await fsStore.writeRunJournal(runId, result)
      return {
        ok: true,
        action: 'pull',
        target: 'journal',
        origin: result.origin,
        runId,
        path: written.path,
        metaPath: written.metaPath,
        entryCount: written.entryCount,
        summary: written.meta,
      }
    }

    if (target === 'trigger') {
      const triggerKey = text(args.trigger, 'trigger', 200)
      const { origin, trigger } = await api.run({ action: 'get-trigger', name: triggerKey }, { source: 'agent', signal })
      if (typeof trigger?.yaml === 'string' && trigger.yaml.trim()) {
        const triggerName = trigger.name || triggerKey
        const fileName = normalizeTriggerFilename(triggerName)
        const priorText = await readExistingText(join(fsStore.triggersDir, fileName))
        const nextText = formatTriggerYamlWithHeader(trigger.yaml, trigger.revisionId ?? null)
        const localPath = await fsStore.writeTriggerFile(triggerName, trigger.yaml, trigger.revisionId ?? null)
        const entry = makeDiffEntry(`triggers/${fileName}`, priorText, nextText)
        return {
          ok: true,
          action: 'pull',
          target: 'trigger',
          origin,
          path: localPath,
          diffs: entry ? [entry] : [],
          trigger: {
            id: trigger.id ?? null,
            name: trigger.name ?? triggerKey,
            enabled: trigger.enabled ?? null,
            format: trigger.format ?? null,
            revisionId: trigger.revisionId ?? null,
            version: trigger.version ?? null,
          },
        }
      }
      if (Array.isArray(trigger?.files) && trigger.files.length > 0) {
        const slug = args.projectSlug || trigger.projectSlug || trigger.name || triggerKey
        const priorBundle = await fsStore.readBundleDirectory(join(fsStore.projectsDir, safePathSegment(slug, 'project'), '.paseo')).catch(() => null)
        const written = await fsStore.writeBundleFiles(slug, trigger.files)
        return {
          ok: true,
          action: 'pull',
          target: 'bundle',
          origin,
          projectSlug: slug,
          root: written.root,
          paths: written.paths,
          fileCount: written.paths.length,
          diffs: computeFileListDiffs(priorBundle?.files ?? null, trigger.files),
        }
      }
      throw new ApiError(`Trigger "${triggerKey}" did not return YAML content from Hub.`, 502)
    }

    if (target === 'bundle') {
      const projectSlug = text(args.projectSlug, 'projectSlug', 100)
      const saved = await api.credential()
      if (!saved) throw new Error('Configure an organization API key in Paseo Hub → Hub API first')
      let files = null
      try {
        const listed = await api.run({ action: 'projects', query: projectSlug, pageSize: 100 }, { source: 'agent', signal, skipSnapshot: true })
        const project = listed.items?.find(item => item.slug === projectSlug || item.id === projectSlug)
        if (Array.isArray(project?.files) && project.files.length > 0) files = project.files
        else if (Array.isArray(project?.configuration?.files) && project.configuration.files.length > 0) files = project.configuration.files
      } catch (error) {
        if (error?.status !== 403 && error?.status !== 404) throw error
      }
      const expectedDir = join(fsStore.projectsDir, safePathSegment(projectSlug, 'project'), '.paseo')
      if (Array.isArray(files) && files.length > 0) {
        const priorBundle = await fsStore.readBundleDirectory(expectedDir).catch(() => null)
        const written = await fsStore.writeBundleFiles(projectSlug, files)
        return {
          ok: true,
          action: 'pull',
          target: 'bundle',
          origin: saved.origin,
          projectSlug,
          root: written.root,
          paths: written.paths,
          fileCount: written.paths.length,
          diffs: computeFileListDiffs(priorBundle?.files ?? null, files),
        }
      }
      return {
        ok: false,
        action: 'pull',
        target: 'bundle',
        code: 'unsupported_remote_bundle_pull',
        origin: saved.origin,
        projectSlug,
        path: expectedDir,
        message: 'This Paseo Hub server does not expose a remote legacy configuration download endpoint. Author or edit files under the returned .paseo/ directory, then run paseo_sync validate and apply.',
      }
    }

    const listed = await fetchAllTriggersWithYaml(api, args, signal)
    const items = listed.items
    const pulled = []
    const skipped = []
    const pullDiffs = []
    const usedFileNames = new Set()

    for (const item of items) {
      let yaml = typeof item.yaml === 'string' && item.yaml.trim() ? item.yaml : null
      let revisionId = item.revisionId ?? null
      let triggerName = item.name || item.id || 'trigger'
      if (yaml === null && item.format !== 'legacy_multistep') {
        try {
          const fetched = await api.run({ action: 'get-trigger', name: item.id || item.name }, { source: 'agent', signal, skipSnapshot: true })
          const trig = fetched.trigger
          if (typeof trig?.yaml === 'string' && trig.yaml.trim()) {
            yaml = trig.yaml
            revisionId = trig.revisionId ?? revisionId
            triggerName = trig.name || triggerName
          }
        } catch (error) {
          skipped.push({ id: item.id ?? null, name: item.name ?? null, reason: error?.message ?? String(error) })
          continue
        }
      }
      if (yaml === null) {
        skipped.push({ id: item.id ?? null, name: item.name ?? null, reason: 'no_yaml' })
        continue
      }
      let forceHash = false
      let fileName = normalizeTriggerFilename(triggerName)
      if (usedFileNames.has(fileName.toLowerCase())) {
        forceHash = true
        fileName = normalizeTriggerFilename(triggerName, { forceHash: true })
      }
      usedFileNames.add(fileName.toLowerCase())
      try {
        const priorText = await readExistingText(join(fsStore.triggersDir, fileName))
        const nextText = formatTriggerYamlWithHeader(yaml, revisionId)
        const localPath = await fsStore.writeTriggerFile(triggerName, yaml, revisionId, { forceHash })
        const diff = makeDiffEntry(`triggers/${fileName}`, priorText, nextText)
        pulled.push({ id: item.id ?? null, name: triggerName, revisionId, path: localPath })
        if (diff && pullDiffs.length < MAX_DIFF_FILES) pullDiffs.push(diff)
      } catch (error) {
        skipped.push({ id: item.id ?? null, name: item.name ?? null, reason: error?.message ?? String(error) })
      }
    }

    let statusPath = null
    let schemaPath = null
    if (target === 'all') {
      const apiStatus = await api.status()
      const daemon = api.daemonSummary()
      const listArgs = {
        ...(args.query ? { query: args.query } : {}),
        page: 1,
        pageSize: 100,
      }
      const [projectsRes, resourcesRes, setupRes, schemaRes] = await Promise.allSettled([
        api.run({ action: 'projects', ...listArgs }, { source: 'agent', signal, skipSnapshot: true }),
        api.run({ action: 'resources' }, { source: 'agent', signal, skipSnapshot: true }),
        api.run({ action: 'setup-resources' }, { source: 'agent', signal, skipSnapshot: true }),
        api.run({ action: 'trigger-schema' }, { source: 'agent', signal, skipSnapshot: true }),
      ])
      if (schemaRes.status === 'fulfilled' && schemaRes.value?.schema) {
        schemaPath = await fsStore.writeTriggerSchema(schemaRes.value.schema).catch(() => null)
      }
      const triggersSnap = {
        ok: true,
        items: items.map(summarizeTriggerMeta),
        total: listed.total,
        page: 1,
        pageSize: Math.max(1, items.length),
        pages: 1,
        cursor: null,
        nextCursor: listed.nextCursor,
      }
      statusPath = await fsStore.writeStatusSnapshot({
        origin: listed.origin ?? apiStatus.origin,
        api: apiStatus,
        ...(daemon ? { daemon } : {}),
        projects: settledSection(projectsRes),
        triggers: triggersSnap,
        resources: settledSection(resourcesRes),
        setupResources: settledSection(setupRes),
      }, { merge: true }).catch(() => null)
    }

    return {
      ok: true,
      action: 'pull',
      target,
      origin: listed.origin,
      paths: pulled.map(item => item.path),
      pulled,
      diffs: pullDiffs,
      ...(skipped.length > 0 ? { skipped } : {}),
      total: listed.total,
      nextCursor: listed.nextCursor,
      ...(statusPath ? { statusPath } : {}),
      ...(schemaPath ? { schemaPath } : {}),
    }
  }

  if (action === 'validate') {
    const target = await fsStore.resolveLocalTarget({ path: args.path, trigger: args.trigger, projectSlug: args.projectSlug })
    if (target.kind === 'trigger') {
      const local = await fsStore.readTriggerFile(target.path)
      const result = await api.run({ action: 'validate-trigger', yaml: local.yaml }, { source: 'agent', signal })
      return {
        ok: true,
        action: 'validate',
        kind: 'trigger',
        path: local.path,
        ...(local.revisionId ? { localRevisionId: local.revisionId } : {}),
        ...result,
      }
    }
    const rawSlug = args.projectSlug || target.inferredSlug
    const projectSlug = typeof rawSlug === 'string' && rawSlug.trim() ? text(rawSlug, 'projectSlug', 100) : undefined
    const bundle = await fsStore.readBundleDirectory(target.path)
    const result = await api.run({
      action: 'validate-configuration',
      ...(projectSlug ? { projectSlug } : {}),
      files: bundle.files,
    }, { source: 'agent', signal })
    return {
      ok: true,
      action: 'validate',
      kind: 'configuration',
      ...(projectSlug ? { projectSlug } : {}),
      path: bundle.path,
      fileCount: bundle.files.length,
      ...result,
    }
  }

  if (action === 'apply') {
    const saved = await api.credential()
    if (!saved) throw new Error('Configure an organization API key in Paseo Hub → Hub API first')
    if (!saved.toolWrites) throw new ApiError('Agent writes are disabled; enable them in Paseo Hub → Hub API.', 403)
    const target = await fsStore.resolveLocalTarget({ path: args.path, trigger: args.trigger, projectSlug: args.projectSlug })
    if (target.kind === 'trigger') {
      const local = await fsStore.readTriggerFile(target.path)
      const expectedRevisionId = (typeof args.expectedRevisionId === 'string' && args.expectedRevisionId.trim())
        ? args.expectedRevisionId.trim()
        : local.revisionId
      const result = await api.run({
        action: 'install-trigger',
        yaml: local.yaml,
        ...(args.trigger ? { trigger: args.trigger } : {}),
        ...(expectedRevisionId ? { expectedRevisionId } : {}),
      }, { source: 'agent', signal })
      let warning = null
      if (typeof result?.revisionId === 'string' && result.revisionId.trim()) {
        try {
          const headerRes = await fsStore.updateTriggerRevisionHeader(local.path, local.yaml, result.revisionId)
          if (headerRes?.warning) warning = headerRes.warning
        } catch (error) {
          warning = `Applied remotely, but failed to update local # revisionId header: ${error?.message ?? error}`
        }
      }
      return {
        ok: true,
        action: 'apply',
        kind: 'trigger',
        path: local.path,
        ...(expectedRevisionId ? { expectedRevisionId } : {}),
        ...(warning ? { warning } : {}),
        ...result,
      }
    }
    const rawSlug = args.projectSlug || target.inferredSlug
    const projectSlug = typeof rawSlug === 'string' && rawSlug.trim() ? text(rawSlug, 'projectSlug', 100) : undefined
    const bundle = await fsStore.readBundleDirectory(target.path)
    const result = await api.run({
      action: 'install-configuration',
      ...(projectSlug ? { projectSlug } : {}),
      files: bundle.files,
    }, { source: 'agent', signal })
    return {
      ok: true,
      action: 'apply',
      kind: 'configuration',
      ...(projectSlug ? { projectSlug } : {}),
      path: bundle.path,
      fileCount: bundle.files.length,
      ...result,
    }
  }

  if (action === 'dispatch') {
    const actor = (typeof args.actor === 'string' && args.actor.trim())
      ? args.actor.trim()
      : (api.daemonSummary()?.slug || resolveHostname() || process.env.USER || process.env.USERNAME || 'dsh')
    const projectSlug = typeof args.projectSlug === 'string' && args.projectSlug.trim()
      ? args.projectSlug.trim()
      : 'default'
    const deliveryKey = typeof args.deliveryKey === 'string' && args.deliveryKey.trim()
      ? args.deliveryKey.trim()
      : `dsh-${randomUUID()}`
    const result = await api.run({
      action: 'dispatch',
      projectSlug,
      trigger: args.trigger,
      actor,
      deliveryKey,
      ...(args.expectedVersionId ? { expectedVersionId: args.expectedVersionId } : {}),
      input: args.input ?? '',
    }, { source: 'agent', signal })
    return { ok: true, action: 'dispatch', ...result }
  }

  if (action === 'rotate-webhook-secret') {
    const saved = await api.credential()
    if (!saved) throw new Error('Configure an organization API key in Paseo Hub → Hub API first')
    if (!saved.toolWrites) throw new ApiError('Agent writes are disabled; enable them in Paseo Hub → Hub API.', 403)
    let triggerId = typeof args.triggerId === 'string' && args.triggerId.trim() ? args.triggerId.trim() : ''
    if (!triggerId) {
      const triggerName = text(args.trigger, 'trigger', 200)
      const fetched = await api.run({ action: 'get-trigger', name: triggerName }, { source: 'agent', signal })
      triggerId = typeof fetched?.trigger?.id === 'string' && fetched.trigger.id.trim()
        ? fetched.trigger.id.trim()
        : triggerName
    }
    const result = await api.run({ action: 'rotate-webhook-secret', triggerId }, { source: 'agent', signal })
    return {
      ok: true,
      action: 'rotate-webhook-secret',
      ...(args.trigger ? { trigger: args.trigger } : {}),
      triggerId,
      ...result,
    }
  }

  throw new Error('Unknown paseo_sync action')
}

export function registerPaseoSyncTool(ctx, api, ready, fsStore = null) {
  const store = fsStore ?? api.fsStore ?? createPaseoFsStore({ logger: ctx.logger })
  ctx.effect(() => ctx.tools.register({
    name: 'paseo_sync',
    host: 'independent',
    description: 'Manage remote Paseo Hub via GitOps files in ~/.dsh/fs/paseo/ (status, check, pull, validate, apply, dispatch, rotate-webhook-secret). Edit triggers/<name>.yaml or projects/<slug>/.paseo/ locally, then validate and apply by path; apply and rotate-webhook-secret require toolWrites and approval.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: SYNC_ACTIONS, description: 'Sync operation to perform against Paseo Hub.' },
        target: { type: 'string', enum: ['trigger', 'triggers', 'bundle', 'journal', 'schema', 'all'], description: 'pull: target type (inferred from trigger, projectSlug, or runId when omitted).' },
        path: { type: 'string', description: 'validate/apply: local path inside ~/.dsh/fs/paseo/ (trigger YAML file or .paseo/ directory).' },
        projectSlug: { type: 'string', description: 'Optional project slug for legacy .paseo/ bundle or dispatch (defaults to "default" on dispatch).' },
        trigger: { type: 'string', description: 'Trigger name or ID for pull, validate, apply, dispatch, or rotate-webhook-secret.' },
        triggerId: { type: 'string', description: 'Optional trigger UUID for rotate-webhook-secret.' },
        runId: { type: 'string', description: 'pull: remote trigger run UUID to save to ~/.dsh/ro/paseo/runs/<runId>/journal.jsonl and meta.json.' },
        expectedRevisionId: { type: 'string', description: 'apply: optional active trigger revision UUID (defaults to # revisionId header in YAML).' },
        actor: { type: 'string', description: 'dispatch: actor matching the trigger from_users filter (defaults to local daemon/host).' },
        deliveryKey: { type: 'string', description: 'dispatch: optional idempotency key per intended run (auto-generated when omitted; reuse on retry).' },
        expectedVersionId: { type: 'string', description: 'dispatch: optional active configuration revision guard.' },
        input: { description: 'dispatch: prompt text or structured JSON inputs object (matching trigger inputs and optional run.targets selection).' },
        query: { type: 'string', description: 'status/pull: case-insensitive filter for projects or triggers.' },
        cursor: { type: 'string', description: 'status/pull: optional server-side pagination cursor for triggers.' },
        page: { type: 'integer', minimum: 1 },
        pageSize: { type: 'integer', minimum: 1, maximum: 100 },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: { schema: { type: 'object' }, render: (_args, value) => renderBoundedJson(value) },
    timeoutMs: 60_000,
    async execute(args, exec) {
      await ready
      if (!SYNC_ACTIONS.includes(args?.action)) throw new Error('This action is not available through paseo_sync')
      try {
        return await runPaseoSync(api, store, args, { signal: exec?.signal })
      } catch (error) {
        return { ok: false, ...apiFailure(error) }
      }
    },
  }), 'paseo-hub: paseo_sync tool')
}

export function registerApiTools(ctx, api, ready, fsStore = null) {
  const properties = {
    action: { type: 'string' },
    query: { type: 'string', description: 'Case-insensitive list filter.' },
    cursor: { type: 'string', description: 'Optional server-side pagination cursor for triggers.' },
    page: { type: 'integer', minimum: 1 }, pageSize: { type: 'integer', minimum: 1, maximum: 100 },
    name: { type: 'string', description: 'get-trigger: trigger name or ID.' },
    triggerId: { type: 'string', description: 'rotate-webhook-secret: webhook trigger UUID.' },
    triggerRunId: { type: 'string', description: 'run-journal: trigger run UUID to inspect.' },
    yaml: { type: 'string', description: 'Complete trigger YAML to validate or install.' },
    expectedRevisionId: { type: 'string', description: 'Optional active trigger revision UUID for optimistic concurrency on install-trigger.' },
    projectSlug: { type: 'string', description: 'Optional project slug for legacy configurations or manual dispatch (defaults to "default" on dispatch).' },
    files: { type: 'array', description: 'Legacy configuration bundle (.paseo/hub.yml, workflows, partials).', items: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'], additionalProperties: false } },
    trigger: { type: 'string', description: 'Configured manual.run trigger name (or trigger name for rotate-webhook-secret).' },
    actor: { type: 'string', description: 'Actor matching the trigger from_users filter.' },
    deliveryKey: { type: 'string', description: 'Optional idempotency key per intended dispatch (auto-generated when omitted; reuse on retry).' },
    expectedVersionId: { type: 'string', description: 'Optional active configuration revision guard.' },
    input: { description: 'Dispatch input: prompt text or structured JSON inputs object (matching trigger inputs and optional run.targets selection).' },
  }
  for (const write of [false, true]) {
    const actions = API_ACTIONS.filter(a => WRITE_ACTIONS.has(a) === write)
    const keys = write ? ['action', 'triggerId', 'yaml', 'expectedRevisionId', 'projectSlug', 'files', 'trigger', 'actor', 'deliveryKey', 'expectedVersionId', 'input'] : ['action', 'query', 'cursor', 'page', 'pageSize', 'name', 'triggerRunId', 'yaml', 'projectSlug', 'files']
    ctx.effect(() => ctx.tools.register({
      name: write ? 'paseo_hub_write' : 'paseo_hub',
      host: 'independent',
      description: write
        ? 'Install a Paseo Hub trigger (supports expectedRevisionId) or legacy configuration, rotate a webhook secret, or dispatch a manual run. Requires agent writes enabled in Paseo Hub → Hub API. Validate before installing; check Hub before retrying ambiguous writes.'
        : 'Read-only Paseo Hub organization API queries and validation (status, check, projects, triggers, get-trigger, trigger-schema, run-journal, resources, setup-resources, validate-trigger, validate-configuration).',
      parameters: { type: 'object', properties: { ...Object.fromEntries(keys.map(k => [k, properties[k]])), action: { type: 'string', enum: actions } }, required: ['action'], additionalProperties: false },
      output: { schema: { type: 'object' }, render: (_args, value) => renderBoundedJson(value) },
      timeoutMs: 45_000,
      async execute(args, exec) {
        await ready
        if (!actions.includes(args?.action)) throw new Error('This action is not available through this tool')
        try { return await api.run(args, { source: 'agent', signal: exec?.signal }) } catch (error) { return { ok: false, ...apiFailure(error) } }
      },
    }), `paseo-hub: ${write ? 'write' : 'read'} API tool`)
  }
  registerPaseoSyncTool(ctx, api, ready, fsStore)
}
