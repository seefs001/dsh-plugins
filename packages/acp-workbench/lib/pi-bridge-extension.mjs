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

const isDshMcpTool = name => typeof name === 'string' && (name.startsWith('mcp__dsh_agents__') || name.startsWith('mcp__dsh_mcp__'))

export default function dshPiBridgeExtension(pi) {
  const state = {
    mode: 'default',
    systemPromptAppend: '',
    additionalDirectories: [],
    registeredMcp: new Set(),
    alwaysAllowedTools: new Set(),
  }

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
    const sections = []
    if (state.systemPromptAppend) sections.push(state.systemPromptAppend)
    if (state.additionalDirectories.length > 0) {
      sections.push(`Additional workspace directories:\n${state.additionalDirectories.map(dir => `- ${dir}`).join('\n')}`)
    }
    if (state.mode === 'plan') {
      sections.push('Plan mode is active. Inspect and plan only; file edits, writes, and shell execution are disabled until the user switches back to Agent mode.')
    }
    if (!sections.length) return undefined
    const basePrompt = typeof event?.systemPrompt === 'string' ? event.systemPrompt : ''
    const extra = sections.join('\n\n')
    return { systemPrompt: basePrompt ? `${basePrompt}\n\n${extra}` : extra }
  })

  pi.on('tool_call', async (event, extCtx) => {
    const toolName = typeof event?.toolName === 'string' ? event.toolName : ''
    if (state.mode === 'default') return undefined

    if (state.mode === 'plan') {
      if (READ_ONLY_TOOLS.has(toolName)) return undefined
      return {
        block: true,
        reason: 'Plan mode is active (read-only). Switch to Agent mode to edit files or run commands.',
      }
    }

    if (state.mode === 'accept-edits') {
      if (READ_ONLY_TOOLS.has(toolName) || EDIT_TOOLS.has(toolName) || isDshMcpTool(toolName)) {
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
      if (READ_ONLY_TOOLS.has(toolName)) return undefined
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
