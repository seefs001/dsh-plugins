import { randomUUID } from 'node:crypto'
import { open, readdir, readFile, realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { StringDecoder } from 'node:string_decoder'
import { RpcError } from './transport.js'

const MAX_FRAME_BYTES = 16 * 1024 * 1024
const DEFAULT_GRACE_EXIT_MS = 1_000
const DEFAULT_TERMINATE_WAIT_MS = 5_000
const SESSION_PAGE_SIZE = 50
const SESSION_HEAD_BYTES = 64 * 1024
const SESSION_TAIL_BYTES = 64 * 1024
const PERMISSION_PREFIX = '__DSH_PERMISSION__:'
const BASH_EXIT_CODE_RE = /Command exited with code (\d+)\s*$/u
const VERSION_CACHE = new Map()

const THINKING_ORDER = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
const THINKING_LABELS = {
  off: 'Off',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'Extra high',
  max: 'Max',
}

const PI_MODES = [
  { id: 'default', name: 'Agent', description: 'Run tools and edit files automatically.' },
  { id: 'accept-edits', name: 'Accept edits', description: 'Auto-approve file edits; ask before running shell commands.' },
  { id: 'plan', name: 'Plan', description: 'Read-only inspection and planning without edits or shell execution.' },
  { id: 'ask', name: 'Ask', description: 'Ask for permission before file edits, writes, shell commands, and mutating tools.' },
]
const PI_MODE_IDS = new Set(PI_MODES.map(mode => mode.id))

const SYNTHETIC_COMMANDS = [
  { name: 'compact', description: 'Compact conversation context (optional custom instructions)', input: { hint: '[instructions]' } },
  { name: 'name', description: 'Set the session display name', input: { hint: '<title>' } },
  { name: 'stats', description: 'Show session token usage, cost, and context window stats' },
  { name: 'export', description: 'Export the session transcript to HTML', input: { hint: '[outputPath]' } },
  { name: 'bash', description: 'Run a shell command in the workspace', input: { hint: '<command>' } },
]

const SHELL_TOOLS = new Set(['bash', 'powershell'])
const MAX_KNOWN_SESSION_FILES = 500

function safeEnd(stream) {
  if (!stream || stream.destroyed || stream.writableEnded) return
  try { stream.end() } catch {}
}

function safeTerminate(child) {
  if (typeof child?.terminate !== 'function') return
  try { child.terminate() } catch {}
}

async function waitWithTimeout(waitFn, timeoutMs) {
  const controller = new AbortController()
  let timer
  const timeout = new Promise(resolvePromise => {
    timer = setTimeout(() => {
      controller.abort()
      resolvePromise(false)
    }, timeoutMs)
    timer.unref?.()
  })
  const attempt = Promise.resolve().then(() => waitFn(controller.signal)).then(Boolean, () => false)
  try {
    return await Promise.race([attempt, timeout])
  } finally {
    clearTimeout(timer)
  }
}

async function awaitBounded(promise, timeoutMs) {
  if (!promise || typeof promise.then !== 'function') return
  let timer
  const timeout = new Promise(resolvePromise => {
    timer = setTimeout(resolvePromise, timeoutMs)
    timer.unref?.()
  })
  try {
    await Promise.race([promise.catch(() => {}), timeout])
  } finally {
    clearTimeout(timer)
  }
}

function positiveNum(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined
}

function nonNegInt(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value) : undefined
}

function piModelId(model) {
  if (!model || typeof model !== 'object') return ''
  const provider = typeof model.provider === 'string' ? model.provider.trim() : ''
  const id = typeof model.id === 'string' ? model.id.trim() : ''
  if (!id) return ''
  return provider ? `${provider}/${id}` : id
}

export function piSupportedThinkingLevels(model) {
  if (!model?.reasoning) return ['off']
  const map = model.thinkingLevelMap && typeof model.thinkingLevelMap === 'object' ? model.thinkingLevelMap : null
  const result = []
  for (const level of THINKING_ORDER) {
    if (map && map[level] === null) continue
    if ((level === 'xhigh' || level === 'max') && (!map || map[level] === undefined)) continue
    result.push(level)
  }
  return result.length ? result : ['off']
}

function toolKindFor(toolName) {
  switch (toolName) {
    case 'read': return 'read'
    case 'write':
    case 'edit': return 'edit'
    case 'bash':
    case 'powershell': return 'execute'
    case 'grep':
    case 'find':
    case 'ls':
    case 'tool_search': return 'search'
    default: return 'other'
  }
}

function toolLocationsFor(toolName, args) {
  if (!args || typeof args !== 'object') return undefined
  const path = typeof args.path === 'string' && args.path.trim() ? args.path.trim() : undefined
  if (!path) return undefined
  const line = typeof args.offset === 'number' && Number.isInteger(args.offset) && args.offset >= 1 ? args.offset : undefined
  return [{ path, ...(line ? { line } : {}) }]
}

function toolTitleFor(toolName, args) {
  if (!args || typeof args !== 'object') return toolName || 'tool'
  if (SHELL_TOOLS.has(toolName) && typeof args.command === 'string' && args.command.trim()) {
    return `$ ${args.command.trim().slice(0, 120)}`
  }
  if (typeof args.path === 'string' && args.path.trim()) {
    return `${toolName} ${args.path.trim()}`
  }
  if (typeof args.pattern === 'string' && args.pattern.trim()) {
    return `${toolName} ${args.pattern.trim()}`
  }
  if (typeof args.query === 'string' && args.query.trim()) {
    return `${toolName} ${args.query.trim()}`
  }
  return toolName || 'tool'
}

function extractTextFromPiContent(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  let out = ''
  for (const item of content) {
    if (item?.type === 'text' && typeof item.text === 'string') out += item.text
  }
  return out
}

function mapPiResultContent(result, toolName, args) {
  const blocks = []
  const items = Array.isArray(result?.content) ? result.content : Array.isArray(result) ? result : []
  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    if (item.type === 'text' && typeof item.text === 'string') {
      blocks.push({ type: 'content', content: { type: 'text', text: item.text } })
    } else if (item.type === 'image' && typeof item.data === 'string' && typeof item.mimeType === 'string') {
      blocks.push({ type: 'content', content: { type: 'image', data: item.data, mimeType: item.mimeType } })
    }
  }
  if (toolName === 'edit' && args && typeof args.path === 'string' && args.path.trim()) {
    const filePath = args.path.trim()
    if (Array.isArray(args.edits) && args.edits.length > 0) {
      for (const entry of args.edits) {
        if (entry && typeof entry.newText === 'string') {
          blocks.push({
            type: 'diff',
            path: filePath,
            oldText: typeof entry.oldText === 'string' ? entry.oldText : null,
            newText: entry.newText,
          })
        }
      }
    } else if (typeof args.newText === 'string') {
      blocks.push({
        type: 'diff',
        path: filePath,
        oldText: typeof args.oldText === 'string' ? args.oldText : null,
        newText: args.newText,
      })
    }
  } else if (toolName === 'write' && args && typeof args.path === 'string' && args.path.trim() && typeof args.content === 'string') {
    blocks.push({
      type: 'diff',
      path: args.path.trim(),
      oldText: null,
      newText: args.content,
    })
  }
  return blocks
}

function convertKvPairs(raw) {
  if (!raw) return undefined
  if (Array.isArray(raw)) {
    const obj = {}
    for (const item of raw) {
      if (item && typeof item.name === 'string' && item.name && typeof item.value === 'string') {
        obj[item.name] = item.value
      }
    }
    return Object.keys(obj).length ? obj : undefined
  }
  if (typeof raw === 'object') {
    const obj = {}
    for (const [k, v] of Object.entries(raw)) {
      if (k && typeof v === 'string') obj[k] = v
    }
    return Object.keys(obj).length ? obj : undefined
  }
  return undefined
}

function convertAcpMcpServers(list) {
  if (!Array.isArray(list)) return []
  const result = []
  for (const entry of list) {
    if (!entry || typeof entry !== 'object' || typeof entry.name !== 'string' || !entry.name.trim()) continue
    const name = entry.name.trim()
    if (entry.type === 'http' || (typeof entry.url === 'string' && entry.url.trim())) {
      const url = typeof entry.url === 'string' ? entry.url.trim() : ''
      if (!url) continue
      const headers = convertKvPairs(entry.headers)
      result.push({
        name,
        config: {
          type: 'http',
          url,
          ...(headers ? { headers } : {}),
          exposure: 'direct',
        },
      })
    } else if (typeof entry.command === 'string' && entry.command.trim()) {
      const env = convertKvPairs(entry.env)
      result.push({
        name,
        config: {
          type: 'stdio',
          command: entry.command.trim(),
          ...(Array.isArray(entry.args) ? { args: entry.args.filter(a => typeof a === 'string') } : {}),
          ...(env ? { env } : {}),
          exposure: 'direct',
        },
      })
    }
  }
  return result
}

async function readPiPackageVersion(command) {
  if (typeof command !== 'string' || !command.trim()) return undefined
  const key = command.trim()
  if (VERSION_CACHE.has(key)) return VERSION_CACHE.get(key)
  let version
  try {
    const target = await realpath(key)
    let dir = dirname(target)
    for (let depth = 0; depth < 6; depth++) {
      try {
        const raw = await readFile(join(dir, 'package.json'), 'utf8')
        const pkg = JSON.parse(raw)
        if (typeof pkg?.version === 'string' && pkg.version.trim() && (pkg.name === '@earendil-works/pi-coding-agent' || pkg.bin?.pi)) {
          version = pkg.version.trim()
          break
        }
      } catch {}
      const parent = dirname(dir)
      if (parent === dir) break
      dir = parent
    }
  } catch {}
  if (VERSION_CACHE.size > 32) VERSION_CACHE.clear()
  VERSION_CACHE.set(key, version)
  return version
}

function parseBashExitCode(result, fullText, isError) {
  for (const candidate of [result?.structuredContent?.exit_code, result?.details?.exitCode, result?.details?.exit_code, result?.exitCode, result?.exit_code]) {
    if (Number.isInteger(candidate)) return candidate
  }
  if (typeof fullText === 'string' && fullText) {
    const match = BASH_EXIT_CODE_RE.exec(fullText.trim())
    if (match) return Number(match[1])
  }
  return isError ? 1 : 0
}

function convertPromptBlocks(prompt) {
  const textParts = []
  const images = []
  for (const block of Array.isArray(prompt) ? prompt : []) {
    if (!block || typeof block !== 'object') continue
    if (block.type === 'text' && typeof block.text === 'string') {
      textParts.push(block.text)
    } else if (block.type === 'image' && typeof block.data === 'string' && typeof block.mimeType === 'string') {
      images.push({ type: 'image', data: block.data, mimeType: block.mimeType })
    } else if (block.type === 'resource' && block.resource && typeof block.resource === 'object') {
      const uri = typeof block.resource.uri === 'string' ? block.resource.uri : ''
      const body = typeof block.resource.text === 'string' ? block.resource.text : ''
      if (body) textParts.push(uri ? `[Resource: ${uri}]\n${body}` : body)
      else if (uri) textParts.push(`[Resource: ${uri}]`)
    } else if (block.type === 'resource_link' && typeof block.uri === 'string') {
      const label = typeof block.name === 'string' && block.name.trim() ? block.name.trim() : block.uri
      textParts.push(`[Resource: ${label} (${block.uri})]`)
    }
  }
  const lastText = textParts.length ? textParts.at(-1) : ''
  return { message: textParts.join('\n\n'), lastText, images }
}

function extractCliFlag(args, flag) {
  if (!Array.isArray(args)) return undefined
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === flag && typeof args[i + 1] === 'string' && args[i + 1].trim()) {
      return args[i + 1].trim()
    }
    if (typeof arg === 'string' && arg.startsWith(`${flag}=`)) {
      const value = arg.slice(flag.length + 1).trim()
      if (value) return value
    }
  }
  return undefined
}

function piEncodedCwdDir(cwd) {
  // external: Pi encodes cwd into session directory name using --<path-with-slashes-and-colons-as-dashes>--
  const resolvedCwd = resolve(cwd || homedir())
  return `--${resolvedCwd.replace(/^[/\\]/, '').replace(/[/\\:]/g, '-')}--`
}

function resolvePiSessionDirs(cwd, args, env = process.env) {
  const explicitSessionDir = extractCliFlag(args, '--session-dir') ?? (typeof env?.PI_CODING_AGENT_SESSION_DIR === 'string' && env.PI_CODING_AGENT_SESSION_DIR.trim() ? env.PI_CODING_AGENT_SESSION_DIR.trim() : undefined)
  const agentDir = extractCliFlag(args, '--agent-dir')
    ?? (typeof env?.PI_CODING_AGENT_DIR === 'string' && env.PI_CODING_AGENT_DIR.trim() ? env.PI_CODING_AGENT_DIR.trim() : undefined)
    ?? join(homedir(), '.pi', 'agent')
  const sessionsRoot = join(resolve(agentDir), 'sessions')
  if (explicitSessionDir) {
    return {
      primaryDir: resolve(explicitSessionDir),
      sessionsRoot,
      explicitDir: true,
    }
  }
  return {
    primaryDir: join(sessionsRoot, piEncodedCwdDir(cwd)),
    sessionsRoot,
    explicitDir: false,
  }
}

async function readSessionFileMeta(filePath) {
  let handle
  let fileStat
  try {
    fileStat = await stat(filePath)
    if (!fileStat.isFile() || fileStat.size <= 0) return null
    handle = await open(filePath, 'r')
    const headSize = Math.min(fileStat.size, SESSION_HEAD_BYTES)
    const headBuf = Buffer.allocUnsafe(headSize)
    const { bytesRead: headRead } = await handle.read(headBuf, 0, headSize, 0)
    if (headRead <= 0) return null
    const headLines = headBuf.toString('utf8', 0, headRead).split('\n')
    let header = null
    let sessionName = ''
    let firstUserSnippet = ''
    const scanLine = rawLine => {
      const raw = rawLine.replace(/\r$/, '').trim()
      if (!raw) return
      let entry
      try { entry = JSON.parse(raw) } catch { return }
      if (!header && entry?.type === 'session' && typeof entry.id === 'string' && entry.id.trim()) {
        header = entry
        return
      }
      if (entry?.type === 'session_info') {
        sessionName = typeof entry.name === 'string' ? entry.name.trim() : ''
        return
      }
      if (!firstUserSnippet && entry?.type === 'message' && entry.message?.role === 'user') {
        const snippet = extractTextFromPiContent(entry.message.content).replace(/\s+/g, ' ').trim()
        if (snippet && !snippet.startsWith('/__dsh_bridge')) {
          firstUserSnippet = snippet.slice(0, 120)
        }
      }
    }
    for (const line of headLines) scanLine(line)
    if (header && fileStat.size > headRead) {
      const tailSize = Math.min(fileStat.size - headRead, SESSION_TAIL_BYTES)
      const tailOffset = fileStat.size - tailSize
      const tailBuf = Buffer.allocUnsafe(tailSize)
      const { bytesRead: tailRead } = await handle.read(tailBuf, 0, tailSize, tailOffset)
      if (tailRead > 0) {
        const tailLines = tailBuf.toString('utf8', 0, tailRead).split('\n')
        const startIdx = tailOffset > 0 ? 1 : 0
        for (let i = startIdx; i < tailLines.length; i++) scanLine(tailLines[i])
      }
    }
    if (!header) return null
    return {
      sessionId: header.id,
      cwd: typeof header.cwd === 'string' ? header.cwd : '',
      title: sessionName || firstUserSnippet || 'Pi session',
      updatedAt: new Date(fileStat.mtimeMs).toISOString(),
      mtimeMs: fileStat.mtimeMs,
      filePath,
    }
  } catch {
    return null
  } finally {
    await handle?.close().catch(() => {})
  }
}

async function listJsonlInDir(dirPath) {
  let entries
  try {
    entries = await readdir(dirPath, { withFileTypes: true })
  } catch {
    return []
  }
  const files = []
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.jsonl')) {
      files.push(join(dirPath, entry.name))
    }
  }
  return files
}

function parseSyntheticCommand(message, images) {
  if (images.length > 0 || typeof message !== 'string') return null
  const trimmed = message.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('!!')) {
    const command = trimmed.slice(2).trim()
    return command ? { kind: 'bash', command, excludeFromContext: true } : null
  }
  if (trimmed.startsWith('!')) {
    const command = trimmed.slice(1).trim()
    return command ? { kind: 'bash', command, excludeFromContext: false } : null
  }
  const match = /^\/(compact|name|stats|export|bash)(?:\s+([\s\S]*))?$/u.exec(trimmed)
  if (!match) return null
  const name = match[1]
  const arg = (match[2] ?? '').trim()
  if (name === 'bash') return arg ? { kind: 'bash', command: arg, excludeFromContext: false } : null
  return { kind: name, arg }
}

function formatStatsMarkdown(stats) {
  if (!stats || typeof stats !== 'object') return 'No session statistics available.'
  const tokens = stats.tokens ?? {}
  const lines = ['**Pi session stats**']
  const parts = [
    `Messages: ${stats.totalMessages ?? 0} (${stats.userMessages ?? 0} user, ${stats.assistantMessages ?? 0} assistant)`,
    `Tool calls: ${stats.toolCalls ?? 0}`,
  ]
  lines.push(parts.join(' · '))
  if (typeof tokens.total === 'number') {
    const detail = [
      `input ${tokens.input ?? 0}`,
      `output ${tokens.output ?? 0}`,
      ...(tokens.cacheRead ? [`cache read ${tokens.cacheRead}`] : []),
      ...(tokens.cacheWrite ? [`cache write ${tokens.cacheWrite}`] : []),
    ].join(', ')
    lines.push(`Tokens: ${tokens.total.toLocaleString('en-US')} (${detail})`)
  }
  if (stats.contextUsage && typeof stats.contextUsage.tokens === 'number' && typeof stats.contextUsage.contextWindow === 'number' && stats.contextUsage.contextWindow > 0) {
    const pct = Math.round((stats.contextUsage.tokens / stats.contextUsage.contextWindow) * 1000) / 10
    lines.push(`Context: ${stats.contextUsage.tokens.toLocaleString('en-US')} / ${stats.contextUsage.contextWindow.toLocaleString('en-US')} (${pct}%)`)
  }
  if (typeof stats.cost === 'number' && Number.isFinite(stats.cost)) {
    lines.push(`Cost: $${stats.cost.toFixed(4)}`)
  }
  return lines.join('\n')
}

export class PiRpcConnection {
  constructor(child, {
    onNotification,
    onRequest,
    onExit,
    onStderr,
    cwd,
    args = [],
    command = 'pi',
    ephemeral = false,
    graceExitMs = DEFAULT_GRACE_EXIT_MS,
    terminateWaitMs = DEFAULT_TERMINATE_WAIT_MS,
  } = {}) {
    this.child = child
    this.handlers = { onNotification, onRequest, onExit, onStderr }
    this.cwd = cwd || homedir()
    this.args = Array.isArray(args) ? [...args] : []
    this.command = command
    this.ephemeral = Boolean(ephemeral)
    this.graceExitMs = Number.isFinite(graceExitMs) && graceExitMs > 0 ? graceExitMs : DEFAULT_GRACE_EXIT_MS
    this.terminateWaitMs = Number.isFinite(terminateWaitMs) && terminateWaitMs > 0 ? terminateWaitMs : DEFAULT_TERMINATE_WAIT_MS
    this.pending = new Map()
    this.nextId = 0
    this.closed = false
    this.stopping = false
    this.decoder = new StringDecoder('utf8')
    this.stderrDecoder = new StringDecoder('utf8')
    this.buffer = ''
    this.notificationTail = Promise.resolve()

    this.state = null
    this.models = []
    this.thinkingLevels = []
    this.commands = []
    this.mode = 'default'
    this.autoRetryEnabled = true
    this.systemPromptAppend = ''
    this.additionalDirectories = []
    this.mcpServers = []
    this.activeTurn = null
    this.activeBash = null
    this.activeCompactionId = null
    this.toolTrack = new Map()
    this.knownSessionFiles = new Map()

    if (!child?.stdin || !child?.stdout || !child?.stderr) {
      throw new Error('Pi RPC requires piped stdin, stdout and stderr')
    }
    child.on?.('error', error => this.fail(error))
    child.stdin.on('error', error => this.fail(error))
    child.stdout.on('error', error => this.fail(error))
    child.stdout.on('data', data => this.consume(this.decoder.write(data)))
    child.stdout.on('end', () => {
      if (this.closed) return
      const tail = this.decoder.end()
      if (tail) this.consume(tail)
      if (!this.stopping) this.fail(new Error('Pi RPC stdout closed'))
    })
    child.stderr.on('data', data => {
      if (this.closed) return
      try { onStderr?.(this.stderrDecoder.write(data)) } catch (error) { this.fail(error) }
    })
    child.stderr.on('error', error => this.fail(error))
    this.done = Promise.resolve(child.done).then(outcome => {
      const how = outcome?.signal ? `signal ${outcome.signal}` : `code ${outcome?.exitCode ?? 'unknown'}`
      this.fail(new Error(`Pi process exited (${how})`))
      return outcome
    }, error => {
      this.fail(error)
      throw error
    })
    this.done.catch(() => {})
  }

  get sessionId() {
    return this.state?.sessionId || ''
  }

  consume(text) {
    if (this.closed) return
    this.buffer += text
    let start = 0
    let newline
    while ((newline = this.buffer.indexOf('\n', start)) !== -1) {
      let line = this.buffer.slice(start, newline)
      if (line.endsWith('\r')) line = line.slice(0, -1)
      start = newline + 1
      if (!line.trim()) continue
      let record
      try {
        record = JSON.parse(line)
      } catch {
        continue
      }
      if (!record || typeof record !== 'object') continue
      this.receive(record)
      if (this.closed) return
    }
    this.buffer = this.buffer.slice(start)
    const units = this.buffer.length
    if (units > MAX_FRAME_BYTES || (units * 3 > MAX_FRAME_BYTES && Buffer.byteLength(this.buffer) > MAX_FRAME_BYTES)) {
      this.fail(new Error('Pi RPC frame exceeds 16 MiB'))
    }
  }

  writeRaw(payload) {
    if (this.closed) throw new Error('Pi RPC connection is closed')
    const stdin = this.child.stdin
    if (!stdin || stdin.destroyed || stdin.writableEnded) {
      const error = new Error('Pi RPC stdin is closed')
      this.fail(error)
      throw error
    }
    const line = `${JSON.stringify(payload)}\n`
    try {
      stdin.write(line, error => {
        if (error) this.fail(error)
      })
    } catch (error) {
      this.fail(error)
      throw error
    }
  }

  sendRpc(commandObj, timeoutMs = 30_000, onAssignedId = null) {
    if (this.closed) return Promise.reject(new Error('Pi RPC connection is closed'))
    const id = `pi-${++this.nextId}`
    if (typeof onAssignedId === 'function') onAssignedId(id)
    return new Promise((resolvePromise, rejectPromise) => {
      const timer = Number.isFinite(timeoutMs) && timeoutMs > 0 ? setTimeout(() => {
        this.pending.delete(id)
        rejectPromise(new Error(`Pi RPC ${commandObj.type} timed out after ${timeoutMs} ms`))
      }, timeoutMs) : undefined
      timer?.unref?.()
      this.pending.set(id, { resolve: resolvePromise, reject: rejectPromise, timer })
      try {
        this.writeRaw({ ...commandObj, id })
      } catch (error) {
        clearTimeout(timer)
        this.pending.delete(id)
        rejectPromise(error)
      }
    })
  }

  emitUpdate(sessionId, update) {
    const sid = sessionId || this.sessionId
    if (!sid || this.closed) return
    this.notificationTail = this.notificationTail.then(() => this.handlers.onNotification?.('session/update', {
      sessionId: sid,
      update,
    }))
    this.notificationTail.catch(error => this.fail(error))
  }

  receive(record) {
    if (record.type === 'response') {
      if (record.command === 'parse' && !record.id) return
      const pending = record.id ? this.pending.get(record.id) : null
      if (!pending) return
      this.pending.delete(record.id)
      clearTimeout(pending.timer)
      void this.notificationTail.then(() => {
        if (record.success === false) {
          pending.reject(new RpcError(record.error || `Pi RPC ${record.command} failed`, -32603))
        } else {
          pending.resolve(record.data ?? {})
        }
      }, pending.reject)
      return
    }
    if (record.type === 'extension_ui_request') {
      void this.handleExtensionUiRequest(record).catch(error => this.fail(error))
      return
    }
    this.handleEvent(record)
  }

  handleEvent(event) {
    const sid = this.sessionId
    switch (event.type) {
      case 'message_update': {
        const sub = event.assistantMessageEvent
        if (!sub || typeof sub !== 'object') return
        if (sub.type === 'text_delta' && typeof sub.delta === 'string' && sub.delta) {
          this.emitUpdate(sid, {
            sessionUpdate: 'agent_message_chunk',
            content: { type: 'text', text: sub.delta },
          })
        } else if (sub.type === 'thinking_delta' && typeof sub.delta === 'string' && sub.delta) {
          this.emitUpdate(sid, {
            sessionUpdate: 'agent_thought_chunk',
            content: { type: 'text', text: sub.delta },
          })
        } else if (sub.type === 'toolcall_start' && typeof sub.id === 'string' && sub.id) {
          const toolName = typeof sub.toolName === 'string' ? sub.toolName : ''
          this.toolTrack.set(sub.id, { toolName, args: null, streamedLen: 0, started: false })
          this.emitUpdate(sid, {
            sessionUpdate: 'tool_call',
            toolCallId: sub.id,
            name: toolName,
            title: toolName || 'tool',
            kind: toolKindFor(toolName),
            status: 'pending',
          })
        } else if (sub.type === 'toolcall_end' && sub.toolCall && typeof sub.toolCall.id === 'string') {
          const tc = sub.toolCall
          const toolName = typeof tc.name === 'string' ? tc.name : this.toolTrack.get(tc.id)?.toolName ?? ''
          const args = tc.arguments && typeof tc.arguments === 'object' ? tc.arguments : {}
          const tracked = this.toolTrack.get(tc.id) ?? { toolName, args: null, streamedLen: 0, started: false }
          tracked.toolName = toolName
          tracked.args = args
          this.toolTrack.set(tc.id, tracked)
          const locations = toolLocationsFor(toolName, args)
          this.emitUpdate(sid, {
            sessionUpdate: 'tool_call_update',
            toolCallId: tc.id,
            name: toolName,
            title: toolTitleFor(toolName, args),
            kind: toolKindFor(toolName),
            rawInput: args,
            ...(locations ? { locations } : {}),
          })
        }
        return
      }

      case 'tool_execution_start': {
        const callId = typeof event.toolCallId === 'string' ? event.toolCallId : ''
        if (!callId) return
        const toolName = typeof event.toolName === 'string' ? event.toolName : ''
        const args = event.args && typeof event.args === 'object' ? event.args : {}
        const existing = this.toolTrack.get(callId)
        const tracked = { toolName, args, streamedLen: 0, started: true }
        this.toolTrack.set(callId, tracked)
        const isShell = SHELL_TOOLS.has(toolName)
        const locations = toolLocationsFor(toolName, args)
        const parentMeta = typeof event.parentToolCallId === 'string' && event.parentToolCallId
          ? { claudeCode: { parentToolUseId: event.parentToolCallId } }
          : {}
        const update = {
          sessionUpdate: existing ? 'tool_call_update' : 'tool_call',
          toolCallId: callId,
          name: toolName,
          title: toolTitleFor(toolName, args),
          kind: toolKindFor(toolName),
          status: 'in_progress',
          rawInput: args,
          ...(locations ? { locations } : {}),
          ...(isShell ? { content: [{ type: 'terminal', terminalId: callId }] } : {}),
          ...(isShell || Object.keys(parentMeta).length ? {
            _meta: {
              ...parentMeta,
              ...(isShell ? { terminal_info: { terminal_id: callId, cwd: this.cwd } } : {}),
            },
          } : {}),
        }
        this.emitUpdate(sid, update)
        return
      }

      case 'tool_execution_update': {
        const callId = typeof event.toolCallId === 'string' ? event.toolCallId : ''
        if (!callId) return
        const tracked = this.toolTrack.get(callId)
        const toolName = typeof event.toolName === 'string' ? event.toolName : tracked?.toolName ?? ''
        const partial = event.partialResult
        if (SHELL_TOOLS.has(toolName)) {
          const fullText = extractTextFromPiContent(partial?.content ?? partial)
          const prevLen = tracked?.streamedLen ?? 0
          if (fullText.length > prevLen) {
            const delta = fullText.slice(prevLen)
            if (tracked) tracked.streamedLen = fullText.length
            this.emitUpdate(sid, {
              sessionUpdate: 'tool_call_update',
              toolCallId: callId,
              _meta: {
                terminal_output_delta: { terminal_id: callId, data: delta },
              },
            })
          }
          return
        }
        const content = mapPiResultContent(partial, '', null)
        if (content.length) {
          this.emitUpdate(sid, {
            sessionUpdate: 'tool_call_update',
            toolCallId: callId,
            status: 'in_progress',
            content,
          })
        }
        return
      }

      case 'tool_execution_end': {
        const callId = typeof event.toolCallId === 'string' ? event.toolCallId : ''
        if (!callId) return
        const tracked = this.toolTrack.get(callId)
        this.toolTrack.delete(callId)
        const toolName = typeof event.toolName === 'string' ? event.toolName : tracked?.toolName ?? ''
        const args = tracked?.args ?? {}
        const result = event.result
        const isError = event.isError === true
        const isShell = SHELL_TOOLS.has(toolName)
        const meta = {}
        if (typeof event.parentToolCallId === 'string' && event.parentToolCallId) {
          meta.claudeCode = { parentToolUseId: event.parentToolCallId }
        }
        if (isShell) {
          const fullText = extractTextFromPiContent(result?.content ?? result)
          const prevLen = tracked?.streamedLen ?? 0
          if (fullText.length > prevLen) {
            meta.terminal_output_delta = { terminal_id: callId, data: fullText.slice(prevLen) }
          }
          const exitCode = parseBashExitCode(result, fullText, isError)
          meta.terminal_exit = { terminal_id: callId, exit_code: exitCode }
        }
        const content = mapPiResultContent(result, toolName, args)
        this.emitUpdate(sid, {
          sessionUpdate: 'tool_call_update',
          toolCallId: callId,
          name: toolName,
          status: isError ? 'failed' : 'completed',
          ...(content.length ? { content } : {}),
          rawOutput: result ?? null,
          ...(Object.keys(meta).length ? { _meta: meta } : {}),
        })
        return
      }

      case 'message_end': {
        const msg = event.message
        if (!msg || msg.role !== 'assistant') return
        if (msg.stopReason === 'error' && this.activeTurn) {
          this.activeTurn.errorMessage = typeof msg.errorMessage === 'string' && msg.errorMessage.trim()
            ? msg.errorMessage.trim()
            : 'Pi model request failed'
        } else if (this.activeTurn && ['stop', 'length', 'toolUse'].includes(msg.stopReason)) {
          this.activeTurn.errorMessage = null
        }
        if (msg.stopReason === 'aborted' && this.activeTurn) {
          this.activeTurn.aborted = true
        }
        const usage = msg.usage
        if (usage && typeof usage === 'object') {
          const input = nonNegInt(usage.input) ?? 0
          const output = nonNegInt(usage.output) ?? 0
          const cacheRead = nonNegInt(usage.cacheRead) ?? 0
          const cacheWrite = nonNegInt(usage.cacheWrite) ?? 0
          const total = nonNegInt(usage.totalTokens) ?? (input + output + cacheRead + cacheWrite)
          if (this.activeTurn && total > 0) {
            this.activeTurn.usage.inputTokens += input
            this.activeTurn.usage.outputTokens += output
            this.activeTurn.usage.cachedReadTokens += cacheRead
            this.activeTurn.usage.cachedWriteTokens += cacheWrite
            this.activeTurn.usage.totalTokens += total
            this.activeTurn.hasUsage = true
          }
          const currentModel = this.state?.model
          const contextSize = positiveNum(currentModel?.contextWindow)
          const used = total
          if (contextSize && used > 0) {
            const canonicalModelId = piModelId(currentModel)
            const costAmount = typeof usage.cost?.total === 'number' && Number.isFinite(usage.cost.total) && usage.cost.total >= 0
              ? usage.cost.total
              : undefined
            this.emitUpdate(sid, {
              sessionUpdate: 'usage_update',
              used,
              size: contextSize,
              ...(costAmount !== undefined ? { cost: { amount: costAmount, currency: 'USD' } } : {}),
              ...(canonicalModelId ? { _meta: { '_claude/model': canonicalModelId } } : {}),
            })
          }
        }
        return
      }

      case 'bash_execution_update': {
        if (!this.activeBash || typeof event.delta !== 'string' || !event.delta) return
        if (event.id && this.activeBash.rpcId && event.id !== this.activeBash.rpcId) return
        this.activeBash.streamedLen += event.delta.length
        this.emitUpdate(sid, {
          sessionUpdate: 'tool_call_update',
          toolCallId: this.activeBash.toolCallId,
          _meta: {
            terminal_output_delta: { terminal_id: this.activeBash.toolCallId, data: event.delta },
          },
        })
        return
      }

      case 'compaction_start': {
        const compactionId = `pi-compact-${randomUUID().slice(0, 8)}`
        this.activeCompactionId = compactionId
        const trigger = event.reason === 'manual' ? 'manual' : 'automatic'
        this.emitUpdate(sid, {
          sessionUpdate: 'compaction_update',
          compactionId,
          status: 'in_progress',
          _meta: {
            jetbrains: { air: { contextCompaction: { version: 1, trigger } } },
          },
        })
        return
      }

      case 'compaction_end': {
        const compactionId = this.activeCompactionId || `pi-compact-${randomUUID().slice(0, 8)}`
        this.activeCompactionId = null
        const trigger = event.reason === 'manual' ? 'manual' : 'automatic'
        const result = event.result
        const preTokens = nonNegInt(result?.tokensBefore)
        const postTokens = nonNegInt(result?.estimatedTokensAfter)
        const summary = typeof result?.summary === 'string' && result.summary.trim() ? result.summary.trim() : ''
        const status = event.aborted ? 'cancelled' : (event.errorMessage || !result ? 'failed' : 'completed')
        this.emitUpdate(sid, {
          sessionUpdate: 'compaction_update',
          compactionId,
          status,
          ...(summary ? { summary: [{ type: 'text', text: summary }] } : {}),
          ...(status === 'failed' ? { error: event.errorMessage || 'Compaction failed' } : {}),
          _meta: {
            jetbrains: {
              air: {
                contextCompaction: {
                  version: 1,
                  trigger,
                  ...(preTokens !== undefined ? { preTokens } : {}),
                  ...(postTokens !== undefined ? { postTokens } : {}),
                },
              },
            },
          },
        })
        return
      }

      case 'auto_retry_start': {
        const title = `Retrying request (${event.attempt ?? 1}/${event.maxAttempts ?? '?'})`
        const description = [
          typeof event.delayMs === 'number' ? `Waiting ${Math.round(event.delayMs / 1000)}s.` : '',
          typeof event.errorMessage === 'string' ? event.errorMessage : '',
        ].filter(Boolean).join(' ')
        this.emitUpdate(sid, {
          sessionUpdate: 'notice',
          severity: 'warning',
          title,
          ...(description ? { description } : {}),
        })
        return
      }

      case 'auto_retry_end': {
        if (event.success) {
          this.emitUpdate(sid, {
            sessionUpdate: 'notice',
            severity: 'info',
            title: `Retry succeeded on attempt ${event.attempt ?? 1}`,
          })
        } else {
          this.emitUpdate(sid, {
            sessionUpdate: 'notice',
            severity: 'error',
            title: 'Auto-retry failed',
            ...(typeof event.finalError === 'string' && event.finalError ? { description: event.finalError } : {}),
          })
        }
        return
      }

      case 'summarization_retry_scheduled': {
        this.emitUpdate(sid, {
          sessionUpdate: 'notice',
          severity: 'warning',
          title: `Retrying compaction summary (${event.attempt ?? 1}/${event.maxAttempts ?? '?'})`,
          ...(typeof event.errorMessage === 'string' && event.errorMessage ? { description: event.errorMessage } : {}),
        })
        return
      }

      case 'summarization_retry_attempt_start': {
        this.emitUpdate(sid, {
          sessionUpdate: 'notice',
          severity: 'info',
          title: `Retrying ${event.source === 'branchSummary' ? 'branch summary' : 'compaction'}`,
        })
        return
      }

      case 'extension_error': {
        this.emitUpdate(sid, {
          sessionUpdate: 'notice',
          severity: 'error',
          title: `Pi extension error (${event.event || 'unknown'})`,
          ...(typeof event.error === 'string' && event.error ? { description: event.error } : {}),
        })
        return
      }

      case 'session_info_changed': {
        if (typeof event.name === 'string' && event.name.trim()) {
          if (this.state) this.state.sessionName = event.name.trim()
          this.emitUpdate(sid, {
            sessionUpdate: 'session_info_update',
            title: event.name.trim(),
          })
        }
        return
      }

      case 'thinking_level_changed': {
        if (typeof event.level === 'string' && event.level) {
          if (this.state) this.state.thinkingLevel = event.level
          this.emitUpdate(sid, {
            sessionUpdate: 'config_option_update',
            configOptions: this.buildConfigOptions(),
          })
        }
        return
      }

      case 'agent_settled': {
        const turn = this.activeTurn
        if (!turn) return
        this.activeTurn = null
        void this.settleTurn(turn, Boolean(event.aborted))
        return
      }

      default:
        return
    }
  }

  async settleTurn(turn, aborted) {
    let stats = null
    if (!this.closed) {
      try {
        stats = await this.sendRpc({ type: 'get_session_stats' }, 2_000)
      } catch {}
    }
    const sid = this.sessionId
    if (stats?.contextUsage && typeof stats.contextUsage.tokens === 'number' && typeof stats.contextUsage.contextWindow === 'number' && stats.contextUsage.contextWindow > 0) {
      const canonicalModelId = piModelId(this.state?.model)
      this.emitUpdate(sid, {
        sessionUpdate: 'usage_update',
        used: Math.round(stats.contextUsage.tokens),
        size: Math.round(stats.contextUsage.contextWindow),
        ...(typeof stats.cost === 'number' && Number.isFinite(stats.cost) && stats.cost >= 0 ? { cost: { amount: stats.cost, currency: 'USD' } } : {}),
        ...(canonicalModelId ? { _meta: { '_claude/model': canonicalModelId } } : {}),
      })
    }
    await this.notificationTail.catch(() => {})
    const cancelled = aborted || turn.aborted || turn.canceling
    if (turn.errorMessage && !cancelled) {
      turn.reject(new RpcError(turn.errorMessage, -32603))
      return
    }
    turn.resolve({
      stopReason: cancelled ? 'cancelled' : 'end_turn',
      ...(turn.hasUsage ? { usage: turn.usage } : {}),
    })
  }

  async handleExtensionUiRequest(req) {
    const method = req.method
    const sid = this.sessionId
    if (method === 'notify') {
      const text = typeof req.message === 'string' ? req.message.trim() : ''
      if (!text) return
      const [first, ...rest] = text.split(/\r?\n/u)
      const severity = req.notifyType === 'error' ? 'error' : req.notifyType === 'warning' ? 'warning' : 'info'
      this.emitUpdate(sid, {
        sessionUpdate: 'notice',
        severity,
        title: first.slice(0, 200),
        ...(rest.length ? { description: rest.join('\n').trim() } : {}),
      })
      return
    }
    if (method === 'setTitle') {
      if (typeof req.title === 'string' && req.title.trim()) {
        this.emitUpdate(sid, { sessionUpdate: 'session_info_update', title: req.title.trim() })
      }
      return
    }
    if (method === 'set_editor_text') {
      const text = typeof req.text === 'string' ? req.text.trim() : ''
      if (text) {
        this.emitUpdate(sid, { sessionUpdate: 'notice', severity: 'info', title: text.slice(0, 200) })
      }
      return
    }
    if (method === 'setStatus' || method === 'setWidget') return

    const id = req.id
    if (typeof id !== 'string' || !id) return

    const sendUiResponse = payload => {
      if (this.closed) return
      try { this.writeRaw({ type: 'extension_ui_response', id, ...payload }) } catch {}
    }

    if (method === 'select' && typeof req.title === 'string' && req.title.startsWith(PERMISSION_PREFIX)) {
      let payload = null
      try { payload = JSON.parse(req.title.slice(PERMISSION_PREFIX.length)) } catch {}
      const toolCallId = typeof payload?.toolCallId === 'string' && payload.toolCallId ? payload.toolCallId : `pi-perm-${id.slice(0, 8)}`
      const toolName = typeof payload?.toolName === 'string' ? payload.toolName : 'tool'
      const input = payload?.input && typeof payload.input === 'object' ? payload.input : {}
      const locations = toolLocationsFor(toolName, input)
      try {
        const res = await this.handlers.onRequest?.('session/request_permission', {
          sessionId: sid,
          toolCall: {
            toolCallId,
            name: toolName,
            title: toolTitleFor(toolName, input),
            kind: toolKindFor(toolName),
            status: 'pending',
            rawInput: input,
            ...(locations ? { locations } : {}),
          },
          options: [
            { optionId: 'allow_once', name: 'Allow once', kind: 'allow_once' },
            { optionId: 'allow_always', name: 'Always allow', kind: 'allow_always' },
            { optionId: 'reject_once', name: 'Deny', kind: 'reject_once' },
          ],
        }, id)
        if (res?.outcome?.outcome === 'selected' && typeof res.outcome.optionId === 'string') {
          sendUiResponse({ value: res.outcome.optionId })
        } else {
          sendUiResponse({ cancelled: true })
        }
      } catch {
        sendUiResponse({ cancelled: true })
      }
      return
    }

    if (method === 'select') {
      const title = typeof req.title === 'string' && req.title.trim() ? req.title.trim() : 'Choose an option'
      const rawOptions = Array.isArray(req.options) ? req.options.filter(v => typeof v === 'string' && v.length > 0) : []
      const unique = [...new Set(rawOptions)]
      if (!unique.length) {
        sendUiResponse({ cancelled: true })
        return
      }
      try {
        const res = await this.handlers.onRequest?.('elicitation/create', {
          sessionId: sid,
          mode: 'form',
          message: title,
          requestedSchema: {
            type: 'object',
            properties: {
              selection: {
                type: 'string',
                title,
                oneOf: unique.map(value => ({ const: value, title: value })),
              },
            },
            required: ['selection'],
          },
        }, id)
        if (res?.action === 'accept' && typeof res.content?.selection === 'string') {
          sendUiResponse({ value: res.content.selection })
        } else {
          sendUiResponse({ cancelled: true })
        }
      } catch {
        sendUiResponse({ cancelled: true })
      }
      return
    }

    if (method === 'confirm') {
      const title = typeof req.title === 'string' && req.title.trim() ? req.title.trim() : 'Confirm'
      const message = typeof req.message === 'string' ? req.message.trim() : ''
      try {
        const res = await this.handlers.onRequest?.('elicitation/create', {
          sessionId: sid,
          mode: 'form',
          message: message || title,
          requestedSchema: {
            type: 'object',
            properties: {
              confirmed: {
                type: 'boolean',
                title,
                ...(message ? { description: message } : {}),
                default: false,
              },
            },
            required: ['confirmed'],
          },
        }, id)
        if (res?.action === 'accept' && typeof res.content?.confirmed === 'boolean') {
          sendUiResponse({ confirmed: res.content.confirmed })
        } else {
          sendUiResponse({ cancelled: true })
        }
      } catch {
        sendUiResponse({ cancelled: true })
      }
      return
    }

    if (method === 'input' || method === 'editor') {
      const title = typeof req.title === 'string' && req.title.trim() ? req.title.trim() : 'Input'
      const description = typeof req.placeholder === 'string' && req.placeholder.trim() ? req.placeholder.trim() : undefined
      const defaultValue = typeof req.prefill === 'string' ? req.prefill : undefined
      try {
        const res = await this.handlers.onRequest?.('elicitation/create', {
          sessionId: sid,
          mode: 'form',
          message: title,
          requestedSchema: {
            type: 'object',
            properties: {
              value: {
                type: 'string',
                title,
                ...(description ? { description } : {}),
                ...(defaultValue !== undefined ? { default: defaultValue } : {}),
              },
            },
            required: ['value'],
          },
        }, id)
        if (res?.action === 'accept' && typeof res.content?.value === 'string') {
          sendUiResponse({ value: res.content.value })
        } else {
          sendUiResponse({ cancelled: true })
        }
      } catch {
        sendUiResponse({ cancelled: true })
      }
      return
    }

    sendUiResponse({ cancelled: true })
  }

  buildModelsPayload() {
    const models = Array.isArray(this.models) ? this.models : []
    const nameCounts = new Map()
    for (const model of models) {
      const base = (typeof model?.name === 'string' && model.name.trim()) ? model.name.trim() : (model?.id ?? '')
      if (base) nameCounts.set(base, (nameCounts.get(base) ?? 0) + 1)
    }
    const availableModels = []
    for (const model of models) {
      const canonicalId = piModelId(model)
      if (!canonicalId) continue
      const baseName = (typeof model.name === 'string' && model.name.trim()) ? model.name.trim() : model.id
      const displayName = (nameCounts.get(baseName) ?? 0) > 1 && model.provider ? `${baseName} (${model.provider})` : baseName
      const levels = piSupportedThinkingLevels(model)
      const supportsReasoning = Boolean(model.reasoning) && levels.length > 1
      const defaultEffort = supportsReasoning
        ? (levels.includes('medium') ? 'medium' : levels.find(l => l !== 'off') ?? levels[0])
        : undefined
      const description = [model.provider, model.api].filter(v => typeof v === 'string' && v.trim()).join(' · ')
      const contextWindow = positiveNum(model.contextWindow)
      const maxTokens = positiveNum(model.maxTokens)
      const inputModalities = Array.isArray(model.input)
        ? model.input.filter(v => v === 'text' || v === 'image')
        : ['text']
      availableModels.push({
        modelId: canonicalId,
        name: displayName,
        ...(description ? { description } : {}),
        ...(contextWindow ? { contextWindow } : {}),
        ...(maxTokens ? { maxTokens } : {}),
        ...(inputModalities.length ? { inputModalities } : {}),
        _meta: {
          ...(contextWindow ? { contextWindow, totalContextTokens: contextWindow } : {}),
          supportsReasoningEffort: supportsReasoning,
          ...(supportsReasoning ? {
            reasoningEfforts: levels.map(level => ({ value: level, label: THINKING_LABELS[level] ?? level })),
            ...(defaultEffort ? { reasoningEffort: defaultEffort } : {}),
          } : {}),
          piProvider: model.provider,
          piModelId: model.id,
        },
      })
    }
    const currentModelId = piModelId(this.state?.model) || availableModels[0]?.modelId || ''
    return { currentModelId, availableModels }
  }

  buildModesPayload() {
    return {
      currentModeId: this.mode,
      availableModes: PI_MODES.map(mode => ({ ...mode })),
    }
  }

  buildConfigOptions() {
    const modelsPayload = this.buildModelsPayload()
    const options = []
    if (modelsPayload.availableModels.length > 0) {
      options.push({
        id: 'model',
        name: 'Model',
        category: 'model',
        type: 'select',
        currentValue: modelsPayload.currentModelId,
        options: modelsPayload.availableModels.map(item => ({
          value: item.modelId,
          name: item.name,
          ...(item.description ? { description: item.description } : {}),
        })),
      })
    }
    options.push({
      id: 'mode',
      name: 'Mode',
      category: 'mode',
      type: 'select',
      currentValue: this.mode,
      options: PI_MODES.map(mode => ({
        value: mode.id,
        name: mode.name,
        description: mode.description,
      })),
    })
    const liveLevels = Array.isArray(this.thinkingLevels) && this.thinkingLevels.length > 0
      ? this.thinkingLevels
      : piSupportedThinkingLevels(this.state?.model)
    if (liveLevels.length > 1 || (liveLevels.length === 1 && liveLevels[0] !== 'off')) {
      const currentThought = typeof this.state?.thinkingLevel === 'string' && liveLevels.includes(this.state.thinkingLevel)
        ? this.state.thinkingLevel
        : liveLevels[0]
      options.push({
        id: 'thought_level',
        name: 'Thinking',
        category: 'thought_level',
        type: 'select',
        currentValue: currentThought,
        options: liveLevels.map(level => ({
          value: level,
          name: THINKING_LABELS[level] ?? level,
        })),
      })
    }
    options.push(
      {
        id: 'auto_compaction',
        name: 'Auto compact',
        category: 'session_config',
        type: 'boolean',
        currentValue: Boolean(this.state?.autoCompactionEnabled),
      },
      {
        id: 'auto_retry',
        name: 'Auto retry',
        category: 'session_config',
        type: 'boolean',
        currentValue: Boolean(this.autoRetryEnabled),
      },
      {
        id: 'steering_mode',
        name: 'Steering',
        category: 'session_config',
        type: 'select',
        currentValue: this.state?.steeringMode || 'one-at-a-time',
        options: [
          { value: 'one-at-a-time', name: 'One at a time' },
          { value: 'all', name: 'All' },
        ],
      },
      {
        id: 'follow_up_mode',
        name: 'Follow-up',
        category: 'session_config',
        type: 'select',
        currentValue: this.state?.followUpMode || 'one-at-a-time',
        options: [
          { value: 'one-at-a-time', name: 'One at a time' },
          { value: 'all', name: 'All' },
        ],
      },
    )
    return options
  }

  buildAvailableCommands() {
    const result = []
    const seen = new Set()
    for (const cmd of Array.isArray(this.commands) ? this.commands : []) {
      const name = typeof cmd?.name === 'string' ? cmd.name.trim() : ''
      if (!name || name === '__dsh_bridge' || seen.has(name)) continue
      seen.add(name)
      result.push({
        name,
        description: typeof cmd.description === 'string' ? cmd.description : '',
      })
    }
    for (const syn of SYNTHETIC_COMMANDS) {
      if (seen.has(syn.name)) continue
      seen.add(syn.name)
      result.push({ ...syn })
    }
    return result
  }

  async refreshState(timeoutMs = 15_000) {
    const [stateRes, modelsRes, levelsRes, commandsRes] = await Promise.all([
      this.sendRpc({ type: 'get_state' }, timeoutMs),
      this.sendRpc({ type: 'get_available_models' }, timeoutMs).catch(() => ({ models: this.models })),
      this.sendRpc({ type: 'get_available_thinking_levels' }, timeoutMs).catch(() => ({ levels: this.thinkingLevels })),
      this.sendRpc({ type: 'get_commands' }, timeoutMs).catch(() => ({ commands: this.commands })),
    ])
    this.state = stateRes
    if (stateRes?.sessionId && stateRes?.sessionFile) {
      this.rememberSessionFile(stateRes.sessionId, stateRes.sessionFile)
    }
    if (Array.isArray(modelsRes?.models)) this.models = modelsRes.models
    if (Array.isArray(levelsRes?.levels)) this.thinkingLevels = levelsRes.levels
    if (Array.isArray(commandsRes?.commands)) this.commands = commandsRes.commands
    return stateRes
  }

  get hasBridgeExtension() {
    return Array.isArray(this.commands) && this.commands.some(cmd => cmd?.name === '__dsh_bridge')
  }

  async syncBridge(timeoutMs = 15_000) {
    if (this.ephemeral || !this.hasBridgeExtension) return
    const payload = {
      mode: this.mode,
      systemPromptAppend: this.systemPromptAppend,
      additionalDirectories: this.additionalDirectories,
      mcpServers: this.mcpServers,
    }
    await this.sendRpc({
      type: 'prompt',
      message: `/__dsh_bridge ${JSON.stringify(payload)}`,
    }, timeoutMs)
  }

  resolvePiModel(rawId) {
    const trimmed = typeof rawId === 'string' ? rawId.trim() : ''
    if (!trimmed) return null
    const exact = this.models.find(m => piModelId(m) === trimmed)
    if (exact) return { provider: exact.provider, modelId: exact.id }
    const slash = trimmed.indexOf('/')
    if (slash > 0) {
      return { provider: trimmed.slice(0, slash), modelId: trimmed.slice(slash + 1) }
    }
    const bare = this.models.find(m => m?.id === trimmed)
    if (bare) return { provider: bare.provider, modelId: bare.id }
    return null
  }

  async applyConfigOption(configId, value, timeoutMs = 15_000) {
    switch (configId) {
      case 'model': {
        const resolved = this.resolvePiModel(String(value ?? ''))
        if (!resolved) throw new RpcError(`Unknown Pi model: ${value}`, -32602)
        await this.sendRpc({ type: 'set_model', provider: resolved.provider, modelId: resolved.modelId }, timeoutMs)
        return
      }
      case 'mode': {
        const nextMode = typeof value === 'string' ? value.trim() : ''
        if (!PI_MODE_IDS.has(nextMode)) throw new RpcError(`Unknown Pi mode: ${value}`, -32602)
        this.mode = nextMode
        await this.syncBridge(timeoutMs)
        return
      }
      case 'thought_level': {
        const level = typeof value === 'string' ? value.trim() : ''
        if (!level) throw new RpcError('Invalid thinking level', -32602)
        await this.sendRpc({ type: 'set_thinking_level', level }, timeoutMs)
        return
      }
      case 'auto_compaction': {
        const enabled = value === true || value === 'true' || value === 'on'
        await this.sendRpc({ type: 'set_auto_compaction', enabled }, timeoutMs)
        return
      }
      case 'auto_retry': {
        const enabled = value === true || value === 'true' || value === 'on'
        this.autoRetryEnabled = enabled
        await this.sendRpc({ type: 'set_auto_retry', enabled }, timeoutMs)
        return
      }
      case 'steering_mode': {
        const mode = value === 'all' ? 'all' : 'one-at-a-time'
        await this.sendRpc({ type: 'set_steering_mode', mode }, timeoutMs)
        return
      }
      case 'follow_up_mode': {
        const mode = value === 'all' ? 'all' : 'one-at-a-time'
        await this.sendRpc({ type: 'set_follow_up_mode', mode }, timeoutMs)
        return
      }
      default:
        throw new RpcError(`Unsupported Pi config option: ${configId}`, -32602)
    }
  }

  rememberSessionFile(sessionId, filePath) {
    if (!sessionId || !filePath) return
    this.knownSessionFiles.delete(sessionId)
    this.knownSessionFiles.set(sessionId, filePath)
    while (this.knownSessionFiles.size > MAX_KNOWN_SESSION_FILES) {
      const oldest = this.knownSessionFiles.keys().next().value
      if (oldest === undefined) break
      this.knownSessionFiles.delete(oldest)
    }
  }

  async findSessionFile(sessionId, cwd) {
    if (typeof sessionId !== 'string' || !sessionId.trim()) return null
    const target = sessionId.trim()
    if (this.knownSessionFiles.has(target)) {
      const cached = this.knownSessionFiles.get(target)
      try {
        const st = await stat(cached)
        if (st.isFile()) {
          this.rememberSessionFile(target, cached)
          return cached
        }
        this.knownSessionFiles.delete(target)
      } catch {
        this.knownSessionFiles.delete(target)
      }
    }
    if (target.endsWith('.jsonl')) {
      try {
        const st = await stat(target)
        if (st.isFile()) return target
      } catch {}
    }
    const { primaryDir, sessionsRoot } = resolvePiSessionDirs(cwd || this.cwd, this.args)
    const searchDir = async dirPath => {
      const files = await listJsonlInDir(dirPath)
      const byName = files.find(file => file.includes(target))
      if (byName) return byName
      for (const file of files) {
        const meta = await readSessionFileMeta(file)
        if (meta?.sessionId === target) return file
      }
      return null
    }
    const primaryMatch = await searchDir(primaryDir)
    if (primaryMatch) {
      this.rememberSessionFile(target, primaryMatch)
      return primaryMatch
    }
    let dirs
    try {
      dirs = await readdir(sessionsRoot, { withFileTypes: true })
    } catch {
      return null
    }
    for (const dir of dirs) {
      if (!dir.isDirectory()) continue
      const fullDir = join(sessionsRoot, dir.name)
      if (fullDir === primaryDir) continue
      const match = await searchDir(fullDir)
      if (match) {
        this.rememberSessionFile(target, match)
        return match
      }
    }
    return null
  }

  async listSessions(cwd, cursor) {
    const targetCwd = resolve(cwd || this.cwd)
    const { primaryDir, explicitDir } = resolvePiSessionDirs(targetCwd, this.args)
    const files = await listJsonlInDir(primaryDir)
    const metas = (await Promise.all(files.map(readSessionFileMeta))).filter(Boolean)
    const filtered = explicitDir
      ? metas.filter(item => !item.cwd || resolve(item.cwd) === targetCwd)
      : metas
    filtered.sort((a, b) => b.mtimeMs - a.mtimeMs)
    const offset = Number.isInteger(Number(cursor)) && Number(cursor) > 0 ? Number(cursor) : 0
    const slice = filtered.slice(offset, offset + SESSION_PAGE_SIZE)
    for (const item of slice) this.rememberSessionFile(item.sessionId, item.filePath)
    const nextOffset = offset + slice.length
    return {
      sessions: slice.map(item => ({
        sessionId: item.sessionId,
        cwd: item.cwd || targetCwd,
        title: item.title,
        updatedAt: item.updatedAt,
      })),
      ...(nextOffset < filtered.length ? { nextCursor: String(nextOffset) } : {}),
    }
  }

  async replayMessages(sessionId, timeoutMs = 15_000) {
    const res = await this.sendRpc({ type: 'get_messages' }, timeoutMs)
    const messages = Array.isArray(res?.messages) ? res.messages : []
    const replayToolArgs = new Map()
    for (const msg of messages) {
      if (!msg || typeof msg !== 'object') continue
      if (msg.role === 'user') {
        const text = extractTextFromPiContent(msg.content)
        if (text.trim().startsWith('/__dsh_bridge')) continue
        if (text) {
          this.emitUpdate(sessionId, {
            sessionUpdate: 'user_message_chunk',
            content: { type: 'text', text },
          })
        }
        if (Array.isArray(msg.content)) {
          for (const block of msg.content) {
            if (block?.type === 'image' && typeof block.data === 'string' && typeof block.mimeType === 'string') {
              this.emitUpdate(sessionId, {
                sessionUpdate: 'user_message_chunk',
                content: { type: 'image', data: block.data, mimeType: block.mimeType },
              })
            }
          }
        }
      } else if (msg.role === 'assistant' && Array.isArray(msg.content)) {
        for (const block of msg.content) {
          if (!block || typeof block !== 'object') continue
          if (block.type === 'thinking' && typeof block.thinking === 'string' && block.thinking) {
            this.emitUpdate(sessionId, {
              sessionUpdate: 'agent_thought_chunk',
              content: { type: 'text', text: block.thinking },
            })
          } else if (block.type === 'text' && typeof block.text === 'string' && block.text) {
            this.emitUpdate(sessionId, {
              sessionUpdate: 'agent_message_chunk',
              content: { type: 'text', text: block.text },
            })
          } else if (block.type === 'toolCall' && typeof block.id === 'string' && block.id) {
            const toolName = typeof block.name === 'string' ? block.name : ''
            const args = block.arguments && typeof block.arguments === 'object' ? block.arguments : {}
            replayToolArgs.set(block.id, { toolName, args })
            const locations = toolLocationsFor(toolName, args)
            this.emitUpdate(sessionId, {
              sessionUpdate: 'tool_call',
              toolCallId: block.id,
              name: toolName,
              title: toolTitleFor(toolName, args),
              kind: toolKindFor(toolName),
              status: 'in_progress',
              rawInput: args,
              ...(locations ? { locations } : {}),
            })
          }
        }
      } else if (msg.role === 'toolResult' && typeof msg.toolCallId === 'string' && msg.toolCallId) {
        const info = replayToolArgs.get(msg.toolCallId)
        const toolName = typeof msg.toolName === 'string' ? msg.toolName : info?.toolName ?? ''
        const args = info?.args ?? {}
        const content = mapPiResultContent(msg, toolName, args)
        this.emitUpdate(sessionId, {
          sessionUpdate: 'tool_call_update',
          toolCallId: msg.toolCallId,
          name: toolName,
          status: msg.isError ? 'failed' : 'completed',
          ...(content.length ? { content } : {}),
          rawOutput: { content: msg.content ?? [], details: msg.details ?? null },
        })
      } else if (msg.role === 'bashExecution' && typeof msg.command === 'string') {
        const callId = `pi-bash-replay-${randomUUID().slice(0, 8)}`
        this.emitUpdate(sessionId, {
          sessionUpdate: 'tool_call',
          toolCallId: callId,
          name: 'bash',
          title: `$ ${msg.command.slice(0, 120)}`,
          kind: 'execute',
          status: 'in_progress',
          rawInput: { command: msg.command },
          content: [{ type: 'terminal', terminalId: callId }],
          _meta: { terminal_info: { terminal_id: callId, cwd: this.cwd } },
        })
        const output = typeof msg.output === 'string' ? msg.output : ''
        const exitCode = Number.isInteger(msg.exitCode) ? msg.exitCode : (msg.cancelled ? 130 : 0)
        this.emitUpdate(sessionId, {
          sessionUpdate: 'tool_call_update',
          toolCallId: callId,
          name: 'bash',
          status: exitCode === 0 && !msg.cancelled ? 'completed' : 'failed',
          ...(output ? { content: [{ type: 'content', content: { type: 'text', text: output } }] } : {}),
          rawOutput: { output, exitCode, cancelled: Boolean(msg.cancelled) },
          _meta: {
            ...(output ? { terminal_output_delta: { terminal_id: callId, data: output } } : {}),
            terminal_exit: { terminal_id: callId, exit_code: exitCode },
          },
        })
      }
    }
    await this.notificationTail.catch(() => {})
  }

  async runSyntheticCommand(syn, timeoutMs) {
    const sid = this.sessionId
    const emitText = text => {
      if (!text) return
      this.emitUpdate(sid, {
        sessionUpdate: 'agent_message_chunk',
        content: { type: 'text', text },
      })
    }

    if (syn.kind === 'compact') {
      const compactionId = `pi-compact-${randomUUID().slice(0, 8)}`
      this.activeCompactionId = compactionId
      this.emitUpdate(sid, {
        sessionUpdate: 'compaction_update',
        compactionId,
        status: 'in_progress',
        _meta: { jetbrains: { air: { contextCompaction: { version: 1, trigger: 'manual' } } } },
      })
      try {
        const res = await this.sendRpc({
          type: 'compact',
          ...(syn.arg ? { customInstructions: syn.arg } : {}),
        }, Math.max(timeoutMs || 0, 120_000))
        if (this.activeCompactionId === compactionId) {
          this.activeCompactionId = null
          const preTokens = nonNegInt(res?.tokensBefore)
          const postTokens = nonNegInt(res?.estimatedTokensAfter)
          const summary = typeof res?.summary === 'string' ? res.summary.trim() : ''
          this.emitUpdate(sid, {
            sessionUpdate: 'compaction_update',
            compactionId,
            status: 'completed',
            ...(summary ? { summary: [{ type: 'text', text: summary }] } : {}),
            _meta: {
              jetbrains: {
                air: {
                  contextCompaction: {
                    version: 1,
                    trigger: 'manual',
                    ...(preTokens !== undefined ? { preTokens } : {}),
                    ...(postTokens !== undefined ? { postTokens } : {}),
                  },
                },
              },
            },
          })
        }
        const before = nonNegInt(res?.tokensBefore)
        const after = nonNegInt(res?.estimatedTokensAfter)
        const note = before !== undefined && after !== undefined
          ? `Compacted context from ${before.toLocaleString('en-US')} to ${after.toLocaleString('en-US')} tokens.`
          : 'Context compacted.'
        emitText(note)
        await this.notificationTail.catch(() => {})
        return { stopReason: 'end_turn' }
      } catch (error) {
        if (this.activeCompactionId === compactionId) {
          this.activeCompactionId = null
          this.emitUpdate(sid, {
            sessionUpdate: 'compaction_update',
            compactionId,
            status: 'failed',
            error: error?.message || 'Compaction failed',
            _meta: { jetbrains: { air: { contextCompaction: { version: 1, trigger: 'manual' } } } },
          })
        }
        throw error
      }
    }

    if (syn.kind === 'name') {
      if (!syn.arg) throw new RpcError('Usage: /name <title>', -32602)
      await this.sendRpc({ type: 'set_session_name', name: syn.arg }, timeoutMs || 15_000)
      if (this.state) this.state.sessionName = syn.arg
      this.emitUpdate(sid, { sessionUpdate: 'session_info_update', title: syn.arg })
      emitText(`Session renamed to **${syn.arg}**.`)
      await this.notificationTail.catch(() => {})
      return { stopReason: 'end_turn' }
    }

    if (syn.kind === 'stats') {
      const stats = await this.sendRpc({ type: 'get_session_stats' }, timeoutMs || 15_000)
      if (stats?.contextUsage && typeof stats.contextUsage.tokens === 'number' && typeof stats.contextUsage.contextWindow === 'number' && stats.contextUsage.contextWindow > 0) {
        const canonicalModelId = piModelId(this.state?.model)
        this.emitUpdate(sid, {
          sessionUpdate: 'usage_update',
          used: Math.round(stats.contextUsage.tokens),
          size: Math.round(stats.contextUsage.contextWindow),
          ...(typeof stats.cost === 'number' && Number.isFinite(stats.cost) && stats.cost >= 0 ? { cost: { amount: stats.cost, currency: 'USD' } } : {}),
          ...(canonicalModelId ? { _meta: { '_claude/model': canonicalModelId } } : {}),
        })
      }
      emitText(formatStatsMarkdown(stats))
      await this.notificationTail.catch(() => {})
      return { stopReason: 'end_turn' }
    }

    if (syn.kind === 'export') {
      const res = await this.sendRpc({
        type: 'export_html',
        ...(syn.arg ? { outputPath: syn.arg } : {}),
      }, timeoutMs || 30_000)
      emitText(res?.path ? `Exported session to \`${res.path}\`.` : 'Session exported.')
      await this.notificationTail.catch(() => {})
      return { stopReason: 'end_turn' }
    }

    if (syn.kind === 'bash') {
      const toolCallId = `pi-bash-${randomUUID().slice(0, 8)}`
      this.emitUpdate(sid, {
        sessionUpdate: 'tool_call',
        toolCallId,
        name: 'bash',
        title: `$ ${syn.command.slice(0, 120)}`,
        kind: 'execute',
        status: 'in_progress',
        rawInput: { command: syn.command },
        content: [{ type: 'terminal', terminalId: toolCallId }],
        _meta: { terminal_info: { terminal_id: toolCallId, cwd: this.cwd } },
      })
      const bashTracker = { toolCallId, rpcId: '', streamedLen: 0 }
      this.activeBash = bashTracker
      try {
        const res = await this.sendRpc({
          type: 'bash',
          command: syn.command,
          ...(syn.excludeFromContext ? { excludeFromContext: true } : {}),
        }, timeoutMs || 0, assignedId => { bashTracker.rpcId = assignedId })
        const output = typeof res?.output === 'string' ? res.output : ''
        const remaining = output.length > bashTracker.streamedLen ? output.slice(bashTracker.streamedLen) : ''
        const exitCode = Number.isInteger(res?.exitCode) ? res.exitCode : (res?.cancelled ? 130 : 0)
        const cancelled = Boolean(res?.cancelled)
        this.emitUpdate(sid, {
          sessionUpdate: 'tool_call_update',
          toolCallId,
          name: 'bash',
          status: !cancelled && exitCode === 0 ? 'completed' : 'failed',
          ...(output ? { content: [{ type: 'content', content: { type: 'text', text: output } }] } : {}),
          rawOutput: res ?? null,
          _meta: {
            ...(remaining ? { terminal_output_delta: { terminal_id: toolCallId, data: remaining } } : {}),
            terminal_exit: { terminal_id: toolCallId, exit_code: exitCode },
          },
        })
        await this.notificationTail.catch(() => {})
        return { stopReason: cancelled ? 'cancelled' : 'end_turn' }
      } finally {
        if (this.activeBash === bashTracker) this.activeBash = null
      }
    }

    return null
  }

  async request(method, params = {}, timeoutMs = 30_000) {
    if (this.closed) throw new Error('Pi RPC connection is closed')
    switch (method) {
      case 'initialize': {
        const [, version] = await Promise.all([
          this.refreshState(timeoutMs),
          readPiPackageVersion(this.command),
        ])
        return {
          protocolVersion: 1,
          agentInfo: { name: 'pi', title: 'Pi', ...(version ? { version } : {}) },
          agentCapabilities: {
            loadSession: true,
            promptCapabilities: { image: true, embeddedContext: true },
            mcpCapabilities: { http: true },
            sessionCapabilities: {
              list: {},
              resume: {},
              fork: {},
              options: {},
              additionalDirectories: {},
            },
            _meta: {
              piRpc: {
                supported: true,
                systemPrompt: { append: true },
              },
            },
          },
          _meta: {
            steering: { supported: true },
            piRpc: { supported: true },
            availableCommands: this.buildAvailableCommands(),
          },
        }
      }

      case 'session/list': {
        return this.listSessions(params.cwd || this.cwd, params.cursor)
      }

      case 'session/new':
      case 'session/resume':
      case 'session/load': {
        const isOpenExisting = method === 'session/resume' || method === 'session/load'
        if (isOpenExisting) {
          const filePath = await this.findSessionFile(params.sessionId, params.cwd || this.cwd)
          if (!filePath) throw new RpcError(`Pi session not found: ${params.sessionId}`, -32602)
          const switched = await this.sendRpc({ type: 'switch_session', sessionPath: filePath }, timeoutMs)
          if (switched?.cancelled) throw new RpcError('Pi session switch was cancelled', -32603)
        } else if ((this.state?.messageCount ?? 0) > 0) {
          const created = await this.sendRpc({ type: 'new_session' }, timeoutMs)
          if (created?.cancelled) throw new RpcError('Pi new session was cancelled', -32603)
        }

        const initialConfigs = Array.isArray(params.configOptions) ? params.configOptions : []
        const modeEntry = initialConfigs.find(entry => entry?.configId === 'mode' && typeof entry.value === 'string')
        if (modeEntry && PI_MODE_IDS.has(modeEntry.value.trim())) {
          this.mode = modeEntry.value.trim()
        } else if (!isOpenExisting) {
          this.mode = 'default'
        }
        const sysAppend = params._meta?.piRpc?.systemPrompt?.append
        this.systemPromptAppend = typeof sysAppend === 'string' ? sysAppend.trim() : ''
        this.additionalDirectories = Array.isArray(params.additionalDirectories)
          ? params.additionalDirectories.filter(dir => typeof dir === 'string' && dir.trim()).map(dir => dir.trim())
          : []
        this.mcpServers = convertAcpMcpServers(params.mcpServers)

        await this.syncBridge(timeoutMs)

        for (const entry of initialConfigs) {
          if (!entry || typeof entry.configId !== 'string' || entry.configId === 'mode') continue
          try {
            await this.applyConfigOption(entry.configId, entry.value, timeoutMs)
          } catch {}
        }

        await this.refreshState(timeoutMs)
        const stats = await this.sendRpc({ type: 'get_session_stats' }, 5_000).catch(() => null)
        const sid = this.sessionId

        this.emitUpdate(sid, {
          sessionUpdate: 'available_commands_update',
          availableCommands: this.buildAvailableCommands(),
        })

        if (method === 'session/load') {
          await this.replayMessages(sid, timeoutMs)
        }

        if (stats?.contextUsage && typeof stats.contextUsage.tokens === 'number' && stats.contextUsage.tokens > 0 && typeof stats.contextUsage.contextWindow === 'number' && stats.contextUsage.contextWindow > 0) {
          const canonicalModelId = piModelId(this.state?.model)
          this.emitUpdate(sid, {
            sessionUpdate: 'usage_update',
            used: Math.round(stats.contextUsage.tokens),
            size: Math.round(stats.contextUsage.contextWindow),
            ...(typeof stats.cost === 'number' && Number.isFinite(stats.cost) && stats.cost >= 0 ? { cost: { amount: stats.cost, currency: 'USD' } } : {}),
            ...(canonicalModelId ? { _meta: { '_claude/model': canonicalModelId } } : {}),
          })
        }

        await this.notificationTail.catch(() => {})
        return {
          sessionId: sid,
          modes: this.buildModesPayload(),
          models: this.buildModelsPayload(),
          configOptions: this.buildConfigOptions(),
          _meta: {
            piRpc: {
              sessionFile: this.state?.sessionFile ?? null,
            },
          },
        }
      }

      case 'session/fork': {
        const filePath = await this.findSessionFile(params.sessionId, params.cwd || this.cwd)
        if (!filePath) throw new RpcError(`Pi session not found: ${params.sessionId}`, -32602)
        const switched = await this.sendRpc({ type: 'switch_session', sessionPath: filePath }, timeoutMs)
        if (switched?.cancelled) throw new RpcError('Pi session switch was cancelled', -32603)
        const cloned = await this.sendRpc({ type: 'clone' }, timeoutMs)
        if (cloned?.cancelled) throw new RpcError('Pi session clone was cancelled', -32603)
        const newState = await this.refreshState(timeoutMs)
        return { sessionId: newState.sessionId }
      }

      case 'session/set_model': {
        await this.applyConfigOption('model', params.modelId, timeoutMs)
        await this.refreshState(timeoutMs)
        const configOptions = this.buildConfigOptions()
        const models = this.buildModelsPayload()
        this.emitUpdate(this.sessionId, {
          sessionUpdate: 'config_option_update',
          configOptions,
        })
        return { models, configOptions }
      }

      case 'session/set_mode': {
        await this.applyConfigOption('mode', params.modeId, timeoutMs)
        const modes = this.buildModesPayload()
        const configOptions = this.buildConfigOptions()
        this.emitUpdate(this.sessionId, {
          sessionUpdate: 'current_mode_update',
          currentModeId: this.mode,
        })
        this.emitUpdate(this.sessionId, {
          sessionUpdate: 'config_option_update',
          configOptions,
        })
        return { modes, configOptions }
      }

      case 'session/set_config_option': {
        await this.applyConfigOption(params.configId, params.value, timeoutMs)
        await this.refreshState(timeoutMs)
        const configOptions = this.buildConfigOptions()
        const modes = this.buildModesPayload()
        const models = this.buildModelsPayload()
        if (params.configId === 'mode') {
          this.emitUpdate(this.sessionId, {
            sessionUpdate: 'current_mode_update',
            currentModeId: this.mode,
          })
        }
        return { configOptions, modes, models }
      }

      case '_session/steering': {
        const { message, images } = convertPromptBlocks(params.prompt)
        if (!message.trim() && !images.length) return { ok: true }
        const res = await this.sendRpc({
          type: 'steer',
          message,
          ...(images.length ? { images } : {}),
        }, timeoutMs)
        return { ok: true, disposition: res?.disposition ?? 'queued' }
      }

      case 'session/prompt': {
        const { message, lastText, images } = convertPromptBlocks(params.prompt)
        const synthetic = parseSyntheticCommand(message, images) ?? parseSyntheticCommand(lastText, images)
        if (synthetic) {
          return this.runSyntheticCommand(synthetic, timeoutMs)
        }
        let outboundMessage = message
        if (images.length === 0 && typeof lastText === 'string' && lastText.trim().startsWith('/')) {
          const cmdName = /^\/([^\s]+)/u.exec(lastText.trim())?.[1]
          if (cmdName && this.commands.some(cmd => cmd?.name === cmdName && cmd.source === 'extension')) {
            outboundMessage = lastText.trim()
          }
        }
        let resolveTurn
        let rejectTurn
        const turnPromise = new Promise((res, rej) => {
          resolveTurn = res
          rejectTurn = rej
        })
        turnPromise.catch(() => {})
        const turn = {
          resolve: resolveTurn,
          reject: rejectTurn,
          canceling: false,
          aborted: false,
          errorMessage: null,
          hasUsage: false,
          usage: {
            inputTokens: 0,
            outputTokens: 0,
            cachedReadTokens: 0,
            cachedWriteTokens: 0,
            totalTokens: 0,
          },
        }
        this.activeTurn = turn
        let promptRes
        try {
          promptRes = await this.sendRpc({
            type: 'prompt',
            message: outboundMessage,
            ...(images.length ? { images } : {}),
          }, 30_000)
        } catch (error) {
          if (this.activeTurn === turn) this.activeTurn = null
          throw error
        }
        if (promptRes?.disposition === 'handled') {
          if (this.activeTurn === turn) this.activeTurn = null
          await this.notificationTail.catch(() => {})
          return { stopReason: 'end_turn' }
        }
        return turnPromise
      }

      default:
        throw new RpcError(`Unsupported ACP method on Pi RPC: ${method}`, -32601)
    }
  }

  notify(method) {
    if (this.closed) return
    if (method === 'session/cancel') {
      if (this.activeTurn) this.activeTurn.canceling = true
      for (const type of ['clear_queue', 'abort_retry', 'abort_bash', 'abort']) {
        this.sendRpc({ type }, 5_000).catch(() => {})
      }
    }
  }

  fail(error) {
    if (this.closed) return
    this.closed = true
    this.buffer = ''
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer)
      pending.reject(error)
    }
    this.pending.clear()
    if (this.activeTurn) {
      const turn = this.activeTurn
      this.activeTurn = null
      turn.reject(error)
    }
    this.activeBash = null
    this.toolTrack.clear()
    this.knownSessionFiles.clear()
    if (!this.stopping) {
      safeEnd(this.child.stdin)
      safeTerminate(this.child)
      try { this.handlers.onExit?.(error) } catch {}
    }
  }

  async stop() {
    if (this.stopPromise) return this.stopPromise
    this.stopping = true
    this.knownSessionFiles.clear()
    this.stopPromise = (async () => {
      safeEnd(this.child.stdin)
      this.fail(new Error('Pi RPC connection disconnected'))
      if (typeof this.child.waitForExit === 'function') {
        const exited = await waitWithTimeout(signal => this.child.waitForExit(signal), this.graceExitMs)
        if (!exited) safeTerminate(this.child)
        const terminated = exited || await waitWithTimeout(signal => this.child.waitForExit(signal), this.terminateWaitMs)
        if (!terminated) safeTerminate(this.child)
      } else {
        safeTerminate(this.child)
      }
      await awaitBounded(this.done, this.terminateWaitMs)
      await this.notificationTail.catch(() => {})
    })()
    return this.stopPromise
  }
}
