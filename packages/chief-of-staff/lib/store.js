import { createHash, randomUUID } from 'node:crypto'
import { chmod, cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve as resolvePath, sep } from 'node:path'
import {
  BOT_QUIET_MARKER,
  DEFAULT_DESK_ID,
  DESK_ID_RE,
  LOOP_ID_RE,
  MAX_DISPATCH_RECORDS,
  MAX_INBOX_ENTRIES,
  MAX_LOOP_PLAYBOOK_CHARS,
  MAX_WIKI_HISTORY_ENTRIES,
  MAX_WIKI_HISTORY_SNAPSHOT_BYTES,
  MAX_WIKI_RETIRED_ENTRIES,
  findRetiredFactMatch,
  formatHostAttribution,
  loopPlaybookRelPath,
  normalizeDesk,
  normalizeDispatchRecord,
  normalizeFactKey,
  normalizeInboxEntry,
  normalizeRegistry,
  redactWikiAuditText,
  renderNumberedWikiIndex,
  sanitizeDisplay,
  shortHash,
  stripHostAttribution,
  validateAndApplyTidyUpPlan,
} from './state.js'
import {
  MAX_DESK_SUBSCRIPTIONS,
  MAX_WEBHOOK_AUDIT_ENTRIES,
  normalizeSubscription,
  normalizeWebhookAuditEntry,
} from './subscriptions.js'
import { MAX_NEEDS_YOU_ITEMS, normalizeNeedsYouItem } from './needs-you.js'
import { MAX_PR_WATCHES_PER_DESK, normalizePrWatchRecord } from './pr-watch.js'
import { MAX_CUSTOM_TEMPLATES, normalizeDeskTemplate } from './templates.js'
import { archiveSynthesizedWorkerNotes, listWorkerNotes } from './shared-context.js'

function defaultWikiIndex(deskName) {
  return [
    `# ${deskName || 'Chief of Staff'} Wiki Index`,
    '',
    'Historical record of domain decisions, subsystem facts, retrospectives, operational loop playbooks, and friction proposals.',
    'Rules: date every claim (`YYYY-MM-DD`), cite `repo@commit` for code facts, mark superseded claims instead of erasing history.',
    '',
    '## Decisions',
    '',
    '## Subsystems',
    '',
    '## Loops',
    '',
    '## Retrospectives',
    '',
    '## Friction & Environment Proposals',
    '- [friction.md](friction.md) (2026-12-10): Recurring workflow friction and approved/proposed environment fixes. [keep]',
    '',
  ].join('\n')
}

function defaultLoopPlaybookMarkdown({ loopId, name, mode = 'report_only', allowedProjects = [], cron = '' }) {
  const title = name || loopId
  const modeNote = mode === 'autonomy_l2'
    ? `autonomy_l2 (scoped L2 auto-dispatch for [${allowedProjects.join(', ')}] in isolated worktrees, strictly stopping at uncommitted local edits)`
    : 'report_only (read-only triage, Wiki notes, decision briefs, and L3 Action Cards only)'
  return [
    `# Loop Playbook: ${title}`,
    '',
    `- Loop ID: \`${loopId}\``,
    `- Mode: ${modeNote}`,
    ...(cron ? [`- Schedule: \`${cron}\``] : []),
    '',
    '## Checklist',
    '1. Run `cos_overview` to inspect current desk radar, unconsumed inbox items, and pending reviews.',
    '2. Gather concise evidence and check recent desk Wiki notes before proposing actions.',
    mode === 'autonomy_l2'
      ? '3. Only dispatch scoped pre-investigations within the authorized project whitelist (isolated worktree, stop at uncommitted diff). For risky or cross-project work, propose an L3 Action Card or submit a decision brief with cos_artifact.'
      : '3. Summarize actionable findings for owner approval. Propose an L3 Action Card or submit a decision brief with cos_artifact.',
    `4. If nothing requires owner action, record silent notes if needed and reply exact \`${BOT_QUIET_MARKER}\`.`,
    '',
  ].join('\n')
}

const DEFAULT_FRICTION_MD = [
  '# Friction & Environment Proposals',
  '',
  'Track recurring agent friction, root causes, and concrete environment/tooling proposals (always offered to owner before modifying setup).',
  '',
].join('\n')

function resolveDshHome(override) {
  if (typeof override === 'string' && override.trim()) return resolvePath(override.trim())
  const env = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  if (env) return resolvePath(env)
  return join(homedir(), '.dsh')
}

async function writeFileAtomic(filePath, content, { mode } = {}) {
  await mkdir(dirname(filePath), mode ? { recursive: true, mode: 0o700 } : { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${randomUUID().slice(0, 8)}`
  await writeFile(tmp, content, mode ? { encoding: 'utf8', mode } : 'utf8')
  if (mode) await chmod(tmp, mode).catch(() => {})
  try {
    await rename(tmp, filePath)
  } catch (err) {
    await rm(tmp, { force: true }).catch(() => {})
    throw err
  }
}

function parseLegacyScalar(raw) {
  const s = raw.trim()
  if (s === 'null' || s === '~' || s === '') return null
  if (s === 'true') return true
  if (s === 'false') return false
  if (/^-?\d+$/.test(s)) return Number(s)
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith('\'') && s.endsWith('\''))) {
    try { return JSON.parse(s) } catch { return s.slice(1, -1) }
  }
  return s
}

function parseLegacyDeskYaml(text) {
  const out = { id: DEFAULT_DESK_ID, name: '全局总控', scope: 'all', historySessionIds: [] }
  let inHistory = false
  for (const rawLine of String(text ?? '').split('\n')) {
    const line = rawLine.trimEnd()
    if (!line.trim() || line.trim().startsWith('#')) continue
    if (inHistory && /^\s*-\s+/.test(line)) {
      const val = parseLegacyScalar(line.replace(/^\s*-\s+/, ''))
      if (typeof val === 'string' && val) out.historySessionIds.push(val)
      continue
    }
    inHistory = false
    const idx = line.indexOf(':')
    if (idx <= 0) continue
    const key = line.slice(0, idx).trim()
    const valRaw = line.slice(idx + 1).trim()
    if (key === 'historySessionIds') {
      if (valRaw === '[]') out.historySessionIds = []
      else if (valRaw === '') inHistory = true
      continue
    }
    out[key] = parseLegacyScalar(valRaw)
  }
  return normalizeDesk(out, DEFAULT_DESK_ID)
}

function displayKey(...parts) {
  if (parts.some(part => typeof part !== 'string' || !part.trim())) throw new TypeError('Missing action display key')
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex')
}

function actionDisplayPair(entry) {
  const current = entry?.current && sanitizeDisplay(entry.current)
  if (!current) return null
  const related = entry.related && sanitizeDisplay(entry.related)
  return related ? { current, related } : { current }
}

function safeDeskId(deskId) {
  const clean = typeof deskId === 'string' ? deskId.trim() : ''
  if (!clean || !DESK_ID_RE.test(clean)) return DEFAULT_DESK_ID
  return clean
}

function isSafeRelativeWikiPath(wikiDir, relPath) {
  const clean = String(relPath ?? '').replaceAll('\\', '/').replace(/^\/+/, '').trim()
  if (!clean || clean.includes('\0') || isAbsolute(clean)) return null
  if (!clean.endsWith('.md')) return null
  const full = resolvePath(wikiDir, clean)
  const rel = relative(wikiDir, full)
  if (!rel || rel.startsWith('..') || rel.includes(`..${sep}`) || isAbsolute(rel)) return null
  return { rel: rel.replaceAll('\\', '/'), full }
}

async function listMarkdownFiles(rootDir, curDir = rootDir, out = []) {
  let entries
  try {
    entries = await readdir(curDir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const full = join(curDir, entry.name)
    if (entry.isDirectory()) {
      await listMarkdownFiles(rootDir, full, out)
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      out.push(relative(rootDir, full).replaceAll('\\', '/'))
    }
  }
  return out.toSorted()
}

export function createCosStore({ dshHome } = {}) {
  const home = resolveDshHome(dshHome)
  const boardRoot = join(home, 'fs', 'board')
  const cosDir = join(boardRoot, 'chief-of-staff')
  const desksRoot = join(cosDir, 'desks')
  const archivedRoot = join(cosDir, '_archived')
  const registryPath = join(cosDir, 'desks.yaml')
  const sharedRulesPath = join(cosDir, 'shared-rules.md')
  const legacyDeskPath = join(cosDir, 'desk.yaml')
  const legacyInboxPath = join(cosDir, 'inbox.jsonl')
  const legacyWikiDir = join(boardRoot, 'wiki')
  let queue = Promise.resolve()
  let sharedRulesCache = null
  let registryCache = null
  const ensuredDeskDirs = new Set()
  const inboxCache = new Map()
  const dispatchesCache = new Map()
  const dispatchPendingCache = new Map()
  const wikiIndexCache = new Map()
  const workerNotesCache = new Map()
  let stateRev = 0
  let registryRev = 0
  let inboxRev = 0
  let dispatchesRev = 0
  let wikiRev = 0

  const bumpRev = kind => {
    stateRev += 1
    if (kind === 'registry') registryRev += 1
    else if (kind === 'inbox') inboxRev += 1
    else if (kind === 'dispatches') dispatchesRev += 1
    else if (kind === 'wiki') wikiRev += 1
  }

  async function statSharedRules() {
    try {
      const st = await stat(sharedRulesPath)
      return { exists: true, mtimeMs: st.mtimeMs, size: st.size }
    } catch {
      return { exists: false, mtimeMs: 0, size: -1 }
    }
  }

  const serialize = fn => {
    const next = queue.then(fn, fn)
    queue = next.catch(() => {})
    return next
  }

  const deskDirOf = deskId => join(desksRoot, safeDeskId(deskId))
  const deskWikiDirOf = deskId => join(deskDirOf(deskId), 'wiki')
  const deskWorkerNotesDirOf = deskId => join(deskDirOf(deskId), 'worker-notes')
  const deskInboxPathOf = deskId => join(deskDirOf(deskId), 'inbox.jsonl')
  const deskDispatchesPathOf = deskId => join(deskDirOf(deskId), 'dispatches.json')
  const dispatchPendingPathOf = deskId => join(deskDirOf(deskId), 'dispatch-pending.json')
  const deskSubscriptionsPathOf = deskId => join(deskDirOf(deskId), 'subscriptions.json')
  const deskNeedsYouPathOf = deskId => join(deskDirOf(deskId), 'needs-you.json')
  const deskPrWatchesPathOf = deskId => join(deskDirOf(deskId), 'pr-watches.json')
  const deskConsultChatsPathOf = deskId => join(deskDirOf(deskId), 'consult-chats.json')
  const customTemplatesPath = join(cosDir, 'desks-templates.json')
  const privateCosDir = join(home, 'chief-of-staff')
  const wikiHistoryDir = join(privateCosDir, 'wiki-history')
  const wikiRetiredDir = join(privateCosDir, 'wiki-retired')
  const wikiHistoryPathOf = deskId => join(wikiHistoryDir, `${safeDeskId(deskId)}.jsonl`)
  const wikiRetiredPathOf = deskId => join(wikiRetiredDir, `${safeDeskId(deskId)}.json`)
  const webhookConfigPath = join(privateCosDir, 'webhook-config.json')
  const webhookSecretsPath = join(privateCosDir, 'webhook-secrets.json')
  const webhookAuditPath = join(privateCosDir, 'webhook-audit.json')
  const subscriptionsCache = new Map()
  const needsYouCache = new Map()
  const prWatchesCache = new Map()
  const consultChatsCache = new Map()
  const wikiRetiredCache = new Map()
  const wikiIndexDriftCache = new Map()
  let customTemplatesCache = null
  let webhookConfigCache = null
  let webhookSecretsCache = null
  let webhookAuditCache = null
  const actionDisplayDir = sessionId => join(privateCosDir, 'action-displays', displayKey(sessionId))

  function extractWikiIndexBaseline(content, st) {
    const text = String(content ?? '')
    const lines = text.split('\n')
    const keepLines = []
    const bulletLines = []
    let section = ''
    for (const line of lines) {
      if (/^#{1,6}\s+/.test(line.trim())) {
        section = line.trim()
        continue
      }
      if (/\[keep\]/i.test(line)) keepLines.push({ line, section })
      if (/^\s*-\s+/.test(line)) bulletLines.push(line)
    }
    return {
      rev: shortHash(text),
      mtimeMs: st ? st.mtimeMs : 0,
      size: st ? st.size : Buffer.byteLength(text, 'utf8'),
      content: text,
      keepLines,
      bulletLines,
    }
  }

  async function recordWikiIndexBaseline(deskId, idxPath, content) {
    const id = safeDeskId(deskId)
    const st = await stat(idxPath).catch(() => null)
    wikiIndexDriftCache.set(id, extractWikiIndexBaseline(content, st))
  }

  async function readWikiHistoryRaw(deskId) {
    const id = safeDeskId(deskId)
    try {
      const text = await readFile(wikiHistoryPathOf(id), 'utf8')
      const out = []
      for (const rawLine of text.split('\n')) {
        const trimmed = rawLine.trim()
        if (!trimmed) continue
        try {
          const parsed = JSON.parse(trimmed)
          if (parsed && typeof parsed === 'object' && typeof parsed.id === 'string') out.push(parsed)
        } catch {}
      }
      return out.slice(-MAX_WIKI_HISTORY_ENTRIES)
    } catch {
      return []
    }
  }

  async function writeWikiHistoryRaw(deskId, records) {
    const id = safeDeskId(deskId)
    const bounded = (Array.isArray(records) ? records : []).slice(-MAX_WIKI_HISTORY_ENTRIES)
    const body = bounded.map(r => JSON.stringify(r)).join('\n') + (bounded.length > 0 ? '\n' : '')
    await writeFileAtomic(wikiHistoryPathOf(id), body, { mode: 0o600 })
  }

  async function appendWikiHistoryRecord(deskId, rawRec) {
    const id = safeDeskId(deskId)
    const summary = redactWikiAuditText(String(rawRec.summary ?? '')).replace(/\s+/g, ' ').trim().slice(0, 200)
    let beforeContent = null
    let undoable = rawRec.undoable !== false
    if (typeof rawRec.beforeContent === 'string') {
      const redacted = redactWikiAuditText(rawRec.beforeContent)
      if (Buffer.byteLength(redacted, 'utf8') <= MAX_WIKI_HISTORY_SNAPSHOT_BYTES) {
        beforeContent = redacted
      } else {
        beforeContent = null
        undoable = false
      }
    } else {
      undoable = false
    }
    const rec = {
      id: typeof rawRec.id === 'string' && rawRec.id.trim() ? rawRec.id.trim() : `wh_${randomUUID().slice(0, 12)}`,
      ts: typeof rawRec.ts === 'number' && Number.isFinite(rawRec.ts) ? rawRec.ts : Date.now(),
      deskId: id,
      action: String(rawRec.action ?? 'ingest'),
      actor: String(rawRec.actor ?? 'cos:unknown').slice(0, 64),
      page: String(rawRec.page ?? 'index.md').slice(0, 160),
      summary,
      beforeRev: typeof rawRec.beforeRev === 'string' ? rawRec.beforeRev : null,
      afterRev: String(rawRec.afterRev ?? ''),
      beforeContent,
      ...(Array.isArray(rawRec.affectedFactKeys) && rawRec.affectedFactKeys.length > 0
        ? { affectedFactKeys: rawRec.affectedFactKeys }
        : {}),
      undoable,
      undoneBy: rawRec.undoneBy ?? null,
    }
    const existing = await readWikiHistoryRaw(id)
    existing.push(rec)
    await writeWikiHistoryRaw(id, existing)
    return rec
  }

  async function readWikiRetiredRaw(deskId) {
    const id = safeDeskId(deskId)
    if (wikiRetiredCache.has(id)) return structuredClone(wikiRetiredCache.get(id))
    let data = { version: 1, entries: [] }
    try {
      const parsed = JSON.parse(await readFile(wikiRetiredPathOf(id), 'utf8'))
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.entries)) {
        data = {
          version: 1,
          entries: parsed.entries
            .filter(e => e && typeof e === 'object' && typeof e.factKey === 'string' && e.factKey)
            .slice(-MAX_WIKI_RETIRED_ENTRIES),
        }
      }
    } catch {}
    wikiRetiredCache.set(id, structuredClone(data))
    return data
  }

  async function writeWikiRetiredRaw(deskId, data) {
    const id = safeDeskId(deskId)
    const entries = (Array.isArray(data?.entries) ? data.entries : []).slice(-MAX_WIKI_RETIRED_ENTRIES)
    const next = { version: 1, entries }
    await writeFileAtomic(wikiRetiredPathOf(id), `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 })
    wikiRetiredCache.set(id, structuredClone(next))
    return next
  }

  async function addRetiredFacts(deskId, items) {
    if (!Array.isArray(items) || items.length === 0) return []
    const id = safeDeskId(deskId)
    const cur = await readWikiRetiredRaw(id)
    const byKey = new Map(cur.entries.map(e => [e.factKey, e]))
    const addedKeys = []
    for (const item of items) {
      const fk = normalizeFactKey(item.rawLine)
      if (!fk.normalized) continue
      byKey.delete(fk.factKey)
      byKey.set(fk.factKey, {
        factKey: fk.factKey,
        normalized: fk.normalized,
        page: String(item.page ?? 'index.md').slice(0, 160),
        retiredAt: typeof item.retiredAt === 'number' && Number.isFinite(item.retiredAt) ? item.retiredAt : Date.now(),
        reason: String(item.reason ?? 'retired').replace(/\s+/g, ' ').trim().slice(0, 200),
        historyId: String(item.historyId ?? ''),
      })
      addedKeys.push(fk.factKey)
    }
    if (addedKeys.length > 0) {
      await writeWikiRetiredRaw(id, { version: 1, entries: [...byKey.values()] })
    }
    return addedKeys
  }

  async function removeRetiredFacts(deskId, factKeys = [], historyId = '') {
    const keySet = new Set((Array.isArray(factKeys) ? factKeys : []).filter(Boolean))
    if (keySet.size === 0 && !historyId) return 0
    const id = safeDeskId(deskId)
    const cur = await readWikiRetiredRaw(id)
    const filtered = cur.entries.filter(e => !keySet.has(e.factKey) && (!historyId || e.historyId !== historyId))
    if (filtered.length === cur.entries.length) return 0
    await writeWikiRetiredRaw(id, { version: 1, entries: filtered })
    return cur.entries.length - filtered.length
  }

  async function appendToWikiArchive(deskId, items) {
    if (!Array.isArray(items) || items.length === 0) return
    const id = safeDeskId(deskId)
    const archivePath = join(deskWikiDirOf(id), 'archive.md')
    let existing = ''
    try {
      existing = await readFile(archivePath, 'utf8')
    } catch {
      existing = '# Archived Wiki Entries\n\n'
    }
    const isoDate = new Date().toISOString().slice(0, 10)
    const lines = items.map(item => {
      const cleanReason = String(item.reason ?? 'retired').replace(/\s+/g, ' ').trim().slice(0, 140)
      const cleanPage = String(item.page ?? 'index.md').trim()
      const cleanRaw = String(item.rawLine ?? '').replace(/[\r\n]+/g, ' ').trim()
      return `- ${isoDate} [archived from ${cleanPage} · reason: ${cleanReason}]: ${cleanRaw}`
    })
    const nextContent = `${existing.trimEnd()}\n${lines.join('\n')}\n`
    await writeFileAtomic(archivePath, nextContent)
  }

  async function actionDisplays(sessionId, cardId, entries, record) {
    const path = join(actionDisplayDir(sessionId), `${displayKey(cardId)}.json`)
    let stored = {}
    try {
      stored = JSON.parse(await readFile(path, 'utf8'))
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
    }
    const result = Object.create(null)
    let changed = false
    for (const entry of entries) {
      const key = displayKey(entry.itemId, entry.fingerprint)
      if (Object.hasOwn(stored, key)) {
        const pair = actionDisplayPair(stored[key])
        if (pair) result[entry.itemId] = pair
      } else if (record) {
        const pair = actionDisplayPair(entry)
        if (!pair) continue
        stored[key] = pair
        result[entry.itemId] = pair
        changed = true
      }
    }
    if (changed) await writeFileAtomic(path, `${JSON.stringify(stored)}\n`)
    return result
  }

  async function ensureDeskDirs(deskId, deskName = '') {
    const id = safeDeskId(deskId)
    if (ensuredDeskDirs.has(id)) return
    const wikiDir = deskWikiDirOf(id)
    const workerNotesDir = deskWorkerNotesDirOf(id)
    await Promise.all([
      mkdir(deskDirOf(id), { recursive: true }),
      mkdir(join(wikiDir, 'decisions'), { recursive: true }),
      mkdir(join(wikiDir, 'subsystems'), { recursive: true }),
      mkdir(join(wikiDir, 'loops'), { recursive: true }),
      mkdir(join(wikiDir, 'retros'), { recursive: true }),
      mkdir(join(workerNotesDir, '_synthesized'), { recursive: true }),
    ])
    const idxPath = join(wikiDir, 'index.md')
    try {
      await stat(idxPath)
    } catch {
      const initialIdx = defaultWikiIndex(deskName || (id === DEFAULT_DESK_ID ? 'Chief of Staff' : id))
      await writeFileAtomic(idxPath, initialIdx)
      await recordWikiIndexBaseline(id, idxPath, initialIdx)
      bumpRev('wiki')
    }
    const frictionPath = join(wikiDir, 'friction.md')
    try {
      await stat(frictionPath)
    } catch {
      await writeFileAtomic(frictionPath, DEFAULT_FRICTION_MD)
      bumpRev('wiki')
    }
    ensuredDeskDirs.add(id)
  }

  async function readRegistryRaw() {
    if (registryCache) return structuredClone(registryCache)
    try {
      const text = await readFile(registryPath, 'utf8')
      registryCache = normalizeRegistry(JSON.parse(text))
    } catch {
      registryCache = normalizeRegistry({})
    }
    return structuredClone(registryCache)
  }

  async function writeRegistryRaw(reg) {
    const normalized = normalizeRegistry({ ...reg, updatedAt: Date.now() })
    await writeFileAtomic(registryPath, `${JSON.stringify(normalized, null, 2)}\n`)
    registryCache = structuredClone(normalized)
    bumpRev('registry')
    return normalized
  }

  async function readInboxRaw(deskId) {
    const id = safeDeskId(deskId)
    if (inboxCache.has(id)) return structuredClone(inboxCache.get(id))
    let parsed = []
    try {
      const text = await readFile(deskInboxPathOf(id), 'utf8')
      const out = []
      for (const line of text.split('\n')) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          out.push(normalizeInboxEntry({ ...JSON.parse(trimmed), deskId: id }))
        } catch {}
      }
      parsed = out.slice(-MAX_INBOX_ENTRIES)
    } catch {
      parsed = []
    }
    inboxCache.set(id, structuredClone(parsed))
    return parsed
  }

  async function writeInboxRaw(deskId, entries) {
    const id = safeDeskId(deskId)
    const trimmed = entries.slice(-MAX_INBOX_ENTRIES)
    const body = trimmed.length ? `${trimmed.map(e => JSON.stringify(e)).join('\n')}\n` : ''
    await writeFileAtomic(deskInboxPathOf(id), body)
    inboxCache.set(id, structuredClone(trimmed))
    bumpRev('inbox')
    return trimmed
  }

  async function readDispatchesRaw(deskId) {
    const id = safeDeskId(deskId)
    if (dispatchesCache.has(id)) return structuredClone(dispatchesCache.get(id))
    let records = []
    try {
      const parsed = JSON.parse(await readFile(deskDispatchesPathOf(id), 'utf8'))
      if (!Array.isArray(parsed)) throw new Error('Invalid dispatch ledger')
      records = parsed.map(item => normalizeDispatchRecord({ ...item, deskId: id })).filter(Boolean).slice(-MAX_DISPATCH_RECORDS)
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
    }
    dispatchesCache.set(id, structuredClone(records))
    return records
  }

  async function writeDispatchesRaw(deskId, records) {
    const id = safeDeskId(deskId)
    const trimmed = records.slice(-MAX_DISPATCH_RECORDS)
    await writeFileAtomic(deskDispatchesPathOf(id), `${JSON.stringify(trimmed, null, 2)}\n`)
    dispatchesCache.set(id, structuredClone(trimmed))
    bumpRev('dispatches')
    return trimmed
  }

  async function readPendingRaw(id) {
    if (!dispatchPendingCache.has(id)) {
      let entries = []
      try {
        entries = JSON.parse(await readFile(dispatchPendingPathOf(id), 'utf8'))
        if (!Array.isArray(entries) || entries.some(e => !e?.dispatchId || !e.taskId || (e.record && !e.record.sessionId))) {
          throw new Error('Invalid pending dispatch ledger')
        }
      } catch (err) {
        if (err.code !== 'ENOENT') throw err
      }
      dispatchPendingCache.set(id, entries)
    }
    return dispatchPendingCache.get(id)
  }

  async function writePendingRaw(id, entries) {
    await writeFileAtomic(dispatchPendingPathOf(id), `${JSON.stringify(entries)}\n`)
    dispatchPendingCache.set(id, entries)
  }

  async function recoverDispatches(id) {
    const pending = await readPendingRaw(id)
    const records = await readDispatchesRaw(id)
    const started = pending.filter(entry => entry.record)
    if (!started.length) return records
    const saved = new Set(records.map(rec => rec.sessionId))
    const missing = started.filter(e => !saved.has(e.record.sessionId))
    if (missing.length) {
      const merged = records.concat(missing.map(e => normalizeDispatchRecord({ ...e.record, deskId: id })))
      try {
        await writeDispatchesRaw(id, merged)
      } catch {
        return records.concat(merged.slice(records.length).map(rec => ({ ...rec, bookkeepingPending: true })))
      }
    }
    await writePendingRaw(id, pending.filter(entry => !entry.record)).catch(() => {})
    return readDispatchesRaw(id)
  }

  return {
    home,
    boardRoot,
    cosDir,
    desksRoot,
    archivedRoot,
    registryPath,
    sharedRulesPath,
    deskDirOf,
    deskWikiDirOf,
    deskInboxPathOf,
    deskDispatchesPathOf,
    wikiHistoryDir,
    wikiRetiredDir,
    wikiHistoryPathOf,
    wikiRetiredPathOf,

    readActionDisplays(sessionId, cardId, entries) {
      return actionDisplays(sessionId, cardId, entries, false)
    },

    recordActionDisplays(sessionId, cardId, entries) {
      return serialize(() => actionDisplays(sessionId, cardId, entries, true))
    },

    removeActionDisplays(sessionId) {
      return serialize(async () => {
        const dir = actionDisplayDir(sessionId)
        const removed = `${dir}.removed.${randomUUID()}`
        try {
          await rename(dir, removed)
        } catch (err) {
          if (err.code === 'ENOENT') return
          throw err
        }
        await rm(removed, { recursive: true, force: true })
      })
    },

    async initialize() {
      await mkdir(desksRoot, { recursive: true })
      let reg = null
      try {
        const text = await readFile(registryPath, 'utf8')
        reg = normalizeRegistry(JSON.parse(text))
        registryCache = structuredClone(reg)
      } catch {
        let initialDesk = normalizeDesk({ id: DEFAULT_DESK_ID, name: '全局总控', scope: 'all' }, DEFAULT_DESK_ID)
        try {
          const legacyText = await readFile(legacyDeskPath, 'utf8')
          initialDesk = parseLegacyDeskYaml(legacyText)
        } catch {}
        reg = await writeRegistryRaw({ defaultDeskId: initialDesk.id, desks: [initialDesk] })
        await ensureDeskDirs(initialDesk.id, initialDesk.name)
        try {
          const oldInbox = await readFile(legacyInboxPath, 'utf8')
          if (oldInbox.trim()) await writeFileAtomic(deskInboxPathOf(initialDesk.id), oldInbox)
        } catch {}
        try {
          const oldPages = await listMarkdownFiles(legacyWikiDir)
          if (oldPages.length > 0) {
            await cp(legacyWikiDir, deskWikiDirOf(initialDesk.id), { recursive: true, force: false })
          }
        } catch {}
      }
      for (const d of reg.desks) {
        await ensureDeskDirs(d.id, d.name)
      }
      return reg
    },

    async getRegistry() {
      return readRegistryRaw()
    },

    updateRegistry(updater) {
      return serialize(async () => {
        const cur = await readRegistryRaw()
        const draft = typeof updater === 'function' ? await updater(cur) : { ...cur, ...updater }
        const next = await writeRegistryRaw(draft)
        for (const d of next.desks) {
          await ensureDeskDirs(d.id, d.name)
        }
        return next
      })
    },

    archiveDeskDir(deskId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        ensuredDeskDirs.delete(id)
        inboxCache.delete(id)
        dispatchesCache.delete(id)
        dispatchPendingCache.delete(id)
        wikiIndexCache.delete(id)
        wikiRetiredCache.delete(id)
        wikiIndexDriftCache.delete(id)
        workerNotesCache.delete(id)
        subscriptionsCache.delete(id)
        needsYouCache.delete(id)
        prWatchesCache.delete(id)
        consultChatsCache.delete(id)
        const src = deskDirOf(id)
        const stamp = new Date().toISOString().replace(/[:.]/g, '-')
        const dest = join(archivedRoot, `${id}-${stamp}`)
        await mkdir(archivedRoot, { recursive: true })
        try {
          await rename(src, dest)
          bumpRev('registry')
          return { archived: true, path: dest }
        } catch {
          return { archived: false, path: null }
        }
      })
    },

    getSharedRulesMeta: statSharedRules,

    invalidateSharedRulesCache() {
      sharedRulesCache = null
    },

    getRevisions() {
      return { stateRev, registryRev, inboxRev, dispatchesRev, wikiRev }
    },

    async readSharedRules() {
      const meta = await statSharedRules()
      if (
        sharedRulesCache
        && sharedRulesCache.exists === meta.exists
        && sharedRulesCache.mtimeMs === meta.mtimeMs
        && sharedRulesCache.size === meta.size
      ) {
        return sharedRulesCache.content
      }
      if (!meta.exists) {
        sharedRulesCache = { exists: false, mtimeMs: 0, size: -1, content: '' }
        return ''
      }
      try {
        const content = await readFile(sharedRulesPath, 'utf8')
        sharedRulesCache = { exists: true, mtimeMs: meta.mtimeMs, size: meta.size, content }
        return content
      } catch {
        sharedRulesCache = { exists: false, mtimeMs: 0, size: -1, content: '' }
        return ''
      }
    },

    async getInbox(deskId) {
      return readInboxRaw(deskId)
    },

    appendInboxChecked(deskId, entry, { dedupeWindowMs = null } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        await ensureDeskDirs(id)
        const cur = await readInboxRaw(id)
        const normalized = normalizeInboxEntry({ ...entry, deskId: id })
        const now = normalized.ts || Date.now()
        if (normalized.dedupeKey) {
          const dup = cur.findLast(item => {
            if (item.dedupeKey !== normalized.dedupeKey) return false
            if (typeof dedupeWindowMs === 'number' && Number.isFinite(dedupeWindowMs) && dedupeWindowMs > 0) {
              return Math.abs(now - (item.ts ?? 0)) < dedupeWindowMs
            }
            return true
          })
          if (dup) return { entry: dup, deduplicated: true }
        }
        const coalesceable = !normalized.dedupeKey && (normalized.kind === 'turn_ready' || normalized.kind === 'needs_attention')
          && (normalized.taskId || normalized.sessionId)
        if (coalesceable) {
          const matchIdx = cur.findLastIndex(item =>
            !item.dedupeKey
            && !item.consumedAt
            && !item.dismissedAt
            && item.kind === normalized.kind
            && (normalized.taskId ? item.taskId === normalized.taskId : true)
            && (normalized.sessionId ? item.sessionId === normalized.sessionId : true),
          )
          if (matchIdx >= 0) {
            const merged = {
              ...cur[matchIdx],
              ts: normalized.ts,
              audience: normalized.audience === 'owner' || cur[matchIdx].audience === 'owner' ? 'owner' : 'coordinator_only',
              identifier: normalized.identifier ?? cur[matchIdx].identifier,
              title: normalized.title ?? cur[matchIdx].title,
              projectId: normalized.projectId ?? cur[matchIdx].projectId,
              summary: normalized.summary || cur[matchIdx].summary,
              watch: normalized.watch === 'notify' || cur[matchIdx].watch === 'notify' ? 'notify' : 'inbox',
              attentionReason: normalized.attentionReason ?? cur[matchIdx].attentionReason,
              frictionSignals: normalized.frictionSignals ?? cur[matchIdx].frictionSignals,
              ...(normalized.diagnostics || cur[matchIdx].diagnostics ? { diagnostics: normalized.diagnostics ?? cur[matchIdx].diagnostics } : {}),
              consumedAt: null,
              dismissedAt: null,
            }
            cur[matchIdx] = merged
            await writeInboxRaw(id, cur)
            return { entry: merged, deduplicated: false }
          }
        }
        cur.push(normalized)
        await writeInboxRaw(id, cur)
        return { entry: normalized, deduplicated: false }
      })
    },

    appendInbox(deskId, entry, opts = {}) {
      return this.appendInboxChecked(deskId, entry, opts).then(res => res.entry)
    },

    updateInboxEntry(deskId, entryId, patch) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await readInboxRaw(id)
        const idx = cur.findIndex(item => item.id === entryId)
        if (idx < 0) return null
        const merged = normalizeInboxEntry({
          ...cur[idx],
          ...(typeof patch === 'function' ? patch(cur[idx]) : patch),
          id: cur[idx].id,
          deskId: id,
        })
        cur[idx] = merged
        await writeInboxRaw(id, cur)
        return merged
      })
    },

    markWorkerRelay(deskId, ids, { relayOutcome = null, delivered = false } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const selected = new Set(ids)
        const cur = await readInboxRaw(id)
        const now = Date.now()
        let changed = false
        for (const item of cur) {
          if (!selected.has(item.id) || (item.kind !== 'turn_ready' && item.kind !== 'needs_attention')) continue
          if (delivered && !item.deliveredAt) {
            item.deliveredAt = now
            changed = true
          }
          if (relayOutcome && item.relayOutcome !== relayOutcome) {
            item.relayOutcome = relayOutcome
            changed = true
          }
        }
        if (changed) await writeInboxRaw(id, cur)
        return cur
      })
    },

    markInboxConsumed(deskId, ids, { dismiss = false, acknowledge = false } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const idSet = new Set(Array.isArray(ids) ? ids : [])
        if (idSet.size === 0) return await readInboxRaw(id)
        const now = Date.now()
        const cur = await readInboxRaw(id)
        let changed = false
        const next = cur.map(item => {
          if (!idSet.has(item.id)) return item
          const curConsumed = item.consumedAt && item.consumedAt > 0 ? item.consumedAt : null
          const curDismissed = item.dismissedAt && item.dismissedAt > 0 ? item.dismissedAt : null
          if (acknowledge && !item.acknowledgedAt && (item.kind === 'turn_ready' || item.kind === 'needs_attention')) {
            item = { ...item, acknowledgedAt: now }
            changed = true
          }
          if (dismiss) {
            if (curDismissed && curConsumed) return item
            changed = true
            return { ...item, dismissedAt: curDismissed ?? now, consumedAt: curConsumed ?? now }
          }
          if (curConsumed) return item
          changed = true
          return { ...item, consumedAt: now }
        })
        if (changed) await writeInboxRaw(id, next)
        return next
      })
    },

    consumeNeedsAttentionForTask(deskId, { taskId = null, identifier = null, excludeSessionId = null } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await readInboxRaw(id)
        const cleanTaskId = typeof taskId === 'string' && taskId.trim() ? taskId.trim() : null
        const cleanIdent = typeof identifier === 'string' && identifier.trim() ? identifier.trim() : null
        const cleanExcludeSid = typeof excludeSessionId === 'string' && excludeSessionId.trim() ? excludeSessionId.trim() : null
        if (!cleanTaskId && !cleanIdent) return { consumed: 0, inbox: cur }
        const now = Date.now()
        let consumed = 0
        const next = cur.map(item => {
          if (item.kind !== 'needs_attention' || item.consumedAt || item.dismissedAt) return item
          const matchesTask = (cleanTaskId && item.taskId === cleanTaskId) || (cleanIdent && item.identifier === cleanIdent)
          if (!matchesTask) return item
          if (cleanExcludeSid && item.sessionId === cleanExcludeSid) return item
          consumed += 1
          return { ...item, consumedAt: now }
        })
        if (consumed > 0) await writeInboxRaw(id, next)
        return { consumed, inbox: next }
      })
    },

    consumeAcpInteractionAttention(deskId, { sessionId = null, interactionId = null } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cleanSid = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : null
        if (!cleanSid) return { consumed: 0, inbox: await readInboxRaw(id) }
        const cleanInteractionId = typeof interactionId === 'string' && interactionId.trim() ? interactionId.trim() : null
        const prefix = `acp-interaction:${id}:${cleanSid}:`
        const exactKey = cleanInteractionId ? `${prefix}${cleanInteractionId}` : null
        const cur = await readInboxRaw(id)
        const now = Date.now()
        let consumed = 0
        const next = cur.map(item => {
          if (item.kind !== 'needs_attention' || item.consumedAt || item.dismissedAt) return item
          if (typeof item.dedupeKey !== 'string') return item
          if (exactKey ? item.dedupeKey !== exactKey : !item.dedupeKey.startsWith(prefix)) return item
          consumed += 1
          return { ...item, consumedAt: now }
        })
        if (consumed > 0) await writeInboxRaw(id, next)
        return { consumed, inbox: next }
      })
    },

    consumeUnblockedForTask(deskId, { taskId = null, identifier = null } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await readInboxRaw(id)
        const cleanTaskId = typeof taskId === 'string' && taskId.trim() ? taskId.trim() : null
        const cleanIdent = typeof identifier === 'string' && identifier.trim() ? identifier.trim() : null
        if (!cleanTaskId && !cleanIdent) return { consumed: 0, inbox: cur }
        const now = Date.now()
        let consumed = 0
        const next = cur.map(item => {
          if (item.kind !== 'task_unblocked' || item.consumedAt || item.dismissedAt) return item
          const matchesTask = (cleanTaskId && item.taskId === cleanTaskId) || (cleanIdent && item.identifier === cleanIdent)
          if (!matchesTask) return item
          consumed += 1
          return { ...item, consumedAt: now }
        })
        if (consumed > 0) await writeInboxRaw(id, next)
        return { consumed, inbox: next }
      })
    },

    dismissRetroCandidatesBySession(deskId, sessionId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await readInboxRaw(id)
        const cleanSid = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : ''
        if (!cleanSid) return { dismissed: 0, inbox: cur }
        const now = Date.now()
        let dismissed = 0
        const next = cur.map(item => {
          if (item.kind !== 'retro_candidate' || item.dismissedAt) return item
          if (item.sessionId !== cleanSid) return item
          dismissed += 1
          const curConsumed = item.consumedAt && item.consumedAt > 0 ? item.consumedAt : null
          return { ...item, dismissedAt: now, consumedAt: curConsumed ?? now }
        })
        if (dismissed > 0) await writeInboxRaw(id, next)
        return { dismissed, inbox: next }
      })
    },

    getDispatches(deskId) {
      return serialize(() => recoverDispatches(safeDeskId(deskId)))
    },

    getAllDispatches(registry) {
      return serialize(async () => {
        const reg = registry ?? await readRegistryRaw()
        const lists = await Promise.all(reg.desks.map(d => recoverDispatches(safeDeskId(d.id))))
        return lists.flat()
      })
    },

    findSessionOwner(sessionId, registry) {
      return serialize(async () => {
        const cleanSid = typeof sessionId === 'string' ? sessionId.trim() : ''
        if (!cleanSid) return null
        const reg = registry ?? await readRegistryRaw()
        for (const desk of reg.desks ?? []) {
          if (desk.activeSessionId === cleanSid) {
            return { kind: 'desk_session', deskId: desk.id, deskName: desk.name, record: null }
          }
        }
        for (const desk of reg.desks ?? []) {
          const id = safeDeskId(desk.id)
          const [dispatches, pending] = await Promise.all([
            recoverDispatches(id),
            readPendingRaw(id),
          ])
          const existing = dispatches.find(item => item.sessionId === cleanSid)
          if (existing) {
            return { kind: 'dispatch', deskId: id, deskName: desk.name, record: structuredClone(existing) }
          }
          const pendingMatch = pending.find(entry => entry.sessionId === cleanSid || entry.record?.sessionId === cleanSid)
          if (pendingMatch) {
            return { kind: 'pending_dispatch', deskId: id, deskName: desk.name, record: structuredClone(pendingMatch.record ?? pendingMatch) }
          }
        }
        return null
      })
    },

    adoptDispatch(deskId, record, { registry } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const norm = normalizeDispatchRecord({ ...record, deskId: id })
        if (!norm) return { ok: false, code: 'invalid_record', record: null }
        const reg = registry ?? await readRegistryRaw()
        for (const desk of reg.desks ?? []) {
          if (desk.activeSessionId === norm.sessionId) {
            return {
              ok: false,
              code: 'cannot_adopt_desk_session',
              ownerDeskId: desk.id,
              ownerDeskName: desk.name,
            }
          }
        }
        let existingInTarget = null
        for (const desk of reg.desks ?? []) {
          const did = safeDeskId(desk.id)
          const [dispatches, pending] = await Promise.all([
            recoverDispatches(did),
            readPendingRaw(did),
          ])
          const found = dispatches.find(item => item.sessionId === norm.sessionId)
          if (found) {
            if (did === id) {
              existingInTarget = found
              continue
            }
            return {
              ok: false,
              code: 'worker_owned_by_another_desk',
              ownerDeskId: did,
              ownerDeskName: desk.name,
              record: structuredClone(found),
            }
          }
          const pendingMatch = pending.find(entry => entry.sessionId === norm.sessionId || entry.record?.sessionId === norm.sessionId)
          if (pendingMatch && did !== id) {
            return {
              ok: false,
              code: 'worker_owned_by_another_desk',
              ownerDeskId: did,
              ownerDeskName: desk.name,
            }
          }
        }
        if (existingInTarget) {
          return { ok: true, alreadyTracked: true, record: structuredClone(existingInTarget) }
        }
        await ensureDeskDirs(id)
        const cur = await readDispatchesRaw(id)
        const filtered = cur.filter(item => item.sessionId !== norm.sessionId)
        filtered.push(norm)
        await writeDispatchesRaw(id, filtered)
        return { ok: true, alreadyTracked: false, record: norm }
      })
    },

    getPendingDispatches(deskId) {
      return serialize(async () => structuredClone(await readPendingRaw(safeDeskId(deskId))))
    },

    prepareDispatch(deskId, intent) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const pending = await readPendingRaw(id)
        if (pending.length >= MAX_DISPATCH_RECORDS) throw new Error('Too many unresolved dispatches')
        await writePendingRaw(id, [...pending, structuredClone(intent)])
      })
    },

    bindPreparedDispatch(deskId, dispatchId, sessionId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const pending = await readPendingRaw(id)
        const entry = pending.find(e => e.dispatchId === dispatchId)
        if (!entry || entry.sessionId) throw new Error('Dispatch reservation lost')
        await writePendingRaw(id, pending.map(e => e === entry ? { ...entry, sessionId } : e))
      })
    },

    cancelPreparedDispatch(deskId, dispatchId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const pending = await readPendingRaw(id)
        await writePendingRaw(id, pending.filter(e => e.dispatchId !== dispatchId || e.record))
      })
    },

    recordDispatch(deskId, record) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const norm = normalizeDispatchRecord({ ...record, deskId: id })
        if (!norm) return null
        if (record.dispatchId) {
          const pending = await readPendingRaw(id)
          const next = pending.map(e => e.dispatchId === record.dispatchId ? { ...e, record: norm } : e)
          if (next.some(e => e.record === norm)) {
            dispatchPendingCache.set(id, next)
            bumpRev('dispatches')
            await writePendingRaw(id, next).catch(() => {})
            const recovered = await recoverDispatches(id)
            return recovered.find(r => r.sessionId === norm.sessionId)
          }
        }
        await ensureDeskDirs(id)
        const cur = await readDispatchesRaw(id)
        const filtered = cur.filter(item => item.sessionId !== norm.sessionId)
        filtered.push(norm)
        await writeDispatchesRaw(id, filtered)
        return norm
      })
    },

    markDispatchSettled(deskId, sessionId, turnKey = null) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await recoverDispatches(id)
        let changed = false
        const now = Date.now()
        const next = cur.map(item => {
          if (item.sessionId !== sessionId) return item
          if (turnKey ? item.latestCompletedTurnKey === turnKey : item.settledAt) return item
          changed = true
          return { ...item, settledAt: item.settledAt ?? now, ...(turnKey ? { latestCompletedTurnKey: turnKey } : {}) }
        })
        if (changed) await writeDispatchesRaw(id, next)
        return turnKey ? changed : next
      })
    },

    updateDispatchRecord(deskId, sessionId, patch) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await recoverDispatches(id)
        let updated = null
        const next = cur.map(item => {
          if (item.sessionId !== sessionId) return item
          const merged = normalizeDispatchRecord({
            ...item,
            ...(typeof patch === 'function' ? patch(item) : patch),
            sessionId: item.sessionId,
            deskId: id,
          })
          if (!merged) return item
          updated = merged
          return merged
        })
        if (updated) await writeDispatchesRaw(id, next)
        return updated
      })
    },

    async readWikiIndex(deskId, deskName = '') {
      const id = safeDeskId(deskId)
      const wikiDir = deskWikiDirOf(id)
      const idxPath = join(wikiDir, 'index.md')
      await ensureDeskDirs(id, deskName)
      let st = null
      try {
        st = await stat(idxPath)
      } catch {
        ensuredDeskDirs.delete(id)
        wikiIndexCache.delete(id)
        await ensureDeskDirs(id, deskName)
        st = await stat(idxPath).catch(() => null)
      }
      const cached = wikiIndexCache.get(id)
      if (cached && st && cached.mtimeMs === st.mtimeMs && cached.size === st.size && cached.wikiRev === wikiRev) {
        return { ...cached.data, pages: [...cached.data.pages] }
      }
      const content = await readFile(idxPath, 'utf8')
      const pages = await listMarkdownFiles(wikiDir)
      const data = {
        deskId: id,
        root: wikiDir,
        path: idxPath,
        rev: shortHash(content),
        content,
        numbered: renderNumberedWikiIndex(content),
        pages,
      }
      if (st) {
        wikiIndexCache.set(id, { mtimeMs: st.mtimeMs, size: st.size, wikiRev, data })
        wikiIndexDriftCache.set(id, extractWikiIndexBaseline(content, st))
      }
      return { ...data, pages: [...pages] }
    },

    async readWikiPage(deskId, relPath) {
      const id = safeDeskId(deskId)
      const wikiDir = deskWikiDirOf(id)
      await ensureDeskDirs(id)
      const resolved = isSafeRelativeWikiPath(wikiDir, relPath)
      if (!resolved) throw new Error('Invalid wiki page path (must be relative .md under desk wiki/)')
      const content = await readFile(resolved.full, 'utf8')
      return {
        deskId: id,
        path: resolved.rel,
        fullPath: resolved.full,
        rev: shortHash(content),
        content,
      }
    },

    async readLoopPlaybook(deskId, loopId) {
      const id = safeDeskId(deskId)
      const cleanLoop = typeof loopId === 'string' ? loopId.trim() : ''
      if (!cleanLoop || !LOOP_ID_RE.test(cleanLoop)) {
        throw new Error('Invalid loopId for playbook read')
      }
      const wikiDir = deskWikiDirOf(id)
      await ensureDeskDirs(id)
      const relPath = loopPlaybookRelPath(cleanLoop)
      const resolved = isSafeRelativeWikiPath(wikiDir, relPath)
      if (!resolved) throw new Error('Invalid loop playbook path')
      try {
        const content = await readFile(resolved.full, 'utf8')
        return {
          exists: true,
          deskId: id,
          loopId: cleanLoop,
          path: resolved.rel,
          fullPath: resolved.full,
          rev: shortHash(content),
          content,
        }
      } catch {
        return {
          exists: false,
          deskId: id,
          loopId: cleanLoop,
          path: resolved.rel,
          fullPath: resolved.full,
          rev: '',
          content: '',
        }
      }
    },

    ensureLoopPlaybook(deskId, { loopId, name = '', mode = 'report_only', allowedProjects = [], cron = '', content = null, overwrite = false } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cleanLoop = typeof loopId === 'string' ? loopId.trim() : ''
        if (!cleanLoop || !LOOP_ID_RE.test(cleanLoop)) {
          throw new Error('Invalid loopId for playbook write')
        }
        const wikiDir = deskWikiDirOf(id)
        const idxPath = join(wikiDir, 'index.md')
        await ensureDeskDirs(id)
        const relPath = loopPlaybookRelPath(cleanLoop)
        const resolved = isSafeRelativeWikiPath(wikiDir, relPath)
        if (!resolved) throw new Error('Invalid loop playbook path')
        let existing = null
        try {
          existing = await readFile(resolved.full, 'utf8')
        } catch {
          existing = null
        }
        const hasProvided = typeof content === 'string'
        let nextContent = existing
        let created = false
        let updated = false
        if (existing === null) {
          created = true
          nextContent = hasProvided && content.trim()
            ? `${content.trimEnd().slice(0, MAX_LOOP_PLAYBOOK_CHARS)}\n`
            : defaultLoopPlaybookMarkdown({ loopId: cleanLoop, name, mode, allowedProjects, cron })
          await writeFileAtomic(resolved.full, nextContent)
          wikiIndexCache.delete(id)
          bumpRev('wiki')
        } else if (overwrite && hasProvided) {
          const trimmed = content.trimEnd().slice(0, MAX_LOOP_PLAYBOOK_CHARS)
          nextContent = trimmed ? `${trimmed}\n` : ''
          if (nextContent !== existing) {
            updated = true
            await writeFileAtomic(resolved.full, nextContent)
            wikiIndexCache.delete(id)
            bumpRev('wiki')
          }
        }
        try {
          const indexText = await readFile(idxPath, 'utf8')
          if (!indexText.includes(`(${resolved.rel})`)) {
            const isoDate = new Date().toISOString().slice(0, 10)
            const summary = `Operational loop playbook for "${name || cleanLoop}" (${mode}).`
            const entryLine = `- [${resolved.rel}](${resolved.rel}) (${isoDate}): ${summary} [keep]`
            const idxPos = indexText.indexOf('## Loops')
            let nextIndex
            if (idxPos >= 0) {
              const lineEnd = indexText.indexOf('\n', idxPos)
              const insertAt = lineEnd >= 0 ? lineEnd + 1 : indexText.length
              nextIndex = `${indexText.slice(0, insertAt)}${entryLine}\n${indexText.slice(insertAt)}`
            } else {
              nextIndex = `${indexText.trimEnd()}\n\n## Loops\n${entryLine}\n`
            }
            await writeFileAtomic(idxPath, nextIndex)
            await recordWikiIndexBaseline(id, idxPath, nextIndex)
            wikiIndexCache.delete(id)
            bumpRev('wiki')
          }
        } catch {}
        return {
          ok: true,
          exists: true,
          deskId: id,
          loopId: cleanLoop,
          path: resolved.rel,
          fullPath: resolved.full,
          created,
          updated,
          rev: shortHash(nextContent ?? ''),
          content: nextContent ?? '',
        }
      })
    },

    getWikiRetired(deskId) {
      return readWikiRetiredRaw(safeDeskId(deskId))
    },

    ingestWikiEntry(deskId, { page, title, claim, date, commitRef, keep = false, summaryForIndex = '', actor = 'cos:unknown', forceReadd = false }) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const wikiDir = deskWikiDirOf(id)
        const idxPath = join(wikiDir, 'index.md')
        await ensureDeskDirs(id)
        const resolved = isSafeRelativeWikiPath(wikiDir, page)
        if (!resolved) throw new Error('Invalid wiki page path (must be relative .md under desk wiki/)')
        const cleanClaim = stripHostAttribution(String(claim ?? '').trim())
        if (!cleanClaim) throw new Error('claim is required')
        const isoDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())
          ? date.trim()
          : new Date().toISOString().slice(0, 10)
        const cite = typeof commitRef === 'string' && commitRef.trim() ? ` (${commitRef.trim()})` : ''
        const keepTag = keep ? ' [keep]' : ''
        const rawCandidate = `- ${isoDate}${cite}: ${cleanClaim}${keepTag}`

        const retiredIndex = await readWikiRetiredRaw(id)
        const retiredHit = findRetiredFactMatch(rawCandidate, retiredIndex)
        if (retiredHit) {
          if (!forceReadd) {
            return {
              ok: false,
              deskId: id,
              code: 'readd_blocked',
              matchedFactKey: retiredHit.entry.factKey,
              archivedAt: retiredHit.entry.retiredAt,
              archivedReason: retiredHit.entry.reason,
              archivePath: 'archive.md',
              hint: 'Fact was previously retired. Read archive.md or ask owner to restore via Undo.',
            }
          }
          await removeRetiredFacts(id, [retiredHit.entry.factKey])
        }

        const cleanActor = typeof actor === 'string' && actor.trim() ? actor.trim() : 'cos:unknown'
        const bullet = formatHostAttribution(rawCandidate, cleanActor)

        let existing = ''
        let isNew = false
        try {
          existing = await readFile(resolved.full, 'utf8')
        } catch {
          isNew = true
          const heading = typeof title === 'string' && title.trim() ? title.trim() : resolved.rel.replace(/\.md$/, '')
          existing = `# ${heading}\n\n`
        }
        const beforeRev = isNew ? null : shortHash(existing)
        const nextPage = `${existing.trimEnd()}\n${bullet}\n`
        await writeFileAtomic(resolved.full, nextPage)
        if (resolved.rel === 'index.md') {
          await recordWikiIndexBaseline(id, idxPath, nextPage)
        }
        wikiIndexCache.delete(id)
        bumpRev('wiki')

        if (resolved.rel !== 'index.md') {
          const indexText = await readFile(idxPath, 'utf8')
          if (!indexText.includes(`(${resolved.rel})`)) {
            const sum = stripHostAttribution(summaryForIndex || cleanClaim).replace(/\s+/g, ' ').trim().slice(0, 120)
            const entryLine = formatHostAttribution(`- [${resolved.rel}](${resolved.rel}) (${isoDate}): ${sum}${keepTag}`, cleanActor)
            const sectionHint = resolved.rel.startsWith('decisions/')
              ? '## Decisions'
              : resolved.rel.startsWith('subsystems/')
                ? '## Subsystems'
                : resolved.rel.startsWith('loops/')
                  ? '## Loops'
                  : resolved.rel.startsWith('retros/')
                    ? '## Retrospectives'
                    : '## Friction & Environment Proposals'
            const idxPos = indexText.indexOf(sectionHint)
            let nextIndex
            if (idxPos >= 0) {
              const lineEnd = indexText.indexOf('\n', idxPos)
              const insertAt = lineEnd >= 0 ? lineEnd + 1 : indexText.length
              nextIndex = `${indexText.slice(0, insertAt)}${entryLine}\n${indexText.slice(insertAt)}`
            } else {
              nextIndex = `${indexText.trimEnd()}\n${entryLine}\n`
            }
            await writeFileAtomic(idxPath, nextIndex)
            await recordWikiIndexBaseline(id, idxPath, nextIndex)
          }
        }

        const afterRev = shortHash(nextPage)
        const histRec = await appendWikiHistoryRecord(id, {
          action: 'ingest',
          actor: cleanActor,
          page: resolved.rel,
          summary: `Ingest to ${resolved.rel}: ${cleanClaim.slice(0, 140)}`,
          beforeRev,
          afterRev,
          beforeContent: isNew ? '' : existing,
          undoable: true,
        })

        return {
          ok: true,
          deskId: id,
          path: resolved.rel,
          fullPath: resolved.full,
          created: isNew,
          rev: afterRev,
          entry: bullet,
          actor: cleanActor,
          historyId: histRec.id,
        }
      })
    },

    applyWikiTidyUp(deskId, { expectedRev, ops, actor = 'tidy-up', allowRetire = false, allowKeep = false, forceReadd = false } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const idxPath = join(deskWikiDirOf(id), 'index.md')
        await ensureDeskDirs(id)
        const cur = await readFile(idxPath, 'utf8')
        const curRev = shortHash(cur)
        if (typeof expectedRev === 'string' && expectedRev.trim() && expectedRev.trim() !== curRev) {
          return {
            ok: false,
            deskId: id,
            code: 'rev_conflict',
            error: `rev_conflict: expected ${expectedRev.trim()} but wiki/index.md is at ${curRev}`,
            rev: curRev,
          }
        }
        const retiredIndex = await readWikiRetiredRaw(id)
        const cleanActor = typeof actor === 'string' && actor.trim() ? actor.trim() : 'tidy-up'
        const outcome = validateAndApplyTidyUpPlan(cur, ops, {
          allowRetire: allowRetire === true,
          allowKeep: allowKeep === true,
          forceReadd: forceReadd === true,
          retiredIndex,
          actor: cleanActor,
        })
        if (!outcome.ok) return { ...outcome, deskId: id, rev: curRev }
        if (outcome.nextContent === cur) {
          return {
            ...outcome,
            deskId: id,
            rev: curRev,
            changed: false,
          }
        }
        await writeFileAtomic(idxPath, outcome.nextContent)
        await recordWikiIndexBaseline(id, idxPath, outcome.nextContent)
        wikiIndexCache.delete(id)
        bumpRev('wiki')

        const historyId = `wh_${randomUUID().slice(0, 12)}`
        let affectedFactKeys = []
        if (Array.isArray(outcome.removedLines) && outcome.removedLines.length > 0) {
          const archiveItems = outcome.removedLines.map(item => ({
            page: 'index.md',
            reason: 'tidy_up_retire',
            rawLine: item.raw,
            historyId,
          }))
          await appendToWikiArchive(id, archiveItems)
          affectedFactKeys = await addRetiredFacts(id, archiveItems)
        }
        if (forceReadd && Array.isArray(outcome.readdedFactKeys) && outcome.readdedFactKeys.length > 0) {
          await removeRetiredFacts(id, outcome.readdedFactKeys)
        }
        const afterRev = shortHash(outcome.nextContent)
        await appendWikiHistoryRecord(id, {
          id: historyId,
          action: 'apply_tidy_up',
          actor: cleanActor,
          page: 'index.md',
          summary: `Tidy-up index.md (+${outcome.stats.additions} ~${outcome.stats.replacements} -${outcome.stats.removals})`,
          beforeRev: curRev,
          afterRev,
          beforeContent: cur,
          affectedFactKeys,
          undoable: true,
        })
        return {
          ...outcome,
          deskId: id,
          rev: afterRev,
          actor: cleanActor,
          historyId,
        }
      })
    },

    forgetWikiEntry(deskId, { page = 'index.md', line = null, hash = '', fact = '', reason = '', expectedRev = '', actor = 'cos:unknown', allowKeep = false } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const wikiDir = deskWikiDirOf(id)
        const idxPath = join(wikiDir, 'index.md')
        await ensureDeskDirs(id)
        const cleanReason = typeof reason === 'string' ? reason.replace(/\s+/g, ' ').trim() : ''
        if (!cleanReason) {
          return { ok: false, deskId: id, code: 'missing_reason', error: 'reason is required' }
        }
        const cleanExpectedRev = typeof expectedRev === 'string' ? expectedRev.trim() : ''
        if (!cleanExpectedRev) {
          return { ok: false, deskId: id, code: 'missing_expected_rev', error: 'expectedRev is required' }
        }
        const resolved = isSafeRelativeWikiPath(wikiDir, page || 'index.md')
        if (!resolved) {
          return { ok: false, deskId: id, code: 'invalid_page', error: 'Invalid wiki page path (must be relative .md under desk wiki/)' }
        }
        if (resolved.rel === 'archive.md') {
          return { ok: false, deskId: id, code: 'cannot_forget_archive', error: 'Cannot forget entries from archive.md' }
        }
        let cur = ''
        try {
          cur = await readFile(resolved.full, 'utf8')
        } catch {
          return { ok: false, deskId: id, code: 'page_not_found', error: `Wiki page "${resolved.rel}" not found` }
        }
        const curRev = shortHash(cur)
        if (curRev !== cleanExpectedRev) {
          return {
            ok: false,
            deskId: id,
            code: 'rev_conflict',
            error: `rev_conflict: expected ${cleanExpectedRev} but ${resolved.rel} is at ${curRev}`,
            rev: curRev,
          }
        }
        const lines = cur.split('\n')
        let targetIdx = -1
        if (line !== null && line !== undefined) {
          const idx = typeof line === 'number' && Number.isInteger(line) ? line - 1 : -1
          if (idx < 0 || idx >= lines.length) {
            return { ok: false, deskId: id, code: 'line_out_of_range', error: 'line is out of range', rev: curRev }
          }
          const cleanHash = typeof hash === 'string' ? hash.trim() : ''
          if (!cleanHash || shortHash(lines[idx]) !== cleanHash) {
            return { ok: false, deskId: id, code: 'hash_mismatch', error: 'line hash mismatch', rev: curRev }
          }
          targetIdx = idx
        } else if (typeof fact === 'string' && fact.trim()) {
          const needle = fact.trim()
          const matches = []
          for (let i = 0; i < lines.length; i += 1) {
            if (lines[i].includes(needle)) matches.push(i)
          }
          if (matches.length === 0) {
            return { ok: false, deskId: id, code: 'fact_not_found', error: 'fact substring not found in target page', rev: curRev }
          }
          if (matches.length > 1) {
            return { ok: false, deskId: id, code: 'fact_ambiguous', error: `fact substring matched ${matches.length} lines; provide a unique substring or line+hash`, matchCount: matches.length, rev: curRev }
          }
          targetIdx = matches[0]
        } else {
          return { ok: false, deskId: id, code: 'missing_locator', error: 'Provide either { line, hash } or { fact }', rev: curRev }
        }

        const removedLine = lines[targetIdx]
        if (/\[keep\]/i.test(removedLine) && allowKeep !== true) {
          return { ok: false, deskId: id, code: 'protected_keep_line', error: 'Cannot forget a [keep]-protected line without owner allowKeep', rev: curRev }
        }

        const nextLines = [...lines.slice(0, targetIdx), ...lines.slice(targetIdx + 1)]
        const nextContent = nextLines.join('\n')
        const afterRev = shortHash(nextContent)
        const historyId = `wh_${randomUUID().slice(0, 12)}`
        const cleanActor = typeof actor === 'string' && actor.trim() ? actor.trim() : 'cos:unknown'

        await writeFileAtomic(resolved.full, nextContent)
        if (resolved.rel === 'index.md') {
          await recordWikiIndexBaseline(id, idxPath, nextContent)
        }
        const archiveItem = { page: resolved.rel, reason: cleanReason, rawLine: removedLine, historyId }
        await appendToWikiArchive(id, [archiveItem])
        const affectedFactKeys = await addRetiredFacts(id, [archiveItem])
        await appendWikiHistoryRecord(id, {
          id: historyId,
          action: 'forget',
          actor: cleanActor,
          page: resolved.rel,
          summary: `Forgot from ${resolved.rel}: ${cleanReason}`,
          beforeRev: curRev,
          afterRev,
          beforeContent: cur,
          affectedFactKeys,
          undoable: true,
        })
        wikiIndexCache.delete(id)
        bumpRev('wiki')
        return {
          ok: true,
          deskId: id,
          page: resolved.rel,
          removedLine,
          factKey: affectedFactKeys[0] ?? null,
          archivePath: 'archive.md',
          historyId,
          rev: afterRev,
        }
      })
    },

    async readWikiHistory(deskId, { limit = 20 } = {}) {
      const id = safeDeskId(deskId)
      const cap = typeof limit === 'number' && Number.isInteger(limit)
        ? Math.max(1, Math.min(50, limit))
        : 20
      const all = await readWikiHistoryRaw(id)
      return all.slice(-cap).toReversed().map(rec => ({
        id: rec.id,
        ts: rec.ts,
        deskId: rec.deskId ?? id,
        action: rec.action,
        actor: rec.actor,
        page: rec.page,
        summary: rec.summary,
        beforeRev: rec.beforeRev ?? null,
        afterRev: rec.afterRev ?? '',
        undoable: rec.undoable === true,
        undoneBy: rec.undoneBy ?? null,
        ...(Array.isArray(rec.affectedFactKeys) && rec.affectedFactKeys.length > 0 ? { affectedFactKeys: rec.affectedFactKeys } : {}),
      }))
    },

    undoWikiHistory(deskId, { historyId = '', force = false } = {}) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const wikiDir = deskWikiDirOf(id)
        const idxPath = join(wikiDir, 'index.md')
        await ensureDeskDirs(id)
        const cleanId = typeof historyId === 'string' ? historyId.trim() : ''
        if (!cleanId) {
          return { ok: false, deskId: id, code: 'missing_history_id', error: 'historyId is required' }
        }
        const records = await readWikiHistoryRaw(id)
        const targetIdx = records.findIndex(r => r.id === cleanId)
        if (targetIdx < 0) {
          return { ok: false, deskId: id, code: 'history_not_found', error: `History record "${cleanId}" not found` }
        }
        const rec = records[targetIdx]
        if (rec.undoable !== true || typeof rec.beforeContent !== 'string') {
          return { ok: false, deskId: id, code: 'not_undoable', error: `History record "${cleanId}" cannot be undone` }
        }
        if (rec.undoneBy) {
          return { ok: false, deskId: id, code: 'already_undone', undoneBy: rec.undoneBy, error: `History record "${cleanId}" was already undone by ${rec.undoneBy}` }
        }
        const resolved = isSafeRelativeWikiPath(wikiDir, rec.page || 'index.md')
        if (!resolved) {
          return { ok: false, deskId: id, code: 'invalid_page', error: 'Invalid wiki page path in history record' }
        }
        let cur = ''
        try {
          cur = await readFile(resolved.full, 'utf8')
        } catch {
          cur = ''
        }
        const curRev = shortHash(cur)
        if (force !== true && rec.afterRev && curRev !== rec.afterRev) {
          return {
            ok: false,
            deskId: id,
            code: 'rev_conflict',
            error: `rev_conflict: ${resolved.rel} changed since ${rec.id} (expected ${rec.afterRev}, current ${curRev})`,
            expectedRev: rec.afterRev,
            currentRev: curRev,
          }
        }
        await writeFileAtomic(resolved.full, rec.beforeContent)
        if (resolved.rel === 'index.md') {
          await recordWikiIndexBaseline(id, idxPath, rec.beforeContent)
        }
        const restoredFactKeys = Array.isArray(rec.affectedFactKeys) ? [...rec.affectedFactKeys] : []
        if (rec.action === 'forget' || rec.action === 'apply_tidy_up' || restoredFactKeys.length > 0) {
          await removeRetiredFacts(id, restoredFactKeys, rec.id)
        }
        const undoId = `wh_${randomUUID().slice(0, 12)}`
        const afterRev = shortHash(rec.beforeContent)
        records[targetIdx] = { ...rec, undoneBy: undoId }
        const redactedCur = redactWikiAuditText(cur)
        const canUndoUndo = Buffer.byteLength(redactedCur, 'utf8') <= MAX_WIKI_HISTORY_SNAPSHOT_BYTES
        const undoRec = {
          id: undoId,
          ts: Date.now(),
          deskId: id,
          action: 'undo',
          actor: `undo:${rec.id}`,
          page: resolved.rel,
          summary: redactWikiAuditText(`Undo ${rec.id} (${rec.action}) on ${resolved.rel}`).slice(0, 200),
          beforeRev: curRev,
          afterRev,
          beforeContent: canUndoUndo ? redactedCur : null,
          undoable: canUndoUndo,
          undoneBy: null,
        }
        records.push(undoRec)
        await writeWikiHistoryRaw(id, records)
        wikiIndexCache.delete(id)
        bumpRev('wiki')
        return {
          ok: true,
          deskId: id,
          page: resolved.rel,
          undoneHistoryId: rec.id,
          undoHistoryId: undoId,
          rev: afterRev,
          restoredFactKeys,
        }
      })
    },

    async checkAndRepairWikiDrift(deskId) {
      const id = safeDeskId(deskId)
      const baseline = wikiIndexDriftCache.get(id)
      if (!baseline) return { drifted: false, deskId: id }
      const idxPath = join(deskWikiDirOf(id), 'index.md')
      const quickStat = await stat(idxPath).catch(() => null)
      if (quickStat && quickStat.mtimeMs === baseline.mtimeMs && quickStat.size === baseline.size) {
        return { drifted: false, deskId: id }
      }
      return serialize(async () => {
        const curBaseline = wikiIndexDriftCache.get(id)
        if (!curBaseline) return { drifted: false, deskId: id }
        let cur = ''
        try {
          cur = await readFile(idxPath, 'utf8')
        } catch {
          cur = ''
        }
        const curRev = shortHash(cur)
        if (curRev === curBaseline.rev) {
          await recordWikiIndexBaseline(id, idxPath, cur)
          return { drifted: false, deskId: id }
        }
        const curLines = cur.split('\n')
        const curLineSet = new Set(curLines.map(l => l.trim()).filter(Boolean))
        const missingKeep = curBaseline.keepLines.filter(k => !curLineSet.has(k.line.trim()))
        const missingBullets = curBaseline.bulletLines.filter(b => !/\[keep\]/i.test(b) && !curLineSet.has(b.trim()))

        if (missingKeep.length > 0) {
          let repaired = cur
          for (const item of missingKeep) {
            if (item.section) {
              const secIdx = repaired.indexOf(item.section)
              if (secIdx >= 0) {
                const lineEnd = repaired.indexOf('\n', secIdx)
                const insertAt = lineEnd >= 0 ? lineEnd + 1 : repaired.length
                repaired = `${repaired.slice(0, insertAt)}${item.line}\n${repaired.slice(insertAt)}`
                continue
              }
            }
            repaired = `${repaired.trimEnd()}\n${item.line}\n`
          }
          await writeFileAtomic(idxPath, repaired)
          await recordWikiIndexBaseline(id, idxPath, repaired)
          wikiIndexCache.delete(id)
          bumpRev('wiki')
          const histRec = await appendWikiHistoryRecord(id, {
            action: 'drift_repaired',
            actor: 'tidy-up',
            page: 'index.md',
            summary: `Restored ${missingKeep.length} [keep] line(s) after external drift`,
            beforeRev: curBaseline.rev,
            afterRev: shortHash(repaired),
            beforeContent: curBaseline.content,
            undoable: true,
          })
          return {
            drifted: true,
            repaired: true,
            deskId: id,
            repairedKeepCount: missingKeep.length,
            missingBulletCount: missingBullets.length,
            historyId: histRec.id,
          }
        }

        if (missingBullets.length > 0) {
          await recordWikiIndexBaseline(id, idxPath, cur)
          wikiIndexCache.delete(id)
          bumpRev('wiki')
          const histRec = await appendWikiHistoryRecord(id, {
            action: 'external_drift_detected',
            actor: 'tidy-up',
            page: 'index.md',
            summary: `External edit removed ${missingBullets.length} line(s) from index.md`,
            beforeRev: curBaseline.rev,
            afterRev: curRev,
            beforeContent: curBaseline.content,
            undoable: true,
          })
          return {
            drifted: true,
            repaired: false,
            deskId: id,
            repairedKeepCount: 0,
            missingBulletCount: missingBullets.length,
            historyId: histRec.id,
          }
        }

        await recordWikiIndexBaseline(id, idxPath, cur)
        wikiIndexCache.delete(id)
        return { drifted: false, deskId: id }
      })
    },

    deskWorkerNotesDir(deskId) {
      return deskWorkerNotesDirOf(deskId)
    },

    async getWorkerNotes(deskId, opts = {}) {
      const id = safeDeskId(deskId)
      await ensureDeskDirs(id)
      const dir = deskWorkerNotesDirOf(id)
      const limit = Math.max(1, Number.isInteger(opts.limit) ? opts.limit : 20)
      const includeSynthesized = opts.includeSynthesized === true
      const [dirStat, synthStat] = await Promise.all([
        stat(dir).catch(() => null),
        includeSynthesized ? stat(join(dir, '_synthesized')).catch(() => null) : Promise.resolve(null),
      ])
      const dirMtimeMs = dirStat ? dirStat.mtimeMs : 0
      const synthMtimeMs = synthStat ? synthStat.mtimeMs : 0
      const optKey = `${limit}:${includeSynthesized ? 1 : 0}`
      const cached = workerNotesCache.get(id)
      if (
        cached
        && cached.dirMtimeMs === dirMtimeMs
        && (!includeSynthesized || cached.synthMtimeMs === synthMtimeMs)
        && cached.byOpt.has(optKey)
      ) {
        return structuredClone(cached.byOpt.get(optKey))
      }
      const notes = await listWorkerNotes(dir, { limit, includeSynthesized })
      const nextEntry = cached && cached.dirMtimeMs === dirMtimeMs && (!includeSynthesized || cached.synthMtimeMs === synthMtimeMs)
        ? cached
        : { dirMtimeMs, synthMtimeMs, byOpt: new Map() }
      if (includeSynthesized) nextEntry.synthMtimeMs = synthMtimeMs
      nextEntry.byOpt.set(optKey, structuredClone(notes))
      workerNotesCache.set(id, nextEntry)
      return notes
    },

    invalidateWorkerNotesCache(deskId) {
      if (deskId) workerNotesCache.delete(safeDeskId(deskId))
      else workerNotesCache.clear()
    },

    archiveWorkerNotes(deskId, fileNames = []) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        await ensureDeskDirs(id)
        const res = await archiveSynthesizedWorkerNotes(deskWorkerNotesDirOf(id), fileNames)
        workerNotesCache.delete(id)
        if (res.moved.length > 0) bumpRev('wiki')
        return res
      })
    },

    async getSubscriptions(deskId) {
      const id = safeDeskId(deskId)
      if (subscriptionsCache.has(id)) return structuredClone(subscriptionsCache.get(id))
      let items = []
      try {
        const parsed = JSON.parse(await readFile(deskSubscriptionsPathOf(id), 'utf8'))
        items = (Array.isArray(parsed) ? parsed : [])
          .map(raw => normalizeSubscription(raw, id))
          .filter(Boolean)
          .slice(0, MAX_DESK_SUBSCRIPTIONS)
      } catch {
        items = []
      }
      subscriptionsCache.set(id, structuredClone(items))
      return items
    },

    upsertSubscription(deskId, rawSub) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        await ensureDeskDirs(id)
        const cur = await this.getSubscriptions(id)
        const norm = normalizeSubscription({ ...rawSub, deskId: id }, id)
        if (!norm) throw new Error('Invalid subscription payload')
        const idx = cur.findIndex(s => s.id === norm.id)
        if (idx >= 0) {
          cur[idx] = { ...cur[idx], ...norm, createdAt: cur[idx].createdAt, updatedAt: Date.now() }
        } else {
          if (cur.length >= MAX_DESK_SUBSCRIPTIONS) {
            throw new Error(`Maximum ${MAX_DESK_SUBSCRIPTIONS} subscriptions per desk reached`)
          }
          cur.push(norm)
        }
        await writeFileAtomic(deskSubscriptionsPathOf(id), `${JSON.stringify(cur, null, 2)}\n`)
        subscriptionsCache.set(id, structuredClone(cur))
        bumpRev('extra')
        return cur.find(s => s.id === norm.id)
      })
    },

    updateSubscription(deskId, subscriptionId, updater) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await this.getSubscriptions(id)
        const idx = cur.findIndex(s => s.id === subscriptionId)
        if (idx < 0) return null
        const patch = typeof updater === 'function' ? updater(structuredClone(cur[idx])) : updater
        if (!patch) return cur[idx]
        const nextItem = normalizeSubscription({ ...cur[idx], ...patch, id: cur[idx].id, deskId: id, updatedAt: Date.now() }, id)
        if (!nextItem) return cur[idx]
        cur[idx] = nextItem
        await writeFileAtomic(deskSubscriptionsPathOf(id), `${JSON.stringify(cur, null, 2)}\n`)
        subscriptionsCache.set(id, structuredClone(cur))
        bumpRev('extra')
        return nextItem
      })
    },

    removeSubscription(deskId, subscriptionId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await this.getSubscriptions(id)
        const next = cur.filter(s => s.id !== subscriptionId)
        if (next.length === cur.length) return false
        await writeFileAtomic(deskSubscriptionsPathOf(id), `${JSON.stringify(next, null, 2)}\n`)
        subscriptionsCache.set(id, structuredClone(next))
        bumpRev('extra')
        return true
      })
    },

    async getNeedsYouItems(deskId) {
      const id = safeDeskId(deskId)
      if (needsYouCache.has(id)) return structuredClone(needsYouCache.get(id))
      let items = []
      try {
        const parsed = JSON.parse(await readFile(deskNeedsYouPathOf(id), 'utf8'))
        items = (Array.isArray(parsed) ? parsed : [])
          .map(raw => normalizeNeedsYouItem(raw, id))
          .filter(Boolean)
          .slice(-MAX_NEEDS_YOU_ITEMS)
      } catch {
        items = []
      }
      needsYouCache.set(id, structuredClone(items))
      return items
    },

    upsertNeedsYouItem(deskId, rawItem) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        await ensureDeskDirs(id)
        const cur = await this.getNeedsYouItems(id)
        const norm = normalizeNeedsYouItem({ ...rawItem, deskId: id }, id)
        if (!norm) throw new Error('Invalid Needs You item payload')
        const idx = cur.findIndex(it => it.id === norm.id || (norm.sourceKey && it.sourceKey === norm.sourceKey))
        if (idx >= 0) {
          cur[idx] = { ...cur[idx], ...norm, id: cur[idx].id, createdAt: cur[idx].createdAt, updatedAt: Date.now() }
        } else {
          cur.push(norm)
        }
        const trimmed = cur.slice(-MAX_NEEDS_YOU_ITEMS)
        await writeFileAtomic(deskNeedsYouPathOf(id), `${JSON.stringify(trimmed, null, 2)}\n`)
        needsYouCache.set(id, structuredClone(trimmed))
        bumpRev('extra')
        return trimmed.find(it => it.id === (idx >= 0 ? cur[idx].id : norm.id))
      })
    },

    updateNeedsYouItem(deskId, itemId, updater) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await this.getNeedsYouItems(id)
        const idx = cur.findIndex(it => it.id === itemId)
        if (idx < 0) return null
        const patch = typeof updater === 'function' ? updater(structuredClone(cur[idx])) : updater
        if (!patch) return cur[idx]
        const nextItem = normalizeNeedsYouItem({
          ...cur[idx],
          ...patch,
          id: cur[idx].id,
          deskId: id,
          updatedAt: Date.now(),
        }, id)
        if (!nextItem) return cur[idx]
        cur[idx] = nextItem
        await writeFileAtomic(deskNeedsYouPathOf(id), `${JSON.stringify(cur, null, 2)}\n`)
        needsYouCache.set(id, structuredClone(cur))
        bumpRev('extra')
        return nextItem
      })
    },

    async getPrWatches(deskId) {
      const id = safeDeskId(deskId)
      if (prWatchesCache.has(id)) return structuredClone(prWatchesCache.get(id))
      let items = []
      try {
        const parsed = JSON.parse(await readFile(deskPrWatchesPathOf(id), 'utf8'))
        items = (Array.isArray(parsed) ? parsed : [])
          .map(raw => normalizePrWatchRecord(raw, id))
          .filter(Boolean)
          .slice(0, MAX_PR_WATCHES_PER_DESK)
      } catch {
        items = []
      }
      prWatchesCache.set(id, structuredClone(items))
      return items
    },

    upsertPrWatch(deskId, rawWatch) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        await ensureDeskDirs(id)
        const cur = await this.getPrWatches(id)
        const norm = normalizePrWatchRecord({ ...rawWatch, deskId: id }, id)
        if (!norm) throw new Error('Invalid PR watch payload')
        const idx = cur.findIndex(w => w.id === norm.id)
        if (idx >= 0) {
          cur[idx] = { ...cur[idx], ...norm, id: cur[idx].id, createdAt: cur[idx].createdAt }
        } else {
          if (cur.length >= MAX_PR_WATCHES_PER_DESK) {
            throw new Error(`Maximum ${MAX_PR_WATCHES_PER_DESK} PR watches reached for desk "${id}"`)
          }
          cur.push(norm)
        }
        await writeFileAtomic(deskPrWatchesPathOf(id), `${JSON.stringify(cur, null, 2)}\n`)
        prWatchesCache.set(id, structuredClone(cur))
        bumpRev('extra')
        return structuredClone(cur.find(w => w.id === norm.id))
      })
    },

    updatePrWatchIfPresent(deskId, watchId, rawWatch, guard = null) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        await ensureDeskDirs(id)
        const cur = await this.getPrWatches(id)
        const idx = cur.findIndex(w => w.id === watchId)
        if (idx < 0) return { ok: false, reason: 'not_found', watch: null }
        const existing = cur[idx]
        if (typeof guard === 'function' && !guard(existing)) {
          return { ok: false, reason: 'changed', watch: structuredClone(existing) }
        }
        const norm = normalizePrWatchRecord({ ...rawWatch, deskId: id }, id)
        if (!norm) throw new Error('Invalid PR watch payload')
        cur[idx] = { ...existing, ...norm, id: existing.id, createdAt: existing.createdAt }
        await writeFileAtomic(deskPrWatchesPathOf(id), `${JSON.stringify(cur, null, 2)}\n`)
        prWatchesCache.set(id, structuredClone(cur))
        bumpRev('extra')
        return { ok: true, watch: structuredClone(cur[idx]) }
      })
    },

    removePrWatch(deskId, watchId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await this.getPrWatches(id)
        const next = cur.filter(w => w.id !== watchId)
        if (next.length === cur.length) return false
        await writeFileAtomic(deskPrWatchesPathOf(id), `${JSON.stringify(next, null, 2)}\n`)
        prWatchesCache.set(id, structuredClone(next))
        bumpRev('extra')
        return true
      })
    },

    async getConsultChats(deskId) {
      const id = safeDeskId(deskId)
      if (consultChatsCache.has(id)) return structuredClone(consultChatsCache.get(id))
      let items = []
      try {
        const parsed = JSON.parse(await readFile(deskConsultChatsPathOf(id), 'utf8'))
        items = Array.isArray(parsed) ? parsed.slice(-60) : []
      } catch {
        items = []
      }
      consultChatsCache.set(id, structuredClone(items))
      return items
    },

    recordConsultChat(deskId, record) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        await ensureDeskDirs(id)
        const cur = await this.getConsultChats(id)
        const clean = {
          id: String(record.id || `c_${randomUUID().slice(0, 12)}`),
          deskId: id,
          fromDeskId: String(record.fromDeskId || ''),
          fromDeskName: String(record.fromDeskName || record.fromDeskId || ''),
          subject: String(record.subject || '').slice(0, 120),
          questionPreview: String(record.questionPreview || '').slice(0, 320),
          replyPreview: String(record.replyPreview || '').slice(0, 600),
          sideChatSessionId: record.sideChatSessionId ? String(record.sideChatSessionId) : null,
          mailId: record.mailId ? String(record.mailId) : null,
          replyMailId: record.replyMailId ? String(record.replyMailId) : null,
          status: String(record.status || 'completed'),
          ...(typeof record.reason === 'string' && record.reason.trim() ? { reason: record.reason.trim().slice(0, 160) } : {}),
          archived: Boolean(record.archived),
          createdAt: Number.isInteger(record.createdAt) ? record.createdAt : Date.now(),
          updatedAt: Date.now(),
        }
        const idx = cur.findIndex(c => c.id === clean.id)
        if (idx >= 0) {
          const prev = cur[idx]
          if (clean.status === 'running' && prev.status && prev.status !== 'running') {
            return prev
          }
          cur[idx] = { ...prev, ...clean, createdAt: prev.createdAt }
        } else {
          cur.push(clean)
        }
        const trimmed = cur.slice(-60)
        await writeFileAtomic(deskConsultChatsPathOf(id), `${JSON.stringify(trimmed, null, 2)}\n`)
        consultChatsCache.set(id, structuredClone(trimmed))
        bumpRev('extra')
        return clean
      })
    },

    archiveConsultChat(deskId, consultId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const cur = await this.getConsultChats(id)
        const idx = cur.findIndex(c => c.id === consultId)
        if (idx < 0) return null
        cur[idx] = { ...cur[idx], archived: true, updatedAt: Date.now() }
        await writeFileAtomic(deskConsultChatsPathOf(id), `${JSON.stringify(cur, null, 2)}\n`)
        consultChatsCache.set(id, structuredClone(cur))
        bumpRev('extra')
        return cur[idx]
      })
    },

    async getCustomTemplates() {
      if (customTemplatesCache) return structuredClone(customTemplatesCache)
      let items = []
      try {
        const parsed = JSON.parse(await readFile(customTemplatesPath, 'utf8'))
        items = (Array.isArray(parsed) ? parsed : [])
          .map(raw => normalizeDeskTemplate(raw, { builtin: false }))
          .filter(Boolean)
          .slice(0, MAX_CUSTOM_TEMPLATES)
      } catch {
        items = []
      }
      customTemplatesCache = structuredClone(items)
      return items
    },

    saveCustomTemplate(rawTemplate) {
      return serialize(async () => {
        await mkdir(cosDir, { recursive: true })
        const cur = await this.getCustomTemplates()
        const norm = normalizeDeskTemplate(rawTemplate, { builtin: false })
        if (!norm) throw new Error('Invalid desk template payload')
        const idx = cur.findIndex(t => t.id === norm.id)
        if (idx >= 0) {
          cur[idx] = { ...cur[idx], ...norm, createdAt: cur[idx].createdAt, updatedAt: Date.now() }
        } else {
          if (cur.length >= MAX_CUSTOM_TEMPLATES) {
            throw new Error(`Maximum ${MAX_CUSTOM_TEMPLATES} custom templates reached`)
          }
          cur.push(norm)
        }
        await writeFileAtomic(customTemplatesPath, `${JSON.stringify(cur, null, 2)}\n`)
        customTemplatesCache = structuredClone(cur)
        bumpRev('extra')
        return cur.find(t => t.id === norm.id)
      })
    },

    deleteCustomTemplate(templateId) {
      return serialize(async () => {
        const cur = await this.getCustomTemplates()
        const next = cur.filter(t => t.id !== templateId)
        if (next.length === cur.length) return false
        await writeFileAtomic(customTemplatesPath, `${JSON.stringify(next, null, 2)}\n`)
        customTemplatesCache = structuredClone(next)
        bumpRev('extra')
        return true
      })
    },

    async getWebhookConfig() {
      if (webhookConfigCache) return structuredClone(webhookConfigCache)
      let parsed = null
      try {
        parsed = JSON.parse(await readFile(webhookConfigPath, 'utf8'))
      } catch {}
      const cfg = {
        enabled: parsed?.enabled === true,
        updatedAt: Number.isInteger(parsed?.updatedAt) ? parsed.updatedAt : null,
      }
      webhookConfigCache = structuredClone(cfg)
      return cfg
    },

    setWebhookConfig({ enabled }) {
      return serialize(async () => {
        const next = {
          enabled: enabled === true,
          updatedAt: Date.now(),
        }
        await writeFileAtomic(webhookConfigPath, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 })
        webhookConfigCache = structuredClone(next)
        bumpRev('extra')
        return next
      })
    },

    async _readWebhookSecretsMap() {
      if (webhookSecretsCache) return structuredClone(webhookSecretsCache)
      let secrets = {}
      try {
        const parsed = JSON.parse(await readFile(webhookSecretsPath, 'utf8'))
        if (parsed && typeof parsed === 'object' && parsed.secrets && typeof parsed.secrets === 'object' && !Array.isArray(parsed.secrets)) {
          secrets = parsed.secrets
        }
      } catch {}
      webhookSecretsCache = structuredClone(secrets)
      return secrets
    },

    async getWebhookSecret(deskId, subscriptionId) {
      const id = safeDeskId(deskId)
      const subId = typeof subscriptionId === 'string' ? subscriptionId.trim() : ''
      if (!subId) return null
      const map = await this._readWebhookSecretsMap()
      const entry = map[`${id}:${subId}`]
      return typeof entry?.secret === 'string' && entry.secret ? entry.secret : null
    },

    setWebhookSecret(deskId, subscriptionId, secret) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const subId = typeof subscriptionId === 'string' ? subscriptionId.trim() : ''
        if (!subId || typeof secret !== 'string' || !secret) throw new Error('Invalid webhook secret key')
        const map = await this._readWebhookSecretsMap()
        const key = `${id}:${subId}`
        const now = Date.now()
        const prev = map[key]
        map[key] = {
          secret,
          createdAt: Number.isInteger(prev?.createdAt) ? prev.createdAt : now,
          updatedAt: now,
        }
        await writeFileAtomic(webhookSecretsPath, `${JSON.stringify({ version: 1, secrets: map }, null, 2)}\n`, { mode: 0o600 })
        webhookSecretsCache = structuredClone(map)
        return true
      })
    },

    deleteWebhookSecret(deskId, subscriptionId) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const subId = typeof subscriptionId === 'string' ? subscriptionId.trim() : ''
        if (!subId) return false
        const map = await this._readWebhookSecretsMap()
        const key = `${id}:${subId}`
        if (!Object.prototype.hasOwnProperty.call(map, key)) return false
        delete map[key]
        await writeFileAtomic(webhookSecretsPath, `${JSON.stringify({ version: 1, secrets: map }, null, 2)}\n`, { mode: 0o600 })
        webhookSecretsCache = structuredClone(map)
        return true
      })
    },

    async _readWebhookAuditList() {
      if (webhookAuditCache) return structuredClone(webhookAuditCache)
      let list = []
      try {
        const parsed = JSON.parse(await readFile(webhookAuditPath, 'utf8'))
        if (Array.isArray(parsed)) {
          list = parsed
            .map(normalizeWebhookAuditEntry)
            .filter(Boolean)
            .slice(-MAX_WEBHOOK_AUDIT_ENTRIES)
        }
      } catch {}
      webhookAuditCache = structuredClone(list)
      return list
    },

    appendWebhookAudit(rawEntry) {
      return serialize(async () => {
        const entry = normalizeWebhookAuditEntry(rawEntry)
        if (!entry) return null
        const list = await this._readWebhookAuditList()
        list.push(entry)
        const bounded = list.slice(-MAX_WEBHOOK_AUDIT_ENTRIES)
        await writeFileAtomic(webhookAuditPath, `${JSON.stringify(bounded, null, 2)}\n`, { mode: 0o600 })
        webhookAuditCache = structuredClone(bounded)
        return entry
      })
    },

    async getWebhookAudit({ limit = 50, deskId = null } = {}) {
      const list = await this._readWebhookAuditList()
      const filtered = typeof deskId === 'string' && deskId.trim()
        ? list.filter(e => e.deskId === deskId.trim())
        : list
      const cap = typeof limit === 'number' && Number.isInteger(limit)
        ? Math.max(1, Math.min(MAX_WEBHOOK_AUDIT_ENTRIES, limit))
        : 50
      return filtered.slice(-cap).toReversed()
    },
  }
}
