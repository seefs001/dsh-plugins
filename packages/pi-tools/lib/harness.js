import { realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const anchor = process.env.DSH_INSTALL_DIR
  ? join(process.env.DSH_INSTALL_DIR, 'package.json')
  : process.argv[1]
if (!anchor) throw new Error('Pi tools must run inside a DSH installation')
const require = createRequire(realpathSync(anchor))
// external: The source CLI uses tsx aliases. Loading lib/ alongside src/ creates a second DSH scope symbol.
const load = process.argv[1]?.endsWith('.ts')
  ? specifier => import(specifier)
  : (specifier, resolveFrom = require) => import(pathToFileURL(resolveFrom.resolve(specifier)).href)
const tools = await load('@deepseek-ai/dsh-tools')
const pipeline = await load('@deepseek-ai/dsh-tools/pipeline')
const schema = await load('@deepseek-ai/schemastery')
const toolsRequire = createRequire(require.resolve('@deepseek-ai/dsh-tools/package.json'))
const { scopeOf, scopeChainOf, scopeTarget } = await load('@deepseek-ai/dsh-scope', toolsRequire)
const { appendPluginRecord, pluginRecordOf } = await load('@deepseek-ai/dsh-session-store')
const projectionRequire = createRequire(require.resolve('@deepseek-ai/dsh-session-projection/package.json'))
const { z } = await import(pathToFileURL(projectionRequire.resolve('zod')).href)

export const { ToolExecutionPipeline } = pipeline
export const { ToolNotFoundError } = tools
export const Schema = schema.default
export { z, scopeOf, scopeChainOf, scopeTarget, appendPluginRecord, pluginRecordOf }

export const DEFAULT_EXCLUDED_GLOBAL_TOOLS = [
  'read',
  'read_image',
  'write',
  'edit',
  'apply_patch',
  'str_replace_editor',
  'grep',
  'glob',
  'bash',
  'pwsh',
]

export const Config = Schema.object({
  presentationOnly: Schema.boolean().default(false).description('Mount only the Web presentation companion; do not register tools, prompts, or state.'),
  tools: Schema.array(Schema.union(['read', 'bash', 'edit', 'write', 'grep', 'find', 'ls']))
    .default(['read', 'bash', 'edit', 'write', 'grep', 'find', 'ls']),
  codemode: Schema.boolean().default(true),
  codemodeModels: Schema.boolean().default(true)
    .description('Expose Pi codemode global `models` (classifiers backed by configurable DSH models such as local Qwen).'),
  codemodeClassifierModel: Schema.object({
    provider: Schema.string().min(1),
    model: Schema.string().min(1),
    reasoningEffort: Schema.string().min(1),
  }).description('Optional default classifier model route for codemode models.classify().'),
  toolSearch: Schema.boolean().default(true),
  scopedTools: Schema.array(Schema.string().min(1)).default([])
    .description('Native DSH tool names mounted in this preset, enabled by default unless the session has an explicit selection.'),
  globalTools: Schema.array(Schema.string().min(1)).default([])
    .description('Global tool names explicitly admitted as direct top-level tools even when globalExposure is codemode or listed in excludedGlobalTools.'),
  globalExposure: Schema.union(['direct', 'codemode']).default('direct')
    .description('Default exposure for auto-discovered global plugin tools not listed in globalTools, scopedTools, optInTools, or codemodeTools.'),
  excludedGlobalTools: Schema.array(Schema.string().min(1)).default([...DEFAULT_EXCLUDED_GLOBAL_TOOLS])
    .description('Global tool names excluded from this preset, such as host file or shell tools replaced by Pi.'),
  optInTools: Schema.array(Schema.string().min(1)).default([])
    .description('Allowed tool names that stay in the picker but are off until the session selects them.'),
  codemodeTools: Schema.array(Schema.string().min(1)).default([])
    .description('Allowed non-MCP tool names omitted from top-level tool declarations when codemode is active; callable inside codemode and discoverable via tool_search.'),
  mcpServers: Schema.array(Schema.string()).default([]),
  mcpExposure: Schema.union(['direct', 'codemode', 'deferred', 'hidden']).default('codemode'),
  editMode: Schema.union(['replace', 'sloppy']).default('replace')
    .description('Default edit tool wire format: replace (JSON edits[]) or sloppy (raw @@:open / @@:find / @@:rep blocks).'),
  editModelVariants: Schema.dict(Schema.union(['replace', 'sloppy'])).default({})
    .description('Per-model edit mode overrides keyed by case-insensitive model substring (longest match wins).'),
  editFuzzyMatch: Schema.boolean().default(true)
    .description('Enable progressive whitespace/indentation normalization and high-confidence fuzzy matching for edit anchors.'),
  editFuzzyThreshold: Schema.number().min(0.5).max(1).default(0.95)
    .description('Minimum similarity threshold (0.5-1.0) for fuzzy line-window edit anchor matching.'),
  bashInterceptor: Schema.boolean().default(false)
    .description('Block standalone bash file/search anti-patterns (cat/head/tail/sed -i/simple grep/find) when dedicated Pi tools are enabled.'),
  autoPathInstructions: Schema.boolean().default(true)
    .description('Inject nearest subdirectory AGENTS.md or CLAUDE.md once per session when read/edit/write touches nested paths.'),
  pathRules: Schema.array(Schema.object({
    id: Schema.string().min(1),
    globs: Schema.array(Schema.string().min(1)).min(1),
    tools: Schema.array(Schema.union(['read', 'edit', 'write'])).default(['read', 'edit', 'write']),
    rule: Schema.string().min(1),
  })).default([])
    .description('Glob-triggered contextual rules injected once per session on matching read/edit/write paths.'),
  maxParallel: Schema.natural().min(1).default(10),
  rgCommand: Schema.string().default('rg'),
  fdCommand: Schema.string().default('fd'),
})

export function normalizeConfig(raw = {}) {
  const config = Config(raw)
  if (new Set(config.tools).size !== config.tools.length) throw new Error('Pi tool names must be unique')
  if (new Set(config.scopedTools).size !== config.scopedTools.length) throw new Error('Pi scoped tool names must be unique')
  const nativeNames = [...config.scopedTools, ...config.globalTools]
  if (new Set(nativeNames).size !== nativeNames.length) throw new Error('Pi native tool names must be unique across scopedTools and globalTools')
  if (new Set(config.excludedGlobalTools).size !== config.excludedGlobalTools.length) {
    throw new Error('Pi excluded global tool names must be unique')
  }
  if (new Set(config.codemodeTools).size !== config.codemodeTools.length) {
    throw new Error('Pi codemode tool names must be unique')
  }
  for (const server of config.mcpServers) {
    if (server !== '*' && !/^[A-Za-z0-9_-]{1,32}$/.test(server)) throw new Error(`Invalid MCP server name: ${server}`)
  }
  if (!config.codemode && config.mcpExposure === 'codemode' && config.mcpServers.length) {
    throw new Error('MCP codemode exposure requires codemode')
  }
  if (!config.toolSearch && config.mcpExposure === 'deferred' && config.mcpServers.length) {
    throw new Error('Deferred MCP exposure requires toolSearch')
  }
  return config
}
