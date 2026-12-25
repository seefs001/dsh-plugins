export const EDIT_MODES = ['replace', 'sloppy']

export function normalizeEditMode(value) {
  if (typeof value !== 'string') return undefined
  const lower = value.trim().toLowerCase()
  return EDIT_MODES.includes(lower) ? lower : undefined
}

export function modelKeyOf(modelSelection, agent) {
  const fromSelection = extractModelKey(modelSelection)
  if (fromSelection) return fromSelection
  const current = typeof agent?.model?.current === 'function' ? agent.model.current() : undefined
  const fromCurrent = extractModelKey(current)
  if (fromCurrent) return fromCurrent
  const headerConfig = agent?.session?.requestHeader?.()?.config ?? agent?.session?.header?.config
  return extractModelKey(headerConfig)
}

function extractModelKey(source) {
  if (!source || typeof source !== 'object') return ''
  const provider = typeof source.provider === 'string' ? source.provider.trim() : ''
  const model = typeof source.model === 'string' && source.model.trim()
    ? source.model.trim()
    : typeof source.id === 'string' && source.id.trim()
      ? source.id.trim()
      : ''
  if (provider && model) return `${provider}/${model}`
  return model || provider
}

export function matchModelVariant(variants, modelKey) {
  if (!variants || typeof variants !== 'object' || typeof modelKey !== 'string' || !modelKey) return undefined
  const haystack = modelKey.toLowerCase()
  let bestMode
  let bestLength = -1
  for (const [pattern, rawMode] of Object.entries(variants)) {
    const mode = normalizeEditMode(rawMode)
    const needle = pattern.trim().toLowerCase()
    if (!mode || !needle) continue
    if (haystack.includes(needle) && needle.length > bestLength) {
      bestLength = needle.length
      bestMode = mode
    }
  }
  return bestMode
}

export function resolveEditMode(config = {}, modelKey = '') {
  const variant = matchModelVariant(config.editModelVariants, modelKey)
  if (variant) return variant
  const envMode = normalizeEditMode(process.env.PI_EDIT_VARIANT)
  if (envMode) return envMode
  return normalizeEditMode(config.editMode) ?? 'replace'
}

export function editOptionsOf(config = {}) {
  const threshold = typeof config.editFuzzyThreshold === 'number' && Number.isFinite(config.editFuzzyThreshold)
    ? Math.max(0.5, Math.min(1, config.editFuzzyThreshold))
    : 0.95
  return {
    allowFuzzy: config.editFuzzyMatch !== false,
    fuzzyThreshold: threshold,
  }
}
