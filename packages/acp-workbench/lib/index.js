import { join } from 'node:path'
import { DOMAIN_SPEC } from './store.js'
import { Workbench } from './manager.js'
import { NativeAcp } from './native.js'
import { formatErrorMessage } from './activity.js'
import { getDshFsBus, getDshHomeDir } from './dsh-fs.js'

export const name = 'acp-workbench'
export const inject = ['storageDomain', 'subprocess', 'webServer', 'connection', 'llm', 'agents', 'sessions', 'subagents', 'attachments']
const BASE = '/acp-workbench'
const USER_ONLY = new Set(['provider-save', 'provider-remove', 'diagnose', 'models', 'discover', 'usage', 'auth-login', 'auth-logout', 'respond', 'configure', 'native-stop', 'native-steer', 'native-reset', 'native-connect', 'native-discover', 'native-adopt', 'native-fork', 'native-command', 'native-set-option', 'native-set-context-policy'])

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
    try {
      return await ctx.storageDomain.open(DOMAIN_SPEC)
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

export async function apply(ctx, config = {}) {
  let revision = 0
  let changeTimer
  let closed = false
  let lastPendingSig = ''
  const streams = new Set()
  const changedRecords = new Set()
  let globalChange = false
  let workbenchChange = false
  const changedConversations = new Set()
  const pendingStateOf = () => {
    const state = manager.pendingInteractionsSnapshot()
    const sig = `${state.activeCount}|${state.pendingInteractions.map(item => `${item.dshSessionId}:${item.id}:${item.kind}`).join(',')}`
    return { state, sig }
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
    if (!changeTimer) changeTimer = setTimeout(() => {
      changeTimer = undefined
      const conversations = new Set(changedConversations)
      changedConversations.clear()
      for (const id of changedRecords) {
        const binding = manager.store.sessions.get(id)?.native
        if (binding) { conversations.add(binding.sessionId); if (binding.rootSessionId) conversations.add(binding.rootSessionId) }
      }
      const payload = { revision, ...(globalChange ? { global: true, activityChanged: true } : { conversations: [...conversations], activityChanged: workbenchChange }) }
      if (streams.size > 0) {
        const { state, sig } = pendingStateOf()
        if (sig !== lastPendingSig) {
          lastPendingSig = sig
          payload.pendingInteractions = state.pendingInteractions
          payload.activeCount = state.activeCount
        }
      }
      const frame = `data: ${JSON.stringify(payload)}\n\n`
      globalChange = false
      workbenchChange = false
      changedRecords.clear()
      for (const res of streams) {
        if (res.destroyed || res.writableEnded) { streams.delete(res); continue }
        if (res.writableLength > 1024 * 1024) res.end()
        else res.write(frame)
      }
    }, 80)
  }
  const domain = await openDomain(ctx)
  const bridge = { native: null }
  const manager = new Workbench({ domain, subprocess: ctx.subprocess, changed,
    modelsChanged: providerId => bridge.native && ctx.emit('llm/models-updated', bridge.native.route(providerId)),
    log: message => ctx.logger.warn(message),
    autoApprove: (session, params) => bridge.native?.autoApprove(session, params) ?? null,
    mcpServersFor: (session, adapter) => bridge.native?.mcpServersFor(session, adapter) ?? [],
    spawnEnvFor: () => bridge.native?.spawnEnv?.(),
    hostBridgePromptFor: (session, adapter) => bridge.native?.hostBridgePromptFor(session, adapter) ?? '',
    onInteractionOpen: payload => {
      ctx.emit('acp-workbench/interaction-open', payload)
      bridge.native?.scheduleAgentViewForSessionId(payload?.dshSessionId)
    },
    onInteractionClose: payload => {
      ctx.emit('acp-workbench/interaction-close', payload)
      bridge.native?.scheduleAgentViewForSessionId(payload?.dshSessionId)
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
  ctx.effect(() => () => { unregisterDshFsMount() }, 'acp-workbench: dsh-fs mount')
  try { await manager.initialize(); await native.initialize() } catch (error) { unregisterDshFsMount(); await native.close(); await manager.close(); throw error }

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
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' })
    const { state, sig } = pendingStateOf()
    lastPendingSig = sig
    res.write(`retry: 2000\ndata: ${JSON.stringify({ revision, pendingInteractions: state.pendingInteractions, activeCount: state.activeCount })}\n\n`)
    streams.add(res)
    const heartbeat = setInterval(() => {
      if (res.destroyed || res.writableEnded) { clearInterval(heartbeat); streams.delete(res); return }
      res.write(': heartbeat\n\n')
    }, 25_000)
    heartbeat.unref?.()
    res.on('close', () => { clearInterval(heartbeat); streams.delete(res) })
  })

  ctx.effect(() => async () => {
    if (closed) return
    closed = true
    clearTimeout(changeTimer)
    for (const res of streams) res.end()
    streams.clear()
    await native.close()
    await manager.close()
    clearTimeout(changeTimer)
  }, 'acp-workbench: close processes and storage')
}
