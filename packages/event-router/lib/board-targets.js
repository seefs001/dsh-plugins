import { cleanStr } from './envelope.js'

export function taskIdentifierOf(task, project) {
  if (!task) return null
  if (project?.key && typeof task.number === 'number') return `${project.key}-${task.number}`
  return cleanStr(task.identifier || task.id) || null
}

export function findTaskInState(state, ref) {
  const needle = cleanStr(ref)
  if (!needle || !Array.isArray(state?.tasks)) return null
  const projects = new Map((state.projects ?? []).map(p => [p.id, p]))
  let task = state.tasks.find(t => t?.id === needle)
  if (!task) {
    const lower = needle.toLowerCase()
    for (const candidate of state.tasks) {
      const project = projects.get(candidate?.projectId)
      if (!project?.key || typeof candidate?.number !== 'number') continue
      if (taskIdentifierOf(candidate, project).toLowerCase() !== lower) continue
      if (task) return null
      task = candidate
    }
  }
  if (!cleanStr(task?.id)) return null
  const project = projects.get(task.projectId) ?? null
  const stage = state.stages?.find(s => s?.id === task.statusId) ?? null
  return { task, project, stage }
}

export function taskBindings(task) {
  const primarySessionId = cleanStr(task.primarySessionId) || null
  const linked = Array.isArray(task.sessionIds) ? task.sessionIds : []
  const sessions = [...new Set([...linked, primarySessionId].map(cleanStr).filter(Boolean))]
  return { stageId: task.statusId ?? null, sessions, primarySessionId }
}

function projectByRef(projects, ref, allowName = false) {
  const id = cleanStr(ref)
  if (!id) return null
  const exact = projects.find(p => p?.id === id)
  if (exact) return exact
  const key = id.toLowerCase()
  const matches = projects.filter(p => cleanStr(p?.id).toLowerCase() === key || cleanStr(p?.key).toLowerCase() === key)
  if (matches.length || !allowName) return matches.length === 1 ? matches[0] : null
  const named = projects.filter(p => cleanStr(p?.name).toLowerCase() === key)
  return named.length === 1 ? named[0] : null
}

export function matchProjectWhitelist(projects, project, allowedList) {
  if (!project?.id || !Array.isArray(allowedList)) return false
  return allowedList.some(ref => ref === '*' || projectByRef(projects, ref)?.id === project.id)
}

export function requestedProject(projects, params) {
  const refs = [params.projectId, params.project].map(cleanStr).filter(Boolean)
  const project = projectByRef(projects, refs[0], true)
  if (!project?.id || refs.slice(1).some(ref => projectByRef(projects, ref, true)?.id !== project.id)) return null
  return project
}

const DEFAULT_PROJECT_ID = 'prj_general'

function resolveOwningDesk(desks, projectId) {
  if (!Array.isArray(desks) || desks.length === 0) return null
  if (projectId && projectId !== DEFAULT_PROJECT_ID) {
    const owner = desks.find(d => d?.scope === 'projects' && Array.isArray(d.projectIds) && d.projectIds.includes(projectId))
    if (owner) return owner
    const standOwner = desks.find(d => d?.scope === 'standalone' && d.defaultProjectId === projectId)
    if (standOwner) return standOwner
  }
  const fallbackAll = desks.find(d => d?.isDefault && d.scope === 'all')
    ?? desks.find(d => d?.scope === 'all')
  if (fallbackAll) return fallbackAll
  if (projectId) {
    const owner = desks.find(d => d?.scope === 'projects' && Array.isArray(d.projectIds) && d.projectIds.includes(projectId))
    if (owner) return owner
    const standOwner = desks.find(d => d?.scope === 'standalone' && d.defaultProjectId === projectId)
    if (standOwner) return standOwner
  }
  return desks.find(d => d?.isDefault) ?? desks[0] ?? null
}

export async function resolveDispatchTarget({ taskBoard, chiefOfStaff, deskId, target, params }) {
  const rawRefs = [target, params.taskId, params.task, params.target]
  if (rawRefs.some(ref => ref != null && typeof ref !== 'string')) {
    return { error: 'invalid_params', message: 'Task references must be strings.' }
  }
  if (params.cwd != null && typeof params.cwd !== 'string') {
    return { error: 'invalid_params', message: 'Working directory must be a string.' }
  }
  const refs = rawRefs.map(cleanStr).filter(Boolean)
  if (!refs.length && !cleanStr(params.title)) {
    return { error: 'invalid_params', message: 'dispatch_task requires a task reference or a title.' }
  }
  const state = await taskBoard?.getState?.()
  const projects = state?.projects ?? []
  let task = null
  let taskId = null
  let identifier = null
  let project = null
  if (refs.length) {
    const hit = findTaskInState(state, refs[0])
    if (!hit?.project?.id) {
      return { error: 'task_not_found', message: 'Cannot resolve a unique task and its current project.' }
    }
    task = hit.task
    taskId = hit.task.id
    if (refs.slice(1).some(ref => findTaskInState(state, ref)?.task.id !== taskId)) {
      return { error: 'task_mismatch', message: 'Task references do not identify the same task.' }
    }
    project = hit.project
    identifier = taskIdentifierOf(hit.task, hit.project)
  }
  if (cleanStr(params.projectId) || cleanStr(params.project)) {
    const requested = requestedProject(projects, params)
    if (!requested || (project && project.id !== requested.id)) {
      return { error: 'project_mismatch', message: 'The requested project is ambiguous, missing, or differs from the current task project.' }
    }
    project = requested
  }
  const explicitDeskId = cleanStr(deskId)
  const desks = typeof chiefOfStaff?.listDesks === 'function'
    ? await Promise.resolve(chiefOfStaff.listDesks()).catch(() => [])
    : []
  const desk = explicitDeskId
    ? (desks.find(d => d?.id === explicitDeskId) ?? null)
    : resolveOwningDesk(desks, project?.id ?? null)
  if (!taskId && !project) {
    project = projects.find(p => p.id === desk?.defaultProjectId) ?? null
    if (!project && (!desk || desk.scope === 'all' || (Array.isArray(desk.projectIds) && desk.projectIds.includes(DEFAULT_PROJECT_ID)))) {
      project = projects.find(p => p.id === DEFAULT_PROJECT_ID) ?? null
    }
    if (!project && desk?.scope === 'projects' && Array.isArray(desk.projectIds) && desk.projectIds.length > 0) {
      project = projects.find(p => desk.projectIds.includes(p.id)) ?? null
    }
  }
  const cwd = cleanStr(params.cwd)
  if (cwd && (!project?.cwd || cwd.replace(/[\\/]+$/u, '') !== project.cwd.replace(/[\\/]+$/u, ''))) {
    return { error: 'project_mismatch', message: 'The requested directory differs from the project directory.' }
  }
  const resolvedCwd = cleanStr(project?.cwd || desk?.cwd) || null
  const canonical = { ...params }
  delete canonical.task
  delete canonical.target
  delete canonical.taskId
  delete canonical.cwd
  delete canonical.project
  delete canonical.projectId
  if (taskId) canonical.taskId = taskId
  if (project) {
    canonical.project = project.id
    canonical.projectId = project.id
  }
  if (resolvedCwd && project?.cwd) {
    canonical.cwd = resolvedCwd
  }
  return {
    task,
    taskId,
    identifier,
    project,
    projects,
    deskId: desk?.id ?? null,
    cwd: resolvedCwd,
    params: canonical,
  }
}
