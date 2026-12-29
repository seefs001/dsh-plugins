import { execFile, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, open, readdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { basename, extname, isAbsolute, join, relative, resolve as resolvePath, sep } from 'node:path'
import { promisify } from 'node:util'
import { gzipSync } from 'node:zlib'
import { attachDshFsHostRuntime, canonicalizeNearest, getDshHomeDir, writeFileAtomic } from './dsh-fs.js'
import { createBoardFsStore } from './fs-store.js'
import { generateTaskTitle, generateTasksFromSession } from './generator.js'
import { isWithinOrEqualDir, resolveLocalFile } from './local-file.js'
import { collectRemoteGitSummary, createOfflineDispatchQueue, evaluateRemoteDispatchGate, handleOfflineQueueHttp, resolveDaemonRegistry, resolveRemoteTarget, tryRemoteFilePreview, tryRemoteTaskDiff } from './remote-daemon.js'
import { ABNORMAL_ATTENTION_REASONS, createRuntimeTracker, hasPendingInbox } from './runtime.js'
import { attachSessionLifecycleBus } from './session-lifecycle.js'
import {
  ASSET_MEDIA_TYPES,
  DOMAIN_SPEC,
  EVIDENCE_ATTACHMENT_KINDS,
  MAX_BULK_ITEMS,
  MAX_CONTEXT_REFS,
  MAX_ROUTINES,
  GITHUB_SUBTYPES,
  OpError,
  PRIORITIES,
  SKIP_SCAN_DIRS,
  STAGE_CATEGORIES,
  STALE_GATES,
  applyOp,
  buildDependencyIndexes,
  buildKickoffPrompt,
  computeDueRoutines,
  extractTaskAssetIds,
  findNewlyUnblockedTasks,
  findTaskIds,
  firstStartedStage,
  formatMidTurnBindSyncNotice,
  formatPreStepContext,
  getSessionStaleStatus,
  getTaskDependencyState,
  githubPrDiffInfoForUrl,
  isClosedCategory,
  isDiscoverableDocFileName,
  isRepoMetaDocFileName,
  needsActiveSync,
  normalizeBaseRef,
  normalizeCwd,
  pruneState,
  queryTasks,
  registerAsset,
  resolveProject,
  resolveTask,
  resolveTurnEndMove,
  reviewStageForProject,
  selectTaskRuntime,
  taskContextFingerprint,
  taskIdentifier,
  upsertAsBuiltSection,
  waitingStageForProject,
} from './state.js'

const execFileAsync = promisify(execFile)

export const name = 'task-board'
export const inject = ['storageDomain', 'webServer', 'connection', 'sessionController', 'workingDirectory']

export const STATE_PATH = '/task-board/state'
export const OP_PATH = '/task-board/op'
export const START_SESSION_PATH = '/task-board/start-session'
export const OFFLINE_QUEUE_PATH = '/task-board/offline-queue'
export const ACK_RUNTIME_PATH = '/task-board/ack'
export const ACK_SPEC_PATH = '/task-board/ack-spec'
export const AS_BUILT_PATH = '/task-board/as-built'
export const MESSAGE_PATH = '/task-board/message'
export const RESOURCES_PATH = '/task-board/resources'
export const FILE_PREVIEW_PATH = '/task-board/file-preview'
export const FILE_RAW_PATH = '/task-board/file-raw'
export const TASK_DIFF_PATH = '/task-board/task-diff'
export const SNAPSHOT_PATCH_PATH = '/task-board/snapshot-patch'
export const SKILLS_PATH = '/task-board/skills'
export const UPLOAD_PATH = '/task-board/upload'
export const ASSET_PATH = '/task-board/asset'
export const GENERATE_PATH = '/task-board/generate-from-session'
export const GENERATE_TITLE_PATH = '/task-board/generate-title'
export const READ_TOOL = 'board_read'
export const WRITE_TOOL = 'board_write'
export const SOURCE_KIND = 'task-board'
export const TASK_BOARD_BRIDGE_KEY = Symbol.for('dsh-plugins.task-board.v1')

const READ_ACTIONS = ['schema', 'current', 'list', 'get', 'routines']
const WRITE_ACTIONS = [
  'create',
  'bulk_create',
  'update',
  'move',
  'bulk_update',
  'delete',
  'add_subtask',
  'add_note',
  'update_note',
  'delete_note',
  'link_session',
  'unlink_session',
  'ack_spec',
  'link_resource',
  'unlink_resource',
  'add_evidence',
  'delete_evidence',
  'attach_image',
  'create_stage',
  'update_stage',
  'reorder_stages',
  'delete_stage',
  'reset_project_stages',
  'create_label',
  'update_label',
  'delete_label',
  'create_project',
  'update_project',
  'delete_project',
  'create_routine',
  'update_routine',
  'delete_routine',
  'run_routine',
]

const MAX_BODY_BYTES = 256 * 1024
const MAX_UPLOAD_BODY_BYTES = 16 * 1024 * 1024
const MAX_PROMPT_IMAGES_FALLBACK = 8
const MAX_PROMPT_IMAGE_BYTES_FALLBACK = 12 * 1024 * 1024
const MAX_INJECTED_ENTRIES = 300
const MAX_MENTION_CACHE_ENTRIES = 64
const PRUNE_INTERVAL_MS = 10 * 60_000
const ROUTINE_DUE_INITIAL_DELAY_MS = 1_500
const ROUTINE_DUE_CHECK_INTERVAL_MS = 60_000
const PROMPT_TIMEOUT_MS = 30_000
const AS_BUILT_TIMEOUT_MS = 25_000
const AS_BUILT_MAX_CHARS = 1500
const GENERATE_TIMEOUT_MS = 90_000
const GENERATE_TITLE_TIMEOUT_MS = 30_000
const GIT_TIMEOUT_MS = 5_000
const READ_ACK_TOOL_NAMES = new Set(['read', 'read_file', 'view', 'board_read'])
const MUTATING_TOOL_NAMES = new Set([
  'write',
  'write_file',
  'edit',
  'edit_file',
  'str_replace_editor',
  'patch',
  'apply_patch',
  'bash',
  'shell',
  'run_command',
  'terminal',
])
const RUNTIME_FLUSH_ACTIONS = new Set([
  'publish_spec',
  'ack_spec',
  'mark_stale_warned',
  'link_session',
  'unlink_session',
  'set_session_active_task',
  'commit_generated_draft',
  'update_project',
  'delete_task',
  'delete',
])
const MAX_DOC_RESULTS = 200
const MAX_IMAGE_RESULTS = 60
const MAX_SCAN_VISITS = 1600
const MAX_SCAN_DEPTH = 4
const MAX_PREVIEW_BYTES = 64 * 1024
const MAX_PATCH_PREVIEW_BYTES = 512 * 1024
const PATCH_GIT_TIMEOUT_MS = 10_000
const MAX_UNTRACKED_PATCH_FILES = 16
const MAX_UNTRACKED_FILE_BYTES = 64 * 1024
const SAFE_GIT_REF_RE = /^[A-Za-z0-9._/@^~-]{1,160}$/
const REVIEW_STAGE_NAME_RE = /(?:review|评审|验收|审查)/i
const GITHUB_RO_DIFF_REL_RE = /^([^/]+)\/([^/]+)\/([^/]+)\/prs\/([1-9]\d{0,9})\/diff\.patch$/
const IMAGE_FILE_MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}
const RASTER_IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
const BINARY_PREVIEW_EXTS = new Set([
  '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.ico',
  '.zip', '.gz', '.tar', '.tgz', '.wasm', '.exe', '.dll', '.so', '.dylib',
  '.mp3', '.mp4', '.mov', '.woff', '.woff2', '.ttf', '.otf', '.sqlite', '.db',
])

const NULLABLE_STRING = { oneOf: [{ type: 'string' }, { type: 'null' }] }

const READ_TOOL_DESCRIPTION = [
  'Inspect the local DSH Task Board (projects, custom stages, labels, routines, tasks, subtasks, linked docs/artifacts, notes, and live session runtime status).',
  'Actions: schema (projects, stages, labels, settings, routinesCount);',
  'current (bound activeTask, linkedTasks, and open projectTasks for the current session/workspace);',
  'list (filter tasks by project, stage, category, priority, label, query, sessionId, parentTaskId, runtime, includeClosed);',
  'get (full detail for one task by id or identifier such as PROJ-12, including subtasks, linked resources, and runtime);',
  'routines (list saved routines, optionally filtered by project).',
].join(' ')

const WRITE_TOOL_DESCRIPTION = [
  'Mutate the local DSH Task Board.',
  'Tasks can be addressed by id or project identifier (e.g. PROJ-12). Pass expectedVersion for optimistic concurrency checks.',
  'Actions: create, bulk_create, update, move, bulk_update, delete, add_subtask, add_note, update_note, delete_note,',
  'link_session, unlink_session, ack_spec, link_resource, unlink_resource, add_evidence, delete_evidence, attach_image,',
  'create_stage, update_stage, reorder_stages, delete_stage, reset_project_stages,',
  'create_label, update_label, delete_label, create_project, update_project, delete_project,',
  'create_routine, update_routine, delete_routine, run_routine.',
].join(' ')

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const child of Object.values(value)) deepFreeze(child)
  return value
}

function sendJson(res, status, payload, headers = {}, req = null) {
  if (res.writableEnded || res.destroyed) return
  const body = JSON.stringify(payload)
  const reqHeaders = req?.headers ?? res?.req?.headers
  const acceptEncoding = typeof reqHeaders?.['accept-encoding'] === 'string' ? reqHeaders['accept-encoding'] : ''
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  if (body.length >= 4096 && /\bgzip\b/i.test(acceptEncoding)) {
    try {
      const compressed = gzipSync(Buffer.from(body, 'utf8'), { level: 1 })
      res.setHeader('content-encoding', 'gzip')
      res.setHeader('vary', 'Accept-Encoding')
      res.end(compressed)
      return
    } catch {}
  }
  res.end(body)
}

function requireOwner(res, peer) {
  if (peer?.principal?.kind === 'owner') return true
  res.statusCode = peer === undefined ? 401 : 403
  res.end()
  return false
}

async function readBody(req, maxBytes = MAX_BODY_BYTES) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
    size += buf.byteLength
    if (size > maxBytes) return null
    chunks.push(buf)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function readJsonObject(req, res, maxBytes = MAX_BODY_BYTES) {
  const raw = await readBody(req, maxBytes)
  if (raw === null) {
    sendJson(res, 413, { ok: false, code: 'payload_too_large', message: `Body exceeds ${maxBytes} bytes` })
    return null
  }
  let parsed = null
  try {
    parsed = JSON.parse(raw)
  } catch {
    sendJson(res, 400, { ok: false, code: 'invalid_json', message: 'Request body must be valid JSON' })
    return null
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    sendJson(res, 400, { ok: false, code: 'invalid_json', message: 'Request body must be a JSON object' })
    return null
  }
  return parsed
}

function extForImageMediaType(mediaType) {
  if (mediaType === 'image/jpeg') return 'jpg'
  if (mediaType === 'image/webp') return 'webp'
  if (mediaType === 'image/gif') return 'gif'
  return 'png'
}

function isImageRejectionError(error) {
  const code = String(error?.code ?? '').toLowerCase()
  const msg = String(error?.message ?? error ?? '')
  return code === 'attachment-invalid'
    || code === 'model_does_not_support_images'
    || code === 'unsupported_media_type'
    || /image input|does not support image|does not accept images|vision|multimodal|attachment-invalid/i.test(msg)
}

function resolveTaskImages(state, task) {
  const assets = state?.assets ?? {}
  const seen = new Set()
  const ids = []
  const addFromText = text => {
    for (const id of extractTaskAssetIds(text)) {
      if (seen.has(id)) continue
      seen.add(id)
      ids.push(id)
    }
  }
  addFromText(task?.description ?? '')
  for (const note of task?.notes ?? []) {
    addFromText(note?.body ?? '')
  }
  for (const ev of task?.evidences ?? []) {
    addFromText(ev?.uri ?? '')
    for (const att of ev?.attachments ?? []) {
      addFromText(att?.ref ?? '')
    }
  }
  return ids
    .map(id => assets[id])
    .filter(Boolean)
    .map(asset => ({
      attachmentId: asset.attachmentId,
      mediaType: asset.mediaType,
      bytes: asset.bytes,
      width: asset.width,
      height: asset.height,
      ...(asset.name ? { name: asset.name } : {}),
      url: `${ASSET_PATH}?id=${encodeURIComponent(asset.attachmentId)}`,
    }))
}

async function collectPromptImages(ctx, state, task, promptText) {
  const attachments = ctx.get?.('attachments')
  if (!attachments || typeof attachments.readImage !== 'function') return { images: [], omittedCount: 0 }
  const seen = new Set()
  const ids = []
  for (const id of [...extractTaskAssetIds(promptText), ...extractTaskAssetIds(task?.description ?? '')]) {
    if (seen.has(id)) continue
    seen.add(id)
    ids.push(id)
  }
  if (ids.length === 0) return { images: [], omittedCount: 0 }
  const limits = attachments.imageLimits ?? {}
  const maxCount = Number.isInteger(limits.maxImagesPerMessage) && limits.maxImagesPerMessage > 0
    ? limits.maxImagesPerMessage
    : MAX_PROMPT_IMAGES_FALLBACK
  const maxBytes = Number.isInteger(limits.maxMessageImageBytes) && limits.maxMessageImageBytes > 0
    ? limits.maxMessageImageBytes
    : MAX_PROMPT_IMAGE_BYTES_FALLBACK
  const images = []
  let totalBytes = 0
  let omittedCount = 0
  for (const id of ids) {
    const ref = state.assets?.[id]
    if (!ref) continue
    if (images.length >= maxCount) {
      omittedCount += 1
      continue
    }
    try {
      const stored = await attachments.readImage(ref)
      const bytes = stored?.data?.byteLength ?? 0
      if (bytes <= 0 || totalBytes + bytes > maxBytes) {
        omittedCount += 1
        continue
      }
      totalBytes += bytes
      images.push({
        type: 'image',
        mediaType: ref.mediaType,
        data: Buffer.from(stored.data).toString('base64'),
        name: ref.name || `${ref.attachmentId}.${extForImageMediaType(ref.mediaType)}`,
      })
    } catch {
      omittedCount += 1
    }
  }
  return { images, omittedCount }
}

function parseQuery(req) {
  return new URL(req.url ?? '/', 'http://127.0.0.1').searchParams
}

function sendOpError(res, error, fallbackCode = 'internal_error') {
  if (error instanceof OpError) {
    sendJson(res, error.status ?? 400, {
      ok: false,
      code: error.code,
      message: error.message,
      ...error.details,
    })
    return
  }
  sendJson(res, 500, {
    ok: false,
    code: fallbackCode,
    message: error?.message ?? String(error),
  })
}

async function openDomain(ctx) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await ctx.storageDomain.open(DOMAIN_SPEC)
    } catch (error) {
      if (error?.code !== 'already-open' || attempt >= 20) throw error
      await new Promise(resolve => setTimeout(resolve, 250))
    }
  }
}

function sanitizeBranchName(raw, fallback) {
  const base = typeof raw === 'string' && raw.trim() ? raw.trim() : fallback
  const cleaned = base
    .replace(/[^A-Za-z0-9._/-]+/g, '-')
    .replace(/\.{2,}/g, '-')
    .replace(/\/+/g, '/')
    .replace(/-+/g, '-')
    .replace(/^[-./]+|[-./]+$/g, '')
    .slice(0, 80)
  return cleaned || fallback
}

function collectOpenRuntimeSessionIds(state, extraSessionIds = []) {
  const ids = new Set()
  const stageById = new Map((state?.stages ?? []).map(s => [s.id, s]))
  for (const task of state?.tasks ?? []) {
    const stage = stageById.get(task.statusId)
    if (stage && isClosedCategory(stage.category)) continue
    for (const sid of task.sessionIds ?? []) {
      if (sid) ids.add(sid)
    }
  }
  for (const sid of extraSessionIds) {
    if (sid) ids.add(sid)
  }
  return [...ids]
}

function collectRuntimeSessionIds(state, extraSessionIds = []) {
  const ids = new Set()
  for (const task of state.tasks) {
    if (task.primarySessionId) ids.add(task.primarySessionId)
    for (const sid of task.sessionIds) {
      if (sid) ids.add(sid)
    }
  }
  for (const sid of Object.keys(state.sessionLinks ?? {})) {
    if (sid) ids.add(sid)
  }
  for (const sid of extraSessionIds) {
    if (typeof sid === 'string' && sid) ids.add(sid)
  }
  return ids
}

function extractTextFromBlocks(blocks) {
  if (typeof blocks === 'string') return blocks ? [blocks] : []
  if (!Array.isArray(blocks)) return []
  const out = []
  for (const block of blocks) {
    if (block?.type === 'text' && typeof block.text === 'string' && block.text) {
      out.push(block.text)
    }
  }
  return out
}

function extractEventIdentifiers(events, projectKeys) {
  if (!Array.isArray(events) || events.length === 0 || projectKeys.length === 0) return []
  const found = []
  const seen = new Set()
  for (const event of events) {
    if (!event || typeof event !== 'object') continue
    let texts = []
    if (event.type === 'user/message') {
      const sourceKind = event.data?.source?.kind
      if (sourceKind !== undefined && sourceKind !== 'user' && sourceKind !== 'steering') continue
      texts = extractTextFromBlocks(event.data?.content)
    } else if (event.type === 'assistant/message') {
      texts = extractTextFromBlocks(event.data?.message?.content ?? event.data?.content)
    }
    for (const text of texts) {
      for (const match of findTaskIds(text, projectKeys)) {
        if (!seen.has(match.identifier)) {
          seen.add(match.identifier)
          found.push(match.identifier)
        }
      }
    }
  }
  return found
}

function isUserPreStepMessage(message) {
  const kind = message?.source?.kind
  if (kind !== undefined) return kind === 'user' || kind === 'steering'
  return message?.role === 'user'
}

function summarizeSubtasks(state, parentTaskId) {
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  return state.tasks
    .filter(t => t.parentTaskId === parentTaskId)
    .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
    .map(sub => {
      const stage = stageById.get(sub.statusId)
      return {
        ...sub,
        identifier: taskIdentifier(state, sub),
        stageName: stage?.name ?? '',
        stageCategory: stage?.category ?? 'unstarted',
      }
    })
}

function runtimeForTask(task, runtimeSnap) {
  const out = {}
  for (const sid of task.sessionIds) {
    if (runtimeSnap[sid]) out[sid] = runtimeSnap[sid]
  }
  return out
}

function withAutoCreateLabels(item, explicitAutoCreate) {
  if (!item || typeof item !== 'object') return item
  if (item.autoCreateLabels !== undefined) return item
  if (explicitAutoCreate !== undefined) return { ...item, autoCreateLabels: explicitAutoCreate }
  if (item.labels !== undefined || item.addLabels !== undefined) {
    return { ...item, autoCreateLabels: true }
  }
  return item
}

function normalizeWriteOp(args) {
  const op = withAutoCreateLabels({ ...args }, args?.autoCreateLabels)
  if ((op.action === 'bulk_create' || op.action === 'bulk_update') && Array.isArray(op.items)) {
    op.items = op.items.map(item => withAutoCreateLabels(item, args?.autoCreateLabels))
  }
  return op
}

function toPosixRelative(rootDir, fullPath) {
  return relative(rootDir, fullPath).split(sep).join('/')
}

const TASK_DOC_DIR_RE = /^(?:docs?|plans?|specs?|rfcs?|adrs?|notes?)\//i

function docPriorityRank(relPath) {
  const depth = relPath.split('/').length - 1
  if (isRepoMetaDocFileName(relPath)) return 100 + depth
  if (TASK_DOC_DIR_RE.test(relPath)) return 0
  if (depth === 0) return 1
  return 2 + depth
}

async function discoverWorkspaceResources(cwd, query = '') {
  if (!cwd) return { cwd: null, files: [], images: [] }
  let root
  try {
    root = await realpath(resolvePath(cwd))
    const rootInfo = await stat(root)
    if (!rootInfo.isDirectory()) return { cwd, files: [], images: [] }
  } catch {
    return { cwd, files: [], images: [] }
  }

  const q = typeof query === 'string' ? query.trim().toLowerCase() : ''
  const files = []
  const seenFiles = new Set()
  const images = []
  const seenImages = new Set()

  let visited = 0
  const queue = [{ dir: root, depth: 0 }]
  while (queue.length > 0 && visited < MAX_SCAN_VISITS && (files.length < MAX_DOC_RESULTS || images.length < MAX_IMAGE_RESULTS)) {
    const current = queue.shift()
    let entries
    try {
      entries = await readdir(current.dir, { withFileTypes: true })
    } catch {
      continue
    }
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (visited >= MAX_SCAN_VISITS) break
      visited += 1
      const fullPath = join(current.dir, entry.name)
      if (entry.isDirectory()) {
        if (current.depth >= MAX_SCAN_DEPTH) continue
        if (SKIP_SCAN_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
        queue.push({ dir: fullPath, depth: current.depth + 1 })
        continue
      }
      if (!entry.isFile()) continue
      const entryExt = extname(entry.name).toLowerCase()
      if (images.length < MAX_IMAGE_RESULTS && RASTER_IMAGE_EXTENSIONS.has(entryExt)) {
        const relPath = toPosixRelative(root, fullPath)
        if (!seenImages.has(relPath)) {
          const title = basename(relPath)
          if (!q || relPath.toLowerCase().includes(q) || title.toLowerCase().includes(q)) {
            seenImages.add(relPath)
            let mtimeMs = 0
            try { mtimeMs = (await stat(fullPath)).mtimeMs } catch {}
            images.push({
              kind: 'image',
              ref: relPath,
              path: fullPath,
              title,
              ext: entryExt,
              cwd,
              mtimeMs,
              rawUrl: `${FILE_RAW_PATH}?path=${encodeURIComponent(fullPath)}`,
            })
          }
        }
      }
      if (files.length >= MAX_DOC_RESULTS || !isDiscoverableDocFileName(entry.name)) continue
      const relPath = toPosixRelative(root, fullPath)
      if (seenFiles.has(relPath)) continue
      const title = basename(relPath)
      if (q && !relPath.toLowerCase().includes(q) && !title.toLowerCase().includes(q)) continue
      seenFiles.add(relPath)
      files.push({
        kind: 'file',
        ref: relPath,
        path: fullPath,
        title,
        ext: entryExt,
        cwd,
      })
    }
  }

  files.sort((a, b) => (docPriorityRank(a.ref) - docPriorityRank(b.ref)) || a.ref.localeCompare(b.ref))
  images.sort((a, b) => (b.mtimeMs - a.mtimeMs) || a.ref.localeCompare(b.ref))
  return { cwd, files, images }
}

async function readFilePreview(rawPath, rawCwd, fallbackRoots = []) {
  const { realTarget, info, fileName, ext } = await resolveLocalFile(rawPath, rawCwd, fallbackRoots)
  const imageMediaType = IMAGE_FILE_MIME_BY_EXT[ext] ?? null
  const rawUrl = imageMediaType ? `${FILE_RAW_PATH}?path=${encodeURIComponent(realTarget)}` : null
  if (imageMediaType && ext !== '.svg') {
    return {
      path: realTarget,
      name: fileName,
      ext,
      isMarkdown: false,
      isImage: true,
      mediaType: imageMediaType,
      rawUrl,
      size: info.size,
      mtimeMs: info.mtimeMs,
      binary: false,
      truncated: false,
      content: '',
    }
  }
  if (BINARY_PREVIEW_EXTS.has(ext)) {
    return {
      path: realTarget,
      name: fileName,
      ext,
      isMarkdown: false,
      size: info.size,
      mtimeMs: info.mtimeMs,
      binary: true,
      truncated: false,
      content: '',
    }
  }

  const limitBytes = ext === '.patch' || ext === '.diff' ? MAX_PATCH_PREVIEW_BYTES : MAX_PREVIEW_BYTES
  let fh = null
  try {
    fh = await open(realTarget, 'r')
    const buf = Buffer.allocUnsafe(limitBytes + 1)
    const { bytesRead } = await fh.read(buf, 0, limitBytes + 1, 0)
    const checkLen = Math.min(bytesRead, 8192)
    for (let i = 0; i < checkLen; i += 1) {
      if (buf[i] === 0) {
        return {
          path: realTarget,
          name: fileName,
          ext,
          isMarkdown: false,
          size: info.size,
          mtimeMs: info.mtimeMs,
          binary: true,
          truncated: false,
          content: '',
        }
      }
    }
    const truncated = bytesRead > limitBytes || info.size > limitBytes
    let content = buf.subarray(0, Math.min(bytesRead, limitBytes)).toString('utf8')
    if (truncated) {
      while (content.endsWith('\uFFFD')) content = content.slice(0, -1)
    }
    return {
      path: realTarget,
      name: fileName,
      ext,
      isMarkdown: ext === '.md' || ext === '.mdx',
      ...(imageMediaType ? { isImage: true, mediaType: imageMediaType, rawUrl } : {}),
      size: info.size,
      mtimeMs: info.mtimeMs,
      binary: false,
      truncated,
      content,
    }
  } finally {
    await fh?.close().catch(() => {})
  }
}

function isReviewStageObj(stage) {
  if (!stage || stage.category !== 'started') return false
  return stage.id === 'stg_review' || REVIEW_STAGE_NAME_RE.test(stage.name ?? '')
}

function toDisplayHomePath(absPath) {
  const home = resolvePath(homedir())
  const norm = resolvePath(absPath)
  if (norm === home) return '~'
  if (norm.startsWith(`${home}${sep}`)) {
    return `~/${norm.slice(home.length + 1).split(sep).join('/')}`
  }
  return norm
}

function parseGithubPrDiffTarget(rawPath, rawPrUrl, dshHome) {
  const roGithubRoot = resolvePath(join(dshHome, 'ro', 'github'))
  if (typeof rawPrUrl === 'string' && rawPrUrl.trim()) {
    const info = githubPrDiffInfoForUrl(rawPrUrl.trim(), 'pr')
    if (info) {
      const filePath = join(roGithubRoot, info.host, info.owner, info.repo, 'prs', String(info.number), 'diff.patch')
      return {
        ...info,
        filePath,
        displayPath: info.diffPath,
      }
    }
  }
  if (typeof rawPath !== 'string' || !rawPath.trim()) return null
  const trimmed = rawPath.trim()
  let candidate = trimmed
  const defaultRoPrefix = '~/.dsh/ro/github/'
  if (candidate.startsWith(defaultRoPrefix)) {
    const relPart = candidate.slice(defaultRoPrefix.length)
    const m = GITHUB_RO_DIFF_REL_RE.exec(relPart)
    if (!m) return null
    const [, host, owner, repo, rawNum] = m
    const number = Number.parseInt(rawNum, 10)
    const filePath = join(roGithubRoot, host, owner, repo, 'prs', String(number), 'diff.patch')
    return {
      host,
      owner,
      repo,
      number,
      filePath,
      displayPath: `~/.dsh/ro/github/${host}/${owner}/${repo}/prs/${number}/diff.patch`,
      shortLabel: `${owner}/${repo}#${number}`,
    }
  }
  if (candidate.startsWith('~/')) candidate = `${homedir()}${candidate.slice(1)}`
  if (!isAbsolute(candidate)) return null
  const resolved = resolvePath(candidate)
  if (!isWithinOrEqualDir(roGithubRoot, resolved)) return null
  const rel = relative(roGithubRoot, resolved).split(sep).join('/')
  const m = GITHUB_RO_DIFF_REL_RE.exec(rel)
  if (!m) return null
  const [, host, owner, repo, rawNum] = m
  const number = Number.parseInt(rawNum, 10)
  return {
    host,
    owner,
    repo,
    number,
    filePath: resolved,
    displayPath: `~/.dsh/ro/github/${host}/${owner}/${repo}/prs/${number}/diff.patch`,
    shortLabel: `${owner}/${repo}#${number}`,
  }
}

function summarizeUnifiedPatch(rawText) {
  if (typeof rawText !== 'string' || !rawText) {
    return { fileCount: 0, additions: 0, deletions: 0, binaryCount: 0 }
  }
  const lines = rawText.replace(/\r\n?/g, '\n').split('\n')
  let fileCount = 0
  let additions = 0
  let deletions = 0
  let binaryCount = 0
  let inFile = false
  let inHunk = false
  let currentBinary = false
  let seenGitDiff = false
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (line === '-- ') break
    if (line.startsWith('diff --git ')) {
      seenGitDiff = true
      inFile = true
      inHunk = false
      currentBinary = false
      fileCount += 1
      continue
    }
    if (!seenGitDiff && line.startsWith('--- ') && lines[i + 1]?.startsWith('+++ ')) {
      inFile = true
      inHunk = false
      currentBinary = false
      fileCount += 1
      i += 1
      continue
    }
    if (!inFile) continue
    if (line.startsWith('@@ ')) {
      inHunk = true
      continue
    }
    if (!inHunk) {
      if ((line.startsWith('Binary files ') && line.endsWith(' differ')) || line === 'GIT binary patch') {
        if (!currentBinary) {
          currentBinary = true
          binaryCount += 1
        }
      }
      continue
    }
    if (line.startsWith('+') && !line.startsWith('+++ ')) additions += 1
    else if (line.startsWith('-') && !line.startsWith('--- ')) deletions += 1
  }
  return { fileCount, additions, deletions, binaryCount }
}

function runGitStdoutBounded(cwd, args, { maxBytes = MAX_PATCH_PREVIEW_BYTES, timeoutMs = PATCH_GIT_TIMEOUT_MS, allowExitCodes = null } = {}) {
  return new Promise(resolve => {
    const allowed = allowExitCodes ?? new Set([0])
    let child
    try {
      child = spawn('git', args, { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) {
      resolve({ ok: false, code: -1, stdout: '', stderr: String(error?.message ?? error), truncated: false, bytes: 0 })
      return
    }
    const chunks = []
    const errChunks = []
    let bytes = 0
    let errBytes = 0
    let truncated = false
    let timedOut = false
    let settled = false
    const finish = code => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      const buf = Buffer.concat(chunks)
      const sliceLen = truncated ? Math.min(buf.byteLength, maxBytes) : buf.byteLength
      let stdout = buf.subarray(0, sliceLen).toString('utf8')
      if (truncated) {
        while (stdout.endsWith('\uFFFD')) stdout = stdout.slice(0, -1)
      }
      const stderr = Buffer.concat(errChunks).toString('utf8').trim()
      const ok = !timedOut && (truncated || allowed.has(code))
      resolve({ ok, code: code ?? -1, stdout, stderr, truncated, timedOut, bytes: Buffer.byteLength(stdout, 'utf8') })
    }
    const timer = setTimeout(() => {
      timedOut = true
      try { child.kill('SIGTERM') } catch {}
    }, timeoutMs)
    timer.unref?.()
    child.stdout?.on('data', chunk => {
      if (truncated) return
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
      bytes += buf.byteLength
      if (bytes > maxBytes) {
        const keep = Math.max(0, maxBytes - (bytes - buf.byteLength))
        if (keep > 0) chunks.push(buf.subarray(0, keep))
        truncated = true
        try { child.kill('SIGTERM') } catch {}
        return
      }
      chunks.push(buf)
    })
    child.stderr?.on('data', chunk => {
      if (errBytes >= 4096) return
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
      errBytes += buf.byteLength
      errChunks.push(buf)
    })
    child.on('error', err => {
      errChunks.push(Buffer.from(String(err?.message ?? err), 'utf8'))
      finish(-1)
    })
    child.on('close', code => finish(code))
  })
}

async function untrackedSkipReason(absPath) {
  try {
    const info = await stat(absPath)
    if (!info.isFile()) return 'unavailable'
    if (info.size > MAX_UNTRACKED_FILE_BYTES) return 'size_limit'
    const ext = extname(absPath).toLowerCase()
    if (BINARY_PREVIEW_EXTS.has(ext)) return 'not_text'
    if (info.size === 0) return null
    let fh = null
    try {
      fh = await open(absPath, 'r')
      const probeLen = Math.min(info.size, 4096)
      const buf = Buffer.allocUnsafe(probeLen)
      const { bytesRead } = await fh.read(buf, 0, probeLen, 0)
      for (let i = 0; i < bytesRead; i += 1) {
        if (buf[i] === 0) return 'not_text'
      }
      return null
    } finally {
      await fh?.close().catch(() => {})
    }
  } catch {
    return 'unavailable'
  }
}

async function readDiffOutput(root, args, options) {
  const result = await runGitStdoutBounded(root, args, options)
  if (!result.ok) throw new OpError(result.stderr || 'Could not collect patch', 'diff_failed', 500)
  return result
}

async function diffFileList(root, args) {
  const result = await readDiffOutput(root, args)
  if (result.truncated) throw new OpError('File list exceeds preview limit', 'file_list_too_large', 413)
  return result.stdout.split('\0').filter(Boolean)
}

function normalizeGitRefArg(rawBase) {
  if (rawBase === undefined || rawBase === null || rawBase === '') return ''
  if (typeof rawBase !== 'string') throw new OpError('base ref must be a string', 'invalid_op', 400)
  const trimmed = rawBase.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('-') || trimmed.includes('..') || !SAFE_GIT_REF_RE.test(trimmed)) {
    throw new OpError(`Invalid git base ref "${trimmed}"`, 'invalid_op', 400)
  }
  return trimmed
}

function normalizeDiffModeArg(rawMode) {
  if (rawMode === undefined || rawMode === null || rawMode === '') return 'auto'
  const val = String(rawMode).trim().toLowerCase()
  if (val === 'auto' || val === 'uncommitted' || val === 'branch') return val
  throw new OpError('mode must be "auto", "uncommitted", or "branch"', 'invalid_op', 400)
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildSnapshotPatchDocument({ identifier, taskTitle, mode, branch, headSha, baseRef, patch, coverage, generatedAt }) {
  const iso = new Date(generatedAt || Date.now()).toISOString()
  const refMeta = [branch || null, headSha || null].filter(Boolean).join(' @ ')
  const cleanTitle = String(taskTitle || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120)
  const subject = `[PATCH] ${identifier}${cleanTitle ? ` ${cleanTitle}` : ''} (${mode}${refMeta ? ` · ${refMeta}` : ''})`
  const headers = [
    ...(coverage.partial ? [`# Partial snapshot: ${coverage.covered}/${coverage.total}`] : []),
    'From: DSH Task Board <task-board@local>',
    `Date: ${iso}`,
    `Subject: ${subject}`,
    `X-DSH-Task: ${identifier}`,
    `X-DSH-Mode: ${mode}`,
    ...coverage.missing.map(item => `X-DSH-Missing: ${JSON.stringify(item)}`),
    ...(branch ? [`X-DSH-Branch: ${branch}`] : []),
    ...(headSha ? [`X-DSH-Head: ${headSha}`] : []),
    ...(baseRef ? [`X-DSH-Base: ${baseRef}`] : []),
  ]
  const body = patch.endsWith('\n') ? patch : `${patch}\n`
  return `${headers.join('\n')}\n\n${body}`
}

function cleanModelRoute(raw) {
  if (!raw || typeof raw !== 'object') return null
  const provider = typeof raw.provider === 'string' ? raw.provider.trim() : ''
  const model = typeof raw.model === 'string' ? raw.model.trim() : ''
  if (!provider || !model) return null
  const effort = typeof raw.reasoningEffort === 'string' ? raw.reasoningEffort.trim() : ''
  return { provider, model, ...(effort ? { reasoningEffort: effort } : {}) }
}

function extractLastSessionRoute(events) {
  if (!Array.isArray(events)) return null
  let pending = null
  let lastUsed = null
  let fallback = null
  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue
    if (ev.type === 'model/selection') {
      const sel = cleanModelRoute(ev.data)
      if (sel) pending = sel
    } else if (ev.type === 'request/header') {
      const cfg = cleanModelRoute(ev.data?.header?.config)
      if (cfg) {
        lastUsed = cfg
        if (pending && pending.provider === cfg.provider && pending.model === cfg.model) pending = null
      }
    } else if (ev.type === 'assistant/message') {
      const src = cleanModelRoute(ev.data?.message?.source ?? ev.data?.source)
      if (src) fallback = src
    }
  }
  return pending ?? lastUsed ?? fallback
}

function extractRecentAssistantText(events, maxMessages = 2, maxChars = 2400) {
  if (!Array.isArray(events) || events.length === 0) return ''
  const picked = []
  for (let i = events.length - 1; i >= 0 && picked.length < maxMessages; i -= 1) {
    const ev = events[i]
    if (ev?.type !== 'assistant/message') continue
    const content = ev.data?.message?.content ?? ev.data?.content
    const text = extractTextFromBlocks(content).join('\n\n').trim()
    if (text) picked.unshift(text)
  }
  const combined = picked.join('\n\n---\n\n').trim()
  if (combined.length <= maxChars) return combined
  return `${combined.slice(0, maxChars - 1)}…`
}

function scoreNativeModel(model) {
  const text = `${String(model?.id ?? '').toLowerCase()} ${String(model?.name ?? '').toLowerCase()}`
  if (/flash|mini|lite|haiku/.test(text)) return 3
  if (/sonnet|gpt-5|gpt-6|pro\b|sol\b|astra\b/.test(text)) return 2
  return 1
}

function resolveAsBuiltRoute(ctx, catalog, sessionRoute, configuredRoute = null) {
  const llm = ctx.get?.('llm')
  const registered = typeof llm?.listProviders === 'function'
    ? new Set(llm.listProviders().map(p => p?.id).filter(Boolean))
    : null
  const isAllowedProvider = provider => Boolean(
    provider
    && !provider.startsWith('acp-')
    && (!registered || registered.size === 0 || registered.has(provider)),
  )
  const groups = (Array.isArray(catalog?.groups) ? catalog.groups : []).filter(g => (
    typeof g?.id === 'string'
    && isAllowedProvider(g.id)
    && Array.isArray(g.models)
    && g.models.length > 0
  ))
  const cleanConfigured = cleanModelRoute(configuredRoute)
  if (cleanConfigured && isAllowedProvider(cleanConfigured.provider)) {
    return cleanConfigured
  }
  if (sessionRoute && isAllowedProvider(sessionRoute.provider)) {
    return sessionRoute
  }
  try {
    const defSel = cleanModelRoute(ctx.get?.('agentDefaultModel')?.currentSelection?.())
    if (defSel && isAllowedProvider(defSel.provider)) {
      const matched = groups.length === 0
        || groups.some(g => g.id === defSel.provider && g.models.some(m => m?.id === defSel.model))
      if (matched) return defSel
    }
  } catch {}
  let best = null
  let bestScore = -1
  for (const g of groups) {
    for (const m of g.models) {
      if (!m?.id) continue
      const score = scoreNativeModel(m)
      if (score > bestScore) {
        bestScore = score
        best = { provider: g.id, model: m.id }
      }
    }
  }
  return best
}

async function runGitCommand(cwd, args) {
  try {
    const { stdout } = await execFileAsync('git', args, {
      cwd,
      timeout: GIT_TIMEOUT_MS,
      maxBuffer: 256 * 1024,
      windowsHide: true,
    })
    return typeof stdout === 'string' ? stdout.trim() : ''
  } catch {
    return ''
  }
}

async function collectGitSummary(cwd) {
  if (!cwd) return null
  const check = await runGitCommand(cwd, ['rev-parse', '--is-inside-work-tree'])
  if (check !== 'true') return null
  const [status, diffHead, commits] = await Promise.all([
    runGitCommand(cwd, ['status', '--short']),
    runGitCommand(cwd, ['diff', '--stat', 'HEAD']),
    runGitCommand(cwd, ['log', '-n', '5', '--oneline']),
  ])
  const diffStat = diffHead || await runGitCommand(cwd, ['diff', '--stat'])
  return {
    status: status.slice(0, 1800),
    diffStat: diffStat.slice(0, 1800),
    commits: commits.slice(0, 900),
  }
}

function formatAsBuiltEvidenceMeta(ev) {
  const parts = []
  if (ev?.uri) parts.push(ev.uri)
  const atts = Array.isArray(ev?.attachments) ? ev.attachments : []
  for (const att of atts) {
    if (!att?.ref) continue
    parts.push(att.title ? `${att.kind}:${att.title}` : `${att.kind}:${att.ref}`)
  }
  return parts.length > 0 ? ` (${parts.join(', ')})` : ''
}

function buildFallbackAsBuilt({ stage, git, evidences, notes, assistantText, preferZh }) {
  const lines = []
  if (preferZh) {
    lines.push('未启用自动摘要模型，以下为基于工作区变更与任务记录生成的结构化收尾摘要：')
  } else {
    lines.push('Structured wrap-up generated from workspace changes and task records (LLM unavailable):')
  }
  if (stage?.name) {
    lines.push(preferZh ? `- **当前阶段**：${stage.name}` : `- **Stage**: ${stage.name}`)
  }
  if (git?.diffStat) {
    const statLines = git.diffStat.split('\n').slice(0, 12).map(l => `  ${l}`).join('\n')
    lines.push(preferZh ? `- **变更统计**：\n\`\`\`text\n${statLines}\n\`\`\`` : `- **Diff summary**:\n\`\`\`text\n${statLines}\n\`\`\``)
  } else if (git?.status) {
    const statusLines = git.status.split('\n').slice(0, 12).map(l => `  ${l}`).join('\n')
    lines.push(preferZh ? `- **工作区文件状态**：\n\`\`\`text\n${statusLines}\n\`\`\`` : `- **Working tree status**:\n\`\`\`text\n${statusLines}\n\`\`\``)
  }
  if (git?.commits) {
    const commitItems = git.commits.split('\n').slice(0, 5).map(l => `  - ${l}`).join('\n')
    lines.push(preferZh ? `- **最近提交**：\n${commitItems}` : `- **Recent commits**:\n${commitItems}`)
  }
  if (evidences.length > 0) {
    const evItems = evidences.slice(0, 8).map(ev => (
      `  - \`${ev.kind}\`: ${ev.summary}${formatAsBuiltEvidenceMeta(ev)}`
    )).join('\n')
    lines.push(preferZh ? `- **验证证据**：\n${evItems}` : `- **Verification evidences**:\n${evItems}`)
  }
  if (notes.length > 0) {
    const noteItems = notes.slice(-3).map(n => `  - (${n.author}) ${n.body.replace(/\s+/g, ' ').slice(0, 180)}`).join('\n')
    lines.push(preferZh ? `- **关键备注**：\n${noteItems}` : `- **Key notes**:\n${noteItems}`)
  }
  if (!git?.diffStat && !git?.status && evidences.length === 0 && notes.length === 0 && assistantText) {
    lines.push(preferZh
      ? `- **最近会话结论**：${assistantText.replace(/\s+/g, ' ').slice(0, 320)}`
      : `- **Latest session summary**: ${assistantText.replace(/\s+/g, ' ').slice(0, 320)}`)
  }
  if (lines.length === 1) {
    lines.push(preferZh ? '- 暂无额外变更记录，按原 Spec 推进。' : '- No recorded workspace diffs or deviations from the original plan.')
  }
  const body = lines.join('\n')
  return body.length <= AS_BUILT_MAX_CHARS ? body : `${body.slice(0, AS_BUILT_MAX_CHARS - 1)}…`
}

async function distillAsBuiltWithLlm(ctx, { task, identifier, project, stage, git, evidences, notes, assistantText, sessionRoute, configuredRoute, preferZh }) {
  const llm = ctx.get?.('llm')
  if (!llm || typeof llm.stream !== 'function' || typeof llm.resolveCallConfig !== 'function') return null
  const catalog = await ctx.get?.('modelController')?.catalog?.().catch(() => ({ groups: [] }))
  const route = resolveAsBuiltRoute(ctx, catalog, sessionRoute, configuredRoute)
  if (!route) return null
  if (typeof llm.listProviders === 'function' && !llm.listProviders().some(p => p?.id === route.provider)) {
    return null
  }
  const signal = AbortSignal.timeout(AS_BUILT_TIMEOUT_MS)
  const resolvedRoute = await llm.resolveCallConfig(route, signal)
  const promptLines = [
    preferZh
      ? '请根据以下任务原 Spec、Git 变更、验证证据、备注与关联会话最新结论，生成一段精炼的 Markdown 正文，用于写入「## As-built · Deviations from Plan」小节。'
      : 'Based on the original task Spec, Git diff/status, verification evidences, notes, and latest session summary, write a concise Markdown body for the "## As-built · Deviations from Plan" section.',
    preferZh
      ? '要求：直接输出要点正文（不要输出标题行、不要包裹外层代码块），总长度不超过 1200 字。清晰列出相对原方案的实际偏差与原因；若完全按原方案落地，明确写明「无偏离原方案」并简述最终落地结果与验证状态。'
      : 'Requirements: Output only the concise Markdown body (no heading line, no outer code fence), under 1200 characters. Clearly state concrete deviations from the original plan and why; if implemented as planned, explicitly state "No deviations from plan" and briefly summarize landed outcome and verification.',
    '',
    `Task: [${identifier}] ${task.title}`,
    ...(project ? [`Project: ${project.name}${project.cwd ? ` (${project.cwd})` : ''}`] : []),
    ...(stage ? [`Stage: ${stage.name} (${stage.category})`] : []),
    '',
    'Original Spec:',
    String(task.description ?? '').slice(0, 6000) || '(empty)',
    ...(evidences.length > 0
      ? ['', 'Verification evidences:', ...evidences.map(ev => `- [${ev.kind}] ${ev.summary}${formatAsBuiltEvidenceMeta(ev)}`)]
      : []),
    ...(notes.length > 0
      ? ['', 'Recent notes:', ...notes.slice(-5).map(n => `- (${n.author}) ${n.body.slice(0, 300)}`)]
      : []),
    ...(git?.diffStat ? ['', 'Git diff --stat:', git.diffStat] : []),
    ...(git?.status ? ['', 'Git status --short:', git.status] : []),
    ...(git?.commits ? ['', 'Recent git commits:', git.commits] : []),
    ...(assistantText ? ['', 'Latest assistant summary:', assistantText] : []),
  ]
  const blocks = new Map()
  let finish = null
  for await (const chunk of llm.stream({
    ...resolvedRoute,
    messages: [{ role: 'user', content: [{ type: 'text', text: promptLines.join('\n') }] }],
    purpose: 'task-board-as-built',
    signal,
  })) {
    signal.throwIfAborted?.()
    if (chunk.type === 'text-delta') {
      blocks.set(chunk.index, (blocks.get(chunk.index) ?? '') + chunk.text)
    } else if (chunk.type === 'block-end' && chunk.block?.type === 'text') {
      blocks.set(chunk.index, chunk.block.text)
    } else if (chunk.type === 'finish') {
      finish = chunk.reason
    }
  }
  if (finish?.kind !== 'stop') return null
  let output = [...blocks.entries()].toSorted((a, b) => a[0] - b[0]).map(([, v]) => v).join('\n\n').trim()
  output = /^```(?:markdown|md)\s*\n([\s\S]*?)\n```\s*$/i.exec(output)?.[1]?.trim() || output
  output = output.replace(/^#{1,3}\s+As-built\s*[·\-:]\s*Deviations from Plan[ \t]*(?:\n+|$)/i, '').trim()
  if (!output) return null
  return output.length <= AS_BUILT_MAX_CHARS ? output : `${output.slice(0, AS_BUILT_MAX_CHARS - 1)}…`
}

const SESSION_BIND_ACTIONS = new Set([
  'create_task',
  'link_session',
  'set_session_active_task',
  'commit_generated_draft',
])

function isAcpSession(agent, modelSelection = null) {
  const provider = modelSelection?.provider
    ?? agent?.model?.current?.()?.provider
    ?? agent?.session?.requestHeader?.()?.config?.provider
    ?? ''
  return typeof provider === 'string' && provider.startsWith('acp-')
}

export function apply(ctx) {
  let closed = false
  let tail = Promise.resolve()
  let latestState = null
  const injectedBySession = new Map()
  const pendingPreStepCommits = new Map()
  const pendingMidTurnSync = new Map()
  const mentionCache = new Map()
  const dispatchedMeta = new Map()
  const emittedUnblockKeys = new Map()
  const emittedRoutineDue = new Map()
  let routineDueHydrated = false
  let routineDueChain = Promise.resolve()
  const eventListeners = new Set()

  const emitBoardEvent = (eventName, payload) => {
    try {
      ctx.emit?.(eventName, payload)
    } catch {}
    for (const fn of eventListeners) {
      try {
        fn(eventName, payload)
      } catch {}
    }
  }

  const recordDispatchedMeta = (sid, meta) => {
    if (!sid || !meta) return
    const rawGrantTier = typeof meta.grantTier === 'string' && meta.grantTier.trim() ? meta.grantTier.trim() : null
    const rawAutoDonePolicy = typeof meta.autoDonePolicy === 'string' && meta.autoDonePolicy.trim() ? meta.autoDonePolicy.trim() : null
    const rawMachineId = typeof meta.targetMachineId === 'string' && meta.targetMachineId.trim() ? meta.targetMachineId.trim() : null
    dispatchedMeta.delete(sid)
    dispatchedMeta.set(sid, {
      dispatchedBy: typeof meta.dispatchedBy === 'string' ? meta.dispatchedBy : null,
      deskId: typeof meta.deskId === 'string' && meta.deskId.trim() ? meta.deskId.trim() : null,
      dispatchDepth: Number.isInteger(meta.dispatchDepth) && meta.dispatchDepth >= 0 ? meta.dispatchDepth : 0,
      watch: meta.watch === 'notify' ? 'notify' : 'inbox',
      taskId: typeof meta.taskId === 'string' ? meta.taskId : null,
      ...(rawGrantTier ? { grantTier: rawGrantTier } : {}),
      ...(rawAutoDonePolicy ? { autoDonePolicy: rawAutoDonePolicy } : {}),
      ...(rawMachineId ? { targetMachineId: rawMachineId } : {}),
      ...(Array.isArray(meta.targetMachineTags) && meta.targetMachineTags.length ? { targetMachineTags: meta.targetMachineTags } : {}),
      ...(meta.machineSelector ? { machineSelector: meta.machineSelector } : {}),
      createdAt: meta.createdAt != null && meta.createdAt !== '' && typeof meta.createdAt !== 'boolean' && Number.isFinite(Number(meta.createdAt)) && Number(meta.createdAt) > 0 ? Number(meta.createdAt) : Date.now(),
    })
    while (dispatchedMeta.size > MAX_INJECTED_ENTRIES) {
      const oldest = dispatchedMeta.keys().next().value
      if (oldest === undefined) break
      dispatchedMeta.delete(oldest)
    }
  }

  const computeIdleTasks = (state, runtimeSnap) => {
    if (!state) return []
    const stageById = new Map((state.stages ?? []).map(s => [s.id, s]))
    const idle = []
    for (const task of state.tasks ?? []) {
      const stage = stageById.get(task.statusId)
      if (!stage || stage.category !== 'started') continue
      const rt = selectTaskRuntime(task, runtimeSnap)
      if (rt?.state !== 'running' && rt?.state !== 'needs_attention' && rt?.state !== 'ready') {
        idle.push({
          taskId: task.id,
          identifier: taskIdentifier(state, task),
          projectId: task.projectId,
          title: task.title,
          stage: stage.name,
          updatedAt: task.updatedAt,
          sessionIds: task.sessionIds ?? [],
        })
      }
    }
    return idle
  }

  const customDshHome = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  const ephemeralHome = !customDshHome && Boolean(process.env.NODE_TEST_CONTEXT)
    ? join(tmpdir(), `dsh-task-board-test-${randomUUID()}`)
    : null
  const dshHome = ephemeralHome || getDshHomeDir()
  const routineDueFile = join(dshHome, 'ro', 'board', 'routine-due-emitted.json')
  const bus = ephemeralHome ? null : attachDshFsHostRuntime(ctx)

  const resolveLiveSessionCwd = sid => {
    if (!sid) return null
    const session = ctx.get?.('agents')?.get?.(sid)?.session ?? ctx.get?.('sessions')?.get?.(sid) ?? null
    if (!session) return null
    return normalizeCwd(ctx.workingDirectory?.get?.(session) ?? session?.header?.cwd ?? '')
  }

  const buildRuntimeSnapshot = (state, sessionIds = null) => {
    const snap = sessionIds !== null
      ? runtime.snapshotFor(sessionIds)
      : runtime.snapshotAll(state ? collectRuntimeSessionIds(state) : [])
    if (!state) return snap
    for (const [sid, entry] of Object.entries(snap)) {
      const meta = dispatchedMeta.get(sid)
      if (meta) {
        entry.dispatchedBy = meta.dispatchedBy
        entry.deskId = meta.deskId ?? null
        entry.dispatchDepth = meta.dispatchDepth
        entry.watch = meta.watch
        entry.audience = entry.state === 'needs_attention'
          ? 'owner'
          : (meta.dispatchedBy === 'chief-of-staff' && entry.state === 'ready' ? 'coordinator_only' : 'owner')
      }
      const staleInfo = getSessionStaleStatus(state, sid)
      if (!staleInfo) continue
      const project = state.projects.find(p => p.id === staleInfo.projectId) ?? null
      const cwd = resolveLiveSessionCwd(sid) ?? project?.cwd ?? null
      const taskPath = join(fsStore.tasksDir, `${staleInfo.identifier}.md`)
      entry.binding = {
        taskId: staleInfo.taskId,
        identifier: staleInfo.identifier,
        taskPath,
        cwd,
        specRev: staleInfo.specRev,
        publishedSpecRev: staleInfo.publishedSpecRev,
        boundSpecRev: staleInfo.boundSpecRev,
        stale: staleInfo.stale,
        staleGate: staleInfo.staleGate,
        warnEmitted: staleInfo.warnEmitted,
      }
    }
    return snap
  }

  const readState = async () => {
    await tail
    const domain = await ready
    const cur = fsStore.withReservedNumbers(domain.global.get())
    latestState = cur
    return cur
  }

  const mutate = (fn, opts = {}) => {
    const task = tail.then(async () => {
      if (closed) throw new OpError('Task board is unloading', 'unloading', 503)
      const domain = await ready
      const rawCurrent = domain.global.get()
      const current = fsStore.withReservedNumbers(rawCurrent)
      latestState = current
      const outcome = await fn(current)
      if (!outcome) return { state: current, result: {} }
      const next = outcome.state ?? current
      if (next !== current) {
        await fsStore.persistState(domain, rawCurrent, next, opts)
        latestState = next
        if (opts.flushRuntime) {
          await fsStore.writeRuntimeSnapshot(buildRuntimeSnapshot(next)).catch(() => {})
        } else {
          fsStore.scheduleRuntimeExport(() => buildRuntimeSnapshot(latestState))
        }
        fsStore.emitChange(next.rev, opts.changePath)
        if (emittedUnblockKeys.size > 0) {
          const nextTasksById = new Map(next.tasks.map(t => [t.id, t]))
          const nextStagesById = new Map(next.stages.map(s => [s.id, s]))
          const nextDepIndexes = buildDependencyIndexes(next)
          for (const taskId of Array.from(emittedUnblockKeys.keys())) {
            const liveTask = nextTasksById.get(taskId)
            const liveStage = liveTask ? nextStagesById.get(liveTask.statusId) : null
            if (!liveTask || liveStage?.category !== 'unstarted') {
              emittedUnblockKeys.delete(taskId)
              continue
            }
            const depState = getTaskDependencyState(next, liveTask, nextDepIndexes)
            if (depState.isBlockedByDeps || depState.dependsOn.length === 0) {
              emittedUnblockKeys.delete(taskId)
            }
          }
        }
        const newlyUnblocked = findNewlyUnblockedTasks(current, next)
        if (newlyUnblocked.length > 0) {
          const ts = Date.now()
          for (const item of newlyUnblocked) {
            if (emittedUnblockKeys.get(item.taskId) === item.depsHash) continue
            emittedUnblockKeys.delete(item.taskId)
            emittedUnblockKeys.set(item.taskId, item.depsHash)
            while (emittedUnblockKeys.size > MAX_INJECTED_ENTRIES) {
              const oldest = emittedUnblockKeys.keys().next().value
              if (oldest === undefined) break
              emittedUnblockKeys.delete(oldest)
            }
            emitBoardEvent('task-board/task-unblocked', {
              taskId: item.taskId,
              identifier: item.identifier,
              title: item.title,
              projectId: item.projectId,
              dependsOn: item.dependsOn,
              completedBy: item.completedBy,
              dependsOnDetails: item.dependsOnDetails,
              depsHash: item.depsHash,
              dedupeKey: `unblocked:${item.taskId}:${item.depsHash}`,
              ts,
            })
          }
        }
      }
      return { state: next, result: outcome.result ?? {} }
    })
    tail = task.catch(() => {})
    return task
  }

  const fsStore = createBoardFsStore({
    dshHome,
    bus,
    readState,
    mutateState: mutate,
    logger: ctx.logger,
  })

  let registeredRoot = fsStore.root
  const registerBoardMount = rootDir => bus?.registerMount({
    id: 'board',
    plugin: 'dsh-task-board',
    scope: 'global-rw',
    root: rootDir,
    mode: 'rw',
    schemaFile: join(rootDir, '_SCHEMA.md'),
    summary: 'Kanban tasks, routines, projects, stages, labels, settings, notes (tasks/*.md, routines/*.md, schema/*.yaml)',
    validateWrite: input => fsStore.validateWrite(input),
    commitWrite: input => fsStore.commitWrite(input),
    restore: async files => {
      await ready
      return fsStore.restoreFromBackup(files)
    },
  }) ?? null
  let unregisterMount = registerBoardMount(registeredRoot)

  const ready = openDomain(ctx).then(async domain => {
    if (closed) return domain
    try {
      const initInfo = await fsStore.initialize(domain)
      latestState = initInfo.state
      if (!closed) {
        if (initInfo.canonicalRoot !== registeredRoot) {
          unregisterMount?.()
          registeredRoot = initInfo.canonicalRoot
          unregisterMount = registerBoardMount(registeredRoot)
        }
        void fsStore.writeRuntimeSnapshot(buildRuntimeSnapshot(initInfo.state))
        void runtime.hydrateSessions(collectOpenRuntimeSessionIds(initInfo.state)).then(changed => {
          if (changed && !closed && latestState) {
            void fsStore.writeRuntimeSnapshot(buildRuntimeSnapshot(latestState))
          }
        })
      }
    } catch (error) {
      ctx.logger?.warn?.(`task-board: DSH-FS init failed: ${error?.message ?? error}`)
    }
    return domain
  })
  ready.catch(error => ctx.logger?.warn?.(`task-board: cannot open storage: ${error?.message ?? error}`))

  const hydrateRoutineDueLedger = async () => {
    if (routineDueHydrated || closed) return
    try {
      const raw = await readFile(routineDueFile, 'utf8')
      if (closed) return
      const parsed = JSON.parse(raw)
      const entries = parsed && typeof parsed === 'object' && parsed.entries && typeof parsed.entries === 'object'
        ? parsed.entries
        : null
      if (entries) {
        for (const [routineId, item] of Object.entries(entries)) {
          if (typeof routineId !== 'string' || !routineId.trim()) continue
          if (!item || typeof item !== 'object') continue
          const dueWindow = typeof item.dueWindow === 'string' && item.dueWindow.trim() ? item.dueWindow.trim() : ''
          if (!dueWindow) continue
          const emittedAt = typeof item.emittedAt === 'number' && Number.isFinite(item.emittedAt) ? item.emittedAt : 0
          emittedRoutineDue.set(routineId, { dueWindow, emittedAt })
          if (emittedRoutineDue.size >= MAX_ROUTINES) break
        }
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        ctx.logger?.warn?.(`task-board: failed to read routine-due ledger: ${error?.message ?? error}`)
      }
    }
    if (!closed) routineDueHydrated = true
  }

  const persistRoutineDueLedger = async () => {
    if (closed) return
    const entries = {}
    for (const [routineId, item] of emittedRoutineDue.entries()) {
      entries[routineId] = { dueWindow: item.dueWindow, emittedAt: item.emittedAt }
    }
    const text = `${JSON.stringify({ version: 1, updatedAt: Date.now(), entries }, null, 2)}\n`
    await writeFileAtomic(routineDueFile, text, { readOnly: true, skipIfUnchanged: true })
  }

  const checkDueRoutines = (opts = {}) => {
    const run = routineDueChain.then(async () => {
      if (closed) return { due: [], emitted: [] }
      await ready
      if (closed) return { due: [], emitted: [] }
      await hydrateRoutineDueLedger()
      if (closed) return { due: [], emitted: [] }
      const state = await readState()
      if (closed || !state) return { due: [], emitted: [] }
      const nowMs = typeof opts?.now === 'number' && Number.isFinite(opts.now) ? opts.now : Date.now()
      const activeCadenceIds = new Set(
        (state.routines ?? [])
          .filter(r => typeof r?.cadenceDays === 'number' && Number.isFinite(r.cadenceDays) && r.cadenceDays > 0)
          .map(r => r.id),
      )
      let dirty = false
      for (const routineId of Array.from(emittedRoutineDue.keys())) {
        if (!activeCadenceIds.has(routineId)) {
          emittedRoutineDue.delete(routineId)
          dirty = true
        }
      }
      const due = computeDueRoutines(state, nowMs)
      const toEmit = []
      for (const item of due) {
        const prev = emittedRoutineDue.get(item.routineId)
        if (prev && prev.dueWindow === item.dueWindow) continue
        emittedRoutineDue.delete(item.routineId)
        emittedRoutineDue.set(item.routineId, { dueWindow: item.dueWindow, emittedAt: nowMs })
        dirty = true
        toEmit.push({
          routineId: item.routineId,
          title: item.title,
          projectId: item.projectId,
          cadenceDays: item.cadenceDays,
          schedule: item.schedule,
          lastRunAt: item.lastRunAt,
          nextRunAt: item.nextRunAt,
          overdueMs: item.overdueMs,
          dueWindow: item.dueWindow,
          dueKey: item.dueKey,
          dedupeKey: `routine-due:${item.dueKey}`,
          useWorktree: item.useWorktree,
          modelSelection: item.modelSelection,
          ts: nowMs,
        })
      }
      while (emittedRoutineDue.size > MAX_ROUTINES) {
        const oldest = emittedRoutineDue.keys().next().value
        if (oldest === undefined) break
        emittedRoutineDue.delete(oldest)
        dirty = true
      }
      if (dirty && !closed) {
        await persistRoutineDueLedger().catch(error => {
          ctx.logger?.warn?.(`task-board: failed to persist routine-due ledger: ${error?.message ?? error}`)
        })
      }
      if (closed) return { due, emitted: [] }
      for (const payload of toEmit) {
        emitBoardEvent('task-board/routine-due', payload)
      }
      return { due, emitted: toEmit }
    })
    routineDueChain = run.catch(() => {})
    return run
  }

  ctx.effect(() => async () => {
    closed = true
    unregisterMount?.()
    unregisterMount = null
    injectedBySession.clear()
    pendingPreStepCommits.clear()
    pendingMidTurnSync.clear()
    mentionCache.clear()
    emittedUnblockKeys.clear()
    await tail
    await routineDueChain
    emittedRoutineDue.clear()
    await fsStore.dispose()
    const domain = await ready.catch(() => null)
    await domain?.close()
    if (ephemeralHome) {
      await rm(ephemeralHome, { recursive: true, force: true }).catch(() => {})
    }
  }, 'task-board: storage domain')

  const isLiveSessionRunning = sid => {
    if (!sid) return false
    const live = ctx.get?.('agents')?.get?.(sid)
    return live?.status === 'running'
  }

  const prunePendingMidTurnSync = state => {
    if (!state || pendingMidTurnSync.size === 0) return
    for (const [sid, entry] of pendingMidTurnSync.entries()) {
      const activeId = state.sessionLinks?.[sid]?.activeTaskId ?? null
      if (!activeId || activeId !== entry.taskId || !state.tasks.some(t => t.id === activeId)) {
        pendingMidTurnSync.delete(sid)
      }
    }
  }

  const scheduleMidTurnSyncIfNeeded = (state, sessionId, prevActiveId, op, opCtx = {}) => {
    prunePendingMidTurnSync(state)
    if (!sessionId || opCtx.author === 'agent') return
    const nextActiveId = state.sessionLinks?.[sessionId]?.activeTaskId ?? null
    if (!nextActiveId) {
      pendingMidTurnSync.delete(sessionId)
      return
    }
    const isNewBind = nextActiveId !== prevActiveId
    const isGeneratedSubtaskAdd = op?.action === 'commit_generated_draft'
      && op?.kind === 'update'
      && Array.isArray(op?.newSubtasks)
      && op.newSubtasks.length > 0
    if (!isNewBind && !isGeneratedSubtaskAdd) return
    const live = ctx.get?.('agents')?.get?.(sessionId)
    if (!live || live.status !== 'running' || !isAcpSession(live)) return
    const activeTask = state.tasks.find(t => t.id === nextActiveId)
    if (!activeTask || !needsActiveSync(state, activeTask)) {
      pendingMidTurnSync.delete(sessionId)
      return
    }
    const prevInjected = injectedBySession.get(sessionId)
    const curFingerprint = taskContextFingerprint(state, activeTask)
    if (prevInjected && prevInjected.taskId === activeTask.id && prevInjected.fingerprint === curFingerprint) return
    pendingMidTurnSync.delete(sessionId)
    pendingMidTurnSync.set(sessionId, {
      taskId: activeTask.id,
      mode: isNewBind ? 'bound' : 'subtasks',
      createdAt: Date.now(),
    })
    while (pendingMidTurnSync.size > MAX_INJECTED_ENTRIES) {
      const oldest = pendingMidTurnSync.keys().next().value
      if (oldest === undefined) break
      pendingMidTurnSync.delete(oldest)
    }
  }

  const runOp = async (op, opCtx = {}, mutateOpts = {}) => {
    const targetSid = typeof op?.sessionId === 'string' && op.sessionId.trim()
      ? op.sessionId.trim()
      : (typeof opCtx?.sessionId === 'string' && opCtx.sessionId.trim() ? opCtx.sessionId.trim() : '')
    if (targetSid && SESSION_BIND_ACTIONS.has(op?.action) && !op.sessionTitle && !opCtx.sessionTitle) {
      const session = ctx.get?.('agents')?.get?.(targetSid)?.session ?? ctx.get?.('sessions')?.get?.(targetSid)
      let title = session?.displayTitle || session?.title || session?.header?.title
      if (!title) {
        try {
          title = (await ctx.get?.('sessionQuery')?.readTitle?.(targetSid))?.title
        } catch { }
      }
      if (typeof title === 'string' && title.trim()) {
        if (targetSid === opCtx.sessionId) opCtx = { ...opCtx, sessionTitle: title.trim() }
        else op = { ...op, sessionTitle: title.trim() }
      }
    }
    let prevActiveId = null
    const outcome = await mutate(current => {
      prevActiveId = targetSid ? (current.sessionLinks?.[targetSid]?.activeTaskId ?? null) : null
      mutateOpts.captureBefore?.(current)
      let step = applyOp(current, op, opCtx)
      const nextActiveId = targetSid ? (step.state.sessionLinks?.[targetSid]?.activeTaskId ?? null) : null
      if (
        targetSid
        && nextActiveId
        && nextActiveId !== prevActiveId
        && SESSION_BIND_ACTIONS.has(op?.action)
        && opCtx.author !== 'agent'
        && isLiveSessionRunning(targetSid)
      ) {
        const boundTask = step.state.tasks.find(t => t.id === nextActiveId)
        const boundStage = boundTask ? step.state.stages.find(s => s.id === boundTask.statusId) : null
        const boundWaiting = boundTask ? waitingStageForProject(step.state, boundTask.projectId) : null
        if (boundStage?.category === 'unstarted' || (boundWaiting && boundStage?.id === boundWaiting.id)) {
          const started = firstStartedStage(step.state, boundTask.projectId)
          if (started && started.id !== boundTask.statusId) {
            const moved = applyOp(step.state, { action: 'move_task', taskId: boundTask.id, statusId: started.id })
            const nextResult = step.result?.task?.id === boundTask.id
              ? { ...step.result, task: moved.result.task }
              : step.result
            step = { state: moved.state, result: nextResult }
          }
        }
      }
      return step
    }, mutateOpts)
    scheduleMidTurnSyncIfNeeded(outcome.state, targetSid, prevActiveId, op, opCtx)
    if (op?.action === 'run_routine' && outcome.result?.autoStart && outcome.result?.task?.id) {
      const { autoStart: autoStartPlan, ...baseResult } = outcome.result
      const { modelSelection, ...restStart } = autoStartPlan
      if (closed) {
        return {
          state: outcome.state,
          result: {
            ...baseResult,
            autoStarted: false,
            useWorktree: autoStartPlan.useWorktree,
            worktreeCreated: false,
            modelSelection: modelSelection ?? null,
            mode: autoStartPlan.mode,
            autoStartError: { code: 'unloading', message: 'Task board is unloading' },
          },
        }
      }
      try {
        const started = await startTaskSession({
          taskId: baseResult.task.id,
          ...restStart,
          ...(modelSelection ? { modelSelection } : {}),
        })
        const startedTask = resolveTask(started.state, baseResult.task.id) ?? baseResult.task
        return {
          state: started.state,
          result: {
            ...baseResult,
            task: startedTask,
            autoStarted: true,
            sessionId: started.sessionId,
            cwd: started.cwd,
            useWorktree: started.worktreeCreated,
            worktreeCreated: started.worktreeCreated,
            ...(started.baseRef ? { baseRef: started.baseRef } : {}),
            modelSelection: started.modelSelection,
            roleId: started.roleId,
            mode: autoStartPlan.mode,
            sentImages: started.sentImages,
            imagesFallback: started.imagesFallback,
          },
        }
      } catch (startError) {
        ctx.logger?.warn?.(`task-board: run_routine autoStart failed for ${baseResult.identifier ?? baseResult.task.id}: ${startError?.message ?? startError}`)
        const fallbackState = await readState().catch(() => outcome.state)
        const fallbackTask = resolveTask(fallbackState, baseResult.task.id) ?? baseResult.task
        return {
          state: fallbackState,
          result: {
            ...baseResult,
            task: fallbackTask,
            autoStarted: false,
            useWorktree: autoStartPlan.useWorktree,
            worktreeCreated: false,
            modelSelection: modelSelection ?? null,
            mode: autoStartPlan.mode,
            autoStartError: {
              code: startError instanceof OpError ? startError.code : 'auto_start_failed',
              message: startError?.message ?? String(startError),
              ...(startError?.details?.stagePreserved ? { stagePreserved: true } : {}),
            },
          },
        }
      }
    }
    return outcome
  }

  const beforeTurnReady = (sessionId, live, onSkipOrFail) => {
    const pending = pendingMidTurnSync.get(sessionId)
    if (!pending) return false
    pendingMidTurnSync.delete(sessionId)
    if (!live || typeof live.followup !== 'function' || !isAcpSession(live)) return false
    const state = latestState
    if (!state) return false
    const activeTaskId = state.sessionLinks?.[sessionId]?.activeTaskId ?? null
    if (!activeTaskId || activeTaskId !== pending.taskId) return false
    const activeTask = state.tasks.find(t => t.id === activeTaskId)
    if (!activeTask || !needsActiveSync(state, activeTask)) return false
    const prevInjected = injectedBySession.get(sessionId)
    const curFingerprint = taskContextFingerprint(state, activeTask)
    if (prevInjected && prevInjected.taskId === activeTask.id && prevInjected.fingerprint === curFingerprint) return false
    const endSeq = live.session?.seq
    const deliver = () => {
      if (closed) return
      const currentLive = ctx.get?.('agents')?.get?.(sessionId)
      if (!currentLive || currentLive !== live || typeof currentLive.followup !== 'function' || !isAcpSession(currentLive)) {
        onSkipOrFail?.()
        return
      }
      if (currentLive.status === 'running' || hasPendingInbox(currentLive)) return
      if (endSeq !== undefined && currentLive.session?.seq !== endSeq) {
        onSkipOrFail?.()
        return
      }
      const curState = latestState
      if (!curState) {
        onSkipOrFail?.()
        return
      }
      const curActiveId = curState.sessionLinks?.[sessionId]?.activeTaskId ?? null
      if (!curActiveId || curActiveId !== pending.taskId) {
        onSkipOrFail?.()
        return
      }
      const curTask = curState.tasks.find(t => t.id === curActiveId)
      if (!curTask || !needsActiveSync(curState, curTask)) {
        onSkipOrFail?.()
        return
      }
      const latestInjected = injectedBySession.get(sessionId)
      const latestFingerprint = taskContextFingerprint(curState, curTask)
      if (latestInjected && latestInjected.taskId === curTask.id && latestInjected.fingerprint === latestFingerprint) {
        onSkipOrFail?.()
        return
      }
      const text = formatMidTurnBindSyncNotice(curState, curTask, { tasksDir: fsStore.tasksDir, mode: pending.mode })
      if (!text) {
        onSkipOrFail?.()
        return
      }
      const ident = taskIdentifier(curState, curTask)
      try {
        currentLive.followup(deepFreeze({
          id: randomUUID(),
          role: 'user',
          content: [{ type: 'text', text }],
          source: {
            kind: SOURCE_KIND,
            form: 'notice',
            summary: `Sync bound task [${ident}]`,
          },
        }))
        rememberInjected(sessionId, curState, curTask)
      } catch (error) {
        ctx.logger?.warn?.(`task-board: mid-turn sync followup failed for ${sessionId}: ${error?.message ?? error}`)
        onSkipOrFail?.()
      }
    }
    const waitIdle = typeof live.whenIdle === 'function'
      ? Promise.resolve().then(() => live.whenIdle())
      : Promise.resolve()
    void waitIdle.then(deliver, error => {
      ctx.logger?.warn?.(`task-board: mid-turn sync wait failed for ${sessionId}: ${error?.message ?? error}`)
      onSkipOrFail?.()
    })
    return true
  }

  const handleTurnStart = async sessionId => {
    try {
      await mutate(current => {
        const updates = []
        const activeTaskId = current.sessionLinks?.[sessionId]?.activeTaskId ?? null
        for (const task of current.tasks) {
          if (!task.sessionIds.includes(sessionId) && activeTaskId !== task.id) continue
          const currentStage = current.stages.find(s => s.id === task.statusId)
          if (!currentStage || isClosedCategory(currentStage.category)) continue
          const started = firstStartedStage(current, task.projectId)
          if (!started || task.statusId === started.id) continue
          const waiting = waitingStageForProject(current, task.projectId)
          if (currentStage.category === 'unstarted' || (waiting && task.statusId === waiting.id)) {
            updates.push({ taskId: task.id, statusId: started.id })
          }
        }
        if (updates.length === 0) return { state: current, result: { moved: 0 } }
        return applyOp(current, { action: 'bulk_update', items: updates.slice(0, MAX_BULK_ITEMS) })
      })
    } catch (error) {
      ctx.logger?.warn?.(`task-board: auto-move on turn start failed: ${error?.message ?? error}`)
    }
  }

  const handleTurnReady = async sessionId => {
    const dispatchMeta = dispatchedMeta.get(sessionId)
    if (dispatchMeta?.dispatchedBy === 'chief-of-staff' && dispatchMeta.autoDonePolicy === 'auto') {
      return
    }
    try {
      let movedToReviewIds = []
      let shouldAutoSnapshot = false
      await mutate(current => {
        const mode = resolveTurnEndMove(current.settings)
        if (mode === 'off') {
          return { state: current, result: { moved: 0 } }
        }
        const updates = []
        const activeTaskId = current.sessionLinks?.[sessionId]?.activeTaskId ?? null
        for (const task of current.tasks) {
          if (!task.sessionIds.includes(sessionId) && activeTaskId !== task.id) continue
          if (task.primarySessionId && task.primarySessionId !== sessionId && task.sessionIds.includes(task.primarySessionId)) continue
          const currentStage = current.stages.find(s => s.id === task.statusId)
          if (!currentStage || isClosedCategory(currentStage.category)) continue
          const started = firstStartedStage(current, task.projectId)
          const target = mode === 'waiting'
            ? waitingStageForProject(current, task.projectId)
            : reviewStageForProject(current, task.projectId)
          if (!started || !target) continue
          if (task.statusId !== started.id || task.statusId === target.id) continue
          updates.push({ taskId: task.id, statusId: target.id })
        }
        if (updates.length === 0) return { state: current, result: { moved: 0 } }
        if (mode === 'review' && current.settings?.snapshotPatchOnReview === true) {
          shouldAutoSnapshot = true
          movedToReviewIds = updates.map(u => u.taskId)
        }
        return applyOp(current, { action: 'bulk_update', items: updates.slice(0, MAX_BULK_ITEMS) })
      })
      if (shouldAutoSnapshot && movedToReviewIds.length > 0) {
        for (const tid of movedToReviewIds) {
          await createPatchSnapshot({ taskId: tid, mode: 'auto', sessionId, skipIfEmpty: true }).catch(err => {
            ctx.logger?.warn?.(`task-board: auto-snapshot on turn end failed for ${tid}: ${err?.message ?? err}`)
          })
        }
      }
    } catch (error) {
      ctx.logger?.warn?.(`task-board: auto-move on turn end failed: ${error?.message ?? error}`)
    }
  }

  const handleTurnAttention = async (sessionId, reason) => {
    try {
      const abnormal = ABNORMAL_ATTENTION_REASONS.has(reason)
      await mutate(current => {
        if (!abnormal && resolveTurnEndMove(current.settings) === 'off') {
          return { state: current, result: { moved: 0 } }
        }
        const updates = []
        const activeTaskId = current.sessionLinks?.[sessionId]?.activeTaskId ?? null
        for (const task of current.tasks) {
          if (!task.sessionIds.includes(sessionId) && activeTaskId !== task.id) continue
          if (task.primarySessionId && task.primarySessionId !== sessionId && task.sessionIds.includes(task.primarySessionId)) continue
          const currentStage = current.stages.find(s => s.id === task.statusId)
          if (!currentStage || isClosedCategory(currentStage.category)) continue
          const started = firstStartedStage(current, task.projectId)
          const waiting = waitingStageForProject(current, task.projectId)
          if (!started || !waiting) continue
          if (task.statusId !== started.id || task.statusId === waiting.id) continue
          updates.push({ taskId: task.id, statusId: waiting.id })
        }
        if (updates.length === 0) return { state: current, result: { moved: 0 } }
        return applyOp(current, { action: 'bulk_update', items: updates.slice(0, MAX_BULK_ITEMS) })
      })
    } catch (error) {
      ctx.logger?.warn?.(`task-board: auto-move on turn attention failed: ${error?.message ?? error}`)
    }
  }

  let runtimeNotifyTimer = null
  const isLinkedSession = (state, sid) => {
    if (!state || !sid) return false
    if (state.sessionLinks?.[sid]?.activeTaskId) return true
    for (const task of state.tasks ?? []) {
      if (task.sessionIds?.includes(sid)) return true
    }
    return false
  }
  const scheduleRuntimeNotify = sid => {
    if (closed || !isLinkedSession(latestState, sid)) return
    if (runtimeNotifyTimer) clearTimeout(runtimeNotifyTimer)
    runtimeNotifyTimer = setTimeout(() => {
      runtimeNotifyTimer = null
      if (!closed) fsStore.emitChange(latestState?.rev ?? 0, 'runtime')
    }, 80)
    runtimeNotifyTimer.unref?.()
  }

  const runtime = createRuntimeTracker(ctx, {
    beforeTurnReady,
    onTurnStart: handleTurnStart,
    onTurnReady: handleTurnReady,
    onTurnAttention: handleTurnAttention,
    onStateChange: (sid, prev, next, friction) => {
      const state = latestState
      const meta = dispatchedMeta.get(sid) ?? null
      const activeTaskId = state?.sessionLinks?.[sid]?.activeTaskId ?? meta?.taskId ?? null
      const task = activeTaskId && state
        ? (state.tasks.find(t => t.id === activeTaskId) ?? null)
        : (state?.tasks?.find(t => t.sessionIds?.includes(sid)) ?? null)
      if (!task && !meta) return
      const identifier = task && state ? taskIdentifier(state, task) : null
      const stage = task && state?.stages ? (state.stages.find(s => s.id === task.statusId) ?? null) : null
      const stageCategory = stage?.category ?? null
      const isDispatched = Boolean(meta?.dispatchedBy)
      const audience = next.state === 'needs_attention'
        ? 'owner'
        : (meta?.dispatchedBy === 'chief-of-staff' && next.state === 'ready' ? 'coordinator_only' : 'owner')
      const payload = {
        taskId: task?.id ?? meta?.taskId ?? null,
        identifier,
        title: task?.title ?? null,
        projectId: task?.projectId ?? null,
        stageId: task?.statusId ?? null,
        stageCategory,
        taskRev: typeof task?.version === 'number' && Number.isInteger(task.version) ? task.version : null,
        noteCount: Array.isArray(task?.notes) ? task.notes.length : 0,
        evidenceCount: Array.isArray(task?.evidences) ? task.evidences.length : 0,
        taskUpdatedAt: typeof task?.updatedAt === 'number' && Number.isFinite(task.updatedAt) ? task.updatedAt : null,
        isDispatched,
        sessionId: sid,
        prev: prev ? { state: prev.state, reason: prev.reason ?? null } : null,
        next: { state: next.state, reason: next.reason ?? null, detail: next.detail ?? null },
        audience,
        attentionReason: next.reason ?? null,
        detail: next.detail ?? null,
        frictionSignals: friction,
        diagnostics: runtime.diagnosticsOf(sid),
        dispatchedBy: meta?.dispatchedBy ?? null,
        deskId: meta?.deskId ?? null,
        dispatchDepth: meta?.dispatchDepth ?? 0,
        watch: meta?.watch ?? 'inbox',
        ts: Date.now(),
      }
      emitBoardEvent('task-board/session-state-changed', payload)
      if (next.state === 'ready' || (next.state === 'needs_attention' && ABNORMAL_ATTENTION_REASONS.has(next.reason))) {
        emitBoardEvent('task-board/task-completed', {
          taskId: payload.taskId,
          identifier: payload.identifier,
          title: payload.title,
          projectId: payload.projectId,
          stageId: payload.stageId,
          stageCategory: payload.stageCategory,
          taskRev: payload.taskRev,
          noteCount: payload.noteCount,
          evidenceCount: payload.evidenceCount,
          taskUpdatedAt: payload.taskUpdatedAt,
          isDispatched: payload.isDispatched,
          sessionId: sid,
          outcome: next.state === 'ready' ? 'ready' : (next.reason ?? 'attention'),
          dispatchedBy: payload.dispatchedBy,
          deskId: payload.deskId,
          frictionSignals: friction,
          ts: payload.ts,
        })
      }
    },
    onChange: sid => {
      fsStore.scheduleRuntimeExport(() => buildRuntimeSnapshot(latestState))
      scheduleRuntimeNotify(sid)
    },
  })
  const lifecycle = attachSessionLifecycleBus(ctx)
  lifecycle.on('agent/disposed', ({ sessionId, reapingToCold }) => {
    if (sessionId && !reapingToCold) pendingMidTurnSync.delete(sessionId)
  })
  lifecycle.on('session/archived', ({ sessionIds }) => {
    for (const sid of sessionIds) {
      pendingMidTurnSync.delete(sid)
      injectedBySession.delete(sid)
      pendingPreStepCommits.delete(sid)
      dispatchedMeta.delete(sid)
    }
  })
  ctx.effect(() => () => {
    if (runtimeNotifyTimer) {
      clearTimeout(runtimeNotifyTimer)
      runtimeNotifyTimer = null
    }
    lifecycle.dispose()
    runtime.dispose()
  }, 'task-board: runtime tracker')

  ctx.effect(() => {
    const timer = setInterval(() => {
      void mutate(current => {
        const pruned = pruneState(current)
        if (pruned === current) return { state: current, result: {} }
        return { state: { ...pruned, rev: current.rev + 1 }, result: {} }
      }).catch(() => {})
    }, PRUNE_INTERVAL_MS)
    timer.unref?.()
    return () => clearInterval(timer)
  }, 'task-board: periodic prune')

  ctx.effect(() => {
    const initialTimer = setTimeout(() => {
      if (closed) return
      void checkDueRoutines().catch(err => {
        ctx.logger?.warn?.(`task-board: routine due check failed: ${err?.message ?? err}`)
      })
    }, ROUTINE_DUE_INITIAL_DELAY_MS)
    initialTimer.unref?.()
    const intervalTimer = setInterval(() => {
      if (closed) return
      void checkDueRoutines().catch(err => {
        ctx.logger?.warn?.(`task-board: routine due check failed: ${err?.message ?? err}`)
      })
    }, ROUTINE_DUE_CHECK_INTERVAL_MS)
    intervalTimer.unref?.()
    return () => {
      clearTimeout(initialTimer)
      clearInterval(intervalTimer)
    }
  }, 'task-board: routine due patrol')

  async function resolveSessionInfo(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200) {
      return { cwd: '', session: null, events: null, queriedDisk: false }
    }
    const agents = ctx.get?.('agents')
    const session = agents?.get?.(sessionId)?.session ?? ctx.get?.('sessions')?.get?.(sessionId) ?? null
    if (session) {
      const cwd = ctx.workingDirectory?.get?.(session) ?? session?.header?.cwd ?? ''
      const events = typeof session.snapshotEvents === 'function' ? session.snapshotEvents() : null
      return { cwd, session, events, queriedDisk: false }
    }
    const sessionQuery = ctx.get?.('sessionQuery')
    if (sessionQuery && typeof sessionQuery.readSession === 'function') {
      try {
        const record = await sessionQuery.readSession(sessionId)
        const events = Array.isArray(record?.events) ? record.events : null
        const cwd = events?.findLast(event => event.type === 'workspace-root/change')?.data.cwd ?? record?.session?.cwd ?? ''
        return { cwd, session: null, events, queriedDisk: true }
      } catch {
        return { cwd: '', session: null, events: null, queriedDisk: true }
      }
    }
    return { cwd: '', session: null, events: null, queriedDisk: false }
  }

  function extractMentionedTaskIds(state, sessionId, events) {
    if (!Array.isArray(events) || events.length === 0) return []
    const projectKeys = state.projects.map(p => p.key)
    const lastSeq = events[events.length - 1]?.seq
    const cacheable = typeof lastSeq === 'number' && Number.isSafeInteger(lastSeq)
    const cacheKey = cacheable ? `${sessionId}::${events.length}::${lastSeq}::${projectKeys.join(',')}` : ''
    let identifiers = cacheable ? mentionCache.get(cacheKey) : undefined
    if (identifiers === undefined) {
      identifiers = extractEventIdentifiers(events, projectKeys)
      if (cacheable) {
        mentionCache.delete(cacheKey)
        mentionCache.set(cacheKey, identifiers)
        while (mentionCache.size > MAX_MENTION_CACHE_ENTRIES) {
          const oldest = mentionCache.keys().next().value
          if (oldest === undefined) break
          mentionCache.delete(oldest)
        }
      }
    }
    const ids = []
    const seen = new Set()
    for (const identifier of identifiers) {
      const task = resolveTask(state, identifier)
      if (task && !seen.has(task.id)) {
        seen.add(task.id)
        ids.push(task.id)
      }
    }
    return ids
  }

  async function buildSessionContext(state, sessionId) {
    if (!sessionId) return null
    const { cwd, events } = await resolveSessionInfo(sessionId)
    return {
      sessionId,
      cwd: cwd || null,
      activeTaskId: state.sessionLinks?.[sessionId]?.activeTaskId ?? null,
      mentionedTaskIds: extractMentionedTaskIds(state, sessionId, events),
    }
  }

  function extractAssistantMessageText(events, messageId) {
    if (!Array.isArray(events) || !messageId) return ''
    for (let i = events.length - 1; i >= 0; i -= 1) {
      const ev = events[i]
      if (ev?.type !== 'assistant/message') continue
      const msg = ev.data?.message
      if (msg?.id !== messageId) continue
      return extractTextFromBlocks(msg.content ?? ev.data?.content).join('\n\n').trim()
    }
    return ''
  }

  function rememberInjectedFingerprint(sessionId, taskId, fingerprint, meta = {}) {
    const prev = injectedBySession.get(sessionId)
    const usedPointers = meta.usedPointers !== undefined ? Boolean(meta.usedPointers) : Boolean(prev?.usedPointers)
    const replaceGeneration = Number.isFinite(meta.replaceGeneration)
      ? meta.replaceGeneration
      : (Number.isFinite(prev?.replaceGeneration) ? prev.replaceGeneration : undefined)
    injectedBySession.delete(sessionId)
    injectedBySession.set(sessionId, {
      taskId,
      fingerprint,
      usedPointers,
      ...(replaceGeneration !== undefined ? { replaceGeneration } : {}),
    })
    while (injectedBySession.size > MAX_INJECTED_ENTRIES) {
      const oldest = injectedBySession.keys().next().value
      if (oldest === undefined) break
      injectedBySession.delete(oldest)
    }
  }

  function rememberInjected(sessionId, state, task) {
    rememberInjectedFingerprint(sessionId, task.id, taskContextFingerprint(state, task))
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      let state
      try {
        state = await readState()
      } catch (error) {
        return sendJson(res, 503, { ok: false, code: 'storage_unavailable', message: `storage unavailable: ${error?.message ?? error}` })
      }
      const params = parseQuery(req)
      const rawSinceRev = params.get('sinceRev')
      const sinceRev = rawSinceRev !== null && /^\d+$/.test(rawSinceRev.trim())
        ? Number.parseInt(rawSinceRev.trim(), 10)
        : null
      const sessionId = (params.get('sessionId') ?? '').trim()
      if (await runtime.hydrateSessions(collectOpenRuntimeSessionIds(state, sessionId ? [sessionId] : []))) {
        try {
          state = await readState()
        } catch {}
      }
      const runtimeSnap = buildRuntimeSnapshot(state, collectRuntimeSessionIds(state, sessionId ? [sessionId] : []))
      const llmSvc = ctx.get?.('llm')
      const hasLlm = Boolean(
        typeof llmSvc?.stream === 'function'
        && typeof llmSvc?.resolveCallConfig === 'function',
      )
      const capabilities = {
        worktrees: typeof ctx.get?.('worktrees')?.create === 'function',
        attachments: Boolean(ctx.get?.('attachments')),
        homeDir: homedir(),
        boardRoot: registeredRoot,
        patchesDir: fsStore.patchesDir,
        generateTitle: hasLlm,
        generate: Boolean(
          hasLlm
          && (
            typeof ctx.get?.('sessionQuery')?.readSession === 'function'
            || ctx.get?.('sessions')
            || ctx.get?.('agents')
          ),
        ),
      }
      const sessionContext = sessionId ? await buildSessionContext(state, sessionId) : null
      if (sinceRev !== null && sinceRev === state.rev) {
        return sendJson(res, 200, {
          ok: true,
          rev: state.rev,
          unchanged: true,
          runtime: runtimeSnap,
          capabilities,
          sessionContext,
        })
      }
      return sendJson(res, 200, {
        ok: true,
        rev: state.rev,
        unchanged: false,
        state,
        runtime: runtimeSnap,
        capabilities,
        sessionContext,
      }, {}, req)
    },
  }), `task-board: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: MESSAGE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      const params = parseQuery(req)
      const sessionId = (params.get('sessionId') ?? '').trim()
      const messageId = (params.get('messageId') ?? '').trim()
      if (!sessionId || !messageId) {
        return sendJson(res, 400, { ok: false, code: 'invalid_op', message: 'sessionId and messageId are required' })
      }
      const { events } = await resolveSessionInfo(sessionId)
      const text = extractAssistantMessageText(events, messageId)
      return sendJson(res, 200, { ok: true, text })
    },
  }), `task-board: GET ${MESSAGE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: RESOURCES_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      try {
        const params = parseQuery(req)
        const query = (params.get('q') ?? '').trim()
        let cwd = normalizeCwd(params.get('cwd') ?? '')
        const projectId = (params.get('projectId') ?? '').trim()
        if (!cwd && projectId) {
          const state = await readState().catch(() => null)
          const proj = state ? resolveProject(state, projectId) : null
          if (proj?.cwd) cwd = proj.cwd
        }
        if (!cwd) cwd = normalizeCwd(ctx.workingDirectory?.defaultDirectory || process.cwd())
        const discovered = await discoverWorkspaceResources(cwd, query)
        return sendJson(res, 200, { ok: true, ...discovered })
      } catch (error) {
        return sendOpError(res, error, 'resources_failed')
      }
    },
  }), `task-board: GET ${RESOURCES_PATH}`)

  const importLocalImageAsAsset = async (filePath, rawCwd, customName) => {
    const attachments = ctx.get?.('attachments')
    if (!attachments || typeof attachments.saveImage !== 'function') {
      throw new OpError('Image attachment service is not available', 'attachments_unavailable', 503)
    }
    const { realTarget, info, fileName, ext } = await resolveLocalFile(filePath, rawCwd, [registeredRoot])
    const mediaType = IMAGE_FILE_MIME_BY_EXT[ext]
    const allowed = Array.isArray(attachments.imageLimits?.mediaTypes) && attachments.imageLimits.mediaTypes.length > 0
      ? attachments.imageLimits.mediaTypes
      : ASSET_MEDIA_TYPES
    if (!mediaType || !ASSET_MEDIA_TYPES.includes(mediaType) || !allowed.includes(mediaType)) {
      throw new OpError(`Unsupported image file type: ${ext || 'unknown'}`, 'unsupported_media_type', 400)
    }
    const maxImageBytes = Number.isInteger(attachments.imageLimits?.maxImageBytes) && attachments.imageLimits.maxImageBytes > 0
      ? attachments.imageLimits.maxImageBytes
      : MAX_UPLOAD_BODY_BYTES
    if (info.size <= 0) {
      throw new OpError('Image file is empty', 'invalid_image', 400)
    }
    if (info.size > maxImageBytes) {
      throw new OpError(`Image exceeds ${(maxImageBytes / (1024 * 1024)).toFixed(1)} MiB limit`, 'image_too_large', 413)
    }
    const buf = await readFile(realTarget)
    if (buf.byteLength <= 0) {
      throw new OpError('Image file is empty', 'invalid_image', 400)
    }
    if (buf.byteLength > maxImageBytes) {
      throw new OpError(`Image exceeds ${(maxImageBytes / (1024 * 1024)).toFixed(1)} MiB limit`, 'image_too_large', 413)
    }
    const rawName = typeof customName === 'string' && customName.trim() ? customName.trim() : fileName
    const cleanName = basename(rawName).slice(0, 180) || `image.${extForImageMediaType(mediaType)}`
    let ref
    try {
      ref = await attachments.saveImage({
        data: new Uint8Array(buf),
        mediaType,
        name: cleanName,
      })
    } catch (error) {
      if (attachments.isAttachmentError?.(error)) {
        throw new OpError(error.message, error.code ?? 'attachment_error', 400)
      }
      throw error
    }
    const { state, result } = await mutate(current => {
      const { state: nextState, asset } = registerAsset(current, ref)
      return { state: nextState, result: { asset } }
    })
    return {
      rev: state.rev,
      asset: result.asset,
      url: `${ASSET_PATH}?id=${encodeURIComponent(result.asset.attachmentId)}`,
    }
  }

  async function ensureGithubPrDiffMaterialized(prTarget, { refresh = false } = {}) {
    if (!refresh) {
      try {
        const info = await stat(prTarget.filePath)
        if (info.isFile()) return { materialized: true, fetched: false, errorMessage: '' }
      } catch {}
    }
    const toolsSvc = ctx.get?.('tools')
    let ghFetchTool = null
    try {
      ghFetchTool = toolsSvc?.get?.('github_fetch') ?? null
    } catch {
      ghFetchTool = null
    }
    if (!ghFetchTool || typeof ghFetchTool.execute !== 'function') {
      return { materialized: false, fetched: false, errorMessage: '' }
    }
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), 25_000)
    timer.unref?.()
    try {
      await ghFetchTool.execute({
        kind: 'diff',
        number: prTarget.number,
        repo: `${prTarget.host}/${prTarget.owner}/${prTarget.repo}`,
        force: Boolean(refresh),
      }, { signal: ac.signal })
      return { materialized: true, fetched: true, errorMessage: '' }
    } catch (error) {
      return { materialized: false, fetched: false, errorMessage: String(error?.message ?? error) }
    } finally {
      clearTimeout(timer)
    }
  }

  async function resolveTaskGitCwd(state, task, requestedSessionId = '') {
    const project = state.projects.find(p => p.id === task.projectId) ?? null
    const projectCwd = normalizeCwd(project?.cwd) || ''
    const seenSids = new Set()
    const candidateSids = []
    const pushSid = sid => {
      if (typeof sid !== 'string') return
      const clean = sid.trim()
      if (!clean || seenSids.has(clean)) return
      seenSids.add(clean)
      candidateSids.push(clean)
    }
    pushSid(requestedSessionId)
    pushSid(task.primarySessionId)
    for (const sid of Array.isArray(task.sessionIds) ? task.sessionIds : []) pushSid(sid)

    let firstValidSessionCwd = ''
    for (const sid of candidateSids) {
      const info = await resolveSessionInfo(sid)
      const sessionCwd = normalizeCwd(info?.cwd) || ''
      if (!sessionCwd) continue
      const inside = await runGitCommand(sessionCwd, ['rev-parse', '--is-inside-work-tree'])
      if (inside === 'true') {
        if (!firstValidSessionCwd) firstValidSessionCwd = sessionCwd
        if (sid === requestedSessionId || sid === task.primarySessionId || (projectCwd && sessionCwd !== projectCwd)) {
          return { cwd: sessionCwd, source: 'session', sessionId: sid }
        }
      }
    }
    if (firstValidSessionCwd) return { cwd: firstValidSessionCwd, source: 'session', sessionId: candidateSids[0] ?? null }
    if (projectCwd) return { cwd: projectCwd, source: 'project', sessionId: null }
    return { cwd: '', source: 'none', sessionId: null }
  }

  async function resolveGitBaseRef(cwd, explicitBase = '') {
    if (explicitBase) {
      const verified = await runGitCommand(cwd, ['rev-parse', '--verify', '--quiet', `${explicitBase}^{commit}`])
      if (!verified) throw new OpError(`Git base ref "${explicitBase}" not found`, 'invalid_base_ref', 400)
      return explicitBase
    }
    const remoteHead = await runGitCommand(cwd, ['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD'])
    const candidates = [
      ...(remoteHead ? [remoteHead] : []),
      'origin/main',
      'origin/master',
      'main',
      'master',
    ]
    const seen = new Set()
    for (const candidate of candidates) {
      if (!candidate || seen.has(candidate)) continue
      seen.add(candidate)
      const ok = await runGitCommand(cwd, ['rev-parse', '--verify', '--quiet', `${candidate}^{commit}`])
      if (ok) return candidate
    }
    return ''
  }

  async function collectTaskDiff(state, task, { mode = 'auto', base = '', sessionId = '' } = {}) {
    const requestedMode = normalizeDiffModeArg(mode)
    const explicitBase = normalizeGitRefArg(base)
    const identifier = taskIdentifier(state, task)
    const generatedAt = Date.now()
    const remoteDiff = await tryRemoteTaskDiff({ ctx, state, task, identifier, mode: requestedMode, base: explicitBase, maxBytes: MAX_PATCH_PREVIEW_BYTES, summarizeUnifiedPatch })
    if (remoteDiff) return remoteDiff
    const resolved = await resolveTaskGitCwd(state, task, sessionId)
    if (!resolved.cwd) {
      return {
        taskId: task.id,
        identifier,
        available: false,
        isGitRepo: false,
        reason: 'no_workspace',
        cwd: '',
        repoRoot: '',
        branch: '',
        headSha: '',
        baseRef: '',
        mergeBase: '',
        requestedMode,
        mode: requestedMode === 'branch' ? 'branch' : 'uncommitted',
        commitsAhead: 0,
        uncommittedCount: 0,
        untrackedCount: 0,
        truncated: false,
        bytes: 0,
        maxBytes: MAX_PATCH_PREVIEW_BYTES,
        summary: { fileCount: 0, additions: 0, deletions: 0, binaryCount: 0 },
        patch: '',
        generatedAt,
      }
    }
    const repoRoot = await runGitCommand(resolved.cwd, ['rev-parse', '--show-toplevel'])
    if (!repoRoot) {
      return {
        taskId: task.id,
        identifier,
        available: false,
        isGitRepo: false,
        reason: 'not_git_repo',
        cwd: resolved.cwd,
        repoRoot: '',
        branch: '',
        headSha: '',
        baseRef: '',
        mergeBase: '',
        requestedMode,
        mode: requestedMode === 'branch' ? 'branch' : 'uncommitted',
        commitsAhead: 0,
        uncommittedCount: 0,
        untrackedCount: 0,
        truncated: false,
        bytes: 0,
        maxBytes: MAX_PATCH_PREVIEW_BYTES,
        summary: { fileCount: 0, additions: 0, deletions: 0, binaryCount: 0 },
        patch: '',
        generatedAt,
      }
    }

    const [symBranch, headSha, statusRaw, baseRef] = await Promise.all([
      runGitCommand(repoRoot, ['symbolic-ref', '--quiet', '--short', 'HEAD']),
      runGitCommand(repoRoot, ['rev-parse', '--short', 'HEAD']),
      diffFileList(repoRoot, ['status', '--porcelain=v1', '-z', '-uall']),
      resolveGitBaseRef(repoRoot, explicitBase),
    ])
    const branch = symBranch || (headSha ? `detached@${headSha}` : 'unborn')
    const untrackedFiles = []
    let uncommittedCount = 0
    for (let i = 0; i < statusRaw.length; i++) {
      const line = statusRaw[i]
      uncommittedCount++
      if (line.startsWith('?? ')) untrackedFiles.push(line.slice(3))
      if (/[RC]/.test(line.slice(0, 2))) i++
    }
    const untrackedCount = untrackedFiles.length

    let mergeBase = ''
    let commitsAhead = 0
    if (baseRef && headSha) {
      mergeBase = await runGitCommand(repoRoot, ['merge-base', baseRef, 'HEAD'])
      if (mergeBase) {
        const aheadRaw = await runGitCommand(repoRoot, ['rev-list', '--count', `${mergeBase}..HEAD`])
        commitsAhead = Number.parseInt(aheadRaw, 10) || 0
      }
    }

    const effectiveMode = requestedMode === 'auto'
      ? (uncommittedCount > 0 || commitsAhead === 0 ? 'uncommitted' : 'branch')
      : requestedMode

    const missing = []
    const parts = []
    let covered = 0
    let remaining = MAX_PATCH_PREVIEW_BYTES
    const append = text => {
      parts.push(text)
      remaining -= Buffer.byteLength(text, 'utf8')
    }
    const tracked = async refs => {
      const result = remaining > 0
        ? await readDiffOutput(repoRoot, ['diff', '--no-color', ...refs], { maxBytes: remaining })
        : { stdout: '', truncated: true }
      append(result.stdout)
      const summary = summarizeUnifiedPatch(result.stdout)
      if (!result.truncated && !summary.binaryCount) {
        covered += summary.fileCount
        return
      }
      const paths = await diffFileList(repoRoot, ['diff', '--name-only', '-z', ...refs])
      const sections = result.stdout.split(/^diff --git /m).slice(1)
      for (const [index, path] of paths.entries()) {
        if (index >= sections.length - Number(result.truncated)) missing.push({ path, reason: 'size_limit' })
        else if (/^Binary files .* differ$/m.test(sections[index])) missing.push({ path, reason: 'not_text' })
        else covered++
      }
      if (result.truncated) remaining = 0
    }
    if (effectiveMode === 'branch') {
      if (mergeBase && commitsAhead > 0) await tracked([`${mergeBase}..HEAD`])
    } else {
      await tracked(headSha ? ['HEAD'] : [])
      if (!headSha) await tracked(['--cached'])
      const nullDev = process.platform === 'win32' ? 'NUL' : '/dev/null'
      for (const [index, path] of untrackedFiles.entries()) {
        const abs = resolvePath(repoRoot, path)
        const reason = index >= MAX_UNTRACKED_PATCH_FILES ? 'file_limit'
          : remaining < 512 ? 'size_limit'
            : !isWithinOrEqualDir(repoRoot, abs) ? 'unavailable' : await untrackedSkipReason(abs)
        if (reason) {
          missing.push({ path, reason })
          continue
        }
        const result = await runGitStdoutBounded(repoRoot, ['diff', '--no-index', '--no-color', '--', nullDev, path], {
          maxBytes: remaining, allowExitCodes: new Set([0, 1]),
        })
        if (!result.ok || !result.stdout) {
          missing.push({ path, reason: 'unavailable' })
          continue
        }
        append(result.stdout)
        if (result.truncated) missing.push({ path, reason: 'size_limit' })
        else if (summarizeUnifiedPatch(result.stdout).binaryCount) missing.push({ path, reason: 'not_text' })
        else covered++
      }
    }
    const patch = parts.join('')
    const truncated = missing.length > 0
    const coverage = { covered, total: covered + missing.length, missing, partial: truncated }
    const bytes = Buffer.byteLength(patch, 'utf8')
    return {
      taskId: task.id,
      identifier,
      available: true,
      isGitRepo: true,
      reason: null,
      cwd: resolved.cwd,
      repoRoot,
      branch,
      headSha,
      baseRef,
      mergeBase,
      requestedMode,
      mode: effectiveMode,
      commitsAhead,
      uncommittedCount,
      untrackedCount,
      coverage,
      truncated,
      bytes,
      maxBytes: MAX_PATCH_PREVIEW_BYTES,
      summary: summarizeUnifiedPatch(patch),
      patch,
      generatedAt,
    }
  }

  async function allocateAndWritePatchFile(identifier, content) {
    const safeIdent = String(identifier || 'TASK').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48) || 'TASK'
    const patchesDir = fsStore.patchesDir
    await mkdir(patchesDir, { recursive: true })
    let entries = []
    try {
      entries = await readdir(patchesDir)
    } catch {}
    const seqRe = new RegExp(`^${escapeRegExp(safeIdent)}-(\\d+)\\.patch$`)
    let maxSeq = 0
    for (const entryName of entries) {
      const m = seqRe.exec(entryName)
      if (!m) continue
      const num = Number.parseInt(m[1], 10)
      if (Number.isSafeInteger(num) && num > maxSeq) maxSeq = num
    }
    let seq = maxSeq + 1
    for (let attempt = 0; attempt < 32; attempt += 1) {
      const fileName = `${safeIdent}-${seq}.patch`
      const targetPath = join(patchesDir, fileName)
      try {
        await writeFile(targetPath, content, { encoding: 'utf8', flag: 'wx', mode: 0o644 })
        return { fileName, seq, targetPath }
      } catch (error) {
        if (error?.code === 'EEXIST') {
          seq += 1
          continue
        }
        throw error
      }
    }
    throw new OpError('Unable to allocate unique patch snapshot filename', 'snapshot_allocation_failed', 500)
  }

  async function createPatchSnapshot({
    taskId,
    task: taskRef,
    mode = 'auto',
    base = '',
    sessionId = '',
    title = '',
    link = true,
    skipIfEmpty = false,
  } = {}) {
    const initialState = await readState()
    const targetRef = taskId ?? taskRef
    const task = resolveTask(initialState, targetRef)
    if (!task) throw new OpError(`Task "${targetRef ?? ''}" not found`, 'not_found', 404)
    const diff = await collectTaskDiff(initialState, task, { mode, base, sessionId })
    if (!diff.isGitRepo) {
      if (skipIfEmpty) return { created: false, reason: diff.reason || 'not_git_repo', diff, state: initialState }
      throw new OpError(
        diff.reason === 'no_workspace' ? 'Task has no linked workspace directory' : 'Task workspace is not a Git repository',
        diff.reason || 'not_git_repo',
        400,
      )
    }
    if (!diff.patch.trim() && diff.coverage?.partial) {
      if (skipIfEmpty) return { created: false, reason: 'partial_diff', diff, state: initialState }
      throw new OpError('No previewable content; check omitted files', 'partial_diff', 409)
    }
    if (!diff.patch.trim()) {
      if (skipIfEmpty) return { created: false, reason: 'empty_diff', diff, state: initialState }
      throw new OpError('No changes found to snapshot', 'empty_diff', 400)
    }

    const patchContent = buildSnapshotPatchDocument({
      identifier: diff.identifier,
      taskTitle: task.title,
      mode: diff.mode,
      branch: diff.branch,
      headSha: diff.headSha,
      baseRef: diff.baseRef,
      patch: diff.patch,
      coverage: diff.coverage,
      generatedAt: diff.generatedAt,
    })
    const { fileName, seq, targetPath } = await allocateAndWritePatchFile(diff.identifier, patchContent)
    const displayPath = toDisplayHomePath(targetPath)
    const snapshotTitle = typeof title === 'string' && title.trim()
      ? title.trim().slice(0, 120)
      : `${fileName} (${diff.mode === 'branch' && diff.baseRef ? `branch vs ${diff.baseRef}` : 'snapshot'})`

    const cleanTitle = diff.coverage.partial ? `[Partial ${diff.coverage.covered}/${diff.coverage.total}] ${snapshotTitle}`.slice(0, 120) : snapshotTitle
    let nextState = initialState
    let createdLink = null
    let linkError = null
    if (link !== false) {
      try {
        const linked = await runOp({
          action: 'link_resource',
          taskId: task.id,
          kind: 'file',
          ref: displayPath,
          title: cleanTitle,
        })
        nextState = linked.state
        createdLink = linked.result?.link ?? null
      } catch (error) {
        linkError = error?.code || error?.message || String(error)
      }
    }
    const runtimeSnap = buildRuntimeSnapshot(nextState, collectRuntimeSessionIds(nextState, sessionId ? [sessionId] : []))
    return {
      created: true,
      snapshot: {
        fileName,
        seq,
        path: targetPath,
        displayPath,
        title: cleanTitle,
        mode: diff.mode,
        branch: diff.branch,
        baseRef: diff.baseRef,
        headSha: diff.headSha,
        bytes: Buffer.byteLength(patchContent, 'utf8'),
        truncated: diff.truncated,
        coverage: diff.coverage,
        summary: diff.summary,
        createdAt: diff.generatedAt,
        link: createdLink,
        ...(linkError ? { linkError } : {}),
      },
      rev: nextState.rev,
      state: nextState,
      runtime: runtimeSnap,
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: TASK_DIFF_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      try {
        const params = parseQuery(req)
        const taskRef = (params.get('taskId') ?? params.get('task') ?? '').trim()
        if (!taskRef) throw new OpError('taskId is required', 'invalid_op', 400)
        const mode = params.get('mode') ?? 'auto'
        const base = params.get('base') ?? ''
        const sessionId = (params.get('sessionId') ?? '').trim()
        const state = await readState()
        const task = resolveTask(state, taskRef)
        if (!task) throw new OpError(`Task "${taskRef}" not found`, 'not_found', 404)
        const diff = await collectTaskDiff(state, task, { mode, base, sessionId })
        return sendJson(res, 200, { ok: true, diff })
      } catch (error) {
        return sendOpError(res, error, 'task_diff_failed')
      }
    },
  }), `task-board: GET ${TASK_DIFF_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SNAPSHOT_PATCH_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      try {
        const outcome = await createPatchSnapshot({
          taskId: body.taskId,
          task: body.task,
          mode: body.mode,
          base: body.base,
          sessionId: typeof body.sessionId === 'string' ? body.sessionId.trim() : '',
          title: typeof body.title === 'string' ? body.title : '',
          link: body.link !== false,
          skipIfEmpty: body.skipIfEmpty === true,
        })
        return sendJson(res, 200, { ok: true, ...outcome })
      } catch (error) {
        return sendOpError(res, error, 'snapshot_patch_failed')
      }
    },
  }), `task-board: POST ${SNAPSHOT_PATCH_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: FILE_PREVIEW_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      try {
        const params = parseQuery(req)
        const filePath = (params.get('path') ?? '').trim()
        const cwd = (params.get('cwd') ?? '').trim()
        const prUrl = (params.get('prUrl') ?? '').trim()
        const refresh = params.get('refresh') === '1' || params.get('refresh') === 'true'
        const prTarget = parseGithubPrDiffTarget(filePath, prUrl, dshHome)
        if (prTarget) {
          const mat = await ensureGithubPrDiffMaterialized(prTarget, { refresh })
          try {
            const preview = await readFilePreview(prTarget.filePath, '')
            return sendJson(res, 200, {
              ok: true,
              preview: {
                ...preview,
                displayPath: prTarget.displayPath,
                githubPr: {
                  host: prTarget.host,
                  owner: prTarget.owner,
                  repo: prTarget.repo,
                  number: prTarget.number,
                  shortLabel: prTarget.shortLabel,
                },
              },
            })
          } catch (readErr) {
            if (readErr?.code === 'not_found') {
              throw new OpError(
                mat.errorMessage || `PR diff has not been materialized at ${prTarget.displayPath} yet.`,
                'pr_diff_not_materialized',
                404,
              )
            }
            throw readErr
          }
        }
        const remotePreview = await tryRemoteFilePreview({ ctx, params, filePath, cwd, boardRoot: registeredRoot, readState, resolveTask, resolveProject, maxPreviewBytes: extname(filePath).toLowerCase() === '.patch' || extname(filePath).toLowerCase() === '.diff' ? MAX_PATCH_PREVIEW_BYTES : MAX_PREVIEW_BYTES, imageMimeByExt: IMAGE_FILE_MIME_BY_EXT, binaryExts: BINARY_PREVIEW_EXTS, fileRawPath: FILE_RAW_PATH })
        if (remotePreview) return sendJson(res, 200, { ok: true, preview: remotePreview })
        const preview = await readFilePreview(filePath, cwd, [registeredRoot])
        return sendJson(res, 200, { ok: true, preview })
      } catch (error) {
        return sendOpError(res, error, 'file_preview_failed')
      }
    },
  }), `task-board: GET ${FILE_PREVIEW_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: FILE_RAW_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      try {
        const params = parseQuery(req)
        const filePath = (params.get('path') ?? '').trim()
        const cwd = (params.get('cwd') ?? '').trim()
        const { realTarget, info, ext } = await resolveLocalFile(filePath, cwd, [registeredRoot])
        const mediaType = IMAGE_FILE_MIME_BY_EXT[ext]
        if (!mediaType) {
          throw new OpError(`Unsupported file type: ${ext || 'unknown'}`, 'unsupported_media_type', 415)
        }
        if (info.size > MAX_UPLOAD_BODY_BYTES) {
          throw new OpError(`File exceeds ${(MAX_UPLOAD_BODY_BYTES / (1024 * 1024)).toFixed(0)} MiB limit`, 'file_too_large', 413)
        }
        const bytes = await readFile(realTarget)
        if (res.writableEnded || res.destroyed) return
        res.statusCode = 200
        res.setHeader('content-type', mediaType)
        res.setHeader('content-length', String(bytes.byteLength))
        res.setHeader('x-content-type-options', 'nosniff')
        res.setHeader('cache-control', 'no-store')
        if (mediaType === 'image/svg+xml') {
          res.setHeader('content-security-policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
        }
        res.end(bytes)
      } catch (error) {
        return sendOpError(res, error, 'file_raw_failed')
      }
    },
  }), `task-board: GET ${FILE_RAW_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SKILLS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      try {
        const params = parseQuery(req)
        let cwd = normalizeCwd(params.get('cwd'))
        const projectId = (params.get('projectId') ?? '').trim()
        const sessionId = (params.get('sessionId') ?? '').trim()
        let agentPreset = (params.get('agentPreset') ?? '').trim() || undefined
        if (!cwd && projectId) {
          const state = await readState().catch(() => null)
          const proj = state ? resolveProject(state, projectId) : null
          if (proj?.cwd) cwd = proj.cwd
        }
        const presets = ctx.get?.('agentPresets')
        const live = sessionId ? ctx.get?.('agents')?.get?.(sessionId) : undefined
        if (live) {
          if (!cwd) {
            const liveCwd = await Promise.resolve(ctx.workingDirectory?.ensure?.(live)).catch(() => null)
            cwd = normalizeCwd(liveCwd ?? ctx.workingDirectory?.get?.(live.session) ?? live.session?.header?.cwd ?? '')
          }
        } else if (sessionId) {
          const sessionQuery = ctx.get?.('sessionQuery')
          if (typeof sessionQuery?.observeSession === 'function') {
            let observation
            try {
              observation = await sessionQuery.observeSession(sessionId)
              if (!cwd) {
                cwd = normalizeCwd(
                  observation?.projections?.values?.workingDirectory
                  ?? observation?.header?.cwd
                  ?? '',
                )
              }
              if (!agentPreset && typeof observation?.projections?.values?.agentPreset === 'string') {
                agentPreset = observation.projections.values.agentPreset
              }
            } catch {} finally {
              observation?.[Symbol.dispose]?.()
            }
          }
        }
        if (!cwd) cwd = normalizeCwd(ctx.workingDirectory?.defaultDirectory || process.cwd())
        const scopedRegistry = live ? presets?.serviceFor?.(live, 'skills') : undefined
        const skillsSvc = scopedRegistry ?? ctx.get?.('skills')
        if (!skillsSvc || typeof skillsSvc.list !== 'function') {
          return sendJson(res, 200, { ok: true, skills: [] })
        }
        let lease = null
        if (!live && typeof presets?.acquireScope === 'function') {
          try {
            lease = await presets.acquireScope(agentPreset)
          } catch {
            if (agentPreset !== undefined) {
              try { lease = await presets.acquireScope() } catch { lease = null }
            }
          }
        }
        let raw
        try {
          const scope = live ?? lease?.key
          raw = await skillsSvc.list({
            ...(cwd ? { cwd } : {}),
            ...(scope !== undefined ? { scope } : {}),
          })
        } finally {
          await lease?.[Symbol.asyncDispose]?.()
        }
        const skills = (Array.isArray(raw) ? raw : [])
          .filter(s => s && typeof s.name === 'string' && s.invocation?.userInvocable !== false)
          .map(s => ({
            name: s.name,
            ...(typeof s.path === 'string' && s.path ? { path: s.path } : {}),
            description: typeof s.description === 'string' ? s.description : '',
            whenToUse: typeof s.whenToUse === 'string' ? s.whenToUse : '',
            modelInvocable: s.invocation?.modelInvocable !== false,
          }))
        return sendJson(res, 200, { ok: true, skills })
      } catch (error) {
        return sendOpError(res, error, 'skills_failed')
      }
    },
  }), `task-board: GET ${SKILLS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: UPLOAD_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const attachments = ctx.get?.('attachments')
      if (!attachments || typeof attachments.saveImage !== 'function') {
        return sendJson(res, 503, { ok: false, code: 'attachments_unavailable', message: 'Image attachment service is not available' })
      }
      const body = await readJsonObject(req, res, MAX_UPLOAD_BODY_BYTES)
      if (!body) return
      try {
        const rawMedia = String(body.mediaType ?? body.mime ?? '').trim().toLowerCase()
        const mediaType = rawMedia === 'image/jpg' ? 'image/jpeg' : rawMedia
        const allowed = Array.isArray(attachments.imageLimits?.mediaTypes) && attachments.imageLimits.mediaTypes.length > 0
          ? attachments.imageLimits.mediaTypes
          : ASSET_MEDIA_TYPES
        if (!ASSET_MEDIA_TYPES.includes(mediaType) || !allowed.includes(mediaType)) {
          throw new OpError(`Unsupported image type: ${rawMedia || 'unknown'}`, 'unsupported_media_type', 400)
        }
        const rawB64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : ''
        const stripped = rawB64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '')
        if (!stripped || !/^[A-Za-z0-9+/]+=*$/.test(stripped)) {
          throw new OpError('Invalid base64 image payload', 'invalid_image', 400)
        }
        const buf = Buffer.from(stripped, 'base64')
        if (buf.byteLength === 0) {
          throw new OpError('Image payload is empty', 'invalid_image', 400)
        }
        const maxImageBytes = attachments.imageLimits?.maxImageBytes
        if (Number.isInteger(maxImageBytes) && maxImageBytes > 0 && buf.byteLength > maxImageBytes) {
          throw new OpError(`Image exceeds ${(maxImageBytes / (1024 * 1024)).toFixed(1)} MiB limit`, 'image_too_large', 413)
        }
        const rawName = typeof body.filename === 'string' ? body.filename.trim() : (typeof body.name === 'string' ? body.name.trim() : '')
        const cleanName = rawName ? basename(rawName).slice(0, 180) : `image.${extForImageMediaType(mediaType)}`
        const ref = await attachments.saveImage({
          data: new Uint8Array(buf),
          mediaType,
          name: cleanName,
        })
        const { state, result } = await mutate(current => {
          const { state: nextState, asset } = registerAsset(current, ref)
          return { state: nextState, result: { asset } }
        })
        return sendJson(res, 200, {
          ok: true,
          rev: state.rev,
          asset: {
            ...result.asset,
            url: `${ASSET_PATH}?id=${encodeURIComponent(result.asset.attachmentId)}`,
          },
        })
      } catch (error) {
        if (attachments.isAttachmentError?.(error)) {
          return sendJson(res, 400, { ok: false, code: error.code ?? 'attachment_error', message: error.message })
        }
        return sendOpError(res, error, 'upload_failed')
      }
    },
  }), `task-board: POST ${UPLOAD_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ASSET_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'GET only' }, { allow: 'GET' })
      }
      const id = (parseQuery(req).get('id') ?? '').trim()
      if (!id) {
        return sendJson(res, 400, { ok: false, code: 'invalid_op', message: 'id is required' })
      }
      const attachments = ctx.get?.('attachments')
      if (!attachments || typeof attachments.readImage !== 'function') {
        return sendJson(res, 503, { ok: false, code: 'attachments_unavailable', message: 'Image attachment service is not available' })
      }
      try {
        const state = await readState()
        const ref = state.assets?.[id]
        if (!ref) {
          return sendJson(res, 404, { ok: false, code: 'not_found', message: 'Image asset not found' })
        }
        const stored = await attachments.readImage(ref)
        if (res.writableEnded || res.destroyed) return
        const bytes = Buffer.from(stored.data)
        res.statusCode = 200
        res.setHeader('content-type', ref.mediaType)
        res.setHeader('content-length', String(bytes.byteLength))
        res.setHeader('x-content-type-options', 'nosniff')
        res.setHeader('cache-control', 'private, max-age=31536000, immutable')
        res.end(bytes)
      } catch (error) {
        if (attachments.isAttachmentError?.(error)) {
          return sendJson(res, 404, { ok: false, code: error.code ?? 'not_found', message: error.message })
        }
        return sendOpError(res, error, 'asset_read_failed')
      }
    },
  }), `task-board: GET ${ASSET_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OP_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const op = await readJsonObject(req, res)
      if (!op) return
      try {
        const opCtx = { enforceEvidenceGate: true }
        if (typeof op.sessionId === 'string' && op.sessionId.trim()) {
          opCtx.sessionId = op.sessionId.trim()
          if (!op.cwd) {
            const { cwd } = await resolveSessionInfo(opCtx.sessionId)
            if (cwd) opCtx.cwd = cwd
          }
        }
        let prevSnapshotState
        const { state: opState, result } = await runOp(op, opCtx, {
          flushRuntime: RUNTIME_FLUSH_ACTIONS.has(op.action),
          captureBefore(current) {
            if (['update_task', 'update', 'move_task', 'move', 'bulk_update'].includes(op.action)) prevSnapshotState = current
          },
        })
        let state = opState
        const snapshots = {}
        if (prevSnapshotState && (op.snapshotPatch === true || state.settings?.snapshotPatchOnReview === true)) {
          const prevTasksById = new Map(prevSnapshotState.tasks.map(t => [t.id, t]))
          const prevStagesById = new Map(prevSnapshotState.stages.map(s => [s.id, s]))
          const nextStagesById = new Map(state.stages.map(s => [s.id, s]))
          const movedToReview = []
          for (const nextTask of state.tasks) {
            const prevTask = prevTasksById.get(nextTask.id)
            if (!prevTask || prevTask.statusId === nextTask.statusId) continue
            const prevStage = prevStagesById.get(prevTask.statusId)
            const nextStage = nextStagesById.get(nextTask.statusId)
            if (isReviewStageObj(nextStage) && !isReviewStageObj(prevStage)) {
              movedToReview.push(nextTask.id)
            }
          }
          if (movedToReview.length > 0) {
            const snapMode = typeof op.snapshotMode === 'string' ? op.snapshotMode : 'auto'
            for (const tid of movedToReview.slice(0, 4)) {
              const outcome = await createPatchSnapshot({
                taskId: tid,
                mode: snapMode,
                sessionId: opCtx.sessionId || '',
                skipIfEmpty: true,
              }).catch(err => {
                ctx.logger?.warn?.(`task-board: review-transition snapshot failed for ${tid}: ${err?.message ?? err}`)
                return { created: false, reason: 'failed', error: err?.message ?? String(err) }
              })
              if (outcome.created) state = outcome.state
              snapshots[tid] = outcome.created ? outcome.snapshot : {
                created: false, reason: outcome.reason, error: outcome.error, coverage: outcome.diff?.coverage,
              }
            }
          }
        }
        const runtimeSnap = buildRuntimeSnapshot(state, collectRuntimeSessionIds(state, opCtx.sessionId ? [opCtx.sessionId] : []))
        const sessionContext = opCtx.sessionId ? await buildSessionContext(state, opCtx.sessionId) : undefined
        sendJson(res, 200, {
          ok: true,
          rev: state.rev,
          result,
          state,
          runtime: runtimeSnap,
          ...(Object.keys(snapshots).length ? { snapshots, snapshot: Object.values(snapshots)[0] } : {}),
          ...(sessionContext !== undefined ? { sessionContext } : {}),
        }, {}, req)
      } catch (error) {
        sendOpError(res, error)
      }
    },
  }), `task-board: POST ${OP_PATH}`)

  async function startTaskSession(body = {}) {
    const mode = body.mode ?? 'brief'
    if (mode !== 'brief' && mode !== 'blank') {
      throw new OpError('mode must be "brief" or "blank"')
    }
    const baseRef = normalizeBaseRef(body.baseRef)
    let modelSelection
    if (body.modelSelection !== undefined) {
      const { provider, model, reasoningEffort } = body.modelSelection ?? {}
      if (typeof provider !== 'string' || !provider.trim() || typeof model !== 'string' || !model.trim()) {
        throw new OpError('modelSelection must include a non-empty provider and model')
      }
      if (reasoningEffort !== undefined && reasoningEffort !== null && typeof reasoningEffort !== 'string') {
        throw new OpError('modelSelection.reasoningEffort must be a string')
      }
      const effort = typeof reasoningEffort === 'string' ? reasoningEffort.trim() : ''
      modelSelection = {
        provider: provider.trim(),
        model: model.trim(),
        ...(effort ? { reasoningEffort: effort } : {}),
      }
    }
    const initialState = await readState()
    const taskRef = body.taskId ?? body.task
    const task = resolveTask(initialState, taskRef)
    if (!task) throw new OpError(`Task "${taskRef ?? ''}" not found`, 'not_found', 404)
    const projectId = task.projectId
    const project = initialState.projects.find(p => p.id === projectId) ?? null
    const projectCwd = project?.cwd ?? null
    const identifier = taskIdentifier(initialState, task)
    const remoteGate = evaluateRemoteDispatchGate({ ctx, task, project, body, identifier, queue: offlineDispatchQueue, OpError })
    if (remoteGate.queuedResponse) return remoteGate.queuedResponse
    if (body.useWorktree != null && typeof body.useWorktree !== 'boolean') throw new OpError('useWorktree must be a boolean')
    if (body.roleId != null && typeof body.roleId !== 'string') throw new OpError('roleId must be a string')
    const roleId = body.roleId?.trim() || null
    const rolesBridge = globalThis[Symbol.for('dsh-plugins.roles.v1')]
    if (roleId && typeof rolesBridge?.assignSessionRole !== 'function') {
      throw new OpError('Cannot start with the selected role: role assignment unavailable', 'role_error', 409)
    }
    const worktrees = ctx.get?.('worktrees')
    if (body.useWorktree && typeof worktrees?.create !== 'function') {
      throw new OpError('Cannot start in isolation: worktrees unavailable', 'worktree_error', 409)
    }

    let cwd = (typeof body.cwd === 'string' ? normalizeCwd(body.cwd) || '' : '') || projectCwd || ''
    if (!cwd) {
      const fallbackSid = body.sourceSessionId ?? body.sessionId ?? task.primarySessionId ?? task.sessionIds[0]
      if (fallbackSid) {
        const info = await resolveSessionInfo(fallbackSid)
        cwd = info.cwd
      }
    }
    if (!cwd) cwd = ctx.workingDirectory?.defaultDirectory
    if (body.useWorktree && !cwd) throw new OpError('Cannot start in isolation: missing working directory', 'worktree_error', 409)
    if (!cwd) cwd = process.cwd()

    const wsCtrl = ctx.get?.('workspaceController')
    const wsCreated = cwd ? await Promise.resolve(wsCtrl?.create?.({ path: cwd })).catch(() => null) : null
    const workspaceId = wsCreated?.workspace?.workspaceId ?? null

    const requestedSessionId = `session-${randomUUID()}`
    const created = await ctx.sessionController.create(
      workspaceId ? { workspaceId, sessionId: requestedSessionId } : { cwd, sessionId: requestedSessionId },
    )
    const sessionId = created?.sessionId || requestedSessionId

    const dispatchedBy = typeof body.dispatchedBy === 'string' && body.dispatchedBy.trim() ? body.dispatchedBy.trim() : null
    const deskId = typeof body.deskId === 'string' && body.deskId.trim() ? body.deskId.trim() : null
    const dispatchDepth = Number.isInteger(body.dispatchDepth) && body.dispatchDepth >= 0 ? body.dispatchDepth : (dispatchedBy ? 1 : 0)
    const watch = body.watch === 'notify' ? 'notify' : 'inbox'
    const grantTier = typeof body.grantTier === 'string' && body.grantTier.trim() ? body.grantTier.trim() : null
    const autoDonePolicy = typeof body.autoDonePolicy === 'string' && body.autoDonePolicy.trim() ? body.autoDonePolicy.trim() : null
    const title = `[${identifier}] ${task.title}`.slice(0, 200)
    let worktree = null
    let selectedModel = null
    let autoMove = null
    let bindingAttempted = false
    let nextState, result
    let sentImages = 0
    let imagesFallback = false
    try {
      let agent = ctx.get?.('agents')?.get?.(sessionId)
      if (!agent && (modelSelection || body.useWorktree)) {
        const resolved = await ctx.sessionController.resolveAgent?.(sessionId)
        agent = resolved?.agent
      }
      if (modelSelection) {
        if (typeof agent?.model?.select !== 'function') {
          throw new OpError('Unable to resolve agent for model selection', 'model_error', 500)
        }
        await ctx.get?.('llm')?.resolveCallConfig?.(modelSelection)
        await agent.model.select(modelSelection)
      }
      if (body.useWorktree) {
        if (!agent) throw new OpError('Unable to resolve agent for worktree creation', 'worktree_error', 500)
        const titleSlug = task.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36)
        const suffix = !body.branchName && task.sessionIds.length > 0 ? `-${Date.now().toString(36).slice(-4)}` : ''
        const fallbackBranch = titleSlug ? `${identifier.toLowerCase()}-${titleSlug}${suffix}` : `${identifier.toLowerCase()}${suffix}`
        const safeBranchName = sanitizeBranchName(body.branchName, fallbackBranch)
        worktree = await worktrees.create(agent, {
          name: safeBranchName,
          ...(baseRef ? { from: baseRef } : {}),
        })
        if (!normalizeCwd(worktree?.path) || normalizeCwd(worktree.path) === normalizeCwd(cwd)) {
          throw new OpError('Could not confirm isolated working directory', 'worktree_error', 409)
        }
      }
      if (roleId) {
        try {
          const assignment = await rolesBridge.assignSessionRole(sessionId, roleId)
          if (assignment === false || assignment === null || assignment?.ok === false
            || (assignment?.roleId !== undefined && assignment.roleId !== roleId)) {
            throw new Error(assignment?.message || 'Assignment rejected')
          }
        } catch (error) {
          throw new OpError(`Cannot assign role "${roleId}": ${error?.message ?? error}`, 'role_error', 409)
        }
      }
      selectedModel = cleanModelRoute(agent?.model?.current?.())
      if (modelSelection && (selectedModel?.provider !== modelSelection.provider || selectedModel?.model !== modelSelection.model)) {
        throw new OpError('Could not confirm selected model', 'model_error', 409)
      }
      await Promise.resolve(ctx.sessionController.rename?.({ sessionId, title })).catch(() => {})

      const bound = await mutate(current => {
        const currentTask = current.tasks.find(t => t.id === task.id)
        if (!currentTask) throw new OpError(`Task "${task.id}" not found`, 'not_found', 404)
        const currentProject = current.projects.find(p => p.id === projectId)
        if (!currentProject || currentTask.projectId !== projectId || (currentProject.cwd ?? null) !== projectCwd) {
          throw new OpError('Task project or working directory changed; review before starting again', 'launch_context_changed', 409)
        }
        let step = applyOp(current, { action: 'link_session', taskId: currentTask.id, sessionId, sessionTitle: title, setActive: true, syncSpec: true })
        if (mode !== 'blank') {
          const currentStage = step.state.stages.find(s => s.id === step.result.task.statusId)
          const waiting = waitingStageForProject(step.state, step.result.task.projectId)
          if (currentStage?.category === 'unstarted' || (waiting && currentStage?.id === waiting.id)) {
            const started = firstStartedStage(step.state, step.result.task.projectId)
            if (started && started.id !== step.result.task.statusId) {
              step = applyOp(step.state, { action: 'move_task', taskId: currentTask.id, statusId: started.id })
              autoMove = { from: currentStage.id, to: started.id, version: step.result.task.version }
            }
          }
        }
        bindingAttempted = true
        return { state: step.state, result: { task: step.result.task } }
      })
      nextState = bound.state
      result = bound.result
      if (dispatchedBy || remoteGate.remoteMeta.targetMachineId) {
        recordDispatchedMeta(sessionId, {
          dispatchedBy, deskId, dispatchDepth, watch, taskId: task.id,
          ...(grantTier ? { grantTier } : {}), ...(autoDonePolicy ? { autoDonePolicy } : {}), ...remoteGate.remoteMeta,
        })
      }

      if (mode !== 'blank') {
        const lang = body.lang === 'zh' ? 'zh' : 'en'
        const promptText = typeof body.prompt === 'string' && body.prompt.trim()
          ? body.prompt.trim()
          : buildKickoffPrompt(nextState, result.task, { lang })
        const collected = body.includeImages === false
          ? { images: [], omittedCount: 0 }
          : await collectPromptImages(ctx, nextState, result.task, promptText)
        const send = images => ctx.sessionController.prompt({
          requestId: randomUUID(),
          sessionId,
          mode: 'queue',
          content: [{ type: 'text', text: promptText }, ...images],
        }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
        rememberInjected(sessionId, nextState, result.task)
        try {
          await send(collected.images)
          sentImages = collected.images.length
        } catch (error) {
          if (!collected.images.length || !isImageRejectionError(error)) throw error
          await send([])
          imagesFallback = true
        }
      }
    } catch (error) {
      injectedBySession.delete(sessionId)
      dispatchedMeta.delete(sessionId)
      let stagePreserved = false
      const cleanupErrors = []
      if (bindingAttempted) {
        await mutate(current => {
          const live = current.tasks.find(t => t.id === task.id)
          if (!live?.sessionIds.includes(sessionId)) return
          const undoMove = autoMove && live.version === autoMove.version && live.statusId === autoMove.to
            && current.stages.some(s => s.id === autoMove.from)
          let step = applyOp(current, { action: 'unlink_session', taskId: task.id, sessionId })
          if (undoMove) {
            step = applyOp(step.state, { action: 'move_task', taskId: task.id, statusId: autoMove.from })
          } else if (autoMove) {
            stagePreserved = true
          }
          return step
        }).catch(e => cleanupErrors.push(e.message))
      }
      try {
        if (!wsCtrl?.archiveSession) throw new Error('Session archive unavailable', { cause: error })
        await wsCtrl.archiveSession({ sessionId, stopActivity: true })
        if (worktree) {
          const cleanup = await worktrees.cleanupOf?.(sessionId, null)
          if (cleanup?.status === 'failed' || cleanup?.status === 'retained') {
            cleanupErrors.push(`Worktree ${cleanup.status}: ${worktree.path}`)
          }
        }
      } catch (e) {
        cleanupErrors.push(e?.message ?? String(e))
      }
      if (stagePreserved || cleanupErrors.length) {
        const message = [
          stagePreserved && (body.lang === 'zh' ? '启动失败，阶段已保留' : 'Start failed; current stage preserved'),
          error?.message ?? String(error),
          cleanupErrors.length && `Cleanup incomplete: ${cleanupErrors.join('; ')}`,
        ].filter(Boolean).join('. ')
        const original = error instanceof OpError ? error : null
        throw new OpError(message, original?.code ?? 'start_session_failed', original?.status ?? 500, {
          ...original?.details, stagePreserved, ...(cleanupErrors.length ? { cleanupErrors, sessionId } : {}),
        })
      }
      throw error
    }

    const runtimeSnap = buildRuntimeSnapshot(nextState, collectRuntimeSessionIds(nextState, [sessionId]))
    const sessionContext = await buildSessionContext(nextState, sessionId)
    return {
      ok: true,
      sessionId,
      taskId: task.id,
      identifier,
      cwd: worktree?.path ?? cwd,
      modelSelection: selectedModel,
      roleId,
      rev: nextState.rev,
      state: nextState,
      runtime: runtimeSnap,
      sessionContext,
      sentImages,
      imagesFallback,
      worktreeCreated: Boolean(worktree),
      ...(worktree && baseRef ? { baseRef } : {}),
      ...remoteGate.remoteMeta,
      dispatchedBy,
      deskId,
      dispatchDepth,
      watch,
    }
  }

  async function steerTaskSession({ taskId, task: taskRef, sessionId: explicitSid, message } = {}) {
    const text = typeof message === 'string' ? message.trim() : ''
    if (!text) throw new OpError('message is required', 'invalid_op', 400)
    const state = await readState()
    const targetTask = (taskId || taskRef) ? resolveTask(state, taskId ?? taskRef) : null
    if ((taskId || taskRef) && !targetTask) {
      throw new OpError(`Task "${taskId ?? taskRef}" not found`, 'not_found', 404)
    }
    const sid = (typeof explicitSid === 'string' && explicitSid.trim())
      ? explicitSid.trim()
      : (targetTask?.primarySessionId ?? targetTask?.sessionIds?.[0] ?? '')
    if (!sid) throw new OpError('No linked session found for task', 'not_found', 404)
    await ctx.sessionController.prompt({
      requestId: randomUUID(),
      sessionId: sid,
      mode: 'queue',
      content: [{ type: 'text', text }],
    }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
    return {
      ok: true,
      sessionId: sid,
      taskId: targetTask?.id ?? null,
      identifier: targetTask ? taskIdentifier(state, targetTask) : null,
    }
  }

  const offlineDispatchQueue = createOfflineDispatchQueue({ ctx, persistPath: registeredRoot ? join(registeredRoot, 'offline-queue.json') : null, executeDispatch: opts => startTaskSession(opts), onEvent: ev => emitBoardEvent('task-board/offline-queue', ev), logger: ctx.logger })
  void offlineDispatchQueue.hydrate()
  const taskBoardService = {
    async getState() {
      return readState()
    },
    async getRuntimeSnapshot() {
      const state = await readState()
      const sessions = buildRuntimeSnapshot(state)
      return {
        rev: state.rev,
        projects: state.projects,
        stages: state.stages,
        sessions,
        idleTasks: computeIdleTasks(state, sessions),
        dueRoutines: computeDueRoutines(state),
        tasksDir: fsStore.tasksDir,
        boardRoot: registeredRoot,
      }
    },
    async queryTasks(filter = {}) {
      const state = await readState()
      const sessions = buildRuntimeSnapshot(state)
      return queryTasks(state, filter, sessions)
    },
    async listRoutines() {
      const state = await readState()
      return state.routines ?? []
    },
    checkDueRoutines(opts = {}) {
      return checkDueRoutines(opts)
    },
    runOp(op, opCtx = {}, opts = {}) {
      return runOp(op, opCtx, opts)
    },
    startTaskSession(opts) {
      return startTaskSession(opts)
    },
    steerTaskSession(opts) {
      return steerTaskSession(opts)
    },
    acknowledgeSession(sid) {
      if (typeof sid === 'string' && sid.trim()) runtime.acknowledge(sid.trim())
    },
    getDispatchMeta(sid) {
      return sid ? (dispatchedMeta.get(sid) ?? null) : null
    },
    isDispatchedBy(sid, source) {
      return Boolean(sid && dispatchedMeta.get(sid)?.dispatchedBy === source)
    },
    listDispatchedSessions(source = null, deskId = null) {
      const out = []
      for (const [sid, meta] of dispatchedMeta.entries()) {
        if (source && meta.dispatchedBy !== source) continue
        if (deskId && meta.deskId !== deskId) continue
        out.push({ sessionId: sid, ...meta })
      }
      return out
    },
    hydrateDispatchedMeta(entries) {
      if (!Array.isArray(entries)) return 0
      let count = 0
      for (const item of entries) {
        if (!item || typeof item !== 'object' || typeof item.sessionId !== 'string' || !item.sessionId.trim()) continue
        recordDispatchedMeta(item.sessionId.trim(), item)
        count += 1
      }
      return count
    },
    onEvent(fn) {
      if (typeof fn !== 'function') return () => {}
      eventListeners.add(fn)
      return () => { eventListeners.delete(fn) }
    },
    getOfflineQueue(filter = {}) { return offlineDispatchQueue.list(filter) },
    cancelOfflineDispatch(queueId) { return offlineDispatchQueue.cancel(queueId) },
    wakeOfflineQueue(machine) { return offlineDispatchQueue.wakeForMachine(machine) },
  }
  if (typeof ctx.provide === 'function') {
    ctx.provide('taskBoard', taskBoardService)
  }
  globalThis[TASK_BOARD_BRIDGE_KEY] = taskBoardService
  ctx.effect(() => () => {
    offlineDispatchQueue.dispose()
    if (globalThis[TASK_BOARD_BRIDGE_KEY] === taskBoardService) {
      delete globalThis[TASK_BOARD_BRIDGE_KEY]
    }
    eventListeners.clear()
  }, 'task-board: bridge service')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: START_SESSION_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      try {
        const started = await startTaskSession(body)
        if (started.queued === true) return sendJson(res, 202, started, {}, req)
        sendJson(res, 200, {
          ok: true,
          sessionId: started.sessionId,
          cwd: started.cwd,
          worktreeCreated: started.worktreeCreated,
          roleId: started.roleId,
          modelSelection: started.modelSelection,
          rev: started.rev,
          state: started.state,
          runtime: started.runtime,
          sessionContext: started.sessionContext,
          sentImages: started.sentImages,
          imagesFallback: started.imagesFallback,
          ...(started.baseRef ? { baseRef: started.baseRef } : {}),
          ...(started.targetMachineId ? { targetMachineId: started.targetMachineId } : {}),
          ...(started.targetMachineTags ? { targetMachineTags: started.targetMachineTags } : {}),
          ...(started.machineSelector ? { machineSelector: started.machineSelector } : {}),
        }, {}, req)
      } catch (error) {
        sendOpError(res, error, 'start_session_failed')
      }
    },
  }), `task-board: POST ${START_SESSION_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OFFLINE_QUEUE_PATH,
    handler: (req, res, peer) => handleOfflineQueueHttp({ req, res, peer, requireOwner, sendJson, readJsonObject, parseQuery, queue: offlineDispatchQueue }),
  }), `task-board: ${OFFLINE_QUEUE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ACK_RUNTIME_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
      if (!sessionId) {
        return sendJson(res, 400, { ok: false, code: 'invalid_op', message: 'sessionId is required' })
      }
      runtime.acknowledge(sessionId)
      const state = await readState().catch(() => null)
      const runtimeSnap = buildRuntimeSnapshot(state, state ? collectRuntimeSessionIds(state, [sessionId]) : [sessionId])
      return sendJson(res, 200, { ok: true, runtime: runtimeSnap })
    },
  }), `task-board: POST ${ACK_RUNTIME_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ACK_SPEC_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      try {
        const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
        if (!sessionId) {
          throw new OpError('sessionId is required', 'invalid_op', 400)
        }
        const { state, result } = await runOp({
          action: 'ack_spec',
          sessionId,
          ...(body.taskId !== undefined ? { taskId: body.taskId } : {}),
          ...(body.task !== undefined ? { task: body.task } : {}),
          ...(body.specRev !== undefined ? { specRev: body.specRev } : {}),
        }, {}, { flushRuntime: true })
        const runtimeSnap = buildRuntimeSnapshot(state, collectRuntimeSessionIds(state, [sessionId]))
        return sendJson(res, 200, {
          ok: true,
          rev: state.rev,
          result,
          state,
          runtime: runtimeSnap,
        })
      } catch (error) {
        return sendOpError(res, error, 'ack_spec_failed')
      }
    },
  }), `task-board: POST ${ACK_SPEC_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: AS_BUILT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      try {
        const ref = body.taskId ?? body.task ?? body.id
        const state = await readState()
        const task = resolveTask(state, ref)
        if (!task) throw new OpError(`Task "${ref ?? ''}" not found`, 'not_found', 404)
        const identifier = taskIdentifier(state, task)
        const project = state.projects.find(p => p.id === task.projectId) ?? null
        const stage = state.stages.find(s => s.id === task.statusId) ?? null
        const primarySid = task.primarySessionId ?? task.sessionIds[0] ?? ''
        const asBuiltDaemon = resolveDaemonRegistry(ctx)
        const asBuiltRemote = resolveRemoteTarget({ task, project, ctx })
        const [sessionInfo, initialGit] = await Promise.all([
          primarySid ? resolveSessionInfo(primarySid).catch(() => ({ cwd: '', session: null, events: null })) : Promise.resolve({ cwd: '', session: null, events: null }),
          asBuiltDaemon && asBuiltRemote.machineId
            ? collectRemoteGitSummary(asBuiltDaemon, { machineId: asBuiltRemote.machineId, cwd: asBuiltRemote.remotePath || project?.cwd || '' })
            : collectGitSummary(project?.cwd || ''),
        ])
        const git = initialGit ?? (!project?.cwd && sessionInfo?.cwd ? await collectGitSummary(sessionInfo.cwd) : null)
        const events = sessionInfo?.events ?? []
        const assistantText = extractRecentAssistantText(events)
        const sessionRoute = extractLastSessionRoute(events)
        const configuredRoute = state.settings?.generateModel ?? null
        const evidences = Array.isArray(task.evidences) ? task.evidences : []
        const notes = Array.isArray(task.notes) ? task.notes : []
        const preferZh = /[\u4e00-\u9fff]/.test(`${task.title}\n${task.description}`)

        let section = null
        let source = 'fallback'
        const providedSection = body.applySection === true && typeof body.section === 'string' && body.section.trim()
          ? body.section
          : null
        if (providedSection) {
          section = providedSection
          source = typeof body.source === 'string' && body.source ? body.source : 'llm'
        } else {
          try {
            section = await distillAsBuiltWithLlm(ctx, {
              task,
              identifier,
              project,
              stage,
              git,
              evidences,
              notes,
              assistantText,
              sessionRoute,
              configuredRoute,
              preferZh,
            })
            if (section) source = 'llm'
          } catch (error) {
            ctx.logger?.warn?.(`task-board: as-built LLM distillation failed, using fallback: ${error?.message ?? error}`)
          }
          if (!section) {
            section = buildFallbackAsBuilt({
              stage,
              git,
              evidences,
              notes,
              assistantText,
              preferZh,
            })
            source = 'fallback'
          }
        }

        if (body.dryRun === true) {
          const previousDescription = task.description ?? ''
          const proposedDescription = upsertAsBuiltSection(previousDescription, section)
          return sendJson(res, 200, {
            ok: true,
            dryRun: true,
            taskId: task.id,
            identifier,
            previousDescription,
            proposedDescription,
            section,
            source,
          })
        }

        const { state: nextState, result } = await mutate(current => {
          const curTask = resolveTask(current, task.id)
          if (!curTask) throw new OpError(`Task "${task.id}" not found`, 'not_found', 404)
          const now = Date.now()
          const nextDescription = upsertAsBuiltSection(curTask.description, section)
          const updatedTask = {
            ...curTask,
            description: nextDescription,
            version: curTask.version + 1,
            updatedAt: now,
          }
          const tasks = current.tasks.map(t => (t.id === curTask.id ? updatedTask : t))
          return {
            state: pruneState({ ...current, rev: current.rev + 1, tasks }),
            result: { task: updatedTask },
          }
        })
        const runtimeSnap = buildRuntimeSnapshot(nextState, collectRuntimeSessionIds(nextState))
        return sendJson(res, 200, {
          ok: true,
          rev: nextState.rev,
          task: result.task,
          section,
          source,
          state: nextState,
          runtime: runtimeSnap,
        })
      } catch (error) {
        return sendOpError(res, error, 'as_built_failed')
      }
    },
  }), `task-board: POST ${AS_BUILT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: GENERATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
      if (!sessionId || sessionId.length > 200) {
        return sendJson(res, 400, { ok: false, code: 'invalid_session', message: 'sessionId is required' })
      }
      const mode = body.mode === undefined || body.mode === null || body.mode === '' ? 'create' : body.mode
      if (mode !== 'create' && mode !== 'update') {
        return sendJson(res, 400, { ok: false, code: 'invalid_mode', message: 'mode must be "create" or "update"' })
      }
      const targetTaskId = typeof body.targetTaskId === 'string' && body.targetTaskId.trim()
        ? body.targetTaskId.trim()
        : null
      const focus = typeof body.focus === 'string' ? body.focus.trim().slice(0, 600) : ''
      const lang = body.lang === 'zh' ? 'zh' : (body.lang === 'en' ? 'en' : '')
      const bodyCwd = typeof body.cwd === 'string' ? normalizeCwd(body.cwd) : null
      if (body.includeSubtasks !== undefined && body.includeSubtasks !== null && typeof body.includeSubtasks !== 'boolean') {
        return sendJson(res, 400, { ok: false, code: 'invalid_include_subtasks', message: 'includeSubtasks must be a boolean' })
      }
      const includeSubtasks = typeof body.includeSubtasks === 'boolean' ? body.includeSubtasks : undefined

      const controller = new AbortController()
      const onClose = () => {
        if (!res.writableEnded) controller.abort(new OpError('Request aborted by client', 'aborted', 499))
      }
      res.on?.('close', onClose)
      const timer = setTimeout(() => {
        controller.abort(new OpError('Task generation timed out', 'generate_timeout', 504))
      }, GENERATE_TIMEOUT_MS)
      timer.unref?.()

      try {
        const state = await readState()
        const sessionInfo = await resolveSessionInfo(sessionId)
        let events = Array.isArray(sessionInfo.events) ? sessionInfo.events : null
        let sessionCwd = sessionInfo.cwd || ''
        if (events === null && !sessionInfo.queriedDisk) {
          const sq = ctx.get?.('sessionQuery')
          if (typeof sq?.readSession === 'function') {
            try {
              const record = await sq.readSession(sessionId)
              if (Array.isArray(record?.events)) events = record.events
              if (!sessionCwd) {
                sessionCwd = events?.findLast(e => e?.type === 'workspace-root/change')?.data?.cwd ?? record?.session?.cwd ?? ''
              }
            } catch {}
          }
        }
        const effectiveCwd = normalizeCwd(sessionCwd) ?? bodyCwd ?? normalizeCwd(ctx.workingDirectory?.defaultDirectory) ?? null
        const generated = await generateTasksFromSession(ctx, {
          state,
          sessionId,
          events: Array.isArray(events) ? events : [],
          cwd: effectiveCwd,
          mode,
          targetTaskId,
          focus,
          lang,
          includeSubtasks,
          signal: controller.signal,
        })
        return sendJson(res, 200, {
          ok: true,
          mode,
          sessionId,
          generatedAt: Date.now(),
          route: generated.route,
          routeLabel: generated.routeLabel,
          includeSubtasks: generated.includeSubtasks,
          summary: generated.summary,
          draft: generated.draft,
        })
      } catch (error) {
        if (controller.signal.aborted && (res.writableEnded || res.destroyed)) return
        if (controller.signal.aborted && controller.signal.reason instanceof OpError) {
          if (controller.signal.reason.code === 'aborted') return
          return sendOpError(res, controller.signal.reason, 'generate_timeout')
        }
        if (controller.signal.aborted) return
        sendOpError(res, error, 'generate_failed')
      } finally {
        clearTimeout(timer)
        res.off?.('close', onClose)
      }
    },
  }), `task-board: POST ${GENERATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: GENERATE_TITLE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      const description = typeof body.description === 'string' ? body.description.trim() : ''
      if (!description) {
        return sendJson(res, 400, { ok: false, code: 'missing_description', message: 'description is required' })
      }
      const projectId = typeof body.projectId === 'string' ? body.projectId.trim().slice(0, 120) : ''
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim().slice(0, 200) : ''
      const lang = body.lang === 'zh' ? 'zh' : (body.lang === 'en' ? 'en' : '')
      const previousTitle = typeof body.previousTitle === 'string' ? body.previousTitle.trim().slice(0, 200) : ''

      const controller = new AbortController()
      const onClose = () => {
        if (!res.writableEnded) controller.abort(new OpError('Request aborted by client', 'aborted', 499))
      }
      res.on?.('close', onClose)
      const timer = setTimeout(() => {
        controller.abort(new OpError('Title generation timed out', 'generate_timeout', 504))
      }, GENERATE_TITLE_TIMEOUT_MS)
      timer.unref?.()

      try {
        const state = await readState()
        const project = projectId ? (state.projects.find(p => p.id === projectId) ?? null) : null
        const generated = await generateTaskTitle(ctx, {
          state,
          description,
          projectName: project?.name ?? '',
          sessionId,
          lang,
          previousTitle,
          signal: controller.signal,
        })
        return sendJson(res, 200, {
          ok: true,
          title: generated.title,
          route: generated.route,
          routeLabel: generated.routeLabel,
        })
      } catch (error) {
        if (controller.signal.aborted && (res.writableEnded || res.destroyed)) return
        if (controller.signal.aborted && controller.signal.reason instanceof OpError) {
          if (controller.signal.reason.code === 'aborted') return
          return sendOpError(res, controller.signal.reason, 'generate_timeout')
        }
        if (controller.signal.aborted) return
        sendOpError(res, error, 'generate_title_failed')
      } finally {
        clearTimeout(timer)
        res.off?.('close', onClose)
      }
    },
  }), `task-board: POST ${GENERATE_TITLE_PATH}`)

  ctx.on?.('agent/pre-step', async ({ agent, step, modelSelection, signal }, next) => {
    const decision = await next()
    if (decision.kind === 'reject' || signal?.aborted) return decision
    if (!Array.isArray(decision.messages)) return decision
    const sid = agent?.session?.id ?? ''
    if (isAcpSession(agent, modelSelection) && typeof step === 'number' && step > 1) return decision
    if (decision.messages.some(message => message?.source?.kind === SOURCE_KIND)) {
      if (sid) pendingMidTurnSync.delete(sid)
      return decision
    }

    let state
    try {
      state = await readState()
    } catch {
      return decision
    }
    if (signal?.aborted) return decision

    const activeTaskId = sid ? (state.sessionLinks?.[sid]?.activeTaskId ?? null) : null
    const activeTask = activeTaskId ? (state.tasks.find(t => t.id === activeTaskId) ?? null) : null
    if (sid && !activeTask) {
      injectedBySession.delete(sid)
      pendingPreStepCommits.delete(sid)
      pendingMidTurnSync.delete(sid)
    }

    const staleInfo = sid ? getSessionStaleStatus(state, sid) : null
    const isStaleActive = Boolean(staleInfo && staleInfo.stale && staleInfo.staleGate !== 'off')
    const mustWarnStale = Boolean(isStaleActive && !staleInfo.warnEmitted)

    const prevInjected = sid ? injectedBySession.get(sid) : undefined
    const curFingerprint = activeTask ? taskContextFingerprint(state, activeTask) : ''
    const surface = agent?.session?.surface
    const curReplaceGen = Number.isFinite(surface?.replaceGeneration) ? surface.replaceGeneration : undefined
    let stillVisibleOnSurface = true
    if (prevInjected && surface) {
      if (curReplaceGen !== undefined && prevInjected.replaceGeneration !== undefined && prevInjected.replaceGeneration !== curReplaceGen) {
        stillVisibleOnSurface = false
      } else if (typeof agent?.session?.deriveMessages === 'function') {
        try {
          const visible = agent.session.deriveMessages()
          if (Array.isArray(visible)) {
            stillVisibleOnSurface = visible.some(m => m?.source?.kind === SOURCE_KIND)
          }
        } catch {}
      }
    }
    const sameAsLast = Boolean(
      activeTask
      && prevInjected
      && stillVisibleOnSurface
      && prevInjected.taskId === activeTask.id
      && prevInjected.fingerprint === curFingerprint,
    )
    const shouldInjectActive = Boolean(activeTask && (!sameAsLast || mustWarnStale))

    const projectKeys = state.projects.map(p => p.key)
    const mentionedTasks = []
    const seenMentionIds = new Set(activeTask ? [activeTask.id] : [])
    if (projectKeys.length > 0) {
      for (const message of decision.messages) {
        if (!isUserPreStepMessage(message)) continue
        for (const text of extractTextFromBlocks(message.content)) {
          for (const match of findTaskIds(text, projectKeys)) {
            const resolved = resolveTask(state, match.identifier)
            if (resolved && !seenMentionIds.has(resolved.id)) {
              seenMentionIds.add(resolved.id)
              mentionedTasks.push(resolved)
              if (mentionedTasks.length >= MAX_CONTEXT_REFS) break
            }
          }
          if (mentionedTasks.length >= MAX_CONTEXT_REFS) break
        }
        if (mentionedTasks.length >= MAX_CONTEXT_REFS) break
      }
    }

    const baseText = formatPreStepContext(state, {
      activeTask: shouldInjectActive ? activeTask : null,
      mentionedTasks,
      tasksDir: fsStore.tasksDir,
      compact: Boolean(prevInjected?.usedPointers),
    })

    let text = baseText
    if (isStaleActive && (mustWarnStale || baseText)) {
      const taskFilePath = join(fsStore.tasksDir, `${staleInfo.identifier}.md`)
      const warningLine = `! [${staleInfo.identifier}] Spec updated (specRev @${staleInfo.boundSpecRev} -> @${staleInfo.publishedSpecRev}). Read ${taskFilePath} to sync latest requirements before editing code.`
      text = baseText ? `${warningLine}\n\n${baseText}` : warningLine
    }
    if (!text) return decision

    const injectedMessage = deepFreeze({
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text }],
      source: {
        kind: SOURCE_KIND,
        form: 'snapshot',
        sections: [{ name: 'task-board', text }],
      },
    })

    const usedPointers = Boolean(baseText && baseText.startsWith('<dsh-task-pointers'))
    const deferUntilCommit = decision.kind === 'enter' || Boolean(agent?.session?.surface)
    if (sid && ((isStaleActive && mustWarnStale) || (shouldInjectActive && activeTask))) {
      if (deferUntilCommit) {
        pendingPreStepCommits.delete(sid)
        pendingPreStepCommits.set(sid, {
          messageId: injectedMessage.id,
          markStaleWarned: Boolean(isStaleActive && mustWarnStale),
          remember: shouldInjectActive && activeTask
            ? { taskId: activeTask.id, fingerprint: curFingerprint, usedPointers, replaceGeneration: curReplaceGen }
            : null,
        })
        while (pendingPreStepCommits.size > MAX_INJECTED_ENTRIES) {
          const oldest = pendingPreStepCommits.keys().next().value
          if (oldest === undefined) break
          pendingPreStepCommits.delete(oldest)
        }
      } else {
        if (isStaleActive && mustWarnStale) {
          await runOp({ action: 'mark_stale_warned', sessionId: sid }, {}, { flushRuntime: true }).catch(() => {})
        }
        if (shouldInjectActive && activeTask) {
          rememberInjectedFingerprint(sid, activeTask.id, curFingerprint, { usedPointers, replaceGeneration: curReplaceGen })
          pendingMidTurnSync.delete(sid)
        }
      }
    }

    return {
      ...decision,
      messages: [...decision.messages, injectedMessage],
    }
  })

  ctx.on?.('session/event', (session, event) => {
    const sid = session?.id ?? ''
    if (!sid) return
    const type = event?.type
    if (type === 'compaction/summary') {
      injectedBySession.delete(sid)
      pendingPreStepCommits.delete(sid)
      return
    }
    if (type === 'user/message' && event?.data?.source?.kind === SOURCE_KIND) {
      const pending = pendingPreStepCommits.get(sid)
      if (!pending) return
      if (pending.messageId && event.data?.id && pending.messageId !== event.data.id) return
      pendingPreStepCommits.delete(sid)
      if (pending.remember) {
        rememberInjectedFingerprint(sid, pending.remember.taskId, pending.remember.fingerprint, {
          usedPointers: pending.remember.usedPointers,
          replaceGeneration: Number.isFinite(session?.surface?.replaceGeneration)
            ? session.surface.replaceGeneration
            : pending.remember.replaceGeneration,
        })
        pendingMidTurnSync.delete(sid)
      }
      if (pending.markStaleWarned) {
        void runOp({ action: 'mark_stale_warned', sessionId: sid }, {}, { flushRuntime: true }).catch(() => {})
      }
    }
  })

  ctx.inject(['tools'], toolCtx => {
    toolCtx.effect(() => toolCtx.on?.('tools/pre-execute', async (exec, next) => {
      if (!exec) return next()
      const sid = exec.agent?.session?.id ?? exec.agent?.id ?? ''
      if (!sid) return next()
      let state
      try {
        state = await readState()
      } catch {
        return next()
      }
      const staleInfo = getSessionStaleStatus(state, sid)
      if (!staleInfo || !staleInfo.stale || staleInfo.staleGate === 'off') return next()
      const taskFilePath = join(fsStore.tasksDir, `${staleInfo.identifier}.md`)
      const args = exec.arguments && typeof exec.arguments === 'object' ? exec.arguments : {}

      if (READ_ACK_TOOL_NAMES.has(exec.name)) {
        let readsLatestTask = false
        if (exec.name === 'board_read') {
          const ref = args.task ?? args.taskId
          if (args.action === 'get' && ref && resolveTask(state, ref)?.id === staleInfo.taskId) {
            readsLatestTask = true
          }
        } else {
          const rawPath = typeof args.path === 'string'
            ? args.path
            : (typeof args.file_path === 'string'
                ? args.file_path
                : (typeof args.filePath === 'string'
                    ? args.filePath
                    : (typeof args.Path === 'string' ? args.Path : '')))
          if (rawPath.trim()) {
            let expanded = rawPath.trim()
            if (expanded === '~') expanded = homedir()
            else if (expanded.startsWith('~/')) expanded = `${homedir()}${expanded.slice(1)}`
            const cwd = exec.agent?.session
              ? (ctx.workingDirectory?.get?.(exec.agent.session) ?? exec.agent.session?.header?.cwd ?? ctx.workingDirectory?.defaultDirectory ?? process.cwd())
              : (ctx.workingDirectory?.defaultDirectory ?? process.cwd())
            try {
              const [resolvedTarget, resolvedTaskFile] = await Promise.all([
                canonicalizeNearest(isAbsolute(expanded) ? expanded : resolvePath(cwd, expanded)),
                canonicalizeNearest(taskFilePath),
              ])
              if (resolvedTarget === resolvedTaskFile) readsLatestTask = true
            } catch {}
          }
        }
        if (readsLatestTask) {
          const res = await next()
          if (res?.kind !== 'deny') {
            await runOp({
              action: 'ack_spec',
              sessionId: sid,
              taskId: staleInfo.taskId,
              specRev: staleInfo.publishedSpecRev,
            }, {}, { flushRuntime: true }).catch(() => {})
          }
          return res
        }
      }

      if (staleInfo.staleGate === 'block' && staleInfo.warnEmitted && MUTATING_TOOL_NAMES.has(exec.name)) {
        runtime.recordStaleBlock(sid)
        return {
          kind: 'deny',
          reason: `STALE_SPEC: Task ${staleInfo.identifier} spec changed (@${staleInfo.boundSpecRev} -> @${staleInfo.publishedSpecRev}). Read ${taskFilePath} first to sync latest requirements and unlock editing.`,
        }
      }
      return next()
    }), 'task-board: stale-spec tool guard')

    toolCtx.effect(() => toolCtx.tools.register({
      name: READ_TOOL,
      host: 'independent',
      description: READ_TOOL_DESCRIPTION,
      isConcurrencySafe: () => true,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: READ_ACTIONS, description: 'Read operation to perform.' },
          task: { type: 'string', description: 'get: task id or identifier (e.g. PROJ-12).' },
          taskId: { type: 'string', description: 'get: alias for task.' },
          project: { type: 'string', description: 'list / routines: filter by project id, key, or name.' },
          projectId: { type: 'string', description: 'list / routines: alias for project.' },
          stage: { type: 'string', description: 'list: filter by stage id or name.' },
          statusId: { type: 'string', description: 'list: alias for stage.' },
          category: { type: 'string', enum: STAGE_CATEGORIES, description: 'list: filter by stage category.' },
          priority: { type: 'string', enum: PRIORITIES, description: 'list: filter by priority.' },
          label: { type: 'string', description: 'list: filter by label id or name.' },
          labelId: { type: 'string', description: 'list: alias for label.' },
          query: { type: 'string', description: 'list: case-insensitive search across identifier, title, and description.' },
          sessionId: { type: 'string', description: 'list: filter by linked session id.' },
          parentTaskId: { ...NULLABLE_STRING, description: 'list: filter by parent task id (null for top-level tasks).' },
          runtime: { type: 'string', enum: ['idle', 'running', 'ready', 'needs_attention'], description: 'list: filter by live session runtime state.' },
          includeClosed: { type: 'boolean', description: 'list: include completed and cancelled tasks.' },
          limit: { type: 'integer', description: 'list: maximum number of tasks to return.' },
          offset: { type: 'integer', description: 'list: pagination offset.' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const state = await readState()
        const action = args?.action
        const session = exec?.agent?.session ?? null
        const sessionId = session?.id ?? (typeof args?.sessionId === 'string' && args.sessionId.trim() ? args.sessionId.trim() : null)
        const cwd = session ? (ctx.workingDirectory?.get?.(session) ?? session?.header?.cwd ?? null) : null
        const runtimeSnap = buildRuntimeSnapshot(state, collectRuntimeSessionIds(state, sessionId ? [sessionId] : []))

        switch (action) {
          case 'schema':
            return {
              projects: state.projects,
              stages: state.stages,
              labels: state.labels,
              settings: state.settings,
              routinesCount: (state.routines ?? []).length,
            }
          case 'current': {
            const activeTaskId = sessionId ? (state.sessionLinks?.[sessionId]?.activeTaskId ?? null) : null
            const rawActive = activeTaskId ? (state.tasks.find(t => t.id === activeTaskId) ?? null) : null
            const rawActiveDepState = rawActive ? getTaskDependencyState(state, rawActive) : null
            const activeTask = rawActive
              ? {
                  ...rawActive,
                  identifier: taskIdentifier(state, rawActive),
                  stage: state.stages.find(s => s.id === rawActive.statusId) ?? null,
                  project: state.projects.find(p => p.id === rawActive.projectId) ?? null,
                  labels: rawActive.labelIds.map(id => state.labels.find(l => l.id === id)).filter(Boolean),
                  subtasks: summarizeSubtasks(state, rawActive.id),
                  unresolvedDependsOn: rawActiveDepState.unresolvedDependsOn,
                  cancelledDependsOn: rawActiveDepState.cancelledDependsOn,
                  dependents: rawActiveDepState.dependents,
                  isBlockedByDeps: rawActiveDepState.isBlockedByDeps,
                  links: rawActive.links ?? [],
                  images: resolveTaskImages(state, rawActive),
                  notes: rawActive.notes,
                  runtime: runtimeForTask(rawActive, runtimeSnap),
                }
              : null
            const linkedTasks = sessionId ? queryTasks(state, { sessionId, includeClosed: true }, runtimeSnap) : []
            const workspaceProject = cwd ? resolveProject(state, null, cwd) : null
            const projectTasks = workspaceProject
              ? queryTasks(state, { projectId: workspaceProject.id, includeClosed: false }, runtimeSnap)
              : []
            return {
              sessionId,
              cwd,
              activeTask,
              linkedTasks,
              projectTasks,
            }
          }
          case 'list': {
            const matched = queryTasks(state, args ?? {}, runtimeSnap)
            const offset = Number.isInteger(args?.offset) && args.offset > 0 ? args.offset : 0
            const limit = Number.isInteger(args?.limit) && args.limit > 0 ? args.limit : matched.length
            return {
              total: matched.length,
              tasks: matched.slice(offset, offset + limit),
            }
          }
          case 'get': {
            const ref = args?.task ?? args?.taskId
            const task = resolveTask(state, ref)
            if (!task) throw new OpError(`Task "${ref ?? ''}" not found`, 'not_found', 404)
            const depState = getTaskDependencyState(state, task)
            return {
              task,
              identifier: taskIdentifier(state, task),
              stage: state.stages.find(s => s.id === task.statusId) ?? null,
              project: state.projects.find(p => p.id === task.projectId) ?? null,
              labels: task.labelIds.map(id => state.labels.find(l => l.id === id)).filter(Boolean),
              subtasks: summarizeSubtasks(state, task.id),
              unresolvedDependsOn: depState.unresolvedDependsOn,
              cancelledDependsOn: depState.cancelledDependsOn,
              dependents: depState.dependents,
              isBlockedByDeps: depState.isBlockedByDeps,
              links: task.links ?? [],
              images: resolveTaskImages(state, task),
              runtime: runtimeForTask(task, runtimeSnap),
            }
          }
          case 'routines': {
            const allRoutines = Array.isArray(state.routines) ? state.routines : []
            const projectRef = args?.projectId ?? args?.project
            if (projectRef !== undefined && projectRef !== null && String(projectRef).trim() !== '') {
              const project = resolveProject(state, String(projectRef).trim())
              if (!project) return { routines: [] }
              return {
                routines: allRoutines.filter(r => r.projectId === null || r.projectId === project.id),
              }
            }
            return { routines: allRoutines }
          }
          default:
            throw new OpError(`action must be one of ${READ_ACTIONS.join(', ')}`)
        }
      },
    }), `task-board: ${READ_TOOL} tool`)

    toolCtx.effect(() => toolCtx.tools.register({
      name: WRITE_TOOL,
      host: 'independent',
      description: WRITE_TOOL_DESCRIPTION,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: WRITE_ACTIONS, description: 'Mutation action to perform.' },
          task: { type: 'string', description: 'Task id or identifier (e.g. PROJ-12).' },
          taskId: { type: 'string', description: 'Alias for task.' },
          id: { type: 'string', description: 'Entity id alias.' },
          project: { ...NULLABLE_STRING, description: 'Project id, key, or name (null for global routine).' },
          projectId: { ...NULLABLE_STRING, description: 'Alias for project.' },
          stage: { type: 'string', description: 'Target stage id or name.' },
          statusId: { type: 'string', description: 'Target stage id alias.' },
          stageId: { type: 'string', description: 'Stage id for update_stage / delete_stage.' },
          label: { type: 'string', description: 'Label name or id for delete_label.' },
          labelId: { type: 'string', description: 'Label id for update_label / delete_label.' },
          title: { type: 'string', description: 'Task title.' },
          description: { type: 'string', description: 'Task description in Markdown.' },
          priority: { type: 'string', enum: PRIORITIES, description: 'Task priority.' },
          position: { type: 'integer', description: 'Zero-based position within stage or category.' },
          dueAt: { ...NULLABLE_STRING, description: 'Due date in YYYY-MM-DD format or null.' },
          labels: { type: 'array', items: { type: 'string' }, description: 'Replace labels by name or id (auto-creates missing label names by default).' },
          labelIds: { type: 'array', items: { type: 'string' }, description: 'Replace labels by id.' },
          addLabels: { type: 'array', items: { type: 'string' }, description: 'Labels to add by name or id.' },
          removeLabels: { type: 'array', items: { type: 'string' }, description: 'Labels to remove by name or id.' },
          autoCreateLabels: { type: 'boolean', description: 'Whether unknown label names are automatically created.' },
          parent: { ...NULLABLE_STRING, description: 'Parent task id or identifier (null to detach).' },
          parentTaskId: { ...NULLABLE_STRING, description: 'Alias for parent.' },
          dependsOn: {
            oneOf: [{ type: 'array', items: { type: 'string' } }, { type: 'null' }],
            description: 'Replace prerequisite task dependencies by uid or identifier (max 16, cross-project allowed; null or [] to clear).',
          },
          addDependsOn: {
            type: 'array',
            items: { type: 'string' },
            description: 'update: add prerequisite task dependencies by uid or identifier.',
          },
          removeDependsOn: {
            type: 'array',
            items: { type: 'string' },
            description: 'update: remove prerequisite task dependencies by uid or identifier.',
          },
          cwd: { ...NULLABLE_STRING, description: 'Workspace directory path.' },
          sessionId: { type: 'string', description: 'Session id (defaults to current session when omitted).' },
          linkCurrentSession: { type: 'boolean', description: 'create: link and activate the new task on the current session.' },
          setActive: { type: 'boolean', description: 'link_session: mark linked task as active for the session.' },
          setActiveSession: { type: 'boolean', description: 'create: whether to mark linked session active.' },
          makePrimary: { type: 'boolean', description: 'link_session: set session as primarySessionId.' },
          kind: { type: 'string', description: 'link_resource / unlink_resource: artifact (bare ID), file (task doc/spec/diagram only, not source code or AGENTS.md/SKILL.md), or github; add_evidence: evidence kind slug (e.g. check, runtime_verify).' },
          evidenceKind: { type: 'string', description: 'add_evidence: alias for kind.' },
          evidenceId: { type: 'string', description: 'add_evidence / delete_evidence: evidence id.' },
          summary: { type: 'string', description: 'add_evidence: concise verification summary.' },
          uri: { ...NULLABLE_STRING, description: 'add_evidence: optional link, file path, or log reference.' },
          attachments: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                kind: { type: 'string', enum: EVIDENCE_ATTACHMENT_KINDS },
                ref: { type: 'string', description: 'For artifact, supply a bare artifact ID only.' },
                title: NULLABLE_STRING,
                cwd: NULLABLE_STRING,
              },
              required: ['kind', 'ref'],
              additionalProperties: false,
            },
            description: 'add_evidence: structured deliverable attachments (image, artifact, file, url; local image paths auto-import into DSH attachments).',
          },
          path: { type: 'string', description: 'attach_image: local workspace image file path (png/jpg/webp/gif) to persist into DSH attachments.' },
          specRev: { type: 'integer', description: 'ack_spec: acknowledged publishedSpecRev.' },
          staleGate: { type: 'string', enum: STALE_GATES, description: 'create_project / update_project: stale spec gate mode (off, warn, block).' },
          requiredEvidences: { type: 'array', items: { type: 'string' }, description: 'create_project / update_project: required verification evidence kinds for completion.' },
          ref: { type: 'string', description: 'link_resource / unlink_resource: bare artifact ID, GitHub PR/Issue URL, or workspace document path (specs/plans/docs/diagrams, not source code or agent instruction files).' },
          subtype: { type: 'string', enum: GITHUB_SUBTYPES, description: 'link_resource: GitHub subtype (pr or issue).' },
          linkId: { type: 'string', description: 'unlink_resource: linked resource id.' },
          expectedVersion: { type: 'integer', description: 'Optimistic concurrency version check.' },
          expected_version: { type: 'integer', description: 'Alias for expectedVersion.' },
          cascade: { type: 'boolean', description: 'delete: also delete descendant subtasks.' },
          body: { type: 'string', description: 'add_note / update_note: note body text.' },
          text: { type: 'string', description: 'add_note / update_note: alias for body.' },
          noteId: { type: 'string', description: 'update_note / delete_note: target note id.' },
          author: { type: 'string', enum: ['agent', 'user'], description: 'add_note: note author (defaults to agent).' },
          items: { type: 'array', items: { type: 'object' }, description: 'bulk_create / bulk_update: batch payload items.' },
          name: { type: 'string', description: 'Stage, label, or project name.' },
          key: { type: 'string', description: 'Project identifier prefix (2-12 uppercase characters).' },
          color: { type: 'string', description: 'Hex color (#rrggbb) for stage, label, or project.' },
          category: { type: 'string', enum: STAGE_CATEGORIES, description: 'Stage semantic category.' },
          collapsedByDefault: { type: 'boolean', description: 'Stage default collapsed state.' },
          stageIds: { type: 'array', items: { type: 'string' }, description: 'reorder_stages: ordered stage ids.' },
          moveToStageId: { type: 'string', description: 'delete_stage: destination stage id for tasks.' },
          moveToStage: { type: 'string', description: 'delete_stage: destination stage id or name.' },
          moveToProjectId: { type: 'string', description: 'delete_project: destination project id for tasks.' },
          routineId: { type: 'string', description: 'update_routine / delete_routine / run_routine / create: target routine id.' },
          cadenceDays: { oneOf: [{ type: 'integer' }, { type: 'null' }], description: 'create_routine / update_routine: suggested cadence in days (1-365) or null.' },
          useWorktree: { type: 'boolean', description: 'create_routine / update_routine / run_routine (autoStart): whether runs default to or enable creating a git worktree.' },
          autoStart: { type: 'boolean', description: 'run_routine: automatically start a task session using the routine useWorktree and modelSelection defaults (default false).' },
          mode: { type: 'string', enum: ['brief', 'blank'], description: 'run_routine (autoStart): session kickoff mode (brief or blank, default brief).' },
          branchName: { type: 'string', description: 'run_routine (autoStart): optional git worktree branch name override when useWorktree is enabled.' },
          baseRef: { type: 'string', description: 'run_routine (autoStart): optional git base ref override when useWorktree is enabled.' },
          roleId: { type: 'string', description: 'run_routine (autoStart): optional role id to assign to the started session.' },
          prompt: { type: 'string', description: 'run_routine (autoStart): optional kickoff prompt override when mode is brief.' },
          lang: { type: 'string', enum: ['en', 'zh'], description: 'run_routine (autoStart): kickoff prompt language (en or zh).' },
          includeImages: { type: 'boolean', description: 'run_routine (autoStart): whether to include task images in the kickoff prompt.' },
          pinned: { type: 'boolean', description: 'create_routine / update_routine: pin routine.' },
          modelSelection: {
            oneOf: [
              {
                type: 'object',
                properties: {
                  provider: { type: 'string' },
                  model: { type: 'string' },
                  reasoningEffort: NULLABLE_STRING,
                },
                required: ['provider', 'model'],
                additionalProperties: false,
              },
              { type: 'null' },
            ],
            description: 'create_routine / update_routine / run_routine (autoStart): default or override model selection { provider, model, reasoningEffort? } or null.',
          },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        if (!WRITE_ACTIONS.includes(args?.action)) {
          throw new OpError(`action must be one of ${WRITE_ACTIONS.join(', ')}`)
        }
        const session = exec?.agent?.session ?? null
        const callerSessionId = session?.id ?? null
        const callerCwd = session ? (ctx.workingDirectory?.get?.(session) ?? session?.header?.cwd ?? null) : null
        if (args.action === 'attach_image') {
          const { rev, asset, url } = await importLocalImageAsAsset(args.path, args.cwd ?? callerCwd, args.name ?? args.title)
          return { ok: true, rev, asset: { ...asset, url } }
        }
        const opCtx = {
          author: 'agent',
          enforceGates: true,
          ...(callerSessionId ? { sessionId: callerSessionId } : {}),
          ...(callerCwd ? { cwd: callerCwd } : {}),
        }
        const op = normalizeWriteOp(args)
        if (op.action === 'add_evidence' && Array.isArray(op.attachments) && typeof ctx.get?.('attachments')?.saveImage === 'function') {
          const isLocalImageAttachment = item => Boolean(
            item && typeof item === 'object'
            && String(item.kind ?? '').trim().toLowerCase() === 'image'
            && typeof item.ref === 'string'
            && item.ref.trim() !== ''
            && !item.ref.trim().startsWith('/task-board/asset?id=')
            && !/^https?:\/\//i.test(item.ref.trim()),
          )
          if (op.attachments.some(isLocalImageAttachment)) {
            const snap = await readState()
            const taskRef = op.taskId ?? op.task ?? op.id
            const targetTask = resolveTask(snap, taskRef)
            if (!targetTask) throw new OpError(`Task "${taskRef ?? ''}" not found`, 'not_found', 404)
            const taskProjectCwd = snap.projects.find(p => p.id === targetTask.projectId)?.cwd ?? null
            const importedByKey = new Map()
            const nextAttachments = []
            for (const item of op.attachments) {
              if (!isLocalImageAttachment(item)) {
                nextAttachments.push(item)
                continue
              }
              const trimmedRef = item.ref.trim()
              const effectiveCwd = item.cwd ?? taskProjectCwd ?? callerCwd
              const cacheKey = `${trimmedRef}\0${effectiveCwd ?? ''}`
              let imported = importedByKey.get(cacheKey)
              if (!imported) {
                try {
                  imported = await importLocalImageAsAsset(trimmedRef, effectiveCwd, item.title)
                } catch (error) {
                  if (error instanceof OpError) throw error
                  throw new OpError(`Failed to import image "${trimmedRef}": ${error?.message ?? error}`, 'image_import_failed', 400)
                }
                importedByKey.set(cacheKey, imported)
              }
              const rewritten = {
                ...item,
                kind: 'image',
                ref: imported.url,
                ...(!item.title && imported.asset.name ? { title: imported.asset.name } : {}),
              }
              delete rewritten.cwd
              nextAttachments.push(rewritten)
            }
            op.attachments = nextAttachments
          }
        }
        const { state, result } = await runOp(op, opCtx, { flushRuntime: RUNTIME_FLUSH_ACTIONS.has(op.action) })
        return { ok: true, rev: state.rev, ...result }
      },
    }), `task-board: ${WRITE_TOOL} tool`)
  })
}
