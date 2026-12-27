import { createHash, randomUUID } from 'node:crypto'
import { cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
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
  loopPlaybookRelPath,
  normalizeDesk,
  normalizeDispatchRecord,
  normalizeInboxEntry,
  normalizeRegistry,
  renderNumberedWikiIndex,
  sanitizeDisplay,
  shortHash,
  validateAndApplyTidyUpPlan,
} from './state.js'
import { MAX_DESK_SUBSCRIPTIONS, normalizeSubscription } from './subscriptions.js'
import { MAX_NEEDS_YOU_ITEMS, normalizeNeedsYouItem } from './needs-you.js'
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

async function writeFileAtomic(filePath, content) {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.tmp.${process.pid}.${randomUUID().slice(0, 8)}`
  await writeFile(tmp, content, 'utf8')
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
  const deskConsultChatsPathOf = deskId => join(deskDirOf(deskId), 'consult-chats.json')
  const customTemplatesPath = join(cosDir, 'desks-templates.json')
  const subscriptionsCache = new Map()
  const needsYouCache = new Map()
  const consultChatsCache = new Map()
  let customTemplatesCache = null
  const actionDisplayDir = sessionId => join(home, 'chief-of-staff', 'action-displays', displayKey(sessionId))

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
      await writeFileAtomic(idxPath, defaultWikiIndex(deskName || (id === DEFAULT_DESK_ID ? 'Chief of Staff' : id)))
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
        workerNotesCache.delete(id)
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

    markWorkerRelay(deskId, ids, { relayOutcome, delivered = false } = {}) {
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

    ingestWikiEntry(deskId, { page, title, claim, date, commitRef, keep = false, summaryForIndex = '' }) {
      return serialize(async () => {
        const id = safeDeskId(deskId)
        const wikiDir = deskWikiDirOf(id)
        const idxPath = join(wikiDir, 'index.md')
        await ensureDeskDirs(id)
        const resolved = isSafeRelativeWikiPath(wikiDir, page)
        if (!resolved) throw new Error('Invalid wiki page path (must be relative .md under desk wiki/)')
        const cleanClaim = String(claim ?? '').trim()
        if (!cleanClaim) throw new Error('claim is required')
        const isoDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())
          ? date.trim()
          : new Date().toISOString().slice(0, 10)
        const cite = typeof commitRef === 'string' && commitRef.trim() ? ` (${commitRef.trim()})` : ''
        const keepTag = keep ? ' [keep]' : ''
        const bullet = `- ${isoDate}${cite}: ${cleanClaim}${keepTag}`

        let existing = ''
        let isNew = false
        try {
          existing = await readFile(resolved.full, 'utf8')
        } catch {
          isNew = true
          const heading = typeof title === 'string' && title.trim() ? title.trim() : resolved.rel.replace(/\.md$/, '')
          existing = `# ${heading}\n\n`
        }
        const nextPage = `${existing.trimEnd()}\n${bullet}\n`
        await writeFileAtomic(resolved.full, nextPage)
        wikiIndexCache.delete(id)
        bumpRev('wiki')

        if (resolved.rel !== 'index.md') {
          const indexText = await readFile(idxPath, 'utf8')
          if (!indexText.includes(`(${resolved.rel})`)) {
            const sum = (summaryForIndex || cleanClaim).replace(/\s+/g, ' ').trim().slice(0, 120)
            const entryLine = `- [${resolved.rel}](${resolved.rel}) (${isoDate}): ${sum}${keepTag}`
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
          }
        }

        return {
          ok: true,
          deskId: id,
          path: resolved.rel,
          fullPath: resolved.full,
          created: isNew,
          rev: shortHash(nextPage),
          entry: bullet,
        }
      })
    },

    applyWikiTidyUp(deskId, { expectedRev, ops }) {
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
            error: `rev_conflict: expected ${expectedRev.trim()} but wiki/index.md is at ${curRev}`,
            rev: curRev,
          }
        }
        const outcome = validateAndApplyTidyUpPlan(cur, ops)
        if (!outcome.ok) return { ...outcome, deskId: id, rev: curRev }
        await writeFileAtomic(idxPath, outcome.nextContent)
        wikiIndexCache.delete(id)
        bumpRev('wiki')
        return {
          ...outcome,
          deskId: id,
          rev: shortHash(outcome.nextContent),
        }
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
  }
}
