import { readdir, readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { getDshHomeDir, resolveMainRepoRoot, safePathSegment } from './dsh-fs.js'

export const SESSION_FACETS_BUS_KEY = Symbol.for('dsh-plugins.session-facets.v1')
const WORKSPACE_PROJECTS_LOOKUP_KEY = Symbol.for('dsh-plugins.workspace-projects.v1')
const CACHE_TTL_MS = 3000
const MAX_SCAN_FILES = 400
const MAX_SESSION_RUN_SCAN = 120
const SCAN_CONCURRENCY = 8

async function scanBatches(items, visit) {
  for (let i = 0; i < items.length; i += SCAN_CONCURRENCY) {
    await Promise.all(items.slice(i, i + SCAN_CONCURRENCY).map(visit))
  }
}

export function getSessionFacetsBus() {
  const existing = globalThis[SESSION_FACETS_BUS_KEY]
  if (existing && existing.version === 1) return existing
  const providers = new Map()
  const listeners = new Set()
  const notify = namespace => {
    for (const fn of listeners) {
      try { fn(namespace) } catch {}
    }
  }
  const bus = {
    version: 1,
    registerProvider(provider) {
      if (!provider || typeof provider.namespace !== 'string' || !provider.namespace) {
        throw new Error('session-facets provider requires a non-empty namespace')
      }
      providers.set(provider.namespace, provider)
      notify(provider.namespace)
      return () => {
        if (providers.get(provider.namespace) === provider) {
          providers.delete(provider.namespace)
          notify(provider.namespace)
        }
      }
    },
    listProviders() {
      return [...providers.values()]
    },
    emitChange(namespace) {
      notify(namespace)
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
  globalThis[SESSION_FACETS_BUS_KEY] = bus
  return bus
}

async function readJsonSafe(path) {
  try {
    const raw = await readFile(path, 'utf8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

async function readTextSafe(path, maxChars = 65536) {
  try {
    const raw = await readFile(path, 'utf8')
    return raw.length > maxChars ? raw.slice(0, maxChars) : raw
  } catch {
    return null
  }
}

function unquoteYamlScalar(raw) {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed) return ''
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    try {
      if (trimmed.startsWith('"')) return JSON.parse(trimmed)
      return trimmed.slice(1, -1).replaceAll("''", "'")
    } catch {
      return trimmed.slice(1, -1)
    }
  }
  return trimmed
}

function parseSimpleYamlListOfMaps(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return []
  const items = []
  let current = null
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    const itemMatch = /^\s*-\s+([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(line)
    if (itemMatch) {
      if (current) items.push(current)
      current = { [itemMatch[1]]: unquoteYamlScalar(itemMatch[2]) }
      continue
    }
    if (current) {
      const propMatch = /^\s{2,}([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(line)
      if (propMatch) {
        current[propMatch[1]] = unquoteYamlScalar(propMatch[2])
      }
    }
  }
  if (current) items.push(current)
  return items
}

function parseMarkdownFrontmatter(raw) {
  if (typeof raw !== 'string') return null
  const clean = raw.replace(/^\uFEFF/, '')
  if (!clean.startsWith('---\n') && !clean.startsWith('---\r\n')) return null
  const endIdx = clean.indexOf('\n---', 4)
  if (endIdx < 0) return null
  const header = clean.slice(4, endIdx)
  const fields = {}
  const links = []
  let inLinks = false
  let currentLink = null
  for (const line of header.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue
    if (/^links:\s*$/.test(line)) {
      inLinks = true
      currentLink = null
      continue
    }
    if (inLinks) {
      if (!line.startsWith(' ') && !line.startsWith('\t')) {
        if (currentLink) { links.push(currentLink); currentLink = null }
        inLinks = false
      } else {
        const dashMatch = /^\s*-\s+([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(line)
        if (dashMatch) {
          if (currentLink) links.push(currentLink)
          currentLink = { [dashMatch[1]]: unquoteYamlScalar(dashMatch[2]) }
          continue
        }
        const propMatch = /^\s+([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(line)
        if (propMatch && currentLink) {
          currentLink[propMatch[1]] = unquoteYamlScalar(propMatch[2])
        }
        continue
      }
    }
    const kv = /^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(line)
    if (!kv) continue
    const key = kv[1]
    const val = kv[2].trim()
    if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim()
      fields[key] = inner ? inner.split(',').map(s => unquoteYamlScalar(s)).filter(Boolean) : []
    } else {
      fields[key] = unquoteYamlScalar(val)
    }
  }
  if (currentLink) links.push(currentLink)
  fields._links = links
  return fields
}

async function scanBoardFacets(dshHome) {
  const boardDir = join(dshHome, 'fs', 'board')
  const [projectsRaw, stagesRaw, labelsRaw, runtimeJson] = await Promise.all([
    readTextSafe(join(boardDir, 'schema', 'projects.yaml')),
    readTextSafe(join(boardDir, 'schema', 'stages.yaml')),
    readTextSafe(join(boardDir, 'schema', 'labels.yaml')),
    readJsonSafe(join(dshHome, 'ro', 'board', 'runtime.json')),
  ])
  if (!projectsRaw && !stagesRaw && !runtimeJson) {
    return { available: false, bySession: {}, catalog: {} }
  }
  const projects = parseSimpleYamlListOfMaps(projectsRaw)
  const stages = parseSimpleYamlListOfMaps(stagesRaw)
  const labels = parseSimpleYamlListOfMaps(labelsRaw)
  const projectById = new Map(projects.map(p => [p.id, p]))
  const stageById = new Map(stages.map(s => [s.id, s]))
  const labelById = new Map(labels.map(l => [l.id, l]))

  const tasksDir = join(boardDir, 'tasks')
  let taskFiles = []
  try {
    taskFiles = (await readdir(tasksDir)).filter(f => f.endsWith('.md') && !f.endsWith('.conflict.md')).slice(0, MAX_SCAN_FILES)
  } catch {}

  const taskByUid = new Map()
  const bySession = {}
  await scanBatches(taskFiles, async file => {
    const raw = await readTextSafe(join(tasksDir, file), 8192)
    const fm = parseMarkdownFrontmatter(raw)
    if (!fm?.uid) return
    const proj = projectById.get(fm.project)
    const stg = stageById.get(fm.stage)
    const labelIds = Array.isArray(fm.labels) ? fm.labels : []
    const labelNames = labelIds.map(id => labelById.get(id)?.name || id)
    const info = {
      linked: true,
      uid: fm.uid,
      ident: fm.id || file.replace(/\.md$/, ''),
      title: fm.title || '',
      projectKey: proj?.key || '',
      projectName: proj?.name || '',
      stageId: fm.stage || '',
      stageName: stg?.name || fm.stage || '',
      stageCategory: stg?.category || '',
      priority: fm.priority || 'none',
      labels: [...new Set([...labelIds, ...labelNames])],
      labelNames: [...new Set(labelNames)],
      stale: false,
      fromRoutine: Boolean(fm.routineId),
      hasGithubLink: Array.isArray(fm._links) && fm._links.some(l => l.kind === 'github'),
      dueAt: fm.dueAt || null,
    }
    taskByUid.set(fm.uid, info)
    const sids = Array.isArray(fm.sessionIds) ? fm.sessionIds : []
    if (fm.primarySessionId && !sids.includes(fm.primarySessionId)) sids.push(fm.primarySessionId)
    for (const sid of sids) {
      if (sid && !bySession[sid]) bySession[sid] = { ...info }
    }
  })

  const sessionsDir = join(boardDir, 'sessions')
  let sessionFiles = []
  try {
    sessionFiles = (await readdir(sessionsDir)).filter(f => f.endsWith('.json')).slice(0, MAX_SCAN_FILES)
  } catch {}
  await scanBatches(sessionFiles, async file => {
    const sid = file.replace(/\.json$/, '')
    const data = await readJsonSafe(join(sessionsDir, file))
    const info = data?.activeTaskId ? taskByUid.get(data.activeTaskId) : null
    if (info) bySession[sid] = { ...info }
  })

  if (runtimeJson?.sessions && typeof runtimeJson.sessions === 'object') {
    for (const [sid, rt] of Object.entries(runtimeJson.sessions)) {
      const binding = rt?.binding
      if (!binding) continue
      const taskId = binding.taskId || binding.uid
      const base = bySession[sid] ?? (taskId ? taskByUid.get(taskId) : null)
      if (base) {
        bySession[sid] = { ...base, stale: Boolean(binding.stale) }
      } else if (binding.stale) {
        bySession[sid] = { linked: true, stale: true, labels: [], labelNames: [] }
      }
    }
  }

  return {
    available: true,
    bySession,
    catalog: {
      'board.project': projects.filter(p => p.key).map(p => ({
        value: p.key, label: p.name && p.name !== p.key ? `${p.name} (${p.key})` : p.key,
      })),
      'board.stage': [...new Set(stages.map(s => s.name).filter(Boolean))],
      'board.label': [...new Set(labels.map(l => l.name).filter(Boolean))],
    },
  }
}

async function scanRolesFacets(dshHome) {
  const rolesDir = join(dshHome, 'fs', 'roles')
  let entries = []
  try {
    entries = await readdir(rolesDir, { withFileTypes: true })
  } catch {
    return { available: false, bySession: {}, catalog: {} }
  }
  const roleNames = new Map()
  const roleDirs = entries.filter(e => e.isDirectory() && e.name !== 'sessions' && !e.name.startsWith('.'))
  await scanBatches(roleDirs, async dir => {
    const raw = await readTextSafe(join(rolesDir, dir.name, 'ROLE.md'), 4096)
    const fm = parseMarkdownFrontmatter(raw)
    roleNames.set(dir.name, fm?.name || dir.name)
  })

  const sessionsDir = join(rolesDir, 'sessions')
  let sessionFiles = []
  try {
    sessionFiles = (await readdir(sessionsDir)).filter(f => f.endsWith('.json')).slice(0, MAX_SCAN_FILES)
  } catch {}
  const bySession = {}
  await scanBatches(sessionFiles, async file => {
    const sid = file.replace(/\.json$/, '')
    const data = await readJsonSafe(join(sessionsDir, file))
    if (typeof data?.roleId === 'string' && data.roleId) {
      bySession[sid] = { roleId: data.roleId, roleName: roleNames.get(data.roleId) || data.roleId }
    }
  })

  return {
    available: true,
    bySession,
    catalog: {
      'roles.id': [...roleNames.entries()].map(([id, name]) => ({ value: id, label: name })),
    },
  }
}

async function scanMemorialFacets(dshHome) {
  const memDir = join(dshHome, 'fs', 'memorials')
  let entries = []
  try {
    entries = await readdir(memDir, { withFileTypes: true })
  } catch {
    return { available: false, bySession: {}, catalog: {} }
  }
  const dirs = entries.filter(e => e.isDirectory() && !e.name.startsWith('.')).slice(0, MAX_SCAN_FILES)
  const bySession = {}
  await scanBatches(dirs, async dir => {
    const raw = await readTextSafe(join(memDir, dir.name, 'brief.md'), 6144)
    const fm = parseMarkdownFrontmatter(raw)
    const sid = typeof fm?.sessionId === 'string' ? fm.sessionId.trim() : ''
    if (!sid) return
    const status = fm?.reviewStatus || 'unread'
    const existing = bySession[sid] ?? { linked: true, reviewStatuses: [], count: 0, needsDecisionCount: 0, titles: [] }
    existing.count += 1
    if (!existing.reviewStatuses.includes(status)) existing.reviewStatuses.push(status)
    if (status === 'needs-decision') existing.needsDecisionCount += 1
    if (fm?.title && existing.titles.length < 3) existing.titles.push(fm.title)
    bySession[sid] = existing
  })
  return { available: true, bySession, catalog: {} }
}

function summarizeCiState(checksJson) {
  if (!checksJson || typeof checksJson !== 'object') return 'none'
  const summary = checksJson.summary ?? checksJson
  const failed = Number(summary.failed ?? summary.failure ?? 0)
  const pending = Number(summary.pending ?? summary.running ?? summary.inProgress ?? 0)
  const passed = Number(summary.passed ?? summary.success ?? 0)
  if (failed > 0) return 'failed'
  if (pending > 0) return 'pending'
  if (passed > 0) return 'passed'
  const runs = Array.isArray(checksJson.checks) ? checksJson.checks : (Array.isArray(checksJson.runs) ? checksJson.runs : [])
  if (runs.some(r => /fail|error|timed_out|cancelled/i.test(String(r.conclusion ?? r.state ?? '')))) return 'failed'
  if (runs.some(r => /pending|queued|in_progress|running/i.test(String(r.status ?? r.state ?? '')))) return 'pending'
  if (runs.length > 0) return 'passed'
  return 'none'
}

async function scanRunViews(dshHome, sessionIds) {
  const runDir = join(dshHome, 'run')
  const ghBySession = {}
  const annBySession = {}
  const ghRepos = new Set()
  let hasGhAny = false
  let hasAnnAny = false

  const targets = []
  if (sessionIds.length) {
    const entries = await readdir(runDir, { withFileTypes: true }).catch(() => [])
    const dirs = new Set(entries.filter(e => e.isDirectory()).map(e => e.name))
    for (const sid of sessionIds) {
      if (!dirs.size || targets.length === MAX_SESSION_RUN_SCAN) break
      const name = safePathSegment(sid)
      if (dirs.delete(name)) targets.push({ sid, viewDir: join(runDir, name, 'view') })
    }
  }
  await scanBatches(targets, async ({ sid, viewDir }) => {
    const views = await readdir(viewDir).catch(() => [])
    const github = views.includes('github')
    const [repoJson, linksJson, mentionsJson, pendingText] = await Promise.all([
      github ? readJsonSafe(join(viewDir, 'github', 'repo.json')) : null,
      github ? readJsonSafe(join(viewDir, 'github', 'links.json')) : null,
      github ? readJsonSafe(join(viewDir, 'github', 'mentions.json')) : null,
      views.includes('annotations') ? readTextSafe(join(viewDir, 'annotations', 'pending.jsonl'), 32768) : null,
    ])

    if (pendingText !== null) {
      hasAnnAny = true
      const pendingCount = pendingText.split('\n').filter(l => l.trim()).length
      if (pendingCount > 0) {
        annBySession[sid] = { pendingCount }
      }
    }

    if (repoJson || linksJson || mentionsJson) {
      hasGhAny = true
      const repos = new Set()
      const addRepo = obj => {
        if (!obj) return
        if (typeof obj.owner === 'string' && typeof obj.repo === 'string') {
          const slug = `${obj.owner}/${obj.repo}`
          repos.add(slug)
          ghRepos.add(slug)
        } else if (typeof obj.fullName === 'string' && obj.fullName.includes('/')) {
          repos.add(obj.fullName)
          ghRepos.add(obj.fullName)
        }
      }
      addRepo(repoJson)

      const refs = []
      const collectRefs = arr => {
        if (!Array.isArray(arr)) return
        for (const item of arr) {
          if (!item || typeof item !== 'object') continue
          addRepo(item)
          refs.push(item)
        }
      }
      collectRefs(linksJson?.links ?? linksJson?.items ?? linksJson)
      collectRefs(mentionsJson?.mentions ?? mentionsJson?.items ?? mentionsJson)

      let hasOpenPr = false
      let hasOpenIssue = false
      let ci = 'none'
      const prRefs = []
      for (const ref of refs) {
        const kind = String(ref.kind ?? ref.kindHint ?? ref.type ?? '').toLowerCase()
        const state = String(ref.state ?? 'open').toLowerCase()
        const isOpen = state === '' || state === 'open' || state === 'draft'
        if ((kind === 'pr' || kind === 'pull' || kind === 'pull_request') && isOpen) {
          hasOpenPr = true
          if (Number.isSafeInteger(ref.number) && ref.number > 0 && (ref.owner || repoJson?.owner) && (ref.repo || repoJson?.repo)) {
            prRefs.push({
              host: ref.host || repoJson?.host || 'github.com',
              owner: ref.owner || repoJson?.owner,
              repo: ref.repo || repoJson?.repo,
              number: ref.number,
            })
          }
        } else if (kind === 'issue' && isOpen) {
          hasOpenIssue = true
        }
      }

      if (prRefs.length > 0) {
        const checkStates = await Promise.all(prRefs.slice(0, 4).map(async pr => {
          const checksPath = join(
            dshHome,
            'ro',
            'github',
            safePathSegment(pr.host).toLowerCase(),
            safePathSegment(pr.owner).toLowerCase(),
            safePathSegment(pr.repo).toLowerCase(),
            'prs',
            String(pr.number),
            'checks.json',
          )
          const checksJson = await readJsonSafe(checksPath)
          return summarizeCiState(checksJson)
        }))
        if (checkStates.includes('failed')) ci = 'failed'
        else if (checkStates.includes('pending')) ci = 'pending'
        else if (checkStates.includes('passed')) ci = 'passed'
      }

      if (repos.size > 0 || refs.length > 0) {
        ghBySession[sid] = {
          linked: refs.length > 0,
          repos: [...repos],
          hasOpenPr,
          hasOpenIssue,
          ci,
          refCount: refs.length,
        }
      }
    }
  })

  return {
    github: { available: hasGhAny, bySession: ghBySession, catalog: { 'github.repo': [...ghRepos].toSorted() } },
    annotations: { available: hasAnnAny, bySession: annBySession, catalog: {} },
  }
}

export function createFacetCollector(ctx, dshFsBus) {
  const facetsBus = getSessionFacetsBus()
  let cached = null
  let cachedAt = 0
  let inflight = null

  const invalidate = () => {
    cachedAt = 0
  }

  const unsubFacets = facetsBus.subscribe(() => invalidate())
  const unsubDshFs = dshFsBus?.subscribeChanges?.(ev => {
    if (!ev?.mount || ev.mount === 'board' || ev.mount === 'roles' || ev.mount === 'memorials' || ev.mount === 'github' || ev.mount === 'paseo') {
      invalidate()
    }
  })

  const collectFresh = async () => {
    const dshHome = getDshHomeDir()
    const controller = ctx.get?.('sessionController')
    const scheduleSvc = ctx.get?.('schedule')
    const defaultCwd = ctx.get?.('workingDirectory')?.defaultDirectory || ''

    let listed
    try {
      const signal = AbortSignal.timeout(10_000)
      listed = typeof controller?.list === 'function'
        ? (await controller.list({}, signal)).items
        : await ctx.get?.('sessionQuery')?.listSessions?.(signal)
    } catch {}

    const rawSessions = []
    for (const row of Array.isArray(listed) ? listed : []) {
      const s = row?.header ?? row
      const id = s?.sessionId ?? s?.id
      if (typeof id !== 'string' || !id) continue
      const values = s.projections?.values
      const title = values?.title || s.title || ''
      rawSessions.push({
        id,
        title,
        displayTitle: s.displayTitle || title,
        cwd: values?.workingDirectory || s.cwd || defaultCwd,
        agentPreset: values?.agentPreset || s.agentPreset || '',
        updatedAt: Number(s.updatedAt ?? s.lastActivityAt ?? s.createdAt ?? 0),
        origin: s.origin || 'main',
        blank: Boolean(s.blank),
        running: Boolean(s.running),
        pendingKind: s.pendingKind || null,
      })
    }

    const scheduledSessionIds = new Set()
    try {
      if (typeof scheduleSvc?.list === 'function') {
        const res = await scheduleSvc.list()
        const items = Array.isArray(res?.items) ? res.items : (Array.isArray(res?.schedules) ? res.schedules : [])
        for (const item of items) {
          for (const sid of [item?.target?.sessionId, item?.lastDelivery?.targetSessionId]) {
            if (typeof sid === 'string' && sid) scheduledSessionIds.add(sid)
          }
        }
      }
    } catch {}

    const sessionIds = rawSessions.filter(s => !s.blank && s.origin !== 'subagent').map(s => s.id)
    const [boardRes, rolesRes, memorialRes, runViews] = await Promise.all([
      scanBoardFacets(dshHome),
      scanRolesFacets(dshHome),
      scanMemorialFacets(dshHome),
      scanRunViews(dshHome, sessionIds),
    ])

    const extraProviders = facetsBus.listProviders()
    const providerSnapshots = await Promise.all(extraProviders.map(async prov => {
      try {
        const snap = await prov.snapshot?.()
        return { namespace: prov.namespace, snap }
      } catch {
        return { namespace: prov.namespace, snap: null }
      }
    }))

    const lookupExtraDirs = globalThis[WORKSPACE_PROJECTS_LOOKUP_KEY]
    const repoNames = new Set()
    const presetNames = new Set()
    const facetsBySession = {}
    const sessions = []

    const ensureEntry = sid => {
      if (!facetsBySession[sid]) facetsBySession[sid] = { host: {} }
      return facetsBySession[sid]
    }

    const repoByCwd = new Map()
    await scanBatches([...new Set(rawSessions.map(s => s.cwd).filter(Boolean))], async cwd => {
      const root = await resolveMainRepoRoot(cwd).catch(() => cwd)
      repoByCwd.set(cwd, basename(root || cwd))
    })

    for (const { agentPreset, ...s } of rawSessions) {
      const { id: sid, cwd } = s
      const repo = repoByCwd.get(cwd) || ''
      if (repo) repoNames.add(repo)

      const extraRepos = []
      if (typeof lookupExtraDirs === 'function') {
        try {
          const dirs = lookupExtraDirs(sid)
          if (Array.isArray(dirs)) {
            for (const d of dirs) {
              const name = basename(d)
              if (name && name !== repo && !extraRepos.includes(name)) {
                extraRepos.push(name)
                repoNames.add(name)
              }
            }
          }
        } catch {}
      }

      if (agentPreset) presetNames.add(agentPreset)

      const isScheduled = scheduledSessionIds.has(sid) || s.origin === 'schedule'
      const entry = ensureEntry(sid)
      entry.host = { repo, extraRepos, agentPreset, isScheduled, cwd }

      sessions.push(s)
    }

    for (const [sid, val] of Object.entries(boardRes.bySession)) ensureEntry(sid).board = val
    for (const [sid, val] of Object.entries(rolesRes.bySession)) ensureEntry(sid).roles = val
    for (const [sid, val] of Object.entries(memorialRes.bySession)) ensureEntry(sid).memorial = val
    for (const [sid, val] of Object.entries(runViews.github.bySession)) ensureEntry(sid).github = val
    for (const [sid, val] of Object.entries(runViews.annotations.bySession)) ensureEntry(sid).annotations = val

    const availableNamespaces = new Set(['host'])
    if (boardRes.available) availableNamespaces.add('board')
    if (rolesRes.available) availableNamespaces.add('roles')
    if (memorialRes.available) availableNamespaces.add('memorial')
    if (runViews.github.available) availableNamespaces.add('github')
    if (runViews.annotations.available) availableNamespaces.add('annotations')

    const catalog = {
      repo: [...repoNames].toSorted(),
      agentPreset: [...presetNames].toSorted(),
      ...boardRes.catalog,
      ...rolesRes.catalog,
      ...runViews.github.catalog,
    }

    for (const { namespace, snap } of providerSnapshots) {
      if (!snap || typeof snap !== 'object') continue
      availableNamespaces.add(namespace)
      if (snap.bySession && typeof snap.bySession === 'object') {
        for (const [sid, val] of Object.entries(snap.bySession)) {
          ensureEntry(sid)[namespace] = val
        }
      }
      if (snap.catalog && typeof snap.catalog === 'object') {
        Object.assign(catalog, snap.catalog)
      }
    }

    return {
      sessions,
      facetsBySession,
      availableNamespaces: [...availableNamespaces],
      catalog,
      collectedAt: Date.now(),
    }
  }

  const collect = async (force = false) => {
    if (!force && cached && Date.now() - cachedAt < CACHE_TTL_MS) return cached
    if (inflight) return inflight
    inflight = collectFresh()
      .then(result => {
        cached = result
        cachedAt = Date.now()
        return result
      })
      .finally(() => {
        inflight = null
      })
    return inflight
  }

  const dispose = () => {
    unsubFacets?.()
    unsubDshFs?.()
    cached = null
  }

  return { collect, invalidate, dispose }
}
