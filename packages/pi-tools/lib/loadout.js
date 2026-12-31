import { HOST_PROMPT, isPluginSection } from './prompt-policy.js'
import { emptyState } from './state.js'
import { isMcpInputSchemaDeclarable, mcpServerSummary, prepareArguments, toToolExposure } from './pi.js'
import { DEFAULT_EXCLUDED_GLOBAL_TOOLS, scopeOf, scopeChainOf } from './harness.js'
import { appendSelection, isSelectionEvent, liveLoadouts } from './selection.js'
import { savedDefaultsOf } from './defaults.js'
import { INTERNAL_PREFIX } from './reconcile.js'
import { stripToolsPrefix } from './claude-aliases.js'
import { modelKeyOf, resolveEditMode } from './edit-mode.js'
import { sloppyEditDefinition } from './sloppy-edit.js'

export { INTERNAL_PREFIX }
export const RESOURCE_TOOLS = new Set(['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'])
const PI_NAMES = new Set(['read', 'bash', 'edit', 'write', 'grep', 'find', 'ls', 'codemode', 'tool_search'])
const RESERVED_ROOT_NAME = 'run_code'
export const isDirectOnly = name => name === 'codemode' || name === 'tool_search' || name === HOST_PROMPT.cuaTool

function isContextActive(ctx) {
  const fiber = ctx?.fiber
  return fiber === undefined || (fiber.uid !== null && fiber.state !== 5)
}

function isInactiveEffectError(error) {
  return error?.code === 'INACTIVE_EFFECT'
}

function isAcpProvider(provider) {
  return typeof provider === 'string' && provider.startsWith('acp-')
}

function isCuaStartupNotice(message) {
  if (message.source?.kind !== 'ptc-mode' || message.content.length !== 1) return false
  const [block] = message.content
  return block.type === 'text' && block.text.startsWith(
    `<system-reminder>\nThis session has a fresh persistent PTC environment for \`${HOST_PROMPT.cuaTool}\`.`,
  )
}

function currentProvider(agent) {
  const current = typeof agent?.model?.current === 'function' ? agent.model.current()?.provider : undefined
  return current ?? agent?.session?.requestHeader?.()?.config?.provider ?? agent?.session?.header?.config?.provider
}

export function toolAccessor(name) {
  return /^[a-zA-Z_$][\w$]*$/u.test(name) ? `tools.${name}` : `tools[${JSON.stringify(name)}]`
}

function matchingNames(requested, tools) {
  const key = name => name.toLowerCase().replace(/[-_.]/gu, '')
  const wanted = key(stripToolsPrefix(requested) ?? requested)
  const exact = []
  const related = []
  for (const { name } of tools) {
    const actual = key(name)
    if (actual === wanted) exact.push(name)
    else if (actual.startsWith(wanted)) related.push(name)
  }
  return (exact.length ? exact : related).slice(0, 10)
}

function mcpNamespaces(callable) {
  return [...new Set(callable.map(tool => /^mcp__.+?(?=__)/u.exec(tool.name)?.[0]).filter(Boolean))]
}

export function withToolNameGuidance(result, callable) {
  if (!result.isError) return result
  const missing = /^Script error:\nTypeError:\s*tools\.(\S+)\s+(?:does not exist|is a namespace, not a tool)/mu
  const match = result.content.map(block => block.type === 'text' && missing.exec(block.text)).find(Boolean)
  if (match) {
    const matches = matchingNames(match[1], callable)
    let text
    if (match[1] === 'tool_search') {
      text = 'tool_search is a top-level tool, not a property on tools inside codemode. Use await api({ query: "..." }) or searchTools("...") inside codemode.'
    } else if (match[1] === 'codemode') {
      text = 'Already inside codemode; call await tools.<name>(args) directly.'
    } else if (matches.length) {
      text = `Available tool names: ${matches.map(toolAccessor).join(', ')}`
    } else {
      if (!/^mcp[._]/iu.test(match[1])) return result
      const namespaces = mcpNamespaces(callable)
      if (!namespaces.length) return result
      text = `Available MCP namespaces (inspect with await api(name)): ${namespaces.slice(0, 10).join(', ')}`
    }
    return { ...result, content: [...result.content, { type: 'text', text }] }
  }
  const missingRef = /^Script error:\nReferenceError:\s*([a-zA-Z_$][\w$]*)\s+is not defined/mu
  const refMatch = result.content.map(block => block.type === 'text' && missingRef.exec(block.text)).find(Boolean)
  if (!refMatch) return result
  const refName = refMatch[1]
  const refKey = refName.toLowerCase().replace(/[-_.]/gu, '')
  const exactTools = callable.filter(tool => tool.name.toLowerCase().replace(/[-_.]/gu, '') === refKey).map(tool => tool.name)
  if (exactTools.length) {
    return {
      ...result,
      content: [...result.content, { type: 'text', text: `Call tools on the tools object inside codemode: ${exactTools.slice(0, 10).map(toolAccessor).join(', ')}` }],
    }
  }
  if (!/^mcp[._]/iu.test(refName)) return result
  const namespaces = mcpNamespaces(callable)
  if (!namespaces.length) return result
  const matchedNamespaces = namespaces.filter(ns => ns.toLowerCase().replace(/[-_.]/gu, '') === refKey)
  const listed = (matchedNamespaces.length ? matchedNamespaces : namespaces).slice(0, 10)
  return {
    ...result,
    content: [...result.content, { type: 'text', text: `MCP tools live on the tools object inside codemode (for example: await tools.<name>(args)). Available MCP namespaces (inspect with await api(name)): ${listed.join(', ')}` }],
  }
}

export class PiLoadout {
  constructor(ctx, config, state, definitions, selection) {
    this.ctx = ctx
    this.config = config
    this.scope = scopeOf(ctx)
    this.scopedNames = new Set(config.scopedTools ?? [])
    this.globalNames = new Set(config.globalTools ?? [])
    this.excludedGlobalNames = new Set(config.excludedGlobalTools ?? DEFAULT_EXCLUDED_GLOBAL_TOOLS)
    this.optInNames = new Set(config.optInTools ?? [])
    this.codemodeToolNames = new Set(config.codemodeTools ?? [])
    if ((this.scopedNames.size || this.globalNames.size) && this.scope === undefined) throw new Error('Pi scoped tools require a preset scope')
    for (const name of [...this.scopedNames, ...this.globalNames]) {
      if (PI_NAMES.has(name) || name.startsWith(INTERNAL_PREFIX) || this.isMcp(name)) {
        throw new Error(`Pi native tool lists must name native DSH tools, not Pi or MCP tools: ${name}`)
      }
    }
    for (const name of this.optInNames) {
      if (name.startsWith(INTERNAL_PREFIX)) {
        throw new Error(`Pi opt-in tools must not name internal tools: ${name}`)
      }
    }
    for (const name of this.codemodeToolNames) {
      if (PI_NAMES.has(name) || name.startsWith(INTERNAL_PREFIX) || this.isMcp(name)) {
        throw new Error(`Pi codemode tools must name non-MCP, non-Pi tools: ${name}`)
      }
    }
    this.sources = new Set()
    this.ownEntries = new Map()
    this.resourceWrapped = new WeakMap()
    this.sloppyEditWrapped = new WeakMap()
    this.agentBindings = new Map()
    this.state = state
    this.selection = selection
    this.ownNames = new Set(definitions.map(tool => tool.name))
    this.nativeCatalog = definitions.map(({ name, description }) => ({ name, description, group: 'pi' }))
    this.guidelines = new Map(definitions.map(tool => [tool.name, tool.promptGuidelines ?? []]))
    this.outputs = new Map(definitions.map(tool => [tool.name, tool.outputSchema]))
    this.namespaces = new WeakMap()
    this.steps = new WeakMap()
    ctx.on('system-prompt/assemble', async (_assembly, context, next) => {
      this.captureStep(context.scope, context.toolStep, context.modelSelection)
      const presentation = await next()
      if (context.scope && !context.signal?.aborted && !this.disposed) {
        this.captureNamespaces(context.scope, presentation.sections)
        presentation.sections = presentation.sections.filter(({ name, retire }) => {
          if (retire) return true
          if (name !== HOST_PROMPT.cuaSection) return isPluginSection(name)
          const tool = this.liveDefinition(HOST_PROMPT.cuaTool, context.scope, context.toolStep)
          if (!tool) return false
          return context.toolStep ? context.toolStep.declares(tool) : this.isDirect(tool, context.scope)
        })
      }
      return presentation
    })
    this.updating = false
    this.syncPending = false
    this.disposed = false
    ctx.effect(() => () => {
      this.disposed = true
      try { this.releaseMask?.() } catch {}
      this.sources.clear()
      this.ownEntries.clear()
      for (const agent of this.agentBindings.keys()) this.releaseAgent(agent)
    })
    ctx.effect(() => {
      liveLoadouts.add(this)
      return () => liveLoadouts.delete(this)
    })
    if (this.scope !== undefined) {
      ctx.on('agent/created', ({ agent }) => { this.bindAgent(agent); this.sync() })
      ctx.on('agent/disposed', ({ agent }) => this.releaseAgent(agent))
      ctx.on('session/event', (_session, event) => {
        if (isSelectionEvent(event)) this.sync()
      }, { global: true })
    }
    // external: DSH re-proposes uncommitted CUA startup notices until a reset notice enters the session.
    const needsCuaReset = new WeakMap()
    ctx.on('ptc-runtime/state-lost', ({ owner }) => { needsCuaReset.set(owner, true) })
    ctx.on('agent/pre-step', async ({ agent, modelSelection }, next) => {
      const decision = await next()
      if (decision.kind !== 'enter' || isAcpProvider(modelSelection?.provider) || !agent.session.firstLiveSeq
        || !decision.messages.some(isCuaStartupNotice)) return decision
      if (!needsCuaReset.has(agent)) {
        const used = agent.session.deriveMessages().some(message => message.role === 'assistant'
          && message.content.some(block => block.type === 'tool-call' && block.name === HOST_PROMPT.cuaTool))
        needsCuaReset.set(agent, used)
      }
      if (needsCuaReset.get(agent)) return decision
      return { ...decision, messages: decision.messages.filter(message => !isCuaStartupNotice(message)) }
    }, { prepend: true })
    ctx.on('agent/pre-step', async ({ agent, modelSelection }, next) => {
      const decision = await next()
      if (isAcpProvider(modelSelection?.provider)) return decision
      const current = agent.session ? this.selection.stateOf(agent.session) : undefined
      if (decision.kind !== 'reject' && current?.tools === null && current.agentPreset && this.contains(agent)
        && savedDefaultsOf(current.agentPreset)) {
        appendSelection(agent.session, current.agentPreset, this.catalog(current.agentPreset, agent).defaults.toSorted())
      }
      return decision
    })
    ctx.on('tools/change', () => this.sync())
    ctx.tools.guard(exec => {
      const { name, agent, toolStep } = exec
      if (this.isAcpExecution(agent, toolStep)) return undefined
      if (exec.parent && name === 'cua' && this.liveDefinition(HOST_PROMPT.cuaTool, agent, toolStep)) return undefined
      const tool = this.liveDefinition(name, agent, toolStep)
      if (tool) {
        if (!exec.parent && this.isCodemodeOnly(name, agent, tool, toolStep)) {
          return `Tool "${name}" is exposed via codemode (inspect its signature with await api("${name}") or tool_search, then call await ${toolAccessor(name)}(args) inside codemode), not as a direct top-level tool.`
        }
        return undefined
      }
      const stripped = stripToolsPrefix(name)
      if (!exec.parent && stripped) {
        const strippedTool = this.liveDefinition(stripped, agent, toolStep)
        if (strippedTool && this.isCodemodeOnly(stripped, agent, strippedTool, toolStep)) {
          return `Tool "${stripped}" is exposed via codemode (inspect its signature with await api("${stripped}") or tool_search, then call await ${toolAccessor(stripped)}(args) inside codemode), not as a direct top-level tool.`
        }
      }
      if (toolStep && this.enabled(name, agent, toolStep)) {
        return `Tool "${name}" changed or was disabled. Retry on the next step.`
      }
      const matches = matchingNames(name, this.directDefinitions(agent, toolStep))
      if (matches.length) {
        return stripped
          ? `Do not prefix direct tool calls with "tools.". Available names: ${matches.join(', ')}.`
          : `Tool names are case-sensitive. Available names: ${matches.join(', ')}.`
      }
      const targetName = stripped ?? name
      if (this.knownCatalogNames(agent).has(targetName) || this.excludedGlobalNames.has(targetName)) {
        return `Tool is disabled for this Pi session: ${targetName}`
      }
      return `Unknown tool: ${name}`
    })
  }

  hasStep(toolStep) {
    return Boolean(toolStep && this.steps.has(toolStep))
  }

  capturedDeclared(name, toolStep) {
    if (!toolStep) return undefined
    return this.steps.get(toolStep)?.declared?.get(name)
  }

  captureStep(scope, toolStep, modelSelection) {
    if (!toolStep || this.steps.has(toolStep) || this.disposed) return
    const agent = toolStep.agent ?? scope
    const provider = modelSelection?.provider ?? currentProvider(agent)
    const editMode = resolveEditMode(this.config, modelKeyOf(modelSelection, agent))
    const tools = new Map()
    for (const tool of this.rawDefinitions(agent)) {
      if (this.enabled(tool.name, agent)) tools.set(tool.name, tool)
    }
    const declared = new Map()
    if (Array.isArray(toolStep.declarations)) {
      for (const entry of toolStep.declarations) {
        if (entry?.name) declared.set(entry.name, entry)
      }
    }
    this.steps.set(toolStep, { provider, editMode, tools, declared, loaded: new Set(this.stateOf(agent).loaded) })
  }

  editModeOf(scope, toolStep) {
    const captured = toolStep ? this.steps.get(toolStep)?.editMode : undefined
    if (captured) return captured
    return resolveEditMode(this.config, modelKeyOf(undefined, toolStep?.agent ?? scope))
  }

  withEditVariant(tool, scope, toolStep) {
    if (!tool || tool.name !== 'edit') return tool
    if (this.editModeOf(scope, toolStep) !== 'sloppy') return tool
    let wrapped = this.sloppyEditWrapped.get(tool)
    if (!wrapped) {
      const sloppy = sloppyEditDefinition()
      wrapped = {
        ...tool,
        description: sloppy.description,
        parameters: structuredClone(sloppy.parameters),
      }
      this.sloppyEditWrapped.set(tool, wrapped)
    }
    return wrapped
  }

  isAcpExecution(agent, toolStep) {
    return isAcpProvider(toolStep ? this.steps.get(toolStep)?.provider : currentProvider(agent))
  }

  attachSource(source) {
    this.sources.add(source)
    return () => {
      this.sources.delete(source)
    }
  }

  registerOwnEntry(tool) {
    this.ownEntries.set(tool.name, tool)
    return () => {
      if (this.ownEntries.get(tool.name) === tool) this.ownEntries.delete(tool.name)
    }
  }

  stateOf(agent) {
    return agent?.session ? this.state.stateOf(agent.session) : emptyState()
  }

  agentScoped(name) {
    return !this.ownNames.has(name) && !RESOURCE_TOOLS.has(name) && this.isAllowedTool(name)
  }

  enabled(name, agent, toolStep) {
    if (toolStep) return this.steps.get(toolStep)?.tools.has(name) ?? false
    const state = agent?.session ? this.selection.stateOf(agent.session) : undefined
    const selected = state?.tools ?? null
    if (selected !== null) {
      if (selected.includes(name)) return true
      if (name === HOST_PROMPT.cuaTool) return false
      return this.agentScoped(name) && !this.knownCatalogNames().has(name) && this.defaultEnabled(name, state?.agentPreset)
    }
    return this.defaultEnabled(name, state?.agentPreset)
  }

  defaultEnabled(name, agentPreset) {
    const saved = savedDefaultsOf(agentPreset)
    if (saved?.include.includes(name)) return true
    if (saved?.exclude.includes(name)) return false
    return this.configuredDefault(name)
  }

  defaultChanges(tools, scope) {
    const selected = new Set(this.parseSelection({ tools }, scope).tools)
    const configured = new Set(this.catalog(undefined, scope).configuredDefaults)
    return {
      include: [...selected].filter(name => !configured.has(name)).toSorted(),
      exclude: [...configured].filter(name => !selected.has(name)).toSorted(),
    }
  }

  async refreshMcp(manager, timeoutMs = 20_000) {
    if (!manager || this.config.mcpExposure === 'hidden') return []
    const names = manager.list().filter(view => view.configured && this.serverEnabled(view.name)
      && view.status.state !== 'disabled').map(view => view.name)
    const failures = new Map()
    await Promise.all(names.map(name => manager.restart(name).catch(error => {
      failures.set(name, error instanceof Error ? error.message : String(error))
    })))
    const pending = new Set(['connecting', 'reconnecting', 'waiting-credentials'])
    const deadline = Date.now() + timeoutMs
    const views = () => new Map(manager.list().map(view => [view.name, view]))
    let current = views()
    while (Date.now() < deadline && names.some(name => pending.has(current.get(name)?.status.state))) {
      await new Promise(resolve => setTimeout(resolve, 200))
      current = views()
    }
    this.sync()
    return names.map(name => {
      const status = current.get(name)?.status ?? { state: 'closed' }
      return {
        name, state: status.state,
        ...status.state === 'connected' ? { toolCount: status.toolCount } : {},
        ...failures.has(name) ? { error: failures.get(name) }
          : typeof status.lastError === 'string' ? { error: status.lastError } : {},
      }
    })
  }

  configuredDefault(name) {
    if (this.optInNames.has(name)) return false
    return this.isAllowedTool(name)
  }

  sourceDefinitions(scope) {
    const result = new Map()
    for (const source of this.sources) {
      let list
      try { list = source.getAll(scope) } catch { continue }
      for (const tool of list) result.set(tool.name, tool)
    }
    for (const [name, tool] of this.ownEntries) result.set(name, tool)
    return [...result.values()]
  }

  wrapResourceTool(tool) {
    if (!RESOURCE_TOOLS.has(tool.name)) return tool
    let wrapped = this.resourceWrapped.get(tool)
    if (!wrapped) {
      wrapped = {
        ...tool,
        execute: async (input, exec) => {
          const args = prepareArguments(tool, input, exec)
          if (!this.serverEnabled(args.server)) {
            throw new Error(`MCP server is not enabled in this preset: ${args.server}`)
          }
          return tool.execute(args, exec)
        },
      }
      this.resourceWrapped.set(tool, wrapped)
    }
    return wrapped
  }

  isAllowedTool(name) {
    if (name === RESERVED_ROOT_NAME || name.startsWith(INTERNAL_PREFIX)) return false
    if (this.ownNames.has(name) || this.scopedNames.has(name) || this.globalNames.has(name)) return true
    if (this.isMcp(name)) return this.acceptsMcp(name)
    if (this.excludedGlobalNames.has(name)) return false
    return this.scope !== undefined
  }

  rawDefinition(name, scope) {
    if (!this.isAllowedTool(name)) return undefined
    const own = this.ownEntries.get(name)
    if (own) return this.wrapResourceTool(own)
    let tool
    for (const source of this.sources) tool = source.get(name, scope) ?? tool
    return tool && this.wrapResourceTool(tool)
  }

  liveDefinition(name, scope, toolStep) {
    const live = this.rawDefinition(name, scope)
    if (!live || (toolStep && this.steps.get(toolStep)?.tools.get(name) !== live)) return undefined
    return this.enabled(name, scope) ? this.withEditVariant(live, scope, toolStep) : undefined
  }

  rawDefinitions(scope, toolStep) {
    if (toolStep) return [...(this.steps.get(toolStep)?.tools.values() ?? [])]
    return this.sourceDefinitions(scope)
      .filter(tool => this.isAllowedTool(tool.name))
      .map(tool => this.wrapResourceTool(tool))
  }

  isUndeclarableTool(tool) {
    return Boolean(tool) && !this.ownNames.has(tool.name) && !isMcpInputSchemaDeclarable(tool.parameters)
  }

  isCodemodeOnly(name, scope, tool, toolStep) {
    if (this.isAcpExecution(scope, toolStep)) return false
    if (this.isMcp(name) && this.config.mcpExposure === 'codemode') return true
    if (!this.config.codemode || !this.enabled('codemode', scope, toolStep)) return false
    if (this.codemodeToolNames.has(name)) return true
    if (!this.ownNames.has(name)) {
      const target = tool ?? (toolStep ? this.steps.get(toolStep)?.tools.get(name) : this.rawDefinition(name, scope))
      if (this.isUndeclarableTool(target)) return true
    }
    if (this.isMcp(name)) return false
    if (this.config.globalExposure !== 'codemode') return false
    return !this.ownNames.has(name) && !this.scopedNames.has(name) && !this.globalNames.has(name) && !this.optInNames.has(name)
  }

  isDirect(tool, scope, toolStep) {
    if (!this.enabled(tool.name, scope, toolStep)) return false
    if (this.isAcpExecution(scope, toolStep)) return true
    if (this.isUndeclarableTool(tool)) return false
    if (this.isCodemodeOnly(tool.name, scope, tool, toolStep)) return false
    if (!this.isMcp(tool.name)) return true
    if (this.isMcpLoader(tool.name)) return true
    if (this.config.mcpExposure === 'direct') return true
    return toolStep ? this.steps.get(toolStep).loaded.has(tool.name) : this.stateOf(scope).loaded.includes(tool.name)
  }

  directDefinitions(scope, toolStep) {
    return this.rawDefinitions(scope, toolStep)
      .filter(tool => this.isDirect(tool, scope, toolStep))
      .map(tool => this.withEditVariant(tool, scope, toolStep))
  }

  callableDefinitions(scope, toolStep) {
    return this.rawDefinitions(scope, toolStep)
      .filter(tool => !isDirectOnly(tool.name) && this.enabled(tool.name, scope, toolStep))
      .map(tool => this.withEditVariant(tool, scope, toolStep))
  }

  knownCatalogTools(scope) {
    const byName = new Map()
    for (const tool of this.sourceDefinitions(undefined)) {
      if (!this.ownNames.has(tool.name) && this.isAllowedTool(tool.name)) {
        byName.set(tool.name, tool)
      }
    }
    if (this.scope !== undefined) {
      for (const tool of this.sourceDefinitions(this.scope)) {
        if (!this.ownNames.has(tool.name) && this.isAllowedTool(tool.name)) {
          byName.set(tool.name, tool)
        }
      }
    }
    if (scope !== undefined && scope !== this.scope) {
      for (const tool of this.sourceDefinitions(scope)) {
        if (!this.ownNames.has(tool.name) && this.isAllowedTool(tool.name)) {
          byName.set(tool.name, tool)
        }
      }
    }
    return [...byName.values()]
  }

  knownCatalogNames(scope) {
    const names = new Set(this.ownNames)
    for (const tool of this.knownCatalogTools(scope)) names.add(tool.name)
    return names
  }

  catalog(agentPreset, scope) {
    const tools = [
      ...this.nativeCatalog,
      ...this.knownCatalogTools(scope).map(tool => ({
        name: tool.name,
        description: tool.description,
        group: this.isMcp(tool.name) ? 'mcp' : 'dsh',
      })).toSorted((a, b) => a.name.localeCompare(b.name)),
    ]
    const saved = savedDefaultsOf(agentPreset)
    const available = new Set(tools.map(tool => tool.name))
    const hasEffectiveSaved = saved !== undefined && (
      saved.include.some(name => available.has(name))
      || saved.exclude.some(name => available.has(name))
    )
    return {
      tools,
      defaults: tools.filter(tool => this.defaultEnabled(tool.name, agentPreset)).map(tool => tool.name),
      configuredDefaults: tools.filter(tool => this.configuredDefault(tool.name)).map(tool => tool.name),
      customDefaults: hasEffectiveSaved,
      mcpExposure: this.config.mcpExposure,
    }
  }

  parseSelection(value, scope) {
    if (!value || !Array.isArray(value.tools) || !value.tools.every(name => typeof name === 'string')) {
      throw new Error('Pi tool selection must contain a tools array of tool names')
    }
    const { tools } = this.catalog(undefined, scope)
    const available = new Set(tools.map(tool => tool.name))
    for (const name of value.tools) {
      if (available.has(name)) continue
      const matches = matchingNames(name, tools)
      const hint = matches.length ? `. Available names: ${matches.join(', ')}` : ''
      throw new Error(`Pi tool is no longer available: ${name}${hint}`)
    }
    return { tools: [...new Set(value.tools)].toSorted() }
  }

  get allServers() {
    return this.config.mcpServers.includes('*')
  }

  serverEnabled(server) {
    return this.allServers || this.config.mcpServers.includes(server)
  }

  serverOf(name) {
    if (this.allServers) {
      const end = name.startsWith('mcp__') ? name.indexOf('__', 5) : -1
      return end > 5 ? name.slice(5, end) : undefined
    }
    return this.config.mcpServers.find(server => name.startsWith(`mcp__${server}__`))
  }

  isMcp(name) {
    return name.startsWith('mcp__') || RESOURCE_TOOLS.has(name)
  }

  isMcpLoader(name) {
    return name.startsWith('mcp__') && name.endsWith('__load_tools') && this.serverOf(name) !== undefined
  }

  acceptsMcp(name) {
    return this.config.mcpExposure !== 'hidden' && this.config.mcpServers.length > 0
      && (this.serverOf(name) !== undefined || RESOURCE_TOOLS.has(name))
  }

  accepts(name) {
    if (PI_NAMES.has(name) || name === RESERVED_ROOT_NAME || name.startsWith(INTERNAL_PREFIX)) return false
    if (this.isMcp(name)) return this.acceptsMcp(name)
    if (this.scopedNames.has(name) || this.globalNames.has(name)) return true
    return this.scope !== undefined && !this.excludedGlobalNames.has(name)
  }

  sync() {
    if (this.disposed || this.sources.size === 0 || !isContextActive(this.ctx)) return
    if (this.updating) {
      this.syncPending = true
      return
    }
    this.updating = true
    try {
      this.syncPending = false
      this.reconcileMasks()
    } finally {
      this.updating = false
    }
    if (this.syncPending && !this.disposed && isContextActive(this.ctx)) {
      this.syncPending = false
      this.sync()
    }
  }

  reconcileMasks() {
    if (this.disposed || !isContextActive(this.ctx)) return
    for (const agent of this.agentBindings.keys()) {
      if (!this.contains(agent) || !isContextActive(agent?.ctx)) this.releaseAgent(agent)
    }
    if (this.scope !== undefined) {
      const globals = this.sourceDefinitions(undefined)
      const denySet = new Set(
        globals
          .filter(tool => tool.name !== RESERVED_ROOT_NAME && !this.isAllowedTool(tool.name))
          .map(tool => tool.name),
      )
      for (const name of this.excludedGlobalNames) {
        if (name !== RESERVED_ROOT_NAME && !this.isAllowedTool(name)) denySet.add(name)
      }
      const deny = [...denySet].toSorted()
      const key = JSON.stringify(deny)
      if (key !== this.maskKey) {
        let next
        if (deny.length) {
          try {
            next = this.ctx.tools.restrict({ deny })
          } catch (error) {
            if (isInactiveEffectError(error)) return
            throw error
          }
        }
        const previous = this.releaseMask
        this.releaseMask = next
        this.maskKey = key
        previous?.()
      }
      for (const agent of this.ctx.get('agents')?.list?.() ?? []) this.bindAgent(agent)
      for (const agent of this.agentBindings.keys()) this.syncAgentMask(agent)
    }
  }

  contains(agent) {
    return this.scope !== undefined && agent?.ctx !== undefined && scopeChainOf(scopeOf(agent.ctx)).includes(this.scope)
  }

  bindAgent(agent) {
    if (this.disposed || this.agentBindings.has(agent) || !this.contains(agent) || !isContextActive(agent?.ctx)) return
    this.agentBindings.set(agent, { maskKey: undefined, releaseMask: undefined })
  }

  syncAgentMask(agent) {
    const record = this.agentBindings.get(agent)
    if (!record) return false
    if (!isContextActive(agent?.ctx)) {
      this.releaseAgent(agent)
      return false
    }
    if (this.isAcpExecution(agent)) {
      const previous = record.releaseMask
      record.releaseMask = undefined
      record.maskKey = undefined
      previous?.()
      return false
    }
    const candidates = new Set([
      ...this.scopedNames,
      ...this.globalNames,
      ...this.optInNames,
      ...this.knownCatalogTools(agent).map(tool => tool.name),
    ])
    const deny = [...candidates]
      .filter(name => name !== RESERVED_ROOT_NAME && !this.enabled(name, agent))
      .toSorted()
    const key = JSON.stringify(deny)
    if (record.maskKey === key) return false
    let next
    if (deny.length) {
      try {
        next = agent.ctx.tools.restrict({ deny })
      } catch (error) {
        if (isInactiveEffectError(error)) {
          this.releaseAgent(agent)
          return false
        }
        throw error
      }
    }
    const previous = record.releaseMask
    record.releaseMask = next
    record.maskKey = key
    previous?.()
    return true
  }

  releaseAgent(agent) {
    const record = this.agentBindings.get(agent)
    if (!record) return
    this.agentBindings.delete(agent)
    try { record.releaseMask?.() } catch {}
  }

  captureNamespaces(scope, sections) {
    const snapshot = new Map()
    const servers = this.allServers
      ? sections.filter(section => section.name.startsWith('mcp:')).map(section => section.name.slice(4))
      : this.config.mcpServers
    for (const server of servers) {
      const text = sections.find(section => section.name === `mcp:${server}`)?.text.trim()
      if (!text) continue
      const prefix = `### MCP server: ${server}\n\n`
      const instructions = text.startsWith(prefix) ? text.slice(prefix.length) : text
      const description = mcpServerSummary(undefined, instructions)
      const entry = { description: description || `MCP server ${server}`, instructions }
      snapshot.set(server, entry)
      const normalized = server.replace(/[^A-Za-z0-9_-]/g, '_')
      if (normalized !== server && !snapshot.has(normalized)) {
        snapshot.set(normalized, entry)
      }
    }
    this.namespaces.set(scope, snapshot)
  }

  namespace(name, scope) {
    const server = this.serverOf(name)
    return server === undefined ? undefined : {
      name: `mcp__${server}`, aliases: [server], description: `MCP server ${server}`,
      ...scope ? this.namespaces.get(scope)?.get(server) : {},
    }
  }

  codemodeNamespaces(scope, toolStep) {
    const byName = new Map()
    for (const tool of this.callableDefinitions(scope, toolStep)) {
      const exp = this.exposure(tool.name, scope, tool, toolStep)
      if (exp !== 'codemode' && exp !== 'deferred') continue
      const ns = this.namespace(tool.name, scope)
      if (ns && !byName.has(ns.name)) byName.set(ns.name, ns)
    }
    return [...byName.values()]
  }

  exposure(name, scope, tool, toolStep) {
    if (this.isCodemodeOnly(name, scope, tool, toolStep)) return 'codemode'
    if (this.isMcpLoader(name)) return 'direct'
    return this.isMcp(name) ? toToolExposure(this.config.mcpExposure) : 'direct'
  }

  callable(definitions, scope, toolStep) {
    const result = new Map()
    for (const definition of definitions) {
      if (isDirectOnly(definition.name)) continue
      if (!this.isAllowedTool(definition.name)) continue
      const structured = this.ownNames.has(definition.name) ? this.outputs.get(definition.name) : definition.output?.schema
      result.set(definition.name, {
        name: definition.name,
        description: definition.description,
        parameters: definition.parameters,
        ...(structured ? { outputSchema: structured } : {}),
        namespace: this.namespace(definition.name, scope),
        exposure: this.exposure(definition.name, scope, definition, toolStep),
      })
    }
    return [...result.values()]
  }
}
