import { randomUUID } from 'node:crypto'
import { readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import {
  collectSessionArtifacts,
  deleteMemorialFiles,
  readArtifactPreview,
  readMemorialSession,
  resolveMemorialAssetFile,
  saveUploadedAsset,
} from './artifacts.js'
import {
  BOARD_COLORS,
  BOARD_NODE_TYPES,
  BoardCapacityError,
  formatBoardFeedback,
} from './board.js'
import { attachDshFsHostRuntime } from './dsh-fs.js'
import { createMemorialFsStore, getMemorialDirPath } from './fs-store.js'
import { DEFAULT_GENERATE_PROMPT, generateMemorialFromSession, resolveBackgroundRoute, resolveRouteLabel, resolveSessionRoute } from './generator.js'
import { createRuntimeTracker } from './runtime.js'
import { attachSessionLifecycleBus, setBoundedMap } from './session-lifecycle.js'
import { SKILL_CONTENT, SKILL_DESCRIPTION, SKILL_NAME, SKILL_WHEN_TO_USE } from './skill.js'
import {
  ATTACHMENT_KINDS,
  DISPATCH_MODES,
  DOMAIN_SPEC,
  EVIDENCE_STATUSES,
  INLINE_FEEDBACK_THRESHOLD_BYTES,
  OpError,
  REVIEW_STATUSES,
  SECTION_TYPES,
  applyNormalizedOp,
  applyOp,
  assertNotFrozen,
  assertReviewed,
  buildDispatchPrompt,
  extractMarkdownImagePaths,
  findMemorial,
  findMemorialsBySession,
  formatFeedbackBlock,
  latestRevisionOf,
  markAnnotationsSent,
  normalizeState,
  pendingDraftGroups,
  pruneState,
  validSessionId,
} from './state.js'

export const name = 'memorial'
export const inject = ['storageDomain', 'webServer', 'connection', 'sessionController', 'modelController']

export const STATE_PATH = '/memorial/state'
export const OP_PATH = '/memorial/op'
export const COLLECT_PATH = '/memorial/collect'
export const ARTIFACT_PATH = '/memorial/artifact'
export const ASSET_PATH = '/memorial/asset'
export const UPLOAD_PATH = '/memorial/upload'
export const DISPATCH_PATH = '/memorial/dispatch'
export const SETTINGS_PATH = '/memorial/settings'
export const GENERATE_PATH = '/memorial/generate'
export const SUBMIT_TOOL = 'memorial_submit'
export const READ_TOOL = 'memorial_read'
export const BOARD_TOOL = 'memorial_board'
export const SOURCE_KIND = 'memorial'
export const PROVIDER_NAME = 'dsh-memorial'
export const MEMORIAL_BRIDGE_KEY = Symbol.for('dsh-plugins.memorial.v1')

const MAX_PENDING_DISPATCH_SESSIONS = 200
const PENDING_DISPATCH_TTL_MS = 30 * 60_000

const MAX_BODY_BYTES = 256 * 1024
const MAX_OP_BODY_BYTES = 1024 * 1024
const MAX_DISPATCH_BODY_BYTES = 8 * 1024 * 1024
const MAX_UPLOAD_BODY_BYTES = 14 * 1024 * 1024
const MAX_DISPATCH_SNAPSHOTS = 3
const MAX_SNAPSHOT_DECODED_BYTES = 2 * 1024 * 1024
const SNAPSHOT_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp'])
const MEMORIAL_ASSETS_DIR_RE = /(?:^|[\\/])\.dsh[\\/]memorial-assets[\\/]/
const PROMPT_TIMEOUT_MS = 30_000

function normalizeDispatchSnapshots(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return []
  const out = []
  for (const item of raw) {
    if (out.length >= MAX_DISPATCH_SNAPSHOTS) break
    if (!item || typeof item !== 'object') continue
    const mediaType = typeof item.mediaType === 'string' ? item.mediaType.trim().toLowerCase() : ''
    if (!SNAPSHOT_MIMES.has(mediaType)) continue
    let data = typeof item.data === 'string' ? item.data.trim() : ''
    if (!data) continue
    const commaIdx = data.indexOf(',')
    if (data.startsWith('data:') && commaIdx > 0) data = data.slice(commaIdx + 1).trim()
    data = data.replace(/\s+/g, '')
    if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) continue
    const decoded = Buffer.from(data, 'base64')
    if (decoded.byteLength === 0 || decoded.byteLength > MAX_SNAPSHOT_DECODED_BYTES) continue
    const rawName = typeof item.name === 'string' ? item.name.replace(/[\r\n/\\]+/g, ' ').trim().slice(0, 80) : ''
    const ext = mediaType === 'image/jpeg' ? 'jpg' : (mediaType === 'image/webp' ? 'webp' : 'png')
    const fileName = rawName || `memorial-annotation-${out.length + 1}.${ext}`
    const annotationShortIds = Array.isArray(item.annotationShortIds)
      ? item.annotationShortIds.map(s => (typeof s === 'string' ? s.trim().slice(0, 16) : '')).filter(Boolean).slice(0, 16)
      : []
    out.push({ mediaType, data, name: fileName, annotationShortIds })
  }
  return out
}

function isImageRejectionError(error) {
  if (!error || typeof error !== 'object') return false
  const code = String(error.code ?? '')
  const reason = String(error.data?.reason ?? error.details?.reason ?? '')
  const msg = String(error.message ?? '')
  return (
    code === 'session/attachment-invalid'
    || reason === 'MODEL_DOES_NOT_SUPPORT_IMAGES'
    || /image input|does not support image|attachment-invalid/i.test(msg)
  )
}

function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const child of Object.values(value)) deepFreeze(child)
  return value
}

function sendJson(res, status, payload, headers = {}) {
  if (res.writableEnded || res.destroyed) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.end(JSON.stringify(payload))
}

function requireOwner(res, peer) {
  if (peer?.principal?.kind === 'owner') return true
  if (!res.writableEnded && !res.destroyed) {
    res.statusCode = peer === undefined ? 401 : 403
    res.end()
  }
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

function sendOpError(res, error, fallbackCode = 'internal_error') {
  if (error instanceof OpError || error instanceof BoardCapacityError) {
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

function parseQuery(req) {
  return new URL(req.url ?? '/', 'http://127.0.0.1').searchParams
}

function collectRuntimeIds(state, extra = []) {
  const ids = new Set()
  for (const m of state.memorials) {
    if (m.sessionId) ids.add(m.sessionId)
  }
  for (const sid of extra) {
    if (typeof sid === 'string' && sid) ids.add(sid)
  }
  return ids
}

function buildInjectedMessage(memorialId, formatted, turn, requestId) {
  return deepFreeze(structuredClone({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: formatted.text }],
    source: {
      kind: SOURCE_KIND,
      form: 'notice',
      summary: formatted.summary,
      memorialId,
      annotationIds: formatted.annotationIds,
      ...(requestId ? { requestId } : {}),
      ...(Number.isInteger(turn) && turn > 0 ? { turn } : {}),
    },
  }))
}

const MAX_LINKED_TASK_CACHE = 500

function extractSelectedOptions(memorial) {
  const picked = memorial?.pickedOptions
  if (!picked || typeof picked !== 'object') return []
  const latestRev = latestRevisionOf(memorial)
  const sectionsById = new Map(
    (Array.isArray(latestRev?.sections) ? latestRev.sections : [])
      .filter(sec => sec && typeof sec.id === 'string')
      .map(sec => [sec.id, sec]),
  )
  const out = []
  for (const [sectionId, rawIds] of Object.entries(picked)) {
    const ids = Array.isArray(rawIds) ? rawIds : []
    const section = sectionsById.get(sectionId)
    const optionsById = new Map(
      (Array.isArray(section?.options) ? section.options : [])
        .filter(opt => opt && typeof opt.id === 'string')
        .map(opt => [opt.id, opt]),
    )
    for (const optionId of ids) {
      if (typeof optionId !== 'string' || !optionId) continue
      const opt = optionsById.get(optionId)
      out.push({
        sectionId,
        optionId,
        title: typeof opt?.title === 'string' && opt.title.trim() ? opt.title.trim() : optionId,
      })
    }
  }
  return out
}

export function apply(ctx) {
  let closed = false
  let tail = Promise.resolve()
  const pendingDispatches = new Map()
  const removePendingDispatch = (sessionId, requestId) => {
    const queue = pendingDispatches.get(sessionId)
    if (!queue) return
    clearTimeout(queue.get(requestId)?.timer)
    queue.delete(requestId)
    if (!queue.size) pendingDispatches.delete(sessionId)
  }
  const clearPendingDispatches = sessionId => {
    for (const entry of pendingDispatches.get(sessionId)?.values() ?? []) clearTimeout(entry.timer)
    pendingDispatches.delete(sessionId)
  }
  const queueFeedback = async (memorial, mode, formatted, content) => {
    const { sessionId } = memorial
    const requestId = randomUUID()
    const queue = pendingDispatches.get(sessionId) ?? new Map()
    const entry = {
      requestId, memorialId: memorial.id, formatted, mode,
      versions: new Map(memorial.annotations.map(a => [a.id, a.updatedAt])),
      timer: setTimeout(() => removePendingDispatch(sessionId, requestId), PENDING_DISPATCH_TTL_MS),
    }
    entry.timer.unref?.()
    queue.set(requestId, entry)
    setBoundedMap(pendingDispatches, sessionId, queue, MAX_PENDING_DISPATCH_SESSIONS)
    try {
      await ctx.sessionController.prompt({ requestId, sessionId, mode: 'queue', content }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
      return entry
    } catch (error) {
      removePendingDispatch(sessionId, requestId)
      throw error
    }
  }
  const readSessionTitle = session => {
    if (!session) return ''
    const snapshot = ctx.get?.('sessionTitle')?.get?.(session)
    return snapshot?.displayTitle?.trim() || session.header?.displayTitle?.trim()
      || snapshot?.title?.trim() || session.header?.title?.trim() || ''
  }
  const forDisplay = state => {
    const agents = ctx.get?.('agents')
    if (!agents?.get) return state
    const memorials = state.memorials.map(m => {
      const title = m.sessionId && readSessionTitle(agents.get(m.sessionId)?.session)
      return title ? { ...m, sessionTitle: title } : m
    })
    return { ...state, memorials }
  }
  const bus = attachDshFsHostRuntime(ctx)
  let fsStore = null
  const linkedTaskByMemorial = new Map()

  const rememberLinkedTask = (memorialId, taskId) => {
    const cleanTask = typeof taskId === 'string' ? taskId.trim() : ''
    if (!memorialId || !cleanTask) return
    linkedTaskByMemorial.delete(memorialId)
    linkedTaskByMemorial.set(memorialId, cleanTask)
    while (linkedTaskByMemorial.size > MAX_LINKED_TASK_CACHE) {
      const oldest = linkedTaskByMemorial.keys().next().value
      if (oldest === undefined) break
      linkedTaskByMemorial.delete(oldest)
    }
  }

  const buildMemorialEventPayload = (memorial, taskIdOverride = null) => {
    const latestRev = latestRevisionOf(memorial)
    const resolvedTaskId = (typeof taskIdOverride === 'string' && taskIdOverride.trim() ? taskIdOverride.trim() : null)
      ?? linkedTaskByMemorial.get(memorial.id)
      ?? null
    return {
      memorialId: memorial.id,
      title: memorial.title,
      status: memorial.reviewStatus,
      reviewStatus: memorial.reviewStatus,
      frozen: Boolean(memorial.frozen),
      kind: memorial.kind,
      sessionId: memorial.sessionId ?? null,
      taskId: resolvedTaskId,
      selectedOptions: extractSelectedOptions(memorial),
      pickedOptions: memorial.pickedOptions ?? {},
      author: latestRev?.author ?? null,
      summary: latestRev?.summary?.conclusion ?? '',
      hasDecisions: Boolean(!memorial.frozen && (Array.isArray(memorial.sections) ? memorial.sections : latestRev?.sections ?? []).some(s => s?.type === 'decision')),
      ts: Date.now(),
    }
  }

  const readState = async () => {
    await tail
    const domain = await ready
    return normalizeState(domain.global.get())
  }

  const mutate = (fn, options = {}) => {
    const task = tail.then(async () => {
      if (closed) throw new OpError('memorial plugin is unloading', 'unloading', 503)
      const domain = await ready
      const current = normalizeState(domain.global.get())
      const next = await fn(current)
      if (!next) return { state: current, result: null }
      if (next.state !== current) {
        await domain.global.set(next.state)
        if (!options.skipDiskSync) {
          await fsStore?.syncStateToDisk(current, next.state).catch(error => {
            ctx.logger?.warn?.(`memorial: disk sync failed: ${error?.message ?? error}`)
          })
        }
        bus.emitChange({
          mount: 'memorials',
          rev: next.state.rev,
          ...(options.changePath ? { path: options.changePath } : {}),
        })
        const prevById = new Map(current.memorials.map(m => [m.id, m]))
        const nextIds = new Set(next.state.memorials.map(m => m.id))
        for (const oldId of prevById.keys()) {
          if (!nextIds.has(oldId)) linkedTaskByMemorial.delete(oldId)
        }
        const taskIdHint = typeof options.taskId === 'string' && options.taskId.trim() ? options.taskId.trim() : null
        for (const m of next.state.memorials) {
          const prev = prevById.get(m.id)
          if (!prev) {
            if (taskIdHint) rememberLinkedTask(m.id, taskIdHint)
            if (!closed) {
              try { ctx.emit?.('memorial/created', buildMemorialEventPayload(m, taskIdHint)) } catch {}
            }
            continue
          }
          if (taskIdHint && !linkedTaskByMemorial.has(m.id)) rememberLinkedTask(m.id, taskIdHint)
          const newlyFrozen = !prev.frozen && Boolean(m.frozen)
          const newlyDone = prev.reviewStatus !== 'done' && m.reviewStatus === 'done'
          if (options.reviewed && (newlyFrozen || newlyDone) && !closed) {
            try { ctx.emit?.('memorial/decided', buildMemorialEventPayload(m, taskIdHint)) } catch {}
          }
        }
      }
      return next
    })
    tail = task.catch(() => {})
    return task
  }

  fsStore = createMemorialFsStore({
    readState,
    mutate,
    logger: ctx.logger,
  })

  let disposeMount = () => {}
  const registerMount = mountRoot => {
    disposeMount()
    disposeMount = bus.registerMount({
      id: 'memorials',
      plugin: 'dsh-memorial',
      scope: 'global-rw',
      root: mountRoot,
      mode: 'rw',
      schemaFile: join(mountRoot, '_SCHEMA.md'),
      summary: 'Memorial briefs, boards, annotations, decisions (<memId>/brief.md, board.json)',
      validateWrite: async input => {
        await ready
        return fsStore.validateWrite(input)
      },
      commitWrite: async input => {
        await ready
        return fsStore.commitWrite(input)
      },
      restore: async files => {
        await ready
        return fsStore.restoreFromBackup(files)
      },
    })
  }

  const ready = (async () => {
    const domain = await openDomain(ctx)
    if (closed) {
      await domain.close().catch(() => {})
      return domain
    }
    await fsStore.initialize(domain).catch(error => {
      ctx.logger?.warn?.(`memorial: DSH-FS init failed: ${error?.message ?? error}`)
    })
    if (!closed) {
      const canonicalRoot = fsStore.getCanonicalRoot()
      if (canonicalRoot && canonicalRoot !== fsStore.root) {
        registerMount(canonicalRoot)
      }
    }
    return domain
  })()
  ready.catch(error => ctx.logger?.warn?.(`memorial: cannot open storage: ${error?.message ?? error}`))

  registerMount(fsStore.root)

  const runtime = createRuntimeTracker(ctx)
  const lifecycle = attachSessionLifecycleBus(ctx)
  lifecycle.on('session/archived', ({ sessionIds }) => {
    for (const sid of sessionIds) clearPendingDispatches(sid)
  })

  const runOp = (op, opCtx = {}) => mutate(
    current => applyNormalizedOp(current, op, opCtx),
    {
      taskId: op?.taskId ?? op?.linkedTaskId ?? opCtx?.taskId ?? null,
      reviewed: opCtx.author === 'user' && ['freeze', 'set_review_status', 'bulk_review_status'].includes(op?.action),
    },
  )

  const memorialService = {
    version: 1,
    async createMemorial(input = {}, opCtx = {}) {
      await ready
      const title = typeof input.title === 'string' ? input.title.trim() : ''
      if (!title) throw new OpError('title is required')
      const rawOptions = Array.isArray(input.options)
        ? input.options
            .map(item => (typeof item === 'string'
              ? { title: item.trim(), description: '' }
              : (item && typeof item === 'object' && typeof item.title === 'string'
                ? {
                    title: item.title.trim(),
                    description: typeof item.description === 'string' ? item.description.trim() : '',
                    recommended: Boolean(item.recommended),
                  }
                : null)))
            .filter(item => item && item.title)
        : []
      const sections = Array.isArray(input.sections) && input.sections.length > 0
        ? input.sections
        : (rawOptions.length > 0
            ? [{
                id: 'sec_decision',
                type: 'decision',
                title: 'Options',
                prompt: typeof input.decisionPrompt === 'string' && input.decisionPrompt.trim()
                  ? input.decisionPrompt.trim()
                  : 'Choose the preferred option',
                multiSelect: Boolean(input.multiSelect),
                options: rawOptions.map((opt, idx) => ({
                  id: `opt_${idx + 1}`,
                  title: opt.title,
                  description: opt.description ?? '',
                  recommended: opt.recommended ?? idx === 0,
                })),
              }]
            : [])
      const conclusion = typeof input.conclusion === 'string' && input.conclusion.trim()
        ? input.conclusion.trim()
        : (typeof input.summary === 'string' && input.summary.trim() ? input.summary.trim().slice(0, 240) : title)
      const body = typeof input.body === 'string' && input.body.trim()
        ? input.body.trim()
        : (typeof input.summary === 'string' && input.summary.trim() ? input.summary.trim() : 'Decision brief awaiting owner review.')
      const { state, result } = await runOp({
        action: 'submit',
        createNew: true,
        title,
        body,
        conclusion,
        summary: {
          conclusion,
          ...(typeof input.impact === 'string' && input.impact.trim() ? { impact: input.impact.trim() } : {}),
          ...(typeof input.unverified === 'string' && input.unverified.trim() ? { unverified: input.unverified.trim() } : {}),
          ...(sections.length > 0 ? { decisionPrompt: sections[0].prompt ?? 'Choose the preferred option' } : {}),
        },
        sections,
        author: input.author ?? opCtx.author ?? 'agent',
        ...(typeof input.sessionId === 'string' && input.sessionId.trim() ? { sessionId: input.sessionId.trim() } : {}),
        ...(typeof input.sessionTitle === 'string' && input.sessionTitle.trim() ? { sessionTitle: input.sessionTitle.trim() } : {}),
        ...(typeof input.workspacePath === 'string' && input.workspacePath.trim() ? { workspacePath: input.workspacePath.trim() } : {}),
        ...(typeof input.reviewStatus === 'string' ? { reviewStatus: input.reviewStatus } : {}),
      }, {
        author: opCtx.author ?? 'agent',
        sessionId: opCtx.sessionId ?? input.sessionId ?? '',
        cwd: opCtx.cwd ?? input.workspacePath ?? '',
        taskId: input.taskId ?? input.linkedTaskId ?? opCtx.taskId ?? null,
      })
      const memorial = result?.memorial
      if (!memorial?.id) throw new OpError('Failed to create memorial')
      const briefPath = join(getMemorialDirPath(memorial.id), 'brief.md')
      return {
        ok: true,
        id: memorial.id,
        memId: memorial.id,
        rev: memorial.rev ?? 1,
        version: memorial.currentVersion ?? 1,
        reviewStatus: memorial.reviewStatus,
        briefPath,
        memorial,
        stateRev: state.rev,
      }
    },
    async getState() {
      return forDisplay(await readState())
    },
    getMemorialDir(memorialId) {
      return getMemorialDirPath(memorialId)
    },
  }
  if (typeof ctx.provide === 'function') {
    ctx.provide('memorial', memorialService)
  }
  globalThis[MEMORIAL_BRIDGE_KEY] = memorialService
  ctx.effect(() => () => {
    if (globalThis[MEMORIAL_BRIDGE_KEY] === memorialService) {
      delete globalThis[MEMORIAL_BRIDGE_KEY]
    }
  }, 'memorial: bridge service')

  ctx.effect(() => async () => {
    closed = true
    lifecycle.dispose()
    runtime.dispose()
    disposeMount()
    fsStore.dispose()
    for (const sid of pendingDispatches.keys()) clearPendingDispatches(sid)
    linkedTaskByMemorial.clear()
    await tail
    const domain = await ready.catch(() => null)
    await domain?.close()
  }, 'memorial: storage domain')

  ctx.on('agent/inbox/discarded', ({ agent, message }) => {
    removePendingDispatch(agent.session?.id ?? agent.id, message?.source?.rpcId)
  }, { global: true })

  ctx.on('session/event', (session, event) => {
    if (event?.type !== 'user/message') return
    const source = event.data?.source
    if (source?.kind !== SOURCE_KIND || !source.memorialId) return
    const ids = Array.isArray(source.annotationIds) ? source.annotationIds : []
    const entry = pendingDispatches.get(session.id)?.get(source.requestId)
    if (source.requestId) {
      if (!entry || entry.memorialId !== source.memorialId || entry.injectedId !== event.data.id) return
      removePendingDispatch(session.id, source.requestId)
      entry.dispatch = {
        id: source.requestId,
        mode: entry.mode,
        observedVersion: entry.formatted.observedVersion,
        sentAt: Date.now(),
        annotationIds: ids,
        summary: entry.formatted.summary,
      }
    } else if (!ids.length) return
    void mutate(current => {
      const target = findMemorial(current, source.memorialId)
      if (!target || target.sessionId !== session.id) return null
      return {
        state: markAnnotationsSent(current, target.id, ids, {
          turn: source.turn, dispatch: entry?.dispatch, versions: entry?.versions,
        }),
        result: null,
      }
    }).catch(error => ctx.logger?.warn?.(`memorial: cannot record feedback: ${error?.message ?? error}`))
  }, { global: true })

  ctx.on('agent/pre-step', async ({ agent, turn, signal, messages: proposed }, next) => {
    const decision = await next()
    const sessionId = agent?.session?.id ?? agent?.id
    if (!validSessionId(sessionId)) return decision
    if (decision.kind === 'reject' || signal?.aborted) {
      for (const message of proposed ?? []) removePendingDispatch(sessionId, message?.source?.rpcId)
      return decision
    }
    if (!Array.isArray(decision.messages) || decision.messages.length === 0) return decision
    if (decision.messages.some(message => message?.source?.kind === SOURCE_KIND)) return decision

    const queue = pendingDispatches.get(sessionId)
    if (queue) {
      const messages = []
      for (const message of decision.messages) {
        const entry = queue.get(message?.source?.rpcId)
        if (entry && !entry.injectedId) {
          const injected = buildInjectedMessage(entry.memorialId, entry.formatted, turn, entry.requestId)
          entry.injectedId = injected.id
          messages.push(injected)
        }
        messages.push(message)
      }
      if (messages.length !== decision.messages.length) return { ...decision, messages }
    }

    const explicitUserIndex = decision.messages.findIndex(message => message?.source?.kind === 'user' || (message?.role === 'user' && !message?.source?.kind))
    const firstUserIndex = explicitUserIndex >= 0
      ? explicitUserIndex
      : decision.messages.findIndex(message => message?.role === 'user')
    if (firstUserIndex < 0) return decision

    let state
    try {
      state = await readState()
    } catch {
      return decision
    }
    if (closed || signal?.aborted) return decision

    const groups = pendingDraftGroups(state, sessionId)
    if (groups.length === 0) return decision
    const injectedMessages = []
    for (const group of groups) {
      const formatted = formatFeedbackBlock(group.memorial, group.items, {
        mode: 'revise',
        memorialDir: getMemorialDirPath(group.memorial.id),
        inlineThresholdBytes: INLINE_FEEDBACK_THRESHOLD_BYTES,
      })
      if (formatted) injectedMessages.push(buildInjectedMessage(group.memorial.id, formatted, turn))
    }
    if (injectedMessages.length === 0) return decision

    const messages = [
      ...decision.messages.slice(0, firstUserIndex),
      ...injectedMessages,
      ...decision.messages.slice(firstUserIndex),
    ]
    return { ...decision, messages }
  })

  ctx.inject(['agents'], scope => {
    const handles = new Map()
    const install = agent => {
      if (!agent?.ctx || handles.has(agent)) return
      const fiber = agent.ctx.inject(['skills'], skillScope => {
        skillScope.skills.registerProvider(() => ({
          name: PROVIDER_NAME,
          async list() {
            return [{
              name: SKILL_NAME,
              description: SKILL_DESCRIPTION,
              whenToUse: SKILL_WHEN_TO_USE,
              invocation: { modelInvocable: true, userInvocable: true },
              source: 'plugin',
              provider: PROVIDER_NAME,
              resourceBase: { kind: 'opaque', description: 'DSH Memorial authoring guide' },
              rank: 235,
              locator: { plugin: PROVIDER_NAME, name: SKILL_NAME },
            }]
          },
          async get(candidate) {
            if (candidate?.name !== SKILL_NAME) return undefined
            const state = await readState().catch(() => null)
            const custom = state?.settings?.customPrompt?.trim()
            const content = custom
              ? `${SKILL_CONTENT}\n## Custom User Prompt Override\n\n${custom}\n`
              : SKILL_CONTENT
            return {
              name: SKILL_NAME,
              description: SKILL_DESCRIPTION,
              whenToUse: SKILL_WHEN_TO_USE,
              invocation: candidate.invocation,
              source: 'plugin',
              provider: PROVIDER_NAME,
              resourceBase: candidate.resourceBase,
              content,
            }
          },
        }))
      })
      handles.set(agent, fiber)
    }
    const uninstall = agent => {
      const fiber = handles.get(agent)
      if (!fiber) return
      handles.delete(agent)
      fiber?.dispose?.().catch(() => {})
    }
    for (const agent of scope.agents.list()) install(agent)
    scope.on('agent/created', ({ agent }) => install(agent))
    scope.on('agent/disposed', ({ agent }) => uninstall(agent))
    scope.effect(() => () => {
      for (const agent of handles.keys()) uninstall(agent)
    }, 'memorial: skill provider')
  })

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'GET only' }, { allow: 'GET' })
      try {
        const q = parseQuery(req)
        const sinceRev = Number.parseInt(q.get('sinceRev') ?? '', 10)
        const sessionId = (q.get('sessionId') ?? '').trim()
        const state = await readState()
        const runtimeSnap = runtime.snapshotFor(collectRuntimeIds(state, sessionId ? [sessionId] : []))
        const unchanged = Number.isInteger(sinceRev) && sinceRev === state.rev
        sendJson(res, 200, {
          ok: true,
          rev: state.rev,
          unchanged,
          ...(unchanged ? {} : { state: forDisplay(state) }),
          runtime: runtimeSnap,
        })
      } catch (error) {
        sendOpError(res, error, 'storage_unavailable')
      }
    },
  }), `memorial: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: OP_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonObject(req, res, MAX_OP_BODY_BYTES)
      if (!body) return
      try {
        let deleteFileCtx = null
        if (body.action === 'delete_memorial' && Array.isArray(body.deleteFilePaths) && body.deleteFilePaths.length > 0) {
          const preState = await readState()
          const preTarget = findMemorial(preState, body.memorialId ?? body.id)
          if (preTarget) {
            const allowedPaths = new Set()
            for (const rev of preTarget.revisions ?? []) {
              for (const att of rev.attachments ?? []) {
                if (typeof att?.path === 'string' && att.path.trim()) allowedPaths.add(att.path.trim())
              }
              for (const imgPath of extractMarkdownImagePaths(rev.body)) {
                if (MEMORIAL_ASSETS_DIR_RE.test(imgPath)) allowedPaths.add(imgPath)
              }
            }
            for (const node of preTarget.board?.nodes ?? []) {
              if (typeof node?.path === 'string' && MEMORIAL_ASSETS_DIR_RE.test(node.path)) {
                allowedPaths.add(node.path.trim())
              }
            }
            deleteFileCtx = { cwd: preTarget.workspacePath ?? '', allowedPaths }
          }
        }
        const opCtx = { author: 'user' }
        if ((body.action === 'create_board' || body.action === 'create_document') && validSessionId(body.sessionId)) {
          const sid = body.sessionId.trim()
          const { cwd, sessionTitle } = await readMemorialSession(ctx, sid)
          Object.assign(opCtx, { cwd, sessionTitle })
        }
        const { state, result } = await runOp(body, opCtx)
        if (deleteFileCtx && result?.deleted) {
          result.fileCleanup = await deleteMemorialFiles(deleteFileCtx.cwd, body.deleteFilePaths, deleteFileCtx.allowedPaths)
        }
        const runtimeSnap = runtime.snapshotFor(collectRuntimeIds(state, body.sessionId ? [body.sessionId] : []))
        sendJson(res, 200, { ok: true, rev: state.rev, result, state: forDisplay(state), runtime: runtimeSnap })
      } catch (error) {
        sendOpError(res, error)
      }
    },
  }), `memorial: POST ${OP_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: COLLECT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonObject(req, res)
      if (!body) return
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
      if (!validSessionId(sessionId)) {
        return sendJson(res, 400, { ok: false, code: 'invalid_session', message: 'sessionId is required' })
      }
      try {
        const collected = await collectSessionArtifacts(ctx, sessionId)
        const currentState = await readState()
        const existing = body.createNew === true
          ? null
          : (body.memorialId ? findMemorial(currentState, body.memorialId) : null)
        if (existing) assertNotFrozen(existing)
        const latestRev = existing ? latestRevisionOf(existing) : null
        const conclusion = latestRev?.summary?.conclusion
          || collected.fallbackConclusion
          || 'Collected existing session artifacts for review.'
        const sections = latestRev?.sections?.length
          ? latestRev.sections
          : (collected.latestAssistantText
              ? [{ id: 'collected-summary', type: 'markdown', title: 'Latest Assistant Summary', body: collected.latestAssistantText }]
              : [])
        const evidence = latestRev?.evidence ?? []
        const { state, result } = await runOp({
          action: 'submit',
          memorialId: existing?.id,
          createNew: !existing,
          sessionId,
          sessionTitle: collected.sessionTitle,
          workspacePath: collected.cwd || undefined,
          title: existing?.title || collected.sessionTitle || 'Session Memorial',
          author: 'collected',
          summary: latestRev?.summary ?? {
            conclusion,
            impact: collected.attachments.length > 0
              ? `Attached ${collected.attachments.length} session artifact(s).`
              : 'Collected from session transcript.',
            unverified: 'Auto-collected from session records; review attached artifacts for verification details.',
            decisionPrompt: '',
          },
          sections,
          evidence,
          attachments: collected.attachments,
        }, { sessionId, cwd: collected.cwd, sessionTitle: collected.sessionTitle, author: 'collected' })
        const runtimeSnap = runtime.snapshotFor(collectRuntimeIds(state, [sessionId]))
        sendJson(res, 200, { ok: true, rev: state.rev, created: Boolean(result.created), memorial: result.memorial, state: forDisplay(state), runtime: runtimeSnap })
      } catch (error) {
        sendOpError(res, error, 'collect_failed')
      }
    },
  }), `memorial: POST ${COLLECT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ARTIFACT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'GET only' }, { allow: 'GET' })
      try {
        const q = parseQuery(req)
        const memorialId = (q.get('memorialId') ?? '').trim()
        const attachmentId = (q.get('attachmentId') ?? '').trim()
        const versionParam = Number.parseInt(q.get('version') ?? '', 10)
        const state = await readState()
        const memorial = findMemorial(state, memorialId)
        if (!memorial) return sendJson(res, 404, { ok: false, code: 'not_found', message: 'Memorial not found' })
        const rev = Number.isInteger(versionParam)
          ? (memorial.revisions.find(r => r.version === versionParam) ?? latestRevisionOf(memorial))
          : latestRevisionOf(memorial)
        const att = rev?.attachments?.find(a => a.id === attachmentId)
        if (!att) return sendJson(res, 404, { ok: false, code: 'not_found', message: 'Attachment not found' })
        if (att.kind === 'plan' && att.inlineContent) {
          return sendJson(res, 200, {
            ok: true,
            artifact: {
              id: att.id,
              name: att.label,
              kind: 'markdown',
              content: att.inlineContent,
              truncated: false,
            },
          })
        }
        if (!att.path) {
          return sendJson(res, 400, { ok: false, code: 'no_file', message: 'Attachment has no readable file path' })
        }
        const allowed = new Set((rev?.attachments ?? []).map(a => a.path).filter(Boolean))
        const preview = await readArtifactPreview(memorial.workspacePath ?? '', att.path, allowed)
        if (preview.error) {
          return sendJson(res, preview.status ?? 400, { ok: false, code: 'artifact_read_failed', message: preview.error })
        }
        sendJson(res, 200, { ok: true, artifact: { id: att.id, ...preview } })
      } catch (error) {
        sendOpError(res, error, 'artifact_read_failed')
      }
    },
  }), `memorial: GET ${ARTIFACT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ASSET_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'GET only' }, { allow: 'GET' })
      try {
        const q = parseQuery(req)
        const memorialId = (q.get('memorialId') ?? '').trim()
        const attachmentId = (q.get('attachmentId') ?? '').trim()
        const versionParam = Number.parseInt(q.get('version') ?? '', 10)
        const state = await readState()
        const memorial = findMemorial(state, memorialId)
        if (!memorial) return sendJson(res, 404, { ok: false, code: 'not_found', message: 'Memorial not found' })
        const allowedPaths = new Set()
        for (const rev of memorial.revisions ?? []) {
          for (const att of rev.attachments ?? []) {
            if (typeof att?.path === 'string' && att.path.trim()) allowedPaths.add(att.path.trim())
          }
          for (const imgPath of extractMarkdownImagePaths(rev.body)) {
            allowedPaths.add(imgPath)
          }
        }
        for (const node of memorial.board?.nodes ?? []) {
          if (typeof node?.path === 'string' && node.path.trim()) allowedPaths.add(node.path.trim())
        }
        let targetPath = (q.get('path') ?? '').trim()
        if (!targetPath && attachmentId) {
          const preferredRev = Number.isInteger(versionParam)
            ? (memorial.revisions.find(r => r.version === versionParam) ?? latestRevisionOf(memorial))
            : latestRevisionOf(memorial)
          let att = preferredRev?.attachments?.find(a => a.id === attachmentId) ?? null
          if (!att) {
            for (const rev of memorial.revisions ?? []) {
              att = rev.attachments?.find(a => a.id === attachmentId) ?? null
              if (att) break
            }
          }
          if (!att) return sendJson(res, 404, { ok: false, code: 'not_found', message: 'Attachment not found' })
          targetPath = typeof att.path === 'string' ? att.path.trim() : ''
        }
        if (!targetPath) {
          return sendJson(res, 400, { ok: false, code: 'invalid_path', message: 'Asset path or attachmentId is required' })
        }
        const resolved = await resolveMemorialAssetFile(memorial.workspacePath ?? '', targetPath, allowedPaths)
        if (resolved.error) {
          return sendJson(res, resolved.status ?? 400, { ok: false, code: 'asset_unavailable', message: resolved.error })
        }
        const buf = await readFile(resolved.path)
        if (res.writableEnded || res.destroyed) return
        res.statusCode = 200
        res.setHeader('content-type', resolved.mime)
        res.setHeader('content-length', String(buf.byteLength))
        res.setHeader('x-content-type-options', 'nosniff')
        res.setHeader('cache-control', 'private, max-age=60')
        if (resolved.isSvg) res.setHeader('content-security-policy', 'sandbox')
        res.end(buf)
      } catch (error) {
        sendOpError(res, error, 'asset_read_failed')
      }
    },
  }), `memorial: GET ${ASSET_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: UPLOAD_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonObject(req, res, MAX_UPLOAD_BODY_BYTES)
      if (!body) return
      try {
        const currentState = await readState()
        const memorial = findMemorial(currentState, body.memorialId)
        if (!memorial) return sendJson(res, 404, { ok: false, code: 'not_found', message: 'Memorial not found' })
        const cwd = memorial.workspacePath || (memorial.sessionId ? (await readMemorialSession(ctx, memorial.sessionId)).cwd : '')
        if (!cwd) {
          return sendJson(res, 400, { ok: false, code: 'missing_workspace', message: 'Workspace path is required to store uploaded assets' })
        }
        const saved = await saveUploadedAsset(cwd, {
          filename: body.filename,
          mime: body.mime,
          dataBase64: body.dataBase64,
        })
        if (saved.error) {
          return sendJson(res, saved.status ?? 400, { ok: false, code: 'upload_failed', message: saved.error })
        }
        const attach = body.attach !== false
        if (!attach && memorial.workspacePath) return sendJson(res, 200, { ok: true, asset: saved })
        const { state, result } = await mutate(current => {
          const target = findMemorial(current, memorial.id)
          if (!target) throw new OpError('Memorial not found', 'not_found', 404)
          const withWorkspace = target.workspacePath ? current : {
            ...current,
            rev: current.rev + 1,
            memorials: current.memorials.map(m => m === target ? { ...m, workspacePath: cwd } : m),
          }
          if (!attach) return { state: withWorkspace, result: {} }
          return applyOp(withWorkspace, {
            action: 'add_attachment', memorialId: memorial.id,
            attachment: { kind: saved.kind, label: saved.label, path: saved.path },
          }, { author: 'user' })
        }).catch(async error => {
          await unlink(saved.path).catch(() => {})
          throw error
        })
        const runtimeSnap = runtime.snapshotFor(collectRuntimeIds(state, memorial.sessionId ? [memorial.sessionId] : []))
        sendJson(res, 200, {
          ok: true,
          rev: state.rev,
          asset: saved,
          attachment: result.attachment,
          state: forDisplay(state),
          runtime: runtimeSnap,
        })
      } catch (error) {
        sendOpError(res, error, 'upload_failed')
      }
    },
  }), `memorial: POST ${UPLOAD_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SETTINGS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        try {
          const url = new URL(req.url ?? SETTINGS_PATH, 'http://localhost')
          const sessionId = (url.searchParams.get('sessionId') ?? '').trim()
          const state = await readState()
          const catalog = await ctx.modelController.catalog().catch(() => ({ groups: [], failures: [] }))
          const groups = (catalog?.groups ?? []).filter(g => typeof g?.id === 'string' && !g.id.startsWith('acp-'))
          const sessionRoute = validSessionId(sessionId) ? await resolveSessionRoute(ctx, sessionId) : null
          const bgRoute = resolveBackgroundRoute(ctx, catalog, { sessionRoute })
          const sessionRouteLabel = bgRoute ? resolveRouteLabel(catalog, bgRoute) : ''
          sendJson(res, 200, {
            ok: true,
            settings: state.settings,
            defaultPrompt: DEFAULT_GENERATE_PROMPT,
            groups,
            failures: catalog?.failures ?? [],
            sessionRoute,
            sessionRouteLabel,
          })
        } catch (error) {
          sendOpError(res, error, 'settings_unavailable')
        }
        return
      }
      if (req.method !== 'POST') {
        return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
      }
      const body = await readJsonObject(req, res)
      if (!body) return
      try {
        const hasRoute = body.provider !== undefined || body.model !== undefined || body.reasoningEffort !== undefined
        const op = { action: 'update_settings' }
        if (hasRoute) {
          const provider = typeof body.provider === 'string' ? body.provider.trim() : ''
          const model = typeof body.model === 'string' ? body.model.trim() : ''
          const reasoningEffort = typeof body.reasoningEffort === 'string' ? body.reasoningEffort.trim() : ''
          if (Boolean(provider) !== Boolean(model)) {
            throw new OpError('Select both a provider and a model, or clear both to follow the session')
          }
          if (provider) {
            if (provider.startsWith('acp-')) {
              throw new OpError('ACP execution engines cannot be used as background Memorial generators; choose a standard LLM model')
            }
            const catalog = await ctx.modelController.catalog()
            const selected = catalog?.groups?.find(g => g.id === provider)?.models?.find(m => m.id === model)
            if (!selected) {
              throw new OpError('Selected model is unavailable; refresh the model list')
            }
            if (reasoningEffort && !selected.reasoning?.efforts?.some(e => e.id === reasoningEffort)) {
              throw new OpError('Unsupported reasoning effort for the selected model')
            }
          }
          op.provider = provider
          op.model = model
          op.reasoningEffort = reasoningEffort
        }
        if (typeof body.customPrompt === 'string') {
          op.customPrompt = body.customPrompt
        }
        if (typeof body.autoAdvanceOnReview === 'boolean') {
          op.autoAdvanceOnReview = body.autoAdvanceOnReview
        } else if (body.autoAdvanceOnReview !== undefined) {
          throw new OpError('autoAdvanceOnReview must be a boolean')
        }
        const { state, result } = await runOp(op)
        sendJson(res, 200, { ok: true, rev: state.rev, settings: result.settings, state: forDisplay(state) })
      } catch (error) {
        sendOpError(res, error, 'settings_save_failed')
      }
    },
  }), `memorial: ${SETTINGS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: GENERATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonObject(req, res)
      if (!body) return
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
      if (!validSessionId(sessionId)) {
        return sendJson(res, 400, { ok: false, code: 'invalid_session', message: 'sessionId is required' })
      }
      const controller = new AbortController()
      const abort = () => { if (!res.writableEnded) controller.abort() }
      res.on?.('close', abort)
      try {
        const currentState = await readState()
        const existing = body.createNew === true
          ? null
          : (body.memorialId ? findMemorial(currentState, body.memorialId) : null)
        if (existing) assertNotFrozen(existing)
        const siblingTitles = findMemorialsBySession(currentState, sessionId)
          .filter(m => m.id !== existing?.id)
          .map(m => m.title)
        const generated = await generateMemorialFromSession(ctx, {
          sessionId,
          existingMemorial: existing,
          siblingTitles,
          settings: currentState.settings,
          override: {
            provider: body.provider,
            model: body.model,
            reasoningEffort: body.reasoningEffort,
            customPrompt: body.customPrompt,
            focus: body.focus,
          },
          signal: controller.signal,
        })
        const parsed = generated.parsed
        const rawSummary = parsed.summary && typeof parsed.summary === 'object' ? parsed.summary : {}
        const parsedBody = typeof parsed.body === 'string' && parsed.body.trim()
          ? parsed.body.trim()
          : (typeof parsed.markdown === 'string' && parsed.markdown.trim() ? parsed.markdown.trim() : '')
        const fallbackConclusion = parsed.title || generated.collected.fallbackConclusion || 'Generated memorial summary.'
        const summary = {
          ...rawSummary,
          conclusion: typeof rawSummary.conclusion === 'string' && rawSummary.conclusion.trim()
            ? rawSummary.conclusion
            : (parsedBody ? '' : fallbackConclusion),
        }
        const mergedAttachments = [
          ...(Array.isArray(parsed.attachments) ? parsed.attachments : []),
          ...generated.collected.attachments,
        ]
        const { state, result } = await runOp({
          action: 'submit',
          memorialId: existing?.id,
          createNew: !existing,
          sessionId,
          sessionTitle: generated.collected.sessionTitle,
          workspacePath: generated.collected.cwd || undefined,
          title: parsed.title || existing?.title || generated.collected.sessionTitle || 'Session Memorial',
          author: 'agent',
          body: parsedBody,
          summary,
          sections: Array.isArray(parsed.sections) ? parsed.sections : [],
          evidence: Array.isArray(parsed.evidence) ? parsed.evidence : [],
          attachments: mergedAttachments,
        }, {
          sessionId,
          cwd: generated.collected.cwd,
          sessionTitle: generated.collected.sessionTitle,
          author: 'agent',
        })
        const runtimeSnap = runtime.snapshotFor(collectRuntimeIds(state, [sessionId]))
        sendJson(res, 200, {
          ok: true,
          mode: 'background',
          created: Boolean(result.created),
          rev: state.rev,
          memorial: result.memorial,
          route: generated.route,
          routeLabel: generated.routeLabel,
          state: forDisplay(state),
          runtime: runtimeSnap,
        })
      } catch (error) {
        sendOpError(res, error, 'generate_failed')
      } finally {
        res.off?.('close', abort)
      }
    },
  }), `memorial: POST ${GENERATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: DISPATCH_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonObject(req, res, MAX_DISPATCH_BODY_BYTES)
      if (!body) return
      try {
        const mode = DISPATCH_MODES.includes(body.mode) ? body.mode : 'revise'
        const dispatchTarget = state => {
          const target = findMemorial(state, body.memorialId)
          if (!target) throw new OpError('Memorial not found', 'not_found', 404)
          if (!validSessionId(target.sessionId)) throw new OpError('Memorial is not linked to a session', 'missing_session', 400)
          if (body.expectedSessionId !== target.sessionId || (body.observedVersion !== undefined && body.observedVersion !== target.currentVersion)) {
            throw new OpError('The reply target changed. Review the memorial before sending.', 'review_conflict', 409)
          }
          assertReviewed(target, body)
          if (mode === 'revise') assertNotFrozen(target)
          return target
        }
        const memorial = dispatchTarget(await readState())
        const draftItems = memorial.annotations.filter(a => a.state === 'draft' && a.enabled)
        const snapshots = normalizeDispatchSnapshots(body.snapshots)
        const snapshotShortIds = snapshots.flatMap(s => s.annotationShortIds)
        const isBoardDispatch = body.surface === 'board' || (memorial.kind === 'board' && body.surface !== 'doc')
        const memorialDir = getMemorialDirPath(memorial.id)
        const boardFsPath = join(memorialDir, 'board.json')
        const textOnlyThreshold = snapshots.length === 0 && !body.extraNote ? INLINE_FEEDBACK_THRESHOLD_BYTES : 0
        const formatted = isBoardDispatch
          ? formatBoardFeedback(memorial, {
              mode,
              extraNote: body.extraNote,
              selectedNodeIds: body.selectedNodeIds,
              snapshotShortIds,
              hasBoardSnapshot: snapshots.length > 0,
              boardFsPath,
            })
          : formatFeedbackBlock(memorial, draftItems, {
              mode,
              extraNote: body.extraNote,
              observedVersion: body.observedVersion,
              snapshotShortIds,
              memorialDir,
              ...(textOnlyThreshold > 0 ? { inlineThresholdBytes: textOnlyThreshold } : {}),
            })
        if (!formatted) {
          throw new OpError('Add at least one annotation, decision pick, or follow-up note first')
        }

        const promptText = buildDispatchPrompt(memorial, mode, body.extraNote, isBoardDispatch ? formatted.shortIds.length : draftItems.length, {
          surface: isBoardDispatch ? 'board' : 'doc',
          observedVersion: formatted.observedVersion,
          shortIds: formatted.shortIds,
        })
        const content = [
          { type: 'text', text: promptText },
          ...snapshots.map(s => ({ type: 'image', mediaType: s.mediaType, data: s.data, name: s.name })),
        ]
        const prepareDispatch = current => {
          const target = dispatchTarget(current)
          const ids = new Set(formatted.annotationIds)
          if (!ids.size) return null
          const annotations = target.annotations.map(a => ids.has(a.id) ? { ...a, manualOnly: true } : a)
          const drafts = target.annotations.filter(a => a.state === 'draft' && a.enabled)
          if (drafts.length !== draftItems.length || drafts.some((a, i) => a.id !== draftItems[i].id || a.updatedAt !== draftItems[i].updatedAt)) {
            throw new OpError('Feedback changed. Review the annotations before sending.', 'review_conflict', 409)
          }
          if (!target.annotations.some(a => ids.has(a.id) && !a.manualOnly)) return null
          return {
            state: pruneState({
              ...current, rev: current.rev + 1,
              memorials: current.memorials.map(m => m.id === target.id ? { ...m, annotations } : m),
            }),
            result: null,
          }
        }
        await mutate(prepareDispatch)
        let sentSnapshots = snapshots.length
        let entry
        try {
          entry = await queueFeedback(memorial, mode, formatted, content)
        } catch (promptError) {
          if (!snapshots.length || !isImageRejectionError(promptError)) throw promptError
          const fallbackFormatted = (isBoardDispatch
            ? formatBoardFeedback(memorial, {
                mode,
                extraNote: body.extraNote,
                selectedNodeIds: body.selectedNodeIds,
                hasBoardSnapshot: false,
                boardFsPath,
              })
            : formatFeedbackBlock(memorial, draftItems, {
                mode,
                extraNote: body.extraNote,
                observedVersion: body.observedVersion,
                memorialDir,
                ...(!body.extraNote ? { inlineThresholdBytes: INLINE_FEEDBACK_THRESHOLD_BYTES } : {}),
              })) ?? formatted
          await mutate(prepareDispatch)
          entry = await queueFeedback(memorial, mode, fallbackFormatted, [{ type: 'text', text: promptText }])
          sentSnapshots = 0
        }
        const nextState = await readState()
        const nextRuntime = runtime.snapshotFor(collectRuntimeIds(nextState, [memorial.sessionId]))
        sendJson(res, 200, {
          ok: true,
          rev: nextState.rev,
          requestId: entry.requestId,
          queued: !entry.dispatch,
          dispatch: entry.dispatch ?? null,
          snapshotCount: sentSnapshots,
          state: forDisplay(nextState),
          runtime: nextRuntime,
        })
      } catch (error) {
        sendOpError(res, error, 'dispatch_failed')
      }
    },
  }), `memorial: POST ${DISPATCH_PATH}`)

  ctx.inject(['tools'], toolCtx => {
    toolCtx.effect(() => toolCtx.tools.register({
      name: SUBMIT_TOOL,
      description: 'Submit or update a Markdown-first Memorial brief (奏折) with inline charts (```chart, ```mermaid, ```svg) for the current session so the user can review, draw freehand annotations, and reply without reading chat history.',
      parameters: {
        type: 'object',
        properties: {
          memorialId: { type: 'string', description: 'Optional existing memorial id to publish a new revision (v2, v3...) of that memorial. Omit to create a new memorial in the current session.' },
          createNew: { type: 'boolean', description: 'Set true to force creating a new memorial in the current session.' },
          title: { type: 'string', description: 'Short clear title for the memorial brief.' },
          body: { type: 'string', description: 'Main Markdown document (lead with conclusion, embed local screenshots/images via ![caption](path) and mix in ```chart / ```mermaid / ```svg blocks where useful, end with honest verification gaps).' },
          conclusion: { type: 'string', description: 'Optional one-line summary for the inbox sidebar (auto-derived from body when omitted).' },
          decision: {
            type: 'object',
            description: 'Optional lightweight decision bar when the user must choose an option.',
            properties: {
              title: { type: 'string' },
              prompt: { type: 'string' },
              multiSelect: { type: 'boolean' },
              options: { type: 'array', items: { type: 'object' } },
            },
          },
          summary: {
            type: 'object',
            description: 'Optional legacy structured summary.',
            properties: {
              conclusion: { type: 'string' },
              impact: { type: 'string' },
              unverified: { type: 'string' },
              decisionPrompt: { type: 'string' },
            },
            additionalProperties: false,
          },
          sections: {
            type: 'array',
            description: 'Optional legacy structured blocks.',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                type: { type: 'string', enum: SECTION_TYPES },
                title: { type: 'string' },
                body: { type: 'string' },
                prompt: { type: 'string' },
                multiSelect: { type: 'boolean' },
                dimensions: { type: 'array', items: { type: 'string' } },
                candidates: { type: 'array', items: { type: 'object' } },
                evidenceIds: { type: 'array', items: { type: 'string' } },
                options: { type: 'array', items: { type: 'object' } },
              },
              required: ['type', 'title'],
            },
          },
          evidence: {
            type: 'array',
            description: 'Optional legacy evidence items.',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                claim: { type: 'string' },
                status: { type: 'string', enum: EVIDENCE_STATUSES },
                reportedBy: { type: 'string' },
                scope: { type: 'string' },
                subject: { type: 'string' },
                detail: { type: 'string' },
                sourcePath: { type: 'string' },
                sourceUrl: { type: 'string' },
              },
              required: ['claim', 'status'],
            },
          },
          attachments: {
            type: 'array',
            description: 'Paths or attachment objects pointing to local screenshots/images, existing specs, presented deliverables, or canvas files.',
            items: {
              oneOf: [
                { type: 'string' },
                {
                  type: 'object',
                  properties: {
                    kind: { type: 'string', enum: ATTACHMENT_KINDS },
                    label: { type: 'string' },
                    path: { type: 'string' },
                    description: { type: 'string' },
                  },
                },
              ],
            },
          },
          reviewStatus: { type: 'string', enum: REVIEW_STATUSES },
          addressedAnnotationIds: { type: 'array', items: { type: 'string' }, description: 'IDs from this memorial’s feedback that this revision addresses. Omit for unrelated updates.' },
          keepPreviousAttachments: { type: 'boolean', description: 'Keep attachments from previous revision (default true).' },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const session = exec?.agent?.session ?? null
        const sessionId = session?.id ?? ''
        const cwd = session ? (ctx.get?.('workingDirectory')?.get?.(session) ?? session?.header?.cwd ?? '') : ''
        const sessionTitle = readSessionTitle(session)
        const { state, result } = await runOp({ action: 'submit', ...args }, {
          author: 'agent',
          sessionId,
          cwd,
          sessionTitle,
        })
        let prevVersion = null
        let diffStats = null
        if (!result.created && result.version > 1 && Array.isArray(result.memorial?.revisions)) {
          const revs = result.memorial.revisions
          const curRev = revs.find(r => r.version === result.version) ?? revs[revs.length - 1]
          const prevRev = revs.filter(r => r.version < result.version).at(-1) ?? null
          if (curRev && prevRev) {
            prevVersion = prevRev.version
            const aLines = String(prevRev.body ?? '').split('\n')
            const bLines = String(curRev.body ?? '').split('\n')
            let p = 0
            while (p < aLines.length && p < bLines.length && aLines[p] === bLines[p]) p++
            let aEnd = aLines.length
            let bEnd = bLines.length
            while (aEnd > p && bEnd > p && aLines[aEnd - 1] === bLines[bEnd - 1]) { aEnd--; bEnd-- }
            const aMid = aLines.slice(p, aEnd)
            const bMid = bLines.slice(p, bEnd)
            if (aMid.length * bMid.length <= 250000) {
              const m = aMid.length
              const n = bMid.length
              const dp = new Uint32Array((m + 1) * (n + 1))
              for (let i = m - 1; i >= 0; i--) {
                for (let j = n - 1; j >= 0; j--) {
                  dp[i * (n + 1) + j] = aMid[i] === bMid[j]
                    ? 1 + dp[(i + 1) * (n + 1) + (j + 1)]
                    : Math.max(dp[(i + 1) * (n + 1) + j], dp[i * (n + 1) + (j + 1)])
                }
              }
              const lcs = dp[0]
              diffStats = { added: n - lcs, removed: m - lcs }
            } else {
              const counts = new Map()
              for (const line of aMid) counts.set(line, (counts.get(line) ?? 0) + 1)
              let common = 0
              for (const line of bMid) {
                const c = counts.get(line) ?? 0
                if (c > 0) {
                  common++
                  counts.set(line, c - 1)
                }
              }
              diffStats = { added: bMid.length - common, removed: aMid.length - common }
            }
          }
        }
        return {
          ok: true,
          rev: state.rev,
          memorialId: result.memorial.id,
          version: result.version,
          created: Boolean(result.created),
          reviewStatus: result.memorial.reviewStatus,
          ...(prevVersion !== null ? { prevVersion } : {}),
          ...(diffStats ? { diffStats } : {}),
        }
      },
    }), `memorial: ${SUBMIT_TOOL} tool`)

    toolCtx.effect(() => toolCtx.tools.register({
      name: READ_TOOL,
      description: 'Read DSH Memorial briefs, picked user decisions, and user annotations (朱批) for the current session or across sessions.',
      isConcurrencySafe: () => true,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['current', 'list', 'get'], description: 'Operation to perform.' },
          memorialId: { type: 'string', description: 'get: memorial id.' },
          reviewStatus: { type: 'string', enum: REVIEW_STATUSES, description: 'list: filter by review status.' },
          sessionId: { type: 'string', description: 'list: filter by session id.' },
          currentSessionOnly: { type: 'boolean', description: 'list: restrict results to the current session.' },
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
        const sessionId = exec?.agent?.session?.id ?? ''
        const summarize = m => ({
          id: m.id,
          title: m.title,
          sessionId: m.sessionId,
          reviewStatus: m.reviewStatus,
          frozen: Boolean(m.frozen),
          frozenVersion: m.frozenVersion ?? null,
          frozenAt: m.frozenAt ?? null,
          currentVersion: m.currentVersion,
          conclusion: latestRevisionOf(m)?.summary?.conclusion ?? '',
          draftAnnotationCount: m.annotations.filter(a => a.state === 'draft').length,
          updatedAt: m.updatedAt,
        })
        if (args.action === 'current') {
          const list = sessionId ? findMemorialsBySession(state, sessionId) : []
          return {
            ok: true,
            sessionId,
            total: list.length,
            memorial: list[0] ?? null,
            memorials: list.map(summarize),
          }
        }
        if (args.action === 'get') {
          const memorial = findMemorial(state, args.memorialId)
          if (!memorial) throw new OpError(`Memorial "${args.memorialId ?? ''}" not found`, 'not_found', 404)
          return { ok: true, memorial }
        }
        const filterSession = args.currentSessionOnly === true
          ? sessionId
          : (typeof args.sessionId === 'string' && args.sessionId.trim() ? args.sessionId.trim() : null)
        const items = state.memorials
          .filter(m => (!args.reviewStatus || m.reviewStatus === args.reviewStatus) && (filterSession === null || m.sessionId === filterSession))
          .map(summarize)
        return { ok: true, total: items.length, memorials: items }
      },
    }), `memorial: ${READ_TOOL} tool`)

    toolCtx.effect(() => toolCtx.tools.register({
      name: BOARD_TOOL,
      description: 'Use for a movable, annotatable Memorial board of screenshots, diagrams, or comparison cards. Create with nodes; read and patch the same memorialId on revisions to preserve user marks. See the memorial skill for layout examples.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['read', 'create', 'replace', 'patch'], description: 'Operation to perform on the spatial board.' },
          memorialId: { type: 'string', description: 'Target memorial/board id (required for replace/patch; optional for read, defaults to latest in session).' },
          title: { type: 'string', description: 'Board title for create/replace/patch.' },
          nodes: {
            type: 'array',
            description: 'Nodes to initialize or replace on the board (for create/replace).',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                type: { type: 'string', enum: BOARD_NODE_TYPES },
                x: { type: 'number' },
                y: { type: 'number' },
                w: { type: 'number' },
                h: { type: 'number' },
                color: { type: 'string', enum: BOARD_COLORS },
                path: { type: 'string' },
                title: { type: 'string' },
                text: { type: 'string' },
                caption: { type: 'string' },
                alt: { type: 'string' },
                label: { type: 'string' },
                note: { type: 'string' },
                points: { type: 'array', items: { type: 'array', items: { type: 'number' } } },
                fromBinding: { type: 'object' },
                toBinding: { type: 'object' },
                placeRightOf: { type: 'string' },
                placeBelow: { type: 'string' },
              },
              required: ['type'],
            },
          },
          add: {
            type: 'array',
            description: 'patch: nodes to append (supports placeRightOf / placeBelow another nodeId for automatic side-by-side layout).',
            items: { type: 'object' },
          },
          update: {
            type: 'array',
            description: 'patch: partial updates by node id.',
            items: { type: 'object' },
          },
          removeIds: {
            type: 'array',
            description: 'patch: node ids to remove.',
            items: { type: 'string' },
          },
          switchToBoard: { type: 'boolean', description: 'patch: switch an existing doc memorial into board mode.' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const session = exec?.agent?.session ?? null
        const sessionId = session?.id ?? ''
        const cwd = session ? (ctx.get?.('workingDirectory')?.get?.(session) ?? session?.header?.cwd ?? '') : ''
        const sessionTitle = readSessionTitle(session)
        if (args.action === 'read') {
          const state = await readState()
          const target = args.memorialId
            ? findMemorial(state, args.memorialId)
            : (sessionId ? findMemorialsBySession(state, sessionId)[0] ?? null : null)
          if (!target) throw new OpError('Board not found', 'not_found', 404)
          return {
            ok: true,
            memorialId: target.id,
            title: target.title,
            kind: target.kind,
            frozen: Boolean(target.frozen),
            frozenVersion: target.frozenVersion ?? null,
            boardPath: target.boardPath || '',
            board: target.board ?? null,
          }
        }
        if (args.action === 'create') {
          const { state, result } = await runOp({
            action: 'create_board',
            title: args.title,
            nodes: args.nodes,
          }, { author: 'agent', sessionId, cwd, sessionTitle })
          return {
            ok: true,
            rev: state.rev,
            memorialId: result.memorial.id,
            boardPath: result.memorial.boardPath || '',
            nodeCount: result.memorial.board?.nodes?.length ?? 0,
          }
        }
        const memorialId = typeof args.memorialId === 'string' ? args.memorialId.trim() : ''
        if (!memorialId) throw new OpError('memorialId is required for replace/patch')
        const op = args.action === 'replace'
          ? { action: 'update_board', memorialId, board: { title: args.title, nodes: args.nodes ?? [] } }
          : {
              action: 'patch_board',
              memorialId,
              switchToBoard: args.switchToBoard !== false,
              patch: {
                ...(args.title ? { title: args.title } : {}),
                ...(Array.isArray(args.add) ? { add: args.add } : {}),
                ...(Array.isArray(args.update) ? { update: args.update } : {}),
                ...(Array.isArray(args.removeIds) ? { removeIds: args.removeIds } : {}),
              },
            }
        const beforeState = await readState()
        const prevMemorial = (beforeState.memorials ?? []).find(m => m.id === memorialId)
        const prevNodes = Array.isArray(prevMemorial?.board?.nodes) ? prevMemorial.board.nodes : []
        const prevById = new Map(prevNodes.map(n => [n.id, n]))
        const { state, result } = await runOp(op, { author: 'agent', sessionId, cwd, sessionTitle })
        const nextNodes = Array.isArray(result.memorial?.board?.nodes) ? result.memorial.board.nodes : []
        const nextById = new Map(nextNodes.map(n => [n.id, n]))
        const nodeLabel = n => String(n?.title || n?.text || n?.label || n?.kind || n?.id || '').slice(0, 60)
        const added = []
        const updated = []
        const removed = []
        for (const n of nextNodes) {
          const prev = prevById.get(n.id)
          if (!prev) added.push(nodeLabel(n))
          else if (JSON.stringify(prev) !== JSON.stringify(n)) updated.push(nodeLabel(n))
        }
        for (const n of prevNodes) {
          if (!nextById.has(n.id)) removed.push(nodeLabel(n))
        }
        return {
          ok: true,
          rev: state.rev,
          memorialId: result.memorial.id,
          boardPath: result.memorial.boardPath || '',
          nodeCount: nextNodes.length,
          boardChanges: {
            addedCount: added.length,
            updatedCount: updated.length,
            removedCount: removed.length,
            added: added.slice(0, 10),
            updated: updated.slice(0, 10),
            removed: removed.slice(0, 10),
          },
        }
      },
    }), `memorial: ${BOARD_TOOL} tool`)
  })
}

export {
  ANNOTATION_INTENTS,
  ATTACHMENT_KINDS,
  DISPATCH_MODES,
  DOMAIN_SPEC,
  EVIDENCE_STATUSES,
  OpError,
  REVIEW_STATUSES,
  SECTION_TYPES,
  applyOp,
  assertNotFrozen,
  buildDispatchPrompt,
  extractMarkdownImagePaths,
  findMemorialsBySession,
  formatFeedbackBlock,
  isAwaitingRevision,
  markAnnotationsSent,
  normalizeState,
  pendingDraftAnnotations,
  pendingDraftGroups,
} from './state.js'
