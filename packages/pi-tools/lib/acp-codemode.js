import { randomBytes } from 'node:crypto'
import { createCodemodeToolDefinition } from './codemode-budget.js'
import { withCodemodeSyntaxGuidance } from './codemode-syntax.js'
import { withToolNameGuidance } from './loadout.js'
import { borrowRunnerPool } from './moe-runner.js'
import { codemodeSection, createDefinitions, invoke, offeredToolsLine, prepareArguments, sliceHead } from './pi.js'
import { ReadTracker, formatBatchRepeatNote } from './read-tracker.js'

export const CODEMODE_BRIDGE_KEY = Symbol.for('dsh-plugins.codemode-bridge.v1')
const BRIDGE_VERSION = 1
const MAX_STORE_SESSIONS = 64
const MAX_SESSION_STORE_BYTES = 256 * 1024
const PARALLEL_PI_TOOLS = new Set(['read', 'ls', 'find', 'grep'])
const DEFAULT_PI_TOOLS = ['read', 'bash', 'edit', 'write', 'grep', 'find', 'ls']
const DEFAULT_ACP_BASH_TIMEOUT_SECONDS = 90

function jsonByteLength(value) {
  return Buffer.byteLength(JSON.stringify(value) ?? 'null', 'utf8')
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function appendTextNote(content, note) {
  if (!note) return content
  const last = content.at(-1)
  if (last?.type === 'text') {
    return [...content.slice(0, -1), { ...last, text: `${last.text}\n\n${note}` }]
  }
  return [...content, { type: 'text', text: note }]
}

function sanitizeMcpBlock(block) {
  if (!isPlainObject(block)) {
    return { type: 'text', text: typeof block === 'string' ? block : JSON.stringify(block) }
  }
  if (block.type === 'text') {
    return { type: 'text', text: typeof block.text === 'string' ? block.text : String(block.text ?? '') }
  }
  if (block.type === 'image' && typeof block.data === 'string' && typeof block.mimeType === 'string') {
    return { type: 'image', data: block.data, mimeType: block.mimeType }
  }
  return { type: 'text', text: JSON.stringify(block) }
}

const MAX_CALL_SAMPLES = 10
const MAX_SAMPLES = 3

function preview(value, length = 240) {
  return value.length > length ? `${sliceHead(value, length - 1)}…` : value
}

function outcomeFields(value, meta, bashArgs) {
  const exitCode = value?.exitCode !== undefined ? value.exitCode : value?.exit_code ?? meta?.exitCode
  const expectedProbe = value?.expectedProbe ?? meta?.expectedProbe ?? bashArgs?.expectedProbe
  const retryOf = value?.retryOf ?? meta?.retryOf ?? bashArgs?.retryOf
  return {
    ...(Number.isInteger(exitCode) || exitCode === null ? { exitCode } : {}),
    ...(typeof expectedProbe === 'boolean' ? { expectedProbe } : {}),
    ...(typeof retryOf === 'string' ? { retryOf } : {}),
  }
}

function acpOutput(ctx, parent, piTools) {
  return {
    counts: { texts: 0, images: 0, characters: 0 },
    samples: [],
    diagnostics: [],
    truncated: false,
    inspect(texts, images, characters, truncated) {
      this.counts = { texts: texts.length, images, characters }
      this.truncated = truncated
      const last = texts.at(-1)
      if (last?.startsWith('Script error:\n')) this.scriptError = preview(last.slice('Script error:\n'.length))
      this.samples = texts.slice(0, MAX_SAMPLES).map(text => preview(text.replace(/^==> text \d+\/\d+ <==\n/, '')))
      if (!truncated) return
      for (const text of texts) {
        for (const match of text.matchAll(/^[ \t]*(?:[\w.]*Error:|fatal:|FAIL\b|not ok\b|✖|.{1,160}:\d+(?::\d+)?: error\b).*/gim)) {
          this.diagnostics.push(preview(match[0]))
          if (this.diagnostics.length === MAX_SAMPLES) return
        }
      }
    },
    async canRead(path) {
      if (!piTools.has('read') || !ctx.waterfall || parent.signal.aborted) return false
      const exec = {
        ...parent, name: 'read', arguments: { path }, callId: `${parent.callId}/output`,
        parent: { token: parent.token }, token: Symbol('acp-codemode-output'),
      }
      const gate = await ctx.waterfall('tools/pre-execute', exec, () => Promise.resolve({ kind: 'allow' }))
      if (gate?.kind !== 'allow') return false
      const cwd = parent.agent
        ? await ctx.workingDirectory.ensure(parent.agent, parent.signal)
        : ctx.workingDirectory.defaultDirectory
      const target = await ctx.fs.resolve(path, { cwd, signal: parent.signal })
      const bytes = await ctx.fs.readByteRange(target, { offset: 0, length: 1 }, parent.signal)
      return bytes.byteLength > 0 && !parent.signal.aborted
    },
  }
}

function acpResult(result, calls = [], output, aborted = false) {
  const content = result.content.map(sanitizeMcpBlock)
  const isError = result.isError === true
  const counts = { ...output?.counts, total: calls.length, succeeded: 0, failed: 0, cancelled: 0, nonZeroExit: 0 }
  const errors = []
  if (isError) {
    const error = content.find(block => block.type === 'text' && block.text.startsWith('Script error:\n'))
    errors.push(output?.scriptError ?? preview(error?.text ?? content[0]?.text ?? 'Script failed'))
  }
  for (const call of calls) {
    if (call.status === 'ok') counts.succeeded++
    else if (call.status === 'cancelled') counts.cancelled++
    else counts.failed++
    if (call.exitCode) counts.nonZeroExit++
    if (call.error && errors.length < MAX_SAMPLES) errors.push(preview(`${call.name}: ${call.error}`))
  }
  const partial = isError ? counts.succeeded > 0 : counts.failed + counts.cancelled > 0
  const status = partial ? 'partial' : aborted ? 'cancelled' : isError ? 'error' : 'ok'
  const important = call => call.name === 'edit' || call.name === 'write' || call.name === 'bash' || call.exitCode
  const selected = calls.length <= MAX_CALL_SAMPLES
    ? calls
    : [...calls.filter(important), ...calls.filter(call => !important(call))].slice(0, MAX_CALL_SAMPLES)
  const structuredContent = {
    status, isError, counts, errors,
    samples: output?.samples ?? [],
    diagnostics: output?.diagnostics ?? [],
    truncated: output?.truncated ?? false,
    ...(result.details?.fullOutputPath ? { fullOutputPath: result.details.fullOutputPath } : {}),
    calls: selected.map(call => ({
      ...call, name: preview(call.name, 120),
      ...(call.retryOf ? { retryOf: preview(call.retryOf, 120) } : {}),
    })),
    omittedCalls: calls.length - selected.length,
  }
  if (partial || structuredContent.truncated || counts.nonZeroExit) {
    const { truncated, diagnostics, fullOutputPath, omittedCalls } = structuredContent
    const summary = { status, isError, counts, errors, truncated, diagnostics, fullOutputPath }
    if (partial || counts.nonZeroExit) {
      summary.calls = structuredContent.calls.map(({ id, name, status: callStatus, path, exitCode, expectedProbe, retryOf }) => ({
        id, name, status: callStatus, path, exitCode, expectedProbe, retryOf,
      }))
      summary.omittedCalls = omittedCalls
    }
    content.unshift({ type: 'text', text: JSON.stringify(summary) })
    if (partial && counts.succeeded) content.push({ type: 'text', text: 'Do not replay successful calls. Check unreported or cancelled operations before retrying.' })
  }
  return { content, structuredContent, ...(isError ? { isError: true } : {}) }
}

async function executeWithTrace(params, run) {
  try {
    if (!run) throw new Error('DSH codemode bridge is unavailable.')
    if (typeof params?.code !== 'string' || !params.code.trim()) {
      throw new Error('Parameter "code" must be a non-empty JavaScript string.')
    }
    return await run(params)
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error)
    return acpResult({ isError: true, content: [{ type: 'text', text }] })
  } finally {
    try { await params?.trace?.finish?.() } catch {}
  }
}

async function resolvePreExecuteDecision(ctx, exec, gate) {
  if (!gate || gate.kind === 'allow') return { kind: 'allow' }
  if (gate.kind === 'deny' || gate.kind === 'cancel') return gate
  if (gate.kind !== 'ask') return { kind: 'allow' }
  const approval = ctx?.get?.('approval')
  if (typeof approval?.request !== 'function') {
    return { kind: 'deny', reason: gate.reason ?? `Tool "${exec.name}" requires approval (no approval channel available).` }
  }
  if (!exec.agent) {
    return { kind: 'deny', reason: `Tool "${exec.name}" requires approval, but the call has no agent to route it through.` }
  }
  const outcome = await approval.request({
    agent: exec.agent,
    toolName: exec.name,
    callId: exec.callId,
    ...(gate.reason !== undefined ? { reason: gate.reason } : {}),
    ...(gate.displayReason !== undefined ? { displayReason: gate.displayReason } : {}),
    signal: exec.signal,
  })
  if (outcome === 'allowed-once') return { kind: 'allow' }
  if (outcome === 'rejected') return { kind: 'deny', reason: `The user rejected tool "${exec.name}".` }
  if (outcome === 'cancelled') return { kind: 'cancel', reason: `Approval for tool "${exec.name}" was cancelled.` }
  return { kind: 'deny', reason: `Tool "${exec.name}" requires approval, but no approval channel is available.` }
}

class SessionStoreCache {
  constructor() {
    this.entries = new Map()
  }

  get(sessionId) {
    if (!sessionId) return {}
    const entry = this.entries.get(sessionId)
    if (!entry) return {}
    this.entries.delete(sessionId)
    this.entries.set(sessionId, entry)
    return { ...entry }
  }

  applyWrites(sessionId, writes) {
    if (!sessionId || !writes) return []
    const next = this.get(sessionId)
    const deleted = Array.isArray(writes.delete) ? writes.delete : []
    for (const key of deleted) delete next[key]
    const dropped = []
    const setEntries = isPlainObject(writes.set) ? Object.entries(writes.set) : []
    for (const [key, value] of setEntries) {
      delete next[key]
      if (jsonByteLength({ [key]: value }) <= MAX_SESSION_STORE_BYTES) {
        next[key] = value
      } else {
        dropped.push(key)
      }
    }
    const keys = Object.keys(next)
    while (keys.length > 0 && jsonByteLength(next) > MAX_SESSION_STORE_BYTES) {
      const oldest = keys.shift()
      delete next[oldest]
      dropped.push(oldest)
    }
    if (Object.keys(next).length === 0) {
      this.entries.delete(sessionId)
      return dropped
    }
    this.entries.delete(sessionId)
    this.entries.set(sessionId, next)
    while (this.entries.size > MAX_STORE_SESSIONS) {
      const oldestSession = this.entries.keys().next().value
      if (oldestSession === undefined) break
      this.entries.delete(oldestSession)
    }
    return dropped
  }

  delete(sessionId) {
    if (sessionId) this.entries.delete(sessionId)
  }

  clear() {
    this.entries.clear()
  }
}

function safeCloneArgs(value) {
  if (!isPlainObject(value)) return {}
  try {
    return structuredClone(value)
  } catch {
    return { ...value }
  }
}

function sanitizeTraceContent(content) {
  if (!Array.isArray(content)) return [{ type: 'text', text: '' }]
  return content.map(block => {
    if (!isPlainObject(block)) {
      return { type: 'text', text: typeof block === 'string' ? block : JSON.stringify(block) }
    }
    if (block.type === 'image' && !Object.hasOwn(block, 'attachment')) {
      return { type: 'text', text: `[image: ${typeof block.mimeType === 'string' && block.mimeType ? block.mimeType : 'image'}]` }
    }
    return block
  })
}

class AcpNestedCalls {
  constructor({ ctx, parentExec, piTools, externalTools, executeExternalTool, maxParallel, structuredErrors, trace }) {
    this.ctx = ctx
    this.parentExec = parentExec
    this.piTools = piTools
    this.externalTools = externalTools
    this.executeExternalTool = executeExternalTool
    this.maxParallel = maxParallel
    this.structuredErrors = structuredErrors
    this.trace = trace ?? null
    this.queue = []
    this.running = new Set()
    this.exclusive = false
    this.nextId = 0
    this.calls = []
  }

  isParallel(name) {
    if (this.piTools.has(name)) return PARALLEL_PI_TOOLS.has(name)
    return true
  }

  call(name, args, options = {}) {
    const callId = `${this.parentExec.callId}/${++this.nextId}`
    const signal = options.signal
      ? AbortSignal.any([this.parentExec.signal, options.signal])
      : this.parentExec.signal
    const pending = Promise.withResolvers()
    this.queue.push({ callId, name, args, signal, ...pending })
    this.pump()
    return pending.promise
  }

  pump() {
    while (this.queue.length && !this.exclusive && this.running.size < this.maxParallel) {
      const next = this.queue[0]
      const parallel = this.isParallel(next.name)
      if (!parallel && this.running.size) break
      this.queue.shift()
      this.exclusive = !parallel
      const task = this.execute(next)
      this.running.add(task)
      void task.then(next.resolve, next.reject).finally(() => {
        this.running.delete(task)
        this.exclusive = false
        this.pump()
      })
      if (!parallel) break
    }
  }

  emitTraceStart(callId, name, argsObj) {
    if (typeof this.trace?.onStart !== 'function') return
    try {
      this.trace.onStart({ subCallId: callId, name, arguments: safeCloneArgs(argsObj) })
    } catch {}
  }

  emitTraceFinish(callId, name, argsObj, { isError, content, meta, error }) {
    if (typeof this.trace?.onFinish !== 'function') return
    try {
      this.trace.onFinish({
        subCallId: callId,
        name,
        arguments: safeCloneArgs(argsObj),
        isError: isError === true,
        content: sanitizeTraceContent(content),
        ...(meta !== undefined ? { meta } : {}),
        ...(isError && error ? { error } : {}),
      })
    } catch {}
  }

  async execute({ callId, name, args, signal }) {
    let argsObj = isPlainObject(args) ? args : {}
    if (name === 'bash' && argsObj.timeout === undefined) {
      argsObj = { ...argsObj, timeout: DEFAULT_ACP_BASH_TIMEOUT_SECONDS }
    }
    const piTool = this.piTools.get(name)
    const external = this.externalTools.get(name)
    const token = Symbol('acp-codemode-nested')
    let started = false
    let content
    let structuredContent
    let meta
    let isError
    try {
      if (external) argsObj = prepareArguments(external.scriptTool, argsObj, { callId })
      this.emitTraceStart(callId, name, argsObj)
      started = true
      signal.throwIfAborted()
      let value
      if (piTool) {
        const exec = {
          callId,
          rootCallId: this.parentExec.rootCallId,
          name,
          arguments: argsObj,
          parent: { token: this.parentExec.token },
          ...(this.parentExec.agent ? { agent: this.parentExec.agent } : {}),
          signal,
          token,
          deferContext() {},
        }
        if (typeof this.ctx?.waterfall === 'function') {
          const gate = await this.ctx.waterfall('tools/pre-execute', exec, () => Promise.resolve({ kind: 'allow' }))
          const decision = await resolvePreExecuteDecision(this.ctx, exec, gate)
          if (decision.kind === 'cancel' || decision.kind === 'deny') {
            throw new Error(decision.reason ?? (decision.kind === 'cancel' ? 'Tool call cancelled.' : 'Tool call denied by DSH policy.'))
          }
        }
        signal.throwIfAborted()
        value = await piTool.execute(argsObj, exec)
        try { meta = piTool.output?.presentationMeta?.(argsObj, value) } catch {}
      } else if (external && typeof this.executeExternalTool === 'function') {
        value = await this.executeExternalTool(external, argsObj, signal)
        if (isPlainObject(value?.meta)) meta = value.meta
      } else {
        throw new Error(`Unknown codemode tool: ${name}`)
      }
      content = Array.isArray(value?.content)
        ? value.content
        : [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value ?? null) }]
      structuredContent = value?.structuredContent
      isError = value?.isError === true
    } catch (error) {
      if (!started) this.emitTraceStart(callId, name, argsObj)
      const authored = this.structuredErrors.get(token)
      this.structuredErrors.delete(token)
      const message = error instanceof Error ? error.message : String(error)
      content = authored?.content ?? [{ type: 'text', text: message }]
      structuredContent = authored?.value
      meta = authored?.meta
      isError = true
    }

    const fields = outcomeFields(structuredContent, meta, name === 'bash' ? argsObj : undefined)
    const status = !isError ? 'ok' : signal.aborted ? 'cancelled' : 'error'
    const error = isError && content.find(block => block?.type === 'text')?.text
    this.calls.push({
      id: callId, name, status, isError, ...fields,
      ...((name === 'write' || name === 'edit') && typeof argsObj.path === 'string' ? { path: preview(argsObj.path) } : {}),
      ...(error ? { error: preview(String(error)) } : {}),
    })
    this.emitTraceFinish(callId, name, argsObj, {
      isError, content, meta: { ...meta, ...fields, isError },
    })
    return {
      toolCall: { id: callId, name, arguments: argsObj },
      isError,
      result: { content, ...(structuredContent !== undefined ? { structuredContent } : {}) },
    }
  }

  async drain() {
    while (this.running.size || this.queue.length) {
      await Promise.allSettled(this.running)
    }
  }
}

function toScriptTool(tool, outputSchema = tool.outputSchema) {
  return {
    name: tool.name,
    description: typeof tool.description === 'string' ? tool.description : '',
    parameters: tool.parameters ?? { type: 'object', properties: {} },
    ...(isPlainObject(outputSchema) ? { outputSchema } : {}),
  }
}

function buildRuntime(ctx, config, createDirectTools) {
  const readTracker = new ReadTracker()
  const structuredErrors = new WeakMap()
  const stores = new SessionStoreCache()
  const active = new Set()
  const toolConfig = {
    ...config,
    tools: Array.isArray(config.tools) && config.tools.length ? config.tools : DEFAULT_PI_TOOLS,
    codemode: false,
    toolSearch: false,
  }
  const directHelper = {
    readTracker,
    rememberStructuredError(exec, record) {
      structuredErrors.set(exec.token, record)
    },
  }
  const nativeOutputs = new Map(
    createDefinitions(ctx.workingDirectory.defaultDirectory, undefined, toolConfig.tools)
      .map(tool => [tool.name, tool.outputSchema]),
  )
  const piToolList = createDirectTools(toolConfig, directHelper)
  const piTools = new Map(piToolList.map(tool => [tool.name, tool]))
  const piScriptTools = piToolList.map(tool => toScriptTool(tool, nativeOutputs.get(tool.name)))
  let runnerPool = null
  let disposed = false

  const buildCallable = externalTools => {
    const externalMap = new Map()
    const callable = [...piScriptTools]
    const namespaces = new Map()
    const uniqueNamespaces = new Map()
    for (const item of Array.isArray(externalTools) ? externalTools : []) {
      if (!item || typeof item.name !== 'string' || !item.name || piTools.has(item.name) || externalMap.has(item.name)) {
        continue
      }
      const scriptTool = toScriptTool(item)
      externalMap.set(item.name, { ...item, scriptTool })
      callable.push(scriptTool)
      if (typeof item.server === 'string' && item.server) {
        const nsName = item.server === 'dsh_tools' ? 'dsh_tools' : `mcp__${item.server}`
        let ns = uniqueNamespaces.get(nsName)
        if (!ns) {
          ns = {
            name: nsName,
            aliases: item.server === 'dsh_tools' ? ['dsh', 'host'] : [item.server],
            description: typeof item.serverDescription === 'string' && item.serverDescription
              ? item.serverDescription
              : item.server === 'dsh_tools' ? 'DSH host plugin tools' : `MCP server ${item.server}`,
            ...(typeof item.serverInstructions === 'string' && item.serverInstructions
              ? { instructions: item.serverInstructions }
              : {}),
          }
          uniqueNamespaces.set(nsName, ns)
        }
        namespaces.set(item.name, ns)
      }
    }
    return { callable, externalMap, namespaces, uniqueNamespaces: [...uniqueNamespaces.values()] }
  }

  const describe = ({ externalTools = [] } = {}) => {
    const { callable, namespaces, uniqueNamespaces } = buildCallable(externalTools)
    const base = createCodemodeToolDefinition({ models: false })
    const prepared = base.prepareLoadout({
      callable,
      declared: piScriptTools,
      getExposure: name => (piTools.has(name) ? 'direct' : 'codemode'),
      getNamespace: name => namespaces.get(name),
      getPromptGuidelines: () => [],
    })
    const baseDescription = prepared.descriptions?.codemode ?? base.description
    const offered = offeredToolsLine(piScriptTools)
    const section = uniqueNamespaces.length > 0
      ? codemodeSection({ tools: [], namespaces: uniqueNamespaces }, 0)
      : undefined
    return {
      name: 'codemode',
      description: [baseDescription, offered, section].filter(Boolean).join('\n\n'),
      inputSchema: structuredClone(base.parameters),
    }
  }

  const run = async ({ code, caller, externalTools = [], executeExternalTool, signal, trace }) => {
    if (disposed) throw new Error('DSH codemode bridge is no longer active.')
    const callId = `acp_cm_${randomBytes(8).toString('hex')}`
    const controller = new AbortController()
    const done = Promise.withResolvers()
    const session = caller?.session
    const sessionId = session?.id ?? ''
    const callRecord = {
      controller,
      done: done.promise,
      session,
      mode: ctx.sandboxPolicy.resolve({ session }).mode,
    }
    const combinedSignal = signal
      ? AbortSignal.any([signal, controller.signal])
      : controller.signal
    const parentExec = {
      callId,
      rootCallId: callId,
      name: 'codemode',
      arguments: { code },
      ...(caller ? { agent: caller } : {}),
      signal: combinedSignal,
      token: Symbol('acp-codemode'),
      deferContext() {},
    }
    const { callable, externalMap, namespaces } = buildCallable(externalTools)
    const nested = new AcpNestedCalls({
      ctx,
      parentExec,
      piTools,
      externalTools: externalMap,
      executeExternalTool,
      maxParallel: config.maxParallel ?? 10,
      structuredErrors,
      trace,
    })
    const output = acpOutput(ctx, parentExec, piTools)
    let writes
    const store = stores.get(sessionId)
    const definition = createCodemodeToolDefinition({
      output,
      runnerPool: (runnerPool ??= borrowRunnerPool()),
      getToolNamespace: name => namespaces.get(name),
      getToolGuidelines: () => new Map(),
      models: false,
      appendEntry: (_type, value) => { writes = value },
    })
    const context = {
      tools: callable,
      executeTool: (name, input, options) => nested.call(name, input, options),
      sessionManager: {
        getBranch: () => [{ type: 'custom', customType: 'codemode-store', data: { set: store, delete: [] } }],
      },
    }
    let result
    let aborted
    readTracker.beginBatch(callId)
    active.add(callRecord)
    try {
      const native = await invoke(definition, { code }, parentExec, context)
      result = withCodemodeSyntaxGuidance(native, nested.nextId, combinedSignal, code)
      result = withToolNameGuidance(result, callable)
      let droppedStoreKeys = []
      if (writes && !result.isError) {
        droppedStoreKeys = stores.applyWrites(sessionId, writes)
      }
      if (!result.isError && droppedStoreKeys.length > 0) {
        const keys = droppedStoreKeys.slice(0, MAX_SAMPLES).map(key => preview(JSON.stringify(key))).join(', ')
        const more = droppedStoreKeys.length > MAX_SAMPLES ? ` and ${droppedStoreKeys.length - MAX_SAMPLES} more` : ''
        const note = `Note: store() dropped ${keys}${more} to stay within the ${MAX_SESSION_STORE_BYTES / 1024} KiB session cache limit; write large payloads to session scratch instead.`
        result = { ...result, content: appendTextNote(result.content, note) }
      }
      const repeatedReads = readTracker.takeBatch(callId)
      if (!result.isError && repeatedReads.length > 0) {
        const note = formatBatchRepeatNote(repeatedReads)
        result = { ...result, content: appendTextNote(result.content, note) }
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error)
      result = { isError: true, content: [{ type: 'text', text }] }
    } finally {
      aborted = combinedSignal.aborted
      readTracker.takeBatch(callId)
      controller.abort(new Error('Script completed'))
      await nested.drain()
      active.delete(callRecord)
      done.resolve()
    }
    return acpResult(result, nested.calls, output, aborted)
  }

  ctx.on('workspace/session-archived', ({ sessionId }) => {
    stores.delete(sessionId)
  })
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'sandbox/mode') return
    for (const call of active) {
      if (call.session === session && event.data.mode !== call.mode) {
        call.controller.abort(new Error('sandbox mode changed'))
      }
    }
  }, { global: true })

  const dispose = async () => {
    disposed = true
    const calls = [...active]
    for (const call of calls) call.controller.abort(new Error('DSH codemode bridge disposed'))
    await Promise.allSettled(calls.map(call => call.done))
    stores.clear()
    await runnerPool?.close()
    runnerPool = null
  }

  return {
    version: BRIDGE_VERSION,
    priority: config.presentationOnly ? 0 : 1,
    describe,
    execute: params => executeWithTrace(params, run),
    dispose,
  }
}

export function registerAcpCodemodeBridge(ctx, config, createDirectTools) {
  if (config.codemode === false) return
  const runtime = buildRuntime(ctx, config, createDirectTools)
  const providers = globalThis[CODEMODE_BRIDGE_KEY]?.__providers ?? new Set()
  providers.add(runtime)

  const selectActive = () => {
    let best = null
    for (const candidate of providers) {
      if (!best || candidate.priority >= best.priority) best = candidate
    }
    return best
  }

  const syncGlobal = () => {
    const current = selectActive()
    if (!current) {
      delete globalThis[CODEMODE_BRIDGE_KEY]
      return
    }
    globalThis[CODEMODE_BRIDGE_KEY] = {
      version: BRIDGE_VERSION,
      __providers: providers,
      describe: params => selectActive()?.describe(params),
      execute: params => {
        const target = selectActive()
        return target ? target.execute(params) : executeWithTrace(params)
      },
    }
  }

  syncGlobal()
  ctx.effect(() => async () => {
    providers.delete(runtime)
    syncGlobal()
    await runtime.dispose()
  }, 'pi-tools: acp codemode bridge')
}
