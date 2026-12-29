import { createHmac } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getDshHomeDir, writeFileAtomic } from './dsh-fs.js'
import { cleanStr, clipText, isRecord, redactString, singleLine } from './envelope.js'
import { normalizeWebhookAuthMode } from './rules.js'

export const WEBHOOK_CREDENTIAL_KEY = 'event-router/webhook'
export const ENV_SIGNING_SECRET = 'DSH_EVENT_ROUTER_WEBHOOK_SECRET'
export const ENV_BEARER_TOKEN = 'DSH_EVENT_ROUTER_WEBHOOK_TOKEN'

export const WEBHOOK_TIMEOUT_MS = 8_000
export const WEBHOOK_MAX_BODY_BYTES = 16 * 1024
export const WEBHOOK_QUEUE_MAX = 200
export const WEBHOOK_RETRY_DELAYS_MS = Object.freeze([2_000, 8_000, 30_000])
export const WEBHOOK_CONSECUTIVE_FAILURE_LIMIT = 5
export const AUDIT_LOG_MAX_LINES = 500
export const AUDIT_LOG_MAX_BYTES = 256 * 1024

const HEADER_NAME_RE = /^[A-Za-z][A-Za-z0-9-]{0,63}$/u

export function maskSecret(secret) {
  if (typeof secret !== 'string' || secret === '') return ''
  if (secret.length <= 6) return '••••'
  return `${secret.slice(0, 3)}••••${secret.slice(-3)}`
}

export function normalizeWebhookUrl(raw) {
  const input = cleanStr(raw)
  if (!input) return ''
  let parsed
  try { parsed = new URL(input) } catch { throw new Error('webhookUrl must be a valid URL') }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('webhookUrl must use http or https')
  }
  if (parsed.username !== '' || parsed.password !== '') {
    throw new Error('webhookUrl must not contain embedded credentials')
  }
  return parsed.toString()
}

export function sanitizeHeaderName(raw, fallback = 'Authorization') {
  const s = singleLine(raw || fallback)
  return HEADER_NAME_RE.test(s) ? s : fallback
}

export function signWebhookPayload(tsSeconds, rawBody, signingSecret) {
  const digest = createHmac('sha256', signingSecret)
    .update(`${tsSeconds}.${rawBody}`)
    .digest('hex')
  return `v1=${digest}`
}

export function capAuditLines(lines, maxLines = AUDIT_LOG_MAX_LINES, maxBytes = AUDIT_LOG_MAX_BYTES) {
  const kept = []
  let totalBytes = 0
  for (let i = lines.length - 1; i >= 0 && kept.length < maxLines; i -= 1) {
    const line = lines[i]
    if (!line) continue
    const lineBytes = Buffer.byteLength(line, 'utf8') + 1
    if (kept.length > 0 && totalBytes + lineBytes > maxBytes) break
    if (kept.length === 0 && lineBytes > maxBytes) {
      kept.push(line)
      totalBytes += lineBytes
      break
    }
    kept.push(line)
    totalBytes += lineBytes
  }
  kept.reverse()
  return kept.length > 0 ? `${kept.join('\n')}\n` : ''
}

function webhookOrigin(url) {
  try { return new URL(url).origin } catch { return '' }
}

export async function resolveWebhookCredentials(ctx, initialOrigin = '') {
  const creds = ctx?.get?.('credentials') ?? null
  let signingSecret = ''
  let bearerToken = ''
  let headerName = ''
  let headerValue = ''
  let origin = initialOrigin
  let useEnvironment = true
  const sources = {}

  if (typeof creds?.readRecord === 'function') {
    try {
      const record = await creds.readRecord(WEBHOOK_CREDENTIAL_KEY)
      if (record?.kind === 'grant' && isRecord(record.payload)) {
        if (typeof record.payload.origin === 'string') origin = record.payload.origin
        useEnvironment = record.payload.useEnvironment !== false
        signingSecret = cleanStr(record.payload.signingSecret)
        bearerToken = cleanStr(record.payload.bearerToken || record.payload.token)
        headerName = cleanStr(record.payload.headerName)
        headerValue = cleanStr(record.payload.headerValue)
        if (signingSecret) sources.signingSecret = 'credentials'
        if (bearerToken) sources.bearerToken = 'credentials'
        if (headerValue) sources.headerValue = 'credentials'
      }
    } catch {
      return { unavailable: true, sources, source: 'none' }
    }
  }

  if (useEnvironment && !signingSecret) {
    let envVal = ''
    if (typeof creds?.resolve === 'function') {
      try {
        const hit = await creds.resolve(ENV_SIGNING_SECRET)
        if (typeof hit?.value === 'string') envVal = hit.value.trim()
      } catch {}
    }
    if (!envVal) envVal = cleanStr(process.env[ENV_SIGNING_SECRET])
    if (envVal) {
      signingSecret = envVal
      sources.signingSecret = 'env'
    }
  }

  if (useEnvironment && !bearerToken) {
    let envVal = ''
    if (typeof creds?.resolve === 'function') {
      try {
        const hit = await creds.resolve(ENV_BEARER_TOKEN)
        if (typeof hit?.value === 'string') envVal = hit.value.trim()
      } catch {}
    }
    if (!envVal) envVal = cleanStr(process.env[ENV_BEARER_TOKEN])
    if (envVal) {
      bearerToken = envVal
      sources.bearerToken = 'env'
    }
  }

  const source = Object.values(sources).includes('credentials') ? 'credentials' : (sources.bearerToken || sources.signingSecret || 'none')
  return { signingSecret, bearerToken, headerName, headerValue, source, sources, origin, useEnvironment }
}

export async function saveWebhookCredentials(ctx, patch = {}, binding) {
  const creds = ctx?.get?.('credentials') ?? null
  if (typeof creds?.modifyRecord !== 'function' || typeof creds?.readRecord !== 'function') {
    throw new Error('DSH credentials service is unavailable')
  }
  await creds.modifyRecord(WEBHOOK_CREDENTIAL_KEY, async current => {
    const prev = current?.kind === 'grant' && isRecord(current.payload) ? current.payload : {}
    if (binding && !binding.replace && typeof prev.origin === 'string' && prev.origin !== binding.origin) {
      throw new Error('Webhook recipient changed. Refresh and try again.')
    }
    const next = binding?.replace ? {} : { ...prev }
    if (binding) {
      next.origin = binding.origin
      next.useEnvironment = binding.useEnvironment
    }
    for (const key of ['signingSecret', 'bearerToken', 'headerName', 'headerValue']) {
      if (patch[key] !== undefined) {
        const val = cleanStr(patch[key])
        if (val === '') delete next[key]
        else next[key] = val
      }
    }
    return { kind: 'grant', payload: next }
  })
}

export async function clearWebhookCredentials(ctx, origin = '') {
  await saveWebhookCredentials(ctx, {}, { origin, replace: true, useEnvironment: false })
}

function invalidWebhook(message) {
  return Object.assign(new Error(message), { code: 'INVALID_WEBHOOK' })
}

function draftCredentials(saved, currentUrl, url, authMode, draft, clearing = false) {
  if (saved.unavailable) throw new Error('Unable to read webhook credentials')
  const origin = webhookOrigin(url)
  const currentOrigin = webhookOrigin(currentUrl)
  const replace = origin !== currentOrigin || saved.origin !== currentOrigin
  const patch = {}
  const keys = authMode === 'custom_header' ? ['headerValue']
    : authMode === 'hmac+bearer' ? ['signingSecret', 'bearerToken']
      : [authMode === 'bearer' ? 'bearerToken' : 'signingSecret']
  for (const key of keys) {
    if (cleanStr(draft[key])) patch[key] = cleanStr(draft[key])
  }
  if (authMode === 'custom_header') {
    const name = cleanStr(draft.headerName ?? draft.authHeader ?? draft.webhookAuthHeader)
    if (name) patch.headerName = name
  }
  if (replace && saved.source !== 'none' && !clearing && keys.some(key => !patch[key])) {
    throw invalidWebhook('Webhook recipient changed. Enter new credentials for the selected authentication method.')
  }
  if (!origin && keys.some(key => patch[key])) throw invalidWebhook('Configure a webhook URL before saving credentials')
  const credentials = replace ? patch : { ...saved, ...patch }
  return { credentials, patch, binding: { origin, replace, useEnvironment: !replace && saved.useEnvironment } }
}

function getByPath(obj, pathStr) {
  const parts = String(pathStr || '').split('.').filter(Boolean)
  let cur = obj
  for (const part of parts) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined
    cur = cur[part]
  }
  return cur
}

function renderTemplateNode(node, context, depth = 0) {
  if (depth > 8) return null
  if (typeof node === 'string') {
    const exact = /^\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}$/u.exec(node)
    if (exact) {
      const resolved = exact[1] === 'envelope' ? context : getByPath(context, exact[1])
      return resolved === undefined ? null : resolved
    }
    return node.replace(/\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/gu, (_m, pathKey) => {
      const resolved = pathKey === 'envelope' ? context : getByPath(context, pathKey)
      if (resolved === null || resolved === undefined) return ''
      return typeof resolved === 'object' ? JSON.stringify(resolved) : String(resolved)
    })
  }
  if (Array.isArray(node)) {
    return node.slice(0, 40).map(item => renderTemplateNode(item, context, depth + 1))
  }
  if (isRecord(node)) {
    const out = {}
    for (const [k, v] of Object.entries(node).slice(0, 40)) {
      out[k] = renderTemplateNode(v, context, depth + 1)
    }
    return out
  }
  return node
}

function suggestNextActions(envelope) {
  if (envelope.type === 'grok.act.approval_required' || envelope.type === 'artifacts.submitted') {
    return ['dsh_inspect']
  }
  if (envelope.type === 'board.task.completed' || envelope.type === 'paseo.run.finished') {
    return ['dsh_inspect', 'dsh_propose']
  }
  if (envelope.type === 'board.session.needs_attention' || envelope.type === 'paseo.run.failed' || envelope.type === 'paseo.run.attention') {
    return ['dsh_inspect', 'dsh_act']
  }
  return ['dsh_pulse']
}

export function buildWebhookBody(envelope, policy = {}) {
  const routeTarget = isRecord(policy.webhookRouteMap)
    ? cleanStr(policy.webhookRouteMap[envelope.ownerDeskId] || policy.webhookRouteMap.default || '')
    : ''
  const canonical = {
    schemaVersion: 1,
    eventId: envelope.eventId,
    type: envelope.type,
    attention: envelope.attention,
    ts: new Date(envelope.ts).toISOString(),
    source: envelope.source,
    ownerDeskId: envelope.ownerDeskId,
    causationId: envelope.causationId,
    correlationId: envelope.correlationId,
    hop: (envelope.hop ?? 0) + 1,
    entityRef: envelope.entityRef,
    summary: envelope.summary,
    suggestedNext: suggestNextActions(envelope),
    ...(routeTarget ? { routeTarget } : {}),
    payload: envelope.payload ?? {},
  }
  const bodyObj = isRecord(policy.webhookTemplate)
    ? renderTemplateNode(policy.webhookTemplate, canonical)
    : canonical

  let serialized = JSON.stringify(bodyObj)
  if (Buffer.byteLength(serialized, 'utf8') <= WEBHOOK_MAX_BODY_BYTES) {
    return serialized
  }
  const trimmed = {
    ...canonical,
    summary: clipText(canonical.summary, 240),
    payload: { _truncated: true },
  }
  const fallbackObj = isRecord(policy.webhookTemplate)
    ? renderTemplateNode(policy.webhookTemplate, trimmed)
    : trimmed
  serialized = JSON.stringify(fallbackObj)
  if (Buffer.byteLength(serialized, 'utf8') <= WEBHOOK_MAX_BODY_BYTES) {
    return serialized
  }
  return JSON.stringify({
    schemaVersion: 1,
    eventId: envelope.eventId,
    type: envelope.type,
    attention: envelope.attention,
    hop: (envelope.hop ?? 0) + 1,
    summary: clipText(canonical.summary, 200),
    _truncated: true,
  })
}

export function buildWebhookHeaders({ envelope, rawBody, tsSeconds, authMode, authHeader, credentials }) {
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'x-dsh-event-id': envelope.eventId,
    'x-dsh-event-type': envelope.type,
    'x-dsh-timestamp': String(tsSeconds),
    'x-dsh-causation-id': envelope.causationId || envelope.eventId,
    'x-dsh-hop': String((envelope.hop ?? 0) + 1),
    'idempotency-key': envelope.dedupeKey,
  }
  const mode = normalizeWebhookAuthMode(authMode)
  if ((mode === 'hmac' || mode === 'hmac+bearer') && credentials.signingSecret) {
    headers['x-dsh-signature'] = signWebhookPayload(tsSeconds, rawBody, credentials.signingSecret)
  }
  if ((mode === 'bearer' || mode === 'hmac+bearer') && credentials.bearerToken) {
    headers.authorization = `Bearer ${credentials.bearerToken}`
  }
  if (mode === 'custom_header') {
    const hdrName = sanitizeHeaderName(credentials.headerName || authHeader || 'X-Webhook-Token', 'X-Webhook-Token')
    const hdrVal = credentials.headerValue || credentials.bearerToken || ''
    if (hdrVal) headers[hdrName] = hdrVal
  }
  return headers
}

function isRetryableStatus(status) {
  return status === 429 || (status >= 500 && status <= 599)
}

function targetHostOf(url) {
  try {
    return new URL(url).host
  } catch {
    return ''
  }
}

export function getWebhookAuditPath() {
  return join(getDshHomeDir(), 'ro', 'logs', 'event-router-webhook.jsonl')
}

export async function readWebhookLogs({ limit = 50, status = 'all' } = {}) {
  const path = getWebhookAuditPath()
  const maxItems = typeof limit === 'number' && Number.isFinite(limit)
    ? Math.max(1, Math.min(200, Math.trunc(limit)))
    : 50
  const filterStatus = cleanStr(status).toLowerCase()
  let raw = ''
  try { raw = await readFile(path, 'utf8') } catch { return { total: 0, items: [], path } }
  const lines = raw.split(/\r?\n/u).filter(Boolean)
  const parsed = []
  let lastDelivery = null
  let lastTest = null
  for (const line of lines) {
    try {
      const obj = JSON.parse(line)
      if (!isRecord(obj)) continue
      const safe = {}
      for (const [k, v] of Object.entries(obj)) {
        safe[k] = typeof v === 'string' ? redactString(v) : v
      }
      if (safe.test ?? (safe.type === 'router.webhook.test')) lastTest = safe
      else lastDelivery = safe
      if (filterStatus === 'ok' && safe.status !== 'ok') continue
      if (filterStatus === 'error' && safe.status !== 'error') continue
      parsed.push(safe)
    } catch {}
  }
  return {
    lastDelivery,
    lastTest,
    total: parsed.length,
    items: parsed.slice(-maxItems).toReversed(),
    path,
  }
}

export function createWebhookDispatcher(ctx, options = {}) {
  const fetchImpl = typeof options.fetch === 'function' ? options.fetch : fetch
  const retryDelays = Array.isArray(options.retryDelaysMs) ? options.retryDelaysMs : WEBHOOK_RETRY_DELAYS_MS
  const timeoutMs = typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : WEBHOOK_TIMEOUT_MS
  const queueMax = typeof options.queueMax === 'number' && options.queueMax > 0 ? options.queueMax : WEBHOOK_QUEUE_MAX
  const failureLimit = typeof options.failureLimit === 'number' && options.failureLimit > 0
    ? options.failureLimit
    : WEBHOOK_CONSECUTIVE_FAILURE_LIMIT
  const getPolicy = typeof options.getPolicy === 'function' ? options.getPolicy : () => ({})
  const getPaused = typeof options.getPaused === 'function' ? options.getPaused : () => false
  const onPause = typeof options.onPause === 'function' ? options.onPause : () => {}
  const onHealthAlert = typeof options.onHealthAlert === 'function' ? options.onHealthAlert : () => {}
  const onDeliveryResult = typeof options.onDeliveryResult === 'function' ? options.onDeliveryResult : () => {}

  const initialOrigin = webhookOrigin(getPolicy().webhookUrl)
  const readCredentials = () => resolveWebhookCredentials(ctx, initialOrigin)
  let updating = false
  let revision = 0
  const life = new AbortController()
  const queue = []
  const activeTimers = new Set()
  let processing = false
  let closed = false
  let consecutiveFailures = 0
  let lastError = ''
  let lastSuccessAt = null
  let lastDelivery = null
  let totalDelivered = 0
  let totalFailed = 0
  let auditTail = Promise.resolve()

  const appendAudit = (entry, secrets = []) => {
    const target = getWebhookAuditPath()
    const safeEntry = {}
    for (const [k, v] of Object.entries(entry)) {
      safeEntry[k] = typeof v === 'string' ? redactString(v, secrets) : v
    }
    if (!entry.test) {
      const { status, ts, targetHost } = safeEntry
      lastDelivery = { status, ts, targetHost }
    }
    try { onDeliveryResult(safeEntry) } catch {}
    const line = JSON.stringify(safeEntry)
    auditTail = auditTail.then(async () => {
      let prev = ''
      try { prev = await readFile(target, 'utf8') } catch {}
      const existing = prev ? prev.split(/\r?\n/u).filter(Boolean) : []
      const nextText = capAuditLines([...existing, line])
      await writeFileAtomic(target, nextText, { readOnly: true })
    }).catch(() => {})
    return auditTail
  }

  const sleep = ms => new Promise(resolve => {
    if (closed || ms <= 0) {
      resolve()
      return
    }
    const timer = setTimeout(() => {
      activeTimers.delete(timer)
      resolve()
    }, ms)
    timer.unref?.()
    activeTimers.add(timer)
  })

  const deliverOnce = async ({ url, authMode, authHeader, template, routeMap, credentials, envelope, attempt, test = false }) => {
    const secrets = [
      credentials.signingSecret,
      credentials.bearerToken,
      credentials.headerValue,
      cleanStr(process.env[ENV_SIGNING_SECRET]),
      cleanStr(process.env[ENV_BEARER_TOKEN]),
    ].filter(Boolean)
    const validatedUrl = normalizeWebhookUrl(url)
    if (!validatedUrl) throw new Error('webhookUrl is not configured')
    const rawBody = buildWebhookBody(envelope, { webhookTemplate: template, webhookRouteMap: routeMap })
    const tsSeconds = Math.floor(Date.now() / 1000)
    const headers = buildWebhookHeaders({
      envelope,
      rawBody,
      tsSeconds,
      authMode,
      authHeader,
      credentials,
    })
    const startedAt = Date.now()
    const signal = AbortSignal.any([life.signal, AbortSignal.timeout(timeoutMs)])
    let response
    try {
      response = await fetchImpl(validatedUrl, {
        method: 'POST',
        headers,
        body: rawBody,
        redirect: 'error',
        signal,
      })
    } catch (error) {
      const latencyMs = Date.now() - startedAt
      const rawMsg = error?.message ?? String(error)
      const msg = redactString(clipText(singleLine(rawMsg), 300), secrets)
      const isRedirect = /redirect/iu.test(rawMsg)
      await appendAudit({
        ts: new Date().toISOString(),
        eventId: envelope.eventId,
        type: envelope.type,
        dedupeKey: envelope.dedupeKey,
        test,
        status: 'error',
        attempt,
        latencyMs,
        targetHost: targetHostOf(validatedUrl),
        error: msg,
      }, secrets)
      return { ok: false, retryable: !closed && !isRedirect && error?.name !== 'AbortError', status: 0, latencyMs, error: msg }
    }

    const latencyMs = Date.now() - startedAt
    if (response.ok) {
      await appendAudit({
        ts: new Date().toISOString(),
        eventId: envelope.eventId,
        type: envelope.type,
        dedupeKey: envelope.dedupeKey,
        test,
        status: 'ok',
        httpStatus: response.status,
        attempt,
        latencyMs,
        targetHost: targetHostOf(validatedUrl),
      }, secrets)
      return { ok: true, retryable: false, status: response.status, latencyMs }
    }

    const errBody = await response.text().catch(() => '')
    const msg = redactString(
      `HTTP ${response.status}${errBody ? `: ${clipText(singleLine(errBody), 160)}` : ''}`,
      secrets,
    )
    await appendAudit({
      ts: new Date().toISOString(),
      eventId: envelope.eventId,
      type: envelope.type,
      dedupeKey: envelope.dedupeKey,
      test,
      status: 'error',
      httpStatus: response.status,
      attempt,
      latencyMs,
      targetHost: targetHostOf(validatedUrl),
      error: msg,
    }, secrets)
    return {
      ok: false,
      retryable: isRetryableStatus(response.status),
      status: response.status,
      latencyMs,
      error: msg,
    }
  }

  const processItem = async item => {
    const policy = getPolicy()
    const url = cleanStr(policy.webhookUrl)
    if (!policy.webhookEnabled || !url || url !== item.url || getPaused()) return
    const version = revision
    const credentials = await readCredentials()
    if (closed || updating || revision !== version || getPaused()) return
    if (credentials.unavailable || (credentials.source !== 'none' && credentials.origin !== webhookOrigin(url))) return
    const maxAttempts = 1 + retryDelays.length
    let lastResult = null
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const current = getPolicy()
      if (closed || updating || revision !== version || getPaused() || !current.webhookEnabled || current.webhookUrl !== url) return
      try {
        lastResult = await deliverOnce({
          url,
          authMode: policy.webhookAuthMode,
          authHeader: policy.webhookAuthHeader,
          template: policy.webhookTemplate,
          routeMap: policy.webhookRouteMap,
          credentials,
          envelope: item.envelope,
          attempt,
        })
      } catch (error) {
        lastResult = { ok: false, retryable: false, status: 0, latencyMs: 0, error: singleLine(error?.message || String(error)) }
      }
      if (closed || updating || revision !== version || getPaused()) return
      if (lastResult.ok) {
        consecutiveFailures = 0
        lastError = ''
        lastSuccessAt = new Date().toISOString()
        totalDelivered += 1
        return
      }
      if (!lastResult.retryable || attempt >= maxAttempts) break
      await sleep(retryDelays[attempt - 1] ?? 2_000)
    }

    if (closed || updating || revision !== version || getPaused()) return
    totalFailed += 1
    consecutiveFailures += 1
    lastError = lastResult?.error || 'webhook delivery failed'
    if (consecutiveFailures >= failureLimit) {
      onPause(`Auto-paused after ${consecutiveFailures} consecutive webhook failures: ${lastError}`)
      onHealthAlert({ consecutiveFailures, lastError })
    }
  }

  const drain = async () => {
    if (processing || updating) return
    processing = true
    try {
      while (queue.length > 0) {
        if (closed || updating || getPaused()) break
        const next = queue.shift()
        await processItem(next)
      }
    } finally {
      processing = false
      if (!closed && !updating && queue.length > 0 && !getPaused()) {
        void drain()
      }
    }
  }

  const enqueue = envelope => {
    if (closed) return { queued: false, reason: 'closed' }
    const policy = getPolicy()
    if (!policy.webhookEnabled || !cleanStr(policy.webhookUrl)) {
      return { queued: false, reason: 'disabled' }
    }
    if (getPaused()) {
      return { queued: false, reason: 'paused' }
    }
    if (queue.length >= queueMax) {
      queue.shift()
    }
    queue.push({ envelope, url: policy.webhookUrl, enqueuedAt: Date.now() })
    void drain()
    return { queued: true, queueLength: queue.length }
  }

  const configure = async (body, policyPatch) => {
    const policy = getPolicy()
    const version = revision
    const url = policyPatch.webhookUrl ?? policy.webhookUrl
    const authMode = normalizeWebhookAuthMode(policyPatch.webhookAuthMode ?? policy.webhookAuthMode)
    const saved = await readCredentials()
    const { patch, binding } = draftCredentials(saved, policy.webhookUrl, url, authMode, body, body.clearCredentials === true)
    if (closed || updating || version !== revision || policy.webhookUrl !== getPolicy().webhookUrl) {
      throw invalidWebhook('Webhook settings changed. Refresh and try again.')
    }
    updating = true
    revision += 1
    try {
      if (body.clearCredentials === true) {
        await clearWebhookCredentials(ctx, binding.origin)
      } else if (Object.keys(patch).length > 0) {
        await saveWebhookCredentials(ctx, patch, binding)
      }
      if (closed || policy.webhookUrl !== getPolicy().webhookUrl) throw new Error('Webhook recipient changed. Refresh and try again.')
      if (Object.keys(policyPatch).length > 0) await options.updatePolicy(policyPatch)
    } finally {
      updating = false
      if (!closed && queue.length > 0 && !getPaused()) void drain()
    }
  }

  const sendTest = async (envelope, override = {}) => {
    const policy = getPolicy()
    const version = revision
    const url = normalizeWebhookUrl(override.url ?? override.webhookUrl ?? policy.webhookUrl)
    if (!url) throw new Error('webhookUrl is not configured')
    const authMode = normalizeWebhookAuthMode(override.authMode ?? override.webhookAuthMode ?? policy.webhookAuthMode)
    const authHeader = singleLine(override.authHeader ?? override.webhookAuthHeader ?? policy.webhookAuthHeader ?? 'Authorization')
    const template = override.template !== undefined ? override.template : policy.webhookTemplate
    const saved = await readCredentials()
    const { credentials } = draftCredentials(saved, policy.webhookUrl, url, authMode, override)
    if (closed || updating || revision !== version || policy.webhookUrl !== getPolicy().webhookUrl) {
      throw new Error('Webhook recipient changed. Refresh and try again.')
    }
    return deliverOnce({
      url,
      authMode,
      authHeader,
      template,
      routeMap: policy.webhookRouteMap,
      credentials,
      envelope,
      attempt: 1,
      test: true,
    })
  }

  const getStatus = async () => {
    const policy = getPolicy()
    const creds = await readCredentials()
    const hasSecret = Boolean(creds.signingSecret || creds.bearerToken || creds.headerValue)
    return {
      enabled: policy.webhookEnabled === true,
      url: cleanStr(policy.webhookUrl),
      authMode: normalizeWebhookAuthMode(policy.webhookAuthMode),
      authHeader: creds.headerName || policy.webhookAuthHeader || 'Authorization',
      hasCredentials: hasSecret,
      hasSigningSecret: Boolean(creds.signingSecret),
      maskedSigningSecret: maskSecret(creds.signingSecret),
      hasBearerToken: Boolean(creds.bearerToken),
      maskedBearerToken: maskSecret(creds.bearerToken),
      hasHeaderValue: Boolean(creds.headerValue),
      maskedHeaderValue: maskSecret(creds.headerValue),
      headerName: creds.headerName || policy.webhookAuthHeader || 'Authorization',
      hasTemplate: isRecord(policy.webhookTemplate),
      template: isRecord(policy.webhookTemplate) ? policy.webhookTemplate : null,
      credentialSource: creds.source,
      credentialSources: creds.sources,
      credentialsUnavailable: creds.unavailable === true,
      credentialsDetached: hasSecret && creds.origin !== webhookOrigin(policy.webhookUrl),
      paused: getPaused(),
      queueLength: queue.length,
      consecutiveFailures,
      lastError,
      lastSuccessAt,
      lastDelivery,
      totalDelivered,
      totalFailed,
    }
  }

  const flushAudit = () => auditTail

  const dispose = () => {
    closed = true
    life.abort(new Error('event-router unloading'))
    for (const timer of activeTimers) clearTimeout(timer)
    activeTimers.clear()
    queue.length = 0
  }

  return {
    enqueue,
    configure,
    sendTest,
    getStatus,
    flushAudit,
    drain() {
      if (!closed && !updating && queue.length > 0 && !getPaused()) void drain()
    },
    resetFailures() {
      consecutiveFailures = 0
      lastError = ''
    },
    resume() {
      consecutiveFailures = 0
      lastError = ''
      if (!closed && !updating && queue.length > 0 && !getPaused()) void drain()
    },
    dispose,
  }
}
