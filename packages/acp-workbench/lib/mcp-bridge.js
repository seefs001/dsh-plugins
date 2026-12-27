import { randomBytes } from 'node:crypto'
import { RpcError } from './transport.js'
import { HOST_PROMPT } from './prompt-policy.js'

const MCP_TOOL_PREFIX = 'mcp__'
export const MCP_PROXY_SERVER_NAME = 'dsh_mcp'
export const HOST_TOOLS_SERVER_NAME = 'dsh_tools'
export const CODEMODE_SERVER_NAME = 'dsh_codemode'
export const CODEMODE_TOOL_NAME = 'codemode'
const CODEMODE_BRIDGE_KEY = Symbol.for('dsh-plugins.codemode-bridge.v1')
const CODEMODE_SERVER_INSTRUCTIONS = 'DSH MoeJS codemode sandbox (no Node/Web APIs: no require, import, fs, path, os, process, Buffer, fetch, or timers). Call codemode({ code }) to run JavaScript that batches Pi file/shell tools (read, edit, write, grep, find, ls return strings; bash returns { output, exit_code, truncated, full_output_path? }) together with DSH host tools and DSH MCP tools (tools.mcp.<server>.<tool>(args) or tools.mcp__<server>__<tool>(args)) in one turn. Use top-level await api(...) (e.g. api("dsh_tools"), api("<server>"), or api({ query })) (not on tools.*) to inspect compact TypeScript signatures, and store(key, value)/load(key) to reuse small JSON values across calls in this session. Only successful scripts commit writes.'
export const MCP_MODERN_PROTOCOL_VERSION = '2026-07-28'
export const MCP_LEGACY_PROTOCOL_VERSION = '2025-03-26'
export const SUPPORTED_MCP_PROTOCOL_VERSIONS = [
  MCP_MODERN_PROTOCOL_VERSION,
  '2025-11-25',
  '2025-06-18',
  MCP_LEGACY_PROTOCOL_VERSION,
  '2024-11-05',
  '2024-10-07',
]
export const MCP_META_KEYS = {
  protocolVersion: 'io.modelcontextprotocol/protocolVersion',
  clientInfo: 'io.modelcontextprotocol/clientInfo',
  clientCapabilities: 'io.modelcontextprotocol/clientCapabilities',
  serverInfo: 'io.modelcontextprotocol/serverInfo',
  logLevel: 'io.modelcontextprotocol/logLevel',
}

const MCP_DATE_VERSION_RE = /^\d{4}-\d{2}-\d{2}$/u
const SUPPORTED_PROTOCOL_SET = new Set(SUPPORTED_MCP_PROTOCOL_VERSIONS)
const MCP_HEADER_MISMATCH_CODE = -32020
const JSONRPC_INVALID_REQUEST_CODE = -32600
const JSONRPC_METHOD_NOT_FOUND_CODE = -32601
const JSONRPC_INVALID_PARAMS_CODE = -32602
const SERVER_NAME_RE = /^[A-Za-z0-9_-]{1,32}$/u
const ACTIVE_MANAGER_STATES = new Set(['connected', 'connecting', 'reconnecting'])
const BLOCKED_MANAGER_STATES = new Set(['disabled', 'closed', 'failed', 'waiting-credentials', 'waiting-authorization'])
const MAX_SUMMARY_DESC_CHARS = 180
const SHORT_SENTENCE_CHARS = 60
const DEFAULT_LIST_LIMIT = 50
const MAX_LIST_LIMIT = 200
const MAX_DESC_SERVERS = 12
const HOST_VIRTUAL_MCP_SERVERS = new Map([
])
const EXCLUDED_HOST_TOOL_PREFIXES = [
  MCP_TOOL_PREFIX,
  '__pi_internal__',
  'subagent_',
  'terminal_',
  'user_terminal_',
  'timeline_',
  'schedule_',
  'document_',
]
const EXCLUDED_HOST_TOOLS = new Set([
  'read',
  'read_image',
  'write',
  'edit',
  'apply_patch',
  'str_replace_editor',
  'grep',
  'glob',
  'find',
  'ls',
  'bash',
  'pwsh',
  'codemode',
  'tool_search',
  'run_code',
  'list_providers',
  'spawn_agent',
  'read_agent_result',
  'interrupt_agent',
  'subagent',
  'list_subagent_models',
  'send_message',
  'list_agents',
  'wait_agent',
  'ask_user_question',
  'skill',
  'exit_plan_mode',
  'todo_write',
  'workflow',
  'present',
  'job_list',
  'job_output',
  'job_kill',
  'create_goal',
  'get_goal',
  'update_goal',
  'web_fetch',
  'web_search',
  'enter_worktree',
  'exit_worktree',
  'list_mcp_resources',
  'list_mcp_resource_templates',
  'read_mcp_resource',
])

export const RETIRED_DSH_FS_TOOLS = new Set([
  'board_read',
  'board_write',
  'roles',
  'session_groups',
  'model_favorites',
  'cheat_sheet',
  'paseo_hub',
  'paseo_hub_write',
])

const EXTERNAL_SESSION_ONLY_TOOLS = new Set([
  HOST_PROMPT.cuaTool,
  'branch_switcher',
  'session_projects',
  'message_actions',
  'compute_remote',
  'artifact_present',
  'cos_overview',
  'cos_dispatch',
  'cos_steer',
  'cos_worker_inspect',
  'cos_wiki',
  'cos_shift',
  'cos_artifact',
  'cos_desk_send',
])

function isRetiredToolHidden(toolName) {
  if (process.env.DSH_ACP_EXPOSE_RETIRED_TOOLS === '1') return false
  return RETIRED_DSH_FS_TOOLS.has(toolName)
}

function isExternalSessionOnlyTool(definitionOrName) {
  if (typeof definitionOrName === 'string') return EXTERNAL_SESSION_ONLY_TOOLS.has(definitionOrName)
  if (!definitionOrName || typeof definitionOrName !== 'object') return false
  if (definitionOrName.requiresSession === true || definitionOrName.requiresAgent === true) return true
  return typeof definitionOrName.name === 'string' && EXTERNAL_SESSION_ONLY_TOOLS.has(definitionOrName.name)
}

function virtualServerForTool(toolName) {
  if (typeof toolName !== 'string' || !toolName) return null
  if (isRetiredToolHidden(toolName)) return null
  for (const [virtualServer, toolSet] of HOST_VIRTUAL_MCP_SERVERS) {
    if (toolSet.has(toolName)) return virtualServer
  }
  if (EXCLUDED_HOST_TOOLS.has(toolName)) return null
  if (EXCLUDED_HOST_TOOL_PREFIXES.some(prefix => toolName.startsWith(prefix))) return null
  return HOST_TOOLS_SERVER_NAME
}

function isVirtualHostServer(serverName) {
  return serverName === HOST_TOOLS_SERVER_NAME || HOST_VIRTUAL_MCP_SERVERS.has(serverName)
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function getCodemodeBridge() {
  const bridge = globalThis[CODEMODE_BRIDGE_KEY]
  if (!bridge || bridge.version !== 1 || typeof bridge.execute !== 'function' || typeof bridge.describe !== 'function') {
    return null
  }
  return bridge
}

export function hasCodemodeBridge() {
  return getCodemodeBridge() !== null
}

function readHeader(headers, targetName) {
  if (!headers) return undefined
  const lower = targetName.toLowerCase()
  if (typeof headers.get === 'function') {
    const value = headers.get(lower) ?? headers.get(targetName)
    return typeof value === 'string' && value.trim() ? value.trim() : undefined
  }
  if (typeof headers !== 'object') return undefined
  for (const [key, raw] of Object.entries(headers)) {
    if (key.toLowerCase() !== lower) continue
    const value = Array.isArray(raw) ? raw[0] : raw
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return undefined
}

export function isModernMcpProtocolVersion(version) {
  return typeof version === 'string' && MCP_DATE_VERSION_RE.test(version) && version >= MCP_MODERN_PROTOCOL_VERSION
}

export function negotiateMcpProtocolVersion(requestedVersion) {
  if (typeof requestedVersion !== 'string') return MCP_LEGACY_PROTOCOL_VERSION
  const trimmed = requestedVersion.trim()
  if (!trimmed) return MCP_LEGACY_PROTOCOL_VERSION
  if (SUPPORTED_PROTOCOL_SET.has(trimmed)) return trimmed
  if (isModernMcpProtocolVersion(trimmed)) return MCP_MODERN_PROTOCOL_VERSION
  return MCP_LEGACY_PROTOCOL_VERSION
}

export function parseMcpRequestContext(message, headers = {}) {
  const headerVersion = readHeader(headers, 'mcp-protocol-version')
  const headerMethod = readHeader(headers, 'mcp-method')
  const headerName = readHeader(headers, 'mcp-name')
  const sessionId = readHeader(headers, 'mcp-session-id')
  const method = typeof message?.method === 'string' ? message.method : ''
  const params = isPlainObject(message?.params) ? message.params : {}
  const rawMeta = params._meta
  const hasMeta = rawMeta !== undefined
  if (hasMeta && !isPlainObject(rawMeta)) {
    return {
      ok: false,
      status: 400,
      code: JSONRPC_INVALID_PARAMS_CODE,
      message: 'Invalid _meta envelope: expected an object',
    }
  }
  const meta = hasMeta ? rawMeta : undefined
  const hasEnvelopeClaim = Boolean(meta && Object.hasOwn(meta, MCP_META_KEYS.protocolVersion))
  let envelopeVersion
  if (hasEnvelopeClaim) {
    const claimed = meta[MCP_META_KEYS.protocolVersion]
    if (typeof claimed !== 'string' || !claimed.trim()) {
      return {
        ok: false,
        status: 400,
        code: JSONRPC_INVALID_PARAMS_CODE,
        message: `Invalid _meta envelope: ${MCP_META_KEYS.protocolVersion} must be a non-empty string`,
      }
    }
    envelopeVersion = claimed.trim()
    if (Object.hasOwn(meta, MCP_META_KEYS.clientCapabilities) && !isPlainObject(meta[MCP_META_KEYS.clientCapabilities])) {
      return {
        ok: false,
        status: 400,
        code: JSONRPC_INVALID_PARAMS_CODE,
        message: `Invalid _meta envelope: ${MCP_META_KEYS.clientCapabilities} must be an object`,
      }
    }
    if (Object.hasOwn(meta, MCP_META_KEYS.clientInfo) && !isPlainObject(meta[MCP_META_KEYS.clientInfo])) {
      return {
        ok: false,
        status: 400,
        code: JSONRPC_INVALID_PARAMS_CODE,
        message: `Invalid _meta envelope: ${MCP_META_KEYS.clientInfo} must be an object`,
      }
    }
  }

  if (headerMethod && method && headerMethod !== method) {
    return {
      ok: false,
      status: 400,
      code: MCP_HEADER_MISMATCH_CODE,
      message: `Mcp-Method header "${headerMethod}" does not match JSON-RPC method "${method}"`,
    }
  }

  if (headerVersion && envelopeVersion && headerVersion !== envelopeVersion) {
    return {
      ok: false,
      status: 400,
      code: MCP_HEADER_MISMATCH_CODE,
      message: `MCP-Protocol-Version header "${headerVersion}" does not match _meta protocolVersion "${envelopeVersion}"`,
    }
  }

  const initVersion = method === 'initialize' && typeof params.protocolVersion === 'string' && params.protocolVersion.trim()
    ? params.protocolVersion.trim()
    : undefined
  const protocolVersion = envelopeVersion ?? headerVersion ?? initVersion

  return {
    ok: true,
    method,
    protocolVersion,
    headerVersion,
    headerMethod,
    headerName,
    sessionId,
    envelopeVersion,
    hasEnvelopeClaim,
    clientInfo: meta && isPlainObject(meta[MCP_META_KEYS.clientInfo]) ? meta[MCP_META_KEYS.clientInfo] : undefined,
    clientCapabilities: meta && isPlainObject(meta[MCP_META_KEYS.clientCapabilities]) ? meta[MCP_META_KEYS.clientCapabilities] : undefined,
    logLevel: meta && typeof meta[MCP_META_KEYS.logLevel] === 'string' ? meta[MCP_META_KEYS.logLevel] : undefined,
    progressToken: meta?.progressToken,
    meta,
  }
}

function attachServerInfoMeta(result, protocolVersion, serverInfo) {
  if (!isModernMcpProtocolVersion(protocolVersion) || !isPlainObject(serverInfo) || !isPlainObject(result)) {
    return result
  }
  const existingMeta = isPlainObject(result._meta) ? result._meta : {}
  if (Object.hasOwn(existingMeta, MCP_META_KEYS.serverInfo)) return result
  return {
    ...result,
    _meta: {
      ...existingMeta,
      [MCP_META_KEYS.serverInfo]: serverInfo,
    },
  }
}

export function buildMcpInitializeResult(params, serverInfo, { capabilities = { tools: {} }, instructions } = {}) {
  const requested = typeof params?.protocolVersion === 'string'
    ? params.protocolVersion
    : typeof params?._meta?.[MCP_META_KEYS.protocolVersion] === 'string'
      ? params._meta[MCP_META_KEYS.protocolVersion]
      : undefined
  const protocolVersion = negotiateMcpProtocolVersion(requested)
  const result = {
    protocolVersion,
    capabilities,
    serverInfo,
    ...(typeof instructions === 'string' && instructions ? { instructions } : {}),
  }
  return attachServerInfoMeta(result, protocolVersion, serverInfo)
}

export function buildMcpDiscoverResult(serverInfo, { capabilities = { tools: {} }, instructions } = {}) {
  const result = {
    supportedVersions: [MCP_MODERN_PROTOCOL_VERSION],
    capabilities,
    ...(typeof instructions === 'string' && instructions ? { instructions } : {}),
  }
  return attachServerInfoMeta(result, MCP_MODERN_PROTOCOL_VERSION, serverInfo)
}

function managerServerStates(ctx) {
  const states = new Map()
  const manager = ctx?.get?.('mcpManager')
  if (typeof manager?.list !== 'function') return states
  let views
  try {
    views = manager.list()
  } catch {
    return states
  }
  if (!Array.isArray(views)) return states
  for (const view of views) {
    if (!view || typeof view.name !== 'string' || !view.name) continue
    states.set(view.name, {
      configured: view.configured !== false,
      state: typeof view.status?.state === 'string' ? view.status.state : 'unknown',
    })
  }
  return states
}

function sortedNames(names) {
  return [...names].toSorted((a, b) => b.length - a.length)
}

export function parseMcpToolName(publicName, knownServers = []) {
  if (typeof publicName !== 'string' || !publicName.startsWith(MCP_TOOL_PREFIX)) return null
  if (knownServers.length > 0) {
    for (let i = 0; i < knownServers.length; i++) {
      const server = knownServers[i]
      const prefix = `${MCP_TOOL_PREFIX}${server}__`
      if (publicName.startsWith(prefix)) {
        const toolName = publicName.slice(prefix.length)
        if (toolName) return { server, toolName }
      }
    }
  }
  const sep = publicName.indexOf('__', MCP_TOOL_PREFIX.length)
  if (sep <= MCP_TOOL_PREFIX.length) return null
  const server = publicName.slice(MCP_TOOL_PREFIX.length, sep)
  const toolName = publicName.slice(sep + 2)
  if (!SERVER_NAME_RE.test(server) || !toolName) return null
  return { server, toolName }
}

function visibleDefinitions(ctx, scope) {
  const tools = ctx?.get?.('tools')
  if (typeof tools?.getAll !== 'function') return []
  let list = []
  try {
    const scoped = tools.getAll(scope)
    list = Array.isArray(scoped) ? scoped : []
  } catch {
    if (scope === undefined) return []
    try {
      const unscoped = tools.getAll()
      return Array.isArray(unscoped) ? unscoped.filter(def => def?.name !== HOST_PROMPT.cuaTool) : []
    } catch {
      return []
    }
  }
  if (scope === undefined || list.some(def => typeof def?.name === 'string' && def.name.startsWith(MCP_TOOL_PREFIX))) {
    return list
  }
  try {
    const unscoped = tools.getAll()
    if (!Array.isArray(unscoped) || unscoped.length === 0) return list
    const merged = new Map(list.map(def => [def?.name, def]))
    for (const def of unscoped) {
      if (def?.name === HOST_PROMPT.cuaTool) continue
      if (typeof def?.name === 'string' && !merged.has(def.name)) merged.set(def.name, def)
    }
    return [...merged.values()]
  } catch {
    return list
  }
}

export function discoverDshMcpServers(ctx, scope, excludedNames = new Set(), { external = false } = {}) {
  const states = managerServerStates(ctx)
  const knownServers = sortedNames(states.keys())
  const servers = new Set()

  for (const [name, info] of states) {
    if (excludedNames.has(name) || !SERVER_NAME_RE.test(name)) continue
    if (info.configured && ACTIVE_MANAGER_STATES.has(info.state)) servers.add(name)
  }

  for (const definition of visibleDefinitions(ctx, scope)) {
    const defName = definition?.name
    const virtualServer = virtualServerForTool(defName)
    if (virtualServer) {
      if (external && isExternalSessionOnlyTool(definition)) continue
      if (!excludedNames.has(virtualServer)) servers.add(virtualServer)
      continue
    }
    const parsed = parseMcpToolName(defName, knownServers)
    if (!parsed || excludedNames.has(parsed.server)) continue
    const info = states.get(parsed.server)
    if (info && (!info.configured || BLOCKED_MANAGER_STATES.has(info.state))) continue
    servers.add(parsed.server)
  }

  return [...servers].toSorted()
}

function normalizeInputSchema(parameters) {
  if (!isPlainObject(parameters)) return { type: 'object', properties: {} }
  if (typeof parameters.type === 'string') return parameters
  return { type: 'object', ...parameters }
}

export function listForwardedMcpTools(ctx, serverName, scope, { external = false } = {}) {
  if (!SERVER_NAME_RE.test(serverName)) return []
  const states = managerServerStates(ctx)
  const info = states.get(serverName)
  if (info && (!info.configured || BLOCKED_MANAGER_STATES.has(info.state))) return []

  if (isVirtualHostServer(serverName)) {
    const listed = []
    for (const definition of visibleDefinitions(ctx, scope)) {
      if (virtualServerForTool(definition?.name) !== serverName) continue
      if (external && isExternalSessionOnlyTool(definition)) continue
      listed.push({
        name: definition.name,
        description: typeof definition.description === 'string' ? definition.description : '',
        inputSchema: normalizeInputSchema(definition.parameters),
      })
    }
    return listed.toSorted((a, b) => a.name.localeCompare(b.name))
  }

  const knownServers = sortedNames(new Set([...states.keys(), serverName]))
  const listed = []
  for (const definition of visibleDefinitions(ctx, scope)) {
    const parsed = parseMcpToolName(definition?.name, knownServers)
    if (!parsed || parsed.server !== serverName) continue
    listed.push({
      name: parsed.toolName,
      description: typeof definition.description === 'string' ? definition.description : '',
      inputSchema: normalizeInputSchema(definition.parameters),
    })
  }
  return listed.toSorted((a, b) => a.name.localeCompare(b.name))
}

function findForwardedDefinition(ctx, serverName, toolName, scope) {
  const tools = ctx?.get?.('tools')
  if (isVirtualHostServer(serverName)) {
    if (virtualServerForTool(toolName) !== serverName) return null
    if (typeof tools?.get === 'function') {
      try {
        const direct = tools.get(toolName, scope)
        if (direct) return direct
      } catch {}
      if (scope !== undefined) {
        try {
          const unscoped = tools.get(toolName)
          if (unscoped) return unscoped
        } catch {}
      }
    }
    for (const definition of visibleDefinitions(ctx, scope)) {
      if (definition?.name === toolName) return definition
    }
    return null
  }
  const directName = `${MCP_TOOL_PREFIX}${serverName}__${toolName}`
  if (typeof tools?.get === 'function') {
    try {
      const direct = tools.get(directName, scope)
      if (direct) return direct
    } catch {}
    if (scope !== undefined) {
      try {
        const unscoped = tools.get(directName)
        if (unscoped) return unscoped
      } catch {}
    }
  }
  const states = managerServerStates(ctx)
  const knownServers = sortedNames(new Set([...states.keys(), serverName]))
  for (const definition of visibleDefinitions(ctx, scope)) {
    const parsed = parseMcpToolName(definition?.name, knownServers)
    if (parsed && parsed.server === serverName && parsed.toolName === toolName) return definition
  }
  return null
}

export function cuaBridgeInstruction(ctx, agent, mcp) {
  if (!mcp.forwardedServers.includes(HOST_TOOLS_SERVER_NAME)) return
  const direct = mcp.servers.includes(HOST_TOOLS_SERVER_NAME)
  if (!direct && !mcp.servers.includes(MCP_PROXY_SERVER_NAME)) return
  if (!ctx.get('tools')?.get(HOST_PROMPT.cuaTool, agent)) return
  return direct
    ? 'Call cua_run_code directly on the dsh_tools MCP server, not through codemode.'
    : 'Use dsh_mcp.call_tool({server: "dsh_tools", tool: "cua_run_code", arguments: {code, description}}), not codemode.'
}

async function callCuaProgram(ctx, agent, id, args, signal) {
  if (!agent) return errorToolResult('Computer Use needs an active DSH session.')
  const batch = await ctx.agents.withInitiator(agent, () => ctx.get('tools').execute({
    calls: [{ type: 'tool-call', id, name: HOST_PROMPT.cuaTool, arguments: JSON.stringify(args) }],
    agent,
    signal,
  }))
  const { result } = batch.results[0]
  const content = []
  for (const block of [...result.content, ...batch.additionalContexts.flatMap(message => message.content)]) {
    if (block.type !== 'image') {
      content.push(block.type === 'text' ? block : { type: 'text', text: `[${block.type} content omitted]` })
      continue
    }
    const target = ctx.get('cuaPrograms')?.screenshotRequestTarget(block.attachment)
    const image = target
      ? await ctx.attachments.readImageRequest(block.attachment, target, signal)
      : await ctx.attachments.readImage(block.attachment, signal)
    content.push({ type: 'image', data: Buffer.from(image.data).toString('base64'), mimeType: image.mediaType ?? image.ref.mediaType })
  }
  return result.isError ? { isError: true, content } : { content }
}

function sanitizeMcpContentBlock(block) {
  if (!isPlainObject(block)) {
    return { type: 'text', text: typeof block === 'string' ? block : JSON.stringify(block) }
  }
  if (block.type === 'image' && Object.hasOwn(block, 'attachment')) {
    const { attachment: _attachment, ...rest } = block
    return rest
  }
  return block
}

function formatForwardedToolResult(definition, argsObj, value) {
  if (isPlainObject(value) && Array.isArray(value.content)) {
    const content = value.content.map(sanitizeMcpContentBlock)
    return {
      content,
      ...(value.structuredContent !== undefined ? { structuredContent: value.structuredContent } : {}),
      ...(value.isError === true ? { isError: true } : {}),
    }
  }
  let content = null
  if (typeof definition.output?.render === 'function') {
    try {
      const rendered = definition.output.render(argsObj, value)
      if (Array.isArray(rendered) && rendered.length > 0) {
        content = rendered.map(sanitizeMcpContentBlock)
      }
    } catch {}
  }
  if (!content) {
    const text = typeof value === 'string' ? value : JSON.stringify(value ?? null, null, 2)
    content = [{ type: 'text', text }]
  }
  return {
    content,
    ...(isPlainObject(value) ? { structuredContent: value } : {}),
  }
}

async function resolvePreExecuteDecision(ctx, exec, gate) {
  if (!gate || gate.kind === 'allow') return { kind: 'allow' }
  if (gate.kind === 'deny' || gate.kind === 'cancel') return gate
  if (gate.kind !== 'ask') return { kind: 'allow' }
  const approval = ctx?.get?.('approval')
  if (typeof approval?.request !== 'function') {
    return { kind: 'deny', reason: gate.reason ?? `Tool "${exec.name}" requires approval (no approval channel available).` }
  }
  if (!exec.agent) {
    return { kind: 'deny', reason: `Tool "${exec.name}" requires approval, but the call has no agent to route it through.` }
  }
  const outcome = await approval.request({
    agent: exec.agent,
    toolName: exec.name,
    callId: exec.callId,
    ...(gate.reason !== undefined ? { reason: gate.reason } : {}),
    ...(gate.displayReason !== undefined ? { displayReason: gate.displayReason } : {}),
    signal: exec.signal,
  })
  if (outcome === 'allowed-once') return { kind: 'allow' }
  if (outcome === 'rejected') return { kind: 'deny', reason: `The user rejected tool "${exec.name}".` }
  if (outcome === 'cancelled') return { kind: 'cancel', reason: `Approval for tool "${exec.name}" was cancelled.` }
  return { kind: 'deny', reason: `Tool "${exec.name}" requires approval, but no approval channel is available.` }
}

function matchesSchemaType(value, expected) {
  if (Array.isArray(expected)) return expected.some(entry => matchesSchemaType(value, entry))
  switch (expected) {
    case 'null': return value === null
    case 'boolean': return typeof value === 'boolean'
    case 'string': return typeof value === 'string'
    case 'number': return typeof value === 'number' && Number.isFinite(value)
    case 'integer': return typeof value === 'number' && Number.isInteger(value)
    case 'array': return Array.isArray(value)
    case 'object': return isPlainObject(value)
    default: return true
  }
}

function describeActualType(value) {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

function validateForwardedSchemaValue(schema, value, path, violations) {
  if (!isPlainObject(schema) || violations.length >= 12) return
  const label = path || 'arguments'
  if (schema.type !== undefined && !matchesSchemaType(value, schema.type)) {
    const expected = Array.isArray(schema.type) ? schema.type.join(' | ') : schema.type
    violations.push(`${label}: expected ${expected}, got ${describeActualType(value)}`)
    return
  }
  if (Object.hasOwn(schema, 'const') && value !== schema.const) {
    violations.push(`${label}: must equal ${JSON.stringify(schema.const)}`)
    return
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    violations.push(`${label}: must be one of ${JSON.stringify(schema.enum)}`)
    return
  }
  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) {
      violations.push(`${label}: must be >= ${schema.minimum}`)
    }
    if (typeof schema.maximum === 'number' && value > schema.maximum) {
      violations.push(`${label}: must be <= ${schema.maximum}`)
    }
    return
  }
  if (Array.isArray(value) && isPlainObject(schema.items)) {
    for (let i = 0; i < value.length && violations.length < 12; i++) {
      validateForwardedSchemaValue(schema.items, value[i], `${label}[${i}]`, violations)
    }
    return
  }
  if (!isPlainObject(value)) return
  const props = isPlainObject(schema.properties) ? schema.properties : null
  if (Array.isArray(schema.required)) {
    for (const key of schema.required) {
      if (!Object.hasOwn(value, key) || value[key] === undefined) {
        violations.push(`${path ? `${path}.${key}` : key}: missing required field`)
      }
    }
  }
  if (props && schema.additionalProperties === false) {
    const allowed = Object.keys(props)
    for (const key of Object.keys(value)) {
      if (Object.hasOwn(props, key)) continue
      const fieldPath = path ? `${path}.${key}` : key
      if (key === 'sessionId' && Object.hasOwn(props, 'session_id')) {
        violations.push(`${fieldPath}: unknown field (use "session_id")`)
      } else {
        violations.push(`${fieldPath}: unknown field (allowed: ${allowed.join(', ')})`)
      }
    }
  }
  if (props) {
    for (const [key, propSchema] of Object.entries(props)) {
      if (!Object.hasOwn(value, key) || value[key] === undefined) continue
      validateForwardedSchemaValue(propSchema, value[key], path ? `${path}.${key}` : key, violations)
    }
  }
}

function validateForwardedArgs(definition, argsObj) {
  const schema = normalizeInputSchema(definition?.parameters)
  const violations = []
  validateForwardedSchemaValue(schema, argsObj, '', violations)
  if (!violations.length) return null
  return `Validation failed for tool "${definition.name}":\n${violations.map(item => `  - ${item}`).join('\n')}`
}

function emitForwardedToolResult(ctx, exec, result) {
  if (typeof ctx?.emit !== 'function') return
  try {
    Object.freeze(exec)
    ctx.emit('tools/result', exec, result)
  } catch {}
}

async function executeForwardedDefinition(definition, args, exec) {
  exec.signal.throwIfAborted()
  const value = await definition.execute(args, exec)
  exec.signal.throwIfAborted()
  return value
}

function forwardedFailure(error, { toolName, caller, external = false } = {}) {
  const raw = error?.message ?? String(error)
  const message = external && !caller && error instanceof TypeError && /\b(?:agent|session|id|ctx|model)\b/u.test(raw)
    ? `Tool "${toolName}" requires an active DSH session (${raw}).`
    : raw
  return { ...errorToolResult(message), error: { message } }
}

export async function callForwardedMcpTool(ctx, serverName, toolName, toolArgs, caller, signal, { includeMeta = false, scope = caller, external = false } = {}) {
  if (!SERVER_NAME_RE.test(serverName) || typeof toolName !== 'string' || !toolName) {
    throw new RpcError(`Invalid MCP tool target "${serverName}/${String(toolName)}".`, JSONRPC_INVALID_PARAMS_CODE)
  }
  const states = managerServerStates(ctx)
  const info = states.get(serverName)
  if (info && (!info.configured || BLOCKED_MANAGER_STATES.has(info.state))) {
    return {
      isError: true,
      content: [{ type: 'text', text: `MCP server "${serverName}" is not active.` }],
    }
  }
  const definition = findForwardedDefinition(ctx, serverName, toolName, scope)
  if (!definition || typeof definition.execute !== 'function') {
    throw new RpcError(`Unknown tool "${toolName}" on MCP server "${serverName}".`, JSONRPC_INVALID_PARAMS_CODE)
  }
  if (external && !caller && isVirtualHostServer(serverName) && isExternalSessionOnlyTool(definition)) {
    return errorToolResult(`Tool "${toolName}" requires an active DSH session and cannot be called from an external client.`)
  }
  const argsObj = isPlainObject(toolArgs) ? toolArgs : {}
  const callId = `acp_mcp_${randomBytes(8).toString('hex')}`
  const execSignal = signal ?? new AbortController().signal
  if (serverName === HOST_TOOLS_SERVER_NAME && toolName === HOST_PROMPT.cuaTool) {
    return callCuaProgram(ctx, caller, callId, argsObj, execSignal)
  }
  const exec = {
    callId,
    rootCallId: callId,
    definition,
    name: definition.name,
    arguments: argsObj,
    ...(caller ? { agent: caller } : {}),
    signal: execSignal,
    token: Symbol('acp-mcp-bridge'),
    deferContext() {},
  }
  if (typeof ctx?.waterfall === 'function') {
    try {
      const gate = await ctx.waterfall('tools/pre-execute', exec, () => Promise.resolve({ kind: 'allow' }))
      const decision = await resolvePreExecuteDecision(ctx, exec, gate)
      if (decision.kind === 'cancel' || decision.kind === 'deny') {
        const reason = decision.reason ?? (decision.kind === 'cancel' ? 'Tool call cancelled.' : 'Tool call denied by DSH policy.')
        const content = [{ type: 'text', text: reason }]
        emitForwardedToolResult(ctx, exec, { content, isError: true, error: { message: reason } })
        return { isError: true, content }
      }
    } catch (error) {
      const reason = error?.message ?? String(error)
      const content = [{ type: 'text', text: reason }]
      emitForwardedToolResult(ctx, exec, { content, isError: true, error: { message: reason } })
      return { isError: true, content }
    }
  }
  const tools = ctx?.get?.('tools')
  if (typeof tools?.checkGuards === 'function') {
    const denial = tools.checkGuards(exec)
    if (denial !== undefined) {
      const reason = typeof denial === 'string' ? denial : (denial?.reason ?? 'Tool call denied by DSH policy')
      const content = [{ type: 'text', text: reason }]
      emitForwardedToolResult(ctx, exec, { content, isError: true, error: { message: reason } })
      return { isError: true, content }
    }
  }
  const validationError = validateForwardedArgs(definition, argsObj)
  if (validationError) {
    const content = [{ type: 'text', text: validationError }]
    emitForwardedToolResult(ctx, exec, { content, isError: true, error: { message: validationError } })
    return { isError: true, content }
  }
  const dispatch = async () => {
    const wrapperSignal = exec.signal
    if (wrapperSignal !== execSignal) exec.signal = AbortSignal.any([execSignal, wrapperSignal])
    try {
      const value = await executeForwardedDefinition(definition, argsObj, exec)
      const formatted = formatForwardedToolResult(definition, argsObj, value)
      if (includeMeta && typeof definition.output?.presentationMeta === 'function') {
        try {
          const meta = definition.output.presentationMeta(argsObj, value)
          if (isPlainObject(meta)) formatted.meta = meta
        } catch {}
      }
      if (formatted.isError) {
        const message = formatted.content.find(block => block?.type === 'text')?.text ?? 'MCP tool failed.'
        return { ...formatted, error: { message } }
      }
      return { ...formatted, isError: false, value }
    } catch (error) {
      return forwardedFailure(error, { toolName: definition.name, caller, external })
    } finally {
      exec.signal = wrapperSignal
    }
  }
  let result
  try {
    result = definition.timeoutMs !== undefined && typeof ctx?.waterfall === 'function'
      ? await ctx.waterfall('tools/execute', exec, dispatch)
      : await dispatch()
    if (!result.isError) execSignal.throwIfAborted()
  } catch (error) {
    result = forwardedFailure(error, { toolName: definition.name, caller, external })
  }
  const { content, isError, structuredContent, meta, error } = result
  emitForwardedToolResult(ctx, exec, {
    content,
    isError,
    ...(structuredContent !== undefined ? { value: structuredContent } : {}),
    ...(error !== undefined ? { error } : {}),
  })
  return {
    content,
    ...(isError ? { isError: true } : {}),
    ...(structuredContent !== undefined ? { structuredContent } : {}),
    ...(includeMeta && meta !== undefined ? { meta } : {}),
  }
}

export function summarizeToolDescription(raw, max = MAX_SUMMARY_DESC_CHARS) {
  if (typeof raw !== 'string') return ''
  const withoutCodemode = raw.replace(/\n\s*Codemode:[\s\S]*$/u, '').trim()
  const firstParagraph = withoutCodemode
    .split(/\r?\n\s*\r?\n/u)
    .map(part => part.replace(/^#+\s+/u, '').replace(/\s+/gu, ' ').trim())
    .find(Boolean) ?? ''
  if (!firstParagraph) return ''
  const sentences = firstParagraph.split(/(?<=[.!?。！？])\s+/u).filter(Boolean)
  let summary = sentences[0] ?? firstParagraph
  if (summary.length < SHORT_SENTENCE_CHARS && sentences.length > 1) {
    for (let i = 1; i < sentences.length; i++) {
      const next = `${summary} ${sentences[i]}`
      if (next.length > max) break
      summary = next
    }
  }
  if (summary.length <= max) return summary
  const cut = summary.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  const trimmed = (space >= max * 0.6 ? cut.slice(0, space) : cut).trimEnd().replace(/[,;:：(（-]+$/u, '')
  return `${trimmed}…`
}

function jsonToolResult(value) {
  return {
    content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    structuredContent: value,
  }
}

function errorToolResult(text) {
  return {
    isError: true,
    content: [{ type: 'text', text }],
  }
}

function parseProxyArguments(raw) {
  if (raw === undefined || raw === null) return { ok: true, value: {} }
  if (isPlainObject(raw)) return { ok: true, value: raw }
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return { ok: true, value: {} }
    try {
      const parsed = JSON.parse(trimmed)
      if (isPlainObject(parsed)) return { ok: true, value: parsed }
    } catch {}
  }
  return { ok: false, error: 'arguments must be a JSON object.' }
}

function collectMcpCatalog(ctx, scope, excludedNames = new Set(), { external = false } = {}) {
  const states = managerServerStates(ctx)
  const multiSepServers = []
  const servers = new Set()
  const buckets = new Map()

  for (const [name, info] of states) {
    if (name.includes('__')) multiSepServers.push(name)
    if (excludedNames.has(name) || !SERVER_NAME_RE.test(name)) continue
    if (info.configured && ACTIVE_MANAGER_STATES.has(info.state)) servers.add(name)
  }
  if (multiSepServers.length > 1) multiSepServers.sort((a, b) => b.length - a.length)

  for (const definition of visibleDefinitions(ctx, scope)) {
    const defName = definition?.name
    if (typeof defName !== 'string' || !defName) continue
    if (defName.startsWith(MCP_TOOL_PREFIX)) {
      const parsed = parseMcpToolName(defName, multiSepServers)
      if (!parsed || excludedNames.has(parsed.server)) continue
      const info = states.get(parsed.server)
      if (info && (!info.configured || BLOCKED_MANAGER_STATES.has(info.state))) continue
      servers.add(parsed.server)
      let bucket = buckets.get(parsed.server)
      if (!bucket) {
        bucket = []
        buckets.set(parsed.server, bucket)
      }
      bucket.push({
        name: parsed.toolName,
        description: typeof definition.description === 'string' ? definition.description : '',
        inputSchema: normalizeInputSchema(definition.parameters),
        definition,
      })
      continue
    }
    const virtualServer = virtualServerForTool(defName)
    if (!virtualServer) continue
    if (external && isExternalSessionOnlyTool(definition)) continue
    if (excludedNames.has(virtualServer)) continue
    servers.add(virtualServer)
    let bucket = buckets.get(virtualServer)
    if (!bucket) {
      bucket = []
      buckets.set(virtualServer, bucket)
    }
    bucket.push({
      name: defName,
      description: typeof definition.description === 'string' ? definition.description : '',
      inputSchema: normalizeInputSchema(definition.parameters),
      definition,
    })
  }

  const sortedServers = [...servers].toSorted()
  for (const bucket of buckets.values()) {
    bucket.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  }
  return { servers: sortedServers, buckets }
}

function buildCodemodeExternalTools(catalog) {
  const collected = []
  for (const server of catalog.servers) {
    const bucket = catalog.buckets.get(server)
    if (!bucket || bucket.length === 0) continue
    const isHostServer = server === HOST_TOOLS_SERVER_NAME
    for (const item of bucket) {
      if (isHostServer && item.name === HOST_PROMPT.cuaTool) continue
      const name = isHostServer
        ? item.name
        : `${MCP_TOOL_PREFIX}${server}__${item.name}`
      const outputSchema = isPlainObject(item.definition?.output?.schema)
        ? item.definition.output.schema
        : undefined
      collected.push({
        name,
        server,
        toolName: item.name,
        description: item.description,
        parameters: item.inputSchema,
        ...(outputSchema ? { outputSchema } : {}),
        ...(isHostServer ? { serverDescription: 'DSH host plugin tools' } : {}),
      })
    }
  }
  return collected
}

function collectCodemodeExternalTools(ctx, scope, excludedNames = new Set(), { external = false } = {}) {
  return buildCodemodeExternalTools(collectMcpCatalog(ctx, scope, excludedNames, { external }))
}

export function describeCodemodeMcpTool(ctx, scope, excludedNames = new Set(), { external = false, catalog } = {}) {
  const bridge = getCodemodeBridge()
  if (!bridge) return null
  const externalTools = catalog
    ? buildCodemodeExternalTools(catalog)
    : collectCodemodeExternalTools(ctx, scope, excludedNames, { external })
  const described = bridge.describe({ externalTools })
  if (!described || typeof described !== 'object') return null
  const baseDescription = typeof described.description === 'string'
    ? described.description
    : 'Run JavaScript in a MoeJS sandbox to batch tool calls.'
  const usageRule = 'Prefer built-in tools for small single-file edits and reads. Use codemode for 3+ files or to combine file/shell and MCP calls. For large replacements, derive oldText from tools.read in the same script, verify unique matches, then call tools.edit once per file.'
  return {
    name: CODEMODE_TOOL_NAME,
    description: `${usageRule}\n\n${baseDescription}`,
    inputSchema: normalizeInputSchema(described.inputSchema ?? described.parameters),
  }
}

export async function callCodemodeMcpTool(ctx, toolArgs, caller, signal, excludedNames = new Set(), { attachCodemodeTrace, scope = caller, external = false, cwd } = {}) {
  const bridge = getCodemodeBridge()
  if (!bridge) return errorToolResult('DSH codemode is unavailable (enable dsh-pi-tools).')
  const args = isPlainObject(toolArgs) ? toolArgs : {}
  const code = typeof args.code === 'string' ? args.code : ''
  if (!code.trim()) return errorToolResult('Parameter "code" is required and must be a non-empty JavaScript string.')
  const externalTools = collectCodemodeExternalTools(ctx, scope, excludedNames, { external })
  const trace = typeof attachCodemodeTrace === 'function' ? attachCodemodeTrace(code) : undefined
  return bridge.execute({
    code,
    caller,
    externalTools,
    signal,
    ...(cwd ? { cwd } : {}),
    ...(trace ? { trace } : {}),
    executeExternalTool: (externalTool, extArgs, extSignal) =>
      callForwardedMcpTool(ctx, externalTool.server, externalTool.toolName, extArgs, caller, extSignal, { includeMeta: true, scope, external }),
  })
}

function buildProxyMcpInstructions(servers, hasCodemode = false) {
  const listed = servers.slice(0, MAX_DESC_SERVERS).join(', ')
  const suffix = servers.length > MAX_DESC_SERVERS ? `, +${servers.length - MAX_DESC_SERVERS} more` : ''
  const scope = servers.length ? ` Available servers: ${listed}${suffix}.` : ''
  const codemodeNote = hasCodemode
    ? ' Call codemode({ code }) to run JavaScript in a MoeJS sandbox that batches Pi file/shell tools (read, edit, write, grep, find, ls, bash) with DSH tools and MCP tools in one turn.'
    : ''
  return `DSH MCP proxy exposing external MCP servers configured in DeepSeek Harness.${scope} Call list_tools to discover tools, get_tool_schema to inspect parameters, then call_tool to execute.${codemodeNote} If your CLI already mounts a server natively, prefer the native tool instead of this proxy.`
}

export function proxyMcpToolList(ctx, scope, excludedNames = new Set(), { allowCodemode = true, external = false } = {}) {
  const catalog = collectMcpCatalog(ctx, scope, excludedNames, { external })
  const servers = catalog.servers
  const listed = servers.slice(0, MAX_DESC_SERVERS).join(', ')
  const suffix = servers.length > MAX_DESC_SERVERS ? `, +${servers.length - MAX_DESC_SERVERS} more` : ''
  const listDescription = servers.length
    ? `List or search DSH MCP tools (servers: ${listed}${suffix}).`
    : 'List or search DSH MCP tools.'
  const tools = [
    {
      name: 'list_tools',
      description: listDescription,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          server: { type: 'string', description: 'MCP server name.' },
          query: { type: 'string', description: 'Filter keywords.' },
          limit: { type: 'integer', description: 'Max items (default 50).' },
        },
      },
    },
    {
      name: 'get_tool_schema',
      description: 'Get input schema for a DSH MCP tool.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          server: { type: 'string' },
          tool: { type: 'string' },
        },
        required: ['server', 'tool'],
      },
    },
    {
      name: 'call_tool',
      description: 'Call a DSH MCP tool by server and name.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          server: { type: 'string' },
          tool: { type: 'string' },
          arguments: { type: 'object' },
        },
        required: ['server', 'tool'],
      },
    },
  ]
  const codemodeTool = allowCodemode ? describeCodemodeMcpTool(ctx, scope, excludedNames, { external, catalog }) : null
  if (codemodeTool) tools.push(codemodeTool)
  return tools
}

export async function callProxyMcpTool(ctx, toolName, toolArgs, caller, signal, excludedNames = new Set(), { allowCodemode = true, attachCodemodeTrace, scope = caller, external = false, cwd } = {}) {
  const args = isPlainObject(toolArgs) ? toolArgs : {}
  const availableServers = discoverDshMcpServers(ctx, scope, excludedNames, { external })
  const availableSet = new Set(availableServers)

  if (toolName === 'list_tools') {
    const server = typeof args.server === 'string' ? args.server.trim() : ''
    const query = typeof args.query === 'string' ? args.query.trim() : ''
    const rawLimit = Number(args.limit)
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, MAX_LIST_LIMIT) : DEFAULT_LIST_LIMIT

    const states = managerServerStates(ctx)
    const knownServers = sortedNames(new Set([...states.keys(), ...availableServers]))
    const toolsByServer = new Map(availableServers.map(name => [name, []]))
    for (const definition of visibleDefinitions(ctx, scope)) {
      const virtualServer = virtualServerForTool(definition?.name)
      if (virtualServer) {
        if (external && isExternalSessionOnlyTool(definition)) continue
        if (toolsByServer.has(virtualServer)) {
          toolsByServer.get(virtualServer).push({
            name: definition.name,
            description: typeof definition.description === 'string' ? definition.description : '',
          })
        }
        continue
      }
      const parsed = parseMcpToolName(definition?.name, knownServers)
      if (!parsed || !toolsByServer.has(parsed.server)) continue
      toolsByServer.get(parsed.server).push({
        name: parsed.toolName,
        description: typeof definition.description === 'string' ? definition.description : '',
      })
    }
    for (const items of toolsByServer.values()) {
      items.sort((a, b) => a.name.localeCompare(b.name))
    }

    if (!server && !query) {
      let totalTools = 0
      const servers = availableServers.map(name => {
        const count = toolsByServer.get(name)?.length ?? 0
        totalTools += count
        return { name, toolCount: count }
      })
      return jsonToolResult({
        servers,
        totalTools,
        hint: 'Pass server and/or query to list matching tools, then get_tool_schema and call_tool.',
      })
    }

    if (server && !availableSet.has(server)) {
      return errorToolResult(`Unknown or inactive MCP server "${server}". Available servers: ${availableServers.join(', ') || '(none)'}.`)
    }

    const targetServers = server ? [server] : availableServers
    const terms = query ? query.toLowerCase().split(/\s+/u).filter(Boolean) : []
    const matched = []
    for (const srv of targetServers) {
      for (const item of toolsByServer.get(srv) ?? []) {
        if (terms.length) {
          const haystack = `${srv} ${item.name} ${item.description}`.toLowerCase()
          if (!terms.every(term => haystack.includes(term))) continue
        }
        matched.push({
          server: srv,
          name: item.name,
          description: summarizeToolDescription(item.description),
        })
      }
    }
    const items = matched.slice(0, limit)
    return jsonToolResult({
      servers: targetServers,
      total: matched.length,
      returned: items.length,
      truncated: matched.length > items.length,
      tools: items,
    })
  }

  if (toolName === 'get_tool_schema') {
    const server = typeof args.server === 'string' ? args.server.trim() : ''
    const targetTool = typeof args.tool === 'string' ? args.tool.trim() : ''
    if (!server || !targetTool) return errorToolResult('Both "server" and "tool" are required.')
    if (!availableSet.has(server)) {
      return errorToolResult(`Unknown or inactive MCP server "${server}". Available servers: ${availableServers.join(', ') || '(none)'}.`)
    }
    const definition = findForwardedDefinition(ctx, server, targetTool, scope)
    if (!definition || (external && isVirtualHostServer(server) && isExternalSessionOnlyTool(definition))) {
      const candidates = listForwardedMcpTools(ctx, server, scope, { external })
      const lower = targetTool.toLowerCase()
      const suggestions = candidates
        .map(item => item.name)
        .filter(name => name.toLowerCase().includes(lower) || lower.includes(name.toLowerCase()))
        .slice(0, 8)
      const hint = suggestions.length ? ` Similar tools: ${suggestions.join(', ')}.` : ''
      return errorToolResult(`Unknown tool "${targetTool}" on MCP server "${server}".${hint}`)
    }
    return jsonToolResult({
      server,
      tool: targetTool,
      description: typeof definition.description === 'string' ? definition.description : '',
      inputSchema: normalizeInputSchema(definition.parameters),
    })
  }

  if (toolName === 'call_tool') {
    const server = typeof args.server === 'string' ? args.server.trim() : ''
    const targetTool = typeof args.tool === 'string' ? args.tool.trim() : ''
    if (!server || !targetTool) return errorToolResult('Both "server" and "tool" are required.')
    if (server === MCP_PROXY_SERVER_NAME) {
      if (targetTool === CODEMODE_TOOL_NAME && allowCodemode && hasCodemodeBridge()) {
        const parsedArgs = parseProxyArguments(args.arguments)
        if (!parsedArgs.ok) return errorToolResult(parsedArgs.error)
        return callCodemodeMcpTool(ctx, parsedArgs.value, caller, signal, excludedNames, { attachCodemodeTrace, scope, external, cwd })
      }
      return errorToolResult(`Do not pass server "${MCP_PROXY_SERVER_NAME}" to call_tool; call ${MCP_PROXY_SERVER_NAME} tools directly. Available proxied servers: ${availableServers.join(', ') || '(none)'}.`)
    }
    if (!availableSet.has(server)) {
      return errorToolResult(`Unknown or inactive MCP server "${server}". Available servers: ${availableServers.join(', ') || '(none)'}.`)
    }
    const parsedArgs = parseProxyArguments(args.arguments)
    if (!parsedArgs.ok) return errorToolResult(parsedArgs.error)
    try {
      return await callForwardedMcpTool(ctx, server, targetTool, parsedArgs.value, caller, signal, { scope, external })
    } catch (error) {
      if (error instanceof RpcError) return errorToolResult(error.message)
      throw error
    }
  }

  if (toolName === CODEMODE_TOOL_NAME && allowCodemode && hasCodemodeBridge()) {
    return callCodemodeMcpTool(ctx, args, caller, signal, excludedNames, { attachCodemodeTrace, scope, external, cwd })
  }

  const availableTools = allowCodemode && hasCodemodeBridge()
    ? 'list_tools, get_tool_schema, call_tool, codemode'
    : 'list_tools, get_tool_schema, call_tool'
  throw new RpcError(`Unknown dsh_mcp tool "${String(toolName)}". Available: ${availableTools}.`, JSONRPC_INVALID_PARAMS_CODE)
}

export async function handleMcpBridgeRequest(ctx, message, {
  targetServer = MCP_PROXY_SERVER_NAME,
  caller,
  scope = caller,
  external = false,
  cwd,
  signal,
  headers,
  serverInfo,
  excludedNames = new Set(),
  allowCodemode = true,
  attachCodemodeTrace,
} = {}) {
  if (!isPlainObject(message)) {
    return {
      status: 400,
      headers: {},
      body: { jsonrpc: '2.0', id: null, error: { code: JSONRPC_INVALID_REQUEST_CODE, message: 'Invalid JSON-RPC request' } },
    }
  }

  const hasId = Object.hasOwn(message, 'id')
  const id = message.id ?? null
  const context = parseMcpRequestContext(message, headers)
  if (!context.ok) {
    return {
      status: context.status,
      headers: {},
      body: { jsonrpc: '2.0', id, error: { code: context.code, message: context.message } },
    }
  }

  const negotiatedVersion = context.protocolVersion ? negotiateMcpProtocolVersion(context.protocolVersion) : undefined
  const responseHeaders = negotiatedVersion ? { 'mcp-protocol-version': negotiatedVersion } : {}

  if (!hasId) {
    return { status: 202, headers: responseHeaders, body: null }
  }

  const isProxy = targetServer === MCP_PROXY_SERVER_NAME
  const isCodemode = targetServer === CODEMODE_SERVER_NAME
  const resolvedServerInfo = isPlainObject(serverInfo)
    ? serverInfo
    : { name: isProxy ? 'dsh-acp-mcp' : isCodemode ? 'dsh-acp-codemode' : targetServer, version: '0.2.0' }
  const method = context.method

  if (method === 'initialize') {
    const instructions = isProxy
      ? buildProxyMcpInstructions(discoverDshMcpServers(ctx, scope, excludedNames, { external }), allowCodemode && hasCodemodeBridge())
      : isCodemode
        ? CODEMODE_SERVER_INSTRUCTIONS
        : undefined
    const result = buildMcpInitializeResult(message.params, resolvedServerInfo, { instructions })
    return {
      status: 200,
      headers: { ...responseHeaders, 'mcp-protocol-version': result.protocolVersion },
      body: { jsonrpc: '2.0', id, result },
    }
  }

  if (method === 'server/discover') {
    const instructions = isProxy
      ? buildProxyMcpInstructions(discoverDshMcpServers(ctx, scope, excludedNames, { external }), allowCodemode && hasCodemodeBridge())
      : isCodemode
        ? CODEMODE_SERVER_INSTRUCTIONS
        : undefined
    const result = buildMcpDiscoverResult(resolvedServerInfo, { instructions })
    return {
      status: 200,
      headers: { ...responseHeaders, 'mcp-protocol-version': MCP_MODERN_PROTOCOL_VERSION },
      body: { jsonrpc: '2.0', id, result },
    }
  }

  if (method === 'ping') {
    const result = attachServerInfoMeta({}, negotiatedVersion, resolvedServerInfo)
    return {
      status: 200,
      headers: responseHeaders,
      body: { jsonrpc: '2.0', id, result },
    }
  }

  if (method === 'tools/list') {
    const tools = isProxy
      ? proxyMcpToolList(ctx, scope, excludedNames, { allowCodemode, external })
      : isCodemode
        ? (allowCodemode ? [describeCodemodeMcpTool(ctx, scope, excludedNames, { external })].filter(Boolean) : [])
        : listForwardedMcpTools(ctx, targetServer, scope, { external })
    const result = attachServerInfoMeta({ tools }, negotiatedVersion, resolvedServerInfo)
    return {
      status: 200,
      headers: responseHeaders,
      body: { jsonrpc: '2.0', id, result },
    }
  }

  if (method === 'tools/call') {
    const toolName = message.params?.name
    if (typeof toolName !== 'string' || !toolName.trim()) {
      return {
        status: 200,
        headers: responseHeaders,
        body: { jsonrpc: '2.0', id, error: { code: JSONRPC_INVALID_PARAMS_CODE, message: 'Invalid params: tool "name" is required.' } },
      }
    }
    const toolArgs = message.params?.arguments ?? {}
    try {
      const rawResult = isProxy
        ? await callProxyMcpTool(ctx, toolName, toolArgs, caller, signal, excludedNames, { allowCodemode, attachCodemodeTrace, scope, external, cwd })
        : isCodemode
          ? allowCodemode && toolName === CODEMODE_TOOL_NAME
            ? await callCodemodeMcpTool(ctx, toolArgs, caller, signal, excludedNames, { attachCodemodeTrace, scope, external, cwd })
            : (() => { throw new RpcError(allowCodemode ? `Unknown dsh_codemode tool "${String(toolName)}". Available: ${CODEMODE_TOOL_NAME}.` : 'DSH codemode is disabled for this provider.', JSONRPC_INVALID_PARAMS_CODE) })()
          : await callForwardedMcpTool(ctx, targetServer, toolName, toolArgs, caller, signal, { scope, external })
      const result = attachServerInfoMeta(rawResult, negotiatedVersion, resolvedServerInfo)
      return {
        status: 200,
        headers: responseHeaders,
        body: { jsonrpc: '2.0', id, result },
      }
    } catch (error) {
      if (error instanceof RpcError) {
        return {
          status: 200,
          headers: responseHeaders,
          body: { jsonrpc: '2.0', id, error: { code: error.code, message: error.message } },
        }
      }
      const result = attachServerInfoMeta({
        isError: true,
        content: [{ type: 'text', text: error?.message ?? String(error) }],
      }, negotiatedVersion, resolvedServerInfo)
      return {
        status: 200,
        headers: responseHeaders,
        body: { jsonrpc: '2.0', id, result },
      }
    }
  }

  return {
    status: 200,
    headers: responseHeaders,
    body: { jsonrpc: '2.0', id, error: { code: JSONRPC_METHOD_NOT_FOUND_CODE, message: `Method not found: ${method}` } },
  }
}
