import { normalizeHubOrigin } from './hub.js'

const CREDENTIAL_KEY = 'paseo-hub/api'
const WRITE_ACTIONS = new Set(['install-trigger', 'install-configuration', 'dispatch', 'rotate-webhook-secret'])
export const API_ACTIONS = ['status', 'check', 'projects', 'triggers', 'get-trigger', 'resources', 'setup-resources', 'validate-trigger', 'install-trigger', 'rotate-webhook-secret', 'validate-configuration', 'install-configuration', 'dispatch', 'run-journal']
const ENDPOINTS = {
  credential: ['GET', '/api/v1/credential', null],
  projects: ['GET', '/api/v1/projects', 'projects:read'],
  triggers: ['GET', '/api/v1/triggers', 'configuration:validate'],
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

export class ApiError extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}
export const apiFailure = error => ({ message: error?.message ?? String(error), ...(error instanceof ApiError ? error.extra : {}) })

export class HubApi {
  constructor(credentials, journal) {
    this.credentials = credentials
    this.journal = journal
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
    this.journal.add({ kind: 'api.credential', message: `Organization API credential saved for ${origin}` })
    return this.status()
  }

  async forget() {
    await this.credentials.deleteRecord(CREDENTIAL_KEY)
    this.journal.add({ kind: 'api.credential', message: 'Organization API credential removed locally (not revoked in Hub)' })
    return this.status()
  }

  async request(saved, action, body, signal, options = {}) {
    const [method, basePath, scope] = ENDPOINTS[action]
    const path = options.path ?? basePath
    const url = options.query ? `${saved.origin}${path}?${options.query}` : `${saved.origin}${path}`
    let response
    let payload
    try {
      response = await fetch(url, {
        method, redirect: 'error',
        headers: { accept: 'application/json', authorization: `Bearer ${saved.apiKey}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000),
      })
      payload = await response.json()
    } catch (error) {
      if (signal?.aborted) throw new Error('Hub API request canceled; check Hub before retrying a write.', { cause: error })
      throw new ApiError(`Hub API did not return JSON (${action}). ${String(error?.message ?? error).replaceAll(saved.apiKey, '[credential removed]')}`, 502)
    }
    payload = redact(payload, saved.apiKey)
    if (!response.ok) throw new ApiError(payload?.detail ?? payload?.title ?? `Hub HTTP ${response.status}`, response.status, {
      code: payload?.code,
      requestId: payload?.requestId,
      issues: payload?.issues,
      ...payload?.currentRevisionId !== undefined ? { currentRevisionId: payload.currentRevisionId } : {},
      ...payload?.currentVersion !== undefined ? { currentVersion: payload.currentVersion } : {},
      ...scope ? { requiredScope: scope } : {},
    })
    return payload
  }

  async run(args, { source = 'page', signal } = {}) {
    if (!API_ACTIONS.includes(args?.action)) throw new Error('Unknown Hub API action')
    const { action } = args
    if (action === 'status') return this.status()
    const saved = await this.credential()
    if (!saved) throw new Error('Configure an organization API key in Paseo Hub → Hub API first')
    if (source === 'agent' && WRITE_ACTIONS.has(action) && !saved.toolWrites) throw new ApiError('Agent writes are disabled; enable them in Paseo Hub → Hub API.', 403)
    if (action === 'check') {
      let credential = null
      try {
        credential = await this.request(saved, 'credential', undefined, signal)
      } catch (error) {
        if (error?.status !== 404 && error?.status !== 405) throw error
      }
      if (credential !== null) {
        return { origin: saved.origin, credential, scopes: credential.scopes }
      }
      const results = await Promise.all(['projects', 'triggers', 'resources'].map(async op => {
        try {
          const result = await this.request(saved, op, undefined, signal)
          return { action: op, ok: true, counts: Object.fromEntries(Object.entries(result).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])) }
        } catch (error) { return { action: op, ok: false, ...apiFailure(error) } }
      }))
      return { origin: saved.origin, results, note: 'Read checks only; write scopes are verified by Hub on use.' }
    }
    let body
    if (action === 'validate-trigger') {
      text(args.yaml, 'yaml', 1_000_000)
      body = { yaml: args.yaml }
    } else if (action === 'install-trigger') {
      text(args.yaml, 'yaml', 1_000_000)
      body = {
        yaml: args.yaml,
        ...(args.expectedRevisionId ? { expectedRevisionId: text(args.expectedRevisionId, 'expectedRevisionId', 100) } : {}),
      }
    } else if (action === 'run-journal') {
      body = { triggerRunId: text(args.triggerRunId, 'triggerRunId', 100) }
    } else if (action.endsWith('-configuration')) {
      const projectSlug = text(args.projectSlug, 'projectSlug', 100)
      if (!Array.isArray(args.files) || args.files.length < 1 || args.files.length > 100) throw new Error('files: expected 1–100 configuration files')
      body = { projectSlug, files: args.files.map(file => {
        text(file.path, 'file.path', 512)
        if (typeof file.content !== 'string' || file.content.length > 1_000_000) throw new Error('file.content: expected a string up to 1,000,000 characters')
        return { path: file.path, content: file.content }
      }) }
    } else if (action === 'rotate-webhook-secret') {
      body = { triggerId: text(args.triggerId, 'triggerId', 100) }
    } else if (action === 'dispatch') {
      body = {
        projectSlug: text(args.projectSlug, 'projectSlug', 100), trigger: text(args.trigger, 'trigger'),
        actor: text(args.actor, 'actor'), deliveryKey: text(args.deliveryKey, 'deliveryKey'),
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
        const page = Math.max(1, Number.parseInt(args.page, 10) || 1)
        const params = new URLSearchParams({ includeYaml: 'false', limit: String(pageSize) })
        const q = String(args.query ?? '').trim()
        if (q) params.set('query', q)
        if (args.cursor) params.set('cursor', String(args.cursor))
        else if (page > 1) params.set('cursor', Buffer.from(String((page - 1) * pageSize), 'utf8').toString('base64url'))
        const result = await this.request(saved, 'triggers', undefined, signal, { query: params.toString() })
        const list = result.triggers
        if (!Array.isArray(list)) throw new ApiError('Invalid Hub response: missing triggers', 502)
        if (typeof result.total === 'number') {
          const pages = Math.max(1, Math.ceil(result.total / pageSize))
          const items = list.map(item => ({
            id: item.id,
            name: item.name,
            enabled: item.enabled,
            format: item.format,
            ...item.revisionId ? { revisionId: item.revisionId } : {},
            ...item.version ? { version: item.version } : {},
          }))
          return { origin: saved.origin, items, total: result.total, page: Math.min(page, pages), pageSize, pages, nextCursor: result.nextCursor ?? null }
        }
        const lower = q.toLowerCase()
        const filtered = list.filter(item => !lower || [item.name, item.id].some(v => v?.toLowerCase().includes(lower)))
          .map(item => ({ id: item.id, name: item.name, enabled: item.enabled, format: item.format }))
        return { origin: saved.origin, ...pageOf(filtered, args) }
      }
      const result = await this.request(saved, action, body, signal)
      if (action === 'projects') {
        const q = String(args.query ?? '').toLowerCase()
        const list = result.projects
        if (!Array.isArray(list)) throw new ApiError('Invalid Hub response: missing projects', 502)
        const filtered = list.filter(item => !q || [item.name, item.slug, item.id].some(v => v?.toLowerCase().includes(q)))
        return { origin: saved.origin, ...pageOf(filtered, args) }
      }
      if (WRITE_ACTIONS.has(action) || action.startsWith('validate-')) {
        const label = result.name ?? result.configuredTriggerName ?? result.projectSlug ?? (action === 'rotate-webhook-secret' ? body.triggerId : '')
        this.journal.add({ kind: `api.${action}`, message: `${source}: ${action} ${label}`, detail: action === 'dispatch' ? { triggerRunId: result.triggerRunId, deliveryKey: body.deliveryKey } : null })
      }
      return { origin: saved.origin, ...result }
    } catch (error) {
      this.journal.add({ kind: `api.${action}`, level: 'error', message: `${source}: ${action} failed (HTTP ${error.status ?? 'unknown'})` })
      throw error
    }
  }
}

export function registerApiTools(ctx, api, ready) {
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
    projectSlug: { type: 'string', description: 'Project slug for legacy configurations or manual dispatch.' },
    files: { type: 'array', description: 'Legacy configuration bundle (.paseo/hub.yml, workflows, partials).', items: { type: 'object', properties: { path: { type: 'string' }, content: { type: 'string' } }, required: ['path', 'content'], additionalProperties: false } },
    trigger: { type: 'string', description: 'Configured manual.run trigger name.' },
    actor: { type: 'string', description: 'Actor matching the trigger from_users filter.' },
    deliveryKey: { type: 'string', description: 'Unique stable key per intended dispatch; reuse on retry.' },
    expectedVersionId: { type: 'string', description: 'Optional active configuration revision guard.' },
    input: { description: 'Dispatch input (prompt text, or JSON for legacy triggers).' },
  }
  for (const write of [false, true]) {
    const actions = API_ACTIONS.filter(a => WRITE_ACTIONS.has(a) === write)
    const keys = write ? ['action', 'triggerId', 'yaml', 'expectedRevisionId', 'projectSlug', 'files', 'trigger', 'actor', 'deliveryKey', 'expectedVersionId', 'input'] : ['action', 'query', 'cursor', 'page', 'pageSize', 'name', 'triggerRunId', 'yaml', 'projectSlug', 'files']
    ctx.effect(() => ctx.tools.register({
      name: write ? 'paseo_hub_write' : 'paseo_hub',
      description: write
        ? 'Install a Paseo Hub trigger (supports expectedRevisionId) or legacy configuration, rotate a webhook secret, or dispatch a manual run. Requires agent writes enabled in Paseo Hub → Hub API. Validate before installing; check Hub before retrying ambiguous writes.'
        : 'Read-only Paseo Hub organization API queries and validation (status, check, projects, triggers, get-trigger, run-journal, resources, setup-resources, validate-trigger, validate-configuration).',
      parameters: { type: 'object', properties: { ...Object.fromEntries(keys.map(k => [k, properties[k]])), action: { type: 'string', enum: actions } }, required: ['action'], additionalProperties: false },
      output: { schema: { type: 'object' }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
      timeoutMs: 45_000,
      async execute(args, exec) {
        await ready
        if (!actions.includes(args?.action)) throw new Error('This action is not available through this tool')
        try { return await api.run(args, { source: 'agent', signal: exec?.signal }) } catch (error) { return { ok: false, ...apiFailure(error) } }
      },
    }), `paseo-hub: ${write ? 'write' : 'read'} API tool`)
  }
}
