import { createManager, parseCommand } from './manager.js'
import { createConversation, localModel, prepareWorkspacePath } from './local-model.js'
import { createSandboxBridge } from './sandbox-bridge.js'

export { createSandboxBridge }
export const name = 'compute'
export const inject = ['commands', 'tools']
export const OP_PATH = '/compute/op'

const toolActions = ['status', 'ls', 'read', 'write', 'mkdir', 'exec', 'agent', 'start', 'resume', 'jobs', 'job']
const globalHttpActions = new Set(['status', 'list', 'plan', 'provision', 'destroy', 'archive', 'sleep', 'wake'])
const httpActions = new Set([
  'status', 'list', 'plan', 'inspect', 'attach', 'create', 'mode',
  'setup', 'share', 'unshare', 'workspace', 'provision', 'reconnect', 'detach', 'destroy',
  'archive', 'sleep', 'wake',
  'cd', 'ls', 'read', 'write', 'mkdir', 'exec',
  'terminal', 'agent', 'start', 'resume', 'jobs', 'job', 'stop',
])

const MAX_BODY_BYTES = 128 * 1024

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let bytes = 0
    req.on('data', chunk => {
      bytes += chunk.length
      if (bytes > MAX_BODY_BYTES) {
        reject(new Error('Request body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(new Error('Invalid JSON payload'))
      }
    })
    req.on('error', reject)
  })
}

export function apply(ctx) {
  const sandboxBridge = createSandboxBridge(ctx)
  const manager = createManager(async keyName => {
    const credential = await ctx.get('credentials')?.resolve(keyName)
    if (credential?.source === 'project-env') return undefined
    return credential?.value ?? process.env[keyName]
  }, () => ctx.get('execHostPolicy') && ctx.get('execHostOption') && ctx.get('execHosts'), {
    model: session => localModel(ctx, session),
    currentHost: session => {
      const policy = ctx.get('execHostPolicy')
      const current = policy?.currentHost?.(session)
      return current?.kind === 'exec-host' ? { id: current.id, cwd: current.cwd } : null
    },
    preparePath: (host, cwd, signal, check) => prepareWorkspacePath(ctx, host, cwd, signal, check),
    open: (session, host, cwd, signal, check) => createConversation(ctx, session, host, cwd, signal, check),
  }, { sandboxBridge })

  ctx.effect(() => () => {
    sandboxBridge.dispose()
    manager.dispose()
  }, 'compute: release local bindings')
  ctx.on('session/disposed', session => manager.disposeSession(session))
  const sessionIdsOf = request => {
    const ids = []
    if (typeof request?.sessionId === 'string' && request.sessionId) ids.push(request.sessionId)
    if (Array.isArray(request?.sessionIds)) {
      for (const id of request.sessionIds) {
        if (typeof id === 'string' && id && !ids.includes(id)) ids.push(id)
      }
    }
    return ids
  }
  ctx.on('workspace/session-stop', request => {
    for (const sessionId of sessionIdsOf(request)) manager.cancelSessionById(sessionId)
  })
  ctx.on('workspace/session-archived', request => {
    for (const sessionId of sessionIdsOf(request)) manager.disposeSessionById(sessionId)
  })
  ctx.on('workspace/session-deleted', request => {
    for (const sessionId of sessionIdsOf(request)) manager.disposeSessionById(sessionId)
  })

  ctx.inject(['execHosts', 'execHostPolicy', 'execHostOption'], scope => {
    scope.effect(() => {
      if (sandboxBridge.isAvailable()) return () => {}
      void manager.syncHosts()
      const retry = setTimeout(() => {
        if (!sandboxBridge.isAvailable()) void manager.syncHosts()
      }, 1500)
      retry.unref?.()
      return () => clearTimeout(retry)
    }, 'compute: discover running cloud execution hosts')
    scope.inject(['credentials'], credScope => {
      credScope.effect(() => {
        if (!sandboxBridge.isAvailable()) void manager.syncHosts()
        return () => {}
      }, 'compute: sync cloud execution hosts once credentials ready')
    })
  })

  ctx.inject(['webServer', 'sessionController'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: OP_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          res.writeHead(peer === undefined ? 401 : 403, { 'cache-control': 'no-store' })
          res.end()
          return
        }
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'POST', 'cache-control': 'no-store' })
          res.end()
          return
        }
        const abort = new AbortController()
        const onClose = () => { if (!res.writableEnded) abort.abort() }
        res.on?.('close', onClose)
        let status = 200
        let body
        try {
          const payload = await readJsonBody(req)
          const { sessionId, action, ...rest } = payload ?? {}
          if (typeof action !== 'string' || !httpActions.has(action)) throw new Error('Unsupported action')
          if (typeof sessionId === 'string' && sessionId.trim()) {
            const resolved = await scope.sessionController.resolveAgent(sessionId)
            if ('error' in resolved || !resolved.agent) {
              status = 404
              body = { ok: false, message: resolved.error?.message ?? resolved.error?.code ?? 'Session is unavailable' }
            } else {
              const value = await manager.run(resolved.agent.session, { action, ...rest }, abort.signal)
              body = { ok: true, value }
            }
          } else if (globalHttpActions.has(action)) {
            const value = await manager.run(null, { action, ...rest }, abort.signal)
            body = { ok: true, value }
          } else {
            throw new Error('sessionId is required')
          }
        } catch (error) {
          status = Number.isInteger(error?.status) ? error.status : 400
          body = {
            ok: false,
            ...(typeof error?.code === 'string' && error.code && { code: error.code }),
            message: error instanceof Error ? error.message : String(error),
          }
        } finally {
          res.off?.('close', onClose)
        }
        if (res.writableEnded || res.destroyed) return
        res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(body))
      },
    }), 'compute: owner HTTP operations')
  })

  ctx.effect(() => ctx.commands.register({
    name,
    description: 'Manage a ComputeSDK cloud instance (files, shell, remote workspace, or background headless DSH agent).',
    input: { hint: 'status | list | plan | create [mode] [setup] confirm | attach <id> [mode] | workspace <id> confirm | detach | help' },
    recordInput: false,
    handler: async ({ agent, rawInput, signal }) => {
      try {
        const result = await manager.run(agent.session, parseCommand(rawInput), signal)
        return { kind: 'success', text: typeof result === 'string' ? result : JSON.stringify(result, null, 2) }
      } catch (error) {
        return { kind: 'error', text: error.message }
      }
    },
  }), 'compute: user command')

  ctx.effect(() => ctx.tools.register({
    name: 'compute_remote',
    host: 'independent',
    description: 'Check the current ComputeSDK binding or operate on its remote files, shell, or headless DSH agent with single-use approval. Built-in tools only run remotely in sessions created over a shared execution host. No automatic retries.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: toolActions, description: 'status is local. ls/read/write/mkdir work in files or shell; exec requires shell; agent/start/jobs/job/resume work in agent mode. Never resubmit a job whose state is unknown.' },
        path: { type: 'string', description: 'Remote path for ls, read, write, or mkdir. Relative paths require a working directory.' },
        jobId: { type: 'string', description: 'Task ID from start or jobs. Required for job and resume.' },
        content: { type: 'string', description: 'Text to write to the file, up to 64 KiB.' },
        command: { type: 'string', description: 'Remote shell command for exec, up to 8 KiB.' },
        prompt: { type: 'string', description: 'Task for a preconfigured remote dsh --profile headless, up to 8 KiB. May incur model fees.' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: { schema: { type: 'object' }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    timeoutMs: 150000,
    async execute(args, exec) {
      const { action, path, content, command, prompt, jobId } = args
      if (!toolActions.includes(action)) throw new Error('Unknown compute_remote action')
      return manager.run(exec.agent?.session, { action, path, content, command, prompt, jobId }, exec.signal, async reason => {
        const approval = ctx.get('approval')
        const outcome = await approval?.request({
          agent: exec.agent, toolName: 'compute_remote', callId: exec.callId, signal: exec.signal, reason,
        })
        return outcome === 'allowed-once'
      })
    },
  }), 'compute: remote operations')
}
