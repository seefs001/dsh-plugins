const VALID_MODES = new Set(['default', 'accept-edits', 'plan', 'ask'])

const READ_ONLY_TOOLS = new Set([
  'read',
  'grep',
  'find',
  'ls',
  'tool_search',
  'list_mcp_resources',
  'list_mcp_resource_templates',
  'read_mcp_resource',
  'mcp__dsh_agents__list_providers',
  'mcp__dsh_agents__list_agents',
  'mcp__dsh_agents__read_agent_result',
  'mcp__dsh_mcp__list_tools',
  'mcp__dsh_mcp__get_tool_schema',
])

const EDIT_TOOLS = new Set(['write', 'edit'])

const READ_ONLY_DSH_TOOLS = new Set([
  'github_fetch',
  'grok_search',
  'openai_search',
  'cordis_inspect',
  'cordis_inspect_list',
  'cordis_inspect_query',
  'cordis_inspect_self',
  'plugin_market',
  'session_search',
  'session_trace',
  'session_event_read',
  'session_event_search',
  'session_event_trace',
  'canvas_check',
])

const READ_ONLY_DSH_TOOL_ACTIONS = new Map([
  ['paseo_sync', new Set(['status', 'check', 'validate'])],
  ['branch_switcher', new Set(['list'])],
  ['plugin_manager', new Set(['list'])],
  ['session_projects', new Set(['list'])],
  ['title_model', new Set(['get'])],
])

function parseObject(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch {}
  }
  return null
}

function isReadOnlyDshToolCall(tool, args) {
  if (typeof tool !== 'string' || !tool) return false
  if (READ_ONLY_DSH_TOOLS.has(tool)) return true
  const allowedActions = READ_ONLY_DSH_TOOL_ACTIONS.get(tool)
  if (!allowedActions) return false
  const parsed = parseObject(args)
  const action = typeof parsed?.action === 'string' ? parsed.action.trim() : ''
  return allowedActions.has(action)
}

function isReadOnlyMcpCall(toolName, input) {
  if (READ_ONLY_TOOLS.has(toolName)) return true
  if (toolName === 'mcp__dsh_mcp__call_tool') {
    const server = typeof input?.server === 'string' ? input.server.trim() : ''
    const tool = typeof input?.tool === 'string' ? input.tool.trim() : ''
    if (server === 'dsh_tools') return isReadOnlyDshToolCall(tool, input?.arguments)
  }
  return false
}

function escapeXmlText(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

export default function dshPiBridgeExtension(pi) {
  const state = {
    mode: 'default',
    systemPromptAppend: '',
    additionalDirectories: [],
    registeredMcp: new Set(),
    alwaysAllowedTools: new Set(),
  }

  const delivered = {
    planActive: false,
    dirsKey: '',
  }

  const resetDelivered = () => {
    delivered.planActive = false
    delivered.dirsKey = ''
  }

  pi.on('session_start', resetDelivered)
  pi.on('session_compact', resetDelivered)

  pi.registerCommand('__dsh_bridge', {
    description: 'Internal DSH host bridge synchronization command',
    handler: async args => {
      let msg
      try {
        msg = JSON.parse(typeof args === 'string' ? args.trim() : '')
      } catch {
        return
      }
      if (!msg || typeof msg !== 'object') return

      if (typeof msg.mode === 'string' && VALID_MODES.has(msg.mode)) {
        state.mode = msg.mode
      }
      if (typeof msg.systemPromptAppend === 'string') {
        state.systemPromptAppend = msg.systemPromptAppend.trim()
      }
      if (Array.isArray(msg.additionalDirectories)) {
        state.additionalDirectories = msg.additionalDirectories
          .filter(dir => typeof dir === 'string' && dir.trim())
          .map(dir => dir.trim())
      }
      if (Array.isArray(msg.mcpServers)) {
        const nextNames = new Set()
        for (const entry of msg.mcpServers) {
          if (entry && typeof entry.name === 'string' && entry.name.trim() && entry.config && typeof entry.config === 'object') {
            nextNames.add(entry.name.trim())
          }
        }
        for (const prevName of state.registeredMcp) {
          if (!nextNames.has(prevName)) {
            try { pi.unregisterMcpServer?.(prevName) } catch {}
            state.registeredMcp.delete(prevName)
          }
        }
        for (const entry of msg.mcpServers) {
          if (!entry || typeof entry.name !== 'string' || !entry.name.trim() || !entry.config || typeof entry.config !== 'object') continue
          const serverName = entry.name.trim()
          try {
            pi.registerMcpServer?.(serverName, entry.config)
            state.registeredMcp.add(serverName)
          } catch {}
        }
      }
    },
  })

  pi.on('before_agent_start', event => {
    const result = {}
    if (state.systemPromptAppend) {
      const basePrompt = typeof event?.systemPrompt === 'string' ? event.systemPrompt : ''
      result.systemPrompt = basePrompt ? `${basePrompt}\n\n${state.systemPromptAppend}` : state.systemPromptAppend
    }
    const deltaBlocks = []
    const nextDirsKey = state.additionalDirectories.join('\n')
    if (nextDirsKey !== delivered.dirsKey) {
      if (state.additionalDirectories.length > 0) {
        const listing = state.additionalDirectories.map(dir => `- ${escapeXmlText(dir)}`).join('\n')
        deltaBlocks.push(`<dsh-state source="dsh/workspaces">\nAdditional workspace directories:\n${listing}\n</dsh-state>`)
      } else {
        deltaBlocks.push('<dsh-state source="dsh/workspaces" cleared="true"></dsh-state>')
      }
      delivered.dirsKey = nextDirsKey
    }
    const planActive = state.mode === 'plan'
    if (planActive !== delivered.planActive) {
      if (planActive) {
        deltaBlocks.push('<dsh-rule source="dsh/plan" op="set">\nPlan mode is active. Inspect and plan only; file edits, writes, and shell execution are disabled until the user switches back to Agent mode.\n</dsh-rule>')
      } else {
        deltaBlocks.push('<dsh-rule source="dsh/plan" op="revoke">\nPlan mode ended. Earlier plan-only restrictions no longer apply.\n</dsh-rule>')
      }
      delivered.planActive = planActive
    }
    if (deltaBlocks.length > 0) {
      result.message = {
        customType: 'dsh-bridge-state',
        content: deltaBlocks.join('\n\n'),
        display: false,
      }
    }
    return Object.keys(result).length > 0 ? result : undefined
  })

  pi.on('tool_call', async (event, extCtx) => {
    const toolName = typeof event?.toolName === 'string' ? event.toolName : ''
    if (state.mode === 'default') return undefined

    if (state.mode === 'plan') {
      if (isReadOnlyMcpCall(toolName, event?.input)) return undefined
      return {
        block: true,
        reason: 'Plan mode is active (read-only). Switch to Agent mode to edit files or run commands.',
      }
    }

    if (state.mode === 'accept-edits') {
      if (isReadOnlyMcpCall(toolName, event?.input) || EDIT_TOOLS.has(toolName)) {
        return undefined
      }
      if (state.alwaysAllowedTools.has(toolName)) return undefined
      const title = `__DSH_PERMISSION__:${JSON.stringify({
        toolCallId: event?.toolCallId ?? '',
        toolName,
        input: event?.input ?? {},
      })}`
      const answer = await extCtx?.ui?.select?.(title, ['allow_once', 'allow_always', 'reject_once'])
      if (answer === 'allow_always') {
        if (toolName) state.alwaysAllowedTools.add(toolName)
        return undefined
      }
      if (answer === 'allow_once') return undefined
      return { block: true, reason: 'Permission denied by user.' }
    }

    if (state.mode === 'ask') {
      if (isReadOnlyMcpCall(toolName, event?.input)) return undefined
      if (state.alwaysAllowedTools.has(toolName)) return undefined
      const title = `__DSH_PERMISSION__:${JSON.stringify({
        toolCallId: event?.toolCallId ?? '',
        toolName,
        input: event?.input ?? {},
      })}`
      const answer = await extCtx?.ui?.select?.(title, ['allow_once', 'allow_always', 'reject_once'])
      if (answer === 'allow_always') {
        if (toolName) state.alwaysAllowedTools.add(toolName)
        return undefined
      }
      if (answer === 'allow_once') return undefined
      return { block: true, reason: 'Permission denied by user.' }
    }

    return undefined
  })
}
