import { projectBoard } from './links.js'

const dataFiles = ['agents', 'github', 'pulse', 'board']
export const sourcePattern = '^(project\\.(tasks|sessions|schedules|git)|file:workspace://(dsh/(' +
  dataFiles.join('|') + ')\\.json|[a-zA-Z0-9_ -][a-zA-Z0-9_. -]{0,119}\\.(json|csv|txt|md))|glob:workspace://\\*\\.(json|csv|txt|md))$'

const SERVER_SNAPSHOT_KEYS = new Set([
  'project.tasks',
  'file:workspace://dsh/agents.json',
  'file:workspace://dsh/pulse.json',
  'file:workspace://dsh/board.json',
])

export function isServerSnapshotKey(key) {
  return typeof key === 'string' && SERVER_SNAPSHOT_KEYS.has(key)
}

export async function snapshot(ctx, scope, key) {
  if (key === 'file:workspace://dsh/agents.json') {
    return ctx.agents.list()
      .filter(a => a.session?.header?.origin === 'subagent' && a.session.header.parentSession === scope.sessionId)
      .map(a => ({ id: a.id, status: a.status }))
  }
  if (key === 'file:workspace://dsh/pulse.json') {
    const router = ctx.get('eventRouter')
    if (!router) throw new Error('Event Router is not available')
    const { routerMode, counts, desks, topAlerts } = await router.pulse({ includeDigest: false })
    return { routerMode, counts, desks: desks.map(({ name, paused, inboxCount, counts: totals }) =>
      ({ name, paused, inboxCount, counts: totals })), alertCount: topAlerts.length }
  }
  if (key === 'file:workspace://dsh/board.json' || key === 'project.tasks') {
    const { project, tasks, stages } = await projectBoard(ctx, scope)
    const status = { unstarted: 'todo', started: 'in_progress', completed: 'done', cancelled: 'cancelled' }
    const rows = tasks.map(task => ({
      id: task.id, title: task.title, status: status[stages.find(s => s.id === task.statusId)?.category] ?? 'todo',
    }))
    return key === 'project.tasks' ? rows : { project: { id: project.id, name: project.name }, tasks: rows }
  }
  throw new Error('Unsupported projection')
}
