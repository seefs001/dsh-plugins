import { ApiError, apiFailure } from './api.js'
import { resolveModes } from './catalog.js'
import { HubHttpError } from './hub.js'
import { waitForHostMachineKind } from './machine.js'
import { formatError, hasActiveSubagents, hasPendingInbox, stopActiveSubagents } from './shared.js'

export const STATE_PATH = '/paseo-hub/state'
export const RUNS_PATH = '/paseo-hub/runs'
export const EVENTS_PATH = '/paseo-hub/events'
export const OP_PATH = '/paseo-hub/op'
export const API_PATH = '/paseo-hub/api'

const MAX_BODY_BYTES = 16 * 1024
const PAGE_SIZE_MAX = 100
const RUN_STATUSES = ['running', 'finished', 'completed', 'failed', 'canceled', 'idle', 'archived']

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function readBody(req, limit = MAX_BODY_BYTES) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > limit) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export function runStatus(run, { running, archived }) {
  if (running) return 'running'
  if (archived || run.archivedAt) return 'archived'
  if (['finished', 'completed', 'failed', 'canceled'].includes(run.outcome)) return run.outcome
  return 'idle'
}

export function paginate(items, page, pageSize) {
  const size = Math.min(PAGE_SIZE_MAX, Math.max(1, Number.parseInt(pageSize, 10) || 20))
  const pages = Math.max(1, Math.ceil(items.length / size))
  const current = Math.min(pages, Math.max(1, Number.parseInt(page, 10) || 1))
  return { items: items.slice((current - 1) * size, current * size), total: items.length, page: current, pageSize: size, pages }
}

export function runStats(runs) {
  const counts = Object.fromEntries(RUN_STATUSES.map(status => [status, 0]))
  let waitingAttention = 0
  for (const run of runs) {
    counts[run.status] = (counts[run.status] ?? 0) + 1
    if (run.requiresAttention === true) waitingAttention += 1
  }
  const dayAgo = Date.now() - 86_400_000
  return {
    total: runs.length,
    last24h: runs.filter(run => Date.parse(run.createdAt) >= dayAgo).length,
    waitingAttention,
    ...counts,
  }
}

const matches = (query, ...fields) => {
  const needle = String(query ?? '').trim().toLowerCase()
  return needle === '' || fields.some(field => typeof field === 'string' && field.toLowerCase().includes(needle))
}

const matchesStatusFilter = (run, status) => {
  if (status === 'all') return true
  if (status === 'done') return run.status === 'finished' || run.status === 'completed'
  if (status === 'attention') return run.requiresAttention === true
  return run.status === status
}

export function registerHttpRoutes(ctx, {
  config,
  ready,
  api,
  getConnector,
  getStore,
  getJournal,
  getSecrets,
  runView,
  onFacetsChange,
  onSessionArchived,
}) {
  const owner = (res, peer) => {
    if (peer === undefined) { res.statusCode = 401; res.end(); return false }
    if (peer.principal.kind !== 'owner') { res.statusCode = 403; res.end(); return false }
    return true
  }

  const query = req => new URL(req.url ?? '/', 'http://x').searchParams

  async function runOp(sessionId, action) {
    const store = getStore()
    const journal = getJournal()
    const connector = getConnector()
    const secrets = getSecrets()
    const run = typeof sessionId === 'string' ? store.bySession(sessionId) : undefined
    if (run === undefined) throw new Error('Unknown Hub run')
    const archived = ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId) === true
    switch (action) {
      case 'cancel': {
        const agent = ctx.agents.get(sessionId)
        const active = agent !== undefined && (agent.status === 'running' || hasPendingInbox(agent) || hasActiveSubagents(ctx, agent))
        if (active) {
          ctx.sessionController.cancel({ sessionId })
          if (hasActiveSubagents(ctx, agent)) await stopActiveSubagents(ctx, agent)
        }
        journal.add({ kind: 'op.cancel', level: 'warn', message: 'Run stopped from the page', sessionId })
        onFacetsChange?.()
        break
      }
      case 'archive':
        if (!archived) await ctx.workspaceController.archiveSession({ sessionId, stopActivity: true })
        await store.update(sessionId, () => ({ archivedAt: new Date().toISOString() }))
        await secrets?.delete(sessionId).catch(() => {})
        onSessionArchived?.(sessionId)
        journal.add({ kind: 'op.archive', message: 'Run archived from the page', sessionId })
        onFacetsChange?.()
        break
      case 'restore':
        if (archived) await ctx.workspaceController.unarchiveSession({ sessionId })
        await store.update(sessionId, () => ({ archivedAt: null }))
        if (run.hub != null) {
          const liveAgent = ctx.agents.get(sessionId)
          if (liveAgent) await connector?.ensureHubMcp(sessionId, liveAgent)
        }
        journal.add({ kind: 'op.restore', message: 'Run restored from the page', sessionId })
        onFacetsChange?.()
        break
      case 'forget':
        if (!archived && !run.archivedAt) throw new Error('Archive the run before removing it from the list')
        await store.remove(run.key, { expectedSessionId: sessionId })
        await secrets?.delete(sessionId).catch(() => {})
        onSessionArchived?.(sessionId)
        connector?.clearSessionState(sessionId)
        journal.add({ kind: 'op.forget', message: `Run removed from the list (the DSH session stays): ${run.title ?? sessionId}`, sessionId })
        onFacetsChange?.()
        return { ok: true }
    }
    connector?.bridge?.publishUpdate(sessionId)
    const next = store.bySession(sessionId)
    return next === undefined ? { ok: true } : runView(next)
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' })
      try {
        await Promise.all([ready, waitForHostMachineKind(150)])
        const connector = getConnector()
        const store = getStore()
        const journal = getJournal()
        const presets = ctx.get('permissionPresets')
        const modes = resolveModes(config, presets?.catalog?.())
        const snap = connector.snapshot()
        const apiStatus = await api.status()
        const mcpOrigin = apiStatus.origin || snap.hubOrigin || null
        const allRuns = store.list().map(runView)
        sendJson(res, 200, {
          ...snap,
          api: apiStatus,
          mcp: {
            url: mcpOrigin ? `${mcpOrigin}/api/mcp` : null,
            configured: Boolean(apiStatus.configured && apiStatus.origin),
          },
          modes: modes.entries.map(entry => ({ id: entry.id, preset: entry.preset, label: entry.option?.name ?? entry.id })),
          defaultModeId: modes.defaultModeId,
          presetsAvailable: presets !== undefined,
          stats: runStats(allRuns),
          recent: allRuns.slice(0, 5),
          activity: journal.list().slice(0, 5),
          config: {
            agentPreset: config.agentPreset || null,
            listWorkspaces: config.listWorkspaces !== false,
            sessionUrlTemplate: config.sessionUrlTemplate || null,
            autoDenyUnattended: config.autoDenyUnattended !== false,
            sharedProjectPaths: Array.isArray(config.sharedProjectPaths) ? [...config.sharedProjectPaths] : [],
          },
        })
      } catch (error) {
        sendJson(res, 503, { message: `Paseo Hub storage is unavailable: ${formatError(error)}` })
      }
    },
  }), `paseo-hub: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: API_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' })
      const raw = await readBody(req, 8 * 1024 * 1024)
      if (raw === null) return sendJson(res, 413, { message: 'Hub API request exceeds the local 8 MiB limit' })
      let args
      try { args = JSON.parse(raw) } catch { return sendJson(res, 400, { message: 'Invalid JSON' }) }
      try {
        await ready
        const result = args?.action === 'configure' ? await api.configure(args)
          : args?.action === 'forget-key' ? await api.forget()
            : await api.run(args)
        sendJson(res, 200, result)
      } catch (error) {
        sendJson(res, error instanceof ApiError ? error.status : 400, apiFailure(error))
      }
    },
  }), `paseo-hub: POST ${API_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: RUNS_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' })
      try {
        await ready
        const store = getStore()
        const params = query(req)
        const status = params.get('status') || 'all'
        const q = params.get('q')
        const all = store.list().map(runView)
        const filtered = all.filter(run => matchesStatusFilter(run, status)
          && matches(q, run.title, run.sessionId, run.cwd, run.model, run.modeId))
        sendJson(res, 200, { ...paginate(filtered, params.get('page'), params.get('pageSize')), stats: runStats(all) })
      } catch (error) {
        sendJson(res, 503, { message: `Paseo Hub storage is unavailable: ${formatError(error)}` })
      }
    },
  }), `paseo-hub: GET ${RUNS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: EVENTS_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { message: 'GET only' })
      try {
        await ready
        const journal = getJournal()
        const params = query(req)
        const level = params.get('level') || 'all'
        const group = params.get('group') || 'all'
        const sessionId = params.get('sessionId')
        const q = params.get('q')
        const filtered = journal.list().filter(event => (level === 'all' || (level === 'problems' ? event.level !== 'info' : event.level === level))
          && (group === 'all' || event.kind.startsWith(`${group}.`))
          && (!sessionId || event.sessionId === sessionId)
          && matches(q, event.message, event.kind, event.sessionId))
        sendJson(res, 200, paginate(filtered, params.get('page'), params.get('pageSize')))
      } catch (error) {
        sendJson(res, 503, { message: `Paseo Hub storage is unavailable: ${formatError(error)}` })
      }
    },
  }), `paseo-hub: GET ${EVENTS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OP_PATH,
    handler: async (req, res, peer) => {
      if (!owner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { message: 'POST only' })
      const raw = await readBody(req)
      if (raw === null) return sendJson(res, 413, { message: 'Request body is too large' })
      let op
      try { op = JSON.parse(raw) } catch { return sendJson(res, 400, { message: 'Invalid JSON' }) }
      try {
        await ready
        const connector = getConnector()
        const journal = getJournal()
        switch (op?.action) {
          case 'sign-in': await connector.signIn({ origin: op.origin, apiKey: op.apiKey }); return sendJson(res, 200, connector.snapshot())
          case 'cancel-sign-in': connector.cancelSignIn(); return sendJson(res, 200, connector.snapshot())
          case 'reconnect': connector.reconnectNow(); return sendJson(res, 200, connector.snapshot())
          case 'disconnect': {
            const { warning } = await connector.disconnect()
            return sendJson(res, 200, { ...connector.snapshot(), warning })
          }
          case 'cancel-run': return sendJson(res, 200, await runOp(op.sessionId, 'cancel'))
          case 'archive-run': return sendJson(res, 200, await runOp(op.sessionId, 'archive'))
          case 'restore-run': return sendJson(res, 200, await runOp(op.sessionId, 'restore'))
          case 'forget-run': return sendJson(res, 200, await runOp(op.sessionId, 'forget'))
          case 'clear-activity': await journal.clear(); return sendJson(res, 200, { ok: true })
          default: return sendJson(res, 400, { message: `Unknown action: ${op?.action}` })
        }
      } catch (error) {
        sendJson(res, error instanceof HubHttpError || error instanceof Error ? 400 : 500, { message: formatError(error) })
      }
    },
  }), `paseo-hub: POST ${OP_PATH}`)
}
