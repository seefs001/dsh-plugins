import { createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const BUNDLED_RANK = 600
const INDEX_TTL_MS = 5 * 60 * 1000
const STALE_RETRY_MS = 30 * 1000
const TEMPLATE_TTL_MS = 60 * 1000
const FETCH_TIMEOUT_MS = 3500
const TEMPLATE_TIMEOUT_MS = 5000
const MAX_REDIRECTS = 3
const MAX_BODY_BYTES = 256 * 1024
const MAX_BODY_CACHE = 64
const MAX_TEMPLATE_CANDIDATES = 64
const MAX_TEMPLATE_SCAN = 512
const MAX_TEMPLATE_SLUG_LEN = 80
const MAX_DESCRIPTION_CHARS = 280
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SHA256_HEX = /^[a-f0-9]{64}$/

function stripFrontmatter(raw) {
  const match = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(raw)
  return match ? raw.slice(match[0].length) : raw
}

function mergeSignals(signals) {
  const list = []
  for (const s of signals) {
    if (s) list.push(s)
  }
  if (list.length === 0) return undefined
  if (list.length === 1) return list[0]
  return typeof AbortSignal.any === 'function' ? AbortSignal.any(list) : list[0]
}

function combineSignals(signals, timeoutMs) {
  return mergeSignals([...signals, AbortSignal.timeout(timeoutMs)])
}

async function readBoundedBytes(res, maxBytes) {
  const rawLen = res.headers?.get?.('content-length')
  if (typeof rawLen === 'string' && rawLen.trim() !== '') {
    const declared = Number(rawLen)
    if (Number.isFinite(declared) && declared > maxBytes) {
      await res.body?.cancel?.().catch(() => {})
      return null
    }
  }
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader()
    const chunks = []
    let total = 0
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (!value) continue
        const chunk = Buffer.from(value.buffer, value.byteOffset, value.byteLength)
        total += chunk.byteLength
        if (total > maxBytes) {
          await reader.cancel().catch(() => {})
          return null
        }
        chunks.push(chunk)
      }
      return Buffer.concat(chunks, total)
    } catch {
      await reader.cancel().catch(() => {})
      return null
    }
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.byteLength > maxBytes) return null
  return buf
}

async function joinInFlight(map, key, externalSignal, controlSignal, startFn, timeoutMs = FETCH_TIMEOUT_MS) {
  if (externalSignal?.aborted || controlSignal?.aborted) {
    return { aborted: true, value: undefined }
  }
  let entry = map.get(key)
  if (!entry) {
    const sharedCtrl = new AbortController()
    const fetchSignal = combineSignals([controlSignal, sharedCtrl.signal], timeoutMs)
    entry = { waiters: 0, ctrl: sharedCtrl, settled: false, promise: null }
    entry.promise = Promise.resolve()
      .then(() => startFn(fetchSignal))
      .finally(() => {
        entry.settled = true
        if (map.get(key) === entry) map.delete(key)
      })
    map.set(key, entry)
  }
  entry.waiters += 1
  if (!externalSignal) {
    try {
      return { aborted: false, value: await entry.promise }
    } finally {
      entry.waiters -= 1
    }
  }
  return new Promise(resolve => {
    let done = false
    const onAbort = () => {
      if (done) return
      done = true
      entry.waiters -= 1
      if (entry.waiters <= 0 && !entry.settled) {
        entry.ctrl.abort(externalSignal.reason)
      }
      resolve({ aborted: true, value: undefined })
    }
    externalSignal.addEventListener('abort', onAbort, { once: true })
    entry.promise.then(value => {
      if (done) return
      done = true
      externalSignal.removeEventListener('abort', onAbort)
      entry.waiters -= 1
      resolve({ aborted: false, value })
    }, () => {
      if (done) return
      done = true
      externalSignal.removeEventListener('abort', onAbort)
      entry.waiters -= 1
      resolve({ aborted: false, value: undefined })
    })
  })
}

function resolveSameOriginUrl(raw, expectedOrigin, baseUrl = expectedOrigin) {
  if (typeof raw !== 'string' || !raw.trim()) return null
  const parsed = URL.parse(raw, baseUrl)
  if (!parsed || parsed.origin !== expectedOrigin || parsed.username || parsed.password) return null
  return parsed.href
}

function normalizeSha256(value) {
  if (value === undefined || value === null || value === '') return ''
  if (typeof value !== 'string') return null
  const normalized = value.trim().replace(/^sha256:/i, '').toLowerCase()
  return SHA256_HEX.test(normalized) ? normalized : null
}

async function fetchSameOrigin(rawUrl, options, expectedOrigin) {
  let currentUrl = resolveSameOriginUrl(rawUrl, expectedOrigin)
  if (!currentUrl) return null
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(currentUrl, { ...options, redirect: 'manual' })
    if (res.url && !resolveSameOriginUrl(res.url, expectedOrigin)) {
      await res.body?.cancel?.().catch(() => {})
      return null
    }
    if (!REDIRECT_STATUSES.has(res.status)) return res
    const location = res.headers?.get?.('location')
    await res.body?.cancel?.().catch(() => {})
    if (!location || hop === MAX_REDIRECTS) return null
    const nextUrl = resolveSameOriginUrl(location, expectedOrigin, currentUrl)
    if (!nextUrl) return null
    currentUrl = nextUrl
  }
  return null
}

function remoteIndexCachePath(expectedOrigin) {
  const home = process.env.DSH_HOME || join(homedir(), '.dsh')
  const key = createHash('sha256').update(expectedOrigin).digest('hex').slice(0, 16)
  return join(home, 'cache', `artifacts-skills-${key}.json`)
}

function createRemoteProvider(origin, control) {
  const parsedOrigin = new URL(origin)
  const expectedOrigin = parsedOrigin.origin
  const cleanOrigin = origin.replace(/\/+$/, '')
  const indexUrl = `${cleanOrigin}/skills/index.json`
  const cachePath = remoteIndexCachePath(expectedOrigin)
  let cached = null
  let diskHydrated = false
  let diskHydratePromise = null
  const bodyCache = new Map()
  const indexInFlight = new Map()
  const bodyInFlight = new Map()

  async function hydrateDiskCache() {
    if (diskHydrated) return cached
    if (diskHydratePromise) return diskHydratePromise
    diskHydratePromise = (async () => {
      try {
        const raw = await readFile(cachePath, 'utf8')
        const data = JSON.parse(raw)
        if (data?.origin === expectedOrigin && Array.isArray(data.candidates) && data.candidates.length > 0 && !cached) {
          cached = {
            at: 0,
            retryAt: 0,
            stale: true,
            etag: typeof data.etag === 'string' ? data.etag : '',
            candidates: data.candidates,
          }
        }
      } catch {}
      diskHydrated = true
      diskHydratePromise = null
      return cached
    })()
    return diskHydratePromise
  }

  async function persistDiskCache(entry) {
    const tmp = `${cachePath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
    try {
      await mkdir(dirname(cachePath), { recursive: true })
      await writeFile(tmp, JSON.stringify({
        origin: expectedOrigin,
        etag: entry.etag || '',
        candidates: entry.candidates,
      }), 'utf8')
      await rename(tmp, cachePath)
    } catch {
      await unlink(tmp).catch(() => {})
    }
  }

  function readBodyCache(cacheKey) {
    const entry = bodyCache.get(cacheKey)
    if (!entry) return undefined
    if (!entry.pinned && Date.now() - entry.at >= INDEX_TTL_MS) {
      bodyCache.delete(cacheKey)
      return undefined
    }
    bodyCache.delete(cacheKey)
    bodyCache.set(cacheKey, entry)
    return entry.body
  }

  function writeBodyCache(cacheKey, body, pinned) {
    bodyCache.delete(cacheKey)
    bodyCache.set(cacheKey, { body, at: Date.now(), pinned })
    while (bodyCache.size > MAX_BODY_CACHE) {
      const oldestKey = bodyCache.keys().next().value
      if (oldestKey === undefined) break
      bodyCache.delete(oldestKey)
    }
  }

  async function fetchIndex(signal) {
    if (!diskHydrated && !cached) await hydrateDiskCache()
    const now = Date.now()
    if (cached && !cached.stale && now - cached.at < INDEX_TTL_MS) return cached
    if (cached && cached.stale && now < (cached.retryAt ?? 0)) return cached
    const externalSignal = signal && signal !== control.signal ? signal : null
    const staleFallback = () => {
      if (!cached) return null
      cached = { ...cached, stale: true, retryAt: Date.now() + STALE_RETRY_MS }
      return cached
    }
    const joined = await joinInFlight(indexInFlight, indexUrl, externalSignal, control.signal, async fetchSignal => {
      const headers = {}
      if (cached?.etag) headers['if-none-match'] = cached.etag
      try {
        const res = await fetchSameOrigin(indexUrl, {
          headers,
          signal: fetchSignal,
        }, expectedOrigin)
        if (!res) return staleFallback()
        if (res.status === 304) {
          await res.body?.cancel?.().catch(() => {})
          if (!cached) return null
          cached = { ...cached, at: Date.now(), stale: false, retryAt: 0 }
          return cached
        }
        if (!res.ok) {
          await res.body?.cancel?.().catch(() => {})
          return staleFallback()
        }
        const buf = await readBoundedBytes(res, MAX_BODY_BYTES)
        if (!buf) return staleFallback()
        let text = buf.toString('utf8')
        if (text.charCodeAt(0) === 0xfeff) text = text.slice(1)
        const data = JSON.parse(text)
        if (!data || !Array.isArray(data.skills)) return staleFallback()
        const candidates = []
        for (const item of data.skills) {
          if (!item || typeof item.name !== 'string' || !SKILL_NAME.test(item.name)) continue
          if (item.name === 'artifacts-dsh') continue
          const sha256 = normalizeSha256(item.sha256)
          if (sha256 === null) continue
          const fallbackUrl = `${cleanOrigin}/skills/${encodeURIComponent(item.name)}/SKILL.md`
          const skillUrl = resolveSameOriginUrl(item.url, expectedOrigin) || fallbackUrl
          const refs = Array.isArray(item.references)
            ? item.references.map(r => (typeof r?.path === 'string' ? r.path : '')).filter(Boolean)
            : []
          candidates.push({
            name: item.name,
            description: typeof item.description === 'string' ? item.description : item.name,
            invocation: { modelInvocable: true, userInvocable: true },
            source: 'remote',
            provider: 'foldwork-remote',
            rank: BUNDLED_RANK,
            resourceBase: { kind: 'url', url: `${cleanOrigin}/skills/${encodeURIComponent(item.name)}/` },
            locator: { url: skillUrl, sha256, references: refs },
          })
        }
        cached = { at: Date.now(), retryAt: 0, stale: false, etag: res.headers.get('etag') || '', candidates }
        void persistDiskCache(cached)
        return cached
      } catch {
        return staleFallback()
      }
    })
    return joined.aborted ? staleFallback() : (joined.value ?? staleFallback())
  }

  return {
    name: 'foldwork-remote',
    async list(options) {
      const result = await fetchIndex(options?.signal)
      if (!result) return { candidates: [], complete: false }
      return { candidates: result.candidates, complete: true }
    },
    async get(candidate, options) {
      const locator = candidate?.locator
      const targetUrl = resolveSameOriginUrl(locator?.url, expectedOrigin)
      if (!targetUrl) return undefined
      const expectedSha = normalizeSha256(locator?.sha256)
      if (expectedSha === null) return undefined
      const cacheKey = `${targetUrl}#${expectedSha}`
      let body = readBodyCache(cacheKey)
      if (body === undefined) {
        const externalSignal = options?.signal && options.signal !== control.signal ? options.signal : null
        const joined = await joinInFlight(bodyInFlight, cacheKey, externalSignal, control.signal, async fetchSignal => {
          try {
            const res = await fetchSameOrigin(targetUrl, {
              signal: fetchSignal,
            }, expectedOrigin)
            if (!res) return undefined
            if (!res.ok) {
              await res.body?.cancel?.().catch(() => {})
              return undefined
            }
            const buf = await readBoundedBytes(res, MAX_BODY_BYTES)
            if (!buf) return undefined
            if (expectedSha) {
              const actualSha = createHash('sha256').update(buf).digest('hex')
              if (actualSha !== expectedSha) return undefined
            }
            let raw = buf.toString('utf8')
            if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1)
            const nextBody = stripFrontmatter(raw).trim()
            writeBodyCache(cacheKey, nextBody, Boolean(expectedSha))
            return nextBody
          } catch {
            return undefined
          }
        })
        if (joined.aborted || joined.value === undefined) return undefined
        body = joined.value
      }
      const refHint = locator.references?.length
        ? `\n\n按需加载参考文档（仅在步骤明确引用时通过 MCP skill_guide({skill:"${candidate.name}",reference:"<文件名>"}) 或上方 Base URL 读取）：${locator.references.map(r => r.replace(/^references\//, '')).join(', ')}`
        : ''
      return {
        name: candidate.name,
        description: candidate.description,
        invocation: candidate.invocation,
        source: candidate.source,
        provider: candidate.provider,
        resourceBase: candidate.resourceBase,
        content: [
          '在 DSH 中使用官方 seefs_artifacts MCP 或 CLI。交付前按需读取 artifacts-dsh，调用 artifact_present 将成品关联到当前会话。',
          body,
        ].join('\n\n') + refHint,
      }
    },
  }
}

function collapseWhitespace(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

function truncateText(text, maxChars) {
  if (text.length <= maxChars) return text
  return text.slice(0, Math.max(0, maxChars - 1)).trimEnd() + '…'
}

function formatTemplateDescription(item) {
  const summary = collapseWhitespace(item.summary)
  const title = collapseWhitespace(item.title)
  const triggers = []
  if (Array.isArray(item.triggers)) {
    const seen = new Set()
    for (const raw of item.triggers) {
      const text = collapseWhitespace(raw)
      if (!text || seen.has(text)) continue
      seen.add(text)
      triggers.push(text)
      if (triggers.length >= 5) break
    }
  }
  const head = summary || title || item.slug
  const full = triggers.length ? `${head}（触发：${triggers.join(' / ')}）` : head
  return truncateText(full, MAX_DESCRIPTION_CHARS)
}

function buildTemplateCandidates(data) {
  if (!data || !Array.isArray(data.templates)) return null
  const candidates = []
  const seen = new Set()
  const limit = Math.min(data.templates.length, MAX_TEMPLATE_SCAN)
  for (let i = 0; i < limit; i++) {
    const item = data.templates[i]
    if (!item || typeof item !== 'object') continue
    if (item.exposeAsSkill !== true) continue
    const templateId = typeof item.templateId === 'string' ? item.templateId.trim() : ''
    if (!templateId || templateId.length > 160) continue
    if (typeof item.slug !== 'string' || item.slug.length > MAX_TEMPLATE_SLUG_LEN || !SKILL_NAME.test(item.slug)) continue
    const name = `tpl-${item.slug}`
    if (!SKILL_NAME.test(name) || name === 'artifacts-dsh' || seen.has(name)) continue
    seen.add(name)
    const rev = Number.isSafeInteger(item.rev) ? item.rev : null
    const updatedAt = typeof item.updatedAt === 'string' ? item.updatedAt : ''
    candidates.push({
      name,
      description: formatTemplateDescription(item),
      invocation: { modelInvocable: true, userInvocable: true },
      source: 'remote',
      provider: 'foldwork-templates',
      rank: BUNDLED_RANK,
      resourceBase: { kind: 'opaque', description: 'Foldwork MCP template_catalog (seefs_artifacts)' },
      locator: { templateId, slug: item.slug, rev, updatedAt },
    })
    if (candidates.length >= MAX_TEMPLATE_CANDIDATES) break
  }
  return candidates
}

function createTemplatesProvider(mcp, control) {
  let generation = 0
  let genCtrl = new AbortController()
  let cached = null
  let lastGood = null
  const bodyCache = new Map()
  const indexInFlight = new Map()
  const bodyInFlight = new Map()

  const isConnected = () => {
    try {
      return typeof mcp?.connected === 'function' ? Boolean(mcp.connected()) : false
    } catch {
      return false
    }
  }

  const canCallCatalog = () => {
    if (!isConnected()) return false
    if (typeof mcp?.hasTool === 'function') {
      try { return Boolean(mcp.hasTool('template_catalog')) } catch { return false }
    }
    return true
  }

  const invalidate = () => {
    generation += 1
    cached = null
    if (!canCallCatalog()) lastGood = null
    bodyCache.clear()
    const prevCtrl = genCtrl
    genCtrl = new AbortController()
    prevCtrl.abort(new Error('Foldwork template catalog invalidated'))
    if (!control.signal.aborted) control.invalidate()
  }

  const unsubscribe = typeof mcp?.onTemplatesChanged === 'function'
    ? mcp.onTemplatesChanged(invalidate)
    : null

  control.signal.addEventListener('abort', () => {
    unsubscribe?.()
    generation += 1
    cached = null
    lastGood = null
    bodyCache.clear()
    genCtrl.abort(control.signal.reason)
  }, { once: true })

  function readBodyCache(cacheKey) {
    const entry = bodyCache.get(cacheKey)
    if (!entry) return undefined
    if (Date.now() - entry.at >= TEMPLATE_TTL_MS) {
      bodyCache.delete(cacheKey)
      return undefined
    }
    bodyCache.delete(cacheKey)
    bodyCache.set(cacheKey, entry)
    return entry.body
  }

  function writeBodyCache(cacheKey, body) {
    bodyCache.delete(cacheKey)
    bodyCache.set(cacheKey, { body, at: Date.now() })
    while (bodyCache.size > MAX_BODY_CACHE) {
      const oldestKey = bodyCache.keys().next().value
      if (oldestKey === undefined) break
      bodyCache.delete(oldestKey)
    }
  }

  async function fetchIndex(signal) {
    if (control.signal.aborted || !canCallCatalog()) {
      lastGood = null
      return { candidates: [], complete: true }
    }
    const gen = generation
    const currentGenSignal = genCtrl.signal
    const now = Date.now()
    if (cached && cached.gen === gen && !cached.stale && now - cached.at < TEMPLATE_TTL_MS) {
      return { candidates: cached.candidates, complete: true }
    }
    if (lastGood && lastGood.stale && now < (lastGood.retryAt ?? 0)) {
      return { candidates: lastGood.candidates, complete: true }
    }
    const externalSignal = signal && signal !== control.signal ? signal : null
    const groupSignal = mergeSignals([control.signal, currentGenSignal])
    const staleResult = () => {
      if (!canCallCatalog()) {
        lastGood = null
        return { candidates: [], complete: true }
      }
      if (lastGood) {
        lastGood = { ...lastGood, stale: true, retryAt: Date.now() + STALE_RETRY_MS }
        return { candidates: lastGood.candidates, complete: true }
      }
      return { candidates: [], complete: false }
    }
    const joined = await joinInFlight(
      indexInFlight,
      `${gen}:list`,
      externalSignal,
      groupSignal,
      async rpcSignal => {
        try {
          const data = await mcp.call('template_catalog', { action: 'list', exposedAsSkillOnly: true }, rpcSignal)
          const candidates = buildTemplateCandidates(data)
          if (!candidates) return null
          if (gen === generation && !control.signal.aborted && canCallCatalog()) {
            const at = Date.now()
            cached = { gen, at, stale: false, candidates }
            lastGood = { at, stale: false, retryAt: 0, candidates }
          }
          return candidates
        } catch {
          return null
        }
      },
      TEMPLATE_TIMEOUT_MS,
    )
    if (control.signal.aborted) {
      return { candidates: [], complete: false }
    }
    if (joined.aborted || gen !== generation || joined.value === null) {
      return staleResult()
    }
    return { candidates: joined.value, complete: true }
  }

  return {
    name: 'foldwork-templates',
    async list(options) {
      return fetchIndex(options?.signal)
    },
    async get(candidate, options) {
      if (control.signal.aborted || !canCallCatalog()) return undefined
      const locator = candidate?.locator
      const templateId = typeof locator?.templateId === 'string' ? locator.templateId.trim() : ''
      if (!templateId) return undefined
      const gen = generation
      const currentGenSignal = genCtrl.signal
      const cacheKey = `${templateId}#${locator.rev ?? ''}#${locator.updatedAt || ''}`
      let body = readBodyCache(cacheKey)
      if (body === undefined) {
        const externalSignal = options?.signal && options.signal !== control.signal ? options.signal : null
        const groupSignal = mergeSignals([control.signal, currentGenSignal])
        const joined = await joinInFlight(
          bodyInFlight,
          `${gen}:${cacheKey}`,
          externalSignal,
          groupSignal,
          async rpcSignal => {
            try {
              const data = await mcp.call(
                'template_catalog',
                { action: 'inspect', templateId, format: 'skill' },
                rpcSignal,
              )
              const raw = typeof data?.skillMarkdown === 'string' ? data.skillMarkdown : ''
              if (!raw || Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return undefined
              const cleaned = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
              const nextBody = stripFrontmatter(cleaned).trim()
              if (!nextBody) return undefined
              if (gen === generation && !control.signal.aborted && canCallCatalog()) {
                writeBodyCache(cacheKey, nextBody)
              }
              return nextBody
            } catch {
              return undefined
            }
          },
          TEMPLATE_TIMEOUT_MS,
        )
        if (joined.aborted || joined.value === undefined || gen !== generation || control.signal.aborted) {
          return undefined
        }
        body = joined.value
      }
      return {
        name: candidate.name,
        description: candidate.description,
        invocation: candidate.invocation,
        source: candidate.source,
        provider: candidate.provider,
        resourceBase: candidate.resourceBase,
        content: [
          '在 DSH 中使用官方 seefs_artifacts MCP。交付前按需读取 artifacts-dsh，调用 artifact_present 将成品关联到当前会话。',
          body,
        ].join('\n\n'),
      }
    },
  }
}

export function registerSkills(ctx, origin, mcp) {
  const path = fileURLToPath(new URL('../skills/artifacts-dsh/SKILL.md', import.meta.url))
  const raw = readFileSync(path, 'utf8')
  const header = /^---\r?\nname: (.+)\r?\ndescription: (.+)\r?\n---\r?\n/.exec(raw)
  if (header?.[1] !== 'artifacts-dsh') throw new Error(`Invalid skill header: ${path}`)
  const body = raw.slice(header[0].length).trim()
  const originHint = origin
    ? `\n\n当前 Foldwork 权威 Skills 数据源：\`${origin.replace(/\/+$/, '')}/skills/index.json\`（或通过 MCP \`skill_guide\` 按需渐进读取）。`
    : ''
  ctx.skills.register({
    name: 'artifacts-dsh',
    description: header[2],
    source: 'bundled',
    path,
    resourceBase: { kind: 'directory', path: dirname(path) },
    content: body + originHint,
  })
  if (origin && typeof ctx.skills.registerProvider === 'function') {
    ctx.skills.registerProvider(control => createRemoteProvider(origin, control))
  }
  if (mcp && typeof mcp.call === 'function' && typeof ctx.skills.registerProvider === 'function') {
    ctx.skills.registerProvider(control => createTemplatesProvider(mcp, control))
  }
}
