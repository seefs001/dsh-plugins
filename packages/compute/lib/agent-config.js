import { readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { localModel } from './local-model.js'
import { InputError, requireInput } from './workspace.js'

export const ENV_NAME_RE = /^[A-Z_][A-Z0-9_]*$/
export const AUTH_MODES = ['vault', 'local', 'custom', 'none']
export const COMMON_PATCH_IDS = ['compaction-basic', 'llm-retry', 'system-prompt']
export const MAX_VAULT_SECRETS = 100
export const MAX_AGENTS_MD_BYTES = 64 * 1024
export const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com'
export const DEFAULT_DEEPSEEK_MODEL = 'deepseek-flash'

const PROVIDER_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/
const MODEL_ID_RE = /^[^\0\r\n]{1,200}$/
const EFFORT_RE = /^[A-Za-z0-9._-]{1,64}$/
const MAX_URL_BYTES = 1024
const MAX_KEY_BYTES = 4096

export const DEFAULT_PREFS = {
  version: 1,
  provider: '',
  model: '',
  reasoningEffort: '',
  baseURLOverrides: {},
  authMode: 'vault',
  vaultSecrets: [],
  syncCommonConfig: true,
  syncAgentsMd: false,
}

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value)

export function isValidEnvName(value) {
  return typeof value === 'string' && ENV_NAME_RE.test(value)
}

export function isLoopbackUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false
  try {
    const host = new URL(value.trim()).hostname.toLowerCase()
    if (!host) return false
    if (host === 'localhost' || host === '::1' || host === '[::1]' || host === '0.0.0.0') return true
    if (host.endsWith('.localhost')) return true
    if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true
    return false
  } catch {
    return false
  }
}

export function validateBaseURL(value) {
  if (value === undefined || value === null) return ''
  requireInput(typeof value === 'string', 'baseURL 须为字符串。')
  const trimmed = value.trim()
  if (!trimmed) return ''
  requireInput(Buffer.byteLength(trimmed, 'utf8') <= MAX_URL_BYTES && !/[\0\r\n\s]/.test(trimmed), 'baseURL 格式无效或过长。')
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new InputError('baseURL 须为有效的 http:// 或 https:// 地址。')
  }
  requireInput(parsed.protocol === 'http:' || parsed.protocol === 'https:', 'baseURL 仅支持 http:// 或 https:// 协议。')
  return trimmed
}

export function normalizeVaultSecrets(raw) {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(/[\s,]+/).filter(Boolean)
      : []
  const out = []
  const seen = new Set()
  for (const item of list) {
    requireInput(typeof item === 'string', '组织密钥名称须为字符串。')
    const name = item.trim()
    if (!name) continue
    requireInput(ENV_NAME_RE.test(name), '无效的环境变量密钥名：' + name)
    if (seen.has(name)) continue
    seen.add(name)
    out.push(name)
    requireInput(out.length <= MAX_VAULT_SECRETS, '最多注入 100 个组织密钥。')
  }
  return out
}

export function normalizePrefs(raw) {
  if (!isRecord(raw)) return { ...DEFAULT_PREFS, baseURLOverrides: {}, vaultSecrets: [] }
  const overrides = {}
  if (isRecord(raw.baseURLOverrides)) {
    for (const [key, value] of Object.entries(raw.baseURLOverrides)) {
      if (!PROVIDER_ID_RE.test(key) || typeof value !== 'string') continue
      const trimmed = value.trim()
      if (!trimmed || Buffer.byteLength(trimmed, 'utf8') > MAX_URL_BYTES) continue
      try {
        const parsed = new URL(trimmed)
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') overrides[key] = trimmed
      } catch {}
    }
  }
  const vaultSecrets = []
  if (Array.isArray(raw.vaultSecrets)) {
    const seen = new Set()
    for (const item of raw.vaultSecrets) {
      if (!isValidEnvName(item) || seen.has(item)) continue
      seen.add(item)
      vaultSecrets.push(item)
      if (vaultSecrets.length >= MAX_VAULT_SECRETS) break
    }
  }
  const authMode = AUTH_MODES.includes(raw.authMode) && raw.authMode !== 'custom' ? raw.authMode : 'vault'
  return {
    version: 1,
    provider: typeof raw.provider === 'string' && PROVIDER_ID_RE.test(raw.provider) ? raw.provider : '',
    model: typeof raw.model === 'string' && MODEL_ID_RE.test(raw.model) ? raw.model.trim() : '',
    reasoningEffort: typeof raw.reasoningEffort === 'string' && EFFORT_RE.test(raw.reasoningEffort) ? raw.reasoningEffort : '',
    baseURLOverrides: overrides,
    authMode,
    vaultSecrets,
    syncCommonConfig: typeof raw.syncCommonConfig === 'boolean' ? raw.syncCommonConfig : true,
    syncAgentsMd: typeof raw.syncAgentsMd === 'boolean' ? raw.syncAgentsMd : false,
  }
}

const PREFS_SCHEMA = {
  parse: normalizePrefs,
  safeParse(value) {
    try { return { success: true, data: normalizePrefs(value) } } catch (error) { return { success: false, error } }
  },
}

export const DOMAIN_SPEC = {
  name: 'compute_agent_prefs',
  version: 1,
  global: { schema: PREFS_SCHEMA, initial: DEFAULT_PREFS },
  tables: {},
}

export function createAgentPrefsStore(ctx) {
  let memory = normalizePrefs(DEFAULT_PREFS)
  let domainRef = null
  let tail = Promise.resolve()

  async function openDomain(storageDomain) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await storageDomain.open(DOMAIN_SPEC)
      } catch (error) {
        if (error?.code !== 'already-open' || attempt >= 20) throw error
        await new Promise(resolve => setTimeout(resolve, 250))
      }
    }
  }

  ctx.inject(['storageDomain'], scope => {
    let closed = false
    const ready = openDomain(scope.storageDomain).then(domain => {
      if (closed) {
        void domain.close().catch(() => {})
        return null
      }
      domainRef = domain
      memory = normalizePrefs(domain.global.get())
      return domain
    }).catch(() => null)

    scope.effect(() => async () => {
      closed = true
      await tail
      const domain = await ready
      if (domainRef === domain) domainRef = null
      await domain?.close().catch(() => {})
    }, 'compute: agent prefs storage')
  })

  return {
    get() {
      const current = domainRef ? domainRef.global.get() : memory
      return normalizePrefs(current)
    },
    save(partial) {
      const run = tail.then(async () => {
        const current = domainRef ? normalizePrefs(domainRef.global.get()) : memory
        const nextOverrides = { ...current.baseURLOverrides }
        if (isRecord(partial?.baseURLOverrides)) {
          for (const [k, v] of Object.entries(partial.baseURLOverrides)) {
            if (!PROVIDER_ID_RE.test(k)) continue
            if (typeof v === 'string' && v.trim()) nextOverrides[k] = v.trim()
            else delete nextOverrides[k]
          }
        }
        const merged = normalizePrefs({
          ...current,
          ...partial,
          baseURLOverrides: nextOverrides,
        })
        memory = merged
        if (domainRef) {
          try { await domainRef.global.set(merged) } catch {}
        }
        return merged
      })
      tail = run.catch(() => {})
      return run
    },
  }
}

function unwrapVolatile(value) {
  if (value && typeof value === 'object' && typeof value.get === 'function' && Object.keys(value).length === 0) {
    try { return value.get() } catch { return undefined }
  }
  return value
}

export function sanitizePlain(value, depth = 0, ancestors = new WeakSet(), memo = new WeakMap()) {
  if (depth > 16) return undefined
  const unwrapped = unwrapVolatile(value)
  if (unwrapped === null || unwrapped === undefined) return unwrapped
  if (typeof unwrapped === 'boolean' || typeof unwrapped === 'string') return unwrapped
  if (typeof unwrapped === 'number') return Number.isFinite(unwrapped) ? unwrapped : undefined
  if (typeof unwrapped !== 'object') return undefined
  if (ancestors.has(unwrapped)) return undefined
  if (memo.has(unwrapped)) return memo.get(unwrapped)
  ancestors.add(unwrapped)
  try {
    if (Array.isArray(unwrapped)) {
      const arr = []
      for (const item of unwrapped) {
        const clean = sanitizePlain(item, depth + 1, ancestors, memo)
        if (clean !== undefined) arr.push(clean)
      }
      memo.set(unwrapped, arr)
      return arr
    }
    const out = {}
    for (const [k, v] of Object.entries(unwrapped)) {
      if (typeof v === 'function' || typeof v === 'symbol') continue
      const clean = sanitizePlain(v, depth + 1, ancestors, memo)
      if (clean !== undefined) out[k] = clean
    }
    memo.set(unwrapped, out)
    return out
  } finally {
    ancestors.delete(unwrapped)
  }
}

const SIMPLE_YAML_KEY = /^[A-Za-z0-9_-]+$/

function yamlKey(key) {
  return SIMPLE_YAML_KEY.test(key) ? key : JSON.stringify(key)
}

function serializeYamlValue(value, indent) {
  const pad = ' '.repeat(indent)
  if (value === null) return 'null'
  if (typeof value === 'boolean' || typeof value === 'number') return String(value)
  if (typeof value === 'string') return JSON.stringify(value)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return value.map(item => {
      if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
        const entries = Object.entries(item)
        if (entries.length === 0) return pad + '- {}'
        const [firstKey, firstVal] = entries[0]
        const firstRendered = formatObjectPair(firstKey, firstVal, indent + 2)
        const rest = entries.slice(1).map(([k, v]) => ' '.repeat(indent + 2) + formatObjectPair(k, v, indent + 2))
        return [pad + '- ' + firstRendered, ...rest].join('\n')
      }
      if (Array.isArray(item) && item.length > 0) {
        return pad + '-\n' + serializeYamlValue(item, indent + 2)
      }
      return pad + '- ' + serializeYamlValue(item, indent + 2)
    }).join('\n')
  }
  const entries = Object.entries(value)
  if (entries.length === 0) return '{}'
  return entries.map(([k, v]) => pad + formatObjectPair(k, v, indent)).join('\n')
}

function formatObjectPair(key, value, indent) {
  const k = yamlKey(key)
  if (value !== null && typeof value === 'object') {
    if (Array.isArray(value)) {
      if (value.length === 0) return k + ': []'
      return k + ':\n' + serializeYamlValue(value, indent + 2)
    }
    if (Object.keys(value).length === 0) return k + ': {}'
    return k + ':\n' + serializeYamlValue(value, indent + 2)
  }
  return k + ': ' + serializeYamlValue(value, indent)
}

export function serializePatchYaml(entries) {
  const clean = sanitizePlain(entries)
  if (!Array.isArray(clean) || clean.length === 0) return '[]\n'
  return serializeYamlValue(clean, 0) + '\n'
}

function parseModelsFromProfile(rawModels) {
  if (!Array.isArray(rawModels)) return []
  const out = []
  const seen = new Set()
  for (const item of rawModels) {
    if (!isRecord(item) || typeof item.id !== 'string' || !item.id.trim()) continue
    const id = item.id.trim()
    if (seen.has(id)) continue
    seen.add(id)
    const efforts = isRecord(item.reasoningEfforts)
      ? Object.keys(item.reasoningEfforts).filter(k => EFFORT_RE.test(k))
      : []
    out.push({
      id,
      name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : id,
      reasoningEfforts: efforts,
    })
  }
  return out
}

function resolveDshHome(ctx) {
  const fromProfile = ctx.get('profileContext')?.home
  if (typeof fromProfile === 'string' && fromProfile.trim()) return fromProfile.trim()
  const fromEnv = process.env.DSH_HOME
  if (typeof fromEnv === 'string' && fromEnv.trim()) return fromEnv.trim()
  return join(homedir(), '.dsh')
}

function extractEntryMap(ctx) {
  const map = new Map()
  const editor = ctx.get('configEditor')
  const entries = typeof editor?.entries === 'function' ? editor.entries() : []
  for (const entry of entries) {
    const id = entry?.options?.id
    if (typeof id !== 'string' || !id || entry.options?.disabled) continue
    const raw = entry.options?.config ?? entry.fiber?.effectiveConfig
    const clean = sanitizePlain(raw)
    if (isRecord(clean)) map.set(id, clean)
  }
  return map
}

function defaultModelFromHost(ctx, entryMap) {
  const svc = ctx.get('agentDefaultModel')
  if (typeof svc?.currentSelection === 'function') {
    try {
      const sel = svc.currentSelection()
      if (sel?.provider && sel?.model) {
        return {
          provider: sel.provider,
          model: sel.model,
          ...(sel.reasoningEffort ? { reasoningEffort: sel.reasoningEffort } : {}),
        }
      }
    } catch {}
  }
  const fromEntry = entryMap.get('agent-default-model')
  if (typeof fromEntry?.provider === 'string' && typeof fromEntry?.model === 'string') {
    return {
      provider: fromEntry.provider,
      model: fromEntry.model,
      ...(typeof fromEntry.reasoningEffort === 'string' && fromEntry.reasoningEffort ? { reasoningEffort: fromEntry.reasoningEffort } : {}),
    }
  }
  return { provider: 'deepseek-official', model: DEFAULT_DEEPSEEK_MODEL }
}

export async function collectLocalAgentCatalog(ctx, session, resolveKey, savedPrefsInput) {
  const savedPrefs = normalizePrefs(savedPrefsInput)
  const dshHome = resolveDshHome(ctx)
  const entryMap = extractEntryMap(ctx)
  const llm = ctx.get('llm')

  const configurableById = new Map()
  try {
    const listed = llm?.listConfigurableProviders?.() ?? []
    for (const item of listed) {
      if (typeof item?.provider === 'string') configurableById.set(item.provider, item)
    }
  } catch {}

  const providers = []
  const providerConfigs = new Map()
  const seenIds = new Set()

  const piAiEntry = entryMap.get('llm-pi-ai')
  const piAiProviders = isRecord(piAiEntry?.providers) ? piAiEntry.providers : {}

  const pendingDiscovery = []

  for (const [id, rawCfg] of Object.entries(piAiProviders)) {
    if (!PROVIDER_ID_RE.test(id) || id.startsWith('acp-') || !isRecord(rawCfg)) continue
    seenIds.add(id)
    const cfg = sanitizePlain(rawCfg) || {}
    const meta = configurableById.get(id)
    const baseURL = typeof cfg.baseURL === 'string' && cfg.baseURL.trim()
      ? cfg.baseURL.trim()
      : (typeof meta?.defaultBaseURL === 'string' ? meta.defaultBaseURL.trim() : '')
    const apiKeyEnv = isValidEnvName(cfg.apiKeyEnv)
      ? cfg.apiKeyEnv
      : (Array.isArray(meta?.nativeAuth?.env) ? meta.nativeAuth.env.find(isValidEnvName) ?? '' : '')
    const models = parseModelsFromProfile(cfg.models)
    const overrideBaseURL = savedPrefs.baseURLOverrides[id] || ''
    const effectiveBaseURL = overrideBaseURL || baseURL
    providerConfigs.set(id, { kind: 'pi-ai', config: cfg, defaultBaseURL: baseURL, defaultApiKeyEnv: apiKeyEnv })
    const entry = {
      id,
      displayName: typeof cfg.displayName === 'string' && cfg.displayName.trim() ? cfg.displayName.trim() : (meta?.displayName || id),
      kind: 'pi-ai',
      api: typeof cfg.api === 'string' ? cfg.api : '',
      baseURL,
      overrideBaseURL,
      effectiveBaseURL,
      loopback: isLoopbackUrl(effectiveBaseURL),
      sourceLoopback: isLoopbackUrl(baseURL),
      apiKeyEnv,
      models,
    }
    if (models.length === 0 && typeof llm?.listModels === 'function') {
      pendingDiscovery.push({ entry, id, limit: 60, reasoningEfforts: [] })
    }
    providers.push(entry)
  }

  if (!seenIds.has('deepseek-official')) {
    const dsCfg = entryMap.get('llm-deepseek') ?? {}
    const dsBaseURL = typeof dsCfg.baseURL === 'string' && dsCfg.baseURL.trim()
      ? dsCfg.baseURL.trim()
      : (process.env.DEEPSEEK_BASE_URL?.trim() || DEFAULT_DEEPSEEK_BASE_URL)
    const dsKeyEnv = isValidEnvName(dsCfg.apiKeyEnv) ? dsCfg.apiKeyEnv : 'DEEPSEEK_API_KEY'
    const dsModels = parseModelsFromProfile(dsCfg.models)
    const overrideBaseURL = savedPrefs.baseURLOverrides['deepseek-official'] || ''
    const effectiveBaseURL = overrideBaseURL || dsBaseURL
    providerConfigs.set('deepseek-official', { kind: 'deepseek', config: dsCfg, defaultBaseURL: dsBaseURL, defaultApiKeyEnv: dsKeyEnv })
    const dsEntry = {
      id: 'deepseek-official',
      displayName: 'DeepSeek',
      kind: 'deepseek',
      api: 'deepseek-messages',
      baseURL: dsBaseURL,
      overrideBaseURL,
      effectiveBaseURL,
      loopback: isLoopbackUrl(effectiveBaseURL),
      sourceLoopback: isLoopbackUrl(dsBaseURL),
      apiKeyEnv: dsKeyEnv,
      models: dsModels,
    }
    if (dsModels.length === 0 && typeof llm?.listModels === 'function') {
      pendingDiscovery.push({
        entry: dsEntry,
        id: 'deepseek-official',
        limit: 30,
        reasoningEfforts: ['off', 'low', 'high', 'max'],
        fallback: [{ id: DEFAULT_DEEPSEEK_MODEL, name: 'DeepSeek Flash', reasoningEfforts: ['off', 'low', 'high', 'max'] }],
      })
    } else if (dsModels.length === 0) {
      dsEntry.models = [{ id: DEFAULT_DEEPSEEK_MODEL, name: 'DeepSeek Flash', reasoningEfforts: ['off', 'low', 'high', 'max'] }]
    }
    providers.push(dsEntry)
  }

  if (pendingDiscovery.length > 0) {
    const discoveredList = await Promise.allSettled(pendingDiscovery.map(item => llm.listModels(item.id)))
    for (let i = 0; i < pendingDiscovery.length; i++) {
      const item = pendingDiscovery[i]
      const res = discoveredList[i]
      if (res.status === 'fulfilled' && Array.isArray(res.value)) {
        const mapped = res.value
          .filter(m => typeof m?.id === 'string' && m.id.trim())
          .slice(0, item.limit)
          .map(m => ({
            id: m.id.trim(),
            name: typeof m.name === 'string' && m.name.trim() ? m.name.trim() : m.id.trim(),
            reasoningEfforts: [...item.reasoningEfforts],
          }))
        if (mapped.length > 0) item.entry.models = mapped
      }
      if (item.entry.models.length === 0 && item.fallback) {
        item.entry.models = item.fallback
      }
    }
  }

  const keyEnvSet = new Set(providers.map(p => p.apiKeyEnv).filter(isValidEnvName))
  const localKeyStatus = {}
  await Promise.all([...keyEnvSet].map(async envName => {
    try {
      const val = await resolveKey(envName)
      localKeyStatus[envName] = Boolean(typeof val === 'string' && val.trim())
    } catch {
      localKeyStatus[envName] = false
    }
  }))

  for (const item of providers) {
    item.hasLocalKey = item.apiKeyEnv ? Boolean(localKeyStatus[item.apiKeyEnv]) : false
  }

  const commonPatches = []
  for (const id of COMMON_PATCH_IDS) {
    const cfg = entryMap.get(id)
    if (cfg && Object.keys(cfg).length > 0) commonPatches.push({ id, config: cfg })
  }

  let hasAgentsMd = false
  let agentsMdBytes = 0
  try {
    const info = await stat(join(dshHome, 'AGENTS.md'))
    if (info.isFile() && info.size > 0) {
      hasAgentsMd = true
      agentsMdBytes = info.size
    }
  } catch {}

  const sessionSel = session ? localModel(ctx, session) : undefined
  const hostDefault = defaultModelFromHost(ctx, entryMap)
  const providerIds = new Set(providers.map(p => p.id))

  let recommended
  if (savedPrefs.provider && providerIds.has(savedPrefs.provider) && savedPrefs.model) {
    recommended = {
      provider: savedPrefs.provider,
      model: savedPrefs.model,
      reasoningEffort: savedPrefs.reasoningEffort || '',
    }
  } else if (sessionSel?.provider && providerIds.has(sessionSel.provider)) {
    recommended = {
      provider: sessionSel.provider,
      model: sessionSel.model,
      reasoningEffort: sessionSel.reasoningEffort || '',
    }
  } else if (providerIds.has(hostDefault.provider)) {
    recommended = {
      provider: hostDefault.provider,
      model: hostDefault.model,
      reasoningEffort: hostDefault.reasoningEffort || '',
    }
  } else {
    const first = providers[0]
    recommended = {
      provider: first?.id || 'deepseek-official',
      model: first?.models?.[0]?.id || DEFAULT_DEEPSEEK_MODEL,
      reasoningEffort: '',
    }
  }

  return {
    catalog: {
      providers,
      commonConfigIds: commonPatches.map(p => p.id),
      hasAgentsMd,
      agentsMdBytes,
      agentsMdTruncated: agentsMdBytes > MAX_AGENTS_MD_BYTES,
      recommended,
      savedPrefs,
    },
    internal: {
      providerConfigs,
      commonPatches,
      dshHome,
    },
  }
}

function truncateUtf8Bytes(text, maxBytes) {
  const buf = Buffer.from(text, 'utf8')
  if (buf.length <= maxBytes) return text
  let end = maxBytes
  while (end > 0 && (buf[end] & 0xc0) === 0x80) end--
  return buf.subarray(0, end).toString('utf8')
}

export async function buildAgentSyncPlan(rawInput, { catalog, internal, backend, resolveKey, forCreate }) {
  requireInput(isRecord(rawInput), '云端智能体配置格式无效。')
  const providerId = typeof rawInput.provider === 'string' && rawInput.provider.trim()
    ? rawInput.provider.trim()
    : catalog.recommended.provider
  requireInput(PROVIDER_ID_RE.test(providerId), '无效的 provider 名称。')

  const providerEntry = catalog.providers.find(p => p.id === providerId)
  const internalProvider = internal.providerConfigs.get(providerId)
  requireInput(providerEntry && internalProvider, '在本机 DSH 配置中找不到 provider：' + providerId)

  const modelId = typeof rawInput.model === 'string' && rawInput.model.trim()
    ? rawInput.model.trim()
    : (providerEntry.models[0]?.id || catalog.recommended.model)
  requireInput(typeof modelId === 'string' && MODEL_ID_RE.test(modelId), '请指定有效的模型 ID。')

  const reasoningEffort = typeof rawInput.reasoningEffort === 'string' ? rawInput.reasoningEffort.trim() : ''
  if (reasoningEffort) requireInput(EFFORT_RE.test(reasoningEffort), '无效的推理强度参数。')

  const overrideBaseURL = validateBaseURL(rawInput.baseURL)
  const effectiveBaseURL = overrideBaseURL || providerEntry.baseURL || ''
  if (effectiveBaseURL && isLoopbackUrl(effectiveBaseURL) && !rawInput.allowLoopback) {
    throw new InputError('检测到本机回环地址 (' + effectiveBaseURL + ')，云主机无法直连。请改为公网可达的 baseURL，或开启允许回环地址。')
  }

  const rawEnv = typeof rawInput.apiKeyEnv === 'string' ? rawInput.apiKeyEnv.trim() : ''
  const effectiveApiKeyEnv = rawEnv || providerEntry.apiKeyEnv || (internalProvider.kind === 'deepseek' ? 'DEEPSEEK_API_KEY' : '')
  if (effectiveApiKeyEnv) requireInput(isValidEnvName(effectiveApiKeyEnv), '无效的环境变量名：' + effectiveApiKeyEnv)

  const authMode = AUTH_MODES.includes(rawInput.authMode) ? rawInput.authMode : 'none'
  let vaultSecrets = []
  const envEntries = {}
  let clearEnvFile = false

  if (authMode === 'vault') {
    if (forCreate) {
      requireInput(backend === 'router', 'Agent37 直连不支持 ComputeSDK 组织密钥库，请改用同步本机凭据或云端专用 Key。')
    }
    const requested = rawInput.vaultSecrets !== undefined ? rawInput.vaultSecrets : (effectiveApiKeyEnv ? [effectiveApiKeyEnv] : [])
    vaultSecrets = normalizeVaultSecrets(requested)
    requireInput(vaultSecrets.length > 0, '使用组织密钥库时至少需要指定一个环境变量名。')
    clearEnvFile = true
  } else if (authMode === 'local') {
    requireInput(Boolean(effectiveApiKeyEnv), '当前 provider 未声明 apiKeyEnv，无法匹配本机凭据。')
    let localVal
    try {
      localVal = (await resolveKey(effectiveApiKeyEnv))?.trim()
    } catch {
      throw new InputError('无法读取本机凭据 ' + effectiveApiKeyEnv + '。')
    }
    requireInput(Boolean(localVal), '本机未配置凭据 ' + effectiveApiKeyEnv + '，请先在 DSH 凭据管理中配置或改用云端专用 Key。')
    envEntries[effectiveApiKeyEnv] = localVal
  } else if (authMode === 'custom') {
    requireInput(Boolean(effectiveApiKeyEnv), '当前 provider 未声明 apiKeyEnv，请指定环境变量名。')
    requireInput(typeof rawInput.customApiKey === 'string' && rawInput.customApiKey.trim(), '请输入云端专用 API Key。')
    const keyVal = rawInput.customApiKey.trim()
    requireInput(!/[\0\r\n]/.test(keyVal) && Buffer.byteLength(keyVal, 'utf8') <= MAX_KEY_BYTES, 'API Key 格式无效或过长。')
    envEntries[effectiveApiKeyEnv] = keyVal
  } else if (rawInput.clearRemoteKey) {
    clearEnvFile = true
  }

  const syncCommonConfig = rawInput.syncCommonConfig !== false
  const syncAgentsMd = Boolean(rawInput.syncAgentsMd)

  const patchEntries = [
    {
      id: 'agent-default-model',
      config: {
        provider: providerId,
        model: modelId,
        ...(reasoningEffort && { reasoningEffort }),
      },
    },
  ]

  if (internalProvider.kind === 'deepseek') {
    const nextCfg = {
      ...sanitizePlain(internalProvider.config),
      ...(effectiveBaseURL && { baseURL: effectiveBaseURL }),
      ...(effectiveApiKeyEnv && { apiKeyEnv: effectiveApiKeyEnv }),
    }
    patchEntries.push({ id: 'llm-deepseek', config: nextCfg })
  } else {
    const cloned = sanitizePlain(internalProvider.config) || {}
    if (effectiveBaseURL) cloned.baseURL = effectiveBaseURL
    if (effectiveApiKeyEnv) cloned.apiKeyEnv = effectiveApiKeyEnv
    if (Array.isArray(cloned.models) && !cloned.models.some(m => isRecord(m) && m.id === modelId)) {
      cloned.models = [...cloned.models, { id: modelId, name: modelId }]
    }
    patchEntries.push({
      id: 'llm-pi-ai',
      config: {
        providers: {
          [providerId]: cloned,
        },
      },
    })
  }

  const commonIds = []
  if (syncCommonConfig) {
    for (const item of internal.commonPatches) {
      let cfg = item.config
      if (item.id === 'compaction-basic' && isRecord(cfg) && 'compactionRetries' in cfg) {
        cfg = Object.fromEntries(Object.entries(cfg).filter(([k]) => k !== 'compactionRetries'))
      }
      if (isRecord(cfg) && Object.keys(cfg).length > 0) {
        patchEntries.push({ id: item.id, config: cfg })
        commonIds.push(item.id)
      }
    }
  }

  let agentsMdContent = null
  if (syncAgentsMd) {
    try {
      const rawMd = await readFile(join(internal.dshHome, 'AGENTS.md'), 'utf8')
      if (rawMd.trim()) agentsMdContent = truncateUtf8Bytes(rawMd, MAX_AGENTS_MD_BYTES)
    } catch {}
  }

  const updatedAt = new Date().toISOString()
  const meta = {
    provider: providerId,
    model: modelId,
    ...(reasoningEffort && { reasoningEffort }),
    ...(effectiveBaseURL && { baseURL: effectiveBaseURL }),
    ...(effectiveApiKeyEnv && { apiKeyEnv: effectiveApiKeyEnv }),
    authMode,
    ...(vaultSecrets.length > 0 && { vaultSecrets }),
    commonIds,
    agentsMdSynced: agentsMdContent !== null,
    updatedAt,
  }

  const prefsUpdate = {
    provider: providerId,
    model: modelId,
    reasoningEffort,
    baseURLOverrides: {
      [providerId]: overrideBaseURL && overrideBaseURL !== providerEntry.baseURL ? overrideBaseURL : '',
    },
    ...(authMode !== 'custom' && { authMode }),
    ...(vaultSecrets.length > 0 && { vaultSecrets }),
    syncCommonConfig,
    syncAgentsMd,
  }

  return {
    patchYaml: serializePatchYaml(patchEntries),
    meta,
    vaultSecrets,
    envEntries,
    clearEnvFile,
    agentsMdContent,
    prefsUpdate,
  }
}

function shellQuote(value) {
  return "'" + value.replaceAll("'", "'\\''") + "'"
}

export async function applyAgentConfig(instance, plan) {
  const { remote } = instance
  for (const val of Object.values(plan.envEntries || {})) {
    if (val) remote.addSecret?.(val)
  }

  const prep = await remote.exec(
    'umask 077 && mkdir -p "${HOME:?}/.dsh-compute" "${HOME:?}/.dsh" && chmod 700 "${HOME:?}/.dsh-compute" && printf "%s" "$HOME"',
    15000,
  )
  requireInput(prep.exitCode === 0, '无法在云主机上准备 ~/.dsh-compute 配置目录。')
  const remoteHome = prep.stdout.trim()
  requireInput(remoteHome.startsWith('/') && !/[\0\r\n]/.test(remoteHome), '远端 HOME 目录路径无效。')

  const patchPath = remoteHome + '/.dsh-compute/agent-patch.yml'
  const metaPath = remoteHome + '/.dsh-compute/agent-meta.json'
  const envPath = remoteHome + '/.dsh-compute/agent.env'

  await remote.write(patchPath, plan.patchYaml)
  await remote.write(metaPath, JSON.stringify(plan.meta, null, 2) + '\n')

  const envKeys = Object.keys(plan.envEntries || {})
  const postCmds = [
    'chmod 600 ' + shellQuote(patchPath) + ' ' + shellQuote(metaPath),
  ]

  if (envKeys.length > 0) {
    const lines = envKeys.map(k => 'export ' + k + '=' + shellQuote(plan.envEntries[k]))
    const envContent = lines.join('\n') + '\n'
    const writeEnvCmd = [
      'umask 077',
      'tmp=' + shellQuote(envPath) + '.tmp.$$',
      'rm -f "$tmp"',
      "printf '%s' " + shellQuote(envContent) + ' > "$tmp"',
      'chmod 600 "$tmp"',
      'mv -f "$tmp" ' + shellQuote(envPath),
    ].join(' && ')
    const envRes = await remote.exec(writeEnvCmd, 15000)
    requireInput(envRes.exitCode === 0, '写入云主机密钥环境文件失败。')
  } else if (plan.clearEnvFile) {
    postCmds.push('rm -f ' + shellQuote(envPath))
  }

  if (typeof plan.agentsMdContent === 'string') {
    const mdPath = remoteHome + '/.dsh/AGENTS.md'
    await remote.write(mdPath, plan.agentsMdContent)
    postCmds.push('chmod 600 ' + shellQuote(mdPath))
  }

  const secured = await remote.exec(postCmds.join(' && '), 15000)
  requireInput(secured.exitCode === 0, '写入云主机配置权限失败。')

  return plan.meta
}
