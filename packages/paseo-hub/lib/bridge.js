import { randomUUID } from 'node:crypto'
import { open, realpath, stat } from 'node:fs/promises'
import { basename, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { HUB_PROVIDER, providerSnapshotEntry, resolveModes, splitHubModelId, validateAgent } from './catalog.js'
import { getCachedHostMachineKind, isHostMachineKindPrimed, resolveHostname, waitForHostMachineKind } from './machine.js'

export const HUB_SERVER = 'hub'
const MAX_AGENT_FILE_READ_BYTES = 10 * 1024 * 1024
const MAX_WORKSPACE_LABELS = 32
const SESSION_URL_PLACEHOLDER = '{agentId}'
const PROTOCOL_FEATURES = {
  hubAgentRpc: true,
  agentRequestReceipts: true,
  agentActiveTurnBehaviors: true,
  providersSnapshot: true,
  providersSnapshotCwd: true,
  hubAgentFileRead: true,
  backgroundWorkspaces: true,
  backgroundAgents: true,
}
const MIME = {
  '.txt': 'text/plain', '.md': 'text/markdown', '.json': 'application/json', '.csv': 'text/csv', '.html': 'text/html',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf', '.zip': 'application/zip', '.log': 'text/plain', '.yaml': 'text/yaml', '.yml': 'text/yaml',
  '.diff': 'text/x-diff', '.patch': 'text/x-diff',
}

class RpcError extends Error {
  constructor(message, code = 'rpc_error') {
    super(message)
    this.code = code
  }
}

function normalizeSessionUrlTemplate(value) {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 1000 || !trimmed.includes(SESSION_URL_PLACEHOLDER)) return undefined
  try {
    const parsed = new URL(trimmed.replaceAll(SESSION_URL_PLACEHOLDER, 'sample'))
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : undefined
  } catch {
    return undefined
  }
}

const textOf = content => (content ?? []).filter(block => block.type === 'text').map(block => block.text).join('')

function hasPendingInbox(agent) {
  const inbox = agent?.inbox
  if (!inbox) return false
  if (inbox.hasPending === true) return true
  return (inbox.nextTurn?.length ?? 0) > 0 || (inbox.nextStep?.length ?? 0) > 0
}

function hasActiveSubagents(ctx, agent) {
  if (!agent || agent.session?.header?.origin === 'subagent') return false
  const subagents = ctx.get?.('subagents')
  if (typeof subagents?.capacityOf !== 'function') return false
  try {
    return (subagents.capacityOf(agent)?.running ?? 0) > 0
  } catch {
    return false
  }
}

export function agentSnapshot(ctx, sessionId, run, options = {}) {
  const agent = ctx.agents.get(sessionId)
  const session = agent?.session ?? ctx.get?.('sessions')?.get?.(sessionId)
  const cwd = run?.worktree
    ? (session && ctx.get?.('workingDirectory')?.get(session)) ?? run.worktree.path
    : session?.header?.cwd ?? run?.cwd ?? ''
  const archived = ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId) === true
  const running = agent !== undefined && (agent.status === 'running' || hasPendingInbox(agent) || hasActiveSubagents(ctx, agent))
  const status = running ? 'running' : 'idle'
  const current = agent?.model?.current?.()
  const now = new Date().toISOString()
  return {
    id: sessionId,
    workspaceId: sessionId,
    provider: HUB_PROVIDER,
    cwd,
    model: current ? `${current.provider}/${current.model}` : run?.model ?? null,
    thinkingOptionId: current?.reasoningEffort ?? run?.thinkingOptionId ?? null,
    modeId: run?.modeId ?? null,
    status,
    title: run?.title ?? null,
    createdAt: run?.createdAt ?? now,
    updatedAt: now,
    ...archived ? { archivedAt: run?.archivedAt ?? now } : {},
    background: run?.background === true,
    labels: run?.labels && typeof run.labels === 'object' ? { ...run.labels } : {},
    capabilities: { supportsStreaming: true, supportsSessionPersistence: true, supportsDynamicModes: false, supportsMcpServers: true },
    persistence: null,
    requiresAttention: options.requiresAttention === true,
  }
}

export class HubBridge {
  constructor(ctx, options) {
    this.ctx = ctx
    this.send = options.send
    this.store = options.store
    this.config = options.config
    this.permissions = options.permissions
    this.daemonId = options.daemonId
    this.hostname = options.hostname !== undefined ? options.hostname : resolveHostname()
    this.machineKind = options.machineKind
    this.log = options.log
    this.journal = options.journal ?? { add() {} }
    this.watched = new Set()
    this.pendingAttention = new Map()
    this.observingDirectory = false
    this.pendingCreates = new Map()
    this.closed = false
  }

  close() {
    this.closed = true
    this.watched.clear()
    this.pendingAttention.clear()
  }

  emit(message) {
    if (this.closed) return
    try { this.send({ type: 'session', message }) } catch (error) { this.log('warn', `send failed: ${error?.message ?? error}`) }
  }

  reply(type, requestId, payload) {
    this.emit({ type, payload: { requestId, ...payload } })
  }

  rpcError(requestId, requestType, error) {
    this.emit({ type: 'rpc_error', payload: { requestId, requestType, error: error?.message ?? String(error) } })
  }

  isRelevant(sessionId) {
    return this.watched.has(sessionId) || (this.observingDirectory && this.store.bySession(sessionId) !== undefined)
  }

  serverInfo() {
    const sessionUrlTemplate = normalizeSessionUrlTemplate(this.config?.sessionUrlTemplate)
    const features = sessionUrlTemplate ? { ...PROTOCOL_FEATURES, sessionUrlTemplate } : PROTOCOL_FEATURES
    const emitInfo = machineKind => {
      this.emit({
        type: 'status',
        payload: {
          status: 'server_info',
          serverId: `dsh-${this.daemonId}`,
          hostname: this.hostname,
          version: 'dsh-paseo-hub',
          ...machineKind ? { machineKind } : {},
          permissions: this.permissions,
          features,
        },
      })
    }
    if (this.machineKind !== undefined) return emitInfo(this.machineKind)
    if (isHostMachineKindPrimed()) return emitInfo(getCachedHostMachineKind())
    return waitForHostMachineKind(150).then(emitInfo)
  }

  async receive(frame) {
    if (frame?.type === 'hello') return await this.serverInfo()
    if (frame?.type !== 'session' || typeof frame.message?.type !== 'string') return
    const message = frame.message
    const { type, requestId } = message
    try {
      switch (type) {
        case 'project.list.request': {
          const paths = this.permissions.includes('hub.execute') ? this.config.sharedProjectPaths ?? [] : []
          const projects = [...new Set(paths.filter(path => isAbsolute(path)))].map(path => ({
            projectId: path, projectDisplayName: basename(path) || path, projectRootPath: path,
          }))
          return this.reply('project.list.response', requestId, { projects })
        }
        case 'get_providers_snapshot_request': return await this.providersSnapshot(message)
        case 'refresh_providers_snapshot_request': return this.reply('refresh_providers_snapshot_response', requestId, { acknowledged: true })
        case 'provider.controls.list.request': return await this.providerControls(message)
        case 'hub.execution.agent.validate.request': return await this.validate(message)
        case 'create_agent_request': return await this.create(message)
        case 'fetch_agent_request': return this.reply('fetch_agent_response', requestId, { agent: this.fetchAgent(message.agentId) })
        case 'fetch_agents_request': return this.fetchAgents(message)
        case 'agent.timeline.set_subscription.request': return this.setTimelineSubscription(message)
        case 'send_agent_message_request': return await this.sendMessage(message)
        case 'cancel_agent_request': return this.cancel(message)
        case 'archive_workspace_request': return await this.archive(message)
        case 'workspace.recovery.inspect.request': return this.inspectRecovery(message)
        case 'workspace.recovery.restore.request': return await this.restore(message)
        case 'workspace.title.set.request': return await this.setTitle(message)
        case 'workspace.label.assignment.set.request': return await this.setLabel(message)
        case 'hub.agent.file.read.request': return await this.readFile(message)
        default:
          if (typeof requestId === 'string') this.rpcError(requestId, type, new Error(`${type} is not supported by DeepSeek Harness`))
      }
    } catch (error) {
      if (typeof requestId !== 'string') return
      this.log('warn', `${type} failed: ${error?.message ?? error}`)
      this.journal.add({
        kind: type === 'create_agent_request' ? 'run.create-failed' : 'hub.request-failed',
        level: 'error',
        message: `${type} failed: ${error?.message ?? error}`,
        sessionId: typeof message.agentId === 'string' ? message.agentId : typeof message.workspaceId === 'string' ? message.workspaceId : null,
      })
      if (type === 'create_agent_request') {
        return this.emit({
          type: 'status',
          payload: {
            status: 'agent_create_failed',
            requestId,
            error: error?.message ?? String(error),
            errorCode: typeof error?.code === 'string' ? error.code : 'create_failed',
          },
        })
      }
      if (type === 'send_agent_message_request') return this.reply('send_agent_message_response', requestId, { agentId: message.agentId, accepted: false, error: error?.message ?? String(error) })
      this.rpcError(requestId, type, error)
    }
  }

  async catalogs() {
    const [catalog, permissions] = await Promise.all([
      this.ctx.modelController.catalog(),
      Promise.resolve(this.ctx.get?.('permissionPresets')?.catalog?.()),
    ])
    return { catalog, modes: resolveModes(this.config, permissions) }
  }

  async providersSnapshot(message) {
    const { catalog, modes } = await this.catalogs()
    const now = new Date()
    this.reply('get_providers_snapshot_response', message.requestId, {
      ...message.cwd === undefined ? {} : { cwd: message.cwd },
      entries: [providerSnapshotEntry({ catalog, modes, now })],
      generatedAt: now.toISOString(),
    })
  }

  async providerControls(message) {
    const draft = message.draftConfig ?? {}
    const provider = typeof draft.provider === 'string' && draft.provider ? draft.provider : HUB_PROVIDER
    const fetchedAt = new Date().toISOString()
    if (provider !== HUB_PROVIDER) {
      this.reply('provider.controls.list.response', message.requestId, {
        provider,
        error: `This DeepSeek Harness host runs only provider '${HUB_PROVIDER}'`,
        fetchedAt,
      })
      return
    }
    try {
      await this.catalogs()
      this.reply('provider.controls.list.response', message.requestId, {
        provider,
        controls: [],
        options: {},
        error: null,
        fetchedAt,
      })
    } catch (error) {
      this.reply('provider.controls.list.response', message.requestId, {
        provider,
        error: error?.message ?? String(error),
        fetchedAt,
      })
    }
  }

  async validate(message) {
    let issues = []
    let error = null
    try {
      const cwd = message.cwd
      const catalogs = await this.catalogs()
      issues = validateAgent({
        provider: message.provider,
        ...cwd === undefined ? {} : { cwd },
        model: message.model,
        modeId: message.modeId,
        thinkingOptionId: message.thinkingOptionId,
        providerOptions: message.providerOptions,
      }, catalogs)
    } catch (failure) {
      error = failure?.message ?? String(failure)
    }
    this.emit({
      type: 'hub.execution.agent.validate.response',
      payload: { requestId: message.requestId, valid: error === null && issues.length === 0, issues, error },
    })
  }

  hasPendingAttention(sessionId) {
    return (this.pendingAttention.get(sessionId)?.size ?? 0) > 0
  }

  fetchAgent(agentId) {
    const run = this.store.bySession(agentId)
    if (run === undefined && this.ctx.agents.get(agentId) === undefined) return null
    return agentSnapshot(this.ctx, agentId, run, { requiresAttention: this.hasPendingAttention(agentId) })
  }

  fetchAgents(message) {
    if (message.subscribe) this.observingDirectory = true
    const entries = this.store.sessions().map(sessionId => ({ agent: this.fetchAgent(sessionId) })).filter(entry => entry.agent)
    this.reply('fetch_agents_response', message.requestId, {
      subscriptionId: message.subscribe?.subscriptionId ?? null,
      entries,
      pageInfo: { nextCursor: null, prevCursor: null, hasMore: false },
    })
  }

  setTimelineSubscription(message) {
    this.watched = new Set(Array.isArray(message.agentIds) ? message.agentIds : [])
    this.reply('agent.timeline.set_subscription.response', message.requestId, { agentIds: [...this.watched] })
  }

  async create(message) {
    const key = typeof message.idempotencyKey === 'string' ? message.idempotencyKey : undefined
    if (key !== undefined && this.pendingCreates.has(key)) {
      const sessionId = await this.pendingCreates.get(key)
      return this.acknowledgeCreate(message.requestId, sessionId)
    }
    const task = this.createSession(message, key)
    if (key !== undefined) this.pendingCreates.set(key, task)
    try {
      const sessionId = await task
      this.acknowledgeCreate(message.requestId, sessionId)
    } finally {
      if (key !== undefined) this.pendingCreates.delete(key)
    }
  }

  acknowledgeCreate(requestId, sessionId) {
    this.emit({
      type: 'status',
      payload: {
        status: 'agent_created',
        requestId,
        agentId: sessionId,
        agent: agentSnapshot(this.ctx, sessionId, this.store.bySession(sessionId), { requiresAttention: this.hasPendingAttention(sessionId) }),
      },
    })
  }

  async createSession(message, key) {
    const config = message.config ?? {}
    if (config.provider !== HUB_PROVIDER) throw new RpcError(`This DeepSeek Harness host runs only provider '${HUB_PROVIDER}', not '${config.provider}'`, 'unsupported_provider')
    const existing = key === undefined ? undefined : this.store.byKey(key)
    if (existing !== undefined && (this.ctx.agents.get(existing.sessionId) !== undefined || await this.sessionExists(existing.sessionId))) {
      return existing.sessionId
    }
    if (typeof config.cwd !== 'string' || !isAbsolute(config.cwd)) throw new RpcError('Hub agent cwd must be an absolute path', 'invalid_cwd')
    const { catalog, modes } = await this.catalogs()
    const issues = validateAgent({
      provider: config.provider,
      cwd: config.cwd,
      model: config.model,
      modeId: config.modeId,
      thinkingOptionId: config.thinkingOptionId,
      providerOptions: config.providerOptions,
    }, { catalog, modes })
    if (issues.length > 0) throw new RpcError(issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; '), 'invalid_agent_config')
    const modeId = config.modeId ?? modes.defaultModeId
    const preset = modes.entries.find(entry => entry.id === modeId)?.preset
    if (preset === undefined) throw new RpcError('No DSH permission preset is configured for Hub runs', 'missing_permission_preset')

    const hub = config.mcpServers?.[HUB_SERVER]
    if (hub !== undefined && (hub.type !== 'http' || typeof hub.url !== 'string')) throw new RpcError('Hub MCP server must be an HTTP server', 'invalid_mcp_server')
    const preapproved = (config.toolPolicy?.preapproved ?? []).filter(grant => grant?.kind === 'mcp' && grant.server === HUB_SERVER).map(grant => grant.tool)
    for (const name of Object.keys(config.mcpServers ?? {})) {
      if (name !== HUB_SERVER) throw new RpcError(`MCP server '${name}' is not supported; only Hub's own server is mounted`, 'unsupported_mcp_server')
    }

    const target = message.worktree
    let worktrees
    if (target !== undefined) {
      worktrees = this.ctx.get?.('worktrees')
      if (worktrees === undefined) throw new RpcError('Hub asked for a worktree, but this DSH profile has no worktree service (enable Change requests & worktrees)')
      if (target.mode !== 'branch-off') throw new RpcError(`Worktree mode '${target.mode}' is not supported on DeepSeek Harness; use branch-off`)
    }

    const sessionId = `session-${randomUUID()}`
    let record = {
      key: key ?? sessionId,
      sessionId,
      cwd: config.cwd,
      model: config.model ?? null,
      thinkingOptionId: config.thinkingOptionId ?? null,
      modeId,
      preset,
      title: typeof config.title === 'string' ? config.title : null,
      background: message.background === true,
      hub: hub === undefined ? null : { url: hub.url, headers: hub.headers ?? {} },
      preapproved,
      env: sanitizeEnv(message.env),
      worktree: null,
      createdAt: new Date().toISOString(),
      archivedAt: null,
      outcome: 'created',
      turns: 0,
      lastActivityAt: null,
      lastError: null,
      finishedAt: null,
    }
    await this.store.put(record)
    let ownsSession = false
    try {
      const created = await this.ctx.sessionController.create({
        cwd: config.cwd,
        sessionId,
        ...this.config.agentPreset ? { agentPreset: this.config.agentPreset } : {},
      })
      if (created.sessionId !== sessionId) throw new Error(`DSH reused session ${created.sessionId} instead of creating ${sessionId}`)
      ownsSession = true
      const agent = this.ctx.agents.get(sessionId)
      if (agent === undefined) throw new Error('the created DSH session has no live agent')
      const permissionPresets = this.ctx.get?.('permissionPresets')
      if (permissionPresets === undefined) throw new Error('permission presets are unavailable, so the Hub mode cannot be applied')
      permissionPresets.set(agent.session, preset)
      if (worktrees !== undefined) {
        const { branch, path } = await worktrees.create(agent, { name: target.newBranch, ...target.base ? { from: target.base } : {} })
        record = { ...record, cwd: path, worktree: { branch, path } }
        await this.store.put(record)
      }
      const split = config.model === undefined ? undefined : splitHubModelId(config.model)
      if (split !== undefined || config.thinkingOptionId !== undefined) {
        const current = agent.model.current?.() ?? catalog.default
        const selected = {
          provider: split?.provider ?? current.provider,
          model: split?.model ?? current.model,
          ...config.thinkingOptionId === undefined ? {} : { reasoningEffort: config.thinkingOptionId },
        }
        await this.ctx.get?.('llm')?.resolveCallConfig?.(selected)
        agent.model.select(selected)
      }
      if (record.title) await this.ctx.sessionController.rename({ sessionId, title: record.title.slice(0, 200) }).catch(() => {})
      await this.listWorkspace(record.cwd)
      this.journal.add({ kind: 'run.created', message: `Run started: ${record.title ?? sessionId} (${modeId}${record.model ? `, ${record.model}` : ''})`, sessionId })
      return sessionId
    } catch (error) {
      if (worktrees !== undefined && ownsSession) {
        try {
          await this.ctx.workspaceController.archiveSession({ sessionId, stopActivity: true })
        } catch (failure) {
          this.log('warn', `could not archive failed Hub session ${sessionId}: ${failure?.message ?? failure}`)
        }
      }
      await this.store.remove(record.key).catch(() => {})
      throw error
    }
  }

  async listWorkspace(cwd) {
    if (this.config.listWorkspaces === false) return
    try {
      await this.ctx.workspaceController.create({ path: cwd })
    } catch (error) {
      this.log('warn', `could not add ${cwd} to the workspace list: ${error?.message ?? error}`)
    }
  }

  async sessionExists(sessionId) {
    try {
      const found = await this.ctx.sessionController.resolveAgent(sessionId)
      return !('error' in found)
    } catch {
      return false
    }
  }

  async ensureSessionReady(sessionId, run) {
    let restored = false
    const archivedInRegistry = this.ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId) === true
    if (archivedInRegistry) {
      await this.ctx.workspaceController.unarchiveSession({ sessionId })
      restored = true
    }
    if (run.archivedAt !== null) {
      await this.store.put({ ...run, archivedAt: null })
      restored = true
    }
    if (this.ctx.agents.get(sessionId) === undefined) {
      const found = await this.ctx.sessionController.resolveAgent(sessionId)
      if (found && typeof found === 'object' && 'error' in found && found.error) {
        throw new RpcError(found.error?.message ?? String(found.error))
      }
      restored = true
    }
    if (restored) {
      this.journal.add({ kind: 'run.restored', message: 'Hub woke the run for an incoming message', sessionId })
      this.publishUpdate(sessionId)
    }
    return restored
  }

  async sendMessage(message) {
    const run = this.store.bySession(message.agentId)
    if (run === undefined) throw new RpcError(`Agent ${message.agentId} is not a Hub agent on this host`)
    const mode = message.activeTurnBehavior ?? 'queue'
    if (mode !== 'queue' && mode !== 'steer' && mode !== 'interrupt') {
      throw new RpcError(`DSH does not support activeTurnBehavior "${mode}" for Hub messages; send with queue, steer, or interrupt instead`)
    }
    const restored = await this.ensureSessionReady(message.agentId, run)
    const running = this.ctx.agents.get(message.agentId)?.status === 'running'
    if (mode === 'interrupt' && running) {
      this.ctx.sessionController.cancel({ sessionId: message.agentId })
    }
    const promptMode = mode === 'steer' && running ? 'steer' : 'queue'
    await this.ctx.sessionController.prompt({
      requestId: String(message.messageId ?? message.requestId),
      sessionId: message.agentId,
      mode: promptMode,
      content: [{ type: 'text', text: String(message.text ?? '') }],
    }, AbortSignal.timeout(30_000))
    const guidance = !running
      ? restored
        ? 'DSH restored the session and started a new turn with your message.'
        : 'The session was idle; DSH started a new turn with your message.'
      : mode === 'interrupt'
        ? 'DSH canceled the running turn and queued your message to start a new turn.'
        : mode === 'steer'
          ? 'DSH accepted next-step input for the running turn. This does not confirm that a running model received it.'
          : 'DSH accepted the follow-up for a turn after any current one. This does not confirm execution.'
    this.journal.add({ kind: 'run.message', message: `Hub follow-up (${mode}): ${guidance} ${String(message.text ?? '').slice(0, 160)}`, sessionId: message.agentId })
    this.reply('send_agent_message_response', message.requestId, { agentId: message.agentId, accepted: true, deliveryStatus: 'queued', activeTurnBehavior: mode, guidance, error: null })
  }

  cancel(message) {
    const agent = this.ctx.agents.get(message.agentId)
    if (agent !== undefined && agent.status === 'running') this.ctx.sessionController.cancel({ sessionId: message.agentId })
    this.journal.add({ kind: 'run.canceled', level: 'warn', message: 'Hub canceled the run', sessionId: message.agentId })
    this.reply('cancel_agent_response', message.requestId, { agentId: message.agentId, success: true, error: null })
  }

  async archive(message) {
    const sessionId = message.workspaceId
    const run = this.store.bySession(sessionId)
    if (run === undefined) throw new RpcError(`Workspace ${sessionId} is not a Hub workspace on this host`)
    if (!this.ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId)) {
      await this.ctx.workspaceController.archiveSession({ sessionId, stopActivity: true })
    }
    await this.store.put({ ...run, archivedAt: new Date().toISOString() })
    this.journal.add({ kind: 'run.archived', message: 'Hub archived the run', sessionId })
    this.reply('archive_workspace_response', message.requestId, { workspaceId: sessionId, success: true, error: null })
    this.publishUpdate(sessionId)
  }

  inspectRecovery(message) {
    const sessionId = message.workspaceId
    const archived = this.ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId) === true
    const known = this.store.bySession(sessionId) !== undefined
    const state = !known
      ? { kind: 'unavailable', reason: 'workspace_not_found' }
      : archived ? { kind: 'recoverable' } : { kind: 'unavailable', reason: 'workspace_not_archived' }
    this.reply('workspace.recovery.inspect.response', message.requestId, { state })
  }

  async restore(message) {
    const sessionId = message.workspaceId
    const run = this.store.bySession(sessionId)
    if (run === undefined) throw new RpcError(`Workspace ${sessionId} is not a Hub workspace on this host`)
    if (this.ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId)) {
      await this.ctx.workspaceController.unarchiveSession({ sessionId })
    }
    await this.ctx.sessionController.resolveAgent(sessionId)
    await this.store.put({ ...run, archivedAt: null })
    this.journal.add({ kind: 'run.restored', message: 'Hub restored the run', sessionId })
    this.reply('workspace.recovery.restore.response', message.requestId, { workspaceId: sessionId, accepted: true, error: null })
    this.publishUpdate(sessionId)
  }

  async setTitle(message) {
    const sessionId = message.workspaceId
    const run = this.store.bySession(sessionId)
    const title = typeof message.title === 'string' ? message.title.trim().slice(0, 200) : ''
    if (run !== undefined && title) {
      await this.ctx.sessionController.rename({ sessionId, title })
      await this.store.put({ ...run, title })
    }
    this.reply('workspace.title.set.response', message.requestId, { workspaceId: sessionId, accepted: run !== undefined, title: title || null, error: run === undefined ? 'unknown workspace' : null })
  }

  async setLabel(message) {
    const sessionId = message.workspaceId
    const run = typeof sessionId === 'string' ? this.store.bySession(sessionId) : undefined
    const rawName = typeof message.label?.name === 'string' ? message.label.name.trim().slice(0, 100) : ''
    const assigned = message.assigned !== false
    let workspaceLabels = []
    if (run !== undefined && rawName) {
      const nextLabels = { ...(run.labels && typeof run.labels === 'object' ? run.labels : {}) }
      if (assigned) {
        if (Object.keys(nextLabels).length < MAX_WORKSPACE_LABELS || rawName in nextLabels) {
          nextLabels[rawName] = typeof message.label === 'object' && message.label !== null ? message.label : { name: rawName }
        }
      } else {
        delete nextLabels[rawName]
      }
      await this.store.put({ ...run, labels: nextLabels })
      workspaceLabels = Object.keys(nextLabels)
      this.publishUpdate(sessionId)
    } else if (rawName && assigned) {
      workspaceLabels = [rawName]
    }
    this.reply('workspace.label.assignment.set.response', message.requestId, { label: message.label, workspaceLabels })
  }

  onAttentionOpen(sessionId, info) {
    if (this.closed || typeof sessionId !== 'string' || this.store.bySession(sessionId) === undefined) return
    const reqId = typeof info?.requestId === 'string' && info.requestId ? info.requestId : randomUUID()
    let set = this.pendingAttention.get(sessionId)
    if (set === undefined) {
      set = new Set()
      this.pendingAttention.set(sessionId, set)
    }
    set.add(reqId)
    if (info?.kind === 'question') {
      this.stream(sessionId, {
        type: 'attention_required',
        requestId: reqId,
        ...info.title ? { title: info.title } : {},
        ...info.reason ? { reason: info.reason } : {},
      })
    } else {
      this.stream(sessionId, {
        type: 'permission_requested',
        request: {
          id: reqId,
          ...info?.toolName ? { toolName: info.toolName } : {},
          ...info?.title ? { title: info.title } : {},
          ...info?.reason ? { reason: info.reason } : {},
        },
      })
    }
    this.publishUpdate(sessionId)
  }

  onAttentionClose(sessionId, info) {
    if (this.closed || typeof sessionId !== 'string') return
    const reqId = typeof info?.requestId === 'string' ? info.requestId : ''
    const set = this.pendingAttention.get(sessionId)
    if (set !== undefined) {
      if (reqId) set.delete(reqId)
      else set.clear()
      if (set.size === 0) this.pendingAttention.delete(sessionId)
    }
    if (this.store.bySession(sessionId) === undefined) return
    this.stream(sessionId, {
      type: 'permission_resolved',
      ...reqId ? { requestId: reqId } : {},
      ...info?.resolution ? { resolution: info.resolution } : {},
    })
    this.publishUpdate(sessionId)
  }

  async readFile(message) {
    try {
      const run = this.store.bySession(message.agentId)
      if (run === undefined) throw new Error('unknown Hub agent')
      const session = this.ctx.agents.get(message.agentId)?.session
      const currentCwd = session && this.ctx.get?.('workingDirectory')?.get(session)
      const cwdRoot = await realpath(currentCwd ?? run.worktree?.path ?? session?.header?.cwd ?? run.cwd)
      const target = await realpath(resolve(cwdRoot, String(message.path ?? '')))
      const inside = relative(cwdRoot, target)
      if (inside === '' || inside.startsWith('..') || isAbsolute(inside) || inside.split(sep)[0] === '..') throw new Error('path is outside the agent working directory')
      const info = await stat(target)
      if (!info.isFile()) throw new Error('path is not a file')
      const maxBytes = typeof message.maxBytes === 'number' && Number.isFinite(message.maxBytes) && message.maxBytes > 0
        ? Math.min(Math.floor(message.maxBytes), MAX_AGENT_FILE_READ_BYTES)
        : MAX_AGENT_FILE_READ_BYTES
      if (info.size > maxBytes) throw new Error(`File ${inside} is larger than ${maxBytes} bytes`)
      const handle = await open(target, 'r')
      let bytes
      try { bytes = await handle.readFile() } finally { await handle.close() }
      if (bytes.byteLength > maxBytes) throw new Error(`File ${inside} is larger than ${maxBytes} bytes`)
      this.reply('hub.agent.file.read.response', message.requestId, {
        file: {
          path: inside.split(sep).join('/'),
          fileName: basename(target),
          mimeType: MIME[extname(target).toLowerCase()] ?? 'application/octet-stream',
          size: bytes.byteLength,
          contentBase64: bytes.toString('base64'),
        },
        error: null,
      })
    } catch (error) {
      this.reply('hub.agent.file.read.response', message.requestId, { file: null, error: error?.message ?? String(error) })
    }
  }

  publishUpdate(sessionId) {
    if (!this.isRelevant(sessionId)) return
    this.emit({
      type: 'agent_update',
      payload: {
        kind: 'upsert',
        agent: agentSnapshot(this.ctx, sessionId, this.store.bySession(sessionId), { requiresAttention: this.hasPendingAttention(sessionId) }),
      },
    })
  }

  stream(sessionId, event) {
    if (!this.watched.has(sessionId)) return
    this.emit({ type: 'agent_stream', payload: { agentId: sessionId, event: { provider: HUB_PROVIDER, ...event }, timestamp: new Date().toISOString() } })
  }

  onStatus(sessionId) {
    this.publishUpdate(sessionId)
  }

  onSessionEvent(sessionId, event, resultToolName) {
    switch (event.type) {
      case 'turn/start':
        return this.stream(sessionId, { type: 'turn_started' })
      case 'turn/end': {
        const reason = event.data.reason
        if (reason?.kind === 'aborted') return this.stream(sessionId, { type: 'turn_canceled', reason: 'interrupted' })
        if (reason?.kind === 'error') return this.stream(sessionId, { type: 'turn_failed', error: reason.error?.message ?? 'DSH turn failed' })
        return this.stream(sessionId, { type: 'turn_completed' })
      }
      case 'user/message': {
        if (event.data.source?.kind !== 'user') return
        return this.stream(sessionId, { type: 'timeline', item: { type: 'user_message', text: textOf(event.data.content), messageId: event.data.source.rpcId ?? event.data.id } })
      }
      case 'assistant/message': {
        const message = event.data.message
        const reasoning = (message.content ?? []).filter(block => block.type === 'reasoning').map(block => block.text).join('')
        if (reasoning) this.stream(sessionId, { type: 'timeline', item: { type: 'reasoning', text: reasoning } })
        const text = textOf(message.content)
        if (text) this.stream(sessionId, { type: 'timeline', item: { type: 'assistant_message', text, messageId: message.id } })
        return
      }
      case 'tool/call': {
        return this.stream(sessionId, { type: 'timeline', item: toolItem(event.data.callId, event.data.name, 'running', event.data.arguments) })
      }
      case 'tool/result': {
        const callId = event.data.message.toolCallId
        const name = resultToolName ?? 'tool'
        const failed = event.data.message.isError === true
        return this.stream(sessionId, { type: 'timeline', item: toolItem(callId, name, failed ? 'failed' : 'completed', undefined, failed ? textOf(event.data.message.content).slice(0, 2000) || 'failed' : null) })
      }
    }
  }
}

function toolItem(callId, name, status, args, error = null) {
  let input = null
  if (typeof args === 'string' && args) {
    try { input = JSON.parse(args) } catch { input = args }
  }
  return {
    type: 'tool_call',
    callId,
    name,
    status,
    error,
    detail: { type: 'unknown', input, output: null },
  }
}

function sanitizeEnv(env) {
  const result = {}
  for (const [key, value] of Object.entries(env ?? {})) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || key.toUpperCase().startsWith('DSH_')) continue
    if (typeof value !== 'string' || value.includes('\0')) continue
    result[key] = value
  }
  return result
}
