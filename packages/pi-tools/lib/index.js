import { lstat, readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { createCodemodeToolDefinition } from './codemode-budget.js'
import {
  accessErrorText,
  applyReplacementsToOriginal,
  codemodeSection,
  createDefinitions,
  createToolSearchToolDefinition,
  findFile,
  generateEditDiff,
  jsonValue,
  mcpServersContext,
  modelPrompt,
  personaPrompt,
  PI_VERSION,
  prepareArguments,
  readCandidates,
  resolveToCwd,
  schemaOf,
  toolsGuidePrompt,
  withFileMutationQueues,
} from './pi.js'
import { PROMPT_SECTION_ROLES, registerPromptSectionRole } from './prompt-policy.js'
import { createOperations } from './operations.js'
import { createRemoteOperations, executeRemoteTool, resolveRemoteCwd, resolveRemoteInputPath } from './exec-host.js'
import { applyBashHostTruncation, bashStatus, formatBashOutput } from './bash-diagnostic.js'
import { describeFileChange, describeMultiFileChange, labelImage } from './file-feedback.js'
import { resolveEditBatch } from './edit-matcher.js'
import { editOptionsOf } from './edit-mode.js'
import { executeSloppyEdit, sloppyEditDefinition } from './sloppy-edit.js'
import { applyReadSelector, formatDirectoryRead, parseReadSelector } from './read-selector.js'
import { checkBashInterception } from './bash-interceptor.js'
import { PathRuleTracker } from './path-rules.js'
import { observePiAiRequest, registerContextRoute } from './context-report.js'
import { formatDirectRepeatNote, ReadTracker } from './read-tracker.js'
import { Config, normalizeConfig } from './harness.js'
import { registerPiState, STATE_META } from './state.js'
import { PiLoadout } from './loadout.js'
import { registerOptionsRoute, selectionDefinition } from './selection.js'
import { addPiAiRequestTransform } from './pi-ai-hook.js'
import { messagesPrefillTransform } from './messages-prefill.js'
import { PiExecutor } from './executor.js'
import { createCodemodeModelRuntime, registerCodemodeModelsRoute } from './codemode-models.js'
import { registerAcpCodemodeBridge } from './acp-codemode.js'
import { aliasToolCall } from './claude-aliases.js'
import { runGrep } from './search.js'
import { apply as registerSkillContext } from './skill-context.js'
import { disposeOwnTools, reconcileOwnTools } from './reconcile.js'
import {
  attachDshFsHostRuntime,
  canonicalizeNearest,
  formatCommitReceipt,
  formatDshFsIndex,
  formatValidationError,
  getDshFsBus,
  getDshHomeDir,
  isWithinDir,
  peekMainRepoRoot,
  resolveMainRepoRoot,
} from './dsh-fs.js'
import {
  checkBashDshFsAndPolicy,
  checkReadOnlyDshFsViolation,
  evaluatePolicyPathAccess,
  executeDshFsListTool,
  executeDshFsReadTool,
  isDshFsUriLike,
  policyDenialToEnvelope,
  readViaCoreDshFs,
  registerRemoteDshFsGuard,
  resolveDshFsTarget,
  resolveExecutionPolicy,
  writeViaCoreDshFs,
} from './remote-dsh-fs.js'

export { Config }
export const name = 'pi-tools'
export const inject = ['tools', 'systemPrompt', 'fs', 'subprocess', 'sandbox', 'sandboxPolicy', 'workingDirectory', 'attachments', 'sessionProjections']

async function convertContent(ctx, content) {
  return Promise.all(content.map(async block => {
    if (block.type === 'text') return { type: 'text', text: block.text }
    if (block.type === 'image') {
      const attachment = await ctx.attachments.saveImage({
        data: Buffer.from(block.data, 'base64'),
        mediaType: block.mimeType,
      })
      return { type: 'image', attachment }
    }
    throw new Error(`Unsupported Pi content type: ${block.type}`)
  }))
}

export function piDefinitions(cwd, config) {
  const searchTool = config.toolSearch
    ? createToolSearchToolDefinition({ tools: {
      getAllTools: () => [], getActiveTools: () => [], setActiveTools: () => {},
    } })
    : null
  if (searchTool && config.codemode && (config.mcpExposure === 'codemode' || config.globalExposure === 'codemode' || config.codemodeTools.length > 0)) {
    searchTool.description = '# Tool discovery\n\nSearches over unlisted tool metadata (such as MCP server tools and deferred plugin tools) with BM25 and returns matching tool names, descriptions, and parameters for use inside `codemode` (`await tools.<name>(args)`). Inside `codemode`, prefer `await api(...)` for compact TypeScript signatures. Does not mutate top-level tool declarations.'
    searchTool.promptSnippet = 'Search unlisted tools and inspect parameters for codemode calls'
  }
  return [
    ...createDefinitions(cwd, undefined, config.tools),
    ...config.codemode ? [createCodemodeToolDefinition({ models: false })] : [],
    ...searchTool ? [searchTool] : [],
  ]
}

const MAX_TOOL_SUMMARY_CHARS = 112
const SHORT_SENTENCE_CHARS = 60

export function summarizeToolDescription(description) {
  if (typeof description !== 'string') return ''
  const withoutCodemode = description.replace(/\n\s*Codemode:[\s\S]*$/u, '').trim()
  const firstParagraph = withoutCodemode
    .split(/\r?\n\s*\r?\n/u)
    .map(part => part.replace(/^#+\s+/u, '').replace(/\s+/gu, ' ').trim())
    .find(Boolean) ?? ''
  if (!firstParagraph) return ''
  const sentences = firstParagraph.split(/(?<=[.!?。！？])\s+/u).filter(Boolean)
  let summary = sentences[0] ?? firstParagraph
  if (summary.length < SHORT_SENTENCE_CHARS && sentences.length > 1) {
    for (let i = 1; i < sentences.length; i++) {
      const next = `${summary} ${sentences[i]}`
      if (next.length > MAX_TOOL_SUMMARY_CHARS) break
      summary = next
    }
  }
  if (summary.length <= MAX_TOOL_SUMMARY_CHARS) return summary
  const cut = summary.slice(0, MAX_TOOL_SUMMARY_CHARS - 1)
  const space = cut.lastIndexOf(' ')
  const trimmed = (space >= MAX_TOOL_SUMMARY_CHARS * 0.6 ? cut.slice(0, space) : cut).trimEnd().replace(/[,;:：(（-]+$/u, '')
  return `${trimmed}…`
}

export function formatCodemodeToolsContext(tools) {
  if (!Array.isArray(tools) || tools.length === 0) return ''
  const lines = tools.map(tool => {
    const summary = summarizeToolDescription(tool.description)
    return summary ? `- ${tool.name}: ${summary}` : `- ${tool.name}`
  })
  return [
    'Codemode-only tools: call await tools.<name>(args). Check unfamiliar tools and constraints together with await api(...):',
    ...lines,
  ].join('\n')
}

const MAX_META_READ_LINES = 5000
const MAX_DIFF_CAPTURE_BYTES = 256 * 1024
const MAX_EDIT_DIFF_BYTES = 2 * 1024 * 1024
const MAX_DIFF_SNAPSHOT_CHARS = 32 * 1024
const DIFF_CONTEXT_LINES = 8
const DIFF_TRUNCATED_MARKER = '\n… [truncated]'

function clipDiffSide(text) {
  if (text.length <= MAX_DIFF_SNAPSHOT_CHARS) return text
  return `${text.slice(0, MAX_DIFF_SNAPSHOT_CHARS - DIFF_TRUNCATED_MARKER.length)}${DIFF_TRUNCATED_MARKER}`
}

function compactDiffEntry(path, oldText, newText) {
  if (typeof newText !== 'string') return null
  if (typeof oldText !== 'string') {
    return { path, oldText: null, newText: clipDiffSide(newText) }
  }
  if (oldText.length <= MAX_DIFF_SNAPSHOT_CHARS && newText.length <= MAX_DIFF_SNAPSHOT_CHARS) {
    return { path, oldText, newText }
  }
  const oldLines = oldText.split('\n')
  const newLines = newText.split('\n')
  let prefix = 0
  const minLen = Math.min(oldLines.length, newLines.length)
  while (prefix < minLen && oldLines[prefix] === newLines[prefix]) prefix++
  let suffix = 0
  while (
    suffix < minLen - prefix
    && oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix++
  }
  const start = Math.max(0, prefix - DIFF_CONTEXT_LINES)
  const oldEnd = Math.min(oldLines.length, oldLines.length - suffix + DIFF_CONTEXT_LINES)
  const newEnd = Math.min(newLines.length, newLines.length - suffix + DIFF_CONTEXT_LINES)
  const compactOld = clipDiffSide(oldLines.slice(start, oldEnd).join('\n'))
  const compactNew = clipDiffSide(newLines.slice(start, newEnd).join('\n'))
  return { path, oldText: compactOld, newText: compactNew }
}

function readLinesMeta(path, buffer, text, offset, limit, truncation) {
  if (!buffer) return undefined
  let totalLines = buffer.length && buffer.at(-1) !== 10 ? 1 : 0
  for (let i = buffer.indexOf(10); i !== -1; i = buffer.indexOf(10, i + 1)) totalLines++
  const count = Math.min(totalLines - offset + 1, truncation?.outputLines ?? limit ?? totalLines)
  if (count < 0 || count > MAX_META_READ_LINES) return undefined
  const rows = (truncation?.content ?? text).split('\n', count)
  const lines = rows.map((line, index) => ({ number: offset + index, text: line.replace(/\r$/u, '') }))
  return { path, offset, lines, totalLines }
}

function shortField(value) {
  if (typeof value !== 'string') return undefined
  const line = value.replace(/\s+/g, ' ').trim()
  return line.length > 160 ? `${line.slice(0, 159)}…` : line
}

function visibleDocumentTitle(path, text) {
  if (!/\/\.dsh\/fs\/board\/tasks\/[^/]+\.md$/.test(path.replaceAll('\\', '/'))) return
  const frontmatter = /^\uFEFF?---\r?\n([\s\S]*?)(?:\r?\n---(?:\r?\n|$)|$)/.exec(text)?.[1]
  const title = frontmatter?.match(/^title:[ \t]*(.+)$/m)?.[1]?.trim()
  if (!title) return
  if (title.startsWith('"')) {
    try { return shortField(JSON.parse(title)) } catch { return }
  }
  return shortField(title.replace(/^'(.*)'$/, '$1').replaceAll("''", "'"))
}

const REMOTE_FS_TOOLS = new Set(['read', 'write', 'edit', 'find', 'ls'])

function appendResultNote(result, note) {
  if (!note || !result || !Array.isArray(result.content)) return
  const last = result.content.at(-1)
  if (last?.type === 'text') {
    last.text = `${last.text}\n\n${note}`
  } else {
    result.content.push({ type: 'text', text: note })
  }
}

export function createTools(ctx, config = normalizeConfig(), executor, toolOptions = {}) {
  const errors = new WeakMap()
  const readTracker = executor?.readTracker ?? new ReadTracker()
  const pathRules = executor?.pathRules ?? new PathRuleTracker()
  return piDefinitions(ctx.workingDirectory.defaultDirectory, config).map(definition => ({
    ...schemaOf(definition),
    host: definition.name === 'tool_search' ? 'independent' : 'bound',
    isConcurrencySafe: () => ['read', 'ls', 'find', 'grep'].includes(definition.name),
    output: {
      schema: {
        type: 'object',
        properties: {
          content: { type: 'array', items: { type: 'object' } },
          details: {},
          structuredContent: {},
          state: {},
          file: {},
          meta: {},
        },
        required: ['content'],
      },
      render: (_args, value) => value.content,
      presentationMeta: (_args, value) => ({
        ...value.meta,
        piVersion: PI_VERSION,
        ...(value.details ? { pi: value.details } : {}),
        ...(value.file ? { piFile: value.file } : {}),
        ...(value.state ? { [STATE_META]: value.state } : {}),
      }),
    },
    async execute(args, exec) {
      let result
      let file
      let meta
      if (definition.name === 'codemode' || definition.name === 'tool_search') {
        if (!executor) throw new Error('Pi execution requires the preset executor')
        result = definition.name === 'codemode' ? await executor.codemode(args, exec) : await executor.search(args, exec)
      } else {
        const remoteInfo = exec.host ? await resolveRemoteCwd(ctx, exec) : null
        const cwd = remoteInfo
          ? remoteInfo.cwd
          : (exec.agent
            ? await ctx.workingDirectory.ensure(exec.agent, exec.signal)
            : ctx.workingDirectory.defaultDirectory)
        const operations = remoteInfo
          ? createRemoteOperations(ctx, exec, remoteInfo, config)
          : createOperations(ctx, exec, cwd, config)
        const resolveTargetPath = rawPath => {
          if (isDshFsUriLike(rawPath)) return rawPath
          return remoteInfo
            ? resolveRemoteInputPath(rawPath, cwd, remoteInfo.platform, remoteInfo.home)
            : resolveToCwd(rawPath, cwd)
        }
        const trackerKey = remoteInfo ? `${exec.host.id}:${cwd}` : cwd
        const trackerPath = targetPath => remoteInfo ? `${exec.host.id}:${targetPath}` : targetPath
        let readBuffer
        let capturedBefore = null
        let capturedBeforeStatus = 'missing'
        let capturedBeforeBytes = null
        let capturedPaths = null
        let findBasePath
        let editError
        let editBatch
        let readSelectorInfo = null
        let readDirMeta = null
        let bashIntercepted = false
        let interceptedError = null
        let commitReceipt = null
        let committedFile
        const bus = getDshFsBus()
        const sessionId = exec.agent?.session?.id
        const matchOptions = editOptionsOf(config)
        const performValidatedWrite = async (rawPath, text, beforeText, origWrite, expectedRev) => {
          const isUri = isDshFsUriLike(rawPath)
          const targetPath = isUri ? rawPath : resolveTargetPath(rawPath)
          const dshTarget = resolveDshFsTarget(rawPath, isUri ? '' : targetPath, {
            remoteHome: remoteInfo?.home,
            allowAreaRoot: true,
          })
          if (remoteInfo || dshTarget.isDshFs) {
            const roViolation = checkReadOnlyDshFsViolation(rawPath, isUri ? '' : targetPath, {
              remoteHome: remoteInfo?.home,
            })
            if (roViolation) {
              return { committedFile: null, commitReceipt: null, interceptedError: roViolation }
            }
          }
          if (dshTarget.isDshFs) {
            if (!dshTarget.parsed.ok) {
              return {
                committedFile: null,
                commitReceipt: null,
                interceptedError: {
                  code: dshTarget.parsed.code,
                  path: rawPath,
                  hint: dshTarget.parsed.message,
                },
              }
            }
            if (remoteInfo || dshTarget.explicitUri) {
              return writeViaCoreDshFs(ctx, dshTarget.parsed, text, {
                exec,
                remoteInfo,
                beforeText,
                expectedRev,
                cwd,
              })
            }
          }
          const policy = resolveExecutionPolicy(ctx, exec, cwd)
          if (policy) {
            const decision = evaluatePolicyPathAccess(policy, targetPath, 'write', remoteInfo?.daemonHomeDir)
            if (!decision.allowed) {
              return {
                committedFile: null,
                commitReceipt: null,
                interceptedError: policyDenialToEnvelope(decision, policy, targetPath),
              }
            }
          }
          if (remoteInfo) {
            await origWrite(targetPath, text)
            return {
              committedFile: { path: targetPath, text, normalized: false },
              commitReceipt: null,
              interceptedError: null,
            }
          }
          const canonicalPath = await canonicalizeNearest(targetPath)
          const validation = await bus.validateWrite({
            path: targetPath,
            canonicalPath,
            beforeText,
            afterText: text,
            sessionId,
            cwd,
          })
          if (validation && validation.ok === false) {
            return {
              committedFile: null,
              commitReceipt: null,
              interceptedError: validation.error ?? { code: 'validation_error', path: canonicalPath },
            }
          }
          const finalText = typeof validation?.normalizedText === 'string' ? validation.normalizedText : text
          const finalPath = typeof validation?.canonicalPath === 'string' ? validation.canonicalPath : canonicalPath
          await origWrite(finalPath, finalText)
          const committed = await bus.commitWrite({
            path: targetPath,
            canonicalPath: finalPath,
            beforeText,
            afterText: finalText,
            sessionId,
            cwd,
            validation,
          })
          if (committed?.ok === false) {
            const error = committed.error
            const currentRev = error?.currentRev ?? committed.currentRev
            return {
              committedFile: null,
              commitReceipt: null,
              interceptedError: {
                path: finalPath,
                code: committed.code ?? (currentRev == null ? 'commit_rejected' : 'rev_conflict'),
                ...(typeof error === 'string' ? { hint: error } : error),
                ...(currentRev == null ? {} : { currentRev }),
                ok: false,
              },
            }
          }
          const nextCommitted = { path: finalPath, text: finalText, normalized: text !== finalText }
          const extra = {
            ...validation?.receipt,
            ...committed?.receipt,
          }
          let receipt = null
          if (finalPath !== canonicalPath || Object.keys(extra).length > 0) {
            for (const key of ['title', 'stageName', 'renamedFrom', 'previousTitle']) {
              if (key in extra) extra[key] = shortField(extra[key])
            }
            receipt = { canonicalPath: finalPath, ...extra }
          }
          return { committedFile: nextCommitted, commitReceipt: receipt, interceptedError: null }
        }
        const runValidatedWrite = async (rawPath, text, origWrite) => {
          const outcome = await performValidatedWrite(rawPath, text, capturedBefore, origWrite)
          if (outcome.interceptedError) {
            interceptedError = outcome.interceptedError
            return
          }
          committedFile = outcome.committedFile
          commitReceipt = outcome.commitReceipt
        }
        const origEditRead = definition.name === 'edit' ? operations.edit.readFile : null
        const origEditWrite = definition.name === 'edit' ? operations.edit.writeFile : null
        if (definition.name === 'read') {
          const origReadFile = operations.read.readFile
          operations.read.readFile = async path => {
            readBuffer = await origReadFile(path)
            return readBuffer
          }
        } else if (definition.name === 'edit') {
          operations.edit = {
            ...operations.edit,
            readFile: async path => {
              const buf = await origEditRead(path)
              capturedBefore = buf.length <= MAX_EDIT_DIFF_BYTES && !buf.includes(0) ? buf.toString('utf8') : null
              return buf
            },
            writeFile: async (path, text) => runValidatedWrite(path, text, origEditWrite),
          }
        } else if (definition.name === 'write') {
          const origWrite = operations.write.writeFile
          operations.write = {
            ...operations.write,
            writeFile: async (path, text) => {
              try {
                const before = await operations.read.readTextForDiff(path, MAX_DIFF_CAPTURE_BYTES)
                capturedBeforeStatus = before.status
                capturedBeforeBytes = typeof before.size === 'number' ? before.size : null
                capturedBefore = before.status === 'ok' ? before.text : null
              } catch {
                capturedBeforeStatus = 'unreadable'
                capturedBefore = null
              }
              return runValidatedWrite(path, text, origWrite)
            },
          }
        } else if (definition.name === 'find') {
          const origGlob = operations.find.glob
          operations.find = {
            ...operations.find,
            glob: async (pattern, root, options) => {
              const paths = await origGlob(pattern, root, options)
              capturedPaths = paths
              findBasePath = root
              return paths
            },
          }
        } else if (definition.name === 'ls') {
          capturedPaths = operations.listedPaths
        }
        try {
          const useRemoteFsExecutor = Boolean(remoteInfo && REMOTE_FS_TOOLS.has(definition.name))
          const tool = definition.name === 'grep' || useRemoteFsExecutor
            ? definition
            : createDefinitions(cwd, operations, [definition.name])[0]
          const input = prepareArguments(tool, args, exec)
          const isSloppyEdit = definition.name === 'edit' && typeof input.input === 'string' && !input.path && !input.edits
          if (definition.name === 'edit' && !isSloppyEdit) editBatch = input.edits
          try {
            if (definition.name === 'bash' && typeof input.command === 'string') {
              const bashPolicyError = checkBashDshFsAndPolicy(input.command, ctx, exec, cwd)
              if (bashPolicyError) {
                bashIntercepted = true
                interceptedError = bashPolicyError
                result = {
                  isError: true,
                  content: [{ type: 'text', text: formatValidationError(bashPolicyError) }],
                  structuredContent: { ok: false, ...bashPolicyError },
                }
              }
            }
            if (!bashIntercepted && definition.name === 'bash' && config.bashInterceptor === true && typeof input.command === 'string') {
              const availableTools = executor?.loadout
                ? ['read', 'edit', 'grep', 'find'].filter(toolName => executor.loadout.enabled(toolName, exec.agent, exec.toolStep))
                : config.tools
              const hit = checkBashInterception(input.command, availableTools)
              if (hit.block) {
                bashIntercepted = true
                result = {
                  isError: true,
                  content: [{ type: 'text', text: hit.message }],
                  structuredContent: { ok: false, code: 'bash_intercepted', suggestedTool: hit.suggestedTool, rule: hit.rule },
                }
              }
            }
            const rawInputPath = typeof input.path === 'string' ? input.path : ''
            const directDshFsPath = definition.name === 'read' && rawInputPath
              ? parseReadSelector(rawInputPath).basePath
              : rawInputPath
            const directDshFsTarget = directDshFsPath
              ? resolveDshFsTarget(directDshFsPath, '', { remoteHome: remoteInfo?.home, allowAreaRoot: true })
              : { isDshFs: false, explicitUri: false, parsed: null }
            const routeViaDshFs = directDshFsTarget.isDshFs && (
              directDshFsTarget.explicitUri
              || Boolean(remoteInfo)
            )
            if (bashIntercepted) {
              file = undefined
            } else if (routeViaDshFs && definition.name === 'read') {
              result = await executeDshFsReadTool(ctx, input, { exec, remoteInfo, parsed: directDshFsTarget.parsed })
              if (result?.readBuffer) readBuffer = result.readBuffer
              if (result?.meta?.shape === 'paths') readDirMeta = result.meta
              if (result?.selectorTarget) readSelectorInfo = result.selectorTarget
            } else if (routeViaDshFs && definition.name === 'ls') {
              result = await executeDshFsListTool(ctx, input, { exec, remoteInfo, parsed: directDshFsTarget.parsed })
              if (Array.isArray(result?.listedPaths)) capturedPaths = result.listedPaths
            } else if (routeViaDshFs && definition.name === 'write') {
              let expectedRev
              if (directDshFsTarget.parsed?.ok && directDshFsTarget.parsed.relativePath) {
                try {
                  const existing = await readViaCoreDshFs(ctx, directDshFsTarget.parsed, { exec, remoteInfo })
                  if (existing.kind === 'file') {
                    capturedBeforeStatus = 'ok'
                    capturedBefore = existing.content
                    expectedRev = existing.rev
                  }
                } catch (err) {
                  capturedBeforeStatus = err?.code === 'ENOENT' ? 'missing' : 'unreadable'
                  capturedBefore = null
                }
              }
              const outcome = await performValidatedWrite(rawInputPath, input.content, capturedBefore, async () => {}, expectedRev)
              if (outcome.interceptedError) {
                interceptedError = outcome.interceptedError
                result = {
                  isError: true,
                  content: [{ type: 'text', text: formatValidationError(outcome.interceptedError) }],
                  structuredContent: { ok: false, ...outcome.interceptedError },
                }
              } else {
                committedFile = outcome.committedFile
                commitReceipt = outcome.commitReceipt
                result = {
                  content: [{ type: 'text', text: `Successfully wrote to ${rawInputPath}` }],
                  details: undefined,
                }
              }
            } else if (routeViaDshFs && definition.name === 'edit' && !isSloppyEdit) {
              if (!Array.isArray(input.edits) || input.edits.length === 0) {
                throw new Error('Edit tool input is invalid. edits must contain at least one replacement.')
              }
              const roViolation = checkReadOnlyDshFsViolation(rawInputPath, '', { remoteHome: remoteInfo?.home })
              if (roViolation) {
                interceptedError = roViolation
                result = {
                  isError: true,
                  content: [{ type: 'text', text: formatValidationError(roViolation) }],
                  structuredContent: { ok: false, ...roViolation },
                }
              } else if (!directDshFsTarget.parsed?.ok) {
                interceptedError = {
                  code: directDshFsTarget.parsed?.code ?? 'DSH_FS_INVALID_URI',
                  path: rawInputPath,
                  hint: directDshFsTarget.parsed?.message ?? 'Invalid DSH-FS URI.',
                }
                result = {
                  isError: true,
                  content: [{ type: 'text', text: formatValidationError(interceptedError) }],
                  structuredContent: { ok: false, ...interceptedError },
                }
              } else {
                const existing = await readViaCoreDshFs(ctx, directDshFsTarget.parsed, { exec, remoteInfo })
                if (existing.kind !== 'file') throw new Error(`Not a regular file: ${rawInputPath}`)
                capturedBefore = existing.content
                const buffer = Buffer.from(existing.content, 'utf8')
                const resolved = resolveEditBatch(buffer, input.edits, { ...matchOptions, path: rawInputPath })
                if (!resolved.ok) {
                  editError = resolved.error
                  result = resolved.error
                } else {
                  const editDiff = generateEditDiff(rawInputPath, resolved.normalizedContent, resolved.newContent, resolved.replacements)
                  const finalContent = resolved.bom + (
                    resolved.originalContent === resolved.normalizedContent
                      ? resolved.newContent
                      : applyReplacementsToOriginal(resolved.originalContent, resolved.replacements)
                  )
                  const outcome = await performValidatedWrite(rawInputPath, finalContent, existing.content, async () => {}, existing.rev)
                  if (outcome.interceptedError) {
                    interceptedError = outcome.interceptedError
                    result = {
                      isError: true,
                      content: [{ type: 'text', text: formatValidationError(outcome.interceptedError) }],
                      structuredContent: { ok: false, ...outcome.interceptedError },
                    }
                  } else {
                    committedFile = outcome.committedFile
                    commitReceipt = outcome.commitReceipt
                    result = {
                      content: [{ type: 'text', text: `Successfully replaced ${input.edits.length} block(s) in ${rawInputPath}.` }],
                      details: editDiff,
                    }
                  }
                }
              }
            } else if (definition.name === 'grep') {
              result = await runGrep(input, operations.grep)
            } else if (useRemoteFsExecutor) {
              result = await executeRemoteTool(definition.name, input, {
                operations,
                remoteInfo,
                hostId: exec.host.id,
                signal: exec.signal,
                ...(definition.name === 'edit' ? {
                  matchOptions,
                  performWrite: (rawPath, finalContent, before) => performValidatedWrite(rawPath, finalContent, before, origEditWrite),
                  formatValidationError,
                } : {}),
              })
              if (definition.name === 'read' && result?.meta?.shape === 'paths') readDirMeta = result.meta
              if (definition.name === 'read' && result?.selectorTarget) readSelectorInfo = result.selectorTarget
            } else if (definition.name === 'read' && typeof input.path === 'string') {
              const parsed = parseReadSelector(input.path)
              const literalTarget = resolveTargetPath(input.path)
              const literalStat = operations.read.stat ? await operations.read.stat(literalTarget) : null
              if (literalStat?.type === 'directory' && operations.read.listDir) {
                const listed = formatDirectoryRead(input.path, literalTarget, await operations.read.listDir(literalTarget))
                readDirMeta = listed.meta
                result = { content: listed.content, details: undefined, structuredContent: listed.content[0].text }
              } else if (!literalStat && parsed.selector.kind !== 'none') {
                const baseTarget = resolveTargetPath(parsed.basePath)
                const baseStat = operations.read.stat ? await operations.read.stat(baseTarget) : null
                if (baseStat?.type === 'directory' && operations.read.listDir) {
                  const listed = formatDirectoryRead(parsed.basePath, baseTarget, await operations.read.listDir(baseTarget))
                  readDirMeta = listed.meta
                  result = { content: listed.content, details: undefined, structuredContent: listed.content[0].text }
                } else if (baseStat?.type === 'file') {
                  const buf = await operations.read.readFile(baseTarget)
                  const applied = applyReadSelector(buf, parsed.selector, parsed.basePath)
                  readSelectorInfo = { path: baseTarget, displayPath: parsed.basePath, firstLine: applied.firstLine ?? 1 }
                  result = applied.isError
                    ? applied
                    : {
                      content: applied.content,
                      details: applied.truncation ? { truncation: applied.truncation } : undefined,
                      structuredContent: applied.content[0]?.text ?? '',
                    }
                } else {
                  result = await tool.execute(exec.callId, input, exec.signal)
                }
              } else {
                result = await tool.execute(exec.callId, input, exec.signal)
              }
            } else if (definition.name === 'edit' && isSloppyEdit) {
              result = await executeSloppyEdit({
                input: input.input,
                resolveFile: async rawPath => {
                  const candidates = readCandidates(rawPath, cwd)
                  const lookup = await findFile(candidates, candidate => operations.edit.access(candidate), 'custom', exec.signal)
                  const { spelling: shown, absolutePath } = lookup.candidate
                  if (lookup.kind === 'failed') {
                    return { error: `Could not edit file: ${shown}. ${accessErrorText(lookup.error)}.` }
                  }
                  return { shown, absolutePath, queueKey: absolutePath }
                },
                readFile: targetPath => origEditRead(targetPath),
                writeFile: async (target, finalContent, beforeBuf) => {
                  const before = beforeBuf.length <= MAX_EDIT_DIFF_BYTES && !beforeBuf.includes(0) ? beforeBuf.toString('utf8') : null
                  const outcome = await performValidatedWrite(target.absolutePath, finalContent, before, origEditWrite)
                  if (outcome.interceptedError) {
                    return {
                      error: { ok: false, ...outcome.interceptedError },
                      errorText: formatValidationError(outcome.interceptedError),
                    }
                  }
                  return {
                    committedFile: outcome.committedFile,
                    commitReceipt: outcome.commitReceipt,
                    capturedBefore: before,
                  }
                },
                withQueue: withFileMutationQueues,
                generateEditDiff,
                applyReplacementsToOriginal,
                matchOptions,
                signal: exec.signal,
              })
            } else if (definition.name === 'edit') {
              if (!Array.isArray(input.edits) || input.edits.length === 0) {
                throw new Error('Edit tool input is invalid. edits must contain at least one replacement.')
              }
              const candidates = readCandidates(input.path, cwd)
              result = await withFileMutationQueues(candidates.map(item => item.absolutePath), async () => {
                if (exec.signal?.aborted) throw new Error('Operation aborted')
                const lookup = await findFile(candidates, candidate => operations.edit.access(candidate), 'custom', exec.signal)
                if (exec.signal?.aborted) throw new Error('Operation aborted')
                const { spelling: shown, absolutePath } = lookup.candidate
                if (lookup.kind === 'failed') {
                  throw new Error(`Could not edit file: ${shown}. ${accessErrorText(lookup.error)}.`)
                }
                const buffer = await operations.edit.readFile(absolutePath)
                if (exec.signal?.aborted) throw new Error('Operation aborted')
                const resolved = resolveEditBatch(buffer, input.edits, { ...matchOptions, path: shown })
                if (!resolved.ok) {
                  editError = resolved.error
                  return resolved.error
                }
                const editDiff = generateEditDiff(shown, resolved.normalizedContent, resolved.newContent, resolved.replacements)
                if (exec.signal?.aborted) throw new Error('Operation aborted')
                const finalContent = resolved.bom + (
                  resolved.originalContent === resolved.normalizedContent
                    ? resolved.newContent
                    : applyReplacementsToOriginal(resolved.originalContent, resolved.replacements)
                )
                await operations.edit.writeFile(absolutePath, finalContent)
                if (exec.signal?.aborted) throw new Error('Operation aborted')
                return {
                  content: [{ type: 'text', text: `Successfully replaced ${input.edits.length} block(s) in ${shown}.` }],
                  details: editDiff,
                }
              })
            } else {
              result = await tool.execute(exec.callId, input, exec.signal)
            }
          } catch (error) {
            if (exec.signal?.aborted) throw error
            if (definition.name === 'read' && error?.code === 'ENOENT' && !remoteInfo) {
              try {
                const target = resolveTargetPath(input.path)
                const hint = await readTracker.missingReadHint(exec.agent?.session, cwd, target, operations.read.access)
                if (hint && !exec.signal?.aborted) error.message += `\n${hint}`
              } catch {}
            }
            if (!editError && definition.name !== 'bash') throw error
            result = { isError: true, content: [{ type: 'text', text: error?.message ?? String(error) }] }
          }
          if (editError) result = editError
          if (isSloppyEdit && Array.isArray(result?.landed) && result.landed.length > 0) {
            for (const item of result.landed) {
              const target = item.writeResult?.committedFile?.path ?? item.absolutePath
              executor?.readTracker?.invalidate(exec.agent?.session, trackerPath(item.absolutePath))
              if (target !== item.absolutePath) executor?.readTracker?.invalidate(exec.agent?.session, trackerPath(target))
            }
            if (!result.isError) {
              const entries = result.landed.map(item => ({
                displayPath: item.writeResult?.commitReceipt?.canonicalPath ?? item.path,
                file: item.writeResult?.committedFile ?? { path: item.absolutePath, text: '', normalized: false },
                count: item.count,
                receipt: item.writeResult?.commitReceipt ?? null,
                capturedBefore: item.writeResult?.capturedBefore ?? null,
              }))
              const summary = describeMultiFileChange(entries, result.details?.diff)
              const receipts = entries.map(item => item.receipt).filter(Boolean).map(formatCommitReceipt)
              result.content = [{ type: 'text', text: receipts.length ? `${summary}\n${receipts.join('\n')}` : summary }]
              const firstTarget = entries[0].file.path
              file = { path: firstTarget, line: result.details?.firstChangedLine ?? 1 }
              const diffs = entries.map(item => {
                const omit = item.capturedBefore === null && item.file.text.length > MAX_DIFF_SNAPSHOT_CHARS
                return omit ? null : compactDiffEntry(item.file.path, item.capturedBefore, item.file.text)
              }).filter(Boolean)
              meta = {
                path: firstTarget,
                ...(diffs.length ? { diffs } : {}),
                ...(entries.length > 1 ? { fileCount: entries.length } : {}),
              }
              if (!remoteInfo) {
                const ruleNote = await pathRules.collectForPaths({
                  session: exec.agent?.session,
                  cwd,
                  toolName: 'edit',
                  paths: entries.map(item => item.file.path),
                  config,
                })
                appendResultNote(result, ruleNote)
              }
            } else {
              const landedPaths = result.landed.map(item => item.writeResult?.commitReceipt?.canonicalPath ?? item.path)
              const note = `Note: ${landedPaths.length} earlier file${landedPaths.length === 1 ? '' : 's'} already landed before this error: ${landedPaths.join(', ')}`
              appendResultNote(result, note)
              if (result.structuredContent && typeof result.structuredContent === 'object') {
                result.structuredContent = { ...result.structuredContent, landed: landedPaths }
              }
            }
          } else if (interceptedError) {
            result = {
              isError: true,
              content: [{ type: 'text', text: formatValidationError(interceptedError) }],
              structuredContent: { ok: false, ...interceptedError },
            }
          } else if (committedFile && !result.isError) {
            const summary = describeFileChange(commitReceipt?.canonicalPath ?? input.path, committedFile, editBatch, result.details?.diff)
            const text = commitReceipt ? `${summary}\n${formatCommitReceipt(commitReceipt)}` : summary
            result.content = [{ type: 'text', text }]
            const origTarget = resolveTargetPath(input.path)
            const target = committedFile.path
            executor?.readTracker?.invalidate(exec.agent?.session, trackerPath(origTarget))
            if (target !== origTarget) executor?.readTracker?.invalidate(exec.agent?.session, trackerPath(target))
            file = { path: target, line: result.details?.firstChangedLine ?? 1 }
            const omitWrite = definition.name === 'write' && capturedBeforeStatus !== 'ok' && capturedBeforeStatus !== 'missing'
            const omitEdit = definition.name === 'edit' && capturedBefore === null && committedFile.text.length > MAX_DIFF_SNAPSHOT_CHARS
            const diff = omitWrite || omitEdit ? null : compactDiffEntry(target, capturedBefore, committedFile.text)
            meta = {
              path: target,
              ...(diff ? { diffs: [diff] } : {}),
              ...(omitWrite ? {
                diffOmitted: capturedBeforeStatus === 'too-large' ? 'tooLarge' : capturedBeforeStatus,
                ...(capturedBeforeBytes !== null ? { beforeBytes: capturedBeforeBytes } : {}),
              } : {}),
            }
            if (!remoteInfo && (definition.name === 'edit' || definition.name === 'write')) {
              const ruleNote = await pathRules.collectForPaths({
                session: exec.agent?.session,
                cwd,
                toolName: definition.name,
                paths: [target],
                config,
              })
              appendResultNote(result, ruleNote)
            }
          } else if (definition.name === 'read' && readDirMeta) {
            meta = readDirMeta
          } else if (definition.name === 'read' && result.structuredContent?.type === 'image') {
            labelImage(result, input.path)
          } else if (definition.name === 'read' && typeof input.path === 'string') {
            const target = readSelectorInfo
              ? readSelectorInfo.path
              : (typeof result?.resolvedPath === 'string' && result.resolvedPath
                ? result.resolvedPath
                : resolveTargetPath(input.path))
            const offset = readSelectorInfo
              ? readSelectorInfo.firstLine
              : (Number.isInteger(input.offset) && input.offset >= 1 ? input.offset : 1)
            file = { path: target, line: offset }
            const text = result.content.filter(block => block.type === 'text').map(block => block.text).join('\n')
            meta = readSelectorInfo
              ? { path: target }
              : (readLinesMeta(target, readBuffer, text, offset, input.limit, result.details?.truncation) ?? { path: target })
            if (!result.isError && !readSelectorInfo) {
              const repeatHit = executor?.readTracker?.observeRead(exec.agent?.session, {
                path: trackerPath(target),
                displayPath: input.path,
                offset,
                limit: input.limit,
                text,
                truncated: Boolean(result.details?.truncation?.truncated),
                rootCallId: exec.parent ? (exec.rootCallId ?? exec.callId) : undefined,
                callId: exec.callId,
              })
              if (!exec.parent && repeatHit) {
                const note = formatDirectRepeatNote(repeatHit)
                if (note) {
                  if (repeatHit.suppressBody) {
                    result = { ...result, content: [{ type: 'text', text: note }] }
                    meta = {
                      path: target,
                      offset,
                      lines: [],
                      totalLines: meta?.totalLines ?? repeatHit.lines,
                      deduped: true,
                    }
                  } else if (result.content.length === 1 && result.content[0].type === 'text') {
                    result = { ...result, content: [{ type: 'text', text: `${result.content[0].text}\n\n${note}` }] }
                  } else {
                    result = { ...result, content: [...result.content, { type: 'text', text: note }] }
                  }
                }
              }
            }
            if (!result.isError && !remoteInfo) {
              const ruleNote = await pathRules.collectForPaths({
                session: exec.agent?.session,
                cwd,
                toolName: 'read',
                paths: [target],
                config,
              })
              appendResultNote(result, ruleNote)
            }
            const documentTitle = offset === 1 && visibleDocumentTitle(target, text)
            if (documentTitle) meta.documentTitle = documentTitle
          } else if (definition.name === 'grep' && result.meta) {
            meta = result.meta
          } else if ((definition.name === 'find' || definition.name === 'ls') && Array.isArray(capturedPaths)) {
            const limit = result.details?.truncation?.outputLines ?? result.details?.resultLimitReached
            const paths = limit === undefined ? capturedPaths : capturedPaths.slice(0, limit)
            if (definition.name === 'find' && !result.isError && !remoteInfo) {
              readTracker.observeFind(exec.agent?.session, trackerKey, findBasePath, paths)
            }
            meta = {
              shape: 'paths',
              ...(definition.name === 'find' ? { basePath: findBasePath } : {}),
              paths,
              total: result.details?.entryLimitReached ? operations.listedTotal : capturedPaths.length,
              truncated: Boolean(result.details?.resultLimitReached || result.details?.entryLimitReached || result.details?.truncation?.truncated),
            }
          } else if (definition.name === 'bash' && !bashIntercepted) {
            const hostTruncation = operations.hostTruncation
            if (!exec.parent || result.isError) await formatBashOutput(result, hostTruncation)
            applyBashHostTruncation(result, hostTruncation)
            meta = { cwd, ...bashStatus(result, input, operations.exitCode, hostTruncation) }
          }
          if (commitReceipt && !result.isError) meta.dshFsCommit = commitReceipt
        } finally {
          await operations.drain()
        }
      }
      const content = toolOptions.rawContent ? result.content : await convertContent(ctx, result.content)
      if (result.isError) {
        const message = content.filter(block => block.type === 'text').map(block => block.text).join('\n')
        errors.set(exec.token, { message, content })
        if (result.structuredContent !== undefined) {
          executor?.rememberStructuredError(exec, { message, content, value: result.structuredContent })
        }
        throw new Error(message)
      }
      return jsonValue({ content, details: result.details, structuredContent: result.structuredContent, state: result.state, file, meta })
    },
    projectContent: (exec, result) => {
      const authored = errors.get(exec.token)
      errors.delete(exec.token)
      if (!result.isError || !result.error || result.error.info) return undefined
      return authored?.message === result.error.message ? authored.content : [{ type: 'text', text: result.error.message }]
    },
  }))
}

// external: DSH drops constrainedSampling from tool declarations before calling pi-ai
export function codemodeSamplingTransform(codemode = createCodemodeToolDefinition({ models: false })) {
  const parameters = JSON.stringify(codemode.parameters)
  const constrainedSampling = structuredClone(codemode.constrainedSampling)
  return request => {
    const tools = request.context?.tools
    if (!Array.isArray(tools) || !tools.some(tool => tool?.name === 'codemode' && tool.constrainedSampling === undefined)) return request
    return {
      ...request,
      context: {
        ...request.context,
        tools: tools.map(tool => tool?.name === 'codemode' && tool.constrainedSampling === undefined
          && JSON.stringify(tool.parameters) === parameters ? { ...tool, constrainedSampling } : tool),
      },
    }
  }
}

async function installRequestTransforms(ctx) {
  let disposed = false
  let hook = null
  ctx.effect(() => () => {
    disposed = true
    hook?.remove?.()
    hook = null
  }, 'pi-tools: model request compatibility')
  try {
    const sampling = codemodeSamplingTransform()
    const installed = await addPiAiRequestTransform(request => observePiAiRequest(messagesPrefillTransform(sampling(request))))
    if (disposed) installed.remove()
    else hook = installed
  } catch (error) {
    ctx.logger?.warn?.(`pi-tools: model request compatibility unavailable (${error instanceof Error ? error.message : error})`)
  }
}

const RUN_DIR_TTL_MS = 48 * 60 * 60 * 1000
const RUN_DIR_PRUNE_DELAY_MS = 30_000
const RUN_DIR_PRUNE_INTERVAL_MS = 6 * 60 * 60 * 1000
const SESSION_RUN_DIR_RE = /^(?:session-.+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/iu
const RUN_DIR_LOCK_FILE_RE = /(?:^|\.)lock$/iu
const RUN_DIR_PID_FILE_RE = /(?:^|\.)pid$/iu

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error?.code === 'EPERM'
  }
}

async function isLivePidFile(filePath) {
  try {
    const raw = await readFile(filePath, 'utf8')
    const match = /^\s*(\d+)\b/u.exec(raw)
    if (!match) return false
    return isPidAlive(Number.parseInt(match[1], 10))
  } catch {
    return false
  }
}

function isSessionActive(ctx, sessionId) {
  const sessions = ctx.get?.('sessions')
  if (typeof sessions?.get === 'function' && sessions.get(sessionId)) return true
  const agents = ctx.get?.('agents')
  if (typeof agents?.get === 'function' && agents.get(sessionId)) return true
  return false
}

async function inspectRunDir(dirPath, depth = 0) {
  let rootStat
  try {
    rootStat = await lstat(dirPath)
  } catch {
    return null
  }
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) return null
  let newestMtimeMs = rootStat.mtimeMs
  let entries
  try {
    entries = await readdir(dirPath, { withFileTypes: true })
  } catch {
    return { locked: false, newestMtimeMs }
  }
  for (const entry of entries) {
    const childPath = join(dirPath, entry.name)
    if (depth === 0 && !entry.isDirectory() && RUN_DIR_LOCK_FILE_RE.test(entry.name)) {
      return { locked: true, newestMtimeMs }
    }
    if (!entry.isDirectory() && RUN_DIR_PID_FILE_RE.test(entry.name) && await isLivePidFile(childPath)) {
      return { locked: true, newestMtimeMs }
    }
    let childStat
    try {
      childStat = await lstat(childPath)
    } catch {
      continue
    }
    if (childStat.mtimeMs > newestMtimeMs) newestMtimeMs = childStat.mtimeMs
    if (depth < 2 && childStat.isDirectory() && !childStat.isSymbolicLink()) {
      const nested = await inspectRunDir(childPath, depth + 1)
      if (nested?.locked) return { locked: true, newestMtimeMs }
      if (nested && nested.newestMtimeMs > newestMtimeMs) newestMtimeMs = nested.newestMtimeMs
    }
  }
  return { locked: false, newestMtimeMs }
}

async function pruneStaleSessionRunDirs(ctx, isDisposed) {
  if (isDisposed()) return
  const runRoot = join(getDshHomeDir(), 'run')
  let entries
  try {
    entries = await readdir(runRoot, { withFileTypes: true })
  } catch {
    return
  }
  const nowMs = Date.now()
  for (const entry of entries) {
    if (isDisposed()) return
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue
    if (!SESSION_RUN_DIR_RE.test(entry.name)) continue
    const sessionId = entry.name
    if (isSessionActive(ctx, sessionId)) continue
    const targetPath = join(runRoot, entry.name)
    if (!isWithinDir(runRoot, targetPath) || targetPath === runRoot) continue
    const info = await inspectRunDir(targetPath)
    if (!info || info.locked) continue
    if (nowMs - info.newestMtimeMs < RUN_DIR_TTL_MS) continue
    if (isDisposed() || isSessionActive(ctx, sessionId)) continue
    await rm(targetPath, { recursive: true, force: true }).catch(() => {})
  }
}

function scheduleStaleRunDirCleanup(ctx) {
  const bus = getDshFsBus()
  if (bus.hostRuntime.runPruneOwner) return
  const ownerToken = Symbol('pi-tools-run-prune')
  bus.hostRuntime.runPruneOwner = ownerToken
  let disposed = false
  let running = false
  const runOnce = () => {
    if (disposed || running) return
    running = true
    void pruneStaleSessionRunDirs(ctx, () => disposed).catch(() => {}).finally(() => { running = false })
  }
  const startupTimer = setTimeout(runOnce, RUN_DIR_PRUNE_DELAY_MS)
  startupTimer.unref?.()
  const intervalTimer = setInterval(runOnce, RUN_DIR_PRUNE_INTERVAL_MS)
  intervalTimer.unref?.()
  ctx.effect(() => () => {
    disposed = true
    clearTimeout(startupTimer)
    clearInterval(intervalTimer)
    if (bus.hostRuntime.runPruneOwner === ownerToken) bus.hostRuntime.runPruneOwner = null
  }, 'pi-tools: stale run dir cleanup')
}

function isAcpContext(session, scope, loadout, toolStep) {
  if (toolStep) return loadout.isAcpExecution(scope, toolStep)
  if (loadout.isAcpExecution(scope)) return true
  const current = typeof scope?.model?.current === 'function' ? scope.model.current()?.provider : undefined
  if (typeof current === 'string' && current) return current.startsWith('acp-')
  const headerProvider = session?.requestHeader?.()?.config?.provider ?? session?.header?.config?.provider
  return typeof headerProvider === 'string' && headerProvider.startsWith('acp-')
}

export function registerOwnTools(ctx, ownTools, tools, options = {}) {
  return reconcileOwnTools(ownTools, tools, {
    include: typeof ctx?.tools?.include === 'function' ? registry => ctx.tools.include(registry) : undefined,
    register: typeof ctx?.tools?.register === 'function' ? tool => ctx.tools.register(tool) : undefined,
    onMutate: options.onMutate,
    logger: options.logger ?? ctx?.logger,
  })
}

export async function apply(ctx, rawConfig = {}) {
  const config = normalizeConfig(rawConfig)
  const createDirectTools = (toolConfig, directHelper) => createTools(ctx, toolConfig, directHelper, { rawContent: true })
  const state = await registerPiState(ctx)
  const modelRuntime = createCodemodeModelRuntime(ctx, config)
  void modelRuntime.warm().catch(() => {})
  registerAcpCodemodeBridge(ctx, config, createDirectTools, state, modelRuntime)
  scheduleStaleRunDirCleanup(ctx)
  registerRemoteDshFsGuard(ctx)
  if (config.presentationOnly) {
    attachDshFsHostRuntime(ctx)
    registerOptionsRoute(ctx)
    registerCodemodeModelsRoute(ctx, modelRuntime)
    registerContextRoute(ctx)
    await installRequestTransforms(ctx)
    return
  }
  registerContextRoute(ctx)
  await registerSkillContext(ctx)
  const selection = await ctx.sessionProjections.register(selectionDefinition)
  const definitions = piDefinitions(ctx.workingDirectory.defaultDirectory, config)
  const loadout = new PiLoadout(ctx, config, state, definitions, selection)
  const executor = new PiExecutor(ctx, config, loadout, modelRuntime)
  const ownTools = new Map()
  registerOwnTools(ctx, ownTools, createTools(ctx, config, executor), {
    onMutate: () => {
      loadout.sync()
    },
    logger: ctx.logger,
  })
  ctx.effect(() => () => {
    disposeOwnTools(ownTools, ctx.logger)
  }, 'pi-tools: own tool registrations')
  ctx.tools.setRoot(executor)
  ctx.provide('piMcpCalls', {
    async execute(parent, input) {
      const { agent, toolStep } = parent
      if (!parent.token || !agent || !loadout.contains(agent) || !loadout.isMcp(input.name) || !loadout.enabled('codemode', agent, toolStep)) {
        throw new Error('MCP tool unavailable in this Pi session')
      }
      const pipeline = executor.nestedPipeline
      const prepared = await pipeline.prepare({
        ...input, agent, toolStep, rootCallId: parent.rootCallId ?? parent.callId,
        parent: {
          token: parent.token,
          environment: parent.environment,
          ...(parent.host !== undefined ? { host: parent.host } : {}),
        },
      })
      const outcome = prepared.kind === 'dispatch' ? await pipeline.dispatch(prepared.exec) : prepared
      return pipeline.complete(prepared.exec, outcome)
    },
  })
  loadout.sync()
  ctx.effect(() => {
    const tools = ctx.tools
    const disposers = []
    if (typeof tools?.useMiddleware === 'function') {
      const dispose = tools.useMiddleware(async (context, next) => {
        const exec = context?.execution
        const agent = exec?.agent
        const toolStep = exec?.toolStep
        if (agent && loadout.contains(agent) && toolStep) {
          const releaseStep = executor.beginStepExecution(agent, toolStep)
          try {
            return await next()
          } finally {
            releaseStep()
          }
        }
        return next()
      })
      if (typeof dispose === 'function') disposers.push(dispose)
    }
    if (typeof tools?.execute === 'function') {
      const original = tools.execute
      const hadOwn = Object.hasOwn(tools, 'execute')
      let hooked = true
      const wrapped = function piExecute(input) {
        if (hooked && input?.agent && loadout.contains(input.agent) && Array.isArray(input.calls)) {
          const releaseStep = input.toolStep ? executor.beginStepExecution(input.agent, input.toolStep) : null
          try {
            const capturedStep = input.toolStep && loadout.hasStep(input.toolStep) ? input.toolStep : undefined
            const available = (aliasName, target) => !executor.get(aliasName, input.agent, input.toolStep)
              && loadout.enabled(target, input.agent, capturedStep) && executor.get(target, input.agent, input.toolStep) !== undefined
            const calls = input.calls.map(block => aliasToolCall(block, available, loadout.ownNames))
            const changed = calls.some((block, index) => block !== input.calls[index])
            const nextInput = changed || input.maxParallelToolCalls === undefined
              ? { ...input, ...(changed ? { calls } : {}), maxParallelToolCalls: input.maxParallelToolCalls ?? config.maxParallel }
              : input
            const result = original.call(this, nextInput)
            if (!releaseStep) return result
            return Promise.resolve(result).finally(releaseStep)
          } catch (error) {
            releaseStep?.()
            throw error
          }
        }
        return original.call(this, input)
      }
      tools.execute = wrapped
      disposers.push(() => {
        hooked = false
        if (tools.execute === wrapped) {
          if (hadOwn) tools.execute = original
          else delete tools.execute
        }
      })
    }
    return () => {
      for (const dispose of disposers.toReversed()) dispose()
    }
  }, 'pi-tools: execute middleware')
  ctx.effect(() => {
    const release = [
      registerPromptSectionRole('pi-tools:persona', PROMPT_SECTION_ROLES.runtimePreset),
      registerPromptSectionRole('pi-tools:model', PROMPT_SECTION_ROLES.runtimePreset),
      registerPromptSectionRole('pi-tools:tools', PROMPT_SECTION_ROLES.runtimePreset),
    ]
    return () => {
      for (const dispose of release) dispose()
    }
  })
  ctx.systemPrompt.section({
    name: 'pi-tools:persona',
    order: 0,
    text: () => personaPrompt(),
    interpolate: false,
  })
  ctx.systemPrompt.section({
    name: 'pi-tools:model',
    order: 1,
    replacement: 'The active model changed.',
    text: ({ modelSelection }) => modelPrompt(modelSelection),
    interpolate: false,
  })
  ctx.systemPrompt.section({
    name: 'pi-tools:tools',
    order: 2,
    replacement: 'The active tool loadout changed. Follow the updated tool list and guidelines below.',
    text: ({ scope, toolStep, modelSelection }) => {
      loadout.captureStep(scope, toolStep, modelSelection)
      const editMode = loadout.editModeOf(scope, toolStep)
      const selected = definitions
        .filter(tool => loadout.enabled(tool.name, scope, toolStep))
        .map(tool => (tool.name === 'edit' && editMode === 'sloppy' ? sloppyEditDefinition() : tool))
      return toolsGuidePrompt(selected)
    },
    interpolate: false,
  })
  ctx.on('agent/created', ({ agent }) => {
    const cwd = agent?.session ? ctx.workingDirectory.get(agent.session) : ''
    if (cwd) void resolveMainRepoRoot(cwd)
  })
  ctx.on('system-prompt/assemble', async (_assembly, { session, scope }, next) => {
    const current = session ?? scope?.session
    const cwd = current ? ctx.workingDirectory.get(current) : ctx.workingDirectory.defaultDirectory
    if (cwd) await resolveMainRepoRoot(cwd)
    return next()
  })
  ctx.systemPrompt.context({
    name: 'dsh-fs:index',
    order: 214,
    interpolate: false,
    text: ({ session, scope, toolStep }) => {
      if (isAcpContext(session, scope, loadout, toolStep)) return ''
      const currentSession = session ?? scope?.session
      if (currentSession && typeof ctx.workingDirectory.host === 'function' && ctx.workingDirectory.host(currentSession)) {
        return ''
      }
      const cwd = currentSession ? ctx.workingDirectory.get(currentSession) : ctx.workingDirectory.defaultDirectory
      const mainRepoRoot = peekMainRepoRoot(cwd)
      return formatDshFsIndex({
        sessionId: currentSession?.id,
        cwd,
        mainRepoRoot,
        includeCodemodeNote: Boolean(config.codemode && loadout.enabled('codemode', scope, toolStep)),
      })
    },
  })
  ctx.systemPrompt.context({
    name: 'pi-tools:mcp-servers',
    order: 215,
    interpolate: false,
    text: ({ scope, toolStep }) => {
      if (config.codemode && loadout.enabled('codemode', scope, toolStep)) {
        const namespaces = loadout.codemodeNamespaces(scope, toolStep)
        return codemodeSection({ tools: [], namespaces }, 0) ?? ''
      }
      const servers = [...new Set(loadout.callableDefinitions(scope, toolStep)
        .map(tool => loadout.serverOf(tool.name))
        .filter(server => server !== undefined))].toSorted()
      return mcpServersContext(servers, config.mcpExposure)
    },
  })
  ctx.systemPrompt.context({
    name: 'pi-tools:codemode-tools',
    order: 216,
    interpolate: false,
    text: ({ scope, toolStep }) => {
      const deferred = loadout.callableDefinitions(scope, toolStep)
        .filter(tool => !loadout.isMcp(tool.name) && loadout.isCodemodeOnly(tool.name, scope, tool, toolStep))
        .toSorted((a, b) => a.name.localeCompare(b.name))
      return formatCodemodeToolsContext(deferred)
    },
  })
}
