import { randomUUID } from 'node:crypto'

export const REDACTION_MARKER = '[redacted]'

function redactWith(secrets, value) {
  if (typeof value !== 'string') return { text: '', redacted: false, redactionCount: 0 }
  let out = value
  let redactionCount = 0
  const ordered = [...secrets].filter(s => s.length >= 4).toSorted((a, b) => b.length - a.length)
  for (const secret of ordered) {
    if (!out.includes(secret)) continue
    const parts = out.split(secret)
    redactionCount += parts.length - 1
    out = parts.join(REDACTION_MARKER)
  }
  return { text: out, redacted: redactionCount > 0, redactionCount }
}

export async function openBackend({ backend, apiKey, provider }) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    throw Object.assign(new Error('Missing API key'), { code: 'no_credentials' })
  }
  const key = apiKey.trim()
  let instances
  if (backend === 'router') {
    const { platform, DEFAULT_BASE_URL } = await import('computesdk')
    instances = platform({ apiKey: key, baseUrl: DEFAULT_BASE_URL }).instances
  } else if (backend === 'agent37') {
    const { agent37 } = await import('@computesdk/agent37')
    instances = agent37({
      apiKey: key,
      baseUrl: 'https://api.agent37.com',
      execUrl: 'https://sandbox.agent37.app',
      runAsRoot: false,
    }).instances
  } else {
    throw new TypeError('Unsupported compute backend')
  }

  const secretSet = new Set([key])

  function text(value) {
    return redactWith(secretSet, value).text
  }

  const timeoutMs = 30 * 60 * 1000
  const placement = { timeout: timeoutMs, ...(provider?.trim() ? { only: [provider.trim()] } : {}) }

  function rate(value) {
    if (!Number.isFinite(value?.usd) || !['hour', 'minute', 'second'].includes(value.per)) return null
    return { usd: value.usd, per: value.per }
  }

  function summary(instance) {
    const native = instance.getInstance()
    const detail = backend === 'router' ? native.detail : native.data
    return {
      id: text(instance.instanceId),
      provider: backend === 'router' ? text(detail?.provider) || 'router' : 'agent37',
      status: text(detail?.status) || 'unknown',
      createdAt: backend === 'router' ? text(detail?.createdAt) || null
        : Number.isFinite(detail?.created) ? new Date(detail.created * 1000).toISOString() : null,
      timeoutMs: detail?.timeoutMs ?? null,
      rate: rate(detail?.placement?.rate),
      costUsd: detail?.cost?.costUsd ?? null,
    }
  }

  function sortEntries(rows) {
    return rows.toSorted((a, b) => {
      const aDir = a.type === 'directory' ? 0 : 1
      const bDir = b.type === 'directory' ? 0 : 1
      if (aDir !== bDir) return aDir - bDir
      return String(a.name ?? '').localeCompare(String(b.name ?? ''))
    })
  }

  function wrap(instance) {
    const instSecrets = new Set([key])
    function redactDetails(value) {
      return redactWith(instSecrets, value)
    }
    function redact(value) {
      return redactDetails(value).text
    }
    function openProcess(command, options) {
      if (instance.processRuntime?.processes !== 'shell') throw new Error('Unsupported process runtime')
      return instance.startProcess(command, options)
    }
    return {
      ...summary(instance),
      redact,
      addSecret(secret) {
        if (typeof secret === 'string' && secret.trim().length >= 4) {
          instSecrets.add(secret.trim())
          secretSet.add(secret.trim())
        }
      },
      async read(path) {
        return redactDetails(await instance.filesystem.readFile(path))
      },
      async ls(path) {
        const rows = sortEntries(await instance.filesystem.readdir(path))
        return {
          entries: rows.slice(0, 200).map(row => ({ name: redact(row.name), type: row.type, size: row.size })),
          truncated: rows.length > 200,
        }
      },
      async write(path, content) {
        await instance.filesystem.writeFile(path, content)
      },
      async mkdir(path) {
        await instance.filesystem.mkdir(path)
      },
      openProcess,
      async start(command) {
        return (await openProcess(command)).jobId
      },
      async process(jobId, stop) {
        const handle = await instance.attachProcess(jobId)
        const { status, exitCode } = await handle.status()
        if (stop && status === 'running') await handle.kill('SIGTERM')
        return { status, exitCode, stopRequested: stop && status === 'running' }
      },
      async exec(command, timeout) {
        const { stdout, stderr, exitCode } = await instance.runCommand(command, { timeout })
        return { stdout: redact(stdout), stderr: redact(stderr), exitCode }
      },
    }
  }

  return {
    redact: text,
    async list() {
      return (await instances.list()).slice(0, 30).map(summary)
    },
    async plan() {
      const result = await instances.plan(placement)
      return {
        ok: result.ok === true,
        provider: text(result.placement?.provider) || provider || 'auto',
        rate: rate(result.rate),
        estimatedCostUsd: result.estimatedCostUsd ?? null,
        requiredHoldUsd: result.requiredHoldUsd ?? null,
        reason: text(result.reason) || null,
        timeoutMs,
      }
    },
    async create(options = {}) {
      if (backend === 'agent37') return wrap(await instances.create())
      const rawSecrets = Array.isArray(options?.secrets) ? options.secrets : []
      const secrets = [...new Set(rawSecrets.filter(name => typeof name === 'string' && /^[A-Z_][A-Z0-9_]*$/.test(name)))].slice(0, 100)
      return wrap(await instances.create({
        ...placement,
        ...(secrets.length > 0 && { secrets }),
        idempotencyKey: randomUUID(),
      }))
    },
    async connect(id) {
      const instance = await instances.getById(id)
      if (!instance) throw Object.assign(new Error('Instance not found'), { status: 404 })
      return wrap(instance)
    },
    async destroy(id) {
      await instances.destroy(id)
    },
  }
}
