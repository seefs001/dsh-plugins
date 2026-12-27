import { MoeLiveUiRunner } from './moe-runner.js'
import { registerSkills } from './skills.js'

export const STATE_PATH = '/live-ui/state'
export const OP_PATH = '/live-ui/op'

const MOEJS_VERSION = '0.2.0-alpha.5'
const MAX_BODY_BYTES = 256 * 1024
const MAX_INSTANCE_ID_LEN = 128
const MAX_CLIENT_ID_LEN = 64
const MAX_BATCH_DISPOSE = 64
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/
const CLIENT_ID_HEADER = 'x-live-ui-client-id'
const ALLOWED_OPS = new Set(['update', 'event', 'reset', 'dispose', 'batchDispose'])

function sendJson(res, status, body) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

async function readBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
    bytes += buf.byteLength
    if (bytes > MAX_BODY_BYTES) {
      throw Object.assign(new Error('Request body is too large'), { status: 413 })
    }
    chunks.push(buf)
  }
  let parsed
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { status: 400 })
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw Object.assign(new Error('Request body must be a JSON object'), { status: 400 })
  }
  return parsed
}

function parseClientId(raw) {
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'string') {
    throw Object.assign(new Error('Valid clientId is required'), { status: 400 })
  }
  const trimmed = raw.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_CLIENT_ID_LEN || !CLIENT_ID_RE.test(trimmed)) {
    throw Object.assign(new Error('Valid clientId is required'), { status: 400 })
  }
  return trimmed
}

function extractClientId(body, req) {
  const bodyClientId = Object.hasOwn(body, 'clientId') ? parseClientId(body.clientId) : undefined
  const rawHeader = req?.headers?.[CLIENT_ID_HEADER]
  const headerVal = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader
  const headerClientId = headerVal !== undefined ? parseClientId(headerVal) : undefined
  if (bodyClientId && headerClientId && bodyClientId !== headerClientId) {
    throw Object.assign(new Error('Conflicting clientId in header and body'), { status: 400 })
  }
  return bodyClientId || headerClientId || ''
}

function buildRunnerPayload(body, req) {
  const { op, instanceId } = body
  if (typeof op !== 'string' || !ALLOWED_OPS.has(op)) {
    throw Object.assign(new Error('Unsupported live-ui op'), { status: 400 })
  }
  const clientId = extractClientId(body, req)
  if (op === 'batchDispose') {
    if (!Array.isArray(body.instanceIds) || body.instanceIds.length === 0 || body.instanceIds.length > MAX_BATCH_DISPOSE) {
      throw Object.assign(new Error('Valid instanceIds array is required'), { status: 400 })
    }
    const instanceIds = []
    for (const rawId of body.instanceIds) {
      if (typeof rawId !== 'string' || rawId.length === 0 || rawId.length > MAX_INSTANCE_ID_LEN) {
        throw Object.assign(new Error('Valid instanceId is required'), { status: 400 })
      }
      instanceIds.push(rawId)
    }
    const payload = { op, instanceIds }
    if (clientId) payload.clientId = clientId
    return payload
  }
  if (typeof instanceId !== 'string' || instanceId.length === 0 || instanceId.length > MAX_INSTANCE_ID_LEN) {
    throw Object.assign(new Error('Valid instanceId is required'), { status: 400 })
  }
  const payload = { op, instanceId }
  if (clientId) {
    payload.clientId = clientId
  }
  if (typeof body.seq === 'number' && Number.isFinite(body.seq)) {
    payload.seq = Math.trunc(body.seq)
  }
  if (op === 'update') {
    if (typeof body.code !== 'string') {
      throw Object.assign(new Error('code must be a string'), { status: 400 })
    }
    payload.code = body.code
    if (typeof body.repaired === 'boolean') {
      payload.repaired = body.repaired
    }
  } else if (op === 'event') {
    if (typeof body.handlerId !== 'string' || body.handlerId.length === 0 || body.handlerId.length > MAX_INSTANCE_ID_LEN) {
      throw Object.assign(new Error('Valid handlerId is required'), { status: 400 })
    }
    payload.handlerId = body.handlerId
    if (Object.hasOwn(body, 'value') && body.value !== undefined) {
      payload.value = body.value
    }
  }
  return payload
}

export function apply(ctx) {
  ctx.inject(['skills'], scope => {
    registerSkills(scope)
  })

  ctx.inject(['webServer', 'connection'], scope => {
    const runner = new MoeLiveUiRunner()

    scope.effect(() => () => {
      void runner.close()
    }, 'live-ui: dispose moejs runner')

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: STATE_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          res.writeHead(peer === undefined ? 401 : 403)
          res.end()
          return
        }
        if (req.method !== 'GET') {
          res.writeHead(405, { allow: 'GET' })
          res.end()
          return
        }
        let activeInstances = 0
        if (runner.isRunning()) {
          try {
            const stats = await runner.call({ op: 'stats' })
            if (stats.ok && typeof stats.active === 'number') {
              activeInstances = stats.active
            }
          } catch {}
        }
        sendJson(res, 200, {
          ok: true,
          engine: 'moejs',
          moejsVersion: MOEJS_VERSION,
          running: runner.isRunning(),
          activeInstances,
        })
      },
    }), 'live-ui: state endpoint')

    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: OP_PATH,
      handler: async (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          res.writeHead(peer === undefined ? 401 : 403)
          res.end()
          return
        }
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'POST' })
          res.end()
          return
        }
        let payload
        try {
          const body = await readBody(req)
          payload = buildRunnerPayload(body, req)
        } catch (err) {
          const status = typeof err?.status === 'number' ? err.status : 400
          sendJson(res, status, { ok: false, error: err instanceof Error ? err.message : String(err) })
          return
        }
        try {
          const reply = await runner.call(payload)
          sendJson(res, 200, reply)
        } catch (err) {
          sendJson(res, 200, { ok: false, error: err instanceof Error ? err.message : String(err) })
        }
      },
    }), 'live-ui: op endpoint')
  })
}
