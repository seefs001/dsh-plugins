import { openBackend } from './backend.js'
import { ensureDaemonReady, inspectSetup, startSetup } from './setup.js'
import { openTerminal } from './terminal.js'
import { registerLazyHost } from './transport.js'
import { InputError, modes, operate, operations, prepare, requireInput } from './workspace.js'

const HELP = [
  '/compute status | list | inspect | plan  查询状态、实例列表或平台报价',
  '/compute create [files|shell|agent] [setup|vault] confirm  创建计费实例并绑定（默认 shell）',
  '/compute attach <id> [files|shell|agent]  绑定已有实例（默认 shell）',
  '/compute mode <files|shell|agent>  切换当前会话对远程工具的授权范围',
  '/compute setup <id> [shell|agent] confirm  在当前绑定实例上准备执行主机或远端 DSH 环境',
  '/compute share <id> confirm | unshare  将实例共享为原生执行主机或停止共享',
  '/compute workspace <id> confirm  一键准备环境、共享并在云端工作区新建会话（沿用本机模型）',
  '/compute terminal <id> open | read | send "文本" | interrupt | close  交互终端，请勿输入密钥',
  '/compute cd <绝对路径> | ls [路径] | read <路径> | mkdir <路径> | exec <命令>',
  '/compute write {"path":"/tmp/note","content":"text"}  写入远端文本',
  '/compute agent <单次任务> | start <后台任务>  在远端运行独立 DSH，可能产生模型费用',
  '/compute jobs | job <任务ID> | resume <任务ID> <新指令> | stop <任务ID> confirm',
  '/compute detach  解除当前会话绑定（实例仍保持在线，计费不停止）',
  '/compute destroy <id> confirm  永久销毁实例与数据',
].join('\n')

function remoteError(error, action) {
  if (error instanceof InputError) return error.message
  const status = error?.status ?? /^Agent37 API error \((\d{3})\) on /.exec(error?.message)?.[1]
  const reason = {
    401: '认证失败，请检查所选后端对应的凭据。',
    403: '当前账号没有此操作的权限。',
    404: '找不到远端资源，请刷新实例列表核对。',
    409: '实例状态冲突，请先核对远端状态。',
    429: '请求过于频繁或账户额度不足。',
  }[status] ?? '远端操作失败，请核对网络、实例状态和权限。'
  if (action === 'workspace' || action === 'provision') return '未确认云端工作区。请检查侧栏与网络状态，可重试或刷新实例列表。'
  if (action === 'terminal') return '终端连接失败，请检查远端 Python 3 和持久进程支持。请刷新核对后再决定是否重试。'
  if (action === 'share') return '执行主机连接失败，请确认远端运行环境已就绪。'
  if (action === 'create') return reason + ' 创建结果可能未知，请先刷新实例列表核对，勿重复创建。'
  if (['destroy', 'write', 'mkdir', 'exec', 'agent', 'stop', 'start', 'resume'].includes(action)) {
    return reason + ' 操作可能仍在执行，请核对结果后再操作。'
  }
  return reason
}

const VALID_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/

export function parseCommand(rawInput) {
  const [action = 'help', ...args] = rawInput.trim().split(/\s+/).filter(Boolean)
  const value = rawInput.trim().slice(action.length).trim()
  if (action === 'write') {
    try {
      const { path, content } = JSON.parse(value)
      return { action, path, content }
    } catch {
      throw new InputError('用法：/compute write {"path":"/tmp/note","content":"text"}')
    }
  }
  if (['cd', 'ls', 'read', 'mkdir', 'exec', 'agent', 'start'].includes(action)) {
    const field = { cd: 'path', ls: 'path', read: 'path', mkdir: 'path', exec: 'command', agent: 'prompt', start: 'prompt' }[action]
    return { action, [field]: value }
  }
  if (!args.length && ['help', 'status', 'list', 'plan', 'inspect', 'detach', 'jobs', 'unshare'].includes(action)) return { action }
  if (action === 'mode' && args.length === 1 && modes.includes(args[0])) return { action, mode: args[0] }
  if (action === 'terminal') {
    const [id, operation] = args
    if (args.length === 2 && ['open', 'read', 'interrupt', 'close'].includes(operation)) return { action, id, operation }
    if (operation === 'send') {
      let line
      try { line = JSON.parse(value.replace(/^\S+\s+send\s+/, '')) } catch { throw new InputError(HELP) }
      requireInput(typeof line === 'string' && !/[\p{Cc}]/u.test(line) && Buffer.byteLength(line) <= 4095, '终端每次只接受一行文本，最多 4095 字节。')
      return { action, id, operation, line }
    }
  }
  if (action === 'resume' && args.length >= 2) return { action, jobId: args[0], prompt: value.slice(args[0].length).trim() }
  if (action === 'job' && args.length === 1) return { action, jobId: args[0] }
  if (action === 'stop' && args.length === 2 && args[1] === 'confirm') return { action, jobId: args[0] }
  if (action === 'attach') {
    if (args.length === 1) return { action, id: args[0], mode: 'shell' }
    if (args.length === 2) return { action, id: args[0], mode: args[1] }
  }
  if (action === 'reconnect' && args.length === 1) return { action, id: args[0] }
  if (action === 'create') {
    if (args.length === 1 && args[0] === 'confirm') return { action, mode: 'shell' }
    if (args.length === 2 && args[1] === 'confirm') {
      if (modes.includes(args[0])) return { action, mode: args[0] }
      if (args[0] === 'setup') return { action, mode: 'shell', setup: true }
    }
    if (args.length === 3 && args[2] === 'confirm') {
      const [mode, option] = args
      if (option === 'setup' && ['shell', 'agent'].includes(mode)) return { action, mode, setup: true }
      if (option === 'vault' && mode === 'agent') return { action, mode, setup: true, vault: true }
    }
  }
  if (action === 'setup') {
    if (args.length === 2 && args[1] === 'confirm') return { action, id: args[0] }
    if (args.length === 3 && ['shell', 'agent'].includes(args[1]) && args[2] === 'confirm') return { action, id: args[0], target: args[1] }
  }
  if (['share', 'workspace', 'destroy'].includes(action) && args.length === 2 && args[1] === 'confirm') return { action, id: args[0] }
  throw new InputError(HELP)
}

function closeTerminal(instance) {
  if (!instance.terminal) return
  instance.terminal.close()
  delete instance.terminal
}

export function createManager(resolveKey, getHosts = () => undefined, conversations, unified = null) {
  const sandboxBridge = unified?.sandboxBridge ?? null
  const backend = process.env.DSH_COMPUTE_BACKEND ?? 'router'
  const direct = backend === 'agent37'
  const keyName = direct ? 'AGENT37_API_KEY' : 'COMPUTE_API_KEY'
  const provider = direct ? 'agent37' : process.env.DSH_COMPUTE_PROVIDER ?? 'agent37'

  const instances = new Map()
  const connectingInstances = new Map()
  const destroyingInstances = new Set()
  const MAX_DESTROY_VERSIONS = 256
  const destroyVersions = new Map()
  const hostRegs = new Map()
  const unsharedManual = new Set()
  const sessionLinks = new Map()
  const detachedSessions = new WeakSet()
  const busySessions = new Set()
  const busyInstances = new Map()
  const activeOps = new Map()
  const disposed = new WeakSet()
  let closed = false
  let client
  let clientKey
  let epoch = 0
  let syncPromise = null

  function awaitWithSignal(promise, signal) {
    if (!signal) return promise
    if (signal.aborted) return Promise.reject(new InputError('操作已取消。'))
    return new Promise((resolve, reject) => {
      const onAbort = () => reject(new InputError('操作已取消。'))
      signal.addEventListener('abort', onAbort, { once: true })
      promise.then(
        value => { signal.removeEventListener('abort', onAbort); resolve(value) },
        error => { signal.removeEventListener('abort', onAbort); reject(error) },
      )
    })
  }

  function bumpDestroyVersion(instanceId) {
    const next = (destroyVersions.get(instanceId) ?? 0) + 1
    destroyVersions.delete(instanceId)
    destroyVersions.set(instanceId, next)
    while (destroyVersions.size > MAX_DESTROY_VERSIONS) {
      const oldest = destroyVersions.keys().next().value
      if (oldest === undefined) break
      destroyVersions.delete(oldest)
    }
  }

  function trackOp(sessionId, controller) {
    if (!sessionId) return () => {}
    let set = activeOps.get(sessionId)
    if (!set) {
      set = new Set()
      activeOps.set(sessionId, set)
    }
    set.add(controller)
    return () => {
      set.delete(controller)
      if (set.size === 0) activeOps.delete(sessionId)
    }
  }

  function abortActiveOps(sessionId) {
    const set = activeOps.get(sessionId)
    if (!set) return
    for (const ctrl of set) ctrl.abort()
  }

  function validCwd(value) {
    return typeof value === 'string' && value.startsWith('/') && !/[\0\r\n]/.test(value) ? value : null
  }

  function resolveSessionCwd(link, instance) {
    return link?.cwd ?? instance?.cwd ?? null
  }

  async function withInstanceLock(instanceId, label, fn) {
    if (!instanceId) return fn()
    if (busyInstances.has(instanceId)) {
      throw new InputError('该实例正在执行其他操作，请稍候。', { code: 'instance_busy', status: 409 })
    }
    const token = { id: instanceId, label }
    busyInstances.set(instanceId, token)
    try {
      return await fn()
    } finally {
      if (busyInstances.get(instanceId) === token) {
        busyInstances.delete(instanceId)
      }
    }
  }

  function parseComputeHandle(handle) {
    const prefix = 'compute-' + backend + '-'
    if (typeof handle !== 'string' || !handle.startsWith(prefix)) return null
    const id = handle.slice(prefix.length)
    return VALID_ID_RE.test(id) ? id : null
  }

  async function credential() {
    try {
      return (await resolveKey(keyName))?.trim()
    } catch {
      throw new InputError('无法读取 Host 凭据，请检查 DSH 凭据服务。')
    }
  }

  function unregisterHost(instanceId) {
    const reg = hostRegs.get(instanceId)
    if (!reg) return
    reg.unregister()
    hostRegs.delete(instanceId)
    const inst = instances.get(instanceId)
    if (inst) delete inst.host
  }

  async function connectOrGetInstance(instanceId, signal) {
    requireInput(!destroyingInstances.has(instanceId) && busyInstances.get(instanceId)?.label !== 'destroy', '该实例正在销毁，无法连接。', { code: 'instance_destroying', status: 409 })
    const existing = instances.get(instanceId)
    if (existing) return existing
    const inflight = connectingInstances.get(instanceId)
    if (inflight) {
      const connected = await awaitWithSignal(inflight, signal)
      requireInput(!closed && !signal?.aborted && !destroyingInstances.has(instanceId), '操作已取消。')
      return connected
    }
    let runEpoch = epoch
    const startDestroyVer = destroyVersions.get(instanceId) ?? 0
    const pending = (async () => {
      const apiKey = await credential()
      requireInput(apiKey, 'Host 未配置 ' + keyName + '。')
      const guard = () => requireInput(
        !closed && epoch === runEpoch && !destroyingInstances.has(instanceId)
          && (destroyVersions.get(instanceId) ?? 0) === startDestroyVer,
        '操作已取消。',
      )
      guard()
      const sdk = await ensureClient(apiKey, guard, next => { runEpoch = next })
      const remote = await sdk.connect(instanceId)
      guard()
      requireInput(remote.id && remote.id === instanceId, '实例 ID 不匹配。')
      const raced = instances.get(remote.id)
      if (raced) return raced
      const { id, provider: placed, status, createdAt, timeoutMs, rate, costUsd } = remote
      const created = {
        id,
        provider: placed,
        cwd: null,
        remote,
        setup: { daemon: { state: 'idle' }, agent: { state: 'idle' } },
        info: { id, provider: placed, status, createdAt, timeoutMs, rate, costUsd },
        ...(hostRegs.has(id) && { host: hostRegs.get(id) }),
      }
      instances.set(id, created)
      return created
    })()
    connectingInstances.set(instanceId, pending)
    try {
      return await awaitWithSignal(pending, signal)
    } finally {
      if (connectingInstances.get(instanceId) === pending) {
        connectingInstances.delete(instanceId)
      }
    }
  }

  function ensureLazyHost(instanceId) {
    const registry = getHosts()
    if (!registry || closed || unsharedManual.has(instanceId)) return null
    if (hostRegs.has(instanceId)) {
      const reg = hostRegs.get(instanceId)
      const inst = instances.get(instanceId)
      if (inst && !inst.host) inst.host = reg
      return reg
    }
    const reg = registerLazyHost(registry, backend, instanceId, (id, sig) => connectOrGetInstance(id, sig))
    hostRegs.set(instanceId, reg)
    const inst = instances.get(instanceId)
    if (inst) inst.host = reg
    return reg
  }

  function reconcileHosts(listed) {
    if (closed || !getHosts()) return
    const liveIds = new Set()
    for (const item of listed) {
      if (!VALID_ID_RE.test(item.id)) continue
      if (item.status && ['destroyed', 'terminated', 'deleted', 'stopped'].includes(item.status)) continue
      liveIds.add(item.id)
      ensureLazyHost(item.id)
    }
    for (const id of hostRegs.keys()) {
      if (!liveIds.has(id) && !instances.has(id)) unregisterHost(id)
    }
  }

  async function syncHosts() {
    if (closed || !getHosts()) return
    if (syncPromise) return syncPromise
    syncPromise = (async () => {
      try {
        const apiKey = await credential()
        if (!apiKey || closed) return
        let runEpoch = epoch
        const sdk = await ensureClient(apiKey, () => {
          if (closed || epoch !== runEpoch) throw new Error('closed')
        }, next => { runEpoch = next })
        const listed = await sdk.list()
        if (!closed && epoch === runEpoch) reconcileHosts(listed)
      } catch {}
    })().finally(() => {
      syncPromise = null
    })
    return syncPromise
  }

  function formatBinding(instance, mode, cwd = instance?.cwd ?? null) {
    if (!instance) return null
    const reg = hostRegs.get(instance.id) ?? instance.host
    const primary = mode === 'agent' ? instance.setup.agent : instance.setup.daemon
    const compatSetup = primary?.state && primary.state !== 'idle' ? primary : undefined
    return {
      id: instance.id,
      provider: instance.provider,
      mode,
      cwd,
      host: reg?.handle,
      hostName: reg?.displayName,
      terminal: Boolean(instance.terminal),
      setup: compatSetup,
      components: instance.setup,
      info: instance.info,
    }
  }

  function getLink(session) {
    if (!session) return null
    const link = sessionLinks.get(session)
    if (link) {
      const instance = instances.get(link.instanceId)
      if (instance) return { link, instance }
      sessionLinks.delete(session)
    }
    if (!detachedSessions.has(session)) {
      const host = conversations?.currentHost?.(session)
      const hostInstId = parseComputeHandle(host?.id)
      const inst = hostInstId ? instances.get(hostInstId) : null
      if (inst) {
        const autoLink = {
          instanceId: inst.id,
          mode: 'shell',
          cwd: validCwd(host?.cwd) ?? inst.cwd ?? null,
        }
        sessionLinks.set(session, autoLink)
        return { link: autoLink, instance: inst }
      }
    }
    return null
  }

  function sharedHostsSummary() {
    const out = []
    for (const [id, reg] of hostRegs.entries()) {
      const inst = instances.get(id)
      out.push({
        id,
        provider: inst?.provider ?? provider,
        handle: reg.handle,
        displayName: reg.displayName,
        cwd: inst?.cwd || reg.cwd || null,
      })
    }
    return out
  }

  function linkedCount(instanceId) {
    let count = 0
    for (const link of sessionLinks.values()) if (link.instanceId === instanceId) count++
    return count
  }

  function removeInstance(instanceId) {
    bumpDestroyVersion(instanceId)
    unregisterHost(instanceId)
    unsharedManual.delete(instanceId)
    const inst = instances.get(instanceId)
    if (inst) {
      closeTerminal(inst)
      instances.delete(instanceId)
    }
    for (const [sess, link] of sessionLinks) {
      if (link.instanceId === instanceId) sessionLinks.delete(sess)
    }
  }

  function cancelSessionById(sessionId) {
    if (!sessionId) return
    abortActiveOps(sessionId)
  }

  function disposeSession(session) {
    disposed.add(session)
    sessionLinks.delete(session)
    const sid = session?.id ?? session?.header?.id
    if (sid) abortActiveOps(sid)
  }

  function disposeSessionById(sessionId) {
    if (!sessionId) return
    abortActiveOps(sessionId)
    for (const session of sessionLinks.keys()) {
      if ((session?.id ?? session?.header?.id) === sessionId) {
        disposed.add(session)
        sessionLinks.delete(session)
      }
    }
    for (const session of busySessions) {
      if ((session?.id ?? session?.header?.id) === sessionId) {
        disposed.add(session)
      }
    }
  }

  async function ensureClient(apiKey, check, onRotate) {
    check()
    if (clientKey && clientKey !== apiKey) {
      if (busyInstances.size > 0) {
        throw new InputError('有实例操作正在执行，暂无法切换凭据，请稍后再试。', { code: 'instance_busy', status: 409 })
      }
      epoch++
      client = undefined
      clientKey = undefined
      for (const id of new Set([...instances.keys(), ...hostRegs.keys()])) removeInstance(id)
      onRotate?.(epoch)
    }
    if (!client) {
      const nextClient = openBackend({ backend, apiKey, provider: provider === 'auto' ? '' : provider })
      client = nextClient
      clientKey = apiKey
    }
    const pending = client
    let sdk
    try {
      sdk = await pending
    } catch (error) {
      if (client === pending) {
        client = undefined
        clientKey = undefined
      }
      throw error
    }
    check()
    return sdk
  }

  async function terminalAction(instance, args, signal, check, apiKey, sessionCwd) {
    const { operation, line } = args
    requireInput(['open', 'read', 'send', 'interrupt', 'close'].includes(operation), '无效的终端操作。')
    const redactText = value => (instance.remote.redact ? instance.remote.redact(value) : value.replaceAll(apiKey, '[redacted]'))
    if (operation === 'close') {
      closeTerminal(instance)
      return { ended: true, text: '' }
    }
    if (operation === 'open') {
      if (!instance.terminal) {
        const handle = await openTerminal(instance.remote, sessionCwd ?? instance.cwd, signal)
        try { check() } catch (error) {
          handle.close()
          throw error
        }
        instance.terminal = handle
      }
      const { text, ended } = instance.terminal.snapshot()
      if (ended) closeTerminal(instance)
      return { text: redactText(text), ended }
    }
    requireInput(instance.terminal, '请先打开终端。')
    const term = instance.terminal
    if (operation === 'send' || operation === 'interrupt') {
      requireInput(operation === 'interrupt' || (typeof line === 'string' && !/[\p{Cc}]/u.test(line) && Buffer.byteLength(line) <= 4095), '终端每次只接受一行文本，最多 4095 字节。')
      await term.send(operation === 'send' ? line + '\n' : '\x03')
    }
    const { text, ended } = term.snapshot()
    if (ended && instance.terminal === term) closeTerminal(instance)
    return { text: redactText(text), ended }
  }

  async function doShare(instance, signal, check) {
    const registry = getHosts()
    requireInput(registry, '此 DSH 未启用原生执行主机服务。仍可使用面板内的终端与文件功能。')
    unsharedManual.delete(instance.id)
    const reg = ensureLazyHost(instance.id)
    requireInput(reg, '执行主机注册失败。')
    try {
      const capabilities = await registry.capabilities(reg.handle, { signal })
      check()
      reg.cwd = capabilities.cwd
      instance.host = reg
      instance.cwd ??= capabilities.cwd
      return { ...reg, cwd: capabilities.cwd }
    } catch (error) {
      if (error instanceof InputError) throw error
      throw new InputError('执行主机连接失败，请确认远端运行环境已就绪。')
    }
  }

  async function runGlobal(args, signal) {
    const { action, id } = args
    let runEpoch = epoch
    const check = () => requireInput(!closed && !signal?.aborted && epoch === runEpoch, '操作已取消。')
    check()

    if (action === 'status') {
      const unifiedStatus = sandboxBridge?.getStatus?.() ?? { available: false }
      const apiKey = await credential()
      if (clientKey && apiKey && clientKey !== apiKey && busyInstances.size === 0) {
        epoch++
        client = undefined
        clientKey = undefined
        for (const instId of new Set([...instances.keys(), ...hostRegs.keys()])) removeInstance(instId)
      }
      return {
        backend,
        createProvider: provider,
        credential: keyName,
        configured: Boolean(apiKey) || Boolean(unifiedStatus.available),
        canShare: Boolean(getHosts()) || Boolean(unifiedStatus.available),
        unifiedSandbox: unifiedStatus,
        sharedHosts: sharedHostsSummary(),
        binding: null,
        busy: false,
      }
    }

    if (sandboxBridge?.isAvailable?.()) {
      if (action === 'provision' || action === 'create') {
        if (!id || sandboxBridge.has(id) || !instances.has(id)) {
          return await sandboxBridge.provision(args, signal)
        }
      }
      if (action === 'archive') {
        requireInput(typeof id === 'string' && id.trim(), '实例 ID 无效。')
        return await sandboxBridge.exportPatchArchive(id, args, signal)
      }
      if (action === 'sleep') {
        requireInput(typeof id === 'string' && id.trim(), '实例 ID 无效。')
        return await sandboxBridge.idleSleep(id)
      }
      if (action === 'wake') {
        requireInput(typeof id === 'string' && id.trim(), '实例 ID 无效。')
        return await sandboxBridge.resume(id)
      }
      if (action === 'list') {
        return {
          backend: 'unified-dshd',
          instances: sandboxBridge.list(),
        }
      }
      if (action === 'inspect' && id && sandboxBridge.has(id)) {
        return await sandboxBridge.inspect(id)
      }
      if (action === 'destroy' && id && (sandboxBridge.has(id) || (!instances.has(id) && !hostRegs.has(id)))) {
        return await sandboxBridge.destroy(id, args, signal)
      }
    }

    requireInput(['router', 'agent37'].includes(backend), 'DSH_COMPUTE_BACKEND 仅支持 router 或 agent37。')
    if (action === 'plan' || action === 'provision') {
      requireInput(/^[a-z0-9][a-z0-9-]*$/.test(provider), 'DSH_COMPUTE_PROVIDER 应为提供商名称或 auto。')
    }
    if (action === 'plan') {
      requireInput(!direct, 'Agent37 直连不支持平台报价，也不会设置自动释放时间。')
    }

    try {
      const apiKey = await credential()
      requireInput(apiKey, 'Host 未配置 ' + keyName + '。请勿将密钥写进命令或会话。')
      const sdk = await ensureClient(apiKey, check, next => { runEpoch = next })

      if (action === 'plan') return await sdk.plan()

      if (action === 'list') {
        const listed = await sdk.list()
        check()
        reconcileHosts(listed)
        return {
          backend,
          instances: listed.map(item => ({
            ...item,
            shared: hostRegs.has(item.id),
            attached: instances.has(item.id),
            linkedSessions: linkedCount(item.id),
          })),
        }
      }

      if (action === 'destroy') {
        requireInput(VALID_ID_RE.test(id), '实例 ID 无效。')
        return await withInstanceLock(id, 'destroy', async () => {
          destroyingInstances.add(id)
          bumpDestroyVersion(id)
          try {
            let alreadyGone = false
            try {
              await sdk.destroy(id)
            } catch (err) {
              const status = err?.status ?? /^Agent37 API error \((\d{3})\) on /.exec(err?.message)?.[1]
              if (String(status) !== '404') throw err
              alreadyGone = true
            }
            removeInstance(id)
            return { destroyed: id, ...(alreadyGone && { alreadyGone: true }) }
          } finally {
            destroyingInstances.delete(id)
          }
        })
      }

      if (action === 'provision') {
        requireInput(getHosts() && conversations?.preparePath, '当前宿主未启用官方「主机」插件，无法挂载原生云端工作区。')
        const finishProvision = async targetInst => {
          await ensureDaemonReady(targetInst, { signal })
          check()
          const host = await doShare(targetInst, signal, check)
          const prepared = await conversations.preparePath(host, targetInst.cwd, signal, check)
          return {
            instanceId: targetInst.id,
            provider: targetInst.provider,
            path: prepared.path,
            host: host.handle,
            displayName: host.displayName,
            cwd: prepared.cwd,
          }
        }
        if (id) {
          requireInput(VALID_ID_RE.test(id), '实例 ID 无效。')
          return await withInstanceLock(id, 'provision', async () => {
            const targetInst = await connectOrGetInstance(id, signal)
            check()
            return await finishProvision(targetInst)
          })
        }
        const remote = await sdk.create({})
        check()
        requireInput(remote.id, '创建未返回有效实例 ID，请刷新实例列表核对。')
        const { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd } = remote
        const targetInst = {
          id: remote.id,
          provider: remote.provider,
          cwd: null,
          remote,
          setup: { daemon: { state: 'idle' }, agent: { state: 'idle' } },
          info: { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd },
        }
        return await withInstanceLock(targetInst.id, 'provision', async () => {
          check()
          instances.set(targetInst.id, targetInst)
          return await finishProvision(targetInst)
        })
      }

      throw new InputError('需要有效的 DSH 会话。')
    } catch (error) {
      if (error instanceof InputError) throw error
      throw new InputError(remoteError(error, action))
    }
  }

  async function run(session, args, signal, approve) {
    const { action, id } = args
    if (action === 'help') return HELP
    if (!session) return runGlobal(args, signal)
    requireInput(session?.id, '需要有效的 DSH 会话。')

    const isTool = Boolean(approve)

    if (action === 'status') {
      const unifiedStatus = sandboxBridge?.getStatus?.() ?? { available: false }
      const apiKey = await credential()
      if (clientKey && apiKey && clientKey !== apiKey && busyInstances.size === 0) {
        epoch++
        client = undefined
        clientKey = undefined
        for (const instId of new Set([...instances.keys(), ...hostRegs.keys()])) removeInstance(instId)
      }
      const currentHost = conversations?.currentHost?.(session)
      const hostInstId = parseComputeHandle(currentHost?.id)
      const freshLinked = getLink(session)
      const freshInst = freshLinked?.instance ?? null
      const freshMode = freshLinked?.link.mode ?? 'shell'
      const freshCwd = resolveSessionCwd(freshLinked?.link, freshInst)
      const disconnectedHostId = !freshInst && hostInstId && !detachedSessions.has(session) ? hostInstId : null
      const cachedHostReg = disconnectedHostId ? hostRegs.get(disconnectedHostId) : null
      const reconnectHint = disconnectedHostId ? {
        id: disconnectedHostId,
        connected: false,
        cwd: validCwd(currentHost?.cwd) ?? cachedHostReg?.cwd ?? null,
        host: currentHost?.id ?? cachedHostReg?.handle ?? null,
        hostName: cachedHostReg?.displayName ?? null,
        shared: Boolean(cachedHostReg),
        action: 'reconnect',
        command: '/compute reconnect ' + disconnectedHostId,
        hint: 'Bound remote instance is not connected in memory (status is local-only and does not probe remotely). Reconnect explicitly via the Compute panel ("Reconnect host"), HTTP action "reconnect", or "/compute reconnect ' + disconnectedHostId + '" (then "/compute inspect" to probe runtime status).',
      } : null
      return {
        backend,
        createProvider: provider,
        credential: keyName,
        configured: Boolean(apiKey) || Boolean(unifiedStatus.available),
        canShare: Boolean(getHosts()) || Boolean(unifiedStatus.available),
        unifiedSandbox: unifiedStatus,
        localModel: !isTool ? conversations?.model(session) : undefined,
        currentHost: !isTool ? currentHost : (disconnectedHostId ? currentHost : undefined),
        reconnectHint,
        sharedHosts: !isTool ? sharedHostsSummary() : undefined,
        binding: formatBinding(freshInst, freshMode, freshCwd),
        busy: busySessions.has(session)
          || (freshInst ? busyInstances.has(freshInst.id) : (disconnectedHostId ? busyInstances.has(disconnectedHostId) : false)),
      }
    }

    const linked = getLink(session)
    const instance = linked?.instance ?? null
    const mode = linked?.link.mode ?? 'shell'

    requireInput(!busySessions.has(session), '此会话有远端操作正在进行。')
    const opAbort = new AbortController()
    const onParentAbort = () => opAbort.abort()
    if (signal?.aborted) opAbort.abort()
    else signal?.addEventListener?.('abort', onParentAbort, { once: true })
    const untrackOp = trackOp(session.id, opAbort)
    const opSignal = opAbort.signal
    const cleanupOp = () => {
      untrackOp()
      signal?.removeEventListener?.('abort', onParentAbort)
    }

    let runEpoch = epoch
    const check = () => requireInput(!closed && !opSignal.aborted && !disposed.has(session) && epoch === runEpoch, '操作已取消。')
    try {
      check()
    } catch (error) {
      cleanupOp()
      throw error
    }

    if (action === 'provision'
      || (sandboxBridge?.isAvailable?.() && (
        action === 'archive'
        || action === 'sleep'
        || action === 'wake'
        || action === 'create'
        || action === 'list'
        || (action === 'inspect' && id && sandboxBridge.has(id))
        || (action === 'destroy' && id && (sandboxBridge.has(id) || (!instances.has(id) && !hostRegs.has(id))))
      ))) {
      busySessions.add(session)
      try {
        return await runGlobal(args, opSignal)
      } finally {
        busySessions.delete(session)
        cleanupOp()
        if (disposed.has(session)) sessionLinks.delete(session)
      }
    }

    if (action === 'mode') {
      cleanupOp()
      requireInput(!isTool, '工具无权修改访问模式。')
      requireInput(instance, '尚未绑定实例。')
      requireInput(modes.includes(args.mode), '无效的模式，仅支持 files、shell、agent。')
      linked.link.mode = args.mode
      return { mode: args.mode, binding: formatBinding(instance, args.mode, resolveSessionCwd(linked.link, instance)) }
    }

    if (action === 'detach') {
      cleanupOp()
      const detachedId = instance?.id ?? null
      sessionLinks.delete(session)
      detachedSessions.add(session)
      return { detached: detachedId, destroyed: false, remainingLinks: detachedId ? linkedCount(detachedId) : 0 }
    }

    if (action === 'unshare') {
      try {
        const targetId = id || instance?.id
        requireInput(targetId && hostRegs.has(targetId), '该实例未共享为执行主机。')
        return await withInstanceLock(targetId, 'unshare', async () => {
          requireInput(hostRegs.has(targetId), '该实例未共享为执行主机。')
          unsharedManual.add(targetId)
          unregisterHost(targetId)
          return { unshared: targetId }
        })
      } finally {
        cleanupOp()
      }
    }

    const connecting = action === 'create' || action === 'attach' || action === 'reconnect'
    const targetMode = args.mode && modes.includes(args.mode) ? args.mode : 'shell'

    try {
      if (connecting) {
        if (args.vault) requireInput(!direct && targetMode === 'agent', '组织密钥库只适用于平台的智能体实例。')
        if (action === 'attach' || action === 'reconnect') {
          requireInput(VALID_ID_RE.test(id), '实例 ID 无效。')
        }
      } else if (action === 'plan') {
        requireInput(!direct, 'Agent37 直连不支持平台报价，也不会设置自动释放时间。')
      } else if (action !== 'list') {
        requireInput(instance, '尚未绑定实例。请先选择或创建一台云主机。')
        if (['setup', 'share', 'workspace', 'destroy', 'terminal'].includes(action)) {
          const expected = id || instance.id
          requireInput(expected === instance.id, '实例 ID 与当前绑定不一致，操作已拒绝。')
        }
      }

      requireInput(['router', 'agent37'].includes(backend), 'DSH_COMPUTE_BACKEND 仅支持 router 或 agent37。')
      if (action === 'create' || action === 'plan') {
        requireInput(/^[a-z0-9][a-z0-9-]*$/.test(provider), 'DSH_COMPUTE_PROVIDER 应为提供商名称或 auto。')
      }
    } catch (error) {
      cleanupOp()
      throw error
    }

    const lockInstId = (action === 'attach' || action === 'reconnect')
      ? id
      : (!connecting && action !== 'list' && action !== 'plan' ? instance?.id : null)

    busySessions.add(session)

    try {
      return await withInstanceLock(lockInstId, action, async () => {
        const apiKey = await credential()
        requireInput(apiKey, 'Host 未配置 ' + keyName + '。请勿将密钥写进命令或会话。')
        check()

        if (action === 'setup') {
          requireInput(!args.target || ['shell', 'agent'].includes(args.target), '无效的环境目标。')
          const target = args.target || (mode === 'agent' ? 'agent' : 'shell')
          const res = await startSetup(instance, target)
          if (!linked.link.cwd && instance.cwd) linked.link.cwd = instance.cwd
          const sessionCwd = resolveSessionCwd(linked.link, instance)
          return { ...res, cwd: sessionCwd, binding: formatBinding(instance, mode, sessionCwd) }
        }

        if (action === 'terminal') {
          return await terminalAction(instance, args, opSignal, check, apiKey, resolveSessionCwd(linked.link, instance))
        }

        if (action === 'share') {
          const host = await doShare(instance, opSignal, check)
          if (!linked.link.cwd && instance.cwd) linked.link.cwd = instance.cwd
          return {
            host: host.handle,
            displayName: host.displayName,
            cwd: resolveSessionCwd(linked.link, instance) || host.cwd,
            message: '已接入本机 DSH。可以直接新建远程开发会话，或在侧栏选择「添加其他机器上的文件夹」。',
          }
        }

        if (action === 'workspace') {
          requireInput(conversations && !isTool, '当前宿主不支持一键新建远程会话。')
          const host = await doShare(instance, opSignal, check)
          if (!linked.link.cwd && instance.cwd) linked.link.cwd = instance.cwd
          check()
          return await conversations.open(session, host, resolveSessionCwd(linked.link, instance), opSignal, check)
        }

        if (operations.has(action)) {
          if (['start', 'resume', 'agent'].includes(action) && instance.setup.agent.state === 'pending') {
            await inspectSetup(instance)
            requireInput(instance.setup.agent.state === 'ready', '远端 DSH 环境还未就绪，请稍候查看进度。')
            check()
          }
          const sessionCwd = resolveSessionCwd(linked.link, instance)
          const request = prepare({ mode, cwd: sessionCwd }, args, isTool)
          if (approve) {
            const allowed = await approve('[' + backend + ' / ' + instance.id + '] ' + request.reason).catch(() => false)
            requireInput(allowed, '未获得 DSH 单次批准，未执行远端操作。')
          }
          check()
          const result = await operate(instance, request, sessionCwd)
          if (action === 'cd' && result?.cwd) {
            const currentLink = sessionLinks.get(session)
            if (currentLink && currentLink.instanceId === instance.id) {
              currentLink.cwd = result.cwd
            }
          }
          return { instanceId: instance.id, ...result }
        }

        const sdk = await ensureClient(apiKey, check, next => { runEpoch = next })

        if (action === 'plan') return await sdk.plan()
        if (action === 'list') {
          const listed = await sdk.list()
          check()
          reconcileHosts(listed)
          return {
            backend,
            instances: listed.map(item => ({
              ...item,
              shared: hostRegs.has(item.id),
              attached: instances.has(item.id),
              linkedSessions: linkedCount(item.id),
            })),
          }
        }

        if (action === 'destroy') {
          destroyingInstances.add(instance.id)
          bumpDestroyVersion(instance.id)
          try {
            let alreadyGone = false
            try {
              await sdk.destroy(instance.id)
            } catch (err) {
              const status = err?.status ?? /^Agent37 API error \((\d{3})\) on /.exec(err?.message)?.[1]
              if (String(status) !== '404') throw err
              alreadyGone = true
            }
            removeInstance(instance.id)
            return { destroyed: instance.id, ...(alreadyGone && { alreadyGone: true }) }
          } finally {
            destroyingInstances.delete(instance.id)
          }
        }

        if (action === 'inspect') {
          const remote = await sdk.connect(instance.id)
          check()
          const { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd } = remote
          instance.info = { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd }
          await inspectSetup(instance)
          if (!linked.link.cwd && instance.cwd) linked.link.cwd = instance.cwd
          const sessionCwd = resolveSessionCwd(linked.link, instance)
          return {
            ...instance.info,
            setup: formatBinding(instance, mode, sessionCwd).setup,
            components: instance.setup,
            cwd: sessionCwd,
            host: hostRegs.get(instance.id)?.handle,
            terminal: Boolean(instance.terminal),
          }
        }

        if (action === 'attach' || action === 'reconnect') {
          let targetInst = instances.get(id)
          if (!targetInst) {
            const remote = await sdk.connect(id)
            check()
            requireInput(remote.id && remote.id === id, '实例 ID 不匹配，请刷新列表核对。')
            const { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd } = remote
            targetInst = {
              id: remote.id,
              provider: remote.provider,
              cwd: null,
              remote,
              setup: { daemon: { state: 'idle' }, agent: { state: 'idle' } },
              info: { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd },
            }
            instances.set(targetInst.id, targetInst)
            await inspectSetup(targetInst).catch(() => {})
          } else if (targetInst.setup.daemon.state === 'idle' && targetInst.setup.agent.state === 'idle') {
            await inspectSetup(targetInst).catch(() => {})
          }
          requireInput(!closed && !disposed.has(session), '会话已关闭。')
          const prevLink = sessionLinks.get(session)
          let nextCwd = prevLink?.instanceId === targetInst.id
            ? (prevLink.cwd ?? targetInst.cwd ?? null)
            : (targetInst.cwd ?? null)
          if (action === 'reconnect') {
            const curHost = conversations?.currentHost?.(session)
            const curHostCwd = validCwd(curHost?.cwd)
            if (curHostCwd) {
              nextCwd = curHostCwd
              targetInst.cwd ??= curHostCwd
            }
          }
          const nextLink = { instanceId: targetInst.id, mode: targetMode, cwd: nextCwd }
          detachedSessions.delete(session)
          sessionLinks.set(session, nextLink)
          ensureLazyHost(targetInst.id)
          if (action === 'reconnect' && getHosts()) {
            await doShare(targetInst, opSignal, check)
            if (!nextLink.cwd && targetInst.cwd) nextLink.cwd = targetInst.cwd
          }
          const sessionCwd = resolveSessionCwd(nextLink, targetInst)
          return {
            ...targetInst.info,
            mode: targetMode,
            cwd: sessionCwd,
            components: targetInst.setup,
            binding: formatBinding(targetInst, targetMode, sessionCwd),
          }
        }

        if (action === 'create') {
          const remote = await sdk.create(args.vault ? { secrets: ['DEEPSEEK_API_KEY'] } : {})
          check()
          requireInput(remote.id, '创建未返回有效实例 ID，请刷新实例列表核对。')
          const { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd } = remote
          const newInst = {
            id: remote.id,
            provider: remote.provider,
            cwd: null,
            remote,
            setup: { daemon: { state: 'idle' }, agent: { state: 'idle' } },
            info: { id: instanceId, provider: placed, status, createdAt, timeoutMs, rate, costUsd },
          }
          return await withInstanceLock(newInst.id, 'create', async () => {
            check()
            instances.set(newInst.id, newInst)
            ensureLazyHost(newInst.id)
            let nextLink = null
            if (!closed && !disposed.has(session)) {
              detachedSessions.delete(session)
              nextLink = { instanceId: newInst.id, mode: targetMode, cwd: newInst.cwd ?? null }
              sessionLinks.set(session, nextLink)
            }
            let setupRes = {}
            if (Boolean(args.setup) && !opSignal.aborted) {
              setupRes = await startSetup(newInst, targetMode === 'agent' ? 'agent' : 'shell')
              if (nextLink && !nextLink.cwd && newInst.cwd) nextLink.cwd = newInst.cwd
            }
            const sessionCwd = resolveSessionCwd(nextLink, newInst)
            return {
              ...newInst.info,
              mode: targetMode,
              ...setupRes,
              cwd: sessionCwd,
              components: newInst.setup,
              binding: formatBinding(newInst, targetMode, sessionCwd),
            }
          })
        }

        throw new InputError(HELP)
      })
    } catch (error) {
      if (error instanceof InputError) throw error
      throw new InputError(remoteError(error, action))
    } finally {
      busySessions.delete(session)
      cleanupOp()
      if (disposed.has(session)) sessionLinks.delete(session)
    }
  }

  return {
    syncHosts,
    cancelSessionById,
    disposeSession,
    disposeSessionById,
    run,
    dispose() {
      closed = true
      epoch++
      sandboxBridge?.dispose?.()
      for (const controllers of activeOps.values()) {
        for (const ctrl of controllers) ctrl.abort()
      }
      activeOps.clear()
      for (const id of hostRegs.keys()) unregisterHost(id)
      for (const inst of instances.values()) closeTerminal(inst)
      instances.clear()
      connectingInstances.clear()
      destroyingInstances.clear()
      destroyVersions.clear()
      sessionLinks.clear()
      unsharedManual.clear()
      busyInstances.clear()
    },
  }
}
