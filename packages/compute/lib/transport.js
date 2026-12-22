import { PassThrough, Writable } from 'node:stream'
import { inDirectory, quote } from './jobs.js'
import { ensureDaemonReady, runtimePath } from './setup.js'

const relay = `import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
const child = spawn(process.execPath, process.argv.slice(1), { stdio: ['pipe', 'pipe', 'ignore'] })
const lease = setTimeout(() => child.kill(), 120000)
const frame = 32 * 1024
child.stdin.on('error', () => {})
child.on('exit', () => process.exit())
child.stdout.on('data', data => {
  for (let offset = 0; offset < data.length; offset += frame) {
    const end = Math.min(offset + frame, data.length)
    process.stdout.write(data.subarray(offset, end).toString('base64') + '\\n')
  }
})
const lines = createInterface({ input: process.stdin })
lines.on('line', line => {
  lease.refresh()
  if (line && !child.stdin.destroyed) child.stdin.write(Buffer.from(line, 'base64'))
})
lines.on('close', () => { if (!child.stdin.destroyed) child.stdin.end() })`

function launch(cwd) {
  return inDirectory(cwd, [
    runtimePath('shell'),
    'daemon="${HOME:?}/.dsh-compute/daemon.mjs"',
    'if [ -f "$runtime/ready" ]; then daemon="$runtime/daemon.mjs"; fi',
    'test -r "$daemon" || exit 127',
    'set -- "$daemon" serve --stdio',
    'if command -v rg >/dev/null; then set -- "$@" --ripgrep "$(command -v rg)"; fi',
    'exec node --input-type=module -e ' + quote(relay) + ' "$@"',
  ].join('\n'))
}

export async function openChannel(startProcess, cwd, { progress, signal }) {
  progress.stage('connect')
  signal.throwIfAborted()
  const input = new PassThrough()
  let pending = ''
  let processHandle
  let closed = false
  let exited = false
  let resolveEnd
  const ended = new Promise(resolve => { resolveEnd = resolve })

  async function send(chunk) {
    const block = 24 * 1024
    let offset = 0
    do {
      if (closed) throw new Error('Compute channel closed')
      const end = Math.min(offset + block, chunk.length)
      await processHandle.write(chunk.toString('base64', offset, end) + '\n')
      offset = end
    } while (offset < chunk.length)
  }

  const output = new Writable({
    write(chunk, _encoding, done) {
      if (closed) return done(new Error('Compute channel closed'))
      send(chunk).then(() => done(), () => {
        done(new Error('Compute channel write failed'))
        close()
      })
    },
  })

  output.on('error', close)
  const heartbeat = setInterval(() => {
    if (output.destroyed || output.writableEnded) return
    if (processHandle) output.write(Buffer.alloc(0))
  }, 45000)
  heartbeat.unref?.()

  function close() {
    if (closed) return
    closed = true
    clearInterval(heartbeat)
    input.end()
    output.destroy()
    const finish = () => resolveEnd(new Error('Compute execution host disconnected'))
    if (!processHandle || exited) finish()
    else processHandle.kill('SIGTERM').then(finish, finish)
  }

  function onExit() {
    exited = true
    close()
  }

  function receive(chunk) {
    if (closed) return
    const lines = (pending + chunk).split('\n')
    pending = lines.pop()
    if (pending.length > 262144) return close()
    for (const rawLine of lines) {
      const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine
      if (!line) continue
      const bytes = Buffer.from(line, 'base64')
      if (bytes.toString('base64') !== line) return close()
      input.write(bytes)
    }
  }

  progress.stage('daemon')
  try {
    processHandle = await startProcess(launch(cwd), { stdin: true, onStdout: receive, onExit })
  } catch {
    close()
    throw new Error('Unable to start the ComputeSDK daemon channel')
  }
  if (closed || signal.aborted) {
    if (closed && !exited) await processHandle.kill('SIGTERM').catch(() => {})
    else close()
    throw new Error('Compute daemon channel closed during startup')
  }
  return { input, output, security: { kind: 'authenticated-transport' }, ended, close }
}

export function registerLazyHost(registry, backend, instanceId, resolveInstance) {
  const handle = registry.handle('compute-' + backend + '-' + instanceId)
  const displayName = 'Compute · ' + instanceId
  const unregister = registry.register({ handle, displayName }, {
    async open(context) {
      context.progress.stage('connect')
      context.signal.throwIfAborted()
      const instance = await resolveInstance(instanceId, context.signal)
      await ensureDaemonReady(instance, context)
      return openChannel(instance.remote.openProcess, instance.cwd, context)
    },
  })
  return { handle, displayName, unregister }
}

export async function shareHost(registry, backend, instance, signal) {
  const reg = registerLazyHost(registry, backend, instance.id, async () => instance)
  try {
    const capabilities = await registry.capabilities(reg.handle, { signal })
    return { ...reg, cwd: capabilities.cwd }
  } catch {
    reg.unregister()
    throw new Error('Compute execution host handshake failed')
  }
}
