import { randomBytes } from 'node:crypto'
import { acpToolNameOf, extractToolStartInput } from './adapters.js'
import { pairAnswersToQuestions, stripRecommendedLabel } from './forms.js'

const MAX_TOOL_NAME = 64
const MAX_READ_LINES = 5000
const TERMINAL_STATUS = new Set(['completed', 'failed', 'cancelled', 'canceled'])
const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif'])
const AGENT_NAME_RE = /^[a-z][a-z0-9-]{0,31}$/u

export function decodeByteText(value) {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && value.length > 0 && value.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255)) {
    return Buffer.from(value).toString('utf8')
  }
  return undefined
}

function slugAgentName(raw) {
  if (typeof raw !== 'string') return ''
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .replace(/^[0-9-]+/u, '')
    .slice(0, 32)
    .replace(/-+$/gu, '')
  return slug && slug !== 'lead' && AGENT_NAME_RE.test(slug) ? slug : ''
}

export function allocateSubagentName(candidates, usedNames) {
  const used = usedNames instanceof Set ? usedNames : new Set()
  const base = (Array.isArray(candidates) ? candidates : [candidates])
    .map(slugAgentName)
    .find(Boolean)
  if (base && !used.has(base)) {
    used.add(base)
    return base
  }
  const prefix = base || 'agent'
  let ordinal = base ? 2 : 1
  while (true) {
    const suffix = `-${ordinal}`
    const candidate = `${prefix.slice(0, 32 - suffix.length).replace(/-+$/u, '') || 'agent'}${suffix}`
    if (AGENT_NAME_RE.test(candidate) && candidate !== 'lead' && !used.has(candidate)) {
      used.add(candidate)
      return candidate
    }
    ordinal++
  }
}

const firstText = (...values) => values.find(value => typeof value === 'string' && value.trim() !== '')
const unwrap = block => block?.type === 'content' ? block.content : block
const plainText = block => unwrap(block)?.type === 'text' && typeof unwrap(block).text === 'string'
const unfence = text => /^(`{3,})[^\n`]*\r?\n([\s\S]*)\r?\n\1\s*$/u.exec(text)?.[2] ?? text
const validDiff = block => block?.type === 'diff' && typeof block.path === 'string' && block.path.trim() !== '' && typeof block.newText === 'string' && (block.oldText == null || typeof block.oldText === 'string')
const positiveInt = value => typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : undefined
const isPlainObject = value => typeof value === 'object' && value !== null && !Array.isArray(value)
function extractEditEntries(input) {
  if (!isPlainObject(input)) return []
  const rawList = Array.isArray(input.Edits)
    ? input.Edits
    : Array.isArray(input.edits)
      ? input.edits
      : Array.isArray(input.ReplacementChunks)
        ? input.ReplacementChunks
        : null
  if (!rawList) return []
  const entries = []
  for (const item of rawList) {
    if (!isPlainObject(item)) continue
    const oldString = typeof item.old_string === 'string'
      ? item.old_string
      : typeof item.old_str === 'string'
        ? item.old_str
        : typeof item.oldText === 'string'
          ? item.oldText
          : typeof item.TargetContent === 'string'
            ? item.TargetContent
            : typeof item.Target === 'string'
              ? item.Target
              : undefined
    const newString = typeof item.new_string === 'string'
      ? item.new_string
      : typeof item.new_str === 'string'
        ? item.new_str
        : typeof item.newText === 'string'
          ? item.newText
          : typeof item.ReplacementContent === 'string'
            ? item.ReplacementContent
            : typeof item.Replacement === 'string'
              ? item.Replacement
              : typeof item.new_source === 'string'
                ? item.new_source
                : undefined
    const replaceAll = typeof item.replace_all === 'boolean'
      ? item.replace_all
      : typeof item.AllowMultiple === 'boolean'
        ? item.AllowMultiple
        : undefined
    if (oldString === undefined && newString === undefined) continue
    entries.push({
      ...(oldString !== undefined ? { old_string: oldString } : {}),
      ...(newString !== undefined ? { new_string: newString } : {}),
      ...(replaceAll !== undefined ? { replace_all: replaceAll } : {}),
    })
  }
  return entries
}
const textList = value => Array.isArray(value) && value.every(item => typeof item === 'string') ? value.map(item => item.trim()).filter(Boolean) : []
const isImageFilePath = filePath => {
  if (typeof filePath !== 'string' || !filePath) return false
  const base = filePath.replace(/\\/gu, '/').split('/').pop()?.toLowerCase() ?? ''
  const dot = base.lastIndexOf('.')
  return dot > 0 && IMAGE_EXTS.has(base.slice(dot + 1))
}

export function extractToolImages(tool) {
  const images = []
  const push = raw => {
    const block = unwrap(raw)
    if (block?.type === 'image' && typeof block.data === 'string' && block.data && typeof block.mimeType === 'string' && block.mimeType) {
      images.push({ data: block.data, mimeType: block.mimeType })
    }
  }
  if (Array.isArray(tool?.content)) for (const block of tool.content) push(block)
  const rawOut = tool?.rawOutput
  if (Array.isArray(rawOut)) for (const block of rawOut) push(block)
  else if (Array.isArray(rawOut?.content)) for (const block of rawOut.content) push(block)
  return images
}

export function makeCallId() {
  return `acp_${randomBytes(8).toString('hex')}`
}

export function sanitizeToolName(raw) {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(/[^a-zA-Z0-9_-]+/gu, '_').replace(/^_+|_+$/gu, '') : ''
  return (cleaned || 'acp_tool').slice(0, MAX_TOOL_NAME)
}

export function isToolTerminal(tool) {
  return typeof tool?.status === 'string' && TERMINAL_STATUS.has(tool.status)
}

export function hasToolInput(tool) {
  if (!tool) return false
  if (tool.status && tool.status !== 'pending') return true
  if (isPlainObject(tool.rawInput) && Object.keys(tool.rawInput).length > 0) return true
  if (isPlainObject(tool.carriedInput) && Object.keys(tool.carriedInput).length > 0) return true
  if (Array.isArray(tool.locations) && tool.locations.some(item => typeof item?.path === 'string' && item.path)) return true
  if (Array.isArray(tool.content) && tool.content.some(block => block && block.type !== 'terminal')) return true
  return false
}

function effectiveToolInput(tool) {
  const raw = isPlainObject(tool?.rawInput) ? tool.rawInput : {}
  const carried = isPlainObject(tool?.carriedInput) && Object.keys(tool.carriedInput).length > 0
    ? tool.carriedInput
    : (!isToolTerminal(tool) ? extractToolStartInput(tool) : null)
  if (!carried) return raw
  const merged = { ...carried }
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined || value === null) continue
    if (typeof value === 'string' && !value.trim() && typeof merged[key] === 'string' && merged[key].trim()) continue
    merged[key] = value
  }
  return merged
}

const DSH_DELEGATION_TOOLS = new Set(['list_providers', 'spawn_agent', 'list_agents', 'send_message', 'read_agent_result', 'interrupt_agent'])
const DSH_PROXY_MCP_TOOLS = new Set(['list_tools', 'get_tool_schema', 'call_tool', 'codemode'])

function parseMcpArgs(value) {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      if (isPlainObject(parsed)) return parsed
    } catch {}
  }
  return value
}

function finalizeMcpIdentity(server, toolName, args) {
  const cleanServer = firstText(server)?.trim()
  const cleanTool = firstText(toolName)?.trim()
  if (!cleanServer || !cleanTool) return null
  if (cleanServer === 'dsh_mcp' && DSH_PROXY_MCP_TOOLS.has(cleanTool)) return unwrapProxyMcpCall(cleanTool, args)
  return { server: cleanServer, name: cleanTool, wireName: `mcp__${cleanServer}__${cleanTool}`, args }
}

function unwrapProxyMcpCall(toolName, raw) {
  if (toolName === 'call_tool' && firstText(raw?.server) && firstText(raw?.tool)) {
    const args = parseMcpArgs(raw.arguments)
    return {
      server: raw.server.trim(),
      name: raw.tool.trim(),
      wireName: `mcp__${raw.server.trim()}__${raw.tool.trim()}`,
      args: args ?? {},
    }
  }
  return { server: 'dsh_mcp', name: toolName, wireName: `mcp__dsh_mcp__${toolName}`, args: raw }
}

function resolveMcpByName(name, raw, options) {
  if (name.startsWith('mcp__')) {
    const index = name.indexOf('__', 5)
    if (index > 5 && firstText(name.slice(5, index)) && firstText(name.slice(index + 2))) {
      const server = name.slice(5, index)
      const toolName = name.slice(index + 2)
      if (server === 'dsh_mcp' && DSH_PROXY_MCP_TOOLS.has(toolName)) return unwrapProxyMcpCall(toolName, raw)
      return { server, name: toolName, wireName: name, args: raw }
    }
    return null
  }
  const agyPrefix = 'mcp_dsh_agents_'
  if (name.startsWith(agyPrefix)) {
    const toolName = name.slice(agyPrefix.length)
    if (DSH_DELEGATION_TOOLS.has(toolName)) {
      return { server: 'dsh_agents', name: toolName, wireName: `mcp__dsh_agents__${toolName}`, args: raw }
    }
  }
  const agyProxyPrefix = 'mcp_dsh_mcp_'
  if (name.startsWith(agyProxyPrefix)) {
    const toolName = name.slice(agyProxyPrefix.length)
    if (DSH_PROXY_MCP_TOOLS.has(toolName)) {
      return unwrapProxyMcpCall(toolName, raw)
    }
  }
  if (name.startsWith('mcp_') && Array.isArray(options?.mcpServers) && options.mcpServers.length > 0) {
    const servers = options.mcpServers.filter(item => typeof item === 'string' && item).toSorted((a, b) => b.length - a.length)
    for (const server of servers) {
      const prefixes = [`mcp_${server}_`]
      const normalized = server.replaceAll('-', '_')
      if (normalized !== server) prefixes.push(`mcp_${normalized}_`)
      for (const prefix of prefixes) {
        if (name.startsWith(prefix)) {
          const toolName = name.slice(prefix.length)
          if (toolName) {
            return { server, name: toolName, wireName: `mcp__${server}__${toolName}`, args: raw }
          }
        }
      }
    }
  }
  return null
}

export function mcpIdentity(tool, options = {}) {
  const wireName = firstText(tool.name)
  const metaName = firstText(tool._meta?.claudeCode?.toolName)
  const raw = isPlainObject(tool.rawInput) && Object.keys(tool.rawInput).length > 0
    ? tool.rawInput
    : isPlainObject(tool.args)
      ? tool.args
      : tool.rawInput
  const rawOut = isPlainObject(tool.rawOutput) ? tool.rawOutput : null
  if (wireName && metaName && wireName !== metaName) return null
  const name = acpToolNameOf(tool)
  if (name === 'call_mcp_tool') {
    const server = firstText(raw?.ServerName, raw?.serverName, raw?.server_name, raw?.server)
    const rawToolName = firstText(raw?.ToolName, raw?.toolName, raw?.tool_name, raw?.tool)
    const args = parseMcpArgs(raw?.Arguments ?? raw?.arguments ?? raw?.input ?? raw?.args)
    const resolved = finalizeMcpIdentity(server, rawToolName, args)
    if (resolved) return resolved
    const titleTool = typeof tool.title === 'string' ? /^MCP Tool\s+(.+)$/iu.exec(tool.title.trim())?.[1]?.trim() : undefined
    const fallbackTool = rawToolName || titleTool
    if (fallbackTool) {
      const withServer = finalizeMcpIdentity(server, fallbackTool, args)
      if (withServer) return withServer
      if (DSH_DELEGATION_TOOLS.has(fallbackTool)) {
        return { server: 'dsh_agents', name: fallbackTool, wireName: `mcp__dsh_agents__${fallbackTool}`, args }
      }
      if (DSH_PROXY_MCP_TOOLS.has(fallbackTool)) return unwrapProxyMcpCall(fallbackTool, args)
      return { server: 'mcp', name: fallbackTool, wireName: `mcp__mcp__${fallbackTool}`, args }
    }
    return { server: 'mcp', name: 'call_mcp_tool', wireName: 'mcp__mcp__call_mcp_tool', args: raw }
  }
  if ((name === 'list_resources' || name === 'read_resource') && firstText(raw?.ServerName, raw?.serverName, raw?.server_name)) {
    const server = firstText(raw?.ServerName, raw?.serverName, raw?.server_name)
    const rest = isPlainObject(raw) ? { ...raw } : {}
    delete rest.ServerName
    delete rest.serverName
    delete rest.server_name
    return finalizeMcpIdentity(server, name, rest)
  }
  if (raw?.variant === 'MCPTool' || rawOut?.type === 'MCP' || (name === 'use_tool' && firstText(raw?.tool_name))) {
    const args = parseMcpArgs(raw?.tool_input ?? raw?.arguments ?? raw?.input)
    const rawToolName = firstText(raw?.tool_name, rawOut?.tool_name)
    const outServer = firstText(rawOut?.server_name, raw?.server_name)
    const outTool = firstText(rawOut?.tool_name)
    if (outServer && (outTool || rawToolName)) {
      let toolName = outTool || rawToolName
      for (const prefix of [`mcp__${outServer}__`, `${outServer}__`, `${outServer}/`, `${outServer}:`]) {
        if (toolName.startsWith(prefix) && toolName.length > prefix.length) {
          toolName = toolName.slice(prefix.length)
          break
        }
      }
      if (outServer === 'dsh_mcp' && DSH_PROXY_MCP_TOOLS.has(toolName)) return unwrapProxyMcpCall(toolName, args)
      return { server: outServer, name: toolName, wireName: `mcp__${outServer}__${toolName}`, args }
    }
    if (rawToolName) {
      const fromName = resolveMcpByName(rawToolName, args, options)
      if (fromName) return fromName
      if (rawToolName.includes('__')) {
        const idx = rawToolName.indexOf('__')
        const server = rawToolName.slice(0, idx).trim()
        const toolName = rawToolName.slice(idx + 2).trim()
        if (server && toolName) {
          if (server === 'dsh_mcp' && DSH_PROXY_MCP_TOOLS.has(toolName)) return unwrapProxyMcpCall(toolName, args)
          return { server, name: toolName, wireName: `mcp__${server}__${toolName}`, args }
        }
      }
      const sep = rawToolName.includes('/') ? '/' : rawToolName.includes(':') ? ':' : null
      if (sep) {
        const idx = rawToolName.indexOf(sep)
        const server = rawToolName.slice(0, idx).trim()
        const toolName = rawToolName.slice(idx + 1).trim()
        if (server && toolName) {
          if (server === 'dsh_mcp' && DSH_PROXY_MCP_TOOLS.has(toolName)) return unwrapProxyMcpCall(toolName, args)
          return { server, name: toolName, wireName: `mcp__${server}__${toolName}`, args }
        }
      }
      if (rawToolName.startsWith('dsh_agents_')) {
        const toolName = rawToolName.slice('dsh_agents_'.length)
        if (DSH_DELEGATION_TOOLS.has(toolName)) {
          return { server: 'dsh_agents', name: toolName, wireName: `mcp__dsh_agents__${toolName}`, args }
        }
      }
      if (rawToolName.startsWith('dsh_mcp_')) {
        const toolName = rawToolName.slice('dsh_mcp_'.length)
        if (DSH_PROXY_MCP_TOOLS.has(toolName)) return unwrapProxyMcpCall(toolName, args)
      }
      if (DSH_DELEGATION_TOOLS.has(rawToolName)) {
        return { server: 'dsh_agents', name: rawToolName, wireName: `mcp__dsh_agents__${rawToolName}`, args }
      }
      if (DSH_PROXY_MCP_TOOLS.has(rawToolName)) {
        return unwrapProxyMcpCall(rawToolName, args)
      }
      if (Array.isArray(options?.mcpServers) && options.mcpServers.length > 0) {
        const servers = options.mcpServers.filter(item => typeof item === 'string' && item).toSorted((a, b) => b.length - a.length)
        for (const server of servers) {
          const normalized = server.replaceAll('-', '_')
          const prefixes = normalized !== server ? [`${server}_`, `${normalized}_`] : [`${server}_`]
          for (const prefix of prefixes) {
            if (rawToolName.startsWith(prefix) && rawToolName.length > prefix.length) {
              const toolName = rawToolName.slice(prefix.length)
              return { server, name: toolName, wireName: `mcp__${server}__${toolName}`, args }
            }
          }
        }
      }
      return { server: 'mcp', name: rawToolName, wireName: `mcp__mcp__${rawToolName}`, args }
    }
  }
  if (name) return resolveMcpByName(name, raw, options)
  if (firstText(raw?.server) && firstText(raw?.tool) && Object.hasOwn(raw, 'arguments') && tool.title === `Tool: ${raw.server}/${raw.tool}`) {
    return { server: raw.server, name: raw.tool, wireName: `mcp__${raw.server}__${raw.tool}`, args: raw.arguments }
  }
  return null
}

function webAddress(value) {
  if (typeof value !== 'string' || !/^https?:\/\//iu.test(value) || /[\s\\\p{Cc}]/u.test(value)) return null
  try {
    const parsed = new URL(value)
    return parsed.hostname && !parsed.username && !parsed.password ? value : null
  } catch {
    return null
  }
}

function webAction(tool, input) {
  const name = acpToolNameOf(tool)
  const same = !tool.name || !tool._meta?.claudeCode?.toolName || tool.name === tool._meta.claudeCode.toolName
  const url = firstText(input.url, input.Url)
  const rawQuery = firstText(input.query, input.Query, input.SearchTerm, input.search_term)
  const domain = firstText(input.domain, input.Domain)
  const query = rawQuery && domain && !/\bsite:/iu.test(rawQuery) ? `${rawQuery} site:${domain}` : rawQuery
  const mode = same && (name === 'WebSearch' || name === 'search_web' || name === 'web_search')
    ? 'search'
    : same && (name === 'WebFetch' || name === 'read_url_content' || name === 'web_fetch')
      ? 'page'
      : 'unknown'
  const action = input.action
  if (!name && typeof input.query === 'string' && action && ['search', 'open_page', 'find_in_page'].includes(action.type)) {
    const queries = textList(action.queries)
    return {
      mode: action.type === 'open_page' ? 'page' : action.type === 'find_in_page' ? 'find' : 'search',
      url: firstText(action.url),
      query,
      queries: [...new Set([...queries, firstText(action.query), query].filter(Boolean))],
    }
  }
  const queries = [...new Set([...textList(input.queries), query].filter(Boolean))]
  return { mode, url, query, queries }
}

function commandFromInput(input, terminal, kind) {
  const direct = firstText(input.command, input.CommandLine, input.cmd)
  if (direct) return direct
  const argv = Array.isArray(input.command) && input.command.length && input.command.every(item => typeof item === 'string') ? input.command : null
  if (argv && (terminal || kind === 'execute')) return argv.join(' ')
  return undefined
}

function pathFromTool(tool, input) {
  const direct = firstText(
    input.file_path,
    input.path,
    input.filePath,
    input.Path,
    input.AbsolutePath,
    input.TargetFile,
    input.target_file,
    input.notebook_path,
  )
  if (direct) return direct
  const location = (Array.isArray(tool.locations) ? tool.locations : []).find(item => typeof item?.path === 'string' && item.path.trim())
  return location?.path
}

const MAX_NATIVE_DIFF_PAIR_CHARS = 4 * 1024
const MAX_NATIVE_DIFF_SIDE_CHARS = 32 * 1024
const MAX_NATIVE_SINGLE_SIDE_CHARS = 64 * 1024
const NATIVE_DIFF_CONTEXT_LINES = 5

function truncateDiffText(text, limit) {
  if (typeof text !== 'string' || text.length <= limit) return text
  const omitted = text.length - limit
  return `${text.slice(0, limit)}\n… [truncated ${omitted} chars]`
}

function compactDiffEntry(diff) {
  if (!diff || typeof diff !== 'object') return diff
  const oldText = diff.oldText ?? null
  const newText = diff.newText
  const hasOld = typeof oldText === 'string'
  const hasNew = typeof newText === 'string'
  if (hasOld && hasNew && oldText.length + newText.length > MAX_NATIVE_DIFF_PAIR_CHARS) {
    const oldLines = oldText.split('\n')
    const newLines = newText.split('\n')
    const minLen = Math.min(oldLines.length, newLines.length)
    let prefix = 0
    while (prefix < minLen && oldLines[prefix] === newLines[prefix]) prefix++
    let suffix = 0
    while (
      suffix < minLen - prefix
      && oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
    ) suffix++
    const start = Math.max(0, prefix - NATIVE_DIFF_CONTEXT_LINES)
    const oldEnd = Math.min(oldLines.length, oldLines.length - suffix + NATIVE_DIFF_CONTEXT_LINES)
    const newEnd = Math.min(newLines.length, newLines.length - suffix + NATIVE_DIFF_CONTEXT_LINES)
    const trimmedOld = oldLines.slice(start, oldEnd).join('\n')
    const trimmedNew = newLines.slice(start, newEnd).join('\n')
    return {
      path: diff.path,
      oldText: truncateDiffText(trimmedOld, MAX_NATIVE_DIFF_SIDE_CHARS),
      newText: truncateDiffText(trimmedNew, MAX_NATIVE_DIFF_SIDE_CHARS),
    }
  }
  if (!hasOld && hasNew && newText.length > MAX_NATIVE_SINGLE_SIDE_CHARS) {
    return { path: diff.path, oldText: null, newText: truncateDiffText(newText, MAX_NATIVE_SINGLE_SIDE_CHARS) }
  }
  if (hasOld && !hasNew && oldText.length > MAX_NATIVE_SINGLE_SIDE_CHARS) {
    return { path: diff.path, oldText: truncateDiffText(oldText, MAX_NATIVE_SINGLE_SIDE_CHARS), newText: '' }
  }
  return { path: diff.path, oldText, newText }
}

function diffsFromTool(tool) {
  const blocks = Array.isArray(tool.content) ? tool.content.filter(validDiff) : []
  return blocks.map(compactDiffEntry)
}

function parseUnifiedDiffPair(unified) {
  const oldLines = []
  const newLines = []
  let sawChange = false
  let inHunk = false
  for (const line of String(unified ?? '').split(/\r?\n/u)) {
    if (line.startsWith('@@')) { inHunk = true; continue }
    if (!inHunk && (line.startsWith('---') || line.startsWith('+++') || line.startsWith('diff ') || line.startsWith('index '))) continue
    if (line.startsWith('\\ No newline')) continue
    if (line.startsWith('-')) { inHunk = true; sawChange = true; oldLines.push(line.slice(1)) }
    else if (line.startsWith('+')) { inHunk = true; sawChange = true; newLines.push(line.slice(1)) }
    else if (line.startsWith(' ')) { inHunk = true; oldLines.push(line.slice(1)); newLines.push(line.slice(1)) }
  }
  return sawChange ? { oldText: oldLines.join('\n'), newText: newLines.join('\n') } : null
}

function diffsFromChangesMap(changes) {
  if (!isPlainObject(changes)) return []
  const out = []
  for (const [from, op] of Object.entries(changes)) {
    if (!from || !isPlainObject(op)) continue
    const type = op.type
    if (type === 'add' && typeof op.content === 'string') {
      out.push({ path: from, oldText: null, newText: op.content })
    } else if (type === 'delete' && typeof op.content === 'string') {
      out.push({ path: from, oldText: op.content, newText: '' })
    } else if (type === 'update') {
      const target = typeof op.move_path === 'string' && op.move_path.trim() ? op.move_path : from
      if (typeof op.old_content === 'string' && typeof op.new_content === 'string') {
        out.push({ path: target, oldText: op.old_content, newText: op.new_content })
      } else if (typeof op.oldText === 'string' && typeof op.newText === 'string') {
        out.push({ path: target, oldText: op.oldText, newText: op.newText })
      } else if (typeof op.unified_diff === 'string') {
        const pair = parseUnifiedDiffPair(op.unified_diff)
        if (pair) out.push({ path: target, ...pair })
      }
    }
  }
  return out
}

function diffsFromPatchText(patchText) {
  if (typeof patchText !== 'string' || !patchText.includes('*** ')) return []
  const sections = []
  let current = null
  for (const line of patchText.split(/\r?\n/u)) {
    const header = /^\*\*\* (Update|Add|Delete) File:\s*(.+)$/u.exec(line)
    if (header) {
      current = { kind: header[1], path: header[2].trim(), oldLines: [], newLines: [], sawChange: false }
      sections.push(current)
      continue
    }
    if (!current) continue
    if (line === '*** End Patch' || line.startsWith('*** End of File')) { current = null; continue }
    const move = /^\*\*\* Move to:\s*(.+)$/u.exec(line)
    if (move) {
      const nextPath = move[1].trim()
      if (nextPath) current.path = nextPath
      continue
    }
    if (line.startsWith('@@')) continue
    if (current.kind === 'Add') {
      if (line.startsWith('+')) { current.newLines.push(line.slice(1)); current.sawChange = true }
    } else if (current.kind === 'Delete') {
      if (line.startsWith('-')) { current.oldLines.push(line.slice(1)); current.sawChange = true }
    } else if (line.startsWith('-')) {
      current.oldLines.push(line.slice(1)); current.sawChange = true
    } else if (line.startsWith('+')) {
      current.newLines.push(line.slice(1)); current.sawChange = true
    } else if (line.startsWith(' ')) {
      current.oldLines.push(line.slice(1))
      current.newLines.push(line.slice(1))
    }
  }
  const out = []
  for (const sec of sections) {
    if (!sec.path || !sec.sawChange) continue
    if (sec.kind === 'Add') out.push({ path: sec.path, oldText: null, newText: sec.newLines.join('\n') })
    else if (sec.kind === 'Delete') out.push({ path: sec.path, oldText: sec.oldLines.join('\n'), newText: '' })
    else out.push({ path: sec.path, oldText: sec.oldLines.join('\n'), newText: sec.newLines.join('\n') })
  }
  return out
}

function diffsFromApplyPatchFallback(tool, argumentsObj) {
  const fromOutChanges = diffsFromChangesMap(tool?.rawOutput?.changes)
  if (fromOutChanges.length > 0) return fromOutChanges
  const fromInChanges = diffsFromChangesMap(tool?.rawInput?.changes)
  if (fromInChanges.length > 0) return fromInChanges
  const rawPatch = firstText(
    typeof tool?.rawInput === 'string' ? tool.rawInput : undefined,
    tool?.rawInput?.input,
    tool?.rawInput?.patch,
    argumentsObj?.input,
  )
  const fromPatch = diffsFromPatchText(rawPatch)
  if (fromPatch.length > 0) return fromPatch
  return []
}

const EXT_LANG = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'jsx',
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  tsx: 'tsx',
  json: 'json',
  jsonc: 'jsonc',
  md: 'markdown',
  mdx: 'mdx',
  py: 'python',
  rs: 'rust',
  go: 'go',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  ps1: 'powershell',
  yml: 'yaml',
  yaml: 'yaml',
  toml: 'toml',
  css: 'css',
  scss: 'scss',
  less: 'less',
  html: 'html',
  htm: 'html',
  xml: 'xml',
  svg: 'xml',
  sql: 'sql',
  c: 'c',
  h: 'c',
  cc: 'cpp',
  cpp: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  java: 'java',
  kt: 'kotlin',
  kts: 'kotlin',
  swift: 'swift',
  rb: 'ruby',
  php: 'php',
  lua: 'lua',
  zig: 'zig',
  graphql: 'graphql',
  gql: 'graphql',
  vue: 'vue',
  svelte: 'svelte',
  ini: 'ini',
  env: 'dotenv',
}

function languageForFilePath(filePath) {
  if (typeof filePath !== 'string' || !filePath) return undefined
  const base = filePath.replace(/\\/gu, '/').split('/').pop()?.toLowerCase() ?? ''
  if (base === 'dockerfile') return 'dockerfile'
  if (base === 'makefile') return 'makefile'
  const dot = base.lastIndexOf('.')
  if (dot <= 0 || dot === base.length - 1) return undefined
  return EXT_LANG[base.slice(dot + 1)]
}

function moveEndpoints(input, paths) {
  const from = firstText(input.from, input.old_path, input.oldPath, input.source, input.source_path, input.src, paths[0])
  const to = firstText(input.to, input.new_path, input.newPath, input.destination, input.dest, input.dst, paths.find(item => item !== from))
  return from && to && from !== to ? { from, to } : null
}

function buildMinimalPatch(paths, kind, input = {}, diffs = []) {
  const lines = ['*** Begin Patch']
  if (kind === 'move') {
    const endpoints = moveEndpoints(input, paths)
    if (endpoints) {
      lines.push(`*** Update File: ${endpoints.from}`, `*** Move to: ${endpoints.to}`, '@@', ' ', '*** End Patch')
      return lines.join('\n')
    }
  }
  const byPath = new Map(diffs.map(item => [item.path, item]))
  for (const path of paths) {
    if (kind === 'delete') {
      lines.push(`*** Delete File: ${path}`)
    } else if (byPath.get(path)?.oldText === null) {
      lines.push(`*** Add File: ${path}`, '+')
    } else {
      lines.push(`*** Update File: ${path}`, '@@', ' ')
    }
  }
  lines.push('*** End Patch')
  return lines.join('\n')
}

function validInclude(include) {
  if (typeof include !== 'string') return false
  const trimmed = include.trim()
  if (!trimmed || trimmed.startsWith('!')) return false
  let depth = 0
  for (const ch of trimmed) {
    if (ch === '{') depth++
    else if (ch === '}') depth = Math.max(0, depth - 1)
    else if (ch === ',' && depth === 0) return false
  }
  return true
}

function isGlobTool(tool, input) {
  const rawName = (acpToolNameOf(tool) || firstText(tool.title) || '').toLowerCase()
  if (rawName === 'glob' || rawName === 'find' || rawName === 'find_by_name' || rawName === 'list_dir' || rawName === 'ls' || rawName.startsWith('glob ')) return true
  if (rawName === 'grep' || rawName === 'grep_search' || rawName.startsWith('grep ')) return false
  if (typeof input.include === 'string' || typeof input.output_mode === 'string') return false
  return typeof input.glob === 'string' || (typeof input.pattern === 'string' && /[*?[\]{}]/u.test(input.pattern) && input.query === undefined)
}

function normalizeAskQuestions(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(item => isPlainObject(item) && (firstText(item.question, item.prompt) !== undefined))
    .map((item, index) => {
      const id = firstText(item.id) ?? `q_${index + 1}`
      const question = firstText(item.question, item.prompt)
      const options = Array.isArray(item.options)
        ? item.options.flatMap(opt => {
          if (typeof opt === 'string' && opt.trim()) return [{ label: opt.trim() }]
          if (isPlainObject(opt) && typeof opt.label === 'string' && opt.label.trim()) {
            return [{ label: opt.label.trim(), ...(typeof opt.description === 'string' && opt.description.trim() ? { description: opt.description.trim() } : {}) }]
          }
          return []
        })
        : undefined
      const multi = typeof item.multi_select === 'boolean' ? item.multi_select
        : typeof item.multiSelect === 'boolean' ? item.multiSelect
          : typeof item.is_multi_select === 'boolean' ? item.is_multi_select
            : typeof item.allowMultiple === 'boolean' ? item.allowMultiple : undefined
      const detail = firstText(item.detail, item.description)
      return {
        id,
        question,
        ...(typeof item.header === 'string' && item.header.trim() ? { header: item.header.trim() } : {}),
        ...(detail ? { detail } : {}),
        ...(options?.length ? { options } : {}),
        ...(multi !== undefined ? { multi_select: multi } : {}),
      }
    })
}

function safeObject(value) {
  if (isPlainObject(value)) return value
  if (value === undefined) return {}
  return { value }
}

function stripTitlePrefix(title) {
  if (typeof title !== 'string') return ''
  return title.trim().slice(0, 200)
}

function stripJsComments(source) {
  let out = ''
  let i = 0
  const len = source.length
  while (i < len) {
    const ch = source[i]
    const next = source[i + 1]
    if (ch === '/' && next === '/') {
      i += 2
      while (i < len && source[i] !== '\n') i++
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n'
        i++
      }
      i += 2
      continue
    }
    if (ch === '\'' || ch === '"' || ch === '`') {
      const quote = ch
      out += ch
      i++
      while (i < len) {
        const cur = source[i]
        out += cur
        i++
        if (cur === '\\' && i < len) {
          out += source[i]
          i++
          continue
        }
        if (cur === quote) break
      }
      continue
    }
    out += ch
    i++
  }
  return out
}

function shortToolName(name) {
  const mcp = /^mcp__[^_]+(?:_[^_]+)*__(.+)$/u.exec(name)
  return mcp ? mcp[1] : name
}

function shortBasename(rawPath) {
  if (typeof rawPath !== 'string') return ''
  const cleaned = rawPath.trim().replace(/\\/gu, '/').replace(/\/+$/u, '')
  if (!cleaned) return ''
  const base = cleaned.split('/').pop() ?? ''
  return base.length > 36 ? `${base.slice(0, 35)}…` : base
}

function isDirectiveCodeLine(trimmed) {
  if (!trimmed) return true
  if (/^\/\/\s*@options\b/iu.test(trimmed)) return true
  if (trimmed.startsWith('#!')) return true
  if (/^['"]use strict['"];?$/u.test(trimmed)) return true
  return false
}

export function summarizeCodemodeCode(code) {
  if (typeof code !== 'string' || !code.trim()) return ''
  const stripped = stripJsComments(code)
  const counts = new Map()
  const callRe = /\btools(?:\.([a-zA-Z_$][\w$]*)|\[['"]([a-zA-Z0-9_$-]+)['"]\])\s*\(/gu
  let match
  while ((match = callRe.exec(stripped)) !== null) {
    const rawName = match[1] ?? match[2]
    if (!rawName) continue
    const label = shortToolName(rawName)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  if (counts.size > 0) {
    if (counts.size === 1) {
      const [[onlyTool, total]] = counts
      if (onlyTool === 'read' || onlyTool === 'edit' || onlyTool === 'write') {
        const files = []
        const seen = new Set()
        const pathRe = /\bpath\s*:\s*(['"])([^'"\n]+)\1/gu
        let pathMatch
        while ((pathMatch = pathRe.exec(stripped)) !== null) {
          const base = shortBasename(pathMatch[2])
          if (base && !seen.has(base)) {
            seen.add(base)
            files.push(base)
          }
        }
        if (files.length > 0) {
          const preview = files.slice(0, 3).join(', ')
          const extra = files.length > 3 ? ` +${files.length - 3}` : ''
          const full = `${onlyTool} (${preview}${extra})`
          return full.length > 100 ? `${full.slice(0, 99)}…` : full
        }
      }
      const single = total > 1 ? `${onlyTool} × ${total}` : onlyTool
      return single.length > 100 ? `${single.slice(0, 99)}…` : single
    }
    const entries = [...counts]
    const shown = entries.slice(0, 5).map(([label, count]) => (count > 1 ? `${label} × ${count}` : label))
    const extra = entries.length > 5 ? ` +${entries.length - 5}` : ''
    const summary = `${shown.join(', ')}${extra}`
    return summary.length > 100 ? `${summary.slice(0, 99)}…` : summary
  }
  for (const line of stripped.split(/\r?\n/u)) {
    const clean = line.trim()
    if (!isDirectiveCodeLine(clean)) return clean.length > 100 ? `${clean.slice(0, 99)}…` : clean
  }
  for (const line of code.split(/\r?\n/u)) {
    const clean = line.trim()
    if (!clean || isDirectiveCodeLine(clean)) continue
    const unwrapped = clean.replace(/^\/\/\s*/u, '').replace(/^\/\*\s*|\s*\*\/$/gu, '').trim()
    if (unwrapped) return unwrapped.length > 100 ? `${unwrapped.slice(0, 99)}…` : unwrapped
  }
  return ''
}

export function mapToolCall(tool, terminal, options) {
  const input = effectiveToolInput(tool)
  const mcp = mcpIdentity(tool ?? {}, options)
  if (mcp) {
    const argsObj = safeObject(mcp.args)
    if ((mcp.server === 'dsh_mcp' || mcp.server === 'dsh_codemode') && mcp.name === 'codemode') {
      const existingDesc = firstText(argsObj.description)
      const derivedDesc = !existingDesc && typeof argsObj.code === 'string'
        ? summarizeCodemodeCode(argsObj.code)
        : ''
      const normalized = derivedDesc ? { ...argsObj, description: derivedDesc } : argsObj
      return { name: 'codemode', argumentsObj: normalized, argumentsJson: JSON.stringify(normalized), originalKind: 'mcp' }
    }
    if (mcp.server === 'dsh_agents' && DSH_DELEGATION_TOOLS.has(mcp.name)) {
      return { name: mcp.name, argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'mcp' }
    }
    if (mcp.server === 'dsh_tools' && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(mcp.name)) {
      return { name: mcp.name, argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'mcp' }
    }
    return { name: sanitizeToolName(mcp.wireName), argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'mcp' }
  }
  const rawName = acpToolNameOf(tool)
  const kind = tool?.kind
  const diffs = diffsFromTool(tool ?? {})
  const path = kind !== 'fetch' ? pathFromTool(tool ?? {}, input) : undefined
  const command = commandFromInput(input, terminal, kind)

  if (rawName === 'TodoWrite' || rawName === 'todo_write' || rawName === 'update_steps') {
    const todos = mapPlanTodos(input.todos ?? input.steps ?? [])
    const argsObj = { todos }
    return { name: 'todo_write', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'plan' }
  }

  if (rawName === 'manage_task') {
    const action = firstText(input.Action, input.action)?.toLowerCase()
    const jobId = firstText(input.TaskId, input.taskId, input.job_id)
    if (action === 'list') {
      return { name: 'job_list', argumentsObj: {}, argumentsJson: '{}', originalKind: 'other' }
    }
    if (action === 'status' && jobId) {
      const argsObj = { job_id: jobId }
      return { name: 'job_output', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'other' }
    }
    if (action === 'kill' && jobId) {
      const argsObj = { job_id: jobId }
      return { name: 'job_kill', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'other' }
    }
  }

  if (rawName === 'manage_subagents') {
    const action = firstText(input.Action, input.action)?.toLowerCase()
    if (action === 'list') {
      return { name: 'list_agents', argumentsObj: {}, argumentsJson: '{}', originalKind: 'other' }
    }
    if (action === 'kill' || action === 'kill_all') {
      const ids = textList(input.ConversationIds ?? input.conversationIds)
      const target = action === 'kill_all' ? 'all' : ids.join(', ')
      const argsObj = {
        ...(target ? { agent: target } : {}),
        ...(ids.length > 1 ? { agent_ids: ids } : {}),
      }
      return { name: 'interrupt_agent', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'other' }
    }
  }

  if (rawName === 'Skill') {
    const skillName = firstText(input.skill, input.name, tool?.title?.replace(/^Load skill:\s*/iu, ''))
    if (skillName) {
      const argsObj = { name: skillName, ...(typeof input.args === 'string' && input.args.trim() ? { args: input.args } : {}) }
      return { name: 'skill', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'other' }
    }
  }

  if (rawName === 'Agent' || rawName === 'Task' || rawName === 'task' || rawName === 'invoke_subagent') {
    const description = firstText(input.description, input.Role, input.TypeName, tool?.title) ?? 'Subagent'
    const prompt = firstText(input.prompt, input.Prompt) ?? ''
    const model = firstText(input.model, input.Model)
    const subagentType = firstText(input.subagent_type, input.TypeName)
    const workspace = firstText(input.Workspace)
    const argsObj = {
      description,
      ...(prompt ? { prompt } : {}),
      ...(subagentType ? { subagent_type: subagentType } : {}),
      ...(model ? { model } : {}),
      ...(workspace ? { workspace } : {}),
    }
    return { name: 'subagent', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'think' }
  }

  if (rawName === 'SendMessage' || (rawName === 'send_message' && (input.Recipient !== undefined || input.Message !== undefined))) {
    const target = firstText(input.target, input.agent, input.Recipient, input.to, input.recipient)
    const message = firstText(input.message, input.Message, input.content)
    const argsObj = {
      ...(target ? { target } : {}),
      ...(message ? { message } : {}),
    }
    return { name: 'send_message', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'other' }
  }

  if (rawName === 'AskUserQuestion' || rawName === 'ask_question' || rawName === 'ask_user_question' || rawName === 'request_user_input') {
    const questions = normalizeAskQuestions(input.questions)
    if (questions.length > 0) {
      const argsObj = { questions }
      return { name: 'ask_user_question', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'other' }
    }
  }

  if (rawName === 'memory_recall') {
    const paths = (Array.isArray(tool?.locations) ? tool.locations : [])
      .map(item => typeof item?.path === 'string' ? item.path.trim() : '')
      .filter(Boolean)
    const argsObj = {
      ...(stripTitlePrefix(tool?.title) ? { description: stripTitlePrefix(tool.title) } : {}),
      ...(paths.length ? { paths } : {}),
    }
    return { name: 'memory_recall', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'read' }
  }

  if (rawName === 'SemanticSearch' || rawName === 'codebase_search') {
    const query = firstText(input.query, input.Query, tool?.title)
    const dirs = textList(input.target_directories)
    const argsObj = {
      ...(query ? { query } : {}),
      ...(dirs.length ? { target_directories: dirs } : {}),
    }
    return { name: 'SemanticSearch', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'search' }
  }

  if (kind === 'read' || rawName === 'Read' || rawName === 'read' || rawName === 'view_file' || rawName === 'read_file') {
    const target = path
    if (target) {
      if (isImageFilePath(target)) {
        const argsObj = { file_path: target }
        return { name: 'read_image', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'read' }
      }
      const offset = positiveInt(input.offset ?? input.start_line ?? input.StartLine)
      const endLine = positiveInt(input.end_line ?? input.EndLine)
      const limit = positiveInt(input.limit) ?? (offset && endLine && endLine >= offset ? endLine - offset + 1 : undefined)
      const byteOffset = positiveInt(input.ByteOffset ?? input.byte_offset)
      const argsObj = {
        file_path: target,
        ...(offset ? { offset } : {}),
        ...(limit ? { limit } : {}),
        ...(!limit && endLine ? { end_line: endLine } : {}),
        ...(byteOffset ? { byte_offset: byteOffset } : {}),
      }
      return { name: 'read', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'read' }
    }
  }

  const isWrite = rawName === 'Write'
    || rawName === 'write'
    || rawName === 'write_to_file'
    || rawName === 'write_file'
    || (kind === 'edit' && rawName !== 'edit' && rawName !== 'search_replace' && rawName !== 'delete_file' && input.old_string === undefined && input.oldText === undefined && input.TargetContent === undefined && input.Target === undefined && !Array.isArray(input.Edits) && !Array.isArray(input.edits) && !Array.isArray(input.ReplacementChunks) && (
      typeof input.content === 'string'
      || typeof input.Content === 'string'
      || typeof input.CodeContent === 'string'
      || typeof input.file_text === 'string'
      || typeof input.file_content === 'string'
      || typeof input.contents === 'string'
    ))
  if (isWrite && path) {
    const content = input.content ?? input.Content ?? input.CodeContent ?? input.file_text ?? input.file_content ?? input.contents ?? ''
    const append = input.Append === true || input.append === true
    const argsObj = {
      file_path: path,
      content: typeof content === 'string' ? content : '',
      ...(append ? { append: true } : {}),
    }
    return { name: 'write', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'write' }
  }

  if (kind === 'edit' || kind === 'delete' || kind === 'move' || diffs.length > 0 || rawName === 'Edit' || rawName === 'edit' || rawName === 'MultiEdit' || rawName === 'NotebookEdit' || rawName === 'edit_file' || rawName === 'replace_file_content' || rawName === 'multi_replace_file_content' || rawName === 'search_replace' || rawName === 'delete_file') {
    const effectiveKind = rawName === 'delete_file' ? 'delete' : kind
    const uniquePaths = [...new Set([...diffs.map(item => item.path), ...(path ? [path] : [])])]
    if (uniquePaths.length > 1 || effectiveKind === 'delete' || effectiveKind === 'move') {
      const moveTargets = effectiveKind === 'move' ? moveEndpoints(input, uniquePaths) : null
      const patchPaths = moveTargets ? [moveTargets.from, moveTargets.to] : uniquePaths
      const argsObj = patchPaths.length > 0
        ? { input: buildMinimalPatch(patchPaths, effectiveKind, input, diffs) }
        : safeObject(input)
      return { name: 'apply_patch', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: effectiveKind ?? 'edit' }
    }
    if (uniquePaths.length === 1) {
      let oldString = typeof input.old_string === 'string'
        ? input.old_string
        : typeof input.old_str === 'string'
          ? input.old_str
          : typeof input.oldText === 'string'
            ? input.oldText
            : typeof input.TargetContent === 'string'
              ? input.TargetContent
              : typeof input.Target === 'string'
                ? input.Target
                : undefined
      let newString = typeof input.new_string === 'string'
        ? input.new_string
        : typeof input.new_str === 'string'
          ? input.new_str
          : typeof input.newText === 'string'
            ? input.newText
            : typeof input.ReplacementContent === 'string'
              ? input.ReplacementContent
              : typeof input.Replacement === 'string'
                ? input.Replacement
                : typeof input.new_source === 'string'
                  ? input.new_source
                  : undefined
      let replaceAll = typeof input.replace_all === 'boolean'
        ? input.replace_all
        : typeof input.AllowMultiple === 'boolean'
          ? input.AllowMultiple
          : undefined
      const editEntries = oldString === undefined && newString === undefined ? extractEditEntries(input) : []
      if (editEntries.length === 1) {
        oldString = editEntries[0].old_string
        newString = editEntries[0].new_string
        if (replaceAll === undefined && editEntries[0].replace_all !== undefined) replaceAll = editEntries[0].replace_all
      }
      if (oldString === undefined && newString === undefined && editEntries.length === 0 && diffs.length === 1) {
        oldString = diffs[0].oldText ?? ''
        newString = diffs[0].newText
      }
      const argsObj = {
        file_path: uniquePaths[0],
        ...(oldString !== undefined ? { old_string: oldString } : {}),
        ...(newString !== undefined ? { new_string: newString } : {}),
        ...(replaceAll !== undefined ? { replace_all: replaceAll } : {}),
        ...(editEntries.length > 1 ? { edits: editEntries } : {}),
      }
      return { name: 'edit', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'edit' }
    }
  }

  if (kind === 'execute' || terminal || command || rawName === 'Bash' || rawName === 'bash' || rawName === 'PowerShell' || rawName === 'powershell' || rawName === 'Shell' || rawName === 'run_command' || rawName === 'run_terminal_command') {
    const cmd = command || stripTitlePrefix(tool?.title) || 'command'
    const description = firstText(input.description, input.command_description, input.toolSummary, tool?.title) || cmd.slice(0, 120)
    const workdir = firstText(input.workdir, input.cwd, input.Cwd, input.working_directory, terminal?.cwd)
    const background = input.run_in_background === true || input.is_background === true || input.IsDaemon === true
    const argsObj = {
      command: cmd,
      description,
      ...(workdir ? { workdir } : {}),
      ...(background ? { run_in_background: true } : {}),
    }
    return { name: 'bash', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'execute' }
  }

  if (kind === 'fetch' || rawName === 'WebSearch' || rawName === 'WebFetch' || rawName === 'search_web' || rawName === 'read_url_content' || rawName === 'web_search' || rawName === 'web_fetch') {
    const web = webAction(tool ?? {}, input)
    if (web.mode === 'find' && web.url) {
      const pattern = firstText(input.action?.pattern, input.pattern, web.query)
      const argsObj = { url: web.url, ...(pattern ? { pattern } : {}) }
      return { name: 'web_fetch', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'fetch' }
    }
    if (web.mode === 'page' || (web.url && web.mode !== 'search')) {
      const argsObj = { url: web.url ?? firstText(input.url, input.Url, tool?.title) ?? '' }
      if (argsObj.url) return { name: 'web_fetch', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'fetch' }
    }
    if (web.queries.length > 0) {
      const argsObj = { queries: web.queries }
      return { name: 'web_search', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'fetch' }
    }
  }

  if (kind === 'search' || rawName === 'Grep' || rawName === 'Glob' || rawName === 'grep_search' || rawName === 'find_by_name' || rawName === 'list_dir' || rawName === 'LS' || rawName === 'grep' || rawName === 'glob' || rawName === 'find' || rawName === 'ls') {
    let searchPath = firstText(input.path, input.file_path, input.SearchPath, input.SearchDirectory, input.DirectoryPath, input.target_directory, input.directory)
    let explicitPattern = firstText(input.pattern, input.Pattern, input.glob_pattern, input.query, input.Query, input.SearchTerm, input.glob)
    if (!explicitPattern && typeof searchPath === 'string' && /[*?[\]{}]/u.test(searchPath)) {
      const normalized = searchPath.replace(/\\/gu, '/')
      const wildcardIdx = normalized.search(/[*?[\]{}]/u)
      const slashBefore = normalized.lastIndexOf('/', wildcardIdx)
      if (slashBefore >= 0) {
        const dirPart = normalized.slice(0, slashBefore) || '/'
        const patPart = normalized.slice(slashBefore + 1)
        if (patPart) {
          searchPath = dirPart
          explicitPattern = patPart
        }
      } else {
        explicitPattern = searchPath
        searchPath = undefined
      }
    }
    const pattern = explicitPattern || firstText((rawName === 'list_dir' || rawName === 'LS' || rawName === 'ls' || rawName === 'glob' || input.variant === 'ListDir') ? '*' : undefined, tool?.title)
    if (pattern) {
      const globCheckInput = explicitPattern && input.pattern === undefined ? { ...input, pattern: explicitPattern } : input
      if (isGlobTool(tool ?? {}, globCheckInput)) {
        const argsObj = { pattern, ...(searchPath ? { path: searchPath } : {}) }
        return { name: 'glob', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'search' }
      }
      const rawInclude = typeof input.include === 'string'
        ? input.include
        : typeof input.glob === 'string'
          ? input.glob
          : typeof input.Includes === 'string'
            ? input.Includes
            : Array.isArray(input.Includes) && input.Includes.length === 1 && typeof input.Includes[0] === 'string'
              ? input.Includes[0]
              : undefined
      const include = validInclude(rawInclude) ? rawInclude.trim() : undefined
      const argsObj = { pattern, ...(searchPath ? { path: searchPath } : {}), ...(include ? { include } : {}) }
      return { name: 'grep', argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: 'search' }
    }
  }

  const fallbackName = sanitizeToolName(rawName || tool?.kind || 'acp_tool')
  const baseArgs = safeObject(input)
  const title = stripTitlePrefix(tool?.title)
  const argsObj = Object.keys(baseArgs).length > 0
    ? baseArgs
    : title ? { description: title } : {}
  return { name: fallbackName, argumentsObj: argsObj, argumentsJson: JSON.stringify(argsObj), originalKind: kind ?? 'other' }
}

function resultBody(tool, terminal, originalKind) {
  const blocks = Array.isArray(tool?.content) ? tool.content.filter(Boolean) : []
  const raw = tool?.rawOutput
  const display = blocks.filter(plainText).map(block => unfence(unwrap(block).text)).join('\n')
  const rawBlocks = Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : []
  const io = [decodeByteText(raw?.stdout), decodeByteText(raw?.stderr)].filter(item => typeof item === 'string' && item).join('\n')
  const decodedRawOutput = decodeByteText(raw?.output)
  const terminalOutput = (originalKind === 'execute' || terminal) && (raw?.call_id == null || raw?.call_id === tool?.toolCallId)
    ? firstText(terminal?.text, raw?.output_for_prompt, raw?.aggregated_output) ?? (io || firstText(decodedRawOutput))
    : undefined
  const patchOutput = originalKind === 'edit' && raw?.call_id === tool?.toolCallId && typeof raw?.success === 'boolean' && isPlainObject(raw?.changes) ? io : undefined
  const grokText = firstText(
    raw?.output_for_prompt,
    raw?.FileContent?.raw_output,
    raw?.Content?.content,
    raw?.EditsApplied?.tool_output_for_prompt,
    raw?.TodosUpdated?.summary_for_prompt,
    raw?.output?.OkayOutput,
    raw?.output?.ErrorOutput,
  )
  const resourceLinks = blocks
    .map(unwrap)
    .filter(block => block?.type === 'resource_link')
    .map(block => firstText(block.title, block.uri))
    .filter(Boolean)
    .join('\n')
  const text = terminalOutput
    ?? (display || patchOutput || grokText || firstText(raw, decodedRawOutput, raw?.content, raw?.text, raw?.error?.message, raw?.error, raw?.message)
      || rawBlocks.filter(plainText).map(block => unfence(unwrap(block).text)).join('\n')
      || resourceLinks)
  return { text: typeof text === 'string' ? text : '', blocks, rawBlocks }
}

function exitStatusOf(tool, terminal, text = '') {
  const out = tool?.rawOutput ?? {}
  const lastExit = tool?.toolCallId && tool?._meta?.terminal_exit?.terminal_id === tool.toolCallId ? tool._meta.terminal_exit : null
  let exitCode = terminal?.exitCode
    ?? (out.call_id == null || out.call_id === tool?.toolCallId ? [out.exitCode, out.exit_code, out.return_code].find(Number.isInteger) : undefined)
    ?? (Number.isInteger(lastExit?.exit_code) ? lastExit.exit_code : undefined)
  if (exitCode === undefined && tool?.status === 'failed' && typeof text === 'string' && text) {
    const m = /^Exit code (\d+)(?:\r?\n|$)/u.exec(text.trimStart())
    if (m) exitCode = Number(m[1])
  }
  const signal = terminal?.signal ?? firstText(lastExit?.signal)
  return { exitCode, signal }
}

function parseNumberedRead(text) {
  if (!text) return null
  let rows = text.replace(/\r?\n$/u, '').split(/\r?\n/u)
  let declaredTotal
  while (rows.length > 0 && (/^Showing lines \d+-\d+ of (\d+)/u.test(rows[0]) || /^Partial read \(lines \d+-\d+ of (\d+)\)/u.test(rows[0]) || rows[0].startsWith('Created At:') || rows[0].startsWith('Completed At:'))) {
    const m = /of (\d+)/u.exec(rows[0])
    if (m) declaredTotal = Number(m[1])
    rows = rows.slice(1)
  }
  while (rows.length > 0 && /^\[File truncated(?:: showing \d+ of (\d+) lines)?\]$/u.test(rows.at(-1))) {
    const m = /of (\d+) lines\]$/u.exec(rows.at(-1))
    if (m) declaredTotal = Number(m[1])
    rows = rows.slice(0, -1)
  }
  if (!rows.length || rows.length > MAX_READ_LINES) return null
  const tryMatch = regex => {
    const parsed = []
    let previous = 0
    for (const line of rows) {
      const match = regex.exec(line)
      if (!match) return null
      const number = Number(match[1])
      if (!Number.isInteger(number) || number < 1 || number <= previous) return null
      previous = number
      parsed.push({ number, text: match[2] })
    }
    return parsed
  }
  const lines = tryMatch(/^\s*(\d+)(?:\t|→)(.*)$/u) ?? tryMatch(/^\s*(\d+): (.*)$/u)
  if (!lines) return null
  return { lines, declaredTotal }
}

function parsePlainRead(text, offset = 1) {
  if (!text) return null
  const rows = text.replace(/\r?\n$/u, '').split(/\r?\n/u)
  if (!rows.length || rows.length > MAX_READ_LINES) return null
  return rows.map((line, index) => ({ number: offset + index, text: line }))
}

function isLikelyPathLine(line) {
  const trimmed = line.trim()
  if (!trimmed || trimmed.length > 500 || /\s{2,}/u.test(trimmed)) return false
  if (/^\[.*\]$/u.test(trimmed) || /^(?:No |Found |Showing )/iu.test(trimmed)) return false
  return trimmed.includes('/') || trimmed.includes('\\') || /\.[A-Za-z0-9]{1,10}$/u.test(trimmed)
}

function parseSearchResult(raw, text, input = {}) {
  const mode = raw?.mode ?? input.output_mode
    ?? ([true, 'true'].includes(input['-c']) ? 'count' : [true, 'true'].includes(input['-l']) ? 'files_with_matches' : undefined)
  if (mode === 'count') return null
  if (Array.isArray(raw?.file_matches)) {
    const files = []
    let total = 0
    for (const entry of raw.file_matches) {
      const filePath = firstText(entry?.path)
      if (!filePath || !Array.isArray(entry.matches)) continue
      const matches = []
      for (const m of entry.matches) {
        const lineNumber = positiveInt(m?.line_number ?? m?.lineNumber)
        if (!lineNumber) continue
        const line = typeof m?.content === 'string' ? m.content : typeof m?.line === 'string' ? m.line : ''
        matches.push({ lineNumber, line })
        total++
      }
      if (matches.length) files.push({ path: filePath, matches })
    }
    if (files.length) {
      const truncated = raw.truncated === true || (Number.isInteger(raw.total_matches) && raw.total_matches > total)
      return { shape: 'matches', files, total, truncated }
    }
  }
  const paths = raw?.filenames ?? raw?.paths
  const listed = Array.isArray(paths) && paths.every(item => typeof item === 'string' && item.trim())
  if (mode !== 'content' && listed && (paths.length || !text)) {
    return { shape: 'paths', paths: [...paths], total: paths.length, truncated: raw?.truncated === true }
  }
  const output = mode === 'content' ? firstText(raw?.content, text) : firstText(raw?.Content?.content, text)
  if (!output) return null
  let truncated = raw?.truncated === true
  let rows = output.replace(/\r?\n$/u, '').split(/\r?\n/u)
  while (rows.length > 0 && (/^(?:\.\.\.|…)\s*\(?\d+\s+more/iu.test(rows.at(-1).trim()) || /^\[(?:output )?truncated/iu.test(rows.at(-1).trim()))) {
    truncated = true
    rows = rows.slice(0, -1)
  }
  rows = rows.filter(line => line.trim() !== '' && line.trim() !== '--')
  if (!rows.length) return null

  if (mode === 'files_with_matches') {
    if (rows.every(isLikelyPathLine)) {
      const cleaned = rows.map(line => line.trim())
      return { shape: 'paths', paths: cleaned, total: cleaned.length, truncated }
    }
    return null
  }

  const files = new Map()
  const single = mode === 'content' && listed && paths.length === 1 && (raw?.numFiles == null || raw.numFiles === 1) ? paths[0] : null
  let allMatches = true
  for (const line of rows) {
    if (!single && mode === 'content' && /^\d+:/u.test(line)) { allMatches = false; break }
    const bare = single && /^(\d+):(.*)$/u.exec(line)
    const match = bare ? [null, single, bare[1], bare[2]] : /^(.+?):(\d+):(.*)$/u.exec(line)
    if (!match || !Number.isInteger(Number(match[2])) || Number(match[2]) < 1) { allMatches = false; break }
    if (!files.has(match[1])) files.set(match[1], { path: match[1], matches: [] })
    files.get(match[1]).matches.push({ lineNumber: Number(match[2]), line: match[3] })
  }
  if (allMatches && files.size) {
    return { shape: 'matches', files: [...files.values()], total: rows.length, truncated }
  }
  if (mode !== 'content' && rows.every(isLikelyPathLine)) {
    const cleaned = rows.map(line => line.trim())
    return { shape: 'paths', paths: cleaned, total: cleaned.length, truncated }
  }
  return null
}

function parseStructuredWebSearch(raw, text) {
  const list = Array.isArray(raw?.sources) ? raw.sources : Array.isArray(raw?.results) ? raw.results : null
  if (!list) return null
  const sources = []
  const seen = new Set()
  for (const item of list) {
    if (!isPlainObject(item)) continue
    const url = webAddress(firstText(item.url, item.link, item.href))
    if (!url || seen.has(url)) continue
    seen.add(url)
    const title = firstText(item.title, item.name)
    const snippet = firstText(item.snippet, item.description, item.excerpt)
    const publishedAt = firstText(item.publishedAt, item.published_at, item.date)
    sources.push({
      url,
      ...(title ? { title } : {}),
      ...(snippet ? { snippet } : {}),
      ...(publishedAt ? { publishedAt } : {}),
    })
  }
  const answer = firstText(raw?.answer, raw?.summary, text)
  if (!sources.length && !answer) return null
  return {
    sources,
    ...(answer ? { answer } : {}),
    truncated: raw?.truncated === true,
  }
}

// external: Claude Code WebSearch formats hits as "Title (url)".
function parseWebSearchSources(text) {
  if (!text) return null
  const sources = []
  const seen = new Set()
  const answerLines = []
  const pushSource = (title, rawUrl) => {
    const url = webAddress(rawUrl)
    if (!url || seen.has(url)) return false
    seen.add(url)
    sources.push({ ...(title ? { title: title.trim() } : {}), url })
    return true
  }
  for (const line of text.split(/\r?\n/u)) {
    const paren = /^(.+) \((https?:\/\/[^\s)]+)\)$/iu.exec(line)
    if (paren && pushSource(paren[1], paren[2])) continue
    const md = /^(?:[-*•]\s+|\[\d+\]\s+|\d+\.\s+)?\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)\s*$/iu.exec(line.trim())
    if (md && pushSource(md[1], md[2])) continue
    if (/^Sources:\s*$/iu.test(line.trim())) continue
    if (line.trim()) answerLines.push(line)
  }
  if (!sources.length) return null
  const answer = answerLines.join('\n').trim()
  return { sources, ...(answer ? { answer } : {}), truncated: false }
}

function isCallFailed(tool, originalKind, exitCode, signal) {
  const out = tool?.rawOutput
  if (tool?.status === 'failed') return true
  if (out?.timed_out === true) return true
  if (out?.output && Object.hasOwn(out.output, 'ErrorOutput') && out.output.ErrorOutput != null) return true
  if (originalKind === 'mcp') return out?.isError === true || out?.is_error === true
  if (out?.isError === true || out?.is_error === true) return true
  if (exitCode !== undefined && exitCode !== 0) return true
  if (signal) return true
  return false
}

function matchOptionOrCustom(rawValue, options) {
  const values = Array.isArray(rawValue)
    ? rawValue.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim())
    : typeof rawValue === 'string' && rawValue.trim()
      ? [rawValue.trim()]
      : []
  if (!values.length) return { selected: [] }
  const optLabels = Array.isArray(options) ? options.map(o => o.label).filter(l => typeof l === 'string' && l.trim()) : []
  if (!optLabels.length) return { selected: [], custom: values.join(', ') }
  const selected = []
  const customParts = []
  for (const val of values) {
    const cleanVal = stripRecommendedLabel(val).label
    const matched = optLabels.find(l => l === val || stripRecommendedLabel(l).label === cleanVal)
    if (matched) {
      const stripped = stripRecommendedLabel(matched).label
      selected.push(optLabels.some(l => l === stripped && l !== matched) ? matched : stripped)
    } else {
      customParts.push(val)
    }
  }
  return { selected, ...(customParts.length ? { custom: customParts.join(', ') } : {}) }
}

function parseAskQuestionAnswers(questions, tool, text) {
  if (!Array.isArray(questions) || !questions.length) return null
  const tryObject = obj => {
    if (!isPlainObject(obj)) return null
    if (Array.isArray(obj.answers)) {
      const byId = new Map()
      for (const item of obj.answers) {
        if (!isPlainObject(item) || typeof item.id !== 'string' || !Array.isArray(item.selected)) return null
        if (!item.selected.every(v => typeof v === 'string')) return null
        if (item.custom !== undefined && typeof item.custom !== 'string') return null
        byId.set(item.id, item)
      }
      if (questions.every(q => byId.has(q.id))) {
        return questions.map(q => {
          const item = byId.get(q.id)
          return {
            id: q.id,
            selected: [...item.selected],
            ...(item.custom !== undefined && item.custom !== '' ? { custom: item.custom } : {}),
          }
        })
      }
    }
    if (isPlainObject(obj.answers)) {
      const map = obj.answers
      const matched = questions.map(q => {
        const entry = Object.hasOwn(map, q.id) ? map[q.id]
          : Object.hasOwn(map, q.question) ? map[q.question] : undefined
        if (entry === undefined) return null
        const rawVal = isPlainObject(entry) && Array.isArray(entry.answers) ? entry.answers : entry
        return { id: q.id, ...matchOptionOrCustom(rawVal, q.options) }
      })
      if (matched.some(Boolean)) {
        return matched.map((item, idx) => item ?? { id: questions[idx].id, selected: [] })
      }
    }
    return null
  }
  const fromRaw = tryObject(tool?.rawOutput)
  if (fromRaw) return fromRaw
  if (typeof text === 'string' && text.trim()) {
    if (text.trim().startsWith('{')) {
      try {
        const fromJson = tryObject(JSON.parse(text))
        if (fromJson) return fromJson
      } catch {}
    }
    const pairs = new Map()
    const pairRe = /"((?:[^"\\]|\\.)+)"\s*=\s*"((?:[^"\\]|\\.)*)"/gu
    let m
    while ((m = pairRe.exec(text)) !== null) {
      const k = m[1].replace(/\\(["\\])/gu, '$1').trim()
      const v = m[2].replace(/\\(["\\])/gu, '$1').trim()
      if (k) pairs.set(k, v)
    }
    if (pairs.size > 0) {
      const matched = questions.map(q => {
        const val = pairs.get(q.question) ?? pairs.get(q.id)
        if (val === undefined) return null
        return { id: q.id, ...matchOptionOrCustom(val, q.options) }
      })
      if (matched.some(Boolean)) {
        return matched.map((item, idx) => item ?? { id: questions[idx].id, selected: [] })
      }
    }
  }
  return null
}

function askQuestionError(code, reason) {
  return {
    content: [{ type: 'text', text: reason }],
    isError: true,
    error: { name: 'UserQuestionError', code, reason },
  }
}

export function mapToolResult(mappedCall, tool, terminal, { cwd, aborted = false, interrupted = false, savedImages = [], subagentName, interaction, interactionResult, interactionExpired } = {}) {
  if (mappedCall.name === 'ask_user_question') {
    const questions = Array.isArray(mappedCall.argumentsObj?.questions) ? mappedCall.argumentsObj.questions : []
    if (aborted || interrupted || interactionExpired) {
      return askQuestionError('ASK_ABORTED', 'ask_user_question was aborted before the user answered')
    }
    if (tool?.status === 'cancelled' || tool?.status === 'canceled') {
      return askQuestionError('ASK_CANCELLED', 'the user cancelled ask_user_question')
    }
    if (interaction && interactionResult) {
      const paired = pairAnswersToQuestions(questions, interaction, interactionResult)
      if (paired?.status === 'cancelled' || paired?.status === 'declined') {
        return askQuestionError('ASK_CANCELLED', 'the user cancelled ask_user_question')
      }
      if (paired?.answers?.length) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ answers: paired.answers }) }],
          isError: false,
        }
      }
    }
    const { text } = resultBody(tool, terminal, mappedCall.originalKind)
    const { exitCode, signal } = exitStatusOf(tool, terminal, text)
    const failed = isCallFailed(tool, mappedCall.originalKind, exitCode, signal)
    if (!failed) {
      const parsed = parseAskQuestionAnswers(questions, tool, text)
      if (parsed) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ answers: parsed }) }],
          isError: false,
        }
      }
    } else if (/cancel|declin|dismiss|reject/iu.test(text)) {
      return askQuestionError('ASK_CANCELLED', 'the user cancelled ask_user_question')
    }
  }
  if (aborted || interrupted || tool?.status === 'cancelled' || tool?.status === 'canceled') {
    const label = aborted ? 'Tool execution canceled' : 'Tool execution interrupted'
    return {
      content: [{ type: 'text', text: label }],
      isError: true,
      error: { name: aborted ? 'AbortError' : 'Interrupted', code: aborted ? 'ABORTED' : 'interrupted', reason: label },
    }
  }
  const { name, argumentsObj, originalKind } = mappedCall
  const { text } = resultBody(tool, terminal, originalKind)
  const { exitCode, signal } = exitStatusOf(tool, terminal, text)
  const failed = isCallFailed(tool, originalKind, exitCode, signal)
  const imageBlocks = Array.isArray(savedImages) ? savedImages.filter(Boolean).map(attachment => ({ type: 'image', attachment })) : []

  if (name === 'bash') {
    const resolvedCwd = firstText(terminal?.cwd, tool?.rawOutput?.current_dir, argumentsObj.workdir, cwd)
    const meta = resolvedCwd && resolvedCwd.startsWith('/') ? { cwd: resolvedCwd } : undefined
    const hasExitSignal = signal !== undefined || exitCode !== undefined
    if (failed && !hasExitSignal && !text) {
      return {
        content: [{ type: 'text', text: 'Command failed' }],
        isError: true,
        error: { name: 'ToolExecutionError', code: 'EXECUTION_FAILED', reason: 'Command failed' },
        ...(meta ? { meta } : {}),
      }
    }
    let output = text
    if (signal) output = `${output}\n[killed by signal: ${signal}]`
    else if (exitCode !== undefined && exitCode !== 0) output = `${output}\n[exit code: ${exitCode}]`
    return {
      content: [{ type: 'text', text: output }, ...imageBlocks],
      isError: failed && !hasExitSignal,
      ...(failed && !hasExitSignal ? { error: { name: 'ToolExecutionError', code: 'EXECUTION_FAILED' } } : {}),
      ...(meta ? { meta } : {}),
    }
  }

  if (name === 'read_image' && !failed) {
    const filePath = argumentsObj.file_path
    if (filePath && imageBlocks.length > 0) {
      return {
        content: [
          { type: 'text', text: `<path>${filePath}</path>\n<type>image</type>\n<content>\n${text || 'Image loaded.'}\n</content>` },
          ...imageBlocks,
        ],
        isError: false,
        meta: { path: filePath },
      }
    }
    return {
      content: [{ type: 'text', text: text || '(image loaded)' }, ...imageBlocks],
      isError: false,
      ...(filePath ? { meta: { path: filePath } } : {}),
    }
  }

  if (name === 'read' && !failed) {
    const filePath = argumentsObj.file_path
    const lang = languageForFilePath(filePath)
    const fileContent = isPlainObject(tool?.rawOutput?.FileContent) ? tool.rawOutput.FileContent : null
    const offsetArg = positiveInt(fileContent?.offset) ?? positiveInt(argumentsObj.offset) ?? 1
    const rawFileText = typeof fileContent?.raw_output === 'string' ? fileContent.raw_output : undefined
    const readText = rawFileText ?? text
    const numbered = parseNumberedRead(readText)
    const lines = numbered?.lines ?? parsePlainRead(readText, offsetArg)
    if (filePath && lines && lines.length > 0 && imageBlocks.length === 0) {
      const offset = lines[0].number
      const totalLines = Math.max(lines.at(-1).number, positiveInt(fileContent?.total_lines) ?? numbered?.declaredTotal ?? 0)
      const body = lines.map(line => `${line.number}\t${line.text}`).join('\n')
      return {
        content: [{ type: 'text', text: `<path>${filePath}</path>\n<type>file</type>\n<content>\n${body}\n</content>` }],
        isError: false,
        meta: { path: filePath, offset, lines, totalLines, ...(lang ? { lang } : {}) },
      }
    }
    return {
      content: [{ type: 'text', text: readText || (imageBlocks.length ? 'Image loaded.' : '(empty)') }, ...imageBlocks],
      isError: false,
      ...(filePath ? { meta: { path: filePath, ...(lang ? { lang } : {}) } } : {}),
    }
  }

  if ((name === 'write' || name === 'edit' || name === 'apply_patch') && !failed) {
    let diffs = diffsFromTool(tool ?? {})
    if (!diffs.length && name === 'apply_patch') {
      diffs = diffsFromApplyPatchFallback(tool ?? {}, argumentsObj)
    }
    const filePath = argumentsObj.file_path ?? diffs[0]?.path
    if (!diffs.length && filePath) {
      if (name === 'edit') {
        const batchEdits = Array.isArray(argumentsObj.edits) && argumentsObj.edits.length > 0
          ? argumentsObj.edits
          : extractEditEntries(tool?.rawInput)
        if (batchEdits.length > 0) {
          diffs = batchEdits
            .map(entry => {
              const newText = typeof entry.new_string === 'string' ? entry.new_string : typeof entry.newText === 'string' ? entry.newText : typeof entry.new_str === 'string' ? entry.new_str : undefined
              if (newText === undefined) return null
              const oldText = typeof entry.old_string === 'string' ? entry.old_string : typeof entry.oldText === 'string' ? entry.oldText : typeof entry.old_str === 'string' ? entry.old_str : null
              return { path: filePath, oldText, newText }
            })
            .filter(Boolean)
        } else {
          const newText = typeof argumentsObj.new_string === 'string'
            ? argumentsObj.new_string
            : typeof argumentsObj.newText === 'string'
              ? argumentsObj.newText
              : typeof argumentsObj.new_str === 'string'
                ? argumentsObj.new_str
                : undefined
          if (newText !== undefined) {
            const oldText = typeof argumentsObj.old_string === 'string'
              ? argumentsObj.old_string
              : typeof argumentsObj.oldText === 'string'
                ? argumentsObj.oldText
                : typeof argumentsObj.old_str === 'string'
                  ? argumentsObj.old_str
                  : null
            diffs = [compactDiffEntry({ path: filePath, oldText, newText })]
          }
        }
      } else if (name === 'write' && typeof argumentsObj.content === 'string') {
        diffs = [compactDiffEntry({ path: filePath, oldText: argumentsObj.append === true ? '' : null, newText: argumentsObj.content })]
      }
    }
    diffs = diffs.map(compactDiffEntry)
    const meta = {
      ...(filePath ? { path: filePath } : {}),
      ...(diffs.length > 0 ? { diffs } : {}),
    }
    return {
      content: [{ type: 'text', text: text || (filePath ? `Updated ${filePath}` : 'Applied changes') }],
      isError: false,
      ...(Object.keys(meta).length > 0 ? { meta } : {}),
    }
  }

  if ((name === 'grep' || name === 'glob') && !failed) {
    const parsed = parseSearchResult(tool?.rawOutput, text, isPlainObject(tool?.rawInput) ? tool.rawInput : {})
    if (parsed && ((name === 'grep' && (parsed.shape === 'matches' || parsed.shape === 'paths')) || (name === 'glob' && parsed.shape === 'paths'))) {
      const fallbackText = parsed.shape === 'paths'
        ? parsed.paths.join('\n')
        : parsed.files.flatMap(file => file.matches.map(m => `${file.path}:${m.lineNumber}:${m.line}`)).join('\n')
      return {
        content: [{ type: 'text', text: text || fallbackText }],
        isError: false,
        meta: parsed,
      }
    }
    return {
      content: [{ type: 'text', text: text || '(no matches)' }],
      isError: false,
    }
  }

  if (name === 'web_search' && !failed) {
    const parsed = parseStructuredWebSearch(tool?.rawOutput, text) ?? parseWebSearchSources(text)
    if (parsed) {
      return {
        content: [{ type: 'text', text }],
        isError: false,
        meta: parsed,
      }
    }
    return { content: [{ type: 'text', text: text || '(no results)' }], isError: false }
  }

  if (name === 'web_fetch' && !failed) {
    const url = argumentsObj.url
    const statusCode = Number.isInteger(tool?.rawOutput?.statusCode) ? tool.rawOutput.statusCode : 200
    return {
      content: [{ type: 'text', text: text || '(empty response)' }, ...imageBlocks],
      isError: false,
      ...(url ? { meta: { url, statusCode, truncated: false } } : {}),
    }
  }

  if (name === 'todo_write' && !failed) {
    return {
      content: [{ type: 'text', text: text || 'Updated task list.' }],
      isError: false,
    }
  }

  if (name === 'subagent' && !failed && !text && typeof subagentName === 'string' && subagentName) {
    return {
      content: [{ type: 'text', text: `started subagent ${subagentName}` }],
      isError: false,
      meta: { kind: 'activation', name: subagentName },
    }
  }

  if (failed) {
    const reason = text || 'Tool execution failed'
    return {
      content: [{ type: 'text', text: reason }, ...imageBlocks],
      isError: true,
      error: { name: 'ToolExecutionError', code: 'EXECUTION_FAILED', reason: reason.slice(0, 400) },
    }
  }

  const structuredText = !text && originalKind === 'mcp' && tool?.rawOutput?.structuredContent !== undefined
    ? JSON.stringify(tool.rawOutput.structuredContent, null, 2)
    : text
  return {
    content: [{ type: 'text', text: structuredText || 'Completed' }, ...imageBlocks],
    isError: false,
  }
}

function normalizeTodoStatus(raw) {
  if (raw === 'completed' || raw === 'done' || raw === 'skipped') return 'completed'
  if (raw === 'in_progress' || raw === 'active' || raw === 'running') return 'in_progress'
  return 'pending'
}

export function mapPlanTodos(entries) {
  if (!Array.isArray(entries)) return []
  const seen = new Set()
  const todos = []
  for (const entry of entries) {
    const base = typeof entry?.content === 'string' ? entry.content.trim()
      : typeof entry?.text === 'string' ? entry.text.trim()
        : typeof entry?.title === 'string' ? entry.title.trim() : ''
    if (!base) continue
    const content = entry.status === 'skipped' && !/\(skipped\)$/iu.test(base)
      ? `${base} (skipped)`
      : entry.status === 'failed' && !/\(failed\)$/iu.test(base)
        ? `${base} (failed)`
        : base
    if (seen.has(content)) continue
    seen.add(content)
    todos.push({ content, status: normalizeTodoStatus(entry.status) })
  }
  return todos
}
