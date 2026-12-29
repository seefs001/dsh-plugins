import {
  Button,
  DiffBlock,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  MarkdownText,
  Menu,
  Modal,
  Tooltip,
  diffTotals,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  CADENCE_PRESETS,
  LABEL_COLORS,
  NS,
  PRIORITY_ORDER,
  React,
  STAGE_CATEGORIES,
  STAGE_COLORS,
  STARTER_ROUTINES,
  h,
  hostRequire,
  markdownLabels,
  useVirtualizer,
} from './client.constants.js'
import { EN } from './client.i18n-en.js'
import { ZH } from './client.i18n-zh.js'
import {
  ARTIFACT_ID_RE,
  FilterChip,
  IconImageGlyph,
  KeyHint,
  PriorityIcon,
  ResourceIcon,
  StageIcon,
  extractRoutineSnippet,
  extractTaskAssetUrls,
  fileToDataBase64,
  formatCadenceLabel,
  formatCadenceShort,
  formatRelativeDays,
  getRoutineFreshness,
  getTaskRuntime,
  guessImageMediaType,
  isAbsoluteResourcePath,
  isComposingEvent,
  labelsForProject,
  projectHasCustomStages,
  resolveResourceAbsPath,
  resolveTurnEndMove,
  sortStages,
  specPathImages,
  stagesForProject,
} from './client.helpers.js'

export function registerBoardContext(tb) {
  const { api } = tb

  const {
    ctx, store, openSession, IconBoard, sessionEntryOf, formatOpError: hostFormatOpError,
    convSlot, navigatePanel,
  } = api

  const isFnLocal = v => typeof v === 'function'

  const sessionName = entry => entry?.displayTitle?.trim() || entry?.title?.trim()

  const unavailableSession = sid => `${t('sessionUnavailable')} · ${sid.replace(/^session-/, '').slice(-6)}`

  const listRecentSessions = () => {
    try {
      const snap = ctx.get('sessions')?.list?.getSnapshot?.()
      if (!snap?.byId) return []
      const sessionContexts = store.getSnapshot?.()?.sessionContexts ?? null
      const ids = Array.isArray(snap.ids) ? snap.ids : Object.keys(snap.byId)
      return ids.map(id => {
        const item = snap.byId[id]
        if (!item) return null
        const projDir = snap.projectionsBySession?.[id]?.values?.workingDirectory
          ?? item.projectionValues?.workingDirectory
          ?? ''
        const fallbackCwd = sessionContexts?.[id]?.cwd ?? ''
        return {
          id,
          title: sessionName(item) || sessionTitleOf(id),
          cwd: typeof item.cwd === 'string' ? item.cwd.trim() : '',
          workingDirectory: typeof projDir === 'string' ? projDir.trim() : '',
          fallbackCwd: typeof fallbackCwd === 'string' ? fallbackCwd.trim() : '',
          running: Boolean(item.running),
          blank: Boolean(item.blank),
          updatedAt: typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) ? item.updatedAt : 0,
        }
      }).filter(Boolean)
    } catch { return [] }
  }

  const retainSession = (sessionId, signal) => {
    const sessions = ctx.get('sessions')
    return isFnLocal(sessions?.retain)
      ? sessions.retain(sessionId, { source: 'task-board', facets: { conversation: true }, signal })
      : null
  }

  const listConversationViews = () => {
    const out = []
    const devEnabled = ctx.get('configForms')?.developerTools?.enabled?.getSnapshot?.()
    for (const entry of ctx.slots.entries?.('conversation.view') ?? []) {
      const id = entry?.options?.id
      if (!id || (id === 'trajectory' && devEnabled === false)) continue
      const raw = isFnLocal(entry.options.label) ? entry.options.label() : entry.options.label
      out.push({ id, label: raw || id })
    }
    return out
  }

  const subscribeConversationViews = fn => {
    const offs = [
      ctx.slots.subscribe?.('conversation.view', fn),
      ctx.locale.subscribe(fn),
      ctx.get('configForms')?.developerTools?.enabled?.subscribe?.(fn),
    ].filter(isFnLocal)
    return () => { for (const off of offs) off() }
  }

  function EmbeddedConversation({ sessionId, view, useSession, useConversation, renderFactorySlot }) {
    const hasActiveTargets = useConversation(v => (v?.activeTargets?.size ?? 0) > 0)
    const phase = useSession(v => {
      const active = hasActiveTargets || (!v?.blank && !v?.awaitingFirstTurn) || Boolean(v?.running)
      if (active) return 'active'
      if (!v?.promptAttempted && v?.openState === 'loading') return 'settling'
      if (!v?.promptAttempted && v?.openState === 'open') return 'hero'
      return 'active'
    })
    const hero = phase === 'hero'
    React.useEffect(() => {
      if (sessionId && view) ctx.get('uiConversation')?.binding?.(sessionId)?.activate?.(view)
    }, [sessionId, view])
    const views = React.useMemo(() => (p => p.renderSlot('conversation.session', view ? { view } : {})), [view])
    return renderFactorySlot('conversation.content', {
      variant: 'embedded',
      phase,
      hero,
      onWorkspaceSelected: () => Promise.resolve(),
    }, { slots: { views } })
  }

  const sessionCwdOf = sessionId => {
    if (!sessionId) return ''
    try {
      const snap = ctx.get?.('sessions')?.list?.getSnapshot?.()
      const item = snap?.byId?.[sessionId]
      const projDir = snap?.projectionsBySession?.[sessionId]?.values?.workingDirectory
        ?? item?.projectionValues?.workingDirectory
      if (typeof projDir === 'string' && projDir.trim()) return projDir.trim()
      if (typeof item?.cwd === 'string' && item.cwd.trim()) return item.cwd.trim()
    } catch {}
    return ''
  }

  const openNativeDocumentPreview = (absPath, opts = {}) => {
    const sr = ctx.get?.('sidebarRight')
    if (!sr || !absPath) return false
    const caps = store?.getSnapshot?.()?.capabilities || {}
    const homeDir = caps.homeDir || ''
    const mountedSid = sr.mounted?.getSnapshot?.() || ''
    const sid = opts.sessionId || mountedSid || ctx.get?.('sessions')?.activeSessionId?.getSnapshot?.() || listRecentSessions()[0]?.id || ''
    if (!sid) return false
    const baseCwd = opts.cwd || caps.boardRoot || sessionCwdOf(sid) || ''
    const resolved = resolveResourceAbsPath(String(absPath).trim(), baseCwd, homeDir)
    const norm = String(resolved).replace(/\\/g, '/')
    if (!isAbsoluteResourcePath(norm)) return false
    const encSeg = seg => encodeURIComponent(seg).replace(/%3A/gi, ':')
    const addr = `dsh-resource://file/session/${encSeg(sid)}/${norm.split('/').map(encSeg).join('/')}`
    const openOpts = {}
    if (opts.destination === 'sidebar' || opts.destination === 'float') openOpts.destination = opts.destination
    if (Number.isInteger(opts.line)) {
      openOpts.params = { line: opts.line, ...(Number.isInteger(opts.column) ? { column: opts.column } : {}) }
    }
    const callOpts = Object.keys(openOpts).length ? openOpts : undefined
    if (mountedSid === sid && typeof sr.openResource === 'function') {
      openSession(sid)
      try { sr.openResource(addr, callOpts); return true } catch {}
    }
    openSession(sid)
    const tryOpen = () => {
      try {
        if (sr.mounted?.getSnapshot?.() === sid && typeof sr.openResource === 'function') { sr.openResource(addr, callOpts); return true }
        if (typeof sr.openResourceIn === 'function') { sr.openResourceIn(sid, addr, callOpts); return true }
      } catch {}
      return false
    }
    if (tryOpen()) return true
    if (typeof sr.mounted?.subscribe === 'function') {
      let done = false
      let timer = null
      const unsub = sr.mounted.subscribe(() => {
        if (done || sr.mounted.getSnapshot?.() !== sid) return
        done = true
        if (timer) clearTimeout(timer)
        unsub()
        requestAnimationFrame(() => { tryOpen() })
      })
      timer = setTimeout(() => { if (!done) { done = true; unsub(); tryOpen() } }, 1500)
      return true
    }
    setTimeout(tryOpen, 80)
    return true
  }

  const canNativeDocumentPreview = () => Boolean(ctx.get?.('sidebarRight'))

  const disposeEn = ctx.locale.register(NS, 'en', EN)

  const disposeZh = ctx.locale.register(NS, 'zh', ZH)

  const t = ctx.locale.bind(NS)

  const tf = (key, vars) => t(key).replace(/\{(\w+)\}/g, (token, k) => Object.hasOwn(vars, k) ? String(vars[k]) : token)

  const formatOpError = (err, fallbackTr) => {
    if (err?.stagePreserved || err?.cleanupErrors?.length) return err.message
    const code = err?.code
    if (typeof code === 'string' && code) {
      const key = `err_${code}`
      const local = t(key)
      if (local && local !== key) return local
    }
    return hostFormatOpError ? hostFormatOpError(err, fallbackTr) : String(err?.message ?? err ?? t('opFailed'))
  }

  const useLocale = () => React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())

  const activeLang = () => {
    const s = ctx.locale.getSnapshot?.()
    return String(s?.active || s?.language || s?.locale || '').startsWith('zh') ? 'zh' : 'en'
  }

  const langTag = () => (activeLang() === 'zh' ? 'zh-CN' : 'en')

  const BUILTIN_STAGE_ZH = {
    'Todo': '待办',
    'In Progress': '进行中',
    'Needs Me': '待我处理',
    'Review': '待评审',
    'Done': '已完成',
    'Cancelled': '已取消',
    'Canceled': '已取消',
  }

  const BUILTIN_PROJECT_ZH = {
    'General': '默认',
  }

  const displayStageName = name => (activeLang() === 'zh' && typeof name === 'string' && Object.hasOwn(BUILTIN_STAGE_ZH, name) ? BUILTIN_STAGE_ZH[name] : (name ?? ''))

  const displayProjectName = name => (activeLang() === 'zh' && typeof name === 'string' && Object.hasOwn(BUILTIN_PROJECT_ZH, name) ? BUILTIN_PROJECT_ZH[name] : (name ?? ''))

  const wrapTip = (label, child, side = 'bottom') => (Tooltip
    ? h(Tooltip, { ...(child?.key != null ? { key: child.key } : {}), label, side, portal: true, delayMs: 400 }, child)
    : child)

  function formatAgo(ms) {
    if (!ms) return ''
    const sec = Math.round((ms - Date.now()) / 1000)
    if (Math.abs(sec) < 45) return t('justNow')
    const rtf = new Intl.RelativeTimeFormat(langTag(), { numeric: 'auto', style: 'narrow' })
    for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
      if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit)
    }
    return rtf.format(sec, 'second')
  }

  function sessionTitleOf(sid) {
    if (!sid) return null
    const current = sessionName(sessionEntryOf?.(sid))
    if (current) return current
    const saved = store.getSnapshot().state?.tasks?.find(tk => tk.sessionTitles?.[sid])?.sessionTitles[sid]
    return saved || unavailableSession(sid)
  }

  function renderBack(task, sid, tip, openChat, cls, guard = run => run()) {
    const source = store.getSnapshot().source
    const panel = source?.panelId
    const name = panel === 'artifacts' ? 'backArtifact' : panel === 'github-panel' ? 'backPr' : 'backSource'
    const linked = task?.primarySessionId || task?.sessionIds?.[0]
    const button = (label, title, action, back) => wrapTip(title || label, h('button', {
      type: 'button', className: `tbp-btn tbp-back-chat-btn ${cls}`, 'data-ghost': 'true',
      'aria-label': title || label, onClick: () => guard(action),
    }, back ? h(IconChevronLeftOutlineRegular, { size: 13 }) : null, h('span', null, label)))
    if (!panel) return sid ? button(t('backToChat'), tip, () => openChat?.(sid), true) : null
    return h(React.Fragment, null,
      button(t(name), '', () => {
        if (!navigatePanel?.(panel, source.target)) api.showOverlayToast?.(t('sourceUnavailable'), 'error')
      }, true),
      linked ? button(t('openBoundSession'), `${t('openBoundSession')} · ${sessionTitleOf(linked)}`, () => openChat?.(linked), false) : null)
  }

  const KICKOFF_PRIORITY_LABELS = {
    en: { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low', none: '' },
    zh: { urgent: '紧急', high: '高', medium: '中', low: '低', none: '' },
  }

  const KICKOFF_PRIMARY_VARS = ['id', 'title', 'description', 'subtasks', 'links', 'path']

  const KICKOFF_EXTRA_VARS = ['project', 'stage', 'priority', 'labels', 'due', 'notes']

  function defaultKickoffTemplate(lang = activeLang()) {
    return lang === 'zh' ? tb.DEFAULT_KICKOFF_TEMPLATES.zh : tb.DEFAULT_KICKOFF_TEMPLATES.en
  }

  function normalizeKickoffTemplate(raw) {
    if (typeof raw !== 'string') return ''
    return raw.replace(/\r\n?/g, '\n').trim()
  }

  const GITHUB_FS_PATH_RE = /^\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(pull|issues)\/([1-9]\d{0,9})(?:\/.*)?$/i

  function safeGithubPathSegment(raw) {
    const text = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
    if (!text) return ''
    return text.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120)
  }

  function githubFsPathForUrl(rawUrl, subtype) {
    if (typeof rawUrl !== 'string') return null
    const trimmed = rawUrl.trim()
    if (!trimmed) return null
    let parsed
    try {
      parsed = new URL(trimmed)
    } catch {
      return null
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    const match = GITHUB_FS_PATH_RE.exec(parsed.pathname)
    if (!match) return null
    const [, rawOwner, rawRepo, rawSegment, rawNumber] = match
    if (rawOwner === '.' || rawOwner === '..' || rawRepo === '.' || rawRepo === '..') return null
    const rawHost = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname
    const host = safeGithubPathSegment(rawHost)
    const owner = safeGithubPathSegment(rawOwner)
    const repo = safeGithubPathSegment(rawRepo)
    if (!host || !owner || !repo) return null
    const kind = subtype === 'pr' || subtype === 'issue'
      ? subtype
      : (rawSegment.toLowerCase() === 'pull' ? 'pr' : 'issue')
    const bucket = kind === 'pr' ? 'prs' : 'issues'
    return `~/.dsh/ro/github/${host}/${owner}/${repo}/${bucket}/${rawNumber}/detail.md`
  }

  function buildDefaultBrief(state, task, opts = {}) {
    const lang = opts.lang === 'zh' || opts.lang === 'en' ? opts.lang : activeLang()
    const proj = state.projects.find(p => p.id === task.projectId) ?? null
    const stage = state.stages.find(s => s.id === task.statusId) ?? null
    const ident = `${proj?.key ?? 'TASK'}-${task.number}`
    const subs = state.tasks.filter(tk => tk.parentTaskId === task.id)
    const links = Array.isArray(task.links) ? task.links : []
    const notes = Array.isArray(task.notes) ? task.notes : []
    const stageById = new Map(state.stages.map(s => [s.id, s]))
    const labelNames = (Array.isArray(task.labelIds) ? task.labelIds : [])
      .map(id => state.labels.find(l => l.id === id)?.name)
      .filter(Boolean)
    const values = {
      id: ident,
      title: typeof task.title === 'string' ? task.title : '',
      description: typeof task.description === 'string' ? task.description.trim() : '',
      subtasks: subs.map(s => `- [${stageById.get(s.statusId)?.category === 'completed' ? 'x' : ' '}] ${proj?.key ?? 'TASK'}-${s.number} ${s.title}`).join('\n'),
      links: links.slice(0, 12).map(l => {
        const tag = l.kind === 'github' && l.subtype ? `github/${l.subtype}` : l.kind
        const fsPath = l.kind === 'github' ? githubFsPathForUrl(l.ref, l.subtype) : null
        const refPart = fsPath ? `${l.ref} | ${fsPath}` : l.ref
        return `- [${tag}] ${l.title} (${refPart})`
      }).join('\n'),
      notes: notes.slice(-5).map(n => `- (${n.author}) ${String(n.body ?? '').slice(0, 300)}`).join('\n'),
      project: proj?.name ?? '',
      project_key: proj?.key ?? 'TASK',
      stage: stage?.name ?? '',
      priority: KICKOFF_PRIORITY_LABELS[lang][task.priority] ?? '',
      labels: labelNames.join(', '),
      due: task.dueAt ?? '',
      path: `~/.dsh/fs/board/tasks/${ident}.md`,
    }
    const rawTpl = opts.template !== undefined
      ? normalizeKickoffTemplate(opts.template)
      : normalizeKickoffTemplate(state.settings?.kickoffPromptTemplate)
    const activeTpl = rawTpl || defaultKickoffTemplate(lang)
    return tb.renderKickoffTemplate(activeTpl, values)
  }

  function buildKickoffPreview(state, templateText, task) {
    const lang = activeLang()
    if (state && task) {
      return buildDefaultBrief(state, task, { lang, template: templateText })
    }
    const sampleTask = state?.tasks?.find(tk => !tk.parentTaskId) ?? state?.tasks?.[0] ?? null
    if (state && sampleTask) {
      return buildDefaultBrief(state, sampleTask, { lang, template: templateText })
    }
    const isZh = lang === 'zh'
    const sampleValues = isZh ? {
      id: 'PROJ-12',
      title: '优化发起任务体验',
      description: '支持配置发起任务提示词模板，并对齐对话侧 Skills 列表。',
      subtasks: '- [ ] PROJ-13 补齐模板设置界面\n- [x] PROJ-14 修复预设作用域查询',
      links: '- [file] docs/spec.md (docs/spec.md)',
      notes: '- (user) 优先保持界面简洁',
      project: '默认项目',
      project_key: 'PROJ',
      stage: '进行中',
      priority: '高',
      labels: '体验优化',
      due: '2026-12-20',
      path: '~/.dsh/fs/board/tasks/PROJ-12.md',
    } : {
      id: 'PROJ-12',
      title: 'Improve task launch workflow',
      description: 'Allow configuring the kickoff prompt template and align skills discovery with chat.',
      subtasks: '- [ ] PROJ-13 Add template settings UI\n- [x] PROJ-14 Fix preset-scoped skills lookup',
      links: '- [file] docs/spec.md (docs/spec.md)',
      notes: '- (user) Keep the UI compact',
      project: 'General',
      project_key: 'PROJ',
      stage: 'In Progress',
      priority: 'High',
      labels: 'ux',
      due: '2026-12-20',
      path: '~/.dsh/fs/board/tasks/PROJ-12.md',
    }
    const tpl = normalizeKickoffTemplate(templateText) || defaultKickoffTemplate(lang)
    return tb.renderKickoffTemplate(tpl, sampleValues)
  }

  const getFetch = () => (typeof fetch === 'function' ? fetch : (ctx.get?.('fetch') ?? globalThis.fetch))

  async function fetchRolesList() {
    const fn = getFetch()
    if (typeof fn !== 'function') return { available: false, items: [] }
    try {
      const res = await fn('/roles/state', { cache: 'no-store' })
      if (!res.ok) return { available: false, items: [] }
      const json = await res.json().catch(() => null)
      if (!json || !Array.isArray(json.roles)) return { available: false, items: [] }
      const items = json.roles
        .filter(r => r && typeof r.id === 'string' && r.id && typeof r.name === 'string' && r.name)
        .map(r => ({
          id: r.id,
          name: r.name.trim(),
          description: typeof r.description === 'string' ? r.description.trim() : '',
        }))
      return { available: true, items }
    } catch {
      return { available: false, items: [] }
    }
  }

  async function fetchArtifactList() {
    const fn = getFetch()
    if (typeof fn !== 'function') return { available: false, items: [] }
    try {
      const res = await fn('artifacts/op', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'list', query: '' }),
      })
      if (!res.ok) return { available: false, items: [] }
      const json = await res.json()
      if (!Array.isArray(json?.items)) return { available: false, items: [] }
      const items = json.items
        .filter(item => typeof item?.id === 'string' && ARTIFACT_ID_RE.test(item.id))
        .map(({ id, title }) => ({ id, title: typeof title === 'string' && title.trim() ? title.trim() : id }))
      return { available: true, items }
    } catch {
      return { available: false, items: [] }
    }
  }

  async function fetchWorkspaceResources({ projectId, cwd, q }) {
    const fn = getFetch()
    if (typeof fn !== 'function') return { cwd: cwd || '', files: [], images: [] }
    const p = new URLSearchParams()
    if (projectId) p.set('projectId', projectId)
    if (cwd) p.set('cwd', cwd)
    if (q) p.set('q', q)
    const qs = p.toString()
    const res = await fn(qs ? `task-board/resources?${qs}` : 'task-board/resources', { cache: 'no-store' })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.ok === false) {
      throw new Error(json?.message || `HTTP ${res.status}`)
    }
    return {
      cwd: json.cwd || cwd || '',
      files: Array.isArray(json.files) ? json.files : [],
      images: Array.isArray(json.images) ? json.images : [],
    }
  }

  const SKILLS_CACHE_TTL_MS = 20_000

  const skillsCache = new Map()

  async function fetchAvailableSkills({ projectId, cwd, sessionId } = {}) {
    const key = `${projectId || ''}|${cwd || ''}|${sessionId || ''}`
    const cached = skillsCache.get(key)
    if (cached && (Date.now() - cached.at) < SKILLS_CACHE_TTL_MS) return cached.list
    const fn = getFetch()
    if (typeof fn !== 'function') return []
    try {
      const p = new URLSearchParams()
      if (projectId) p.set('projectId', projectId)
      if (cwd) p.set('cwd', cwd)
      if (sessionId) p.set('sessionId', sessionId)
      const qs = p.toString()
      const res = await fn(qs ? `task-board/skills?${qs}` : 'task-board/skills', { cache: 'no-store' })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json || json.ok === false || !Array.isArray(json.skills)) return []
      const list = json.skills
      if (skillsCache.size >= 20) skillsCache.delete(skillsCache.keys().next().value)
      skillsCache.set(key, { list, at: Date.now() })
      return list
    } catch {
      return []
    }
  }

  function githubPrDiffTargetForUrl(rawUrl, subtype) {
    const detailPath = githubFsPathForUrl(rawUrl, subtype)
    if (!detailPath || !detailPath.includes('/prs/') || !detailPath.endsWith('/detail.md')) return null
    const diffPath = `${detailPath.slice(0, -'detail.md'.length)}diff.patch`
    const m = /\/prs\/(\d+)\/diff\.patch$/.exec(diffPath)
    const number = m ? Number.parseInt(m[1], 10) : 0
    let shortLabel = ''
    try {
      const parsed = new URL(String(rawUrl).trim())
      const pm = /^\/([^/]+)\/([^/]+)\/pull\/(\d+)/i.exec(parsed.pathname)
      if (pm) shortLabel = `${pm[1]}/${pm[2]}#${pm[3]}`
    } catch {}
    return {
      detailPath,
      diffPath,
      number,
      shortLabel: shortLabel || (number ? `PR #${number}` : 'PR'),
    }
  }

  async function fetchFilePreview({ path, cwd, prUrl, refresh = false }) {
    const fn = getFetch()
    if (typeof fn !== 'function') throw new Error('fetch unavailable')
    const p = new URLSearchParams()
    if (path) p.set('path', path)
    if (cwd) p.set('cwd', cwd)
    if (prUrl) p.set('prUrl', prUrl)
    if (refresh) p.set('refresh', '1')
    const res = await fn(`task-board/file-preview?${p.toString()}`, { cache: 'no-store' })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.ok === false || !json.preview) {
      const err = new Error(json?.message || `HTTP ${res.status}`)
      err.code = json?.code
      throw err
    }
    const preview = json.preview
    const header = /^# Partial snapshot: (\d+)\/(\d+)\r?(?:\n|$)/.exec(preview.content)
    if (header) {
      const missing = []
      for (const line of preview.content.slice(header[0].length).split('\n')) {
        if (line.startsWith('diff --git ') || line.startsWith('--- ')) break
        if (!line.startsWith('X-DSH-Missing: ')) continue
        try {
          const item = JSON.parse(line.slice('X-DSH-Missing: '.length))
          if (typeof item?.path === 'string') missing.push(item)
        } catch { }
      }
      preview.coverage = { covered: Number(header[1]), total: Number(header[2]), partial: true, missing }
    }
    return preview
  }

  async function fetchTaskDiff({ taskId, mode = 'auto', base = '', sessionId = '' }) {
    const fn = getFetch()
    if (typeof fn !== 'function') throw new Error('fetch unavailable')
    const p = new URLSearchParams({ taskId })
    if (mode) p.set('mode', mode)
    if (base) p.set('base', base)
    if (sessionId) p.set('sessionId', sessionId)
    const res = await fn(`task-board/task-diff?${p.toString()}`, { cache: 'no-store' })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.ok === false || !json.diff) {
      const err = new Error(json?.message || `HTTP ${res.status}`)
      err.code = json?.code
      throw err
    }
    return json.diff
  }

  async function requestSnapshotPatch({ taskId, mode = 'auto', base = '', sessionId = '', title = '', link = true, skipIfEmpty = false }) {
    const fn = getFetch()
    if (typeof fn !== 'function') throw new Error('fetch unavailable')
    const res = await fn('task-board/snapshot-patch', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        taskId,
        mode,
        ...(base ? { base } : {}),
        ...(sessionId ? { sessionId } : {}),
        ...(title ? { title } : {}),
        link,
        skipIfEmpty,
      }),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.ok === false) {
      const err = new Error(json?.message || `HTTP ${res.status}`)
      err.code = json?.code
      throw err
    }
    if (json.state) {
      try { await store.refresh?.({ force: true }) } catch { return { ...json, refreshFailed: true } }
    }
    return json
  }

  async function uploadTaskImage(file) {
    const fn = getFetch()
    if (typeof fn !== 'function') throw new Error('fetch unavailable')
    const dataBase64 = await fileToDataBase64(file)
    const mediaType = guessImageMediaType(file)
    const res = await fn('task-board/upload', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        filename: file?.name || '',
        mediaType,
        dataBase64,
      }),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.ok === false || !json.asset?.url) {
      const err = new Error(json?.message || `HTTP ${res.status}`)
      err.code = json?.code
      throw err
    }
    return {
      ...json.asset,
      alt: json.asset.name ? json.asset.name.replace(/\.[^.]+$/, '') : '',
    }
  }

  async function generateTaskTitleRequest({ description, projectId = '', sessionId = '', lang = '', previousTitle = '', signal } = {}) {
    const fn = getFetch()
    if (typeof fn !== 'function') throw new Error('fetch unavailable')
    const res = await fn('task-board/generate-title', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        description,
        ...(projectId ? { projectId } : {}),
        ...(sessionId ? { sessionId } : {}),
        ...(lang ? { lang } : {}),
        ...(previousTitle ? { previousTitle } : {}),
      }),
      signal,
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.ok === false || typeof json.title !== 'string' || !json.title.trim()) {
      const err = new Error(json?.message || `HTTP ${res.status}`)
      err.code = json?.code
      err.status = res.status
      throw err
    }
    return json
  }

  async function requestAsBuilt(taskId, opts = {}) {
    const fn = getFetch()
    if (typeof fn !== 'function') throw new Error('fetch unavailable')
    const payload = { taskId }
    if (opts.dryRun) payload.dryRun = true
    if (opts.applySection && typeof opts.section === 'string') {
      payload.applySection = true
      payload.section = opts.section
      if (opts.source) payload.source = opts.source
    }
    const res = await fn('task-board/as-built', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json || json.ok === false) {
      const err = new Error(json?.message || `HTTP ${res.status}`)
      err.code = json?.code
      throw err
    }
    return json
  }

  function buildDiffLabels(tr = t, tff = tf) {
    return {
      codeLabel: tr('diffCodeLabel'),
      wrapLabel: tr('diffWrapLabel'),
      unwrapLabel: tr('diffUnwrapLabel'),
      copy: tr('diffCopy'),
      copied: tr('diffCopied'),
      collapseAria: tr('diffCollapseAria'),
      expandAria: n => tff('diffExpandAria', { n }),
      collapse: tr('diffCollapse'),
      expand: n => tff('diffExpand', { n }),
    }
  }

  function safeDiffTotals(diffs) {
    if (!Array.isArray(diffs) || diffs.length === 0 || typeof diffTotals !== 'function') return null
    try {
      const res = diffTotals(diffs)
      return {
        added: Number(res?.added ?? res?.additions ?? 0) || 0,
        removed: Number(res?.removed ?? res?.deletions ?? 0) || 0,
      }
    } catch {
      return null
    }
  }

  const missingBaseline = task => task.specRev > task.publishedSpecRev
    && (typeof task.publishedTitle !== 'string' || typeof task.publishedDescription !== 'string')

  function renderNativeDiff(diffs, maxLines = 18, tr = t, tff = tf) {
    if (!DiffBlock || !Array.isArray(diffs) || diffs.length === 0) return null
    return h('div', { className: 'tbp-diff-wrap' },
      h(DiffBlock, { diffs, labels: buildDiffLabels(tr, tff), maxLines }))
  }

  let specEditorViews = null

  let specEditorPromise = null

  const initSpecEditor = mod => {
    if (specEditorViews) return specEditorViews
    const factory = mod?.createSpecEditorViews ?? mod?.default?.createSpecEditorViews
    if (typeof factory === 'function') specEditorViews = factory(ctx)
    return specEditorViews
  }

  const loadSpecEditor = () => {
    if (specEditorViews) return Promise.resolve(specEditorViews)
    if (!specEditorPromise) {
      specEditorPromise = hostRequire.async('./client.editor.js').then(initSpecEditor, err => {
        specEditorPromise = null
        throw err
      })
    }
    return specEditorPromise
  }

  let detailKitCache = null

  let detailKitPromise = null

  const initDetailKit = mod => {
    if (detailKitCache) return detailKitCache
    const factory = mod?.createDetailKit ?? mod?.default?.createDetailKit
    if (typeof factory === 'function') detailKitCache = factory()
    return detailKitCache
  }

  const loadDetailKit = () => {
    if (detailKitCache) return Promise.resolve(detailKitCache)
    if (!detailKitPromise && typeof hostRequire.async === 'function') {
      detailKitPromise = hostRequire.async('./client.detail.js').then(initDetailKit, err => {
        detailKitPromise = null
        throw err
      })
    }
    return detailKitPromise ?? Promise.resolve(null)
  }

  const createSubChunk = (chunkSpec, factoryName, getDeps) => {
    let cache = null
    let pending = null
    const listeners = new Set()
    const init = mod => {
      if (cache) return cache
      const factory = mod?.[factoryName] ?? mod?.default?.[factoryName]
      if (typeof factory === 'function') cache = factory(getDeps())
      return cache
    }
    const load = () => {
      if (cache) return Promise.resolve(cache)
      if (!pending && typeof hostRequire.async === 'function') {
        pending = hostRequire.async(chunkSpec).then(mod => {
          const built = init(mod)
          for (const fn of listeners) fn()
          return built
        }, err => {
          pending = null
          throw err
        })
      }
      return pending ?? Promise.resolve(null)
    }
    const wrap = pick => function LazySubView(props) {
      const [, setTick] = React.useState(0)
      const synced = !cache && typeof hostRequire.syncChunk === 'function'
        ? init(hostRequire.syncChunk(chunkSpec))
        : cache
      React.useEffect(() => {
        if (synced) return undefined
        let alive = true
        const onReady = () => { if (alive) setTick(n => n + 1) }
        listeners.add(onReady)
        void load().then(onReady, () => {})
        return () => { alive = false; listeners.delete(onReady) }
      }, [synced])
      const Comp = (cache ?? synced)?.[pick]
      return Comp ? h(Comp, props) : null
    }
    return { wrap, reset: () => { cache = null; pending = null; listeners.clear() } }
  }

  const routinesChunk = createSubChunk('./client.routines.js', 'createRoutinesViews', () => ({
    store, t, tf, activeLang, formatOpError, wrapTip, useVirtualizer, isComposingEvent, isConflictResult, renderNativeDiff, execOp, fetchAvailableSkills, taskResult: tb.taskResult, notifyCreated: tb.notifyCreated, launchReceipt: tb.launchReceipt, displayProjectName, displayStageName, stagesForProject, labelsForProject, getTaskRuntime, extractRoutineSnippet, extractTaskAssetUrls, formatCadenceLabel, formatCadenceShort, formatRelativeDays, getRoutineFreshness, CADENCE_PRESETS, PRIORITY_ORDER, STARTER_ROUTINES, VIRTUAL_ROUTINE_THRESHOLD: tb.VIRTUAL_ROUTINE_THRESHOLD, FilterChip, KeyHint, PortalMenu, PriorityIcon, RuntimeBadge: tb.RuntimeBadge, SelectField, SkillComposerTextarea: tb.SkillComposerTextarea, SpecMarkdownView, StageIcon, StartModelField: tb.StartModelField, StartRoleField: tb.StartRoleField, IconImageGlyph,
  }))

  const RoutineFormModal = routinesChunk.wrap('RoutineFormModal')

  const RunRoutineModal = routinesChunk.wrap('RunRoutineModal')

  const DeleteRoutineModal = routinesChunk.wrap('DeleteRoutineModal')

  const RoutineDetailDrawer = routinesChunk.wrap('RoutineDetailDrawer')

  const RoutinesView = routinesChunk.wrap('RoutinesView')

  const manageChunk = createSubChunk('./client.manage.js', 'createManageViews', () => ({
    api, ctx, store, t, tf, activeLang, useLocale, formatOpError, wrapTip, isComposingEvent, renderNativeDiff, safeDiffTotals, execOp, displayProjectName, displayStageName, stagesForProject, labelsForProject, projectHasCustomStages, sortStages, resolveTurnEndMove, taskDisplay: tb.taskDisplay, taskLabel: tb.taskLabel, STAGE_CATEGORIES, STAGE_COLORS, LABEL_COLORS, PRIORITY_ORDER, DeleteStageModal: tb.DeleteStageModal, KickoffTemplateEditor: tb.KickoffTemplateEditor, ProjectPolicyFields: tb.ProjectPolicyFields, PriorityIcon, ResourceIcon, SelectField, StageIcon, TaskPickerMenu: tb.TaskPickerMenu,
  }))

  const ManageModal = manageChunk.wrap('ManageModal')

  const TaskGenerateModal = manageChunk.wrap('TaskGenerateModal')

  const SettingsSection = manageChunk.wrap('SettingsSection')

  function useDetailKit() {
    const [, setTick] = React.useState(0)
    const synced = !detailKitCache && typeof hostRequire.syncChunk === 'function'
      ? initDetailKit(hostRequire.syncChunk('./client.detail.js'))
      : detailKitCache
    React.useEffect(() => {
      if (synced) return undefined
      let alive = true
      void loadDetailKit().then(() => { if (alive) setTick(n => n + 1) }, () => {})
      return () => { alive = false }
    }, [synced])
    return synced
  }

  function SpecEditorHost({
    initialMarkdown,
    externalMarkdown,
    externalVersion,
    busy,
    saveStatus = 'idle',
    canUploadImage,
    onChange,
    onSave,
    onCancel,
    onDirtyChange,
    onTelemetryChange,
    onCopyMarkdown,
    onSplitSelectionToSubtask,
    onPasteGithubUrl,
    onPreviewImage,
    onPickResource,
    onOpenResource,
    showToast,
    autoFocus = false,
    editorApiRef,
  }) {
    const [, setReady] = React.useState(0)
    const [loadErr, setLoadErr] = React.useState('')
    const synced = !specEditorViews && typeof hostRequire.syncChunk === 'function'
      ? initSpecEditor(hostRequire.syncChunk('./client.editor.js'))
      : specEditorViews

    React.useEffect(() => {
      if (synced) return undefined
      let alive = true
      loadSpecEditor().then(
        () => { if (alive) setReady(n => n + 1) },
        err => { if (alive) setLoadErr(err?.message || String(err)) },
      )
      return () => { alive = false }
    }, [synced])

    const EditorComp = synced?.SpecEditor
    if (!EditorComp) {
      return h('div', { className: 'tbp-spec-loading' },
        h('span', null, loadErr || t('specEditorLoading')),
        onCancel ? h(Button, { size: 'sm', variant: 'ghost', onClick: onCancel }, t('cancel')) : null)
    }
    return h(EditorComp, {
      initialMarkdown,
      externalMarkdown,
      externalVersion,
      busy,
      saveStatus,
      canUploadImage,
      onUploadImage: uploadTaskImage,
      onPreviewImage,
      onPickResource,
      onOpenResource,
      onChange,
      onSave,
      onCancel,
      onDirtyChange,
      onTelemetryChange,
      onCopyMarkdown,
      onSplitSelectionToSubtask,
      onPasteGithubUrl,
      onToast: showToast,
      autoFocus,
      editorApiRef,
    })
  }

  function SpecMarkdownView({ text, variant = 'body', className = 'tbp-spec-md', onPreviewImage, onOpenResource, onToggleChecklistItem, disabled = false }) {
    const hostRef = React.useRef(null)
    const toggleRef = React.useRef(onToggleChecklistItem)
    const disabledRef = React.useRef(disabled)
    toggleRef.current = onToggleChecklistItem
    disabledRef.current = disabled

    const interactiveChecklist = typeof onToggleChecklistItem === 'function'

    React.useEffect(() => {
      const el = hostRef.current
      if (!el || !interactiveChecklist) return
      const boxes = Array.from(el.querySelectorAll('input[type="checkbox"]'))
      boxes.forEach((box, idx) => {
        box.dataset.tbpChkIdx = String(idx)
        box.disabled = Boolean(disabledRef.current)
        box.tabIndex = disabledRef.current ? -1 : 0
      })
    }, [text, interactiveChecklist, disabled])

    const captureScrollers = () => {
      const list = []
      let cur = hostRef.current
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const style = typeof window !== 'undefined' ? window.getComputedStyle(cur) : null
        if (style && /(auto|scroll)/.test(style.overflowY) && cur.scrollHeight > cur.clientHeight) {
          list.push([cur, cur.scrollTop])
        }
        cur = cur.parentElement
      }
      return list
    }

    const restoreScrollers = list => {
      if (!list || list.length === 0) return
      const apply = () => {
        for (const [el, top] of list) {
          if (Math.abs(el.scrollTop - top) > 1) el.scrollTop = top
        }
      }
      if (typeof window !== 'undefined' && window.requestAnimationFrame) {
        window.requestAnimationFrame(() => {
          apply()
          window.requestAnimationFrame(apply)
        })
      } else {
        apply()
      }
    }

    const triggerChecklistToggle = idx => {
      if (disabledRef.current || typeof toggleRef.current !== 'function') return
      const scrollers = captureScrollers()
      void Promise.resolve(toggleRef.current(idx)).finally(() => restoreScrollers(scrollers))
      restoreScrollers(scrollers)
    }

    return h('div', {
      ref: hostRef,
      className: `${className}${interactiveChecklist ? ' is-chk-interactive' : ''}`,
      onChange: e => {
        if (!interactiveChecklist) return
        const target = e.target
        if (!target || target.tagName !== 'INPUT' || target.type !== 'checkbox') return
        const rawIdx = target.dataset?.tbpChkIdx
        if (rawIdx === undefined) return
        const idx = Number(rawIdx)
        if (!Number.isInteger(idx) || idx < 0) return
        e.stopPropagation()
        triggerChecklistToggle(idx)
      },
      onClick: e => {
        const anchor = e.target?.closest?.('a[href]')
        const href = anchor?.getAttribute?.('href') || ''
        if (href.startsWith('dsh-resource://')) {
          e.preventDefault()
          e.stopPropagation()
          onOpenResource?.(href)
          return
        }
        if (interactiveChecklist && e.target?.tagName === 'INPUT' && e.target.type === 'checkbox') {
          e.stopPropagation()
          return
        }
        const img = e.target?.closest?.('img')
        if (!img || !img.src) return
        if (img.closest?.('a, button')) return
        e.preventDefault()
        onPreviewImage?.({ src: img.src, alt: img.alt || '' })
      },
    },
    MarkdownText
      ? h(MarkdownText, { text, variant, labels: markdownLabels(t), pathImages: specPathImages })
      : h('p', { className: 'tbp-note-body' }, text))
  }

  async function execOp(op) {
    try {
      const res = await store.operate(op)
      if (res && res.ok === false) {
        return { ok: false, status: res.status, code: res.code, message: formatOpError ? formatOpError(res) : (res.message || t('opFailed')) }
      }
      return { ok: true, data: res }
    } catch (err) {
      return {
        ok: false,
        status: err?.status,
        code: err?.code,
        message: formatOpError ? formatOpError(err) : String(err?.message ?? err ?? t('opFailed')),
      }
    }
  }

  const isConflictResult = res => Boolean(res && !res.ok && (
    res.code === 'version_conflict'
    || (res.status === 409 && res.code !== 'missing_evidences' && res.code !== 'stale_spec')
    || /version conflict/i.test(String(res.message ?? ''))
  ))

  function PortalMenu({ trigger, items, align = 'start', selectedId }) {
    const [open, setOpen] = React.useState(false)
    const normalized = items.filter(Boolean).map((item, idx) => (item === '-'
      ? { type: 'separator', id: `sep-${idx}` }
      : { id: String(item.key ?? item.label), label: item.label, icon: item.icon, danger: item.danger, disabled: item.disabled }))
    return h(Menu, {
      open,
      onClose: () => setOpen(false),
      portal: true,
      dense: true,
      autoFocus: true,
      align: align === 'right' ? 'end' : align === 'left' ? 'start' : align,
      selectedId,
      anchor: trigger({ open, toggle: e => { e?.stopPropagation?.(); setOpen(v => !v) } }),
      items: normalized,
      onSelect: id => {
        setOpen(false)
        const hit = items.find(it => it && it !== '-' && String(it.key ?? it.label) === id)
        hit?.onSelect?.()
      },
    })
  }

  function SearchableSelectMenu({
    trigger,
    items = [],
    selectedId,
    onSelect,
    onOpenChange,
    searchPlaceholder,
    emptyMessage,
    align = 'start',
    side = 'bottom',
    disabled = false,
    className,
    listClassName = 'tbp-picker-menu',
    maxVisibleRows = 8,
  }) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState('')
    const shown = open && !disabled

    const setNextOpen = React.useCallback(next => {
      const val = typeof next === 'function' ? next(open) : next
      setOpen(val)
      onOpenChange?.(val)
      if (!val) setQuery('')
    }, [open, onOpenChange])

    React.useEffect(() => {
      if (!shown) setQuery('')
    }, [shown])

    const q = query.trim().toLowerCase()
    const filtered = React.useMemo(() => {
      if (!shown) return []
      const out = []
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i]
        if (!it) continue
        if (it === '-') {
          if (!q && out.length > 0) out.push({ type: 'separator', id: `sep-${i}` })
          continue
        }
        if (it.type === 'label') {
          if (!q) out.push(it)
          continue
        }
        const labelStr = typeof it.searchText === 'string'
          ? it.searchText
          : `${typeof it.label === 'string' ? it.label : ''} ${it.keywords || ''} ${it.meta || ''}`
        if (q && !labelStr.toLowerCase().includes(q)) continue
        out.push({
          id: String(it.key ?? it.id),
          label: it.meta
            ? h('span', { className: 'tbp-menu-row' },
              h('span', { className: 'tbp-menu-title', title: typeof it.label === 'string' ? it.label : undefined }, it.label),
              h('span', { className: 'tbp-menu-meta' }, it.meta))
            : it.label,
          icon: it.icon,
          danger: it.danger,
          disabled: it.disabled,
        })
      }
      return out
    }, [shown, items, q])

    const handleClose = React.useCallback(() => setNextOpen(false), [setNextOpen])
    const handleToggle = React.useCallback(e => {
      e?.stopPropagation?.()
      if (!disabled) setNextOpen(v => !v)
    }, [disabled, setNextOpen])

    return h(Menu, {
      open: shown,
      onClose: handleClose,
      portal: true,
      dense: true,
      align: align === 'right' ? 'end' : align === 'left' ? 'start' : align,
      side,
      maxVisibleRows,
      selection: 'check',
      selectedId: selectedId ?? undefined,
      className,
      listClassName,
      anchor: typeof trigger === 'function' ? trigger({ open: shown, toggle: handleToggle }) : trigger,
      search: {
        label: searchPlaceholder ?? t('searchPlaceholder'),
        clearLabel: t('clearSearch'),
        value: query,
        onChange: setQuery,
        emptyMessage: emptyMessage ?? t('pickerNoMatch'),
        skipAutoFocusOnTouch: true,
      },
      items: filtered,
      onSelect: id => {
        setNextOpen(false)
        const hit = items.find(it => it && it !== '-' && it.type !== 'label' && String(it.key ?? it.id) === id)
        if (hit?.onSelect) hit.onSelect(id)
        else onSelect?.(id)
      },
    })
  }

  function DetailShortcutsModal({ open, onClose }) {
    if (!open) return null
    const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '')
    const mod = isMac ? '⌘' : 'Ctrl'
    const groups = [
      {
        title: t('scGroupProps'),
        rows: [
          { label: t('scCmdPalette'), keys: [mod, 'K'] },
          { label: t('scPrimaryAction'), keys: [mod, '↵'] },
          { label: t('scStage'), keys: ['S'] },
          { label: t('scPriority'), keys: ['P'] },
          { label: t('scQuickPriority'), keys: ['1–4', '0'] },
          { label: t('scLabels'), keys: ['L'] },
          { label: t('scSubtask'), keys: ['C'] },
          { label: t('scCopyId'), keys: [mod, 'Shift', 'C'] },
          { label: t('scCopyAgentMd'), keys: [mod, 'Shift', 'M'] },
          { label: t('scUndoAction'), keys: [mod, 'Z'] },
        ],
      },
      {
        title: t('scGroupEdit'),
        rows: [
          { label: t('scEditSpec'), keys: ['E'] },
          { label: t('scSaveSpec'), keys: [mod, 'S'] },
          { label: t('scSlashMenu'), keys: ['/'] },
          { label: t('scReorderSubtask'), keys: ['Alt', '↑ / ↓'] },
        ],
      },
      {
        title: t('scGroupNav'),
        rows: [
          { label: t('scStepTasks'), keys: ['J / K', '[ / ]'] },
          { label: t('scListQuickNew'), keys: ['N'] },
          { label: t('scEscClose'), keys: ['Esc'] },
          { label: t('scShortcutsHint'), keys: ['?'] },
        ],
      },
    ]
    return h(Modal, {
      open: true,
      title: t('detailShortcutsTitle'),
      description: t('detailShortcutsDesc'),
      closeLabel: t('close'),
      className: 'tbp-modal tbp-modal-md',
      contentClassName: 'tbp-modal-content',
      onClose,
    },
    h('div', { className: 'tbp-sc-groups' },
      groups.map(grp => h('div', { key: grp.title, className: 'tbp-sc-group' },
        h('div', { className: 'tbp-sc-group-title' }, grp.title),
        h('div', { className: 'tbp-sc-list' },
          grp.rows.map(row => h('div', { key: row.label, className: 'tbp-sc-row' },
            h('span', { className: 'tbp-sc-lbl' }, row.label),
            h(KeyHint, { keys: row.keys, className: 'tbp-sc-keys' }))))))))
  }

  function SelectField({ id, value, options, onChange, disabled = false, placeholder = '', ariaLabel, align = 'start' }) {
    const [open, setOpen] = React.useState(false)
    const triggerRef = React.useRef(null)
    const strVal = value ?? ''
    const shown = open && !disabled
    const selected = options.find(opt => (opt.value ?? '') === strVal) ?? null
    const items = options.map(opt => ({
      id: `o:${opt.value ?? ''}`,
      label: opt.label,
      icon: opt.icon,
      disabled: Boolean(opt.disabled),
    }))
    return h(Menu, {
      open: shown,
      onClose: () => setOpen(false),
      portal: true,
      dense: true,
      autoFocus: true,
      minWidthFromAnchor: true,
      align,
      className: 'tbp-select-menu',
      selectedId: `o:${strVal}`,
      anchor: h('button', {
        ref: triggerRef,
        id,
        type: 'button',
        className: 'tbp-select-trigger',
        disabled,
        'aria-label': ariaLabel,
        'aria-haspopup': 'menu',
        'aria-expanded': shown,
        onClick: e => { e.stopPropagation(); if (!disabled) setOpen(v => !v) },
      },
      h('span', { className: 'tbp-select-val' },
        selected?.icon ?? null,
        h('span', { className: 'tbp-select-text', title: selected ? selected.label : placeholder }, selected ? selected.label : placeholder)),
      h(IconChevronDownOutlineRegular, { size: 12, className: 'tbp-select-chev' })),
      items,
      onSelect: itemId => {
        setOpen(false)
        triggerRef.current?.focus({ preventScroll: true })
        const nextVal = itemId.startsWith('o:') ? itemId.slice(2) : itemId
        if (nextVal !== strVal) onChange(nextVal)
      },
    })
  }

  function useConversationViews() {
    const cacheRef = React.useRef([])
    const sub = React.useCallback(fn => (typeof subscribeConversationViews === 'function' ? subscribeConversationViews(fn) : () => {}), [])
    const getSnap = React.useCallback(() => {
      const next = typeof listConversationViews === 'function' ? listConversationViews() : []
      const prev = cacheRef.current
      if (prev.length === next.length && prev.every((v, i) => v.id === next[i].id && v.label === next[i].label)) {
        return prev
      }
      cacheRef.current = next
      return next
    }, [])
    return React.useSyncExternalStore(sub, getSnap)
  }

  Object.assign(tb, {
    DeleteRoutineModal,
    DetailShortcutsModal,
    EmbeddedConversation,
    IconBoard,
    KICKOFF_EXTRA_VARS,
    KICKOFF_PRIMARY_VARS,
    ManageModal,
    PortalMenu,
    RoutineDetailDrawer,
    RoutineFormModal,
    RoutinesView,
    RunRoutineModal,
    SearchableSelectMenu,
    SelectField,
    SettingsSection,
    SpecEditorHost,
    SpecMarkdownView,
    TaskGenerateModal,
    activeLang,
    buildDefaultBrief,
    buildKickoffPreview,
    canNativeDocumentPreview,
    convSlot,
    ctx,
    defaultKickoffTemplate,
    displayProjectName,
    displayStageName,
    disposeEn,
    disposeZh,
    execOp,
    fetchArtifactList,
    fetchAvailableSkills,
    fetchFilePreview,
    fetchRolesList,
    fetchTaskDiff,
    fetchWorkspaceResources,
    formatAgo,
    formatOpError,
    generateTaskTitleRequest,
    githubPrDiffTargetForUrl,
    isConflictResult,
    langTag,
    listRecentSessions,
    manageChunk,
    missingBaseline,
    navigatePanel,
    normalizeKickoffTemplate,
    openNativeDocumentPreview,
    openSession,
    renderBack,
    renderNativeDiff,
    requestAsBuilt,
    requestSnapshotPatch,
    retainSession,
    routinesChunk,
    sessionTitleOf,
    specEditorPromise,
    specEditorViews,
    store,
    t,
    tf,
    uploadTaskImage,
    useConversationViews,
    useDetailKit,
    useLocale,
    wrapTip,
  })
}
