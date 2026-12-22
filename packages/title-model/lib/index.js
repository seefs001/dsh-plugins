import { createHash, randomBytes } from 'node:crypto'
import { chmod, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve as resolvePath } from 'node:path'

export const name = 'title-model'
export const inject = ['configEditor', 'webServer', 'connection']

export const STATE_PATH = '/title-model/state'
export const SET_PATH = '/title-model/set'
const PROVIDERS = new Map([
  ['@deepseek-ai/dsh-session-title-first-prompt-llm', 'first-prompt'],
  ['@deepseek-ai/dsh-session-title-all-prompts-llm', 'all-prompts'],
])
const MAX_BODY_BYTES = 16 * 1024
// external: Cordis 4.1 FiberState.ACTIVE is a TS const enum with no JS export
const ACTIVE = 2

function getDshHomeDir() {
  const custom = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  return custom ? resolvePath(custom) : join(homedir(), '.dsh')
}

async function writeRoAtomic(targetPath, text) {
  const abs = resolvePath(targetPath)
  const dir = dirname(abs)
  await mkdir(dir, { recursive: true })
  const digest = createHash('sha256').update(text).digest('hex')
  try {
    const prev = await readFile(abs, 'utf8')
    if (createHash('sha256').update(prev).digest('hex') === digest) return
  } catch {}
  const tmp = join(dir, `.${basename(abs)}.tmp.${process.pid}.${randomBytes(3).toString('hex')}`)
  try {
    await writeFile(tmp, text, { encoding: 'utf8', mode: 0o444 })
    if (process.platform === 'win32') await chmod(abs, 0o644).catch(() => {})
    await rename(tmp, abs)
    await chmod(abs, 0o444).catch(() => {})
  } catch (error) {
    await unlink(tmp).catch(() => {})
    throw error
  }
}

export function serializeTitleModelYaml(snapshot) {
  const generators = Array.isArray(snapshot?.generators) ? snapshot.generators : []
  if (generators.length === 0) return 'generators: []\n'
  const lines = ['generators:']
  for (const gen of generators) {
    lines.push(`  - id: ${JSON.stringify(String(gen?.id ?? ''))}`)
    lines.push(`    strategy: ${JSON.stringify(String(gen?.strategy ?? ''))}`)
    lines.push(`    provider: ${JSON.stringify(String(gen?.provider ?? ''))}`)
    lines.push(`    model: ${JSON.stringify(String(gen?.model ?? ''))}`)
  }
  return `${lines.join('\n')}\n`
}

function routeOf(entry) {
  const config = entry.fiber.effectiveConfig
  return { provider: config.provider ?? '', model: config.model ?? '' }
}

export function createController(editor, onChange) {
  const entries = () => editor.entries().filter(entry =>
    PROVIDERS.has(entry.options.name) && !entry.options.disabled && entry.fiber?.state === ACTIVE)

  const state = () => ({
    generators: entries().map(entry => ({
      id: entry.options.id,
      strategy: PROVIDERS.get(entry.options.name),
      ...routeOf(entry),
    })),
  })

  const set = async (input) => {
    if (input === null || typeof input !== 'object' || Array.isArray(input)
      || typeof input.provider !== 'string' || typeof input.model !== 'string'
      || (input.generator !== undefined && typeof input.generator !== 'string')) {
      throw new Error('Expected provider and model strings, and an optional generator id')
    }
    const provider = input.provider.trim()
    const model = input.model.trim()
    if ((provider === '') !== (model === '')) throw new Error('Set provider and model together, or clear both')
    const candidates = entries()
    const entry = input.generator === undefined && candidates.length === 1
      ? candidates[0] : candidates.find(row => row.options.id === input.generator)
    if (entry === undefined) throw new Error('Choose an available generator id from title_model get')
    const previous = routeOf(entry)
    await editor.edit(entry, current => {
      const next = { ...current }
      if (provider === '') {
        // external: DSH native title providers require absent keys to follow the session
        delete next.provider
        delete next.model
      } else {
        next.provider = provider
        next.model = model
      }
      return next
    })
    const saved = state()
    const accepted = saved.generators.find(row => row.id === entry.options.id)
    if (accepted === undefined || accepted.provider !== provider || accepted.model !== model) {
      throw new Error('The title generator did not activate the requested model; reload its configuration')
    }
    onChange?.(saved)
    return { ...saved, generator: accepted, previous }
  }
  return { state, set }
}

function sendJson(res, status, body) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.byteLength
    if (size > MAX_BODY_BYTES) throw new Error('Request body exceeds 16 KiB')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function apply(ctx) {
  let mirrorTail = Promise.resolve()
  const exportMirror = snapshot => {
    const target = join(getDshHomeDir(), 'ro', 'config', 'title-model.yaml')
    const text = serializeTitleModelYaml(snapshot)
    mirrorTail = mirrorTail.then(() => writeRoAtomic(target, text)).catch(() => {})
  }

  const controller = createController(ctx.configEditor, exportMirror)
  exportMirror(controller.state())
  ctx.on?.('ready', () => exportMirror(controller.state()))

  for (const [path, method] of [[STATE_PATH, 'GET'], [SET_PATH, 'POST']]) {
    ctx.effect(() => ctx.webServer.register({
      kind: 'exact', path,
      handler: async (req, res, peer) => {
        if (peer === undefined) return sendJson(res, 401, { message: 'Authentication required' })
        if (peer.principal.kind !== 'owner') return sendJson(res, 403, { message: 'Browser owner access required' })
        if (req.method !== method) {
          res.setHeader('allow', method)
          return sendJson(res, 405, { message: `${method} only` })
        }
        if (method === 'GET') return sendJson(res, 200, controller.state())
        let input
        try { input = await readJson(req) } catch (error) {
          return sendJson(res, 400, { message: String(error?.message ?? error) })
        }
        try { sendJson(res, 200, await controller.set(input)) } catch (error) {
          sendJson(res, 409, { message: String(error?.message ?? error) })
        }
      },
    }), `title-model: ${method} ${path}`)
  }

  ctx.inject(['tools'], toolCtx => {
    toolCtx.effect(() => toolCtx.tools.register({
      name: 'title_model',
      host: 'independent',
      description: 'Read or set the model used by active native session title generators.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['get', 'set'] },
          generator: { type: 'string', description: 'Generator id from get; optional when exactly one is active.' },
          provider: { type: 'string', description: 'set: provider id; empty string with empty model follows the session.' },
          model: { type: 'string', description: 'set: model id, paired with provider.' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            generators: { type: 'array', items: { type: 'object' } },
            generator: { type: 'object', description: 'Verified active generator after set, including its id, strategy, provider and model.' },
            previous: { type: 'object', properties: { provider: { type: 'string' }, model: { type: 'string' } } },
          },
          required: ['generators'],
        },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      isConcurrencySafe: args => args?.action === 'get',
      async execute(args) {
        if (args?.action === 'get') return controller.state()
        if (args?.action === 'set') return controller.set(args)
        throw new Error('Expected action get or set')
      },
    }), 'title-model: title_model tool')
  })
}
