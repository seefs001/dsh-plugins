import { randomUUID } from 'node:crypto'
import { resolveAdapter } from './adapters.js'
import { formatErrorMessage } from './activity.js'
import {
  assertNoHubLoopbackLeak,
  assertRunnerMachine,
  callDaemonMethod,
  ensureRemoteReverseMcp,
  isRemoteLoopbackUrl,
  isUnsupportedMethodError,
  openDaemonMethodStream,
  resolveSessionLease,
} from './daemon-acp.js'
import { DSH_FS_MASTER_SERVER_NAME } from './reverse-mcp.js'
import { RpcError } from './transport.js'

const DEFAULT_LEASE_TTL_MS = 15 * 60_000
const DEFAULT_REVERSE_MCP_TOOLS = [
  'list_providers',
  'spawn_agent',
  'list_agents',
  'send_message',
  'read_agent_result',
  'interrupt_agent',
  'dshfs_read',
  'dshfs_list',
  'dshfs_stat',
]

function hasModeRpcArgs(args) {
  if (!Array.isArray(args)) return false
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--mode' && args[i + 1] === 'rpc') return true
    if (args[i] === '--mode=rpc') return true
  }
  return false
}

export function stripHubLocalArgs(args) {
  if (!Array.isArray(args)) return []
  const cleaned = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (typeof arg !== 'string') continue
    if ((arg === '-e' || arg === '--extension') && typeof args[i + 1] === 'string' && args[i + 1].includes('pi-bridge-extension')) {
      i += 1
      continue
    }
    if ((arg.startsWith('-e=') || arg.startsWith('--extension=')) && arg.includes('pi-bridge-extension')) {
      continue
    }
    if ((arg === '--log-file' || arg === '--cli_log_file') && typeof args[i + 1] === 'string') {
      i += 1
      continue
    }
    if (arg.startsWith('--log-file=') || arg.startsWith('--cli_log_file=')) {
      continue
    }
    cleaned.push(arg)
  }
  return cleaned
}

function mapFenceReason(reason) {
  if (reason === 'heartbeat_timeout' || reason === 'machine_revoked' || reason === 'operator_reclaim' || reason === 'normal_return') {
    return reason
  }
  if (typeof reason === 'string' && reason.includes('timeout')) return 'heartbeat_timeout'
  if (typeof reason === 'string' && reason.includes('revoke')) return 'machine_revoked'
  if (typeof reason === 'string' && (reason.includes('disconnect') || reason.includes('cancel') || reason.includes('stop'))) {
    return 'operator_reclaim'
  }
  return 'normal_return'
}

function extractPromptText(prompt) {
  if (typeof prompt === 'string') return prompt
  if (!Array.isArray(prompt)) return ''
  return prompt
    .filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

export class SessionLeaseController {
  constructor(source) {
    this.sessionLease = resolveSessionLease(source)
    this.active = false
    this.fenced = false
    this.fenceReason = null
    this.sessionId = null
    this.machineId = null
    this.leaseId = null
    this.leaseEpoch = 0
    this.tokenId = null
    this.token = null
    this.expiresAtMs = null
    this.lastSeq = 0
    this.pendingWal = []
  }

  get available() {
    return Boolean(this.sessionLease)
  }

  async acquire({ sessionId, machineId, engineId = '', ttlMs = DEFAULT_LEASE_TTL_MS, signal } = {}) {
    if (!this.sessionLease) return null
    const sid = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : `acp_${randomUUID().slice(0, 12)}`
    const safeTtl = typeof ttlMs === 'number' && Number.isFinite(ttlMs) && ttlMs > 0 ? Math.floor(ttlMs) : DEFAULT_LEASE_TTL_MS
    let raw = null
    if (typeof this.sessionLease.acquireLease === 'function') {
      raw = await this.sessionLease.acquireLease({
        sessionId: sid,
        machineId,
        engineId,
        ttlMs: safeTtl,
        ...(signal ? { signal } : {}),
      })
    } else if (typeof this.sessionLease.beginHandoff === 'function') {
      const handoff = await this.sessionLease.beginHandoff(sid, machineId, Date.now() + safeTtl)
      const epoch = typeof handoff?.pendingLeaseEpoch === 'number' && Number.isSafeInteger(handoff.pendingLeaseEpoch)
        ? handoff.pendingLeaseEpoch
        : (typeof handoff?.leaseEpoch === 'number' && Number.isSafeInteger(handoff.leaseEpoch)
          ? handoff.leaseEpoch
          : 1)
      if (typeof this.sessionLease.activateLease === 'function') {
        const activated = await this.sessionLease.activateLease(sid, machineId, epoch)
        raw = {
          ...handoff,
          ...activated,
          leaseEpoch: activated?.state?.leaseEpoch ?? epoch,
          leaseId: activated?.llmProxyLease?.leaseId ?? activated?.leaseId,
          tokenId: activated?.llmProxyLease?.tokenId ?? activated?.tokenId,
          token: activated?.llmLeaseToken ?? activated?.token,
          expiresAtMs: activated?.llmProxyLease?.expiresAtMs ?? activated?.expiresAtMs,
        }
      } else if (typeof this.sessionLease.activateWorkerLease === 'function') {
        const proxyLease = await this.sessionLease.activateWorkerLease(sid, machineId, epoch)
        raw = { ...handoff, ...proxyLease, leaseEpoch: epoch }
      } else {
        raw = { ...handoff, leaseEpoch: epoch }
      }
    }
    this.active = true
    this.fenced = false
    this.fenceReason = null
    this.sessionId = sid
    this.machineId = machineId
    this.leaseId = typeof raw?.leaseId === 'string' && raw.leaseId
      ? raw.leaseId
      : (typeof raw?.id === 'string' && raw.id ? raw.id : `lease_${randomUUID().slice(0, 10)}`)
    this.leaseEpoch = typeof raw?.leaseEpoch === 'number' && Number.isSafeInteger(raw.leaseEpoch)
      ? raw.leaseEpoch
      : (typeof raw?.epoch === 'number' && Number.isSafeInteger(raw.epoch) ? raw.epoch : 1)
    this.tokenId = typeof raw?.tokenId === 'string' && raw.tokenId
      ? raw.tokenId
      : (typeof raw?.llmProxyLease?.tokenId === 'string' && raw.llmProxyLease.tokenId ? raw.llmProxyLease.tokenId : null)
    this.token = typeof raw?.token === 'string' && raw.token
      ? raw.token
      : (typeof raw?.stepToken === 'string' && raw.stepToken
        ? raw.stepToken
        : (typeof raw?.bearerToken === 'string' && raw.bearerToken ? raw.bearerToken : null))
    this.expiresAtMs = typeof raw?.expiresAtMs === 'number' && Number.isFinite(raw.expiresAtMs)
      ? raw.expiresAtMs
      : Date.now() + safeTtl
    this.lastSeq = 0
    this.pendingWal = []
    return this.snapshot()
  }

  recordWalEvent(payload) {
    if (!this.sessionLease || !this.active || this.fenced) return null
    const seq = ++this.lastSeq
    const entry = {
      seq,
      leaseEpoch: this.leaseEpoch,
      tsMs: Date.now(),
      eventJson: typeof payload === 'string' ? payload : JSON.stringify(payload ?? {}),
    }
    this.pendingWal.push(entry)
    return entry
  }

  async drainWal(explicitEntries = null, { signal } = {}) {
    if (!this.sessionLease || !this.active || this.fenced) return { ok: true, skipped: true, ackedUpToSeq: this.lastSeq }
    const rawList = Array.isArray(explicitEntries) ? explicitEntries : this.pendingWal.splice(0, this.pendingWal.length)
    if (!rawList.length) return { ok: true, ackedUpToSeq: this.lastSeq }
    const entries = rawList.map(item => {
      if (item && typeof item === 'object' && typeof item.seq === 'number' && typeof item.eventJson === 'string') {
        if (item.seq > this.lastSeq) this.lastSeq = item.seq
        return {
          seq: item.seq,
          leaseEpoch: typeof item.leaseEpoch === 'number' ? item.leaseEpoch : this.leaseEpoch,
          tsMs: typeof item.tsMs === 'number' ? item.tsMs : Date.now(),
          eventJson: item.eventJson,
        }
      }
      const seq = ++this.lastSeq
      return {
        seq,
        leaseEpoch: this.leaseEpoch,
        tsMs: Date.now(),
        eventJson: typeof item === 'string' ? item : JSON.stringify(item ?? {}),
      }
    })
    if (typeof this.sessionLease.drainWal === 'function') {
      return this.sessionLease.drainWal({
        sessionId: this.sessionId,
        machineId: this.machineId,
        leaseId: this.leaseId,
        leaseEpoch: this.leaseEpoch,
        entries,
        ...(signal ? { signal } : {}),
      })
    }
    if (typeof this.sessionLease.drainWalEntries === 'function') {
      return this.sessionLease.drainWalEntries(this.sessionId, this.machineId, entries)
    }
    return { ok: true, ackedUpToSeq: this.lastSeq }
  }

  async fence(reason = 'normal_return', { signal } = {}) {
    if (!this.sessionLease || !this.active || this.fenced) return { ok: true, skipped: true }
    const mapped = mapFenceReason(reason)
    this.fenced = true
    this.active = false
    this.fenceReason = mapped
    if (typeof this.sessionLease.fenceLease === 'function') {
      if (this.sessionLease.fenceLease.length >= 2) {
        return this.sessionLease.fenceLease(this.sessionId, mapped)
      }
      return this.sessionLease.fenceLease({
        sessionId: this.sessionId,
        machineId: this.machineId,
        leaseId: this.leaseId,
        leaseEpoch: this.leaseEpoch,
        reason: mapped,
        ...(signal ? { signal } : {}),
      })
    }
    if (typeof this.sessionLease.fenceAndReclaim === 'function') {
      return this.sessionLease.fenceAndReclaim(this.sessionId, mapped)
    }
    return { ok: true, fenced: true, reason: mapped }
  }

  snapshot() {
    return {
      active: this.active,
      fenced: this.fenced,
      fenceReason: this.fenceReason,
      sessionId: this.sessionId,
      machineId: this.machineId,
      leaseId: this.leaseId,
      leaseEpoch: this.leaseEpoch,
      tokenId: this.tokenId,
      hasToken: Boolean(this.token),
      expiresAtMs: this.expiresAtMs,
      lastSeq: this.lastSeq,
    }
  }
}

export class RemoteAcpConnection {
  constructor({
    daemonRegistry,
    sessionLease = null,
    machineId,
    provider,
    cwd,
    handlers = {},
    options = {},
    reverseMcpHub = null,
  }) {
    const resolved = assertRunnerMachine(daemonRegistry, machineId)
    this.daemonRegistry = resolved.registry
    this.machineId = resolved.machineId
    this.machineSummary = resolved.summary
    this.provider = provider
    this.cwd = cwd
    this.handlers = handlers
    this.options = options
    this.reverseMcpHub = reverseMcpHub
    this.isRemote = true
    this.closed = false
    this.stopping = false
    this.agentInstanceId = `acp_${randomUUID().slice(0, 12)}`
    this.remoteSessionId = options.session?.remoteId ?? null
    this.sessionId = options.session?.native?.sessionId ?? options.session?.id ?? this.agentInstanceId
    this.agentInfo = null
    this.agentCapabilities = null
    this.authMethods = []
    this.spawnModels = null
    this.spawnModes = null
    this.spawnConfigOptions = null
    this.reverseMcp = null
    this.issuedReverseToken = null
    this.unsubscribeEvents = null
    this.leaseController = new SessionLeaseController(sessionLease)
    this.activeAbort = null
    this.done = Promise.resolve({ exitCode: 0, signal: null })
  }

  async start() {
    const adapter = resolveAdapter({ providerId: this.provider.id, command: this.provider.command })
    const isPiRpc = adapter.protocol === 'pi-rpc' || hasModeRpcArgs(this.provider.args)
    const ephemeral = Boolean(this.options.ephemeral)
    const hubBaseUrl = typeof this.reverseMcpHub?.resolveBaseEndpointUrl === 'function'
      ? (this.reverseMcpHub.resolveBaseEndpointUrl() ?? '')
      : ''
    try {
      let lease = null
      if (!ephemeral && this.leaseController.available) {
        lease = await this.leaseController.acquire({
          sessionId: this.sessionId,
          machineId: this.machineId,
          engineId: this.provider.id,
        })
      }
      if (!ephemeral) {
        const servers = Array.isArray(this.options.reverseMcpServers) && this.options.reverseMcpServers.length
          ? this.options.reverseMcpServers
          : ['dsh_agents', 'dsh_mcp', DSH_FS_MASTER_SERVER_NAME]
        const issued = typeof this.reverseMcpHub?.issueReverseMcpToken === 'function'
          ? this.reverseMcpHub.issueReverseMcpToken({
            sessionId: this.options.session?.id ?? this.agentInstanceId,
            dshSessionId: this.options.session?.native?.sessionId ?? null,
            machineId: this.machineId,
            providerId: this.provider.id,
            leaseEpoch: lease?.leaseEpoch ?? null,
            leaseId: lease?.leaseId ?? null,
            servers,
          })
          : null
        this.issuedReverseToken = issued?.token ?? null
        this.reverseMcp = await ensureRemoteReverseMcp(this.daemonRegistry, this.machineId, {
          sessionId: this.options.session?.id ?? this.agentInstanceId,
          dshSessionId: this.options.session?.native?.sessionId ?? null,
          providerId: this.provider.id,
          serverNames: servers,
          reverseMcpTools: DEFAULT_REVERSE_MCP_TOOLS,
          lease,
          token: issued?.token ?? '',
          cwd: this.cwd,
          hubBaseUrl,
        })
      }
      const cleanArgs = stripHubLocalArgs(this.provider.args)
      if (isPiRpc && !hasModeRpcArgs(cleanArgs)) cleanArgs.push('--mode', 'rpc')
      if (isPiRpc && ephemeral && !cleanArgs.includes('--no-session')) cleanArgs.push('--no-session')
      const spawnParams = {
        agentInstanceId: this.agentInstanceId,
        engineId: this.provider.id,
        providerId: this.provider.id,
        command: this.provider.command,
        args: cleanArgs,
        cwd: this.cwd,
        prompt: typeof this.options.initialPrompt === 'string' ? this.options.initialPrompt : '',
        sessionId: this.sessionId,
        ...(this.remoteSessionId ? { remoteId: this.remoteSessionId } : {}),
        protocol: isPiRpc ? 'pi-rpc' : 'acp',
        ephemeral,
        useBundledPiBridge: isPiRpc && !ephemeral,
        reverseMcpTools: this.reverseMcp?.reverseMcpTools ?? [],
        ...(this.reverseMcp
          ? {
            reverseMcp: {
              mode: this.reverseMcp.mode,
              url: this.reverseMcp.url,
              baseUrl: this.reverseMcp.baseUrl,
              token: this.reverseMcp.token,
              tokenScope: this.reverseMcp.tokenScope,
              expiresAtMs: this.reverseMcp.expiresAtMs,
              servers: this.reverseMcp.servers,
              tunneledOverNoiseNk: true,
            },
          }
          : {}),
        ...(this.options.env ? { env: this.options.env } : {}),
        ...(lease ? { leaseId: lease.leaseId, leaseEpoch: lease.leaseEpoch } : {}),
      }
      const spawned = await callDaemonMethod(
        this.daemonRegistry,
        this.machineId,
        'acp',
        ['acp.spawn'],
        spawnParams,
        {
          sessionId: this.sessionId,
          workspaceRoot: this.cwd,
          writePaths: [this.cwd],
          grantTier: ephemeral ? 'read_only' : 'workspace_write',
        },
      )
      const spawnedStatus = spawned?.status && typeof spawned.status === 'object' ? spawned.status : null
      const spawnedAgentId = typeof spawned?.agentInstanceId === 'string' && spawned.agentInstanceId.trim()
        ? spawned.agentInstanceId.trim()
        : (typeof spawnedStatus?.agentInstanceId === 'string' && spawnedStatus.agentInstanceId.trim()
          ? spawnedStatus.agentInstanceId.trim()
          : '')
      if (spawnedAgentId) {
        this.agentInstanceId = spawnedAgentId
      }
      const spawnedSessionId = typeof spawned?.sessionId === 'string' && spawned.sessionId.trim()
        ? spawned.sessionId.trim()
        : (typeof spawnedStatus?.sessionId === 'string' && spawnedStatus.sessionId.trim()
          ? spawnedStatus.sessionId.trim()
          : '')
      if (spawnedSessionId) {
        this.remoteSessionId = spawnedSessionId
      } else if (!this.remoteSessionId) {
        this.remoteSessionId = `remote_${this.agentInstanceId}`
      }
      const rawReverseMcpEndpoint = typeof spawned?.reverseMcpEndpoint === 'string' && spawned.reverseMcpEndpoint.trim()
        ? spawned.reverseMcpEndpoint.trim()
        : (typeof spawnedStatus?.reverseMcpUrl === 'string' && spawnedStatus.reverseMcpUrl.trim()
          ? spawnedStatus.reverseMcpUrl.trim()
          : (typeof spawned?.reverseMcpUrl === 'string' && spawned.reverseMcpUrl.trim()
            ? spawned.reverseMcpUrl.trim()
            : ''))
      if (rawReverseMcpEndpoint) {
        const endpoint = rawReverseMcpEndpoint
        if (!isRemoteLoopbackUrl(endpoint)) {
          throw new Error(`Remote acp.spawn returned non-loopback reverseMcpEndpoint "${endpoint}"`)
        }
        if (hubBaseUrl) assertNoHubLoopbackLeak(endpoint, hubBaseUrl)
        this.reverseMcp = {
          ...(this.reverseMcp ?? {
            token: this.issuedReverseToken ?? '',
            tokenScope: lease ? 'session_lease' : 'step_scoped',
            expiresAtMs: Date.now() + DEFAULT_LEASE_TTL_MS,
            servers: ['dsh_agents', 'dsh_mcp', DSH_FS_MASTER_SERVER_NAME],
            reverseMcpTools: DEFAULT_REVERSE_MCP_TOOLS,
            tunneledOverNoiseNk: true,
          }),
          mode: 'loopback_proxy',
          machineId: this.machineId,
          url: endpoint,
          baseUrl: endpoint.replace(/\/+$/u, ''),
        }
      }
      this.agentInfo = spawned?.agentInfo ?? {
        name: this.provider.label || this.provider.id,
        ...(typeof spawned?.version === 'string' ? { version: spawned.version } : {}),
      }
      this.agentCapabilities = spawned?.agentCapabilities ?? spawned?.capabilities ?? {
        loadSession: true,
        mcpCapabilities: { http: true },
        sessionCapabilities: { resume: {}, additionalDirectories: {} },
      }
      this.authMethods = Array.isArray(spawned?.authMethods) ? spawned.authMethods : []
      this.spawnModels = spawned?.models ?? null
      this.spawnModes = spawned?.modes ?? null
      this.spawnConfigOptions = Array.isArray(spawned?.configOptions) ? spawned.configOptions : null
      this.attachDaemonEventSubscription()
      if (Array.isArray(spawned?.events)) {
        for (const ev of spawned.events) await this.dispatchInboundEvent(ev)
      }
      return this
    } catch (error) {
      await this.leaseController.fence('operator_reclaim').catch(() => {})
      if (this.issuedReverseToken) {
        this.reverseMcpHub?.revokeReverseMcpToken?.(this.issuedReverseToken)
        this.issuedReverseToken = null
      }
      this.closed = true
      throw error
    }
  }

  attachDaemonEventSubscription() {
    const subscribe = typeof this.daemonRegistry.subscribeAcpEvents === 'function'
      ? this.daemonRegistry.subscribeAcpEvents.bind(this.daemonRegistry)
      : (typeof this.daemonRegistry.onAcpEvent === 'function' ? this.daemonRegistry.onAcpEvent.bind(this.daemonRegistry) : null)
    if (!subscribe) return
    try {
      const off = subscribe(this.machineId, this.agentInstanceId, event => {
        void this.dispatchInboundEvent(event)
      })
      if (typeof off === 'function') this.unsubscribeEvents = off
    } catch {}
  }

  async dispatchInboundEvent(rawEvent) {
    if (this.closed || !rawEvent) return
    let event = rawEvent
    if (rawEvent.kind === 'acp_event' && typeof rawEvent.eventJson === 'string') {
      try { event = JSON.parse(rawEvent.eventJson) } catch { return }
    } else if (rawEvent.kind === 'stream_end') {
      if (rawEvent.reason === 'error' && rawEvent.error) {
        this.handlers.onStderr?.(`${rawEvent.error.message ?? 'Remote stream error'}\n`)
      }
      return
    }
    if (!event || typeof event !== 'object') return
    if (typeof event.stderr === 'string' && event.stderr) {
      this.handlers.onStderr?.(event.stderr)
      return
    }
    if (event.jsonrpc === '2.0' && typeof event.method === 'string' && event.id !== undefined) {
      try {
        const result = await this.handlers.onRequest?.(event.method, event.params ?? {}, event.id)
        await callDaemonMethod(
          this.daemonRegistry,
          this.machineId,
          'acp',
          ['acp.respond'],
          { agentInstanceId: this.agentInstanceId, wireId: event.id, result },
          { sessionId: this.sessionId, workspaceRoot: this.cwd, grantTier: 'workspace_write' },
        ).catch(() => {})
      } catch (error) {
        await callDaemonMethod(
          this.daemonRegistry,
          this.machineId,
          'acp',
          ['acp.respond'],
          {
            agentInstanceId: this.agentInstanceId,
            wireId: event.id,
            error: { code: -32603, message: formatErrorMessage(error, 'Remote request handler failed') },
          },
          { sessionId: this.sessionId, workspaceRoot: this.cwd, grantTier: 'workspace_write' },
        ).catch(() => {})
      }
      return
    }
    if (typeof event.method === 'string') {
      const params = event.params && typeof event.params === 'object' ? event.params : {}
      this.leaseController.recordWalEvent({ method: event.method, params })
      this.handlers.onNotification?.(event.method, params)
      return
    }
    if (typeof event.sessionUpdate === 'string') {
      const params = { sessionId: this.remoteSessionId, update: event }
      this.leaseController.recordWalEvent({ method: 'session/update', params })
      this.handlers.onNotification?.('session/update', params)
      return
    }
    if (event.update && typeof event.update === 'object') {
      const params = { sessionId: event.sessionId ?? this.remoteSessionId, update: event.update }
      this.leaseController.recordWalEvent({ method: 'session/update', params })
      this.handlers.onNotification?.('session/update', params)
    }
  }

  async dispatchPrompt(params = {}, timeoutMs = 0) {
    const promptBlocks = Array.isArray(params.prompt) ? params.prompt : [{ type: 'text', text: extractPromptText(params.prompt) }]
    const message = extractPromptText(promptBlocks)
    const rpcParams = {
      agentInstanceId: this.agentInstanceId,
      sessionId: params.sessionId ?? this.remoteSessionId,
      prompt: promptBlocks,
      message,
    }
    const controller = new AbortController()
    this.activeAbort = controller
    const onStreamEvent = event => {
      void this.dispatchInboundEvent(event)
    }
    let response
    try {
      if (typeof this.daemonRegistry.openRpcStream === 'function') {
        try {
          response = await openDaemonMethodStream(
            this.daemonRegistry,
            this.machineId,
            'acp',
            ['acp.prompt', 'acp.sendMessage'],
            rpcParams,
            onStreamEvent,
            {
              signal: controller.signal,
              timeoutMs,
              sessionId: this.sessionId,
              workspaceRoot: this.cwd,
              writePaths: [this.cwd],
              grantTier: 'workspace_write',
            },
          )
        } catch (error) {
          if (!isUnsupportedMethodError(error)) throw error
          response = await callDaemonMethod(
            this.daemonRegistry,
            this.machineId,
            'acp',
            ['acp.prompt', 'acp.sendMessage'],
            rpcParams,
            {
              signal: controller.signal,
              timeoutMs,
              sessionId: this.sessionId,
              workspaceRoot: this.cwd,
              writePaths: [this.cwd],
              grantTier: 'workspace_write',
            },
          )
        }
      } else {
        response = await callDaemonMethod(
          this.daemonRegistry,
          this.machineId,
          'acp',
          ['acp.prompt', 'acp.sendMessage'],
          rpcParams,
          {
            signal: controller.signal,
            timeoutMs,
            sessionId: this.sessionId,
            workspaceRoot: this.cwd,
            writePaths: [this.cwd],
            grantTier: 'workspace_write',
          },
        )
      }
    } finally {
      if (this.activeAbort === controller) this.activeAbort = null
    }
    if (Array.isArray(response?.events)) {
      for (const ev of response.events) await this.dispatchInboundEvent(ev)
    }
    if (Array.isArray(response?.updates)) {
      for (const update of response.updates) await this.dispatchInboundEvent({ update })
    }
    const replyText = typeof response?.text === 'string' && response.text
      ? response.text
      : (typeof response?.output === 'string' && response.output ? response.output : '')
    if (replyText && !Array.isArray(response?.events) && !Array.isArray(response?.updates)) {
      await this.dispatchInboundEvent({
        sessionUpdate: 'agent_message_chunk',
        content: { type: 'text', text: replyText },
      })
    }
    const walBatch = Array.isArray(response?.walEntries) && response.walEntries.length > 0
      ? response.walEntries
      : (Array.isArray(response?.walRecords) && response.walRecords.length > 0 ? response.walRecords : null)
    if (walBatch) {
      await this.leaseController.drainWal(walBatch).catch(() => {})
    } else {
      await this.leaseController.drainWal().catch(() => {})
    }
    return {
      stopReason: typeof response?.stopReason === 'string' ? response.stopReason : 'end_turn',
      ...(response?.usage && typeof response.usage === 'object' ? { usage: response.usage } : {}),
      ...(response?._meta && typeof response._meta === 'object' ? { _meta: response._meta } : {}),
    }
  }

  async dispatchCancel(params = {}) {
    if (this.closed) return { ok: true }
    try {
      return await callDaemonMethod(
        this.daemonRegistry,
        this.machineId,
        'acp',
        ['acp.cancel', 'acp.interrupt'],
        {
          agentInstanceId: this.agentInstanceId,
          sessionId: params?.sessionId ?? this.remoteSessionId,
        },
        {
          sessionId: this.sessionId,
          workspaceRoot: this.cwd,
          grantTier: 'workspace_write',
        },
      )
    } catch (error) {
      if (isUnsupportedMethodError(error)) return { ok: false }
      throw error
    }
  }

  async getStatus() {
    if (this.closed) {
      return {
        agentInstanceId: this.agentInstanceId,
        sessionId: this.remoteSessionId,
        machineId: this.machineId,
        state: 'closed',
        lease: this.leaseController.snapshot(),
      }
    }
    try {
      const raw = await callDaemonMethod(
        this.daemonRegistry,
        this.machineId,
        'acp',
        ['acp.status'],
        {
          agentInstanceId: this.agentInstanceId,
          sessionId: this.remoteSessionId,
        },
        {
          sessionId: this.sessionId,
          workspaceRoot: this.cwd,
          grantTier: 'read_only',
        },
      )
      return {
        agentInstanceId: this.agentInstanceId,
        sessionId: this.remoteSessionId,
        machineId: this.machineId,
        ...(raw && typeof raw === 'object' ? raw : {}),
        lease: this.leaseController.snapshot(),
      }
    } catch (error) {
      if (isUnsupportedMethodError(error)) {
        return {
          agentInstanceId: this.agentInstanceId,
          sessionId: this.remoteSessionId,
          machineId: this.machineId,
          state: 'connected',
          lease: this.leaseController.snapshot(),
        }
      }
      throw error
    }
  }

  async request(method, params = {}, timeoutMs = 60_000) {
    if (this.closed) throw new RpcError('Remote ACP connection is closed')
    if (method === 'initialize') {
      return {
        protocolVersion: 1,
        agentInfo: this.agentInfo,
        agentCapabilities: this.agentCapabilities ?? {},
        authMethods: this.authMethods,
      }
    }
    if (method === 'session/new' || method === 'session/resume' || method === 'session/load') {
      try {
        const res = await callDaemonMethod(
          this.daemonRegistry,
          this.machineId,
          'acp',
          ['acp.rpc'],
          { agentInstanceId: this.agentInstanceId, method, params },
          { timeoutMs, sessionId: this.sessionId, workspaceRoot: this.cwd, writePaths: [this.cwd], grantTier: 'workspace_write' },
        )
        if (typeof res?.sessionId === 'string' && res.sessionId) this.remoteSessionId = res.sessionId
        return res
      } catch (error) {
        if (!isUnsupportedMethodError(error)) throw new RpcError(error?.message ?? 'Remote session open failed')
        if (typeof params?.sessionId === 'string' && params.sessionId) this.remoteSessionId = params.sessionId
        return {
          sessionId: this.remoteSessionId ?? `remote_${this.agentInstanceId}`,
          ...(this.spawnModels ? { models: this.spawnModels } : {}),
          ...(this.spawnModes ? { modes: this.spawnModes } : {}),
          ...(this.spawnConfigOptions ? { configOptions: this.spawnConfigOptions } : {}),
        }
      }
    }
    if (method === 'session/prompt') {
      return this.dispatchPrompt(params, timeoutMs)
    }
    if (method === 'session/cancel') {
      return this.dispatchCancel(params)
    }
    if (method === 'session/list') {
      try {
        return await callDaemonMethod(
          this.daemonRegistry,
          this.machineId,
          'acp',
          ['acp.listSessions', 'acp.rpc'],
          { agentInstanceId: this.agentInstanceId, method, params, cwd: params?.cwd ?? this.cwd },
          { timeoutMs, sessionId: this.sessionId, workspaceRoot: this.cwd, grantTier: 'read_only' },
        )
      } catch (error) {
        if (isUnsupportedMethodError(error)) return { sessions: [] }
        throw new RpcError(error?.message ?? 'Remote session list failed')
      }
    }
    if (method === 'session/close' || method === 'session/delete') {
      return { ok: true }
    }
    try {
      return await callDaemonMethod(
        this.daemonRegistry,
        this.machineId,
        'acp',
        ['acp.rpc'],
        { agentInstanceId: this.agentInstanceId, method, params },
        { timeoutMs, sessionId: this.sessionId, workspaceRoot: this.cwd, writePaths: [this.cwd], grantTier: 'workspace_write' },
      )
    } catch (error) {
      if (isUnsupportedMethodError(error)) {
        throw new RpcError(`Method not supported on remote ACP daemon: ${method}`, -32601)
      }
      throw new RpcError(error?.message ?? `Remote ACP method "${method}" failed`)
    }
  }

  notify(method, params = {}) {
    if (this.closed) return
    if (method === 'session/cancel') {
      void this.dispatchCancel(params).catch(() => {})
      return
    }
    void callDaemonMethod(
      this.daemonRegistry,
      this.machineId,
      'acp',
      ['acp.notify', 'acp.rpc'],
      { agentInstanceId: this.agentInstanceId, method, params },
      { sessionId: this.sessionId, workspaceRoot: this.cwd, grantTier: 'workspace_write' },
    ).catch(() => {})
  }

  async stop(reason = 'normal_return') {
    if (this.closed || this.stopping) return
    this.stopping = true
    try {
      if (this.unsubscribeEvents) {
        try { this.unsubscribeEvents() } catch {}
        this.unsubscribeEvents = null
      }
      try { this.activeAbort?.abort() } catch {}
      this.activeAbort = null
      await this.leaseController.drainWal().catch(() => {})
      await callDaemonMethod(
        this.daemonRegistry,
        this.machineId,
        'acp',
        ['acp.dispose', 'acp.close'],
        {
          agentInstanceId: this.agentInstanceId,
          sessionId: this.remoteSessionId,
          reason,
        },
        {
          sessionId: this.sessionId,
          workspaceRoot: this.cwd,
          grantTier: 'workspace_write',
          timeoutMs: 10_000,
        },
      ).catch(() => {})
      await this.leaseController.fence(reason).catch(() => {})
    } finally {
      if (this.issuedReverseToken) {
        this.reverseMcpHub?.revokeReverseMcpToken?.(this.issuedReverseToken)
        this.issuedReverseToken = null
      }
      this.closed = true
    }
  }
}

export async function createRemoteAcpConnection(options) {
  const conn = new RemoteAcpConnection(options)
  await conn.start()
  return conn
}
