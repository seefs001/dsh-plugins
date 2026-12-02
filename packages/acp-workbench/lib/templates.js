import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const PROVIDER_TEMPLATES = [
  { id: 'grok-build', label: 'Grok Build', bin: 'grok', args: ['agent', 'stdio'], defaultProvider: true },
  { id: 'antigravity', label: 'Antigravity', bin: 'agy', args: ['acp'], defaultProvider: true },
  // external: @agentclientprotocol/claude-agent-acp serves ACP on stdio without CLI arguments
  { id: 'claude-code', label: 'Claude Code', bin: 'claude-agent-acp', args: [], defaultProvider: true },
  { id: 'pi', label: 'Pi', bin: 'pi', args: ['--mode', 'rpc'], defaultProvider: true },
  // external: @agentclientprotocol/codex-acp serves ACP on stdio without CLI arguments
  { id: 'codex', label: 'Codex', bin: 'codex-acp', args: [], defaultProvider: false },
  { id: 'gemini', label: 'Gemini CLI', bin: 'gemini', args: ['--acp'], defaultProvider: false },
  { id: 'opencode', label: 'OpenCode', bin: 'opencode', args: ['acp'], defaultProvider: false },
  { id: 'copilot', label: 'GitHub Copilot', bin: 'copilot', args: ['--acp'], defaultProvider: false },
]

const CLI_SEARCH_DIRS = ['.local/bin', '.grok/bin', '.bun/bin']
const TEMPLATE_CACHE_TTL_MS = 60_000
let cachedDefaultTemplates = null
let cachedDefaultAt = 0

export function resolveCliCommand(name, { home = homedir(), exists = existsSync } = {}) {
  for (const dir of CLI_SEARCH_DIRS) {
    const candidate = join(home, dir, name)
    if (exists(candidate)) return candidate
  }
  return name
}

function resolveTemplate(template, options) {
  return {
    id: template.id,
    label: template.label,
    bin: template.bin,
    command: resolveCliCommand(template.bin, options),
    args: [...template.args],
    defaultProvider: template.defaultProvider,
  }
}

export function resolveProviderTemplates(options) {
  if (options === undefined) {
    const now = Date.now()
    if (cachedDefaultTemplates && now - cachedDefaultAt < TEMPLATE_CACHE_TTL_MS) {
      return cachedDefaultTemplates
    }
    cachedDefaultTemplates = PROVIDER_TEMPLATES.map(template => resolveTemplate(template))
    cachedDefaultAt = now
    return cachedDefaultTemplates
  }
  return PROVIDER_TEMPLATES.map(template => resolveTemplate(template, options))
}

export function defaultProviders(options) {
  return resolveProviderTemplates(options)
    .filter(template => template.defaultProvider)
    .map(({ id, label, command, args }) => ({ id, label, command, args, models: [] }))
}
