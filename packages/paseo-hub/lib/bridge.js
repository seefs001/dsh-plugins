import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { open, realpath } from 'node:fs/promises'
import { basename, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'
import { HUB_PROVIDER, providerSnapshotEntry, resolveModes, splitHubModelId, validateAgent } from './catalog.js'
import { getCachedHostMachineKind, isHostMachineKindPrimed, resolveHostname, waitForHostMachineKind } from './machine.js'
import {
  HUB_SERVER,
  formatError,
  hasActiveSubagents,
  hasPendingInbox,
  sanitizeEnv,
  sanitizeHeaders,
  stopActiveSubagents,
  stopRun,
} from './shared.js'

export { HUB_SERVER }

const execFileAsync = promisify(execFile)
const MAX_AGENT_FILE_READ_BYTES = 25 * 1024 * 1024
const MAX_WORKSPACE_LABELS = 32
const MAX_RECENT_MESSAGE_IDS = 32
const GIT_FETCH_TIMEOUT_MS = 30_000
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

function sanitizeBranchSlug(value) {
  const cleaned = String(value ?? '').trim().replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48)
  return cleaned || 'branch'
}

function pickCleanMeta(candidates, maxLen = 120) {
  for (const raw of candidates) {
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim().replace(/[\r\n\t]+/g, ' ').slice(0, maxLen)
    }
  }
  return null
}

function extractLabelMeta(labels, keys) {
  if (!labels || typeof labels !== 'object') return null
  for (const key of keys) {
    const entry = labels[key]
    const hit = pickCleanMeta([
      typeof entry === 'string' ? entry : null,
      entry?.value,
      entry?.slug,
      entry?.name && entry.name !== key ? entry.name : null,
    ])
    if (hit) return hit
  }
  for (const [k, entry] of Object.entries(labels)) {
    const rawKey = typeof k === 'string' ? k.trim() : ''
    for (const prefix of keys) {
      if (rawKey.startsWith(`${prefix}:`) || rawKey.startsWith(`${prefix}=`)) {
        const suffix = rawKey.slice(prefix.length + 1).trim()
        if (suffix) return suffix.slice(0, 120)
      }
      const entryName = typeof entry?.name === 'string' ? entry.name.trim() : ''
      if (entryName.startsWith(`${prefix}:`) || entryName.startsWith(`${prefix}=`)) {
        const suffix = entryName.slice(prefix.length + 1).trim()
        if (suffix) return suffix.slice(0, 120)
      }
    }
  }
  return null
}

function sanitizeInitialLabels(rawLabels) {
  if (!rawLabels || typeof rawLabels !== 'object' || Array.isArray(rawLabels)) return {}
  const out = {}
  let count = 0
  for (const [k, v] of Object.entries(rawLabels)) {
    if (count >= MAX_WORKSPACE_LABELS) break
    const name = typeof k === 'string' ? k.trim().slice(0, 100) : ''
    if (!name) continue
    out[name] = typeof v === 'object' && v !== null ? v : { name, value: typeof v === 'string' ? v.trim().slice(0, 120) : undefined }
    count += 1
  }
  return out
}

async function readBoundedFile(handle, expectedSize, maxBytes, label) {
  const cap = maxBytes + 1
  const chunks = []
  let total = 0
  let chunkBuf = Buffer.allocUnsafe(Math.min(Math.max(expectedSize + 1, 1), cap))
  let chunkOffset = 0
  while (total < cap) {
    if (chunkOffset === chunkBuf.length) {
      chunks.push(chunkBuf)
      chunkBuf = Buffer.allocUnsafe(Math.min(64 * 1024, cap - total))
      chunkOffset = 0
    }
    const { bytesRead } = await handle.read(chunkBuf, chunkOffset, chunkBuf.length - chunkOffset, null)
    if (bytesRead === 0) break
    chunkOffset += bytesRead
    total += bytesRead
    if (total > maxBytes) throw new Error(`File ${label} is larger than ${maxBytes} bytes`)
  }
  if (chunks.length === 0) return chunkBuf.subarray(0, chunkOffset)
  if (chunkOffset > 0) chunks.push(chunkBuf.subarray(0, chunkOffset))
  return Buffer.concat(chunks, total)
}

async function setupWorktree(worktrees, agent, target, cwd, sessionId) {
  if (target.mode === 'branch-off') {
    const { branch, path } = await worktrees.create(agent, {
      name: target.newBranch,
      ...target.base ? { from: target.base } : {},
    })
    return { branch, path }
  }
  if (target.mode === 'checkout-branch') {
    const branchName = target.branch.trim()
    if (typeof worktrees.enter === 'function') {
      try {
        const entered = await worktrees.enter(agent, { name: branchName })
        if (entered?.path) return { branch: entered.branch ?? branchName, path: entered.path }
      } catch {}
    }
    const wtName = `paseo-${sanitizeBranchSlug(branchName)}-${sessionId.slice(-8)}`
    const attempts = branchName.includes('/')
      ? [
          { name: wtName, from: branchName, fetch: true },
          { name: wtName, from: branchName },
        ]
      : [
          { name: wtName, from: branchName },
          { name: wtName, from: `origin/${branchName}`, fetch: true },
        ]
    let lastError = null
    for (const req of attempts) {
      try {
        const created = await worktrees.create(agent, req)
        return { branch: created.branch ?? branchName, path: created.path }
      } catch (error) {
        lastError = error
      }
    }
    throw new RpcError(`Could not check out branch '${branchName}': ${formatError(lastError)}`, 'worktree_checkout_failed')
  }
  if (target.mode === 'checkout-pr') {
    const prNum = target.prNumber
    const wtName = `pr-${prNum}-${sessionId.slice(-8)}`
    const localRef = `refs/paseo/pr-${prNum}`
    let fetched = false
    try {
      await execFileAsync(
        'git',
        ['fetch', 'origin', `pull/${prNum}/head:${localRef}`],
        { cwd, timeout: GIT_FETCH_TIMEOUT_MS, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } },
      )
      fetched = true
    } catch {}
    const candidates = fetched
      ? [{ name: wtName, from: localRef }]
      : [{ name: wtName, from: `pull/${prNum}/head` }]
    let lastError = null
    for (const req of candidates) {
      try {
        const created = await worktrees.create(agent, req)
        return { branch: created.branch ?? wtName, path: created.path }
      } catch (error) {
        lastError = error
      }
    }
    throw new RpcError(`Could not check out PR #${prNum}: ${formatError(lastError)}`, 'worktree_checkout_failed')
  }
  throw new RpcError(`Worktree mode '${target.mode}' is not supported on DeepSeek Harness`, 'unsupported_worktree_mode')
}

const textOf = content => (content ?? []).filter(block => block.type === 'text').map(block => block.text).join('')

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
    this.secrets = options.secrets ?? null
    this.config = options.config
    this.permissions = options.permissions
    this.daemonId = options.daemonId
    this.hostname = options.hostname !== undefined ? options.hostname : resolveHostname()
    this.machineKind = options.machineKind
    this.log = options.log
    this.journal = options.journal ?? { add() {} }
    this.ensureHubMcp = typeof options.ensureHubMcp === 'function' ? options.ensureHubMcp : null
    this.onServerInfoSent = typeof options.onServerInfoSent === 'function' ? options.onServerInfoSent : null
    this.onFacetsChange = typeof options.onFacetsChange === 'function' ? options.onFacetsChange : null
    this.onSessionArchived = typeof options.onSessionArchived === 'function' ? options.onSessionArchived : null
    this.watched = new Set()
    this.ownsPendingAttention = !options.pendingAttention
    this.pendingAttention = options.pendingAttention ?? new Map()
    this.recentMessageIds = options.recentMessageIds ?? new Map()
    this.pendingMessages = options.pendingMessages ?? new Map()
    this.observingDirectory = false
    this.pendingCreates = options.pendingCreates ?? new Map()
    this.closed = false
  }

  close() {
    this.closed = true
    this.watched.clear()
    if (this.ownsPendingAttention) this.pendingAttention.clear()
  }

  emit(message) {
    if (this.closed) return
    try { this.send({ type: 'session', message }) } catch (error) { this.log('warn', `send failed: ${formatError(error)}`) }
  }

  reply(type, requestId, payload) {
    this.emit({ type, payload: { requestId, ...payload } })
  }

  rpcError(requestId, requestType, error) {
    const code = typeof error?.code === 'string' && error.code ? error.code : undefined
    this.emit({
      type: 'rpc_error',
      payload: {
        requestId,
        requestType,
        error: formatError(error),
        ...code ? { code } : {},
      },
    })
  }

  isRelevant(sessionId) {
    return this.watched.has(sessionId) || (this.observingDirectory && this.store.bySession(sessionId) !== undefined)
  }

  async updateRun(sessionId, fn) {
    if (typeof this.store.update === 'function') return this.store.update(sessionId, fn)
    const run = this.store.bySession(sessionId)
    if (run === undefined) return undefined
    const patch = await fn(run)
    if (!patch) return run
    const next = { ...run, ...patch }
    await this.store.put(next)
    return next
  }

  serverInfo() {
    const sessionUrlTemplate = normalizeSessionUrlTemplate(this.config?.sessionUrlTemplate)
    const features = sessionUrlTemplate ? { ...PROTOCOL_FEATURES, sessionUrlTemplate } : PROTOCOL_FEATURES
    const emitInfo = machineKind => {
      if (this.closed) return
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
      this.onServerInfoSent?.()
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
        case 'refresh_providers_snapshot_request': return await this.refreshProvidersSnapshot(message)
        case 'hub.execution.agent.validate.request': return await this.validate(message)
        case 'create_agent_request': return await this.create(message)
        case 'fetch_agent_request': return this.reply('fetch_agent_response', requestId, { agent: this.fetchAgent(message.agentId) })
        case 'fetch_agents_request': return this.fetchAgents(message)
        case 'agent.timeline.set_subscription.request': return this.setTimelineSubscription(message)
        case 'send_agent_message_request': return await this.sendMessage(message)
        case 'cancel_agent_request': return await this.cancel(message)
        case 'archive_workspace_request': return await this.archive(message)
        case 'workspace.recovery.inspect.request': return this.inspectRecovery(message)
        case 'workspace.recovery.restore.request': return await this.restore(message)
        case 'workspace.title.set.request': return await this.setTitle(message)
        case 'workspace.label.assignment.set.request': return await this.setLabel(message)
        case 'hub.agent.file.read.request': return await this.readFile(message)
        default:
          if (typeof requestId === 'string') this.rpcError(requestId, type, new RpcError(`${type} is not supported by DeepSeek Harness`, 'unsupported_request'))
      }
    } catch (error) {
      if (typeof requestId !== 'string') return
      this.log('warn', `${type} failed: ${formatError(error)}`)
      this.journal.add({
        kind: type === 'create_agent_request' ? 'run.create-failed' : 'hub.request-failed',
        level: 'error',
        message: `${type} failed: ${formatError(error)}`,
        sessionId: typeof message.agentId === 'string' ? message.agentId : typeof message.workspaceId === 'string' ? message.workspaceId : null,
      })
      if (type === 'create_agent_request') {
        return this.emit({
          type: 'status',
          payload: {
            status: 'agent_create_failed',
            requestId,
            error: formatError(error),
            errorCode: typeof error?.code === 'string' ? error.code : 'create_failed',
          },
        })
      }
      if (type === 'send_agent_message_request') return this.reply('send_agent_message_response', requestId, { agentId: message.agentId, accepted: false, error: formatError(error) })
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

  async refreshProvidersSnapshot(message) {
    const controller = this.ctx.modelController
    await Promise.resolve(
      typeof controller?.refresh === 'function'
        ? controller.refresh()
        : controller?.catalog?.(),
    ).catch(() => {})
    this.reply('refresh_providers_snapshot_response', message.requestId, { acknowledged: true })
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
      error = formatError(failure)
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
    const key = typeof message.idempotencyKey === 'string' && message.idempotencyKey ? message.idempotencyKey : undefined
    if (key !== undefined) {
      const pending = this.pendingCreates.get(key)
      if (pending !== undefined) {
        const sessionId = await pending
        return this.acknowledgeCreate(message.requestId, sessionId)
      }
    }
    const task = this.createSession(message, key)
    if (key !== undefined) this.pendingCreates.set(key, task)
    try {
      const sessionId = await task
      this.acknowledgeCreate(message.requestId, sessionId)
    } finally {
      if (key !== undefined && this.pendingCreates.get(key) === task) {
        this.pendingCreates.delete(key)
      }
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
      if (existing.hub !== null && this.ensureHubMcp) {
        await this.ensureHubMcp(existing.sessionId, this.ctx.agents.get(existing.sessionId))
      }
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
      if (worktrees === undefined) throw new RpcError('Hub asked for a worktree, but this DSH profile has no worktree service (enable Change requests & worktrees)', 'worktree_unavailable')
      if (target.mode === 'branch-off') {
        if (typeof target.newBranch !== 'string' || !target.newBranch.trim()) throw new RpcError('Worktree branch-off requires a non-empty newBranch', 'invalid_worktree')
      } else if (target.mode === 'checkout-branch') {
        if (typeof target.branch !== 'string' || !target.branch.trim()) throw new RpcError('Worktree checkout-branch requires a non-empty branch', 'invalid_worktree')
      } else if (target.mode === 'checkout-pr') {
        if (!Number.isInteger(target.prNumber) || target.prNumber <= 0) throw new RpcError('Worktree checkout-pr requires a positive integer prNumber', 'invalid_worktree')
      } else {
        throw new RpcError(`Worktree mode '${target.mode}' is not supported on DeepSeek Harness`, 'unsupported_worktree_mode')
      }
    }

    const sanitizedEnv = sanitizeEnv(message.env)
    const hubHeaders = sanitizeHeaders(hub?.headers)
    const mergedLabels = {
      ...sanitizeInitialLabels(config.labels),
      ...sanitizeInitialLabels(message.labels),
    }
    const projectSlug = pickCleanMeta([
      message.projectSlug,
      message.project?.slug,
      typeof message.project === 'string' ? message.project : null,
      message.metadata?.projectSlug,
      message.metadata?.project?.slug,
      typeof message.metadata?.project === 'string' ? message.metadata.project : null,
      config.projectSlug,
      config.project?.slug,
      typeof config.project === 'string' ? config.project : null,
      config.metadata?.projectSlug,
      config.metadata?.project?.slug,
      typeof config.metadata?.project === 'string' ? config.metadata.project : null,
      config.providerOptions?.projectSlug,
      typeof config.providerOptions?.project === 'string' ? config.providerOptions.project : null,
      extractLabelMeta(mergedLabels, ['projectSlug', 'paseo.project', 'paseo:project', 'project']),
      sanitizedEnv.PASEO_PROJECT_SLUG,
      sanitizedEnv.PASEO_PROJECT,
    ])
    const trigger = pickCleanMeta([
      message.configuredTriggerName,
      message.triggerSlug,
      typeof message.trigger === 'string' ? message.trigger : null,
      message.trigger?.slug,
      message.trigger?.name,
      message.triggerName,
      message.metadata?.configuredTriggerName,
      message.metadata?.triggerSlug,
      typeof message.metadata?.trigger === 'string' ? message.metadata.trigger : null,
      message.metadata?.trigger?.slug,
      message.metadata?.trigger?.name,
      message.metadata?.triggerName,
      config.configuredTriggerName,
      config.triggerSlug,
      typeof config.trigger === 'string' ? config.trigger : null,
      config.trigger?.slug,
      config.trigger?.name,
      config.triggerName,
      config.metadata?.configuredTriggerName,
      config.metadata?.triggerSlug,
      typeof config.metadata?.trigger === 'string' ? config.metadata.trigger : null,
      config.metadata?.trigger?.slug,
      config.metadata?.trigger?.name,
      config.metadata?.triggerName,
      config.providerOptions?.triggerSlug,
      config.providerOptions?.triggerName,
      typeof config.providerOptions?.trigger === 'string' ? config.providerOptions.trigger : null,
      extractLabelMeta(mergedLabels, ['triggerSlug', 'paseo.trigger', 'paseo:trigger', 'triggerName', 'trigger']),
      sanitizedEnv.PASEO_TRIGGER_SLUG,
      sanitizedEnv.PASEO_TRIGGER_NAME,
      sanitizedEnv.PASEO_TRIGGER,
    ])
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
      projectSlug,
      trigger,
      ...(Object.keys(mergedLabels).length > 0 ? { labels: mergedLabels } : {}),
      background: message.background === true,
      hub: hub === undefined ? null : { url: hub.url },
      preapproved,
      envKeys: Object.keys(sanitizedEnv),
      worktree: null,
      createdAt: new Date().toISOString(),
      archivedAt: null,
      outcome: 'created',
      turns: 0,
      lastActivityAt: null,
      lastError: null,
      finishedAt: null,
    }
    await this.secrets?.set(sessionId, { hubHeaders, env: sanitizedEnv })
    let ownsSession = false
    try {
      await this.store.put(record)
      const workspaceId = await this.listWorkspace(config.cwd)
      const created = await this.ctx.sessionController.create({
        ...(workspaceId ? { workspaceId } : { cwd: config.cwd }),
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
        const { branch, path } = await setupWorktree(worktrees, agent, target, config.cwd, sessionId)
        record = (await this.updateRun(sessionId, () => ({ cwd: path, worktree: { branch, path } }))) ?? { ...record, cwd: path, worktree: { branch, path } }
      }
      const split = config.model === undefined ? undefined : splitHubModelId(config.model)
      if (split !== undefined || config.thinkingOptionId !== undefined) {
        const current = agent.model?.current?.() ?? catalog?.default
        const provider = split?.provider ?? current?.provider
        const model = split?.model ?? current?.model
        if (!provider || !model) {
          throw new RpcError('No default DSH model is available to apply the requested model or thinking setting', 'missing_model')
        }
        const selected = {
          provider,
          model,
          ...config.thinkingOptionId === undefined ? {} : { reasoningEffort: config.thinkingOptionId },
        }
        await this.ctx.get?.('llm')?.resolveCallConfig?.(selected)
        agent.model.select(selected)
      }
      if (record.title) await this.ctx.sessionController.rename({ sessionId, title: record.title.slice(0, 200) }).catch(() => {})
      if (record.hub !== null && this.ensureHubMcp) {
        await this.ensureHubMcp(sessionId, agent)
      }
      if (record.cwd !== config.cwd) await this.listWorkspace(record.cwd)
      this.journal.add({ kind: 'run.created', message: `Run started (${modeId}${record.model ? `, ${record.model}` : ''})`, sessionId })
      this.onFacetsChange?.()
      return sessionId
    } catch (error) {
      if (ownsSession) {
        try {
          await this.ctx.workspaceController.archiveSession({ sessionId, stopActivity: true })
        } catch (failure) {
          this.log('warn', `could not archive failed Hub session ${sessionId}: ${formatError(failure)}`)
        }
      }
      await this.secrets?.delete(sessionId).catch(() => {})
      await this.store.remove(record.key, { expectedSessionId: sessionId, restore: existing }).catch(failure => {
        this.log('warn', `could not roll back failed Hub creation: ${formatError(failure)}`)
      })
      throw error
    }
  }

  async listWorkspace(cwd) {
    if (this.config.listWorkspaces === false) return undefined
    try {
      const result = await this.ctx.workspaceController.create({ path: cwd })
      return typeof result?.workspaceId === 'string' && result.workspaceId ? result.workspaceId : undefined
    } catch (error) {
      this.log('warn', `could not add ${cwd} to the workspace list: ${formatError(error)}`)
      return undefined
    }
  }

  async sessionExists(sessionId) {
    if (this.ctx.agents?.get?.(sessionId) !== undefined) return true
    const sessionQuery = this.ctx.get?.('sessionQuery')
    try {
      if (typeof sessionQuery?.readSession === 'function') {
        const record = await sessionQuery.readSession(sessionId)
        if (record?.error) throw record.error
        if (record?.header || record?.session || Array.isArray(record?.events)) return true
      } else {
        const found = await this.ctx.sessionController.resolveAgent(sessionId)
        if (found?.error) throw found.error
        if (found?.agent) return true
      }
      throw new RpcError('Cannot verify the existing Hub session', 'session_query_failed')
    } catch (error) {
      if (error?.code === 'session/not-found') return false
      throw error
    }
  }

  async ensureSessionReady(sessionId, run) {
    let restored = false
    const archivedInRegistry = this.ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId) === true
    if (archivedInRegistry) {
      await this.ctx.workspaceController.unarchiveSession({ sessionId })
      restored = true
    }
    if (run.archivedAt != null) {
      await this.updateRun(sessionId, () => ({ archivedAt: null }))
      restored = true
    }
    if (this.ctx.agents.get(sessionId) === undefined) {
      const found = await this.ctx.sessionController.resolveAgent(sessionId)
      if (found && typeof found === 'object' && 'error' in found && found.error) {
        throw new RpcError(found.error?.message ?? String(found.error))
      }
      restored = true
    }
    const latestRun = this.store.bySession(sessionId) ?? run
    if (latestRun.hub != null && this.ensureHubMcp) {
      await this.ensureHubMcp(sessionId, this.ctx.agents.get(sessionId))
    }
    if (restored) {
      this.journal.add({ kind: 'run.restored', message: 'Hub woke the run for an incoming message', sessionId })
      this.onFacetsChange?.()
      this.publishUpdate(sessionId)
    }
    return restored
  }

  recordMessageId(sessionId, messageId, responsePayload) {
    let seen = this.recentMessageIds.get(sessionId)
    if (seen) {
      this.recentMessageIds.delete(sessionId)
      this.recentMessageIds.set(sessionId, seen)
    } else {
      seen = new Map()
      this.recentMessageIds.set(sessionId, seen)
      while (this.recentMessageIds.size > 300) {
        const oldestSession = this.recentMessageIds.keys().next().value
        if (oldestSession === undefined) break
        this.recentMessageIds.delete(oldestSession)
      }
    }
    seen.delete(messageId)
    seen.set(messageId, responsePayload)
    while (seen.size > MAX_RECENT_MESSAGE_IDS) {
      const oldest = seen.keys().next().value
      if (oldest === undefined) break
      seen.delete(oldest)
    }
  }

  async deliverMessage(message, run, mode, messageId) {
    const restored = await this.ensureSessionReady(message.agentId, run)
    const liveAgent = this.ctx.agents.get(message.agentId)
    const running = liveAgent?.status === 'running'
    const active = running || hasPendingInbox(liveAgent) || hasActiveSubagents(this.ctx, liveAgent)
    if (mode === 'interrupt' && active) {
      this.ctx.sessionController.cancel({ sessionId: message.agentId })
      if (hasActiveSubagents(this.ctx, liveAgent)) await stopActiveSubagents(this.ctx, liveAgent)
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
    this.journal.add({
      kind: 'run.message', message: `Hub follow-up (${mode}): ${guidance}`, sessionId: message.agentId,
      detail: { preview: String(message.text ?? '').slice(0, 160) },
    })
    const responsePayload = { agentId: message.agentId, accepted: true, deliveryStatus: 'queued', activeTurnBehavior: mode, guidance, error: null }
    if (messageId !== null) this.recordMessageId(message.agentId, messageId, responsePayload)
    return responsePayload
  }

  async sendMessage(message) {
    const run = this.store.bySession(message.agentId)
    if (run === undefined) throw new RpcError(`Agent ${message.agentId} is not a Hub agent on this host`, 'agent_not_found')
    const mode = message.activeTurnBehavior ?? 'queue'
    if (mode !== 'queue' && mode !== 'steer' && mode !== 'interrupt') {
      throw new RpcError(`DSH does not support activeTurnBehavior "${mode}" for Hub messages; send with queue, steer, or interrupt instead`, 'unsupported_turn_behavior')
    }
    const messageId = typeof message.messageId === 'string' && message.messageId.trim() ? message.messageId.trim() : null
    if (messageId !== null) {
      const cached = this.recentMessageIds.get(message.agentId)?.get(messageId)
      if (cached !== undefined) {
        this.reply('send_agent_message_response', message.requestId, cached)
        return
      }
      const inFlight = this.pendingMessages.get(message.agentId)?.get(messageId)
      if (inFlight !== undefined) {
        const responsePayload = await inFlight
        this.reply('send_agent_message_response', message.requestId, responsePayload)
        return
      }
    }
    const task = this.deliverMessage(message, run, mode, messageId)
    let sessionPending = null
    if (messageId !== null) {
      sessionPending = this.pendingMessages.get(message.agentId)
      if (sessionPending === undefined) {
        sessionPending = new Map()
        this.pendingMessages.set(message.agentId, sessionPending)
      }
      sessionPending.set(messageId, task)
    }
    try {
      const responsePayload = await task
      this.reply('send_agent_message_response', message.requestId, responsePayload)
    } finally {
      if (sessionPending !== null && sessionPending.get(messageId) === task) {
        sessionPending.delete(messageId)
        if (sessionPending.size === 0 && this.pendingMessages.get(message.agentId) === sessionPending) {
          this.pendingMessages.delete(message.agentId)
        }
      }
    }
  }

  async cancel(message) {
    await stopRun(this.ctx, message.agentId)
    this.journal.add({ kind: 'run.canceled', level: 'warn', message: 'Hub canceled the run', sessionId: message.agentId })
    this.onFacetsChange?.()
    this.reply('cancel_agent_response', message.requestId, { agentId: message.agentId, success: true, error: null })
    this.publishUpdate(message.agentId)
  }

  async archive(message) {
    const sessionId = message.workspaceId
    const run = this.store.bySession(sessionId)
    if (run === undefined) throw new RpcError(`Workspace ${sessionId} is not a Hub workspace on this host`, 'workspace_not_found')
    if (!this.ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId)) {
      await this.ctx.workspaceController.archiveSession({ sessionId, stopActivity: true })
    }
    await this.updateRun(sessionId, () => ({ archivedAt: new Date().toISOString() }))
    await this.secrets?.delete(sessionId).catch(() => {})
    this.onSessionArchived?.(sessionId)
    this.journal.add({ kind: 'run.archived', message: 'Hub archived the run', sessionId })
    this.onFacetsChange?.()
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
    if (run === undefined) throw new RpcError(`Workspace ${sessionId} is not a Hub workspace on this host`, 'workspace_not_found')
    if (this.ctx.workspaceRegistry?.archivedSessionIds?.includes(sessionId)) {
      await this.ctx.workspaceController.unarchiveSession({ sessionId })
    }
    const found = await this.ctx.sessionController.resolveAgent(sessionId)
    if (found && typeof found === 'object' && 'error' in found && found.error) {
      this.reply('workspace.recovery.restore.response', message.requestId, {
        workspaceId: sessionId,
        accepted: false,
        error: found.error?.message ?? String(found.error),
      })
      return
    }
    await this.updateRun(sessionId, () => ({ archivedAt: null }))
    if (run.hub != null && this.ensureHubMcp) {
      await this.ensureHubMcp(sessionId, this.ctx.agents.get(sessionId))
    }
    this.journal.add({ kind: 'run.restored', message: 'Hub restored the run', sessionId })
    this.onFacetsChange?.()
    this.reply('workspace.recovery.restore.response', message.requestId, { workspaceId: sessionId, accepted: true, error: null })
    this.publishUpdate(sessionId)
  }

  async setTitle(message) {
    const sessionId = message.workspaceId
    const run = this.store.bySession(sessionId)
    const title = typeof message.title === 'string' ? message.title.trim().slice(0, 200) : ''
    if (run !== undefined && title) {
      await this.ctx.sessionController.rename({ sessionId, title })
      await this.updateRun(sessionId, () => ({ title }))
      this.onFacetsChange?.()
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
      const updated = await this.updateRun(sessionId, current => {
        const nextLabels = { ...(current.labels && typeof current.labels === 'object' ? current.labels : {}) }
        if (assigned) {
          if (Object.keys(nextLabels).length < MAX_WORKSPACE_LABELS || rawName in nextLabels) {
            nextLabels[rawName] = typeof message.label === 'object' && message.label !== null ? message.label : { name: rawName }
          }
        } else {
          delete nextLabels[rawName]
        }
        return { labels: nextLabels }
      })
      workspaceLabels = Object.keys(updated?.labels ?? {})
      this.publishUpdate(sessionId)
    } else if (rawName && assigned) {
      workspaceLabels = [rawName]
    }
    this.reply('workspace.label.assignment.set.response', message.requestId, { label: message.label, workspaceLabels })
  }

  onAttentionOpen(sessionId, info) {
    if (this.closed || typeof sessionId !== 'string' || this.store.bySession(sessionId) === undefined) return
    const reqId = typeof info?.requestId === 'string' && info.requestId ? info.requestId : randomUUID()
    const title = typeof info?.title === 'string' && info.title.trim() ? info.title.trim() : undefined
    const detail = typeof info?.detail === 'string' && info.detail.trim()
      ? info.detail.trim()
      : (typeof info?.reason === 'string' && info.reason.trim() ? info.reason.trim() : undefined)
    let entries = this.pendingAttention.get(sessionId)
    if (entries === undefined) {
      entries = new Map()
      this.pendingAttention.set(sessionId, entries)
    }
    entries.set(reqId, { kind: info?.kind === 'question' ? 'question' : 'approval', title: title ?? null })
    if (info?.kind === 'question') {
      this.stream(sessionId, {
        type: 'attention_required',
        provider: HUB_PROVIDER,
        reason: 'permission',
        timestamp: new Date().toISOString(),
        shouldNotify: true,
        ...reqId ? { requestId: reqId } : {},
        ...title ? { title } : {},
        ...detail ? { detail } : {},
      })
    } else {
      this.stream(sessionId, {
        type: 'permission_requested',
        provider: HUB_PROVIDER,
        request: {
          id: reqId,
          ...info?.toolName ? { toolName: info.toolName } : {},
          ...title ? { title } : {},
          ...info?.reason ? { reason: info.reason } : {},
          ...detail ? { detail } : {},
        },
      })
    }
    this.publishUpdate(sessionId)
  }

  onAttentionClose(sessionId, info) {
    if (this.closed || typeof sessionId !== 'string') return
    const reqId = typeof info?.requestId === 'string' ? info.requestId : ''
    const entries = this.pendingAttention.get(sessionId)
    if (entries !== undefined) {
      if (reqId) entries.delete(reqId)
      else entries.clear()
      if (entries.size === 0) this.pendingAttention.delete(sessionId)
    }
    if (this.store.bySession(sessionId) === undefined) return
    const resolutionDecision = typeof info?.resolution === 'string' && info.resolution.trim()
      ? info.resolution.trim()
      : 'resolved'
    this.stream(sessionId, {
      type: 'permission_resolved',
      provider: HUB_PROVIDER,
      requestId: String(reqId || 'unknown'),
      resolution: { decision: resolutionDecision },
      decision: resolutionDecision,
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
      const maxBytes = typeof message.maxBytes === 'number' && Number.isFinite(message.maxBytes) && message.maxBytes > 0
        ? Math.min(Math.floor(message.maxBytes), MAX_AGENT_FILE_READ_BYTES)
        : MAX_AGENT_FILE_READ_BYTES
      const handle = await open(target, 'r')
      let bytes
      try {
        const info = await handle.stat()
        if (!info.isFile()) throw new Error('path is not a file')
        if (info.size > maxBytes) throw new Error(`File ${inside} is larger than ${maxBytes} bytes`)
        bytes = await readBoundedFile(handle, info.size, maxBytes, inside)
      } finally {
        await handle.close()
      }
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
      this.reply('hub.agent.file.read.response', message.requestId, { file: null, error: formatError(error) })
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
