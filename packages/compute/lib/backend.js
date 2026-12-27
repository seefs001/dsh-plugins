import { randomUUID } from 'node:crypto'

export const REDACTION_MARKER = '[redacted]'

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function shellQuote(value) {
  return "'" + String(value).replaceAll("'", "'\\''") + "'"
}

function trimUtf8Buffer(buf, maxBytes) {
  if (buf.length <= maxBytes) return buf
  let end = maxBytes
  while (end > 0 && (buf[end] & 0xc0) === 0x80) end--
  return buf.subarray(0, end)
}

export function createRedactor(initial = []) {
  const secrets = new Set()
  let compiled = null
  let dirty = true

  function add(secret) {
    if (typeof secret !== 'string') return
    const trimmed = secret.trim()
    if (trimmed.length < 4 || secrets.has(trimmed)) return
    secrets.add(trimmed)
    dirty = true
  }

  for (const item of initial) add(item)

  function getPattern() {
    if (!dirty) return compiled
    dirty = false
    if (secrets.size === 0) {
      compiled = null
      return null
    }
    const ordered = [...secrets].toSorted((a, b) => b.length - a.length)
    compiled = new RegExp(ordered.map(escapeRegExp).join('|'), 'g')
    return compiled
  }

  function redactDetails(value) {
    if (typeof value !== 'string') return { text: '', redacted: false, redactionCount: 0 }
    const pattern = getPattern()
    if (!pattern) return { text: value, redacted: false, redactionCount: 0 }
    pattern.lastIndex = 0
    let redactionCount = 0
    const text = value.replace(pattern, () => {
      redactionCount += 1
      return REDACTION_MARKER
    })
    return { text, redacted: redactionCount > 0, redactionCount }
  }

  return {
    add,
    redactDetails,
    redact: value => redactDetails(value).text,
  }
}

const redactorCache = new WeakMap()

export function redactWith(secrets, value) {
  if (typeof value !== 'string') return { text: '', redacted: false, redactionCount: 0 }
  if (secrets instanceof Set) {
    let entry = redactorCache.get(secrets)
    if (!entry || entry.size !== secrets.size) {
      entry = { size: secrets.size, redactor: createRedactor(secrets) }
      redactorCache.set(secrets, entry)
    }
    return entry.redactor.redactDetails(value)
  }
  return createRedactor(secrets || []).redactDetails(value)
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

  const backendRedactor = createRedactor([key])

  function text(value) {
    return backendRedactor.redact(value)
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
    const instRedactor = createRedactor([key])
    function redactDetails(value) {
      return instRedactor.redactDetails(value)
    }
    function redact(value) {
      return instRedactor.redact(value)
    }
    function openProcess(command, options) {
      if (instance.processRuntime?.processes !== 'shell') throw new Error('Unsupported process runtime')
      return instance.startProcess(command, options)
    }
    return {
      ...summary(instance),
      redact,
      addSecret(secret) {
        instRedactor.add(secret)
        backendRedactor.add(secret)
      },
      async read(path, options) {
        const maxBytes = Number.isInteger(options?.maxBytes) && options.maxBytes > 0 ? options.maxBytes : 0
        if (maxBytes > 0 && typeof instance.runCommand === 'function') {
          const readCap = maxBytes + 512
          const script = [
            'p=' + shellQuote(path),
            '[ -e "$p" ] || exit 44',
            '[ -f "$p" ] && [ -r "$p" ] || exit 45',
            'size=$(wc -c < "$p") || exit 46',
            'printf "%s\\n" "$size"',
            'head -c ' + readCap + ' "$p" | base64 | tr -d "\\r\\n"',
          ].join('\n')
          try {
            const { stdout, exitCode } = await instance.runCommand(script, { timeout: 15000 })
            if (exitCode === 44) throw Object.assign(new Error('ENOENT: no such file'), { code: 'ENOENT', status: 404 })
            if (exitCode === 0) {
              const nl = stdout.indexOf('\n')
              const sizeStr = (nl >= 0 ? stdout.slice(0, nl) : stdout).trim()
              const totalBytes = /^\d+$/.test(sizeStr) ? Number(sizeStr) : null
              if (totalBytes !== null) {
                const b64 = nl >= 0 ? stdout.slice(nl + 1).trim() : ''
                const buf = b64 ? Buffer.from(b64, 'base64') : Buffer.alloc(0)
                if (buf.includes(0)) {
                  return { text: '', bytes: totalBytes, truncated: false, binary: true, redacted: false, redactionCount: 0 }
                }
                const decoded = trimUtf8Buffer(buf, readCap).toString('utf8')
                const details = redactDetails(decoded)
                if (totalBytes <= maxBytes) {
                  return { ...details, bytes: Buffer.byteLength(details.text, 'utf8'), truncated: false, binary: false }
                }
                const cappedText = trimUtf8Buffer(Buffer.from(details.text, 'utf8'), maxBytes).toString('utf8')
                return { ...details, text: cappedText, bytes: totalBytes, truncated: true, binary: false }
              }
            }
          } catch (err) {
            if (err?.code === 'ENOENT' || err?.status === 404) throw err
          }
        }
        const raw = await instance.filesystem.readFile(path)
        if (maxBytes > 0 && typeof raw === 'string') {
          const totalBytes = Buffer.byteLength(raw, 'utf8')
          if (raw.includes('\0')) {
            return { text: '', bytes: totalBytes, truncated: false, binary: true, redacted: false, redactionCount: 0 }
          }
          if (totalBytes > maxBytes) {
            const prefix = trimUtf8Buffer(Buffer.from(raw, 'utf8'), maxBytes + 512).toString('utf8')
            const details = redactDetails(prefix)
            const cappedText = trimUtf8Buffer(Buffer.from(details.text, 'utf8'), maxBytes).toString('utf8')
            return { ...details, text: cappedText, bytes: totalBytes, truncated: true, binary: false }
          }
        }
        return redactDetails(raw)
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
      const rawSecrets = options === true
        ? ['DEEPSEEK_API_KEY']
        : (Array.isArray(options?.secrets) ? options.secrets : [])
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
