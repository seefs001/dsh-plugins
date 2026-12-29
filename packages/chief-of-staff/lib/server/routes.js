import { randomUUID } from 'node:crypto'
import {
  BOT_QUIET_MARKER,
  cleanSingleLine,
  collectOverviewBucketsForDesk,
  collectTaskEvidenceGallery,
  LOOP_ID_RE,
  staggeredNightlyCron,
  taskBelongsToDesk,
} from '../state.js'
import { detectInboundWebhookScheme, redactRemoteAddr, redactUserAgent } from '../subscriptions.js'
import {
  cleanOptStr,
  CosHttpError,
  matchesEtag,
  MAX_BODY_BYTES,
  PROMPT_TIMEOUT_MS,
  readJsonBody,
  readRawBody,
  requireOwner,
  requireOwnerAnswer,
  sendError,
  sendJson,
} from './parsers.js'
import {
  ACTION_DISPLAYS_PATH,
  ACTIVATE_PATH,
  ADOPT_PATH,
  ARTIFACT_PATH,
  CONSULT_CHATS_PATH,
  CONSUME_INBOX_PATH,
  DESKS_PATH,
  DISPATCH_PATH,
  LOOPS_PATH,
  NEEDS_YOU_PATH,
  PR_ACTION_PATH,
  PR_WATCH_PATH,
  RETRO_PATH,
  SCHEDULE_PATH,
  SETTINGS_PATH,
  SHIFT_PATH,
  STATE_PATH,
  STEER_PATH,
  SUBSCRIPTIONS_PATH,
  TASK_ACTION_PATH,
  TASK_EVIDENCE_PATH,
  TEMPLATES_PATH,
  WEBHOOK_AUDIT_PATH,
  WEBHOOK_PATH,
  WEBHOOK_SETTINGS_PATH,
  WIKI_PATH,
} from './paths.js'

export function registerCosRoutes(cosRt) {
  const { ctx, store } = cosRt

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ACTION_DISPLAYS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        sendJson(res, 200, await cosRt.readCardDisplays(body))
      } catch (err) {
        if (err instanceof CosHttpError) return sendError(res, err, 400)
        sendJson(res, 404, { ok: false, code: 'unavailable', message: 'Card unavailable' })
      }
    },
  }), 'chief-of-staff: read action displays')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'GET only' }, { allow: 'GET' })
      try {
        const url = new URL(req.url || STATE_PATH, 'http://localhost')
        const deskId = url.searchParams.get('deskId') || null
        const fp = await cosRt.computeStateFingerprint(deskId)
        if (matchesEtag(req.headers?.['if-none-match'], fp.etag)) {
          if (!res.writableEnded && !res.destroyed) {
            res.writeHead(304, {
              etag: fp.etag,
              'cache-control': 'no-cache',
            })
            res.end()
          }
          return
        }
        if (cosRt.cachedFullState && cosRt.cachedFullState.etag === fp.etag) {
          sendJson(res, 200, cosRt.cachedFullState.payload, { etag: fp.etag })
          return
        }
        const full = await cosRt.buildFullState(deskId, { tb: fp.tb, runtimeSnap: fp.runtimeSnap })
        const payload = { ok: true, ...full }
        cosRt.cachedFullState = { etag: fp.etag, payload }
        sendJson(res, 200, payload, { etag: fp.etag })
      } catch (err) {
        sendError(res, err, 500)
      }
    },
  }), `chief-of-staff: GET ${STATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: DESKS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const out = await cosRt.handleDesksAction(body)
        sendJson(res, 200, out)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${DESKS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ACTIVATE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.activateDesk(body)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${ACTIVATE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SHIFT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.shiftDesk({
          deskId: body.deskId,
          handoffNote: typeof body.handoffNote === 'string' ? body.handoffNote : '',
          sendKickoff: body.sendKickoff !== false,
          ...(body.modelSelection !== undefined ? { modelSelection: body.modelSelection } : {}),
        })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${SHIFT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: DISPATCH_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        const result = await cosRt.dispatchTask({ ...body, deskId: targetDesk.id }, targetDesk.activeSessionId, { ownerInitiated: true })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${DISPATCH_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STEER_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        const result = await cosRt.steerWorker({
          ...body,
          deskId: targetDesk.id,
          verifyDispatched: true,
        }, targetDesk.activeSessionId, { ownerInitiated: true })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${STEER_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: CONSUME_INBOX_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        if (Array.isArray(body.deliveredIds)) {
          await store.markWorkerRelay(targetDesk.id, body.deliveredIds, { delivered: true })
          return sendJson(res, 200, { ok: true })
        }
        const inbox = cosRt.visibleWorkerInbox(targetDesk.id, await store.getInbox(targetDesk.id), await store.getDispatches(targetDesk.id))
        const unconsumedList = inbox.filter(e => !e.consumedAt && !e.dismissedAt)
        const ids = body.all === true
          ? unconsumedList.map(e => e.id)
          : (Array.isArray(body.ids) ? body.ids.filter(id => unconsumedList.some(e => e.id === id)) : [])
        const picked = unconsumedList.filter(e => ids.includes(e.id))
        let sent = false
        let deliveredSessionId = targetDesk.activeSessionId ?? null
        if (body.sendToDesk === true && picked.length > 0) {
          if (!deliveredSessionId || !(await cosRt.isSessionAlive(deliveredSessionId))) {
            const activated = await cosRt.activateDesk({
              deskId: targetDesk.id,
              createNew: true,
              sendInitialBrief: false,
            })
            deliveredSessionId = activated.sessionId
          }
          const lines = picked.map(e => {
            const ref = e.identifier ?? e.taskId ?? targetDesk.id
            const titlePart = e.title ? `（${cleanSingleLine(e.title, 60)}）` : ''
            return `- ${ref}${titlePart}：${cleanSingleLine(e.summary, 140)}`
          }).join('\n')
          try {
            await ctx.sessionController.prompt({
              requestId: randomUUID(),
              sessionId: deliveredSessionId,
              mode: 'queue',
              content: [{ type: 'text', text: `请同步并汇总「${targetDesk.name}」以下任务动态，并说明是否需要我拍板：\n${lines}` }],
            }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
            sent = true
          } catch (promptErr) {
            throw new CosHttpError(promptErr?.message || 'Failed to send updates to active desk session', 502, 'prompt_failed')
          }
        }
        const next = await store.markInboxConsumed(targetDesk.id, ids, {
          dismiss: body.dismiss === true, acknowledge: body.acknowledge === true && body.all !== true,
        })
        cosRt.cachedFullState = null
        sendJson(res, 200, {
          ok: true,
          deskId: targetDesk.id,
          consumed: ids.length,
          sent,
          sessionId: deliveredSessionId,
          inbox: next,
        })
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${CONSUME_INBOX_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: WIKI_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        let out
        if (body.action === 'index') out = await store.readWikiIndex(targetDesk.id, targetDesk.name)
        else if (body.action === 'read') out = await store.readWikiPage(targetDesk.id, body.page)
        else if (body.action === 'ingest') {
          out = await cosRt.ingestWikiForDesk(targetDesk.id, body, {
            actor: 'owner',
            forceReadd: body.forceReadd === true,
          })
          if (out?.ok !== false) {
            cosRt.cachedFullState = null
            cosRt.bumpRuntimeMetaRev()
          }
        } else if (body.action === 'lint_preview') out = await cosRt.runReplyOnlyWikiLint(targetDesk)
        else if (body.action === 'apply_tidy_up') {
          out = await store.applyWikiTidyUp(targetDesk.id, {
            expectedRev: body.expectedRev,
            ops: body.ops,
            actor: 'owner',
            allowRetire: body.allowRetire === true,
            allowKeep: body.allowKeep === true,
            forceReadd: body.forceReadd === true,
          })
          if (out?.ok !== false && out?.changed !== false) {
            cosRt.cachedFullState = null
            cosRt.bumpRuntimeMetaRev()
          }
        } else if (body.action === 'forget') {
          out = await store.forgetWikiEntry(targetDesk.id, {
            page: body.page || 'index.md',
            line: body.line,
            hash: body.hash,
            fact: body.fact,
            reason: body.reason,
            expectedRev: body.expectedRev,
            actor: 'owner',
            allowKeep: body.allowKeep === true,
          })
          if (out?.ok !== false) {
            cosRt.cachedFullState = null
            cosRt.bumpRuntimeMetaRev()
          }
        } else if (body.action === 'history') {
          out = {
            ok: true,
            entries: await store.readWikiHistory(targetDesk.id, { limit: body.limit }),
          }
        } else if (body.action === 'undo') {
          out = await store.undoWikiHistory(targetDesk.id, {
            historyId: body.historyId,
            force: body.force === true,
          })
          if (out?.ok !== false) {
            cosRt.cachedFullState = null
            cosRt.bumpRuntimeMetaRev()
          }
        } else if (body.action === 'notes') {
          const notes = await store.getWorkerNotes(targetDesk.id, { limit: body.limit ?? 20 })
          out = {
            ok: true,
            workerNotesDir: store.deskWorkerNotesDir(targetDesk.id),
            notes,
          }
        } else if (body.action === 'synthesize_notes') {
          out = {
            ok: true,
            ...(await store.archiveWorkerNotes(targetDesk.id, Array.isArray(body.fileNames) ? body.fileNames : [])),
          }
          cosRt.cachedFullState = null
          cosRt.bumpRuntimeMetaRev()
        } else throw new CosHttpError(`Unsupported wiki action "${body.action ?? ''}"`, 400, 'unsupported_action')
        sendJson(res, out?.ok === false ? 409 : 200, { ok: out?.ok !== false, deskId: targetDesk.id, ...out })
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${WIKI_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: RETRO_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        if (body.action === 'dismiss' && body.id) {
          const next = await store.markInboxConsumed(targetDesk.id, [body.id], { dismiss: true })
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, inbox: next })
        }
        if (body.action === 'trigger' || body.action === 'enqueue') {
          const records = await store.getDispatches(targetDesk.id)
          if (!cosRt.dispatchFor(records, targetDesk.id, body)) {
            throw new CosHttpError('Worker is not inspectable by this desk. Use the task summary or request human review.', 403, 'worker_not_whitelisted')
          }
        }
        if (body.action === 'trigger') {
          const activated = targetDesk.activeSessionId
            ? { sessionId: targetDesk.activeSessionId }
            : await cosRt.activateDesk({ deskId: targetDesk.id, createNew: true })
          const ident = body.identifier || body.taskId || 'task'
          const targetSid = body.sessionId || ''
          const promptText = [
            `请对「${targetDesk.name}」席位下的任务 ${ident}${targetSid ? `（会话 ${targetSid}）` : ''} 做只读复盘（Retro）：`,
            '1. 仅调用 cos_worker_inspect 读取该 worker 最近事件摘要，需要核对最终结论或事件细节时传 includeFinalReply: true 或指定 seq（勿回退 session_event_read）。若拒绝或记录不可用，立即停止，返回卡片摘要或请人工核实；不要换目录、追日志或重试。检查失败不代表工人失败。',
            `2. 将可复用的教训以带日期与 commit 引用的形式调用 cos_wiki (action: "ingest") 写入本席位 wiki/retros/${targetSid ? `（传入 dismissRetroSessionId: "${targetSid}" 自动关闭待复盘条目）` : ''} 并更新 wiki/index.md；`,
            '3. 若发现值得优化的环境、规则或工具缺口，整理成具体提案发给我确认。',
          ].join('\n')
          await ctx.sessionController.prompt({
            requestId: randomUUID(),
            sessionId: activated.sessionId,
            mode: 'queue',
            content: [{ type: 'text', text: promptText }],
          }, AbortSignal.timeout(PROMPT_TIMEOUT_MS))
          if (body.id) await store.markInboxConsumed(targetDesk.id, [body.id], { dismiss: true })
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, sessionId: activated.sessionId })
        }
        if (body.action === 'enqueue') {
          const existingInbox = await store.getInbox(targetDesk.id)
          const existing = existingInbox.find(e =>
            e.kind === 'retro_candidate'
            && !e.dismissedAt
            && e.taskId === (body.taskId ?? null)
            && e.sessionId === (body.sessionId ?? null),
          )
          if (existing) return sendJson(res, 200, { ok: true, deskId: targetDesk.id, entry: existing, deduplicated: true })
          const entry = await store.appendInbox(targetDesk.id, {
            kind: 'retro_candidate',
            deskId: targetDesk.id,
            audience: 'coordinator_only',
            taskId: body.taskId ?? null,
            identifier: body.identifier ?? null,
            title: body.title ?? null,
            projectId: body.projectId ?? null,
            sessionId: body.sessionId ?? null,
            summary: body.summary || `Manual retro requested for ${body.identifier ?? body.taskId ?? 'session'}`,
            attentionReason: body.reason || 'manual',
          })
          return sendJson(res, 200, { ok: true, deskId: targetDesk.id, entry })
        }
        throw new CosHttpError(`Unsupported retro action "${body.action ?? ''}"`, 400, 'unsupported_action')
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${RETRO_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SCHEDULE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        const sched = ctx.get?.('schedule')
        if (body.action === 'list') {
          if (!sched || (typeof sched.catalog !== 'function' && typeof sched.list !== 'function')) {
            return sendJson(res, 200, { ok: true, available: false, items: [], deskSchedules: [] })
          }
          const items = await cosRt.listHostSchedules(sched)
          const deskSched = await cosRt.collectDeskSchedules(targetDesk, items)
          return sendJson(res, 200, { ok: true, available: true, items, deskSchedules: deskSched.items })
        }
        if (body.action === 'upsert') {
          const out = await cosRt.upsertDeskSchedule({ ...body, deskId: targetDesk.id })
          return sendJson(res, 200, out)
        }
        if (body.action === 'toggle') {
          const out = await cosRt.toggleDeskSchedule({ ...body, deskId: targetDesk.id })
          return sendJson(res, 200, out)
        }
        if (body.action === 'register_wiki_lint' || body.action === 'register_patrol') {
          const isLint = body.action === 'register_wiki_lint'
          const defaultCron = isLint
            ? (targetDesk.nightlyTidyUp?.cron ?? staggeredNightlyCron(targetDesk.id))
            : staggeredNightlyCron(targetDesk.id, 9, '*')
          const cron = typeof body.cron === 'string' && body.cron.trim() ? body.cron.trim() : defaultCron
          const timeZone = cosRt.resolveScheduleTimeZone(body.timeZone ?? body.time_zone)
          const title = (isLint
            ? `CoS [${targetDesk.name}] Weekly Wiki Tidy-up`
            : `CoS [${targetDesk.name}] Desk Patrol`).slice(0, 120).trim()
          const prompt = isLint
            ? `Run Chief of Staff Wiki Tidy-up for desk "${targetDesk.name}" (${targetDesk.id}) using cos_wiki (action: "lint_preview") and apply safe structured updates via cos_wiki (action: "apply_tidy_up"). Reply ${BOT_QUIET_MARKER} if no owner action is needed.`
            : `Run cos_overview for desk "${targetDesk.name}" (${targetDesk.id}) to inspect blocked tasks, idle-started tasks, and due routines. If nothing requires owner action, reply exact ${BOT_QUIET_MARKER}.`
          const out = await cosRt.upsertDeskSchedule({
            deskId: targetDesk.id,
            key: isLint ? 'wiki_lint' : 'patrol',
            title,
            prompt,
            cron,
            timeZone,
            active: true,
          })
          return sendJson(res, 200, {
            ok: true,
            deskId: out.deskId,
            key: out.key,
            scheduleId: out.scheduleId,
            cron,
            timeZone,
            sessionId: out.sessionId,
            updated: out.updated,
            schedule: out.schedule,
            created: out.created,
          })
        }
        throw new CosHttpError(`Unsupported schedule action "${body.action ?? ''}"`, 400, 'unsupported_action')
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${SCHEDULE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: LOOPS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        const action = typeof body.action === 'string' ? body.action.trim() : ''
        if (action === 'list') {
          const out = await cosRt.listDeskLoops({ deskId: targetDesk.id })
          return sendJson(res, 200, out)
        }
        if (action === 'upsert') {
          const out = await cosRt.upsertDeskLoop({ ...body, deskId: targetDesk.id })
          return sendJson(res, 200, out)
        }
        if (action === 'toggle') {
          const out = await cosRt.toggleDeskLoop({ ...body, deskId: targetDesk.id })
          return sendJson(res, 200, out)
        }
        if (action === 'delete') {
          const out = await cosRt.deleteDeskLoop({ ...body, deskId: targetDesk.id })
          return sendJson(res, 200, out)
        }
        if (action === 'run_now') {
          const out = await cosRt.runDeskLoopNow({ ...body, deskId: targetDesk.id })
          return sendJson(res, 200, out)
        }
        if (action === 'read_playbook') {
          const loopId = cleanOptStr(body.loopId ?? body.id, 48)
          if (!loopId || !LOOP_ID_RE.test(loopId)) throw new CosHttpError('Valid loopId is required', 400, 'invalid_loop_id')
          const out = await store.readLoopPlaybook(targetDesk.id, loopId)
          return sendJson(res, 200, { ok: true, ...out })
        }
        if (action === 'save_playbook') {
          const loopId = cleanOptStr(body.loopId ?? body.id, 48)
          if (!loopId || !LOOP_ID_RE.test(loopId)) throw new CosHttpError('Valid loopId is required', 400, 'invalid_loop_id')
          const existing = (targetDesk.loops ?? []).find(l => l.id === loopId) ?? null
          if (!existing) throw new CosHttpError(`Loop "${loopId}" not found in desk "${targetDesk.id}"`, 404, 'loop_not_found')
          if (typeof body.content !== 'string') throw new CosHttpError('content must be a string', 400, 'invalid_playbook')
          const out = await store.ensureLoopPlaybook(targetDesk.id, {
            loopId: existing.id,
            name: existing.name,
            mode: existing.mode,
            allowedProjects: existing.allowedProjects,
            cron: existing.cron || '',
            content: body.content,
            overwrite: true,
          })
          cosRt.cachedFullState = null
          cosRt.bumpRuntimeMetaRev()
          return sendJson(res, 200, out)
        }
        throw new CosHttpError(`Unsupported loops action "${action}"`, 400, 'unsupported_action')
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${LOOPS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SETTINGS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        await cosRt.ensureReady()
        const targetDesk = cosRt.resolveTargetDesk(body, null)
        const out = await cosRt.handleDesksAction({ ...body, action: 'update', deskId: targetDesk.id })
        sendJson(res, 200, out)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${SETTINGS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ARTIFACT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.createLinkedArtifact(body)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${ARTIFACT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: TASK_ACTION_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.executeTaskAction(body)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${TASK_ACTION_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: PR_WATCH_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        try {
          const url = new URL(req.url || PR_WATCH_PATH, 'http://localhost')
          const result = await cosRt.prWatchController.managePrWatch(
            { action: 'list', deskId: url.searchParams.get('deskId') || undefined },
            null,
            { ownerInitiated: true },
          )
          return sendJson(res, 200, result)
        } catch (err) {
          return sendError(res, err, 400)
        }
      }
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.prWatchController.managePrWatch(body, null, { ownerInitiated: true })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: ${PR_WATCH_PATH}`)

  const getTaskEvidence = async ({ deskId, taskId } = {}) => {
    const cleanRef = cleanOptStr(taskId, 128)
    if (!cleanRef) throw new CosHttpError('taskId is required', 400, 'invalid_task_id')
    const tb = cosRt.getTaskBoard()
    if (!tb) throw new CosHttpError('Task Board is not available', 503, 'board_unavailable')
    await cosRt.ensureReady()
    const desk = cosRt.resolveTargetDesk({ deskId: cleanOptStr(deskId, 80) || undefined }, null)
    const [boardState, runtimeSnap, allDispatches, prWatches] = await Promise.all([
      tb.getState().catch(() => null),
      tb.getRuntimeSnapshot().catch(() => null),
      store.getAllDispatches(cosRt.registry),
      store.getPrWatches(desk.id).catch(() => []),
    ])
    if (!boardState) throw new CosHttpError('Task Board state is unavailable', 503, 'board_unavailable')
    const matched = cosRt.resolveBoardTask(boardState, cleanRef)
    const rawTask = matched?.task ?? null
    if (!rawTask) throw new CosHttpError(`Task "${cleanRef}" not found`, 404, 'task_not_found')
    const sessionDeskMap = new Map()
    for (const d of Array.isArray(allDispatches) ? allDispatches : []) {
      if (d?.sessionId && d?.deskId) sessionDeskMap.set(d.sessionId, d.deskId)
    }
    for (const [sid, rt] of Object.entries(runtimeSnap?.sessions ?? {})) {
      if (rt?.deskId) sessionDeskMap.set(sid, rt.deskId)
    }
    if (!taskBelongsToDesk(desk, cosRt.registry, rawTask, sessionDeskMap)) {
      throw new CosHttpError(`Task "${cleanRef}" does not belong to desk "${desk.id}"`, 403, 'task_out_of_scope')
    }
    const project = (boardState.projects ?? []).find(p => p.id === rawTask.projectId) ?? null
    const stage = matched.stage ?? (boardState.stages ?? []).find(s => s.id === rawTask.statusId) ?? null
    const detail = collectTaskEvidenceGallery(rawTask, project, prWatches)
    const artifactsBridge = cosRt.getArtifactsBridge()
    const ghCaps = cosRt.getGithubCapabilitiesSnapshot()
    return {
      ok: true,
      deskId: desk.id,
      task: {
        id: rawTask.id,
        identifier: `${project?.key || 'TASK'}-${rawTask.number}`,
        title: rawTask.title || '',
        stage: stage?.name || '',
        stageColor: stage?.color ?? null,
        projectId: rawTask.projectId ?? null,
        projectName: project?.name ?? project?.key ?? '',
        cwd: project?.cwd ?? null,
      },
      requiredEvidences: detail.requiredEvidences,
      missingRequired: detail.missingRequired,
      evidences: detail.evidences,
      gallery: detail.gallery,
      summary: detail.summary,
      capabilities: {
        boardAvailable: true,
        attachmentsAvailable: Boolean(ctx.get?.('attachments')),
        artifactsAvailable: Boolean(ctx.get?.('artifacts') || artifactsBridge),
        githubReadAvailable: Boolean(ghCaps?.read),
        githubWriteAvailable: Boolean(ghCaps?.write),
      },
    }
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: TASK_EVIDENCE_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'GET only' }, { allow: 'GET' })
      try {
        const url = new URL(req.url || TASK_EVIDENCE_PATH, 'http://localhost')
        const result = await getTaskEvidence({
          deskId: url.searchParams.get('deskId') || undefined,
          taskId: url.searchParams.get('taskId') || url.searchParams.get('task') || '',
        })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: GET ${TASK_EVIDENCE_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: PR_ACTION_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwnerAnswer(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.executeOwnerPrAction(body, null, { source: 'cos_needs_you_modal' })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${PR_ACTION_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: NEEDS_YOU_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        try {
          await cosRt.ensureReady()
          const url = new URL(req.url || NEEDS_YOU_PATH, 'http://localhost')
          const desk = cosRt.resolveTargetDesk({ deskId: url.searchParams.get('deskId') || undefined }, null)
          const tb = cosRt.getTaskBoard()
          const [boardState, runtimeSnap, allDispatches, subs, prWatches] = await Promise.all([
            tb ? tb.getState().catch(() => null) : Promise.resolve(null),
            tb ? tb.getRuntimeSnapshot().catch(() => null) : Promise.resolve(null),
            store.getAllDispatches(cosRt.registry),
            cosRt.extensions.listSubscriptionsForDesk(desk.id),
            store.getPrWatches(desk.id).catch(() => []),
          ])
          const inbox = cosRt.visibleWorkerInbox(desk.id, await store.getInbox(desk.id), allDispatches)
          const effectiveRuntime = cosRt.augmentRuntimeSnapshotWithAcp(runtimeSnap, allDispatches)
          const buckets = collectOverviewBucketsForDesk(
            desk,
            cosRt.registry,
            boardState,
            effectiveRuntime,
            allDispatches,
            inbox,
            cosRt.stallMonitor ? cosRt.stallMonitor.getSnapshot() : null,
            prWatches,
          )
          const queue = await cosRt.extensions.getNeedsYouQueueForDesk(desk, buckets, boardState, subs, prWatches)
          return sendJson(res, 200, { ok: true, deskId: desk.id, ...queue })
        } catch (err) {
          return sendError(res, err, 400)
        }
      }
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.extensions.actOnNeedsYou(body)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: ${NEEDS_YOU_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SUBSCRIPTIONS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        try {
          await cosRt.ensureReady()
          const url = new URL(req.url || SUBSCRIPTIONS_PATH, 'http://localhost')
          const desk = cosRt.resolveTargetDesk({ deskId: url.searchParams.get('deskId') || undefined }, null)
          const subscriptions = await cosRt.extensions.listSubscriptionsForDesk(desk.id)
          return sendJson(res, 200, { ok: true, deskId: desk.id, subscriptions })
        } catch (err) {
          return sendError(res, err, 400)
        }
      }
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.extensions.manageSubscription(body, null, { ownerInitiated: true })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: ${SUBSCRIPTIONS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: WEBHOOK_PATH,
    auth: 'anonymous',
    handler: async (req, res) => {
      let deskId = ''
      let subscriptionId = ''
      try {
        const url = new URL(req.url || WEBHOOK_PATH, 'http://localhost')
        deskId = url.searchParams.get('deskId') || ''
        subscriptionId = url.searchParams.get('subscriptionId') || ''
      } catch {}
      const remoteAddress = req.socket?.remoteAddress || ''
      const userAgent = typeof req.headers?.['user-agent'] === 'string' ? req.headers['user-agent'] : ''
      const method = typeof req.method === 'string' ? req.method : 'UNKNOWN'
      if (method !== 'POST') {
        await cosRt.extensions.recordWebhookAudit({
          outcome: 'rejected',
          reason: 'method_not_allowed',
          httpStatus: 405,
          method,
          path: WEBHOOK_PATH,
          deskId: deskId || null,
          subscriptionId: subscriptionId || null,
          signatureScheme: detectInboundWebhookScheme(req.headers),
          bodyBytes: 0,
          remoteSummary: redactRemoteAddr(remoteAddress),
          uaSummary: redactUserAgent(userAgent),
          deliveryId: null,
          matched: false,
          delivered: false,
        })
        return sendJson(res, 405, { ok: false, code: 'method_not_allowed', message: 'POST only' }, { allow: 'POST' })
      }
      const rawRead = await readRawBody(req, MAX_BODY_BYTES)
      if (rawRead.tooLarge) {
        await cosRt.extensions.recordWebhookAudit({
          outcome: 'rejected',
          reason: 'body_too_large',
          httpStatus: 413,
          method,
          path: WEBHOOK_PATH,
          deskId: deskId || null,
          subscriptionId: subscriptionId || null,
          signatureScheme: detectInboundWebhookScheme(req.headers),
          bodyBytes: rawRead.bytes,
          remoteSummary: redactRemoteAddr(remoteAddress),
          uaSummary: redactUserAgent(userAgent),
          deliveryId: null,
          matched: false,
          delivered: false,
        })
        return sendJson(res, 413, { ok: false, code: 'body_too_large', message: 'Request body exceeds limit' })
      }
      try {
        const result = await cosRt.extensions.handleInboundWebhook({
          method,
          path: WEBHOOK_PATH,
          deskId,
          subscriptionId,
          rawBody: rawRead.rawBody,
          headers: req.headers ?? {},
          remoteAddress,
          userAgent,
        })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${WEBHOOK_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: WEBHOOK_SETTINGS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        try {
          const webhookConfig = await cosRt.extensions.getWebhookConfig()
          return sendJson(res, 200, { ok: true, webhookConfig })
        } catch (err) {
          return sendError(res, err, 400)
        }
      }
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      if (typeof body.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, code: 'invalid_enabled', message: 'enabled boolean is required' })
      }
      try {
        const result = await cosRt.extensions.setWebhookEnabled(body.enabled)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: ${WEBHOOK_SETTINGS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: WEBHOOK_AUDIT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, message: 'GET only' }, { allow: 'GET' })
      try {
        const url = new URL(req.url || WEBHOOK_AUDIT_PATH, 'http://localhost')
        const rawLimit = url.searchParams.get('limit')
        const parsedLimit = rawLimit !== null && /^\d+$/.test(rawLimit) ? Number.parseInt(rawLimit, 10) : 50
        const deskId = url.searchParams.get('deskId') || null
        const result = await cosRt.extensions.getWebhookAudit({ limit: parsedLimit, deskId })
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: GET ${WEBHOOK_AUDIT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ADOPT_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'POST only' }, { allow: 'POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const result = await cosRt.extensions.adoptSessionIntoDesk(body, null)
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: POST ${ADOPT_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: TEMPLATES_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        try {
          await cosRt.ensureReady()
          const templates = await cosRt.extensions.listAllTemplates()
          return sendJson(res, 200, { ok: true, templates })
        } catch (err) {
          return sendError(res, err, 400)
        }
      }
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const action = cleanOptStr(body.action, 40)
        let result
        if (action === 'create_desk') result = await cosRt.extensions.createDeskFromTemplate(body)
        else if (action === 'export_desk') result = await cosRt.extensions.exportDeskAsTemplate(body)
        else if (action === 'delete') result = await cosRt.extensions.deleteCustomTemplate(body.templateId ?? body.id)
        else if (action === 'propose_desk') result = await cosRt.extensions.proposeDesk(body, null)
        else throw new CosHttpError(`Unsupported templates action "${action}"`, 400, 'unsupported_action')
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: ${TEMPLATES_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: CONSULT_CHATS_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(res, peer)) return
      if (req.method === 'GET') {
        try {
          await cosRt.ensureReady()
          const url = new URL(req.url || CONSULT_CHATS_PATH, 'http://localhost')
          const desk = cosRt.resolveTargetDesk({ deskId: url.searchParams.get('deskId') || undefined }, null)
          const consultChats = await cosRt.extensions.listConsultChatsForDesk(desk.id)
          return sendJson(res, 200, { ok: true, deskId: desk.id, consultChats })
        } catch (err) {
          return sendError(res, err, 400)
        }
      }
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, message: 'GET or POST only' }, { allow: 'GET, POST' })
      const body = await readJsonBody(req, res)
      if (!body) return
      try {
        const desk = cosRt.resolveTargetDesk(body, null)
        if (body.action !== 'archive') throw new CosHttpError('Only archive action is supported', 400, 'unsupported_action')
        const result = await cosRt.extensions.archiveConsultChat(desk.id, cleanOptStr(body.consultId ?? body.id, 80))
        sendJson(res, 200, result)
      } catch (err) {
        sendError(res, err, 400)
      }
    },
  }), `chief-of-staff: ${CONSULT_CHATS_PATH}`)

  Object.assign(cosRt, {
    getTaskEvidence,
  })
}
