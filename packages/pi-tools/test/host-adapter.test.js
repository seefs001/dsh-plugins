import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import * as moduleApi from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const HARNESS_STUB_SOURCE = `
const SCOPE_SYM = Symbol.for('dsh-pi-tools-test.scope')
const CHAIN_SYM = Symbol.for('dsh-pi-tools-test.scopeChain')

function makeSchema(validate) {
  return {
    nullable() {
      return makeSchema(value => value === null || validate(value))
    },
    safeParse(value) {
      return validate(value) ? { success: true, data: value } : { success: false }
    },
  }
}

export const z = {
  string: () => makeSchema(v => typeof v === 'string'),
  number: () => makeSchema(v => typeof v === 'number'),
  json: () => makeSchema(() => true),
  array: item => makeSchema(v => Array.isArray(v) && v.every(el => item.safeParse(el).success)),
  record: (_k, _v) => makeSchema(v => Boolean(v) && typeof v === 'object' && !Array.isArray(v)),
  object: () => makeSchema(v => Boolean(v) && typeof v === 'object' && !Array.isArray(v)),
}

export class ToolNotFoundError extends Error {
  constructor(name, available = []) {
    super(\`unknown tool "\${name}"\`)
    this.name = 'ToolNotFoundError'
    this.code = 'UNKNOWN_TOOL'
    this.toolName = name
    this.available = available
  }
}

export class ToolExecutionPipeline {
  constructor(ctx, source) {
    this.ctx = ctx
    this.source = source
  }
  executionMode(input) {
    const tool = this.source.get(input.name, input.agent, input.toolStep)
    return tool?.isConcurrencySafe?.(input.arguments) ? { kind: 'parallel' } : { kind: 'exclusive' }
  }
  async prepare(input) {
    const tool = this.source.get(input.name, input.agent, input.toolStep)
    if (!tool) {
      const error = this.source.reject?.(input) ?? new ToolNotFoundError(input.name)
      return { kind: 'final-result', exec: input, result: { isError: true, error, content: [{ type: 'text', text: error.message }] } }
    }
    return { kind: 'dispatch', exec: { ...input, definition: tool } }
  }
  async dispatch(exec) {
    const value = await exec.definition.execute(exec.arguments, exec)
    return { isError: false, value, content: exec.definition.output.render(exec.arguments, value) }
  }
  async complete(_exec, outcome) {
    return outcome.result ?? outcome
  }
}

export const DEFAULT_EXCLUDED_GLOBAL_TOOLS = [
  'read',
  'read_image',
  'write',
  'edit',
  'apply_patch',
  'str_replace_editor',
  'grep',
  'glob',
  'bash',
  'pwsh',
]

export const Schema = {}
export const Config = raw => normalizeConfig(raw)

export function normalizeConfig(raw = {}) {
  return {
    presentationOnly: false,
    tools: ['read', 'bash', 'edit', 'write', 'grep', 'find', 'ls'],
    codemode: true,
    codemodeModels: true,
    codemodeClassifierModel: undefined,
    toolSearch: true,
    scopedTools: [],
    globalTools: [],
    globalExposure: 'direct',
    excludedGlobalTools: [...DEFAULT_EXCLUDED_GLOBAL_TOOLS],
    optInTools: [],
    codemodeTools: [],
    mcpServers: [],
    mcpExposure: 'codemode',
    editMode: 'replace',
    editModelVariants: {},
    editFuzzyMatch: true,
    editFuzzyThreshold: 0.95,
    bashInterceptor: false,
    autoPathInstructions: true,
    pathRules: [],
    maxParallel: 10,
    rgCommand: 'rg',
    fdCommand: 'fd',
    ...raw,
  }
}

export function scopeOf(ctx) {
  return ctx?.[SCOPE_SYM]
}

export function scopeChainOf(scope) {
  if (!scope) return []
  return scope[CHAIN_SYM] ?? [scope]
}

export function scopeTarget(service, scope) {
  return { service, scope }
}

export function appendPluginRecord(session, type, data) {
  const event = { type: 'plugin/record', data: { type, data } }
  if (typeof session?.append === 'function') session.append(event.type, event.data)
  else if (Array.isArray(session?.events)) session.events.push(event)
  return event
}

export function pluginRecordOf(event) {
  if (!event || event.type !== 'plugin/record') return undefined
  return event.data
}

export { SCOPE_SYM, CHAIN_SYM }
`

if (typeof moduleApi.registerHooks === 'function') {
  moduleApi.registerHooks({
    load(url, context, nextLoad) {
      if (url.endsWith('/packages/pi-tools/lib/harness.js')) {
        return { format: 'module', shortCircuit: true, source: HARNESS_STUB_SOURCE }
      }
      return nextLoad(url, context)
    },
  })
} else {
  const loaderSource = `
const STUB = ${JSON.stringify(HARNESS_STUB_SOURCE)}
export async function load(url, context, nextLoad) {
  if (url.endsWith('/packages/pi-tools/lib/harness.js')) {
    return { format: 'module', shortCircuit: true, source: STUB }
  }
  return nextLoad(url, context)
}
`
  moduleApi.register(`data:text/javascript,${encodeURIComponent(loaderSource)}`)
}

const piCodingAgentEntry = import.meta.resolve('@earendil-works/pi-coding-agent')
const { combineUsage } = await import(new URL('./core/usage-totals.js', piCodingAgentEntry).href)
const { SCOPE_SYM, CHAIN_SYM, ToolNotFoundError } = await import('../lib/harness.js')
const { applyState, codemodeSession, emptyState } = await import('../lib/state.js')
const { createCodemodeModelRuntime } = await import('../lib/codemode-models.js')
const { createDynamicToolRegistry, disposeOwnTools, reconcileOwnTools } = await import('../lib/reconcile.js')
const { apply, createTools, registerOwnTools } = await import('../lib/index.js')

function makeTool(name, overrides = {}) {
  const version = overrides.version ?? 1
  return {
    name,
    description: overrides.description ?? `Tool ${name} v${version}`,
    parameters: overrides.parameters ?? { type: 'object', properties: { input: { type: 'string' } } },
    output: {
      schema: { type: 'object', properties: { content: { type: 'array' } } },
      render: (_args, value) => value.content ?? [{ type: 'text', text: String(value) }],
    },
    execute: overrides.execute ?? (async args => ({ content: [{ type: 'text', text: `${name}:v${version}` }], args, version })),
  }
}

function captureToolStep(toolsService, agent) {
  const declarations = [...toolsService.getAll(agent)]
  const byName = new Map(declarations.map(def => [def.name, def]))
  return {
    agent,
    declarations,
    declares(definition) {
      return Boolean(definition) && byName.get(definition.name) === definition
    },
  }
}

function createHostToolsService({ supportInclude = true, preRegistered = [], onToolsChange } = {}) {
  const ownRegistered = new Map()
  const includes = new Set()
  const guards = new Set()
  const restrictions = []
  let root = null
  const stats = { includeCalls: 0, includeDisposes: 0, registerCalls: 0, registerDisposes: 0 }

  for (const tool of preRegistered) ownRegistered.set(tool.name, tool)

  const registrations = {
    get(name, scope) {
      const candidates = []
      const direct = ownRegistered.get(name)
      if (direct) candidates.push(direct)
      for (const source of includes) {
        const hit = source.get(name, scope)
        if (hit && !candidates.includes(hit)) candidates.push(hit)
      }
      if (candidates.length > 1) {
        throw new Error(`tool "${name}" has several definitions in the scope that decides it`)
      }
      return candidates[0]
    },
    getAll(scope) {
      const seen = new Map()
      for (const tool of ownRegistered.values()) seen.set(tool.name, tool)
      for (const source of includes) {
        for (const tool of source.getAll(scope)) {
          const existing = seen.get(tool.name)
          if (existing && existing !== tool) {
            throw new Error(`tool "${tool.name}" has several definitions in the scope that decides it`)
          }
          seen.set(tool.name, tool)
        }
      }
      return [...seen.values()]
    },
  }

  const service = {
    stats,
    register(tool) {
      if (ownRegistered.has(tool.name)) {
        throw new Error(`tool "${tool.name}" is already registered in this scope`)
      }
      for (const source of includes) {
        const hit = source.get(tool.name, undefined)
        if (hit && hit !== tool) {
          throw new Error(`tool "${tool.name}" has several definitions in the scope that decides it`)
        }
      }
      stats.registerCalls += 1
      ownRegistered.set(tool.name, tool)
      onToolsChange?.()
      let disposed = false
      return () => {
        if (disposed) return
        disposed = true
        stats.registerDisposes += 1
        ownRegistered.delete(tool.name)
        onToolsChange?.()
      }
    },
    ...(supportInclude ? {
      include(registry) {
        for (const def of registry.getAll()) {
          const existing = registrations.get(def.name, undefined)
          if (existing && existing !== def) {
            throw new Error(`tool "${def.name}" has several definitions in the scope that decides it`)
          }
        }
        stats.includeCalls += 1
        includes.add(registry)
        onToolsChange?.()
        let disposed = false
        return () => {
          if (disposed) return
          disposed = true
          stats.includeDisposes += 1
          includes.delete(registry)
          onToolsChange?.()
        }
      },
    } : {}),
    setRoot(nextRoot) {
      root = nextRoot
      const undo = nextRoot.include(registrations)
      onToolsChange?.()
      return () => {
        if (root === nextRoot) root = null
        undo?.()
        onToolsChange?.()
      }
    },
    restrict(filter) {
      restrictions.push(filter)
      return () => {
        const idx = restrictions.indexOf(filter)
        if (idx !== -1) restrictions.splice(idx, 1)
      }
    },
    guard(fn) {
      guards.add(fn)
      return () => guards.delete(fn)
    },
    getRegistration(name, scope) {
      return registrations.get(name, scope)
    },
    get(name, scope) {
      return root ? root.get(name, scope) : registrations.get(name, scope)
    },
    getAll(scope) {
      return root ? root.getAll(scope) : registrations.getAll(scope)
    },
    async execute(input) {
      const results = []
      for (const call of input.calls) {
        const entry = root ? root.get(call.name, input.agent) : registrations.get(call.name, input.agent)
        const admitted = entry !== undefined && (input.toolStep?.declares(entry) ?? true) ? entry : undefined
        if (!admitted) {
          throw new ToolNotFoundError(call.name)
        }
        const value = await admitted.execute(call.arguments, {
          callId: call.id,
          name: call.name,
          arguments: call.arguments,
          agent: input.agent,
          toolStep: input.toolStep,
          signal: input.signal ?? new AbortController().signal,
          token: Symbol('exec'),
          deferContext() {},
        })
        results.push({ callId: call.id, value })
      }
      return { results, additionalContexts: [], concluded: false }
    },
  }

  return service
}

function createPluginHostContext({ supportInclude = true, modelCatalog } = {}) {
  const listeners = new Map()
  const effects = []
  const projections = new Map()
  const services = new Map()
  const sections = []
  const contexts = []
  const warnings = []
  const presetScope = { id: 'preset:pi' }
  presetScope[CHAIN_SYM] = [presetScope]

  const emitSync = (eventName, ...args) => {
    for (const handler of listeners.get(eventName) ?? []) {
      handler(...args)
    }
  }

  const toolsService = createHostToolsService({
    supportInclude,
    onToolsChange: () => emitSync('tools/change'),
  })

  const llm = {
    listProviders: () => [{ id: 'chat' }],
    prepareCall: async () => ({
      config: {},
      stream: async function* () {
        yield { type: 'text-delta', index: 0, text: '{"answers":{"q1":{"probability":0.9}}}' }
        yield { type: 'finish', reason: { kind: 'stop' }, usage: { inputTokens: 10, outputTokens: 5 } }
      },
    }),
  }

  services.set('llm', llm)
  services.set('modelController', {
    catalog: modelCatalog ?? (async () => ({ groups: [{ provider: 'chat', models: [{ id: 'Qwen4-35B-A3B-Spark', name: 'Qwen4-35B-A3B-Spark' }] }] })),
  })
  services.set('agents', { list: () => [] })
  services.set('sessions', { get: () => undefined })

  const ctx = {
    [SCOPE_SYM]: presetScope,
    tools: toolsService,
    logger: { warn: msg => warnings.push(String(msg)) },
    workingDirectory: {
      defaultDirectory: process.cwd(),
      get: () => process.cwd(),
      ensure: async () => process.cwd(),
    },
    sandboxPolicy: {
      resolve: () => ({ mode: 'danger-full-access' }),
    },
    attachments: {
      saveImage: async ({ data, mediaType }) => ({ attachmentId: 'att-1', size: data.byteLength, mediaType }),
    },
    sessionProjections: {
      register: async def => {
        const bySession = new WeakMap()
        const handle = {
          stateOf(session) {
            if (!session) return def.init({})
            let state = bySession.get(session)
            if (!state) {
              state = def.init(session.header ?? {})
              bySession.set(session, state)
            }
            return state
          },
          setState(session, next) {
            bySession.set(session, next)
          },
        }
        projections.set(def.key, handle)
        return handle
      },
    },
    systemPrompt: {
      section: entry => {
        sections.push(entry)
        return () => {}
      },
      context: entry => {
        contexts.push(entry)
        return () => {}
      },
    },
    get: name => services.get(name),
    inject: () => () => {},
    provide: (name, value) => {
      services.set(name, value)
    },
    effect: fn => {
      const dispose = fn()
      if (typeof dispose === 'function') effects.push(dispose)
      return () => {
        if (typeof dispose === 'function') dispose()
      }
    },
    on: (eventName, handler) => {
      let set = listeners.get(eventName)
      if (!set) {
        set = new Set()
        listeners.set(eventName, set)
      }
      set.add(handler)
      return () => set.delete(handler)
    },
    async triggerAssemble(assembly, context) {
      const handlers = [...(listeners.get('system-prompt/assemble') ?? [])]
      let index = 0
      const next = async () => {
        if (index >= handlers.length) return { sections: [], contexts: assembly.contexts ?? [] }
        const fn = handlers[index++]
        return fn(assembly, context, next)
      }
      return next()
    },
    createAgent(sessionId = 'session-1') {
      const session = { id: sessionId, events: [], header: { agentPreset: 'pi' }, deriveMessages: () => [] }
      const agentScope = { id: `agent:${sessionId}` }
      agentScope[CHAIN_SYM] = [presetScope, agentScope]
      const agent = {
        id: sessionId,
        session,
        ctx: { [SCOPE_SYM]: agentScope, tools: toolsService },
        model: { current: () => ({ provider: 'agy-gemini', model: 'gemini-4-neon' }) },
      }
      return agent
    },
    async disposeAll() {
      for (const dispose of effects.toReversed()) {
        await dispose()
      }
    },
    warnings,
    projections,
    contexts,
  }

  return ctx
}

test('codemodeSession adapts session id, branch store, and plugin record writes into applyState', () => {
  const recorded = []
  const session = {
    id: 'session-primary-42',
    append(type, data) {
      recorded.push({ type, data })
    },
  }
  const adapter = codemodeSession(session, { existing: 'ok' })
  assert.equal(adapter.getSessionId(), 'session-primary-42')
  assert.equal(adapter.getSessionFile(), undefined)
  assert.deepEqual(adapter.getBranch(), [
    { type: 'custom', customType: 'codemode-store', data: { set: { existing: 'ok' }, delete: [] } },
  ])

  adapter.appendEntry('codemode-store', { set: { answer: 42 }, delete: ['existing'] })
  assert.equal(recorded.length, 1)
  assert.equal(recorded[0].type, 'plugin/record')
  assert.equal(recorded[0].data.type, 'plugin:dsh-pi-tools/codemode-store')

  let state = { ...emptyState(), store: { existing: 'ok' } }
  state = applyState(state, recorded[0])
  assert.deepEqual(state.store, { answer: 42 })

  const unchanged = applyState(state, {
    type: 'plugin/record',
    data: {
      type: 'plugin:dsh-pi-tools/codemode-store',
      data: { version: 1, kind: 'store', writes: { set: {}, delete: ['nonexistent'] } },
    },
  })
  assert.equal(unchanged, state)

  assert.equal(codemodeSession({ sessionId: 'session-alt-7' }, {}).getSessionId(), 'session-alt-7')
  assert.equal(codemodeSession(undefined, {}).getSessionId(), '')
  assert.doesNotThrow(() => codemodeSession(undefined, {}).appendEntry('codemode-store', { set: { a: 1 }, delete: [] }))
})

test('createCodemodeModelRuntime classifier usage combines cleanly with upstream combineUsage without NaN', async () => {
  const tempHome = await mkdtemp(join(tmpdir(), 'pi-tools-host-adapter-'))
  const previousHome = process.env.DSH_HOME
  process.env.DSH_HOME = tempHome
  try {
    let callCount = 0
    const ctx = {
      get(service) {
        if (service !== 'llm') return undefined
        return {
          listProviders: () => [{ id: 'chat' }],
          async prepareCall() {
            callCount += 1
            const idx = callCount
            return {
              config: {},
              stream: async function* () {
                if (idx === 1) {
                  yield {
                    type: 'text-delta',
                    index: 0,
                    text: JSON.stringify({
                      answers: {
                        cat: { choice: 'bug', confidence: 0.92, probabilities: { bug: 0.92, feature: 0.08 } },
                        sev: { score: 2, confidence: 0.85 },
                      },
                    }),
                  }
                  yield {
                    type: 'finish',
                    reason: { kind: 'stop' },
                    usage: { inputTokens: 120, outputTokens: 25, cacheReadTokens: 40, cacheWriteTokens: 10 },
                  }
                } else {
                  yield {
                    type: 'text-delta',
                    index: 0,
                    text: JSON.stringify({
                      answers: {
                        flag: { probability: 0.875 },
                      },
                    }),
                  }
                  yield {
                    type: 'finish',
                    reason: { kind: 'stop' },
                    usage: { input: 80, output: 15, cacheRead: 10, cacheWrite: 5, totalTokens: 110 },
                  }
                }
              },
            }
          },
        }
      },
      on: () => () => {},
      effect: () => () => {},
    }

    const runtime = createCodemodeModelRuntime(ctx, {
      codemodeModels: true,
      codemodeClassifierModel: { provider: 'chat', model: 'Qwen4-35B-A3B-Spark' },
    })
    await runtime.warm()
    const [model] = await runtime.getAvailableOfType('classifier')
    assert.ok(model)
    assert.equal(model.provider, 'chat')
    assert.equal(model.id, 'Qwen4-35B-A3B-Spark')

    const [first, second] = await Promise.all([
      runtime.classify(model, {
        state: 'Crash when reloading tool table',
        questions: {
          cat: { type: 'choice', instructions: 'Kind', criteria: { bug: 'Defect', feature: 'Enhancement' } },
          sev: { type: 'score', instructions: 'Severity', criteria: ['low', 'med', 'high'] },
        },
      }),
      runtime.classify(model, {
        state: 'Atomic map swap fixed race',
        questions: {
          flag: { type: 'bool', instructions: 'Resolved', criteria: { true: 'Yes', false: 'No' } },
        },
      }),
    ])

    assert.equal(first.stopReason, 'stop')
    assert.equal(second.stopReason, 'stop')
    assert.equal(first.answers.cat.choice, 'bug')
    assert.equal(first.answers.sev.score, 2)
    assert.equal(second.answers.flag.probability, 0.875)
    assert.ok(first.usage)
    assert.ok(second.usage)

    const combined = combineUsage(first.usage, second.usage)
    assert.equal(combined.input, 200)
    assert.equal(combined.output, 40)
    assert.equal(combined.cacheRead, 50)
    assert.equal(combined.cacheWrite, 15)
    assert.equal(combined.totalTokens, 305)
    assert.deepEqual(combined.cost, {
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      total: 0,
      totalFromProvider: false,
    })
    for (const val of [
      combined.input,
      combined.output,
      combined.cacheRead,
      combined.cacheWrite,
      combined.totalTokens,
      combined.cost.input,
      combined.cost.output,
      combined.cost.cacheRead,
      combined.cost.cacheWrite,
      combined.cost.total,
    ]) {
      assert.equal(Number.isFinite(val), true)
    }
  } finally {
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
    await rm(tempHome, { recursive: true, force: true })
  }
})

test('reconcileOwnTools prefers ctx.tools.include atomic Map swap and degrades smoothly to register', () => {
  const observedDuringMutate = []
  const hostWithInclude = createHostToolsService({ supportInclude: true })
  const activeInclude = new Map()
  const readV1 = makeTool('read', { description: 'Read v1' })
  const codemodeV1 = makeTool('codemode', { description: 'Codemode v1 (2074)' })
  const dropV1 = makeTool('edit', { description: 'Edit v1' })

  const mountRes = registerOwnTools({ tools: hostWithInclude }, activeInclude, [readV1, codemodeV1, dropV1], {
    onMutate: () => {
      observedDuringMutate.push(hostWithInclude.get('codemode')?.description)
    },
  })
  assert.equal(mountRes.mode, 'include')
  assert.deepEqual(mountRes.added, ['read', 'codemode', 'edit'])
  assert.equal(hostWithInclude.stats.includeCalls, 1)
  assert.equal(hostWithInclude.stats.registerCalls, 0)
  assert.equal(hostWithInclude.get('codemode'), codemodeV1)
  assert.equal(observedDuringMutate.length, 0)

  const noopRes = registerOwnTools(
    { tools: hostWithInclude },
    activeInclude,
    [makeTool('read', { description: 'Read v1' }), makeTool('codemode', { description: 'Codemode v1 (2074)' }), makeTool('edit', { description: 'Edit v1' })],
    {
      onMutate: () => {
        observedDuringMutate.push('unexpected')
      },
    },
  )
  assert.equal(noopRes.mode, 'include')
  assert.equal(noopRes.mutated, false)
  assert.equal(hostWithInclude.get('codemode'), codemodeV1)
  assert.equal(hostWithInclude.get('read'), readV1)
  assert.equal(observedDuringMutate.length, 0)

  const codemodeV2 = makeTool('codemode', { description: 'Codemode v2 (3050)' })
  const grepV1 = makeTool('grep', { description: 'Grep v1' })
  const updateRes = registerOwnTools(
    { tools: hostWithInclude },
    activeInclude,
    [makeTool('read', { description: 'Read v1' }), codemodeV2, grepV1],
    {
      onMutate: () => {
        observedDuringMutate.push(hostWithInclude.get('codemode')?.description)
      },
    },
  )
  assert.equal(updateRes.mode, 'include')
  assert.equal(updateRes.mutated, true)
  assert.deepEqual(updateRes.kept, ['read'])
  assert.deepEqual(updateRes.updated, ['codemode'])
  assert.deepEqual(updateRes.added, ['grep'])
  assert.deepEqual(updateRes.removed, ['edit'])
  assert.equal(hostWithInclude.stats.includeCalls, 1)
  assert.equal(hostWithInclude.stats.includeDisposes, 0)
  assert.equal(hostWithInclude.stats.registerCalls, 0)
  assert.equal(hostWithInclude.get('read'), readV1)
  assert.equal(hostWithInclude.get('codemode'), codemodeV2)
  assert.equal(hostWithInclude.get('edit'), undefined)
  assert.deepEqual(observedDuringMutate, ['Codemode v2 (3050)'])

  disposeOwnTools(activeInclude)
  assert.equal(hostWithInclude.stats.includeDisposes, 1)
  assert.deepEqual(hostWithInclude.getAll(), [])

  const hostWithoutInclude = createHostToolsService({ supportInclude: false })
  const activeFallback = new Map()
  const fallbackFirst = registerOwnTools({ tools: hostWithoutInclude }, activeFallback, [readV1, codemodeV1])
  assert.equal(fallbackFirst.mode, 'register')
  assert.equal(hostWithoutInclude.stats.registerCalls, 2)
  assert.equal(hostWithoutInclude.get('codemode'), codemodeV1)

  const fallbackSecond = registerOwnTools({ tools: hostWithoutInclude }, activeFallback, [readV1, codemodeV2])
  assert.equal(fallbackSecond.mode, 'register')
  assert.deepEqual(fallbackSecond.kept, ['read'])
  assert.deepEqual(fallbackSecond.updated, ['codemode'])
  assert.equal(hostWithoutInclude.get('codemode'), codemodeV2)

  disposeOwnTools(activeFallback)
  assert.equal(hostWithoutInclude.getAll().length, 0)

  const hostWithConflict = createHostToolsService({
    supportInclude: true,
    preRegistered: [makeTool('bash', { description: 'Existing conflicting bash' })],
  })
  const warnings = []
  const activeConflict = new Map()
  const conflictRes = reconcileOwnTools(
    activeConflict,
    [makeTool('bash', { description: 'Pi bash' }), codemodeV1],
    {
      include: registry => hostWithConflict.include(registry),
      register: tool => hostWithConflict.register(tool),
      logger: { warn: msg => warnings.push(msg) },
    },
  )
  assert.equal(conflictRes.mode, 'register')
  assert.deepEqual(conflictRes.added, ['codemode'])
  assert.equal(conflictRes.failed.length, 1)
  assert.equal(conflictRes.failed[0].name, 'bash')
  assert.ok(warnings.some(msg => msg.includes('falling back to register')))
  assert.equal(hostWithConflict.get('codemode'), codemodeV1)
  disposeOwnTools(activeConflict)

  const dynamic = createDynamicToolRegistry([readV1])
  assert.equal(dynamic.size, 1)
  assert.equal(dynamic.get('read'), readV1)
  dynamic.replace([codemodeV1])
  assert.equal(dynamic.size, 1)
  assert.equal(dynamic.get('read'), undefined)
  assert.equal(dynamic.get('codemode'), codemodeV1)
})

test('concurrent modelRuntime.warm() and atomic hot-reload preserve zero-gap codemode lookup and mid-step ToolStep execution', async () => {
  const tempHome = await mkdtemp(join(tmpdir(), 'pi-tools-warm-race-'))
  const previousHome = process.env.DSH_HOME
  process.env.DSH_HOME = tempHome

  let resolveCatalog
  const catalogGate = new Promise(resolve => {
    resolveCatalog = resolve
  })
  const ctx = createPluginHostContext({
    supportInclude: true,
    modelCatalog: async () => {
      await catalogGate
      return {
        groups: [
          {
            provider: 'chat',
            models: [{ id: 'Qwen4-35B-A3B-Spark', name: 'Qwen4-35B-A3B-Spark', vision: false }],
          },
        ],
      }
    },
  })

  try {
    await apply(ctx, {
      codemode: true,
      codemodeModels: true,
      codemodeClassifierModel: undefined,
    })

    assert.equal(ctx.tools.stats.includeCalls, 1)
    assert.equal(ctx.tools.stats.registerCalls, 0)

    const agent = ctx.createAgent('session-cold-recovery')
    const step1 = captureToolStep(ctx.tools, agent)
    const step1Codemode = step1.declarations.find(tool => tool.name === 'codemode')
    assert.ok(step1Codemode)
    assert.equal(step1Codemode.description.includes('Qwen4-35B-A3B-Spark'), false)

    let missingLookups = 0
    const probe = () => {
      const direct = ctx.tools.get('codemode', agent)
      const all = ctx.tools.getAll(agent)
      if (!direct || !all.some(tool => tool.name === 'codemode')) {
        missingLookups += 1
      }
    }

    const assembly = {
      contexts: [{ name: 'pi-tools:codemode-models', text: '' }],
    }
    const assemblePromise = ctx.triggerAssemble(assembly, {
      session: agent.session,
      scope: agent,
      toolStep: step1,
    })

    const hotOwnTools = new Map()
    const hotHost = createHostToolsService({ supportInclude: true })
    const initialTools = createTools(ctx, { tools: ['read'], codemode: true, toolSearch: false }, null)
    registerOwnTools({ tools: hotHost }, hotOwnTools, initialTools)

    let hotMissing = 0
    const hotReconcileStorm = (async () => {
      for (let i = 0; i < 40; i += 1) {
        const nextTools = initialTools.map(tool => (
          tool.name === 'codemode'
            ? { ...tool, description: `${tool.description}\nwarm-rev-${i}` }
            : tool
        ))
        registerOwnTools({ tools: hotHost }, hotOwnTools, nextTools, {
          onMutate: () => {
            if (!hotHost.get('codemode')) hotMissing += 1
          },
        })
        if (!hotHost.get('codemode') || !hotHost.getAll().some(t => t.name === 'codemode')) {
          hotMissing += 1
        }
        probe()
        if (i === 10) resolveCatalog()
        await Promise.resolve()
      }
    })()

    const concurrentProbes = Promise.all(
      Array.from({ length: 20 }, async (_, idx) => {
        for (let step = 0; step < 5; step += 1) {
          probe()
          if (idx % 2 === 0) await new Promise(resolve => setTimeout(resolve, 1))
          else await Promise.resolve()
        }
      }),
    )

    await Promise.all([assemblePromise, hotReconcileStorm, concurrentProbes])
    disposeOwnTools(hotOwnTools)

    assert.equal(missingLookups, 0)
    assert.equal(hotMissing, 0)
    assert.equal(ctx.tools.stats.includeCalls, 1)
    assert.equal(ctx.tools.stats.registerCalls, 0)
    assert.ok(assembly.contexts[0].text.includes('Qwen4-35B-A3B-Spark'))

    const postWarmCodemode = ctx.tools.get('codemode', agent)
    assert.ok(postWarmCodemode)
    assert.ok(postWarmCodemode.description.includes('Qwen4-35B-A3B-Spark'))
    assert.ok(postWarmCodemode.description.length > step1Codemode.description.length)
    assert.notEqual(postWarmCodemode, step1Codemode)

    const executedStep1 = await ctx.tools.execute({
      calls: [{ id: 'call-step-1', name: 'codemode', arguments: { code: 'return 1 + 1' } }],
      agent,
      toolStep: step1,
      signal: new AbortController().signal,
    })

    assert.equal(executedStep1.results.length, 1)
    assert.ok(
      executedStep1.results[0].value.content.some(block => block.type === 'text' && block.text.includes('2')),
    )

    const step2 = captureToolStep(ctx.tools, agent)
    const step2Codemode = step2.declarations.find(tool => tool.name === 'codemode')
    assert.ok(step2Codemode)
    assert.ok(step2Codemode.description.includes('Qwen4-35B-A3B-Spark'))

    const selectionProjection = ctx.projections.get('dsh-pi-tools:selection')
    selectionProjection.setState(agent.session, { agentPreset: 'pi', tools: ['read'] })
    await assert.rejects(
      () => ctx.tools.execute({
        calls: [{ id: 'call-disabled', name: 'codemode', arguments: { code: 'return 1' } }],
        agent,
        toolStep: step2,
        signal: new AbortController().signal,
      }),
      ToolNotFoundError,
    )
  } finally {
    await ctx.disposeAll()
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
    await rm(tempHome, { recursive: true, force: true })
  }
})
