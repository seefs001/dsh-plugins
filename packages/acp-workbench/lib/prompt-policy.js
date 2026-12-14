export const HOST_PROMPT = {
  cuaSection: 'computer-use:dsh-cua',
  cuaTool: 'cua_run_code',
  prefixes: [
    'harness:', 'deployment:', 'tool:', 'tools:', 'mcp:', 'context:', 'ui:',
    // external: forwarding DSH app:web-surface in Antigravity systemPrompt.append triggers HTTP 429 loops
    'app:', 'web:', 'computer-use:', 'browser-use:', 'cua:', 'timeline:', 'team:',
  ],
}

export function isPluginSection(name) {
  if (name === 'tool:structured_output' || name === HOST_PROMPT.cuaSection) return true
  return name !== 'mcp-resource-servers' && !HOST_PROMPT.prefixes.some(prefix => name.startsWith(prefix))
}
