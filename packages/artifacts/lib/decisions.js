import { randomUUID } from 'node:crypto'
import { board, contextFor } from './links.js'

export function decisions(ctx, { mcp, origin, history }) {
  const workspaceId = process.env.SEEFS_ARTIFACTS_WORKSPACE_ID?.trim()
  function summary(value, expectedId) {
    const { spaceId: id, rev, title, reviewStatus } = value
    if (!id || id !== expectedId || !/^[\w-]{1,160}$/.test(id) || !Number.isSafeInteger(rev) || !title ||
        (workspaceId && value.workspaceId !== workspaceId)) throw new Error('Unexpected Foldwork result')
    return { id, rev, title, reviewStatus, url: origin + '/a/' + id }
  }
  async function get(id, parent) {
    const result = await mcp.call('entity_query', { spaceId: id, view: 'outline' }, parent?.signal ?? AbortSignal.timeout(30000), parent)
    return summary(result, id)
  }
  async function submit({ title, content, decision, sessionId, taskId, txId = randomUUID() }, parent) {
    const signal = parent?.signal ?? AbortSignal.timeout(45000)
    const call = (name, args) => mcp.call(name, args, signal, parent)
    const workspace = workspaceId || (await call('workspace_list', {})).workspaces[0]?.id
    if (!workspace) throw new Error('No Foldwork workspace available')
    const prompt = decision.prompt || title
    const created = await call('artifact_mutate', {
      workspaceId: workspace, title, txId, initialGraph: {
        focusEntityId: 'brief',
        entities: [
          { id: 'brief', type: 'core/document', props: { title, decisionPrompt: prompt } },
          { id: 'body', parentId: 'brief', type: 'core/prose', rank: 1, props: { blockType: 'paragraph', text: content } },
          { id: 'decision', parentId: 'brief', type: 'core/decision', rank: 2,
            props: { title: prompt, decisionPrompt: prompt, status: 'open', options: decision.options, multiSelect: decision.multiSelect === true } },
        ],
      },
    })
    const item = summary({ ...created, title }, created.spaceId)
    if (item.reviewStatus !== 'in-review') {
      try {
        const review = await call('review_dispatch', { action: 'submit', spaceId: item.id, baseRev: item.rev, txId: 'review_' + txId })
        if (review.spaceId !== item.id || review.reviewStatus !== 'in-review') throw new Error('Unexpected review response')
        item.rev = review.rev
        item.reviewStatus = review.reviewStatus
      } catch (cause) {
        throw new Error('作品 ' + item.id + ' 已保存，送审未确认。请核对送审记录，不要重复创建。', { cause })
      }
    }
    let linked
    if (taskId && board(ctx)) {
      try {
        const result = await board(ctx).runOp({ action: 'link_resource', kind: 'artifact', ref: item.id, title, taskId },
          { author: 'agent', sessionId })
        const { task, identifier } = result.result ?? result
        linked = { id: task.id, title: task.title, identifier }
      } catch (error) { ctx.logger.warn('Artifact %s submitted, task link failed: %s', item.id, error.message) }
    }
    if (sessionId) {
      try {
        const { id, url, rev, reviewStatus } = item
        await history.save(await contextFor(ctx, sessionId), {
          id, url, title, rev, reviewStatus, ...(linked ? { taskId: linked.id } : {}),
        })
      } catch (error) { ctx.logger.warn('Artifact %s submitted, delivery failed: %s', item.id, error.message) }
    }
    return { ...item, linked }
  }
  return { get, submit }
}
