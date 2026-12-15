import { ToolExecutionPipeline, ToolNotFoundError, scopeTarget } from './harness.js'
import { createToolSearchToolDefinition, invoke, prepareArguments } from './pi.js'
import { borrowRunnerPool } from './moe-runner.js'
import { isDirectOnly, toolAccessor, withToolNameGuidance } from './loadout.js'
import { HOST_PROMPT } from './prompt-policy.js'
import { createCodemodeToolDefinition } from './codemode-budget.js'
import { MAX_PERSISTED_VALUE_BYTES, jsonByteLength } from './state.js'
import { rememberNestedSkill, nestedSkillProofs } from './skill-context.js'
import { withCodemodeSyntaxGuidance } from './codemode-syntax.js'
import { ReadTracker, formatBatchRepeatNote } from './read-tracker.js'

const DEFAULT_CODEMODE_BASH_TIMEOUT_SECONDS = 120
const STALE_CURSOR_RETRYABLE_TOOLS = new Set(['session_search', 'session_event_search'])
const MAX_STALE_CURSOR_RETRIES = 2

function formatCodemodeSearchResults(callable, names) {
  const byName = new Map(callable.map(tool => [tool.name, tool]))
  const lines = names.map(name => {
    const tool = byName.get(name)
    const summary = typeof tool?.description === 'string'
      ? tool.description.trim().split(/\r?\n/u)[0]
      : ''
    const schema = tool?.parameters ? JSON.stringify(tool.parameters) : ''
    const compactSchema = schema.length > 600 ? `${schema.slice(0, 597)}...` : schema
    return `- ${name}: ${summary}\n  codemode: await ${toolAccessor(name)}(args)${compactSchema ? `\n  parameters: ${compactSchema}` : ''}`
  })
  return `Found ${names.length} tool${names.length === 1 ? '' : 's'} (callable inside codemode without changing top-level tool declarations; use await api("<name>") inside codemode for compact TypeScript signatures):\n${lines.join('\n')}`
}

function appendTextNote(content, note) {
  if (!note) return content
  const last = content.at(-1)
  if (last?.type === 'text') {
    return [...content.slice(0, -1), { ...last, text: `${last.text}\n\n${note}` }]
  }
  return [...content, { type: 'text', text: note }]
}

class NestedCalls {
  constructor(executor, parent) {
    this.executor = executor
    this.pipeline = executor.nestedPipeline
    this.parent = parent
    this.maxParallel = executor.config.maxParallel
    this.logs = []
    this.skills = new Map()
    this.queue = []
    this.running = new Set()
    this.exclusive = false
    this.nextId = 0
    this.prepareLane = Promise.resolve()
    this.commitLane = Promise.resolve()
  }

  call(name, args, options = {}) {
    const normalizedArgs = name === 'bash' && args && typeof args === 'object' && !Array.isArray(args) && args.timeout === undefined
      ? { ...args, timeout: DEFAULT_CODEMODE_BASH_TIMEOUT_SECONDS }
      : args
    const input = {
      name, arguments: normalizedArgs,
      callId: `${this.parent.callId}/${++this.nextId}`,
      rootCallId: this.parent.rootCallId ?? this.parent.callId,
      parent: { token: this.parent.token, environment: this.parent.environment },
      agent: this.parent.agent,
      toolStep: this.parent.toolStep,
      signal: options.signal ? AbortSignal.any([this.parent.signal, options.signal]) : this.parent.signal,
    }
    const pending = Promise.withResolvers()
    this.queue.push({ input, ...pending })
    this.pump()
    return pending.promise
  }

  pump() {
    while (this.queue.length && !this.exclusive && this.running.size < this.maxParallel) {
      const next = this.queue[0]
      const parallel = this.pipeline.executionMode(next.input).kind === 'parallel'
      if (!parallel && this.running.size) break
      this.queue.shift()
      this.exclusive = !parallel
      const task = this.execute(next.input)
      this.running.add(task)
      void task.then(next.resolve, next.reject).finally(() => {
        this.running.delete(task)
        this.exclusive = false
        this.pump()
      })
      if (!parallel) break
    }
  }

  async execute(input) {
    const trace = input.agent && {
      rootCallId: input.rootCallId, parentCallId: this.parent.callId, subCallId: input.callId,
      name: input.name, arguments: structuredClone(input.arguments),
    }
    const previousCommit = this.commitLane
    const committed = Promise.withResolvers()
    this.commitLane = committed.promise
    const preparation = this.prepareLane.then(() => {
      if (trace) input.agent.session.append('tool/ptc-dispatch-start', trace)
      return this.pipeline.prepare(input)
    })
    this.prepareLane = preparation.then(() => {}, () => {})
    try {
      const prepared = await preparation
      const dispatched = prepared.kind === 'dispatch' ? await this.pipeline.dispatch(prepared.exec) : prepared
      await previousCommit
      const result = await this.pipeline.complete(prepared.exec, dispatched)
      if (trace) this.logs.push(this.executor.logDispatch(this.parent, trace, result).catch(error => {
        this.executor.logger.warn('Cannot record Pi subcall %s: %s', trace.name, error)
      }))
      for (const context of result.additionalContexts ?? []) this.parent.deferContext(context)
      if (result.concludesTurn) this.parent.concludeTurn()
      if (input.name === 'skill' && !result.isError) rememberNestedSkill(this.skills, input.arguments.name, result.content)
      const structuredContent = this.executor.structuredResult(prepared.exec, result)
      return {
        toolCall: { id: input.callId, name: input.name, arguments: input.arguments },
        isError: result.isError,
        result: {
          content: result.content,
          ...structuredContent !== undefined ? { structuredContent } : {},
        },
      }
    } finally {
      await previousCommit
      committed.resolve()
    }
  }

  async drain() {
    while (this.running.size || this.queue.length) await Promise.allSettled(this.running)
    await Promise.all(this.logs)
  }
}

export class PiExecutor {
  constructor(ctx, config, loadout) {
    this.ctx = ctx
    this.tools = ctx.tools
    this.logger = ctx.logger
    this.config = config
    this.loadout = loadout
    this.active = new Set()
    this.structuredErrors = new WeakMap()
    this.ephemeralStores = new WeakMap()
    this.describedCache = new WeakMap()
    this.nestedWrapped = new WeakMap()
    this.readTracker = new ReadTracker()
    this.disposed = false
    this.nestedPipeline = new ToolExecutionPipeline(ctx, {
      get: (name, scope, toolStep) => this.nestedDefinition(name, scope, toolStep),
      reject: ({ name, agent, toolStep }) => {
        if (isDirectOnly(name)) {
          return new ToolNotFoundError(name, this.loadout.callableDefinitions(agent, toolStep).map(tool => tool.name))
        }
        if (toolStep && this.loadout.enabled(name, agent, toolStep) && !this.loadout.liveDefinition(name, agent, toolStep)) {
          return new Error(`Tool "${name}" changed or was disabled. Retry on the next step.`)
        }
      },
    })
    ctx.on('session/event', (session, event) => {
      if (event.type !== 'sandbox/mode') return
      for (const call of this.active) {
        if (call.session === session && event.data.mode !== call.mode) call.controller.abort(new Error('sandbox mode changed'))
      }
    }, { global: true })
    ctx.effect(() => async () => {
      this.disposed = true
      const calls = [...this.active]
      for (const call of calls) call.controller.abort(new Error('Pi executor disposed'))
      await Promise.allSettled(calls.map(call => call.done))
      await this.runnerPool?.close()
    })
  }

  register(tool) {
    return this.loadout.registerOwnEntry(tool)
  }

  include(registry) {
    return this.loadout.attachSource(registry)
  }

  withDescription(tool, description) {
    if (tool.name === HOST_PROMPT.cuaTool || description === undefined || description === tool.description) return tool
    let variants = this.describedCache.get(tool)
    if (!variants) {
      variants = new Map()
      this.describedCache.set(tool, variants)
    }
    let wrapped = variants.get(description)
    if (!wrapped) {
      wrapped = { ...tool, description }
      if (variants.size > 16) variants.clear()
      variants.set(description, wrapped)
    }
    return wrapped
  }

  getAll(scope, toolStep) {
    this.loadout.captureStep(scope, toolStep)
    return this.describe(this.loadout.directDefinitions(scope, toolStep), scope, toolStep)
  }

  describe(visible, scope, toolStep) {
    if (!this.config.codemode || visible.length === 0) return visible
    const callable = this.loadout.callable(visible, scope, toolStep)
    const scriptTools = new Map(callable.map(tool => [tool.name, tool]))
    const prepared = createCodemodeToolDefinition({ models: false }).prepareLoadout({
      callable,
      declared: visible.map(tool => scriptTools.get(tool.name) ?? tool),
      getExposure: name => this.loadout.exposure(name, scope, undefined, toolStep),
      getNamespace: name => this.loadout.namespace(name, scope),
      getPromptGuidelines: name => this.loadout.guidelines.get(name) ?? [],
    })
    return visible.map(tool => this.withDescription(tool, prepared.descriptions[tool.name]))
  }

  get(name, scope, toolStep) {
    const tool = this.loadout.liveDefinition(name, scope, toolStep)
    if (!tool || !this.loadout.isDirect(tool, scope, toolStep)) return undefined
    return this.describe([tool], scope, toolStep)[0]
  }

  wrapNestedTool(tool) {
    if (this.loadout.ownNames.has(tool.name)) return tool
    let wrapped = this.nestedWrapped.get(tool)
    if (!wrapped) {
      wrapped = {
        ...tool,
        execute: async (input, exec) => {
          const prepared = prepareArguments(tool, input, exec)
          if (!STALE_CURSOR_RETRYABLE_TOOLS.has(tool.name)) return tool.execute(prepared, exec)
          let attempt = 0
          while (true) {
            try {
              return await tool.execute(prepared, exec)
            } catch (error) {
              if (error?.code !== 'SESSION_QUERY_STALE_CURSOR' || exec?.signal?.aborted || attempt >= MAX_STALE_CURSOR_RETRIES) {
                throw error
              }
              attempt++
            }
          }
        },
      }
      this.nestedWrapped.set(tool, wrapped)
    }
    return wrapped
  }

  scriptTools({ agent, toolStep }) {
    return this.loadout.callable(this.loadout.callableDefinitions(agent, toolStep), agent, toolStep)
  }

  nestedDefinition(name, scope, toolStep) {
    if (isDirectOnly(name)) return undefined
    const live = this.loadout.liveDefinition(name, scope, toolStep)
    return live && this.wrapNestedTool(live)
  }

  rememberStructuredError(exec, result) {
    this.structuredErrors.set(exec.token, result)
  }

  structuredResult(exec, result) {
    if (!result.isError) return this.loadout.ownNames.has(exec.name) ? result.value.structuredContent : result.value
    const authored = this.structuredErrors.get(exec.token)
    this.structuredErrors.delete(exec.token)
    if (!authored || exec.signal.aborted || result.error?.info || authored.message !== result.error?.message
      || JSON.stringify(authored.content) !== JSON.stringify(result.content)) return undefined
    return authored.value
  }

  async logDispatch(exec, trace, result) {
    const { agent } = exec
    const { name, subCallId } = trace
    let content
    try {
      content = await this.ctx.waterfall(scopeTarget(this.tools, agent), 'tools/ptc-dispatch-log', {
        exec, agent, subCallId, name, isError: result.isError, content: result.content,
      }, () => Promise.resolve(result.content))
    } catch (error) {
      this.logger.warn('Cannot project Pi subcall log for %s: %s', name, error)
      content = [{ type: 'text', text: 'Tool output unavailable in the session log.' }]
    }
    agent.session.append('tool/ptc-dispatch', {
      ...trace, isError: result.isError, content,
      ...(result.error?.info === undefined ? {} : { error: result.error.info }),
      ...(result.meta === undefined ? {} : { meta: result.meta }),
    })
  }

  async codemode(args, exec) {
    if (this.disposed) throw new Error('Pi executor disposed')
    const controller = new AbortController()
    const done = Promise.withResolvers()
    const call = {
      controller, done: done.promise, session: exec.agent?.session,
      mode: this.ctx.sandboxPolicy.resolve({ session: exec.agent?.session }).mode,
    }
    this.active.add(call)
    const batchId = exec.rootCallId ?? exec.callId
    const current = { ...exec, rootCallId: batchId, signal: AbortSignal.any([exec.signal, controller.signal]) }
    const nested = new NestedCalls(this, current)
    this.readTracker.beginBatch(batchId)
    let writes
    const definition = createCodemodeToolDefinition({
      runnerPool: (this.runnerPool ??= borrowRunnerPool()),
      getToolNamespace: name => this.loadout.namespace(name, exec.agent),
      getToolGuidelines: () => this.loadout.guidelines,
      models: false,
      appendEntry: (_type, value) => { writes = value },
    })
    const persistedStore = this.loadout.stateOf(exec.agent).store
    const session = exec.agent?.session
    const ephemeral = session ? this.ephemeralStores.get(session) : undefined
    const store = ephemeral ? { ...persistedStore, ...Object.fromEntries(ephemeral) } : persistedStore
    const context = {
      tools: this.scriptTools(exec),
      executeTool: (name, input, options) => nested.call(name, input, options),
      sessionManager: { getBranch: () => [{ type: 'custom', customType: 'codemode-store', data: { set: store, delete: [] } }] },
    }
    try {
      const native = await invoke(definition, args, current, context)
      const sourceCode = typeof args === 'string' ? args : args?.code
      let result = withCodemodeSyntaxGuidance(native, nested.nextId, current.signal, sourceCode)
      result = withToolNameGuidance(result, context.tools)
      let persistedWrites
      if (writes && !result.isError) {
        const deleted = Array.isArray(writes.delete) ? writes.delete : []
        const setEntries = writes.set && typeof writes.set === 'object' ? Object.entries(writes.set) : []
        const keptSet = {}
        const deletedSet = new Set(deleted)
        let sessionEphemeral = ephemeral
        if (session) {
          for (const key of deleted) sessionEphemeral?.delete(key)
        }
        for (const [key, value] of setEntries) {
          if (jsonByteLength(value) <= MAX_PERSISTED_VALUE_BYTES) {
            keptSet[key] = value
            sessionEphemeral?.delete(key)
          } else {
            deletedSet.add(key)
            if (session) {
              if (!sessionEphemeral) {
                sessionEphemeral = new Map()
                this.ephemeralStores.set(session, sessionEphemeral)
              }
              sessionEphemeral.set(key, value)
            }
          }
        }
        if (sessionEphemeral && sessionEphemeral.size === 0 && session) this.ephemeralStores.delete(session)
        if (Object.keys(keptSet).length > 0 || deletedSet.size > 0) {
          persistedWrites = { set: keptSet, delete: [...deletedSet] }
        }
      }
      const repeatedReads = this.readTracker.takeBatch(batchId)
      if (!result.isError && repeatedReads.length > 0) {
        const note = formatBatchRepeatNote(repeatedReads)
        result = { ...result, content: appendTextNote(result.content, note) }
      }
      const proofs = !result.isError && nested.skills.size ? nestedSkillProofs(nested.skills, result.content) : []
      return { ...result, ...proofs.length ? { details: { ...result.details, visibleSkillProofs: proofs } } : {},
        ...persistedWrites ? { state: { version: 1, kind: 'store', writes: persistedWrites } } : {} }
    } finally {
      this.readTracker.takeBatch(batchId)
      controller.abort(new Error('Script completed'))
      await nested.drain()
      this.active.delete(call)
      done.resolve()
    }
  }

  async search(args, exec) {
    const callable = this.scriptTools(exec)
    const active = this.loadout.directDefinitions(exec.agent, exec.toolStep).map(tool => tool.name)
    const definition = createToolSearchToolDefinition({ tools: {
      getAllTools: () => callable,
      getActiveTools: () => active,
      // external: Pi tool_search calls setActiveTools before returning its result.
      setActiveTools: () => {},
    } })
    const result = await invoke(definition, args, exec)
    const matchedNames = Array.isArray(result.details?.loaded) ? result.details.loaded : []
    if (matchedNames.length === 0) {
      return this.config.mcpExposure === 'codemode'
        ? result
        : { ...result, state: { version: 1, kind: 'loaded', names: [] } }
    }
    const codemodeOnly = name => this.loadout.isCodemodeOnly(name, exec.agent, undefined, exec.toolStep)
    const codemodeMatched = matchedNames.filter(codemodeOnly)
    const directMatched = matchedNames.filter(name => !codemodeOnly(name))
    if (codemodeMatched.length > 0 && directMatched.length === 0) {
      return { ...result, content: [{ type: 'text', text: formatCodemodeSearchResults(callable, codemodeMatched) }] }
    }
    if (codemodeMatched.length > 0) {
      const existing = result.content.filter(block => block.type === 'text').map(block => block.text).join('\n')
      const note = formatCodemodeSearchResults(callable, codemodeMatched)
      return {
        ...result,
        content: [{ type: 'text', text: existing ? `${existing}\n\n${note}` : note }],
        state: { version: 1, kind: 'loaded', names: directMatched },
      }
    }
    if (this.config.mcpExposure === 'codemode') return result
    return { ...result, state: { version: 1, kind: 'loaded', names: directMatched } }
  }
}
