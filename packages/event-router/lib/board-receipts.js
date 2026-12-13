import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getDshHomeDir, sha256, writeFileAtomic } from './dsh-fs.js'
import { isRecord } from './envelope.js'

const inFlight = new Map()

function orderedKeys(_key, value) {
  if (!isRecord(value)) return value
  return Object.fromEntries(Object.keys(value).toSorted().map(key => [key, value[key]]))
}

function conflict(correlationId) {
  return {
    ok: false,
    error: 'idempotency_conflict',
    message: 'This idempotency key was already used with different arguments.',
    correlationId,
  }
}

async function reserveAndRun(dir, file, fingerprint, correlationId, execute) {
  await mkdir(dir, { recursive: true, mode: 0o700 })
  try {
    await writeFile(file, JSON.stringify({ fingerprint }), { flag: 'wx', mode: 0o600 })
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error
    const raw = await readFile(file, 'utf8')
    const saved = raw ? JSON.parse(raw) : null
    if (saved?.fingerprint && saved.fingerprint !== fingerprint) return conflict(correlationId)
    if (saved?.reply?.ok === true) return saved.reply
    return {
      ok: false,
      error: 'idempotency_pending',
      message: 'A previous write may have committed. Check the board before retrying.',
      correlationId,
    }
  }

  let keepReservation = false
  try {
    return await execute(async write => {
      keepReservation = true
      const reply = await write()
      if (reply.ok) {
        await writeFileAtomic(file, JSON.stringify({ fingerprint, reply }))
      } else if (reply.error !== 'task_write_unknown') {
        keepReservation = false
      }
      return reply
    })
  } finally {
    if (!keepReservation) await unlink(file)
  }
}

export async function withBoardReceipt({ rootDir, callerSessionId, origin, deskId, op, idempotencyKey, target, params, correlationId }, execute) {
  const key = sha256(JSON.stringify([rootDir, callerSessionId, origin, deskId, op, idempotencyKey]))
  const dir = join(getDshHomeDir(), 'event-router', 'receipts', key.slice(0, 2))
  const file = join(dir, `${key}.json`)
  const fingerprint = sha256(JSON.stringify({ target, params }, orderedKeys))
  const active = inFlight.get(file)
  if (active) return active.fingerprint === fingerprint ? active.promise : conflict(correlationId)
  const promise = reserveAndRun(dir, file, fingerprint, correlationId, execute)
  inFlight.set(file, { fingerprint, promise })
  try {
    return await promise
  } finally {
    inFlight.delete(file)
  }
}
