#!/usr/bin/env node
import { realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { Agent as HttpAgent, request as httpRequest } from 'node:http'
import { Agent as HttpsAgent, request as httpsRequest } from 'node:https'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { getDshHomeDir } from './dsh-fs.js'
import { HOST_TOOLS_SERVER_NAME, MCP_META_KEYS, isModernMcpProtocolVersion } from './mcp-bridge.js'

const SAFE_HEADER_VALUE_RE = /^[\x21-\x7e]+$/u
const SAFE_ASCII_TEXT_RE = /^[\x20-\x7e]+$/u
const IGNORED_OUTPUT_ERROR_CODES = new Set(['EPIPE', 'ERR_STREAM_DESTROYED', 'ERR_STREAM_WRITE_AFTER_END', 'ECONNRESET'])
const RETRYABLE_CONNECTION_ERROR_CODES = new Set(['ECONNREFUSED', 'ECONNRESET', 'EPIPE'])
const MAX_MESSAGE_BYTES = 16 * 1024 * 1024
const DEFAULT_REQUEST_TIMEOUT_MS = 120_000
const SHUTDOWN_GRACE_MS = 10_000
const httpAgent = new HttpAgent({ keepAlive: true, maxSockets: 16 })
const httpsAgent = new HttpsAgent({ keepAlive: true, maxSockets: 16 })
let activeDirectBridges = 0
function destroyKeepAliveAgents() {
  try { httpAgent.destroy() } catch {}
  try { httpsAgent.destroy() } catch {}
}
process.once('exit', destroyKeepAliveAgents)
export const DEFAULT_DISCOVERY_SERVER = HOST_TOOLS_SERVER_NAME

function safeHeaderValue(value) {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed && SAFE_HEADER_VALUE_RE.test(trimmed) ? trimmed : undefined
}

function safeAsciiHeaderValue(value) {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed && SAFE_ASCII_TEXT_RE.test(trimmed) ? trimmed : undefined
}

export function defaultBridgeFilePath() {
  return join(getDshHomeDir(), 'run', 'mcp-bridge.json')
}

function formatBridgePathForMessage(bridgeFile) {
  const customHome = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim()
  if (!customHome && resolve(bridgeFile) === defaultBridgeFilePath()) {
    return '~/.dsh/run/mcp-bridge.json'
  }
  return bridgeFile
}

export function parseCliArgs(argv = process.argv.slice(2)) {
  const result = {
    server: undefined,
    preset: undefined,
    cwd: undefined,
    bridgeFile: undefined,
    hasDiscoveryFlags: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    let flag = arg
    let inlineValue
    const eqAt = arg.indexOf('=')
    if (arg.startsWith('--') && eqAt !== -1) {
      flag = arg.slice(0, eqAt)
      inlineValue = arg.slice(eqAt + 1)
    }
    const readValue = () => {
      if (inlineValue !== undefined) return inlineValue
      if (i + 1 < argv.length) return argv[++i]
      return ''
    }
    if (flag === '--server') {
      result.server = readValue().trim() || undefined
      result.hasDiscoveryFlags = true
    } else if (flag === '--preset') {
      result.preset = readValue().trim() || undefined
      result.hasDiscoveryFlags = true
    } else if (flag === '--cwd') {
      result.cwd = readValue().trim() || undefined
      result.hasDiscoveryFlags = true
    } else if (flag === '--bridge-file') {
      result.bridgeFile = readValue().trim() || undefined
      result.hasDiscoveryFlags = true
    }
  }
  return result
}

function isRetryableConnectionError(error) {
  const seen = new Set()
  const stack = [error]
  while (stack.length) {
    const current = stack.pop()
    if (!current || typeof current !== 'object' || seen.has(current)) continue
    seen.add(current)
    if (typeof current.code === 'string' && RETRYABLE_CONNECTION_ERROR_CODES.has(current.code)) return true
    if (current.cause) stack.push(current.cause)
    if (Array.isArray(current.errors)) {
      for (const nested of current.errors) stack.push(nested)
    }
  }
  return false
}

async function readBridgeDescriptor(bridgeFile, server) {
  const displayPath = formatBridgePathForMessage(bridgeFile)
  let raw
  try {
    raw = await readFile(bridgeFile, 'utf8')
  } catch {
    return {
      ok: false,
      message: `DSH Host is not running (Start DSH Host first; expected ${displayPath})`,
    }
  }
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {
      ok: false,
      message: `Invalid DSH MCP bridge descriptor at ${displayPath} (Start DSH Host first; expected ${displayPath})`,
    }
  }
  const baseUrl = typeof parsed?.url === 'string' ? parsed.url.trim().replace(/\/+$/u, '') : ''
  const token = typeof parsed?.token === 'string' ? parsed.token.trim() : ''
  if (!baseUrl || !token) {
    return {
      ok: false,
      message: `Incomplete DSH MCP bridge descriptor at ${displayPath} (Start DSH Host first; expected ${displayPath})`,
    }
  }
  return {
    ok: true,
    url: `${baseUrl}/${encodeURIComponent(server)}`,
    token,
  }
}

function extractMcpNameHeader(parsed) {
  if (!parsed || typeof parsed !== 'object') return undefined
  const params = parsed.params
  if (!params || typeof params !== 'object') return undefined
  let candidate
  if (parsed.method === 'tools/call' || parsed.method === 'prompts/get') candidate = params.name
  else if (parsed.method === 'resources/read') candidate = params.uri
  else if (parsed.method === 'tasks/get' || parsed.method === 'tasks/update' || parsed.method === 'tasks/cancel') candidate = params.taskId
  if (typeof candidate !== 'string') return undefined
  const trimmed = candidate.trim()
  return trimmed && SAFE_ASCII_TEXT_RE.test(trimmed) ? trimmed : undefined
}

export function buildForwardHeaders(parsed, { token, protocolVersion, sessionId, preset, cwd } = {}) {
  const headers = {
    'content-type': 'application/json',
    accept: 'application/json',
    authorization: `Bearer ${token}`,
  }
  const method = safeHeaderValue(parsed?.method)
  if (method) headers['Mcp-Method'] = method
  const rawEnvelopeVersion = parsed?.params?._meta?.[MCP_META_KEYS.protocolVersion]
  const envelopeVersion = safeHeaderValue(rawEnvelopeVersion)
  const effectiveVersion = envelopeVersion ?? (method !== 'initialize' ? safeHeaderValue(protocolVersion) : undefined)
  if (effectiveVersion) headers['MCP-Protocol-Version'] = effectiveVersion
  if (isModernMcpProtocolVersion(effectiveVersion)) {
    const mcpName = extractMcpNameHeader(parsed)
    if (mcpName) headers['Mcp-Name'] = mcpName
  }
  const safeSession = safeHeaderValue(sessionId)
  if (safeSession) headers['Mcp-Session-Id'] = safeSession
  const safePreset = safeAsciiHeaderValue(preset)
  if (safePreset) headers['X-DSH-Preset'] = safePreset
  const safeCwd = safeAsciiHeaderValue(cwd)
  if (safeCwd) headers['X-DSH-Cwd'] = safeCwd
  return headers
}

function directFetch(rawUrl, { method = 'POST', headers = {}, body = '', signal, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS } = {}) {
  const target = new URL(rawUrl)
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return Promise.reject(new Error(`Unsupported MCP bridge protocol: ${target.protocol}`))
  }
  const isHttps = target.protocol === 'https:'
  const send = isHttps ? httpsRequest : httpRequest
  const agent = isHttps ? httpsAgent : httpAgent
  const payload = typeof body === 'string'
    ? Buffer.from(body, 'utf8')
    : Buffer.isBuffer(body)
      ? body
      : Buffer.from(String(body ?? ''), 'utf8')
  const reqHeaders = {
    'accept-encoding': 'identity',
    'content-length': String(payload.byteLength),
    ...headers,
  }
  return new Promise((resolvePromise, rejectPromise) => {
    let settled = false
    const done = (fn, value) => {
      if (settled) return
      settled = true
      fn(value)
    }
    const req = send(target, { method, headers: reqHeaders, agent, signal }, res => {
      const chunks = []
      let totalBytes = 0
      res.on('data', chunk => {
        totalBytes += chunk.length
        if (totalBytes > MAX_MESSAGE_BYTES) {
          const err = new Error('MCP bridge response exceeds 16 MiB')
          req.destroy(err)
          done(rejectPromise, err)
          return
        }
        chunks.push(chunk)
      })
      res.on('error', err => done(rejectPromise, err))
      res.on('close', () => {
        if (!res.complete) done(rejectPromise, new Error('MCP bridge response closed prematurely'))
      })
      res.on('end', () => {
        const textBody = Buffer.concat(chunks).toString('utf8')
        const status = res.statusCode ?? 0
        const responseHeaders = res.headers ?? {}
        done(resolvePromise, {
          ok: status >= 200 && status < 300,
          status,
          headers: {
            get(name) {
              const value = responseHeaders[String(name).toLowerCase()]
              return Array.isArray(value) ? value.join(', ') : (value ?? null)
            },
          },
          async text() {
            return textBody
          },
        })
      })
    })
    if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
      req.setTimeout(timeoutMs, () => {
        const err = new Error(`MCP bridge request timed out after ${timeoutMs}ms`)
        req.destroy(err)
        done(rejectPromise, err)
      })
    }
    req.on('error', err => done(rejectPromise, err))
    req.end(payload)
  })
}

function formatBridgeError(error) {
  const base = error?.message || error?.errors?.[0]?.message || String(error)
  const cause = error?.cause
  if (cause && cause !== error) {
    const detail = cause?.message || cause?.errors?.[0]?.message || (typeof cause === 'string' ? cause : '')
    if (detail && !base.includes(detail)) return `${base}: ${detail}`
    if (cause?.code && !base.includes(cause.code)) return `${base} (${cause.code})`
  }
  return base
}

export function createStdioBridge({
  url,
  token,
  bridgeFile,
  server = DEFAULT_DISCOVERY_SERVER,
  preset,
  cwd,
  input = process.stdin,
  output = process.stdout,
  stderr = process.stderr,
  fetchImpl = directFetch,
  onExit = code => { process.exit(code) },
} = {}) {
  const discoveryMode = !url || !token
  const resolvedBridgeFile = bridgeFile ? resolve(bridgeFile) : defaultBridgeFilePath()
  const resolvedServer = typeof server === 'string' && server.trim() ? server.trim() : DEFAULT_DISCOVERY_SERVER
  const resolvedCwd = cwd ?? (discoveryMode ? process.cwd() : undefined)
  let inFlight = 0
  let pendingWrites = 0
  let inputEnded = false
  let outputClosed = false
  let exited = false
  let protocolVersion
  let sessionId
  let discoveredTarget = null
  let refreshPromise = null
  let shutdownTimer = null
  const activeControllers = new Set()
  const usesDirectAgent = fetchImpl === directFetch
  if (usesDirectAgent) activeDirectBridges += 1

  const loadDescriptor = () => {
    if (!refreshPromise) {
      refreshPromise = readBridgeDescriptor(resolvedBridgeFile, resolvedServer).finally(() => {
        refreshPromise = null
      })
    }
    return refreshPromise
  }

  const finish = code => {
    if (exited) return
    exited = true
    if (shutdownTimer !== null) {
      clearTimeout(shutdownTimer)
      shutdownTimer = null
    }
    if (usesDirectAgent) {
      activeDirectBridges = Math.max(0, activeDirectBridges - 1)
      if (activeDirectBridges === 0) destroyKeepAliveAgents()
    }
    onExit(code)
  }

  const abortAll = () => {
    for (const controller of activeControllers) {
      try { controller.abort() } catch {}
    }
    activeControllers.clear()
  }

  const maybeExit = () => {
    if (outputClosed) {
      finish(0)
      return
    }
    if (inputEnded && inFlight === 0 && pendingWrites === 0) {
      finish(0)
    }
  }

  const handleOutputError = error => {
    outputClosed = true
    abortAll()
    try { rl.close() } catch {}
    const code = !error || !error.code || IGNORED_OUTPUT_ERROR_CODES.has(error.code) ? 0 : 1
    finish(code)
  }

  const writeLine = line => {
    if (outputClosed || !output || output.destroyed || output.writableEnded) {
      outputClosed = true
      maybeExit()
      return
    }
    pendingWrites++
    let settled = false
    const onWritten = error => {
      if (settled) return
      settled = true
      pendingWrites--
      if (error) {
        handleOutputError(error)
        return
      }
      maybeExit()
    }
    try {
      output.write(line, onWritten)
    } catch (error) {
      onWritten(error)
    }
  }

  const writeMessage = payload => {
    writeLine(`${JSON.stringify(payload)}\n`)
  }

  output?.on?.('error', handleOutputError)
  output?.on?.('close', () => {
    outputClosed = true
    abortAll()
    try { rl.close() } catch {}
    maybeExit()
  })
  stderr?.on?.('error', () => {})
  input?.on?.('error', () => {
    inputEnded = true
    maybeExit()
  })

  const sendRequest = (target, parsed, rawLine, signal) => fetchImpl(target.url, {
    method: 'POST',
    headers: buildForwardHeaders(parsed, {
      token: target.token,
      protocolVersion,
      sessionId,
      preset,
      cwd: resolvedCwd,
    }),
    body: rawLine,
    signal,
  })

  const forward = async rawLine => {
    if (outputClosed) return
    let parsed
    try {
      parsed = JSON.parse(rawLine)
    } catch {
      writeMessage({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
      return
    }
    const hasId = Boolean(parsed && typeof parsed === 'object' && Object.hasOwn(parsed, 'id'))
    const controller = new AbortController()
    activeControllers.add(controller)
    let activeTarget = null
    try {
      let target = discoveryMode ? discoveredTarget : { url, token }
      if (discoveryMode && !target) {
        const loaded = await loadDescriptor()
        if (!loaded.ok) {
          if (hasId) {
            writeMessage({ jsonrpc: '2.0', id: parsed.id, error: { code: -32603, message: loaded.message } })
          }
          return
        }
        discoveredTarget = loaded
        target = loaded
      }
      activeTarget = target

      let response
      try {
        response = await sendRequest(target, parsed, rawLine, controller.signal)
      } catch (error) {
        if (!discoveryMode || !isRetryableConnectionError(error) || outputClosed || controller.signal.aborted) {
          throw error
        }
        const refreshed = await loadDescriptor()
        if (!refreshed.ok) {
          if (discoveredTarget === target) discoveredTarget = null
          if (hasId) {
            writeMessage({ jsonrpc: '2.0', id: parsed.id, error: { code: -32603, message: refreshed.message } })
          }
          return
        }
        if (refreshed.url === target.url && refreshed.token === target.token) {
          if (discoveredTarget === target) discoveredTarget = null
          if (hasId) {
            const displayPath = formatBridgePathForMessage(resolvedBridgeFile)
            writeMessage({
              jsonrpc: '2.0',
              id: parsed.id,
              error: {
                code: -32603,
                message: `DSH Host is not running (Start DSH Host first; expected ${displayPath}): ${formatBridgeError(error)}`,
              },
            })
          }
          return
        }
        discoveredTarget = refreshed
        activeTarget = refreshed
        sessionId = undefined
        try {
          response = await sendRequest(refreshed, parsed, rawLine, controller.signal)
        } catch (retryError) {
          if (isRetryableConnectionError(retryError) && discoveredTarget === refreshed) discoveredTarget = null
          throw retryError
        }
      }

      let prefetchedText = null
      if (discoveryMode && response.status === 401) {
        prefetchedText = await response.text().catch(() => '')
        const failedTarget = activeTarget
        const refreshed = await loadDescriptor()
        if (!refreshed.ok) {
          if (discoveredTarget === failedTarget) discoveredTarget = null
          if (hasId) {
            writeMessage({ jsonrpc: '2.0', id: parsed.id, error: { code: -32603, message: refreshed.message } })
          }
          return
        }
        if (failedTarget && refreshed.url === failedTarget.url && refreshed.token === failedTarget.token) {
          if (discoveredTarget === failedTarget) discoveredTarget = null
        } else {
          discoveredTarget = refreshed
          activeTarget = refreshed
          sessionId = undefined
          prefetchedText = null
          response = await sendRequest(refreshed, parsed, rawLine, controller.signal)
        }
      }

      const headerSession = safeHeaderValue(response.headers?.get?.('mcp-session-id'))
      if (headerSession) sessionId = headerSession
      const headerVersion = safeHeaderValue(response.headers?.get?.('mcp-protocol-version'))
      const text = prefetchedText !== null ? prefetchedText : await response.text()
      if (outputClosed) return
      if (!hasId) return
      if (!response.ok) {
        let message = `HTTP ${response.status}`
        try {
          const body = JSON.parse(text)
          if (body?.error?.message) {
            writeMessage({
              jsonrpc: '2.0',
              ...body,
              id: body.id ?? parsed.id,
            })
            return
          }
          if (typeof body?.message === 'string') message = body.message
        } catch {}
        writeMessage({ jsonrpc: '2.0', id: parsed.id, error: { code: -32603, message } })
        return
      }
      const trimmed = text.trim()
      if (!trimmed) return
      if (parsed.method === 'initialize') {
        try {
          const body = JSON.parse(trimmed)
          const negotiated = safeHeaderValue(body?.result?.protocolVersion) ?? headerVersion
          if (negotiated) protocolVersion = negotiated
        } catch {}
      } else if (headerVersion && !protocolVersion) {
        protocolVersion = headerVersion
      }
      writeLine(`${trimmed}\n`)
    } catch (error) {
      if (discoveryMode && isRetryableConnectionError(error) && activeTarget && discoveredTarget === activeTarget) {
        discoveredTarget = null
      }
      if (outputClosed || controller.signal.aborted) return
      if (hasId) {
        const message = discoveryMode && isRetryableConnectionError(error)
          ? `DSH Host is not running (Start DSH Host first; expected ${formatBridgePathForMessage(resolvedBridgeFile)}): ${formatBridgeError(error)}`
          : formatBridgeError(error)
        writeMessage({
          jsonrpc: '2.0',
          id: parsed.id,
          error: { code: -32603, message },
        })
      }
    } finally {
      activeControllers.delete(controller)
    }
  }

  const rl = createInterface({ input, crlfDelay: Infinity })
  rl.on('line', line => {
    if (outputClosed) return
    if (line.length > MAX_MESSAGE_BYTES || (line.length * 3 > MAX_MESSAGE_BYTES && Buffer.byteLength(line) > MAX_MESSAGE_BYTES)) {
      writeMessage({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request exceeds 16 MiB' } })
      return
    }
    const trimmed = line.trim()
    if (!trimmed) return
    inFlight++
    void forward(trimmed).finally(() => {
      inFlight--
      maybeExit()
    })
  })
  rl.on('close', () => {
    inputEnded = true
    maybeExit()
    if (!exited && inFlight > 0 && shutdownTimer === null) {
      shutdownTimer = setTimeout(() => {
        shutdownTimer = null
        abortAll()
        finish(0)
      }, SHUTDOWN_GRACE_MS)
      shutdownTimer.unref?.()
    }
  })

  return {
    rl,
    close() {
      inputEnded = true
      abortAll()
      try { rl.close() } catch {}
      maybeExit()
    },
    getState() {
      return { protocolVersion, sessionId, inFlight, inputEnded, outputClosed }
    },
  }
}

function isMainModule() {
  if (!process.argv[1]) return false
  const selfPath = fileURLToPath(import.meta.url)
  try {
    return realpathSync(selfPath) === realpathSync(process.argv[1])
  } catch {
    return resolve(selfPath) === resolve(process.argv[1])
  }
}

if (isMainModule()) {
  const cli = parseCliArgs(process.argv.slice(2))
  const url = process.env.DSH_ACP_MCP_URL
  const token = process.env.DSH_ACP_MCP_TOKEN
  if (!cli.hasDiscoveryFlags && url && token) {
    createStdioBridge({ url, token })
  } else if (!cli.hasDiscoveryFlags && (url || token)) {
    try {
      process.stderr.write('dsh-acp-workbench MCP stdio bridge requires both DSH_ACP_MCP_URL and DSH_ACP_MCP_TOKEN\n')
    } catch {}
    process.exit(1)
  } else {
    createStdioBridge({
      bridgeFile: cli.bridgeFile,
      server: cli.server ?? DEFAULT_DISCOVERY_SERVER,
      preset: cli.preset,
      cwd: cli.cwd ?? process.cwd(),
    })
  }
}
