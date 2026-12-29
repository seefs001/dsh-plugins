import { join } from 'node:path'
import { DOMAIN_SPEC, createChunkIndexLoader } from './store.js'
import { Workbench } from './manager.js'
import { NativeAcp } from './native.js'
import { formatErrorMessage } from './activity.js'
import { getDshFsBus, getDshHomeDir } from './dsh-fs.js'
import {
  listRunnerMachines,
  probeRemoteEngines,
  registerCoreDshFsAcpRo,
  resolveDaemonRegistry,
  resolveSessionLease,
} from './daemon-acp.js'

export const name = 'acp-workbench'
export const inject = ['storageDomain', 'subprocess', 'webServer', 'connection', 'llm', 'agents', 'sessions', 'subagents', 'attachments']
export const ACP_WORKBENCH_BRIDGE_KEY = Symbol.for('dsh-plugins.acp-workbench.v1')
const BASE = '/acp-workbench'
const SSE_COALESCE_MS = 250
const USER_ONLY = new Set(['provider-save', 'provider-remove', 'diagnose', 'models', 'discover', 'usage', 'health', 'remote-engines', 'probe-engines', 'auth-login', 'auth-logout', 'respond', 'configure', 'native-stop', 'native-detach', 'native-task-stop', 'native-task-dismiss', 'native-steer', 'native-reset', 'native-connect', 'native-discover', 'native-adopt', 'native-fork', 'native-command', 'native-set-option', 'native-set-context-policy'])

function send(res, status, value) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(value))
}

async function body(req) {
  let bytes = 0
  const chunks = []
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > 1024 * 1024) throw new Error('Request exceeds 1 MiB')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function openDomain(ctx) {
  for (let attempt = 0; ; attempt++) {
    const loader = createChunkIndexLoader()
    try {
      const domain = await ctx.storageDomain.open(DOMAIN_SPEC, {
        maxCachedRecords: 128,
        onRecordLoaded: loader.onRecordLoaded,
      })
      return { domain, chunkIndex: { index: loader.index, sessions: loader.sessions, providers: loader.providers } }
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

export async function apply(ctx, config = {}) {
  let revision = 0
  let changeTimer
  let immediateScheduled = false
  let closed = false
  let lastPendingSig = ''
  const streams = new Map()
  const changedRecords = new Set()
  let globalChange = false
  let workbenchChange = false
  let urgentChange = false
  const changedConversations = new Set()
  const pendingStateOf = () => {
    const state = manager.pendingInteractionsSnapshot()
    const sig = `${state.activeCount}|${state.pendingInteractions.map(item => `${item.dshSessionId}:${item.id}:${item.kind}`).join(',')}`
    return { state, sig }
  }
  const flushChange = () => {
    clearTimeout(changeTimer)
    changeTimer = undefined
    immediateScheduled = false
    if (closed) return
    const conversations = new Set(changedConversations)
    changedConversations.clear()
    for (const id of changedRecords) {
      const binding = manager.store.sessions.get(id)?.native
      if (binding) { conversations.add(binding.sessionId); if (binding.rootSessionId) conversations.add(binding.rootSessionId) }
    }
    const payload = {
      revision,
      ...(globalChange ? { global: true, activityChanged: true } : { conversations: [...conversations], activityChanged: workbenchChange }),
      ...(urgentChange ? { urgent: true } : {}),
    }
    let pendingChanged = false
    if (streams.size > 0) {
      const { state, sig } = pendingStateOf()
      if (sig !== lastPendingSig) {
        lastPendingSig = sig
        pendingChanged = true
        payload.pendingInteractions = state.pendingInteractions
        payload.activeCount = state.activeCount
      }
    }
    const frame = `data: ${JSON.stringify(payload)}\n\n`
    const pendingFrame = pendingChanged
      ? `data: ${JSON.stringify({ revision, pendingInteractions: payload.pendingInteractions, activeCount: payload.activeCount, urgent: true })}\n\n`
      : null
    globalChange = false
    workbenchChange = false
    urgentChange = false
    changedRecords.clear()
    for (const [res, meta] of streams) {
      if (res.destroyed || res.writableEnded) { streams.delete(res); continue }
      const out = meta.pendingOnly ? pendingFrame : frame
      if (!out) continue
      if (res.writableLength > 1024 * 1024) res.end()
      else res.write(out)
    }
  }
  const changed = (recordId, conversationId, options) => {
    if (closed) return
    if (typeof recordId === 'string') {
      changedRecords.add(recordId)
      if (options?.workbench) workbenchChange = true
    } else if (typeof conversationId === 'string') {
      changedConversations.add(conversationId)
    } else {
      globalChange = true
      workbenchChange = true
    }
    revision++
    const pendingShifted = streams.size > 0 && pendingStateOf().sig !== lastPendingSig
    if (options?.immediate || pendingShifted) {
      urgentChange = true
      if (changeTimer) {
        clearTimeout(changeTimer)
        changeTimer = undefined
      }
      if (!immediateScheduled) {
        immediateScheduled = true
        queueMicrotask(flushChange)
      }
      return
    }
    if (!changeTimer && !immediateScheduled) changeTimer = setTimeout(flushChange, SSE_COALESCE_MS)
  }
  const { domain, chunkIndex } = await openDomain(ctx)
  const bridge = { native: null }
  const manager = new Workbench({ domain, chunkIndex, subprocess: ctx.subprocess, changed,
    serviceHost: ctx,
    daemonRegistry: resolveDaemonRegistry(ctx),
    sessionLease: resolveSessionLease(ctx),
    reverseMcpHub: () => bridge.native?.delegation ?? null,
    modelsChanged: providerId => bridge.native && ctx.emit('llm/models-updated', bridge.native.route(providerId)),
    log: message => ctx.logger.warn(message),
    autoApprove: (session, params) => bridge.native?.autoApprove(session, params) ?? null,
    mcpServersFor: (session, adapter, opts) => bridge.native?.mcpServersFor(session, adapter, opts) ?? [],
    spawnEnvFor: (provider, opts) => bridge.native?.spawnEnv?.(provider, opts),
    hostBridgePromptFor: (session, adapter) => bridge.native?.hostBridgePromptFor(session, adapter) ?? '',
    onInteractionOpen: payload => {
      const dshSessionId = payload?.dshSessionId ?? payload?.session?.native?.sessionId ?? null
      const enriched = dshSessionId && !payload?.dshSessionId ? { ...payload, dshSessionId } : payload
      ctx.emit('acp-workbench/interaction-open', enriched)
      bridge.native?.scheduleAgentViewForSessionId(dshSessionId)
      changed(payload?.session?.id, dshSessionId, { workbench: true, immediate: true })
    },
    onInteractionClose: payload => {
      const dshSessionId = payload?.dshSessionId ?? payload?.session?.native?.sessionId ?? null
      const enriched = dshSessionId && !payload?.dshSessionId ? { ...payload, dshSessionId } : payload
      ctx.emit('acp-workbench/interaction-close', enriched)
      bridge.native?.scheduleAgentViewForSessionId(dshSessionId)
      changed(payload?.session?.id, dshSessionId, { workbench: true, immediate: true })
    },
    onBackgroundTaskSettled: payload => {
      const dshSessionId = payload?.dshSessionId ?? payload?.session?.native?.sessionId ?? null
      const enriched = dshSessionId && !payload?.dshSessionId ? { ...payload, dshSessionId } : payload
      ctx.emit('acp-workbench/background-task-settled', enriched)
      bridge.native?.scheduleAgentViewForSessionId(dshSessionId)
      changed(payload?.session?.id, dshSessionId, { workbench: true })
    },
    chunkRetentionDays: config.chunkRetentionDays,
    archivedChunkRetentionDays: config.archivedChunkRetentionDays,
    maxChunkBytes: config.maxChunkBytes,
    projectDshFs: true })
  const native = new NativeAcp(ctx, manager, { ...config, projectDshFs: true })
  bridge.native = native
  const unregisterDshFsMount = getDshFsBus().registerMount({
    id: 'acp',
    plugin: 'dsh-acp-workbench',
    scope: 'global-ro',
    root: join(getDshHomeDir(), 'ro', 'acp'),
    mode: 'ro',
    summary: 'Read-only ACP providers (providers/*.yaml), templates.json, and manual usage.json; per-session agent trees live under <run>/view/agents/',
  })
  const unregisterCoreDshFsRo = registerCoreDshFsAcpRo(ctx)
  ctx.effect(() => () => { unregisterCoreDshFsRo(); unregisterDshFsMount() }, 'acp-workbench: dsh-fs mount')
  try { await manager.initialize(); await native.initialize() } catch (error) { unregisterCoreDshFsRo(); unregisterDshFsMount(); await native.close(); await manager.close(); throw error }

  const acpWorkbenchBridge = Object.freeze({
    version: 1,
    listProviders: opts => native.bridgeListProviders(opts),
    resolveEngine: opts => native.bridgeResolveEngine(opts),
    prepareSession: opts => native.bridgePrepareSession(opts),
    clearPreparedSession: opts => native.bridgeClearPreparedSession(opts),
    getSessionDiagnostics: sessionId => native.bridgeGetSessionDiagnostics(sessionId),
    steerSession: opts => native.bridgeSteerSession(opts),
    stopSession: opts => native.bridgeStopSession(opts),
    listPendingInteractions: opts => native.bridgeListPendingInteractions(opts),
    listRunnerMachines: () => listRunnerMachines(ctx),
    probeRemoteEngines: (machineId, opts) => probeRemoteEngines(ctx, machineId, opts),
    queryRemoteUsage: (providerId, opts) => manager.refreshUsage(providerId, opts?.cwd, { machineId: opts?.machineId }),
    checkRemoteHealth: (providerId, opts) => manager.checkHealth(providerId, opts?.cwd, { machineId: opts?.machineId }),
    handleReverseMcpTunnel: (message, opts) => native.delegation.handleReverseMcpTunnel(message, opts),
  })
  globalThis[ACP_WORKBENCH_BRIDGE_KEY] = acpWorkbenchBridge
  ctx.effect(() => () => {
    if (globalThis[ACP_WORKBENCH_BRIDGE_KEY] === acpWorkbenchBridge) {
      delete globalThis[ACP_WORKBENCH_BRIDGE_KEY]
    }
  }, 'acp-workbench: bridge service')

  const admit = (res, peer) => {
    if (peer === undefined) { res.statusCode = 401; res.end(); return null }
    if (peer.principal.kind !== 'owner') { res.statusCode = 403; res.end(); return null }
    return peer
  }
  const register = (path, handler) => ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: BASE + path, handler }), `acp-workbench: ${path}`)
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: BASE + '/mcp',
    auth: 'anonymous',
    handler: (req, res) => native.delegation.handleMcpRequest(req, res),
  }), 'acp-workbench: /mcp')
  ctx.effect(() => {
    void native.delegation.startExternalBridge().catch(error => {
      ctx.logger.warn(`acp-workbench: failed to publish external MCP bridge: ${formatErrorMessage(error, 'write failed')}`)
    })
    return () => native.delegation.stopExternalBridge().catch(error => {
      ctx.logger.warn(`acp-workbench: failed to clean up external MCP bridge: ${formatErrorMessage(error, 'remove failed')}`)
    })
  }, 'acp-workbench: external mcp bridge')
  if (typeof ctx.inject === 'function') {
    ctx.inject(['agentPresets'], scope => {
      scope.effect(() => {
        void native.delegation.publishExternalBridge().catch(() => {})
      }, 'acp-workbench: external mcp bridge preset')
    })
  }
  register('/state', async (req, res, peer) => {
    if (!admit(res, peer)) return
    if (req.method !== 'GET') return send(res, 405, { message: 'GET only' })
    send(res, 200, manager.snapshot())
  })
  register('/pending', async (req, res, peer) => {
    if (!admit(res, peer)) return
    if (req.method !== 'GET') return send(res, 405, { message: 'GET only' })
    send(res, 200, manager.pendingInteractionsSnapshot())
  })
  register('/machines', async (req, res, peer) => {
    if (!admit(res, peer)) return
    if (req.method !== 'GET') return send(res, 405, { message: 'GET only' })
    send(res, 200, { machines: listRunnerMachines(ctx) })
  })
  register('/op', async (req, res, peer) => {
    if (!admit(res, peer)) return
    if (req.method !== 'POST') return send(res, 405, { message: 'POST only' })
    try {
      const op = await body(req)
      if (USER_ONLY.has(op?.action) && peer.interactions !== 'answer') return send(res, 403, { message: 'Open the workbench as the human user to perform this operation' })
      let result
      if (op?.action?.startsWith('native-')) {
        const sessionId = op.dshSessionId
        if (!['native-reset', 'native-trace'].includes(op.action) && (typeof sessionId !== 'string' || !sessionId.length || sessionId.length > 256)) throw new Error('A native DSH session id is required')
        switch (op.action) {
          case 'native-snapshot': result = native.snapshot(sessionId); break
          case 'native-discover': result = await native.discover(sessionId, op.route, op.cursor); break
          case 'native-fork': result = await native.maintainConnection(sessionId, { fork: op }); break
          case 'native-adopt': result = await native.maintainConnection(sessionId, { adoption: op }); break
          case 'native-connect': result = await native.connect(sessionId, op.externalId, op.route); break
          case 'native-command': result = await native.command(sessionId, op.command, op.arguments, op.externalId, op.commandStamp); break
          case 'native-stop': result = await native.stop(sessionId, op.externalId, op.stopId); break
          case 'native-detach': result = await native.detach(sessionId, op.externalId); break
          case 'native-task-stop': result = await native.stopTask(sessionId, op.externalId, op.itemId, op.mode); break
          case 'native-task-dismiss': result = native.dismissTask(sessionId, op.externalId, op.itemId, op.allFinished); break
          case 'native-task-output': result = await native.readTaskOutput(sessionId, op.externalId, op.itemId); break
          case 'native-steer': result = await native.steer(sessionId, op.text, op.externalId); break
          case 'native-reset': result = await native.reset(op.externalId); break
          case 'native-trace': result = native.trace(op); break
          case 'native-set-option': result = await native.setOption(op); break
          case 'native-set-context-policy': result = await native.setContextPolicy(op); break
          default: throw new Error('Unknown native ACP operation')
        }
      } else {
        result = op.action === 'configure' ? await native.configure(op) : await manager.operate(op)
        if (['provider-save', 'provider-remove'].includes(op.action)) native.syncProviders()
      }
      send(res, 200, result)
    } catch (error) { send(res, 400, { message: formatErrorMessage(error, 'Request failed') }) }
  })
  register('/events', (req, res, peer) => {
    if (!admit(res, peer)) return
    if (req.method !== 'GET') return send(res, 405, { message: 'GET only' })
    const url = new URL(req.url ?? BASE + '/events', 'http://localhost')
    const pendingOnly = url.searchParams.get('scope') === 'pending'
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' })
    const { state, sig } = pendingStateOf()
    lastPendingSig = sig
    res.write(`retry: 2000\ndata: ${JSON.stringify({ revision, pendingInteractions: state.pendingInteractions, activeCount: state.activeCount })}\n\n`)
    streams.set(res, { pendingOnly })
    const heartbeat = setInterval(() => {
      if (res.destroyed || res.writableEnded) { clearInterval(heartbeat); streams.delete(res); return }
      res.write(': heartbeat\n\n')
    }, 25_000)
    heartbeat.unref?.()
    res.on('close', () => { clearInterval(heartbeat); streams.delete(res) })
  })

  ctx.effect(() => async () => {
    if (globalThis[ACP_WORKBENCH_BRIDGE_KEY] === acpWorkbenchBridge) {
      delete globalThis[ACP_WORKBENCH_BRIDGE_KEY]
    }
    if (closed) return
    closed = true
    clearTimeout(changeTimer)
    for (const res of streams.keys()) res.end()
    streams.clear()
    await native.close()
    await manager.close()
    clearTimeout(changeTimer)
  }, 'acp-workbench: close processes and storage')
}
