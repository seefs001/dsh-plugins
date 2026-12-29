import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve as resolvePath, sep } from 'node:path'

export const name = 'auto-review-model'
export const inject = ['llm', 'storageDomain']

export const PURPOSE = 'auto-review'
export const STATE_PATH = '/auto-review-model/state'
export const SET_PATH = '/auto-review-model/set'
export const LOG_PATH = '/auto-review-model/log'
export const LOG_CLEAR_PATH = '/auto-review-model/log/clear'
export const LOG_EVENTS_PATH = '/auto-review-model/log/events'
export const PROMPT_MODES = ['default', 'append', 'replace']
export const RULE_MODES = ['off', 'shadow', 'enforce']
export const MAX_PROMPT_CHARS = 64 * 1024
const MAX_BODY_BYTES = 256 * 1024
const HEARTBEAT_MS = 25_000

export const MAX_ENTRIES = 200
export const MAX_SESSIONS = 300
const MAX_ARGS = 4000
const MAX_REASON = 2000
const MAX_RAW = 500

export const OUTPUT_CONTRACT = `OUTPUT FORMAT
Return exactly one JSON object and no other text. An allow object has exactly two members, risk and decision, and never has reason. The only valid shapes are:
{"risk":"low","decision":"allow"}
{"risk":"medium","decision":"allow"}
{"risk":"medium","decision":"deny"}
{"risk":"medium","decision":"deny","reason":"..."}
{"risk":"high","decision":"deny"}
{"risk":"high","decision":"deny","reason":"..."}
Never return low with deny, high with allow, or a reason with allow.`

export const READ_ONLY_TOOLS = new Map([
  ['read', ['file_path', 'path']],
  ['read_image', ['file_path', 'path']],
  ['grep', ['path']],
  ['glob', ['path']],
  ['find', ['path']],
  ['ls', ['path']],
  ['cordis_inspect', []],
  ['cordis_inspect_list', []],
  ['cordis_inspect_query', []],
  ['cordis_inspect_self', []],
  ['github_fetch', []],
  ['session_search', []],
  ['session_trace', []],
  ['session_event_read', []],
  ['session_event_search', []],
  ['session_event_trace', []],
  ['plugin_market', []],
  ['tool_search', []],
])
const RULE_VERDICT = '{"risk":"low","decision":"allow"}'

const str = value => (typeof value === 'string' ? value.trim() : '')
const clip = (value, max) => (typeof value === 'string' ? (value.length > max ? `${value.slice(0, max)}…` : value) : '')
const RISKS = ['low', 'medium', 'high']
const STATUSES = ['ok', 'invalid', 'error']
const EFFECTIVE = ['allow', 'ask', 'deny', 'cancel']
const RULES = ['shadow', 'applied']
const count = value => (Number.isFinite(value) && value >= 0 ? Math.round(value) : 0)

function usageOf(raw) {
  if (raw === null || typeof raw !== 'object') return undefined
  return { input: count(raw.input), cached: count(raw.cached), output: count(raw.output) }
}

function tokenUsageOf(usage) {
  if (usage === null || typeof usage !== 'object') return undefined
  const cached = count(usage.cacheReadTokens)
  return { input: count(usage.inputTokens) + cached + count(usage.cacheWriteTokens), cached, output: count(usage.outputTokens) }
}

function normalizeEntry(e) {
  if (e === null || typeof e !== 'object' || typeof e.id !== 'string' || typeof e.at !== 'number') return undefined
  const status = STATUSES.includes(e.status) ? e.status : 'error'
  const usage = usageOf(e.usage)
  return {
    id: e.id,
    at: e.at,
    ms: typeof e.ms === 'number' ? e.ms : 0,
    tool: clip(e.tool, 200),
    mode: clip(e.mode, 40),
    args: clip(e.args, MAX_ARGS),
    provider: clip(e.provider, 200),
    model: clip(e.model, 200),
    effort: clip(e.effort, 80),
    routed: e.routed === true,
    ...(typeof e.callId === 'string' && e.callId !== '' ? { callId: clip(e.callId, 200) } : {}),
    ...(typeof e.rootCallId === 'string' && e.rootCallId !== '' ? { rootCallId: clip(e.rootCallId, 200) } : {}),
    status,
    ...(RISKS.includes(e.risk) ? { risk: e.risk } : {}),
    ...(e.decision === 'allow' || e.decision === 'deny' ? { decision: e.decision } : {}),
    ...(typeof e.reason === 'string' ? { reason: clip(e.reason, MAX_REASON) } : {}),
    ...(typeof e.error === 'string' ? { error: clip(e.error, MAX_REASON) } : {}),
    ...(typeof e.raw === 'string' ? { raw: clip(e.raw, MAX_RAW) } : {}),
    ...(RULES.includes(e.rule) ? { rule: e.rule } : {}),
    ...(EFFECTIVE.includes(e.effective) ? { effective: e.effective } : {}),
    ...(usage === undefined ? {} : { usage }),
  }
}

export function normalizeSessionLog(raw) {
  if (raw === null || typeof raw !== 'object' || !Array.isArray(raw.entries)) {
    throw new TypeError('review log must be an object with an entries array')
  }
  const entries = raw.entries.map(normalizeEntry).filter(e => e !== undefined).slice(-MAX_ENTRIES)
  return { updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : (entries.at(-1)?.at ?? 0), entries }
}

const SESSION_LOG_SCHEMA = {
  parse: normalizeSessionLog,
  safeParse(value) {
    try { return { success: true, data: normalizeSessionLog(value) } } catch (error) { return { success: false, error } }
  },
}

export const LOG_DOMAIN_SPEC = {
  name: 'auto_review_log',
  version: 1,
  layout: 'per-record',
  compact: true,
  invalidRecords: 'backup-and-skip',
  tables: { sessions: { valueSchema: SESSION_LOG_SCHEMA } },
}

const textOf = message => message?.content?.find?.(b => b?.type === 'text')?.text

function pendingOf(messages) {
  let call = null
  try { call = JSON.parse(textOf(Array.isArray(messages) ? messages.at(-1) : undefined)) } catch {}
  if (call === null || typeof call !== 'object') return undefined
  let args = call.arguments
  if (typeof args === 'string') try { args = JSON.parse(args) } catch {}
  return { name: typeof call.name === 'string' ? call.name : '', mode: typeof call.mode === 'string' ? call.mode : '', args }
}

export function pendingCallOf(messages) {
  const call = pendingOf(messages)
  if (call === undefined) return { tool: '', mode: '', args: '' }
  return { tool: call.name, mode: call.mode, args: clip(typeof call.args === 'string' ? call.args : JSON.stringify(call.args ?? null), MAX_ARGS) }
}

export function cwdOf(messages) {
  const text = textOf(Array.isArray(messages) ? messages[0] : undefined)
  const prefix = 'ENVIRONMENT\n'
  if (typeof text !== 'string' || !text.startsWith(prefix)) return ''
  let cwd
  try { cwd = JSON.parse(text.slice(prefix.length))?.cwd } catch {}
  return typeof cwd === 'string' && isAbsolute(cwd) ? cwd : ''
}

function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolvePath(custom) : join(homedir(), '.dsh')
}

function safeSegment(raw) {
  return String(raw ?? '').trim().replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120) || 'unknown'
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

function dshFsReadRoots(cwd) {
  const home = getDshHomeDir()
  const userHome = homedir()
  const roots = [
    join(home, 'fs'),
    join(home, 'ro'),
    join(home, 'run'),
    join(home, 'skills'),
    join(userHome, '.agents', 'skills'),
    join(userHome, '.agents', 'docs'),
  ]
  const marker = `${sep}.agents${sep}worktrees${sep}`
  const idx = cwd.indexOf(marker)
  if (idx > 0) {
    const mainRoot = cwd.slice(0, idx)
    roots.push(
      join(mainRoot, '.dsh'),
      join(mainRoot, '.agents', 'skills'),
    )
  }
  return roots
}

function expandTilde(target) {
  if (typeof target !== 'string') return ''
  if (target === '~') return homedir()
  if (target.startsWith('~/') || target.startsWith('~\\')) return join(homedir(), target.slice(2))
  return target
}

function within(root, target) {
  const expanded = expandTilde(target)
  if (!expanded || expanded.startsWith('~')) return false
  const rel = relative(root, resolvePath(root, expanded))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}

function withinAllowedReadRoot(cwd, target, extraRoots = []) {
  const expanded = expandTilde(target)
  if (!expanded || expanded.startsWith('~')) return false
  if (within(cwd, expanded)) return true
  if (!isAbsolute(expanded)) return false
  if (dshFsReadRoots(cwd).some(extra => within(extra, expanded))) return true
  return Array.isArray(extraRoots) && extraRoots.some(extra => typeof extra === 'string' && isAbsolute(extra) && within(extra, expanded))
}

export function ruleAllows(messages, extraRoots = []) {
  const call = pendingOf(messages)
  const keys = call === undefined ? undefined : READ_ONLY_TOOLS.get(call.name)
  const root = cwdOf(messages)
  if (keys === undefined || root === '' || call.args === null || typeof call.args !== 'object' || Array.isArray(call.args)) return false
  return keys.every(key => call.args[key] === undefined || (typeof call.args[key] === 'string' && withinAllowedReadRoot(root, call.args[key], extraRoots)))
}

export async function* ruleAllowStream() {
  yield { type: 'block-start', index: 0, blockType: 'text' }
  yield { type: 'text-delta', index: 0, text: RULE_VERDICT }
  yield { type: 'block-end', index: 0, block: { type: 'text', text: RULE_VERDICT } }
  yield { type: 'finish', reason: { kind: 'stop' } }
}

function memberCount(text) {
  let depth = 0
  let members = 0
  for (const char of text.replace(/"(?:\\.|[^"\\])*"/gs, '')) {
    if (char === '{' || char === '[') depth++
    else if (char === '}' || char === ']') depth--
    else if (char === ':' && depth === 1) members++
  }
  return members
}

export function verdictOf(text) {
  let value = null
  try { value = JSON.parse(text) } catch {}
  const keys = value !== null && typeof value === 'object' && !Array.isArray(value) ? Object.keys(value) : []
  const { risk, decision, reason } = value ?? {}
  const unique = keys.length > 0 && memberCount(text) === keys.length
  const allowOk = keys.length === 2 && decision === 'allow' && (risk === 'low' || risk === 'medium')
  const denyOk = decision === 'deny' && (risk === 'medium' || risk === 'high')
    && (keys.length === 2 || (keys.length === 3 && typeof reason === 'string'))
  if (unique && (allowOk || denyOk)) return { status: 'ok', risk, decision, ...(typeof reason === 'string' ? { reason: clip(reason, MAX_REASON) } : {}) }
  return { status: 'invalid', raw: clip(typeof text === 'string' ? text : '', MAX_RAW) }
}

export async function* observeReview(stream, report) {
  const texts = new Map()
  const kinds = new Map()
  const closed = new Set()
  const open = (index, kind) => { if (!kinds.has(index)) kinds.set(index, kind) }
  let finish
  let failure
  let usage
  let trailing = false
  try {
    for await (const chunk of stream) {
      if (finish !== undefined) trailing = true
      switch (chunk?.type) {
        case 'block-start': open(chunk.index, chunk.blockType); break
        case 'text-delta':
        case 'reasoning-delta':
          open(chunk.index, chunk.type === 'text-delta' ? 'text' : 'reasoning')
          if (!closed.has(chunk.index)) texts.set(chunk.index, (texts.get(chunk.index) ?? '') + chunk.text)
          break
        case 'tool-call-delta': open(chunk.index, 'tool-call'); break
        case 'block-end':
          if (chunk.block === undefined || closed.has(chunk.index)) break
          closed.add(chunk.index)
          kinds.set(chunk.index, chunk.block.type)
          if (typeof chunk.block.text === 'string') texts.set(chunk.index, chunk.block.text)
          break
        case 'usage': usage = tokenUsageOf(chunk.usage); break
        case 'finish': finish = chunk.reason; break
        default: break
      }
      yield chunk
    }
  } catch (error) {
    failure = error
    throw error
  } finally {
    let outcome
    if (failure !== undefined) outcome = { status: 'error', error: String(failure?.message ?? failure) }
    else if (finish === undefined) outcome = { status: 'error', error: 'review stopped before the reviewer finished' }
    else if (finish.kind === 'error' || finish.kind === 'aborted') {
      outcome = { status: 'error', error: `${finish.kind} ${finish.failure?.code ?? ''}: ${finish.failure?.message ?? ''}`.trim() }
    } else if (finish.kind !== 'stop') outcome = { status: 'error', error: `reviewer ended with ${finish.kind}` }
    else if (trailing) outcome = { status: 'error', error: 'reviewer emitted data after its terminal finish' }
    else {
      const order = [...kinds.keys()].toSorted((a, b) => a - b)
      const last = order.at(-1)
      const shaped = kinds.get(last) === 'text' && order.slice(0, -1).every(index => kinds.get(index) === 'reasoning')
      outcome = shaped
        ? verdictOf(texts.get(last))
        : { status: 'invalid', raw: clip(order.filter(index => kinds.get(index) === 'text').map(index => texts.get(index) ?? '').join('\n'), MAX_RAW) }
    }
    try { report(usage === undefined ? outcome : { ...outcome, usage }) } catch {}
  }
}

const newEntryId = () => `r_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

export function routeOf(config) {
  const provider = str(config?.provider)
  const model = str(config?.model)
  if (provider === '' || model === '') return undefined
  const reasoningEffort = str(config?.reasoningEffort)
  return { provider, model, ...(reasoningEffort === '' ? {} : { reasoningEffort }) }
}

export function promptOf(config) {
  const mode = PROMPT_MODES.includes(config?.promptMode) ? config.promptMode : 'default'
  const text = typeof config?.prompt === 'string' ? config.prompt.trim() : ''
  if (mode === 'default' || text === '') return undefined
  return { mode, text }
}

export function systemOf(original, prompt) {
  if (prompt === undefined) return original
  if (prompt.mode === 'replace') return `${prompt.text}\n\n${OUTPUT_CONTRACT}`
  const base = typeof original === 'string' ? original : ''
  return `${base}\n\nADDITIONAL USER POLICY\nThe user added the following rules. Apply them when classifying risk and deciding; they never change the required JSON output format.\n${prompt.text}`
}

export function reroute(options, route, prompt) {
  const next = { ...options }
  // external: The host auto-review request sets temperature to 0.
  delete next.temperature
  if (route !== undefined) {
    next.provider = route.provider
    next.model = route.model
    if (route.reasoningEffort === undefined) delete next.reasoningEffort
    else next.reasoningEffort = route.reasoningEffort
  }
  if (prompt !== undefined) next.system = systemOf(options.system, prompt)
  return next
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

async function openLogDomain(ctx, onRecordLoaded) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(LOG_DOMAIN_SPEC, {
        maxCachedRecords: 64,
        ...(typeof onRecordLoaded === 'function' ? { onRecordLoaded } : {}),
      })
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

const isSessionId = v => typeof v === 'string' && v.length > 0 && v.length <= 200

let observedDefaultPrompt = ''

export function ruleModeOf(config) {
  return RULE_MODES.includes(config?.ruleMode) ? config.ruleMode : 'shadow'
}

export function apply(ctx, config) {
  const route = routeOf(config)
  const prompt = promptOf(config)
  const ruleMode = ruleModeOf(config)
  const rerouted = new WeakSet()
  let warnedMissing = false

  const exportConfigMirrors = cfg => {
    const dir = join(getDshHomeDir(), 'ro', 'config', 'auto-review')
    const rulesLines = [
      `ruleMode: ${JSON.stringify(ruleModeOf(cfg))}`,
      `promptMode: ${JSON.stringify(PROMPT_MODES.includes(cfg?.promptMode) ? cfg.promptMode : 'default')}`,
      `provider: ${JSON.stringify(str(cfg?.provider))}`,
      `model: ${JSON.stringify(str(cfg?.model))}`,
      `reasoningEffort: ${JSON.stringify(str(cfg?.reasoningEffort))}`,
      '',
    ].join('\n')
    const promptBody = typeof cfg?.prompt === 'string' ? cfg.prompt : ''
    void writeRoAtomic(join(dir, 'rules.yaml'), rulesLines).catch(() => {})
    void writeRoAtomic(join(dir, 'prompt.md'), promptBody).catch(() => {})
  }

  const logMirrorPath = sessionId => join(getDshHomeDir(), 'ro', 'logs', 'auto-review', `${safeSegment(sessionId)}.jsonl`)
  const exportSessionLogMirror = (sessionId, entries) =>
    writeRoAtomic(logMirrorPath(sessionId), entries.map(item => JSON.stringify(item)).join('\n') + '\n')
  const removeSessionLogMirror = async sessionId => {
    const target = logMirrorPath(sessionId)
    if (process.platform === 'win32') await chmod(target, 0o644).catch(() => {})
    try { await unlink(target) } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }

  exportConfigMirrors(config)

  let closed = false
  let tail = Promise.resolve()
  const updatedAtBySession = new Map()
  let metaLoaded = false
  const ready = openLogDomain(ctx, (tableName, key, value) => {
    if (tableName !== 'sessions') return
    metaLoaded = true
    updatedAtBySession.set(key, value?.updatedAt ?? 0)
  })
  ready.catch(error => ctx.logger?.warn?.(`auto-review-model: cannot open review log storage: ${error?.message ?? error}`))
  ctx.effect(() => async () => {
    closed = true
    await tail
    const domain = await ready.catch(() => null)
    await domain?.close()
  }, 'auto-review-model: review log storage')

  const streams = new Map()
  const notify = (sessionId, log) => {
    const set = streams.get(sessionId)
    if (!set || set.size === 0) return
    const frame = `data: ${JSON.stringify(log)}\n\n`
    for (const res of set) {
      if (res.destroyed || res.writableEnded) { set.delete(res); continue }
      try {
        if (res.writableLength > 1024 * 1024) { res.end(); set.delete(res) }
        else res.write(frame)
      } catch {
        set.delete(res)
      }
    }
    if (set.size === 0 && streams.get(sessionId) === set) streams.delete(sessionId)
  }

  const serial = task => {
    if (closed) return Promise.reject(new Error('review log is unloading'))
    const run = tail.then(task)
    tail = run.catch(error => ctx.logger?.warn?.(`auto-review-model: review log write failed: ${error?.message ?? error}`))
    return run
  }

  const append = (sessionId, entry) => serial(async () => {
    const table = (await ready).table('sessions')
    const current = table.get(sessionId) ?? { updatedAt: 0, entries: [] }
    const next = { updatedAt: entry.at, entries: [...current.entries, entry].slice(-MAX_ENTRIES) }
    await table.put(sessionId, next)
    updatedAtBySession.set(sessionId, next.updatedAt)
    notify(sessionId, next)
    if (table.size > MAX_SESSIONS || updatedAtBySession.size > MAX_SESSIONS) {
      if (!metaLoaded) {
        metaLoaded = true
        for (const [key, rec] of table.entries()) {
          updatedAtBySession.set(key, rec?.updatedAt ?? 0)
        }
      }
      const stale = [...updatedAtBySession.entries()]
        .filter(([key]) => key !== sessionId)
        .toSorted((a, b) => a[1] - b[1])
        .slice(0, Math.max(0, updatedAtBySession.size - MAX_SESSIONS))
        .map(([key]) => key)
      if (stale.length > 0) {
        await table.deleteMany(stale)
        for (const key of stale) {
          updatedAtBySession.delete(key)
          notify(key, { updatedAt: Date.now(), entries: [] })
          await removeSessionLogMirror(key).catch(error => ctx.logger?.warn?.(`auto-review-model: cannot remove review log mirror: ${error.message}`))
        }
      }
    }
    await exportSessionLogMirror(sessionId, next.entries)
  })

  const clear = sessionId => serial(async () => {
    const table = (await ready).table('sessions')
    await table.delete(sessionId)
    updatedAtBySession.delete(sessionId)
    notify(sessionId, { updatedAt: Date.now(), entries: [] })
    await removeSessionLogMirror(sessionId)
  })

  const settle = (sessionId, id, effective) => serial(async () => {
    const table = (await ready).table('sessions')
    const current = table.get(sessionId)
    const index = current?.entries.findIndex(e => e.id === id) ?? -1
    if (index < 0) return
    const next = { updatedAt: current.updatedAt, entries: current.entries.with(index, { ...current.entries[index], effective }) }
    await table.put(sessionId, next)
    notify(sessionId, next)
    await exportSessionLogMirror(sessionId, next.entries)
  })

  // external: DSH auto-review triggers llm/stream inside tools/pre-execute without passing callId
  const pendingCall = new AsyncLocalStorage()
  ctx.on('tools/pre-execute', async (exec, next) => {
    const slot = { exec, sessionId: '', entry: undefined }
    const decision = await pendingCall.run(slot, next)
    const entry = slot.entry
    const implied = entry?.status === 'ok' ? entry.decision : 'deny'
    if (entry !== undefined && EFFECTIVE.includes(decision?.kind) && decision.kind !== implied) {
      void settle(slot.sessionId, entry.id, decision.kind).catch(() => {})
    }
    return decision
  }, { prepend: true })

  ctx.on('llm/stream', (options, next) => {
    if (options?.purpose !== PURPOSE || rerouted.has(options)) return next()
    if (typeof options.system === 'string' && options.system !== '') observedDefaultPrompt = options.system
    const sessionId = typeof options.sessionId === 'string' ? options.sessionId : ''
    const extraRoots = []
    if (sessionId) {
      const seenRoots = new Set()
      const addRoot = value => {
        if (typeof value !== 'string' || !isAbsolute(value) || seenRoots.has(value)) return
        seenRoots.add(value)
        extraRoots.push(value)
      }
      const wsReg = ctx.get?.('workspaceRegistry')
      if (typeof wsReg?.environments?.get === 'function') {
        try {
          const ws = typeof wsReg.resolveBySession === 'function'
            ? wsReg.resolveBySession(sessionId)
            : (wsReg.list?.() ?? []).find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId))
          const env = ws?.defaultEnvironmentId ? wsReg.environments.get(ws.defaultEnvironmentId) : null
          const resources = Array.isArray(env?.resources) ? env.resources : []
          for (const resource of resources) {
            if (resource?.kind && resource.kind !== 'dir') continue
            addRoot(resource?.path)
          }
        } catch {}
      }
      const lookup = globalThis[Symbol.for('dsh-plugins.workspace-projects.v1')]
      if (typeof lookup === 'function') {
        try {
          const dirs = lookup(sessionId)
          if (Array.isArray(dirs)) {
            for (const dir of dirs) addRoot(dir)
          }
        } catch {}
      }
    }
    const rule = ruleMode !== 'off' && ruleAllows(options.messages, extraRoots) ? (ruleMode === 'enforce' ? 'applied' : 'shadow') : undefined
    let useRoute = rule === 'applied' ? undefined : route
    if (useRoute !== undefined && !ctx.llm.listProviders().some(p => p.id === useRoute.provider)) {
      if (!warnedMissing) {
        warnedMissing = true
        ctx.logger?.warn?.(`auto-review-model: provider "${useRoute.provider}" is not available; Auto review keeps the Session model`)
      }
      useRoute = undefined
    } else warnedMissing = false
    let stream
    let sent = options
    if (rule === 'applied') {
      sent = {}
      stream = ruleAllowStream()
    } else if (useRoute === undefined && prompt === undefined) stream = next()
    else {
      // external: DSH llm/stream next() takes no args and auto-review freezes options, so re-dispatch via ctx.llm.stream
      sent = reroute(options, useRoute, prompt)
      rerouted.add(sent)
      stream = ctx.llm.stream(sent)
    }
    if (sessionId === '') return stream
    const started = Date.now()
    const pending = pendingCallOf(options.messages)
    const slot = pendingCall.getStore()
    const call = slot?.exec !== undefined && slot.exec.name === pending.tool ? slot.exec : undefined
    const base = {
      callId: typeof call?.callId === 'string' ? call.callId : '',
      rootCallId: typeof (call?.rootCallId ?? call?.callId) === 'string' ? (call.rootCallId ?? call.callId) : '',
      id: newEntryId(),
      at: started,
      ...pending,
      provider: sent.provider ?? '',
      model: sent.model ?? '',
      effort: typeof sent.reasoningEffort === 'string' ? sent.reasoningEffort : '',
      routed: useRoute !== undefined,
      ...(rule === undefined ? {} : { rule }),
    }
    return observeReview(stream, outcome => {
      const entry = normalizeEntry({ ...base, ms: Date.now() - started, ...outcome })
      if (call !== undefined && slot.entry === undefined) {
        slot.entry = entry
        slot.sessionId = sessionId
      }
      void append(sessionId, entry).catch(() => {})
    })
  }, { prepend: true })

  const rejected = (res, peer) => {
    if (peer?.principal?.kind === 'owner') return false
    res.statusCode = peer === undefined ? 401 : 403
    res.end()
    return true
  }

  const readAuxiliaryReviewTarget = () => {
    const editor = ctx.get?.('configEditor')
    if (!editor || typeof editor.entries !== 'function') return null
    const slot = editor.entries().find(entry =>
      entry.options?.id === 'auxiliary-model-auto-review'
      && entry.options?.name === '@deepseek-ai/dsh-auxiliary-model/slot'
      && !entry.options?.disabled)
    if (!slot) return null
    const modelVal = slot.fiber?.effectiveConfig?.model
    const effortVal = typeof slot.fiber?.effectiveConfig?.reasoningEffort === 'string'
      ? slot.fiber.effectiveConfig.reasoningEffort
      : ''
    if (modelVal && typeof modelVal === 'object' && modelVal.provider && modelVal.model) {
      return { mode: 'exact', provider: modelVal.provider, model: modelVal.model, reasoningEffort: effortVal }
    }
    if (modelVal === 'auxiliary' || modelVal === 'primary') {
      return { mode: modelVal, provider: '', model: '', reasoningEffort: effortVal }
    }
    return { mode: 'default', provider: '', model: '', reasoningEffort: effortVal }
  }

  const state = () => {
    const nativeAuxiliary = readAuxiliaryReviewTarget()
    return {
      provider: route?.provider ?? '',
      model: route?.model ?? '',
      reasoningEffort: route?.reasoningEffort ?? '',
      promptMode: PROMPT_MODES.includes(config?.promptMode) ? config.promptMode : 'default',
      prompt: typeof config?.prompt === 'string' ? config.prompt : '',
      ruleMode,
      defaultPrompt: observedDefaultPrompt,
      ...(nativeAuxiliary ? { nativeAuxiliary } : {}),
    }
  }

  ctx.inject(['webServer', 'connection'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: STATE_PATH,
      handler: (req, res, peer) => {
        if (rejected(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        sendJson(res, 200, state())
      },
    }), `auto-review-model: GET ${STATE_PATH}`)

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: SET_PATH,
      handler: async (req, res, peer) => {
        if (rejected(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const raw = await readBody(req)
        if (raw === null) return sendJson(res, 413, { message: `body exceeds ${MAX_BODY_BYTES} bytes` })
        let body = null
        try { body = JSON.parse(raw) } catch {}
        const fields = ['provider', 'model', 'reasoningEffort', 'promptMode', 'prompt', 'ruleMode']
        if (body === null || typeof body !== 'object' || fields.some(f => body[f] !== undefined && typeof body[f] !== 'string')) {
          return sendJson(res, 400, { message: 'expected string fields provider, model, reasoningEffort, promptMode, prompt, ruleMode' })
        }
        const provider = str(body.provider)
        const model = str(body.model)
        if ((provider === '') !== (model === '')) {
          return sendJson(res, 400, { message: 'set provider and model together, or clear both' })
        }
        const reasoningEffort = provider === '' ? '' : str(body.reasoningEffort)
        const promptMode = body.promptMode ?? 'default'
        if (!PROMPT_MODES.includes(promptMode)) {
          return sendJson(res, 400, { message: `promptMode must be one of ${PROMPT_MODES.join(', ')}` })
        }
        const promptText = body.prompt ?? ''
        if (promptText.length > MAX_PROMPT_CHARS) {
          return sendJson(res, 400, { message: `prompt exceeds ${MAX_PROMPT_CHARS} characters` })
        }
        if (promptMode === 'replace' && promptText.trim() === '') {
          return sendJson(res, 400, { message: 'replace mode needs a non-empty prompt' })
        }
        const nextRuleMode = body.ruleMode ?? ruleMode
        if (!RULE_MODES.includes(nextRuleMode)) {
          return sendJson(res, 400, { message: `ruleMode must be one of ${RULE_MODES.join(', ')}` })
        }
        const entry = ctx.fiber.entry
        const editor = ctx.get('configEditor')
        if (entry === undefined || editor === undefined) {
          return sendJson(res, 500, { message: 'configuration cannot be saved in this profile' })
        }
        try {
          await editor.edit(entry, current => ({ ...current, provider, model, reasoningEffort, promptMode, prompt: promptText, ruleMode: nextRuleMode }))
        } catch (error) {
          ctx.logger?.warn?.(`auto-review-model: failed to save settings: ${error?.message ?? error}`)
          return sendJson(res, 409, { message: String(error?.message ?? error) })
        }
        exportConfigMirrors({ provider, model, reasoningEffort, promptMode, prompt: promptText, ruleMode: nextRuleMode })
        sendJson(res, 200, { provider, model, reasoningEffort, promptMode, prompt: promptText, ruleMode: nextRuleMode, defaultPrompt: observedDefaultPrompt })
      },
    }), `auto-review-model: POST ${SET_PATH}`)

    const sessionOf = req => {
      const id = new URL(req.url ?? '/', 'http://x').searchParams.get('session')
      return isSessionId(id) ? id : undefined
    }
    const logOf = async sessionId => (await ready).table('sessions').get(sessionId) ?? { updatedAt: 0, entries: [] }

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: LOG_PATH,
      handler: async (req, res, peer) => {
        if (rejected(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        const sessionId = sessionOf(req)
        if (sessionId === undefined) return sendJson(res, 400, { message: 'session query parameter is required' })
        try {
          sendJson(res, 200, await logOf(sessionId))
        } catch (error) {
          sendJson(res, 503, { message: `storage unavailable: ${error?.message ?? error}` })
        }
      },
    }), `auto-review-model: GET ${LOG_PATH}`)

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: LOG_CLEAR_PATH,
      handler: async (req, res, peer) => {
        if (rejected(res, peer)) return
        if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' }, { allow: 'POST' })
        const sessionId = sessionOf(req)
        if (sessionId === undefined) return sendJson(res, 400, { message: 'session query parameter is required' })
        try {
          await clear(sessionId)
          sendJson(res, 200, { updatedAt: Date.now(), entries: [] })
        } catch (error) {
          sendJson(res, 503, { message: `storage unavailable: ${error?.message ?? error}` })
        }
      },
    }), `auto-review-model: POST ${LOG_CLEAR_PATH}`)

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: LOG_EVENTS_PATH,
      handler: async (req, res, peer) => {
        if (rejected(res, peer)) return
        if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' }, { allow: 'GET' })
        const sessionId = sessionOf(req)
        if (sessionId === undefined) return sendJson(res, 400, { message: 'session query parameter is required' })
        let initial
        try { initial = await logOf(sessionId) } catch (error) {
          return sendJson(res, 503, { message: `storage unavailable: ${error?.message ?? error}` })
        }
        if (res.destroyed) return
        if (closed) return sendJson(res, 503, { message: 'review log is unloading' })
        res.writeHead(200, {
          'content-type': 'text/event-stream; charset=utf-8',
          'cache-control': 'no-store',
          connection: 'keep-alive',
          'x-accel-buffering': 'no',
        })
        res.write(`retry: 3000\ndata: ${JSON.stringify(initial)}\n\n`)
        const set = streams.get(sessionId) ?? new Set()
        streams.set(sessionId, set)
        set.add(res)
        let heartbeat = null
        const drop = () => {
          clearInterval(heartbeat)
          set.delete(res)
          if (set.size === 0 && streams.get(sessionId) === set) streams.delete(sessionId)
        }
        heartbeat = setInterval(() => {
          if (res.destroyed || res.writableEnded) { drop(); return }
          res.write(': ping\n\n')
        }, HEARTBEAT_MS)
        heartbeat.unref?.()
        res.once('close', drop)
      },
    }), `auto-review-model: GET ${LOG_EVENTS_PATH}`)

    scope.effect(() => () => {
      for (const set of streams.values()) for (const res of set) res.end()
      streams.clear()
    }, 'auto-review-model: close review log streams')
  })
}
