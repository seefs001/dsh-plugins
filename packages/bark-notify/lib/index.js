import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve as resolvePath } from 'node:path'
import { pathToFileURL } from 'node:url'
import { attachSessionLifecycleBus } from './session-lifecycle.js'

const loadHostCredentialScanner = async () => {
  try {
    const mod = await import('@deepseek-ai/dsh-util-text-secrets')
    if (typeof mod?.CredentialScanner === 'function') return new mod.CredentialScanner()
  } catch {}
  const anchor = process.env.DSH_INSTALL_DIR ? join(process.env.DSH_INSTALL_DIR, 'package.json') : process.argv[1]
  if (!anchor) return null
  try {
    const req = createRequire(anchor)
    try {
      const mod = await import(pathToFileURL(req.resolve('@deepseek-ai/dsh-util-text-secrets')).href)
      if (typeof mod?.CredentialScanner === 'function') return new mod.CredentialScanner()
    } catch {}
    const hostReq = createRequire(req.resolve('@deepseek-ai/dsh-client-ui-secret-mask/package.json'))
    const mod = await import(pathToFileURL(hostReq.resolve('@deepseek-ai/dsh-util-text-secrets')).href)
    return typeof mod?.CredentialScanner === 'function' ? new mod.CredentialScanner() : null
  } catch { return null }
}
const hostCredentialScanner = await loadHostCredentialScanner()

export const name = 'bark-notify'
export const inject = []

export const CREDENTIAL_KEY = 'bark-notify/device'
export const ENV_REF = 'DSH_BARK_KEY'
export const STATE_PATH = '/bark-notify/state'
export const SET_PATH = '/bark-notify/set'
export const TEST_PATH = '/bark-notify/test'

const MAX_BODY_BYTES = 16 * 1024
const FETCH_TIMEOUT_MS = 8_000
const MAX_DELAY_MS = 600_000
const DEDUPE_TTL_MS = 30_000
const DEDUPE_MAX = 200
const AUDIT_LOG_MAX_LINES = 500
const AUDIT_LOG_MAX_BYTES = 256 * 1024
const EVENT_ROUTER_BRIDGE_KEY = Symbol.for('dsh-plugins.event-router.v1')

export const DEFAULTS = {
  enabled: true,
  serverUrl: 'https://api.day.app',
  method: 'get',
  notifyQuestions: true,
  notifyApprovals: true,
  notifyErrors: true,
  notifyFinished: false,
  notifyAcp: true,
  notifyHerdr: true,
  delayMs: 0,
  sound: 'alarm',
  group: 'dsh',
  includeContent: true,
  openUrl: '',
  delegatedToEventRouter: false,
}

const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = v => (typeof v === 'string' ? v.trim() : '')
const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)
const singleLine = text => str(text).replace(/\s+/g, ' ')

export function normalizeServerUrl(raw) {
  const input = str(raw)
  if (input === '') throw new Error('serverUrl is required')
  let url
  try { url = new URL(input) } catch { throw new Error('serverUrl must be a valid URL') }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('serverUrl must use http or https')
  if (url.username !== '' || url.password !== '') throw new Error('serverUrl must not contain embedded credentials')
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`
}

export function normalizeOpenUrl(raw) {
  const input = str(raw)
  if (input === '') return ''
  let url
  try { url = new URL(input) } catch { throw new Error('openUrl must be a valid URL') }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('openUrl must use http or https')
  if (url.username !== '' || url.password !== '') throw new Error('openUrl must not contain embedded credentials')
  return url.toString()
}

export function settingsOf(config) {
  const c = isRecord(config) ? config : {}
  let serverUrl = DEFAULTS.serverUrl
  try { if (str(c.serverUrl) !== '') serverUrl = normalizeServerUrl(c.serverUrl) } catch {}
  let openUrl = DEFAULTS.openUrl
  try { openUrl = normalizeOpenUrl(c.openUrl) } catch {}
  const delayRaw = Number(c.delayMs)
  const delayMs = Number.isInteger(delayRaw) && delayRaw >= 0 && delayRaw <= MAX_DELAY_MS ? delayRaw : DEFAULTS.delayMs
  return {
    enabled: c.enabled === undefined ? DEFAULTS.enabled : c.enabled === true,
    serverUrl,
    method: c.method === 'post' ? 'post' : 'get',
    notifyQuestions: c.notifyQuestions === undefined ? DEFAULTS.notifyQuestions : c.notifyQuestions === true,
    notifyApprovals: c.notifyApprovals === undefined ? DEFAULTS.notifyApprovals : c.notifyApprovals === true,
    notifyErrors: c.notifyErrors === undefined ? DEFAULTS.notifyErrors : c.notifyErrors === true,
    notifyFinished: c.notifyFinished === undefined ? DEFAULTS.notifyFinished : c.notifyFinished === true,
    notifyAcp: c.notifyAcp === undefined ? DEFAULTS.notifyAcp : c.notifyAcp === true,
    notifyHerdr: c.notifyHerdr === undefined ? DEFAULTS.notifyHerdr : c.notifyHerdr === true,
    delayMs,
    sound: clip(singleLine(c.sound ?? DEFAULTS.sound), 128),
    group: clip(singleLine(c.group ?? DEFAULTS.group), 128),
    includeContent: c.includeContent === undefined ? DEFAULTS.includeContent : c.includeContent === true,
    openUrl,
    delegatedToEventRouter: c.delegatedToEventRouter === undefined ? DEFAULTS.delegatedToEventRouter : c.delegatedToEventRouter === true,
  }
}

export function parseSettings(raw) {
  if (!isRecord(raw)) return { error: 'expected a JSON object' }
  const bool = (v, field) => (typeof v === 'boolean' ? v : new Error(`${field} must be a boolean`))
  const fields = {}
  for (const k of ['enabled', 'notifyQuestions', 'notifyApprovals', 'notifyErrors', 'notifyFinished', 'notifyAcp', 'notifyHerdr', 'includeContent', 'delegatedToEventRouter']) {
    const v = raw[k] === undefined ? DEFAULTS[k] : bool(raw[k], k)
    if (v instanceof Error) return { error: v.message }
    fields[k] = v
  }
  let serverUrl
  try { serverUrl = normalizeServerUrl(raw.serverUrl ?? DEFAULTS.serverUrl) }
  catch (err) { return { error: err.message } }
  let openUrl
  try { openUrl = normalizeOpenUrl(raw.openUrl ?? '') }
  catch (err) { return { error: err.message } }
  const method = raw.method ?? DEFAULTS.method
  if (method !== 'get' && method !== 'post') return { error: 'method must be "get" or "post"' }
  const delayMs = raw.delayMs === undefined ? DEFAULTS.delayMs : Number(raw.delayMs)
  if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > MAX_DELAY_MS) {
    return { error: `delayMs must be an integer between 0 and ${MAX_DELAY_MS}` }
  }
  const sound = singleLine(raw.sound ?? '')
  const group = singleLine(raw.group ?? '')
  if (sound.length > 128 || group.length > 128) return { error: 'sound and group must be at most 128 characters' }

  let deviceKey
  if (raw.deviceKey !== undefined) {
    if (typeof raw.deviceKey !== 'string') return { error: 'deviceKey must be a string' }
    const trimmed = raw.deviceKey.trim()
    if (trimmed !== '') {
      if (trimmed.length > 512 || /[\s/\\?#]/u.test(trimmed)) {
        return { error: 'deviceKey contains invalid characters or whitespace' }
      }
      deviceKey = trimmed
    }
  }
  const clearKey = raw.clearKey === true
  if (clearKey && deviceKey !== undefined) return { error: 'cannot both set and clear deviceKey' }

  return {
    value: { ...fields, serverUrl, method, delayMs, sound, group, openUrl },
    deviceKey,
    clearKey,
  }
}

export function maskSecret(secret) {
  if (typeof secret !== 'string' || secret === '') return ''
  if (secret.length <= 6) return '••••'
  return `${secret.slice(0, 3)}••••${secret.slice(-3)}`
}

export function redactSecret(text, secret) {
  const s = typeof text === 'string' ? text : String(text ?? '')
  if (!secret) return s
  return s.replaceAll(secret, '[redacted]').replaceAll(encodeURIComponent(secret), '[redacted]')
}

function redactAll(value, secrets) {
  let out = typeof value === 'string' ? value : String(value ?? '')
  for (const secret of secrets) {
    if (secret) out = redactSecret(out, secret)
  }
  return out
}

function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolvePath(custom) : join(homedir(), '.dsh')
}

async function writeRoAtomic(targetPath, text) {
  const abs = resolvePath(targetPath)
  const dir = dirname(abs)
  await mkdir(dir, { recursive: true })
  const digest = createHash('sha256').update(text).digest('hex')
  try {
    const prev = await readFile(abs, 'utf8')
    if (createHash('sha256').update(prev).digest('hex') === digest) return
  } catch {}
  const tmp = join(dir, `.${basename(abs)}.tmp.${process.pid}.${randomBytes(3).toString('hex')}`)
  try {
    await writeFile(tmp, text, { encoding: 'utf8', mode: 0o444 })
    if (process.platform === 'win32') await chmod(abs, 0o644).catch(() => {})
    await rename(tmp, abs)
    await chmod(abs, 0o444).catch(() => {})
  } catch (error) {
    await unlink(tmp).catch(() => {})
    throw error
  }
}

export function serializeBarkConfigYaml(raw) {
  const s = settingsOf(raw)
  return [
    `enabled: ${s.enabled}`,
    `serverUrl: ${JSON.stringify(s.serverUrl)}`,
    `method: ${JSON.stringify(s.method)}`,
    `notifyQuestions: ${s.notifyQuestions}`,
    `notifyApprovals: ${s.notifyApprovals}`,
    `notifyErrors: ${s.notifyErrors}`,
    `notifyFinished: ${s.notifyFinished}`,
    `notifyAcp: ${s.notifyAcp}`,
    `notifyHerdr: ${s.notifyHerdr}`,
    `delayMs: ${s.delayMs}`,
    `sound: ${JSON.stringify(s.sound)}`,
    `group: ${JSON.stringify(s.group)}`,
    `includeContent: ${s.includeContent}`,
    `openUrl: ${JSON.stringify(s.openUrl)}`,
    `delegatedToEventRouter: ${s.delegatedToEventRouter}`,
    '',
  ].join('\n')
}

export function capAuditLines(lines, maxLines = AUDIT_LOG_MAX_LINES, maxBytes = AUDIT_LOG_MAX_BYTES) {
  const kept = []
  let totalBytes = 0
  for (let i = lines.length - 1; i >= 0 && kept.length < maxLines; i--) {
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

const safeSegment = (text, max) => clip(singleLine(text).replaceAll('/', '⁄') || 'DSH', max)

export function buildBarkRequest({ serverUrl, deviceKey, method, title, content, sound, group, openUrl }) {
  const keyPart = encodeURIComponent(deviceKey)
  if (method === 'post') {
    return {
      url: `${serverUrl}/${keyPart}`,
      init: {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          title: clip(singleLine(title) || 'DSH', 100),
          body: clip(str(content) || 'DSH', 500),
          ...(sound ? { sound } : {}),
          ...(group ? { group } : {}),
          ...(openUrl ? { url: openUrl } : {}),
        }),
      },
    }
  }
  const params = new URLSearchParams()
  if (sound) params.set('sound', sound)
  if (group) params.set('group', group)
  if (openUrl) params.set('url', openUrl)
  const qs = params.toString()
  const path = `${serverUrl}/${keyPart}/${encodeURIComponent(safeSegment(title, 80))}/${encodeURIComponent(safeSegment(content, 240))}`
  return {
    url: qs ? `${path}?${qs}` : path,
    init: { method: 'GET' },
  }
}

function previewText(value) {
  const text = str(value)
  if (!text || /[\p{Cc}\p{Cf}\\/`$|;&<>]|\[redacted\]|\S+@\S+/iu.test(text)) return ''
  if (hostCredentialScanner?.find(text, 0)) return ''
  if (/密钥|口令|密码|私钥|令牌|验证码|secret|password|passwd|bearer|cookie|authorization|token|api[_ -]?key|device[_ -]?key|\bkey\s*[:=：]/iu.test(text)) return ''
  if (/私聊|私信|private (?:key|chat|message)|\bDM\b|\b(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-|AKIA)|[\w-]{28,}/iu.test(text)) return ''
  if (/(?:命令|执行|command|cmd|shell)\s*[:：]|\s--?\w|\w+=\S/iu.test(text)) return ''
  if (/\b(?:bash|zsh|sh|sudo|curl|wget|git|npm|pnpm|yarn|bun|node|python\d*|rm|echo|cat|chmod|ssh|docker|kubectl|cd|ls|make|touch|cp|mv|pip|cargo)\s+[-.\w]/iu.test(text)) return ''
  if (/\b(?:session|sess|agent|run|task|tsk|evt|acp)[_-][\w-]+|^(?:[\da-f]{8,}|[a-z]+-\d+|Waiting for (?:an? )?(?:answer|approval)|Approval required)$/iu.test(text)) return ''
  return clip(singleLine(text), 96).toWellFormed()
}

function sessionName(ctx, session) {
  if (!session) return ''
  let title
  try { title = ctx.get('sessionTitle')?.get?.(session)?.title } catch {}
  for (const value of [title, session.displayTitle, session.header?.title, session.title]) {
    const safe = previewText(value)
    if (safe && safe !== session.id) return safe
  }
  return ''
}

function sessionLabel(ctx, agent) {
  let root = agent
  try { root = ctx.get('subagents')?.rootOf?.(agent) ?? agent } catch {}
  return sessionName(ctx, root?.session ?? agent?.session)
}

function attentionNotification({ kind, name: subjectName, question, tool, reason }, includeContent, fallback = 'DSH') {
  const label = (includeContent && previewText(subjectName)) || fallback
  const detail = includeContent && previewText(question)
  const subject = includeContent && previewText(tool)
  const why = includeContent && previewText(reason)
  const message = (action, content) => ({ title: `${clip(label, 48).toWellFormed()}｜${action}`, content })
  switch (kind) {
    case 'question':
      return message('需要回复', detail ? `请在 DSH 回复：${detail}` : '请打开 DSH 查看问题并回复。')
    case 'approval':
    case 'permission':
    case 'request_permission': {
      const item = why || detail || (subject && `使用工具 ${subject}`)
      return message('需要授权', item ? `请在 DSH 选择允许或拒绝：${item}` : '请打开 DSH 核对请求，选择允许或拒绝。')
    }
    case 'plan':
    case 'plan-review':
      return message('审阅计划', '请打开 DSH 审阅计划，决定是否执行。')
    case 'form':
      return message('需要填写', '请打开 DSH 查看并填写表单。')
    case 'url':
      return message('需要确认', '请打开 DSH 核对链接并按提示操作。')
    case 'decision':
      return message('需要决定', subject ? `请在 DSH 审核操作：${subject}` : '请打开 DSH 查看提案并做决定。')
    case 'ready':
      return message('本轮完成', '可在 DSH 查看本轮结果。')
    case 'error':
    case 'failed':
      return message('执行出错', '请在 DSH 查看错误详情。')
    case 'blocked':
      return message('执行受阻', '请打开 DSH 查看阻塞原因。')
    case 'interrupted':
      return message('执行中断', '请在 DSH 查看进度，决定是否继续。')
    case 'max_tokens':
      return message('达到输出上限', '请在 DSH 查看结果，决定是否继续。')
    default:
      return message('状态提醒', '请打开 DSH 查看最新状态，确认是否需要操作。')
  }
}

export function formatQuestionNotification(ctx, request, includeContent) {
  const first = request?.questions?.[0]
  return attentionNotification({
    kind: first?.intent?.kind || 'question',
    name: sessionLabel(ctx, request?.agent),
    question: first?.question,
  }, includeContent)
}

export function formatApprovalNotification(ctx, request, includeContent) {
  return attentionNotification({
    kind: 'approval',
    name: sessionLabel(ctx, request?.agent),
    tool: request?.toolName,
    reason: request?.displayReason?.zh || request?.displayReason?.en || request?.reason,
  }, includeContent)
}

export function formatErrorNotification(ctx, payload, includeContent) {
  return attentionNotification({ kind: 'error', name: sessionLabel(ctx, payload?.agent) }, includeContent)
}

export function formatFinishedNotification(ctx, session, includeContent) {
  return attentionNotification({ kind: 'ready', name: sessionName(ctx, session) }, includeContent)
}


function buildHerdrOpenUrl(baseUrl, address) {
  if (!baseUrl || !address) return baseUrl || ''
  try {
    const parsed = new URL(baseUrl)
    parsed.searchParams.set('panel', 'herdr')
    parsed.searchParams.set('peek', address)
    return parsed.toString()
  } catch {
    return baseUrl
  }
}

export function formatHerdrAttentionNotification(payload, includeContent, baseOpenUrl = '') {
  const addr = singleLine(payload?.address)
  const message = attentionNotification({
    kind: payload?.state === 'error' ? 'error' : payload?.kind || 'blocked',
    name: payload?.title !== addr ? payload?.title : '',
  }, includeContent, 'Herdr')
  return { ...message, openUrl: buildHerdrOpenUrl(baseOpenUrl, addr) }
}

export function formatAcpInteractionNotification(ctx, payload, includeContent) {
  const session = payload?.session
  const nativeId = session?.native?.rootSessionId ?? session?.native?.sessionId
  const native = nativeId ? ctx.get('sessions')?.get?.(nativeId) : undefined
  const params = payload?.interaction?.params
  const first = params?.questions?.[0]
  return attentionNotification({
    kind: payload?.interaction?.kind,
    name: sessionName(ctx, native) || (session?.title !== session?.id ? session?.title : ''),
    question: first?.prompt || first?.question || first?.title,
    tool: params?.toolCall?.kind || params?.toolCall?.name,
  }, includeContent, 'ACP')
}

export function formatRouterOwnerNotification(payload, includeContent, baseOpenUrl = '') {
  const rawTitle = singleLine(payload?.title || '')
  const ident = singleLine(payload?.entityRef?.identifier || payload?.identifier || '')
  const display = payload?.display
  const status = { error: '执行出错', approval: '需审批', attention: '需处理', cancelled: '已取消' }[display?.status]
  const named = display?.title ? singleLine(`${display.title}｜${status || '需处理'}`) : ''
  const title = clip(named || rawTitle || (ident ? `[DSH] 需要拍板 · ${ident}` : '[DSH] 需要拍板'), 100)
  let openUrl = baseOpenUrl || ''
  if (typeof payload?.openUrl === 'string' && payload.openUrl.trim() !== '') {
    try { openUrl = normalizeOpenUrl(payload.openUrl) } catch {}
  }
  if (isRecord(payload?.attention)) {
    const fallback = { 'herdr.attention': 'Herdr', 'acp.interaction.open': 'ACP', 'paseo.run.attention': 'Paseo' }[payload.type]
    return { ...attentionNotification(payload.attention, includeContent, fallback), openUrl }
  }
  if (!includeContent) {
    return { title: '[DSH] 有待处理事项', content: '收到来自事件路由的提醒，请回 DSH 查看', openUrl }
  }
  const detail = singleLine(display?.subtitle || payload?.content || payload?.body || payload?.summary || '')
  return { title, content: clip(detail || '有待处理事项，请回 DSH 查看', 240), openUrl }
}

async function resolveKey(ctx) {
  const credentials = ctx.get?.('credentials')
  if (credentials) {
    try {
      const record = await credentials.readRecord(CREDENTIAL_KEY)
      const saved = record?.kind === 'grant' ? str(record.payload?.key) : ''
      if (saved !== '') return { key: saved, source: 'credentials' }
    } catch {}
    try {
      const hit = await credentials.resolve(ENV_REF)
      if (typeof hit?.value === 'string' && hit.value.trim() !== '') {
        return { key: hit.value.trim(), source: 'env' }
      }
    } catch {}
  }
  const envVal = str(process.env[ENV_REF]) || str(process.env.BARK_DEVICE_KEY)
  if (envVal !== '') return { key: envVal, source: 'env' }
  return { key: '', source: 'none' }
}

function sendJson(res, status, payload, headers = {}) {
  if (res.writableEnded) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(JSON.stringify(payload))
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export async function apply(ctx, config) {
  const settings = settingsOf(config)
  const explicitDelegation = isRecord(config) && typeof config.delegatedToEventRouter === 'boolean'
  const isDelegated = () => {
    if (settings.delegatedToEventRouter) return true
    if (explicitDelegation) return false
    return Boolean(ctx.get?.('eventRouter') ?? globalThis[EVENT_ROUTER_BRIDGE_KEY])
  }
  const life = new AbortController()
  const activeTimers = new Set()
  const attentionPending = new Map()
  const acpPending = new Map()
  const herdrPending = new Map()
  const recent = new Map()
  let closed = false
  const lifecycle = attachSessionLifecycleBus(ctx)
  let configMirrorTail = Promise.resolve()
  let auditTail = Promise.resolve()

  const exportConfigMirror = raw => {
    const target = join(getDshHomeDir(), 'ro', 'config', 'bark-notify.yaml')
    const text = serializeBarkConfigYaml(raw)
    configMirrorTail = configMirrorTail.then(() => writeRoAtomic(target, text)).catch(() => {})
  }

  const appendAuditLog = entry => {
    const target = join(getDshHomeDir(), 'ro', 'logs', 'bark-notify.jsonl')
    const line = JSON.stringify(entry)
    auditTail = auditTail.then(async () => {
      let prev = ''
      try { prev = await readFile(target, 'utf8') } catch {}
      const existing = prev ? prev.split(/\r?\n/u).filter(Boolean) : []
      const nextText = capAuditLines([...existing, line])
      await writeRoAtomic(target, nextText)
    }).catch(() => {})
    return auditTail
  }

  exportConfigMirror(settings)

  const admitOwner = (res, peer) => {
    if (peer === undefined) { res.statusCode = 401; res.end(); return false }
    if (peer.principal.kind !== 'owner') { res.statusCode = 403; res.end(); return false }
    return true
  }

  const state = async (override = settings) => {
    const resolved = await resolveKey(ctx)
    return {
      ...override,
      delegatedToEventRouter: override === settings ? isDelegated() : override.delegatedToEventRouter,
      hasKey: resolved.key !== '',
      maskedKey: maskSecret(resolved.key),
      keySource: resolved.source,
    }
  }

  const pushBark = async (payload, override = settings, explicitKey = '', meta = {}) => {
    const resolved = explicitKey ? { key: explicitKey, source: 'explicit' } : await resolveKey(ctx)
    const secrets = [...new Set([resolved.key, explicitKey, str(process.env[ENV_REF]), str(process.env.BARK_DEVICE_KEY)].filter(Boolean))]
    const recordAttempt = (status, errorMessage) => {
      const entry = {
        ts: redactAll(new Date().toISOString(), secrets),
        event: redactAll(clip(singleLine(meta?.event || 'notification'), 64), secrets),
        ...(typeof meta?.sessionId === 'string' && meta.sessionId.trim() !== ''
          ? { sessionId: redactAll(clip(singleLine(meta.sessionId), 200), secrets) }
          : {}),
        title: redactAll(clip(singleLine(payload?.title ?? ''), 200), secrets),
        status: redactAll(status, secrets),
        ...(errorMessage !== undefined
          ? { error: redactAll(clip(singleLine(errorMessage), 500), secrets) }
          : {}),
      }
      return appendAuditLog(entry)
    }

    if (resolved.key === '') {
      const message = 'Bark device key is not configured'
      await recordAttempt('error', message)
      throw new Error(message)
    }
    const req = buildBarkRequest({
      serverUrl: override.serverUrl,
      deviceKey: resolved.key,
      method: override.method,
      title: redactAll(payload.title, secrets),
      content: redactAll(payload.content, secrets),
      sound: override.sound,
      group: override.group,
      openUrl: payload.openUrl ?? override.openUrl,
    })
    const signal = AbortSignal.any([life.signal, AbortSignal.timeout(FETCH_TIMEOUT_MS)])
    let response
    try {
      response = await fetch(req.url, { ...req.init, redirect: 'error', signal })
    } catch (error) {
      const message = redactAll(error?.message ?? error, secrets)
      await recordAttempt('error', message)
      const wrapped = new Error(message, { cause: error })
      if (error?.name === 'AbortError') wrapped.name = 'AbortError'
      throw wrapped
    }
    if (!response.ok) {
      const text = await response.text().catch(() => '')
      const message = redactAll(`Bark HTTP ${response.status}${text ? `: ${clip(singleLine(text), 160)}` : ''}`, secrets)
      await recordAttempt('error', message)
      throw new Error(message)
    }
    await recordAttempt('ok')
    if (meta?.direct === true && !closed) {
      try {
        ctx.emit?.('bark-notify/direct-sent', {
          dedupeKey: str(meta.dedupeKey),
          ...(str(meta.attentionKey) ? { attentionKey: str(meta.attentionKey) } : {}),
          ...(str(meta.address) ? { address: str(meta.address) } : {}),
          event: clip(singleLine(meta.event || 'notification'), 64),
          sessionId: str(meta.sessionId),
          title: redactAll(clip(singleLine(payload?.title ?? ''), 200), secrets),
          content: redactAll(clip(singleLine(payload?.content ?? ''), 320), secrets),
          ts: Date.now(),
        })
      } catch {}
    }
  }

  const shouldDedupe = key => {
    if (!key) return false
    const now = Date.now()
    const prev = recent.get(key)
    if (prev !== undefined && now - prev < DEDUPE_TTL_MS) return true
    recent.delete(key)
    recent.set(key, now)
    if (recent.size > DEDUPE_MAX) {
      for (const [k, ts] of recent) {
        if (now - ts >= DEDUPE_TTL_MS || recent.size > DEDUPE_MAX) recent.delete(k)
        else break
      }
    }
    return false
  }

  const scheduleAttentionNotification = (key, sid, dedupeKey, buildPayload, signal, meta = {}) => {
    if (closed || !settings.enabled) return
    if (signal?.aborted || shouldDedupe(dedupeKey)) return

    const fire = () => {
      if (closed || signal?.aborted || isDelegated()) return
      if (meta.attentionKey && shouldDedupe(`attn:${meta.attentionKey}`)) return
      let payload
      try { payload = buildPayload() } catch { return }
      void pushBark(payload, settings, '', meta).catch(error => {
        if (!closed && error?.name !== 'AbortError') {
          ctx.logger?.warn?.(`bark-notify: failed to send notification: ${error?.message ?? error}`)
        }
      })
    }

    let settled = false
    let timer = null
    const cancel = () => {
      if (settled) return
      settled = true
      if (key && attentionPending.get(key)?.cancel === cancel) attentionPending.delete(key)
      if (timer !== null) {
        clearTimeout(timer)
        activeTimers.delete(timer)
        timer = null
      }
      signal?.removeEventListener?.('abort', cancel)
    }

    if (key) {
      attentionPending.get(key)?.cancel?.()
      attentionPending.set(key, { sid, cancel })
    }
    signal?.addEventListener?.('abort', cancel, { once: true })

    timer = setTimeout(() => {
      if (settled) return
      cancel()
      fire()
    }, Math.max(0, settings.delayMs))
    timer.unref?.()
    activeTimers.add(timer)
  }

  const cancelPendingForSession = sid => {
    if (!sid) return
    for (const [key, entry] of Array.from(attentionPending.entries())) {
      if (entry.sid === sid) {
        attentionPending.delete(key)
        entry.cancel()
      }
    }
  }

  const fireStandalone = (dedupeKey, buildPayload, meta = {}) => {
    if (closed || !settings.enabled || shouldDedupe(dedupeKey)) return
    let payload
    try { payload = buildPayload() } catch { return }
    void pushBark(payload, settings, '', meta).catch(error => {
      if (!closed && error?.name !== 'AbortError') {
        ctx.logger?.warn?.(`bark-notify: failed to send notification: ${error?.message ?? error}`)
      }
    })
  }

  lifecycle.on('attention/open', ({ sessionId, key, kind, request, signal }) => {
    if (isDelegated()) return
    const sid = sessionId || ''
    const attentionKey = key ? `session:${sid}:${key}` : (sid ? `session:${sid}` : '')
    if (kind === 'question') {
      if (!settings.enabled || !settings.notifyQuestions) return
      const callId = request?.wait?.callId ?? ''
      const dedupeKey = sid && callId ? `q:${sid}:${callId}` : ''
      scheduleAttentionNotification(
        key,
        sid,
        dedupeKey,
        () => formatQuestionNotification(ctx, request, settings.includeContent),
        signal,
        { event: 'question', sessionId: sid, direct: true, dedupeKey, attentionKey },
      )
      return
    }
    if (kind === 'approval') {
      if (!settings.enabled || !settings.notifyApprovals) return
      const callId = request?.callId ?? ''
      const dedupeKey = sid && callId ? `a:${sid}:${callId}` : ''
      scheduleAttentionNotification(
        key,
        sid,
        dedupeKey,
        () => formatApprovalNotification(ctx, request, settings.includeContent),
        signal,
        { event: 'approval', sessionId: sid, direct: true, dedupeKey, attentionKey },
      )
    }
  })

  lifecycle.on('attention/close', ({ key }) => {
    const entry = key ? attentionPending.get(key) : undefined
    if (!entry) return
    attentionPending.delete(key)
    entry.cancel()
  })

  lifecycle.on('turn/error', ({ sessionId, turn, step, payload }) => {
    if (isDelegated() || !settings.enabled || !settings.notifyErrors) return
    const sid = sessionId || ''
    const dedupeKey = sid ? `e:${sid}:${turn ?? ''}:${step ?? ''}` : ''
    fireStandalone(
      dedupeKey,
      () => formatErrorNotification(ctx, payload, settings.includeContent),
      { event: 'error', sessionId: sid, direct: true, dedupeKey },
    )
  })

  lifecycle.on('turn/ready', ({ sessionId, session, event }) => {
    if (isDelegated() || !settings.enabled || !settings.notifyFinished) return
    const sid = sessionId || ''
    const turn = event?.turn ?? event?.data?.turn
    const dedupeKey = sid ? `f:${sid}:${event?.seq ?? turn ?? ''}` : ''
    fireStandalone(
      dedupeKey,
      () => formatFinishedNotification(ctx, session, settings.includeContent),
      { event: 'finished', sessionId: sid, direct: true, dedupeKey },
    )
  })

  lifecycle.on('agent/disposed', ({ sessionId }) => {
    cancelPendingForSession(sessionId)
  })

  lifecycle.on('session/archived', ({ sessionIds }) => {
    for (const sid of sessionIds) cancelPendingForSession(sid)
  })

  ctx.on('acp-workbench/interaction-open', payload => {
    if (closed || isDelegated() || !settings.enabled || !settings.notifyAcp) return
    const id = typeof payload?.id === 'string' ? payload.id : ''
    const dedupeKey = id ? `acp:${id}` : ''
    const attentionKey = dedupeKey
    if (shouldDedupe(dedupeKey)) return
    const acpSession = payload?.session
    const sid = acpSession?.native?.rootSessionId ?? acpSession?.native?.sessionId ?? acpSession?.id ?? ''
    const sendNow = () => {
      if (closed || isDelegated()) return
      if (attentionKey && shouldDedupe(`attn:${attentionKey}`)) return
      let body
      try { body = formatAcpInteractionNotification(ctx, payload, settings.includeContent) } catch { return }
      void pushBark(body, settings, '', { event: 'acp-interaction', sessionId: sid, direct: true, dedupeKey, attentionKey }).catch(error => {
        if (!closed && error?.name !== 'AbortError') {
          ctx.logger?.warn?.(`bark-notify: failed to send notification: ${error?.message ?? error}`)
        }
      })
    }
    if (settings.delayMs <= 0) {
      sendNow()
      return
    }
    const timer = setTimeout(() => {
      activeTimers.delete(timer)
      if (id) acpPending.delete(id)
      sendNow()
    }, settings.delayMs)
    timer.unref?.()
    activeTimers.add(timer)
    if (id) acpPending.set(id, timer)
  })

  ctx.on('acp-workbench/interaction-close', payload => {
    const id = typeof payload?.id === 'string' ? payload.id : ''
    const timer = id ? acpPending.get(id) : undefined
    if (timer === undefined) return
    clearTimeout(timer)
    activeTimers.delete(timer)
    acpPending.delete(id)
  })

  ctx.on('herdr/attention', payload => {
    if (closed || isDelegated() || !settings.enabled || !settings.notifyHerdr) return
    const addr = typeof payload?.address === 'string' ? payload.address : ''
    const id = typeof payload?.id === 'string' && payload.id ? payload.id : addr
    const dedupeKey = id ? `herdr:${id}` : ''
    const attentionKey = addr ? `herdr:${addr}` : dedupeKey
    if (shouldDedupe(dedupeKey)) return
    const prevTimer = addr ? herdrPending.get(addr) : undefined
    if (prevTimer !== undefined) {
      clearTimeout(prevTimer)
      activeTimers.delete(prevTimer)
      herdrPending.delete(addr)
    }
    const sid = typeof payload?.sessionId === 'string' ? payload.sessionId : ''
    const sendNow = () => {
      if (closed || isDelegated()) return
      if (attentionKey && shouldDedupe(`attn:${attentionKey}`)) return
      let body
      try { body = formatHerdrAttentionNotification(payload, settings.includeContent, settings.openUrl) } catch { return }
      void pushBark(body, settings, '', { event: 'herdr-attention', sessionId: sid, direct: true, dedupeKey, attentionKey, address: addr }).catch(error => {
        if (!closed && error?.name !== 'AbortError') {
          ctx.logger?.warn?.(`bark-notify: failed to send notification: ${error?.message ?? error}`)
        }
      })
    }
    if (settings.delayMs <= 0) {
      sendNow()
      return
    }
    const timer = setTimeout(() => {
      activeTimers.delete(timer)
      if (addr) herdrPending.delete(addr)
      sendNow()
    }, settings.delayMs)
    timer.unref?.()
    activeTimers.add(timer)
    if (addr) herdrPending.set(addr, timer)
  })

  ctx.on('herdr/attention-clear', payload => {
    const addr = typeof payload?.address === 'string' ? payload.address : ''
    const timer = addr ? herdrPending.get(addr) : undefined
    if (timer === undefined) return
    clearTimeout(timer)
    activeTimers.delete(timer)
    herdrPending.delete(addr)
  })

  ctx.on('event-router/notify-owner', payload => {
    if (closed || !isRecord(payload)) return
    const report = status => {
      if (!payload.eventId || closed) return
      try { ctx.emit?.('bark-notify/owner-result', { eventId: payload.eventId, status }) } catch {}
    }
    if (!settings.enabled) return report('skipped')
    const rawDedupe = str(payload.dedupeKey || payload.eventId || '')
    const dedupeKey = rawDedupe ? `er:${rawDedupe}` : ''
    if (shouldDedupe(dedupeKey)) return report('skipped')
    const attnKey = str(payload.attentionKey)
      || (payload.type === 'acp.interaction.open' && str(payload.entityRef?.id) ? `acp:${str(payload.entityRef.id)}` : '')
      || (payload.type === 'herdr.attention' && str(payload.entityRef?.id) ? `herdr:${str(payload.entityRef.id)}` : '')
    const sid = str(payload.sessionId || payload.entityRef?.sessionId || '')
    const eventName = str(payload.type || payload.event || 'event-router') || 'event-router'
    const overrideSound = str(payload.sound) ? clip(singleLine(payload.sound), 128) : settings.sound
    const overrideGroup = str(payload.group) ? clip(singleLine(payload.group), 128) : settings.group
    const effectiveSettings = overrideSound !== settings.sound || overrideGroup !== settings.group
      ? { ...settings, sound: overrideSound, group: overrideGroup }
      : settings
    const sendNow = () => {
      if (closed) return
      let body
      if (!settings.enabled) return report('skipped')
      if (attnKey && shouldDedupe(`attn:${attnKey}`)) return report('skipped')
      try { body = formatRouterOwnerNotification(payload, settings.includeContent, settings.openUrl) } catch { return report('failed') }
      void pushBark(body, effectiveSettings, '', { event: eventName, sessionId: sid }).then(() => report('accepted'), error => {
        report('failed')
        if (!closed && error?.name !== 'AbortError') {
          ctx.logger?.warn?.(`bark-notify: failed to send notification: ${error?.message ?? error}`)
        }
      })
    }
    const delayMs = typeof payload.delayMs === 'number' && Number.isInteger(payload.delayMs) && payload.delayMs > 0 && payload.delayMs <= MAX_DELAY_MS
      ? payload.delayMs
      : 0
    if (delayMs <= 0) {
      sendNow()
      return
    }
    const timer = setTimeout(() => {
      activeTimers.delete(timer)
      sendNow()
    }, delayMs)
    timer.unref?.()
    activeTimers.add(timer)
  })

  ctx.effect(() => () => {
    closed = true
    lifecycle.dispose()
    life.abort(new Error('bark-notify unloading'))
    for (const timer of activeTimers) clearTimeout(timer)
    activeTimers.clear()
    attentionPending.clear()
    acpPending.clear()
    herdrPending.clear()
  }, 'bark-notify: lifetime')

  ctx.inject(['webServer', 'connection'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: STATE_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        sendJson(res, 200, await state())
      },
    }), `bark-notify: GET ${STATE_PATH}`)

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: SET_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        const normalizedBody = isRecord(body) && body.delegatedToEventRouter === undefined
          ? { ...body, delegatedToEventRouter: settings.delegatedToEventRouter }
          : body
        const parsed = parseSettings(normalizedBody)
        if (parsed.error !== undefined) return sendJson(res, 400, { message: parsed.error })

        const entry = ctx.fiber.entry
        const editor = ctx.get('configEditor')
        if (entry === undefined || editor === undefined) {
          return sendJson(res, 500, { message: 'configuration cannot be saved in this profile' })
        }

        let prevRecord = null
        let credentialMutated = false
        const credentials = ctx.get?.('credentials')
        if (parsed.clearKey || parsed.deviceKey !== undefined) {
          if (!credentials) {
            return sendJson(res, 500, { message: 'credentials service is unavailable in this profile' })
          }
          try { prevRecord = await credentials.readRecord(CREDENTIAL_KEY) } catch {}
          try {
            if (parsed.clearKey) {
              await credentials.deleteRecord(CREDENTIAL_KEY)
              credentialMutated = true
            } else if (parsed.deviceKey !== undefined) {
              await credentials.modifyRecord(CREDENTIAL_KEY, async () => ({
                kind: 'grant',
                payload: { key: parsed.deviceKey },
              }))
              credentialMutated = true
            }
          } catch (error) {
            return sendJson(res, 500, { message: `failed to update credential: ${error?.message ?? error}` })
          }
        }

        const confirmed = await state(parsed.value)
        try {
          await editor.edit(entry, current => ({ ...current, ...parsed.value }))
        } catch (error) {
          if (credentialMutated && credentials) {
            try {
              if (prevRecord) await credentials.modifyRecord(CREDENTIAL_KEY, async () => prevRecord)
              else await credentials.deleteRecord(CREDENTIAL_KEY)
            } catch {}
          }
          ctx.logger?.warn?.(`bark-notify: failed to save settings: ${error?.message ?? error}`)
          return sendJson(res, 409, { message: String(error?.message ?? error) })
        }
        exportConfigMirror(parsed.value)
        sendJson(res, 200, confirmed)
      },
    }), `bark-notify: POST ${SET_PATH}`)

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: TEST_PATH,
      handler: async (req, res, peer) => {
        if (!admitOwner(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = {}
        if (raw.trim() !== '') {
          try { body = JSON.parse(raw) } catch { return sendJson(res, 400, { message: 'invalid JSON body' }) }
        }
        const parsed = parseSettings({ ...settings, ...(isRecord(body) ? body : {}) })
        if (parsed.error !== undefined) return sendJson(res, 400, { message: parsed.error })
        try {
          await pushBark(
            { title: '[DSH] 测试通知', content: 'Bark 通知已连接，Agent 等待你确认时会推送到这里' },
            parsed.value,
            parsed.deviceKey ?? '',
            { event: 'test' },
          )
          sendJson(res, 200, { ok: true })
        } catch (error) {
          sendJson(res, 502, { message: error?.message ?? 'Bark request failed' })
        }
      },
    }), `bark-notify: POST ${TEST_PATH}`)
  })
}
