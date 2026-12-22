import { requireInput } from './workspace.js'

export function localModel(ctx, session) {
  const source = ctx.get('agents')?.get(session.id)
  const selected = source?.model?.current()
  if (!selected?.provider || !selected.model) return
  return {
    provider: selected.provider,
    model: selected.model,
    ...(selected.reasoningEffort && { reasoningEffort: selected.reasoningEffort }),
  }
}

export async function prepareWorkspacePath(ctx, host, cwd, signal, check) {
  const options = ctx.get('execHostOption')
  requireInput(options, '当前宿主未启用官方「主机」插件，无法挂载原生远程工作区。')
  const targetDir = cwd && cwd.startsWith('/') ? cwd : host.cwd
  const { path } = await options.createWorkspace(host.handle, targetDir, signal)
  check()
  return { path, host: host.handle, cwd: targetDir }
}

export async function createConversation(ctx, session, host, cwd, signal, check) {
  const selection = session ? localModel(ctx, session) : undefined
  const options = ctx.get('execHostOption')
  const workspaces = ctx.get('workspaceController')
  const sessions = ctx.get('sessionController')
  const policy = ctx.get('execHostPolicy')
  const agents = ctx.get('agents')
  const llm = ctx.get('llm')
  requireInput(options && workspaces && sessions && policy && agents && llm, '当前宿主缺少远程工作区或模型服务。')
  if (selection) {
    await llm.resolveCallConfig(selection)
    check()
  }
  const targetDir = cwd && cwd.startsWith('/') ? cwd : host.cwd
  const { path } = await options.createWorkspace(host.handle, targetDir, signal)
  check()
  const { workspace } = await workspaces.create({ path })
  check()
  const { sessionId } = await sessions.create({ workspaceId: workspace.workspaceId })
  const target = agents.get(sessionId)
  const execution = target && policy.currentHost(target.session)
  requireInput(execution?.kind === 'exec-host' && execution.id === host.handle, '未确认新会话的执行主机，请在侧栏核对。')
  if (selection) {
    target.model.select(selection)
  }
  const applied = target.model.current() ?? selection
  return {
    sessionId,
    workspacePath: path,
    ...(applied?.provider && { provider: applied.provider }),
    ...(applied?.model && { model: applied.model }),
    ...(applied?.reasoningEffort && { reasoningEffort: applied.reasoningEffort }),
    host: host.handle,
    cwd: execution.cwd,
  }
}
