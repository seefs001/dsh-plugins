import { registerSkills } from './skills.js'
import { connect, trustedOrigin } from './mcp.js'
import { attach, contextFor, enrichContext, links } from './links.js'
import { isServerSnapshotKey, snapshot, sourcePattern } from './sources.js'
import { decisions } from './decisions.js'

export const inject = ['commands', 'agents', 'storageDomain', 'sessionQuery', 'tools', 'skills']

const bridgeKey = Symbol.for('dsh-plugins.artifacts.v1')
const identifier = { type: 'string', pattern: '^[a-zA-Z0-9_-]{1,160}$' }
const valid = new RegExp(identifier.pattern)
const sources = new RegExp(sourcePattern)
const modes = ['full', 'compact', 'run']
const properties = {
  id: identifier, title: { type: 'string', maxLength: 240 }, rev: { type: 'integer', minimum: 0 },
  taskId: identifier, entityId: identifier, mode: { type: 'string', enum: modes },
  sources: { type: 'array', maxItems: 12, items: { type: 'string', pattern: sourcePattern } },
}

function open(origin, input) {
  let id = input.trim()
  if (!id) return { kind: 'success', text: origin }
  const url = URL.parse(id)
  if (url?.origin === origin && !url.username && !url.password) id = /^\/a\/([\w-]+)\/?$/.exec(url.pathname)?.[1] || ''
  if (!valid.test(id)) return { kind: 'error', text: '请使用作品 ID 或 ' + origin + '/a/ 下的链接。' }
  const revisions = url?.searchParams.getAll('revision') || []
  const revision = revisions[0]
  if (revisions.length && (revisions.length !== 1 || !/^[1-9]\d*$/.test(revision) || !Number.isSafeInteger(Number(revision)))) {
    return { kind: 'error', text: '请指定一个有效的交付版本。' }
  }
  return { kind: 'success', text: origin + '/a/' + id + (revision ? '?revision=' + revision : '') }
}

async function inputOf(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk
    size += buf.byteLength
    if (size > 8192) throw Object.assign(new Error('Request too large'), { status: 413 })
    chunks.push(buf)
  }
  return JSON.parse(Buffer.concat(chunks).toString())
}

function routes(ctx, info) {
  ctx.inject(['webServer', 'connection'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact', path: '/artifacts/op',
      async handler(req, res, peer) {
        const reply = (status, value) => {
          if (res.writableEnded || res.destroyed) return
          res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
          res.end(JSON.stringify(value))
        }
        if (peer?.principal?.kind !== 'owner') return reply(peer ? 403 : 401, {})
        if (req.method !== 'POST') return reply(405, {})
        const rawCt = Array.isArray(req.headers['content-type'])
          ? req.headers['content-type'][0]
          : req.headers['content-type']
        if (rawCt?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return reply(415, {})
        try { reply(200, await info(await inputOf(req))) }
        catch (error) {
          const status = typeof error?.status === 'number' ? error.status : 400
          reply(status, { error: error instanceof Error ? error.message : String(error) })
        }
      },
    }))
  })
}

export async function apply(ctx) {
  const origin = trustedOrigin(process.env.SEEFS_ARTIFACTS_ORIGIN || process.env.SEEFS_ARTIFACTS_URL || 'http://127.0.0.1:3173')
  const history = await links(ctx, origin)
  const mcp = connect(ctx, origin, { onSubmitted: event => history.markSubmitted(event) })
  registerSkills(ctx, origin, mcp)
  ctx.effect(() => ctx.commands.register({
    definitionId: 'dsh-artifacts/open', name: 'artifact', description: '打开交付记录或指定作品',
    input: { hint: '作品 ID 或链接（可选）' }, recordInput: false, handler: ({ rawInput }) => open(origin, rawInput),
  }))
  routes(ctx, async ({ action, sessionId, id, key }) => {
    if (action === 'info') {
      const scope = await contextFor(ctx, sessionId, { lenient: true })
      const { session, project, recent } = await history.listRowsBundle(scope)
      const enriched = await enrichContext(ctx, scope, { session, project, recent })
      const mcpStatus = mcp.status()
      return {
        origin,
        connected: mcpStatus.connected,
        mcp: mcpStatus,
        cwd: scope.cwd,
        ...enriched,
      }
    }
    if (action === 'snapshot' && valid.test(id) && isServerSnapshotKey(key)) {
      const scope = await contextFor(ctx, sessionId)
      return snapshot(ctx, scope, key)
    }
    throw new Error('Unknown action or undeclared data source')
  })

  async function present(scope, input) {
    const { id, rev, taskId, entityId, mode, sources: requested } = input
    if (typeof id !== 'string' || !valid.test(id)) throw new Error('Use the bare artifact ID')
    if (requested?.some(key => !sources.test(key))) throw new Error('Unsupported host data request')
    const item = { id, title: input.title?.trim() || id, url: origin + '/a/' + id }
    if (rev != null) item.rev = rev
    if (mode) item.mode = mode
    if (requested) item.sources = [...new Set(requested)]
    if (entityId) item.entityId = entityId
    if (taskId) {
      item.taskId = taskId
      await attach(ctx, scope, item)
    }
    return history.save(scope, item)
  }

  function tool(name, description, parameters, handler) {
    ctx.effect(() => ctx.tools.register({
      name, host: 'independent', description, parameters: { type: 'object', additionalProperties: false, ...parameters },
      output: { schema: { type: 'object' }, render: (_, result) => [{ type: 'text', text: JSON.stringify(result) }] },
      async execute(args, exec) {
        const scope = await contextFor(ctx, exec.agent?.session?.id ?? exec.agent?.id)
        exec.signal.throwIfAborted()
        return handler(scope, args)
      },
    }))
  }
  tool('artifact_context', 'Find previous Foldwork deliveries by session or same project, newest first. Use the artifacts-dsh skill before editing. Does not read artifact contents.',
    { properties: { scope: { type: 'string', enum: ['session', 'project'] } } },
    async (scope, args) => {
      const items = await history.list(scope, args.scope === 'project')
      const latest = new Map()
      for (const item of items) {
        if (!latest.has(item.id)) latest.set(item.id, item)
        if (latest.size === 40) break
      }
      return { origin, connected: mcp.connected(), items: [...latest.values()] }
    })
  tool('artifact_present', 'Deliver a saved Foldwork artifact in this conversation after official MCP or CLI work. Use skill artifacts-dsh. Pass the returned id, title, rev and optional Task Board taskId or entityId. Request project.tasks, project.git, project.sessions, project.schedules or file:workspace://report.json. No data access until the user approves.',
    { properties, required: ['id'] }, present)

  const bridge = decisions(ctx, { mcp, origin, history })
  ctx.effect(() => {
    globalThis[bridgeKey] = bridge
    return () => { if (globalThis[bridgeKey] === bridge) delete globalThis[bridgeKey] }
  })
}
