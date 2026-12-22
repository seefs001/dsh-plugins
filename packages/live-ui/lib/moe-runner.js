import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const CALL_TIMEOUT_MS = 1500
const IDLE_RETIRE_MS = 120_000
const CLOSE_TIMEOUT_MS = 2000

export function resolveBinaryPath(platform = process.platform, arch = process.arch) {
  const ext = platform === 'win32' ? '.exe' : ''
  return fileURLToPath(new URL(`../bin/${platform}-${arch}/moejs-live-ui${ext}`, import.meta.url))
}

function normalizeReply(frame) {
  const out = { ok: Boolean(frame?.ok) }
  if (frame && Object.hasOwn(frame, 'result') && frame.result !== undefined) out.result = frame.result
  if (typeof frame?.error === 'string' && frame.error.length > 0) out.error = frame.error
  if (typeof frame?.active === 'number' && Number.isFinite(frame.active)) out.active = frame.active
  return out
}

export class MoeLiveUiRunner {
  constructor(options = {}) {
    this.binary = typeof options.binary === 'string' && options.binary.length > 0
      ? options.binary
      : resolveBinaryPath()
    this.callTimeoutMs = typeof options.callTimeoutMs === 'number' && options.callTimeoutMs > 0
      ? options.callTimeoutMs
      : CALL_TIMEOUT_MS
    this.idleRetireMs = typeof options.idleRetireMs === 'number' && options.idleRetireMs > 0
      ? options.idleRetireMs
      : IDLE_RETIRE_MS
    this.child = null
    this.lines = null
    this.exited = false
    this.closed = false
    this.nextId = 0
    this.pending = new Map()
    this.idleTimer = null
  }

  isRunning() {
    return Boolean(
      this.child
      && !this.exited
      && !this.child.killed
      && this.child.exitCode === null
      && this.child.signalCode === null,
    )
  }

  clearIdleTimer() {
    if (this.idleTimer !== null) {
      clearTimeout(this.idleTimer)
      this.idleTimer = null
    }
  }

  syncIdleRef() {
    if (!this.child || this.exited) return
    if (this.pending.size === 0) {
      this.child.unref()
      this.child.stdin?.unref?.()
      this.child.stdout?.unref?.()
      this.clearIdleTimer()
      this.idleTimer = setTimeout(() => {
        this.idleTimer = null
        if (this.pending.size === 0) this.retireIdle()
      }, this.idleRetireMs)
      this.idleTimer.unref?.()
      return
    }
    this.clearIdleTimer()
    this.child.ref()
    this.child.stdin?.ref?.()
    this.child.stdout?.ref?.()
  }

  retireIdle() {
    if (this.pending.size > 0 || !this.child) return
    const child = this.child
    const lines = this.lines
    this.child = null
    this.lines = null
    this.exited = true
    this.clearIdleTimer()
    lines?.close()
    if (child.pid !== undefined && !child.killed && child.exitCode === null && child.signalCode === null) {
      child.kill('SIGKILL')
    }
  }

  failChild(child, error) {
    if (this.child !== child) return
    const lines = this.lines
    this.child = null
    this.lines = null
    this.exited = true
    this.clearIdleTimer()
    lines?.close()
    const entries = [...this.pending.values()]
    this.pending.clear()
    for (const entry of entries) {
      clearTimeout(entry.timer)
      entry.reject(error)
    }
    if (child.pid !== undefined && !child.killed && child.exitCode === null && child.signalCode === null) {
      child.kill('SIGKILL')
    }
  }

  ensureChild() {
    if (this.isRunning()) return this.child
    const child = spawn(this.binary, [], {
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
      env: {},
    })
    const lines = createInterface({ input: child.stdout, crlfDelay: Infinity })
    this.child = child
    this.lines = lines
    this.exited = false

    lines.on('line', line => {
      if (this.child !== child) return
      if (!line) return
      let frame
      try {
        frame = JSON.parse(line)
      } catch (err) {
        this.failChild(child, new Error(`Invalid MoeJS runner output: ${err instanceof Error ? err.message : String(err)}`))
        return
      }
      const entry = this.pending.get(frame?.id)
      if (!entry) return
      clearTimeout(entry.timer)
      this.pending.delete(frame.id)
      this.syncIdleRef()
      entry.resolve(normalizeReply(frame))
    })

    child.on('error', err => {
      this.failChild(child, err instanceof Error ? err : new Error(String(err)))
    })
    child.stdin.on('error', err => {
      this.failChild(child, err instanceof Error ? err : new Error(String(err)))
    })
    child.once('close', (code, signal) => {
      this.failChild(child, new Error(`MoeJS runner closed (${signal ?? code})`))
    })

    return child
  }

  call(payload) {
    if (this.closed) return Promise.reject(new Error('MoeJS runner closed'))
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || typeof payload.op !== 'string' || !payload.op) {
      return Promise.reject(new Error('Invalid MoeJS runner payload'))
    }
    const id = ++this.nextId
    const line = `${JSON.stringify({ ...payload, id })}\n`
    let child
    try {
      child = this.ensureChild()
    } catch (err) {
      return Promise.reject(err)
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.failChild(child, new Error('MoeJS runner timed out'))
      }, this.callTimeoutMs)
      timer.unref?.()
      this.pending.set(id, { resolve, reject, timer })
      this.syncIdleRef()
      try {
        child.stdin.write(line)
      } catch (err) {
        this.failChild(child, err instanceof Error ? err : new Error(String(err)))
      }
    })
  }

  async close() {
    this.closed = true
    this.clearIdleTimer()
    const entries = [...this.pending.values()]
    this.pending.clear()
    const closeErr = new Error('MoeJS runner closed')
    for (const entry of entries) {
      clearTimeout(entry.timer)
      entry.reject(closeErr)
    }
    const child = this.child
    const lines = this.lines
    this.child = null
    this.lines = null
    this.exited = true
    lines?.close()
    if (!child || child.exitCode !== null || child.signalCode !== null || child.pid === undefined) {
      return
    }
    await new Promise(resolve => {
      const done = () => {
        clearTimeout(timer)
        child.off('close', done)
        resolve()
      }
      const timer = setTimeout(done, CLOSE_TIMEOUT_MS)
      timer.unref?.()
      child.ref()
      child.once('close', done)
      child.kill('SIGKILL')
    })
  }
}
