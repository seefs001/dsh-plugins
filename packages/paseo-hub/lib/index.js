import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { HubApi, registerApiTools, remoteMutationApproval } from './api.js'
import { Connector } from './connector.js'
import { attachDshFsHostRuntime } from './dsh-fs.js'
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
import { DOMAIN_SPEC, Journal, RunSecretStore, RunStore, openDomain } from './store.js'

export {
  API_PATH,
  DOMAIN_SPEC,
  EVENTS_PATH,
  Journal,
  OP_PATH,
  RUNS_PATH,
  STATE_PATH,
  paginate,
  resolveHubRunSessionId,
  runStatus,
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

function installShellEnv(ctx, store, secrets) {
  const shell = ctx.get('shell')
  const target = shell?.[Symbol.for('cordis.original')] ?? shell
  if (!target || typeof target.resolve !== 'function') return () => {}
  const original = target.resolve
  const hadOwn = Object.hasOwn(target, 'resolve')
  const wrapped = function resolveWithHubEnv(request) {
    const sessionId = request?.dshEnv?.DSH_SESSION_ID
    const rootSessionId = sessionId === undefined ? undefined : resolveHubRunSessionId(ctx, store, sessionId)
    const env = rootSessionId === undefined ? undefined : secrets.getEnvSync(rootSessionId)
    if (env === undefined || Object.keys(env).length === 0) return original.call(this, request)
    return original.call(this, { ...request, env: { ...env, ...request.env } })
  }
  target.resolve = wrapped
  return () => {
    if (target.resolve !== wrapped) return
    if (hadOwn) target.resolve = original
    else delete target.resolve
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

function pickNonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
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
  const facetsBus = getSessionFacetsBus()
  const lifecycle = attachSessionLifecycleBus(ctx)
  let closing = false

  const emitFacetsChange = () => {
    if (closing) return
    facetsBus.emitChange('paseo')
  }

  const clearTurnTracking = sessionId => {
    settledOnFinishTool.delete(sessionId)
    connector?.clearSessionState(sessionId)
  }

  const enqueueOutcome = (sessionId, event) => {
    const next = (outcomeWrites.get(sessionId) ?? Promise.resolve()).then(() => recordOutcome(sessionId, event))
    outcomeWrites.set(sessionId, next)
    void next.then(() => { if (outcomeWrites.get(sessionId) === next) outcomeWrites.delete(sessionId) })
  }

  const liveOf = run => {
    const live = ctx.agents.get(run.sessionId)
    return {
      running: lifecycle.bus.isRunning(run.sessionId, live, ctx),
      archived: ctx.workspaceRegistry?.archivedSessionIds?.includes(run.sessionId) === true,
    }
  }

  const runView = run => {
    const live = liveOf(run)
    return {
      sessionId: run.sessionId,
      title: run.title,
      background: run.background === true,
      cwd: run.cwd,
      model: run.model,
      thinkingOptionId: run.thinkingOptionId ?? null,
      modeId: run.modeId,
      preset: run.preset ?? null,
      worktree: run.worktree ?? null,
      createdAt: run.createdAt,
      archivedAt: run.archivedAt,
      lastActivityAt: run.lastActivityAt ?? null,
      finishedAt: run.finishedAt ?? null,
      turns: run.turns ?? 0,
      lastError: run.lastError ?? null,
      hubTools: run.hub != null,
      status: runStatus(run, live),
      running: live.running,
      requiresAttention: connector?.hasPendingAttention(run.sessionId) === true,
      attentionTitle: connector?.attentionTitle(run.sessionId) ?? null,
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
    journal = new Journal(domain, log)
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
          const outcome = live.running ? 'running' : (run.outcome || 'finished')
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
    lifecycle.dispose()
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

  lifecycle.on('lifecycle/session-disposed', ({ sessionId }) => {
    if (!sessionId) return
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

  ctx.on('session/event', (session, event) => {
    const sessionId = session?.header?.id
    if (closing || sessionId === undefined || store?.bySession(sessionId) === undefined) return
    if (event.type === 'turn/start') return
    if (event.type === 'turn/end') {
      toolCalls.delete(session)
      return
    }
    let toolName
    if (event.type === 'tool/call') {
      const calls = toolCalls.get(session) ?? new Map()
      calls.set(event.data.callId, event.data.name)
      toolCalls.set(session, calls)
    } else if (event.type === 'tool/result') {
      const calls = toolCalls.get(session)
      toolName = calls?.get(event.data.message.toolCallId)
      calls?.delete(event.data.message.toolCallId)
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
      if (event.type === 'turn/start') {
        settledOnFinishTool.delete(sessionId)
        await store.update(sessionId, run => ({ turns: (run.turns ?? 0) + 1, lastActivityAt: new Date().toISOString() }))
      } else if (event.type === 'tool/result') {
        await store.update(sessionId, () => ({ outcome: 'finished', finishedAt: new Date().toISOString(), lastActivityAt: new Date().toISOString() }))
        journal.add({ kind: 'run.finished', message: 'Hub accepted finish_execution', sessionId })
        settledOnFinishTool.add(sessionId)
        settledStatus = 'finished'
        settledSummary = 'Hub accepted finish_execution'
      } else if (event.type === 'turn/end') {
        const reason = event.data?.reason
        const now = new Date().toISOString()
        if (reason?.kind === 'error') {
          settledOnFinishTool.delete(sessionId)
          const message = reason.error?.message ?? 'DSH turn failed'
          await store.update(sessionId, () => ({ outcome: 'failed', lastError: message, lastActivityAt: now }))
          journal.add({ kind: 'run.failed', level: 'error', message: `Turn failed: ${message}`, sessionId })
          settledStatus = 'failed'
          settledSummary = message
        } else if (reason?.kind === 'aborted') {
          settledOnFinishTool.delete(sessionId)
          await store.update(sessionId, () => ({ outcome: 'canceled', lastActivityAt: now }))
          settledStatus = 'canceled'
          settledSummary = 'DSH turn aborted'
        } else {
          const alreadySettled = settledOnFinishTool.delete(sessionId)
          const updated = await store.update(sessionId, run => ({ outcome: run.outcome === 'finished' ? 'finished' : 'completed', lastError: null, lastActivityAt: now }))
          if (!alreadySettled) {
            settledStatus = updated?.outcome ?? 'completed'
            settledSummary = 'DSH turn completed'
          }
        }
      }
      emitFacetsChange()
      if (settledStatus && !closing) {
        const run = store?.bySession(sessionId)
        const triggerName = typeof run?.title === 'string' && run.title.trim() ? run.title.trim() : (run?.key ?? '')
        try {
          ctx.emit?.('paseo-hub/run-settled', {
            runId: run?.key ?? sessionId,
            triggerName,
            status: settledStatus,
            sessionId,
            summary: settledSummary,
            cwd: run?.cwd ?? null,
            turns: run?.turns ?? 0,
            lastError: run?.lastError ?? null,
            background: run?.background === true,
            finishedAt: run?.finishedAt ?? null,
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
    journal?.add({ kind: 'run.attention', level: 'warn', message: title ? `Waiting for approval: ${title}` : 'Run is waiting for approval', sessionId: sid })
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
      const triggerName = typeof run?.title === 'string' && run.title.trim() ? run.title.trim() : (run?.key ?? '')
      const attentionSummary = title ? `Waiting for ${kind}: ${title}` : `Run is waiting for ${kind}`
      try {
        ctx.emit?.('paseo-hub/run-attention', {
          runId: run?.key ?? sid,
          triggerName,
          status: 'attention',
          sessionId: sid,
          summary: attentionSummary,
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
    journal?.add({ kind: 'run.auto-denied', level: 'warn', message: `Auto-denied ${subject}${via}: no person is present in an unattended Hub run`, sessionId: sid, detail })
    return deny()
  }

  ctx.on('approval/request', (request, next) => handleAttention('approval', request, next, () => Promise.resolve('rejected')), { prepend: true })
  ctx.on('user-questions/request', (request, next) => handleAttention('question', request, next, () => Promise.resolve(unattendedAnswer(request?.questions))), { prepend: true })

  ctx.effect(() => {
    let disposed = false
    let restore = () => {}
    void ready.then(() => {
      if (disposed || closing) return
      restore = installShellEnv(ctx, store, secrets)
    }).catch(() => {})
    return () => {
      disposed = true
      restore()
    }
  }, 'paseo-hub: shell env')
}
