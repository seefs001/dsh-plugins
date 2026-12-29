import { randomBytes, timingSafeEqual } from 'node:crypto'
import { open as openFile, readFile, readdir, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { formatErrorMessage } from './activity.js'
import {
  ACP_RO_URI_ROOT,
  buildRemoteMcpServers,
  createRemoteWorktree,
  isRemoteMachineId,
  removeRemoteWorktree,
  resolveCoreDshFs,
  resolveDaemonRegistry,
} from './daemon-acp.js'
import { acpRoDir, getDshHomeDir, isWithinDir } from './dsh-fs.js'
import { handleMcpBridgeRequest } from './mcp-bridge.js'

export const DSH_FS_MASTER_SERVER_NAME = 'dsh_fs_master'
export const REVERSE_MCP_DEFAULT_TTL_MS = 15 * 60_000
const MAX_READ_CHARS = 128 * 1024

function safeTokenEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || !left || !right) return false
  const a = Buffer.from(left, 'utf8')
  const b = Buffer.from(right, 'utf8')
  if (a.byteLength !== b.byteLength) return false
  return timingSafeEqual(a, b)
}

export class ReverseMcpTokenStore {
  constructor() {
    this.tokens = new Map()
  }

  issue({
    sessionId = null,
    dshSessionId = null,
    machineId,
    providerId = '',
    leaseEpoch = null,
    leaseId = null,
    servers = [],
    ttlMs = REVERSE_MCP_DEFAULT_TTL_MS,
  } = {}) {
    if (!isRemoteMachineId(machineId)) throw new Error('Reverse MCP token requires a remote machineId')
    const nowMs = Date.now()
    const boundedTtl = typeof ttlMs === 'number' && Number.isFinite(ttlMs) && ttlMs > 0
      ? Math.min(Math.floor(ttlMs), 60 * 60_000)
      : REVERSE_MCP_DEFAULT_TTL_MS
    const token = `rev_${randomBytes(24).toString('hex')}`
    const record = {
      token,
      kind: 'reverse_mcp',
      sessionId: typeof sessionId === 'string' && sessionId ? sessionId : null,
      dshSessionId: typeof dshSessionId === 'string' && dshSessionId ? dshSessionId : null,
      machineId: machineId.trim(),
      providerId: typeof providerId === 'string' ? providerId : '',
      leaseEpoch: typeof leaseEpoch === 'number' && Number.isSafeInteger(leaseEpoch) ? leaseEpoch : null,
      leaseId: typeof leaseId === 'string' && leaseId ? leaseId : null,
      servers: Array.isArray(servers) ? [...new Set(servers.filter(s => typeof s === 'string' && s.trim()))] : [],
      issuedAtMs: nowMs,
      expiresAtMs: nowMs + boundedTtl,
    }
    this.tokens.set(token, record)
    this.prune(nowMs)
    return record
  }

  verify(token, { machineId = null, nowMs = Date.now() } = {}) {
    if (typeof token !== 'string' || !token) return null
    let matched = null
    for (const [key, entry] of this.tokens) {
      if (safeTokenEqual(key, token)) {
        matched = entry
        break
      }
    }
    if (!matched) return null
    if (matched.expiresAtMs <= nowMs) {
      this.tokens.delete(matched.token)
      return null
    }
    if (machineId && isRemoteMachineId(machineId) && matched.machineId !== machineId.trim()) {
      return null
    }
    return matched
  }

  revoke(token) {
    if (typeof token !== 'string' || !token) return false
    return this.tokens.delete(token)
  }

  revokeForSession(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) return 0
    let removed = 0
    for (const [key, entry] of this.tokens) {
      if (entry.sessionId === sessionId || entry.dshSessionId === sessionId) {
        this.tokens.delete(key)
        removed += 1
      }
    }
    return removed
  }

  revokeForMachine(machineId) {
    if (!isRemoteMachineId(machineId)) return 0
    const target = machineId.trim()
    let removed = 0
    for (const [key, entry] of this.tokens) {
      if (entry.machineId === target) {
        this.tokens.delete(key)
        removed += 1
      }
    }
    return removed
  }

  prune(nowMs = Date.now()) {
    for (const [key, entry] of this.tokens) {
      if (entry.expiresAtMs <= nowMs) this.tokens.delete(key)
    }
  }

  clear() {
    this.tokens.clear()
  }
}

function parseDshFsUri(rawUri) {
  if (typeof rawUri !== 'string') return { ok: false, message: 'URI must be a string' }
  const trimmed = rawUri.trim()
  if (!trimmed.startsWith('dshfs://')) return { ok: false, message: 'URI must start with dshfs://' }
  const rest = trimmed.slice('dshfs://'.length)
  const slash = rest.indexOf('/')
  const area = slash === -1 ? rest : rest.slice(0, slash)
  const rel = slash === -1 ? '' : rest.slice(slash + 1).replace(/^\/+/u, '')
  if (area !== 'ro' && area !== 'fs' && area !== 'run') {
    return { ok: false, message: `Unsupported dshfs area "${area}"` }
  }
  if (rel.includes('\0') || rel.split('/').some(seg => seg === '..')) {
    return { ok: false, message: 'Path traversal is not permitted in dshfs URI' }
  }
  return { ok: true, area, relativePath: rel, writable: area !== 'ro', uri: rel ? `dshfs://${area}/${rel}` : `dshfs://${area}` }
}

function resolveHubAreaRoot(area, dshHome = getDshHomeDir()) {
  if (area === 'ro') return resolve(dshHome, 'ro')
  if (area === 'fs') return resolve(dshHome, 'fs')
  return resolve(dshHome, 'run')
}

async function handleDshFsToolCall(ctx, toolName, args = {}) {
  const uri = typeof args?.uri === 'string' && args.uri.trim() ? args.uri.trim() : ACP_RO_URI_ROOT
  const parsed = parseDshFsUri(uri)
  if (!parsed.ok) {
    return { isError: true, content: [{ type: 'text', text: `DSH_FS_ERROR ${JSON.stringify({ code: 'DSH_FS_INVALID_URI', message: parsed.message })}` }] }
  }
  if (toolName === 'dshfs_write') {
    if (!parsed.writable) {
      return {
        isError: true,
        content: [{ type: 'text', text: `DSH_FS_ERROR ${JSON.stringify({ code: 'DSH_FS_READ_ONLY', uri: parsed.uri, message: 'dshfs://ro/* is read-only and Hub-authoritative' })}` }],
      }
    }
    const coreDshFs = resolveCoreDshFs(ctx)
    if (typeof coreDshFs?.handleRemoteRequest === 'function') {
      const resp = await coreDshFs.handleRemoteRequest({
        method: 'dshfs.write',
        uri: parsed.uri,
        content: typeof args?.content === 'string' ? args.content : '',
        mode: typeof args?.mode === 'string' ? args.mode : 'update',
        ...(typeof args?.expectedRev === 'number' ? { expectedRev: args.expectedRev } : {}),
      })
      return { isError: resp?.ok === false, content: [{ type: 'text', text: JSON.stringify(resp) }] }
    }
    return {
      isError: true,
      content: [{ type: 'text', text: `DSH_FS_ERROR ${JSON.stringify({ code: 'DSH_FS_FORBIDDEN', uri: parsed.uri, message: 'Remote write requires Hub ctx.dshFs service' })}` }],
    }
  }
  const coreDshFs = resolveCoreDshFs(ctx)
  const rpcMethod = toolName === 'dshfs_list' ? 'dshfs.list' : (toolName === 'dshfs_stat' ? 'dshfs.stat' : 'dshfs.read')
  if (typeof coreDshFs?.handleRemoteRequest === 'function') {
    const resp = await coreDshFs.handleRemoteRequest({ method: rpcMethod, uri: parsed.uri })
    return { isError: resp?.ok === false, content: [{ type: 'text', text: JSON.stringify(resp) }] }
  }
  const root = parsed.area === 'ro' && (parsed.relativePath === 'acp' || parsed.relativePath.startsWith('acp/'))
    ? acpRoDir()
    : resolveHubAreaRoot(parsed.area)
  const subRel = parsed.area === 'ro' && (parsed.relativePath === 'acp' || parsed.relativePath.startsWith('acp/'))
    ? parsed.relativePath.slice(3).replace(/^\/+/u, '')
    : parsed.relativePath
  const targetPath = subRel ? resolve(root, subRel) : root
  if (!isWithinDir(root, targetPath)) {
    return { isError: true, content: [{ type: 'text', text: `DSH_FS_ERROR ${JSON.stringify({ code: 'DSH_FS_FORBIDDEN', message: 'Target escapes mounted area' })}` }] }
  }
  try {
    if (toolName === 'dshfs_list') {
      const entries = await readdir(targetPath, { withFileTypes: true })
      const payload = {
        ok: true,
        uri: parsed.uri,
        entries: entries.map(item => ({ name: item.name, kind: item.isDirectory() ? 'directory' : 'file' })),
      }
      return { content: [{ type: 'text', text: JSON.stringify(payload) }] }
    }
    if (toolName === 'dshfs_stat') {
      const info = await stat(targetPath)
      const payload = {
        ok: true,
        uri: parsed.uri,
        kind: info.isDirectory() ? 'directory' : 'file',
        sizeBytes: info.size,
        readOnly: !parsed.writable,
      }
      return { content: [{ type: 'text', text: JSON.stringify(payload) }] }
    }
    const content = await readFile(targetPath, 'utf8')
    const clipped = content.length > MAX_READ_CHARS ? content.slice(0, MAX_READ_CHARS) : content
    return { content: [{ type: 'text', text: JSON.stringify({ ok: true, uri: parsed.uri, content: clipped, truncated: content.length > MAX_READ_CHARS }) }] }
  } catch (error) {
    return {
      isError: true,
      content: [{ type: 'text', text: `DSH_FS_ERROR ${JSON.stringify({ code: 'DSH_FS_NOT_FOUND', uri: parsed.uri, message: error?.message ?? 'Not found' })}` }],
    }
  }
}

export async function handleDshFsMasterRequest(ctx, message) {
  const id = message?.id ?? null
  const method = message?.method
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: DSH_FS_MASTER_SERVER_NAME, version: '1.0.0' },
        instructions: `Hub-authoritative DSH-FS reverse proxy exposing ${ACP_RO_URI_ROOT} and governed dshfs:// mounts.`,
      },
    }
  }
  if (method === 'notifications/initialized') return null
  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: [
          {
            name: 'dshfs_read',
            description: `Read a Hub-authoritative DSH-FS file (e.g. ${ACP_RO_URI_ROOT}/templates.json).`,
            inputSchema: { type: 'object', properties: { uri: { type: 'string' } }, required: ['uri'] },
          },
          {
            name: 'dshfs_list',
            description: `List entries under a Hub DSH-FS URI (e.g. ${ACP_RO_URI_ROOT}).`,
            inputSchema: { type: 'object', properties: { uri: { type: 'string' } }, required: ['uri'] },
          },
          {
            name: 'dshfs_stat',
            description: 'Inspect metadata for a Hub DSH-FS URI.',
            inputSchema: { type: 'object', properties: { uri: { type: 'string' } }, required: ['uri'] },
          },
        ],
      },
    }
  }
  if (method === 'tools/call') {
    const toolName = message?.params?.name
    const toolArgs = message?.params?.arguments ?? {}
    const result = await handleDshFsToolCall(ctx, toolName, toolArgs)
    return { jsonrpc: '2.0', id, result }
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Unknown dsh_fs_master method: ${method}` },
  }
}

export async function dispatchChildWorktreeCreate(sourceCwd, opts = {}, signal, localCreator) {
  const machineId = opts?.machineId
  const registry = resolveDaemonRegistry(opts?.daemonRegistry ?? opts?.ctx)
  if (isRemoteMachineId(machineId) && registry) {
    return createRemoteWorktree(registry, machineId, sourceCwd, {
      name: opts?.name,
      branch: opts?.branch,
      baseRef: opts?.baseRef,
      targetDir: opts?.targetDir,
      signal,
    })
  }
  return localCreator(sourceCwd, opts, signal)
}

export async function dispatchChildWorktreeCleanup(worktree, opts = {}, localCleanup) {
  if (!worktree) return
  const machineId = worktree.machineId ?? opts?.machineId
  const registry = resolveDaemonRegistry(opts?.daemonRegistry ?? opts?.ctx)
  if (worktree.remote || (isRemoteMachineId(machineId) && registry)) {
    if (!registry || !isRemoteMachineId(machineId)) return
    await removeRemoteWorktree(registry, machineId, worktree.repoRoot, worktree.path, {
      branch: worktree.createdBranch ? worktree.branch : undefined,
      force: true,
    }).catch(() => {})
    return
  }
  await localCleanup(worktree)
}

export function buildRemoteSessionMcpServers(hub, session, adapter, reverseMcp) {
  if (!reverseMcp || typeof reverseMcp !== 'object') return []
  const hubBaseUrl = typeof hub.resolveBaseEndpointUrl === 'function' ? (hub.resolveBaseEndpointUrl() ?? '') : ''
  const dshSessionId = session?.native?.sessionId
  const caller = dshSessionId ? hub.ctx.agents?.get?.(dshSessionId) : null
  const serverNames = ['dsh_agents']
  const codemodeEnabled = hub.isCodemodeAllowedFor(session?.providerId)
  if (adapter?.compactMcpBridge) {
    if (hub.forwardedServerNames(caller, session?.providerId).length > 0 || codemodeEnabled) {
      serverNames.push('dsh_mcp')
    }
  } else {
    if (codemodeEnabled) serverNames.push('dsh_codemode')
    for (const name of hub.forwardedServerNames(caller, session?.providerId)) serverNames.push(name)
  }
  serverNames.push(DSH_FS_MASTER_SERVER_NAME)
  return buildRemoteMcpServers(reverseMcp, serverNames, { hubBaseUrl })
}

export async function dispatchReverseMcpTunnel(hub, message, { token = '', serverName = 'dsh_agents', machineId = null, signal, toolSpecs = {}, toolList = [] } = {}) {
  const id = message?.id ?? null
  const binding = hub.reverseTokens?.verify(token, { machineId })
  if (!binding) {
    return {
      status: 401,
      body: { jsonrpc: '2.0', id, error: { code: -32001, message: 'Invalid, expired, or revoked reverse MCP token' } },
    }
  }
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    return { status: 400, body: { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC request' } } }
  }
  const targetServer = typeof serverName === 'string' && serverName.trim() ? serverName.trim() : 'dsh_agents'
  if (targetServer === DSH_FS_MASTER_SERVER_NAME) {
    const body = await handleDshFsMasterRequest(hub.ctx, message)
    return { status: body === null ? 202 : 200, body }
  }
  const caller = binding.dshSessionId ? (hub.ctx.agents?.get?.(binding.dshSessionId) ?? null) : null
  if (targetServer !== 'dsh_agents') {
    const outcome = await handleMcpBridgeRequest(hub.ctx, message, {
      targetServer,
      caller: caller ?? undefined,
      scope: caller ?? undefined,
      external: false,
      signal,
      headers: {},
      excludedNames: hub.excludedForwardServersFor(binding.providerId),
      allowCodemode: hub.isCodemodeAllowedFor(binding.providerId),
    })
    return { status: outcome.status, body: outcome.body }
  }
  const method = message.method
  if (method === 'initialize') {
    return {
      status: 200,
      body: {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'dsh-acp-agents-reverse', version: '0.2.0' },
        },
      },
    }
  }
  if (method === 'ping') return { status: 200, body: { jsonrpc: '2.0', id, result: {} } }
  if (method === 'tools/list') return { status: 200, body: { jsonrpc: '2.0', id, result: { tools: toolList } } }
  if (method === 'tools/call') {
    const toolName = message.params?.name
    if (typeof toolName !== 'string' || !Object.hasOwn(toolSpecs, toolName)) {
      return { status: 200, body: { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown delegation tool: ${String(toolName)}` } } }
    }
    try {
      const value = await hub.executeTool(toolName, message.params?.arguments ?? {}, caller, signal)
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }], structuredContent: value },
        },
      }
    } catch (error) {
      return {
        status: 200,
        body: {
          jsonrpc: '2.0',
          id,
          result: { isError: true, content: [{ type: 'text', text: formatErrorMessage(error, 'Tool call failed') }] },
        },
      }
    }
  }
  return { status: 200, body: { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } } }
}

export async function readLocalFileTail(filePath, maxChars = 65_536) {
  let handle = null
  try {
    handle = await openFile(filePath, 'r')
    const info = await handle.stat()
    const size = typeof info?.size === 'number' && Number.isFinite(info.size) && info.size > 0 ? info.size : 0
    if (size === 0) return { output: '', outputTruncated: false, liveFile: true }
    const start = Math.max(0, size - maxChars)
    const length = size - start
    const buf = Buffer.allocUnsafe(length)
    const { bytesRead } = await handle.read(buf, 0, length, start)
    return { output: buf.toString('utf8', 0, bytesRead), outputTruncated: start > 0, liveFile: true }
  } catch {
    return null
  } finally {
    if (handle) try { await handle.close() } catch {}
  }
}
