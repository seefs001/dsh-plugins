import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const CALL_TIMEOUT_MS = 1500
const HEALTH_PING_TIMEOUT_MS = 500
const IDLE_RETIRE_MS = 120_000
const ORPHAN_TTL_MS = 30 * 60_000
const CLOSE_TIMEOUT_MS = 2000
const MAX_TRACKED_INSTANCES = 64
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/
const EVICTION_ERRORS = new Set([
  'Memory limit exceeded',
  'Sandbox execution timed out',
  'Sandbox initialization failed',
])

export function resolveBinaryPath(platform = process.platform, arch = process.arch) {
  const ext = platform === 'win32' ? '.exe' : ''
  return fileURLToPath(new URL(`../bin/${platform}-${arch}/moejs-live-ui${ext}`, import.meta.url))
}

export function scopeInstanceId(clientId, instanceId) {
  if (typeof instanceId !== 'string' || instanceId.length === 0) return ''
  if (clientId === undefined || clientId === null || clientId === '') {
    return `u:${instanceId}`
  }
  if (typeof clientId !== 'string' || !CLIENT_ID_RE.test(clientId)) {
    throw new Error('Invalid MoeJS clientId')
  }
  return `c:${clientId}:${instanceId}`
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
    this.healthPingTimeoutMs = typeof options.healthPingTimeoutMs === 'number' && options.healthPingTimeoutMs > 0
      ? options.healthPingTimeoutMs
      : HEALTH_PING_TIMEOUT_MS
    this.idleRetireMs = typeof options.idleRetireMs === 'number' && options.idleRetireMs > 0
      ? options.idleRetireMs
      : IDLE_RETIRE_MS
    this.orphanTtlMs = typeof options.orphanTtlMs === 'number' && options.orphanTtlMs > 0
      ? options.orphanTtlMs
      : ORPHAN_TTL_MS
    this.maxTrackedInstances = typeof options.maxTrackedInstances === 'number' && options.maxTrackedInstances > 0
      ? Math.trunc(options.maxTrackedInstances)
      : MAX_TRACKED_INSTANCES
    this.child = null
    this.lines = null
    this.exited = false
    this.closed = false
    this.nextId = 0
    this.pending = new Map()
    this.activeInstances = new Map()
    this.lastDisposeId = new Map()
    this.idleTimer = null
    this.healthPingId = 0
  }

  touchInstance(scopedId) {
    if (typeof scopedId !== 'string' || scopedId.length === 0) return
    this.activeInstances.delete(scopedId)
    this.activeInstances.set(scopedId, Date.now())
    while (this.activeInstances.size > this.maxTrackedInstances) {
      const oldestKey = this.activeInstances.keys().next().value
      if (oldestKey === undefined) break
      this.activeInstances.delete(oldestKey)
    }
  }

  pruneOrphanInstances(now = Date.now()) {
    for (const [id, touchedAt] of this.activeInstances) {
      if (now - touchedAt >= this.orphanTtlMs) {
        this.activeInstances.delete(id)
      } else {
        break
      }
    }
  }

  latestActiveAt() {
    let latest = 0
    for (const touchedAt of this.activeInstances.values()) {
      if (touchedAt > latest) latest = touchedAt
    }
    return latest
  }

  reconcileActiveState(entry, reply) {
    const { op, scopedId, scopedIds, id } = entry
    if (op === 'ping' || op === 'cancel') return
    if (op === 'stats') {
      if (reply.ok && reply.active === 0) this.activeInstances.clear()
      return
    }
    if (op === 'batchDispose') {
      if (Array.isArray(scopedIds)) {
        for (const sid of scopedIds) this.activeInstances.delete(sid)
      }
      return
    }
    if (!scopedId) return
    if (op === 'dispose') {
      this.activeInstances.delete(scopedId)
      return
    }
    const disposedAfter = (this.lastDisposeId.get(scopedId) ?? 0) > id
    if (disposedAfter) return
    if (op === 'update') {
      if (reply.ok) {
        this.touchInstance(scopedId)
      } else if (EVICTION_ERRORS.has(reply.error)) {
        this.activeInstances.delete(scopedId)
      } else if (this.activeInstances.has(scopedId)) {
        this.touchInstance(scopedId)
      }
      return
    }
    if (op === 'event') {
      if (reply.ok) {
        this.touchInstance(scopedId)
      } else if (reply.error === 'Sandbox instance not initialized' || EVICTION_ERRORS.has(reply.error)) {
        this.activeInstances.delete(scopedId)
      } else if (this.activeInstances.has(scopedId)) {
        this.touchInstance(scopedId)
      }
      return
    }
    if (op === 'reset') {
      if (reply.ok) {
        if (this.activeInstances.has(scopedId)) this.touchInstance(scopedId)
      } else if (EVICTION_ERRORS.has(reply.error)) {
        this.activeInstances.delete(scopedId)
      }
    }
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
      const now = Date.now()
      this.pruneOrphanInstances(now)
      if (this.activeInstances.size === 0) {
        this.idleTimer = setTimeout(() => {
          this.idleTimer = null
          if (this.pending.size === 0 && this.activeInstances.size === 0) this.retireIdle()
        }, this.idleRetireMs)
        this.idleTimer.unref?.()
        return
      }
      const orphanDelay = Math.max(1, this.latestActiveAt() + this.orphanTtlMs - now)
      this.idleTimer = setTimeout(() => {
        this.idleTimer = null
        if (this.pending.size !== 0) return
        this.pruneOrphanInstances(Date.now())
        if (this.activeInstances.size === 0) {
          this.retireIdle()
        } else {
          this.syncIdleRef()
        }
      }, orphanDelay)
      this.idleTimer.unref?.()
      return
    }
    this.clearIdleTimer()
    this.child.ref()
    this.child.stdin?.ref?.()
    this.child.stdout?.ref?.()
  }

  retireIdle() {
    if (this.pending.size > 0 || this.activeInstances.size > 0 || !this.child) return
    const child = this.child
    const lines = this.lines
    this.child = null
    this.lines = null
    this.exited = true
    this.activeInstances.clear()
    this.lastDisposeId.clear()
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
    this.healthPingId = 0
    this.activeInstances.clear()
    this.lastDisposeId.clear()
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

  sendCancel(child, targetId) {
    if (this.child !== child || !this.isRunning()) return
    try {
      child.stdin.write(`${JSON.stringify({ op: 'cancel', targetId })}\n`)
    } catch (err) {
      this.failChild(child, err instanceof Error ? err : new Error(String(err)))
    }
  }

  probeChildHealth(child) {
    if (this.closed || this.child !== child || !this.isRunning()) return
    if (this.healthPingId !== 0 && this.pending.has(this.healthPingId)) return
    const pingId = ++this.nextId
    this.healthPingId = pingId
    const line = `${JSON.stringify({ op: 'ping', id: pingId })}\n`
    const timer = setTimeout(() => {
      if (this.pending.delete(pingId)) {
        if (this.healthPingId === pingId) this.healthPingId = 0
        this.failChild(child, new Error('MoeJS runner health check timed out'))
      }
    }, this.healthPingTimeoutMs)
    timer.unref?.()
    this.pending.set(pingId, {
      resolve: reply => {
        if (this.healthPingId === pingId) this.healthPingId = 0
        if (!reply?.ok) {
          this.failChild(child, new Error('MoeJS runner health check failed'))
        }
      },
      reject: () => {
        if (this.healthPingId === pingId) this.healthPingId = 0
      },
      timer,
      op: 'ping',
      scopedId: '',
      id: pingId,
    })
    this.syncIdleRef()
    try {
      child.stdin.write(line)
    } catch (err) {
      if (this.healthPingId === pingId) this.healthPingId = 0
      this.pending.delete(pingId)
      clearTimeout(timer)
      this.failChild(child, err instanceof Error ? err : new Error(String(err)))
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
      const reply = normalizeReply(frame)
      this.reconcileActiveState(entry, reply)
      if (this.pending.size === 0) this.lastDisposeId.clear()
      this.syncIdleRef()
      entry.resolve(reply)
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
    const { clientId, ...wirePayload } = payload
    let scopedId = ''
    let scopedIds = null
    if (wirePayload.op === 'batchDispose') {
      if (!Array.isArray(wirePayload.instanceIds)) {
        return Promise.reject(new Error('Invalid MoeJS batchDispose payload'))
      }
      scopedIds = []
      try {
        for (const rawId of wirePayload.instanceIds) {
          if (typeof rawId === 'string' && rawId.length > 0) {
            scopedIds.push(scopeInstanceId(clientId, rawId))
          }
        }
      } catch (err) {
        return Promise.reject(err)
      }
      wirePayload.instanceIds = scopedIds
      if (scopedIds.length === 0 || !this.isRunning()) {
        for (const sid of scopedIds) this.activeInstances.delete(sid)
        return Promise.resolve({ ok: true })
      }
    } else if (typeof wirePayload.instanceId === 'string' && wirePayload.instanceId.length > 0) {
      try {
        scopedId = scopeInstanceId(clientId, wirePayload.instanceId)
      } catch (err) {
        return Promise.reject(err)
      }
      wirePayload.instanceId = scopedId
    }
    if (wirePayload.op === 'dispose' && !this.isRunning()) {
      if (scopedId) this.activeInstances.delete(scopedId)
      return Promise.resolve({ ok: true })
    }
    const id = ++this.nextId
    const line = `${JSON.stringify({ ...wirePayload, id })}\n`
    let child
    try {
      child = this.ensureChild()
    } catch (err) {
      return Promise.reject(err)
    }
    if (wirePayload.op === 'dispose' && scopedId) {
      this.lastDisposeId.set(scopedId, id)
      this.activeInstances.delete(scopedId)
    } else if (wirePayload.op === 'batchDispose' && scopedIds) {
      for (const sid of scopedIds) {
        this.lastDisposeId.set(sid, id)
        this.activeInstances.delete(sid)
      }
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!this.pending.delete(id)) return
        if (this.pending.size === 0) this.lastDisposeId.clear()
        this.syncIdleRef()
        reject(new Error('MoeJS runner timed out'))
        if (wirePayload.op === 'ping') {
          this.failChild(child, new Error('MoeJS runner health check timed out'))
          return
        }
        this.sendCancel(child, id)
        this.probeChildHealth(child)
      }, this.callTimeoutMs)
      timer.unref?.()
      this.pending.set(id, { resolve, reject, timer, op: wirePayload.op, scopedId, scopedIds, id })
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
    this.healthPingId = 0
    this.clearIdleTimer()
    this.activeInstances.clear()
    this.lastDisposeId.clear()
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
