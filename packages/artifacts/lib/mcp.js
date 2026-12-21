import { randomUUID } from 'node:crypto'

const server = 'seefs_artifacts'

export function trustedOrigin(value) {
  const url = new URL(value)
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if ((!local && url.protocol !== 'https:') || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Expected Foldwork HTTPS origin or loopback origin')
  }
  return url.origin
}

function unpack(result) {
  if (result.value?.structuredContent) return result.value.structuredContent
  const blocks = result.value?.content ?? result.content
  return JSON.parse(blocks?.find(b => b.type === 'text')?.text)
}

export function connect(ctx, origin) {
  const token = process.env.SEEFS_ARTIFACTS_TOKEN?.trim()
  const endpoint = process.env.SEEFS_ARTIFACTS_URL || origin
  const url = trustedOrigin(endpoint) + '/mcp'
  ctx.inject(['mcpManager'], scope => {
    if (scope.mcpManager.list().some(row => row.name === server)) return
    if (!token && !process.env.SEEFS_ARTIFACTS_URL && !process.env.SEEFS_ARTIFACTS_ORIGIN) return
    scope.effect(() => scope.mcpManager.register(server, {
      transport: 'streamable-http', url,
      ...(token ? { headers: { Authorization: 'Bearer ' + token } } : { oauth: { credentialKey: 'mcp-client/seefs-artifacts' } }),
    }))
  })

  const toolName = name => 'mcp__' + server + '__' + name
  const connected = () => Boolean(ctx.tools.get(toolName('entity_query')))
  ctx.on('tools/result', (exec, result) => {
    if (result.isError || exec.name !== toolName('review_dispatch') || exec.arguments?.action !== 'submit') return
    let review
    try { review = unpack(result) } catch { return }
    const { spaceId, txId, rev, submission } = review
    if (spaceId !== exec.arguments.spaceId || txId !== exec.arguments.txId ||
        submission?.status !== 'submitted' || review.reviewStatus !== 'in-review') return
    ctx.emit('artifacts/submitted', {
      artifactId: spaceId, title: submission.title, rev, sessionId: exec.agent?.session?.id,
    })
  }, { global: true })

  async function call(name, args, signal, parent) {
    const agent = parent?.agent
    const target = toolName(name)
    const callId = randomUUID()
    const run = async () => {
      const pi = agent && ctx.get('agentPresets')?.serviceFor?.(agent, 'piMcpCalls')
      if (pi && !ctx.tools.get(target, agent)) {
        return pi.execute(parent, { callId, name: target, arguments: args, signal })
      }
      const batch = await ctx.tools.execute({
        calls: [{ type: 'tool-call', id: callId, name: target, arguments: JSON.stringify(args) }],
        agent, signal,
      })
      return batch.results[0].result
    }
    const result = agent ? await ctx.agents.withInitiator(agent, run) : await run()
    if (result.isError) throw new Error(name + ': ' + (result.content.find(b => b.type === 'text')?.text || 'MCP call failed'))
    return unpack(result)
  }

  return { connected, call }
}
