import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const BUNDLED_RANK = 600
const INDEX_TTL_MS = 5 * 60 * 1000
const FETCH_TIMEOUT_MS = 3500
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function stripFrontmatter(raw) {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(raw)
  return match ? raw.slice(match[0].length) : raw
}

function combineSignal(outer, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs)
  if (!outer) return timeout
  return typeof AbortSignal.any === 'function' ? AbortSignal.any([outer, timeout]) : outer
}

function createRemoteProvider(origin, control) {
  const cleanOrigin = origin.replace(/\/+$/, '')
  const indexUrl = `${cleanOrigin}/skills/index.json`
  let cached = null
  const bodyCache = new Map()

  async function fetchIndex(signal) {
    const now = Date.now()
    if (cached && now - cached.at < INDEX_TTL_MS) return cached
    const headers = {}
    if (cached?.etag) headers['if-none-match'] = cached.etag
    try {
      const res = await fetch(indexUrl, {
        headers,
        signal: combineSignal(signal ?? control.signal, FETCH_TIMEOUT_MS),
      })
      if (res.status === 304 && cached) {
        cached = { ...cached, at: now }
        return cached
      }
      if (!res.ok) return null
      const data = await res.json()
      if (!data || !Array.isArray(data.skills)) return null
      const candidates = []
      for (const item of data.skills) {
        if (!item || typeof item.name !== 'string' || !SKILL_NAME.test(item.name)) continue
        if (item.name === 'artifacts-dsh') continue
        const skillUrl = typeof item.url === 'string' && item.url.startsWith(cleanOrigin)
          ? item.url
          : `${cleanOrigin}/skills/${encodeURIComponent(item.name)}/SKILL.md`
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
          locator: { url: skillUrl, sha256: typeof item.sha256 === 'string' ? item.sha256 : '', references: refs },
        })
      }
      cached = { at: now, etag: res.headers.get('etag') || '', candidates }
      return cached
    } catch {
      return cached
    }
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
      if (!locator || typeof locator.url !== 'string') return undefined
      const cacheKey = `${locator.url}#${locator.sha256 || ''}`
      let body = bodyCache.get(cacheKey)
      if (body === undefined) {
        try {
          const res = await fetch(locator.url, {
            signal: combineSignal(options?.signal ?? control.signal, FETCH_TIMEOUT_MS),
          })
          if (!res.ok) return undefined
          body = stripFrontmatter(await res.text()).trim()
          bodyCache.set(cacheKey, body)
        } catch {
          return undefined
        }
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

export function registerSkills(ctx, origin) {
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
}
