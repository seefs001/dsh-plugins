import { basename, isAbsolute } from 'node:path'

export async function contextFor(ctx, sessionId, { lenient = false } = {}) {
  if (!sessionId) {
    if (lenient) return { sessionId: '', cwd: '' }
    throw new Error('A DSH session is required')
  }
  const session = ctx.get('sessions')?.get(sessionId)
  const live = session && (ctx.get('workingDirectory')?.get(session) || session.header?.cwd)
  let record = null
  if (!live) {
    try { record = await ctx.sessionQuery.readSession(sessionId) }
    catch (error) {
      if (!lenient) throw error
    }
  }
  const change = record?.events?.findLast(event => event.type === 'workspace-root/change')
  const cwd = live || (change ? change.data?.cwd : record?.session?.cwd)
  const boundary = session && ctx.agents.turnBoundaryOf(session)
  return {
    sessionId,
    cwd: typeof cwd === 'string' && isAbsolute(cwd) ? cwd : '',
    ...(boundary?.openTurnStartSeq != null ? { turn: boundary.lastTurn } : {}),
  }
}

export function board(ctx) {
  return ctx.get('taskBoard') ?? globalThis[Symbol.for('dsh-plugins.task-board.v1')]
}

export async function findProjectBoard(ctx, cwd) {
  if (!cwd) return null
  const tb = board(ctx)
  if (!tb) return null
  let state
  try { state = await tb.getState() } catch { return null }
  const project = state?.projects?.filter(p => p.cwd && (cwd === p.cwd || cwd.startsWith(p.cwd + '/')))
    .toSorted((a, b) => b.cwd.length - a.cwd.length)[0]
  if (!project) return null
  return { project, tasks: state.tasks.filter(t => t.projectId === project.id), stages: state.stages }
}

export async function projectBoard(ctx, { cwd }) {
  const match = await findProjectBoard(ctx, cwd)
  if (!match) throw new Error('No matching Task Board project in this session')
  return match
}

export async function attach(ctx, scope, { taskId, id, title }) {
  const { tasks } = await projectBoard(ctx, scope)
  if (!tasks.some(t => t.id === taskId)) throw new Error('Use a Task Board task ID from this project')
  await board(ctx).runOp({ action: 'link_resource', taskId, kind: 'artifact', ref: id, title },
    { author: 'agent', sessionId: scope.sessionId })
}

export async function enrichContext(ctx, scope, lists) {
  const tb = board(ctx)
  let state = null
  if (tb) {
    try { state = await tb.getState() } catch {}
  }
  const tasksById = new Map()
  const stagesById = new Map()
  const projectsById = new Map()
  if (state) {
    for (const s of state.stages || []) stagesById.set(s.id, s)
    for (const p of state.projects || []) projectsById.set(p.id, p)
    for (const t of state.tasks || []) {
      const stage = stagesById.get(t.statusId)
      const project = projectsById.get(t.projectId)
      const identifier = t.identifier || (project?.key && Number.isSafeInteger(t.number) ? project.key + '-' + t.number : null)
      tasksById.set(t.id, {
        id: t.id,
        title: t.title,
        ...(identifier ? { identifier } : {}),
        ...(stage?.category ? { statusCategory: stage.category } : {}),
      })
    }
  }
  const matchedProject = scope?.cwd && state?.projects
    ? state.projects.filter(p => p.cwd && (scope.cwd === p.cwd || scope.cwd.startsWith(p.cwd + '/')))
      .toSorted((a, b) => b.cwd.length - a.cwd.length)[0] ?? null
    : null
  const sessions = ctx.get('sessions')
  const sessionTitleSvc = ctx.get('sessionTitle')
  const sessionProjections = ctx.get('sessionProjections')
  const sessionQuery = ctx.get('sessionQuery')
  const titleCache = new Map()
  const liveTitleOf = sid => {
    if (!sid || !sessions) return null
    const live = sessions.get?.(sid)
    if (!live) return null
    let title = null
    try { title = sessionTitleSvc?.get?.(live)?.title ?? null } catch {}
    if (!title) {
      try {
        const proj = sessionProjections?.getProjections?.(live, ['title'])
        title = proj?.values?.title ?? proj?.title ?? null
      } catch {}
    }
    if (!title) {
      title = live.projections?.values?.title || live.displayTitle || live.header?.title || live.title || null
    }
    return typeof title === 'string' && title.trim() ? title.trim() : null
  }
  const allRows = [...(lists.session || []), ...(lists.project || []), ...(lists.recent || [])]
  const unresolved = []
  for (const row of allRows) {
    const sid = row?.item?.sessionId
    if (!sid || titleCache.has(sid)) continue
    const liveTitle = liveTitleOf(sid)
    if (liveTitle) titleCache.set(sid, liveTitle)
    else {
      titleCache.set(sid, null)
      unresolved.push(sid)
    }
  }
  if (unresolved.length > 0 && typeof sessionQuery?.readTitleSnapshots === 'function') {
    try {
      const snaps = await sessionQuery.readTitleSnapshots(unresolved)
      if (snaps instanceof Map) {
        for (const [sid, val] of snaps.entries()) {
          const title = typeof val === 'string' ? val : val?.title
          if (typeof title === 'string' && title.trim()) titleCache.set(sid, title.trim())
        }
      } else if (snaps && typeof snaps === 'object') {
        for (const [sid, val] of Object.entries(snaps)) {
          const title = typeof val === 'string' ? val : val?.title
          if (typeof title === 'string' && title.trim()) titleCache.set(sid, title.trim())
        }
      }
    } catch {}
  }
  const sessionTitleOf = sid => (sid ? (titleCache.get(sid) ?? liveTitleOf(sid)) : null)
  const decorate = rows => rows.map(({ item, cwd }) => {
    const task = item.taskId ? tasksById.get(item.taskId) ?? null : null
    const sessionTitle = sessionTitleOf(item.sessionId)
    const projectName = cwd ? basename(cwd) : ''
    return {
      ...item,
      ...(cwd ? { cwd } : {}),
      ...(projectName ? { projectName } : {}),
      ...(sessionTitle ? { sessionTitle } : {}),
      ...(task ? { task } : {}),
    }
  })
  return {
    items: decorate(lists.session),
    projectItems: decorate(lists.project),
    recentItems: decorate(lists.recent),
    capabilities: {
      taskBoard: Boolean(tb),
      taskBoardProject: matchedProject ? { id: matchedProject.id, name: matchedProject.name } : null,
      eventRouter: Boolean(ctx.get('eventRouter')),
    },
  }
}

function parse(value) {
  if (!Array.isArray(value)) throw new TypeError('Invalid artifact links')
  return value
}

async function open(ctx, spec) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await ctx.storageDomain.open(spec)
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

export async function links(ctx, origin) {
  const domain = await open(ctx, {
    name: 'artifacts', version: 1, compact: true, tables: {},
    global: { initial: [], schema: {
      parse,
      safeParse(value) {
        try { return { success: true, data: parse(value) } } catch (error) { return { success: false, error } }
      },
    } },
  })
  let tail = Promise.resolve()

  const MAX_LIST_ROWS = 120

  async function listRows(scope, mode = 'session') {
    await tail
    const rows = domain.global.get()
    const out = []
    for (let i = 0; i < rows.length && out.length < MAX_LIST_ROWS; i++) {
      const row = rows[i]
      if (row.origin !== origin) continue
      if (mode === 'recent') {
        out.push(row)
      } else if (!scope) {
        break
      } else if (mode === 'project') {
        if (scope.cwd ? row.cwd === scope.cwd : (scope.sessionId && row.sessionId === scope.sessionId)) {
          out.push(row)
        }
      } else if (scope.sessionId && row.sessionId === scope.sessionId && (!scope.cwd || row.cwd === scope.cwd)) {
        out.push(row)
      }
    }
    return out
  }

  async function listRowsBundle(scope) {
    await tail
    const rows = domain.global.get()
    const session = []
    const project = []
    const recent = []
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      if (row.origin !== origin) continue
      if (recent.length < MAX_LIST_ROWS) recent.push(row)
      if (scope) {
        if (project.length < MAX_LIST_ROWS && (scope.cwd ? row.cwd === scope.cwd : (scope.sessionId && row.sessionId === scope.sessionId))) {
          project.push(row)
        }
        if (session.length < MAX_LIST_ROWS && scope.sessionId && row.sessionId === scope.sessionId && (!scope.cwd || row.cwd === scope.cwd)) {
          session.push(row)
        }
      }
      if (recent.length >= MAX_LIST_ROWS && (!scope || (project.length >= MAX_LIST_ROWS && session.length >= MAX_LIST_ROWS))) {
        break
      }
    }
    return { session, project, recent }
  }

  async function list(scope, project = false) {
    const mode = project === true ? 'project' : (typeof project === 'string' ? project : 'session')
    return (await listRows(scope, mode)).map(({ item }) => item)
  }

  function save({ sessionId, cwd, turn }, input) {
    const write = tail.then(async () => {
      const { global } = domain
      const rows = global.get()
      const match = row => row.origin === origin && row.sessionId === sessionId && row.cwd === cwd && row.item.id === input.id
      const last = rows.find(match)?.item
      const carried = last ? {
        ...(last.title ? { title: last.title } : {}),
        ...(last.taskId ? { taskId: last.taskId } : {}),
        ...(last.sources ? { sources: last.sources } : {}),
        ...(last.mode ? { mode: last.mode } : {}),
        ...(last.reviewStatus && input.rev === last.rev ? { reviewStatus: last.reviewStatus } : {}),
      } : {}
      const item = {
        ...carried,
        ...input,
        sessionId,
        updatedAt: Math.max(Date.now(), (last?.updatedAt ?? 0) + 1),
        ...(turn == null ? {} : { turn }),
        ...(input.title === input.id && last?.title ? { title: last.title } : {}),
      }
      if (turn == null) delete item.turn
      if (input.rev == null) delete item.rev
      if (Array.isArray(input.sources) && input.sources.length === 0) delete item.sources
      if (turn != null && last?.turn === turn && Number.isSafeInteger(last.rev) && Number.isSafeInteger(input.rev) && last.rev > input.rev) {
        return last
      }
      const keep = rows.filter(row => !match(row) || row.item.turn !== item.turn)
      await global.set([{ sessionId, cwd, origin, item }, ...keep].slice(0, 2000))
      return item
    })
    tail = write.catch(() => {})
    return write
  }

  function markSubmitted({ artifactId, title, rev, sessionId }) {
    if (!artifactId) return Promise.resolve()
    const write = tail.then(async () => {
      const { global } = domain
      const rows = global.get()
      let changed = false
      const next = rows.map(row => {
        if (row.origin !== origin || row.item.id !== artifactId) return row
        if (sessionId && row.sessionId !== sessionId) return row
        if (row.item.reviewStatus === 'in-review' && (!rev || row.item.rev === rev)) return row
        changed = true
        return {
          ...row,
          item: {
            ...row.item,
            ...(title && row.item.title === row.item.id ? { title } : {}),
            reviewStatus: 'in-review',
          },
        }
      })
      if (changed) await global.set(next)
    })
    tail = write.catch(() => {})
    return write
  }

  return { list, listRows, listRowsBundle, save, markSubmitted }
}
