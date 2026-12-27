import { readFile } from 'node:fs/promises'
import { sep } from 'node:path'
import { validateToolArguments } from '@earendil-works/pi-ai/utils/validation'
import { CODEMODE_DESCRIPTION, codemodeSection, offeredToolsLine, searchCatalog } from '@earendil-works/pi-codemode/discovery'
import { isMcpInputSchemaDeclarable, mcpServerSummary } from '@earendil-works/pi-mcp'

export const PI_VERSION = '1.11.0'
export const BASH_PREVIEW_CHARS = 12_000
export const CODEMODE_BASH_TIMEOUT = 120
const entry = import.meta.resolve('@earendil-works/pi-coding-agent')
const manifest = JSON.parse(await readFile(new URL('../package.json', entry), 'utf8'))
if (manifest.version !== PI_VERSION) {
  throw new Error(`dsh-pi-tools requires Pi ${PI_VERSION}; resolved ${manifest.version}`)
}

// external: @earendil-works/pi-coding-agent does not export tool factories separately from its CLI
const [read, bash, edit, write, editDiff, mutationQueue, textUtils, imageProcess, mime, prompt, shell, find, grep, ls, codemode, search, truncation, outputFiles, paths, mcp, mcpPrompt, config] = await Promise.all([
  'core/tools/read.js',
  'core/tools/bash.js',
  'core/tools/edit.js',
  'core/tools/write.js',
  'core/tools/edit-diff.js',
  'core/tools/file-mutation-queue.js',
  'utils/text.js',
  'utils/image-process.js',
  'utils/mime.js',
  'core/system-prompt.js',
  'utils/shell.js',
  'core/tools/find.js',
  'core/tools/grep.js',
  'core/tools/ls.js',
  'extensions/codemode/tool.js',
  'extensions/tool-search/tool.js',
  'core/tools/truncate.js',
  'utils/output-files.js',
  'core/tools/path-utils.js',
  'extensions/mcp/tools.js',
  'extensions/mcp/index.js',
  'config.js',
].map(path => import(new URL(path, entry).href)))

const factories = {
  read: read.createReadToolDefinition,
  bash: bash.createBashToolDefinition,
  edit: edit.createEditToolDefinition,
  write: write.createWriteToolDefinition,
  grep: grep.createGrepToolDefinition,
  find: find.createFindToolDefinition,
  ls: ls.createLsToolDefinition,
}
export const { createCodemodeToolDefinition } = codemode
export const { createToolSearchToolDefinition } = search
export const { toToolExposure } = mcp
export { CODEMODE_DESCRIPTION, codemodeSection, offeredToolsLine, searchCatalog, isMcpInputSchemaDeclarable, mcpServerSummary }
export const { relativizeFindResultPath } = find
export const { findFile, readCandidates, resolveToCwd } = paths
export const { writeOutputFile } = outputFiles
export const { sliceHead, sliceTail, truncateHead, truncateLine, formatSize, DEFAULT_MAX_BYTES, GREP_MAX_LINE_LENGTH } = truncation
export const { accessErrorText, applyEditsToNormalizedContent, applyReplacementsToOriginal, generateEditDiff, normalizeToLF } = editDiff
export const { withFileMutationQueue, withFileMutationQueues } = mutationQueue
export const { splitBom } = textUtils
export const { processImage } = imageProcess
export const detectImageMimeType = mime.detectSupportedImageMimeType
export const getShellConfig = shell.getShellConfig

export function mcpServersContext(mcpServers = [], mcpExposure = 'codemode') {
  if (!Array.isArray(mcpServers) || mcpServers.length === 0) return ''
  return mcpPrompt.renderServersSection(mcpServers.map(name => ({
    entry: { name, config: { exposure: mcpExposure } },
  }))) ?? ''
}

function normalizeModelDescriptor(model) {
  if (!model || typeof model !== 'object') return undefined
  const id = typeof model.id === 'string' && model.id.trim()
    ? model.id.trim()
    : typeof model.model === 'string' && model.model.trim()
      ? model.model.trim()
      : ''
  const provider = typeof model.provider === 'string' ? model.provider.trim() : ''
  if (!id || !provider) return undefined
  const name = typeof model.name === 'string' && model.name.trim() ? model.name.trim() : id
  return { id, name, provider }
}

export function modelPrompt(model) {
  const descriptor = normalizeModelDescriptor(model)
  if (!descriptor) return ''
  return prompt.buildSystemPromptSections({ cwd: '.', selectedTools: [], model: descriptor }).model ?? ''
}

function formatDocsSection(docs) {
  if (!docs) return ''
  const root = config.getPackageDir()
  return docs.replaceAll(root + sep, '').replace('<docs>', () => `<docs>\nPi documentation root: ${root}`)
}

let cachedPersonaPrompt = ''

export function personaPrompt() {
  if (!cachedPersonaPrompt) {
    const sections = prompt.buildSystemPromptSections({ cwd: '.', selectedTools: [] })
    cachedPersonaPrompt = [
      sections.preamble,
      'Use the task and workspace as the source of truth for paths, versions and dates. Verify changes against the requested outcome and say what remains unverified.',
      formatDocsSection(sections.docs),
    ].filter(Boolean).join('\n\n')
  }
  return cachedPersonaPrompt
}

export function toolsGuidePrompt(definitions) {
  const sections = prompt.buildSystemPromptSections({
    cwd: '.',
    selectedTools: definitions.map(tool => tool.name),
    toolSnippets: Object.fromEntries(definitions.map(tool => [tool.name, tool.promptSnippet])),
    toolGuidelines: Object.fromEntries(definitions.map(tool => [tool.name, tool.promptGuidelines ?? []])),
  })
  return [sections.tools, sections.rules].filter(Boolean).join('\n\n')
}

export function toolPrompt(definitions, { cwd = '.', mcpServers = [], mcpExposure = 'codemode', includeDynamicContext = false, model } = {}) {
  const servers = includeDynamicContext ? mcpServersContext(mcpServers, mcpExposure) : ''
  const descriptor = normalizeModelDescriptor(model)
  const sections = prompt.buildSystemPromptSections({
    cwd,
    selectedTools: definitions.map(tool => tool.name),
    toolSnippets: Object.fromEntries(definitions.map(tool => [tool.name, tool.promptSnippet])),
    toolGuidelines: Object.fromEntries(definitions.map(tool => [tool.name, tool.promptGuidelines ?? []])),
    sections: servers ? { mcp_servers: servers } : {},
    ...descriptor ? { model: descriptor } : {},
  })
  sections.docs = formatDocsSection(sections.docs)
  if (!includeDynamicContext) delete sections.cwd
  return Object.values(sections).filter(Boolean).join('\n\n')
}

export const FIND_PATH_GUIDE = 'find results are relative to the search root. For path "dir", pass "dir/" + match to read.'

export function createDefinitions(cwd, operations, names = Object.keys(factories)) {
  return names.map(name => {
    const tool = factories[name](cwd, {
      ...(operations ? { operations: operations[name] } : {}),
      ...(name === 'bash' ? { exposeSessionEnvironment: false } : {}),
    })
    if (name === 'read') {
      return {
        ...tool,
        description: `${tool.description} Supports inline path selectors (\`file:10-50\`, \`file:tail=80\` or \`file:-80\`, \`file:conflicts\`, \`data.json?$.key\`) and lists directory entries when given a directory path.`,
      }
    }
    if (name === 'edit') {
      return {
        ...tool,
        description: `${tool.description} Tolerates minor whitespace/indentation drift and supports a standalone \`…\` line in oldText (and optionally newText) to elide unchanged middle lines.`,
        promptGuidelines: [
          ...(tool.promptGuidelines ?? []),
          'For long blocks with unchanged middles, put a standalone `…` line in oldText (and in newText to preserve the omitted lines verbatim).',
        ],
      }
    }
    if (name === 'find') {
      const { properties } = tool.parameters
      const path = { ...properties.path, description: `Search root (default: cwd). ${FIND_PATH_GUIDE}` }
      return { ...tool, parameters: { ...tool.parameters, properties: { ...properties, path } } }
    }
    if (name === 'write') {
      return {
        ...tool,
        description: `${tool.description} Prefer edit for existing files and a short bash script for large generated/boilerplate files (>150 lines) to avoid slow full-file streaming.`,
      }
    }
    if (name !== 'bash') return tool
    const status = {
      expectedProbe: { type: 'boolean', description: 'Set true when a non-zero exit is an expected probe result.' },
      retryOf: { type: 'string', description: 'Original call ID when retrying a command.' },
    }
    return {
      ...tool,
      description: `Run a command in a fresh shell in the working directory. Long output shows the start and end (~${BASH_PREVIEW_CHARS} chars) or an error excerpt, with a full log when available.`,
      parameters: {
        ...tool.parameters,
        properties: {
          ...tool.parameters.properties,
          timeout: { ...tool.parameters.properties.timeout, description: `Timeout in seconds (no default for direct calls; ${CODEMODE_BASH_TIMEOUT}s in native Pi codemode). For SSH or Git that may need human approval, allow at least 60s unless a shorter limit is required. If it times out, check for pending approval before retrying.` },
          ...status,
        },
      },
      outputSchema: {
        ...tool.outputSchema,
        type: 'object',
        properties: {
          ...tool.outputSchema?.properties, ...status,
          exitCode: { type: ['integer', 'null'] }, isError: { type: 'boolean' },
        },
      },
    }
  })
}

export function jsonValue(value) {
  return JSON.parse(JSON.stringify(value))
}

export function schemaOf(tool) {
  return {
    name: tool.name, description: tool.description, parameters: structuredClone(tool.parameters),
    ...tool.constrainedSampling === undefined ? {} : { constrainedSampling: structuredClone(tool.constrainedSampling) },
  }
}

export function prepareArguments(tool, args, exec) {
  const input = jsonValue(args)
  if (tool.name === 'edit' && input && typeof input === 'object' && !Array.isArray(input)
    && typeof input.input === 'string' && !Object.hasOwn(input, 'path') && !Object.hasOwn(input, 'edits')) {
    return { input: input.input }
  }
  const prepared = tool.prepareArguments ? tool.prepareArguments(input) : input
  if (Object.hasOwn(factories, tool.name) && prepared && typeof prepared === 'object' && !Array.isArray(prepared)) {
    const { properties, required = [] } = tool.parameters
    const missing = required.filter(key => !Object.hasOwn(prepared, key))
    if (missing.length) {
      const unknown = Object.keys(prepared).filter(key => !Object.hasOwn(properties, key))
      const signature = Object.keys(properties).map(key => required.includes(key) ? key : key + '?').join(', ')
      const extra = unknown.length ? ` Unknown: ${unknown.join(', ')}.` : ''
      throw new Error(`${tool.name}: missing ${missing.join(', ')}.${extra} Expected: ${tool.name}({ ${signature} })`)
    }
  }
  return validateToolArguments(tool, { id: exec.callId, name: tool.name, arguments: prepared })
}

export async function invoke(tool, args, exec, context, onUpdate) {
  return tool.execute(exec.callId, prepareArguments(tool, args, exec), exec.signal, onUpdate, context)
}
