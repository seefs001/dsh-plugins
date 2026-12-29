import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { isRemoteMachineId, probeRemoteEngines } from './daemon-acp.js'

export const PROVIDER_TEMPLATES = [
  { id: 'grok-build', label: 'Grok Build', bin: 'grok', args: ['agent', 'stdio'], defaultProvider: true },
  { id: 'antigravity', label: 'Antigravity', bin: 'agy', args: ['acp'], defaultProvider: true },
  { id: 'claude-code', label: 'Claude Code', bin: 'claude-agent-acp', args: [], defaultProvider: true },
  { id: 'pi', label: 'Pi', bin: 'pi', args: ['--mode', 'rpc'], defaultProvider: true },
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

export async function resolveRemoteProviderTemplates(source, machineId, options = {}) {
  if (!isRemoteMachineId(machineId)) {
    return {
      machineId: 'local',
      remote: false,
      machine: null,
      templates: resolveProviderTemplates(options),
    }
  }
  const probe = await probeRemoteEngines(source, machineId, options)
  const byId = new Map(probe.engines.map(engine => [engine.id, engine]))
  const templates = PROVIDER_TEMPLATES.map(template => {
    const remote = byId.get(template.id)
    return {
      id: template.id,
      label: remote?.label ?? template.label,
      bin: remote?.bin ?? template.bin,
      command: remote?.command ?? template.bin,
      args: remote?.args?.length ? [...remote.args] : [...template.args],
      defaultProvider: template.defaultProvider,
      available: remote ? Boolean(remote.available) : false,
      version: remote?.version ?? null,
      machineId: probe.machineId,
      remote: true,
    }
  })
  for (const engine of probe.engines) {
    if (templates.some(t => t.id === engine.id)) continue
    templates.push({
      id: engine.id,
      label: engine.label,
      bin: engine.bin,
      command: engine.command,
      args: [...engine.args],
      defaultProvider: false,
      available: Boolean(engine.available),
      version: engine.version ?? null,
      machineId: probe.machineId,
      remote: true,
    })
  }
  return { ...probe, templates }
}
