import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { HubApi, registerApiTools, remoteMutationApproval } from './api.js'
import { Connector } from './connector.js'
import {
  bindCoreDaemonRegistry,
  bindCoreSeams,
  bindCoreSessionLifecycle,
  installCoreShellEnv,
  registerCorePaseoDshFs,
  registerCoreToolMiddleware,
  validatePaseoDshFsWrite,
} from './core-seams.js'
import { attachDshFsHostRuntime, safePathSegment } from './dsh-fs.js'
import { createPaseoFsStore } from './fs-store.js'
import {
  API_PATH,
  EVENTS_PATH,
  OP_PATH,
  RUNS_PATH,
  STATE_PATH,
  paginate,
  registerHttpRoutes,
  runStatus,
} from './http.js'
import { primeHostMachineKind } from './machine.js'
import { Schema } from './runtime.js'
import { attachSessionLifecycleBus } from './session-lifecycle.js'
import {
  HUB_SERVER,
  formatError,
  resolveHubRunSessionId,
} from './shared.js'
import { DOMAIN_SPEC, Journal, RunSecretStore, RunStore, openDomain, runIdentity } from './store.js'

export {
  API_PATH,
  DOMAIN_SPEC,
  EVENTS_PATH,
  Journal,
  OP_PATH,
  RUNS_PATH,
  STATE_PATH,
  bindCoreDaemonRegistry,
  bindCoreSeams,
  bindCoreSessionLifecycle,
  installCoreShellEnv,
  paginate,
  registerCorePaseoDshFs,
  registerCoreToolMiddleware,
  resolveHubRunSessionId,
  runStatus,
  validatePaseoDshFsWrite,
}

export const name = 'paseo-hub'
export const inject = ['sessionController', 'modelController', 'agents', 'storageDomain', 'credentials', 'webServer', 'connection', 'tools', 'workspaceController', 'workspaceRegistry']
export const UNATTENDED_DENY_MESSAGE = 'This is an unattended Paseo Hub run with no person present to answer questions or approve tool permissions. Do not wait for input: proceed with a safe default, or rewrite the command so it runs without requiring approval (for example, avoid wildcard deletes or interactive prompts), and continue.'

export const Config = Schema.object({
  modes: Schema.dict(Schema.string()).default({})
    .description('Hub mode -> DSH permission preset. Empty exposes every configured preset under its own name.'),
  defaultMode: Schema.string().default('')
    .description('Fallback mode when a Hub agent omits agent.mode; empty uses the default permission preset.'),
  agentPreset: Schema.string().default('')
    .description('Agent preset for Hub sessions; empty uses the deployment default.'),
  sharedProjectPaths: Schema.array(Schema.string().min(1)).default([])
    .description('Absolute project directories to suggest to the connected Hub. Empty shares none; this does not restrict the run directory.'),
  listWorkspaces: Schema.boolean().default(true)
    .description('Add each Hub run directory to the sidebar workspace list.'),
  sessionUrlTemplate: Schema.string().default('')
    .description('Optional DSH Web session URL template containing {agentId} (e.g. https://dsh.example.com/#/session/{agentId}), advertised to Hub so run links open directly in DSH Web.'),
  autoDenyUnattended: Schema.boolean().default(true)
    .description('Reject approval prompts and answer user questions automatically in Hub runs and their subagents, since no person is present. Disable to wait for an answer in DSH Web instead.'),
})

export function unattendedAnswer(questions) {
  return {
    answers: (Array.isArray(questions) ? questions : []).map(question => question?.intent?.kind === 'approval'
      ? { id: question.id, selected: [question.intent.reject] }
      : { id: question.id, selected: [], custom: UNATTENDED_DENY_MESSAGE }),
  }
}

const SESSION_FACETS_BUS_KEY = Symbol.for('dsh-plugins.session-facets.v1')

function getSessionFacetsBus() {
  const existing = globalThis[SESSION_FACETS_BUS_KEY]
  if (existing && existing.version === 1) return existing
  const providers = new Map()
  const listeners = new Set()
  const notify = ns => { for (const fn of listeners) { try { fn(ns) } catch {} } }
  const created = {
    version: 1,
    registerProvider(provider) {
      providers.set(provider.namespace, provider)
      notify(provider.namespace)
      return () => {
        if (providers.get(provider.namespace) === provider) {
          providers.delete(provider.namespace)
          notify(provider.namespace)
        }
      }
    },
    listProviders: () => [...providers.values()],
    emitChange: notify,
    subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) },
  }
  globalThis[SESSION_FACETS_BUS_KEY] = created
  return created
}

const SUMMARY_MAX_CHARS = 280
const UNCONFIRMED_ITEM_MAX_CHARS = 160
const UNCONFIRMED_MAX_ITEMS = 8
const SENSITIVE_SUMMARY_KEY_RE = /(?:^|[_-])(?:secret|token|password|passwd|apikey|api_key|authorization|cookie|credential|private[_-]?key|signing[_-]?secret|bearer|device[_-]?key)$/iu
const SUMMARY_SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/giu,
  /\bBasic\s+[A-Za-z0-9+/=]{8,}/giu,
  /\bwhsec_[A-Za-z0-9._-]{8,}/gu,
  /\b(?:sk|pk|rk)-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,}/gu,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}/gu,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/gu,
  /\bxox[baprs]-[A-Za-z0-9-]{12,}/gu,
  /\bAIza[0-9A-Za-z_-]{24,}/gu,
  /\bAKIA[0-9A-Z]{16}\b/gu,
  /(https?:\/\/)([^:@/\s]+):([^@/\s]+)@/giu,
]

function pickNonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function pickCleanField(candidates, maxLen = 120) {
  for (const raw of candidates) {
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim().replace(/\s+/gu, ' ').slice(0, maxLen)
    }
  }
  return null
}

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

function redactWithScanner(text) {
  if (!hostCredentialScanner || !text) return text
  let out = ''
  let pos = 0
  while (hostCredentialScanner.find(text, pos)) {
    out += text.slice(pos, hostCredentialScanner.start) + '[redacted]'
    pos = hostCredentialScanner.end
  }
  return pos === 0 ? text : out + text.slice(pos)
}

function sanitizeSummaryText(raw, extraSecrets = [], maxLen = SUMMARY_MAX_CHARS) {
  if (typeof raw !== 'string') return ''
  let out = raw.replace(/\s+/gu, ' ').trim()
  if (!out) return ''
  for (const secret of extraSecrets) {
    if (typeof secret === 'string' && secret.length >= 4) {
      out = out.replaceAll(secret, '[redacted]')
    }
  }
  out = redactWithScanner(out)
  for (const pattern of SUMMARY_SECRET_PATTERNS) {
    if (pattern.source.includes('https?:')) {
      out = out.replace(pattern, '$1[redacted]:[redacted]@')
    } else {
      out = out.replace(pattern, '[redacted]')
    }
  }
  if (out.length <= maxLen) return out
  return `${out.slice(0, Math.max(0, maxLen - 1))}…`
}

function collectSessionSecrets(secrets, sessionId) {
  const entry = secrets?.getSync?.(sessionId)
  if (!entry || typeof entry !== 'object') return []
  const values = []
  for (const bucket of [entry.env, entry.hubHeaders]) {
    if (!bucket || typeof bucket !== 'object') continue
    for (const val of Object.values(bucket)) {
      if (typeof val === 'string' && val.length >= 6) values.push(val)
    }
  }
  return values
}

function extractLabelField(labels, keys) {
  if (!labels || typeof labels !== 'object') return null
  for (const key of keys) {
    const entry = labels[key]
    const hit = pickCleanField([
      typeof entry === 'string' ? entry : null,
      entry?.value,
      entry?.slug,
      entry?.name && entry.name !== key ? entry.name : null,
    ])
    if (hit) return hit
  }
  for (const [k, entry] of Object.entries(labels)) {
    const rawKey = typeof k === 'string' ? k.trim() : ''
    const entryName = typeof entry?.name === 'string' ? entry.name.trim() : ''
    for (const prefix of keys) {
      if (rawKey.startsWith(`${prefix}:`) || rawKey.startsWith(`${prefix}=`)) {
        const suffix = rawKey.slice(prefix.length + 1).trim()
        if (suffix) return suffix.slice(0, 120)
      }
      if (entryName.startsWith(`${prefix}:`) || entryName.startsWith(`${prefix}=`)) {
        const suffix = entryName.slice(prefix.length + 1).trim()
        if (suffix) return suffix.slice(0, 120)
      }
    }
  }
  return null
}

function extractRunProjectSlug(run) {
  if (!run || typeof run !== 'object') return null
  return pickCleanField([
    run.projectSlug,
    run.project?.slug,
    typeof run.project === 'string' ? run.project : null,
    run.metadata?.projectSlug,
    run.metadata?.project?.slug,
    typeof run.metadata?.project === 'string' ? run.metadata.project : null,
    run.config?.projectSlug,
    run.config?.project?.slug,
    typeof run.config?.project === 'string' ? run.config.project : null,
    run.config?.metadata?.projectSlug,
    run.config?.metadata?.project?.slug,
    typeof run.config?.metadata?.project === 'string' ? run.config.metadata.project : null,
    extractLabelField(run.labels, ['projectSlug', 'paseo.project', 'paseo:project', 'project']),
  ])
}

function extractRunTriggerInfo(run, meta = null) {
  const realTrigger = pickCleanField([
    run?.triggerSlug,
    typeof run?.trigger === 'string' ? run.trigger : null,
    run?.trigger?.slug,
    run?.trigger?.name,
    run?.configuredTriggerName,
    run?.triggerName,
    meta?.configuredTriggerName,
    run?.metadata?.triggerSlug,
    run?.metadata?.configuredTriggerName,
    typeof run?.metadata?.trigger === 'string' ? run.metadata.trigger : null,
    run?.metadata?.trigger?.slug,
    run?.metadata?.trigger?.name,
    run?.metadata?.triggerName,
    run?.config?.triggerSlug,
    run?.config?.configuredTriggerName,
    typeof run?.config?.trigger === 'string' ? run.config.trigger : null,
    run?.config?.trigger?.slug,
    run?.config?.trigger?.name,
    run?.config?.triggerName,
    run?.config?.metadata?.triggerSlug,
    run?.config?.metadata?.configuredTriggerName,
    typeof run?.config?.metadata?.trigger === 'string' ? run.config.metadata.trigger : null,
    run?.config?.metadata?.trigger?.slug,
    run?.config?.metadata?.trigger?.name,
    run?.config?.metadata?.triggerName,
    extractLabelField(run?.labels, ['triggerSlug', 'paseo.trigger', 'paseo:trigger', 'triggerName', 'trigger']),
  ])
  const fallback = pickNonEmptyString(run?.title) ?? pickNonEmptyString(run?.key) ?? ''
  const trigger = realTrigger ?? (fallback || null)
  const triggerName = realTrigger ?? fallback
  return { trigger, triggerName }
}

function extractTextBlocks(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

function tryParseJsonObject(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return null
  try {
    const parsed = JSON.parse(trimmed)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function redactCompactObject(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 2) return null
  if (Array.isArray(obj)) {
    return obj.slice(0, 6).map(item => (typeof item === 'object' && item !== null ? redactCompactObject(item, depth + 1) : item))
  }
  const out = {}
  let count = 0
  for (const [k, v] of Object.entries(obj)) {
    if (count >= 8) break
    if (SENSITIVE_SUMMARY_KEY_RE.test(k)) {
      out[k] = '[redacted]'
    } else if (typeof v === 'object' && v !== null) {
      out[k] = redactCompactObject(v, depth + 1)
    } else {
      out[k] = v
    }
    count += 1
  }
  return out
}

function extractFinishSummaryCandidate(payload) {
  if (typeof payload === 'string') return payload.trim()
  if (!payload || typeof payload !== 'object') return ''
  const direct = pickCleanField([
    payload.summary,
    payload.message,
    payload.reason,
    payload.output?.summary,
    payload.output?.message,
    payload.output?.reason,
    typeof payload.output?.result === 'string' ? payload.output.result : null,
    typeof payload.output === 'string' ? payload.output : null,
    typeof payload.result === 'string' ? payload.result : null,
  ], SUMMARY_MAX_CHARS * 2)
  if (direct) return direct
  const structured = payload.output && typeof payload.output === 'object'
    ? payload.output
    : (payload.result && typeof payload.result === 'object' ? payload.result : null)
  if (structured) {
    try {
      const compact = JSON.stringify(redactCompactObject(structured))
      if (compact && compact !== '{}' && compact !== '[]') return compact
    } catch {}
  }
  return ''
}

function normalizeUnconfirmedValue(raw, extraSecrets = []) {
  if (raw === true) return true
  if (raw === false || raw === null || raw === undefined) return false
  if (Array.isArray(raw)) {
    const items = []
    for (const item of raw) {
      if (items.length >= UNCONFIRMED_MAX_ITEMS) break
      const text = typeof item === 'string'
        ? item
        : pickCleanField([item?.summary, item?.message, item?.name, item?.key, item?.path, item?.id], UNCONFIRMED_ITEM_MAX_CHARS)
      const cleaned = sanitizeSummaryText(text ?? '', extraSecrets, UNCONFIRMED_ITEM_MAX_CHARS)
      if (cleaned) items.push(cleaned)
    }
    return items.length > 0 ? items : false
  }
  return false
}

function resolveUnconfirmedOutputs({ run, turnState, journal, meta, sessionId, settledByFinishTool, extraSecrets }) {
  for (const candidate of [turnState?.finishResult, turnState?.finishArgs]) {
    if (!candidate || typeof candidate !== 'object') continue
    if (Object.hasOwn(candidate, 'unconfirmedOutputs')) {
      return normalizeUnconfirmedValue(candidate.unconfirmedOutputs, extraSecrets)
    }
    if (candidate.confirmed === false || candidate.uncertain === true) return true
  }
  for (const raw of [run?.unconfirmedOutputs, run?.metadata?.unconfirmedOutputs, run?.config?.unconfirmedOutputs]) {
    if (raw !== undefined) {
      const norm = normalizeUnconfirmedValue(raw, extraSecrets)
      if (norm !== false) return norm
    }
  }
  if (meta && Object.hasOwn(meta, 'unconfirmedOutputs')) {
    const norm = normalizeUnconfirmedValue(meta.unconfirmedOutputs, extraSecrets)
    if (norm !== false) return norm
  }
  const collected = []
  const startedAt = turnState?.startedAt ?? null
  if (journal && typeof journal.list === 'function' && sessionId) {
    for (const entry of journal.list()) {
      if (entry?.sessionId !== sessionId) continue
      if (startedAt && typeof entry.at === 'string' && entry.at < startedAt) continue
      if (entry.detail && Object.hasOwn(entry.detail, 'unconfirmedOutputs')) {
        const norm = normalizeUnconfirmedValue(entry.detail.unconfirmedOutputs, extraSecrets)
        if (norm === true) return true
        if (Array.isArray(norm)) {
          for (const item of norm) {
            if (collected.length < UNCONFIRMED_MAX_ITEMS && !collected.includes(item)) collected.push(item)
          }
        }
      }
      if (!settledByFinishTool && entry.kind === 'run.auto-denied') {
        const cleaned = sanitizeSummaryText(entry.message ?? '', extraSecrets, UNCONFIRMED_ITEM_MAX_CHARS)
        if (cleaned && collected.length < UNCONFIRMED_MAX_ITEMS && !collected.includes(cleaned)) {
          collected.push(cleaned)
        }
      }
    }
  }
  if (!settledByFinishTool && Array.isArray(turnState?.autoDenied)) {
    for (const item of turnState.autoDenied) {
      const cleaned = sanitizeSummaryText(item, extraSecrets, UNCONFIRMED_ITEM_MAX_CHARS)
      if (cleaned && collected.length < UNCONFIRMED_MAX_ITEMS && !collected.includes(cleaned)) {
        collected.push(cleaned)
      }
    }
  }
  return collected.length > 0 ? collected : false
}

async function readRunJournalMeta(fsStore, runId) {
  if (!fsStore?.roRoot || typeof runId !== 'string' || !runId.trim()) return null
  try {
    const safeRunId = safePathSegment(runId, 'run')
    const metaPath = join(fsStore.roRoot, 'runs', safeRunId, 'meta.json')
    const raw = await readFile(metaPath, 'utf8')
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function describeRequest(kind, request) {
  const toolName = typeof request?.toolName === 'string' ? request.toolName : undefined
  const questions = Array.isArray(request?.questions) ? request.questions : []
  return kind === 'approval'
    ? { callId: request?.callId ?? null, toolName: toolName ?? null, reason: typeof request?.reason === 'string' ? request.reason : null }
    : { callId: request?.wait?.callId ?? null, questions: questions.map(question => String(question?.question ?? '').slice(0, 200)).slice(0, 10) }
}

function extractAttentionTitle(kind, request) {
  const firstQuestion = Array.isArray(request?.questions)
    ? request.questions.map(q => pickNonEmptyString(q?.question)).find(Boolean)
    : undefined
  const described = describeRequest(kind, request)
  const fallback = kind === 'approval'
    ? (pickNonEmptyString(described.toolName) ?? pickNonEmptyString(described.reason))
    : described.questions.find(q => typeof q === 'string' && q.trim())
  return pickNonEmptyString(request?.title)
    ?? pickNonEmptyString(request?.question)
    ?? firstQuestion
    ?? pickNonEmptyString(request?.toolName)
    ?? pickNonEmptyString(request?.name)
    ?? fallback
}

export function apply(ctx, config) {
  void primeHostMachineKind()
  const log = (level, msg) => ctx.logger?.[level]?.(`paseo-hub: ${msg}`)
  const bus = attachDshFsHostRuntime(ctx)
  const fsStore = createPaseoFsStore({ bus, logger: ctx.logger })
  let registeredRoot = fsStore.rwRoot
  const registerPaseoMount = rootDir => bus.registerMount({
    id: 'paseo',
    plugin: 'dsh-paseo-hub',
    scope: 'global-rw',
    root: rootDir,
    mode: 'rw',
    schemaFile: join(rootDir, '_SCHEMA.md'),
    summary: 'Paseo Hub GitOps trigger YAML (triggers/<name>.yaml) and legacy .paseo/ bundles (projects/<slug>/.paseo/)',
    validateWrite: input => fsStore.validateWrite(input),
    commitWrite: input => fsStore.commitWrite(input),
  })
  let unregisterMount = registerPaseoMount(registeredRoot)
  let connector
  let store
  let secrets
  let journal
  const api = new HubApi(ctx.credentials, { add: entry => journal?.add(entry) }, {
    fsStore,
    getDaemonSnapshot: () => connector?.snapshot?.() ?? null,
  })
  const toolCalls = new WeakMap()
  const outcomeWrites = new Map()
  const settledOnFinishTool = new Set()
  const turnStates = new Map()
  const facetsBus = getSessionFacetsBus()
  let closing = false

  const getOrCreateTurnState = sessionId => {
    let state = turnStates.get(sessionId)
    if (!state) {
      state = {
        startedAt: new Date().toISOString(),
        finishArgs: null,
        finishResult: null,
        finishResultText: '',
        lastAssistantText: '',
        autoDenied: [],
      }
      turnStates.set(sessionId, state)
    }
    return state
  }

  const emitFacetsChange = () => {
    if (closing) return
    facetsBus.emitChange('paseo')
  }

  const clearTurnTracking = sessionId => {
    settledOnFinishTool.delete(sessionId)
    turnStates.delete(sessionId)
    connector?.clearSessionState(sessionId)
  }

  const enqueueOutcome = (sessionId, event) => {
    const next = (outcomeWrites.get(sessionId) ?? Promise.resolve()).then(() => recordOutcome(sessionId, event))
    outcomeWrites.set(sessionId, next)
    void next.then(() => { if (outcomeWrites.get(sessionId) === next) outcomeWrites.delete(sessionId) })
  }

  const coreSeams = bindCoreSeams(ctx, {
    getStore: () => store,
    getSecrets: () => secrets,
    bus,
    lifecycleHandlers: {
      onSessionDisposed: sessionId => {
        if (!sessionId) return
        turnStates.delete(sessionId)
        connector?.clearLiveSessionState(sessionId)
        emitFacetsChange()
      },
      onTurnStart: (sessionId, event) => {
        if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
        emitFacetsChange()
        if (event) {
          connector?.bridge?.onSessionEvent(sessionId, event)
          enqueueOutcome(sessionId, event)
        }
      },
      onTurnReady: (sessionId, event) => {
        if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
        const synthetic = event ?? { type: 'turn/end', data: { reason: { kind: 'completed' } } }
        connector?.bridge?.onSessionEvent(sessionId, synthetic)
        enqueueOutcome(sessionId, synthetic)
      },
      onStatusChange: sessionId => {
        if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
        connector?.bridge?.onStatus(sessionId)
        emitFacetsChange()
      },
    },
    toolHandlers: {
      onFinishCall: (sessionId, args) => {
        if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
        const parsedArgs = tryParseJsonObject(args)
        if (parsedArgs) getOrCreateTurnState(sessionId).finishArgs = parsedArgs
      },
      onFinishResult: (sessionId, returned) => {
        if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
        const state = getOrCreateTurnState(sessionId)
        const text = typeof returned === 'string'
          ? returned.trim()
          : extractTextBlocks(returned?.content).trim()
        if (text) {
          state.finishResultText = text
          state.finishResult = tryParseJsonObject(text)
        } else if (returned && typeof returned === 'object' && !Array.isArray(returned)) {
          state.finishResult = returned
        }
      },
    },
    daemonHandlers: {
      onMachineChange: () => {
        emitFacetsChange()
      },
    },
  })

  const lifecycle = coreSeams.sessionLifecycle.active ? null : attachSessionLifecycleBus(ctx)

  const liveOf = run => {
    const live = ctx.agents.get(run.sessionId)
    const coreRunning = coreSeams.sessionLifecycle.isRunning(run.sessionId)
    const running = coreRunning !== undefined
      ? coreRunning
      : (lifecycle ? lifecycle.bus.isRunning(run.sessionId, live, ctx) : live?.status === 'running')
    return {
      running,
      archived: ctx.workspaceRegistry?.archivedSessionIds?.includes(run.sessionId) === true,
    }
  }

  const runView = run => {
    const live = liveOf(run)
    const attention = connector?.latestAttention(run.sessionId)
    return {
      sessionId: run.sessionId,
      ...runIdentity(run),
      background: run.background === true,
      cwd: run.cwd,
      model: run.model,
      thinkingOptionId: run.thinkingOptionId ?? null,
      modeId: run.modeId,
      preset: run.preset ?? null,
      worktree: run.worktree ?? null,
      archivedAt: run.archivedAt,
      lastActivityAt: run.lastActivityAt ?? null,
      finishedAt: run.finishedAt ?? null,
      turns: run.turns ?? 0,
      lastError: run.lastError ?? null,
      hubTools: run.hub != null,
      status: runStatus(run, live),
      running: live.running,
      requiresAttention: Boolean(attention),
      attentionKind: attention?.kind ?? null,
      attentionTitle: attention?.title ?? null,
    }
  }

  const fsInit = fsStore.initialize().then(({ rwRoot }) => {
    if (!closing && rwRoot !== registeredRoot) {
      unregisterMount?.()
      registeredRoot = rwRoot
      unregisterMount = registerPaseoMount(registeredRoot)
    }
  }).catch(error => {
    log('warn', `DSH-FS init failed: ${formatError(error)}`)
  })

  let unregisterPaseoFacets = null
  const ready = openDomain(ctx).then(async domain => {
    if (closing) return domain
    await fsInit
    secrets = new RunSecretStore(ctx.credentials, log)
    await secrets.hydrate()
    store = new RunStore(domain, secrets)
    await store.scrubLegacySecrets(ctx.workspaceRegistry?.archivedSessionIds ?? [])
    journal = new Journal(domain, log, store)
    await journal.trim().catch(error => log('warn', `journal trim failed: ${formatError(error)}`))
    connector = new Connector(ctx, config, domain, store, journal, {
      secrets,
      onFacetsChange: emitFacetsChange,
      onSessionArchived: clearTurnTracking,
    })
    unregisterPaseoFacets = facetsBus.registerProvider({
      namespace: 'paseo',
      snapshot: () => {
        if (!store) return { bySession: {}, catalog: {} }
        const bySession = {}
        const triggers = new Set()
        for (const run of store.list()) {
          if (!run?.sessionId) continue
          const trigger = typeof run.title === 'string' && run.title.trim() ? run.title.trim() : (run.key || '')
          if (trigger) triggers.add(trigger)
          const live = liveOf(run)
          const rawOutcome = live.running ? 'running' : (run.outcome || 'finished')
          const outcome = rawOutcome === 'completed' ? 'finished' : (rawOutcome === 'cancelled' ? 'canceled' : rawOutcome)
          bySession[run.sessionId] = {
            isRun: true,
            trigger,
            outcome,
            requiresAttention: connector?.hasPendingAttention(run.sessionId) === true,
          }
        }
        return { bySession, catalog: { 'paseo.trigger': [...triggers].toSorted() } }
      },
    })
    await connector.start()
    return domain
  })
  ready.catch(error => log('error', `storage unavailable: ${formatError(error)}`))

  registerApiTools(ctx, api, ready, fsStore)
  registerHttpRoutes(ctx, {
    config,
    ready,
    api,
    getConnector: () => connector,
    getStore: () => store,
    getJournal: () => journal,
    getSecrets: () => secrets,
    runView,
    onFacetsChange: emitFacetsChange,
    onSessionArchived: clearTurnTracking,
  })

  ctx.effect(() => async () => {
    closing = true
    settledOnFinishTool.clear()
    turnStates.clear()
    coreSeams.dispose()
    lifecycle?.dispose()
    unregisterPaseoFacets?.()
    unregisterPaseoFacets = null
    unregisterMount?.()
    unregisterMount = null
    await connector?.stop()
    await Promise.allSettled(outcomeWrites.values())
    await journal?.writeChain?.catch(() => {})
    await ready.then(domain => domain.close())
  }, 'paseo-hub: connector')

  ctx.on('agent/created', async ({ agent }) => {
    await ready.catch(() => {})
    if (closing || !agent) return
    await connector?.ensureHubMcp(agent.id, agent)
  })
  void ready.then(() => Promise.all((ctx.agents.list?.() ?? []).map(agent => connector?.ensureHubMcp(agent.id, agent)))).catch(() => {})

  ctx.on('agent/status', ({ agent }) => {
    if (store?.bySession(agent.id) !== undefined) connector?.bridge?.onStatus(agent.id)
  })

  if (lifecycle) {
    lifecycle.on('lifecycle/session-disposed', ({ sessionId }) => {
      if (!sessionId) return
      turnStates.delete(sessionId)
      connector?.clearLiveSessionState(sessionId)
      emitFacetsChange()
    })

    lifecycle.on('session/archived', ({ sessionIds }) => {
      for (const sessionId of sessionIds) {
        connector?.clearSessionState(sessionId)
      }
      emitFacetsChange()
    })

    lifecycle.on('turn/start', ({ sessionId, event }) => {
      if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
      emitFacetsChange()
      if (event) {
        connector?.bridge?.onSessionEvent(sessionId, event)
        enqueueOutcome(sessionId, event)
      }
    })

    lifecycle.on('turn/end', ({ sessionId, event, outcome }) => {
      if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
      if (outcome === 'completed' || outcome === 'pending_inbox' || outcome === 'waiting_subagents') return
      if (event) {
        connector?.bridge?.onSessionEvent(sessionId, event)
        enqueueOutcome(sessionId, event)
      }
    })

    lifecycle.on('turn/ready', ({ sessionId, event, deferredFromSubagents }) => {
      if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
      const synthetic = event ?? { type: 'turn/end', data: { reason: { kind: 'completed' } } }
      connector?.bridge?.onSessionEvent(sessionId, synthetic)
      enqueueOutcome(sessionId, synthetic)
      if (deferredFromSubagents) connector?.bridge?.onStatus(sessionId)
    })

    lifecycle.on('subagents/detached', ({ sessionId }) => {
      if (closing || !sessionId || store?.bySession(sessionId) === undefined) return
      connector?.bridge?.onStatus(sessionId)
    })
  } else {
    ctx.on('workspace/session-archived', request => {
      const ids = Array.isArray(request?.sessionIds)
        ? request.sessionIds
        : (typeof request?.sessionId === 'string' ? [request.sessionId] : [])
      for (const sessionId of ids) {
        if (sessionId) connector?.clearSessionState(sessionId)
      }
      emitFacetsChange()
    })
  }

  ctx.on('session/event', (session, event) => {
    const sessionId = session?.header?.id
    if (closing || sessionId === undefined || store?.bySession(sessionId) === undefined) return
    if (event.type === 'turn/start') return
    if (event.type === 'turn/end') {
      toolCalls.delete(session)
      return
    }
    let toolName
    if (event.type === 'assistant/message') {
      const text = extractTextBlocks(event.data?.message?.content).trim()
      if (text) getOrCreateTurnState(sessionId).lastAssistantText = text
    } else if (event.type === 'tool/call') {
      const calls = toolCalls.get(session) ?? new Map()
      calls.set(event.data.callId, event.data.name)
      toolCalls.set(session, calls)
      if (event.data.name === `mcp__${HUB_SERVER}__finish_execution`) {
        const parsedArgs = tryParseJsonObject(event.data.arguments)
        if (parsedArgs) getOrCreateTurnState(sessionId).finishArgs = parsedArgs
      }
    } else if (event.type === 'tool/result') {
      const calls = toolCalls.get(session)
      toolName = calls?.get(event.data.message.toolCallId)
      calls?.delete(event.data.message.toolCallId)
      if (toolName === `mcp__${HUB_SERVER}__finish_execution` && event.data.message.isError !== true) {
        const state = getOrCreateTurnState(sessionId)
        const text = extractTextBlocks(event.data.message.content).trim()
        state.finishResultText = text
        state.finishResult = tryParseJsonObject(text)
      }
    }
    connector?.bridge?.onSessionEvent(sessionId, event, toolName)
    const finished = event.type === 'tool/result' && toolName === `mcp__${HUB_SERVER}__finish_execution` && event.data.message.isError !== true
    if (!finished) return
    enqueueOutcome(sessionId, event)
  })

  async function recordOutcome(sessionId, event) {
    try {
      let settledStatus = null
      let settledSummary = ''
      let settledByFinishTool = false
      const extraSecrets = collectSessionSecrets(secrets, sessionId)
      if (event.type === 'turn/start') {
        settledOnFinishTool.delete(sessionId)
        turnStates.set(sessionId, {
          startedAt: new Date().toISOString(),
          finishArgs: null,
          finishResult: null,
          finishResultText: '',
          lastAssistantText: '',
          autoDenied: [],
        })
        await store.update(sessionId, run => ({ turns: (run.turns ?? 0) + 1, lastActivityAt: new Date().toISOString() }))
      } else if (event.type === 'tool/result') {
        const state = turnStates.get(sessionId)
        const rawSummary = extractFinishSummaryCandidate(state?.finishArgs)
          || extractFinishSummaryCandidate(state?.finishResult)
          || state?.finishResultText
          || state?.lastAssistantText
          || ''
        const cleanSummary = sanitizeSummaryText(rawSummary, extraSecrets) || 'Hub accepted finish_execution'
        await store.update(sessionId, () => ({ outcome: 'finished', finishedAt: new Date().toISOString(), lastActivityAt: new Date().toISOString() }))
        journal.add({ kind: 'run.finished', message: 'Hub accepted finish_execution', sessionId })
        settledOnFinishTool.add(sessionId)
        settledStatus = 'finished'
        settledSummary = cleanSummary
        settledByFinishTool = true
      } else if (event.type === 'turn/end') {
        const state = turnStates.get(sessionId)
        const reason = event.data?.reason
        const now = new Date().toISOString()
        if (reason?.kind === 'error') {
          settledOnFinishTool.delete(sessionId)
          const rawMessage = reason.error?.message ?? 'DSH turn failed'
          const cleanMessage = sanitizeSummaryText(rawMessage, extraSecrets) || 'DSH turn failed'
          await store.update(sessionId, () => ({ outcome: 'failed', lastError: cleanMessage, lastActivityAt: now }))
          journal.add({ kind: 'run.failed', level: 'error', message: `Turn failed: ${cleanMessage}`, sessionId })
          settledStatus = 'failed'
          settledSummary = cleanMessage
        } else if (reason?.kind === 'aborted') {
          settledOnFinishTool.delete(sessionId)
          await store.update(sessionId, () => ({ outcome: 'canceled', lastActivityAt: now }))
          settledStatus = 'canceled'
          settledSummary = sanitizeSummaryText(reason.message || state?.lastAssistantText || '', extraSecrets) || 'DSH turn aborted'
        } else {
          const alreadySettled = settledOnFinishTool.delete(sessionId)
          const updated = await store.update(sessionId, run => ({ outcome: run.outcome === 'finished' ? 'finished' : 'completed', lastError: null, lastActivityAt: now }))
          if (!alreadySettled) {
            settledStatus = updated?.outcome ?? 'completed'
            settledSummary = sanitizeSummaryText(state?.lastAssistantText || '', extraSecrets) || 'DSH turn completed'
          }
        }
      }
      emitFacetsChange()
      if (settledStatus && !closing) {
        const run = store?.bySession(sessionId)
        const runId = run?.key ?? sessionId
        const meta = await readRunJournalMeta(fsStore, runId)
        const { trigger, triggerName } = extractRunTriggerInfo(run, meta)
        const projectSlug = extractRunProjectSlug(run)
        const turnState = turnStates.get(sessionId)
        const unconfirmedOutputs = resolveUnconfirmedOutputs({
          run,
          turnState,
          journal,
          meta,
          sessionId,
          settledByFinishTool,
          extraSecrets,
        })
        try {
          ctx.emit?.('paseo-hub/run-settled', {
            runId,
            projectSlug,
            trigger,
            triggerName,
            status: settledStatus,
            sessionId,
            summary: settledSummary,
            cwd: run?.cwd ?? null,
            turns: run?.turns ?? 0,
            lastError: run?.lastError ?? null,
            background: run?.background === true,
            finishedAt: run?.finishedAt ?? null,
            unconfirmedOutputs,
            ts: Date.now(),
          })
        } catch {}
      }
    } catch (error) {
      log('warn', `could not record the outcome of ${sessionId}: ${formatError(error)}`)
    }
  }

  ctx.on('tools/pre-execute', async (exec, next) => {
    const rootSessionId = exec.agent === undefined ? undefined : resolveHubRunSessionId(ctx, store, { agent: exec.agent })
    const run = rootSessionId === undefined ? undefined : store?.bySession(rootSessionId)
    if (run !== undefined && run.preapproved?.some(tool => exec.name === `mcp__${HUB_SERVER}__${tool}`)) return { kind: 'allow' }
    const approval = remoteMutationApproval(exec)
    if (approval !== null) return approval
    return next()
  }, { prepend: true })

  const forwardAttention = (sid, kind, request, next) => {
    const requestId = request?.callId ?? request?.wait?.callId ?? randomUUID()
    const toolName = pickNonEmptyString(request?.toolName) ?? pickNonEmptyString(request?.name)
    const title = extractAttentionTitle(kind, request)
    const reason = pickNonEmptyString(request?.reason) ?? pickNonEmptyString(request?.description)
    const detail = pickNonEmptyString(request?.detail) ?? reason
    connector?.openAttention(sid, { kind, requestId, toolName, title, reason, detail })
    coreSeams.sessionLifecycle.publishTransition(sid, 'needs_attention', { reason: `paseo_${kind}` })
    const waiting = kind === 'question' ? 'Waiting for an answer' : 'Waiting for approval'
    journal?.add({ kind: 'run.attention', level: 'warn', message: title ? `${waiting}: ${title}` : waiting, sessionId: sid })
    let closed = false
    const finish = resolution => {
      if (closed) return
      closed = true
      request?.signal?.removeEventListener?.('abort', onAbort)
      connector?.closeAttention(sid, { requestId, resolution })
    }
    const onAbort = () => finish('aborted')
    request?.signal?.addEventListener?.('abort', onAbort, { once: true })
    const outcome = next()
    void Promise.resolve(outcome).then(
      value => finish(typeof value?.kind === 'string' ? value.kind : 'resolved'),
      () => finish('error'),
    )
    if (!closing) {
      const run = store?.bySession(sid)
      const extraSecrets = collectSessionSecrets(secrets, sid)
      const { trigger, triggerName } = extractRunTriggerInfo(run)
      const projectSlug = extractRunProjectSlug(run)
      const fallbackSummary = title ? `Waiting for ${kind}: ${title}` : `Run is waiting for ${kind}`
      const rawAttentionSummary = detail && title && detail !== title
        ? `Waiting for ${kind}: ${title} - ${detail}`
        : (detail && !title ? `Waiting for ${kind}: ${detail}` : fallbackSummary)
      const attentionSummary = sanitizeSummaryText(rawAttentionSummary, extraSecrets) || fallbackSummary
      const unconfirmedOutputs = resolveUnconfirmedOutputs({
        run,
        turnState: turnStates.get(sid),
        journal,
        meta: null,
        sessionId: sid,
        settledByFinishTool: false,
        extraSecrets,
      })
      try {
        ctx.emit?.('paseo-hub/run-attention', {
          runId: run?.key ?? sid,
          projectSlug,
          trigger,
          triggerName,
          status: 'attention',
          sessionId: sid,
          summary: attentionSummary,
          cwd: run?.cwd ?? null,
          unconfirmedOutputs,
          kind,
          requestId,
          toolName: toolName ?? null,
          title: title ?? null,
          reason: reason ?? null,
          detail: detail ?? null,
          ts: Date.now(),
        })
      } catch {}
    }
    return outcome
  }

  const handleAttention = (kind, request, next, deny) => {
    if (closing) return next()
    const sid = resolveHubRunSessionId(ctx, store, request)
    if (sid === undefined) return next()
    if (config.autoDenyUnattended === false) return forwardAttention(sid, kind, request, next)
    const childId = request?.agent?.id
    const detail = { ...describeRequest(kind, request), agentId: typeof childId === 'string' ? childId : null }
    const subject = kind === 'approval' ? `approval for ${detail.toolName ?? 'a tool'}` : 'a user question'
    const via = detail.agentId !== null && detail.agentId !== sid ? ` from subagent ${detail.agentId}` : ''
    const denyMessage = `Auto-denied ${subject}${via}: no person is present in an unattended Hub run`
    const state = getOrCreateTurnState(sid)
    if (state.autoDenied.length < UNCONFIRMED_MAX_ITEMS) state.autoDenied.push(denyMessage)
    journal?.add({ kind: 'run.auto-denied', level: 'warn', message: denyMessage, sessionId: sid, detail })
    return deny()
  }

  ctx.on('approval/request', (request, next) => handleAttention('approval', request, next, () => Promise.resolve('rejected')), { prepend: true })
  ctx.on('user-questions/request', (request, next) => handleAttention('question', request, next, () => Promise.resolve(unattendedAnswer(request?.questions))), { prepend: true })
}
