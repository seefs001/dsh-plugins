import { isAbsolute } from 'node:path'

export async function contextFor(ctx, sessionId) {
  if (!sessionId) throw new Error('A DSH session is required')
  const session = ctx.get('sessions')?.get(sessionId)
  const live = session && (ctx.get('workingDirectory')?.get(session) || session.header?.cwd)
  const record = live ? null : await ctx.sessionQuery.readSession(sessionId)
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

export async function projectBoard(ctx, { cwd }) {
  const state = await board(ctx)?.getState()
  const project = state?.projects.filter(p => p.cwd && (cwd === p.cwd || cwd.startsWith(p.cwd + '/')))
    .toSorted((a, b) => b.cwd.length - a.cwd.length)[0]
  if (!project) throw new Error('No matching Task Board project in this session')
  return { project, tasks: state.tasks.filter(t => t.projectId === project.id), stages: state.stages }
}

export async function attach(ctx, scope, { taskId, id, title }) {
  const { tasks } = await projectBoard(ctx, scope)
  if (!tasks.some(t => t.id === taskId)) throw new Error('Use a Task Board task ID from this project')
  await board(ctx).runOp({ action: 'link_resource', taskId, kind: 'artifact', ref: id, title },
    { author: 'agent', sessionId: scope.sessionId })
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
  async function list(scope, project = false) {
    await tail
    return domain.global.get()
      .filter(row => row.origin === origin && row.cwd === scope.cwd &&
        (row.sessionId === scope.sessionId || (project && scope.cwd)))
      .map(({ item }) => item)
  }
  function save({ sessionId, cwd, turn }, input) {
    const write = tail.then(async () => {
      const { global } = domain
      const rows = global.get()
      const match = row => row.origin === origin && row.sessionId === sessionId && row.cwd === cwd && row.item.id === input.id
      const last = rows.find(match)?.item
      const item = {
        ...last, ...input, sessionId, updatedAt: Math.max(Date.now(), (last?.updatedAt ?? 0) + 1),
        ...(turn == null ? {} : { turn }),
        ...(input.title === input.id && last ? { title: last.title } : {}),
      }
      if (turn == null) delete item.turn
      if (input.rev == null) delete item.rev
      if (turn != null && last?.turn === turn && last.rev > input.rev) return last
      const keep = rows.filter(row => !match(row) || row.item.turn !== item.turn)
      await global.set([{ sessionId, cwd, origin, item }, ...keep].slice(0, 2000))
      return item
    })
    tail = write.catch(() => {})
    return write
  }
  return { list, save }
}
