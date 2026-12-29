import { randomUUID } from 'node:crypto'
import { mkdir, open as openFile, realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { fileURLToPath } from 'node:url'
import { AcpConnection, RpcError } from './transport.js'
import { PiRpcConnection } from './pi-rpc.js'
import { WorkbenchStore } from './store.js'
import { advertisedModels, advertisedModes, inputModalities, modelContextWindow, modelDetails, parseContextSize, resolveInitialConfigOptions, resolveModeId } from './models.js'
import { acpToolNameOf, compactContextPolicy, createInlineTurnError, extractAgentMeta, extractToolStartInput, isGrokBuildProtocol, parseInlineTurnError, resolveAdapter } from './adapters.js'
import { contextWindow, promptResultUsage, rateLimitInfo } from './usage.js'
import { decodeByteText } from './native-tools.js'
import {
  accountFromAuthStatus, buildClaudeSubscription, computeLocalUsageByProvider,
  mergeRateLimitIntoSubscription, normalizeAntigravityUsage, normalizeCodexRateLimits,
  normalizeGrokCliUsage, normalizePiUsage, probeCodexAppServer, runJsonCli,
} from './subscription.js'
import { rememberNotice } from './notices.js'
import { formFields, formResponse, sanitizeFormResult, urlElicitation, urlResponse } from './forms.js'
import { activityOf, formatErrorMessage, parseAgyRetryLine, parseStderrRetryText } from './activity.js'
import { agySubagentIdOf, anchorCompaction, cliParentOf, recordAgySubagentLaunch, resolveAgyParent } from './trace.js'
import { defaultProviders, resolveProviderTemplates } from './templates.js'
import { isDshFsDiskEnabled, removeProviderProjection, writeProviderProjection, writeTemplatesProjection, writeUsageProjection } from './dsh-fs.js'
import {
  checkRemoteHealth, normalizeMachineId, probeRemoteEngine, probeRemoteEngines,
  queryRemoteUsage, readRemoteFileTail, resolveDaemonRegistry, resolveRemoteAdditionalDirectories,
  resolveRemoteDirectory, resolveSessionLease,
} from './daemon-acp.js'
import { createRemoteAcpConnection } from './remote-acp.js'
import { readLocalFileTail } from './reverse-mcp.js'

export { advertisedModels }

const ACTIVE = new Set(['starting', 'idle', 'running', 'waiting', 'canceling'])
const PI_BRIDGE_EXTENSION_PATH = fileURLToPath(new URL('./pi-bridge-extension.mjs', import.meta.url))
function hasModeRpcArgs(args) {
  if (!Array.isArray(args)) return false
  for (let i = 0; i < args.length; i++) {
    if ((args[i] === '--mode' && args[i + 1] === 'rpc') || args[i] === '--mode=rpc') return true
  }
  return false
}
const now = () => new Date().toISOString()
const str = (value, name, max = 1000) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`${name} must be non-empty text (max ${max})`)
  return value.trim()
}
const MAX_MODELS = 200
const MAX_HIDDEN_MODELS = 500
const MAX_PROBE_MODELS = 24
const MAX_ADDITIONAL_DIRS = 32
const MAX_EXCLUDED_MCP_SERVERS = 64
const MCP_SERVER_NAME_RE = /^[A-Za-z0-9_-]{1,64}$/u
const MAX_SYSTEM_PROMPT_APPEND = 16_384
const CLIENT_CAPABILITY_META = { parameterizedModelPicker: true }
const ASYNC_WAKEUP_SETTLE_MS = 1_500
const ASYNC_WAKEUP_SILENT_SETTLE_MS = 15_000
const ASYNC_WAKEUP_IDLE_TIMEOUT_MS = 120_000
const DEFAULT_PROBE_TIMEOUT_MS = 90_000
const AGY_VERSION_TIMEOUT_MS = 8_000
const AGY_VERSION_CACHE_LIMIT = 32
const MIN_AGY_VERSION = [1, 5, 1]
const MIN_AGY_VERSION_LABEL = '1.5.1'

function parseSemverTriplet(text) {
  const match = /\b(\d+)\.(\d+)\.(\d+)\b/u.exec(String(text ?? ''))
  if (!match) return null
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

function isVersionAtLeast(actual, minimum) {
  for (let i = 0; i < 3; i++) {
    if (actual[i] !== minimum[i]) return actual[i] > minimum[i]
  }
  return true
}

async function statSignature(filePath) {
  if (typeof filePath !== 'string' || !filePath) return null
  try {
    const info = await stat(filePath)
    return `${info.mtimeMs}:${info.size}`
  } catch {
    return null
  }
}
const CHUNK_PRUNE_INTERVAL_MS = 15 * 60 * 1000
const BACKGROUND_TASK_PROMOTE_MS = 5_000
const MAX_BACKGROUND_TASKS = 40
const MAX_TASK_LABEL_CHARS = 200
const MAX_TASK_COMMAND_CHARS = 2_000
const MAX_TASK_OUTPUT_CHARS = 16_384
const DETACHED_WAKEUP_SETTLE_MS = 1_500
const MAX_DETACHED_WAKEUP_CHARS = 8_192
const COMMAND_TOOL_NAMES = new Set(['run_command', 'Bash', 'PowerShell', 'Shell', 'exec_command', 'run_terminal_command'])
const SUBAGENT_TOOL_NAMES = new Set(['invoke_subagent', 'Agent', 'Task', 'task'])
const IMMEDIATE_BACKGROUND_NAMES = new Set(['schedule', 'run_workflow', 'invoke_subagent'])
const BG_TASK_ID_RE = /(?:task id|background(?:\s+task)?\s+with\s+id)[:\s]+([^\s.,;\r\n]+)/iu
const BG_RUNNING_RE = /\b(?:running\s+(?:as\s+a\s+)?(?:in\s+(?:the\s+)?)?background|background\s+task\s+with\s+task\s+id|started\s+in\s+(?:the\s+)?background)\b/iu
const BG_OUTPUT_FILE_RE = /(?:output(?:\s+is\s+being\s+written)?\s+to|output\s+file|log\s+file)[:\s]+((?:\/|[A-Za-z]:\\)[^\s"'`\r\n]+)/iu
const EXIT_CODE_RE = /^Command exited with code (\d+)\./mu

function sanitizeCommands(rawList) {
  if (!Array.isArray(rawList)) return []
  const commands = []
  const seen = new Set()
  for (const item of rawList) {
    if (typeof item?.name !== 'string' || !item.name || /[\s\p{Cc}]/u.test(item.name) || item.name.startsWith('/') || seen.has(item.name)) continue
    seen.add(item.name)
    commands.push({
      name: item.name,
      description: typeof item.description === 'string' ? item.description : '',
      ...(typeof item.input?.hint === 'string' && { input: { hint: item.input.hint } }),
    })
  }
  return commands
}

function isDaemonToolCall(update) {
  const input = update?.args ?? update?.rawInput
  if (input && typeof input === 'object' && input.IsDaemon === true) return true
  if (update?.name === 'schedule' && !(input && typeof input === 'object' && typeof input.DurationSeconds === 'number')) return true
  return false
}

function clipTaskText(value, limit, fromEnd = false) {
  if (typeof value !== 'string') return ''
  if (value.length <= limit) return value
  return fromEnd ? value.slice(-limit) : `${value.slice(0, limit - 1)}…`
}

function firstTaskLine(value, limit = MAX_TASK_LABEL_CHARS) {
  if (typeof value !== 'string') return ''
  for (const line of value.split(/\r?\n/u)) {
    const clean = line.trim().replace(/\s+/gu, ' ')
    if (clean) return clipTaskText(clean, limit)
  }
  return ''
}

function firstNonEmptyString(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

function taskInputOf(update) {
  const input = update?.args ?? update?.rawInput
  return input && typeof input === 'object' && !Array.isArray(input) ? input : null
}

function taskToolNameOf(update) {
  return acpToolNameOf(update)
}

function taskOutputTextOf(update) {
  const raw = update?.rawOutput
  if (typeof raw === 'string' && raw) return raw
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    if (typeof raw.output_for_prompt === 'string' && raw.output_for_prompt) return raw.output_for_prompt
    const decodedOutput = decodeByteText(raw.output)
    if (decodedOutput) return decodedOutput
    if (typeof raw.Content?.content === 'string' && raw.Content.content) return raw.Content.content
    if (typeof raw.EditsApplied?.tool_output_for_prompt === 'string' && raw.EditsApplied.tool_output_for_prompt) return raw.EditsApplied.tool_output_for_prompt
    if (typeof raw.output?.OkayOutput === 'string' && raw.output.OkayOutput) return raw.output.OkayOutput
    if (typeof raw.output?.ErrorOutput === 'string' && raw.output.ErrorOutput) return raw.output.ErrorOutput
    const parts = [decodeByteText(raw.stdout), decodeByteText(raw.stderr), raw.text, raw.result, raw.error].filter(v => typeof v === 'string' && v)
    if (parts.length) return parts.join('\n')
  }
  if (Array.isArray(update?.content)) {
    const parts = []
    for (const block of update.content) {
      if (block?.type === 'content' && block.content?.type === 'text' && typeof block.content.text === 'string') {
        parts.push(block.content.text)
      } else if (block?.type === 'text' && typeof block.text === 'string') {
        parts.push(block.text)
      }
    }
    if (parts.length) return parts.join('\n')
  }
  return ''
}

function taskExitCodeOf(update, outputText) {
  const raw = update?.rawOutput
  if (raw && typeof raw === 'object') {
    if (Number.isInteger(raw.exit_code)) return raw.exit_code
    if (Number.isInteger(raw.exitCode)) return raw.exitCode
  }
  if (typeof outputText === 'string' && outputText) {
    const match = EXIT_CODE_RE.exec(outputText)
    if (match) return Number(match[1])
  }
  return null
}

function isMcpToolName(name) {
  return name === 'call_mcp_tool' || name === 'list_resources' || name === 'read_resource' || name.startsWith('mcp__') || name.startsWith('mcp_')
}

function taskKindOf(update, input, name) {
  if (isDaemonToolCall(update)) return 'daemon'
  if (name === 'schedule') return 'schedule'
  if (name === 'run_workflow') return 'workflow'
  if (SUBAGENT_TOOL_NAMES.has(name)) return 'subagent'
  if (isMcpToolName(name)) return 'mcp'
  if (COMMAND_TOOL_NAMES.has(name) || update?.kind === 'execute') return 'command'
  return 'task'
}

function isTrackableBackgroundCandidate(update, input, name) {
  if (name === 'manage_task' || name === 'TaskStop' || name === 'manage_subagents') return false
  if (isDaemonToolCall(update) || input?.run_in_background === true || input?.is_background === true) return true
  if (IMMEDIATE_BACKGROUND_NAMES.has(name)) return true
  if (isMcpToolName(name)) return true
  if (COMMAND_TOOL_NAMES.has(name) || update?.kind === 'execute') return true
  return false
}

function isImmediateBackgroundTask(update, input, name) {
  return isDaemonToolCall(update) || input?.run_in_background === true || input?.is_background === true || IMMEDIATE_BACKGROUND_NAMES.has(name)
}

function taskLabelOf(update, input, name) {
  let raw = ''
  if (SUBAGENT_TOOL_NAMES.has(name)) {
    raw = firstNonEmptyString(input?.Role, input?.description, input?.TypeName, update?.title, name)
  } else if (name === 'schedule') {
    const timer = typeof input?.DurationSeconds === 'number' && Number.isFinite(input.DurationSeconds) ? `Timer (${input.DurationSeconds}s)` : ''
    raw = firstNonEmptyString(input?.Prompt, input?.CronExpression, timer, update?.title, name)
  } else if (name === 'run_workflow') {
    raw = firstNonEmptyString(input?.Description, input?.ScriptPath, update?.title, name)
  } else if (isMcpToolName(name)) {
    const mcpPair = [firstNonEmptyString(input?.ServerName, input?.server), firstNonEmptyString(input?.ToolName, input?.tool)].filter(Boolean).join(' / ')
    raw = firstNonEmptyString(input?.description, input?.toolSummary, mcpPair, update?.title, name)
  } else {
    raw = firstNonEmptyString(input?.toolSummary, input?.description, input?.CommandLine, input?.command, update?.title, name)
  }
  return firstTaskLine(raw) || name || 'Background task'
}

function taskCommandOf(update, input, name, label) {
  let raw = ''
  if (SUBAGENT_TOOL_NAMES.has(name)) {
    raw = firstNonEmptyString(input?.Prompt, input?.prompt, input?.Role, update?.title, label)
  } else if (name === 'schedule') {
    raw = firstNonEmptyString(input?.Prompt, input?.CronExpression, update?.title, label)
  } else if (name === 'run_workflow') {
    raw = firstNonEmptyString(input?.Description, input?.ScriptPath, update?.title, label)
  } else if (isMcpToolName(name)) {
    const mcpPair = [firstNonEmptyString(input?.ServerName, input?.server), firstNonEmptyString(input?.ToolName, input?.tool)].filter(Boolean).join(' / ')
    raw = firstNonEmptyString(input?.description, mcpPair, update?.title, label)
  } else {
    const startCmd = extractToolStartInput(update)?.command
    raw = firstNonEmptyString(input?.CommandLine, input?.command, startCmd, update?.title, label)
  }
  return clipTaskText(raw || label, MAX_TASK_COMMAND_CHARS)
}

function taskIdOf(update, outputText) {
  const raw = update?.rawOutput
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const direct = firstNonEmptyString(raw.backgroundTaskId, raw.background_task_id, raw.task_id, raw.taskId)
    if (direct) return direct
  }
  if (typeof update?.asyncTaskId === 'string' && update.asyncTaskId.trim()) return update.asyncTaskId.trim()
  const match = outputText ? BG_TASK_ID_RE.exec(outputText) : null
  return match ? match[1] : ''
}

function taskOutputFileOf(update, outputText) {
  if (typeof update?.outputFilePath === 'string' && update.outputFilePath.trim()) return update.outputFilePath.trim()
  const raw = update?.rawOutput
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const direct = firstNonEmptyString(raw.output_file, raw.outputFilePath, raw.outputFile, raw.log_file, raw.logFile)
    if (direct) return direct
  }
  const match = outputText ? BG_OUTPUT_FILE_RE.exec(outputText) : null
  return match ? match[1].replace(/[.,;)]+$/u, '') : ''
}

function taskTerminalRefOf(update) {
  if (update?._meta?.terminal_info?.terminal_id) return true
  return Array.isArray(update?.content) && update.content.some(block => block?.type === 'terminal' && typeof block.terminalId === 'string' && block.terminalId)
}

function stopStrategyOf(entry, runtime) {
  if (entry.asyncTaskId && entry.canStop) return 'rpc'
  if (runtime?.turnId && runtime.turnId === entry.turnId && !runtime.deferredEnd) return 'turn-cancel'
  if (entry.taskId && (runtime?.adapter?.id === 'antigravity' || runtime?.adapter?.id === 'claude-code')) return 'agent-command'
  return 'reconnect'
}

function serializeBackgroundTask(entry, runtime = null) {
  return {
    id: entry.id,
    toolCallId: entry.toolCallId,
    name: entry.name,
    kind: entry.kind,
    label: entry.label,
    command: entry.command,
    status: entry.status,
    isDaemon: entry.isDaemon,
    taskId: entry.taskId,
    startedAt: entry.startedAt,
    finishedAt: entry.finishedAt,
    exitCode: entry.exitCode,
    output: entry.output,
    outputTruncated: entry.outputTruncated,
    turnId: entry.turnId,
    lastActivityAt: entry.lastActivityAt ?? entry.startedAt,
    outputFilePath: entry.outputFilePath ?? null,
    asyncTaskId: entry.asyncTaskId ?? null,
    canStop: Boolean(entry.asyncTaskId && entry.canStop),
    stopStrategy: stopStrategyOf(entry, runtime),
    detached: Boolean(entry.detached),
    subActivity: entry.subActivity ?? null,
    subCallCount: entry.subCallCount ?? 0,
    awaitingWakeup: Boolean(runtime?.deferredEnd && runtime.openBackgroundCalls?.has(entry.toolCallId)),
    uncertainStop: Boolean(entry.uncertainStop),
    wakeupSummary: entry.wakeupSummary ?? null,
  }
}

export function summary(session, runtime) {
  const { id, providerId, title, cwd, state, remoteId, createdAt, updatedAt, archived, eventSeq, lastError, stopReason } = session
  return { id, providerId, title, cwd, state, remoteId, createdAt, updatedAt, archived, eventSeq, lastError, stopReason,
    ...(session.machineId ? { machineId: session.machineId } : {}),
    activity: activityOf(session, runtime),
    reviewRevision: session.native ? [session.native.runs.at(-1)?.id, session.native.runs.at(-1)?.state, session.native.runs.at(-1)?.messageId, session.native.reviewVersion].join(':') : null,
    native: session.native ? { sessionId: session.native.sessionId, rootSessionId: session.native.rootSessionId, parentSessionId: session.native.parentSessionId, route: session.native.route, retired: !!session.native.retired } : null }
}

const CLIENT_INFO = { name: 'dsh-acp-workbench', version: '0.2.0' }
const DEFAULT_IDLE_DISCONNECT_MS = 2 * 60_000
const DEFAULT_MAX_IDLE_RUNTIMES = 4
const LOCAL_USAGE_CACHE_TTL_MS = 60_000
const STREAM_NOTIFY_MS = 400
const RETRY_POLL_MS = 1000
const RETRY_READ_CHUNK_BYTES = 65_536

function hasCliFlag(args, flags) {
  if (!Array.isArray(args)) return false
  for (const arg of args) {
    if (typeof arg !== 'string') continue
    for (const flag of flags) {
      if (arg === flag || arg.startsWith(`${flag}=`)) return true
    }
  }
  return false
}
const TRACE_DIRECT_TYPES = new Set(['turn-result', 'stderr', 'interaction', 'interaction-result', 'interaction-expired', 'turn-error', 'configuration-error'])
const TERMINAL_UPDATE_STATUS = new Set(['completed', 'failed', 'cancelled', 'canceled'])
const REPLAY_STATE_UPDATES = new Set(['notice', 'config_option_update', 'current_mode_update', 'available_commands_update'])

function affectsTrace(type, data) {
  if (TRACE_DIRECT_TYPES.has(type)) return true
  if (type === 'lifecycle') return Boolean(data?.message)
  if (type !== 'notification' || data?.replay) return false
  if (data.method !== 'session/update') return false
  const update = data.params?.update
  const kind = update?.sessionUpdate
  if (!kind) return false
  if (kind === 'agent_message_chunk' || kind === 'user_message_chunk') return Boolean(cliParentOf(update))
  if (kind === 'agent_thought_chunk') return false
  return kind === 'tool_call'
    || kind === 'tool_call_update'
    || kind === 'notice'
    || kind === 'compaction_update'
    || kind === 'compaction_summary_chunk'
    || kind === 'plan'
    || kind === 'plan_update'
    || kind === 'plan_removed'
    || kind === 'usage_update'
}

function notificationNotifyMode(method, params, replaying) {
  if (replaying) return 'none'
  if (method === '$/cancel_request' || method === 'session/complete_elicitation') return 'state'
  if (method !== 'session/update') return 'none'
  const update = params?.update
  const kind = update?.sessionUpdate
  if (!kind) return 'none'
  if (kind === 'agent_message_chunk' || kind === 'agent_thought_chunk' || kind === 'user_message_chunk') {
    return cliParentOf(update) ? 'stream' : 'none'
  }
  if (kind === 'compaction_summary_chunk') return 'stream'
  if (kind === 'tool_call_update') {
    if (TERMINAL_UPDATE_STATUS.has(update.status)) return 'state'
    if (Array.isArray(update.content) && update.content.some(item => item?.type === 'diff')) return 'state'
    if (update.rawInput && typeof update.rawInput === 'object' && Object.keys(update.rawInput).length > 0) return 'state'
    return 'stream'
  }
  return 'state'
}

export class Workbench {
  constructor({
    domain, chunkIndex, subprocess, changed, modelsChanged, log, autoApprove, mcpServersFor, spawnEnvFor,
    hostBridgePromptFor, onInteractionOpen, onInteractionClose, onBackgroundTaskSettled, onDetachedWakeup,
    asyncWakeup, backgroundTaskPromoteMs, idleDisconnectMs, maxIdleRuntimes, chunkRetentionDays,
    archivedChunkRetentionDays, maxChunkBytes, projectDshFs, serviceHost, daemonRegistry, sessionLease, reverseMcpHub,
  }) {
    this.subprocess = subprocess
    this.serviceHost = serviceHost ?? null
    this._daemonRegistry = daemonRegistry ?? null
    this._sessionLease = sessionLease ?? null
    this.reverseMcpHub = reverseMcpHub ?? null
    this.changed = changed
    this.modelsChanged = modelsChanged
    this.log = log
    this.autoApprove = autoApprove
    this.mcpServersFor = mcpServersFor
    this.spawnEnvFor = spawnEnvFor
    this.hostBridgePromptFor = hostBridgePromptFor
    this.onInteractionOpen = onInteractionOpen
    this.onInteractionClose = onInteractionClose
    this.onBackgroundTaskSettled = onBackgroundTaskSettled
    this.onDetachedWakeup = onDetachedWakeup
    this.agyVersionCache = new Map()
    this.agyVersionInFlight = new Map()
    this.asyncWakeupSettleMs = asyncWakeup?.settleMs ?? ASYNC_WAKEUP_SETTLE_MS
    this.asyncWakeupSilentSettleMs = asyncWakeup?.silentSettleMs ?? ASYNC_WAKEUP_SILENT_SETTLE_MS
    this.asyncWakeupIdleTimeoutMs = asyncWakeup?.idleTimeoutMs ?? ASYNC_WAKEUP_IDLE_TIMEOUT_MS
    this.backgroundTaskPromoteMs = Number.isFinite(backgroundTaskPromoteMs) && backgroundTaskPromoteMs >= 0 ? backgroundTaskPromoteMs : BACKGROUND_TASK_PROMOTE_MS
    this.idleDisconnectMs = idleDisconnectMs ?? DEFAULT_IDLE_DISCONNECT_MS
    this.maxIdleRuntimes = maxIdleRuntimes ?? DEFAULT_MAX_IDLE_RUNTIMES
    this.chunkRetentionDays = Number.isFinite(chunkRetentionDays) && chunkRetentionDays >= 0 ? chunkRetentionDays : undefined
    this.archivedChunkRetentionDays = Number.isFinite(archivedChunkRetentionDays) && archivedChunkRetentionDays >= 0 ? archivedChunkRetentionDays : undefined
    this.maxChunkBytes = Number.isFinite(maxChunkBytes) && maxChunkBytes >= 0 ? maxChunkBytes : undefined
    this.runtimes = new Map()
    this.lastCloseReasons = new Map()
    this.idleLeases = new Map()
    this.listeners = new Map()
    this.probes = new Set()
    this.authByProvider = new Map()
    this.probeByProvider = new Map()
    this.streamNotifyTimers = new Map()
    this.localUsageCache = null
    this.localUsageCacheAt = 0
    this.chunkPruneTimer = null
    this.pruningChunks = false
    this.lastChunkPruneAt = 0
    this.closed = false
    this.projectDshFs = typeof projectDshFs === 'boolean' ? projectDshFs : undefined
    this.dshFsTail = Promise.resolve()
    this.store = new WorkbenchStore(domain, error => {
      this.log?.(`ACP storage: ${error.message}`)
      this.changed()
    }, (id, provider) => {
      void this.scheduleProviderProjection(id, provider)
    }, chunkIndex)
  }

  shouldProjectDshFs() {
    if (this.closed) return false
    if (typeof this.projectDshFs === 'boolean') return this.projectDshFs
    return isDshFsDiskEnabled()
  }

  enqueueDshFs(task) {
    const next = this.dshFsTail.then(async () => {
      if (!this.shouldProjectDshFs()) return
      await task()
    }).catch(() => {})
    this.dshFsTail = next
    return next
  }

  scheduleProviderProjection(providerId, provider) {
    if (!this.shouldProjectDshFs()) return Promise.resolve()
    const snapshot = provider ? structuredClone(provider) : null
    return this.enqueueDshFs(() => (
      snapshot ? writeProviderProjection(snapshot) : removeProviderProjection(providerId)
    ))
  }

  projectStartupMirrors() {
    if (!this.shouldProjectDshFs()) return Promise.resolve()
    const templates = resolveProviderTemplates()
    const providers = [...this.store.providers.values()].map(item => structuredClone(item))
    return this.enqueueDshFs(async () => {
      await writeTemplatesProjection(templates)
      for (const provider of providers) {
        await writeProviderProjection(provider)
      }
    })
  }

  projectUsageMirror(updatedAt = now()) {
    if (!this.shouldProjectDshFs()) return Promise.resolve()
    const providers = [...this.store.providers.values()].map(item => structuredClone(item))
    return this.enqueueDshFs(() => writeUsageProjection(providers, updatedAt))
  }

  async initialize() {
    let currentGlobal = this.store.domain.global.get()
    if (!currentGlobal.initialized) {
      for (const provider of defaultProviders()) {
        if (!this.store.providers.has(provider.id)) await this.store.saveProvider(provider)
      }
      currentGlobal = { ...currentGlobal, initialized: true, piSeeded: true }
      await this.store.domain.global.set(currentGlobal)
    } else if (!currentGlobal.piSeeded) {
      const piDefault = defaultProviders().find(provider => provider.id === 'pi')
      if (piDefault && !this.store.providers.has('pi')) {
        await this.store.saveProvider(piDefault)
      }
      currentGlobal = { ...currentGlobal, piSeeded: true }
      await this.store.domain.global.set(currentGlobal)
    }
    for (const session of this.store.sessions.values()) {
      if (ACTIVE.has(session.state)) {
        const idle = session.state === 'idle'
        session.state = 'disconnected'
        session.lastError = idle ? null : 'Host restarted; reconnect explicitly to resume this conversation.'
        this.store.append(session, 'lifecycle', { state: 'disconnected', reason: 'host-restart' })
        await this.store.saveSession(session)
      }
    }
    await this.store.flush()
    await this.projectStartupMirrors()
    await this.pruneStorageChunks()
    if (!this.closed && !this.chunkPruneTimer) {
      this.chunkPruneTimer = setInterval(() => {
        void this.pruneStorageChunks().catch(error => this.log?.(`ACP storage prune: ${error.message}`))
      }, CHUNK_PRUNE_INTERVAL_MS)
      this.chunkPruneTimer.unref?.()
    }
  }

  async pruneStorageChunks() {
    if (this.closed || this.pruningChunks) return null
    this.pruningChunks = true
    try {
      const activeSessionIds = new Set(this.runtimes.keys())
      const pruned = await this.store.pruneChunks({
        ...(this.chunkRetentionDays !== undefined ? { maxAgeDays: this.chunkRetentionDays } : {}),
        ...(this.archivedChunkRetentionDays !== undefined ? { archivedMaxAgeDays: this.archivedChunkRetentionDays } : {}),
        ...(this.maxChunkBytes !== undefined ? { maxTotalBytes: this.maxChunkBytes } : {}),
        activeSessionIds,
      })
      const sessionMaxAgeDays = this.chunkRetentionDays === 0 ? 0 : Math.max(30, this.chunkRetentionDays ?? 30)
      const prunedSessions = typeof this.store.pruneSessions === 'function'
        ? await this.store.pruneSessions({ maxAgeDays: sessionMaxAgeDays, activeSessionIds })
        : { deletedSessions: 0, deletedChunks: 0 }
      if (prunedSessions.deletedSessions > 0) this.invalidateLocalUsageCache()
      if (pruned.deletedChunks > 0 || prunedSessions.deletedSessions > 0) {
        this.log?.(`ACP storage pruned ${pruned.deletedChunks + prunedSessions.deletedChunks} chunk(s) across ${pruned.deletedSessions} session(s) and removed ${prunedSessions.deletedSessions} inactive session(s) (${Math.round(pruned.freedBytes / 1024)} KiB)`)
      }
      return { ...pruned, prunedSessions: prunedSessions.deletedSessions }
    } finally {
      this.pruningChunks = false
      this.lastChunkPruneAt = Date.now()
    }
  }

  provider(id) {
    const provider = this.store.providers.get(id)
    if (!provider) throw new Error('Unknown ACP provider')
    return provider
  }

  session(id) {
    const session = this.store.sessions.get(id)
    if (!session) throw new Error('Unknown workbench session')
    return session
  }

  invalidateLocalUsageCache() {
    this.localUsageCache = null
    this.localUsageCacheAt = 0
  }

  localUsageSnapshot() {
    const nowMs = Date.now()
    if (this.localUsageCache && nowMs - this.localUsageCacheAt < LOCAL_USAGE_CACHE_TTL_MS) {
      return this.localUsageCache
    }
    this.localUsageCache = computeLocalUsageByProvider(this.store.sessions.values(), nowMs)
    this.localUsageCacheAt = nowMs
    return this.localUsageCache
  }

  notifyStream(sessionId, delayMs = STREAM_NOTIFY_MS) {
    if (this.closed || typeof sessionId !== 'string' || !sessionId) return
    if (this.streamNotifyTimers.has(sessionId)) return
    const timer = setTimeout(() => {
      this.streamNotifyTimers.delete(sessionId)
      if (!this.closed) this.changed(sessionId)
    }, delayMs)
    timer.unref?.()
    this.streamNotifyTimers.set(sessionId, timer)
  }

  clearStreamNotify(sessionId) {
    const timer = this.streamNotifyTimers.get(sessionId)
    if (!timer) return
    clearTimeout(timer)
    this.streamNotifyTimers.delete(sessionId)
  }

  snapshot() {
    const activeByProvider = {}
    let recentCwd = ''
    let recentAt = ''
    for (const session of this.store.sessions.values()) {
      if (session.cwd && (!recentAt || session.updatedAt > recentAt)) {
        recentCwd = session.cwd
        recentAt = session.updatedAt
      }
      const runtime = this.runtimes.get(session.id)
      if (!runtime || runtime.closing) continue
      const bucket = activeByProvider[session.providerId] ?? { connected: 0, working: 0, waiting: 0 }
      bucket.connected += 1
      if (runtime.interactions.size > 0 || session.state === 'waiting') bucket.waiting += 1
      else if (runtime.turnId || session.state === 'running' || session.state === 'starting') bucket.working += 1
      activeByProvider[session.providerId] = bucket
    }
    return {
      providers: [...this.store.providers.values()],
      providerTemplates: resolveProviderTemplates(),
      activeByProvider,
      authByProvider: Object.fromEntries(this.authByProvider),
      probeByProvider: Object.fromEntries(this.probeByProvider),
      localUsageByProvider: this.localUsageSnapshot(),
      defaultCwd: recentCwd || homedir(),
      storageError: this.store.failure?.message ?? null,
    }
  }

  hasRunningBackgroundTasks(runtime) {
    if (!runtime || runtime.closing || !runtime.backgroundTasks?.size) return false
    for (const entry of runtime.backgroundTasks.values()) {
      if (entry.visible && (entry.status === 'running' || entry.status === 'stopping')) return true
    }
    return false
  }

  hasDetachedBackgroundTasks(runtime) {
    if (!runtime || runtime.closing || !runtime.backgroundTasks?.size) return false
    for (const entry of runtime.backgroundTasks.values()) {
      if (entry.detached) return true
    }
    return false
  }

  backgroundTasksOf(session) {
    const runtime = this.runtimes.get(session.id)
    if (!runtime || runtime.closing || !runtime.backgroundTasks?.size) return []
    const items = []
    for (const entry of runtime.backgroundTasks.values()) {
      if (entry.visible) items.push(serializeBackgroundTask(entry, runtime))
    }
    return items
  }

  overview(session) {
    const runtime = this.runtimes.get(session.id)
    const interactions = runtime && !runtime.closing && !runtime.canceling
      ? [...runtime.interactions.values()]
        .filter(item => !item.responding)
        .map(item => item.fields
          ? { ...item.public, fields: item.fields }
          : item.urlInfo
            ? { ...item.public, urlInfo: item.urlInfo }
            : item.public)
      : []
    const retryStatus = runtime && !runtime.closing && runtime.turnId ? (runtime.retryStatus ?? null) : null
    const deferredEnd = Boolean(runtime && !runtime.closing && runtime.deferredEnd)
    const deferredSince = deferredEnd ? (runtime.deferredEnd.startedAt ?? null) : null
    return { ...summary(session, runtime), interactions, backgroundTasks: this.backgroundTasksOf(session), retryStatus, deferredEnd, deferredSince }
  }

  pendingInteractionsSnapshot() {
    const pendingInteractions = []
    let activeCount = 0
    for (const [sessionId, runtime] of this.runtimes) {
      if (!runtime || runtime.closing) continue
      const session = this.store.sessions.get(sessionId)
      if (!session || session.archived) continue
      const dshSessionId = session.native?.sessionId
      const isWorking = Boolean(runtime.turnId || runtime.interactions.size > 0 || session.state === 'running' || session.state === 'waiting' || session.state === 'starting')
      if (isWorking && dshSessionId) activeCount += 1
      if (runtime.canceling || !dshSessionId || !runtime.interactions.size) continue
      for (const item of runtime.interactions.values()) {
        if (item.responding) continue
        pendingInteractions.push({
          dshSessionId,
          externalId: session.id,
          id: item.public.id,
          kind: item.public.kind,
        })
      }
    }
    return { pendingInteractions, activeCount }
  }

  // external: ACP session/new may emit available_commands_update before returning its sessionId
  commandReport(session) {
    const rt = this.runtimes.get(session.id)
    return rt && !rt.closing && session.remoteId ? rt.commandReports?.get(session.remoteId) : null
  }

  detail(session) {
    const report = this.commandReport(session)
    return { ...this.overview(session), capabilities: session.capabilities ?? {}, agentMeta: session.agentMeta ?? null, authMethods: session.authMethods ?? [], modes: session.modes ?? null,
      models: session.models ?? null, configOptions: session.configOptions ?? [], commands: report?.commands ?? [], commandStamp: report?.stamp ?? null, usage: session.lastContext?.window ?? null,
      injectedMcp: session.injectedMcp ?? [],
      additionalDirectories: session.additionalDirectories ?? [],
      systemPromptAppendApplied: Boolean(session.systemPromptAppendApplied),
      storageError: this.store.failure?.message ?? null }
  }

  record(session, type, data, { notify = true, workbench = false } = {}) {
    const event = this.store.append(session, type, data)
    if (affectsTrace(type, data) && session.native?.runs?.length) {
      const turnId = data?.turnId
      const targetRun = turnId
        ? session.native.runs.findLast(item => item.id === turnId) ?? session.native.runs.at(-1)
        : session.native.runs.at(-1)
      if (targetRun) targetRun.traceVersion = (targetRun.traceVersion ?? 0) + 1
    }
    if (type === 'turn-result') this.invalidateLocalUsageCache()
    if (notify === 'stream') this.notifyStream(session.id)
    else if (notify) this.changed(session.id, undefined, workbench ? { workbench: true } : undefined)
    for (const listener of this.listeners.get(session.id) ?? []) listener(event)
    return event
  }

  subscribe(sessionId, listener) {
    const listeners = this.listeners.get(sessionId) ?? new Set()
    listeners.add(listener)
    this.listeners.set(sessionId, listeners)
    return () => {
      listeners.delete(listener)
      if (!listeners.size) this.listeners.delete(sessionId)
    }
  }

  clearIdleTimer(runtime) {
    if (!runtime) return
    clearTimeout(runtime.idleTimer)
    runtime.idleTimer = null
    runtime.idleSince = 0
  }

  acquireIdleLease(session) {
    const id = typeof session === 'string' ? session : session?.id
    if (!id) return () => {}
    this.idleLeases.set(id, (this.idleLeases.get(id) ?? 0) + 1)
    const runtime = this.runtimes.get(id)
    if (runtime) this.clearIdleTimer(runtime)
    let released = false
    return () => {
      if (released) return
      released = true
      const current = this.idleLeases.get(id) ?? 0
      if (current <= 1) this.idleLeases.delete(id)
      else this.idleLeases.set(id, current - 1)
      if (current <= 1 && !this.closed) {
        const target = this.store.sessions.get(id)
        if (target) this.scheduleIdleReap(target)
      }
    }
  }

  canAutoReap(session, runtime) {
    if (!session || !runtime || runtime.closing || runtime.shutdown) return false
    if ((this.idleLeases.get(session.id) ?? 0) > 0) return false
    if (session.state !== 'idle' || runtime.turnId || runtime.interactions.size > 0) return false
    if (this.hasRunningBackgroundTasks(runtime)) return false
    if (!session.remoteId) return false
    return Boolean(session.capabilities?.sessionCapabilities?.resume || session.capabilities?.loadSession)
  }

  scheduleIdleReap(session) {
    const runtime = this.runtimes.get(session.id)
    if (!runtime) return
    this.clearIdleTimer(runtime)
    if (!this.canAutoReap(session, runtime)) return
    runtime.idleSince = Date.now()
    if (this.idleDisconnectMs > 0) {
      runtime.idleTimer = setTimeout(() => {
        if (this.isCurrent(session, runtime) && this.canAutoReap(session, runtime)) {
          void this.disconnect(session, 'idle-timeout').catch(error => this.log?.(error.message))
        }
      }, this.idleDisconnectMs)
      runtime.idleTimer.unref?.()
    }
    if (Number.isFinite(this.maxIdleRuntimes) && this.maxIdleRuntimes >= 0) {
      const candidates = []
      for (const [id, candidateRuntime] of this.runtimes) {
        if (id === session.id) continue
        const candidateSession = this.store.sessions.get(id)
        if (this.canAutoReap(candidateSession, candidateRuntime)) {
          candidates.push({ session: candidateSession, idleSince: candidateRuntime.idleSince || 0 })
        }
      }
      const totalIdle = candidates.length + 1
      if (totalIdle > this.maxIdleRuntimes) {
        candidates.sort((a, b) => a.idleSince - b.idleSince)
        const overflow = totalIdle - this.maxIdleRuntimes
        for (const item of candidates.slice(0, overflow)) {
          void this.disconnect(item.session, 'idle-evicted').catch(error => this.log?.(error.message))
        }
      }
    }
  }

  async transition(session, state, detail = {}) {
    session.state = state
    if (state === 'idle') this.scheduleIdleReap(session)
    else this.clearIdleTimer(this.runtimes.get(session.id))
    this.record(session, 'lifecycle', { state, ...detail }, { workbench: true })
    if (this.store.dirty?.size > 0) {
      await this.store.flush()
    } else {
      await this.store.saveSession(session)
      await this.store.flush()
    }
  }

  getDaemonRegistry() { return this._daemonRegistry ?? resolveDaemonRegistry(this.serviceHost) }
  getSessionLease() { return this._sessionLease ?? resolveSessionLease(this.serviceHost) }

  async directory(value, opts = {}) {
    const machineId = normalizeMachineId(opts?.machineId)
    if (machineId) return resolveRemoteDirectory(this.getDaemonRegistry(), machineId, value)
    if (!isAbsolute(str(value, 'cwd', 4096))) throw new Error('cwd must be absolute')
    const cwd = await realpath(value)
    if (!(await stat(cwd)).isDirectory()) throw new Error('cwd is not a directory')
    return cwd
  }

  async operate(op) {
    if (!op || typeof op !== 'object' || Array.isArray(op)) throw new Error('Expected an operation object')
    if (this.closed) throw new Error('ACP Workbench is unloading')
    switch (op.action) {
      case 'list': return this.snapshot()
      case 'provider-save': {
        const provider = op.provider
        if (op.scope === 'visibility') {
          return this.saveProvider({ ...this.provider(provider?.id), hiddenModels: provider.hiddenModels })
        }
        return this.saveProvider(provider)
      }
      case 'provider-remove': {
        const provider = this.provider(op.providerId)
        if ([...this.store.sessions.values()].some(s => s.providerId === provider.id && this.runtimes.has(s.id))) throw new Error('Disconnect this provider’s sessions first')
        await this.store.removeProvider(provider.id)
        await this.dshFsTail
        this.probeByProvider.delete(provider.id)
        this.changed()
        return { removed: provider.id }
      }
      case 'remote-engines':
      case 'probe-engines': return probeRemoteEngines(this.getDaemonRegistry(), op.machineId, { providerId: op.providerId, cwd: op.cwd })
      case 'health': return this.checkHealth(op.providerId, op.cwd, { machineId: op.machineId })
      case 'diagnose': return this.probe(op.providerId, op.cwd, 'diagnose', undefined, { machineId: op.machineId })
      case 'models': return this.probe(op.providerId, op.cwd, 'models', undefined, { machineId: op.machineId })
      case 'discover': return this.probe(op.providerId, op.cwd, 'discover', op.cursor, { machineId: op.machineId })
      case 'usage': return this.refreshUsage(op.providerId, op.cwd, { machineId: op.machineId })
      case 'auth-login': return this.authenticate(op.providerId, op.methodId, op.cwd, { machineId: op.machineId })
      case 'auth-logout': return this.logout(op.providerId, op.cwd, { machineId: op.machineId })
      default: break
    }
    const session = this.session(op.sessionId)
    switch (op.action) {
      case 'get': return this.detail(session)
      case 'events':
        if (!Number.isSafeInteger(op.after ?? 0) || (op.after ?? 0) < 0 || !Number.isSafeInteger(op.limit ?? 80) || (op.limit ?? 80) < 1) throw new Error('after must be a non-negative integer and limit a positive integer')
        return this.store.events(session, op.after ?? 0, op.limit ?? 80)
      case 'disconnect':
        if (op.unlessRunning && activityOf(session, this.runtimes.get(session.id)).stopId) throw new Error('A turn is now active; stop it explicitly before disconnecting')
        await this.disconnect(session); return this.detail(session)
      case 'respond': return this.respond(session, op)
      case 'configure': return this.configure(session, op)
      case 'rename': session.title = str(op.title, 'title', 160); break
      case 'archive':
        if (this.runtimes.has(session.id)) throw new Error('Disconnect before archiving')
        session.archived = true
        session.archivedAt = now()
        this.invalidateLocalUsageCache()
        break
      case 'restore':
        session.archived = false
        delete session.archivedAt
        this.invalidateLocalUsageCache()
        break
      default: throw new Error(`Unknown ACP action: ${op.action}`)
    }
    session.updatedAt = now()
    await this.store.saveSession(session)
    this.changed(session.id)
    return this.detail(session)
  }

  async saveProvider(raw) {
    const id = str(raw?.id, 'provider.id', 60)
    if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error('Provider id must use lowercase letters, digits and hyphens')
    const command = str(raw.command, 'command', 4096)
    if (!Array.isArray(raw.args) || raw.args.some(x => typeof x !== 'string' || x.length > 4096)) throw new Error('args must be an array of strings')
    if (raw.args.length > 64) throw new Error('Too many command arguments')
    const models = raw.models ?? []
    if (!Array.isArray(models) || models.length > MAX_MODELS) throw new Error(`models must be an array of at most ${MAX_MODELS} entries`)
    const seen = new Set()
    const cleanModels = models.map(model => {
      const modelId = str(model?.id, 'model id', 200)
      if (modelId === 'default') throw new Error('"default" is reserved for the CLI default model')
      if (seen.has(modelId)) throw new Error(`Duplicate model id: ${modelId}`)
      seen.add(modelId)
      return { id: modelId, name: model.name?.trim() ? str(model.name, 'model name', 200) : modelId }
    })
    const previous = this.store.providers.get(id)
    const rawHidden = raw.hiddenModels === undefined ? previous?.hiddenModels ?? [] : raw.hiddenModels
    if (!Array.isArray(rawHidden) || rawHidden.length > MAX_HIDDEN_MODELS || rawHidden.some(item => typeof item !== 'string' || !item.trim() || item.length > 200)) {
      throw new Error(`hiddenModels must be an array of at most ${MAX_HIDDEN_MODELS} model ids`)
    }
    const hiddenModels = [...new Set(rawHidden.map(item => item.trim()))]
    const rawLegacyModes = raw.legacyModes === undefined ? previous?.legacyModes : raw.legacyModes
    let legacyModes
    if (rawLegacyModes !== undefined && rawLegacyModes !== null) {
      if (typeof rawLegacyModes !== 'object' || Array.isArray(rawLegacyModes)) {
        throw new Error('legacyModes must be an object mapping old mode ids to target mode ids')
      }
      const cleanLegacy = {}
      for (const [oldId, targetId] of Object.entries(rawLegacyModes)) {
        cleanLegacy[str(oldId, 'legacy mode id', 100)] = str(targetId, 'target mode id', 100)
      }
      if (Object.keys(cleanLegacy).length) legacyModes = cleanLegacy
    }
    const rawContextPolicy = raw.contextPolicy === undefined ? previous?.contextPolicy : raw.contextPolicy
    let contextPolicy
    if (rawContextPolicy !== undefined && rawContextPolicy !== null) {
      if (typeof rawContextPolicy !== 'object' || Array.isArray(rawContextPolicy)) {
        throw new Error('contextPolicy must be an object')
      }
      for (const key of ['agentInstructions', 'timeContext', 'nowledgeContext', 'systemPromptAppend']) {
        if (rawContextPolicy[key] !== undefined && typeof rawContextPolicy[key] !== 'boolean') {
          throw new Error(`contextPolicy.${key} must be a boolean`)
        }
      }
      const policyAdapter = resolveAdapter({
        providerId: id,
        command,
        capabilities: previous?.advertised?.capabilities,
      })
      const cleanPolicy = compactContextPolicy(rawContextPolicy, policyAdapter)
      if (Object.keys(cleanPolicy).length) contextPolicy = cleanPolicy
    }
    const rawExtraDirs = raw.additionalDirectories === undefined ? previous?.additionalDirectories : raw.additionalDirectories
    let additionalDirectories
    if (rawExtraDirs !== undefined && rawExtraDirs !== null) {
      if (!Array.isArray(rawExtraDirs) || rawExtraDirs.length > MAX_ADDITIONAL_DIRS) {
        throw new Error(`additionalDirectories must be an array of at most ${MAX_ADDITIONAL_DIRS} absolute directory paths`)
      }
      const cleanDirs = []
      const seenDirs = new Set()
      for (const entry of rawExtraDirs) {
        if (typeof entry !== 'string' || entry.length > 4096) throw new Error('Each additional directory must be a path string')
        const trimmed = entry.trim()
        if (!trimmed) continue
        if (!isAbsolute(trimmed)) throw new Error(`Additional directory must be an absolute path: ${trimmed}`)
        if (!seenDirs.has(trimmed)) {
          seenDirs.add(trimmed)
          cleanDirs.push(trimmed)
        }
      }
      if (cleanDirs.length) additionalDirectories = cleanDirs
    }
    const rawExcludedMcp = raw.excludedMcpServers === undefined ? previous?.excludedMcpServers : raw.excludedMcpServers
    let excludedMcpServers
    if (rawExcludedMcp !== undefined && rawExcludedMcp !== null) {
      if (!Array.isArray(rawExcludedMcp) || rawExcludedMcp.length > MAX_EXCLUDED_MCP_SERVERS) {
        throw new Error(`excludedMcpServers must be an array of at most ${MAX_EXCLUDED_MCP_SERVERS} server names`)
      }
      const cleanExcluded = []
      const seenExcluded = new Set()
      for (const entry of rawExcludedMcp) {
        if (typeof entry !== 'string') throw new Error('Each excluded MCP server name must be a string')
        const trimmed = entry.trim()
        if (!trimmed) continue
        if (!MCP_SERVER_NAME_RE.test(trimmed)) {
          throw new Error(`Invalid excluded MCP server name: ${trimmed}`)
        }
        if (!seenExcluded.has(trimmed)) {
          seenExcluded.add(trimmed)
          cleanExcluded.push(trimmed)
        }
      }
      if (cleanExcluded.length) excludedMcpServers = cleanExcluded
    }
    const rawSystemAppend = raw.systemPromptAppend === undefined ? previous?.systemPromptAppend : raw.systemPromptAppend
    let systemPromptAppend
    if (rawSystemAppend !== undefined && rawSystemAppend !== null) {
      if (typeof rawSystemAppend !== 'string') throw new Error('systemPromptAppend must be a string')
      const trimmed = rawSystemAppend.trim()
      if (trimmed.length > MAX_SYSTEM_PROMPT_APPEND) {
        throw new Error(`systemPromptAppend must be at most ${MAX_SYSTEM_PROMPT_APPEND} characters`)
      }
      if (trimmed) systemPromptAppend = trimmed
    }
    const provider = { id, label: str(raw.label, 'label', 100), command, args: raw.args, models: cleanModels,
      ...(hiddenModels.length ? { hiddenModels } : {}),
      ...(legacyModes ? { legacyModes } : {}),
      ...(contextPolicy ? { contextPolicy } : {}),
      ...(additionalDirectories ? { additionalDirectories } : {}),
      ...(excludedMcpServers ? { excludedMcpServers } : {}),
      ...(systemPromptAppend ? { systemPromptAppend } : {}),
      ...(previous?.advertised ? { advertised: previous.advertised } : {}),
      ...(previous?.defaults ? { defaults: previous.defaults } : {}),
      ...(previous?.subscription ? { subscription: previous.subscription } : {}) }
    if (previous && (previous.command !== provider.command || JSON.stringify(previous.args) !== JSON.stringify(provider.args))) {
      this.probeByProvider.delete(id)
    }
    await this.store.saveProvider(provider)
    await this.dshFsTail
    this.changed()
    return provider
  }

  recordProbeStatus(providerId, info) {
    if (!providerId || !info || typeof info !== 'object') return
    const next = {
      status: info.status === 'error' ? 'error' : 'ready',
      ...(Number.isFinite(info.latencyMs) && info.latencyMs >= 0 ? { latencyMs: Math.round(info.latencyMs) } : {}),
      checkedAt: now(),
      ...(typeof info.agentLabel === 'string' && info.agentLabel.trim() ? { agentLabel: info.agentLabel.trim() } : {}),
      ...(typeof info.error === 'string' && info.error.trim() ? { error: info.error.trim().slice(0, 240) } : {}),
    }
    this.probeByProvider.set(providerId, next)
    this.changed()
  }

  recordAuthStatus(providerId, params) {
    if (!providerId || !params || typeof params !== 'object') return
    const state = typeof params.state === 'string' && params.state.trim() ? params.state.trim() : null
    const accounts = Array.isArray(params.accounts)
      ? params.accounts
        .filter(item => item && typeof item === 'object')
        .map(item => ({
          ...(typeof item.email === 'string' && item.email ? { email: item.email } : {}),
          ...(typeof item.name === 'string' && item.name ? { name: item.name } : {}),
          ...(typeof item.label === 'string' && item.label ? { label: item.label } : {}),
          ...(typeof item.description === 'string' && item.description ? { description: item.description } : {}),
          ...(typeof item.active === 'boolean' ? { active: item.active } : {}),
          ...(typeof item.methodId === 'string' && item.methodId ? { methodId: item.methodId } : {}),
          ...(typeof item.subscriptionType === 'string' && item.subscriptionType ? { subscriptionType: item.subscriptionType } : {}),
          ...(typeof item._meta?.claudeCode?.detail === 'string' && item._meta.claudeCode.detail ? { detail: item._meta.claudeCode.detail } : {}),
        }))
        .filter(item => Object.keys(item).length > 0)
      : []
    if (!state && !accounts.length) return
    const next = { state: state ?? 'unknown', accounts, updatedAt: now() }
    const prev = this.authByProvider.get(providerId)
    if (prev && prev.state === next.state && JSON.stringify(prev.accounts) === JSON.stringify(next.accounts)) return
    this.authByProvider.set(providerId, next)
    this.changed()
  }

  async saveProviderSubscription(providerId, subscription) {
    const provider = this.store.providers.get(providerId)
    if (!provider || !subscription) return null
    await this.store.saveProvider({ ...provider, subscription })
    this.changed()
    return subscription
  }

  async noteRateLimit(providerId, rateLimit) {
    if (!providerId || !rateLimit) return
    const provider = this.store.providers.get(providerId)
    if (!provider) return
    const adapter = resolveAdapter({ providerId: provider.id, command: provider.command })
    const next = mergeRateLimitIntoSubscription(provider.subscription, rateLimit, adapter.id, now())
    if (!next) return
    await this.saveProviderSubscription(providerId, next)
  }

  async noteAdvertised(providerId, models, capabilities, { modes, meta, authoritative = false } = {}) {
    const provider = this.store.providers.get(providerId)
    if (!provider) return
    const previous = provider.advertised
    const known = new Map(previous?.models?.map(model => [model.id, model]) ?? [])
    const inputs = inputModalities(capabilities) ?? previous?.inputModalities
    const nextModes = modes ?? previous?.modes
    const nextMeta = meta ? { ...previous?.meta, ...meta } : previous?.meta
    const nextModels = models.length
      ? (authoritative
        ? models.map(model => {
          const prev = known.get(model.id)
          return !model.contextWindow && prev?.contextWindow ? { ...model, contextWindow: prev.contextWindow } : model
        })
        : models.map(model => ({ ...known.get(model.id), ...model })))
      : previous?.models ?? []
    const facts = {
      models: nextModels,
      ...(inputs ? { inputModalities: inputs } : {}),
      ...(nextModes ? { modes: nextModes } : {}),
      ...(nextMeta ? { meta: nextMeta } : {}),
    }
    const prevFacts = {
      models: previous?.models ?? [],
      ...(previous?.inputModalities ? { inputModalities: previous.inputModalities } : {}),
      ...(previous?.modes ? { modes: previous.modes } : {}),
      ...(previous?.meta ? { meta: previous.meta } : {}),
    }
    let nextDefaults = provider.defaults
    if (nextModes && typeof provider.defaults?.mode === 'string' && provider.defaults.mode) {
      const adapter = resolveAdapter({ providerId: provider.id, command: provider.command })
      const resolvedDefaultMode = resolveModeId(provider.defaults.mode, nextModes, adapter, provider)
      if (resolvedDefaultMode && resolvedDefaultMode !== provider.defaults.mode) {
        nextDefaults = { ...provider.defaults, mode: resolvedDefaultMode }
      }
    }
    if (JSON.stringify(prevFacts) === JSON.stringify(facts) && nextDefaults === provider.defaults) return
    await this.store.saveProvider({
      ...provider,
      ...(nextDefaults ? { defaults: nextDefaults } : {}),
      advertised: { at: now(), ...facts },
    })
    this.changed()
    this.modelsChanged?.(providerId)
  }

  async noteModelContextWindow(providerId, modelId, size) {
    if (!providerId || typeof modelId !== 'string' || !modelId || !Number.isFinite(size) || size <= 0) return
    const provider = this.store.providers.get(providerId)
    const advertised = provider?.advertised?.models
    if (!Array.isArray(advertised) || !advertised.length) return
    const target = advertised.find(model => model.id === modelId || model.wireId === modelId)
    if (!target || target.contextWindow === size) return
    const nextModels = advertised.map(model => model === target ? { ...model, contextWindow: size } : model)
    await this.store.saveProvider({ ...provider, advertised: { ...provider.advertised, at: now(), models: nextModels } })
    this.changed()
    this.modelsChanged?.(providerId)
  }

  async fetchGrokBuildCatalog(connection) {
    try {
      // external: Grok Build ACP exposes per-model configOptions via cursor/list_available_models without mutating CLI preferences
      const result = await connection.request('cursor/list_available_models', {}, 15_000)
      return Array.isArray(result?.models) && result.models.length > 0 ? result : null
    } catch (error) {
      if (error instanceof RpcError && error.code === -32601) return null
      this.log?.(`ACP grok-build model catalog: ${error.message}`)
      return null
    }
  }

  async closeRemoteSession(connection, capabilities, sessionId) {
    if (!sessionId || !capabilities?.sessionCapabilities?.close || connection?.closed) return
    try { await connection.request('session/close', { sessionId }, 2_000) } catch {}
  }

  async deleteRemoteSession(connection, capabilities, sessionId) {
    if (!sessionId || !capabilities?.sessionCapabilities?.delete || connection?.closed) return
    try { await connection.request('session/delete', { sessionId }, 2_000) } catch {}
  }

  async probePerModelCatalog(connection, result, adapter) {
    const sessionId = result?.sessionId
    const modelOption = (result?.configOptions ?? []).find(item => item?.category === 'model' && item.type === 'select')
    const optionModels = (modelOption?.options ?? []).flatMap(group => group.options ?? [group])
      .filter(item => typeof item?.value === 'string' && item.value)
    if (!sessionId || !modelOption?.id || optionModels.length < 2) return null
    const current = modelOption.currentValue
    const candidates = optionModels
      .filter(item => item.value !== 'default' || adapter?.mapDefaultToAuto)
      .slice(0, MAX_PROBE_MODELS)
    if (!candidates.length) return null
    const models = []
    for (const item of candidates) {
      let configOptions
      if (item.value === current) {
        configOptions = result.configOptions ?? []
      } else {
        try {
          const switched = await connection.request('session/set_config_option', {
            sessionId,
            configId: modelOption.id,
            value: item.value,
          }, 15_000)
          configOptions = switched?.configOptions ?? []
        } catch {
          configOptions = []
        }
      }
      models.push({
        value: item.value,
        name: item.name,
        ...(typeof item.description === 'string' ? { description: item.description } : {}),
        configOptions,
      })
    }
    return models.length ? { models } : null
  }

  async create(op, native) {
    this.store.assertWritable()
    const provider = this.provider(op.providerId)
    const machineId = normalizeMachineId(op.machineId ?? native?.machineId)
    const cwd = await this.directory(op.cwd, { machineId })
    if (this.closed) throw new Error('ACP Workbench is unloading')
    const session = { id: randomUUID(), providerId: provider.id, title: op.title ? str(op.title, 'title', 160) : `${provider.label} · ${cwd.split('/').at(-1) || cwd}`,
      cwd, ...(machineId ? { machineId } : {}), state: 'disconnected', remoteId: op.remoteId ?? null,
      createdAt: now(), updatedAt: now(), archived: false, eventSeq: 0, lastError: null, stopReason: null, native }
    await this.store.saveSession(session)
    this.invalidateLocalUsageCache()
    this.record(session, 'lifecycle', { state: 'disconnected', reason: op.remoteId ? 'imported' : 'created' }, { workbench: true })
    await this.store.flush()
    if (op.connect !== false) await this.connect(session)
    return this.detail(session)
  }

  async spawn(provider, cwd, handlers, options = {}) {
    const machineId = normalizeMachineId(options.machineId ?? options.session?.machineId)
    if (machineId) {
      if (this.closed) throw new Error('ACP Workbench is unloading')
      const hub = typeof this.reverseMcpHub === 'function' ? this.reverseMcpHub() : this.reverseMcpHub
      return createRemoteAcpConnection({ daemonRegistry: this.getDaemonRegistry(), sessionLease: this.getSessionLease(), machineId, provider, cwd, handlers, options, reverseMcpHub: hub })
    }
    const command = await this.subprocess.resolveExecutable(provider.command, undefined, AbortSignal.timeout(10_000))
    if (this.closed) throw new Error('ACP Workbench is unloading')
    const extraEnv = typeof this.spawnEnvFor === 'function' ? this.spawnEnvFor(provider, options) : undefined
    const env = extraEnv || options.env ? { ...extraEnv, ...options.env } : undefined
    const adapter = resolveAdapter({ providerId: provider.id, command })
    const isPiRpc = adapter.protocol === 'pi-rpc' || hasModeRpcArgs(provider.args)
    const spawnArgs = [...provider.args]
    if (isPiRpc) {
      if (!hasModeRpcArgs(spawnArgs)) spawnArgs.push('--mode', 'rpc')
      if (options.ephemeral === true) {
        if (!spawnArgs.includes('--no-session')) spawnArgs.push('--no-session')
      } else {
        spawnArgs.push('-e', PI_BRIDGE_EXTENSION_PATH)
      }
    } else if (
      adapter.id === 'antigravity'
      && options.ephemeral !== true
      && typeof options.logFile === 'string'
      && options.logFile
      && spawnArgs[0] === 'acp'
      && !hasCliFlag(spawnArgs, ['--log-file', '--cli_log_file'])
    ) {
      // external: agy acp logs HTTP 429/transport backoff retries only to its log file and emits no ACP update during backoff
      spawnArgs.push('--log-file', options.logFile)
    }
    const child = this.subprocess.spawn({ argv: [command, ...spawnArgs], cwd,
      ...(env ? { env } : {}),
      stdio: { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' }, graceMs: 3000 })
    if (isPiRpc) {
      return new PiRpcConnection(child, { ...handlers, cwd, args: spawnArgs, command, ephemeral: Boolean(options.ephemeral) })
    }
    return new AcpConnection(child, handlers)
  }

  async readAgyVersion(command, prefix, cwd) {
    const binarySig = await statSignature(command)
    const scriptSig = prefix[0] ? await statSignature(prefix[0]) : null
    const cacheKey = binarySig ? JSON.stringify([command, binarySig, prefix, scriptSig]) : null
    if (cacheKey && this.agyVersionCache.has(cacheKey)) return this.agyVersionCache.get(cacheKey)
    if (cacheKey && this.agyVersionInFlight.has(cacheKey)) return this.agyVersionInFlight.get(cacheKey)

    const task = (async () => {
      let child
      try {
        child = this.subprocess.spawn({
          argv: [command, ...prefix, '--version'],
          cwd,
          stdio: { stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' },
          graceMs: 1000,
        })
      } catch {
        return undefined
      }
      const decoder = new StringDecoder('utf8')
      let out = ''
      let timedOut = false
      const timer = setTimeout(() => {
        timedOut = true
        try { child.terminate?.() } catch {}
      }, AGY_VERSION_TIMEOUT_MS)
      timer.unref?.()
      child.stdout?.on('data', chunk => {
        if (out.length < 4096) out += decoder.write(chunk)
      })
      child.stdout?.on('error', () => {})
      child.stderr?.on('error', () => {})
      child.stderr?.resume?.()
      try {
        const outcome = await Promise.race([
          Promise.resolve(child.done).catch(() => null),
          new Promise(resolve => {
            const guard = setTimeout(() => resolve(null), AGY_VERSION_TIMEOUT_MS + 1500)
            guard.unref?.()
          }),
        ])
        out += decoder.end()
        if (timedOut || !outcome || outcome.exitCode !== 0) return undefined
        const line = out.split(/\r?\n/u).map(s => s.trim()).find(Boolean)
        return line || undefined
      } finally {
        clearTimeout(timer)
        try { child.terminate?.() } catch {}
      }
    })()

    if (cacheKey) {
      this.agyVersionInFlight.set(cacheKey, task)
    }
    try {
      const version = await task
      if (cacheKey && version !== undefined) {
        if (this.agyVersionCache.size >= AGY_VERSION_CACHE_LIMIT) {
          const oldest = this.agyVersionCache.keys().next().value
          if (oldest !== undefined) this.agyVersionCache.delete(oldest)
        }
        this.agyVersionCache.set(cacheKey, version)
      }
      return version
    } finally {
      if (cacheKey) this.agyVersionInFlight.delete(cacheKey)
    }
  }

  async assertAntigravityVersion(provider, cwd) {
    const adapter = resolveAdapter({ providerId: provider.id, command: provider.command })
    if (adapter.id !== 'antigravity') return
    const args = Array.isArray(provider.args) ? provider.args : []
    const acpIndex = args.lastIndexOf('acp')
    if (acpIndex < 0 && basename(provider.command).toLowerCase() !== 'agy') return
    const prefix = acpIndex >= 0 ? args.slice(0, acpIndex) : []
    let command
    try {
      command = await this.subprocess.resolveExecutable(provider.command, undefined, AbortSignal.timeout(10_000))
    } catch {
      return
    }
    const version = await this.readAgyVersion(command, prefix, cwd)
    const parsed = version ? parseSemverTriplet(version) : null
    if (parsed && !isVersionAtLeast(parsed, MIN_AGY_VERSION)) {
      throw new Error(`Antigravity CLI ${version} is below the minimum supported ACP version ${MIN_AGY_VERSION_LABEL}. Upgrade agy and try again.`)
    }
  }

  async withProbe(providerId, rawCwd, use, options = {}) {
    const provider = this.provider(providerId)
    const machineId = normalizeMachineId(options.machineId)
    const cwd = machineId
      ? (typeof rawCwd === 'string' && rawCwd.trim() ? await this.directory(rawCwd, { machineId }) : '/')
      : await this.directory(typeof rawCwd === 'string' && rawCwd.trim() ? rawCwd : homedir())
    const startedAt = performance.now()
    const probeTimeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_PROBE_TIMEOUT_MS
    let connection
    try {
      if (!machineId) await this.assertAntigravityVersion(provider, cwd)
      connection = await this.spawn(provider, cwd, {
        onNotification: (method, params) => {
          if (method === 'auth/status_update' || method === '_auth/status_update') this.recordAuthStatus(provider.id, params)
          options.onNotification?.(method, params)
        },
        onRequest: () => { throw new RpcError('Client operations are unavailable during CLI setup', -32601) },
      }, { ephemeral: options.ephemeral === true, ...(machineId ? { machineId } : {}) })
    } catch (error) {
      this.recordProbeStatus(provider.id, { status: 'error', latencyMs: performance.now() - startedAt, error: formatErrorMessage(error, 'ACP probe failed') })
      throw error
    }
    this.probes.add(connection)
    let probeTimer = null
    const deadline = new Promise((_, reject) => {
      probeTimer = setTimeout(() => {
        const timeoutError = new Error(`ACP probe for ${provider.id} timed out after ${probeTimeoutMs} ms`)
        this.recordProbeStatus(provider.id, { status: 'error', latencyMs: performance.now() - startedAt, error: timeoutError.message })
        void connection.stop()
        reject(timeoutError)
      }, probeTimeoutMs)
      probeTimer.unref?.()
    })
    const runProbe = async () => {
      if (this.closed) throw new Error('ACP Workbench is unloading')
      let info
      try {
        info = await connection.request('initialize', {
          protocolVersion: 1,
          clientCapabilities: {
            session: { configOptions: { boolean: {} } },
            _meta: CLIENT_CAPABILITY_META,
          },
          clientInfo: CLIENT_INFO,
        })
      } catch (error) {
        this.recordProbeStatus(provider.id, { status: 'error', latencyMs: performance.now() - startedAt, error: formatErrorMessage(error, 'ACP probe failed') })
        throw error
      }
      const latencyMs = Math.max(0, Math.round(performance.now() - startedAt))
      if (info.protocolVersion !== 1) {
        const versionError = new Error(`Unsupported ACP version ${info.protocolVersion}`)
        this.recordProbeStatus(provider.id, { status: 'error', latencyMs, error: versionError.message })
        throw versionError
      }
      const meta = extractAgentMeta(info, null)
      this.recordProbeStatus(provider.id, { status: 'ready', latencyMs, agentLabel: meta?.agentLabel })
      return await use({ connection, info, provider, cwd, latencyMs })
    }
    try {
      return await Promise.race([runProbe(), deadline])
    } finally {
      clearTimeout(probeTimer)
      try { await connection.stop() } finally { this.probes.delete(connection) }
    }
  }

  async historyPage(connection, info, cwd, cursor) {
    const caps = info.agentCapabilities, sessions = caps?.sessionCapabilities
    if (!sessions?.list) throw new Error('This provider does not advertise session/list')
    const page = await connection.request('session/list', { cwd, ...(cursor ? { cursor } : {}) })
    const canForkMethod = Boolean(sessions.fork || isGrokBuildProtocol(info))
    return { ...page, canFork: canForkMethod && !!(caps.loadSession || sessions.resume) }
  }

  async forkHistory(providerId, cwd, choice, checkTarget, opts = {}) {
    const machineId = normalizeMachineId(opts?.machineId)
    return this.withProbe(providerId, cwd, async ({ connection, info }) => {
      const page = await this.historyPage(connection, info, cwd, choice.cursor)
      if (!page.canFork) throw new Error('This CLI does not advertise a fork that can be reopened')
      const effective = await checkTarget()
      const row = page.sessions?.find(s => s.sessionId === choice.remoteId && (s.cwd === cwd || s.cwd === effective))
      if (!row) throw new Error('The source is no longer in this checkout’s CLI history. Refresh the list.')
      const useXaiFork = !info.agentCapabilities?.sessionCapabilities?.fork && isGrokBuildProtocol(info)
      let result
      try {
        result = useXaiFork
          // external: Grok Build (grok agent stdio) forks sessions via _x.ai/session/fork and returns newSessionId
          ? await connection.request('_x.ai/session/fork', { sourceSessionId: row.sessionId, sourceCwd: row.cwd || cwd, newCwd: cwd }, 60_000)
          : await connection.request('session/fork', { sessionId: row.sessionId, cwd, mcpServers: [] }, 60_000)
      }
      catch (error) { throw new Error(`Fork not confirmed. Refresh CLI history before trying again: ${error.message}`, { cause: error }) }
      const id = useXaiFork ? (result?.newSessionId ?? result?.sessionId) : result?.sessionId
      if (typeof id !== 'string' || !id.trim() || id.length > 1000 || page.sessions.some(s => s.sessionId === id)) throw new Error('The CLI did not return a distinct fork ID. No context was bound. Refresh CLI history.')
      return { id, title: row.title }
    }, machineId ? { machineId } : {})
  }

  async probe(providerId, rawCwd, mode, cursor, opts = {}) {
    const machineId = normalizeMachineId(opts?.machineId)
    if (machineId) {
      const provider = this.provider(providerId)
      const remote = await probeRemoteEngine(this.getDaemonRegistry(), machineId, provider, { cwd: rawCwd, mode, cursor })
      this.recordProbeStatus(provider.id, { status: remote.available ? 'ready' : 'error', latencyMs: remote.latencyMs, agentLabel: remote.agentInfo?.name })
      if (remote.authStatus && typeof remote.authStatus === 'object') this.recordAuthStatus(provider.id, remote.authStatus)
      if (mode === 'diagnose') return remote
      if (mode === 'models' && Array.isArray(remote.models)) {
        await this.noteAdvertised(provider.id, remote.models, remote.agentCapabilities, { modes: remote.modes, meta: remote.agentMeta, authoritative: true })
        return { models: remote.models, capabilities: remote.agentCapabilities, machineId, remote: true }
      }
      if (mode === 'discover' && Array.isArray(remote.sessions)) {
        return { sessions: remote.sessions, nextCursor: remote.nextCursor, canFork: remote.canFork, machineId, remote: true }
      }
    }
    return this.withProbe(providerId, rawCwd, async ({ connection, info, provider, cwd, latencyMs }) => {
      const adapter = resolveAdapter({ providerId: provider.id, command: provider.command, agentInfo: info.agentInfo, capabilities: info.agentCapabilities })
      if (mode === 'diagnose') {
        const meta = extractAgentMeta(info, null)
        return { command: [provider.command, ...provider.args], ...info, latencyMs, ...(meta ? { agentMeta: meta } : {}), authStatus: this.authByProvider.get(provider.id) ?? null }
      }
      if (mode === 'models') {
        const result = await connection.request('session/new', { cwd, mcpServers: [] }, 60_000)
        try {
          let catalog = adapter.catalogMode === 'grok-build' ? await this.fetchGrokBuildCatalog(connection) : null
          if (!catalog && adapter.probePerModelConfig) {
            catalog = await this.probePerModelCatalog(connection, result, adapter)
          }
          const models = advertisedModels(result, info.agentCapabilities, catalog, adapter)
          const modes = advertisedModes(result, adapter, provider)
          const meta = extractAgentMeta(info, result)
          await this.noteAdvertised(provider.id, models, info.agentCapabilities, {
            modes,
            meta,
            authoritative: !!catalog || adapter.catalogMode === 'config-variants' || adapter.catalogMode === 'pi-rpc',
          })
          return { models, modes, meta, latencyMs, sessionId: result.sessionId ?? null }
        } finally {
          await this.closeRemoteSession(connection, info.agentCapabilities, result?.sessionId)
        }
      }
      return this.historyPage(connection, info, cwd, cursor)
    }, { ephemeral: mode === 'diagnose' || mode === 'models', ...(machineId ? { machineId } : {}) })
  }

  async refreshUsage(providerId, rawCwd, opts = {}) {
    const subscription = await this.queryUsage(providerId, rawCwd, opts)
    await this.projectUsageMirror(subscription?.fetchedAt ?? now())
    return subscription
  }

  async checkHealth(providerId, rawCwd, opts = {}) {
    const machineId = normalizeMachineId(opts?.machineId)
    const provider = providerId ? this.provider(providerId) : null
    if (machineId) return checkRemoteHealth(this.getDaemonRegistry(), machineId, provider, { cwd: rawCwd })
    if (!provider) return { ok: true, remote: false, machineId: 'local' }
    const diag = await this.probe(provider.id, rawCwd, 'diagnose')
    return { ok: true, healthy: true, remote: false, machineId: 'local', providerId: provider.id, authStatus: diag?.authStatus ?? null, details: diag }
  }

  async queryUsage(providerId, rawCwd, opts = {}) {
    const provider = this.provider(providerId)
    const machineId = normalizeMachineId(opts?.machineId)
    if (machineId) {
      const subscription = await queryRemoteUsage(this.getDaemonRegistry(), machineId, provider, { cwd: rawCwd })
      if (subscription?.account?.state) this.recordAuthStatus(provider.id, { state: subscription.account.state, ...(subscription.account.email ? { email: subscription.account.email } : {}) })
      await this.saveProviderSubscription(provider.id, subscription)
      return subscription
    }
    const cwd = await this.directory(typeof rawCwd === 'string' && rawCwd.trim() ? rawCwd : homedir())
    const adapter = resolveAdapter({ providerId: provider.id, command: provider.command })
    const fetchedAt = now()

    if (adapter.id === 'grok-build') {
      const [usageRes, whoamiRes] = await Promise.allSettled([
        runJsonCli(this.subprocess, provider.command, ['usage', '--json'], cwd, 10_000),
        runJsonCli(this.subprocess, provider.command, ['whoami', '--format', 'json'], cwd, 10_000),
      ])
      const usageJson = usageRes.status === 'fulfilled' ? usageRes.value : null
      const whoamiJson = whoamiRes.status === 'fulfilled' ? whoamiRes.value : null
      if (!usageJson && !whoamiJson) {
        const message = usageRes.reason?.message ?? whoamiRes.reason?.message ?? 'Failed to inspect Grok Build CLI usage'
        throw new Error(message)
      }
      const subscription = normalizeGrokCliUsage(usageJson, whoamiJson, fetchedAt)
      await this.saveProviderSubscription(provider.id, subscription)
      return subscription
    }

    if (adapter.id === 'codex') {
      try {
        const { accountResult, rateLimitsResult } = await probeCodexAppServer(this.subprocess, provider.command, cwd, CLIENT_INFO, 12_000)
        const subscription = normalizeCodexRateLimits(accountResult, rateLimitsResult, fetchedAt)
        await this.saveProviderSubscription(provider.id, subscription)
        return subscription
      } catch (error) {
        if (!provider.command) throw error
      }
    }

    if (adapter.id === 'pi') {
      return this.withProbe(provider.id, cwd, async ({ connection, info }) => {
        const result = await connection.request('session/new', { cwd, mcpServers: [] }, 60_000)
        const available = Array.isArray(result?.models?.availableModels) ? result.models.availableModels : []
        const providersCount = new Set(available.map(item => item?._meta?.piProvider).filter(Boolean)).size
        const models = advertisedModels(result, info.agentCapabilities, null, adapter)
        const modes = advertisedModes(result, adapter, provider)
        const meta = extractAgentMeta(info, result)
        if (models.length || modes || meta) {
          await this.noteAdvertised(provider.id, models, info.agentCapabilities, {
            modes,
            meta,
            authoritative: true,
          })
        }
        const subscription = normalizePiUsage({
          models: available,
          currentModel: result?.models?.currentModelId,
          providersCount,
          fetchedAt,
        })
        await this.saveProviderSubscription(provider.id, subscription)
        return subscription
      }, { ephemeral: true })
    }

    if (adapter.id === 'claude-code') {
      const textChunks = []
      let probeRateLimit = null
      let targetSessionId = null
      return this.withProbe(provider.id, cwd, async ({ connection, info }) => {
        if (info.agentCapabilities?.auth?.status) {
          try {
            const authResp = await connection.request('auth/status', {}, 5_000)
            if (authResp && typeof authResp === 'object') this.recordAuthStatus(provider.id, authResp)
          } catch {}
        }
        const created = await connection.request('session/new', { cwd, mcpServers: [] }, 60_000)
        targetSessionId = created?.sessionId ?? null
        try {
          if (targetSessionId) {
            await connection.request('session/prompt', {
              sessionId: targetSessionId,
              prompt: [{ type: 'text', text: '/usage' }],
            }, 25_000)
          }
        } finally {
          await this.closeRemoteSession(connection, info.agentCapabilities, targetSessionId)
          await this.deleteRemoteSession(connection, info.agentCapabilities, targetSessionId)
        }
        const subscription = buildClaudeSubscription({
          markdown: textChunks.join(''),
          authStatus: this.authByProvider.get(provider.id),
          rateLimit: probeRateLimit,
          fetchedAt,
        })
        await this.saveProviderSubscription(provider.id, subscription)
        return subscription
      }, {
        onNotification: (method, params) => {
          if (method !== 'session/update') return
          if (targetSessionId && params?.sessionId && params.sessionId !== targetSessionId) return
          const update = params?.update
          if (update?.sessionUpdate === 'agent_message_chunk' && update.content?.type === 'text' && typeof update.content.text === 'string') {
            textChunks.push(update.content.text)
          } else if (update?.sessionUpdate === 'usage_update') {
            const rl = rateLimitInfo(update)
            if (rl) probeRateLimit = rl
          }
        },
      })
    }

    return this.withProbe(provider.id, cwd, async ({ connection, info }) => {
      const detected = resolveAdapter({ providerId: provider.id, command: provider.command, agentInfo: info.agentInfo, capabilities: info.agentCapabilities })
      if (info.agentCapabilities?.auth?.status) {
        try {
          const authResp = await connection.request('auth/status', {}, 5_000)
          if (authResp && typeof authResp === 'object') this.recordAuthStatus(provider.id, authResp)
        } catch {}
      }
      if (detected.id === 'antigravity') {
        const result = await connection.request('session/new', { cwd, mcpServers: [] }, 60_000)
        try {
          const meta = extractAgentMeta(info, result)
          if (meta) await this.noteAdvertised(provider.id, [], info.agentCapabilities, { meta })
          const subscription = normalizeAntigravityUsage(meta?.tier, this.authByProvider.get(provider.id), fetchedAt)
          await this.saveProviderSubscription(provider.id, subscription)
          return subscription
        } finally {
          await this.closeRemoteSession(connection, info.agentCapabilities, result?.sessionId)
        }
      }
      const account = accountFromAuthStatus(this.authByProvider.get(provider.id))
      const subscription = {
        fetchedAt,
        adapterId: detected.id,
        source: 'acp-initialize',
        quotaSupported: false,
        quotaNote: account?.state === 'unauthenticated' ? 'signed_out' : 'acp_not_exposed',
        ...(account ? { account } : {}),
        windows: [],
      }
      await this.saveProviderSubscription(provider.id, subscription)
      return subscription
    })
  }

  async authenticate(providerId, methodId, rawCwd, opts = {}) {
    const cleanMethodId = str(methodId, 'methodId', 120)
    const provider = this.provider(providerId)
    const machineId = normalizeMachineId(opts?.machineId)
    return this.withProbe(provider.id, rawCwd, async ({ connection, info }) => {
      const methods = Array.isArray(info.authMethods) ? info.authMethods : []
      if (methods.length && !methods.some(item => item?.id === cleanMethodId)) {
        throw new Error(`Authentication method "${cleanMethodId}" is not advertised by ${provider.label}`)
      }
      const result = await connection.request('authenticate', { methodId: cleanMethodId }, 60_000)
      if (info.agentCapabilities?.auth?.status) {
        try {
          const authResp = await connection.request('auth/status', {}, 5_000)
          if (authResp && typeof authResp === 'object') this.recordAuthStatus(provider.id, authResp)
        } catch {}
      }
      const meta = extractAgentMeta(info, null)
      if (meta) await this.noteAdvertised(provider.id, [], info.agentCapabilities, { meta })
      if (provider.subscription?.quotaNote === 'signed_out') {
        const nextSub = { ...provider.subscription, fetchedAt: now() }
        delete nextSub.quotaNote
        await this.saveProviderSubscription(provider.id, nextSub)
      }
      return {
        authenticated: true,
        methodId: cleanMethodId,
        result: result ?? {},
        authMethods: methods,
        authStatus: this.authByProvider.get(provider.id) ?? null,
      }
    }, machineId ? { machineId } : {})
  }

  async logout(providerId, rawCwd, opts = {}) {
    const provider = this.provider(providerId)
    const machineId = normalizeMachineId(opts?.machineId)
    if ([...this.store.sessions.values()].some(s => s.providerId === provider.id && this.runtimes.has(s.id))) {
      throw new Error('Disconnect this provider’s active sessions before signing out')
    }
    return this.withProbe(provider.id, rawCwd, async ({ connection, info }) => {
      if (!info.agentCapabilities?.auth?.logout) {
        throw new Error(`${provider.label} does not advertise auth/logout`)
      }
      const result = await connection.request('auth/logout', {}, 15_000)
      this.authByProvider.set(provider.id, { state: 'unauthenticated', accounts: [], updatedAt: now() })
      const nextSub = {
        fetchedAt: now(),
        adapterId: resolveAdapter({ providerId: provider.id, command: provider.command, agentInfo: info.agentInfo, capabilities: info.agentCapabilities }).id,
        source: 'acp-logout',
        quotaSupported: false,
        quotaNote: 'signed_out',
        account: { state: 'unauthenticated' },
        windows: [],
      }
      await this.saveProviderSubscription(provider.id, nextSub)
      const meta = extractAgentMeta(info, null)
      if (meta) await this.noteAdvertised(provider.id, [], info.agentCapabilities, { meta })
      return { loggedOut: true, result: result ?? {} }
    }, machineId ? { machineId } : {})
  }

  async resolveAdditionalDirectories(rawDirs, primaryCwd, opts = {}) {
    const machineId = normalizeMachineId(opts?.machineId)
    if (machineId) return resolveRemoteAdditionalDirectories(this.getDaemonRegistry(), machineId, rawDirs, primaryCwd, { log: this.log })
    if (!Array.isArray(rawDirs) || !rawDirs.length) return []
    const resolved = []
    const seen = new Set(primaryCwd ? [primaryCwd] : [])
    for (const raw of rawDirs.slice(0, MAX_ADDITIONAL_DIRS)) {
      if (typeof raw !== 'string') continue
      const trimmed = raw.trim()
      if (!trimmed || !isAbsolute(trimmed)) continue
      try {
        const real = await realpath(trimmed)
        if (!(await stat(real)).isDirectory()) continue
        if (!seen.has(real)) {
          seen.add(real)
          resolved.push(real)
        }
      } catch (error) {
        this.log?.(`ACP skipped unavailable additional directory "${trimmed}": ${error.message}`)
      }
    }
    return resolved
  }

  isCurrent(session, runtime) { return !this.closed && this.runtimes.get(session.id) === runtime && !runtime.closing }

  async connect(session, { initialConfigOptions, systemPromptAppend, systemPromptMeta, additionalDirectories, yoloMode } = {}) {
    if (this.closed) throw new Error('ACP Workbench is unloading')
    this.store.assertWritable()
    if (session.native?.retired) throw new Error('This external context was retired; its history is read-only')
    if (session.archived) throw new Error('Restore this session before connecting')
    if (this.runtimes.has(session.id)) throw new Error('Session is already connected or starting')
    if (session.remoteId && [...this.store.sessions.values()].some(other => other.id !== session.id && other.providerId === session.providerId && other.remoteId === session.remoteId && this.runtimes.has(other.id))) {
      throw new Error('This CLI session is already in use by another record. Open its original DSH conversation.')
    }
    this.lastCloseReasons.delete(session.id)
    const provider = structuredClone(this.provider(session.providerId))
    const preAdapter = resolveAdapter({ providerId: provider.id, command: provider.command })
    const runtime = { generation: randomUUID(), connection: null, interactions: new Map(), closing: false, closeReason: null, replaying: !!session.remoteId, turnId: null, adapter: null, retryStatus: null, retryPollTimer: null, retryPollBusy: false, agyLogPath: null, agyLogOffset: 0, agyLogRemainder: '', agySubagentLaunches: [], agySubagentParents: new Map(), detachedWakeup: null }
    runtime.spawnReady = new Promise(resolve => { runtime.releaseSpawn = resolve })
    runtime.connectReady = new Promise(resolve => { runtime.releaseConnect = resolve })
    this.runtimes.set(session.id, runtime)
    session.lastError = null
    const probeStartedAt = performance.now()
    let initialized = false
    try {
      await this.transition(session, 'starting')
      if (!this.isCurrent(session, runtime)) throw new Error('Connection was canceled before startup')
      const machineId = normalizeMachineId(session.machineId ?? session.native?.machineId)
      let agyLogFile = null
      if (!machineId && preAdapter.id === 'antigravity' && provider.args?.[0] === 'acp' && !hasCliFlag(provider.args, ['--log-file', '--cli_log_file'])) {
        const candidate = join(homedir(), '.gemini', 'antigravity-cli', 'log', `acp-server-dsh-${runtime.generation.slice(0, 8)}.log`)
        try {
          await mkdir(dirname(candidate), { recursive: true })
          agyLogFile = candidate
          runtime.agyLogPath = candidate
        } catch {}
      }
      if (!this.isCurrent(session, runtime)) throw new Error('Connection was canceled before startup')
      const sessionEnv = session.native?.sessionId
        ? { GH_CALLER_SESSION: session.native.sessionId }
        : (session.title ? { GH_CALLER_TITLE: session.title } : undefined)
      const spawnOpts = agyLogFile || sessionEnv || machineId
        ? { ...(agyLogFile ? { logFile: agyLogFile } : {}), ...(sessionEnv ? { env: sessionEnv } : {}), ...(machineId ? { machineId, session } : {}) }
        : undefined
      const connection = await this.spawn(provider, session.cwd, {
        onNotification: (method, params) => this.notification(session, runtime, method, params),
        onRequest: async (method, params, wireId) => {
          try { return await this.request(session, runtime, method, params, wireId) } catch (error) {
            if (this.store.failure) await this.failed(session, runtime, error)
            throw error
          }
        },
        onStderr: text => {
          if (!this.isCurrent(session, runtime) || !text) return
          this.record(session, 'stderr', { text }, { notify: 'stream' })
          if (runtime.turnId) {
            const parsed = parseStderrRetryText(text, runtime.retryStatus?.attempt ?? 0)
            if (parsed) this.noteRetryStatus(session, runtime, { turnId: runtime.turnId, ...parsed })
          }
        },
        onExit: error => { void this.failed(session, runtime, error).catch(e => this.log?.(e.message)) },
      }, spawnOpts)
      runtime.connection = connection
      runtime.releaseSpawn()
      if (!this.isCurrent(session, runtime)) { await connection.stop(); throw new Error('Connection was canceled during startup') }
      const info = await connection.request('initialize', {
        protocolVersion: 1,
        clientCapabilities: {
          fs: { readTextFile: false, writeTextFile: false },
          terminal: false,
          plan: {},
          elicitation: { form: {}, url: {} },
          session: { compaction: {}, notices: {}, configOptions: { boolean: {} } },
          _meta: { terminal_output: true, terminal_output_delta: true, ...CLIENT_CAPABILITY_META },
        },
        clientInfo: CLIENT_INFO,
      })
      if (info.protocolVersion !== 1) throw new Error(`Unsupported ACP version ${info.protocolVersion}`)
      initialized = true
      const initMeta = extractAgentMeta(info, null)
      this.recordProbeStatus(provider.id, {
        status: 'ready',
        latencyMs: Math.max(0, Math.round(performance.now() - probeStartedAt)),
        agentLabel: initMeta?.agentLabel,
      })
      session.capabilities = info.agentCapabilities ?? {}
      session.authMethods = info.authMethods ?? []
      runtime.adapter = resolveAdapter({ providerId: provider.id, command: provider.command, agentInfo: info.agentInfo, capabilities: session.capabilities })
      this.record(session, 'initialize', info)
      const canResume = !!session.capabilities.sessionCapabilities?.resume
      const canLoad = !!session.capabilities.loadSession
      if (session.remoteId && !canLoad && !canResume) throw new Error('This provider cannot load or resume the previous session; create a new one explicitly')
      const captureImport = session.native?.imported && !session.native.replayRange
      const localHistory = session.native && !captureImport && (session.historyLoaded || session.native.runs.some(run => run.state === 'completed'))
      const method = !session.remoteId ? 'session/new' : canResume && (localHistory || !canLoad) ? 'session/resume' : 'session/load'
      runtime.suppressReplay = method === 'session/load' && Boolean(localHistory)
      const normalizedInitialConfig = resolveInitialConfigOptions(initialConfigOptions, {
        modes: provider.advertised?.modes ?? runtime.adapter?.defaultModes,
        adapter: runtime.adapter,
        provider,
      })
      const useInitialConfig = Array.isArray(normalizedInitialConfig) && normalizedInitialConfig.length > 0 && !!session.capabilities.sessionCapabilities?.options
      const rawExtraDirs = [
        ...(Array.isArray(provider.additionalDirectories) ? provider.additionalDirectories : []),
        ...(Array.isArray(additionalDirectories) ? additionalDirectories : []),
      ]
      const validExtraDirs = session.capabilities.sessionCapabilities?.additionalDirectories
        ? await this.resolveAdditionalDirectories(rawExtraDirs, session.cwd, { machineId })
        : []
      const isResuming = Boolean(session.remoteId)
      const rawHostBridge = isResuming && typeof session.frozenHostBridgePrompt === 'string'
        ? session.frozenHostBridgePrompt
        : typeof this.hostBridgePromptFor === 'function'
          ? this.hostBridgePromptFor(session, runtime.adapter)
          : ''
      const hostBridgePrompt = typeof rawHostBridge === 'string' ? rawHostBridge.trim() : ''
      const providerAppend = typeof provider.systemPromptAppend === 'string' ? provider.systemPromptAppend.trim() : ''
      const rawDshSystemAppend = isResuming
        ? (typeof session.frozenSystemPromptAppend === 'string' ? session.frozenSystemPromptAppend : '')
        : (typeof systemPromptAppend === 'string' ? systemPromptAppend : '')
      const dshSystemAppend = rawDshSystemAppend.trim()
      const prefixText = [hostBridgePrompt, providerAppend].filter(Boolean).join('\n\n')
      const availableForDsh = Math.max(0, MAX_SYSTEM_PROMPT_APPEND - prefixText.length - (prefixText ? 2 : 0))
      const includeDshSystemAppend = Boolean(dshSystemAppend && dshSystemAppend.length <= availableForDsh)
      const appendParts = [
        prefixText,
        includeDshSystemAppend ? dshSystemAppend : '',
      ].filter(Boolean)
      const combinedAppend = appendParts.length
        ? appendParts.join('\n\n').slice(0, MAX_SYSTEM_PROMPT_APPEND)
        : ''
      const useAntigravityAppend = Boolean(
        combinedAppend && session.capabilities._meta?.antigravity?.systemPrompt?.append === true,
      )
      const isGrokBuild = isGrokBuildProtocol(info)
      const useGrokRulesAppend = Boolean(
        !useAntigravityAppend && combinedAppend && isGrokBuild,
      )
      const usePiRpcAppend = Boolean(
        !useAntigravityAppend && !useGrokRulesAppend && combinedAppend && session.capabilities._meta?.piRpc?.systemPrompt?.append === true,
      )
      const useSystemPromptAppend = useAntigravityAppend || useGrokRulesAppend || usePiRpcAppend
      const grokMeta = isGrokBuild
        ? {
            ...(useGrokRulesAppend ? { rules: combinedAppend } : {}),
            ...(typeof yoloMode === 'boolean' ? { yoloMode } : {}),
          }
        : null
      const hasGrokMeta = Boolean(grokMeta && Object.keys(grokMeta).length > 0)
      const injectedMcp = typeof this.mcpServersFor === 'function' ? (this.mcpServersFor(session, runtime.adapter, { reverseMcp: connection.reverseMcp }) ?? []) : []
      const baseParams = { cwd: session.cwd, mcpServers: injectedMcp, ...(session.remoteId ? { sessionId: session.remoteId } : {}) }
      const plainBaseParams = injectedMcp.length ? { ...baseParams, mcpServers: [] } : baseParams
      const withExtensions = base => ({
        ...base,
        ...(useInitialConfig ? { configOptions: normalizedInitialConfig } : {}),
        ...(validExtraDirs.length ? { additionalDirectories: validExtraDirs } : {}),
        ...(useAntigravityAppend
          ? { _meta: { antigravity: { systemPrompt: { append: combinedAppend } }, ...(hasGrokMeta ? grokMeta : {}) } }
          : usePiRpcAppend
            ? { _meta: { piRpc: { systemPrompt: { append: combinedAppend } } } }
            : hasGrokMeta
              ? { _meta: grokMeta }
              : {}),
      })
      const hasExtensions = useInitialConfig || validExtraDirs.length > 0 || useSystemPromptAppend || hasGrokMeta
      const params = hasExtensions ? withExtensions(baseParams) : baseParams
      const from = session.eventSeq + 1
      let extensionsAccepted = hasExtensions
      const openSession = async (targetParams, fallbackBase) => {
        try {
          return await connection.request(method, targetParams, 60_000)
        } catch (error) {
          if (hasExtensions && error instanceof RpcError && error.code === -32602 && this.isCurrent(session, runtime)) {
            extensionsAccepted = false
            try { return await connection.request(method, fallbackBase, 60_000) } catch (retryError) {
              if (method !== 'session/resume' || !canLoad || !(retryError instanceof RpcError) || retryError.code !== -32601 || !this.isCurrent(session, runtime)) throw retryError
              runtime.suppressReplay = Boolean(localHistory)
              return connection.request('session/load', fallbackBase, 60_000)
            }
          }
          if (method !== 'session/resume' || !canLoad || !(error instanceof RpcError) || error.code !== -32601 || !this.isCurrent(session, runtime)) throw error
          runtime.suppressReplay = Boolean(localHistory)
          return connection.request('session/load', targetParams, 60_000)
        }
      }
      let result
      let acceptedMcp = injectedMcp
      try {
        result = await openSession(params, baseParams)
      } catch (error) {
        if (!injectedMcp.length || !(error instanceof RpcError) || error.code !== -32602 || !this.isCurrent(session, runtime)) throw error
        this.log?.(`ACP ${session.providerId} rejected injected mcpServers (${error.message}); retrying without MCP bridge`)
        acceptedMcp = []
        extensionsAccepted = hasExtensions
        const plainParams = hasExtensions ? withExtensions(plainBaseParams) : plainBaseParams
        result = await openSession(plainParams, plainBaseParams)
      }
      if (!this.isCurrent(session, runtime)) throw new Error('Connection was canceled during startup')
      runtime.acceptedMcp = acceptedMcp
      runtime.yoloMode = Boolean(extensionsAccepted && isGrokBuild && yoloMode === true)
      session.injectedMcp = acceptedMcp.map(entry => ({
        name: entry.name,
        transport: entry.type === 'http' ? 'http' : 'stdio',
      }))
      if (!isResuming) {
        if (extensionsAccepted && useSystemPromptAppend && hostBridgePrompt) {
          session.frozenHostBridgePrompt = hostBridgePrompt
        }
        if (extensionsAccepted && useSystemPromptAppend && includeDshSystemAppend) {
          session.frozenSystemPromptAppend = dshSystemAppend
          if (systemPromptMeta?.delivered && typeof systemPromptMeta.delivered === 'object') {
            session.deliveredSystemSections = { ...systemPromptMeta.delivered }
          }
          if (Array.isArray(systemPromptMeta?.sections)) {
            session.connectSystemSections = systemPromptMeta.sections.map(entry => ({ ...entry }))
          }
        }
        if (!runtime.adapter?.compactMcpBridge) {
          session.frozenForwardedMcpServers = acceptedMcp
            .map(entry => entry.name)
            .filter(name => name !== 'dsh_agents' && name !== 'dsh_mcp')
        }
      }
      session.additionalDirectories = extensionsAccepted ? validExtraDirs : []
      session.hostBridgePromptApplied = Boolean(extensionsAccepted && useSystemPromptAppend && hostBridgePrompt)
      session.hostBridgePromptChars = session.hostBridgePromptApplied ? hostBridgePrompt.length : 0
      session.systemPromptAppendApplied = Boolean(extensionsAccepted && useSystemPromptAppend && includeDshSystemAppend)
      session.systemPromptAppendChars = session.systemPromptAppendApplied ? dshSystemAppend.length : 0
      session.historyLoaded = true
      if (captureImport) session.native.replayRange = { from, to: session.eventSeq }
      if (!session.remoteId) {
        session.remoteId = str(result.sessionId, 'ACP sessionId', 1000)
        for (const id of runtime.commandReports?.keys() ?? []) if (id !== session.remoteId) runtime.commandReports.delete(id)
        for (const id of runtime.noticeHeads?.keys() ?? []) if (id !== session.remoteId) runtime.noticeHeads.delete(id)
      }
      if (session.remoteId && !runtime.commandReports?.has(session.remoteId) && Array.isArray(info?._meta?.availableCommands)) {
        const commands = sanitizeCommands(info._meta.availableCommands)
        if (commands.length) {
          ;(runtime.commandReports ??= new Map()).set(session.remoteId, { stamp: `${runtime.generation}:init`, commands })
        }
      }
      session.modes = result.modes ?? session.modes ?? null
      session.models = result.models ?? session.models ?? null
      session.configOptions = result.configOptions ?? session.configOptions ?? []
      session.agentMeta = extractAgentMeta(info, result) ?? null
      const liveModes = advertisedModes({ modes: session.modes, configOptions: session.configOptions }, runtime.adapter, provider)
      if (liveModes && typeof session.native?.preferences?.mode === 'string' && session.native.preferences.mode) {
        const resolvedMode = resolveModeId(session.native.preferences.mode, liveModes, runtime.adapter, provider)
        if (resolvedMode && resolvedMode !== session.native.preferences.mode) {
          session.native.preferences.mode = resolvedMode
        }
      }
      runtime.replaying = false
      runtime.suppressReplay = false
      this.record(session, 'session', result)
      const catalog = runtime.adapter.catalogMode === 'grok-build' ? await this.fetchGrokBuildCatalog(connection) : null
      if (!this.isCurrent(session, runtime)) throw new Error('Connection was canceled during startup')
      await this.noteAdvertised(session.providerId, advertisedModels(result, session.capabilities, catalog, runtime.adapter), session.capabilities, {
        modes: liveModes,
        meta: session.agentMeta ?? undefined,
        authoritative: !!catalog || runtime.adapter.catalogMode === 'config-variants' || runtime.adapter.catalogMode === 'pi-rpc',
      })
      if (!this.isCurrent(session, runtime)) throw new Error('Connection was canceled during startup')
      await this.transition(session, 'idle')
    } catch (error) {
      if (!initialized) {
        this.recordProbeStatus(provider.id, {
          status: 'error',
          latencyMs: Math.max(0, Math.round(performance.now() - probeStartedAt)),
          error: formatErrorMessage(error, 'ACP connection failed'),
        })
      }
      runtime.releaseSpawn()
      await this.failed(session, runtime, error)
      throw error
    } finally {
      runtime.releaseConnect()
    }
  }

  async notification(session, runtime, method, params) {
    if (!this.isCurrent(session, runtime)) return
    if (method === 'auth/status_update' || method === '_auth/status_update') {
      this.recordAuthStatus(session.providerId, params)
      return
    }
    if (params.sessionId && session.remoteId && params.sessionId !== session.remoteId) return
    const owner = method === 'session/update' ? anchorCompaction(session, runtime, params, session.eventSeq + 1) : undefined
    const notifyMode = notificationNotifyMode(method, params, runtime.replaying)
    const skipReplay = runtime.replaying && runtime.suppressReplay && method === 'session/update' && !REPLAY_STATE_UPDATES.has(params.update?.sessionUpdate)
    const event = skipReplay ? null : this.record(session, 'notification', { method, params, replay: runtime.replaying, turnId: runtime.turnId, ...(owner !== undefined && { compactionOwner: owner }),
      ...(params.update?.sessionUpdate === 'notice' && session.state === 'starting' && { noticePhase: 'connect' }) }, { notify: notifyMode === 'none' ? false : notifyMode })
    if (method === '$/cancel_request') {
      const match = [...runtime.interactions].find(([, p]) => !p.responding && (p.public.kind === 'form' || p.public.kind === 'url') && p.wireId != null && p.wireId === params.requestId)
      if (match) {
        const [id, pending] = match
        runtime.interactions.delete(id)
        try { this.onInteractionClose?.({ id, session }) } catch {}
        pending.resolve({ action: 'cancel' })
        this.record(session, 'interaction-expired', { id, reason: 'withdrawn' })
        if (runtime.turnId && !runtime.canceling) await this.transition(session, runtime.interactions.size ? 'waiting' : 'running')
      }
      return
    }
    if (method === 'session/complete_elicitation') {
      const targetId = params.elicitationId
      const match = [...runtime.interactions].find(([, p]) => !p.responding && p.public.kind === 'url' && (!targetId || p.urlInfo?.elicitationId === targetId))
      if (match) {
        const [id, pending] = match
        runtime.interactions.delete(id)
        try { this.onInteractionClose?.({ id, session }) } catch {}
        pending.resolve({ action: 'accept' })
        this.record(session, 'interaction-result', { id, result: { action: 'accept' }, completedExternally: true })
        if (runtime.turnId && !runtime.canceling) await this.transition(session, runtime.interactions.size ? 'waiting' : 'running')
      }
      return
    }
    const update = method === 'session/update' ? params.update : null
    if (!update) return
    const starts = runtime.callStarts, callId = update.toolCallId
    const topLevel = !cliParentOf(update)
    if (starts && !runtime.replaying && typeof callId === 'string' && callId) {
      const parent = cliParentOf(update)
      if (update.sessionUpdate === 'tool_call') starts.set(callId, starts.has(callId) ? null : { seq: event.seq, parent })
      else if (update.sessionUpdate === 'tool_call_update' && parent && starts.has(callId) && starts.get(callId)?.parent !== parent) starts.set(callId, null)
    }
    if (!runtime.replaying && (update.sessionUpdate === 'async_task_spawned' || update.sessionUpdate === 'async_task_progress' || update.sessionUpdate === 'async_task_state_update')) {
      this.trackAsyncTask(session, runtime, update, event?.at)
    }
    if (!runtime.replaying && (update.sessionUpdate === 'tool_call' || update.sessionUpdate === 'tool_call_update')) {
      if (topLevel && !agySubagentIdOf(update)) {
        this.trackBackgroundTask(session, runtime, update, event?.at)
      } else {
        this.trackSubagentTaskActivity(session, runtime, update, event?.at)
      }
    }
    if (!runtime.replaying && !runtime.turnId && topLevel && update.sessionUpdate === 'agent_message_chunk' && this.hasDetachedBackgroundTasks(runtime)) {
      this.bufferDetachedWakeup(session, runtime, update)
    }
    if (!runtime.replaying && runtime.turnId && topLevel && runtime.adapter?.inlineTurnErrors) {
      if (update.sessionUpdate === 'agent_message_chunk') {
        const chunkText = update.content?.type === 'text' && typeof update.content.text === 'string' ? update.content.text : ''
        const inlineError = parseInlineTurnError(chunkText)
        if (inlineError) runtime.pendingInlineError = { ...inlineError, seq: event?.seq ?? null }
        else if (chunkText !== '' || (update.content && update.content.type !== 'text')) runtime.pendingInlineError = null
      } else if (
        update.sessionUpdate === 'agent_thought_chunk'
        || update.sessionUpdate === 'tool_call'
        || update.sessionUpdate === 'plan'
        || update.sessionUpdate === 'plan_update'
      ) {
        runtime.pendingInlineError = null
      }
    }
    if (
      !runtime.replaying
      && runtime.turnId
      && runtime.retryStatus
      && topLevel
      && (
        update.sessionUpdate === 'agent_message_chunk'
        || update.sessionUpdate === 'agent_thought_chunk'
        || update.sessionUpdate === 'tool_call'
        || update.sessionUpdate === 'tool_call_update'
        || update.sessionUpdate === 'plan'
        || update.sessionUpdate === 'plan_update'
      )
    ) {
      runtime.retryStatus = null
      this.changed(session.id, undefined, { immediate: true })
    }
    if (!runtime.replaying && runtime.turnId && runtime.adapter?.asyncToolWakeup && topLevel) {
      this.trackAsyncWakeup(session, runtime, update)
    }
    switch (update.sessionUpdate) {
      case 'notice': if (!runtime.turnId) rememberNotice(runtime, event); break
      case 'config_option_update': {
        session.configOptions = update.configOptions ?? []
        const prov = this.store.providers.get(session.providerId)
        void this.noteAdvertised(session.providerId, advertisedModels({ models: session.models, configOptions: session.configOptions }, session.capabilities, null, runtime.adapter), undefined, {
          modes: advertisedModes({ modes: session.modes, configOptions: session.configOptions }, runtime.adapter, prov),
        }).catch(error => this.log?.(error.message))
        break
      }
      case 'current_mode_update': session.modes = { ...session.modes, currentModeId: update.currentModeId }; break
      case 'available_commands_update': {
        if (typeof params.sessionId !== 'string' || !params.sessionId || cliParentOf(update) || !Array.isArray(update.availableCommands)) break
        const commands = sanitizeCommands(update.availableCommands)
        ;(runtime.commandReports ??= new Map()).set(params.sessionId, { stamp: runtime.generation + ':' + event.seq, commands })
        break
      }
      case 'usage_update': {
        const window = contextWindow(update)
        const rateLimit = rateLimitInfo(update)
        if (!runtime.replaying && session.remoteId && params.sessionId === session.remoteId && !cliParentOf(update)) {
          if (window) {
            session.lastContext = { remoteId: session.remoteId, at: event.at, window }
            const currentModelId = session.configOptions?.find(o => o.category === 'model')?.currentValue ?? session.models?.currentModelId
            if (currentModelId && currentModelId !== 'default') {
              void this.noteModelContextWindow(session.providerId, currentModelId, window.size).catch(error => this.log?.(error.message))
            }
            if (window.model && window.model !== currentModelId) {
              void this.noteModelContextWindow(session.providerId, window.model, window.size).catch(error => this.log?.(error.message))
            }
          }
          if (rateLimit) {
            void this.noteRateLimit(session.providerId, rateLimit).catch(error => this.log?.(error.message))
          }
        }
        break
      }
      case 'session_info_update': if (update.title) session.title = update.title; break
      default: break
    }
  }

  async request(session, runtime, method, params, wireId) {
    const elicitation = method === 'elicitation/create'
    if (!this.isCurrent(session, runtime) || runtime.canceling) return elicitation ? { action: 'cancel' } : { outcome: { outcome: 'cancelled' } }
    if (elicitation && (!session.remoteId || params.sessionId !== session.remoteId || params.requestId != null)) throw new RpcError('A form must address the active CLI session', -32602)
    if (params.sessionId && session.remoteId && params.sessionId !== session.remoteId) throw new RpcError('Wrong session', -32602)
    const normalized = method.replace(/^_/, '')
    let kind
    if (elicitation) kind = params.mode === 'url' ? 'url' : 'form'
    else if (normalized === 'session/request_permission') kind = 'permission'
    else if (normalized === 'cursor/ask_question') kind = 'question'
    else if (normalized === 'cursor/create_plan') kind = 'plan'
    else throw new RpcError(`Unsupported client method: ${method}`, -32601)
    if (!runtime.turnId) throw new RpcError('Interactive requests require an active prompt', -32600)
    if (runtime.deferredEnd) this.clearDeferredTimers(runtime.deferredEnd)
    const id = randomUUID()
    const interaction = { id, kind, method, params, turnId: runtime.turnId, createdAt: now() }
    const launch = kind === 'permission' && runtime.callStarts?.get(params.toolCall?.toolCallId)
    if (launch && launch.parent === cliParentOf(params.toolCall)) interaction.callStartSeq = launch.seq
    let automatic = null
    try { if (kind === 'permission') automatic = this.autoApprove?.(session, params) ?? null } catch (error) { this.log?.(`ACP auto-approval: ${error.message}`) }
    const option = automatic === null ? null : params.options?.find(item => item.optionId === automatic)
    if (option?.kind === 'allow_once' || option?.kind === 'allow_always') {
      const result = { outcome: { outcome: 'selected', optionId: option.optionId } }
      this.record(session, 'interaction', interaction)
      this.record(session, 'interaction-result', { id, result, automatic: 'bypass-mode', optionKind: option.kind ?? null, optionName: option.name ?? null })
      await this.store.flush()
      if (!this.isCurrent(session, runtime) || runtime.canceling || runtime.turnId !== interaction.turnId) return { outcome: { outcome: 'cancelled' } }
      return result
    }
    let resolve
    const answer = new Promise(r => { resolve = r })
    const fields = kind === 'form' ? formFields(params) : null
    const urlInfo = kind === 'url' ? urlElicitation(params) : null
    runtime.interactions.set(id, { public: interaction, fields, urlInfo, wireId, resolve })
    interaction.requestSeq = this.record(session, 'interaction', interaction).seq
    if (this.isCurrent(session, runtime) && !runtime.canceling && runtime.interactions.has(id)) {
      await this.transition(session, 'waiting')
    }
    if (this.isCurrent(session, runtime) && !runtime.canceling && runtime.interactions.has(id)) {
      try { this.onInteractionOpen?.({ id, session, interaction }) } catch {}
    }
    return answer
  }

  async respond(session, op) {
    const runtime = this.runtimes.get(session.id)
    const pending = runtime?.interactions.get(op.interactionId)
    if (!pending || pending.responding || runtime.closing || runtime.canceling) throw new Error('This interaction has expired or already been answered')
    const { kind, params } = pending.public
    let result
    if (kind === 'form') result = formResponse(pending.fields, op)
    else if (kind === 'url') result = urlResponse(op)
    else if (op.cancel === true) result = { outcome: { outcome: 'cancelled' } }
    else if (kind === 'permission') {
      if (!params.options?.some(o => o.optionId === op.optionId)) throw new Error('Choose an advertised permission option')
      result = { outcome: { outcome: 'selected', optionId: op.optionId } }
    } else if (kind === 'plan') {
      if (typeof op.accept !== 'boolean') throw new Error('Plan response requires accept: true or false')
      result = { outcome: op.accept ? { outcome: 'accepted' } : { outcome: 'rejected', reason: op.reason || 'Rejected by user' } }
    } else if (op.skip === true) result = { outcome: { outcome: 'skipped', reason: 'Skipped by user' } }
    else {
      if (!Array.isArray(op.answers) || op.answers.length !== params.questions?.length) throw new Error('Supply an answer for every question, or skip the question request')
      const seen = new Set()
      for (const answer of op.answers) {
        const question = params.questions?.find(q => q.id === answer.questionId)
        if (!question || seen.has(answer.questionId) || !Array.isArray(answer.selectedOptionIds) || answer.selectedOptionIds.some(id => !question.options.some(o => o.id === id)) || (!question.allowMultiple && answer.selectedOptionIds.length > 1)) throw new Error('Invalid question answer')
        seen.add(answer.questionId)
      }
      result = { outcome: { outcome: 'answered', answers: op.answers } }
    }
    pending.responding = true
    const chosen = kind === 'permission' && !op.cancel ? params.options.find(option => option.optionId === op.optionId) : null
    try {
      this.record(session, 'interaction-result', { id: pending.public.id, result: kind === 'form' ? sanitizeFormResult(params, result) : kind === 'url' ? { action: result.action } : result, ...(chosen ? { optionName: chosen.name ?? chosen.optionId, optionKind: chosen.kind } : {}) })
      await this.store.flush()
    } catch (error) {
      await this.failed(session, runtime, error)
      throw error
    }
    if (!this.isCurrent(session, runtime) || runtime.canceling || !runtime.interactions.has(op.interactionId)) throw new Error('Interaction expired while saving the response')
    runtime.interactions.delete(op.interactionId)
    try { this.onInteractionClose?.({ id: op.interactionId, session }) } catch {}
    pending.resolve(result)
    if (runtime.deferredEnd) this.syncDeferredIdleTimer(session, runtime, runtime.deferredEnd)
    await this.transition(session, runtime.interactions.size ? 'waiting' : 'running')
    return { answered: op.interactionId }
  }

  clearDeferredTimers(state) {
    if (!state) return
    clearTimeout(state.settleTimer)
    clearTimeout(state.wakeupTimer)
    state.settleTimer = null
    state.wakeupTimer = null
  }

  clearDeferredEnd(runtime) {
    if (!runtime?.deferredEnd) return
    this.clearDeferredTimers(runtime.deferredEnd)
    runtime.deferredEnd = null
  }

  armDeferredTimer(session, runtime, state, kind, delayMs) {
    this.clearDeferredTimers(state)
    state[kind] = setTimeout(() => {
      state[kind] = null
      if (!this.isCurrent(session, runtime) || runtime.canceling || runtime.deferredEnd !== state) return
      if (runtime.interactions.size > 0 || (runtime.openBackgroundCalls?.size ?? 0) > 0) return
      void state.finish()
    }, delayMs)
  }

  syncDeferredIdleTimer(session, runtime, state, delayMs = this.asyncWakeupIdleTimeoutMs) {
    if (!state) return
    if ((runtime.openBackgroundCalls?.size ?? 0) === 0 && runtime.interactions.size === 0) {
      this.armDeferredTimer(session, runtime, state, 'wakeupTimer', delayMs)
    } else {
      this.clearDeferredTimers(state)
    }
  }

  clearBackgroundTaskTimers(runtime) {
    if (!runtime?.backgroundTasks) return
    for (const entry of runtime.backgroundTasks.values()) {
      clearTimeout(entry.promoteTimer)
      entry.promoteTimer = null
    }
  }

  trimBackgroundTasks(runtime) {
    const map = runtime?.backgroundTasks
    if (!map || map.size <= MAX_BACKGROUND_TASKS) return
    for (const [key, entry] of map) {
      if (map.size <= MAX_BACKGROUND_TASKS) break
      if (entry.status !== 'running' && entry.status !== 'stopping') map.delete(key)
    }
  }

  promoteBackgroundTask(session, runtime, entry) {
    if (!entry || entry.visible) return
    clearTimeout(entry.promoteTimer)
    entry.promoteTimer = null
    entry.visible = true
    this.changed(session.id)
  }

  clearDetachedWakeup(runtime) {
    if (!runtime?.detachedWakeup) return
    clearTimeout(runtime.detachedWakeup.timer)
    runtime.detachedWakeup = null
  }

  bufferDetachedWakeup(session, runtime, update) {
    const content = update?.content
    const text = content?.type === 'text' && typeof content.text === 'string' ? content.text : ''
    if (!text) return
    const state = (runtime.detachedWakeup ??= { text: '', timer: null })
    if (state.text.length < MAX_DETACHED_WAKEUP_CHARS) {
      state.text = `${state.text}${text}`.slice(0, MAX_DETACHED_WAKEUP_CHARS)
    }
    clearTimeout(state.timer)
    state.timer = setTimeout(() => {
      if (!this.isCurrent(session, runtime) || runtime.turnId || runtime.detachedWakeup !== state) return
      const payload = state.text.trim()
      runtime.detachedWakeup = null
      if (!payload) return
      const map = runtime.backgroundTasks
      if (map?.size) {
        let target = null
        for (const entry of map.values()) {
          if (entry.detached) target = entry
        }
        if (target) {
          target.wakeupSummary = clipTaskText(payload, 2_000)
          target.lastActivityAt = Date.now()
          this.changed(session.id, undefined, { immediate: true })
        }
      }
      try { this.onDetachedWakeup?.({ session, text: payload }) } catch {}
    }, DETACHED_WAKEUP_SETTLE_MS)
    state.timer.unref?.()
  }

  applyTaskStreamOutput(entry, update) {
    const meta = update?._meta
    const delta = meta?.terminal_output_delta
    if (delta && typeof delta.data === 'string' && delta.data) {
      const combined = (entry.output || '') + delta.data
      entry.outputTruncated = entry.outputTruncated || combined.length > MAX_TASK_OUTPUT_CHARS
      entry.output = clipTaskText(combined, MAX_TASK_OUTPUT_CHARS, true)
      return true
    }
    const packet = meta?.terminal_output
    if (packet && typeof packet.data === 'string' && packet.data) {
      entry.outputTruncated = packet.data.length > MAX_TASK_OUTPUT_CHARS
      entry.output = clipTaskText(packet.data, MAX_TASK_OUTPUT_CHARS, true)
      return true
    }
    return false
  }

  promoteOpenBackgroundTasks(session, runtime) {
    const open = runtime?.openBackgroundCalls
    if (!open?.size) return
    const map = (runtime.backgroundTasks ??= new Map())
    let dirty = false
    for (const callId of open) {
      let entry = map.get(callId)
      if (!entry) {
        const meta = runtime.openCallMeta?.get(callId)
        if (!meta) continue
        const input = taskInputOf(meta.update)
        const name = taskToolNameOf(meta.update) || meta.update?.kind || 'task'
        const label = taskLabelOf(meta.update, input, name)
        entry = {
          id: callId,
          toolCallId: callId,
          name,
          kind: taskKindOf(meta.update, input, name),
          label,
          command: taskCommandOf(meta.update, input, name, label),
          status: 'running',
          isDaemon: isDaemonToolCall(meta.update),
          taskId: null,
          startedAt: meta.startedAt,
          lastActivityAt: meta.startedAt,
          finishedAt: null,
          exitCode: null,
          output: '',
          outputTruncated: false,
          outputFilePath: null,
          asyncTaskId: null,
          canStop: false,
          detached: false,
          subActivity: null,
          subCallCount: 0,
          uncertainStop: false,
          wakeupSummary: null,
          turnId: runtime.turnId ?? null,
          visible: true,
          promoteTimer: null,
        }
        map.set(callId, entry)
        dirty = true
        continue
      }
      if (!entry.visible) {
        clearTimeout(entry.promoteTimer)
        entry.promoteTimer = null
        entry.visible = true
        dirty = true
      }
    }
    if (dirty) this.changed(session.id)
  }

  settleTurnBackgroundTasks(runtime, turnId, status, { uncertain = false } = {}) {
    if (!runtime?.backgroundTasks || !turnId) return
    const finishedAt = Date.now()
    for (const [callId, entry] of runtime.backgroundTasks) {
      if (entry.turnId !== turnId || (entry.status !== 'running' && entry.status !== 'stopping')) continue
      if (entry.isDaemon || entry.detached || entry.asyncTaskId) continue
      clearTimeout(entry.promoteTimer)
      entry.promoteTimer = null
      if (!entry.visible) {
        runtime.backgroundTasks.delete(callId)
      } else {
        entry.status = status
        entry.finishedAt = finishedAt
        entry.lastActivityAt = finishedAt
        if (uncertain && status === 'cancelled') entry.uncertainStop = true
      }
    }
    this.trimBackgroundTasks(runtime)
  }

  trackSubagentTaskActivity(session, runtime, update, eventAt) {
    const map = runtime?.backgroundTasks
    if (!map?.size) return
    const parentId = cliParentOf(update) ?? resolveAgyParent(runtime.agySubagentLaunches ?? [], runtime.agySubagentParents ?? new Map(), agySubagentIdOf(update))
    if (!parentId) return
    const entry = map.get(parentId)
    if (!entry || (entry.status !== 'running' && entry.status !== 'stopping')) return
    const ts = Date.parse(eventAt) || Date.now()
    entry.lastActivityAt = ts
    if (update.sessionUpdate === 'tool_call') entry.subCallCount = (entry.subCallCount ?? 0) + 1
    const childName = taskToolNameOf(update)
    const childInput = taskInputOf(update)
    const detail = firstTaskLine(firstNonEmptyString(
      update.title,
      childInput?.toolSummary,
      childInput?.description,
      childInput?.CommandLine,
      childInput?.command,
      childInput?.Path,
      childInput?.path,
      childName,
    ), 96)
    if (detail) entry.subActivity = detail
    if (entry.visible) this.notifyStream(session.id, 1_000)
  }

  trackAsyncTask(session, runtime, update, eventAt) {
    const asyncTaskId = typeof update?.asyncTaskId === 'string' && update.asyncTaskId.trim() ? update.asyncTaskId.trim() : ''
    if (!asyncTaskId) return
    const ts = Date.parse(eventAt) || Date.now()
    const map = (runtime.backgroundTasks ??= new Map())
    let entry = null
    if (typeof update.toolCallId === 'string' && update.toolCallId) {
      entry = map.get(update.toolCallId) ?? null
    }
    if (!entry) {
      for (const candidate of map.values()) {
        if (candidate.asyncTaskId === asyncTaskId || candidate.taskId === asyncTaskId) {
          entry = candidate
          break
        }
      }
    }
    if (!entry) {
      const id = (typeof update.toolCallId === 'string' && update.toolCallId) ? update.toolCallId : `async:${asyncTaskId}`
      const taskType = typeof update.taskType === 'string' ? update.taskType.toLowerCase() : ''
      const kind = taskType.includes('agent') ? 'subagent' : taskType.includes('bash') || taskType.includes('shell') ? 'command' : 'task'
      const label = firstTaskLine(firstNonEmptyString(update.name, update.description, asyncTaskId)) || asyncTaskId
      entry = {
        id,
        toolCallId: typeof update.toolCallId === 'string' && update.toolCallId ? update.toolCallId : id,
        name: update.name || taskType || 'async_task',
        kind,
        label,
        command: clipTaskText(firstNonEmptyString(update.description, update.name, asyncTaskId), MAX_TASK_COMMAND_CHARS),
        status: 'running',
        isDaemon: false,
        taskId: asyncTaskId,
        startedAt: ts,
        lastActivityAt: ts,
        finishedAt: null,
        exitCode: null,
        output: '',
        outputTruncated: false,
        outputFilePath: typeof update.outputFilePath === 'string' && update.outputFilePath.trim() ? update.outputFilePath.trim() : null,
        asyncTaskId,
        canStop: Boolean(update.canStop),
        detached: false,
        subActivity: null,
        subCallCount: 0,
        uncertainStop: false,
        wakeupSummary: null,
        turnId: runtime.turnId ?? null,
        visible: true,
        promoteTimer: null,
      }
      map.set(id, entry)
      this.changed(session.id, undefined, { immediate: true })
    } else {
      entry.asyncTaskId = asyncTaskId
      if (!entry.taskId) entry.taskId = asyncTaskId
      if (typeof update.canStop === 'boolean') entry.canStop = update.canStop
      if (typeof update.outputFilePath === 'string' && update.outputFilePath.trim()) entry.outputFilePath = update.outputFilePath.trim()
      entry.lastActivityAt = ts
      if (!entry.visible) {
        clearTimeout(entry.promoteTimer)
        entry.promoteTimer = null
        entry.visible = true
      }
    }
    if (update.sessionUpdate === 'async_task_progress') {
      const step = firstTaskLine(firstNonEmptyString(update.summary, update.lastToolName, update.description), 96)
      if (step) entry.subActivity = step
      this.notifyStream(session.id, 1_000)
      return
    }
    if (update.sessionUpdate === 'async_task_state_update') {
      const next = update.state
      if (next === 'completed' || next === 'failed' || next === 'stopped') {
        entry.status = next === 'failed' ? 'failed' : next === 'stopped' ? 'cancelled' : 'completed'
        entry.finishedAt = ts
        if (typeof update.summary === 'string' && update.summary.trim() && !entry.output) {
          entry.output = clipTaskText(update.summary.trim(), MAX_TASK_OUTPUT_CHARS, true)
        }
        this.trimBackgroundTasks(runtime)
        this.changed(session.id, undefined, { immediate: true })
        if (session.state === 'idle') this.scheduleIdleReap(session)
      } else if (next === 'running' && entry.status !== 'completed' && entry.status !== 'failed' && entry.status !== 'cancelled' && entry.status !== 'stopping') {
        entry.status = 'running'
        this.notifyStream(session.id, 1_000)
      }
    }
  }

  trackBackgroundTask(session, runtime, update, eventAt) {
    const callId = typeof update?.toolCallId === 'string' && update.toolCallId ? update.toolCallId : null
    if (!callId) return
    const ts = Date.parse(eventAt) || Date.now()
    const input = taskInputOf(update)
    const name = taskToolNameOf(update)
    const terminal = update.status === 'completed' || update.status === 'failed' || update.status === 'cancelled'
    const termExit = update?._meta?.terminal_exit
    const hasTerminalExit = Boolean(termExit && (!termExit.terminal_id || termExit.terminal_id === callId))
    const outputText = taskOutputTextOf(update)
    const map = (runtime.backgroundTasks ??= new Map())
    if (name === 'invoke_subagent') recordAgySubagentLaunch(runtime.agySubagentLaunches ??= [], update)

    if ((name === 'manage_task' || name === 'TaskStop' || name === 'manage_subagents') && terminal) {
      const action = name === 'TaskStop' ? 'kill' : firstNonEmptyString(input?.Action, input?.action).toLowerCase()
      const taskId = firstNonEmptyString(input?.TaskId, input?.taskId, input?.task_id, input?.job_id)
      let mutated = false
      if (action === 'kill' && taskId) {
        for (const entry of map.values()) {
          if (entry.taskId === taskId && (entry.status === 'running' || entry.status === 'stopping')) {
            clearTimeout(entry.promoteTimer)
            entry.promoteTimer = null
            entry.status = 'cancelled'
            entry.finishedAt = ts
            entry.lastActivityAt = ts
            entry.visible = true
            mutated = true
          }
        }
      } else if (name === 'manage_subagents' && action === 'kill_all') {
        for (const entry of map.values()) {
          if (entry.kind === 'subagent' && (entry.status === 'running' || entry.status === 'stopping')) {
            clearTimeout(entry.promoteTimer)
            entry.promoteTimer = null
            entry.status = 'cancelled'
            entry.finishedAt = ts
            entry.lastActivityAt = ts
            entry.visible = true
            mutated = true
          }
        }
      }
      if (mutated) {
        this.trimBackgroundTasks(runtime)
        this.changed(session.id, undefined, { immediate: true })
        if (session.state === 'idle') this.scheduleIdleReap(session)
      }
      return
    }

    if (runtime.openCallMeta) {
      if (terminal) runtime.openCallMeta.delete(callId)
      else {
        const prevMeta = runtime.openCallMeta.get(callId)
        runtime.openCallMeta.set(callId, {
          startedAt: prevMeta?.startedAt ?? ts,
          update: prevMeta ? { ...prevMeta.update, ...update, rawInput: input ?? prevMeta.update.rawInput } : update,
        })
      }
    }

    let entry = map.get(callId)
    if (!entry) {
      if (!isTrackableBackgroundCandidate(update, input, name)) return
      const immediate = isImmediateBackgroundTask(update, input, name) || Boolean(runtime.deferredEnd)
      if (terminal && !immediate && !BG_RUNNING_RE.test(outputText)) return
      const resolvedName = name || update.kind || 'task'
      const label = taskLabelOf(update, input, resolvedName)
      entry = {
        id: callId,
        toolCallId: callId,
        name: resolvedName,
        kind: taskKindOf(update, input, resolvedName),
        label,
        command: taskCommandOf(update, input, resolvedName, label),
        status: 'running',
        isDaemon: isDaemonToolCall(update),
        taskId: null,
        startedAt: ts,
        lastActivityAt: ts,
        finishedAt: null,
        exitCode: null,
        output: '',
        outputTruncated: false,
        outputFilePath: null,
        asyncTaskId: null,
        canStop: false,
        detached: false,
        subActivity: null,
        subCallCount: 0,
        uncertainStop: false,
        wakeupSummary: null,
        turnId: runtime.turnId ?? null,
        visible: immediate || BG_RUNNING_RE.test(outputText),
        promoteTimer: null,
      }
      if (!entry.visible && !terminal) {
        const rawWait = typeof input?.WaitMsBeforeAsync === 'number' && Number.isFinite(input.WaitMsBeforeAsync)
          ? input.WaitMsBeforeAsync
          : this.backgroundTaskPromoteMs
        const delay = Math.min(Math.max(rawWait, 0), this.backgroundTaskPromoteMs)
        entry.promoteTimer = setTimeout(() => {
          entry.promoteTimer = null
          if (!this.isCurrent(session, runtime) || entry.status !== 'running') return
          this.promoteBackgroundTask(session, runtime, entry)
        }, delay)
        entry.promoteTimer.unref?.()
      }
      map.set(callId, entry)
    } else {
      entry.lastActivityAt = ts
      const resolvedName = name || entry.name
      if (name && entry.name !== name) entry.name = name
      if (input || update.title) {
        entry.kind = taskKindOf(update, input, resolvedName)
        entry.label = taskLabelOf(update, input, resolvedName)
        entry.command = taskCommandOf(update, input, resolvedName, entry.label)
      }
      if (isDaemonToolCall(update)) {
        entry.isDaemon = true
        entry.kind = 'daemon'
      }
      if (!entry.visible && (isImmediateBackgroundTask(update, input, resolvedName) || runtime.deferredEnd)) {
        this.promoteBackgroundTask(session, runtime, entry)
      }
    }

    const foundTaskId = taskIdOf(update, outputText)
    if (foundTaskId) entry.taskId = foundTaskId
    const foundOutputFile = taskOutputFileOf(update, outputText)
    if (foundOutputFile) entry.outputFilePath = foundOutputFile
    if (taskTerminalRefOf(update)) entry.hasTerminalRef = true

    const streamed = this.applyTaskStreamOutput(entry, update)
    if (!terminal && !streamed && outputText) {
      entry.outputTruncated = outputText.length > MAX_TASK_OUTPUT_CHARS
      entry.output = clipTaskText(outputText, MAX_TASK_OUTPUT_CHARS, true)
      if (entry.visible) this.notifyStream(session.id, 1_000)
    } else if (streamed && entry.visible) {
      this.notifyStream(session.id, 1_000)
    }

    if (hasTerminalExit && (entry.status === 'running' || entry.status === 'stopping')) {
      clearTimeout(entry.promoteTimer)
      entry.promoteTimer = null
      if (outputText && !streamed) {
        entry.outputTruncated = outputText.length > MAX_TASK_OUTPUT_CHARS
        entry.output = clipTaskText(outputText, MAX_TASK_OUTPUT_CHARS, true)
      }
      if (Number.isInteger(termExit.exit_code)) entry.exitCode = termExit.exit_code
      else {
        const parsedExit = taskExitCodeOf(update, outputText)
        if (parsedExit !== null) entry.exitCode = parsedExit
      }
      entry.status = update.status === 'cancelled'
        ? 'cancelled'
        : update.status === 'failed' || (Number.isInteger(entry.exitCode) && entry.exitCode !== 0)
          ? 'failed'
          : 'completed'
      entry.finishedAt = ts
      if (entry.visible) {
        this.trimBackgroundTasks(runtime)
        this.changed(session.id, undefined, { immediate: true })
        if (entry.detached && !runtime.turnId) {
          try { this.onBackgroundTaskSettled?.({ session, task: serializeBackgroundTask(entry, runtime) }) } catch {}
        }
        if (session.state === 'idle') this.scheduleIdleReap(session)
      } else {
        map.delete(callId)
      }
      return
    }

    if (terminal) {
      clearTimeout(entry.promoteTimer)
      entry.promoteTimer = null
      const backgroundedLaunch = update.status === 'completed'
        && !hasTerminalExit
        && (
          (entry.isDaemon && Boolean(entry.taskId))
          || ((input?.run_in_background === true || input?.is_background === true || BG_RUNNING_RE.test(outputText))
            && Boolean(entry.taskId || entry.outputFilePath || entry.hasTerminalRef))
        )
      if (backgroundedLaunch) {
        entry.visible = true
        if (outputText && !streamed) {
          entry.outputTruncated = outputText.length > MAX_TASK_OUTPUT_CHARS
          entry.output = clipTaskText(outputText, MAX_TASK_OUTPUT_CHARS, true)
        }
        this.changed(session.id, undefined, { immediate: true })
        return
      }
      if (!entry.visible) {
        map.delete(callId)
        return
      }
      entry.status = update.status === 'failed' ? 'failed' : update.status === 'cancelled' ? 'cancelled' : 'completed'
      entry.finishedAt = ts
      if (outputText && !streamed) {
        entry.outputTruncated = outputText.length > MAX_TASK_OUTPUT_CHARS
        entry.output = clipTaskText(outputText, MAX_TASK_OUTPUT_CHARS, true)
      }
      const exitCode = taskExitCodeOf(update, outputText)
      if (exitCode !== null) entry.exitCode = exitCode
      this.trimBackgroundTasks(runtime)
      this.changed(session.id, undefined, { immediate: true })
      if (entry.detached && !runtime.turnId) {
        try { this.onBackgroundTaskSettled?.({ session, task: serializeBackgroundTask(entry, runtime) }) } catch {}
      }
      if (session.state === 'idle') this.scheduleIdleReap(session)
    }
  }

  async detachDeferred(session) {
    const runtime = this.runtimes.get(session.id)
    if (!runtime || runtime.closing || runtime.canceling || !runtime.deferredEnd) return false
    const deferred = runtime.deferredEnd
    const open = runtime.openBackgroundCalls
    const detachedIds = []
    if (open?.size) {
      this.promoteOpenBackgroundTasks(session, runtime)
      for (const callId of open) {
        const entry = runtime.backgroundTasks?.get(callId)
        if (entry && (entry.status === 'running' || entry.status === 'stopping')) {
          entry.detached = true
          entry.visible = true
          detachedIds.push(callId)
        }
      }
    }
    this.record(session, 'turn-detached', { turnId: deferred.turnId, openCalls: detachedIds })
    await deferred.finish(deferred.result)
    this.changed(session.id, undefined, { immediate: true })
    return true
  }

  async stopBackgroundTask(session, itemId, { mode = 'auto' } = {}) {
    const runtime = this.runtimes.get(session.id)
    if (!runtime || runtime.closing) throw new Error('ACP session is not connected')
    const entry = runtime.backgroundTasks?.get(itemId)
    if (!entry) throw new Error('Background task no longer exists')
    if (entry.status !== 'running' && entry.status !== 'stopping') {
      return { stopped: true, method: 'already-settled' }
    }
    if (mode === 'reconnect') {
      for (const item of runtime.backgroundTasks.values()) {
        if (item.status === 'running' || item.status === 'stopping') {
          item.status = 'cancelled'
          item.finishedAt = Date.now()
          item.uncertainStop = false
        }
      }
      await this.disconnect(session, 'user-stop-background')
      return { stopped: true, method: 'reconnect' }
    }
    if (entry.asyncTaskId && entry.canStop && (mode === 'auto' || mode === 'rpc')) {
      const prevStatus = entry.status
      entry.status = 'stopping'
      entry.lastActivityAt = Date.now()
      this.changed(session.id, undefined, { immediate: true })
      let res
      try {
        res = await runtime.connection.request('_session/async_task/stop', {
          sessionId: session.remoteId,
          asyncTaskId: entry.asyncTaskId,
        }, 15_000)
      } catch (error) {
        if (this.isCurrent(session, runtime)) {
          if (entry.status === 'stopping') {
            entry.status = prevStatus === 'running' || prevStatus === 'stopping' ? 'running' : prevStatus
            entry.lastActivityAt = Date.now()
            this.changed(session.id, undefined, { immediate: true })
          } else if (session.state === 'idle') {
            this.scheduleIdleReap(session)
          }
        }
        throw error
      }
      if (!this.isCurrent(session, runtime)) return { stopped: true, method: 'rpc' }
      if (entry.status !== 'stopping') {
        if (session.state === 'idle') this.scheduleIdleReap(session)
        return { stopped: true, method: 'already-settled' }
      }
      if (res?.stopped !== false) {
        entry.status = 'cancelled'
        entry.finishedAt = Date.now()
        entry.lastActivityAt = entry.finishedAt
        this.trimBackgroundTasks(runtime)
        this.changed(session.id, undefined, { immediate: true })
        if (session.state === 'idle') this.scheduleIdleReap(session)
        return { stopped: true, method: 'rpc' }
      }
      entry.status = 'running'
      this.changed(session.id, undefined, { immediate: true })
      throw new Error('External CLI declined to stop this task')
    }
    if (mode === 'agent' || (mode === 'auto' && entry.taskId && (!runtime.turnId || runtime.deferredEnd))) {
      if (!entry.taskId) throw new Error('This background task has no CLI task ID; restart the CLI connection to stop it')
      if (runtime.deferredEnd) await this.detachDeferred(session)
      if (!this.isCurrent(session, runtime)) return { stopped: true, method: 'reconnect' }
      entry.status = 'stopping'
      entry.lastActivityAt = Date.now()
      this.changed(session.id, undefined, { immediate: true })
      return {
        stopped: true,
        method: 'agent-kill',
        taskId: entry.taskId,
        kind: entry.kind,
        adapterId: runtime.adapter?.id ?? '',
      }
    }
    if (runtime.turnId && runtime.turnId === entry.turnId && !runtime.deferredEnd) {
      return { stopped: false, method: 'turn-cancel' }
    }
    for (const item of runtime.backgroundTasks.values()) {
      if (item.status === 'running' || item.status === 'stopping') {
        item.status = 'cancelled'
        item.finishedAt = Date.now()
        item.uncertainStop = false
      }
    }
    await this.disconnect(session, 'user-stop-background')
    return { stopped: true, method: 'reconnect' }
  }

  dismissBackgroundTask(session, { itemId, allFinished = false } = {}) {
    const runtime = this.runtimes.get(session.id)
    if (!runtime || runtime.closing || !runtime.backgroundTasks?.size) return false
    let removed = false
    if (allFinished) {
      for (const [key, entry] of runtime.backgroundTasks) {
        if (entry.status !== 'running' && entry.status !== 'stopping') {
          clearTimeout(entry.promoteTimer)
          runtime.backgroundTasks.delete(key)
          removed = true
        }
      }
    } else if (typeof itemId === 'string' && runtime.backgroundTasks.has(itemId)) {
      const entry = runtime.backgroundTasks.get(itemId)
      clearTimeout(entry.promoteTimer)
      runtime.backgroundTasks.delete(itemId)
      removed = true
    }
    if (removed) {
      this.changed(session.id, undefined, { immediate: true })
      if (session.state === 'idle') this.scheduleIdleReap(session)
    }
    return removed
  }

  async readBackgroundTaskOutput(session, itemId) {
    const runtime = this.runtimes.get(session.id)
    const entry = runtime && !runtime.closing ? runtime.backgroundTasks?.get(itemId) : null
    if (!entry) throw new Error('Background task not found')
    const filePath = entry.outputFilePath
    if (typeof filePath !== 'string' || !isAbsolute(filePath)) {
      return { output: entry.output || '', outputTruncated: Boolean(entry.outputTruncated), liveFile: false }
    }
    const machineId = normalizeMachineId(session.machineId ?? session.native?.machineId)
    const readRes = machineId
      ? await readRemoteFileTail(this.getDaemonRegistry(), machineId, filePath, { maxChars: MAX_TASK_OUTPUT_CHARS })
      : await readLocalFileTail(filePath, MAX_TASK_OUTPUT_CHARS)
    if (!readRes || !readRes.liveFile) return { output: entry.output || '', outputTruncated: Boolean(entry.outputTruncated), liveFile: false }
    if (!readRes.output) return { output: entry.output || '', outputTruncated: Boolean(entry.outputTruncated), liveFile: true }
    if (this.isCurrent(session, runtime) && runtime.backgroundTasks?.get(itemId) === entry) {
      entry.output = readRes.output
      entry.outputTruncated = readRes.outputTruncated
      entry.lastActivityAt = Date.now()
    }
    return readRes
  }

  trackAsyncWakeup(session, runtime, update) {
    const open = runtime.openBackgroundCalls
    const callId = typeof update.toolCallId === 'string' && update.toolCallId ? update.toolCallId : null
    const state = runtime.deferredEnd
    switch (update.sessionUpdate) {
      case 'tool_call':
        if (callId && open) {
          if (isDaemonToolCall(update) || update.status === 'completed' || update.status === 'failed' || update.status === 'cancelled') open.delete(callId)
          else open.add(callId)
        }
        if (state) {
          state.hasMessageOutput = false
          this.syncDeferredIdleTimer(session, runtime, state)
        }
        break
      case 'tool_call_update':
        if (callId && open && (update.status === 'completed' || update.status === 'failed' || update.status === 'cancelled' || isDaemonToolCall(update))) {
          open.delete(callId)
        }
        if (state) {
          state.hasMessageOutput = false
          this.syncDeferredIdleTimer(session, runtime, state)
        }
        break
      case 'agent_thought_chunk':
        if (state) this.syncDeferredIdleTimer(session, runtime, state)
        break
      case 'agent_message_chunk':
        if (state) {
          state.hasMessageOutput = true
          const text = update.content?.type === 'text' && typeof update.content.text === 'string' ? update.content.text : ''
          const delay = parseInlineTurnError(text) ? this.asyncWakeupSettleMs : this.asyncWakeupIdleTimeoutMs
          this.syncDeferredIdleTimer(session, runtime, state, delay)
        }
        break
      case 'usage_update':
        if (state) {
          if ((open?.size ?? 0) === 0 && runtime.interactions.size === 0) {
            const delay = state.hasMessageOutput ? this.asyncWakeupSettleMs : this.asyncWakeupSilentSettleMs
            this.armDeferredTimer(session, runtime, state, 'settleTimer', delay)
          } else {
            this.clearDeferredTimers(state)
            state.hasMessageOutput = false
          }
        }
        break
      default:
        break
    }
  }

  expire(session, runtime, reason) {
    for (const [id, pending] of runtime.interactions) {
      try { this.onInteractionClose?.({ id, session }) } catch {}
      pending.resolve(pending.public.kind === 'form' || pending.public.kind === 'url' ? { action: 'cancel' } : { outcome: { outcome: 'cancelled' } })
      if (!this.store.failure) this.record(session, 'interaction-expired', { id, reason })
    }
    runtime.interactions.clear()
    runtime.callStarts = null
  }

  noteCloseReason(sessionId, reason) {
    if (!sessionId || !reason) return
    this.lastCloseReasons.delete(sessionId)
    this.lastCloseReasons.set(sessionId, reason)
    while (this.lastCloseReasons.size > 64) {
      const oldest = this.lastCloseReasons.keys().next().value
      if (oldest === undefined) break
      this.lastCloseReasons.delete(oldest)
    }
  }

  noteRetryStatus(session, runtime, next) {
    if (!this.isCurrent(session, runtime) || !runtime.turnId || runtime.turnId !== next.turnId) return
    const ts = Date.now()
    const delayMs = Number.isFinite(next.delayMs) && next.delayMs > 0 ? next.delayMs : 0
    runtime.retryStatus = {
      turnId: next.turnId,
      attempt: next.attempt,
      status: next.status ?? null,
      kind: next.kind === 'rate-limit' ? 'rate-limit' : 'transport',
      detail: next.detail || '',
      delayMs,
      retryAt: delayMs > 0 ? ts + delayMs : ts,
      updatedAt: ts,
    }
    this.changed(session.id, undefined, { immediate: true })
  }

  async syncAgyLogOffset(runtime) {
    if (!runtime?.agyLogPath) return
    runtime.agyLogRemainder = ''
    try {
      const info = await stat(runtime.agyLogPath)
      if (Number.isFinite(info?.size) && info.size >= 0) runtime.agyLogOffset = info.size
    } catch {
      runtime.agyLogOffset = 0
    }
  }

  async pollAgyRetryLog(session, runtime, turnId) {
    if (!runtime?.agyLogPath || runtime.retryPollBusy) return
    if (!this.isCurrent(session, runtime) || runtime.turnId !== turnId) return
    runtime.retryPollBusy = true
    let handle = null
    try {
      handle = await openFile(runtime.agyLogPath, 'r')
      const info = await handle.stat()
      const size = info?.size ?? 0
      if (size < runtime.agyLogOffset) {
        runtime.agyLogOffset = 0
        runtime.agyLogRemainder = ''
      }
      if (size <= runtime.agyLogOffset) return
      const toRead = Math.min(RETRY_READ_CHUNK_BYTES, size - runtime.agyLogOffset)
      const buf = Buffer.allocUnsafe(toRead)
      const { bytesRead } = await handle.read(buf, 0, toRead, runtime.agyLogOffset)
      if (bytesRead <= 0) return
      runtime.agyLogOffset += bytesRead
      const chunk = runtime.agyLogRemainder + buf.toString('utf8', 0, bytesRead)
      const lines = chunk.split(/\r?\n/u)
      runtime.agyLogRemainder = lines.pop() ?? ''
      let latest = null
      for (const line of lines) {
        const parsed = parseAgyRetryLine(line)
        if (parsed) latest = parsed
      }
      if (latest && this.isCurrent(session, runtime) && runtime.turnId === turnId) {
        this.noteRetryStatus(session, runtime, { turnId, ...latest })
      }
    } catch {} finally {
      runtime.retryPollBusy = false
      if (handle) try { await handle.close() } catch {}
    }
  }

  startRetryWatch(session, runtime, turnId) {
    this.clearRetryWatch(runtime)
    if (!runtime?.agyLogPath || !this.isCurrent(session, runtime) || runtime.turnId !== turnId) return
    runtime.retryPollTimer = setInterval(() => {
      void this.pollAgyRetryLog(session, runtime, turnId)
    }, RETRY_POLL_MS)
    runtime.retryPollTimer.unref?.()
  }

  clearRetryWatch(runtime) {
    if (!runtime) return
    if (runtime.retryPollTimer) {
      clearInterval(runtime.retryPollTimer)
      runtime.retryPollTimer = null
    }
    runtime.retryPollBusy = false
    runtime.agyLogRemainder = ''
    runtime.retryStatus = null
  }

  requireIdle(session) {
    this.store.assertWritable()
    const runtime = this.runtimes.get(session.id)
    if (!runtime || runtime.closing || session.state !== 'idle') {
      const reason = runtime?.closeReason ?? this.lastCloseReasons.get(session.id)
      throw new Error(reason ? `Session must be connected and idle (${reason})` : 'Session must be connected and idle')
    }
    return runtime
  }

  async prompt(session, rawText, options = {}) {
    const text = str(rawText, 'text', 200_000)
    const runtime = this.requireIdle(session)
    if (runtime.turnId) throw new Error('A prompt is already in progress')
    runtime.turnId = options.turnId ?? randomUUID()
    runtime.callStarts = new Map()
    runtime.openCallMeta = new Map()
    runtime.openBackgroundCalls = runtime.adapter?.asyncToolWakeup ? new Set() : null
    runtime.deferredEnd = null
    this.clearDetachedWakeup(runtime)
    runtime.pendingInlineError = null
    runtime.canceling = false
    const turnId = runtime.turnId
    session.stopReason = null
    session.turnError = null
    try {
      this.record(session, 'user-message', { text, turnId,
        attachments: options.content?.filter(p => p.type !== 'text').map(p => ({ type: p.type, mimeType: p.mimeType ?? null, name: p.name ?? null, uri: p.uri ?? null })) ?? [] })
      await this.transition(session, 'running')
    } catch (error) { await this.failed(session, runtime, error); throw error }
    await this.syncAgyLogOffset(runtime)
    if (!this.isCurrent(session, runtime)) {
      this.clearRetryWatch(runtime)
      throw new Error('Prompt canceled before sending')
    }
    if (runtime.canceling) {
      clearTimeout(runtime.cancelTimer)
      runtime.cancelTimer = null
      this.clearRetryWatch(runtime)
      this.clearDeferredEnd(runtime)
      this.expire(session, runtime, 'user-cancel')
      this.settleTurnBackgroundTasks(runtime, turnId, 'cancelled')
      runtime.turnId = null
      runtime.canceling = false
      runtime.openCallMeta = null
      runtime.openBackgroundCalls = null
      runtime.pendingInlineError = null
      session.stopReason = 'cancelled'
      this.record(session, 'turn-result', { turnId, stopReason: 'cancelled' })
      try { await this.transition(session, 'idle') } catch (failure) { await this.failed(session, runtime, failure) }
      throw new Error('Prompt canceled before sending')
    }
    this.startRetryWatch(session, runtime, turnId)
    const rpc = runtime.connection.request('session/prompt', { sessionId: session.remoteId, prompt: options.content ?? [{ type: 'text', text }] }, 0)
    const deferred = Promise.withResolvers()
    runtime.completion = deferred.promise
    let finished = false
    const finishTurn = async result => {
      if (finished || !this.isCurrent(session, runtime) || runtime.turnId !== turnId) return result
      finished = true
      const wasDeferred = Boolean(runtime.deferredEnd)
      clearTimeout(runtime.cancelTimer)
      this.clearRetryWatch(runtime)
      this.clearDeferredEnd(runtime)
      const inlineError = !runtime.canceling && result?.stopReason !== 'cancelled' && result?.stopReason !== 'refusal'
        ? runtime.pendingInlineError
        : null
      const pUsage = promptResultUsage(result)
      if (pUsage?.contextUsed > 0 && session.remoteId) {
        const activeModelId = pUsage.modelId
          ?? session.configOptions?.find(o => o.category === 'model')?.currentValue
          ?? session.models?.currentModelId
        const providerRecord = this.store.providers.get(session.providerId)
        const details = activeModelId ? modelDetails(providerRecord, activeModelId) : null
        const ctxOpt = session.configOptions?.find(o => o.id === 'context' && o.type === 'select')?.currentValue
        const liveModel = activeModelId
          ? session.models?.availableModels?.find(m => m?.modelId === activeModelId)
          : null
        const liveOverride = Number.isFinite(liveModel?._meta?.contextWindow) && liveModel._meta.contextWindow > 0
          ? liveModel._meta.contextWindow
          : undefined
        const liveDefault = Number.isFinite(liveModel?._meta?.totalContextTokens) && liveModel._meta.totalContextTokens > 0
          ? liveModel._meta.totalContextTokens
          : undefined
        const size = ctxOpt
          ? (modelContextWindow(details, { context: ctxOpt }) ?? liveOverride ?? liveDefault ?? session.lastContext?.window?.size)
          : (liveOverride ?? modelContextWindow(details) ?? liveDefault ?? session.lastContext?.window?.size)
        if (Number.isFinite(size) && size > 0) {
          session.lastContext = {
            remoteId: session.remoteId,
            at: now(),
            window: {
              used: pUsage.contextUsed,
              size,
              ...(activeModelId && activeModelId !== 'default' ? { model: activeModelId } : {}),
            },
          }
        }
      }
      runtime.turnId = null
      runtime.canceling = false
      runtime.openCallMeta = null
      runtime.openBackgroundCalls = null
      runtime.pendingInlineError = null
      if (inlineError) {
        this.expire(session, runtime, 'turn-error')
        this.settleTurnBackgroundTasks(runtime, turnId, 'failed')
        session.stopReason = null
        session.turnError = inlineError.message
        this.record(session, 'turn-error', {
          turnId,
          message: inlineError.message,
          code: inlineError.code,
          ...(inlineError.status !== undefined ? { status: inlineError.status } : {}),
          ...(Number.isInteger(inlineError.seq) ? { supersededSeq: inlineError.seq } : {}),
          ...(result?.usage ? { usage: result.usage } : {}),
        })
        try { await this.transition(session, 'idle') } catch (failure) { await this.failed(session, runtime, failure) }
        throw createInlineTurnError(inlineError, result)
      }
      this.expire(session, runtime, 'turn-finished')
      const uncertainCancel = result?.stopReason === 'cancelled' && Boolean(wasDeferred)
      this.settleTurnBackgroundTasks(runtime, turnId, result?.stopReason === 'cancelled' ? 'cancelled' : 'completed', { uncertain: uncertainCancel })
      session.stopReason = result.stopReason ?? null
      this.record(session, 'turn-result', { turnId, ...result })
      await this.transition(session, 'idle')
      return result
    }
    rpc.then(async result => {
      if (!this.isCurrent(session, runtime) || runtime.turnId !== turnId) {
        deferred.resolve(result)
        return
      }
      // external: Antigravity ACP resolves session/prompt with end_turn when the model yields to await a non-daemon background tool, then resumes asynchronously on completion
      if (
        runtime.adapter?.asyncToolWakeup
        && !runtime.canceling
        && result?.stopReason === 'end_turn'
        && (runtime.openBackgroundCalls?.size ?? 0) > 0
      ) {
        runtime.deferredEnd = {
          turnId,
          result,
          startedAt: Date.now(),
          hasMessageOutput: false,
          settleTimer: null,
          wakeupTimer: null,
          finish: async override => {
            try { deferred.resolve(await finishTurn(override ?? result)) }
            catch (error) { deferred.reject(error) }
          },
          abort: error => {
            this.clearDeferredEnd(runtime)
            if (!finished) {
              finished = true
              deferred.reject(error)
            }
          },
        }
        this.promoteOpenBackgroundTasks(session, runtime)
        this.changed(session.id, undefined, { immediate: true })
        this.log?.(`ACP deferred end_turn for ${turnId}: awaiting ${runtime.openBackgroundCalls.size} background tool(s)`)
        return
      }
      try { deferred.resolve(await finishTurn(result)) }
      catch (error) { deferred.reject(error) }
    }, async error => {
      if (this.agentRejected(session, runtime, error) && runtime.turnId === turnId) {
        finished = true
        clearTimeout(runtime.cancelTimer)
        this.clearRetryWatch(runtime)
        this.clearDeferredEnd(runtime)
        this.expire(session, runtime, 'turn-error')
        this.settleTurnBackgroundTasks(runtime, turnId, 'failed')
        runtime.turnId = null
        runtime.canceling = false
        runtime.openCallMeta = null
        runtime.openBackgroundCalls = null
        runtime.pendingInlineError = null
        const turnErrorMessage = formatErrorMessage(error, 'ACP request failed')
        session.turnError = turnErrorMessage
        this.record(session, 'turn-error', { turnId, message: turnErrorMessage, code: error?.code })
        try { await this.transition(session, 'idle') } catch (failure) { await this.failed(session, runtime, failure) }
        deferred.reject(error)
        return
      }
      await this.failed(session, runtime, error)
      if (!finished) {
        finished = true
        deferred.reject(error)
      }
    })
    runtime.completion.catch(error => this.log?.(`ACP prompt: ${error.message}`))
    return { accepted: true, sessionId: session.id, turnId }
  }

  async steer(session, rawText, options = {}) {
    const text = str(rawText, 'text', 200_000)
    const runtime = this.runtimes.get(session.id)
    if (!runtime || runtime.closing || !runtime.turnId || runtime.canceling) throw new Error('Steering requires an active turn')
    if (!session.agentMeta?.steering) throw new Error('This provider does not advertise active-turn steering')
    const result = await runtime.connection.request('_session/steering', {
      sessionId: session.remoteId,
      prompt: options.content ?? [{ type: 'text', text }],
      _meta: { steering: { idleBehavior: 'promptRequired' } },
    }, 30_000)
    this.record(session, 'steer', { text, turnId: runtime.turnId, result: result ?? {} })
    return { steered: true, sessionId: session.id, turnId: runtime.turnId }
  }

  agentRejected(session, runtime, error) {
    return error instanceof RpcError && this.isCurrent(session, runtime) && !runtime.connection?.closed
  }

  async configure(session, op, { chosen = false } = {}) {
    if (this.closed) throw new Error('ACP Workbench is unloading')
    const runtime = this.requireIdle(session)
    const provider = this.store.providers.get(session.providerId)
    const adapter = runtime.adapter ?? resolveAdapter({ providerId: session.providerId, command: provider?.command })
    const modeOption = session.configOptions?.find(o => o?.category === 'mode' && o.type === 'select')
    const modeOptionChoices = modeOption?.options?.flatMap(o => o.options ?? [o]) ?? []
    const isGrokBuild = isGrokBuildProtocol(session.capabilities) || Boolean(session.agentMeta?.grokBuild)
    const needsYoloSync = typeof op.yoloMode === 'boolean'
      && isGrokBuild
      && Boolean(session.remoteId)
      && Boolean(session.capabilities?.sessionCapabilities?.resume)
      && runtime.yoloMode !== op.yoloMode
    let method = null, params = null, fallbackConfigParams = null
    let isModelConfigSwitch = false
    if (op.modeId !== undefined) {
      const directMode = session.modes?.availableModes?.some(m => m.id === op.modeId)
      if (directMode) {
        method = 'session/set_mode'
        params = { modeId: op.modeId }
        if (modeOption) {
          const mappedConfigValue = resolveModeId(op.modeId, modeOptionChoices, adapter, provider)
          if (modeOptionChoices.some(o => o.value === mappedConfigValue)) {
            fallbackConfigParams = { configId: modeOption.id, value: mappedConfigValue }
          }
        }
      } else {
        const resolvedInModes = resolveModeId(op.modeId, session.modes, adapter, provider)
        if (session.modes?.availableModes?.some(m => m.id === resolvedInModes)) {
          method = 'session/set_mode'
          params = { modeId: resolvedInModes }
        } else if (modeOption) {
          const resolvedInConfig = resolveModeId(op.modeId, modeOptionChoices, adapter, provider)
          if (!modeOptionChoices.some(o => o.value === resolvedInConfig)) throw new Error('Unknown mode')
          method = 'session/set_config_option'
          params = { configId: modeOption.id, value: resolvedInConfig }
        } else {
          throw new Error('Unknown mode')
        }
      }
    } else if (op.configId !== undefined) {
      const option = session.configOptions?.find(o => o.id === op.configId) ?? (op.configId === 'mode' ? modeOption : undefined)
      if (!option && op.configId === 'context') {
        const activeModelId = session.configOptions?.find(o => o?.category === 'model' && o.type !== 'boolean')?.currentValue
          ?? session.models?.currentModelId
        const liveModel = activeModelId
          ? session.models?.availableModels?.find(m => m?.modelId === activeModelId)
          : null
        const targetSize = parseContextSize(op.value)
        if (!activeModelId || !targetSize || !Array.isArray(liveModel?._meta?.contextWindows) || !liveModel._meta.contextWindows.includes(targetSize)) {
          throw new Error('Unknown configuration option or value')
        }
        method = 'session/set_model'
        params = { modelId: activeModelId, _meta: { contextWindow: targetSize } }
      } else {
        const choices = option?.options?.flatMap(o => o.options ?? [o]) ?? []
        const targetValue = option?.category === 'mode' && option.type === 'select' && typeof op.value === 'string'
          ? resolveModeId(op.value, choices, adapter, provider)
          : op.value
        const valid = option && (option.type === 'boolean' ? typeof targetValue === 'boolean'
          : chosen && option.category === 'model' ? typeof targetValue === 'string' && targetValue.length > 0 : choices.some(o => o.value === targetValue))
        if (!valid) throw new Error('Unknown configuration option or value')
        method = 'session/set_config_option'
        params = { configId: option.id, value: targetValue }
        isModelConfigSwitch = option.category === 'model'
      }
    } else if (op.modelId !== undefined || typeof op.yoloMode !== 'boolean') {
      if (typeof op.modelId !== 'string' || !op.modelId || (!chosen && !session.models?.availableModels?.some(m => m.modelId === op.modelId))) throw new Error('Unknown model')
      method = 'session/set_model'
      params = { modelId: op.modelId }
    }
    if (!method && !needsYoloSync) return this.detail(session)
    const priorContext = session.lastContext
    const priorModel = session.configOptions?.find(o => o.category === 'model')?.currentValue ?? session.models?.currentModelId
    session.state = 'starting'
    this.clearIdleTimer(runtime)
    this.changed(session.id)
    let activeMethod = method
    let activeParams = params
    try {
      if (method) {
        let result
        try {
          result = await runtime.connection.request(method, { sessionId: session.remoteId, ...params })
        } catch (error) {
          if (method === 'session/set_mode' && fallbackConfigParams && error instanceof RpcError && error.code === -32602 && this.isCurrent(session, runtime)) {
            method = 'session/set_config_option'
            params = fallbackConfigParams
            activeMethod = method
            activeParams = params
            result = await runtime.connection.request(method, { sessionId: session.remoteId, ...params })
          } else {
            throw error
          }
        }
        if (!this.isCurrent(session, runtime)) throw new Error('Session disconnected during configuration')
        if (method === 'session/set_model') {
          if (result?._meta?.modelState?.availableModels) {
            session.models = {
              ...result._meta.modelState,
              ...(result._meta.modelState.currentModelId ? {} : op.modelId !== undefined ? { currentModelId: op.modelId } : session.models?.currentModelId ? { currentModelId: session.models.currentModelId } : {}),
            }
          } else if (op.modelId !== undefined) {
            session.models = { ...session.models, currentModelId: op.modelId }
          }
        }
        const nextModel = method === 'session/set_model' ? params.modelId : isModelConfigSwitch ? params.value : undefined
        const windowChanged = op.configId === 'context' && parseContextSize(op.value) !== priorContext?.window?.size
        if (session.lastContext === priorContext && (windowChanged || (nextModel !== undefined && nextModel !== priorModel))) {
          delete session.lastContext
        }
        if (isModelConfigSwitch && session.models) {
          session.models = { ...session.models, currentModelId: params.value }
        }
        if (result?.configOptions) {
          session.configOptions = result.configOptions
          await this.noteAdvertised(session.providerId, advertisedModels({ ...result, models: result.models ?? session.models }, session.capabilities, null, runtime.adapter), undefined, {
            modes: advertisedModes({ modes: result.modes ?? session.modes, configOptions: result.configOptions }, adapter, provider),
          })
          if (!this.isCurrent(session, runtime)) throw new Error('Session disconnected during configuration')
        } else if (method === 'session/set_config_option') {
          const option = session.configOptions.find(o => o.id === params.configId)
          if (option) option.currentValue = params.value
        }
        if (method === 'session/set_mode' && session.modes) session.modes.currentModeId = params.modeId
        this.record(session, 'configuration', { method, params, result })
      }
      if (needsYoloSync) {
        const loggedParams = { cwd: session.cwd, _meta: { yoloMode: op.yoloMode } }
        activeMethod = 'session/resume'
        activeParams = loggedParams
        const resumeResult = await runtime.connection.request(
          'session/resume',
          { sessionId: session.remoteId, cwd: session.cwd, mcpServers: runtime.acceptedMcp ?? [], _meta: { yoloMode: op.yoloMode } },
          60_000,
        )
        if (!this.isCurrent(session, runtime)) throw new Error('Session disconnected during configuration')
        runtime.yoloMode = op.yoloMode
        if (resumeResult?.modes) session.modes = resumeResult.modes
        if (resumeResult?.models) session.models = resumeResult.models
        if (Array.isArray(resumeResult?.configOptions) && resumeResult.configOptions.length) {
          session.configOptions = resumeResult.configOptions
        }
        this.record(session, 'configuration', { method: 'session/resume', params: loggedParams, result: resumeResult })
      }
      await this.transition(session, 'idle')
      return this.detail(session)
    } catch (error) {
      if (this.agentRejected(session, runtime, error)) {
        this.record(session, 'configuration-error', { method: activeMethod, params: activeParams, message: error.message, code: error.code })
        try { await this.transition(session, 'idle') } catch (failure) { await this.failed(session, runtime, failure) }
        throw error
      }
      await this.failed(session, runtime, error)
      throw error
    }
  }

  async cancel(session) {
    const runtime = this.runtimes.get(session.id)
    if (!runtime || runtime.canceling) return
    if (session.state === 'starting') return this.disconnect(session)
    if (!runtime.turnId) return
    const turnId = runtime.turnId
    runtime.canceling = true
    this.clearDeferredTimers(runtime.deferredEnd)
    this.expire(session, runtime, 'user-cancel')
    try { await this.transition(session, 'canceling') } catch (error) { await this.disconnect(session, 'cancel-persistence-failed'); throw error }
    if (!this.isCurrent(session, runtime) || !runtime.canceling || runtime.turnId !== turnId) return
    try { runtime.connection.notify('session/cancel', { sessionId: session.remoteId }) } catch (error) { await this.failed(session, runtime, error); throw error }
    const deferred = runtime.deferredEnd
    if (deferred) {
      await deferred.finish({ ...deferred.result, stopReason: 'cancelled' })
      return
    }
    runtime.cancelTimer = setTimeout(() => {
      if (runtime.turnId === turnId && runtime.canceling) void this.disconnect(session, 'cancel-timeout').catch(error => this.log?.(error.message))
    }, 5_000)
  }

  async failed(session, runtime, error) {
    if (runtime.shutdown) return runtime.shutdown
    if (!this.isCurrent(session, runtime)) return
    const deferred = runtime.deferredEnd
    runtime.closing = true
    runtime.closeReason = 'connection-failed'
    this.noteCloseReason(session.id, 'connection-failed')
    this.clearIdleTimer(runtime)
    clearTimeout(runtime.cancelTimer)
    this.clearRetryWatch(runtime)
    this.clearDetachedWakeup(runtime)
    this.expire(session, runtime, 'connection-failed')
    this.clearBackgroundTaskTimers(runtime)
    runtime.openCallMeta = null
    runtime.openBackgroundCalls = null
    runtime.pendingInlineError = null
    const message = formatErrorMessage(error, 'ACP session failed')
    deferred?.abort(error instanceof Error ? error : new Error(message))
    session.lastError = message
    runtime.shutdown = (async () => {
      try {
        await runtime.spawnReady
        try { await runtime.connection?.stop() } catch (failure) { session.lastError += `; cleanup failed: ${formatErrorMessage(failure, 'unknown error')}` }
        await this.transition(session, 'error', { message: session.lastError })
      } finally {
        this.clearStreamNotify(session.id)
        if (this.runtimes.get(session.id) === runtime) this.runtimes.delete(session.id)
        this.store.evictSessionCache?.(session.id)
        this.changed(session.id, undefined, { workbench: true })
      }
    })()
    return runtime.shutdown
  }

  async disconnect(session, reason = 'user-disconnect') {
    const runtime = this.runtimes.get(session.id)
    if (!runtime) return
    if (runtime.shutdown) return runtime.shutdown
    const deferred = runtime.deferredEnd
    runtime.closing = true
    runtime.closeReason = reason
    this.noteCloseReason(session.id, reason)
    this.clearIdleTimer(runtime)
    clearTimeout(runtime.cancelTimer)
    this.clearRetryWatch(runtime)
    this.clearDetachedWakeup(runtime)
    this.expire(session, runtime, reason)
    this.clearBackgroundTaskTimers(runtime)
    runtime.openCallMeta = null
    runtime.openBackgroundCalls = null
    runtime.pendingInlineError = null
    deferred?.abort(new Error(`Session disconnected: ${reason}`))
    runtime.shutdown = (async () => {
      try {
        await runtime.spawnReady
        if (runtime.connection && runtime.turnId && !runtime.connection.closed) runtime.connection.notify('session/cancel', { sessionId: session.remoteId })
        if (runtime.connection && !runtime.connection.closed && session.remoteId) {
          await this.closeRemoteSession(runtime.connection, session.capabilities, session.remoteId)
        }
        await runtime.connection?.stop(reason)
        await this.transition(session, 'disconnected', { reason })
      } catch (error) {
        session.lastError = `Disconnect cleanup failed: ${formatErrorMessage(error, 'unknown error')}`
        await this.transition(session, 'error', { message: session.lastError })
        throw error
      } finally {
        this.clearStreamNotify(session.id)
        if (this.runtimes.get(session.id) === runtime) this.runtimes.delete(session.id)
        this.store.evictSessionCache?.(session.id)
        this.changed(session.id, undefined, { workbench: true })
        if (!this.closed && Date.now() - this.lastChunkPruneAt >= CHUNK_PRUNE_INTERVAL_MS) {
          void this.pruneStorageChunks().catch(error => this.log?.(`ACP storage prune: ${error.message}`))
        }
      }
    })()
    return runtime.shutdown
  }

  async close() {
    this.closed = true
    this.idleLeases.clear()
    clearInterval(this.chunkPruneTimer)
    this.chunkPruneTimer = null
    for (const timer of this.streamNotifyTimers.values()) clearTimeout(timer)
    this.streamNotifyTimers.clear()
    const results = await Promise.allSettled([
      ...[...this.runtimes.keys()].map(id => this.disconnect(this.store.sessions.get(id), 'plugin-unload')),
      ...[...this.probes].map(connection => connection.stop()),
    ])
    await this.store.close()
    await this.dshFsTail.catch(() => {})
    const failures = results.filter(r => r.status === 'rejected').map(r => r.reason)
    if (failures.length) throw new AggregateError(failures, 'Some ACP processes failed to stop')
  }
}
