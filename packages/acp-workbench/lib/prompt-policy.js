export const PROMPT_SECTION_ROLES = {
  hostBase: 'host-base',
  hostTool: 'host-tool',
  runtimePreset: 'runtime-preset',
  modePolicy: 'mode-policy',
}

const PROMPT_SECTION_ROLE_REGISTRY_KEY = Symbol.for('dsh-plugins.prompt-section-roles.v1')
const VALID_PROMPT_SECTION_ROLES = new Set(Object.values(PROMPT_SECTION_ROLES))

export const HOST_PROMPT = {
  cuaSection: 'computer-use:dsh-cua',
  cuaTool: 'cua_run_code',
  // external: forwarding DSH app:web-surface in Antigravity systemPrompt.append triggers HTTP 429 loops
  hostBasePrefixes: ['harness:', 'deployment:', 'mcp:', 'context:', 'ui:', 'app:', 'web:', 'timeline:', 'team:'],
  hostToolPrefixes: ['tool:', 'tools:', 'computer-use:', 'browser-use:', 'cua:'],
  runtimePresetPrefixes: ['pi-tools:', 'plan:'],
}

export function registerPromptSectionRole(name, role) {
  if (typeof name !== 'string' || !name.trim() || !VALID_PROMPT_SECTION_ROLES.has(role)) return () => {}
  const registry = globalThis[PROMPT_SECTION_ROLE_REGISTRY_KEY] instanceof Map
    ? globalThis[PROMPT_SECTION_ROLE_REGISTRY_KEY]
    : (globalThis[PROMPT_SECTION_ROLE_REGISTRY_KEY] = new Map())
  let entries = registry.get(name)
  if (!(entries instanceof Map)) {
    entries = new Map()
    registry.set(name, entries)
  }
  const token = Symbol(name)
  entries.set(token, role)
  let disposed = false
  return () => {
    if (disposed) return
    disposed = true
    entries.delete(token)
    if (entries.size === 0 && registry.get(name) === entries) registry.delete(name)
  }
}

export function classifyPromptSection(name) {
  if (typeof name !== 'string' || !name) return PROMPT_SECTION_ROLES.hostBase
  const registry = globalThis[PROMPT_SECTION_ROLE_REGISTRY_KEY]
  const entries = registry instanceof Map ? registry.get(name) : undefined
  if (entries instanceof Map && entries.size > 0) {
    let current
    for (const value of entries.values()) current = value
    if (VALID_PROMPT_SECTION_ROLES.has(current)) return current
  }
  if (name === 'tool:structured_output' || name === HOST_PROMPT.cuaSection) return PROMPT_SECTION_ROLES.modePolicy
  if (name === 'mcp-resource-servers') return PROMPT_SECTION_ROLES.hostBase
  if (HOST_PROMPT.runtimePresetPrefixes.some(prefix => name.startsWith(prefix))) return PROMPT_SECTION_ROLES.runtimePreset
  if (HOST_PROMPT.hostToolPrefixes.some(prefix => name.startsWith(prefix))) return PROMPT_SECTION_ROLES.hostTool
  if (HOST_PROMPT.hostBasePrefixes.some(prefix => name.startsWith(prefix))) return PROMPT_SECTION_ROLES.hostBase
  return PROMPT_SECTION_ROLES.modePolicy
}

export function isPluginSection(name) {
  const role = classifyPromptSection(name)
  return role === PROMPT_SECTION_ROLES.runtimePreset || role === PROMPT_SECTION_ROLES.modePolicy
}

export function isPluginModeSection(name) {
  return classifyPromptSection(name) === PROMPT_SECTION_ROLES.modePolicy
}
