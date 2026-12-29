import { MAX_BUNDLE_PATH_CHARS, MAX_PASEO_FILE_CHARS } from './fs-store.js'
import { HUB_SERVER, resolveHubRunSessionId } from './shared.js'

function getOptionalService(ctx, key) {
  if (!ctx || typeof ctx !== 'object') return null
  if (typeof ctx.get === 'function') {
    try {
      const value = ctx.get(key)
      if (value && typeof value === 'object') return value
    } catch {}
  }
  try {
    const direct = Reflect.get(ctx, key)
    if (direct && typeof direct === 'object') return direct
  } catch {}
  return null
}

export function resolveShellEnvSeam(ctx) {
  const shellEnv = getOptionalService(ctx, 'shellEnv')
  if (typeof shellEnv?.interceptEnv === 'function') return shellEnv
  const shell = getOptionalService(ctx, 'shell')
  if (typeof shell?.interceptEnv === 'function') return shell
  return null
}

export function resolveCoreSessionLifecycle(ctx) {
  const service = getOptionalService(ctx, 'sessionLifecycle')
  if (!service) return null
  const hasCoreMethod = typeof service.getState === 'function'
    || typeof service.subscribe === 'function'
    || typeof service.onEvent === 'function'
    || typeof service.publishTransition === 'function'
  return hasCoreMethod ? service : null
}

export function resolveCoreDshFs(ctx) {
  const service = getOptionalService(ctx, 'dshFs')
  if (!service) return null
  if (typeof service.registerMount === 'function') return null
  if (typeof service.registerSubpath !== 'function') return null
  return service
}

export function resolveCoreDaemonRegistry(ctx) {
  const service = getOptionalService(ctx, 'daemonRegistry')
  if (!service) return null
  const hasCoreMethod = typeof service.listMachines === 'function'
    || typeof service.getMachine === 'function'
    || typeof service.onMachineChange === 'function'
    || typeof service.dispatchRpc === 'function'
    || typeof service.revokeMachine === 'function'
  return hasCoreMethod ? service : null
}

export function resolveToolsMiddlewareSeam(ctx) {
  const tools = getOptionalService(ctx, 'tools')
  if (typeof tools?.useMiddleware === 'function') return tools
  return null
}

export function installCoreShellEnv(ctx, getStore, getSecrets) {
  const seam = resolveShellEnvSeam(ctx)
  if (!seam) {
    return { active: false, mode: 'unavailable', dispose: () => {} }
  }
  const disposer = seam.interceptEnv(context => {
    const sessionId = context?.sessionId
    if (typeof sessionId !== 'string' || !sessionId) return
    const store = typeof getStore === 'function' ? getStore() : getStore
    const secrets = typeof getSecrets === 'function' ? getSecrets() : getSecrets
    if (!store || !secrets) return
    const rootSessionId = resolveHubRunSessionId(ctx, store, sessionId)
    if (rootSessionId === undefined) return
    const env = secrets.getEnvSync(rootSessionId)
    if (!env || typeof env !== 'object') return
    if (!context.envOverrides || typeof context.envOverrides !== 'object') return
    for (const [key, value] of Object.entries(env)) {
      if (typeof value === 'string' && !Object.hasOwn(context.envOverrides, key)) {
        context.envOverrides[key] = value
      }
    }
  })
  return {
    active: true,
    mode: 'interceptEnv',
    dispose: () => {
      if (typeof disposer === 'function') disposer()
    },
  }
}

export function validatePaseoDshFsWrite(uri, content) {
  if (typeof uri !== 'string' || !uri || uri.includes('\0')) {
    return {
      ok: false,
      code: 'DSH_FS_VALIDATION_FAILED',
      message: 'DSH-FS URI must be a non-empty string without NUL bytes.',
    }
  }
  const match = /^dshfs:\/\/fs\/paseo\/(.+)$/u.exec(uri)
  if (!match) {
    return {
      ok: false,
      code: 'DSH_FS_VALIDATION_FAILED',
      message: 'Path must stay within dshfs://fs/paseo/.',
      allowed: ['triggers/<name>.yaml', 'projects/<slug>/.paseo/...'],
    }
  }
  const rawRel = match[1].replaceAll('\\', '/')
  const parts = rawRel.split('/').filter(Boolean)
  if (parts.some(part => part === '.' || part === '..')) {
    return {
      ok: false,
      code: 'DSH_FS_VALIDATION_FAILED',
      message: 'Path must not contain relative traversal segments.',
    }
  }
  if (parts.at(-1) === '_SCHEMA.md') {
    return {
      ok: false,
      code: 'DSH_FS_FORBIDDEN',
      message: '_SCHEMA.md is read-only.',
    }
  }
  if (typeof content === 'string' && Buffer.byteLength(content, 'utf8') > MAX_PASEO_FILE_CHARS) {
    return {
      ok: false,
      code: 'DSH_FS_VALIDATION_FAILED',
      message: `Paseo working copy files must be <= ${MAX_PASEO_FILE_CHARS} bytes.`,
    }
  }
  if (parts.length === 2 && parts[0] === 'triggers' && /\.(?:ya?ml)$/iu.test(parts[1])) {
    return { ok: true }
  }
  if (parts.length >= 4 && parts[0] === 'projects' && parts[2] === '.paseo') {
    const apiPath = `.paseo/${parts.slice(3).join('/')}`
    if (apiPath.length > MAX_BUNDLE_PATH_CHARS) {
      return {
        ok: false,
        code: 'DSH_FS_VALIDATION_FAILED',
        message: `Legacy bundle file path must be <= ${MAX_BUNDLE_PATH_CHARS} characters.`,
      }
    }
    return { ok: true }
  }
  return {
    ok: false,
    code: 'DSH_FS_VALIDATION_FAILED',
    message: 'Write trigger files to triggers/<name>.yaml or legacy config bundles to projects/<slug>/.paseo/... (see _SCHEMA.md).',
    allowed: ['triggers/<name>.yaml', 'projects/<slug>/.paseo/...'],
  }
}

export function registerCorePaseoDshFs(ctx, bus) {
  const coreDshFs = resolveCoreDshFs(ctx)
  if (!coreDshFs) {
    return { active: false, dispose: () => {} }
  }
  const disposer = coreDshFs.registerSubpath({
    area: 'fs',
    subpath: 'paseo',
    validateWrite: (uri, content) => validatePaseoDshFsWrite(uri, content),
    onCommit: (uri, committedRev) => {
      bus?.emitChange?.({ mount: 'paseo', path: uri, rev: committedRev })
    },
  })
  return {
    active: true,
    dispose: () => {
      if (typeof disposer === 'function') disposer()
    },
  }
}

export function bindCoreSessionLifecycle(ctx, handlers = {}) {
  const service = resolveCoreSessionLifecycle(ctx)
  if (!service) {
    return {
      active: false,
      isRunning: () => undefined,
      publishTransition: () => {},
      dispose: () => {},
    }
  }
  const disposers = []
  const lastStatus = new Map()
  let publishing = false

  if (typeof service.onEvent === 'function') {
    const offEvent = service.onEvent(event => {
      if (!event || typeof event.sessionId !== 'string' || !event.sessionId) return
      if (event.kind === 'turn_started') {
        lastStatus.set(event.sessionId, 'running')
        handlers.onTurnStart?.(event.sessionId, { type: 'turn/start', data: event })
      } else if (event.kind === 'turn_finished') {
        const reasonKind = event.reason === 'aborted'
          ? 'aborted'
          : (event.reason === 'error' ? 'error' : 'completed')
        lastStatus.set(event.sessionId, 'ready')
        handlers.onTurnReady?.(event.sessionId, {
          type: 'turn/end',
          data: { reason: { kind: reasonKind } },
        })
      } else if (event.kind === 'disposed') {
        lastStatus.delete(event.sessionId)
        handlers.onSessionDisposed?.(event.sessionId)
      } else if (event.kind === 'idle' || event.kind === 'machine_rebound' || event.kind === 'queued_machine_offline') {
        handlers.onStatusChange?.(event.sessionId, event)
      }
    })
    if (typeof offEvent === 'function') disposers.push(offEvent)
  }

  if (typeof service.subscribe === 'function') {
    const offSub = service.subscribe(record => {
      if (publishing || !record || typeof record.sessionId !== 'string' || !record.sessionId) return
      const prev = lastStatus.get(record.sessionId)
      if (prev === record.status) return
      lastStatus.set(record.sessionId, record.status)
      if (typeof service.onEvent !== 'function') {
        if (record.status === 'running') {
          handlers.onTurnStart?.(record.sessionId, { type: 'turn/start', data: record })
        } else if (record.status === 'ready') {
          handlers.onTurnReady?.(record.sessionId, { type: 'turn/end', data: { reason: { kind: 'completed' } } })
        }
      }
      handlers.onStatusChange?.(record.sessionId, record)
    })
    if (typeof offSub === 'function') disposers.push(offSub)
  }

  return {
    active: true,
    isRunning: sessionId => {
      if (typeof service.getState !== 'function') return undefined
      const record = service.getState(sessionId)
      if (!record) return undefined
      return record.status === 'running' || record.status === 'worker_leased'
    },
    publishTransition: (sessionId, status, metadata) => {
      if (typeof service.publishTransition !== 'function' || !sessionId) return
      if (lastStatus.get(sessionId) === status) return
      publishing = true
      try {
        lastStatus.set(sessionId, status)
        service.publishTransition(sessionId, status, metadata)
      } catch {} finally {
        publishing = false
      }
    },
    dispose: () => {
      lastStatus.clear()
      for (const fn of disposers) {
        try { fn() } catch {}
      }
      disposers.length = 0
    },
  }
}

export function registerCoreToolMiddleware(ctx, handlers = {}) {
  const tools = resolveToolsMiddlewareSeam(ctx)
  if (!tools) {
    return { active: false, dispose: () => {} }
  }
  const finishToolName = `mcp__${HUB_SERVER}__finish_execution`
  const disposer = tools.useMiddleware(async (context, next) => {
    const toolName = context?.toolName ?? context?.execution?.name
    const sessionId = context?.sessionId || context?.execution?.agent?.session?.header?.id || context?.execution?.agent?.id || ''
    if (toolName === finishToolName && sessionId) {
      handlers.onFinishCall?.(sessionId, context?.execution?.arguments ?? context?.arguments)
      const returned = await next()
      handlers.onFinishResult?.(sessionId, returned)
      return returned
    }
    return next()
  })
  return {
    active: true,
    dispose: () => {
      if (typeof disposer === 'function') disposer()
    },
  }
}

export function bindCoreDaemonRegistry(ctx, handlers = {}) {
  const registry = resolveCoreDaemonRegistry(ctx)
  if (!registry) {
    return {
      active: false,
      listMachines: () => [],
      getMachine: () => undefined,
      dispose: () => {},
    }
  }
  const disposer = typeof registry.onMachineChange === 'function'
    ? registry.onMachineChange(event => {
      handlers.onMachineChange?.(event)
    })
    : null
  return {
    active: true,
    listMachines: filter => (typeof registry.listMachines === 'function' ? registry.listMachines(filter) : []),
    getMachine: machineId => (typeof registry.getMachine === 'function' ? registry.getMachine(machineId) : undefined),
    dispose: () => {
      if (typeof disposer === 'function') disposer()
    },
  }
}

export function bindCoreSeams(ctx, options = {}) {
  const shellEnv = installCoreShellEnv(ctx, options.getStore, options.getSecrets)
  const dshFs = registerCorePaseoDshFs(ctx, options.bus)
  const sessionLifecycle = bindCoreSessionLifecycle(ctx, options.lifecycleHandlers)
  const toolMiddleware = registerCoreToolMiddleware(ctx, options.toolHandlers)
  const daemonRegistry = bindCoreDaemonRegistry(ctx, options.daemonHandlers)
  return {
    shellEnv,
    dshFs,
    sessionLifecycle,
    toolMiddleware,
    daemonRegistry,
    summary: () => ({
      shellEnv: shellEnv.active,
      dshFs: dshFs.active,
      sessionLifecycle: sessionLifecycle.active,
      toolMiddleware: toolMiddleware.active,
      daemonRegistry: daemonRegistry.active,
      pairedMachines: daemonRegistry.listMachines().length,
    }),
    dispose: () => {
      shellEnv.dispose()
      dshFs.dispose()
      sessionLifecycle.dispose()
      toolMiddleware.dispose()
      daemonRegistry.dispose()
    },
  }
}
