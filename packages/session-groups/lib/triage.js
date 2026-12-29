import { createHash } from 'node:crypto'
import { basename } from 'node:path'

const MAX_BATCH_SESSIONS = 30
const MAX_TRIAGE_RECORDS = 1000
const MAX_SUGGESTIONS = 300
const MAX_REASON_LEN = 120
const MAX_PROPOSED_NAME = 80
const COOLDOWN_MS = 5 * 60 * 1000
const MAX_CALLS_PER_HOUR = 60
const DEBOUNCE_MS = 12_000
const DEFAULT_THRESHOLD = 0.8
const SUGGEST_MIN_CONFIDENCE = 0.55

const TITLE_PROVIDERS = new Set([
  '@deepseek-ai/dsh-session-title-first-prompt-llm',
  '@deepseek-ai/dsh-session-title-all-prompts-llm',
])
// external: Cordis 4.1 FiberState.ACTIVE is a TS const enum with no JS export
const FIBER_ACTIVE = 2

const validator = parse => ({
  parse,
  safeParse(value) {
    try { return { success: true, data: parse(value) } } catch (error) { return { success: false, error } }
  },
})

const triageRecordSchema = validator(value => {
  if (!value || typeof value !== 'object' || typeof value.sessionId !== 'string' || !value.sessionId) {
    throw new Error('Invalid triage record')
  }
  return {
    sessionId: value.sessionId,
    contentFingerprint: typeof value.contentFingerprint === 'string' ? value.contentFingerprint : '',
    groupsFingerprint: typeof value.groupsFingerprint === 'string' ? value.groupsFingerprint : '',
    classifiedAt: Number.isFinite(value.classifiedAt) ? value.classifiedAt : 0,
    origin: value.origin === 'ai' ? 'ai' : 'manual',
    manualLocked: Boolean(value.manualLocked),
    assignedGroupId: typeof value.assignedGroupId === 'string' ? value.assignedGroupId : '',
    reason: typeof value.reason === 'string' ? value.reason.slice(0, MAX_REASON_LEN) : '',
    confidence: Number.isFinite(value.confidence) ? value.confidence : 0,
    rejectedGroupIds: Array.isArray(value.rejectedGroupIds)
      ? [...new Set(value.rejectedGroupIds.filter(x => typeof x === 'string' && x))].slice(-20)
      : [],
  }
})

const suggestionRecordSchema = validator(value => {
  if (!value || typeof value !== 'object' || typeof value.sessionId !== 'string' || !value.sessionId) {
    throw new Error('Invalid suggestion record')
  }
  return {
    sessionId: value.sessionId,
    sessionTitle: typeof value.sessionTitle === 'string' ? value.sessionTitle.slice(0, 140) : '',
    targetGroupId: typeof value.targetGroupId === 'string' ? value.targetGroupId : '',
    proposedGroupName: typeof value.proposedGroupName === 'string' ? value.proposedGroupName.slice(0, MAX_PROPOSED_NAME) : '',
    confidence: Number.isFinite(value.confidence) ? Math.max(0, Math.min(1, value.confidence)) : 0,
    reason: typeof value.reason === 'string' ? value.reason.slice(0, MAX_REASON_LEN) : '',
    fingerprint: typeof value.fingerprint === 'string' ? value.fingerprint : '',
    createdAt: Number.isFinite(value.createdAt) ? value.createdAt : Date.now(),
  }
})

export const TRIAGE_DOMAIN_SPEC = {
  name: 'session_groups_triage',
  version: 1,
  layout: 'per-record',
  tables: {
    triage: { valueSchema: triageRecordSchema },
    suggestions: { valueSchema: suggestionRecordSchema },
  },
}

const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

export function normalizeSettings(config) {
  const mode = config?.mode === 'suggest' || config?.mode === 'auto' ? config.mode : 'manual'
  const provider = typeof config?.provider === 'string' ? config.provider.trim() : ''
  const model = typeof config?.model === 'string' ? config.model.trim() : ''
  const reasoningEffort = typeof config?.reasoningEffort === 'string' ? config.reasoningEffort.trim() : ''
  const rawThreshold = Number(config?.autoThreshold)
  const autoThreshold = Number.isFinite(rawThreshold)
    ? Math.max(0.5, Math.min(0.99, Math.round(rawThreshold * 100) / 100))
    : DEFAULT_THRESHOLD
  return { mode, provider, model, reasoningEffort, autoThreshold }
}

async function openTriageDomain(ctx, onRecordLoaded) {
  const maxCachedRecords = Math.max(MAX_TRIAGE_RECORDS, MAX_SUGGESTIONS) + 64
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(TRIAGE_DOMAIN_SPEC, {
        maxCachedRecords,
        ...(typeof onRecordLoaded === 'function' ? { onRecordLoaded } : {}),
      })
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

function extractTextBlocks(content) {
  if (!Array.isArray(content)) return ''
  return content
    .filter(b => b && b.type === 'text' && typeof b.text === 'string')
    .map(b => b.text)
    .join('\n')
    .trim()
}

function summarizeFacetsText(facets) {
  if (!facets || typeof facets !== 'object') return ''
  const parts = []
  if (facets.board?.linked) {
    const b = facets.board
    parts.push(`task:${b.ident || ''}(${b.projectKey || ''}/${b.stageName || ''}/${b.priority || ''}) ${b.title || ''}`.trim())
    if (Array.isArray(b.labelNames) && b.labelNames.length) parts.push(`labels:${b.labelNames.join(',')}`)
  }
  if (facets.github?.linked || facets.github?.repos?.length) {
    const g = facets.github
    const tags = []
    if (g.hasOpenPr) tags.push('open-pr')
    if (g.hasOpenIssue) tags.push('open-issue')
    if (g.ci && g.ci !== 'none') tags.push(`ci:${g.ci}`)
    parts.push(`github:${(g.repos ?? []).join(',')} ${tags.join(' ')}`.trim())
  }
  if (facets.roles?.roleName) parts.push(`role:${facets.roles.roleName}`)
  if (facets.annotations?.pendingCount > 0) parts.push(`pending-annotations:${facets.annotations.pendingCount}`)
  if (facets.paseo?.isRun) parts.push(`paseo:${facets.paseo.trigger || 'trigger'}(${facets.paseo.outcome || 'running'})`)
  if (facets.host?.isScheduled) parts.push('scheduled-task')
  return parts.join('; ')
}

async function buildSessionDigest(ctx, session, facets) {
  const title = session.displayTitle || session.title || ''
  const repo = facets?.host?.repo || (session.cwd ? basename(session.cwd) : '')
  const extraRepos = Array.isArray(facets?.host?.extraRepos) ? facets.host.extraRepos : []
  let firstUser = ''
  let latestUser = ''
  let userTurnCount = 0

  const sessionQuery = ctx.get?.('sessionQuery')
  if (typeof sessionQuery?.readSession === 'function') {
    try {
      const snap = await sessionQuery.readSession(session.id)
      const events = Array.isArray(snap?.events) ? snap.events : []
      for (const ev of events) {
        if (ev?.type === 'user/message' && ev?.data?.source?.kind === 'user') {
          const text = extractTextBlocks(ev.data.content)
          if (!text) continue
          userTurnCount += 1
          if (!firstUser) firstUser = text.slice(0, 400)
          latestUser = text.slice(0, 200)
        }
      }
    } catch {}
  }

  const facetText = summarizeFacetsText(facets)
  const card = {
    sessionId: session.id,
    title: title.slice(0, 140),
    repo,
    ...(extraRepos.length ? { extraRepos } : {}),
    origin: session.origin || 'main',
    ...(facetText ? { signals: facetText.slice(0, 300) } : {}),
    ...(firstUser ? { firstPrompt: firstUser } : {}),
    ...(userTurnCount >= 3 && latestUser && latestUser !== firstUser ? { latestPrompt: latestUser } : {}),
  }
  return {
    card,
    userTurnCount,
    fingerprint: sha(card),
  }
}

function buildManualGroupDefinitions(groups, sessionsById) {
  return groups
    .filter(g => g.kind !== 'smart')
    .map(g => {
      const examples = g.sessionIds
        .map(id => sessionsById[id])
        .filter(Boolean)
        .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
        .slice(0, 4)
        .map(s => (s.displayTitle || s.title || s.id).slice(0, 80))
      return {
        id: g.id,
        name: g.name,
        ...(g.description ? { description: g.description } : {}),
        ...(g.autoAssign ? { autoAssign: true } : {}),
        ...(examples.length ? { exampleSessions: examples } : {}),
      }
    })
}

function buildTriagePrompt({ groupDefs, sessionCards, allowNewGroups, locale }) {
  const langHint = String(locale || '').startsWith('zh') ? 'Chinese' : 'the dominant language of the existing groups and titles'
  return [
    'You organize workspace AI chat sessions into user-defined sidebar groups.',
    'Assign each candidate session to the single best matching existing group ID when clearly aligned.',
    allowNewGroups
      ? 'If 2 or more unassigned sessions clearly share a distinct theme not covered by existing groups, you may propose a concise new group name in proposedGroupName (keep group names short, 2-6 words). Otherwise leave both targetGroupId and proposedGroupName empty.'
      : 'Do NOT invent new groups. Always set proposedGroupName to "". If unsure, set targetGroupId to "" (prefer leaving a session ungrouped over guessing wrong).',
    `Write short, plain reasons (<= 50 chars) and any proposedGroupName in ${langHint}.`,
    'Output ONLY valid JSON matching this exact shape (no markdown fence, no extra prose):',
    '{"decisions":[{"sessionId":"...","targetGroupId":"","proposedGroupName":"","confidence":0.85,"reason":"..."}]}',
    '',
    'Existing manual groups (with optional descriptions and recent member titles as few-shot examples):',
    JSON.stringify(groupDefs),
    '',
    'Candidate ungrouped sessions:',
    JSON.stringify(sessionCards),
  ].join('\n')
}

function parseDecisionsJson(rawText) {
  const trimmed = String(rawText ?? '').trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed)
  const candidate = fenced ? fenced[1].trim() : trimmed
  const firstBrace = candidate.indexOf('{')
  const lastBrace = candidate.lastIndexOf('}')
  if (firstBrace < 0 || lastBrace <= firstBrace) throw new Error('Model returned non-JSON triage output')
  const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1))
  if (!parsed || !Array.isArray(parsed.decisions)) throw new Error('Model triage output missing decisions array')
  return parsed.decisions
}

export function createTriageService(ctx, { initialConfig, getGroups, applyManualOp, collectFacets, onStateChange }) {
  let settings = normalizeSettings(initialConfig)
  let closed = false
  const lifetime = new AbortController()
  const callTimestamps = []
  const debounceTimers = new Map()
  let bgQueue = Promise.resolve()
  let persistTail = Promise.resolve()
  const activeTasks = new Set()

  const triageMeta = new Map()
  const sugMeta = new Map()
  let metaLoaded = false
  const trackRecord = (tableName, key, value) => {
    if (tableName === 'triage') {
      triageMeta.set(key, {
        classifiedAt: value?.classifiedAt ?? 0,
        assignedGroupId: value?.assignedGroupId ?? '',
      })
    } else if (tableName === 'suggestions') {
      sugMeta.set(key, {
        createdAt: value?.createdAt ?? 0,
        targetGroupId: value?.targetGroupId ?? '',
      })
    }
  }
  const ready = openTriageDomain(ctx, (tableName, key, value) => {
    metaLoaded = true
    trackRecord(tableName, key, value)
  })
  ready.catch(error => ctx.logger?.warn?.(`session-groups triage storage: ${error?.message ?? error}`))

  const ensureMetaHydrated = domain => {
    if (metaLoaded) return
    metaLoaded = true
    for (const [key, rec] of domain.table('triage').entries()) trackRecord('triage', key, rec)
    for (const [key, rec] of domain.table('suggestions').entries()) trackRecord('suggestions', key, rec)
  }

  const putTriage = async (table, key, value) => {
    await table.put(key, value)
    trackRecord('triage', key, value)
  }

  const putSug = async (table, key, value) => {
    await table.put(key, value)
    trackRecord('suggestions', key, value)
  }

  const deleteSug = async (table, key) => {
    await table.delete(key)
    sugMeta.delete(key)
  }

  const deleteManyTracked = async (table, metaMap, keys) => {
    if (!Array.isArray(keys) || keys.length === 0) return
    await table.deleteMany(keys)
    for (const key of keys) metaMap.delete(key)
  }

  const mutateDomain = fn => {
    const task = persistTail.then(async () => {
      if (closed) return null
      const domain = await ready
      ensureMetaHydrated(domain)
      return await fn(domain)
    })
    persistTail = task.catch(() => {})
    return task
  }

  const trimTable = async (table, metaMap, maxSize, timeField) => {
    const currentSize = Math.max(table.size, metaMap.size)
    if (currentSize <= maxSize) return
    const oldest = [...metaMap.entries()].toSorted((a, b) => (a[1][timeField] ?? 0) - (b[1][timeField] ?? 0))
    const toDrop = oldest.slice(0, Math.max(0, oldest.length - maxSize)).map(([k]) => k)
    await deleteManyTracked(table, metaMap, toDrop)
  }

  const resolveRoute = async signal => {
    const llm = ctx.get?.('llm')
    if (!llm || typeof llm.stream !== 'function') {
      throw new Error('Host LLM service is unavailable')
    }
    let route = null
    if (settings.provider && settings.model) {
      route = {
        provider: settings.provider,
        model: settings.model,
        ...(settings.reasoningEffort ? { reasoningEffort: settings.reasoningEffort } : {}),
      }
    } else {
      const editor = ctx.get?.('configEditor')
      if (editor && typeof editor.entries === 'function') {
        const allEntries = editor.entries()
        const titleSlot = allEntries.find(entry =>
          entry.options?.id === 'auxiliary-model-session-title'
          && entry.options?.name === '@deepseek-ai/dsh-auxiliary-model/slot'
          && !entry.options?.disabled)
        const slotModel = titleSlot?.fiber?.effectiveConfig?.model
        if (slotModel && typeof slotModel === 'object' && slotModel.provider && slotModel.model) {
          route = {
            provider: slotModel.provider,
            model: slotModel.model,
            ...(typeof titleSlot.fiber.effectiveConfig.reasoningEffort === 'string'
              ? { reasoningEffort: titleSlot.fiber.effectiveConfig.reasoningEffort }
              : {}),
          }
        } else if (slotModel !== 'primary') {
          const auxEntry = allEntries.find(entry =>
            entry.options?.name === '@deepseek-ai/dsh-auxiliary-model'
            && !entry.options?.disabled
            && entry.fiber?.state === FIBER_ACTIVE)
          const auxModel = auxEntry?.fiber?.effectiveConfig?.model
          if (auxModel && typeof auxModel === 'object' && auxModel.provider && auxModel.model) {
            route = {
              provider: auxModel.provider,
              model: auxModel.model,
              ...(typeof auxEntry.fiber.effectiveConfig.reasoningEffort === 'string'
                ? { reasoningEffort: auxEntry.fiber.effectiveConfig.reasoningEffort }
                : {}),
            }
          }
        }
        if (!route) {
          const activeTitleGen = allEntries.find(entry =>
            TITLE_PROVIDERS.has(entry.options?.name) && !entry.options?.disabled && entry.fiber?.state === FIBER_ACTIVE)
          const eff = activeTitleGen?.fiber?.effectiveConfig
          if (eff?.provider && eff?.model) {
            route = { provider: eff.provider, model: eff.model }
          }
        }
      }
      if (!route) {
        const defaultModel = ctx.get?.('agentDefaultModel')
        const sel = await defaultModel?.currentSelection?.()
        if (sel?.provider && sel?.model) {
          route = { provider: sel.provider, model: sel.model }
        }
      }
    }
    if (!route?.provider || !route?.model) {
      throw new Error('No classification model configured; select a lightweight model in Smart grouping settings')
    }
    if (typeof llm.resolveCallConfig === 'function') {
      return await llm.resolveCallConfig(route, signal)
    }
    return route
  }

  const checkRateLimit = () => {
    const cutoff = Date.now() - 3_600_000
    while (callTimestamps.length > 0 && callTimestamps[0] < cutoff) callTimestamps.shift()
    return callTimestamps.length < MAX_CALLS_PER_HOUR
  }

  const callLlmDecisions = async ({ groupDefs, sessionCards, allowNewGroups, locale, signal }) => {
    const llm = ctx.get?.('llm')
    const combined = signal ? AbortSignal.any([signal, lifetime.signal]) : lifetime.signal
    combined.throwIfAborted()
    const route = await resolveRoute(combined)
    callTimestamps.push(Date.now())

    const prompt = buildTriagePrompt({ groupDefs, sessionCards, allowNewGroups, locale })
    const blocks = new Map()
    let finish = null
    for await (const chunk of llm.stream({
      ...route,
      messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
      purpose: 'session-groups',
      signal: combined,
    })) {
      combined.throwIfAborted()
      if (chunk.type === 'text-delta') {
        blocks.set(chunk.index, (blocks.get(chunk.index) ?? '') + chunk.text)
      } else if (chunk.type === 'block-end' && chunk.block?.type === 'text') {
        blocks.set(chunk.index, chunk.block.text)
      } else if (chunk.type === 'finish') {
        finish = chunk.reason
      }
    }
    combined.throwIfAborted()
    if (finish?.kind && finish.kind !== 'stop') {
      throw new Error(finish?.failure?.message ?? `Classification did not complete (${finish.kind})`)
    }
    const rawText = [...blocks.entries()].toSorted((a, b) => a[0] - b[0]).map(([, v]) => v).join('\n')
    return { decisions: parseDecisionsJson(rawText), route }
  }

  const getSnapshot = async () => {
    const domain = await ready
    const triageBySession = {}
    for (const [sid, rec] of domain.table('triage').entries()) {
      triageBySession[sid] = rec
    }
    const suggestions = [...domain.table('suggestions').entries()]
      .map(([, rec]) => rec)
      .toSorted((a, b) => b.confidence - a.confidence || b.createdAt - a.createdAt)
    return {
      settings,
      triageBySession,
      suggestions,
    }
  }

  const getSettingsWithCatalog = async () => {
    const modelController = ctx.get?.('modelController')
    let groups = []
    let failures = []
    if (typeof modelController?.catalog === 'function') {
      try {
        const cat = await modelController.catalog()
        groups = cat?.groups ?? []
        failures = cat?.failures ?? []
      } catch {}
    }
    return { settings, groups, failures }
  }

  const saveSettings = async (input, signal) => {
    const next = normalizeSettings(input)
    if (Boolean(next.provider) !== Boolean(next.model)) {
      throw new Error('Select both a provider and a model, or clear both to follow the title model')
    }
    if (!next.provider && next.reasoningEffort) {
      throw new Error('Clear reasoning effort when following the default title model')
    }
    if (next.provider) {
      const modelController = ctx.get?.('modelController')
      if (typeof modelController?.catalog === 'function') {
        const { groups } = await modelController.catalog()
        const selected = groups.find(g => g.id === next.provider)?.models?.find(m => m.id === next.model)
        if (!selected) throw new Error('Selected model is unavailable; refresh models')
        if (next.reasoningEffort && !selected.reasoning?.efforts?.some(e => e.id === next.reasoningEffort)) {
          throw new Error('Unsupported reasoning effort for this model')
        }
      }
    }
    settings = next
    const entry = ctx.fiber?.entry
    const editor = ctx.get?.('configEditor')
    if (entry !== undefined && editor !== undefined) {
      signal?.throwIfAborted()
      await editor.edit(entry, current => ({ ...current, ...next }))
    }
    onStateChange?.()
    return { settings }
  }

  const recordManualChanges = async ({ added = [], removed = [], deletedGroupIds = [] }) => {
    await mutateDomain(async domain => {
      const triageTable = domain.table('triage')
      const sugTable = domain.table('suggestions')
      const now = Date.now()

      for (const sid of added) {
        if (typeof sid !== 'string' || !sid) continue
        const prev = triageTable.get(sid)
        await putTriage(triageTable, sid, {
          sessionId: sid,
          contentFingerprint: prev?.contentFingerprint ?? '',
          groupsFingerprint: prev?.groupsFingerprint ?? '',
          classifiedAt: prev?.classifiedAt ?? now,
          origin: 'manual',
          manualLocked: true,
          assignedGroupId: '',
          reason: '',
          confidence: 0,
          rejectedGroupIds: prev?.rejectedGroupIds ?? [],
        })
        if (sugMeta.has(sid) || sugTable.get(sid)) await deleteSug(sugTable, sid)
      }

      for (const item of removed) {
        const sid = typeof item === 'string' ? item : item?.sessionId
        const fromGroupId = typeof item === 'object' ? item?.fromGroupId : ''
        if (!sid) continue
        const prev = triageTable.get(sid)
        const rejected = new Set(prev?.rejectedGroupIds ?? [])
        if (fromGroupId && (prev?.origin === 'ai' || prev?.assignedGroupId === fromGroupId)) {
          rejected.add(fromGroupId)
        }
        await putTriage(triageTable, sid, {
          sessionId: sid,
          contentFingerprint: prev?.contentFingerprint ?? '',
          groupsFingerprint: prev?.groupsFingerprint ?? '',
          classifiedAt: prev?.classifiedAt ?? now,
          origin: 'manual',
          manualLocked: true,
          assignedGroupId: '',
          reason: '',
          confidence: 0,
          rejectedGroupIds: [...rejected].slice(-20),
        })
        if (sugMeta.has(sid) || sugTable.get(sid)) await deleteSug(sugTable, sid)
      }

      if (deletedGroupIds.length > 0) {
        const delSet = new Set(deletedGroupIds)
        const sugDrops = []
        for (const [sid, meta] of sugMeta.entries()) {
          if (meta.targetGroupId && delSet.has(meta.targetGroupId)) sugDrops.push(sid)
        }
        await deleteManyTracked(sugTable, sugMeta, sugDrops)
        for (const [sid, meta] of triageMeta.entries()) {
          if (meta.assignedGroupId && delSet.has(meta.assignedGroupId)) {
            const rec = triageTable.get(sid)
            if (rec) await putTriage(triageTable, sid, { ...rec, assignedGroupId: '' })
          }
        }
      }

      await trimTable(triageTable, triageMeta, MAX_TRIAGE_RECORDS, 'classifiedAt')
    })
  }

  const cleanupArchivedSessions = async sessionIds => {
    if (!Array.isArray(sessionIds) || sessionIds.length === 0) return
    await mutateDomain(async domain => {
      await deleteManyTracked(domain.table('triage'), triageMeta, sessionIds)
      await deleteManyTracked(domain.table('suggestions'), sugMeta, sessionIds)
    })
    onStateChange?.()
  }

  const organizeUngrouped = async ({ sessionIds, allowNewGroups = true, locale = 'zh', signal } = {}) => {
    const task = (async () => {
      const domain = await ready
      const groups = getGroups()
      const manualGroups = groups.filter(g => g.kind !== 'smart')
      const groupedIds = new Set()
      for (const g of manualGroups) for (const id of g.sessionIds) groupedIds.add(id)

      const { sessions, facetsBySession } = await collectFacets(true)
      const sessionsById = Object.fromEntries(sessions.map(s => [s.id, s]))
      const triageTable = domain.table('triage')

      const requestedSet = Array.isArray(sessionIds) && sessionIds.length > 0 ? new Set(sessionIds) : null
      const candidates = sessions
        .filter(s => s && !s.blank && s.origin !== 'subagent' && !groupedIds.has(s.id))
        .filter(s => !requestedSet || requestedSet.has(s.id))
        .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
        .slice(0, MAX_BATCH_SESSIONS)

      if (candidates.length === 0) {
        return { suggestions: [], analyzedCount: 0 }
      }
      if (!allowNewGroups && manualGroups.length === 0) {
        return { suggestions: [], analyzedCount: 0 }
      }

      const digests = await Promise.all(candidates.map(s => buildSessionDigest(ctx, s, facetsBySession[s.id])))
      const groupDefs = buildManualGroupDefinitions(groups, sessionsById)
      const { decisions } = await callLlmDecisions({
        groupDefs,
        sessionCards: digests.map(d => d.card),
        allowNewGroups,
        locale,
        signal,
      })

      const validGroupIds = new Set(manualGroups.map(g => g.id))
      const digestBySid = new Map(digests.map(d => [d.card.sessionId, d]))
      const now = Date.now()
      const cleanSuggestions = []

      for (const item of decisions) {
        const sid = typeof item?.sessionId === 'string' ? item.sessionId.trim() : ''
        if (!sid || !digestBySid.has(sid) || groupedIds.has(sid)) continue
        const targetGroupId = typeof item.targetGroupId === 'string' && validGroupIds.has(item.targetGroupId.trim())
          ? item.targetGroupId.trim()
          : ''
        const proposedGroupName = !targetGroupId && allowNewGroups && typeof item.proposedGroupName === 'string'
          ? item.proposedGroupName.trim().slice(0, MAX_PROPOSED_NAME)
          : ''
        if (!targetGroupId && !proposedGroupName) continue
        const prev = triageTable.get(sid)
        if (targetGroupId && prev?.rejectedGroupIds?.includes(targetGroupId)) continue
        const rawConf = item.confidence
        const parsedConf = typeof rawConf === 'number'
          ? (Number.isFinite(rawConf) ? rawConf : null)
          : (typeof rawConf === 'string' && rawConf.trim() !== '' && Number.isFinite(Number(rawConf)) ? Number(rawConf) : null)
        const confidence = parsedConf !== null
          ? Math.max(0, Math.min(1, parsedConf))
          : 0.7
        if (confidence < SUGGEST_MIN_CONFIDENCE) continue
        const reason = typeof item.reason === 'string' ? item.reason.trim().slice(0, MAX_REASON_LEN) : ''
        cleanSuggestions.push({
          sessionId: sid,
          targetGroupId,
          proposedGroupName,
          confidence,
          reason,
          sessionTitle: digestBySid.get(sid).card.title,
          fingerprint: digestBySid.get(sid).fingerprint,
          createdAt: now,
        })
      }

      const proposedCounts = new Map()
      for (const s of cleanSuggestions) {
        if (s.proposedGroupName) {
          proposedCounts.set(s.proposedGroupName, (proposedCounts.get(s.proposedGroupName) ?? 0) + 1)
        }
      }
      const finalSuggestions = cleanSuggestions.filter(s => !s.proposedGroupName || (proposedCounts.get(s.proposedGroupName) ?? 0) >= 2)

      await mutateDomain(async dom => {
        const sugTable = dom.table('suggestions')
        for (const sug of finalSuggestions) {
          await putSug(sugTable, sug.sessionId, sug)
        }
        await trimTable(sugTable, sugMeta, MAX_SUGGESTIONS, 'createdAt')
      })
      onStateChange?.()
      return { suggestions: finalSuggestions, analyzedCount: candidates.length }
    })()

    activeTasks.add(task)
    task.finally(() => activeTasks.delete(task)).catch(() => {})
    return task
  }

  const dismissSuggestions = async ({ sessionIds, recordRejection = true } = {}) => {
    await mutateDomain(async domain => {
      const sugTable = domain.table('suggestions')
      const triageTable = domain.table('triage')
      const targets = Array.isArray(sessionIds) && sessionIds.length > 0
        ? sessionIds
        : (typeof sugTable.keys === 'function' ? [...sugTable.keys()] : [...sugMeta.keys()])
      const now = Date.now()
      for (const sid of targets) {
        const sug = sugTable.get(sid)
        if (recordRejection && sug?.targetGroupId) {
          const prev = triageTable.get(sid)
          const rejected = new Set(prev?.rejectedGroupIds ?? [])
          rejected.add(sug.targetGroupId)
          await putTriage(triageTable, sid, {
            sessionId: sid,
            contentFingerprint: prev?.contentFingerprint ?? sug.fingerprint ?? '',
            groupsFingerprint: prev?.groupsFingerprint ?? '',
            classifiedAt: prev?.classifiedAt ?? now,
            origin: prev?.origin ?? 'manual',
            manualLocked: Boolean(prev?.manualLocked),
            assignedGroupId: prev?.assignedGroupId ?? '',
            reason: prev?.reason ?? '',
            confidence: prev?.confidence ?? 0,
            rejectedGroupIds: [...rejected].slice(-20),
          })
        }
        if (sug) await deleteSug(sugTable, sid)
      }
    })
    onStateChange?.()
    return await getSnapshot()
  }

  const unlockSession = async sessionId => {
    if (typeof sessionId !== 'string' || !sessionId.trim()) return await getSnapshot()
    await mutateDomain(async domain => {
      const triageTable = domain.table('triage')
      const prev = triageTable.get(sessionId.trim())
      if (prev) {
        await putTriage(triageTable, sessionId.trim(), { ...prev, manualLocked: false, rejectedGroupIds: [] })
      }
    })
    onStateChange?.()
    return await getSnapshot()
  }

  const markAiAssignments = async entries => {
    await mutateDomain(async domain => {
      const triageTable = domain.table('triage')
      const sugTable = domain.table('suggestions')
      const now = Date.now()
      for (const entry of entries) {
        const prev = triageTable.get(entry.sessionId)
        await putTriage(triageTable, entry.sessionId, {
          sessionId: entry.sessionId,
          contentFingerprint: entry.fingerprint || prev?.contentFingerprint || '',
          groupsFingerprint: entry.groupsFingerprint || prev?.groupsFingerprint || '',
          classifiedAt: now,
          origin: 'ai',
          manualLocked: false,
          assignedGroupId: entry.groupId,
          reason: (entry.reason || '').slice(0, MAX_REASON_LEN),
          confidence: entry.confidence ?? 0,
          rejectedGroupIds: prev?.rejectedGroupIds ?? [],
        })
        if (sugMeta.has(entry.sessionId) || sugTable.get(entry.sessionId)) await deleteSug(sugTable, entry.sessionId)
      }
      await trimTable(triageTable, triageMeta, MAX_TRIAGE_RECORDS, 'classifiedAt')
    })
  }

  const runBackgroundForSession = async sessionId => {
    if (closed || settings.mode === 'manual') return
    if (!checkRateLimit()) return
    const domain = await ready
    const groups = getGroups()
    const manualGroups = groups.filter(g => g.kind !== 'smart')
    if (manualGroups.length === 0) return
    if (settings.mode === 'auto' && !manualGroups.some(g => g.autoAssign)) return

    const groupedIds = new Set()
    for (const g of manualGroups) for (const id of g.sessionIds) groupedIds.add(id)
    if (groupedIds.has(sessionId)) return

    const triageTable = domain.table('triage')
    const prev = triageTable.get(sessionId)
    if (prev?.manualLocked) return
    if (prev && Date.now() - prev.classifiedAt < COOLDOWN_MS) return

    const { sessions, facetsBySession } = await collectFacets(false)
    const session = sessions.find(s => s.id === sessionId)
    if (!session || session.blank || session.origin === 'subagent') return

    const digest = await buildSessionDigest(ctx, session, facetsBySession[sessionId])
    if (digest.userTurnCount < 1 && !digest.card.title) return

    const sessionsById = Object.fromEntries(sessions.map(s => [s.id, s]))
    const groupDefs = buildManualGroupDefinitions(groups, sessionsById)
    const groupsFingerprint = sha(groupDefs.map(g => [g.id, g.name, g.description || '', Boolean(g.autoAssign)]))
    if (prev && prev.contentFingerprint === digest.fingerprint && prev.groupsFingerprint === groupsFingerprint) {
      return
    }

    let decisions
    try {
      const res = await callLlmDecisions({
        groupDefs,
        sessionCards: [digest.card],
        allowNewGroups: false,
        locale: 'zh',
      })
      decisions = res.decisions
    } catch (error) {
      ctx.logger?.warn?.(`session-groups background triage skipped: ${error?.message ?? error}`)
      return
    }

    if (closed) return
    const best = decisions.find(d => d?.sessionId === sessionId)
    const targetGroupId = typeof best?.targetGroupId === 'string' ? best.targetGroupId.trim() : ''
    const rawBestConf = best?.confidence
    const parsedBestConf = typeof rawBestConf === 'number'
      ? (Number.isFinite(rawBestConf) ? rawBestConf : null)
      : (typeof rawBestConf === 'string' && rawBestConf.trim() !== '' && Number.isFinite(Number(rawBestConf)) ? Number(rawBestConf) : null)
    const confidence = parsedBestConf !== null ? Math.max(0, Math.min(1, parsedBestConf)) : 0
    const reason = typeof best?.reason === 'string' ? best.reason.trim().slice(0, MAX_REASON_LEN) : ''

    const latestGroups = getGroups()
    const latestManual = latestGroups.filter(g => g.kind !== 'smart')
    const targetGroup = latestManual.find(g => g.id === targetGroupId)
    const nowGrouped = latestManual.some(g => g.sessionIds.includes(sessionId))
    const latestPrev = domain.table('triage').get(sessionId)
    if (nowGrouped || latestPrev?.manualLocked) return

    if (!targetGroup || confidence < SUGGEST_MIN_CONFIDENCE || latestPrev?.rejectedGroupIds?.includes(targetGroup.id)) {
      await mutateDomain(async dom => {
        await putTriage(dom.table('triage'), sessionId, {
          sessionId,
          contentFingerprint: digest.fingerprint,
          groupsFingerprint,
          classifiedAt: Date.now(),
          origin: latestPrev?.origin ?? 'manual',
          manualLocked: Boolean(latestPrev?.manualLocked),
          assignedGroupId: latestPrev?.assignedGroupId ?? '',
          reason: latestPrev?.reason ?? '',
          confidence: 0,
          rejectedGroupIds: latestPrev?.rejectedGroupIds ?? [],
        })
      })
      return
    }

    if (settings.mode === 'auto' && targetGroup.autoAssign && confidence >= settings.autoThreshold) {
      try {
        await applyManualOp({ action: 'add', groupId: targetGroup.id, sessionId, _fromAi: true })
        await markAiAssignments([{
          sessionId,
          groupId: targetGroup.id,
          reason,
          confidence,
          fingerprint: digest.fingerprint,
          groupsFingerprint,
        }])
        onStateChange?.()
        return
      } catch (error) {
        ctx.logger?.warn?.(`session-groups auto-assign skipped: ${error?.message ?? error}`)
      }
    }

    await mutateDomain(async dom => {
      await putSug(dom.table('suggestions'), sessionId, {
        sessionId,
        targetGroupId: targetGroup.id,
        proposedGroupName: '',
        confidence,
        reason,
        sessionTitle: digest.card.title,
        fingerprint: digest.fingerprint,
        createdAt: Date.now(),
      })
      await putTriage(dom.table('triage'), sessionId, {
        sessionId,
        contentFingerprint: digest.fingerprint,
        groupsFingerprint,
        classifiedAt: Date.now(),
        origin: latestPrev?.origin ?? 'manual',
        manualLocked: Boolean(latestPrev?.manualLocked),
        assignedGroupId: latestPrev?.assignedGroupId ?? '',
        reason: latestPrev?.reason ?? '',
        confidence,
        rejectedGroupIds: latestPrev?.rejectedGroupIds ?? [],
      })
      await trimTable(dom.table('suggestions'), sugMeta, MAX_SUGGESTIONS, 'createdAt')
    })
    onStateChange?.()
  }

  const scheduleSessionTriage = sessionId => {
    if (closed || settings.mode === 'manual' || typeof sessionId !== 'string' || !sessionId) return
    const existing = debounceTimers.get(sessionId)
    if (existing) clearTimeout(existing)
    const timer = setTimeout(() => {
      debounceTimers.delete(sessionId)
      if (closed || settings.mode === 'manual') return
      const job = bgQueue.then(() => runBackgroundForSession(sessionId))
      bgQueue = job.catch(() => {})
      activeTasks.add(job)
      job.finally(() => activeTasks.delete(job)).catch(() => {})
    }, DEBOUNCE_MS)
    timer.unref?.()
    debounceTimers.set(sessionId, timer)
  }

  const dispose = async () => {
    closed = true
    for (const timer of debounceTimers.values()) clearTimeout(timer)
    debounceTimers.clear()
    lifetime.abort()
    await Promise.allSettled(activeTasks)
    await persistTail
    const domain = await ready.catch(() => null)
    await domain?.close?.()
  }

  return {
    getSettings: () => settings,
    getSettingsWithCatalog,
    saveSettings,
    getSnapshot,
    organizeUngrouped,
    dismissSuggestions,
    unlockSession,
    recordManualChanges,
    markAiAssignments,
    cleanupArchivedSessions,
    scheduleSessionTriage,
    dispose,
  }
}
