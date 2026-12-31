window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  chunk: 'client.chat.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, DisclosureRow, InspectButton, MarkdownText, Menu, Modal, StateDot, Tag, TextShimmer,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
      IconClockOutlineRegular, IconCodeOutlineRegular, IconCopyOutlineRegular, IconEllipsisOutlineRegular,
      IconNewChatOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular, IconPlusOutlineRegular,
      IconRightUpOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular,
      IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const CHAT_NS = 'chief-of-staff-chat'
    const IconArrowLeft = ({ size = 14 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
      stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    }, h('line', { x1: 19, y1: 12, x2: 5, y2: 12 }), h('polyline', { points: '12 19 5 12 12 5' }))
    const EMPTY_ARR = Object.freeze([])
    const EMPTY_OBJ = Object.freeze({})
    const DEFAULT_PROJECT_ID = 'prj_general'
    const COS_SOURCE_KINDS = new Set(['chief-of-staff', 'chief-of-staff-auto-relay', 'chief-of-staff-reply-only'])
    const RECEIPT_TOOLS = new Set(['cos_dispatch', 'cos_steer', 'cos_artifact', 'cos_shift', 'board_write'])
    const BOARD_MUTATING_ACTIONS = new Set(['create', 'bulk_create', 'update', 'move', 'bulk_update', 'delete', 'add_subtask', 'run_routine'])
    const COS_ACTION_OPS = new Set([
      'dispatch', 'mark_done', 'set_stage', 'steer', 'shift', 'run_routine', 'open_artifact',
      'upsert_schedule', 'toggle_schedule', 'upsert_loop', 'toggle_loop', 'delete_loop',
      'pr_comment', 'pr_approve', 'pr_merge', 'pr_fix_ci',
    ])
    const HIGH_RISK_PR_OPS = new Set(['pr_approve', 'pr_merge'])
    const PR_ACTION_OPS = new Set(['pr_comment', 'pr_approve', 'pr_merge', 'pr_fix_ci'])
    const PR_SHA_40_RE = /^[0-9a-f]{40}$/i
    const PR_MERGE_METHODS = new Set(['squash', 'merge', 'rebase'])
    const MAX_ACTION_ITEMS = 8
    const MAX_SUBCALL_DEPTH = 16
    const normEnum = (raw, allowed, fallback = '') => {
      const v = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
      return allowed.includes(v) ? v : fallback
    }
    const normalizeSteerBehavior = raw => normEnum(raw, ['interrupt', 'steer', 'followup'], 'followup')
    const normalizeWorkerTier = raw => normEnum(raw, ['fast', 'default'])
    const normalizeResolvedTier = raw => normEnum(raw, ['fast', 'default', 'custom'])
    const normalizeModelSel = raw => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      const provider = typeof raw.provider === 'string' ? raw.provider.trim() : ''
      const model = typeof raw.model === 'string' ? raw.model.trim() : ''
      if (!provider || !model) return null
      const reasoningEffort = typeof raw.reasoningEffort === 'string' && raw.reasoningEffort.trim()
        ? raw.reasoningEffort.trim()
        : undefined
      return { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) }
    }
    const parseModelCatalog = value => {
      const fallback = normalizeModelSel(value?.default)
      const groups = Array.isArray(value?.groups) ? value.groups : []
      const modelMap = new Map()
      for (const group of groups) {
        if (!group?.id || !Array.isArray(group.models) || group.models.length === 0) continue
        const groupName = group.name || group.id
        for (const model of group.models) {
          if (!model?.id) continue
          const key = JSON.stringify({ provider: group.id, model: model.id })
          modelMap.set(key, { ...model, name: model.name || model.id, providerName: groupName })
        }
      }
      return { fallback, modelMap }
    }
    const formatModelSel = (sel, catalog = null) => {
      const norm = normalizeModelSel(sel)
      if (!norm) return ''
      const key = JSON.stringify({ provider: norm.provider, model: norm.model })
      const info = catalog?.modelMap?.get(key) ?? null
      const name = info?.name || norm.model
      const effortName = norm.reasoningEffort
        ? (info?.reasoning?.efforts?.find(e => e.id === norm.reasoningEffort)?.name ?? norm.reasoningEffort)
        : ''
      return effortName ? `${name} (${effortName})` : name
    }
    const formatModelFull = (sel, catalog = null) => {
      const norm = normalizeModelSel(sel)
      if (!norm) return ''
      const key = JSON.stringify({ provider: norm.provider, model: norm.model })
      const info = catalog?.modelMap?.get(key) ?? null
      const name = info?.name || norm.model
      const providerName = info?.providerName || norm.provider
      const effortName = norm.reasoningEffort
        ? (info?.reasoning?.efforts?.find(e => e.id === norm.reasoningEffort)?.name ?? norm.reasoningEffort)
        : ''
      const base = providerName && providerName !== name ? `${name} · ${providerName}` : name
      return effortName ? `${base} (${effortName})` : base
    }
    const formatModelRaw = sel => {
      const norm = normalizeModelSel(sel)
      if (!norm) return ''
      return `${norm.provider}/${norm.model}${norm.reasoningEffort ? ` (${norm.reasoningEffort})` : ''}`
    }
    const buildActionGroupInfo = actions => {
      const counts = new Map()
      for (const item of actions) {
        if (item?.group) counts.set(item.group, (counts.get(item.group) ?? 0) + 1)
      }
      const groupOf = new Map()
      const groups = []
      const seenGroups = new Set()
      for (const item of actions) {
        if (item?.id && item?.group && (counts.get(item.group) ?? 0) >= 2) {
          groupOf.set(item.id, item.group)
          if (!seenGroups.has(item.group)) {
            seenGroups.add(item.group)
            groups.push(item.group)
          }
        }
      }
      return { groupOf, groups, multiGroup: groups.length > 1 }
    }
    const computeSupersededSet = (actions, groupOf, rawResults, serverSupersededIds) => {
      const completedGroups = new Set()
      for (const item of actions) {
        if (rawResults[item.id]?.ok === true && groupOf.has(item.id)) {
          completedGroups.add(groupOf.get(item.id))
        }
      }
      const out = new Set()
      if (Array.isArray(serverSupersededIds)) {
        for (const id of serverSupersededIds) {
          if (typeof id === 'string' && rawResults[id]?.ok !== true) out.add(id)
        }
      }
      for (const item of actions) {
        if (rawResults[item.id]?.ok !== true && groupOf.has(item.id) && completedGroups.has(groupOf.get(item.id))) {
          out.add(item.id)
        }
      }
      return out
    }
    const isUnknownActionResult = res => res?.unknown === true || res?.code === 'dispatch_outcome_unknown'
      || res?.stopStatus === 'unknown' || res?.sendStatus === 'unknown'
    const computeDefaultSelectedSet = (actions, groupOf, rawResults, supersededSet) => {
      const hasExplicitRec = actions.some(a => typeof a.recommended === 'boolean')
      const out = new Set()
      const pickedGroups = new Set()
      for (const item of actions) {
        const res = rawResults[item.id]
        if (res?.ok === true || supersededSet.has(item.id) || isUnknownActionResult(res)) continue
        if (HIGH_RISK_PR_OPS.has(item.op)) continue
        const isRetryableFailed = res?.ok === false
        const g = groupOf.get(item.id)
        if (g) {
          if ((isRetryableFailed || item.recommended === true) && !pickedGroups.has(g)) {
            out.add(item.id)
            pickedGroups.add(g)
          }
        } else if (isRetryableFailed || !hasExplicitRec || item.recommended === true) {
          out.add(item.id)
        }
      }
      return out
    }
    const sameIdList = (a, b) => a.length === b.length && a.every((v, idx) => v === b[idx])
    const resolveClientDispatchTier = (item, desk, result = null, tierOverride = '') => {
      const resTier = normalizeResolvedTier(result?.workerTier)
      const resModel = normalizeModelSel(result?.modelSelection)
      const itemModel = normalizeModelSel(item?.modelSelection)
      const deskDef = normalizeModelSel(desk?.defaultWorkerModelSelection)
      const deskFast = normalizeModelSel(desk?.fastWorkerModelSelection)
      if (result?.ok === true && (resTier || resModel)) {
        const tier = resTier || (resModel ? 'custom' : 'default')
        const fallback = result.workerTierFallback === true
        const modelSelection = resModel ?? (tier === 'fast' ? deskFast : (tier === 'default' ? deskDef : null))
        return { tier, modelSelection, fallback }
      }
      if (itemModel) {
        return { tier: 'custom', modelSelection: itemModel, fallback: false }
      }
      const req = normalizeWorkerTier(tierOverride) || normalizeWorkerTier(item?.workerTier)
        || normalizeWorkerTier(item?.recommendedWorkerTier) || 'default'
      if (req === 'fast') {
        if (deskFast) return { tier: 'fast', modelSelection: deskFast, fallback: false }
        return { tier: 'default', modelSelection: deskDef, fallback: true }
      }
      return { tier: 'default', modelSelection: deskDef, fallback: false }
    }

    const COS_RECEIPT_STATUSES = ['done', 'review', 'blocked', 'partial', 'failed']
    const COS_RECEIPT_MODES = ['read_only', 'edit_uncommitted', 'committed', 'pushed']
    const COS_RECEIPT_NEXT_ACTIONS = ['none', 'review_diff', 'commit_push', 'owner_decision', 'follow_up_dispatch']
    const COS_RECEIPT_CHECK_STATUSES = ['pass', 'fail', 'skip']
    const COS_RECEIPT_SHA_RE = /^[0-9a-f]{7,40}$/i
    const COS_RECEIPT_FILE_BAD_RE = /^(?:[\\/]|[A-Za-z]:)|(?:^|[\\/])\.\.(?:[\\/]|$)|[\r\n\0]/
    const COS_RECEIPT_REF_RE = /^[A-Za-z0-9._/@-]+$/

    function cleanReceiptLine(text, maxChars) {
      const flat = String(text ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()
      if (flat.length <= maxChars) return flat
      return `${flat.slice(0, Math.max(1, maxChars - 1))}…`
    }

    function normalizeCosReceipt(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      const rawStatus = typeof raw.status === 'string' ? raw.status.trim().toLowerCase() : ''
      const status = COS_RECEIPT_STATUSES.includes(rawStatus) ? rawStatus : 'partial'
      const rawMode = typeof raw.mode === 'string' ? raw.mode.trim().toLowerCase() : ''
      const mode = COS_RECEIPT_MODES.includes(rawMode) ? rawMode : null
      const summary = typeof raw.summary === 'string' && raw.summary.trim()
        ? cleanReceiptLine(raw.summary, 400)
        : ''
      const changedFiles = []
      if (Array.isArray(raw.changedFiles)) {
        const seen = new Set()
        for (const item of raw.changedFiles) {
          if (typeof item !== 'string') continue
          const p = item.trim()
          if (!p || p.length > 256 || COS_RECEIPT_FILE_BAD_RE.test(p) || seen.has(p)) continue
          seen.add(p)
          changedFiles.push(p)
          if (changedFiles.length >= 32) break
        }
      }
      const checks = []
      if (Array.isArray(raw.checks)) {
        for (const c of raw.checks) {
          if (!c || typeof c !== 'object' || Array.isArray(c)) continue
          const cmd = typeof c.cmd === 'string' ? cleanReceiptLine(c.cmd, 120) : ''
          if (!cmd) continue
          const st = COS_RECEIPT_CHECK_STATUSES.includes(c.status) ? c.status : 'skip'
          const detail = typeof c.detail === 'string' && c.detail.trim()
            ? cleanReceiptLine(c.detail, 120)
            : ''
          checks.push({ cmd, status: st, ...(detail ? { detail } : {}) })
          if (checks.length >= 8) break
        }
      }
      const unverified = []
      if (Array.isArray(raw.unverified)) {
        for (const item of raw.unverified) {
          if (typeof item !== 'string') continue
          const clean = cleanReceiptLine(item, 160)
          if (clean) unverified.push(clean)
          if (unverified.length >= 6) break
        }
      }
      const commits = []
      if (Array.isArray(raw.commits)) {
        const seen = new Set()
        for (const item of raw.commits) {
          if (typeof item !== 'string') continue
          const sha = item.trim().toLowerCase()
          if (!COS_RECEIPT_SHA_RE.test(sha) || seen.has(sha)) continue
          seen.add(sha)
          commits.push(sha)
          if (commits.length >= 8) break
        }
      }
      const rawPushed = typeof raw.pushedRef === 'string' ? raw.pushedRef.trim() : ''
      const pushedRef = rawPushed
        && rawPushed.length <= 128
        && COS_RECEIPT_REF_RE.test(rawPushed)
        && !rawPushed.includes('..')
        && !rawPushed.startsWith('-')
        ? rawPushed
        : null
      const rawNext = typeof raw.nextAction === 'string' ? raw.nextAction.trim().toLowerCase() : ''
      const nextAction = COS_RECEIPT_NEXT_ACTIONS.includes(rawNext) ? rawNext : null
      const recoveryPoint = typeof raw.recoveryPoint === 'string' && raw.recoveryPoint.trim()
        ? cleanReceiptLine(raw.recoveryPoint, 160)
        : null
      if (!summary && changedFiles.length === 0 && checks.length === 0 && commits.length === 0 && !rawStatus) {
        return null
      }
      return {
        v: 1,
        status,
        ...(mode ? { mode } : {}),
        summary,
        ...(changedFiles.length > 0 ? { changedFiles } : {}),
        ...(checks.length > 0 ? { checks } : {}),
        ...(unverified.length > 0 ? { unverified } : {}),
        ...(commits.length > 0 ? { commits } : {}),
        ...(pushedRef ? { pushedRef } : {}),
        ...(nextAction ? { nextAction } : {}),
        ...(raw.verificationBlocked === true ? { verificationBlocked: true } : {}),
        ...(recoveryPoint ? { recoveryPoint } : {}),
      }
    }

    function parseCosReceiptFence(code, streaming = false) {
      const raw = typeof code === 'string' ? code : ''
      const trimmed = raw.trim()
      if (!trimmed) {
        return streaming
          ? { phase: 'streaming', receipt: null, parsedRaw: null, raw, error: '' }
          : { phase: 'invalid', receipt: null, parsedRaw: null, raw, error: 'empty' }
      }
      let parsed = null
      try {
        parsed = JSON.parse(trimmed)
      } catch {
        return streaming
          ? { phase: 'streaming', receipt: null, parsedRaw: null, raw, error: '' }
          : { phase: 'invalid', receipt: null, parsedRaw: null, raw, error: 'syntax' }
      }
      const receipt = normalizeCosReceipt(parsed)
      if (!receipt) {
        return streaming
          ? { phase: 'streaming', receipt: null, parsedRaw: null, raw, error: '' }
          : { phase: 'invalid', receipt: null, parsedRaw: null, raw, error: 'schema' }
      }
      return { phase: 'ready', receipt, parsedRaw: parsed, raw, error: '' }
    }

    const COS_DC_GRANT_TIERS = ['read_only', 'edit_verify', 'edit_commit', 'edit_commit_push']
    const COS_DC_CAP_KEYS = new Set(['read', 'edit', 'verify', 'card_receipt', 'git_commit', 'git_push', 'service_restart'])

    function pathTailName(p) {
      const clean = String(p ?? '').trim().replace(/[\\/]+$/, '')
      if (!clean) return ''
      const parts = clean.split(/[\\/]/)
      return parts[parts.length - 1] || clean
    }

    function shortFolderPath(p) {
      const clean = String(p ?? '').trim().replace(/[\\/]+$/, '')
      if (!clean) return ''
      const parts = clean.split(/[\\/]/).filter(Boolean)
      return parts.length > 3 ? `…/${parts.slice(-3).join('/')}` : clean
    }

    function parseNoteBullet(rawLine) {
      const body = rawLine.slice(2).trim()
      if (!body) return null
      let splitIdx = body.indexOf('.md (')
      if (splitIdx !== -1) splitIdx += 3
      else if (body.endsWith(')')) splitIdx = body.indexOf(' (')
      if (splitIdx > 0 && body.endsWith(')')) {
        const path = body.slice(0, splitIdx).trim()
        const title = body.slice(splitIdx + 2, -1).trim()
        const fileName = pathTailName(path)
        return { path, fileName, title: title || fileName }
      }
      const fileName = pathTailName(body)
      return { path: body, fileName, title: fileName }
    }

    function normalizeTaskPointer(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      const id = typeof raw.id === 'string' ? raw.id.trim() : ''
      const uid = typeof raw.uid === 'string' ? raw.uid.trim() : ''
      const path = typeof raw.path === 'string' ? raw.path.trim() : ''
      const rev = typeof raw.rev === 'number' && Number.isSafeInteger(raw.rev) ? raw.rev : null
      if (!id && !uid) return null
      return { uid, id, path, rev }
    }

    function normalizePathArray(raw) {
      if (!Array.isArray(raw)) return null
      const out = []
      const seen = new Set()
      for (const item of raw) {
        if (typeof item !== 'string') continue
        const clean = item.trim()
        if (!clean || seen.has(clean)) continue
        seen.add(clean)
        out.push(clean)
      }
      return out
    }

    function parseCosDispatchContext(rawText, fallbackData = null) {
      const trimmed = typeof rawText === 'string' ? rawText.trim() : ''
      if (!trimmed && !fallbackData) return null
      const lines = trimmed ? trimmed.split(/\r?\n/) : []
      let shared = null
      let binding = null
      let mode = ''
      let inNotes = false
      let expectNoteHint = false
      let pendingBindingJson = false

      for (const rawLine of lines) {
        const ln = rawLine.trim()
        if (!ln) {
          if (mode === 'shared') {
            mode = ''
            inNotes = false
            expectNoteHint = false
          }
          continue
        }
        if (ln === '[Desk shared context]') {
          mode = 'shared'
          inNotes = false
          expectNoteHint = false
          pendingBindingJson = false
          if (!shared) {
            shared = {
              deskName: '',
              deskId: '',
              wikiIndexPath: '',
              wikiPages: [],
              recentNotes: [],
              writableNotePath: '',
              workerNotesDir: '',
              executionNote: '',
            }
          }
          continue
        }
        if (ln === '[Task binding]') {
          mode = 'binding'
          inNotes = false
          expectNoteHint = false
          pendingBindingJson = true
          continue
        }
        if (mode === 'shared' && shared) {
          if (ln.startsWith('Desk: ')) {
            inNotes = false
            expectNoteHint = false
            const val = ln.slice(6).trim()
            const m = val.match(/^(.+?)\s+\(([^()]+)\)$/)
            if (m) {
              shared.deskName = m[1].trim()
              shared.deskId = m[2].trim()
            } else {
              shared.deskName = val
            }
          } else if (ln.startsWith('Shared Wiki (read-only reference): ')) {
            inNotes = false
            expectNoteHint = false
            shared.wikiIndexPath = ln.slice(35).trim()
          } else if (ln.startsWith('Shared Wiki: ')) {
            inNotes = false
            expectNoteHint = false
            shared.wikiIndexPath = ln.slice(13).trim()
          } else if (ln.startsWith('Wiki pages: ')) {
            inNotes = false
            expectNoteHint = false
            const seen = new Set(shared.wikiPages)
            for (const part of ln.slice(12).split(',')) {
              const p = part.trim()
              if (p && !seen.has(p)) {
                seen.add(p)
                shared.wikiPages.push(p)
              }
            }
          } else if (ln.startsWith('Recent sibling worker notes')) {
            inNotes = true
            expectNoteHint = false
          } else if (inNotes && ln.startsWith('- ')) {
            const note = parseNoteBullet(ln)
            if (note) shared.recentNotes.push(note)
          } else if (ln.startsWith('Writable worker note path: ')) {
            inNotes = false
            expectNoteHint = true
            shared.writableNotePath = ln.slice(27).trim()
          } else if (expectNoteHint && ln.startsWith('If you uncover reusable ')) {
            expectNoteHint = false
          } else if (ln.startsWith('Worker notes directory: ')) {
            inNotes = false
            expectNoteHint = false
            shared.workerNotesDir = ln.slice(24).trim()
          } else if (ln.startsWith('Execution target note: ')) {
            inNotes = false
            expectNoteHint = false
            shared.executionNote = ln.slice(23).trim()
          }
          continue
        }
        if (mode === 'binding' && pendingBindingJson) {
          pendingBindingJson = false
          if (ln.startsWith('{') && ln.endsWith('}')) {
            try {
              const obj = JSON.parse(ln)
              if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                const rawTier = typeof obj.grantTier === 'string' ? obj.grantTier.trim().toLowerCase() : ''
                const grantTier = COS_DC_GRANT_TIERS.includes(rawTier) ? rawTier : null
                const writePaths = normalizePathArray(obj.writePaths)
                const readPaths = normalizePathArray(obj.readPaths)
                const writeScope = typeof obj.writeScope === 'string' ? obj.writeScope.trim() : ''
                const targetStage = typeof obj.targetStage === 'string' ? obj.targetStage.trim() : ''
                const capabilities = Array.isArray(obj.capabilities)
                  ? [...new Set(obj.capabilities.filter(c => typeof c === 'string' && c.trim()).map(c => c.trim()))]
                  : []
                const inputs = Array.isArray(obj.inputs)
                  ? obj.inputs.map(normalizeTaskPointer).filter(Boolean)
                  : []
                const inferredReadOnly = !grantTier
                  && ((Array.isArray(writePaths) && writePaths.length === 0) || /\bread-only\b/i.test(writeScope))
                binding = {
                  dispatchId: typeof obj.dispatchId === 'string' ? obj.dispatchId.trim() : '',
                  boundTask: normalizeTaskPointer(obj.boundTask),
                  inputs,
                  grantTier,
                  inferredReadOnly,
                  capabilities,
                  writeScope,
                  targetStage,
                  allowedBranch: typeof obj.allowedBranch === 'string' && obj.allowedBranch.trim() ? obj.allowedBranch.trim() : null,
                  requestedBaseRef: typeof obj.requestedBaseRef === 'string' && obj.requestedBaseRef.trim() ? obj.requestedBaseRef.trim() : null,
                  readPaths,
                  writePaths,
                }
              }
            } catch {}
          }
        }
      }

      if (shared && !shared.deskName && !shared.deskId && !shared.wikiIndexPath && shared.wikiPages.length === 0 && shared.recentNotes.length === 0) {
        shared = null
      }
      if (!shared && !binding) {
        if (!fallbackData) return null
        if (fallbackData.hasShared) {
          shared = {
            deskName: typeof fallbackData.deskName === 'string' ? fallbackData.deskName : '',
            deskId: typeof fallbackData.deskId === 'string' ? fallbackData.deskId : '',
            wikiIndexPath: fallbackData.hasWiki ? 'index.md' : '',
            wikiPages: [],
            recentNotes: [],
            writableNotePath: '',
            workerNotesDir: '',
            executionNote: '',
          }
        }
        if (fallbackData.hasBinding) {
          const rawTier = typeof fallbackData.grantTier === 'string' ? fallbackData.grantTier.trim().toLowerCase() : ''
          const grantTier = COS_DC_GRANT_TIERS.includes(rawTier) ? rawTier : null
          binding = {
            dispatchId: '',
            boundTask: fallbackData.taskId ? { uid: '', id: fallbackData.taskId, path: '', rev: null } : null,
            inputs: [],
            grantTier,
            inferredReadOnly: false,
            capabilities: [],
            writeScope: '',
            targetStage: '',
            allowedBranch: null,
            requestedBaseRef: null,
            readPaths: null,
            writePaths: null,
          }
        }
      }
      if (!shared && !binding) return null
      return {
        shared,
        binding,
        raw: trimmed,
        leading: Boolean(fallbackData?.leading),
      }
    }

    const CHAT_COPY = {
      en: {
        wikiN: '{n} pages',
        empR: 'No active or pending tasks.',
        staleTask: 'Task changed. Refresh and check the target.',
        unShort: '{n} unread',
        dkSyT: 'Send updates to this desk chat and clear reminder',
        dkDm: 'Mark read',
        rDm: 'Dismiss retro',
        mDone: 'Mark Done',
        mStg: 'Move to Stage',
        mCanc: 'Cancel Task',
        mAck: 'Dismiss ready mark',
        mCp: 'Copy ID ({id})',
        mDel: 'Delete Task',
        mRun: 'Run Now',
        mBk: 'Back',
        dlT: 'Delete {id}?',
        dlH: 'Removes the task card permanently. Linked sessions stay intact.',
        moreN: 'Show {n} more',
        less: 'Show less',
        okDn: 'Marked as Done.',
        okMv: 'Moved to {stage}.',
        okCn: 'Task cancelled.',
        okDlT: 'Task deleted.',
        okRn: 'Routine triggered.',
        okCp: 'Copied {id}.',
        tv_cos_dispatch: 'Dispatch task',
        tv_cos_overview: 'Desk radar',
        tv_cos_steer: 'Steer worker',
        tv_cos_shift: 'Rotate shift',
        tv_cos_wiki: 'Desk Wiki',
        tv_cos_artifact: 'Submit decision brief',
        tv_cos_worker_inspect: 'Inspect worker',
        tv_cos_desk_send: 'Send desk mail',
        tv_cos_pr_watch: 'PR Watch',
        tvIn: 'IN',
        tvOut: 'OUT',
        tvIns: 'Inspect',
        tvStp: 'Stopped',
        tvRun: 'Running…',
        tvFind: 'Looking up task',
        tvFail: 'Failed · Check details',
        tvOk: 'Completed',
        tvSent: 'Sent',
        tvQueue: 'Queued',
        tvInbox: 'In inbox',
        tvWake: 'Desk woken',
        tvDup: 'Not repeated',
        tvIdle: 'Already idle',
        tvStop: 'Interrupted',
        tvDis: 'Dispatched',
        tvUnknown: 'Result unavailable',
        opWk: 'Open Wiki',
        opDk: 'Open Desk',
        nt_radar_sync: 'Radar Sync',
        nt_auto_relay: 'Background Relay',
        nt_shift_handoff: 'Shift Handoff',
        nt_reply_only: 'Nightly Tidy-up',
        nt_loop_run: 'Scheduled Loop',
        ntLoopReport: 'Report Only',
        ntLoopL2: 'L2 Auto-Dispatch',
        ntOpenPlaybook: 'Open Playbook',
        ntCount: '{n} updates',
        ntAttn: '{n} need attention',
        ntClear: 'All tracked items clear',
        ntEmpty: 'Desk context updated',
        ntTurnDone: 'Finished a turn',
        ntTurnFailed: 'Turn ended with error',
        ntTurnBlocked: 'Turn needs attention',
        ntTurnCoord: 'coordinator only',
        ntTurnReady: 'ready',
        ntTurnInterrupted: 'interrupted',
        ntProj: 'Projects',
        ntNote: 'Handoff note',
        ntWiki: 'Wiki index',
        ntSrc: 'Source',
        ntTier: 'Access',
        ntMode: 'Mode',
        ntMore: '+{n} more',
        ntOpenTask: 'Open task',
        ntOpenRt: 'Open routine',
        ntSrcPaseo: 'Paseo',
        ntSrcRouter: 'Event Router',
        ntSrcDeskMail: 'Desk Mail',
        ntTierL2: 'L2 Dispatch',
        ntTierL3: 'L3 Read-only',
        rcHead: 'Coordination Receipts',
        rcCount: '{n} items',
        rcSuccesses: '{n} successful',
        rcRetried: 'retried {n}×',
        rc_dispatch: 'Dispatched',
        rc_steer: 'Follow-up queued',
        rc_steer_interrupt: 'Interrupted',
        rc_steer_steer: 'Steered',
        rcSteerPureAbort: 'Active turn stopped',
        rcSteerAlreadyIdle: 'Already idle',
        rc_artifact: 'Decision brief submitted',
        rc_shift: 'Shift Rotated',
        rc_board: 'Board Updated',
        rcNewShift: 'Open new shift',
        rcErr: 'Failed',
        rcStop: 'Stopped',
        rcRunning: 'Running…',
        rcLiveAttn: 'Needs attention',
        rcLiveRun: 'Running',
        rcLiveReady: 'Ready for review',
        rcLiveDone: 'Done',
        tvRaw: 'Raw JSON',
        tvRawHide: 'Hide JSON',
        rcTaskMissing: 'Task unavailable',
        rcArtifactMissing: 'Artifact unavailable',
        rcNow: 'Now',
        rcUnknown: 'Current status unknown',
        rcCheck: 'Check the tool details before retrying',
        rcStopUnconfirmed: 'Stop not confirmed',
        rcQueued: 'New instruction queued',
        rcBoard_create: 'Task created',
        rcBoard_bulk_create: 'Tasks created',
        rcBoard_update: 'Task updated',
        rcBoard_bulk_update: 'Tasks updated',
        rcBoard_add_subtask: 'Subtask added',
        rcBoard_move: 'Task moved',
        rcBoard_delete: 'Task deleted',
        rcBoard_run_routine: 'Routine task created',
        rcStartFailed: 'Task created, start failed. Open the task to retry.',
        rcStarted: 'Task created and started',
        tvDeskMissing: 'Desk unavailable',
        tvUnlinked: 'Task not linked',
        tvStartup: 'Starting up',
        tvIdleState: 'Idle',
        tvArchived: 'Archived',
        tvCheckRaw: 'Check the target and permissions. See raw output for details.',
        tvNotify: 'Notify the desk on completion',
        tvInboxOnly: 'Inbox only',
        tvRequestWake: 'Request one wake-up',
        tvMail_handoff: 'Handoff',
        tvMail_consult: 'Consultation',
        tvMail_reply: 'Reply',
        tvMail_escalation: 'Escalation',
        tvMail_fyi: 'For information',
        tvReason_reply_silent_inbox: 'Replies do not wake the desk',
        tvReason_hop_gt_1: 'Forwarded more than once',
        tvReason_kind_not_wakeable: 'This message type cannot wake the desk',
        tvReason_caller_in_relay: 'Sent during a relay',
        tvReason_desk_paused: 'Desk paused',
        tvReason_router_quiet: 'Quiet mode',
        tvReason_pair_quota_exceeded: 'Wake-up limit reached',
        tvReason_no_active_session: 'No active session',
        tvReason_wake_enqueue_failed: 'Wake-up could not be queued',
        tvReason_deduplicated: 'Duplicate message',
        tvWiki_index: 'Browse index',
        tvWiki_read: 'Read page',
        tvWiki_ingest: 'Save entry',
        tvWiki_lint_preview: 'Preview cleanup',
        tvWiki_apply_tidy_up: 'Apply cleanup',
        tvTask: 'Task',
        tvProj: 'Project / Desk',
        tvCwd: 'Directory',
        tvWorker: 'Worker Session',
        tvModel: 'Model Tier',
        tvWatch: 'Watch',
        tvWt: 'Worktree',
        acRole: 'Worker role',
        acReadPaths: 'Planned reads',
        acWritePaths: 'Planned edits',
        acBase: 'Requested base',
        qrLabel: 'Quiet check · No reply needed',
        qrShow: 'View raw',
        qrHide: 'Hide raw',
        qrCopy: 'Copy',
        qrCopied: 'Copied.',
        rfTitle: 'Receipt',
        rfStreaming: 'Generating receipt…',
        rfInvalid: 'Invalid receipt',
        rfEmpty: 'Empty receipt',
        rfInvalidHint: 'Unable to parse structured receipt. Showing raw content below.',
        rfSt_done: 'Completed',
        rfSt_review: 'Ready for review',
        rfSt_blocked: 'Blocked',
        rfSt_partial: 'Partially done',
        rfSt_failed: 'Failed',
        rfMode_read_only: 'Read-only',
        rfMode_edit_uncommitted: 'Uncommitted edits',
        rfMode_committed: 'Committed',
        rfMode_pushed: 'Pushed',
        rfNext_none: 'No follow-up needed',
        rfNext_review_diff: 'Review local diff',
        rfNext_commit_push: 'Ready to commit / push',
        rfNext_owner_decision: 'Waiting for decision',
        rfNext_follow_up_dispatch: 'Follow-up dispatch suggested',
        rfChkPassAll: '{pass}/{total} checks passed',
        rfChkFail: '{fail}/{total} checks failed',
        rfChkMixed: '{pass}/{total} passed',
        rfChkSkipOnly: '{skip} skipped',
        rfFilesOne: '1 file',
        rfFilesMany: '{n} files',
        rfUnvOne: '1 unverified',
        rfUnvMany: '{n} unverified',
        rfVerBlocked: 'Verification blocked',
        rfSecChecks: 'Checks',
        rfSecFiles: 'Changed files',
        rfSecGit: 'Commits & push',
        rfSecCommits: 'Commits',
        rfSecPush: 'Pushed ref',
        rfSecUnverified: 'Unverified',
        rfSecRecovery: 'Recovery point',
        rfSecNext: 'Next step',
        rfChk_pass: 'Pass',
        rfChk_fail: 'Fail',
        rfChk_skip: 'Skip',
        rfRawShow: 'Raw JSON',
        rfRawHide: 'Hide JSON',
        rfCopy: 'Copy JSON',
        rfCopyRaw: 'Copy raw',
        rfCopied: 'Receipt JSON copied.',
        rfShaCopied: 'Copied {sha}.',
        rfExpand: 'Expand receipt details',
        rfCollapse: 'Collapse receipt details',
        dcTitle: 'Dispatch Context',
        dcBindingOnly: 'Task Binding',
        dcSharedOnly: 'Shared Context',
        dcExpand: 'Expand dispatch context',
        dcCollapse: 'Collapse dispatch context',
        dcGrant_read_only: 'Read-only',
        dcGrant_edit_verify: 'Edit & verify',
        dcGrant_edit_commit: 'Edit & commit',
        dcGrant_edit_commit_push: 'Edit & push',
        dcCap_read: 'Read',
        dcCap_edit: 'Edit',
        dcCap_verify: 'Verify',
        dcCap_card_receipt: 'Card receipt',
        dcCap_git_commit: 'Git commit',
        dcCap_git_push: 'Git push',
        dcCap_service_restart: 'Restart',
        dcWriteNone: 'No write paths',
        dcWriteOne: '1 write path',
        dcWriteMany: '{n} write paths',
        dcWikiNotes: 'Wiki {w} · {n} notes',
        dcWikiOneNote: 'Wiki {w} · 1 note',
        dcWikiPages: 'Wiki {w}',
        dcWikiWithNotes: 'Wiki · {n} notes',
        dcWikiWithOneNote: 'Wiki · 1 note',
        dcWikiOnly: 'Wiki',
        dcNotesOne: '1 note',
        dcNotesMany: '{n} notes',
        dcSecTask: 'Task',
        dcSecDesk: 'Desk',
        dcSecGrant: 'Grant',
        dcSecWrite: 'Write scope',
        dcSecRead: 'Read paths',
        dcSecTarget: 'Target stage',
        dcSecInputs: 'Read-only inputs',
        dcSecWiki: 'Shared Wiki',
        dcSecNotes: 'Recent notes',
        dcSecNoteOut: 'Worker note',
        dcSecNotesDir: 'Notes folder',
        dcSecExec: 'Execution',
        dcOpenWiki: 'Open Wiki',
        dcBranch: 'Branch {name}',
        dcBaseRef: 'Base {ref}',
        dcRev: 'rev {rev}',
        dcRawShow: 'Raw text',
        dcRawHide: 'Hide raw',
        dcCopy: 'Copy raw',
        dcCopied: 'Dispatch context copied.',
        dcPathCopied: 'Path copied.',
        dcIdCopied: 'Copied {id}.',
        dcReadOnlyPaths: 'Read-only (no write paths)',
        acSuggested: 'Suggested tier',
        acTier_risk: 'High risk or broad scope',
        acTier_unclear: 'Scope or acceptance criteria unclear',
        acTier_local: 'Local edit with explicit verification',
        acTier_control: 'Primary model for comparison',
        acPendingRecord: 'Worker started. Dispatch record pending. Do not dispatch again.',
        acDispatchUnknown: 'Worker launch unconfirmed. Check the task and session before dispatching again.',
        acPrecondition: 'Worker not started. Check the launch requirements.',
        acReuseTask: 'Retry will reuse task {id}',
        acRequested: 'Requested',
        tvExecTarget: 'Execution',
        tvExecDegraded: 'Degraded to local',
        tvExecWarn: 'Execution Warning',
        tvBrief: 'Brief',
        wtDefault: 'Primary',
        wtFast: 'Fast',
        wtCustom: 'Custom',
        wtWsDef: 'Workspace default',
        wtFallback: 'Fast tier unset, falling back to primary',
        wtFbTag: 'fallback',
        wtSwitchTip: 'Switch worker tier (Primary / Fast)',
        tvTarget: 'Target Session',
        tvBehavior: 'Mode',
        tvBh_followup: 'Queue',
        tvBh_steer: 'Steer',
        tvBh_interrupt: 'Interrupt',
        tvAbortState: 'Stop Result',
        tvAbortCancelled: 'Active turn stopped',
        tvAbortIdle: 'Already idle',
        tvMsg: 'Instruction',
        tvTitle: 'Title',
        tvLinked: 'Linked Task',
        tvSummary: 'Summary',
        tvOptions: 'Options',
        tvDesk: 'Desk',
        tvRadar: 'Radar',
        tvWiki: 'Desk Wiki',
        tvAction: 'Action',
        tvPage: 'Page',
        tvClaim: 'Claim',
        tvApplied: 'Changes',
        tvNewSess: 'New Session',
        tvHandover: 'Workers Handed Over',
        tvQueued: 'Queued Messages',
        tvNote: 'Handoff Note',
        tvPhase: 'Phase',
        tvStats: 'Activity',
        tvState: 'Runtime / ACP',
        tvEvents: 'Recent Events',
        tvToDesk: 'To Desk',
        tvMailKind: 'Kind',
        tvSubject: 'Subject',
        tvDelivery: 'Delivery',
        tvHop: 'Hop',
        tvRefs: 'References',
        tvBody: 'Body',
        tvStatFmt: '{turns} turns · {tools} tools · {msgs} replies',
        tvApplyFmt: '{applied} applied · {rejected} skipped',
        acHeading: 'Chief of Staff Proposal',
        adVerify: 'Checking target…',
        adWaitDesk: 'Confirm the desk first',
        adChanged: 'Review the updated target before running',
        adRefresh: 'Refresh targets',
        adForbidden: 'Access denied',
        adUnavailable: 'Service unavailable',
        adMissing: 'Target not found',
        adStageMissing: 'Stage not found in this project. Check the target stage.',
        adDeskMissing: 'Original desk unavailable',
        adConflict: 'Conflicting references. Check the proposal.',
        adHint: 'Unverified',
        adFirst: 'As proposed: {value}',
        adNow: 'Now: {value}',
        adRelated: 'Related',
        adIntent: 'Proposed action',
        adAlias: 'Alias',
        adRefs: 'References',
        adTotals: '{done} executed · {skipped} skipped',
        adTask: 'Task',
        adWorker: 'Worker',
        adDesk: 'Desk',
        adSchedule: 'Schedule',
        adLoop: 'Loop',
        adWaitStage: 'Stage not confirmed',
        adAlready: 'Already in {value}',
        adNewTask: 'New task',
        adWaitProject: 'Project not confirmed',
        adWaitWorkspace: 'Workspace not confirmed',
        adConflictDir: 'Another worker uses this directory',
        adForce: 'Ignore unfinished prerequisites',
        adDuplicate: 'Allow another worker on the same task',
        adWatchDefault: 'Completion notifications follow desk settings',
        adP_urgent: 'Urgent',
        adP_high: 'High priority',
        adP_medium: 'Medium priority',
        adP_low: 'Low priority',
        adP_none: 'No priority',
        adAndSend: 'Interrupt, then send a message',
        adAuto: 'Start worker automatically',
        adNoAuto: 'Create task only',
        adNewSession: 'New session',
        adWithNote: 'Includes handoff note',
        adS_in_review: 'In review',
        adS_idle: 'Idle',
        adS_running: 'Running',
        adS_needs_attention: 'Needs attention',
        adS_archived: 'Archived',
        adUnknown: 'Current state unknown',
        adOn: 'Enabled',
        adOff: 'Paused',
        adCreate: 'New',
        adUpdate: 'Update',
        adSyncLoop: 'Also changes the linked loop',
        adSyncSchedule: 'Also changes the linked schedule',
        adRemoveSchedule: 'Also remove the linked schedule',
        adRemovedSchedule: 'Linked schedule deleted',
        adKeptSchedule: 'Linked schedule not deleted',
        adKeep: 'Keep the playbook',
        adKept: 'Playbook retained',
        adNext: 'Next: {value}',
        adEvery: 'Every {value} s',
        adAfter: 'After {value} s',
        adDaily: 'Daily {value}',
        adWeekly: 'Weekly {value}',
        adSuccess: 'Completed',
        adO_dispatched: 'Dispatched',
        adO_already_dispatched: 'Already dispatched',
        adO_closed: 'Task already closed',
        adO_already_at_target: 'Already at target',
        adO_stage_changed: 'Stage changed',
        adO_task_created: 'Task created',
        adO_start_failed: 'Task created. Start failed. Open the task to start it.',
        adO_started: 'Task created and started',
        adO_available: 'Ready to view',
        adO_idle: 'Already idle',
        adO_interrupted: 'Interrupted',
        adO_sent: 'Message sent',
        adO_not_sent: 'Message not sent',
        adO_shifted: 'Handed off to a new session',
        adO_created: 'Created',
        adO_updated: 'Updated',
        adO_enabled: 'Enabled',
        adO_paused: 'Paused',
        adO_deleted: 'Loop deleted',
        adO_commented: 'Comment posted',
        adO_approved: 'PR approved',
        adO_merged: 'PR merged',
        adO_already_merged: 'PR already merged',
        adO_skipped: 'Skipped',
        adO_failed: 'Failed. Check the target and retry.',
        adPr: 'Pull Request',
        adPrWriteUnavailable: 'Enable dsh-github-panel write actions to execute.',
        adPrAccountMismatch: 'Active gh account does not match expected account.',
        adPrStale: 'PR is closed or head commit changed. Refresh before retrying.',
        adPrDraft: 'Draft PR cannot be merged.',
        adPrConflict: 'PR has merge conflicts.',
        adPrCiFailing: 'PR has failing CI checks.',
        adPrUnknown: 'PR write result is unknown. Check GitHub before retrying.',
        adRoutine: 'Routine',
        adArtifact: 'Artifact',
        adReviewed: 'I have reviewed the changes',
        adSession: 'Target session',
        adViewTask: 'View task',
        adViewSession: 'View session',
        adCurrent: 'Current',
        adNotRecorded: 'Not recorded',
        adGroup: 'Group {n}',
        adMinute: 'Every minute',
        adMinutes: 'Every {value} min',
        adHours: 'Every {value} h',
        adHourly: 'Every hour',
        adSessionCode: 'Worker session {value}',
        adWithoutNote: 'Handoff without a note',
        acItems: '{n} actions',
        acProg: '{done}/{total}',
        acOp_dispatch: 'Dispatch',
        acOp_dispatch_read_only: 'Read-only',
        acOp_dispatch_edit_commit: 'Local Commit',
        acOp_dispatch_edit_commit_push: 'Commit & Push',
        acOp_dispatch_edit_commit_push_branch: 'Commit & Push → {branch}',
        acLinkedTask: 'Linked task',
        acGrantLabel: 'Grant',
        acGrant_read_only: 'Read-only',
        acGrant_edit_verify: 'Edit + Verify',
        acGrant_edit_commit: 'Edit + Commit',
        acGrant_edit_commit_push: 'Edit + Commit + Push',
        acOp_mark_done: 'Mark Done',
        acOp_set_stage: 'Set Stage',
        acOp_steer: 'Steer',
        acOp_steer_followup: 'Follow up',
        acOp_steer_steer: 'Steer',
        acOp_steer_interrupt: 'Interrupt',
        acSteerPureAbort: 'Stop the current turn',
        acKeepQueue: 'Keep queued messages. The worker may start again.',
        acClearQueue: 'Stop and remove {n} queued messages',
        acCleared: 'Removed {n} queued messages',
        acQueueUnknown: 'Queue unavailable. Refresh before clearing it.',
        acQueueLocked: 'Cannot clear the {n} queued messages here.',
        acStopUnavailable: 'Cannot stop this turn. Refresh to check again.',
        acSendOnly: 'Resend only',
        acSendFailed: 'Message not sent. Retrying will only send the message.',
        acSendUnknown: 'Delivery unconfirmed. Check the worker session before sending again.',
        acStopUnknown: 'Stop unconfirmed. Check the worker session first.',
        acOp_shift: 'Shift',
        acOp_run_routine: 'Run routine',
        acOp_open_artifact: 'View artifact',
        acOp_upsert_schedule: 'Schedule',
        acOp_toggle_schedule: 'Toggle Schedule',
        acOp_upsert_loop: 'Loop',
        acOp_toggle_loop: 'Toggle Loop',
        acOp_delete_loop: 'Delete Loop',
        acOp_pr_comment: 'PR Comment',
        acOp_pr_approve: 'Approve PR',
        acOp_pr_merge: 'Merge PR',
        acOp_pr_fix_ci: 'Fix PR CI',
        acPrConfirmApprove: 'Confirm Approve',
        acPrConfirmMerge: 'Confirm Merge',
        acPrSingleOnly: 'Requires explicit single-click confirmation (excluded from batch execution).',
        acPrAccount: 'GitHub Account',
        acPrBranch: 'Branches',
        acPrSha: 'Head SHA',
        acPrMethod: 'Merge Method',
        acPrBody: 'Comment / Review Body',
        acPrRepo: 'Repository',
        nyPrQuickT: 'Owner PR Actions (L3)',
        nyPrFixCi: 'Fix CI',
        nyPrComment: 'Comment',
        nyPrApprove: 'Approve',
        nyPrMerge: 'Merge',
        nyPrResumeWatch: 'Resume Watch',
        nyPrConfirmBtn: 'Confirm & Execute',
        nyPrCancelAct: 'Cancel Action',
        nyPrBodyPh: 'Enter PR comment or approval note…',
        nyPrWriteDisabled: 'Enable dsh-github-panel write actions to run Comment, Approve, or Merge.',
        nyPrHeadMissing: 'Live head SHA unavailable. Refresh PR Watch before Approve/Merge.',
        nyPrActionOk: 'PR action completed.',
        nyPrWatchResumed: 'PR Watch resumed.',
        nyPrConfirmSummary: 'Verify target PR, head commit SHA, and active GitHub account before executing.',
        acLoopReport: 'Report Only',
        acLoopL2: 'L2 Auto',
        acSchPause: 'Pause',
        acSchResume: 'Resume',
        acRunOne: 'Run',
        acRetry: 'Retry',
        acDismiss: 'Not now',
        acExecOne: 'Execute',
        acExecAll: 'Execute All',
        acExecSel: 'Execute {n} selected',
        acRetrySel: 'Retry {n} selected',
        acRunRem: 'Run remaining ({n})',
        acRec: 'Recommended',
        acGroupSingle: 'Pick 1',
        acGroupNamed: 'Pick 1 · {group}',
        acSuperseded: 'Superseded',
        acSelCount: 'Selected {sel}/{total}',
        acSelRec: 'Recommended',
        acSelAll: 'Select all',
        acSelClear: 'Clear',
        acExpShow: 'Show details',
        acExpHide: 'Hide details',
        acExpReason: 'Rationale',
        acExpProj: 'Project',
        acExpTask: 'Task',
        acExpWt: 'Worktree',
        acExpWtIso: 'Isolated Worktree',
        acExpWtMain: 'Main workspace',
        acExpAutoBranch: 'Auto branch ({prefix}*)',
        acExpAutoBranchDef: 'Auto branch',
        acExpBaseRef: 'base {ref}',
        acExpModel: 'Worker Model',
        acExpEngine: 'Engine',
        acExpAcpMode: 'ACP Mode',
        tvEngines: 'Engines',
        tvEngine: 'Engine',
        tvAcpMode: 'ACP Mode',
        tvAcpDegraded: 'Degraded to DSH',
        tvAcpPending: '{n} pending approval',
        acExpCfgFast: 'Desk Settings',
        acExpSkills: 'Skills',
        acExpInherited: 'desk default',
        acExpFlags: 'Options',
        acExpDesc: 'Description',
        acExpPrompt: 'Prompt',
        acExpCron: 'Schedule',
        acExpTz: 'Time Zone',
        acExpActive: 'Status',
        acExpAllowed: 'Allowed Projects',
        acExpMaxDisp: 'Max Dispatches / Run',
        acExpReqWt: 'Require Worktree',
        acExpPlaybook: 'Playbook',
        acExpYes: 'Yes',
        acExpNo: 'No',
        acWorking: 'Working…',
        acRunningProg: 'Running {done}/{total}',
        acRunningBtn: 'Running ({done}/{total})…',
        acQueued: 'Queued',
        acPreparing: 'Preparing proposal…',
        acParsed: '{n} actions parsed',
        acStreamHint: 'Ready after generation and target verification',
        acScope: 'Runs on the target desk without waiting for the model',
        acDismissed: 'Dismissed',
        acDone: 'All actions completed',
        acPartial: 'Completed {done} of {total} actions',
        acFailed: 'Execution failed',
        acErrTransport: 'Execution unconfirmed. Check the result before retrying.',
        acCheck: 'Check this execution',
        acChecking: 'Checking…',
        acUnchecked: 'Result still unknown. Do not repeat this action.',
        acNotRun: 'Not executed',
        acRan: 'Executed',
        acCheckDismiss: 'Dismissal unconfirmed. Refresh the conversation to check.',
        acErrReadOnly: 'Blocked while session sandbox is read-only.',
        acErrUnavailable: 'This action is no longer available.',
        acErrInvalidSel: 'Selected actions contain conflicting or unavailable items. Review your selection.',
        acErrNotRoot: 'Only an active top-level session can run this action.',
        acErrAccess: 'Owner access is required to run this action.',
        gSw: 'Switch Desk',
        gCur: 'Current Desk',
        gMng: 'Manage',
        shiftTip: 'Start a clean chat for "{name}" and hand over active tasks',
        hdrTriage: 'Triage {n}',
        hdrTriageTip: 'Open pending decisions and desk status ({n})',
        bkLbl: 'Back to {name}',
        bkTip: 'Return to Chief of Staff desk: {name}',
        adoptLbl: 'Adopt',
        adoptTitle: 'Adopt this conversation into a desk',
        adoptOk: 'Adopted into "{name}".',
        lisPill: 'Listening ({n})',
        lisPending: '{n} pending',
        lisApprove: 'Approve',
        lisPause: 'Pause',
        lisResume: 'Resume',
        lisRemove: 'Remove',
        lisEmpty: 'No active event listeners.',
        mdCp: 'Copy',
        mdCpd: 'Copied',
        mdFn: 'Footnotes',
        nyTitle: 'Needs You',
        nySnoozed: 'Snoozed ({n})',
        nyKind_grant_request: 'Permission',
        nyKind_decision: 'Decision',
        nyKind_pr_action: 'PR',
        nyKind_fyi: 'FYI',
        nyRec: 'Recommended',
        nyUnlocks: 'Unlocks',
        nyApprove: 'Approve',
        nyReject: 'Reject',
        nyReply: 'Reply',
        nyReplyPh: 'Send reply to desk…',
        nySend: 'Send',
        nySnooze: 'Snooze',
        nySn1h: '1 hour',
        nySn4h: '4 hours',
        nySnTom: 'Tomorrow 9:00',
        nySn24h: '24 hours',
        nyUnsnooze: 'Wake',
        nyDismiss: 'Dismiss',
        evOpen: 'View all evidence',
        evReq: '{done}/{total} required',
        evCount: '{n} checks',
        evImg: '{n} shots',
        evPatch: '{n} patch',
        evBrief: '{n} brief',
        evPr: '{n} PR',
        evThumbAlt: 'Open screenshot',
        nyOpenBrief: 'Open brief',
        nyOpenPr: 'Open PR',
        nyOpenWork: 'Inspect',
        nyReviewDecide: 'Review & decide',
        nyReviewApprove: 'Review & approve',
        nyViewDetail: 'View details',
        nyMoreActions: 'More actions',
        nyOptionsCount: '{n} options',
        nyOptionsHeading: 'Choose an action',
        nyConfirmOpt: 'Confirm decision',
        nyNoteLabel: 'Note or reply (optional)',
        nyNotePh: 'Add a note for the desk or send a reply…',
        nyGrantNotePh: 'Optional note for approval or rejection…',
        nySendReply: 'Send reply',
        nyCancel: 'Cancel',
        nyClose: 'Close',
        nySnoozedTag: 'Snoozed',
        nyOk: 'Updated.',
      },
      zh: {
        wikiN: '{n} 篇文档',
        empR: '当前没有待处理或执行中的任务。',
        staleTask: '任务已变化，请刷新并核对目标',
        unShort: '{n} 待读',
        dkSyT: '将动态发给当前总控对话汇总，并清空提醒',
        dkDm: '标为已读',
        rDm: '忽略复盘',
        mDone: '标记完成',
        mStg: '移至阶段',
        mCanc: '取消任务',
        mAck: '标为已查看',
        mCp: '复制编号 ({id})',
        mDel: '删除任务',
        mRun: '立即执行',
        mBk: '返回',
        dlT: '删除任务 {id}？',
        dlH: '将永久删除该任务卡，已关联的会话记录会保留。',
        moreN: '展开其余 {n} 项',
        less: '收起',
        okDn: '已标记为完成。',
        okMv: '已移至「{stage}」。',
        okCn: '任务已取消。',
        okDlT: '任务已删除。',
        okRn: '已触发例行任务。',
        okCp: '已复制 {id}。',
        tv_cos_dispatch: '派发任务',
        tv_cos_overview: '读取席位态势',
        tv_cos_steer: '跟进任务',
        tv_cos_shift: '席位换班',
        tv_cos_wiki: '席位 Wiki',
        tv_cos_artifact: '送审决策稿',
        tv_cos_worker_inspect: '检查工作会话',
        tv_cos_desk_send: '跨席位发信',
        tv_cos_pr_watch: 'PR 盯梢',
        tvIn: '输入',
        tvOut: '输出',
        tvIns: '查看',
        tvStp: '已中止',
        tvRun: '执行中…',
        tvFind: '正在查找任务',
        tvFail: '失败 · 请展开查看',
        tvOk: '已完成',
        tvSent: '已发送',
        tvQueue: '已排队',
        tvInbox: '已入收件箱',
        tvWake: '已唤醒',
        tvDup: '未重复执行',
        tvIdle: '本来空闲',
        tvStop: '已中断',
        tvDis: '已派发',
        tvUnknown: '结果未知',
        opWk: '打开 Wiki',
        opDk: '打开席位',
        nt_radar_sync: '总控同步',
        nt_auto_relay: '后台协同唤醒',
        nt_shift_handoff: '总控交接班',
        nt_reply_only: '夜间整理',
        nt_loop_run: '定时循环',
        ntLoopReport: '只读分诊',
        ntLoopL2: 'L2 自动预查',
        ntOpenPlaybook: '查看剧本',
        ntCount: '{n} 项更新',
        ntAttn: '{n} 项待处理',
        ntClear: '在途任务已清空',
        ntEmpty: '席位上下文已同步',
        ntTurnDone: '已完成本轮执行',
        ntTurnFailed: '本轮执行异常',
        ntTurnBlocked: '本轮执行待处理',
        ntTurnCoord: '仅总控同步',
        ntTurnReady: '待复核',
        ntTurnInterrupted: '已中断',
        ntProj: '覆盖项目',
        ntNote: '交接备注',
        ntWiki: '席位 Wiki 索引',
        ntSrc: '来源',
        ntTier: '权限',
        ntMode: '模式',
        ntMore: '另有 {n} 项',
        ntOpenTask: '查看任务',
        ntOpenRt: '查看巡检',
        ntSrcPaseo: 'Paseo',
        ntSrcRouter: '事件路由',
        ntSrcDeskMail: '跨席位消息',
        ntTierL2: 'L2 受控派发',
        ntTierL3: 'L3 只读',
        rcHead: '本轮协同回执',
        rcCount: '{n} 项',
        rcSuccesses: '成功 {n} 项',
        rcRetried: '经 {n} 次重试',
        rc_dispatch: '已派发',
        rc_steer: '跟进指令已排队',
        rc_steer_interrupt: '已中断',
        rc_steer_steer: '已转向',
        rcSteerPureAbort: '仅中止当前回合',
        rcSteerAlreadyIdle: '已处于空闲',
        rc_artifact: '已送审决策稿',
        rc_shift: '已换班',
        rc_board: '看板变更',
        rcNewShift: '进入新班次',
        rcErr: '执行失败',
        rcStop: '已中止',
        rcRunning: '执行中…',
        rcLiveAttn: '待处理',
        rcLiveRun: '执行中',
        rcLiveReady: '待验收',
        rcLiveDone: '已完成',
        tvRaw: '原始 JSON',
        tvRawHide: '隐藏 JSON',
        rcTaskMissing: '任务暂不可用',
        rcArtifactMissing: '作品暂不可用',
        rcNow: '当前',
        rcUnknown: '当前状态未知',
        rcCheck: '请先查看工具详情再重试',
        rcStopUnconfirmed: '未确认中断',
        rcQueued: '新指令已排队',
        rcBoard_create: '已创建任务',
        rcBoard_bulk_create: '已批量创建任务',
        rcBoard_update: '已更新任务',
        rcBoard_bulk_update: '已批量更新任务',
        rcBoard_add_subtask: '已添加子任务',
        rcBoard_move: '已移动任务',
        rcBoard_delete: '已删除任务',
        rcBoard_run_routine: '已创建巡检任务',
        rcStartFailed: '已建任务，启动失败。请打开任务重试启动',
        rcStarted: '已建任务并启动',
        tvDeskMissing: '席位暂不可用',
        tvUnlinked: '未关联任务',
        tvStartup: '启动中',
        tvIdleState: '空闲',
        tvArchived: '已归档',
        tvCheckRaw: '请核对目标和权限，详情见原始输出',
        tvNotify: '完成后通知总控',
        tvInboxOnly: '仅写入收件箱',
        tvRequestWake: '请求唤醒一次',
        tvMail_handoff: '交接',
        tvMail_consult: '咨询',
        tvMail_reply: '回复',
        tvMail_escalation: '上报',
        tvMail_fyi: '知会',
        tvReason_reply_silent_inbox: '回复不唤醒席位',
        tvReason_hop_gt_1: '多次转发不唤醒席位',
        tvReason_kind_not_wakeable: '该类消息不唤醒席位',
        tvReason_caller_in_relay: '转达中不再唤醒其他席位',
        tvReason_desk_paused: '席位已暂停',
        tvReason_router_quiet: '静默模式',
        tvReason_pair_quota_exceeded: '已达唤醒次数上限',
        tvReason_no_active_session: '无活动会话',
        tvReason_wake_enqueue_failed: '唤醒请求未入队',
        tvReason_deduplicated: '重复消息，未再次投递',
        tvWiki_index: '查看索引',
        tvWiki_read: '阅读页面',
        tvWiki_ingest: '写入记录',
        tvWiki_lint_preview: '预览整理方案',
        tvWiki_apply_tidy_up: '应用整理方案',
        tvTask: '任务',
        tvProj: '项目 / 席位',
        tvCwd: '工作目录',
        tvWorker: 'Worker 会话',
        tvModel: '模型档位',
        tvWatch: '关注策略',
        tvWt: '工作树',
        acRole: '工作角色',
        acReadPaths: '计划读取',
        acWritePaths: '计划修改',
        acBase: '指定基线',
        qrLabel: '静默确认 · 无需回复',
        qrShow: '查看原文',
        qrHide: '收起',
        qrCopy: '复制',
        qrCopied: '已复制。',
        rfTitle: '工作回执',
        rfStreaming: '正在生成回执…',
        rfInvalid: '回执格式异常',
        rfEmpty: '回执内容为空',
        rfInvalidHint: '无法解析结构化回执，以下保留原始内容以便排查。',
        rfSt_done: '已完成',
        rfSt_review: '待审阅',
        rfSt_blocked: '已阻塞',
        rfSt_partial: '部分完成',
        rfSt_failed: '执行失败',
        rfMode_read_only: '只读',
        rfMode_edit_uncommitted: '未提交改动',
        rfMode_committed: '已本地提交',
        rfMode_pushed: '已推送',
        rfNext_none: '无需后续操作',
        rfNext_review_diff: '待审阅本地改动',
        rfNext_commit_push: '待确认提交或推送',
        rfNext_owner_decision: '等待决策拍板',
        rfNext_follow_up_dispatch: '建议继续派发跟进',
        rfChkPassAll: '检查 {pass}/{total} 通过',
        rfChkFail: '检查 {fail}/{total} 失败',
        rfChkMixed: '检查 {pass}/{total} 通过',
        rfChkSkipOnly: '检查 {skip} 项跳过',
        rfFilesOne: '1 个文件',
        rfFilesMany: '{n} 个文件',
        rfUnvOne: '1 项未验证',
        rfUnvMany: '{n} 项未验证',
        rfVerBlocked: '验证受阻',
        rfSecChecks: '验证检查',
        rfSecFiles: '改动文件',
        rfSecGit: '提交与推送',
        rfSecCommits: '提交记录',
        rfSecPush: '推送引用',
        rfSecUnverified: '未验证项',
        rfSecRecovery: '恢复点',
        rfSecNext: '下一步',
        rfChk_pass: '通过',
        rfChk_fail: '失败',
        rfChk_skip: '跳过',
        rfRawShow: '原始 JSON',
        rfRawHide: '收起 JSON',
        rfCopy: '复制 JSON',
        rfCopyRaw: '复制原文',
        rfCopied: '已复制回执 JSON。',
        rfShaCopied: '已复制 {sha}。',
        rfExpand: '展开回执明细',
        rfCollapse: '收起回执明细',
        dcTitle: '派发上下文',
        dcBindingOnly: '任务绑定',
        dcSharedOnly: '共享上下文',
        dcExpand: '展开派发上下文',
        dcCollapse: '收起派发上下文',
        dcGrant_read_only: '只读',
        dcGrant_edit_verify: '改写验证',
        dcGrant_edit_commit: '改写提交',
        dcGrant_edit_commit_push: '改写推送',
        dcCap_read: '读取',
        dcCap_edit: '编辑',
        dcCap_verify: '验证',
        dcCap_card_receipt: '任务回执',
        dcCap_git_commit: '本地提交',
        dcCap_git_push: '推送分支',
        dcCap_service_restart: '重启服务',
        dcWriteNone: '无写路径',
        dcWriteOne: '可写 1 处',
        dcWriteMany: '可写 {n} 处',
        dcWikiNotes: 'Wiki {w} · 笔记 {n}',
        dcWikiOneNote: 'Wiki {w} · 笔记 1',
        dcWikiPages: 'Wiki {w}',
        dcWikiWithNotes: 'Wiki · 笔记 {n}',
        dcWikiWithOneNote: 'Wiki · 笔记 1',
        dcWikiOnly: 'Wiki',
        dcNotesOne: '笔记 1',
        dcNotesMany: '笔记 {n}',
        dcSecTask: '任务',
        dcSecDesk: '席位',
        dcSecGrant: '授权',
        dcSecWrite: '写范围',
        dcSecRead: '可读范围',
        dcSecTarget: '目标阶段',
        dcSecInputs: '只读参考卡',
        dcSecWiki: '共享 Wiki',
        dcSecNotes: '近期笔记',
        dcSecNoteOut: '可写笔记',
        dcSecNotesDir: '笔记目录',
        dcSecExec: '执行环境',
        dcOpenWiki: '打开 Wiki',
        dcBranch: '分支 {name}',
        dcBaseRef: '基线 {ref}',
        dcRev: 'rev {rev}',
        dcRawShow: '原始文本',
        dcRawHide: '收起原文',
        dcCopy: '复制原文',
        dcCopied: '已复制派发上下文。',
        dcPathCopied: '已复制路径。',
        dcIdCopied: '已复制 {id}。',
        dcReadOnlyPaths: '仅只读（无写路径）',
        acSuggested: '建议档位',
        acTier_risk: '高风险或跨范围',
        acTier_unclear: '范围或验收条件不明确',
        acTier_local: '单文件局部改动，验证方式明确',
        acTier_control: '本次用主力档作对照',
        acPendingRecord: '工作会话已启动，派发记录待补齐，请勿重派。',
        acDispatchUnknown: '启动结果未知，请先核对任务和工作会话，勿重复派发。',
        acPrecondition: '未启动工作会话，请核对启动条件。',
        acReuseTask: '重试将复用已有任务 {id}',
        acRequested: '原请求',
        tvExecTarget: '执行环境',
        tvExecDegraded: '已降级本地',
        tvExecWarn: '执行告警',
        tvBrief: '派发简报',
        wtDefault: '主力',
        wtFast: '轻量',
        wtCustom: '自定义',
        wtWsDef: '全局默认',
        wtFallback: '未配置轻量档，已回退主力档',
        wtFbTag: '回退主力',
        wtSwitchTip: '切换 Worker 档位（主力 / 轻量）',
        tvTarget: '目标会话',
        tvBehavior: '模式',
        tvBh_followup: '排队',
        tvBh_steer: '转向',
        tvBh_interrupt: '立即中断',
        tvAbortState: '中止结果',
        tvAbortCancelled: '已中止当前回合',
        tvAbortIdle: '已处于空闲',
        tvMsg: '跟进指令',
        tvTitle: '标题',
        tvLinked: '关联任务',
        tvSummary: '摘要',
        tvOptions: '备选方案',
        tvDesk: '席位',
        tvRadar: '态势计数',
        tvWiki: '席位 Wiki',
        tvAction: '动作',
        tvPage: '页面路径',
        tvClaim: '记录内容',
        tvApplied: '整理结果',
        tvNewSess: '新班次会话',
        tvHandover: '交接在途任务',
        tvQueued: '携带排队消息',
        tvNote: '交接说明',
        tvPhase: '当前阶段',
        tvStats: '执行统计',
        tvState: '运行 / ACP 状态',
        tvEvents: '最近事件',
        tvToDesk: '目标席位',
        tvMailKind: '消息类型',
        tvSubject: '主题',
        tvDelivery: '投递方式',
        tvHop: '跳数',
        tvRefs: '关联引用',
        tvBody: '正文',
        tvStatFmt: '{turns} 轮 · {tools} 次工具 · {msgs} 条回复',
        tvApplyFmt: '已应用 {applied} 条 · 跳过 {rejected} 条',
        acHeading: '总控执行提案',
        adVerify: '正在核对目标',
        adWaitDesk: '总控待确认',
        adChanged: '目标有变化，请核对后再执行',
        adRefresh: '重新核对',
        adForbidden: '无权访问',
        adUnavailable: '服务不可用',
        adMissing: '未找到目标',
        adStageMissing: '项目中未找到该阶段，请核对目标阶段',
        adDeskMissing: '原总控不可用',
        adConflict: '引用不一致，请检查提案',
        adHint: '未核实',
        adFirst: '提案时：{value}',
        adNow: '现在：{value}',
        adRelated: '关联对象',
        adIntent: '提案内容',
        adAlias: '别名',
        adRefs: '原始引用',
        adTotals: '已执行 {done} · 已跳过 {skipped}',
        adTask: '任务',
        adWorker: '工作会话',
        adDesk: '总控',
        adSchedule: '日程',
        adLoop: '循环',
        adWaitStage: '目标阶段待确认',
        adAlready: '已在「{value}」',
        adNewTask: '将创建任务',
        adWaitProject: '项目待确认',
        adWaitWorkspace: '工作区待确认',
        adConflictDir: '同目录已有工作会话',
        adForce: '强制跳过未完成的依赖',
        adDuplicate: '允许重复派发',
        adWatchDefault: '完成通知跟随席位设置',
        adP_urgent: '紧急',
        adP_high: '高优先级',
        adP_medium: '中优先级',
        adP_low: '低优先级',
        adP_none: '无优先级',
        adAndSend: '中断后再发送消息',
        adAuto: '自动启动工作会话',
        adNoAuto: '只创建任务',
        adNewSession: '新会话',
        adWithNote: '含交接说明',
        adS_in_review: '审阅中',
        adS_idle: '空闲中',
        adS_running: '运行中',
        adS_needs_attention: '待处理',
        adS_archived: '已归档',
        adUnknown: '当前状态未知',
        adOn: '已启用',
        adOff: '已暂停',
        adCreate: '新增',
        adUpdate: '更新',
        adSyncLoop: '同步影响关联循环',
        adSyncSchedule: '同步影响关联日程',
        adRemoveSchedule: '同时移除关联日程',
        adRemovedSchedule: '关联日程已删除',
        adKeptSchedule: '关联日程未删除',
        adKeep: '保留执行手册',
        adKept: '已保留执行手册',
        adNext: '下次：{value}',
        adEvery: '每 {value} 秒',
        adAfter: '{value} 秒后',
        adDaily: '每天 {value}',
        adWeekly: '每周 {value}',
        adSuccess: '已完成',
        adO_dispatched: '已派发',
        adO_already_dispatched: '此前已派发',
        adO_closed: '任务此前已结束',
        adO_already_at_target: '原已在目标阶段',
        adO_stage_changed: '已改阶段',
        adO_task_created: '已建任务',
        adO_start_failed: '已建任务，启动失败，请打开任务后启动',
        adO_started: '已建任务并启动',
        adO_available: '可查看',
        adO_idle: '原已空闲',
        adO_interrupted: '已中断',
        adO_sent: '已发送消息',
        adO_not_sent: '消息未发送',
        adO_shifted: '已交接至新会话',
        adO_created: '已新增',
        adO_updated: '已更新',
        adO_enabled: '已启用',
        adO_paused: '已暂停',
        adO_deleted: '已删除循环',
        adO_commented: '已发布评论',
        adO_approved: '已批准 PR',
        adO_merged: '已合入 PR',
        adO_already_merged: 'PR 已合入',
        adO_skipped: '已跳过',
        adO_failed: '执行失败，请核对目标后重试',
        adPr: 'Pull Request',
        adPrWriteUnavailable: '请先启用 dsh-github-panel 写操作开关再执行。',
        adPrAccountMismatch: '当前 gh 登录账号与预期账号不符，已拒绝写入。',
        adPrStale: 'PR 已关闭或提交已变化，请刷新核对后再试。',
        adPrDraft: 'Draft PR 不可合入。',
        adPrConflict: 'PR 存在合并冲突，不可合入。',
        adPrCiFailing: 'PR 存在失败的 CI 检查，不可合入。',
        adPrUnknown: 'PR 写入结果未知，请先前往 GitHub 核对再决定是否重试。',
        adRoutine: '巡检模板',
        adArtifact: '作品',
        adReviewed: '已核对变更',
        adSession: '目标会话',
        adViewTask: '看任务',
        adViewSession: '看会话',
        adCurrent: '当前',
        adNotRecorded: '未记录',
        adGroup: '第 {n} 组',
        adMinute: '每分钟',
        adMinutes: '每 {value} 分钟',
        adHours: '每 {value} 小时',
        adHourly: '每小时',
        adSessionCode: '工作会话 {value}',
        adWithoutNote: '未附交接说明',
        acItems: '{n} 项操作',
        acProg: '{done}/{total}',
        acOp_dispatch: '派发',
        acOp_dispatch_read_only: '只读核查',
        acOp_dispatch_edit_commit: '本地提交',
        acOp_dispatch_edit_commit_push: '提交并推送',
        acOp_dispatch_edit_commit_push_branch: '提交并推送→{branch}',
        acLinkedTask: '关联任务',
        acGrantLabel: '授权档位',
        acGrant_read_only: '只读调研',
        acGrant_edit_verify: '改动 + 验证',
        acGrant_edit_commit: '改动 + 本地提交',
        acGrant_edit_commit_push: '改动 + 提交 + 推送',
        acOp_mark_done: '标完成',
        acOp_set_stage: '改阶段',
        acOp_steer: '跟进',
        acOp_steer_followup: '追问',
        acOp_steer_steer: '转向',
        acOp_steer_interrupt: '立即中断',
        acSteerPureAbort: '中止当前回合',
        acKeepQueue: '保留待发消息，后续可能继续运行。',
        acClearQueue: '中止并清除 {n} 条待发消息',
        acCleared: '已清除 {n} 条待发消息',
        acQueueUnknown: '尚未查到待发消息，清除前请刷新。',
        acQueueLocked: '当前无法清除 {n} 条待发消息。',
        acStopUnavailable: '暂时无法中止本轮，请刷新核对。',
        acSendOnly: '仅补发',
        acSendFailed: '消息未发出，重试只会补发消息。',
        acSendUnknown: '发送结果未知，请先查看工作会话。',
        acStopUnknown: '中止结果未知，请先查看工作会话。',
        acOp_shift: '换班',
        acOp_run_routine: '运行巡检',
        acOp_open_artifact: '查看作品',
        acOp_upsert_schedule: '定时任务',
        acOp_toggle_schedule: '启停日程',
        acOp_upsert_loop: '定时循环',
        acOp_toggle_loop: '启停循环',
        acOp_delete_loop: '删除循环',
        acOp_pr_comment: '评论 PR',
        acOp_pr_approve: '批准 PR',
        acOp_pr_merge: '合入 PR',
        acOp_pr_fix_ci: '派修 CI',
        acPrConfirmApprove: '确认批准',
        acPrConfirmMerge: '确认合入',
        acPrSingleOnly: '高危写操作需单项显式确认，不参与一键批量执行。',
        acPrAccount: 'GitHub 账号',
        acPrBranch: '分支流向',
        acPrSha: '当前提交 SHA',
        acPrMethod: '合入方式',
        acPrBody: '评论 / 审阅正文',
        acPrRepo: '仓库',
        nyPrQuickT: '主人 PR 操作（L3 审批）',
        nyPrFixCi: '一键派修 CI',
        nyPrComment: '评论',
        nyPrApprove: '批准',
        nyPrMerge: '合入',
        nyPrResumeWatch: '恢复盯梢',
        nyPrConfirmBtn: '确认并执行',
        nyPrCancelAct: '取消操作',
        nyPrBodyPh: '填写 PR 评论或审阅附言…',
        nyPrWriteDisabled: '需启用 dsh-github-panel 写操作后方可执行评论、批准或合入。',
        nyPrHeadMissing: '缺少实时 head SHA，请先刷新 PR 盯梢后再批准或合入。',
        nyPrActionOk: 'PR 操作已执行。',
        nyPrWatchResumed: 'PR 盯梢已恢复。',
        nyPrConfirmSummary: '执行前请核对目标仓库、最新提交 SHA 与当前 gh 登录账号。',
        acLoopReport: '只读分诊',
        acLoopL2: 'L2 自动',
        acSchPause: '暂停',
        acSchResume: '启用',
        acRunOne: '执行',
        acRetry: '重试',
        acDismiss: '暂不',
        acExecOne: '一键执行',
        acExecAll: '全部执行',
        acExecSel: '执行已选 {n} 项',
        acRetrySel: '重试已选 {n} 项',
        acRunRem: '继续执行 ({n})',
        acRec: '推荐',
        acGroupSingle: '单选',
        acGroupNamed: '单选 · {group}',
        acSuperseded: '同组已执行',
        acSelCount: '已选 {sel}/{total}',
        acSelRec: '仅推荐',
        acSelAll: '全选',
        acSelClear: '清空',
        acExpShow: '展开详情',
        acExpHide: '收起详情',
        acExpReason: '推荐理由',
        acExpProj: '目标项目',
        acExpTask: '关联任务',
        acExpWt: '工作树',
        acExpWtIso: '独立工作树',
        acExpWtMain: '主工作区',
        acExpAutoBranch: '自动分支（{prefix}*）',
        acExpAutoBranchDef: '自动分支',
        acExpBaseRef: '基线 {ref}',
        acExpModel: 'Worker 模型',
        acExpEngine: '执行引擎',
        acExpAcpMode: 'ACP 模式',
        tvEngines: '可用引擎',
        tvEngine: '执行引擎',
        tvAcpMode: 'ACP 模式',
        tvAcpDegraded: '已降级 DSH',
        tvAcpPending: '{n} 项待确认',
        acExpCfgFast: '前往席位设置',
        acExpSkills: '技能',
        acExpInherited: '继承席位',
        acExpFlags: '附加选项',
        acExpDesc: '任务说明',
        acExpPrompt: '执行指令',
        acExpCron: '调度周期',
        acExpTz: '时区',
        acExpActive: '状态',
        acExpAllowed: '允许项目',
        acExpMaxDisp: '单次派发上限',
        acExpReqWt: '强制 Worktree',
        acExpPlaybook: '循环剧本',
        acExpYes: '是',
        acExpNo: '否',
        acWorking: '执行中…',
        acRunningProg: '执行中 {done}/{total}',
        acRunningBtn: '执行中 ({done}/{total})…',
        acQueued: '排队中',
        acPreparing: '正在整理提案…',
        acParsed: '已解析 {n} 项',
        acStreamHint: '生成完成并核对目标后可执行',
        acScope: '直接在目标席位执行，无需等待模型回复',
        acDismissed: '已暂不执行',
        acDone: '已全部执行完成',
        acPartial: '已完成 {done}/{total} 项',
        acFailed: '执行失败',
        acErrTransport: '执行结果尚未确认，请先查询再重试。',
        acCheck: '查询这次执行结果',
        acChecking: '查询中…',
        acUnchecked: '结果仍未知，请勿重复执行。',
        acNotRun: '未执行',
        acRan: '已执行',
        acCheckDismiss: '尚未确认是否已忽略，请刷新会话核对。',
        acErrReadOnly: '当前会话处于只读沙箱模式，无法执行。',
        acErrUnavailable: '该操作当前不可用或已失效。',
        acErrInvalidSel: '所选操作包含互斥冲突或已失效项，请重新选择。',
        acErrNotRoot: '仅活跃主会话支持执行该卡片。',
        acErrAccess: '需要所有者权限才能执行该操作。',
        gSw: '切换席位',
        gCur: '当前席位',
        gMng: '席位管理',
        shiftTip: '为「{name}」开启新会话并交接在途任务',
        hdrTriage: '待拍板 {n}',
        hdrTriageTip: '展开待拍板与席位态势抽屉（{n} 项）',
        bkLbl: '返回 {name}',
        bkTip: '返回总控席位：{name}',
        adoptLbl: '归入总控',
        adoptTitle: '将当前会话纳管到总控席位',
        adoptOk: '已归入「{name}」。',
        lisPill: '监听中 ({n})',
        lisPending: '{n} 待批',
        lisApprove: '批准',
        lisPause: '暂停',
        lisResume: '恢复',
        lisRemove: '移除',
        lisEmpty: '暂无监听项。',
        mdCp: '复制',
        mdCpd: '已复制',
        mdFn: '脚注',
        nyTitle: '待你拍板',
        nySnoozed: '已延后 ({n})',
        nyKind_grant_request: '权限审批',
        nyKind_decision: '决策',
        nyKind_pr_action: 'PR',
        nyKind_fyi: '知会',
        nyRec: '推荐',
        nyUnlocks: '批准后开放',
        nyApprove: '批准',
        nyReject: '驳回',
        nyReply: '回复',
        nyReplyPh: '输入回复发回总控…',
        nySend: '发送',
        nySnooze: '延后',
        nySn1h: '1 小时',
        nySn4h: '4 小时',
        nySnTom: '明早 9:00',
        nySn24h: '24 小时',
        nyUnsnooze: '恢复',
        nyDismiss: '忽略',
        evOpen: '查看全部证据',
        evReq: '{done}/{total} 必需证据',
        evCount: '{n} 项证据',
        evImg: '{n} 截图',
        evPatch: '{n} 补丁',
        evBrief: '{n} 简报',
        evPr: '{n} PR',
        evThumbAlt: '查看截图',
        nyOpenBrief: '查看简报',
        nyOpenPr: '打开 PR',
        nyOpenWork: '查看会话',
        nyReviewDecide: '查看并拍板',
        nyReviewApprove: '查看并审批',
        nyViewDetail: '查看详情',
        nyMoreActions: '更多操作',
        nyOptionsCount: '{n} 个选项',
        nyOptionsHeading: '选择拍板方案',
        nyConfirmOpt: '确认拍板',
        nyNoteLabel: '补充说明或回复（可选）',
        nyNotePh: '可附一句补充说明，或直接回复总控…',
        nyGrantNotePh: '可选：填写批准或驳回备注…',
        nySendReply: '发送回复',
        nyCancel: '取消',
        nyClose: '关闭',
        nySnoozedTag: '已延后',
        nyOk: '已处理。',
      },
    }

    const cleanStr = (v, max = 240) => {
      if (typeof v !== 'string') return ''
      const s = v.replace(/\s+/g, ' ').trim()
      return s.length > max ? `${s.slice(0, Math.max(1, max - 1))}…` : s
    }

    const cleanRawStr = (v, max = 240) => {
      if (typeof v !== 'string') return ''
      const s = v.trim()
      return s ? s.slice(0, max) : ''
    }

    const shortSid = sid => (typeof sid === 'string' && sid.length > 16 ? `${sid.slice(0, 8)}…${sid.slice(-4)}` : String(sid || ''))

    const extractContentText = content => {
      if (typeof content === 'string') return content
      if (!Array.isArray(content)) return ''
      return content
        .filter(c => c && typeof c === 'object' && c.type === 'text' && typeof c.text === 'string')
        .map(c => c.text)
        .join('\n')
    }

    const parseBulletItem = (rawLine, section) => {
      const line = rawLine.replace(/^\s*-\s+/, '').trim()
      if (!line) return null
      const sessMatch = /\(?session=([^\s)]+)\)?/i.exec(line)
      const sessionId = sessMatch ? sessMatch[1] : ''
      const withoutSess = sessMatch ? line.replace(sessMatch[0], '').trim() : line

      const attnM = /^\[NEEDS_ATTENTION\]\s+(\S+)(?:\s+\([^)]+\))?\s+"([^"]*)"(.*)$/.exec(withoutSess)
      if (attnM) {
        const reasonM = /\breason=([^\s]+)/.exec(attnM[3] || '')
        const reason = reasonM ? reasonM[1] : 'blocked'
        return {
          status: reason === 'error' ? 'error' : 'warning',
          identifier: attnM[1],
          title: attnM[2] || attnM[1],
          detail: reason,
          sessionId,
          kind: 'needs_attention',
          section,
        }
      }

      const runM = /^\[RUNNING\]\s+(\S+)(?:\s+\([^)]+\))?\s+"([^"]*)"/.exec(withoutSess)
      if (runM) {
        return {
          status: 'ongoing',
          identifier: runM[1],
          title: runM[2] || runM[1],
          detail: 'running',
          sessionId,
          kind: 'running',
          section,
        }
      }

      const readyM = /^\[READY:([^\]]+)\]\s+(\S+)(?:\s+\([^)]+\))?\s+"([^"]*)"/.exec(withoutSess)
      if (readyM) {
        return {
          status: 'done',
          identifier: readyM[2],
          title: readyM[3] || readyM[2],
          detail: 'ready',
          sessionId,
          kind: 'ready',
          section,
        }
      }

      const rtM = /^\[ROUTINE_DUE\]\s+(\S+)\s+"([^"]*)"/.exec(withoutSess)
      if (rtM) {
        return {
          status: 'warning',
          identifier: rtM[1],
          title: rtM[2] || rtM[1],
          detail: 'routine_due',
          sessionId: '',
          kind: 'routine_due',
          section,
        }
      }

      const revM = /^\[AWAITING_REVIEW\]\s+(\S+)\s+"([^"]*)"(?:\s+stage=([^\s(]+))?/.exec(withoutSess)
      if (revM) {
        return {
          status: 'done',
          identifier: revM[1],
          title: revM[2] || revM[1],
          detail: revM[3] || 'Review',
          sessionId,
          kind: 'awaiting_review',
          section,
        }
      }

      const idleM = /^\[NO_SESSION\]\s+(\S+)\s+"([^"]*)"(?:\s+stage=([^\s(]+))?/.exec(withoutSess)
      if (idleM) {
        return {
          status: 'idle',
          identifier: idleM[1],
          title: idleM[2] || idleM[1],
          detail: idleM[3] || '',
          sessionId: '',
          kind: 'no_session',
          section,
        }
      }

      const retroM = /^\[RETRO_CANDIDATE\]\s+(\S+)\s+(.+)$/.exec(withoutSess)
      if (retroM) {
        return {
          status: 'idle',
          identifier: retroM[1],
          title: retroM[2].trim(),
          detail: 'retro_candidate',
          sessionId,
          kind: 'retro_candidate',
          section,
        }
      }

      const inboxTagM = /^\[([a-z0-9_]+)[:/]([^\]]+)\]\s+(\S+?)[:]?\s+(.+)$/i.exec(withoutSess)
      if (inboxTagM) {
        const tagKind = inboxTagM[1].toLowerCase()
        const ident = inboxTagM[3]
        const summary = inboxTagM[4].trim()
        const st = tagKind === 'needs_attention'
          ? (/error/i.test(summary) ? 'error' : 'warning')
          : (tagKind === 'routine_due' ? 'warning' : (tagKind === 'turn_ready' ? 'done' : 'idle'))
        return {
          status: st,
          identifier: ident,
          title: summary,
          detail: tagKind,
          sessionId,
          kind: tagKind,
          section,
        }
      }

      if (section === 'retro-candidates') {
        const retroShort = /^(\S+)\s+\(([^)]+)\)/.exec(withoutSess)
        if (retroShort) {
          return {
            status: 'idle',
            identifier: retroShort[1],
            title: retroShort[1],
            detail: retroShort[2],
            sessionId,
            kind: 'retro_candidate',
            section,
          }
        }
      }

      const relayIdent = /^([A-Z][A-Z0-9_-]*-\d+)\b(.*)$/.exec(withoutSess)
      const isAttn = /needs attention|blocked|error|failed/i.test(withoutSess)
      const isDone = /finished|ready|completed/i.test(withoutSess)
      return {
        status: /error|failed/i.test(withoutSess) ? 'error' : (isAttn ? 'warning' : (isDone ? 'done' : 'idle')),
        identifier: relayIdent ? relayIdent[1] : '',
        title: relayIdent ? (relayIdent[2].replace(/^[\s:：-]+/, '').trim() || relayIdent[1]) : withoutSess,
        detail: isAttn ? 'needs_attention' : (isDone ? 'turn_ready' : ''),
        sessionId,
        kind: isAttn ? 'needs_attention' : (isDone ? 'turn_ready' : 'state_change'),
        section,
      }
    }

    function parseCosContextNotice(data) {
      if (!data || typeof data !== 'object') return null
      const source = data.source && typeof data.source === 'object' ? data.source : null
      const sourceKind = typeof source?.kind === 'string' ? source.kind : ''
      if (!COS_SOURCE_KINDS.has(sourceKind)) return null

      const rawText = extractContentText(data.content).trim()
      const sourceSummary = typeof source?.summary === 'string' ? source.summary.trim() : ''
      let kind = 'radar_sync'
      if (sourceKind === 'chief-of-staff-reply-only') kind = 'reply_only'
      else if (sourceKind === 'chief-of-staff-auto-relay' || rawText.startsWith('[Chief of Staff Background Relay:')) kind = 'auto_relay'
      else if (rawText.startsWith('[Chief of Staff Shift Handoff:') || /shift\s+(?:handoff|kickoff)/i.test(sourceSummary)) kind = 'shift_handoff'

      let deskId = ''
      let deskName = ''
      let loopMode = ''
      let loopPlaybookPath = ''
      const xmlDesk = /<chief-of-staff-context\s+desk="([^"]+)"/.exec(rawText)
      if (xmlDesk) deskId = xmlDesk[1]
      const loopTag = /<chief-of-staff-loop\s+desk="([^"]+)"\s+loop="([^"]+)"\s+mode="([^"]+)"/.exec(rawText)
      if (loopTag) {
        if (!deskId) deskId = loopTag[1]
        kind = 'loop_run'
        loopMode = loopTag[3]
      }
      const headM = /^\[Chief of Staff (?:Shift Handoff|Background Relay):\s*(.+?)\s*\(([^)]+)\)\]/.exec(rawText)
      if (headM) {
        deskName = headM[1].trim()
        deskId = headM[2].trim()
      }

      let scopedProjects = ''
      let wikiIndex = ''
      let handoffNote = ''
      let allClear = false
      let relaySource = ''
      let authTier = ''
      const items = []
      const seenKeys = new Set()
      const pushItem = it => {
        if (!it) return
        const k = `${it.kind}:${it.identifier}:${it.sessionId}:${it.title}`
        if (seenKeys.has(k)) return
        seenKeys.add(k)
        items.push(it)
      }

      const lines = rawText.split(/\r?\n/)
      let curSection = ''
      let inFence = false
      let curMail = null
      let curExt = null
      const flushMail = () => {
        if (!curMail) return
        pushItem({
          status: curMail.mailKind === 'escalation' ? 'warning' : 'done',
          identifier: curMail.from || curMail.mailId || 'mail',
          title: curMail.subject || curMail.mailKind || 'Desk Mail',
          detail: curMail.mailKind || 'desk_mail',
          sessionId: '',
          kind: 'desk_mail',
          section: 'cos-desk-mail',
        })
        curMail = null
      }
      const flushExt = () => {
        if (!curExt) return
        const evType = curExt.eventType || ''
        const status = /failed|error/i.test(evType)
          ? 'error'
          : (/attention|warn/i.test(evType) ? 'warning' : 'done')
        pushItem({
          status,
          identifier: curExt.trigger || curExt.projectSlug || curExt.source || curExt.eventId || 'event',
          title: curExt.subject || evType || curExt.source || 'External Event',
          detail: evType || curExt.source || '',
          sessionId: '',
          kind: curExt.source === 'paseo-hub' ? 'paseo_event' : 'router_event',
          section: curExt.section || 'cos-external-event',
        })
        curExt = null
      }
      for (const rawLine of lines) {
        const line = rawLine.trim()
        if (!line || line.startsWith('<chief-of-staff-context') || line === '</chief-of-staff-context>' || line.startsWith('<chief-of-staff-loop') || line === '</chief-of-staff-loop>') continue
        if (line.startsWith('~~~')) {
          if (!inFence) {
            inFence = true
            curSection = line.replace(/^~~~+\S*\s*/, '').trim()
          } else {
            flushMail()
            flushExt()
            inFence = false
            curSection = ''
          }
          continue
        }
        if (inFence) {
          if (/All tracked active tasks and due routines in this desk are currently clear/i.test(line)) {
            allClear = true
            continue
          }
          if (curSection === 'wiki-index-preview') continue
          if (curSection === 'cos-loop-playbook') {
            const pbHdr = /^loopId=(\S+)\s+path=wiki\/(\S+)\s+mode=(\S+)/i.exec(line)
            if (pbHdr) {
              if (!loopPlaybookPath) loopPlaybookPath = pbHdr[2]
              if (!loopMode) loopMode = pbHdr[3]
              pushItem({
                status: pbHdr[3] === 'autonomy_l2' ? 'warning' : 'done',
                identifier: pbHdr[1],
                title: `wiki/${pbHdr[2]}`,
                detail: pbHdr[3],
                sessionId: '',
                kind: 'loop_playbook',
                playbookPath: pbHdr[2],
                section: 'cos-loop-playbook',
              })
            }
            continue
          }
          if (curSection === 'cos-desk-mail') {
            if (line === '---') {
              flushMail()
              continue
            }
            const hdr = /^mailId=(\S+)\s+from=(.+?)\s+kind=([a-z0-9_]+)/i.exec(line)
            if (hdr) {
              flushMail()
              curMail = { mailId: hdr[1], from: hdr[2].trim(), mailKind: hdr[3].toLowerCase(), subject: '' }
            } else if (curMail && line.startsWith('subject:')) {
              curMail.subject = line.slice('subject:'.length).trim()
            }
            continue
          }
          if (curSection === 'cos-paseo-event' || curSection === 'cos-router-event' || curSection === 'cos-external-event') {
            const evHdr = /^eventId=(\S+)\s+source=(\S+)/i.exec(line)
            if (evHdr) {
              flushExt()
              const typeM = /\btype=(\S+)/i.exec(line)
              const slugM = /\bprojectSlug=(\S+)/i.exec(line)
              const trigM = /\btrigger=(\S+)/i.exec(line)
              curExt = {
                eventId: evHdr[1],
                source: evHdr[2],
                eventType: typeM ? typeM[1] : '',
                projectSlug: slugM ? slugM[1] : '',
                trigger: trigM ? trigM[1] : '',
                subject: '',
                section: curSection,
              }
              if (!relaySource) relaySource = curExt.source
            } else if (curExt && line.startsWith('subject:')) {
              curExt.subject = line.slice('subject:'.length).trim()
            }
            continue
          }
          if (line.startsWith('- ')) pushItem(parseBulletItem(line, curSection))
          continue
        }
        const extSrcM = /^Incoming external desk event from\s+(\S+)\s+\(/i.exec(line)
        if (extSrcM) {
          relaySource = extSrcM[1]
          continue
        }
        if (/^Incoming cross-desk\s+/i.test(line)) {
          relaySource = 'desk_mail'
          continue
        }
        if (line.startsWith('[Authorization: L2 Scoped Dispatch]')) {
          authTier = 'L2'
          continue
        }
        if (line.startsWith('[Authorization: L3 Read-only]') || line.startsWith('Tools that dispatch workers or mutate files are blocked in this single read-only relay turn.')) {
          if (!authTier) authTier = 'L3'
          continue
        }
        if (line.startsWith('Scoped projects:')) {
          scopedProjects = line.slice('Scoped projects:'.length).trim()
        } else if (line.startsWith('Standalone domain workspace:')) {
          scopedProjects = line.slice('Standalone domain workspace:'.length).trim()
        } else if (line.startsWith('Wiki index:')) {
          wikiIndex = line.slice('Wiki index:'.length).trim()
        } else if (line.startsWith('Shift handoff note:')) {
          handoffNote = line.slice('Shift handoff note:'.length).trim()
        } else if (line.startsWith('- ')) {
          pushItem(parseBulletItem(line, kind))
        }
      }
      flushMail()
      flushExt()

      return {
        kind,
        deskId,
        deskName,
        sourceSummary,
        relaySource,
        authTier,
        scopedProjects,
        wikiIndex,
        handoffNote,
        allClear,
        loopMode,
        loopPlaybookPath,
        items,
        rawText,
      }
    }

    const normalizeToolName = raw => {
      if (typeof raw !== 'string') return ''
      const s = raw.trim()
      if (RECEIPT_TOOLS.has(s)) return s
      const tail = s.split(/[.:/]|__/).pop() || ''
      return RECEIPT_TOOLS.has(tail) ? tail : ''
    }

    const parseBlockArgs = block => {
      const raw = block?.kind === 'tool-result' ? (block.call?.argsRaw ?? block.args?.raw) : (block?.argsRaw ?? block?.args?.raw)
      if (typeof raw === 'string' && raw.trim()) {
        try { const p = JSON.parse(raw); if (p && typeof p === 'object' && !Array.isArray(p)) return p } catch {}
      }
      if (typeof block?.args?.parsed === 'function') {
        try { const p = block.args.parsed(); if (p && typeof p === 'object' && !Array.isArray(p)) return p } catch {}
      }
      return {}
    }

    const isArtifactId = value => typeof value === 'string' && /^[\w-]{1,160}$/.test(value)
    const looksLikeIdent = s => typeof s === 'string' && /^[A-Z][A-Z0-9_]{1,11}-\d+$/i.test(s.trim())
    const receiptTitle = raw => typeof raw === 'string' && !/(?:^|\s)(?:~?\/|\w:[\\/])|[\r\n]/.test(raw) ? cleanStr(raw, 160) : ''

    const resultDisplay = (raw, kind, id) => (
      raw?.v === 1 && raw.kind === kind && (!id || !raw.id || id === raw.id) ? raw : null
    )

    const taskSnapshot = (p, args, linked = false) => {
      const task = p?.task
      const ref = String((linked ? p?.linkedTask : task?.id || p?.taskId || p?.dispatch?.taskId) || args.taskId || '')
      const taskId = looksLikeIdent(ref) ? '' : ref
      const worker = resultDisplay(p?.display, 'worker', p?.sessionId)
      const display = resultDisplay(linked || worker ? p?.related : p?.display, 'task', taskId)
      const identifier = display?.identifier || (!linked && (task?.identifier || p?.identifier || p?.dispatch?.identifier || args.identifier))
      return {
        taskId,
        identifier: looksLikeIdent(identifier) ? identifier.trim() : looksLikeIdent(ref) ? ref : '',
        title: receiptTitle(display?.title || (!linked && (task?.title || p?.title || p?.dispatch?.title || worker?.title || args.title))),
        projectId: cleanStr(display?.projectId || task?.projectId || p?.dispatch?.projectId || (!linked && (p?.projectId || args.projectId))),
        projectName: cleanStr(display?.projectName, 100),
        statusId: cleanStr(display?.statusId || task?.statusId),
        stage: cleanStr(display?.stageName || task?.stage || (!linked && p?.stage), 100),
      }
    }

    const pathList = value => Array.isArray(value) ? value.filter(p => typeof p === 'string' && p.trim()).join('\n') : ''
    const isInterrupt = it => it.op === 'steer' && it.behavior === 'interrupt'
    const unknownResult = res => isUnknownActionResult(res)
    const retryBlocked = res => unknownResult(res)
    const resendOnly = res => res?.sendStatus === 'failed' && !unknownResult(res)
    const successfulReceipt = r => r.status === 'ok' && !r.startFailed && !r.bookkeepingPending && !unknownResult(r)
      && (r.kind !== 'steer' || r.behavior !== 'interrupt' || r.cancelled || r.alreadyIdle)

    const normMatchTitle = raw => (typeof raw === 'string' ? raw.trim().toLowerCase().replace(/\s+/g, ' ') : '')
    const sameId = (x, y) => Boolean(x && y && x === y)
    const extractReceiptErrorText = (payload, block, text) => {
      const raw = [payload?.message, payload?.error, block?.error?.message, text].find(v => typeof v === 'string' && v.trim()) || ''
      if (!raw) return ''
      const cut = raw.trim().split(/\r?\nReceived arguments:\r?\n/)[0]
      return cleanStr(cut.replace(/^(?:Error:\s*)+/i, '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim(), 240)
    }
    const sameReceiptTarget = (prev, next) => {
      const a = prev.item
      const b = next.item
      if (a.kind !== b.kind || (a.deskId && b.deskId && a.deskId !== b.deskId)) return false
      if (a.kind === 'board' && a.action !== b.action) return false
      if (a.kind === 'shift') return true
      if (a.kind === 'artifact') return sameId(a.artifactId, b.artifactId) || sameId(prev.matchTitle, next.matchTitle)
      if (a.kind === 'steer' && sameId(a.sessionId, b.sessionId)) return true
      return sameId(a.taskId, b.taskId)
        || sameId(a.identifier?.toLowerCase(), b.identifier?.toLowerCase())
        || (a.kind === 'dispatch' && sameId(prev.idempotencyKey, next.idempotencyKey))
        || sameId(prev.matchTitle, next.matchTitle)
    }
    const withRetryMeta = (item, retriedCount, retriedError) => (
      retriedCount > 0 ? { ...item, retriedCount, ...(retriedError ? { retriedError } : {}) } : item
    )

    function collectTurnCosReceipts(snapshot, turn, isCosSession = false, extractToolTextFn = null) {
      const turnNum = typeof turn === 'number' ? turn : turn?.turn
      if (!snapshot || typeof turnNum !== 'number') return EMPTY_ARR
      const keys = snapshot.locations?.getTurn?.(turnNum)
      if (!Array.isArray(keys) || keys.length === 0) return EMPTY_ARR

      const seenCallIds = new Set()
      const rawList = []
      const pushReceipt = (item, matchTitle = '', idempotencyKey = '') => {
        rawList.push({ item, matchTitle: normMatchTitle(matchTitle), idempotencyKey })
      }

      const visit = (block, depth) => {
        if (!block || typeof block !== 'object' || depth > MAX_SUBCALL_DEPTH) return
        const callId = typeof block.callId === 'string' ? block.callId : ''
        if (callId) {
          if (seenCallIds.has(callId)) return
          seenCallIds.add(callId)
        }

        const tool = normalizeToolName(block.name || block.call?.name || '')
        if (tool && (tool !== 'board_write' || isCosSession)) {
          const args = parseBlockArgs(block)
          const settled = block.kind === 'tool-result'
          const interrupted = settled && block.error?.code === 'interrupted'
          const text = settled && extractToolTextFn ? extractToolTextFn(block) : ''
          let payload = null
          if (text) {
            try {
              const p = JSON.parse(text)
              if (p && typeof p === 'object') payload = p
            } catch {}
          }
          const isError = settled && !interrupted && (block.isError === true || payload?.ok === false)
          const status = !settled ? 'running' : (interrupted ? 'stopped' : (isError ? 'error' : 'ok'))
          const deskId = String(payload?.deskId || payload?.desk?.id || args.deskId || '')
          const error = status === 'error' ? extractReceiptErrorText(payload, block, text) : ''
          const base = { callId, status, deskId, ...(error ? { error } : {}) }

          if (tool === 'board_write') {
            const action = cleanStr(args.action)
            if (BOARD_MUTATING_ACTIONS.has(action)) {
              const result = payload?.result ?? payload
              const batch = action === 'bulk_create' ? result?.created : action === 'bulk_update' ? result?.updated : null
              const task = taskSnapshot(Array.isArray(batch) ? { task: batch[0] } : result, args)
              const target = task.taskId || task.identifier
              pushReceipt({
                ...base, ...task, kind: 'board', action,
                key: callId || `board:${target}:${action}`,
                dedupeKey: target && !batch ? `board:${target}:${action}` : '',
                count: Array.isArray(batch) ? batch.length : 0,
                sessionId: String(result?.sessionId || ''),
                autoStarted: result?.autoStarted === true,
                startFailed: Boolean(result?.autoStartError),
              }, task.title || args.title)
            }
          } else if (status !== 'stopped' && tool === 'cos_dispatch') {
            const task = taskSnapshot(payload, args)
            const sessionId = String(payload?.sessionId || '')
            const target = sessionId || task.taskId || task.identifier
            pushReceipt({
              ...base, ...task, kind: 'dispatch', sessionId,
              key: callId || `dispatch:${target}`,
              dedupeKey: target ? `dispatch:${deskId}:${target}` : '',
              workerTier: settled ? normalizeResolvedTier(payload?.workerTier) : normalizeWorkerTier(args.workerTier),
              modelSelection: normalizeModelSel(settled ? payload?.modelSelection : args.modelSelection),
              workerTierFallback: payload?.workerTierFallback === true,
              useWorktree: payload?.useWorktree,
              branchName: cleanStr(payload?.branchName, 128),
              grantTier: cleanStr(payload?.grantTier || args.grantTier, 32),
              allowedBranch: cleanStr(payload?.allowedBranch || args.allowedBranch, 128),
              executionTarget: cleanStr(payload?.executionTarget, 40),
              targetHost: cleanStr(payload?.targetHost, 120),
              requestedExecutionTarget: cleanStr(payload?.requestedExecutionTarget, 40),
              requestedTargetHost: cleanStr(payload?.requestedTargetHost, 120),
              executionDegraded: payload?.executionDegraded === true,
              executionWarning: payload?.executionWarning && typeof payload.executionWarning === 'object'
                ? { code: cleanStr(payload.executionWarning.code, 80), message: cleanStr(payload.executionWarning.message, 240) }
                : null,
              roleId: cleanStr(payload?.roleId, 128),
              bookkeepingPending: payload?.bookkeepingPending === true,
              unknown: payload?.unknown === true,
              code: payload?.code,
            }, task.title || args.title || payload?.title || payload?.task?.title || payload?.dispatch?.title, cleanStr(args.idempotencyKey, 160))
          } else if (status !== 'stopped' && tool === 'cos_steer') {
            const task = taskSnapshot(payload, args)
            const sessionId = String(payload?.sessionId || args.sessionId || '')
            pushReceipt({
              ...base, ...task, kind: 'steer', sessionId,
              key: callId || `steer:${sessionId || task.taskId}:${rawList.length}`,
              behavior: normalizeSteerBehavior(payload?.behavior ?? args.behavior),
              alreadyIdle: payload?.alreadyIdle === true,
              cancelled: payload?.cancelled === true,
              prompted: payload?.prompted === true,
              stopStatus: payload?.stopStatus,
              sendStatus: payload?.sendStatus,
              clearedCount: payload?.clearedCount,
            }, task.title || args.title || payload?.title || payload?.task?.title)
          } else if (status !== 'stopped' && tool === 'cos_artifact') {
            const artifactId = isArtifactId(payload?.artifactId) ? payload.artifactId : ''
            const display = resultDisplay(payload?.display, 'artifact', artifactId)
            const title = receiptTitle(display?.title || payload?.title || args.title)
            pushReceipt({
              ...base, kind: 'artifact', artifactId,
              key: callId || `artifact:${artifactId || rawList.length}`,
              dedupeKey: artifactId ? `artifact:${artifactId}` : '',
              title,
              related: payload?.linkedTask ? taskSnapshot(payload, args, true) : null,
            }, title || args.title || payload?.title)
          } else if (status !== 'stopped' && tool === 'cos_shift') {
            const sessionId = String(payload?.sessionId || '')
            const display = resultDisplay(payload?.display, 'desk', deskId)
            pushReceipt({
              ...base, kind: 'shift', sessionId,
              key: callId || `shift:${sessionId || 'pending'}`,
              dedupeKey: sessionId ? `shift:${sessionId}` : '',
              title: receiptTitle(display?.deskName || display?.title || payload?.desk?.name),
              handedOver: payload?.handedOverWorkers,
              queued: payload?.carriedQueuedMessages,
            })
          }
        }

        if (Array.isArray(block.subCalls)) {
          for (const child of block.subCalls) visit(child, depth + 1)
        }
      }

      for (const nodeKey of keys) {
        const node = snapshot.nodes?.get?.(nodeKey)
        if (node?.kind === 'tool-call' && node.data?.root) visit(node.data.root, 0)
      }

      if (rawList.length === 0) return EMPTY_ARR
      const folded = []
      for (const entry of rawList) {
        if (successfulReceipt(entry.item)) {
          let retriedCount = entry.item.retriedCount || 0
          let retriedError = entry.item.retriedError || ''
          for (let i = folded.length - 1; i >= 0; i -= 1) {
            if (folded[i].item.status === 'error' && sameReceiptTarget(folded[i], entry)) {
              retriedCount += 1 + (folded[i].item.retriedCount || 0)
              if (!retriedError && folded[i].item.error) retriedError = folded[i].item.error
              folded.splice(i, 1)
            }
          }
          entry.item = withRetryMeta(entry.item, retriedCount, retriedError)
        }
        folded.push(entry)
      }

      const deduped = []
      const idxByDedupe = new Map()
      for (const { item } of folded) {
        const key = successfulReceipt(item) && item.dedupeKey
        if (key && idxByDedupe.has(key)) {
          const prev = deduped[idxByDedupe.get(key)]
          deduped[idxByDedupe.get(key)] = withRetryMeta(item, (prev.retriedCount || 0) + (item.retriedCount || 0), item.retriedError || prev.retriedError || '')
        } else {
          if (key) idxByDedupe.set(key, deduped.length)
          deduped.push(item)
        }
      }
      return deduped
    }

    const ACTION_GRANT_TIERS = ['read_only', 'edit_verify', 'edit_commit', 'edit_commit_push']

    function parseCosActionDetails(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      let deskId = ''
      if (raw.deskId !== undefined) {
        deskId = cleanRawStr(raw.deskId, 64)
        if (!deskId) return null
      }
      if (!Array.isArray(raw.actions) || raw.actions.length < 1 || raw.actions.length > MAX_ACTION_ITEMS) return null
      const seen = new Set()
      const actions = []
      for (const item of raw.actions) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return null
        const id = cleanRawStr(item.id, 64)
        if (!id || seen.has(id)) return null
        seen.add(id)
        const op = cleanRawStr(item.op, 32)
        if (!COS_ACTION_OPS.has(op)) return null
        const label = cleanRawStr(item.label, 120)
        const reason = cleanRawStr(item.reason, 180)
        const group = cleanRawStr(item.group, 48)
        const base = {
          id,
          op,
          label,
          hint: item.display?.v === 1 ? cleanStr(item.display.title, 160) : '',
          ...(typeof item.recommended === 'boolean' ? { recommended: item.recommended } : {}),
          ...(reason ? { reason } : {}),
          ...(group ? { group } : {}),
        }
        const watch = item.watch === 'notify' || item.watch === 'inbox' ? item.watch : undefined
        if (op === 'dispatch') {
          const taskId = cleanRawStr(item.taskId, 128)
          const identifier = cleanRawStr(item.identifier, 64)
          const title = cleanRawStr(item.title, 200)
          if (!taskId && !identifier && !title) return null
          const rawTier = cleanRawStr(item.workerTier, 16).toLowerCase()
          if (rawTier && rawTier !== 'default' && rawTier !== 'fast') return null
          let modelSelection = null
          if (item.modelSelection !== undefined && item.modelSelection !== null) {
            modelSelection = normalizeModelSel(item.modelSelection)
            if (!modelSelection) return null
          }
          const skills = Array.isArray(item.skills)
            ? item.skills.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()).slice(0, 16)
            : undefined
          let grantTier = ''
          if (item.grantTier !== undefined && item.grantTier !== null && item.grantTier !== '') {
            if (typeof item.grantTier !== 'string') return null
            const cleanGrant = item.grantTier.trim().toLowerCase()
            if (cleanGrant) {
              if (!ACTION_GRANT_TIERS.includes(cleanGrant)) return null
              grantTier = cleanGrant
            }
          }
          const allowedBranch = cleanRawStr(item.allowedBranch, 128)
          const grantReason = cleanRawStr(item.grantReason, 320)
          actions.push({
            ...base,
            taskId,
            identifier,
            title,
            description: cleanRawStr(item.description, 4000),
            projectId: cleanRawStr(item.projectId ?? item.project, 128),
            cwd: cleanRawStr(item.cwd, 512),
            brief: cleanRawStr(item.brief ?? item.prompt, 4000),
            priority: cleanRawStr(item.priority, 16),
            ...(watch ? { watch } : {}),
            ...(typeof item.useWorktree === 'boolean' ? { useWorktree: item.useWorktree } : {}),
            ...(item.force === true ? { force: true } : {}),
            ...(item.allowDuplicate === true ? { allowDuplicate: true } : {}),
            branchName: cleanRawStr(item.branchName, 128),
            baseRef: cleanRawStr(item.baseRef, 128),
            roleId: cleanRawStr(item.roleId, 128),
            readPaths: item.readPaths,
            writePaths: item.writePaths,
            ...(grantTier ? { grantTier } : {}),
            ...(allowedBranch ? { allowedBranch } : {}),
            ...(grantReason ? { grantReason } : {}),
            recommendedWorkerTier: normalizeWorkerTier(item.recommendedWorkerTier),
            workerTierReason: cleanRawStr(item.workerTierReason, 32),
            ...(cleanRawStr(item.engine, 64) ? { engine: cleanRawStr(item.engine, 64) } : {}),
            ...(cleanRawStr(item.acpModeId, 64) ? { acpModeId: cleanRawStr(item.acpModeId, 64) } : {}),
            ...(skills !== undefined ? { skills } : {}),
            ...(rawTier ? { workerTier: rawTier } : {}),
            ...(modelSelection ? { modelSelection } : {}),
          })
        } else if (op === 'mark_done') {
          const taskId = cleanRawStr(item.taskId, 128)
          const identifier = cleanRawStr(item.identifier, 64)
          if (!taskId && !identifier) return null
          actions.push({ ...base, taskId, identifier })
        } else if (op === 'set_stage') {
          const taskId = cleanRawStr(item.taskId, 128)
          const identifier = cleanRawStr(item.identifier, 64)
          const statusId = cleanRawStr(item.statusId, 128)
          const stage = cleanRawStr(item.stage, 64)
          if ((!taskId && !identifier) || (!statusId && !stage)) return null
          actions.push({ ...base, taskId, identifier, statusId, stage })
        } else if (op === 'steer') {
          const sessionId = cleanRawStr(item.sessionId, 128)
          const taskId = cleanRawStr(item.taskId, 128)
          const identifier = cleanRawStr(item.identifier, 64)
          const rawBehavior = cleanRawStr(item.behavior, 32).toLowerCase()
          if (rawBehavior && rawBehavior !== 'followup' && rawBehavior !== 'steer' && rawBehavior !== 'interrupt') return null
          const behavior = rawBehavior || 'followup'
          const message = cleanRawStr(item.message, 2000)
          if (!sessionId && !taskId && !identifier) return null
          if (behavior !== 'interrupt' && !message) return null
          actions.push({ ...base, sessionId, taskId, identifier, message, behavior })
        } else if (op === 'shift') {
          const modelSelection = normalizeModelSel(item.modelSelection)
          actions.push({
            ...base,
            handoffNote: cleanRawStr(item.handoffNote, 400),
            ...(modelSelection ? { modelSelection } : {}),
          })
        } else if (op === 'run_routine') {
          const routineId = cleanRawStr(item.routineId, 128)
          if (!routineId) return null
          actions.push({
            ...base,
            routineId,
            ...(typeof item.autoStart === 'boolean' ? { autoStart: item.autoStart } : {}),
            ...(watch ? { watch } : {}),
          })
        } else if (op === 'open_artifact') {
          const artifactId = item.artifactId
          if (!isArtifactId(artifactId)) return null
          actions.push({ ...base, artifactId })
        } else if (op === 'upsert_schedule') {
          const scheduleId = cleanRawStr(item.scheduleId, 128)
          const key = cleanRawStr(item.key ?? item.scheduleKey, 64)
          const title = cleanRawStr(item.title, 120)
          const cron = cleanRawStr(item.cron, 120)
          const timeZone = cleanRawStr(item.timeZone ?? item.time_zone, 64)
          const prompt = cleanRawStr(item.prompt, 4000)
          if (!scheduleId && !key && !title) return null
          actions.push({
            ...base,
            scheduleId,
            key,
            title,
            cron,
            timeZone,
            prompt,
            ...(typeof item.active === 'boolean' ? { active: item.active } : {}),
          })
        } else if (op === 'toggle_schedule') {
          const scheduleId = cleanRawStr(item.scheduleId, 128)
          const key = cleanRawStr(item.key ?? item.scheduleKey, 64)
          if (!scheduleId && !key) return null
          const active = typeof item.active === 'boolean'
            ? item.active
            : (typeof item.paused === 'boolean' ? !item.paused : undefined)
          actions.push({
            ...base,
            scheduleId,
            key,
            ...(active !== undefined ? { active } : {}),
          })
        } else if (op === 'upsert_loop') {
          const loopId = cleanRawStr(item.loopId, 48)
          const name = cleanRawStr(item.name ?? item.title, 80)
          const cron = cleanRawStr(item.cron, 120)
          const timeZone = cleanRawStr(item.timeZone ?? item.time_zone, 64)
          const mode = cleanRawStr(item.mode, 32)
          if (!loopId && !name) return null
          const maxDispatchesPerRun = typeof item.maxDispatchesPerRun === 'number' && Number.isInteger(item.maxDispatchesPerRun)
            ? item.maxDispatchesPerRun
            : undefined
          const playbookContent = typeof item.playbookContent === 'string' ? item.playbookContent.slice(0, 4000) : ''
          actions.push({
            ...base,
            loopId,
            name,
            cron,
            timeZone,
            mode,
            ...(typeof item.enabled === 'boolean' ? { enabled: item.enabled } : {}),
            ...(typeof item.requireWorktree === 'boolean' ? { requireWorktree: item.requireWorktree } : {}),
            ...(maxDispatchesPerRun !== undefined ? { maxDispatchesPerRun } : {}),
            ...(playbookContent ? { playbookContent } : {}),
            ...(Array.isArray(item.allowedProjects) ? { allowedProjects: item.allowedProjects.filter(p => typeof p === 'string' && p.trim()).slice(0, 16) } : {}),
          })
        } else if (op === 'toggle_loop') {
          const loopId = cleanRawStr(item.loopId ?? item.key, 48)
          if (!loopId) return null
          const enabled = typeof item.enabled === 'boolean'
            ? item.enabled
            : (typeof item.active === 'boolean' ? item.active : (typeof item.paused === 'boolean' ? !item.paused : undefined))
          actions.push({
            ...base,
            loopId,
            ...(enabled !== undefined ? { enabled } : {}),
          })
        } else if (op === 'delete_loop') {
          const loopId = cleanRawStr(item.loopId ?? item.key, 48)
          if (!loopId) return null
          actions.push({ ...base, loopId })
        } else if (PR_ACTION_OPS.has(op)) {
          const repo = cleanRawStr(item.repo, 160)
          const number = Number.isInteger(item.number) ? item.number : null
          if (!repo || !repo.includes('/') || !number || number <= 0) return null
          const host = cleanRawStr(item.host, 128) || 'github.com'
          const expectedHeadSha = cleanRawStr(item.expectedHeadSha, 64)
          const expectedAccount = cleanRawStr(item.expectedAccount, 64)
          if (op === 'pr_comment') {
            const body = cleanRawStr(item.body, 8000)
            if (!body) return null
            actions.push({ ...base, host, repo, number, body, expectedHeadSha, expectedAccount })
          } else if (op === 'pr_approve') {
            if (!PR_SHA_40_RE.test(expectedHeadSha)) return null
            actions.push({ ...base, host, repo, number, expectedHeadSha, expectedAccount, body: cleanRawStr(item.body, 4000), explicitSingleClickOnly: true })
          } else if (op === 'pr_merge') {
            const mergeMethod = cleanRawStr(item.mergeMethod, 16).toLowerCase()
            if (!PR_MERGE_METHODS.has(mergeMethod) || !PR_SHA_40_RE.test(expectedHeadSha)) return null
            actions.push({
              ...base,
              host,
              repo,
              number,
              mergeMethod,
              expectedHeadSha,
              expectedAccount,
              commitTitle: cleanRawStr(item.commitTitle, 256),
              commitMessage: cleanRawStr(item.commitMessage, 4000),
              explicitSingleClickOnly: true,
            })
          } else {
            actions.push({
              ...base,
              host,
              repo,
              number,
              expectedHeadSha,
              projectId: cleanRawStr(item.projectId ?? item.project, 128),
              taskId: cleanRawStr(item.taskId, 128),
              engine: cleanRawStr(item.engine, 64),
              acpModeId: cleanRawStr(item.acpModeId, 64),
              useWorktree: typeof item.useWorktree === 'boolean' ? item.useWorktree : true,
              brief: cleanRawStr(item.brief ?? item.prompt, 4000),
            })
          }
        }
      }
      return { deskId, actions }
    }

    const STREAM_ACTION_FIELDS = new Set([
      'id', 'op', 'label', 'reason', 'group', 'taskId', 'identifier', 'title', 'name', 'stage', 'statusId',
      'sessionId', 'routineId', 'artifactId', 'scheduleId', 'key', 'scheduleKey', 'loopId', 'mode',
      'cron', 'timeZone', 'projectId', 'project', 'cwd', 'branchName', 'baseRef', 'priority', 'watch',
      'workerTier', 'recommendedWorkerTier', 'engine', 'acpModeId', 'roleId', 'grantTier', 'allowedBranch', 'grantReason',
      'message', 'behavior', 'handoffNote',
      'host', 'repo', 'expectedHeadSha', 'expectedAccount', 'mergeMethod', 'body', 'commitTitle',
    ])
    const STREAM_BOOL_FIELDS = new Set([
      'recommended', 'useWorktree', 'autoStart', 'active', 'enabled', 'requireWorktree', 'force', 'allowDuplicate',
    ])

    const readJsonString = (src, start) => {
      let out = ''
      let i = start + 1
      while (i < src.length) {
        const ch = src[i]
        if (ch === '"') return { value: out, end: i + 1, closed: true }
        if (ch === '\\') {
          if (i + 1 >= src.length) return { value: out, end: src.length, closed: false }
          const esc = src[i + 1]
          if (esc === '"' || esc === '\\' || esc === '/') { out += esc; i += 2 }
          else if (esc === 'b') { out += '\b'; i += 2 }
          else if (esc === 'f') { out += '\f'; i += 2 }
          else if (esc === 'n') { out += '\n'; i += 2 }
          else if (esc === 'r') { out += '\r'; i += 2 }
          else if (esc === 't') { out += '\t'; i += 2 }
          else if (esc === 'u') {
            if (i + 6 > src.length) return { value: out, end: src.length, closed: false }
            const hex = src.slice(i + 2, i + 6)
            if (/^[0-9a-fA-F]{4}$/.test(hex)) {
              out += String.fromCharCode(parseInt(hex, 16))
              i += 6
            } else {
              out += esc
              i += 2
            }
          } else {
            out += esc
            i += 2
          }
          continue
        }
        out += ch
        i += 1
      }
      return { value: out, end: src.length, closed: false }
    }

    const normalizeStreamAction = (raw, partial) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
      const skills = Array.isArray(raw.skills)
        ? raw.skills.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()).slice(0, 16)
        : undefined
      const rawGrant = cleanRawStr(raw.grantTier, 32).toLowerCase()
      const grantTier = ACTION_GRANT_TIERS.includes(rawGrant) ? rawGrant : ''
      const allowedBranch = cleanRawStr(raw.allowedBranch, 128)
      const grantReason = cleanRawStr(raw.grantReason, 320)
      const item = {
        id: cleanRawStr(raw.id, 64),
        op: cleanRawStr(raw.op, 32),
        label: cleanRawStr(raw.label, 120),
        ...(typeof raw.recommended === 'boolean' ? { recommended: raw.recommended } : {}),
        reason: cleanRawStr(raw.reason, 180),
        group: cleanRawStr(raw.group, 48),
        taskId: cleanRawStr(raw.taskId, 128),
        identifier: cleanRawStr(raw.identifier, 64),
        title: cleanRawStr(raw.title, 200),
        projectId: cleanRawStr(raw.projectId ?? raw.project, 128),
        cwd: cleanRawStr(raw.cwd, 512),
        stage: cleanRawStr(raw.stage, 64),
        statusId: cleanRawStr(raw.statusId, 128),
        sessionId: cleanRawStr(raw.sessionId, 128),
        routineId: cleanRawStr(raw.routineId, 128),
        ...(typeof raw.autoStart === 'boolean' ? { autoStart: raw.autoStart } : {}),
        artifactId: isArtifactId(raw.artifactId) ? raw.artifactId : '',
        scheduleId: cleanRawStr(raw.scheduleId, 128),
        key: cleanRawStr(raw.key ?? raw.scheduleKey, 64),
        loopId: cleanRawStr(raw.loopId, 48),
        name: cleanRawStr(raw.name, 80),
        mode: cleanRawStr(raw.mode, 32),
        cron: cleanRawStr(raw.cron, 120),
        branchName: cleanRawStr(raw.branchName, 128),
        baseRef: cleanRawStr(raw.baseRef, 128),
        ...(typeof raw.useWorktree === 'boolean' ? { useWorktree: raw.useWorktree } : {}),
        ...(skills !== undefined ? { skills } : {}),
        workerTier: normalizeWorkerTier(raw.workerTier),
        recommendedWorkerTier: normalizeWorkerTier(raw.recommendedWorkerTier),
        ...(cleanRawStr(raw.engine, 64) ? { engine: cleanRawStr(raw.engine, 64) } : {}),
        ...(cleanRawStr(raw.acpModeId, 64) ? { acpModeId: cleanRawStr(raw.acpModeId, 64) } : {}),
        roleId: cleanRawStr(raw.roleId, 128),
        ...(grantTier ? { grantTier } : {}),
        ...(allowedBranch ? { allowedBranch } : {}),
        ...(grantReason ? { grantReason } : {}),
        ...(Array.isArray(raw.writePaths) ? { writePaths: raw.writePaths } : {}),
        ...(normalizeModelSel(raw.modelSelection) ? { modelSelection: normalizeModelSel(raw.modelSelection) } : {}),
        ...(typeof raw.active === 'boolean' ? { active: raw.active } : {}),
        ...(typeof raw.enabled === 'boolean' ? { enabled: raw.enabled } : {}),
        timeZone: cleanRawStr(raw.timeZone, 64),
        priority: cleanRawStr(raw.priority, 16),
        watch: cleanRawStr(raw.watch, 16),
        force: raw.force === true,
        allowDuplicate: raw.allowDuplicate === true,
        message: Boolean(cleanRawStr(raw.message)),
        behavior: normalizeSteerBehavior(raw.behavior),
        handoffNote: Boolean(cleanRawStr(raw.handoffNote)),
        partial: Boolean(partial),
      }
      const hasAny = Boolean(
        item.op || item.label || item.title || item.name || item.identifier
        || item.taskId || item.sessionId || item.routineId || item.artifactId || item.scheduleId || item.key || item.loopId,
      )
      return hasAny ? item : null
    }

    const parsePartialObjectFields = slice => {
      const out = {}
      let depth = 0
      let i = 0
      while (i < slice.length) {
        const ch = slice[i]
        if (ch === '{' || ch === '[') { depth += 1; i += 1; continue }
        if (ch === '}' || ch === ']') { depth -= 1; i += 1; continue }
        if (ch === '"') {
          const str = readJsonString(slice, i)
          i = str.end
          if (depth === 1 && str.closed) {
            let j = i
            while (j < slice.length && /\s/.test(slice[j])) j += 1
            if (slice[j] === ':') {
              j += 1
              while (j < slice.length && /\s/.test(slice[j])) j += 1
              if (slice[j] === '"') {
                const val = readJsonString(slice, j)
                if (val.closed && STREAM_ACTION_FIELDS.has(str.value)) out[str.value] = val.value
                i = val.end
              } else if (STREAM_BOOL_FIELDS.has(str.value)) {
                if (slice.startsWith('true', j) && (j + 4 >= slice.length || /[\s,}\]]/.test(slice[j + 4]))) {
                  out[str.value] = true
                  i = j + 4
                } else if (slice.startsWith('false', j) && (j + 5 >= slice.length || /[\s,}\]]/.test(slice[j + 5]))) {
                  out[str.value] = false
                  i = j + 5
                }
              } else if (str.value === 'skills' && slice[j] === '[') {
                const arr = []
                let k = j + 1
                while (k < slice.length && slice[k] !== ']') {
                  if (slice[k] === '"') {
                    const elem = readJsonString(slice, k)
                    if (elem.closed && elem.value.trim()) arr.push(elem.value.trim())
                    k = elem.end
                    continue
                  }
                  k += 1
                }
                if (arr.length > 0 || slice[k] === ']') out.skills = arr
                i = slice[k] === ']' ? k + 1 : k
              }
            }
          }
          continue
        }
        i += 1
      }
      return out
    }

    function parseStreamingCosActions(code) {
      if (typeof code !== 'string') return { deskId: '', actions: [] }
      const trimmed = code.trim()
      if (!trimmed) return { deskId: '', actions: [] }
      if (trimmed.endsWith('}')) {
        try {
          const full = JSON.parse(trimmed)
          const rawDetails = full && typeof full === 'object' && !Array.isArray(full) ? full.details : null
          if (rawDetails && typeof rawDetails === 'object' && !Array.isArray(rawDetails)) {
            const deskId = cleanRawStr(rawDetails.deskId, 64)
            const list = Array.isArray(rawDetails.actions)
              ? rawDetails.actions.slice(0, MAX_ACTION_ITEMS).map(a => normalizeStreamAction(a, false)).filter(Boolean)
              : []
            return { deskId, actions: list }
          }
        } catch {}
      }

      let deskId = ''
      let actionsStart = -1
      let i = 0
      while (i < trimmed.length) {
        if (trimmed[i] === '"') {
          const key = readJsonString(trimmed, i)
          i = key.end
          if (!key.closed) break
          let j = i
          while (j < trimmed.length && /\s/.test(trimmed[j])) j += 1
          if (trimmed[j] === ':') {
            j += 1
            while (j < trimmed.length && /\s/.test(trimmed[j])) j += 1
            if (key.value === 'deskId' && !deskId && trimmed[j] === '"') {
              const val = readJsonString(trimmed, j)
              if (val.closed) deskId = cleanRawStr(val.value, 64)
              i = val.end
              continue
            }
            if (key.value === 'actions' && trimmed[j] === '[') {
              actionsStart = j + 1
              break
            }
          }
          continue
        }
        i += 1
      }
      if (actionsStart < 0) return { deskId, actions: [] }

      const actions = []
      let pos = actionsStart
      while (pos < trimmed.length && actions.length < MAX_ACTION_ITEMS) {
        while (pos < trimmed.length && /[\s,]/.test(trimmed[pos])) pos += 1
        if (pos >= trimmed.length || trimmed[pos] === ']') break
        if (trimmed[pos] !== '{') { pos += 1; continue }
        const objStart = pos
        let depth = 0
        let objEnd = -1
        while (pos < trimmed.length) {
          const ch = trimmed[pos]
          if (ch === '"') {
            pos = readJsonString(trimmed, pos).end
            continue
          }
          if (ch === '{') depth += 1
          else if (ch === '}') {
            depth -= 1
            if (depth === 0) {
              objEnd = pos + 1
              pos = objEnd
              break
            }
          }
          pos += 1
        }
        if (objEnd > objStart) {
          const rawSlice = trimmed.slice(objStart, objEnd)
          let parsed = null
          try { parsed = JSON.parse(rawSlice) } catch { parsed = parsePartialObjectFields(rawSlice) }
          const item = normalizeStreamAction(parsed, false)
          if (item) actions.push(item)
        } else {
          const item = normalizeStreamAction(parsePartialObjectFields(trimmed.slice(objStart)), true)
          if (item) actions.push(item)
          break
        }
      }
      return { deskId, actions }
    }

    const receiptListSig = list => {
      if (!list || list.length === 0) return ''
      return JSON.stringify(list)
    }

    function createChatViews(api) {
      const {
        t, tf, trLookup, stageLabel, stagesForProject, reviewDetail, retroDetail, relTime, deskAlertStats, deskBoardTarget, fetchJson,
        extractToolText, wrapTip, colorDot, isFn, isComp, isStr, clippedText, btn: mkBtn, panelRow, copyIdText,
        sortInboxItems, inboxTitle, inboxDetail, inboxIcon, syncInbox, openItemTarget, toastOk, toastErr,
        IconCompass, IconShift, IconBoardMini, IconChevronUpOutlineRegular, IconCloseOutlineRegular,
        useLocaleRev, useSlice, getSnap,
        findViewBySession,
        refresh, loadModelCatalog, openSession, openArtifact, openBoard, openBoardTask, openBoardRoutine, openDeskPanel,
        openDeskChat, triggerShift, triggerRetro, dismissRetro, togglePauseDesk, runTaskAction, registerChatLocale, bindChatLocale,
        openEvidenceGallery, openEvidenceLightbox,
      } = api

      const FOLD_LIMIT = 5
      const mkIcon = (Comp, size = 13) => (Comp ? h(Comp, { size }) : undefined)

      registerChatLocale(CHAT_NS, CHAT_COPY)
      const ct = bindChatLocale(CHAT_NS)
      let cachedChatCatalog = null

      function useChatModelCatalog(enabled = true) {
        const [catalog, setCatalog] = React.useState(cachedChatCatalog)
        React.useEffect(() => {
          if (!enabled || cachedChatCatalog || typeof loadModelCatalog !== 'function') return undefined
          let alive = true
          void loadModelCatalog().then(val => {
            if (!alive || !val) return
            const parsed = parseModelCatalog(val)
            cachedChatCatalog = parsed
            setCatalog(parsed)
          }).catch(() => {})
          return () => { alive = false }
        }, [enabled])
        return cachedChatCatalog ?? catalog
      }

      const tierLabelOf = tier => (tier === 'fast' ? ct('wtFast') : (tier === 'custom' ? ct('wtCustom') : ct('wtDefault')))

      function DeleteTaskModal({ target, busy, tr, onClose, onConfirm }) {
        if (!target || !isComp(Modal)) return null
        return h(Modal, {
          open: true, onClose: () => { if (!busy) onClose() },
          title: tf(ct, 'dlT', { id: target.identifier || target.title || '' }),
          closeLabel: tr('cancel'), className: 'cos-md-dlg cos-del-dlg', contentClassName: 'cos-md-ct',
          footer: h('div', { className: 'cos-mf' },
            h('span', null),
            h('div', { className: 'cos-mfr' },
              mkBtn({ variant: 'outline', disabled: busy, onClick: onClose }, tr('cancel')),
              mkBtn({ variant: 'primary', className: 'cos-db', disabled: busy, onClick: onConfirm }, tr('delOk')))),
        },
        h('div', { className: 'cos-fm' },
          target.title ? h('p', { className: 'cos-fb' }, target.title) : null,
          h('p', { className: 'cos-srh' }, ct('dlH'))))
      }

      function useRowContextMenu({ tr, desk, busy = false, defaultDeskId = 'default', allBoardStages = [], sessionId = '', dismissOverlay, btnCls = 'cos-rb' }) {
        const [ctxMenu, setCtxMenu] = React.useState(null)
        const [confirmDel, setConfirmDel] = React.useState(null)
        const seqRef = React.useRef(0)
        const deskId = desk?.id ?? defaultDeskId
        const currentTask = item => {
          const curSnap = getSnap()
          if (sessionId && curSnap.sessionMap.get(sessionId)?.role === 'history') return false
          const buckets = curSnap.desks.find(v => v.desk.id === (item.deskId || deskId))?.buckets
          return item.taskId && item.statusId && buckets && Object.values(buckets).some(rows =>
            Array.isArray(rows) && rows.some(r => r.taskId === item.taskId &&
              ['projectId', 'statusId', 'title', 'version', 'sessionId', 'state'].every(k => r[k] === item[k])))
        }
        const perform = (item, action, msg, extra) => {
          if (!currentTask(item)) return toastErr(ct('staleTask'))
          void runTaskAction({ action, deskId: item.deskId || deskId, taskId: item.taskId, ...extra }, msg)
        }
        const canFinish = (item, stages) => item.category !== 'completed' && stages.some(s => s.category === 'completed')
        const markDone = item => perform(item, 'mark_done', ct('okDn'))

        const openAt = (e, kind, item) => {
          e.preventDefault()
          e.stopPropagation()
          setCtxMenu({ id: ++seqRef.current, kind, item, x: e.clientX, y: e.clientY, triggerEl: e.currentTarget ?? null })
        }

        const openFromBtn = (e, kind, item) => {
          e.stopPropagation()
          const rect = e.currentTarget?.getBoundingClientRect?.()
          setCtxMenu({
            id: ++seqRef.current, kind, item,
            x: rect ? rect.right : e.clientX,
            y: rect ? rect.bottom + 4 : e.clientY,
            triggerEl: e.currentTarget ?? null,
          })
        }

        const buildModel = ({ kind, item }) => {
          const items = []
          const handlers = new Map()
          let sepIdx = 0
          const chatIcon = mkIcon(IconNewChatOutlineRegular || IconRightUpOutlineRegular)
          const add = (spec, fn) => { items.push(spec); if (fn) handlers.set(spec.id, fn) }
          const group = fn => {
            const before = items.length
            const grp = []
            fn((spec, cb) => { grp.push(spec); if (cb) handlers.set(spec.id, cb) })
            if (!grp.length) return
            if (before > 0) items.push({ type: 'separator', id: `sep-${++sepIdx}` })
            items.push(...grp)
          }
          const goSession = (sid, fromId = deskId) => { dismissOverlay?.(); openSession(sid, fromId) }
          const goBoard = it => { dismissOverlay?.(); openBoardTask(it, sessionId) }

          if (kind === 'task') {
            group(g => {
              if (item.sessionId) g({ id: 'sess', label: tr('opWrk'), icon: chatIcon }, () => goSession(item.sessionId, item.deskId || deskId))
              g({ id: 'board', label: tr('opBd'), icon: h(IconBoardMini, { size: 13 }) }, () => goBoard(item))
            })
            if (!currentTask(item)) return { items, handlers }
            const stages = stagesForProject(allBoardStages, item.projectId)
            const isClosed = item.category === 'completed' || item.category === 'cancelled'
            const canAck = item.sessionId && (item.state === 'ready' || (item.state === 'needs_attention' && (item.reason === 'blocked' || item.reason === 'max_tokens')))
            group(g => {
              if (canFinish(item, stages)) {
                g({ id: 'done', label: ct('mDone'), icon: mkIcon(IconCheckOutlineRegular) }, () => markDone(item))
              }
              if (stages.length > 0) {
                g({
                  id: 'stage', label: ct('mStg'), icon: colorDot(item.stageColor || '#6b7280'),
                  submenu: stages.map(st => {
                    const id = `stg:${st.id}`
                    const cur = st.id === item.statusId
                    const lbl = stageLabel(tr, st.name)
                    handlers.set(id, () => perform(item, 'set_stage', tf(ct, 'okMv', { stage: lbl }), { statusId: st.id }))
                    return { id, label: cur ? `${lbl} ✓` : lbl, icon: colorDot(st.color || '#6b7280'), disabled: cur }
                  }),
                })
              }
              if (canAck) {
                g({ id: 'ack', label: ct('mAck'), icon: mkIcon(IconCloseOutlineRegular) }, () => perform(item, 'acknowledge', tr('okDm'), { sessionId: item.sessionId }))
              }
              if (!isClosed && stages.some(s => s.category === 'cancelled')) {
                g({ id: 'canc', label: ct('mCanc'), icon: mkIcon(IconCloseOutlineRegular) }, () => perform(item, 'cancel_task', ct('okCn')))
              }
            })
            group(g => {
              if (item.sessionId && item.state !== 'running') g({ id: 'retro', label: tr('rRun'), icon: mkIcon(IconSparkleRegular) }, () => void triggerRetro(item.deskId || deskId, item))
              if (item.identifier) g({ id: 'copy', label: tf(ct, 'mCp', { id: item.identifier }), icon: mkIcon(IconCopyOutlineRegular) }, () => void copyIdText(item.identifier).then(ok => { if (ok) toastOk(tf(ct, 'okCp', { id: item.identifier })) }))
            })
            group(g => {
              g({ id: 'del', label: ct('mDel'), icon: mkIcon(IconTrashOutlineRegular), danger: true }, () => setConfirmDel({ ...item, deskId: item.deskId || deskId }))
            })
          } else if (kind === 'retro') {
            group(g => {
              g({ id: 'retro', label: tr('rRun'), icon: mkIcon(IconSparkleRegular) }, () => void triggerRetro(deskId, item))
              if (item.sessionId) g({ id: 'sess', label: tr('opWrk'), icon: chatIcon }, () => goSession(item.sessionId))
              if (item.taskId || item.identifier) g({ id: 'board', label: tr('opBd'), icon: h(IconBoardMini, { size: 13 }) }, () => goBoard(item))
            })
            group(g => {
              g({ id: 'rdm', label: ct('rDm'), icon: mkIcon(IconCloseOutlineRegular) }, () => void dismissRetro(deskId, item.id))
            })
          } else if (kind === 'routine') {
            add({ id: 'run', label: ct('mRun'), icon: mkIcon(IconPlayOutlineRegular) }, () => void runTaskAction({ action: 'run_routine', deskId, routineId: item.routineId }, ct('okRn')))
            add({ id: 'board', label: tr('opBd'), icon: h(IconBoardMini, { size: 13 }) }, () => { dismissOverlay?.(); openBoardRoutine(item, sessionId) })
          }
          return { items, handlers }
        }

        const menuBtn = (kind, item) => wrapTip(tr('more'), h('button', {
          type: 'button', className: btnCls, disabled: busy,
          'aria-label': tr('more'), 'aria-haspopup': 'menu',
          onClick: e => openFromBtn(e, kind, item),
        }, IconEllipsisOutlineRegular ? h(IconEllipsisOutlineRegular, { size: 14 }) : h('span', null, '···')), 'left')

        const doneBtn = item => item.taskId && item.statusId && canFinish(item, stagesForProject(allBoardStages, item.projectId)) && wrapTip(ct('mDone'), h('button', {
          type: 'button', className: btnCls, disabled: busy,
          'aria-label': ct('mDone'),
          onClick: e => {
            e.stopPropagation()
            markDone(item)
          },
        }, IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 13 }) : h('span', null, '✓')), 'left')

        const model = ctxMenu ? buildModel(ctxMenu) : null
        const overlay = h(React.Fragment, null,
          ctxMenu && model && model.items.length > 0 ? h(Menu, {
            key: `ctx-${ctxMenu.id}`, open: true, anchor: null, portal: true, dense: true, autoFocus: true, contextual: true,
            anchorPoint: { x: ctxMenu.x, y: ctxMenu.y }, submenuBackLabel: ct('mBk'),
            returnFocus: () => ctxMenu.triggerEl, items: model.items,
            onClose: () => setCtxMenu(null),
            onSelect: id => { setCtxMenu(null); model.handlers.get(id)?.() },
          }) : null,
          h(DeleteTaskModal, {
            target: confirmDel,
            busy,
            tr,
            onClose: () => setConfirmDel(null),
            onConfirm: () => {
              const target = confirmDel
              setConfirmDel(null)
              if (target) perform(target, 'delete_task', ct('okDlT'))
            },
          }))

        return { openAt, menuBtn, doneBtn, overlay }
      }
      const modelLabelOf = (sel, catalog) => formatModelSel(sel, catalog) || formatModelSel(catalog?.fallback, catalog) || ct('wtWsDef')
      const modelTitleOf = (sel, fallback) => {
        const raw = formatModelRaw(sel)
        if (fallback) return raw ? `${raw} · ${ct('wtFallback')}` : ct('wtFallback')
        return raw || ct('wtWsDef')
      }

      const dispatchEngineBadgeOf = (item, desk, result, availableEngines) => {
        const providers = Array.isArray(availableEngines?.acpProviders) ? availableEngines.acpProviders : []
        const labelFor = rawId => {
          const clean = String(rawId || '').trim()
          if (!clean || clean.toLowerCase() === 'dsh') return ''
          const bare = clean.replace(/^acp[:-]/i, '')
          const found = providers.find(p =>
            p.id.toLowerCase() === bare.toLowerCase()
            || p.route?.toLowerCase() === clean.toLowerCase()
            || p.label?.toLowerCase() === clean.toLowerCase(),
          )
          return found?.label || bare
        }
        const ok = result?.ok === true
        const rawEng = ok
          ? (result.acpProviderId || (result.engine && result.engine !== 'dsh' ? result.engine : ''))
          : (item?.engine || (item?.modelSelection?.provider?.startsWith('acp-') ? item.modelSelection.provider : '') || (!item?.modelSelection && desk?.dispatchDefaults?.defaultEngine && desk.dispatchDefaults.defaultEngine !== 'dsh' ? desk.dispatchDefaults.defaultEngine : ''))
        if (!rawEng || String(rawEng).trim().toLowerCase() === 'dsh') return null
        const label = labelFor(rawEng)
        if (!label) return null
        const modeId = ok
          ? (result.acpModeId || '')
          : (item?.acpModeId || (!item?.engine && !item?.modelSelection ? desk?.dispatchDefaults?.defaultAcpModeId || '' : ''))
        return { label, modeId }
      }

      const dispatchModelInfo = (item, desk, result, pending, catalog) => {
        const { tier, modelSelection, fallback } = pending ? resolveClientDispatchTier(item, desk) : {
          tier: normalizeResolvedTier(result?.workerTier),
          modelSelection: normalizeModelSel(result?.modelSelection),
          fallback: result?.workerTierFallback === true,
        }
        if (!tier && !modelSelection && !fallback) return null
        const tierLabel = fallback ? ct('wtFbTag') : tier && tierLabelOf(tier)
        const model = pending ? modelLabelOf(modelSelection, catalog) : formatModelSel(modelSelection)
        const label = [tierLabel, model].filter(Boolean).join(' · ')
        const title = pending || modelSelection || fallback ? modelTitleOf(modelSelection, fallback) : undefined
        return { tier, modelSelection, fallback, label, title }
      }

      const mkLinkBtn = (label, onClick) => h('button', {
        type: 'button',
        className: 'cos-ch-lk',
        onClick: e => { e.stopPropagation(); onClick() },
      }, label, isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 12 }) : null)

      const renderShimmer = (text, className) => (isComp(TextShimmer)
        ? h(TextShimmer, { active: true, className }, text)
        : h('span', { className }, text))

      const displayQueue = new Map()
      const enqueueDisplay = (sessionId, cardId, deliver) => {
        let batch = displayQueue.get(sessionId)
        if (!batch) {
          batch = new Map()
          displayQueue.set(sessionId, batch)
          void Promise.resolve().then(async () => {
            displayQueue.delete(sessionId)
            const ids = [...batch.keys()]
            for (let i = 0; i < ids.length; i += 32) {
              const cardIds = ids.slice(i, i + 32).filter(id => batch.get(id)?.size)
              if (!cardIds.length) continue
              let cards
              try {
                const data = await api.fetchJson('/chief-of-staff/action-displays', {
                  method: 'POST', readOnly: true, body: { sessionId, cardIds },
                })
                cards = data?.cards
              } catch (err) {
                if (err?.status === 403) cards = Object.fromEntries(cardIds.map(id => [id, { code: 'forbidden' }]))
              }
              for (const id of cardIds) {
                for (const notify of batch.get(id)) notify(cards?.[id] ?? null)
              }
            }
          })
        }
        if (!batch.has(cardId)) batch.set(cardId, new Set())
        batch.get(cardId).add(deliver)
        return () => { batch.get(cardId).delete(deliver) }
      }

      function useActionDisplays(sessionId, cardId, deskCtx, needsLookup, phase) {
        const [revision, setRevision] = React.useState(0)
        const [result, setResult] = React.useState(null)
        const request = React.useMemo(() => (
          needsLookup && sessionId && cardId
            ? { sessionId, cardId, deskId: deskCtx.fromId }
            : null
        ), [sessionId, cardId, deskCtx.fromId, deskCtx.live, needsLookup, phase, revision])
        React.useEffect(() => {
          if (!request) return
          return enqueueDisplay(request.sessionId, request.cardId, card => {
            setResult({ request, card: request.deskId && card?.deskId && card.deskId !== request.deskId ? null : card })
          })
        }, [request])
        return {
          card: request && result?.request === request ? result.card : null,
          loading: Boolean(request && result?.request !== request),
          reload: () => setRevision(n => n + 1),
        }
      }

      function useActionDesk(deskId, sessionId) {
        return useSlice(s => {
          const live = getLiveIndex(s.desks)
          const owner = sessionId && findViewBySession(s, sessionId, true)?.desk?.id
          const id = deskId || (sessionId ? owner || s.defaultDeskId : '')
          const forbidden = Boolean(owner && deskId && deskId !== owner)
          const desk = !forbidden && id ? live.view(id)?.desk : null
          return {
            live, name: desk?.name || '', fromId: id || '', desk, forbidden, loaded: s.loaded,
            missing: Boolean(!forbidden && s.loaded && deskId && !desk),
            skillsHint: Array.isArray(desk?.skillsHint) ? desk.skillsHint : EMPTY_ARR,
            allBoardProjects: s.allBoardProjects ?? EMPTY_ARR,
            allBoardStages: s.allBoardStages ?? EMPTY_ARR,
            projectClaimMap: s.projectClaimMap ?? EMPTY_OBJ,
            defaultWorkerModelSelection: desk?.defaultWorkerModelSelection ?? null,
            fastWorkerModelSelection: desk?.fastWorkerModelSelection ?? null,
          }
        })
      }

      const actionKind = it => {
        if (PR_ACTION_OPS.has(it.op)) return 'Pr'
        if (it.op === 'steer') return 'Worker'
        if (it.op === 'run_routine') return 'Routine'
        if (it.op === 'open_artifact') return 'Artifact'
        if (it.op === 'shift') return 'Desk'
        if (it.op.endsWith('_schedule')) return 'Schedule'
        if (it.op.endsWith('_loop')) return 'Loop'
        return 'Task'
      }

      const ACTION_PATH = /(?:^|[\s"'(\x60=：:])(?:[a-z]:[\\/]|~?\/[^\s/]|\\\\)|:\/\/|(?:^|\s)at .+:\d+:\d+/i
      const ACTION_SECRET = /-----BEGIN |(?:api[_-]?key|token|secret|password|authorization|密码|密钥)\s*[:=：]|\bbearer\s+|\b(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-)[\w-]{8,}|\beyJ[\w-]+\.[\w-]+\./i
      const ACTION_INSTRUCTION = /\{\{|\$\{|<\||<\/?(?:system|assistant|user|prompt|instructions?)>|(?:system|user|assistant|developer|prompt)\s*:|ignore (?:all |the )?(?:previous|prior)|(?:忽略|无视).{0,8}(?:指令|提示)|(?:你是|你必须|请执行)|\x60{3}/i
      const actionText = value => {
        if (typeof value !== 'string' || /[\r\n]/.test(value)) return ''
        const text = value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim()
        return ACTION_PATH.test(text) || ACTION_SECRET.test(text) || ACTION_INSTRUCTION.test(text) ? '' : cleanStr(text, 160)
      }
      const formatActionErrorText = value => {
        if (typeof value !== 'string') return ''
        const text = value.replace(/[\r\n\t]+/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim()
        if (!text || ACTION_SECRET.test(text) || ACTION_INSTRUCTION.test(text)) return ''
        const redacted = text.replace(/(?:\/Users\/|\/home\/)[^/\s"':]+/gi, '~')
        return cleanStr(redacted, 180)
      }
      const resolveDispatchGrantTier = (it, res = null) => {
        if (!it || it.op !== 'dispatch') return ''
        const raw = typeof (res?.grantTier ?? it.grantTier) === 'string'
          ? (res?.grantTier ?? it.grantTier).trim().toLowerCase()
          : ''
        if (raw && ACTION_GRANT_TIERS.includes(raw)) return raw
        const wp = res?.writePaths ?? it.writePaths
        if (Array.isArray(wp) && wp.length === 0) return 'read_only'
        return ''
      }
      const resolveDispatchAllowedBranch = (it, res = null) => {
        if (!it || it.op !== 'dispatch') return ''
        const raw = typeof res?.allowedBranch === 'string' && res.allowedBranch.trim()
          ? res.allowedBranch.trim()
          : (typeof it.allowedBranch === 'string' ? it.allowedBranch.trim() : '')
        if (!raw || /[\r\n]/.test(raw)) return ''
        const clean = raw.replace(/[\p{Cc}\p{Cf}]/gu, '').trim()
        if (!clean || ACTION_SECRET.test(clean) || ACTION_INSTRUCTION.test(clean)) return ''
        return cleanStr(clean, 64)
      }
      const formatActionOpLabel = (it, res = null) => {
        if (it.op === 'steer') {
          const bh = normalizeSteerBehavior(it.behavior)
          return ct(`acOp_steer_${bh}`)
        }
        if (it.op === 'dispatch') {
          const tier = resolveDispatchGrantTier(it, res)
          if (tier === 'edit_commit_push') {
            const branch = resolveDispatchAllowedBranch(it, res)
            return branch
              ? tf(ct, 'acOp_dispatch_edit_commit_push_branch', { branch })
              : ct('acOp_dispatch_edit_commit_push')
          }
          if (tier === 'edit_commit') return ct('acOp_dispatch_edit_commit')
          if (tier === 'read_only') return ct('acOp_dispatch_read_only')
        }
        return COS_ACTION_OPS.has(it.op) ? ct(`acOp_${it.op}`) : (it.op || '…')
      }
      const actionOpTone = (it, res = null) => {
        if (it.op === 'dispatch') {
          const tier = resolveDispatchGrantTier(it, res)
          if (tier === 'edit_commit_push') return 'warning'
          if (tier === 'edit_commit') return 'info'
          if (tier === 'read_only') return 'neutral'
        }
        return 'outline'
      }
      const renderLinkedTaskRow = linkedTask => (linkedTask ? h('div', { className: 'cos-ac-sub' },
        h('span', { className: 'cos-ac-sub-k' }, ct('acLinkedTask')),
        linkedTask.identifier ? h('span', { className: 'cos-ac-sub-id' }, linkedTask.identifier) : null,
        h('span', { className: 'cos-ac-sub-t', title: linkedTask.title }, linkedTask.title)) : null)
      const parts = (...values) => [...new Set(values.filter(Boolean))].join(' · ')
      const change = (from, to) => from && to && from !== to ? from + ' → ' + to : to || from || ''
      const actionValue = (key, value) => tf(ct, 'ad' + key, { value })
      const actionGroup = (info, group) => !group ? '' : !info.multiGroup ? ct('acGroupSingle')
        : tf(ct, 'acGroupNamed', { group: tf(ct, 'adGroup', { n: info.groups.indexOf(group) + 1 }) })
      const actionError = code => ({
        missing: ct('adMissing'), unavailable: ct('adUnavailable'), forbidden: ct('adForbidden'),
        desk_missing: ct('adDeskMissing'), conflict: ct('adConflict'), changed: ct('adChanged'),
        github_write_unavailable: ct('adPrWriteUnavailable'),
        account_mismatch: ct('adPrAccountMismatch'),
        stale: ct('adPrStale'),
        pr_draft: ct('adPrDraft'),
        pr_conflict: ct('adPrConflict'),
        ci_failing: ct('adPrCiFailing'),
        unknown: ct('adPrUnknown'),
      })[code] || ct('adO_failed')
      const launchWarning = result => {
        const errDetail = formatActionErrorText(result?.error)
        if (result?.bookkeepingPending) return ct('acPendingRecord')
        if (result?.code === 'dispatch_precondition_failed') {
          return parts(
            errDetail || ct('acPrecondition'),
            result.taskId && tf(ct, 'acReuseTask', { id: result.identifier || result.taskId }),
          )
        }
        if (result?.unknown || result?.code === 'dispatch_outcome_unknown') {
          return parts(ct('acDispatchUnknown'), errDetail)
        }
        return errDetail || result?.executionWarning?.message || ''
      }
      const suggestedTier = info => {
        const tier = normalizeWorkerTier(info?.recommendedWorkerTier)
        return tier ? parts(tierLabelOf(tier), trLookup(ct, 'acTier_', info.workerTierReason)) : ''
      }
      const actionState = enabled => typeof enabled === 'boolean' ? ct(enabled ? 'adOn' : 'adOff') : ''
      const actionMode = mode => mode === 'autonomy_l2' ? ct('acLoopL2') : mode === 'report_only' ? ct('acLoopReport') : ''
      const watchLabel = watch => ct(watch === 'notify' ? 'tvNotify' : watch === 'inbox' ? 'tvInboxOnly' : 'adWatchDefault')
      const actionFlags = (it, watch) => parts(
        it.force && ct('adForce'), it.allowDuplicate && ct('adDuplicate'),
        !it.taskId && !it.identifier && trLookup(ct, 'adP_', it.priority),
        watchLabel(it.watch || watch),
      )
      const actionTime = (raw, kind, zone) => {
        if (!raw) return ''
        let value = actionText(raw)
        if (!value) return ''
        if (kind === 'daily') value = actionValue('Daily', value)
        else if (kind === 'weekly') value = actionValue('Weekly', value)
        else if (kind === 'every' || kind === 'after') value = actionValue(kind === 'every' ? 'Every' : 'After', value)
        else if (kind === 'cron') {
          const daily = /^(\d\d?) (\d\d?) \* \* \*$/.exec(value)
          const mins = /^\*\/(\d+) \* \* \* \*$/.exec(value)
          const hours = /^0 \*\/(\d+) \* \* \*$/.exec(value)
          if (daily) value = actionValue('Daily', daily[2].padStart(2, '0') + ':' + daily[1].padStart(2, '0'))
          else if (mins) value = actionValue('Minutes', mins[1])
          else if (hours) value = actionValue('Hours', hours[1])
          else if (value === '* * * * *') value = ct('adMinute')
          else if (value === '0 * * * *') value = ct('adHourly')
        }
        return [value, zone].filter(Boolean).join(' ')
      }
      const nextActionTime = d => {
        if (!(d.nextRunAt > 0)) return ''
        try {
          return actionValue('Next', new Date(d.nextRunAt).toLocaleString(undefined, {
            month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: d.timezone || undefined, timeZoneName: 'short',
          }))
        } catch { return '' }
      }

      const resolveClientProject = (projects, ref) => {
        if (!Array.isArray(projects) || !ref) return null
        const exact = projects.find(p => p?.id === ref)
        if (exact) return exact
        const lower = String(ref).trim().toLowerCase()
        if (!lower) return null
        return projects.find(p => {
          if (!p) return false
          if (p.id?.toLowerCase() === lower || p.key?.toLowerCase() === lower || p.name?.toLowerCase() === lower) return true
          if (typeof p.cwd === 'string' && p.cwd.trim()) {
            const base = p.cwd.trim().replace(/[\\/]+$/, '').split(/[\\/]/).pop() || ''
            if (base.toLowerCase() === lower) return true
          }
          return false
        }) ?? null
      }

      const clientProjectInScope = (desk, projectClaimMap, projectId) => {
        if (!desk || !projectId) return false
        if (desk.scope === 'projects') return Array.isArray(desk.projectIds) && desk.projectIds.includes(projectId)
        if (desk.scope === 'standalone') return Boolean(desk.defaultProjectId && desk.defaultProjectId === projectId)
        if (projectId === DEFAULT_PROJECT_ID) return true
        const claim = projectClaimMap?.[projectId]
        return !claim || claim.deskId === desk.id
      }

      const liveAction = (it, ctx, known) => {
        if (!ctx.desk || it.partial) return null
        const deskId = ctx.fromId
        const view = ctx.live.view(deskId)
        const kind = actionKind(it)
        if (kind === 'Desk') return { title: ctx.name, id: deskId }
        if (kind === 'Artifact') return null
        if (kind === 'Loop') {
          const row = view?.loops?.find(r => r.id === (known?.id || it.loopId))
          return row && { id: row.id, title: row.name, enabled: row.enabled, mode: row.mode, scheduleId: row.scheduleId }
        }
        if (kind === 'Schedule') {
          const id = known?.id || it.scheduleId
          const row = view?.schedules?.find(r => (id ? r.id === id : it.key && r.key === it.key))
          if (row && (!it.key || it.key === row.key)) return { id: row.id, title: row.title, enabled: row.active, loopId: row.loopId }
          return null
        }
        if (kind === 'Routine') {
          const row = view?.buckets?.dueRoutines?.find(r => r.id === it.routineId)
          return row && { id: row.id, title: row.title }
        }
        if (it.op === 'dispatch') {
          const row = (known?.id || it.taskId || known?.identifier || it.identifier)
            ? ctx.live.task({
                deskId, taskId: known?.id || it.taskId,
                identifier: known?.identifier || it.identifier, projectId: known?.projectId,
              })
            : null
          const projects = ctx.allBoardProjects ?? EMPTY_ARR
          const projectRef = row?.projectId || known?.projectId || it.projectId || (!row && !it.taskId && !it.identifier ? ctx.desk.defaultProjectId : '')
          let project = projectRef ? resolveClientProject(projects, projectRef) : null
          if (!project && !row && !it.taskId && !it.identifier && !projectRef) {
            project = projects.find(p => p.id === DEFAULT_PROJECT_ID && clientProjectInScope(ctx.desk, ctx.projectClaimMap, p.id))
              ?? projects.find(p => clientProjectInScope(ctx.desk, ctx.projectClaimMap, p.id))
              ?? projects[0]
              ?? null
          }
          if (project && !row && !clientProjectInScope(ctx.desk, ctx.projectClaimMap, project.id)) return null
          const defaults = ctx.desk.dispatchDefaults
          const useWorktree = typeof it.useWorktree === 'boolean' ? it.useWorktree : defaults?.useWorktree === true
          const rawCwd = it.cwd || project?.cwd || row?.cwd || ctx.desk.cwd || ''
          const normCwd = typeof rawCwd === 'string' ? rawCwd.trim().replace(/[\\/]+$/, '') : ''
          const workspaceName = normCwd ? normCwd.split(/[\\/]/).filter(Boolean).pop() : undefined
          const baseFields = {
            isNew: !row && !it.taskId && !it.identifier,
            useWorktree,
            ...(workspaceName ? { workspaceName } : {}),
            ...(useWorktree && it.branchName ? { branchName: it.branchName } : {}),
            ...(useWorktree && (it.baseRef || defaults?.baseRef) ? { baseRef: it.baseRef || defaults.baseRef } : {}),
            ...(it.roleId || ctx.desk.defaultRoleId ? { roleId: it.roleId || ctx.desk.defaultRoleId } : {}),
          }
          if (row) {
            return {
              ...baseFields,
              id: row.taskId, title: row.title, identifier: row.identifier,
              projectId: row.projectId || project?.id, projectName: row.projectName || project?.name,
              stageName: row.stage, state: row.state, statusId: row.statusId,
            }
          }
          return {
            ...baseFields,
            ...(project ? { projectId: project.id, projectName: project.name } : {}),
          }
        }
        const worker = kind === 'Worker'
        const row = ctx.live.task({
          deskId, taskId: (worker ? known?.taskId : known?.id) || it.taskId,
          identifier: known?.identifier || it.identifier, projectId: known?.projectId,
          sessionId: worker ? known?.id || it.sessionId : '',
        })
        if (!row) return null
        const stages = api.stagesForProject(ctx.allBoardStages, row.projectId)
        const target = it.op === 'mark_done' ? stages.find(s => s.category === 'completed')
          : stages.find(s => s.id === it.statusId) || stages.find(s => it.stage &&
            [s.name, s.category].some(v => v?.toLowerCase() === it.stage.toLowerCase()))
        return {
          id: worker ? row.sessionId : row.taskId, title: row.title, identifier: row.identifier,
          projectName: row.projectName, stageName: row.stage, state: row.state,
          statusId: row.statusId, targetStageName: target?.name, targetStatusId: target?.id,
        }
      }

      const actionSummary = (it, d, tr, intent) => {
        if (PR_ACTION_OPS.has(it.op)) {
          const repoRef = d.repo || it.repo ? `${d.repo || it.repo}#${d.prNumber || it.number || ''}` : ''
          const branchFlow = d.headRefName && d.baseRefName ? `${d.headRefName} → ${d.baseRefName}` : ''
          const shaShort = (d.headSha || it.expectedHeadSha || '').slice(0, 7)
          const account = d.viewerLogin || d.expectedAccount || it.expectedAccount
          const method = it.op === 'pr_merge' ? (d.mergeMethod || it.mergeMethod || '') : ''
          return parts(
            repoRef,
            branchFlow,
            shaShort,
            method && method.toUpperCase(),
            account && `@${account}`,
            intent && it.op === 'pr_fix_ci' && (it.engine || ''),
          )
        }
        const project = d.projectName
        if (it.op === 'set_stage' || it.op === 'mark_done') {
          const from = stageLabel(tr, d.stageName)
          const to = stageLabel(tr, d.targetStageName)
          if (!intent) return parts(project, from)
          return parts(project, d.statusId && d.statusId === d.targetStatusId && from
            ? actionValue('Already', from) : change(from, to || ct('adWaitStage')))
        }
        if (it.op === 'dispatch') {
          const isolated = d.useWorktree ?? (intent ? it.useWorktree : undefined)
          return parts(intent && d.isNew && ct('adNewTask'), project || (intent && ct('adWaitProject')),
            isolated === true ? ct('acExpWtIso') : isolated === false ? ct('acExpWtMain') : intent && ct('adWaitWorkspace'),
            actionText(d.workspaceName), isolated && actionText(d.branchName),
            actionText(d.roleId || (intent && it.roleId)),
            isolated && actionText(d.baseRef) && tf(ct, 'acExpBaseRef', { ref: actionText(d.baseRef) }),
            intent && d.workspaceConflict && ct('adConflictDir'), intent && actionFlags(it, d.watch))
        }
        if (it.op === 'steer') {
          return parts(project, d.id && actionValue('SessionCode', shortSid(d.id)),
            intent && (trLookup(ct, 'adS_', d.state) || ct('adUnknown')),
            intent && it.behavior === 'interrupt' && ct(it.message ? 'adAndSend' : 'acSteerPureAbort'))
        }
        if (it.op === 'shift') return intent ? parts(change(d.deskName || d.title, ct('adNewSession')), ct(it.handoffNote ? 'adWithNote' : 'adWithoutNote')) : ''
        if (it.op === 'run_routine') {
          const autoStart = it.autoStart ?? d.autoStart
          if (!intent || (it.partial && autoStart == null)) return project
          return parts(project, ct(autoStart ? 'adAuto' : 'adNoAuto'), autoStart && watchLabel(it.watch || d.watch))
        }
        if (it.op === 'open_artifact') return trLookup(ct, 'adS_', d.state) || actionText(d.state)
        const save = it.op.startsWith('upsert_')
        const remove = it.op === 'delete_loop'
        const timing = actionTime(d.timing, d.timingKind, d.timezone)
        const target = intent && save && actionTime(d.targetTiming || it.cron, d.targetTimingKind || 'cron', d.targetTimezone || it.timeZone || d.timezone)
        const state = actionState(d.enabled)
        const next = intent && !remove && actionState(d.targetEnabled ?? it.active ?? it.enabled)
        const sync = d.loopId && it.op.endsWith('_schedule') ? ct('adSyncLoop')
          : d.scheduleId && it.op.endsWith('_loop') ? ct('adSyncSchedule') : ''
        return parts(intent && save && typeof d.isNew === 'boolean' && ct(d.isNew ? 'adCreate' : 'adUpdate'),
          intent && save && d.targetTitle !== d.title && actionText(d.targetTitle),
          change(state, next), intent && (remove ? parts(d.scheduleId && ct('adRemoveSchedule'), ct('adKeep')) : sync),
          change(timing, target), !remove && nextActionTime(d),
          change(actionMode(d.mode), intent && actionMode(d.targetMode || it.mode)),
          change(d.projectNames?.join(', '), intent && d.targetProjectNames?.join(', ')))
      }

      function ContextNoticeRow({ role, node, defaultModel, disclosure, inBatch, sessionId, renderFactorySlot, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const payload = node?.source ? node : node?.data
        const notice = React.useMemo(() => parseCosContextNotice(payload), [payload])
        const deskCtx = useSlice(s => ({
          name: notice?.deskId ? (getLiveIndex(s.desks).view(notice.deskId)?.desk?.name || '') : '',
          fromId: notice?.deskId || findViewBySession(s, sessionId, true)?.desk?.id || '',
        }))
        if (!notice || !isFn(renderFactorySlot)) return null

        const deskLabel = notice.deskName || deskCtx.name || ''
        const fromDeskId = deskCtx.fromId
        const title = ct(`nt_${notice.kind}`)
        const entity = deskLabel ? `${title} · ${deskLabel}` : title
        const items = notice.items
        const errorCount = items.filter(it => it.status === 'error').length
        const urgentCount = items.filter(it => it.status === 'warning' || it.status === 'error').length
        const ongoingCount = items.filter(it => it.status === 'ongoing').length

        const stateDot = errorCount > 0
          ? 'error'
          : (urgentCount > 0
              ? 'warning'
              : (ongoingCount > 0 ? 'ongoing' : (notice.allClear || items.some(it => it.status === 'done') ? 'done' : undefined)))
        const icon = notice.kind === 'loop_run'
          ? 'schedule'
          : (notice.relaySource === 'desk_mail' ? 'agent' : (notice.relaySource ? 'webhook' : 'goal'))

        const sourceTagLabel = notice.relaySource === 'paseo-hub'
          ? ct('ntSrcPaseo')
          : (notice.relaySource === 'event-router'
              ? ct('ntSrcRouter')
              : (notice.relaySource === 'desk_mail' ? ct('ntSrcDeskMail') : ''))
        const tierTagLabel = notice.authTier === 'L2'
          ? ct('ntTierL2')
          : (notice.authTier === 'L3' && notice.relaySource ? ct('ntTierL3') : '')
        const loopModeTagLabel = notice.loopMode === 'autonomy_l2'
          ? ct('ntLoopL2')
          : (notice.loopMode === 'report_only' ? ct('ntLoopReport') : '')

        let statusLabel
        let statusTone
        let statusKind = ''
        if (urgentCount > 0) {
          statusLabel = tf(ct, 'ntAttn', { n: urgentCount })
          statusTone = errorCount > 0 ? 'danger' : 'warning'
          statusKind = 'attn'
        } else if (loopModeTagLabel) {
          statusLabel = loopModeTagLabel
          statusTone = notice.loopMode === 'autonomy_l2' ? 'warning' : 'neutral'
          statusKind = 'mode'
        } else if (tierTagLabel) {
          statusLabel = tierTagLabel
          statusTone = notice.authTier === 'L2' ? 'warning' : 'neutral'
          statusKind = 'tier'
        } else if (sourceTagLabel) {
          statusLabel = sourceTagLabel
          statusTone = 'info'
          statusKind = 'source'
        } else if (items.length > 0) {
          statusLabel = tf(ct, 'ntCount', { n: items.length })
          statusTone = 'neutral'
          statusKind = 'count'
        }

        const metadata = []
        if (loopModeTagLabel && statusKind !== 'mode') metadata.push({ label: ct('ntMode'), value: loopModeTagLabel })
        if (sourceTagLabel && statusKind !== 'source') metadata.push({ label: ct('ntSrc'), value: sourceTagLabel })
        if (tierTagLabel && statusKind !== 'tier') metadata.push({ label: ct('ntTier'), value: tierTagLabel })

        const hasTaskLink = it => looksLikeIdent(it.identifier)
          && !['desk_mail', 'router_event', 'paseo_event', 'loop_playbook', 'routine_due'].includes(it.kind)

        const openNoticeItem = it => {
          if (it.kind === 'loop_playbook' && it.playbookPath) openDeskPanel(notice.deskId || fromDeskId || null, null, 'wiki', it.playbookPath)
          else if (it.sessionId) openSession(it.sessionId, fromDeskId)
          else if (it.kind === 'routine_due' && it.identifier) openBoardRoutine({ routineId: it.identifier }, sessionId)
          else if (hasTaskLink(it)) openBoardTask({ identifier: it.identifier }, sessionId)
          else if (notice.deskId) openDeskPanel(notice.deskId)
        }

        let quickAction = null
        if (notice.kind === 'loop_run' && notice.loopPlaybookPath) {
          quickAction = {
            id: 'cos-playbook',
            label: ct('ntOpenPlaybook'),
            icon: 'instructions',
            onClick: () => openDeskPanel(notice.deskId || fromDeskId || null, null, 'wiki', notice.loopPlaybookPath),
          }
        } else if (items.length === 1) {
          const only = items[0]
          if (only.sessionId) {
            quickAction = { id: 'cos-worker', label: tr('opWrk'), icon: 'agent', onClick: () => openSession(only.sessionId, fromDeskId) }
          } else if (only.kind === 'routine_due' && only.identifier) {
            quickAction = { id: 'cos-routine', label: ct('ntOpenRt'), icon: 'schedule', onClick: () => openBoardRoutine({ routineId: only.identifier }, sessionId) }
          } else if (hasTaskLink(only)) {
            quickAction = { id: 'cos-task', label: ct('ntOpenTask'), icon: 'goal', onClick: () => openBoardTask({ identifier: only.identifier }, sessionId) }
          }
        } else if (notice.kind === 'shift_handoff' && notice.wikiIndex) {
          quickAction = {
            id: 'cos-wiki',
            label: ct('opWk'),
            icon: 'instructions',
            onClick: () => openDeskPanel(notice.deskId || null, null, 'wiki', 'index.md'),
          }
        }

        const humanizeRelayText = raw => {
          if (!raw || typeof raw !== 'string') return ''
          const text = raw.trim()
          const attnMatch = /^(?:([A-Z][A-Z0-9_-]*-\d+|task)\s+)?needs attention(?:\s*\(([^)]+)\))?\s*$/iu.exec(text)
          if (attnMatch) {
            const ident = attnMatch[1] && attnMatch[1].toLowerCase() !== 'task' ? attnMatch[1] : ''
            const detail = attnMatch[2] ? attnMatch[2].trim() : ''
            const reason = /interrupt|abort/iu.test(detail)
              ? ct('ntTurnInterrupted')
              : (/error|fail/iu.test(detail) ? ct('ntTurnFailed') : detail)
            const body = reason ? `${ct('ntTurnBlocked')}（${reason}）` : ct('ntTurnBlocked')
            return ident ? `${ident} ${body}` : body
          }
          const match = /^(?:([A-Z][A-Z0-9_-]*-\d+|task)\s+)?finished a turn\s*\(([^)]+)\)\s*$/iu.exec(text)
          if (!match) return text
          const ident = match[1] && match[1].toLowerCase() !== 'task' ? match[1] : ''
          const meta = match[2]
          const isCoord = /coordinator[-_\s]?only/iu.test(meta)
          const isReady = /\bready\b/iu.test(meta)
          const workerMatch = /worker\s*=\s*([^;]+)/iu.exec(meta)
          const workerState = workerMatch ? workerMatch[1].trim().toLowerCase() : ''
          const base = /error|fail/iu.test(workerState)
            ? ct('ntTurnFailed')
            : (/block|wait|attn|need/iu.test(workerState) ? ct('ntTurnBlocked') : ct('ntTurnDone'))
          const scope = isCoord ? ct('ntTurnCoord') : (isReady ? ct('ntTurnReady') : '')
          const body = scope ? `${base}（${scope}）` : base
          return ident ? `${ident} · ${body}` : body
        }

        const formatItemDetail = it => {
          if (it.kind === 'loop_playbook') return it.detail === 'autonomy_l2' ? ct('ntLoopL2') : ct('ntLoopReport')
          if (it.kind === 'desk_mail') return trLookup(ct, 'tvMail_', it.detail) || ct('ntSrcDeskMail')
          if (it.kind === 'needs_attention') return it.detail === 'needs_attention' ? tr('attn') : trLookup(tr, 'rs_', it.detail) || tr('attn')
          if (it.kind === 'running') return tr('run')
          if (it.kind === 'ready' || it.kind === 'turn_ready') return tr('stRd')
          if (it.kind === 'routine_due') return tr('kd_routine_due')
          if (it.kind === 'retro_candidate') return trLookup(tr, 'rr_', it.detail) || tr('rTag')
          if (it.kind === 'awaiting_review' || it.kind === 'no_session') return stageLabel(tr, it.detail) || tr('idle')
          if (it.status === 'error') return tr('rs_error')
          if (it.status === 'warning') return tr('attn')
          if (it.status === 'done') return ct('rcLiveDone')
          return trLookup(tr, 'kd_', it.detail)
        }

        const displaySourceSummary = humanizeRelayText(notice.sourceSummary)
        const displayItemTitle = it => humanizeRelayText(it.title) || it.title || it.identifier

        let summary
        if (items.length) {
          const priority = { error: 4, warning: 3, ongoing: 2, done: 1, idle: 0 }
          const first = items.reduce((best, item) => priority[item.status] > priority[best.status] ? item : best)
          const firstLabel = displayItemTitle(first)
          const brief = cleanStr(firstLabel, 64)
          summary = [
            brief,
            items.length === 1 && first.identifier !== brief && looksLikeIdent(first.identifier) ? first.identifier : '',
            formatItemDetail(first),
            items.length > 1 ? tf(ct, 'ntMore', { n: items.length - 1 }) : '',
          ].filter(Boolean).join(' · ')
        } else if (notice.handoffNote) {
          summary = ct('ntNote')
        } else if (notice.allClear) {
          summary = ct('ntClear')
        } else if (notice.scopedProjects) {
          summary = cleanStr(notice.scopedProjects, 80)
        } else {
          summary = displaySourceSummary || ct('ntEmpty')
        }

        const mdLines = []
        if (notice.handoffNote) mdLines.push(`${ct('ntNote')}: ${notice.handoffNote}`)
        if (notice.scopedProjects) mdLines.push(`${ct('ntProj')}: ${notice.scopedProjects}`)
        for (const it of items) {
          const det = formatItemDetail(it)
          const itTitle = displayItemTitle(it)
          const head = it.identifier && itTitle && itTitle !== it.identifier ? `${it.identifier} ${itTitle}` : (itTitle || it.identifier)
          mdLines.push(`- ${head}${det ? ` (${det})` : ''}`)
        }
        if (mdLines.length === 0) mdLines.push(notice.allClear ? ct('ntClear') : (displaySourceSummary || ct('ntEmpty')))
        if (notice.wikiIndex) mdLines.push(`${ct('ntWiki')}: ${notice.wikiIndex}`)
        const markdown = mdLines.join('\n')

        const body = h('div', { className: 'cos-cn-b', 'data-cos-notice': notice.kind },
          notice.handoffNote ? h('div', { className: 'cos-cn-meta' },
            h('span', { className: 'cos-cn-mk' }, ct('ntNote')),
            h('span', { className: 'cos-cn-mv', title: notice.handoffNote }, notice.handoffNote)) : null,
          notice.scopedProjects ? h('div', { className: 'cos-cn-meta' },
            h('span', { className: 'cos-cn-mk' }, ct('ntProj')),
            h('span', { className: 'cos-cn-mv', title: notice.scopedProjects }, notice.scopedProjects)) : null,
          items.length > 0 ? h('div', { className: 'cos-cn-ls' }, items.map((it, idx) => {
            const det = formatItemDetail(it)
            const clickable = Boolean(it.sessionId || hasTaskLink(it) || (it.kind === 'routine_due' && it.identifier) || it.playbookPath || notice.deskId)
            const itTitle = displayItemTitle(it)
            const rowInner = h(React.Fragment, null,
              h(StateDot, { state: it.status, size: 9 }),
              it.identifier ? h('span', { className: 'cos-cn-id', title: it.identifier }, it.identifier) : null,
              h('span', { className: 'cos-cn-tx', title: itTitle }, itTitle),
              det ? h('span', { className: 'cos-cn-dt', title: det }, det) : null,
              clickable && isComp(IconRightUpOutlineRegular) ? h('span', { className: 'cos-cn-go', 'aria-hidden': true }, h(IconRightUpOutlineRegular, { size: 12 })) : null)
            return clickable
              ? h('button', { key: `${it.identifier || idx}:${idx}`, type: 'button', className: 'cos-cn-row is-lk', onClick: () => openNoticeItem(it) }, rowInner)
              : h('div', { key: `${it.identifier || idx}:${idx}`, className: 'cos-cn-row' }, rowInner)
          })) : (!notice.handoffNote && !notice.scopedProjects ? (() => {
            const empText = notice.allClear ? ct('ntClear') : (displaySourceSummary || ct('ntEmpty'))
            return h('div', { className: 'cos-cn-emp', title: empText }, empText)
          })() : null),
          notice.wikiIndex ? h('div', { className: 'cos-cn-meta' },
            h('span', { className: 'cos-cn-mk' }, ct('ntWiki')),
            h('button', {
              type: 'button',
              className: 'cos-cn-wlk',
              title: notice.wikiIndex,
              onClick: () => openDeskPanel(notice.deskId || null, null, 'wiki', 'index.md'),
            }, notice.wikiIndex)) : null)

        const hoverPreview = items.length > 0 || notice.handoffNote || notice.scopedProjects
          ? h('div', { className: 'cos-cn-hv' },
            notice.handoffNote ? h('div', { className: 'cos-cn-hvm' }, `${ct('ntNote')}: ${notice.handoffNote}`) : null,
            notice.scopedProjects && !notice.handoffNote ? h('div', { className: 'cos-cn-hvm' }, `${ct('ntProj')}: ${notice.scopedProjects}`) : null,
            items.length > 0 ? h('ul', { className: 'cos-cn-hvl' }, items.slice(0, 6).map((it, idx) => {
              const det = formatItemDetail(it)
              const itTitle = displayItemTitle(it)
              return h('li', { key: `${it.identifier || idx}:${idx}`, className: 'cos-cn-hvr' },
                h(StateDot, { state: it.status, size: 7 }),
                it.identifier ? h('span', { className: 'cos-cn-id', title: it.identifier }, it.identifier) : null,
                h('span', { className: 'cos-cn-tx', title: itTitle }, itTitle),
                det ? h('span', { className: 'cos-cn-dt', title: det }, det) : null)
            })) : null,
            items.length > 6 ? h('div', { className: 'cos-cn-hvmr' }, tf(ct, 'ntMore', { n: items.length - 6 })) : null)
          : undefined

        const headerActions = quickAction
          ? h('button', {
            type: 'button',
            className: 'cos-ch-lk cos-cn-act',
            onClick: e => { e.stopPropagation(); quickAction.onClick() },
          }, quickAction.label, isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 12 }) : null)
          : undefined

        const actions = quickAction ? [{ ...quickAction, placement: 'toolbar' }] : undefined
        const rawText = defaultModel?.rawText ?? notice.rawText

        const model = {
          ...defaultModel,
          sourceKind: payload?.source?.kind ?? defaultModel?.sourceKind ?? 'chief-of-staff',
          stateDot,
          icon,
          entity,
          statusLabel,
          statusTone,
          summary,
          time: role === 'turn-trigger' ? (payload?.time ?? defaultModel?.time) : undefined,
          markdown,
          rawText,
          hasReadableView: true,
          metadata: metadata.length > 0 ? metadata : defaultModel?.metadata,
          expandable: true,
        }

        return renderFactorySlot('conversation.chat.event-notice.shell', {
          role: role || 'context',
          node: payload,
          model,
          disclosure,
          body,
          hoverPreview,
          headerActions,
          actions,
          inBatch,
        })
      }

      const taskCaption = (task, live) => {
        const title = task.title || live?.title || ct('rcTaskMissing')
        const ident = task.identifier || live?.identifier || shortSid(task.taskId)
        return ident && ident !== title ? `${title} · ${ident}` : title
      }

      const steerOutcome = result => {
        if (result.behavior !== 'interrupt') return ct(result.behavior === 'steer' ? 'rc_steer_steer' : 'rc_steer')
        const stopped = result.stopStatus === 'unknown' ? ct('acStopUnknown')
          : result.alreadyIdle || result.stopStatus === 'idle' ? ct('rcSteerAlreadyIdle')
            : result.cancelled || result.stopStatus === 'stopped' ? ct('rc_steer_interrupt') : ct('rcStopUnconfirmed')
        return parts(stopped, result.clearedCount > 0 && tf(ct, 'acCleared', { n: result.clearedCount }),
          result.sendStatus === 'unknown' ? ct('acSendUnknown') : resendOnly(result) ? ct('acSendFailed')
            : (result.prompted || result.sendStatus === 'queued') && ct('rcQueued'))
      }

      const liveIndexes = new WeakMap()
      function getLiveIndex(desks) {
        const source = desks ?? EMPTY_ARR
        const cached = liveIndexes.get(source)
        if (cached) return cached
        const views = new Map()
        const rows = new Map()
        const put = (map, key, value) => {
          if (key) map.set(key, map.has(key) ? null : value)
        }
        for (const view of source) {
          const deskId = view?.desk?.id
          if (!deskId) continue
          views.set(deskId, view)
          const byId = new Map()
          const byIdent = new Map()
          const bySession = new Map()
          rows.set(deskId, { byId, byIdent, bySession })
          for (const bucket of ['needsAttention', 'running', 'ready', 'awaitingReview', 'idleTasks', 'unblockedTodo', 'settledDispatched']) {
            for (const row of view.buckets?.[bucket] ?? []) {
              if (!row?.taskId || (row.deskId && row.deskId !== deskId)) continue
              const live = { ...row, deskId, bucket }
              put(byId, row.taskId, live)
              put(byIdent, row.identifier?.toLowerCase(), live)
              put(bySession, row.sessionId, live)
            }
          }
        }
        const index = {
          view: deskId => views.get(deskId) ?? null,
          task({ deskId, taskId, identifier, projectId, sessionId }) {
            const scoped = rows.get(deskId)
            if (!scoped) return null
            const uid = looksLikeIdent(taskId) ? '' : taskId
            const ident = (identifier || (!uid && taskId) || '').toLowerCase()
            const row = uid ? scoped.byId.get(uid) : ident ? scoped.byIdent.get(ident) : scoped.bySession.get(sessionId)
            if (!row || (sessionId && scoped.bySession.get(sessionId) !== row)) return null
            if (ident && scoped.byIdent.has(ident) && scoped.byIdent.get(ident) !== row) return null
            if (projectId && row.projectId !== projectId) return null
            if (!uid && ident && row.projectKey && !ident.startsWith(row.projectKey.toLowerCase() + '-')) return null
            return row
          },
        }
        liveIndexes.set(source, index)
        return index
      }

      function QuietReplyPill({ rawText }) {
        useLocaleRev()
        const [open, setOpen] = React.useState(false)
        return h('div', {
          className: 'cos-qr',
          'data-cos-quiet-reply': open ? 'expanded' : 'collapsed',
        },
        h('button', {
          type: 'button',
          className: 'cos-qr-pill',
          'aria-expanded': open,
          onClick: () => setOpen(v => !v),
        },
        h('span', { className: 'cos-qr-dot', 'aria-hidden': true }),
        h('span', { className: 'cos-qr-lb' }, ct('qrLabel')),
        h('span', { className: 'cos-qr-sep', 'aria-hidden': true }, '·'),
        h('span', { className: 'cos-qr-act' }, ct(open ? 'qrHide' : 'qrShow')),
        isComp(IconChevronRightOutlineRegular)
          ? h('span', { className: `cos-qr-ch${open ? ' is-o' : ''}`, 'aria-hidden': true }, h(IconChevronRightOutlineRegular, { size: 12 }))
          : null),
        open ? h('div', { className: 'cos-qr-body', 'data-cos-quiet-reply-raw': '' },
          h('pre', { className: 'cos-qr-raw' }, rawText),
          h('button', {
            type: 'button',
            className: 'cos-qr-cp',
            onClick: async () => {
              if (await copyIdText(rawText)) toastOk(ct('qrCopied'))
            },
          }, ct('qrCopy'))) : null)
      }

      function CosReceiptFence({ code, streaming }) {
        useLocaleRev()
        const parsed = React.useMemo(() => parseCosReceiptFence(code, Boolean(streaming)), [code, streaming])
        const [open, setOpen] = React.useState(false)
        const [invalidOpen, setInvalidOpen] = React.useState(true)
        const [showRaw, setShowRaw] = React.useState(false)
        const [copied, setCopied] = React.useState(false)
        const copyTimerRef = React.useRef(null)

        React.useEffect(() => () => {
          if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        }, [])

        const copyRaw = async (text, msgKey) => {
          if (!text) return
          if (await copyIdText(text)) {
            setCopied(true)
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
            copyTimerRef.current = setTimeout(() => setCopied(false), 1800)
            toastOk(ct(msgKey))
          }
        }

        if (parsed.phase === 'streaming') {
          return h('section', {
            className: 'cos-rf is-stream',
            'data-cos-receipt-fence': 'streaming',
            'data-text-interaction-exclude': '',
          },
          h('div', { className: 'cos-rf-stream', role: 'status' },
            isComp(StateDot)
              ? h(StateDot, { state: 'ongoing', size: 11 })
              : h('span', { className: 'cos-rf-dot is-review', 'aria-hidden': true }),
            h('span', { className: 'cos-rf-k' }, ct('rfStreaming'))))
        }

        if (parsed.phase === 'invalid') {
          const hasRaw = parsed.raw.trim().length > 0
          const statusKey = parsed.error === 'empty' ? 'rfEmpty' : 'rfInvalid'
          const headInner = h('span', { className: 'cos-rf-main' },
            h('span', { className: 'cos-rf-lead' },
              isComp(IconWarningTriangleOutlineRegular)
                ? h('span', { className: 'cos-rf-ic is-warn', 'aria-hidden': true }, h(IconWarningTriangleOutlineRegular, { size: 12 }))
                : h('span', { className: 'cos-rf-dot is-warn', 'aria-hidden': true }),
              h('span', { className: 'cos-rf-k' }, ct('rfTitle')),
              h('span', { className: 'cos-rf-sep', 'aria-hidden': true }, '·'),
              h('span', { className: 'cos-rf-st is-warn' }, ct(statusKey))))
          return h('section', {
            className: 'cos-rf',
            'data-cos-receipt-fence': 'invalid',
            'data-open': hasRaw && invalidOpen ? '1' : '0',
            'data-text-interaction-exclude': '',
          },
          hasRaw
            ? h('button', {
                type: 'button',
                className: 'cos-rf-bar',
                'aria-expanded': invalidOpen,
                onClick: () => setInvalidOpen(v => !v),
              },
              headInner,
              isComp(IconChevronRightOutlineRegular)
                ? h('span', { className: `cos-rf-ch${invalidOpen ? ' is-o' : ''}`, 'aria-hidden': true }, h(IconChevronRightOutlineRegular, { size: 12 }))
                : null)
            : h('div', { className: 'cos-rf-bar' }, headInner),
          hasRaw && invalidOpen
            ? h('div', { className: 'cos-rf-body' },
                h('div', { className: 'cos-rf-inv-hd' },
                  h('span', { className: 'cos-rf-inv-h' }, ct('rfInvalidHint')),
                  h('button', {
                    type: 'button',
                    className: 'cos-rf-act',
                    onClick: () => copyRaw(parsed.raw.trim(), 'qrCopied'),
                  },
                  isComp(IconCopyOutlineRegular) ? h(IconCopyOutlineRegular, { size: 11 }) : null,
                  h('span', null, copied ? ct('qrCopied') : ct('rfCopyRaw')))),
                h('pre', { className: 'cos-rf-raw', 'data-cos-receipt-raw': '' },
                  h('code', null, parsed.raw)))
            : null)
        }

        const r = parsed.receipt
        const checks = Array.isArray(r.checks) ? r.checks : EMPTY_ARR
        const files = Array.isArray(r.changedFiles) ? r.changedFiles : EMPTY_ARR
        const unverified = Array.isArray(r.unverified) ? r.unverified : EMPTY_ARR
        const commits = Array.isArray(r.commits) ? r.commits : EMPTY_ARR

        let passCount = 0
        let failCount = 0
        let skipCount = 0
        for (const c of checks) {
          if (c.status === 'pass') passCount += 1
          else if (c.status === 'fail') failCount += 1
          else skipCount += 1
        }

        const pills = []
        if (r.mode) {
          pills.push({ key: 'mode', cls: '', text: ct(`rfMode_${r.mode}`) })
        }
        if (checks.length > 0) {
          if (failCount > 0) {
            pills.push({ key: 'chk', cls: 'is-er', text: tf(ct, 'rfChkFail', { fail: failCount, total: checks.length }) })
          } else if (passCount === checks.length) {
            pills.push({ key: 'chk', cls: 'is-ok', text: tf(ct, 'rfChkPassAll', { pass: passCount, total: checks.length }) })
          } else if (passCount > 0) {
            pills.push({ key: 'chk', cls: '', text: tf(ct, 'rfChkMixed', { pass: passCount, total: checks.length }) })
          } else {
            pills.push({ key: 'chk', cls: '', text: tf(ct, 'rfChkSkipOnly', { skip: skipCount }) })
          }
        }
        if (files.length > 0) {
          pills.push({
            key: 'files',
            cls: '',
            text: files.length === 1 ? ct('rfFilesOne') : tf(ct, 'rfFilesMany', { n: files.length }),
          })
        }
        if (unverified.length > 0) {
          pills.push({
            key: 'unv',
            cls: 'is-wn',
            text: unverified.length === 1 ? ct('rfUnvOne') : tf(ct, 'rfUnvMany', { n: unverified.length }),
          })
        } else if (r.verificationBlocked) {
          pills.push({ key: 'unv', cls: 'is-wn', text: ct('rfVerBlocked') })
        }

        const renderStatusIcon = () => {
          if (r.status === 'done' && isComp(IconCheckOutlineRegular)) {
            return h('span', { className: 'cos-rf-ic is-done', 'aria-hidden': true }, h(IconCheckOutlineRegular, { size: 12 }))
          }
          if ((r.status === 'failed' || r.status === 'blocked') && isComp(IconWarningTriangleOutlineRegular)) {
            return h('span', { className: `cos-rf-ic is-${r.status}`, 'aria-hidden': true }, h(IconWarningTriangleOutlineRegular, { size: 12 }))
          }
          return h('span', { className: `cos-rf-dot is-${r.status}`, 'aria-hidden': true })
        }

        const gitTotal = commits.length + (r.pushedRef ? 1 : 0)
        const gitLabel = commits.length > 0 && r.pushedRef
          ? ct('rfSecGit')
          : (commits.length > 0 ? ct('rfSecCommits') : ct('rfSecPush'))
        const renderCommitChip = sha => h('button', {
          key: sha,
          type: 'button',
          className: 'cos-rf-sha',
          title: sha,
          onClick: async () => {
            if (await copyIdText(sha)) toastOk(tf(ct, 'rfShaCopied', { sha: sha.slice(0, 7) }))
          },
        }, sha.slice(0, 7))

        const rawDisplay = showRaw
          ? (() => {
              try { return JSON.stringify(parsed.parsedRaw, null, 2) } catch { return parsed.raw }
            })()
          : ''

        return h('section', {
          className: 'cos-rf',
          'data-cos-receipt-fence': 'ready',
          'data-status': r.status,
          'data-open': open ? '1' : '0',
          'data-text-interaction-exclude': '',
        },
        h('button', {
          type: 'button',
          className: 'cos-rf-bar',
          'aria-expanded': open,
          'aria-label': open ? ct('rfCollapse') : ct('rfExpand'),
          onClick: () => setOpen(v => !v),
        },
        h('span', { className: 'cos-rf-main' },
          h('span', { className: 'cos-rf-lead' },
            renderStatusIcon(),
            h('span', { className: 'cos-rf-k' }, ct('rfTitle')),
            h('span', { className: 'cos-rf-sep', 'aria-hidden': true }, '·'),
            h('span', { className: `cos-rf-st is-${r.status}` }, ct(`rfSt_${r.status}`))),
          pills.length > 0
            ? h('span', { className: 'cos-rf-pills' },
                pills.map(p => h('span', { key: p.key, className: `cos-rf-pill${p.cls ? ` ${p.cls}` : ''}` }, p.text)))
            : null),
        isComp(IconChevronRightOutlineRegular)
          ? h('span', { className: `cos-rf-ch${open ? ' is-o' : ''}`, 'aria-hidden': true }, h(IconChevronRightOutlineRegular, { size: 12 }))
          : null),
        open
          ? h('div', { className: 'cos-rf-body', 'data-cos-receipt-body': '' },
              r.summary ? h('p', { className: 'cos-rf-sum' }, r.summary) : null,
              checks.length > 0
                ? h('div', { className: 'cos-rf-sec' },
                    h('div', { className: 'cos-rf-lbl' },
                      h('span', null, ct('rfSecChecks')),
                      checks.length > 1 ? h('span', { className: 'cos-rf-cnt' }, String(checks.length)) : null),
                    h('div', { className: 'cos-rf-chks' },
                      checks.map((c, idx) => h('div', { key: `${c.cmd}:${idx}`, className: 'cos-rf-chk' },
                        h('span', { className: `cos-rf-cst is-${c.status}` }, ct(`rfChk_${c.status}`)),
                        h('code', { className: 'cos-rf-cmd' }, c.cmd),
                        c.detail ? h('span', { className: 'cos-rf-cdet' }, c.detail) : null))))
                : null,
              files.length === 1
                ? h('div', { className: 'cos-rf-kv' },
                    h('span', { className: 'cos-rf-lbl' }, ct('rfSecFiles')),
                    h('code', { className: 'cos-rf-path' }, files[0]))
                : files.length > 1
                  ? h('div', { className: 'cos-rf-sec' },
                      h('div', { className: 'cos-rf-lbl' },
                        h('span', null, ct('rfSecFiles')),
                        h('span', { className: 'cos-rf-cnt' }, String(files.length))),
                      h('div', { className: 'cos-rf-chips' },
                        files.map(f => h('code', { key: f, className: 'cos-rf-path' }, f))))
                  : null,
              gitTotal === 1
                ? h('div', { className: 'cos-rf-kv' },
                    h('span', { className: 'cos-rf-lbl' }, gitLabel),
                    commits.length === 1
                      ? renderCommitChip(commits[0])
                      : h('code', { className: 'cos-rf-ref' }, `→ ${r.pushedRef}`))
                : gitTotal > 1
                  ? h('div', { className: 'cos-rf-sec' },
                      h('div', { className: 'cos-rf-lbl' }, gitLabel),
                      h('div', { className: 'cos-rf-chips' },
                        commits.map(renderCommitChip),
                        r.pushedRef ? h('code', { key: 'ref', className: 'cos-rf-ref' }, `→ ${r.pushedRef}`) : null))
                  : null,
              (unverified.length > 0 || r.verificationBlocked)
                ? h('div', { className: 'cos-rf-sec' },
                    h('div', { className: 'cos-rf-lbl' },
                      h('span', null, ct('rfSecUnverified')),
                      unverified.length > 1 ? h('span', { className: 'cos-rf-cnt' }, String(unverified.length)) : null,
                      r.verificationBlocked ? h('span', { className: 'cos-rf-pill is-wn' }, ct('rfVerBlocked')) : null),
                    unverified.length === 1
                      ? h('span', { className: 'cos-rf-txt' }, unverified[0])
                      : unverified.length > 1
                        ? h('ul', { className: 'cos-rf-ul' }, unverified.map((u, idx) => h('li', { key: idx }, u)))
                        : null)
                : null,
              r.recoveryPoint
                ? h('div', { className: 'cos-rf-kv' },
                    h('span', { className: 'cos-rf-lbl' }, ct('rfSecRecovery')),
                    h('span', { className: 'cos-rf-txt' }, r.recoveryPoint))
                : null,
              r.nextAction
                ? h('div', { className: 'cos-rf-kv' },
                    h('span', { className: 'cos-rf-lbl' }, ct('rfSecNext')),
                    h('span', { className: `cos-rf-next ${r.nextAction === 'none' ? 'is-m' : 'is-a'}` }, ct(`rfNext_${r.nextAction}`)))
                : null,
              h('div', { className: 'cos-rf-ft' },
                h('button', {
                  type: 'button',
                  className: 'cos-rf-act',
                  'aria-expanded': showRaw,
                  onClick: () => setShowRaw(v => !v),
                },
                isComp(IconCodeOutlineRegular) ? h(IconCodeOutlineRegular, { size: 11 }) : null,
                h('span', null, ct(showRaw ? 'rfRawHide' : 'rfRawShow'))),
                h('button', {
                  type: 'button',
                  className: 'cos-rf-act',
                  onClick: () => copyRaw(parsed.raw.trim(), 'rfCopied'),
                },
                copied
                  ? (isComp(IconCheckOutlineRegular) ? h(IconCheckOutlineRegular, { size: 11 }) : null)
                  : (isComp(IconCopyOutlineRegular) ? h(IconCopyOutlineRegular, { size: 11 }) : null),
                h('span', null, copied ? ct('qrCopied') : ct('rfCopy')))),
              showRaw
                ? h('pre', { className: 'cos-rf-raw', 'data-cos-receipt-raw': '' }, h('code', null, rawDisplay))
                : null)
          : null)
      }

      function CosDispatchContextBar({ node, raw, interactive = true, sessionId }) {
        useLocaleRev()
        const fallbackData = node?.data ?? null
        const parsed = React.useMemo(() => parseCosDispatchContext(raw, fallbackData), [raw, fallbackData])
        const [open, setOpen] = React.useState(false)
        const [showRaw, setShowRaw] = React.useState(false)
        const [copied, setCopied] = React.useState(false)
        const copyTimerRef = React.useRef(null)

        React.useEffect(() => () => {
          if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        }, [])

        const copyRawText = async () => {
          const text = parsed?.raw || (typeof raw === 'string' ? raw.trim() : '')
          if (!text) return
          if (await copyIdText(text)) {
            setCopied(true)
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
            copyTimerRef.current = setTimeout(() => setCopied(false), 1800)
            toastOk(ct('dcCopied'))
          }
        }

        const copyPathValue = async p => {
          if (!p) return
          if (await copyIdText(p)) toastOk(ct('dcPathCopied'))
        }

        if (!parsed) {
          return typeof raw === 'string' && raw ? h('span', null, raw) : null
        }

        const shared = parsed.shared
        const binding = parsed.binding
        const task = binding?.boundTask ?? null
        const deskLabel = shared?.deskName || shared?.deskId || ''
        const deskId = shared?.deskId || ''
        const effectiveGrant = binding?.grantTier || (binding?.inferredReadOnly ? 'read_only' : null)
        const writePaths = binding?.writePaths ?? null
        const readPaths = binding?.readPaths ?? null
        const wikiCount = shared ? shared.wikiPages.length : 0
        const noteCount = shared ? shared.recentNotes.length : 0
        const hasWiki = Boolean(shared && (shared.wikiIndexPath || wikiCount > 0))

        const primaryLabel = task?.id
          || deskLabel
          || ct(binding ? 'dcBindingOnly' : 'dcSharedOnly')

        if (!interactive) {
          const inlineParts = [ct('dcTitle')]
          if (task?.id) inlineParts.push(task.id)
          if (deskLabel) inlineParts.push(deskLabel)
          if (effectiveGrant) inlineParts.push(ct(`dcGrant_${effectiveGrant}`))
          return h('span', {
            className: 'cos-dc-inl',
            'data-cos-dispatch-context': 'inline',
          }, inlineParts.join(' · '))
        }

        const pills = []
        if (task?.id && deskLabel) {
          pills.push({ key: 'desk', cls: '', text: deskLabel })
        }
        if (effectiveGrant) {
          const gCls = effectiveGrant === 'edit_commit_push'
            ? 'is-wn'
            : (effectiveGrant === 'edit_commit' ? 'is-pr' : '')
          pills.push({ key: 'grant', cls: gCls, text: ct(`dcGrant_${effectiveGrant}`) })
        }
        if (Array.isArray(writePaths)) {
          if (writePaths.length === 0) {
            if (effectiveGrant !== 'read_only') {
              pills.push({ key: 'write', cls: '', text: ct('dcWriteNone') })
            }
          } else {
            pills.push({
              key: 'write',
              cls: '',
              text: writePaths.length === 1
                ? ct('dcWriteOne')
                : tf(ct, 'dcWriteMany', { n: writePaths.length }),
            })
          }
        }
        if (hasWiki && wikiCount > 0 && noteCount > 0) {
          pills.push({
            key: 'wiki',
            cls: '',
            text: noteCount === 1
              ? tf(ct, 'dcWikiOneNote', { w: wikiCount })
              : tf(ct, 'dcWikiNotes', { w: wikiCount, n: noteCount }),
          })
        } else if (hasWiki && wikiCount > 0) {
          pills.push({ key: 'wiki', cls: '', text: tf(ct, 'dcWikiPages', { w: wikiCount }) })
        } else if (hasWiki && noteCount > 0) {
          pills.push({
            key: 'wiki',
            cls: '',
            text: noteCount === 1 ? ct('dcWikiWithOneNote') : tf(ct, 'dcWikiWithNotes', { n: noteCount }),
          })
        } else if (hasWiki) {
          pills.push({ key: 'wiki', cls: '', text: ct('dcWikiOnly') })
        } else if (noteCount > 0) {
          pills.push({
            key: 'notes',
            cls: '',
            text: noteCount === 1 ? ct('dcNotesOne') : tf(ct, 'dcNotesMany', { n: noteCount }),
          })
        }

        const capLabel = cap => (COS_DC_CAP_KEYS.has(cap) ? ct(`dcCap_${cap}`) : cap)
        const dispatchShort = binding?.dispatchId ? binding.dispatchId.slice(0, 8) : ''
        const canOpenTask = Boolean(isFn(openBoardTask) && (task?.uid || task?.id))
        const canOpenDesk = Boolean(isFn(openDeskPanel) && deskId)

        return h('span', {
          className: 'cos-dc',
          role: 'group',
          'aria-label': ct('dcTitle'),
          'data-cos-dispatch-context': open ? 'open' : 'collapsed',
          'data-leading': parsed.leading ? '' : undefined,
          'data-grant': effectiveGrant || undefined,
          'data-text-interaction-exclude': '',
        },
        h('button', {
          type: 'button',
          className: 'cos-dc-bar',
          'aria-expanded': open,
          'aria-label': ct(open ? 'dcCollapse' : 'dcExpand'),
          onClick: () => setOpen(v => !v),
        },
        h('span', { className: 'cos-dc-main' },
          h('span', { className: 'cos-dc-lead' },
            isComp(IconCompass)
              ? h('span', { className: 'cos-dc-ic', 'aria-hidden': true }, h(IconCompass, { size: 12 }))
              : h('span', { className: 'cos-dc-dot', 'aria-hidden': true }),
            h('span', { className: 'cos-dc-k' }, ct('dcTitle')),
            h('span', { className: 'cos-dc-sep', 'aria-hidden': true }, '·'),
            h('span', { className: 'cos-dc-st' }, primaryLabel)),
          pills.length > 0
            ? h('span', { className: 'cos-dc-pills' },
                pills.map(p => h('span', { key: p.key, className: `cos-dc-pill${p.cls ? ` ${p.cls}` : ''}` }, p.text)))
            : null),
        isComp(IconChevronRightOutlineRegular)
          ? h('span', { className: `cos-dc-ch${open ? ' is-o' : ''}`, 'aria-hidden': true }, h(IconChevronRightOutlineRegular, { size: 12 }))
          : null),
        open
          ? h('span', { className: 'cos-dc-body', 'data-cos-dispatch-body': '' },
              (task || dispatchShort)
                ? h('span', { className: 'cos-dc-kv' },
                    h('span', { className: 'cos-dc-lbl' }, ct('dcSecTask')),
                    h('span', { className: 'cos-dc-chips' },
                      task
                        ? (canOpenTask
                            ? h('button', {
                                type: 'button',
                                className: 'cos-dc-link',
                                title: task.path || task.uid || task.id,
                                onClick: () => openBoardTask({ taskId: task.uid, identifier: task.id }, sessionId),
                              }, task.id || task.uid)
                            : h('code', { className: 'cos-dc-path' }, task.id || task.uid))
                        : null,
                      task?.rev != null ? h('span', { className: 'cos-dc-meta' }, tf(ct, 'dcRev', { rev: task.rev })) : null,
                      dispatchShort
                        ? h('button', {
                            type: 'button',
                            className: 'cos-dc-code-btn',
                            title: binding.dispatchId,
                            onClick: async () => {
                              if (await copyIdText(binding.dispatchId)) toastOk(tf(ct, 'dcIdCopied', { id: dispatchShort }))
                            },
                          }, `#${dispatchShort}`)
                        : null))
                : null,
              deskLabel
                ? h('span', { className: 'cos-dc-kv' },
                    h('span', { className: 'cos-dc-lbl' }, ct('dcSecDesk')),
                    h('span', { className: 'cos-dc-chips' },
                      canOpenDesk
                        ? h('button', {
                            type: 'button',
                            className: 'cos-dc-link',
                            onClick: () => openDeskPanel(deskId),
                          }, deskLabel)
                        : h('span', { className: 'cos-dc-txt' }, deskLabel),
                      deskId && shared.deskName && deskId !== shared.deskName
                        ? h('code', { className: 'cos-dc-path' }, deskId)
                        : null))
                : null,
              (effectiveGrant || (binding?.capabilities?.length ?? 0) > 0 || binding?.allowedBranch || binding?.requestedBaseRef)
                ? h('span', { className: 'cos-dc-kv' },
                    h('span', { className: 'cos-dc-lbl' }, ct('dcSecGrant')),
                    h('span', { className: 'cos-dc-chips' },
                      effectiveGrant
                        ? h('span', {
                            className: `cos-dc-pill${effectiveGrant === 'edit_commit_push' ? ' is-wn' : (effectiveGrant === 'edit_commit' ? ' is-pr' : '')}`,
                          }, ct(`dcGrant_${effectiveGrant}`))
                        : null,
                      ...(binding?.capabilities ?? EMPTY_ARR).map(cap => h('span', { key: cap, className: 'cos-dc-cap' }, capLabel(cap))),
                      binding?.allowedBranch
                        ? h('code', { className: 'cos-dc-ref' }, tf(ct, 'dcBranch', { name: binding.allowedBranch }))
                        : null,
                      binding?.requestedBaseRef
                        ? h('code', { className: 'cos-dc-path' }, tf(ct, 'dcBaseRef', { ref: binding.requestedBaseRef }))
                        : null))
                : null,
              (Array.isArray(writePaths) || binding?.writeScope)
                ? h('span', { className: 'cos-dc-sec' },
                    h('span', { className: 'cos-dc-lbl' },
                      h('span', null, ct('dcSecWrite')),
                      Array.isArray(writePaths) && writePaths.length > 1
                        ? h('span', { className: 'cos-dc-cnt' }, String(writePaths.length))
                        : null),
                    Array.isArray(writePaths)
                      ? (writePaths.length === 0
                          ? h('span', { className: 'cos-dc-txt' }, ct('dcReadOnlyPaths'))
                          : h('span', { className: 'cos-dc-chips' },
                              writePaths.map(p => h('code', { key: p, className: 'cos-dc-path' }, p))))
                      : null,
                    binding?.writeScope ? h('span', { className: 'cos-dc-txt' }, binding.writeScope) : null)
                : null,
              Array.isArray(readPaths) && readPaths.length > 0
                ? h('span', { className: 'cos-dc-sec' },
                    h('span', { className: 'cos-dc-lbl' },
                      h('span', null, ct('dcSecRead')),
                      readPaths.length > 1 ? h('span', { className: 'cos-dc-cnt' }, String(readPaths.length)) : null),
                    h('span', { className: 'cos-dc-chips' },
                      readPaths.map(p => h('code', { key: p, className: 'cos-dc-path' }, p))))
                : null,
              binding?.inputs?.length > 0
                ? h('span', { className: 'cos-dc-kv' },
                    h('span', { className: 'cos-dc-lbl' }, ct('dcSecInputs')),
                    h('span', { className: 'cos-dc-chips' },
                      binding.inputs.map(inp => (isFn(openBoardTask) && (inp.uid || inp.id)
                        ? h('button', {
                            key: inp.uid || inp.id,
                            type: 'button',
                            className: 'cos-dc-link',
                            title: inp.path || inp.uid || inp.id,
                            onClick: () => openBoardTask({ taskId: inp.uid, identifier: inp.id }, sessionId),
                          }, inp.id || inp.uid)
                        : h('code', { key: inp.uid || inp.id, className: 'cos-dc-path' }, inp.id || inp.uid)))))
                : null,
              binding?.targetStage
                ? h('span', { className: 'cos-dc-kv' },
                    h('span', { className: 'cos-dc-lbl' }, ct('dcSecTarget')),
                    h('span', { className: 'cos-dc-txt' }, binding.targetStage))
                : null,
              hasWiki
                ? h('span', { className: 'cos-dc-sec' },
                    h('span', { className: 'cos-dc-sec-hd' },
                      h('span', { className: 'cos-dc-lbl' },
                        h('span', null, ct('dcSecWiki')),
                        wikiCount > 0 ? h('span', { className: 'cos-dc-cnt' }, String(wikiCount)) : null),
                      canOpenDesk
                        ? h('button', {
                            type: 'button',
                            className: 'cos-dc-act',
                            onClick: () => openDeskPanel(deskId, null, 'wiki', 'index.md'),
                          }, ct('dcOpenWiki'))
                        : null),
                    wikiCount > 0
                      ? h('span', { className: 'cos-dc-chips' },
                          shared.wikiPages.map(page => (canOpenDesk
                            ? h('button', {
                                key: page,
                                type: 'button',
                                className: 'cos-dc-code-btn',
                                onClick: () => openDeskPanel(deskId, null, 'wiki', page),
                              }, page)
                            : h('code', { key: page, className: 'cos-dc-path' }, page))))
                      : (shared.wikiIndexPath
                          ? h('button', {
                              type: 'button',
                              className: 'cos-dc-code-btn',
                              title: shared.wikiIndexPath,
                              onClick: () => copyPathValue(shared.wikiIndexPath),
                            }, shortFolderPath(shared.wikiIndexPath))
                          : null))
                : null,
              noteCount > 0
                ? h('span', { className: 'cos-dc-sec' },
                    h('span', { className: 'cos-dc-lbl' },
                      h('span', null, ct('dcSecNotes')),
                      noteCount > 1 ? h('span', { className: 'cos-dc-cnt' }, String(noteCount)) : null),
                    h('span', { className: 'cos-dc-notes' },
                      shared.recentNotes.map((note, idx) => h('button', {
                        key: `${note.path}:${idx}`,
                        type: 'button',
                        className: 'cos-dc-note',
                        title: note.path,
                        onClick: () => copyPathValue(note.path),
                      }, note.title))))
                : null,
              shared?.writableNotePath
                ? h('span', { className: 'cos-dc-kv' },
                    h('span', { className: 'cos-dc-lbl' }, ct('dcSecNoteOut')),
                    h('button', {
                      type: 'button',
                      className: 'cos-dc-code-btn',
                      title: shared.writableNotePath,
                      onClick: () => copyPathValue(shared.writableNotePath),
                    }, pathTailName(shared.writableNotePath)))
                : (shared?.workerNotesDir
                    ? h('span', { className: 'cos-dc-kv' },
                        h('span', { className: 'cos-dc-lbl' }, ct('dcSecNotesDir')),
                        h('button', {
                          type: 'button',
                          className: 'cos-dc-code-btn',
                          title: shared.workerNotesDir,
                          onClick: () => copyPathValue(shared.workerNotesDir),
                        }, shortFolderPath(shared.workerNotesDir)))
                    : null),
              shared?.executionNote
                ? h('span', { className: 'cos-dc-kv' },
                    h('span', { className: 'cos-dc-lbl' }, ct('dcSecExec')),
                    h('span', { className: 'cos-dc-txt' }, shared.executionNote))
                : null,
              h('span', { className: 'cos-dc-ft' },
                h('button', {
                  type: 'button',
                  className: 'cos-dc-act',
                  'aria-expanded': showRaw,
                  onClick: () => setShowRaw(v => !v),
                },
                isComp(IconCodeOutlineRegular) ? h(IconCodeOutlineRegular, { size: 11 }) : null,
                h('span', null, ct(showRaw ? 'dcRawHide' : 'dcRawShow'))),
                h('button', {
                  type: 'button',
                  className: 'cos-dc-act',
                  onClick: copyRawText,
                },
                copied
                  ? (isComp(IconCheckOutlineRegular) ? h(IconCheckOutlineRegular, { size: 11 }) : null)
                  : (isComp(IconCopyOutlineRegular) ? h(IconCopyOutlineRegular, { size: 11 }) : null),
                h('span', null, copied ? ct('qrCopied') : ct('dcCopy')))),
              showRaw
                ? h('span', { className: 'cos-dc-raw', 'data-cos-dispatch-raw': '' }, h('code', null, parsed.raw))
                : null)
          : null)
      }

      function TurnReceiptCard({ turn, sessionId, useChat, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const storeSlice = useSlice(s => {
          const view = findViewBySession(s, sessionId, true)
          return {
            isCos: Boolean(view),
            desk: view?.desk ?? null,
            desks: s.desks,
            busy: s.busy,
            defaultDeskId: s.defaultDeskId,
            allBoardStages: s.allBoardStages,
          }
        })

        const liveIdx = getLiveIndex(storeSlice.desks)

        const selCacheRef = React.useRef({ snap: null, turn: null, isCos: false, sig: '', list: EMPTY_ARR })
        const turnNum = typeof turn === 'number' ? turn : turn?.turn
        const useReadChat = isFn(useChat) ? useChat : () => EMPTY_ARR
        const receipts = useReadChat(snapshot => {
          const c = selCacheRef.current
          if (c.snap === snapshot && c.turn === turnNum && c.isCos === storeSlice.isCos) return c.list
          const next = collectTurnCosReceipts(snapshot, turnNum, storeSlice.isCos, extractToolText)
          const sig = receiptListSig(next)
          if (sig === c.sig) {
            c.snap = snapshot
            c.turn = turnNum
            c.isCos = storeSlice.isCos
            return c.list
          }
          c.snap = snapshot
          c.turn = turnNum
          c.isCos = storeSlice.isCos
          c.sig = sig
          c.list = next
          return next
        })

        const rowCtx = useRowContextMenu({
          tr,
          desk: storeSlice.desk,
          busy: storeSlice.busy,
          defaultDeskId: storeSlice.defaultDeskId,
          allBoardStages: storeSlice.allBoardStages,
          sessionId,
          btnCls: 'cos-rc-ib',
        })
        const hasRunningDispatch = Array.isArray(receipts) && receipts.some(r => r.kind === 'dispatch' && r.status === 'running')
        const modelCatalog = useChatModelCatalog(hasRunningDispatch)
        const [expandedTurn, setExpandedTurn] = React.useState(null)

        if (!receipts || receipts.length === 0) return null

        const successCount = receipts.filter(successfulReceipt).length
        const grouped = successCount > 1
        const expanded = expandedTurn?.turnNum === turnNum && expandedTurn?.sessionId === sessionId
        const visible = grouped && !expanded ? receipts.filter(r => !successfulReceipt(r)) : receipts

        const renderReceiptRow = r => {
          const effDeskId = r.deskId || storeSlice.desk?.id || ''
          const targetDesk = liveIdx.view(effDeskId)?.desk
          const isTask = r.kind === 'dispatch' || r.kind === 'steer' || r.kind === 'board'
          const live = isTask && r.action !== 'delete' ? liveIdx.task({ ...r, deskId: effDeskId }) : null
          const effTaskId = r.taskId || live?.taskId || ''
          const effIdent = r.identifier || live?.identifier || ''
          const stageName = r.stage || (r.statusId && storeSlice.allBoardStages?.find(stage => stage.id === r.statusId)?.name)
          const effSid = r.sessionId || live?.sessionId || ''
          const taskTarget = { taskId: effTaskId, identifier: effIdent, projectId: live?.projectId || r.projectId }
          const dispatchTierInfo = r.kind === 'dispatch' && r.status !== 'error'
            ? dispatchModelInfo(r, targetDesk, r, r.status === 'running', modelCatalog)
            : null

          let dotState = 'done'
          let statusLabel = ct(`rc_${r.kind}`)
          let isWarn = false
          let isErr = false
          if (r.status === 'error') {
            dotState = 'error'
            statusLabel = ct('rcErr')
            isErr = true
          } else if (r.status === 'stopped') {
            dotState = 'idle'
            statusLabel = ct('rcStop')
          } else if (r.status === 'running') {
            dotState = 'ongoing'
            statusLabel = ct('rcRunning')
          } else if (r.kind === 'steer') {
            statusLabel = steerOutcome(r)
          } else if (r.kind === 'board') {
            statusLabel = ct(`rcBoard_${r.action}`)
            if (r.startFailed) {
              statusLabel = ct('rcStartFailed')
              dotState = 'warning'
              isWarn = true
            } else if (r.autoStarted) statusLabel = ct('rcStarted')
          }

          const subParts = [statusLabel]
          if (isErr) subParts.push(r.kind === 'steer' && r.stopStatus ? steerOutcome(r) : launchWarning(r) || ct('rcCheck'))
          if (r.status === 'ok') {
            if (r.retriedCount > 0) subParts.push(tf(ct, 'rcRetried', { n: r.retriedCount }))
            if (stageName) subParts.push(stageLabel(tr, stageName))
            if (r.related) {
              const related = liveIdx.task({ ...r.related, deskId: effDeskId })
              subParts.push(`${ct('tvLinked')}: ${taskCaption(r.related, related)}`)
            }
            if (r.handedOver > 0) subParts.push(`${ct('tvHandover')}: ${r.handedOver}`)
            if (r.queued > 0) subParts.push(`${ct('tvQueued')}: ${r.queued}`)
            if (r.kind === 'dispatch') {
              if (launchWarning(r)) {
                isWarn = true
                dotState = 'warning'
                subParts.push(launchWarning(r))
              }
              if (r.executionTarget && r.executionTarget !== 'local_direct' && r.executionTarget !== 'local_worktree') {
                subParts.push([r.executionTarget, r.targetHost].filter(Boolean).join('@'))
              } else if (r.executionDegraded) {
                subParts.push(ct('tvExecDegraded'))
              }
              if (r.grantTier && r.grantTier !== 'edit_verify') {
                const gLabel = ct(`acGrant_${r.grantTier}`) || r.grantTier
                subParts.push(r.allowedBranch ? `${gLabel} (${r.allowedBranch})` : gLabel)
              }
              if (typeof r.useWorktree === 'boolean') subParts.push(ct(r.useWorktree ? 'acExpWtIso' : 'acExpWtMain'))
              if (r.useWorktree && r.branchName) subParts.push(r.branchName)
              if (r.roleId) subParts.push(`${ct('acRole')}: ${r.roleId}`)
              if (!live) subParts.push(ct('rcUnknown'))
            }
            if (live) {
              const current = []
              if (r.title && live.title !== r.title) current.push(live.title)
              if (r.identifier && live.identifier !== r.identifier) current.push(live.identifier)
              if (live.bucket === 'needsAttention') {
                dotState = live.reason === 'error' ? 'error' : 'warning'
                current.push(trLookup(tr, 'rs_', live.reason) || ct('rcLiveAttn'))
                isWarn = live.reason !== 'error'
                isErr = live.reason === 'error'
              } else if (live.bucket === 'running') {
                dotState = 'ongoing'
                current.push(ct('rcLiveRun'))
              } else if (live.bucket === 'ready' || live.bucket === 'awaitingReview') {
                current.push(reviewDetail(tr, live) || ct('rcLiveReady'))
              } else if (live.bucket !== 'settledDispatched') {
                dotState = 'idle'
              }
              const stage = stageLabel(tr, live.stage)
              if (stage && !current.some(s => s?.includes(stage)) && stage !== stageLabel(tr, stageName)) current.push(stage)
              if (current.length) subParts.push(`${ct('rcNow')}: ${current.filter(Boolean).join(' · ')}`)
            }
          }
          if (r.projectName) subParts.push(r.projectName)
          const subText = subParts.filter(Boolean).join(' · ')
          const primaryTitle = isTask
            ? r.title || live?.title || ct('rcTaskMissing')
            : r.title || (r.kind === 'shift' ? targetDesk?.name || ct('tvDesk') : ct('rcArtifactMissing'))
          const activeDesk = sessionId && storeSlice.desk?.activeSessionId === sessionId && storeSlice.desk.id === effDeskId
          const taskMenuObj = activeDesk && live?.statusId && r.status === 'ok' && (r.taskId || r.sessionId) && !r.count ? live : null

          const onPrimaryClick = () => {
            if (r.kind === 'artifact' && r.artifactId) {
              openArtifact(r.artifactId, sessionId)
            } else if (r.kind === 'shift' && effSid) {
              openSession(effSid)
            } else if (effSid) {
              openSession(effSid, effDeskId)
            } else if (effTaskId || effIdent) {
              openBoardTask(taskTarget, sessionId)
            }
          }

          const canOpenPrimary = r.action !== 'delete' && Boolean(r.artifactId || effSid || effTaskId || effIdent)
          const showQuickBoard = isTask && (effTaskId || effIdent) && r.action !== 'delete'

          const leadIcon = r.kind === 'shift'
            ? h(IconShift, { size: 15 })
            : (r.kind === 'artifact'
              ? (isComp(IconSparkleRegular) ? h(IconSparkleRegular, { size: 15 }) : h(IconCompass, { size: 15 }))
              : (r.kind === 'board'
                ? h(IconBoardMini, { size: 15 })
                : h(StateDot, { state: dotState, size: 10 })))

          return h('div', {
            key: r.key,
            className: `cos-rc-row${isWarn ? ' is-w' : ''}${isErr ? ' is-e' : ''}`,
            onContextMenu: taskMenuObj ? e => rowCtx.openAt(e, 'task', taskMenuObj) : undefined,
          },
          h('button', {
            type: 'button',
            className: 'cos-rc-main',
            disabled: !canOpenPrimary,
            onClick: onPrimaryClick,
          },
          h('span', { className: 'cos-rc-ic', 'aria-hidden': true }, leadIcon),
          h('span', { className: 'cos-rc-bd' },
            h('span', { className: 'cos-rc-t' }, primaryTitle,
              effIdent && effIdent !== primaryTitle ? h('small', { className: 'cos-rc-id' }, effIdent) : null,
              r.count > 1 ? ` · ${tf(ct, 'ntMore', { n: r.count - 1 })}` : null),
            h('span', { className: 'cos-rc-s' },
              r.kind !== 'dispatch' && r.kind !== 'steer' ? h(StateDot, { state: dotState, size: 8 }) : null,
              h('span', {
                className: 'cos-rc-st',
                title: (isErr ? formatActionErrorText(r.error) : formatActionErrorText(r.retriedError)) || undefined,
              }, subText),
              dispatchTierInfo ? h('span', {
                className: `cos-rc-tm${dispatchTierInfo.tier === 'fast' ? ' is-fast' : ''}`,
                title: dispatchTierInfo.title,
              }, dispatchTierInfo.label) : null,
            ))),
          h('div', { className: 'cos-rc-tr' },
            r.kind === 'artifact' && r.artifactId ? h(Button, {
              size: 'sm', variant: 'outline', className: 'cos-rc-ob',
              onClick: () => openArtifact(r.artifactId, sessionId),
            }, tr('openArtifact')) : null,
            r.kind === 'shift' && effSid ? h(Button, {
              size: 'sm', variant: 'outline', className: 'cos-rc-ob',
              onClick: () => openSession(effSid),
            }, ct('rcNewShift')) : null,
            taskMenuObj && live.category !== 'cancelled' ? rowCtx.doneBtn(taskMenuObj) : null,
            showQuickBoard ? wrapTip(tr('opBd'), h('button', {
              type: 'button',
              className: 'cos-rc-ib',
              'aria-label': tr('opBd'),
              onClick: e => {
                e.stopPropagation()
                openBoardTask(taskTarget, sessionId)
              },
            }, h(IconBoardMini, { size: 13 })), 'top') : null,
            taskMenuObj ? rowCtx.menuBtn('task', taskMenuObj) : null))
        }

        return h('section', {
          className: 'cos-rc',
          'data-cos-receipt': String(turnNum ?? ''),
          'aria-label': ct('rcHead'),
        },
        receipts.length > 1 ? h(grouped ? 'button' : 'div', {
          className: 'cos-rc-hd',
          ...(grouped ? {
            type: 'button', 'aria-expanded': expanded,
            onClick: () => setExpandedTurn(expanded ? null : { turnNum, sessionId }),
          } : {}),
        },
          h('span', { className: 'cos-rc-hl' },
            h(IconCompass, { size: 13 }),
            h('span', null, ct('rcHead'))),
          h('span', { className: 'cos-rc-hc' }, grouped
            ? tf(ct, 'rcSuccesses', { n: successCount })
            : tf(ct, 'rcCount', { n: receipts.length })),
          grouped ? h('span', { 'aria-hidden': true }, expanded ? '▾' : '▸') : null) : null,
        h('div', { className: 'cos-rc-ls' }, visible.map(renderReceiptRow)),
        rowCtx.overlay)
      }

      function CosToolExpandedBody({ toolName, st, args, payload, inText, outText, inspect, sessionId, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const a = args && typeof args === 'object' ? args : {}
        const p = payload && typeof payload === 'object' ? payload : null
        const { liveIdx, fromDeskId } = useSlice(s => ({
          liveIdx: getLiveIndex(s.desks),
          fromDeskId: p?.deskId || p?.fromDeskId || p?.desk?.id || a.deskId || findViewBySession(s, sessionId, true)?.desk?.id || '',
        }))
        const deskCtx = liveIdx.view(fromDeskId)?.desk
        const deskName = p?.display?.deskName || p?.desk?.name || p?.fromDeskName || deskCtx?.name
        const pendingDispatch = toolName === 'cos_dispatch' && (st === 'running' || st === 'preparing')
        const modelCatalog = useChatModelCatalog(pendingDispatch)
        const [showRaw, setShowRaw] = React.useState(false)

        const rows = []
        const add = (label, value, opts = {}) => {
          if (value === undefined || value === null || value === '') return
          rows.push({ label, value: String(value), ...opts })
        }

        const addTask = (label, task, sid = '') => {
          const live = liveIdx.task({ ...task, deskId: fromDeskId, sessionId: sid })
          const target = live || task
          add(label, taskCaption(task, live), target.taskId || target.identifier ? {
            onClick: () => openBoardTask(target, sessionId),
          } : {})
          if (task.title && live?.title && task.title !== live.title) add(ct('rcNow'), taskCaption(live))
          return live
        }

        if (toolName === 'cos_dispatch' || toolName === 'cos_steer' || toolName === 'cos_worker_inspect') {
          const sid = p?.sessionId || a.sessionId || ''
          const task = taskSnapshot(p, a)
          const live = addTask(ct('tvTask'), task, sid)
          if (sid) {
            const workerName = p?.display?.kind === 'worker' && p.display.title
            const workerLabel = [workerName || task.title || live?.title || tr('opWrk'), shortSid(sid)].join(' · ')
            add(ct(toolName === 'cos_dispatch' ? 'tvWorker' : 'tvTarget'), workerLabel, {
              onClick: () => openSession(sid, fromDeskId),
            })
          }
          add(ct('tvProj'), [task.projectName || live?.projectName || a.project, deskName].filter(Boolean).join(' · '))
        }

        if (toolName === 'cos_dispatch') {
          const launch = pendingDispatch ? a : p
          const engineBadge = dispatchEngineBadgeOf(a, deskCtx, pendingDispatch ? null : p, getSnap()?.availableEngines)
          if (engineBadge || p?.acpDegraded) {
            add(ct('tvEngine'), parts(engineBadge?.label || p?.engine, p?.acpDegraded && ct('tvAcpDegraded')))
          }
          add(ct('tvAcpMode'), p?.acpModeId || a.acpModeId)
          const model = dispatchModelInfo(a, deskCtx, p, pendingDispatch, modelCatalog)
          if (model) add(ct('tvModel'), model.label, { title: model.title })
          add(ct('tvCwd'), p?.remoteCwd || p?.cwd, { mono: true })
          const execActual = parts(
            launch?.executionTarget,
            launch?.targetHost && `@${launch.targetHost}`,
            p?.executionDegraded && ct('tvExecDegraded'),
          )
          add(ct('tvExecTarget'), execActual)
          if (p?.executionWarning?.message) add(ct('tvExecWarn'), p.executionWarning.message, { multiline: true })
          const watch = p?.watch || a.watch || (pendingDispatch && deskCtx?.dispatchDefaults?.watch)
          add(ct('tvWatch'), watchLabel(watch))
          if (typeof launch?.useWorktree === 'boolean') add(ct('tvWt'), launch.useWorktree
            ? parts(ct('acExpWtIso'), launch.branchName, launch.baseRef && tf(ct, 'acExpBaseRef', { ref: launch.baseRef }))
            : ct('acExpWtMain'))
          add(ct('acRole'), launch?.roleId)
          if (!pendingDispatch) add(ct('acRequested'), parts(p?.requestedRoleId, formatModelFull(p?.requestedModelSelection)))
          add(ct('acSuggested'), suggestedTier(launch))
          if (p?.requestedBaseRef && p.requestedBaseRef !== p.baseRef) add(ct('acBase'), p.requestedBaseRef)
          const grantTierVal = p?.grantTier || a.grantTier || (Array.isArray(p?.writePaths || a.writePaths) && (p?.writePaths || a.writePaths).length === 0 ? 'read_only' : '')
          if (grantTierVal) {
            const grantText = ct(`acGrant_${grantTierVal}`) || grantTierVal
            const branchVal = p?.grantMeta?.allowedBranch || p?.allowedBranch || a.allowedBranch || ''
            add(ct('acGrantLabel'), branchVal ? `${grantText} (${branchVal})` : grantText)
          }
          add(ct('acReadPaths'), pathList(p?.readPaths || a.readPaths), { multiline: true, mono: true })
          add(ct('acWritePaths'), pathList(p?.writePaths || a.writePaths), { multiline: true, mono: true })
          add(ct('tvPhase'), launchWarning(p))
          add(ct('tvBrief'), a.brief || a.prompt, { multiline: true })
        } else if (toolName === 'cos_steer') {
          const bh = normalizeSteerBehavior(p?.behavior ?? a.behavior)
          add(ct('tvBehavior'), ct(`tvBh_${bh}`))
          if (bh === 'interrupt' && (st === 'ok' || p?.stopStatus)) add(ct('tvAbortState'), steerOutcome({ ...p, behavior: bh }))
          const msgText = typeof a.message === 'string' && a.message.trim() ? a.message : ''
          if (msgText) {
            add(ct('tvMsg'), msgText, { multiline: true })
          } else if (bh === 'interrupt') {
            add(ct('tvMsg'), ct('acSteerPureAbort'))
          }
        } else if (toolName === 'cos_artifact') {
          const artifact = resultDisplay(p?.display, 'artifact', p?.artifactId)
          add(ct('tvTitle'), artifact?.title || p?.title || a.title || ct('rcArtifactMissing'), isArtifactId(p?.artifactId) ? {
            onClick: () => openArtifact(p.artifactId, sessionId),
          } : {})
          if (p?.linkedTask || (st !== 'ok' && a.taskId)) addTask(ct('tvLinked'), taskSnapshot(p, a, true))
          else if (a.taskId) add(ct('tvLinked'), ct('tvUnlinked'))
          add(ct('tvSummary'), a.summary, { multiline: true })
          if (Array.isArray(a.options) && a.options.length > 0) {
            add(ct('tvOptions'), a.options.map(o => (typeof o === 'string' ? o : (o?.title || o?.label || o?.summary || o?.description))).filter(Boolean).join(' · '))
          }
        } else if (toolName === 'cos_overview') {
          add(ct('tvDesk'), deskName || ct('tvDeskMissing'), p?.desk?.id ? { onClick: () => openDeskPanel(p.desk.id) } : {})
          const b = p?.buckets
          if (b) {
            const counts = [
              b.needsAttention?.length ? `${tr('attn')} ${b.needsAttention.length}` : '',
              b.running?.length ? `${tr('run')} ${b.running.length}` : '',
              (b.ready?.length || b.awaitingReview?.length) ? `${tr('ready')} ${(b.ready?.length ?? 0) + (b.awaitingReview?.length ?? 0)}` : '',
              b.idleTasks?.length ? `${tr('idle')} ${b.idleTasks.length}` : '',
              p?.unconsumedInbox?.length ? tf(tr, 'unShort', { n: p.unconsumedInbox.length }) : '',
              b.dueRoutines?.length ? `${tr('due')} ${b.dueRoutines.length}` : '',
              p?.retroQueue?.length ? `${tr('retQ')} ${p.retroQueue.length}` : '',
            ].filter(Boolean)
            add(ct('tvRadar'), counts.length > 0 ? counts.join(' · ') : ct('ntClear'))
          }
          if (p?.availableEngines) {
            const engNames = [
              p.availableEngines.dshAvailable !== false ? 'DSH' : '',
              ...(Array.isArray(p.availableEngines.acpProviders)
                ? p.availableEngines.acpProviders.map(ep => ep.label || ep.id)
                : []),
            ].filter(Boolean)
            if (engNames.length > 0) add(ct('tvEngines'), engNames.join(' · '))
          }
          if (p?.wiki?.pages) {
            add(ct('tvWiki'), tf(tr, 'wikiN', { n: p.wiki.pages.length }), p?.desk?.id ? { onClick: () => openDeskPanel(p.desk.id, null, 'wiki') } : {})
          }
        } else if (toolName === 'cos_wiki') {
          add(ct('tvAction'), trLookup(ct, 'tvWiki_', a.action))
          const page = p?.path || a.page || ''
          add(ct('tvPage'), page, page ? { mono: true, onClick: () => openDeskPanel(p?.deskId || null, null, 'wiki', page) } : {})
          add(ct('tvTitle'), a.title)
          add(ct('tvClaim'), a.claim || a.summaryForIndex, { multiline: true })
          if (Array.isArray(p?.applied)) {
            add(ct('tvApplied'), tf(ct, 'tvApplyFmt', { applied: p.applied.length, rejected: Array.isArray(p.rejected) ? p.rejected.length : 0 }))
          }
        } else if (toolName === 'cos_shift') {
          add(ct('tvDesk'), deskName || ct('tvDeskMissing'))
          if (p?.sessionId) add(ct('tvNewSess'), [deskName, ct('rcNewShift')].filter(Boolean).join(' · '), {
            onClick: () => openSession(p.sessionId),
          })
          if (typeof p?.handedOverWorkers === 'number') add(ct('tvHandover'), String(p.handedOverWorkers))
          if (typeof p?.carriedQueuedMessages === 'number' && p.carriedQueuedMessages > 0) add(ct('tvQueued'), String(p.carriedQueuedMessages))
          add(ct('tvNote'), a.handoffNote, { multiline: true })
        } else if (toolName === 'cos_worker_inspect') {
          if (p?.phase) add(ct('tvPhase'), p.phase === 'startup' ? ct('tvStartup') : ct('rcLiveRun'))
          if (typeof p?.turnsCount === 'number' || typeof p?.toolCallsCount === 'number') {
            add(ct('tvStats'), tf(ct, 'tvStatFmt', {
              turns: p?.turnsCount ?? 0,
              tools: p?.toolCallsCount ?? 0,
              msgs: p?.assistantMessagesCount ?? 0,
            }))
          }
          const stateLabel = state => {
            if (state === 'needs_attention') return ct('rcLiveAttn')
            if (state === 'ready') return ct('rcLiveReady')
            if (state === 'running') return ct('rcLiveRun')
            if (state === 'idle') return ct('tvIdleState')
            if (state === 'archived') return ct('tvArchived')
            if (state === 'error') return tr('rs_error')
            return ''
          }
          const stateText = [
            stateLabel(p?.runtime?.state || p?.display?.state),
            p?.acp?.state ? `ACP: ${stateLabel(p.acp.state) || p.acp.state}` : '',
            p?.acp?.pendingInteractions?.length ? tf(ct, 'tvAcpPending', { n: p.acp.pendingInteractions.length }) : '',
            p?.acp?.lastError || p?.acp?.lastTurnError ? tr('rs_error') : '',
          ].filter(Boolean).join(' · ')
          add(ct('tvState'), stateText, { tone: (p?.acp?.lastError || p?.acp?.lastTurnError) ? 'error' : '' })
        } else if (toolName === 'cos_desk_send') {
          const targetDesk = p?.toDeskId || a.toDeskId || ''
          const recipient = p?.toDeskName || liveIdx.view(targetDesk)?.desk?.name
          add(ct('tvToDesk'), recipient || ct('tvDeskMissing'), recipient && targetDesk ? { onClick: () => openDeskPanel(targetDesk) } : {})
          add(ct('tvMailKind'), trLookup(ct, 'tvMail_', p?.kind || a.kind))
          add(ct('tvSubject'), p?.subject || a.subject)
          if (p?.hop !== undefined && p?.hop !== null) add(ct('tvHop'), String(p.hop))
          const delivered = p?.effectiveDelivery || p?.delivery || a.delivery
          const reason = p?.deduplicated ? 'deduplicated' : p?.downgradeReason
          const delivery = st === 'ok'
            ? ct(delivered === 'wake_once' ? 'tvWake' : 'tvInbox')
            : ct(delivered === 'wake_once' ? 'tvRequestWake' : 'tvInboxOnly')
          add(ct('tvDelivery'), [!p?.deduplicated && delivery, trLookup(ct, 'tvReason_', reason)].filter(Boolean).join(' · '))
          const refs = p?.refs || a.refs
          const refList = key => Array.isArray(refs?.[key]) ? refs[key] : EMPTY_ARR
          refList('artifactIds').forEach((artifactId, idx) => {
            if (!isArtifactId(artifactId)) return
            const ref = resultDisplay(p?.refDisplays?.artifactIds?.[idx], 'artifact', artifactId)
            add(tr('openArtifact'), ref?.title || `${ct('rcArtifactMissing')} · ${shortSid(artifactId)}`, {
              onClick: () => openArtifact(artifactId, sessionId),
            })
          })
          refList('taskIds').forEach((taskId, idx) => {
            if (isStr(taskId)) addTask(ct('tvLinked'), taskSnapshot({ taskId, display: p?.refDisplays?.taskIds?.[idx] }, {}))
          })
          for (const page of refList('wikiPages')) {
            if (!isStr(page)) continue
            const name = page.split(/[\\/]/).pop().replace(/\.md$/i, '')
            add(ct('tvWiki'), name || ct('tvPage'), fromDeskId ? { onClick: () => openDeskPanel(fromDeskId, null, 'wiki', page) } : {})
          }
          add(ct('tvBody'), a.body, { multiline: true })
        } else if (toolName === 'cos_pr_watch') {
          add(ct('tvAction'), a.action)
          add(ct('acPrRepo'), p?.watch ? `${p.watch.repo}#${p.watch.number}` : (a.repo ? `${a.repo}${a.number ? `#${a.number}` : ''}` : a.url))
          if (p?.watch) {
            add(ct('tvState'), parts(p.watch.state, p.watch.pauseReason, p.watch.autoHealMode))
            if (p.watch.lastKnownHeadSha) add(ct('acPrSha'), p.watch.lastKnownHeadSha.slice(0, 7), { mono: true })
          }
          if (Array.isArray(p?.watches)) add(ct('tvRadar'), String(p.watches.length))
        }

        const recentEvents = toolName === 'cos_worker_inspect' && Array.isArray(p?.recentEvents)
          ? p.recentEvents.slice(-5)
          : []
        const errLine = st === 'error' ? ct('tvCheckRaw') : ''

        return h('div', { className: 'cos-tv-s' },
          errLine ? h('div', { className: 'cos-tv-err', role: 'alert' },
            isComp(IconWarningTriangleOutlineRegular) ? h(IconWarningTriangleOutlineRegular, { size: 13 }) : null,
            h('span', null, errLine)) : null,
          rows.length > 0 ? h('dl', { className: 'cos-tv-kv' }, rows.map((row, idx) => h(React.Fragment, { key: `${row.label}:${idx}` },
            h('dt', { className: 'cos-tv-k' }, row.label),
            h('dd', { className: `cos-tv-v${row.mono ? ' is-m' : ''}${row.multiline ? ' is-ml' : ''}${row.tone === 'error' ? ' is-e' : ''}`, title: row.title || undefined },
              row.onClick
                ? h('button', { type: 'button', className: 'cos-tv-vlk', onClick: row.onClick }, row.value, isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 11 }) : null)
                : row.value)))) : null,
          recentEvents.length > 0 ? h('div', { className: 'cos-tv-ev' },
            h('span', { className: 'cos-tv-k' }, ct('tvEvents')),
            h('ul', { className: 'cos-tv-evl' }, recentEvents.map((ev, idx) => h('li', { key: `${ev.seq ?? idx}:${idx}`, className: 'cos-tv-evi' },
              h('span', { className: 'cos-tv-evt' }, ev.type || 'event'),
              ev.summary ? h('span', { className: 'cos-tv-evs', title: ev.summary }, ev.summary) : null)))) : null,
          h('div', { className: 'cos-tv-ft' },
            (inText || outText) ? h(Button, {
              size: 'sm',
              variant: 'ghost',
              className: 'cos-ch-tb',
              onClick: () => setShowRaw(v => !v),
            },
            isComp(IconCodeOutlineRegular) ? h(IconCodeOutlineRegular, { size: 12 }) : null,
            showRaw ? ct('tvRawHide') : ct('tvRaw')) : null,
            inspect && isComp(InspectButton) ? h(InspectButton, { label: ct('tvIns'), onClick: inspect }) : null),
          showRaw ? h('div', { className: 'cos-tv-io' },
            inText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, ct('tvIn')), h('pre', { className: 'cos-tv-p' }, inText)) : null,
            outText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, ct('tvOut')), h('pre', { className: `cos-tv-p${st === 'error' ? ' is-e' : ''}` }, outText)) : null) : null)
      }

      function CosToolRow({ toolName, phase, block, inspect, sessionId, useDisclosure, t: stT }) {
        const tr = stT ?? t
        const [localOpen, setLocalOpen] = React.useState(false)
        const useReadDisclosure = isFn(useDisclosure) ? useDisclosure : () => null
        const disc = useReadDisclosure() ?? { expanded: localOpen, toggle: () => setLocalOpen(v => !v) }
        const settled = phase === 'result' || phase === 'settled'
        const call = settled && block && 'call' in block ? block.call : block
        let args = {}
        try {
          const p = JSON.parse(call?.argsRaw ?? '{}')
          if (p && typeof p === 'object' && !Array.isArray(p)) args = p
        } catch {}
        const text = extractToolText(block)
        let payload = null
        if (text) { try { payload = JSON.parse(text) } catch {} }
        const st = phase === 'preparing' ? 'preparing' : !settled ? 'running' : block?.error?.code === 'interrupted' ? 'stopped' : (block?.isError || payload?.ok === false) ? 'error' : 'ok'
        const title = ct(`tv_${toolName}`) || ct('tv_cos_artifact')
        const result = payload || {}
        const modelSource = settled ? result : args
        const model = modelSource.modelSelection
        const dispTag = toolName === 'cos_dispatch' && [
          trLookup(tr, 'wt_', modelSource.workerTier),
          model?.model && `${model.model}${model.reasoningEffort ? ` (${model.reasoningEffort})` : ''}`,
        ].filter(Boolean).join(' · ')
        const display = result.display
        const ref = toolName !== 'cos_artifact' && (display?.identifier || result.identifier || result.dispatch?.identifier || args.identifier || args.taskId)
        const identifier = isStr(ref) && /^\w{2,12}-\d+$/.test(ref) ? ref : ''
        const page = toolName === 'cos_wiki' && String(result.path || args.page || '').split(/[\\/]/).pop().replace(/\.md$/, '')
        const name = display ? display.title || (display.kind === 'desk' && display.deskName) : result.title || result.dispatch?.title || result.subject || result.desk?.name || page || args.title || args.subject
        const subject = isStr(name) && !/(?:^|[\s"'(=：:])(?:~?\/|\w:[\\/])|:\/\/|[\p{Cc}\p{Cf}]|(?:token|secret|password|api[_-]?key)\s*[:=]/iu.test(name) ? name : ''
        const pending = !settled && !subject && ref
        let state = ct('tvOk')
        if (st === 'stopped') state = ct('tvStp')
        else if (st === 'error') state = ct('tvFail')
        else if (!settled) state = ct(pending ? 'tvFind' : 'tvRun')
        else if (!payload) state = ct('tvUnknown')
        else if (result.deduplicated) state = ct('tvDup')
        else if (toolName === 'cos_dispatch') state = ct('tvDis')
        else if (toolName === 'cos_desk_send') state = ct(result.wokeSessionId ? 'tvWake' : 'tvInbox')
        else if (toolName === 'cos_steer') state = [
          result.cancelled ? ct('tvStop') : result.alreadyIdle ? ct('tvIdle') : '',
          result.prompted ? ct(result.mode === 'queue' ? 'tvQueue' : 'tvSent') : '',
        ].filter(Boolean).join(' · ') || state
        const summary = [pending ? state : subject, identifier, dispTag].filter(Boolean).join(' · ')

        const targetSid = payload?.sessionId || ''
        const inText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
        const outText = payload !== null ? JSON.stringify(payload, null, 2) : text
        const expandable = st !== 'preparing' && Boolean(inText || outText)
        const isOpen = disc.expanded && expandable
        const mkLk = (lbl, fn) => h('button', { type: 'button', className: 'cos-tv-lk', onClick: e => { e.stopPropagation(); fn() } }, lbl, h(IconRightUpOutlineRegular, { size: 12 }))
        let accessory = null
        if (st === 'ok') {
          if (targetSid) accessory = mkLk(tr('opWrk'), () => openSession(targetSid, toolName === 'cos_shift' ? null : (payload?.deskId || getSnap().sessionMap.get(sessionId)?.deskId || null)))
          else if (toolName === 'cos_artifact' && payload?.artifactId) accessory = mkLk(tr('openArtifact'), () => openArtifact(payload.artifactId, sessionId))
          else if (toolName === 'cos_wiki' && (payload?.deskId || payload?.path || args?.page)) accessory = mkLk(ct('opWk'), () => openDeskPanel(payload?.deskId || null, null, 'wiki', payload?.path || args?.page || 'index.md'))
          else if (payload?.taskId || payload?.identifier) accessory = mkLk(tr('opBd'), () => openBoardTask(payload, sessionId))
          else if (toolName === 'cos_overview' && payload?.desk?.id) accessory = mkLk(ct('opDk'), () => openDeskPanel(payload.desk.id))
        }
        const collapsed = h(React.Fragment, null,
          h('span', { className: 'cos-tv-sp', 'aria-hidden': true, 'data-shimmer-decoration': '' }),
          summary && clippedText('cos-tv-sm', summary),
          !pending && clippedText(`cos-tv-sm${st === 'error' ? ' is-e' : ''}`, summary ? ` · ${state}` : state, { flexShrink: 0 }))

        if (!isComp(DisclosureRow)) return h('div', { className: 'cos-tv' }, h('span', { className: 'cos-tv-t' }, title), collapsed, accessory)
        return h('div', { className: 'cos-tv' },
          h(DisclosureRow, {
            icon: h(IconCompass, { size: 16 }), title, open: isOpen, expandable, onToggle: disc.toggle,
            running: st === 'running' || st === 'preparing', expandOnRowClick: expandable, keepContentWhenOpen: true,
            collapsedContent: collapsed, headerAccessory: accessory, rowClassName: 'cos-tv-r',
          },
          isOpen ? h('div', { className: 'cos-tv-b' },
            h(CosToolExpandedBody, { toolName, st, args, payload, text, inText, outText, inspect, sessionId, t: tr })) : null))
      }

      const actionReference = it => (PR_ACTION_OPS.has(it.op) && it.repo && it.number ? `${it.repo}#${it.number}` : '')
        || it.identifier || it.taskId || it.sessionId || it.routineId || it.artifactId || it.loopId || it.scheduleId || it.key || ''
      const actionOutcome = (it, snapshot, res) => {
        if (res?.ok !== true) return ''
        if (isInterrupt(it)) return steerOutcome({ ...res, behavior: it.behavior })
        if (it.op === 'delete_loop') {
          return parts(ct('adO_deleted'), res.deletedScheduleId ? ct('adRemovedSchedule') : snapshot?.before?.scheduleId && ct('adKeptSchedule'),
            res.playbookPreserved && ct('adKept'))
        }
        if (it.op === 'open_artifact') return snapshot?.outcome === 'available' ? ct('adO_available') : ct('adSuccess')
        if (it.op === 'run_routine' && res.autoStartError) return ct('adO_start_failed')
        if (it.op === 'dispatch' && launchWarning(res)) return launchWarning(res)
        if (!snapshot?.outcome && it.op === 'dispatch') return ct(res.reconciled ? 'adO_already_dispatched' : 'adO_dispatched')
        if (res.alreadyAtTarget) return ct('adO_already_at_target')
        return trLookup(ct, 'adO_', snapshot?.outcome) || ct('adSuccess')
      }

      const actionPresentation = (it, ctx, tr, { record, snapshot, res, skipped, loading, streaming } = {}) => {
        const kind = actionKind(it)
        const ok = res?.ok === true
        const failed = res?.ok === false && !skipped
        const code = ctx.forbidden ? 'forbidden' : ctx.missing ? 'desk_missing' : record?.code
        const denied = code === 'forbidden' || code === 'desk_missing'
        const historic = snapshot?.after || snapshot?.before
        const first = !denied && record?.first
        const trusted = !denied && record?.current
        const live = !code && !trusted && liveAction(it, ctx, ok ? historic || first : first)
        const current = trusted || live
        const settled = ok || failed || skipped
        const source = (settled ? historic || first : current || first) || {}
        const related = settled ? snapshot?.related : !denied && record?.related
        const title = actionText(source.title) || (ok && kind !== 'Routine' && actionText(res.title)) || actionText(current?.title) || first?.title
        const hint = actionText(it.hint || it.name || it.title)
        const ref = actionReference(it)
        const ident = source.identifier || (ok && kind !== 'Routine' && res.identifier)
          || current?.identifier || first?.identifier || it.identifier || (looksLikeIdent(it.taskId) ? it.taskId : '')
        const alias = actionText(it.label)
        const normEq = (a, b) => Boolean(a && b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase())
        const isRawIdAlias = Boolean(
          alias && (
            looksLikeIdent(alias)
            || normEq(alias, ident)
            || normEq(alias, it.taskId)
            || normEq(alias, it.identifier)
          ),
        )
        const promoteAlias = Boolean(
          it.op === 'dispatch'
          && (it.taskId || it.identifier)
          && !denied
          && alias
          && !isRawIdAlias,
        )
        const linkedTitle = promoteAlias && title && !normEq(alias, title) ? title : ''
        const linkedTask = linkedTitle ? { title: linkedTitle, identifier: actionText(ident) } : null
        const label = promoteAlias ? alias : (title || (!denied && hint) || ct('ad' + kind))
        const number = linkedTask ? '' : (actionText(ident) || (!title && actionText(ref) && shortSid(ref)))
        const subject = parts(label, number || linkedTask?.identifier)
        const emptyBlocked = !settled && (denied || (Boolean(code) && !source.id && !source.projectId && !source.title))
        const detail = ok && it.op === 'dispatch' ? actionSummary(it, { ...res, projectName: source.projectName }, tr, false)
          : settled && (!historic || (ok && it.op === 'delete_loop')) ? ''
          : ok && snapshot?.before && snapshot?.after && (it.op === 'set_stage' || it.op === 'mark_done')
            ? parts(source.projectName, change(stageLabel(tr, snapshot.before.stageName), stageLabel(tr, source.stageName)))
            : emptyBlocked ? '' : actionSummary(it, source, tr, !settled)
        const intent = emptyBlocked && !snapshot?.before && !first ? '' : actionSummary(it, snapshot?.before || first || source, tr, true)
        const relatedName = related && (related.kind === 'worker'
          ? actionValue('SessionCode', shortSid(related.id))
          : parts(
            !normEq(related.title, label) && !normEq(related.title, linkedTitle) && related.title,
            !normEq(related.identifier, ident) && related.identifier,
          ))
        const then = !settled && first && parts(first.title, first.identifier, actionSummary(it, first, tr, true))
        const now = current && parts(actionText(current.title), current.identifier, actionSummary(it, current, tr, !ok && !skipped))
        const changed = !code && current && first && (
          ['id', 'taskId', 'deskId', 'projectId', 'title', 'statusId', 'targetStatusId', 'enabled', 'targetEnabled', 'isNew',
            'useWorktree', 'workspaceName', 'workspaceConflict', 'branchName', 'baseRef', 'scheduleId', 'loopId', 'mode', 'timing', 'timezone',
            'headSha', 'viewerLogin', 'expectedAccount', 'state', 'isDraft', 'mergeMethod']
            .some(key => first[key] !== current[key]))
        const showCurrent = now && (failed || (ok && (!historic ||
          ['title', 'identifier', 'stageName', 'enabled', 'projectName', 'mode', 'timing'].some(key =>
            current[key] != null && current[key] !== historic[key]))))
        const intentDiff = then && now && then !== now && parts(actionValue('First', then), actionValue('Now', now))
        const verified = Boolean(!code && trusted && record.token)
        const missingStage = code === 'missing' && trusted?.id && (it.op === 'mark_done' || it.op === 'set_stage')
        const error = missingStage ? ct('adStageMissing')
          : code && !(ok && it.op === 'delete_loop' && code === 'missing') ? actionError(code)
            : !ok && !skipped && !verified && !streaming && !loading && !historic ? ct('adUnavailable') : ''
        const note = !settled && actionText(it.reason)
        const shownTexts = [label, linkedTitle, ident].filter(Boolean).map(s => String(s).trim().toLowerCase())
        const detailLow = detail ? detail.toLowerCase() : ''
        const extra = (promoteAlias ? [note] : [alias, note]).filter(s => {
          if (!s) return false
          const low = s.trim().toLowerCase()
          if (shownTexts.includes(low)) return false
          if (detailLow && detailLow.includes(low)) return false
          return true
        })
        const meta = parts(
          skipped ? ct('adO_skipped') : actionOutcome(it, snapshot, res),
          error || (loading && !ok && !skipped && ct('adVerify')),
          !denied && (!title && hint || !verified && !ok && !historic && !error && !loading) && ct('adHint'),
          intentDiff || detail, relatedName, showCurrent && actionValue('Now', now), ...(!settled ? extra : []))
        const task = kind === 'Task' ? source : related?.kind === 'task' ? related : null
        const hasReceipt = ok || (it.op === 'dispatch' && Boolean(res?.taskId || res?.sessionId || launchWarning(res)))
        const canJump = !denied && !code && (hasReceipt || verified)
        const target = ok ? historic || trusted : trusted
        const taskId = canJump && ((hasReceipt && res.taskId) || (kind === 'Worker' && target?.taskId)
          || (kind === 'Task' ? target?.id : task?.id))
        const sid = canJump && ((hasReceipt && res.sessionId) || (kind === 'Worker' && target?.id))
        const artifactId = ok && canJump && kind === 'Artifact' && (res.artifactId || target?.id)
        const errDetail = failed ? formatActionErrorText(res?.error) : ''
        return {
          label, number, linkedTask, subject, meta, intent, relatedName, source, task, taskId, sid, artifactId, verified,
          canInspect: !denied && Boolean(record || historic),
          failedReason: failed && (
            (it.op === 'dispatch' && launchWarning(res))
            || (unknownResult(res) && parts(ct('acUnchecked'), errDetail))
            || errDetail
            || (snapshot?.code && snapshot.code !== 'failed' ? actionError(snapshot.code) : ct('adO_failed'))
          ),
          needsReview: !ok && !skipped && verified && (changed || snapshot?.code === 'changed'),
          token: verified ? record.token : '',
        }
      }

      function CosActionCardBody(props) {
        const raw = props.proposal?.details
        const details = React.useMemo(() => parseCosActionDetails(raw), [raw])
        const deskCtx = useActionDesk(details?.deskId, props.sessionId)
        return h(ActionCardContent, {
          ...props, details, deskCtx, key: JSON.stringify([props.sessionId, props.proposal?.cardId, deskCtx.fromId, deskCtx.forbidden]),
        })
      }

      const executionStatus = (decision, executionId, id) => {
        const result = decision?.data?.results?.[id]
        if (result?.executionId !== executionId || unknownResult(result)) return 'acUnchecked'
        if (result.ok === true) return 'acRan'
        return result.ok === false && ['failed', 'partial'].includes(decision.phase) ? 'acNotRun' : 'acUnchecked'
      }

      function ActionCardContent({ proposal, decision: projected, sessionId, summary, fallback, act, details, deskCtx, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const [pending, setPending] = React.useState(null)
        const [pendingBatchIds, setPendingBatchIds] = React.useState(EMPTY_ARR)
        const [error, setError] = React.useState('')
        const [tierState, setTierState] = React.useState(null)
        const [selectedState, setSelectedState] = React.useState(null)
        const [expandedState, setExpandedState] = React.useState(null)

        const cardIdKey = typeof proposal?.cardId === 'string' ? proposal.cardId : ''
        const tierOverrides = tierState && tierState.cardId === cardIdKey ? tierState.map : {}
        const actions = details?.actions ?? EMPTY_ARR
        const [check, setCheck] = React.useState(null)
        const [checking, setChecking] = React.useState(false)
        const operation = React.useRef(null)
        React.useEffect(() => () => { operation.current = null }, [])
        const checkedDecision = check?.deskId === deskCtx.fromId && !deskCtx.forbidden && !deskCtx.missing && check?.decision
        const projectedId = projected?.data?.executionId
        const decision = checkedDecision && projected?.phase !== 'dismissed' && projected?.phase !== 'done'
          && (projectedId === check.priorId || (projectedId === check.executionId && projected?.phase === 'running'))
          ? checkedDecision : projected
        const unconfirmed = Boolean(check && !check.resolved)

        const rawResults = React.useMemo(() => (
          decision?.data?.results && typeof decision.data.results === 'object' && !Array.isArray(decision.data.results)
            ? decision.data.results
            : {}
        ), [decision?.data?.results])
        const serverSupersededIds = Array.isArray(decision?.data?.supersededIds) ? decision.data.supersededIds : EMPTY_ARR
        const groupInfo = React.useMemo(() => buildActionGroupInfo(actions), [actions])
        const supersededSet = React.useMemo(
          () => computeSupersededSet(actions, groupInfo.groupOf, rawResults, serverSupersededIds),
          [actions, groupInfo.groupOf, rawResults, serverSupersededIds],
        )
        const runnableActions = React.useMemo(
          () => actions.filter(a => rawResults[a.id]?.ok !== true && !supersededSet.has(a.id)),
          [actions, rawResults, supersededSet],
        )
        const defaultSelectedSet = React.useMemo(
          () => computeDefaultSelectedSet(actions, groupInfo.groupOf, rawResults, supersededSet),
          [actions, groupInfo.groupOf, rawResults, supersededSet],
        )
        const effectiveSelectedIds = React.useMemo(() => {
          const baseSet = selectedState && selectedState.cardId === cardIdKey ? selectedState.ids : defaultSelectedSet
          const out = []
          const seenGroups = new Set()
          for (const a of runnableActions) {
            if (HIGH_RISK_PR_OPS.has(a.op) || retryBlocked(rawResults[a.id])) continue
            if (!baseSet.has(a.id)) continue
            const g = groupInfo.groupOf.get(a.id)
            if (g) {
              if (seenGroups.has(g)) continue
              seenGroups.add(g)
            }
            out.push(a.id)
          }
          return out
        }, [selectedState, cardIdKey, defaultSelectedSet, runnableActions, rawResults, groupInfo.groupOf])
        const effectiveSelectedSet = React.useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds])
        const recommendedTargetIds = React.useMemo(() => {
          const out = []
          const seenGroups = new Set()
          for (const a of runnableActions) {
            if (HIGH_RISK_PR_OPS.has(a.op) || retryBlocked(rawResults[a.id])) continue
            if (a.recommended !== true) continue
            const g = groupInfo.groupOf.get(a.id)
            if (g) {
              if (seenGroups.has(g)) continue
              seenGroups.add(g)
            }
            out.push(a.id)
          }
          return out
        }, [runnableActions, rawResults, groupInfo.groupOf])
        const selectAllTargetIds = React.useMemo(() => {
          const currentGroupChoice = new Map()
          for (const a of runnableActions) {
            if (HIGH_RISK_PR_OPS.has(a.op) || retryBlocked(rawResults[a.id])) continue
            const g = groupInfo.groupOf.get(a.id)
            if (g && effectiveSelectedSet.has(a.id) && !currentGroupChoice.has(g)) {
              currentGroupChoice.set(g, a.id)
            }
          }
          const groupPick = new Map(currentGroupChoice)
          for (const a of runnableActions) {
            if (HIGH_RISK_PR_OPS.has(a.op) || retryBlocked(rawResults[a.id])) continue
            const g = groupInfo.groupOf.get(a.id)
            if (!g || currentGroupChoice.has(g)) continue
            if (!groupPick.has(g)) {
              groupPick.set(g, a.id)
            } else if (a.recommended === true) {
              const curId = groupPick.get(g)
              const curItem = runnableActions.find(x => x.id === curId)
              if (curItem?.recommended !== true) groupPick.set(g, a.id)
            }
          }
          const out = []
          for (const a of runnableActions) {
            if (HIGH_RISK_PR_OPS.has(a.op) || retryBlocked(rawResults[a.id])) continue
            const g = groupInfo.groupOf.get(a.id)
            if (!g || groupPick.get(g) === a.id) out.push(a.id)
          }
          return out
        }, [runnableActions, rawResults, groupInfo.groupOf, effectiveSelectedSet])

        const hasDispatch = runnableActions.some(a => a.op === 'dispatch')
        const modelCatalog = useChatModelCatalog(hasDispatch && Boolean(deskCtx.desk) && decision?.phase !== 'dismissed')
        const snapshots = decision?.data?.displays
        const needsLookup = actions.some(it => {
          const display = snapshots?.[it.id]
          return !(display?.after || display?.before) || (
            rawResults[it.id]?.ok !== true && !supersededSet.has(it.id)
            && decision?.phase !== 'dismissed' && decision?.phase !== 'done' && decision?.phase !== 'running'
          )
        })
        const lookup = useActionDisplays(sessionId, cardIdKey, deskCtx, needsLookup && deskCtx.loaded, decision?.phase)
        const [approved, setApproved] = React.useState(null)
        const [clearQueues, setClearQueues] = React.useState({})

        if (!details) return fallback ?? null

        const presentation = new Map(actions.map(it => [it.id, actionPresentation(it, deskCtx, tr, {
          record: lookup.card?.items?.[it.id] || lookup.card, snapshot: snapshots?.[it.id],
          res: rawResults[it.id], skipped: supersededSet.has(it.id), loading: lookup.loading || !deskCtx.loaded,
        })]))
        const approvalKey = id => JSON.stringify([sessionId, cardIdKey, id, presentation.get(id).token])
        const needsReview = id => presentation.get(id).needsReview && !approved?.has(approvalKey(id))
        const stops = new Map(actions.filter(a => isInterrupt(a) && !resendOnly(rawResults[a.id])).map(a => {
          const preview = lookup.card?.items?.[a.id]
          const allowed = preview?.canStop === true && Boolean(preview.turnId)
          const token = allowed && preview.queueCount > 0 && preview.queueToken
          const checked = Boolean(token && clearQueues[a.id] === token)
          return [a.id, { ...preview, allowed, token, checked }]
        }))
        const canExecute = id => presentation.get(id).verified && !needsReview(id) && !retryBlocked(rawResults[id])
          && (!stops.has(id) || stops.get(id).allowed)
        const deskName = deskCtx.forbidden ? ct('adForbidden') : deskCtx.missing ? ct('adDeskMissing') : deskCtx.name
        const fromDeskId = deskCtx.fromId
        const hasFastTier = Boolean(deskCtx.fastWorkerModelSelection)
        const expandedSet = expandedState && expandedState.cardId === cardIdKey ? expandedState.ids : null
        const phase = decision?.phase
        const isDismissed = phase === 'dismissed'
        const isServerRunning = phase === 'running'
        const runningItemId = isServerRunning && typeof decision?.data?.runningItemId === 'string'
          ? decision.data.runningItemId
          : ''
        const serverRunningItemIds = isServerRunning && Array.isArray(decision?.data?.runningItemIds)
          ? decision.data.runningItemIds.filter(id => typeof id === 'string')
          : null
        const runningVerb = isServerRunning && typeof decision?.data?.runningVerb === 'string'
          ? decision.data.runningVerb
          : ''
        const completedCount = actions.filter(a => rawResults[a.id]?.ok === true).length
        const failedCount = runnableActions.filter(a => rawResults[a.id]?.ok === false).length
        const totalCount = actions.length
        const runnableCount = runnableActions.length
        const busy = pending !== null
        const isRunning = busy || isServerRunning || unconfirmed
        const isRunningAction = (busy && pending !== 'dismiss') || isServerRunning
        const isBatchRunning = isRunningAction && (pending === 'execute' || runningVerb === 'execute')
        const activeBatchIds = serverRunningItemIds !== null
          ? serverRunningItemIds
          : (pending === 'execute' ? pendingBatchIds : EMPTY_ARR)
        const activeBatchSet = new Set(activeBatchIds)
        const batchTotal = isServerRunning && Number.isInteger(decision?.data?.runningCount) && decision.data.runningCount > 0
          ? decision.data.runningCount
          : (activeBatchIds.length > 0 ? activeBatchIds.length : (runningVerb === 'execute_item' || (busy && pending !== 'execute') ? 1 : totalCount))
        const batchDone = isServerRunning && Number.isInteger(decision?.data?.runningBatchDone) && decision.data.runningBatchDone >= 0
          ? decision.data.runningBatchDone
          : (serverRunningItemIds !== null ? Math.max(0, batchTotal - serverRunningItemIds.length) : 0)
        const canInteract = !isDismissed && runnableCount > 0 && (phase === undefined || phase === 'partial' || phase === 'failed')
        const showSelectionUi = totalCount > 1 && (runnableCount > 1 || failedCount > 0 || Boolean(check)) && canInteract && runnableActions.some(a => !HIGH_RISK_PR_OPS.has(a.op))
        const showFooter = !unconfirmed && (canInteract || isRunning)
        const batchRunnable = runnableActions.filter(a => !HIGH_RISK_PR_OPS.has(a.op))
        const activeTargetIds = showSelectionUi
          ? effectiveSelectedIds
          : (batchRunnable.length > 0 ? batchRunnable.map(a => a.id) : EMPTY_ARR)
        const firstQueuedId = activeBatchIds[0] || ''
        const executable = activeTargetIds.length > 0 && activeTargetIds.every(canExecute)
        const skippedCount = totalCount - completedCount - runnableCount
        const totals = tf(ct, 'adTotals', { done: completedCount, skipped: skippedCount })
        const canRefresh = canInteract && !lookup.loading && runnableActions.some(a =>
          !presentation.get(a.id).verified || snapshots?.[a.id]?.code === 'changed' || stops.has(a.id))

        const updateSelection = nextIds => {
          setSelectedState({ cardId: cardIdKey, ids: new Set(nextIds) })
          setError('')
        }
        const toggleMultiItem = (itemId, nextChecked) => {
          const next = new Set(effectiveSelectedIds)
          if (nextChecked) next.add(itemId)
          else next.delete(itemId)
          updateSelection(next)
        }
        const toggleGroupItem = (itemId, groupName) => {
          const next = new Set(effectiveSelectedIds)
          const wasOn = next.has(itemId)
          for (const a of actions) {
            if (groupInfo.groupOf.get(a.id) === groupName) next.delete(a.id)
          }
          if (!wasOn) next.add(itemId)
          updateSelection(next)
        }
        const toggleExpanded = itemId => {
          setExpandedState(prev => {
            const base = prev && prev.cardId === cardIdKey ? new Set(prev.ids) : new Set()
            if (base.has(itemId)) base.delete(itemId)
            else base.add(itemId)
            return { cardId: cardIdKey, ids: base }
          })
        }

        const mapRefusal = reason => {
          if (reason === 'read-only') return ct('acErrReadOnly')
          if (reason === 'access-denied') return ct('acErrAccess')
          if (reason === 'not-live-root') return ct('acErrNotRoot')
          if (reason === 'invalid_selection') return ct('acErrInvalidSel')
          return ct('acErrUnavailable')
        }

        const afterExecution = (ids, result) => {
          void refresh()
          const only = ids.length === 1 ? actions.find(a => a.id === ids[0]) : null
          const item = only && result?.data?.results?.[only.id]
          if (only?.op === 'open_artifact' && item?.ok === true && item.artifactId) {
            openArtifact(item.artifactId, sessionId)
          }
          if (ids.some(id => result?.data?.displays?.[id]?.code === 'changed')) {
            setApproved(null)
            lookup.reload()
          }
        }

        const queryExecution = async () => {
          if (!unconfirmed || operation.current || check.deskId !== fromDeskId || deskCtx.forbidden || deskCtx.missing) return
          operation.current = check
          setChecking(true)
          setError('')
          try {
            const response = await api.fetchJson('/chief-of-staff/action-displays', {
              method: 'POST', readOnly: true, body: { sessionId, cardIds: [cardIdKey], includeDecision: true },
            })
            if (operation.current !== check) return
            const card = response?.cards?.[cardIdKey]
            const result = card?.deskId === fromDeskId && card?.decision
            if (result?.data?.executionId !== check.executionId) {
              setError(ct('acUnchecked'))
              return
            }
            const resolved = result.phase !== 'running' && check.ids.every(id =>
              executionStatus(result, check.executionId, id) !== 'acUnchecked')
            setCheck({ ...check, decision: result, resolved })
            if (resolved) afterExecution(check.ids, result)
            else setError(ct('acUnchecked'))
          } catch {
            setError(ct('acUnchecked'))
          } finally {
            if (operation.current === check) {
              operation.current = null
              setChecking(false)
            }
          }
        }

        const runVerb = async (verb, payloadArg, itemHint = null, batchIds = EMPTY_ARR) => {
          const ids = verb === 'execute_item' ? [itemHint.id] : batchIds
          if (operation.current || isRunning || (verb !== 'dismiss' && (!ids.length || !ids.every(canExecute)))) return
          const executionId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
          operation.current = executionId
          const uncertain = () => {
            if (verb === 'dismiss') return setError(ct('acCheckDismiss'))
            setSelectedState({ cardId: cardIdKey, ids: effectiveSelectedSet })
            setCheck({ ids, executionId, priorId: projectedId, deskId: fromDeskId })
            setError(ct('acErrTransport'))
          }
          setPending(verb === 'execute_item' ? (payloadArg?.itemId || 'execute_item') : verb)
          setPendingBatchIds(verb === 'execute' ? batchIds : EMPTY_ARR)
          setError('')
          try {
            const stopIds = ids.filter(id => stops.has(id))
            const payload = verb === 'dismiss' ? payloadArg : {
              ...payloadArg, executionId, displayTokens: Object.fromEntries(ids.map(id => [id, presentation.get(id).token])),
              ...(stopIds.length ? {
                turnIds: Object.fromEntries(stopIds.map(id => [id, stops.get(id).turnId])),
                clearQueues: Object.fromEntries(stopIds.filter(id => stops.get(id).checked).map(id => [id, stops.get(id).token])),
              } : {}),
            }
            const res = await act(verb, payload)
            if (operation.current !== executionId) return
            if (res?.status === 'refused') {
              setError(mapRefusal(res.reason))
            } else if (res?.status === 'settled') {
              setCheck(null)
              afterExecution(ids, res.decision)
            } else uncertain()
          } catch {
            uncertain()
          } finally {
            if (operation.current === executionId) operation.current = null
            setPending(null)
            setPendingBatchIds(EMPTY_ARR)
          }
        }

        const allSelectedFailed = showSelectionUi && effectiveSelectedIds.length > 0
          && effectiveSelectedIds.every(id => rawResults[id]?.ok === false)
        const primaryLabel = activeTargetIds.length === 1 && resendOnly(rawResults[activeTargetIds[0]])
          ? ct('acSendOnly') : showSelectionUi
          ? tf(ct, allSelectedFailed ? 'acRetrySel' : 'acExecSel', { n: effectiveSelectedIds.length })
          : (totalCount === 1
            ? (failedCount > 0 ? ct('acRetry') : ct('acExecOne'))
            : (runnableActions[0] && rawResults[runnableActions[0].id]?.ok === false ? ct('acRetry') : tf(ct, 'acRunRem', { n: runnableCount })))

        const statusMessage = isDismissed
          ? ct('acDismissed')
          : (phase === 'done'
            ? (skippedCount ? '' : ct('acDone'))
            : (phase === 'partial'
              ? tf(ct, 'acPartial', { done: completedCount, total: totalCount })
              : (phase === 'failed' ? ct('acFailed') : '')))

        const buildExecutePayload = targetIds => {
          const idSet = new Set(targetIds)
          const overrides = {}
          for (const a of actions) {
            if (idSet.has(a.id) && a.op === 'dispatch' && !a.modelSelection && rawResults[a.id]?.ok !== true && tierOverrides[a.id]) {
              overrides[a.id] = { workerTier: tierOverrides[a.id] }
            }
          }
          return {
            itemIds: targetIds,
            ...(Object.keys(overrides).length > 0 ? { overrides } : {}),
          }
        }

        const buildItemPayload = it => (
          it.op === 'dispatch' && !it.modelSelection && tierOverrides[it.id]
            ? { itemId: it.id, workerTier: tierOverrides[it.id] }
            : { itemId: it.id }
        )

        const buildExpandedData = (it, res, resolvedTier, view) => {
          const rows = []
          const blocks = []
          const d = view.source
          const add = (label, value, onClick, mono = false) => {
            if (value) rows.push({ label, value, onClick, mono })
          }
          add(ct('adIntent'), parts(formatActionOpLabel(it, res), view.subject, view.intent))
          if (!view.canInspect) return { rows, blocks }
          if (it.label !== view.label) add(ct('adAlias'), it.label)
          add(ct('acExpReason'), it.reason)
          add(ct('adRefs'), parts(it.taskId, it.identifier, it.sessionId, it.routineId, it.artifactId, it.loopId, it.scheduleId, it.key,
            it.statusId, it.stage, d.id, d.taskId, d.statusId, d.targetStatusId, d.scheduleId, d.loopId), null, true)
          if (view.taskId) {
            add(ct('adViewTask'), parts(view.task?.title, view.task?.identifier || res?.identifier, view.taskId),
              () => openBoardTask({ taskId: view.taskId }, sessionId))
          }
          if (view.sid) add(ct('adViewSession'), view.sid, () => openSession(view.sid, it.op === 'shift' ? null : d.deskId || fromDeskId), true)
          if (view.relatedName && !view.taskId && !view.sid) add(ct('adRelated'), view.relatedName)
          if (view.artifactId) {
            add(tr('openArtifact'), view.label, () => openArtifact(view.artifactId, sessionId))
          }
          if (it.op === 'dispatch') {
            const project = !res?.ok && view.verified && resolveClientProject(deskCtx.allBoardProjects, d.projectId || it.projectId)
            const effCwd = res?.ok ? (res.cwd || it.cwd || '') : (it.cwd || project?.cwd || (view.verified ? deskCtx.desk?.cwd : '') || '')
            rows.push({
              label: ct('acExpProj'), value: d.projectName || project?.name || it.projectId || ct('adWaitProject'),
              sub: effCwd, subMono: true,
            })
            const defaults = view.verified && !res?.ok && deskCtx.desk?.dispatchDefaults
            const effWt = res?.ok ? res.useWorktree : d.useWorktree ?? it.useWorktree
            const effBaseRef = res?.ok ? res.baseRef : d.baseRef || it.baseRef || defaults?.baseRef
            const branchPrefix = defaults?.branchPrefix || ''
            const wtVal = effWt
              ? parts(ct('acExpWtIso'), d.workspaceName, res?.ok ? res.branchName : d.branchName || it.branchName ||
                (branchPrefix ? tf(ct, 'acExpAutoBranch', { prefix: branchPrefix }) : ct('acExpAutoBranchDef')),
                effBaseRef && tf(ct, 'acExpBaseRef', { ref: effBaseRef }))
              : effWt === false ? parts(ct('acExpWtMain'), d.workspaceName) : ct('adNotRecorded')
            add(ct('acExpWt'), wtVal)
            add(ct('acRole'), res?.ok ? res.roleId || (it.roleId && ct('adNotRecorded')) : d.roleId || it.roleId)
            const expEngBadge = dispatchEngineBadgeOf(it, deskCtx.desk, res?.ok ? res : null, getSnap()?.availableEngines)
            if (expEngBadge || res?.acpDegraded) {
              add(ct('acExpEngine'), parts(expEngBadge?.label || res?.engine, res?.acpDegraded && ct('tvAcpDegraded')))
            }
            if (expEngBadge?.modeId) add(ct('acExpAcpMode'), expEngBadge.modeId, null, true)
            add(ct('acSuggested'), suggestedTier(res?.ok ? res : it))
            add(ct('acRequested'), parts(res?.requestedRoleId, formatModelFull(res?.requestedModelSelection)))
            if (res?.requestedBaseRef && res.requestedBaseRef !== res.baseRef) add(ct('acBase'), res.requestedBaseRef)
            const effGrant = resolveDispatchGrantTier(it, res)
            if (effGrant) {
              const effBranch = resolveDispatchAllowedBranch(it, res)
              const grantText = ct(`acGrant_${effGrant}`) || effGrant
              const grantSub = it.grantReason && it.grantReason !== it.reason ? it.grantReason : ''
              rows.push({
                label: ct('acGrantLabel'),
                value: effBranch ? `${grantText} (${effBranch})` : grantText,
                sub: grantSub,
              })
            }
            add(ct('acReadPaths'), pathList(res?.readPaths || it.readPaths), null, true)
            add(ct('acWritePaths'), pathList(res?.writePaths || it.writePaths), null, true)
            if (resolvedTier) {
              const fullModel = res?.ok ? formatModelFull(resolvedTier.modelSelection)
                : formatModelFull(resolvedTier.modelSelection || modelCatalog?.fallback, modelCatalog) || ct('wtWsDef')
              const modelVal = parts(resolvedTier.tier && tierLabelOf(resolvedTier.tier), fullModel) || ct('wtFbTag')
              rows.push({
                label: ct('acExpModel'),
                value: modelVal,
                sub: resolvedTier.fallback ? ct('wtFallback') : '',
                actionLabel: resolvedTier.fallback && !res?.ok ? ct('acExpCfgFast') : '',
                onAction: resolvedTier.fallback && !res?.ok
                  ? () => openDeskPanel(details.deskId || fromDeskId || null, null, 'settings')
                  : null,
              })
            }
            const effSkills = Array.isArray(it.skills)
              ? it.skills
              : (!res?.ok && view.verified ? deskCtx.skillsHint : [])
            if (effSkills.length > 0) {
              const skillsVal = Array.isArray(it.skills)
                ? effSkills.join(', ')
                : `${effSkills.join(', ')} (${ct('acExpInherited')})`
              rows.push({ label: ct('acExpSkills'), value: skillsVal, mono: true })
            }
            add(ct('acExpFlags'), actionFlags(it, res?.watch || d.watch))
            if (it.description) blocks.push({ label: ct('acExpDesc'), text: it.description })
            if (it.brief) blocks.push({ label: ct('tvBrief'), text: it.brief })
          } else if (it.op === 'steer') {
            rows.push({ label: ct('tvBehavior'), value: ct(`tvBh_${normalizeSteerBehavior(it.behavior)}`) })
            if (it.message) blocks.push({ label: ct('tvMsg'), text: it.message })
          } else if (it.op === 'shift') {
            if (!res?.ok && it.modelSelection) rows.push({ label: ct('acExpModel'), value: formatModelFull(it.modelSelection, modelCatalog) })
            if (it.handoffNote) blocks.push({ label: ct('tvNote'), text: it.handoffNote })
          } else if (it.op === 'upsert_schedule') {
            if (it.key || it.scheduleId) rows.push({ label: ct('tvAction'), value: it.key || it.scheduleId, mono: true })
            if (it.cron) rows.push({ label: ct('acExpCron'), value: it.cron, mono: true })
            if (it.timeZone) rows.push({ label: ct('acExpTz'), value: it.timeZone, mono: true })
            if (typeof it.active === 'boolean') rows.push({ label: ct('acExpActive'), value: ct(it.active ? 'acSchResume' : 'acSchPause') })
            if (it.prompt) blocks.push({ label: ct('acExpPrompt'), text: it.prompt })
          } else if (it.op === 'upsert_loop') {
            if (it.loopId) rows.push({ label: ct('tvAction'), value: it.loopId, mono: true })
            if (it.mode) rows.push({ label: ct('ntMode'), value: it.mode === 'autonomy_l2' ? ct('acLoopL2') : ct('acLoopReport') })
            if (it.cron) rows.push({ label: ct('acExpCron'), value: it.cron, mono: true })
            if (it.timeZone) rows.push({ label: ct('acExpTz'), value: it.timeZone, mono: true })
            if (Array.isArray(it.allowedProjects) && it.allowedProjects.length > 0) {
              rows.push({ label: ct('acExpAllowed'), value: (d.targetProjectNames || d.projectNames)?.join(', ') || ct('adNotRecorded'), sub: it.allowedProjects.join(', '), subMono: true })
            }
            if (typeof it.requireWorktree === 'boolean') {
              rows.push({ label: ct('acExpReqWt'), value: ct(it.requireWorktree ? 'acExpYes' : 'acExpNo') })
            }
            if (it.maxDispatchesPerRun !== undefined) {
              rows.push({ label: ct('acExpMaxDisp'), value: String(it.maxDispatchesPerRun), mono: true })
            }
            if (typeof it.enabled === 'boolean') {
              rows.push({ label: ct('acExpActive'), value: ct(it.enabled ? 'acSchResume' : 'acSchPause') })
            }
            if (it.playbookContent) blocks.push({ label: ct('acExpPlaybook'), text: it.playbookContent })
          } else if (PR_ACTION_OPS.has(it.op)) {
            add(ct('acPrRepo'), `${d.repo || it.repo}#${d.prNumber || it.number}`, null, true)
            if (d.headRefName && d.baseRefName) add(ct('acPrBranch'), `${d.headRefName} → ${d.baseRefName}`, null, true)
            if (d.headSha || it.expectedHeadSha) add(ct('acPrSha'), (d.headSha || it.expectedHeadSha).slice(0, 12), null, true)
            if (it.op === 'pr_merge') add(ct('acPrMethod'), (d.mergeMethod || it.mergeMethod || '').toUpperCase(), null, true)
            if (d.viewerLogin || d.expectedAccount || it.expectedAccount) {
              add(ct('acPrAccount'), `@${d.viewerLogin || d.expectedAccount || it.expectedAccount}`, null, true)
            }
            if (it.body) blocks.push({ label: ct('acPrBody'), text: it.body })
            if (it.commitMessage) blocks.push({ label: ct('acExpDesc'), text: it.commitMessage })
            if (it.brief) blocks.push({ label: ct('tvBrief'), text: it.brief })
          }
          return rows.length > 0 || blocks.length > 0 ? { rows, blocks } : null
        }

        const onCardKeyDown = e => {
          if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || !canInteract || isRunning || !executable) return
          if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key === 'Enter') {
            const target = e.target
            if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, .xterm'))) return
            if (typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
            e.preventDefault()
            e.stopPropagation()
            void runVerb('execute', buildExecutePayload(activeTargetIds), null, activeTargetIds)
          }
        }

        const recMatches = sameIdList(effectiveSelectedIds, recommendedTargetIds)
        const allMatches = sameIdList(effectiveSelectedIds, selectAllTargetIds)
        const pureSingleGroup = showSelectionUi && groupInfo.groups.length === 1 && actions.every(a => groupInfo.groupOf.has(a.id))

        return h('div', {
          className: 'cos-ac',
          tabIndex: canInteract && !isRunning ? 0 : undefined,
          'aria-busy': busy || checking || isServerRunning || undefined,
          'data-cos-action-card': details.deskId || 'default',
          onKeyDown: canInteract && !isRunning ? onCardKeyDown : undefined,
        },
          h('header', { className: 'cos-ac-hd' },
            h('span', { className: 'cos-ac-hl' },
              h(IconCompass, { size: 14 }),
              h('span', null, ct('acHeading'))),
            h('span', { className: 'cos-ac-hr' },
              deskName ? h('span', { className: 'cos-ac-dk' }, deskName) : null,
              isRunningAction
                ? h('span', { className: 'cos-ac-run', role: 'status' },
                  h(StateDot, { state: 'ongoing', size: 12 }),
                  renderShimmer(tf(ct, 'acRunningProg', { done: batchDone, total: batchTotal }), 'cos-ac-rt'))
                : h('span', { className: 'cos-ac-bg' },
                  completedCount > 0 || phase === 'done'
                    ? (skippedCount ? totals : tf(ct, 'acProg', { done: completedCount, total: totalCount }))
                    : tf(ct, 'acItems', { n: totalCount })))),
          h('div', { className: 'cos-ac-b' },
            summary,
            showSelectionUi ? h('div', { className: 'cos-ac-sel', 'data-cos-selbar': '' },
              h('span', { className: 'cos-ac-sel-c' }, tf(ct, 'acSelCount', { sel: effectiveSelectedIds.length, total: runnableCount })),
              h('div', { className: 'cos-ac-sel-a' },
                recommendedTargetIds.length > 0 ? h(Button, {
                  size: 'sm', variant: 'ghost',
                  disabled: isRunning || recMatches,
                  onClick: () => updateSelection(recommendedTargetIds),
                }, ct('acSelRec')) : null,
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  disabled: isRunning || allMatches,
                  onClick: () => updateSelection(selectAllTargetIds),
                }, ct('acSelAll')),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  disabled: isRunning || effectiveSelectedIds.length === 0,
                  onClick: () => updateSelection(EMPTY_ARR),
                }, ct('acSelClear')))) : null,
            h('ul', {
              className: `cos-ac-ls${showSelectionUi ? ' has-sel' : ''}`,
              ...(pureSingleGroup ? { role: 'radiogroup', 'aria-label': ct('acGroupSingle') } : {}),
            }, actions.map(it => {
              const res = rawResults[it.id] && typeof rawResults[it.id] === 'object' ? rawResults[it.id] : null
              const ok = res?.ok === true
              const superseded = !ok && supersededSet.has(it.id)
              const effectiveGroup = groupInfo.groupOf.get(it.id) || ''
              const isSelected = !ok && !superseded && effectiveSelectedSet.has(it.id)
              const isThisRunning = !ok && !superseded && isRunningAction && (
                runningItemId
                  ? runningItemId === it.id
                  : (pending === it.id || (pending === 'execute' && it.id === firstQueuedId))
              )
              const isQueued = !ok && !superseded && !isThisRunning && isBatchRunning && activeBatchSet.has(it.id)
              const failed = !ok && !superseded && !isThisRunning && !isQueued && res?.ok === false
              const view = presentation.get(it.id)
              const stop = !ok && !superseded && canInteract && !lookup.loading && view.verified && stops.get(it.id)
              const retryLabel = ct(resendOnly(res) ? 'acSendOnly' : 'acRetry')
              const opLabel = formatActionOpLabel(it, res)
              const grantTier = resolveDispatchGrantTier(it, res)
              const itemLabel = parts(opLabel, view.subject, view.meta)
              const record = lookup.card?.items?.[it.id]
              const plan = it.op === 'dispatch' && record?.recommendedWorkerTier
                ? { ...it, recommendedWorkerTier: record.recommendedWorkerTier, workerTierReason: record.workerTierReason } : it
              const engineBadge = it.op === 'dispatch' && !superseded && !isDismissed
                ? dispatchEngineBadgeOf(plan, deskCtx.desk, ok ? res : null, getSnap()?.availableEngines)
                : null
              const resolvedTier = it.op !== 'dispatch' || superseded || isDismissed ? null
                : ok ? dispatchModelInfo(it, null, res, false, null)
                  : deskCtx.desk || it.modelSelection ? resolveClientDispatchTier(plan, deskCtx, res, tierOverrides[it.id]) : null
              const canToggleTier = Boolean(
                resolvedTier && !engineBadge && !ok && !superseded && !isThisRunning && !isQueued && canInteract && !isRunning && !it.modelSelection && hasFastTier,
              )
              const expandedData = buildExpandedData(plan, res, resolvedTier, view)
              const isExpanded = Boolean(expandedData && expandedSet?.has(it.id))
              const expId = `cos-ac-exp-${cardIdKey || 'c'}-${it.id}`
              const groupHintText = actionGroup(groupInfo, effectiveGroup)
              const jumpPlaybook = res?.playbookPath || ''
              const quickLink = view.sid
                ? mkLinkBtn(tr('opWrk'), () => openSession(view.sid, it.op === 'shift' ? null : view.source.deskId || fromDeskId))
                : view.artifactId
                  ? mkLinkBtn(tr('openArtifact'), () => openArtifact(view.artifactId, sessionId))
                  : jumpPlaybook && view.canInspect && !deskCtx.missing
                    ? mkLinkBtn(ct('ntOpenPlaybook'), () => openDeskPanel(view.source.deskId || fromDeskId, null, 'wiki', jumpPlaybook))
                    : view.taskId && it.op !== 'open_artifact'
                      ? mkLinkBtn(tr('opBd'), () => openBoardTask({ taskId: view.taskId }, sessionId))
                      : null
              const tierStrip = (engineBadge || resolvedTier)
                ? h('div', { className: 'cos-ac-tm' },
                  engineBadge
                    ? h(Tag, { tone: 'outline', className: 'cos-ac-eng' }, parts(engineBadge.label, engineBadge.modeId))
                    : null,
                  resolvedTier && (!engineBadge || ok)
                    ? (ok ? h('span', { className: 'cos-ac-md', title: resolvedTier.title }, resolvedTier.label)
                      : canToggleTier
                      ? wrapTip(ct('wtSwitchTip'), h('button', {
                          type: 'button',
                          className: `cos-ac-tg${resolvedTier.tier === 'fast' ? ' is-fast' : ''}`,
                          'aria-pressed': resolvedTier.tier === 'fast',
                          'aria-label': ct('wtSwitchTip'),
                          'data-cos-tier-toggle': it.id,
                          onClick: e => {
                            e.stopPropagation()
                            const nextTier = resolvedTier.tier === 'fast' ? 'default' : 'fast'
                            setTierState(prev => ({
                              cardId: cardIdKey,
                              map: { ...(prev && prev.cardId === cardIdKey ? prev.map : {}), [it.id]: nextTier },
                            }))
                          },
                        },
                        h('span', { className: `cos-ac-tgo${resolvedTier.tier !== 'fast' ? ' is-on' : ''}` }, ct('wtDefault')),
                        h('span', { className: `cos-ac-tgo${resolvedTier.tier === 'fast' ? ' is-on' : ''}` }, ct('wtFast'))), 'top')
                      : h('span', {
                          className: `cos-ac-tb${resolvedTier.tier === 'fast' ? ' is-fast' : ''}`,
                          title: resolvedTier.fallback ? ct('wtFallback') : undefined,
                        }, `${tierLabelOf(resolvedTier.tier)}${resolvedTier.fallback ? ` (${ct('wtFbTag')})` : ''}`))
                    : null,
                  !ok && resolvedTier && !engineBadge && h('span', {
                    className: 'cos-ac-md',
                    title: modelTitleOf(resolvedTier.modelSelection, resolvedTier.fallback),
                  }, modelLabelOf(resolvedTier.modelSelection, modelCatalog)))
                : null
              const isHighRiskPr = HIGH_RISK_PR_OPS.has(it.op)
              const isRetryBlocked = retryBlocked(res)
              const selectionCtrl = showSelectionUi && !isHighRiskPr
                ? (effectiveGroup
                  ? (() => {
                    const checked = ok || isSelected
                    const radioDisabled = ok || superseded || isRunning || isRetryBlocked
                    const btn = h('button', {
                      type: 'button',
                      role: 'radio',
                      className: `cos-ac-rd${checked ? ' is-on' : ''}`,
                      'aria-checked': checked,
                      'aria-label': itemLabel,
                      disabled: radioDisabled,
                      'data-cos-radio': it.id,
                      'data-cos-radio-group': effectiveGroup,
                      onClick: e => {
                        e.stopPropagation()
                        if (!radioDisabled) toggleGroupItem(it.id, effectiveGroup)
                      },
                    }, h('span', { className: 'cos-ac-rdd', 'aria-hidden': true }))
                    return pureSingleGroup
                      ? btn
                      : h('span', { className: 'cos-ac-rg', role: 'radiogroup', 'aria-label': groupHintText }, btn)
                  })()
                  : (isComp(Checkbox)
                    ? h(Checkbox, {
                        className: 'cos-ac-cb',
                        checked: ok || isSelected,
                        disabled: ok || superseded || isRunning || isRetryBlocked,
                        label: itemLabel,
                        onChange: next => {
                          if (!ok && !superseded && !isRunning && !isRetryBlocked) toggleMultiItem(it.id, Boolean(next))
                        },
                      })
                    : null))
                : null
              const expandBtn = expandedData
                ? wrapTip(isExpanded ? ct('acExpHide') : ct('acExpShow'), h('button', {
                    type: 'button',
                    className: 'cos-ac-eb',
                    'aria-expanded': isExpanded,
                    'aria-controls': expId,
                    'aria-label': parts(isExpanded ? ct('acExpHide') : ct('acExpShow'), itemLabel),
                    'data-cos-expand': it.id,
                    onClick: e => {
                      e.stopPropagation()
                      toggleExpanded(it.id)
                    },
                  },
                  h('span', { className: 'cos-ac-ec', 'aria-hidden': true },
                    isComp(IconChevronRightOutlineRegular)
                      ? h(IconChevronRightOutlineRegular, { size: 14 })
                      : (isExpanded ? '▾' : '▸'))), 'top')
                : null
              const opTone = ok ? 'success' : (isThisRunning || superseded ? 'neutral' : actionOpTone(it, res))
              const isHighRisk = !ok && !superseded && (grantTier === 'edit_commit_push' || isHighRiskPr || opTone === 'warning' || opTone === 'danger')
              return h('li', {
                key: it.id,
                className: `cos-ac-it${ok ? ' is-ok' : ''}${superseded ? ' is-sup' : ''}${isThisRunning ? ' is-run' : ''}${failed ? ' is-e' : ''}${isHighRisk ? ' is-risk' : ''}${isExpanded ? ' is-exp' : ''}`,
              },
                h('div', { className: 'cos-ac-row' },
                  h('div', { className: 'cos-ac-im' },
                    selectionCtrl,
                    h('div', { className: 'cos-ac-ic' },
                      h('div', { className: 'cos-ac-top' },
                        h('span', { className: 'cos-ac-il' }, view.label)),
                      h('div', { className: 'cos-ac-badges' },
                        h(Tag, {
                          tone: opTone,
                          className: 'cos-ac-op',
                        }, h('span', { className: 'cos-ac-opt', title: opLabel, 'data-cos-grant': grantTier || undefined }, opLabel)),
                        it.recommended === true ? h(Tag, { tone: 'info', className: 'cos-ac-rec' }, ct('acRec')) : null,
                        view.number ? h('span', { className: 'cos-ac-number' }, view.number) : null,
                        groupHintText ? h('span', { className: 'cos-ac-grp', title: groupHintText }, groupHintText) : null),
                      renderLinkedTaskRow(view.linkedTask),
                      tierStrip,
                      view.meta ? h('span', { className: 'cos-ac-id', title: view.meta }, view.meta) : null,
                      checkedDecision && check.ids.includes(it.id) && !resendOnly(res) ? (() => {
                        const statusText = ct(executionStatus(checkedDecision, check.executionId, it.id))
                        return h('span', { className: 'cos-ac-id', title: statusText }, statusText)
                      })() : null,
                      stop && !unknownResult(res) ? h('div', { className: 'cos-ac-stop' },
                        stop.token ? h(Checkbox, {
                          checked: stop.checked, disabled: isRunning,
                          label: tf(ct, 'acClearQueue', { n: stop.queueCount }),
                          onChange: checked => setClearQueues(prev => ({ ...prev, [it.id]: checked ? stop.token : null })),
                        }) : null,
                        !stop.allowed ? ct('acStopUnavailable') : !stop.checked && parts(ct('acKeepQueue'),
                          stop.queueCount == null && ct('acQueueUnknown'),
                          stop.queueCount > 0 && !stop.token && tf(ct, 'acQueueLocked', { n: stop.queueCount }))) : null,
                      failed ? h('span', { className: 'cos-ac-ie', role: 'alert' },
                        isInterrupt(it) && (res.stopStatus || res.sendStatus) ? steerOutcome({ ...res, behavior: it.behavior }) : view.failedReason) : null,
                      canInteract && isHighRiskPr && !ok && !superseded ? h('div', { className: 'cos-ac-pr-box' },
                        h('div', { className: 'cos-ac-pr-meta' },
                          h('span', { className: 'cos-ac-pr-code' }, `${view.source.repo || it.repo}#${view.source.prNumber || it.number}`),
                          view.source.headRefName && view.source.baseRefName ? h('span', { className: 'cos-ac-pr-code' }, `${view.source.headRefName} → ${view.source.baseRefName}`) : null,
                          (view.source.headSha || it.expectedHeadSha) ? h('span', { className: 'cos-ac-pr-code' }, (view.source.headSha || it.expectedHeadSha).slice(0, 7)) : null,
                          it.op === 'pr_merge' && it.mergeMethod ? h(Tag, { tone: 'warning', size: 'sm' }, it.mergeMethod.toUpperCase()) : null,
                          (view.source.viewerLogin || view.source.expectedAccount || it.expectedAccount) ? h('span', { className: 'cos-ac-pr-code' }, `@${view.source.viewerLogin || view.source.expectedAccount || it.expectedAccount}`) : null),
                        h('div', { className: 'cos-ac-pr-foot' },
                          h('span', { className: 'cos-ac-pr-hint' }, ct('acPrSingleOnly')),
                          h(Button, {
                            size: 'sm',
                            variant: 'primary',
                            className: it.op === 'pr_merge' ? 'cos-ac-pr-merge-btn' : undefined,
                            disabled: isRunning || !canExecute(it.id),
                            onClick: () => void runVerb('execute_item', { itemId: it.id }, it),
                          }, it.op === 'pr_merge' ? ct('acPrConfirmMerge') : ct('acPrConfirmApprove')))) : null,
                      canInteract && needsReview(it.id) ? h('div', { className: 'cos-ac-review' },
                        failed ? null : h('span', null, ct('adChanged')),
                        h(Button, {
                          size: 'sm', variant: 'ghost', disabled: isRunning,
                          'aria-label': parts(ct('adReviewed'), itemLabel),
                          onClick: () => setApproved(previous => new Set(previous).add(approvalKey(it.id))),
                        }, ct('adReviewed'))) : null)),
                  h('div', { className: 'cos-ac-ia' },
                    expandBtn,
                    ok ? h(React.Fragment, null,
                      h(StateDot, { state: 'done', size: 9 }),
                      quickLink) : null,
                    superseded ? h('span', { className: 'cos-ac-sup' }, ct('acSuperseded')) : null,
                    isThisRunning ? h('span', { className: 'cos-ac-run', role: 'status' },
                      h(StateDot, { state: 'ongoing', size: 13 }),
                      renderShimmer(ct('acWorking'), 'cos-ac-rs')) : null,
                    isQueued ? h('span', { className: 'cos-ac-q' }, ct('acQueued')) : null,
                    failed ? h(React.Fragment, null,
                      h(StateDot, { state: 'error', size: 9 }),
                      quickLink,
                      !isRetryBlocked && !isRunning && canInteract ? h(Button, {
                        size: 'sm', variant: 'outline', disabled: !canExecute(it.id),
                        'aria-label': parts(retryLabel, itemLabel),
                        'data-cos-retry': it.id,
                        onClick: () => void runVerb('execute_item', buildItemPayload(it), it),
                      }, retryLabel) : null) : null,
                    !ok && !superseded && !isThisRunning && !isQueued && !failed ? quickLink : null)),
                isExpanded && expandedData ? h('div', { id: expId, className: 'cos-ac-exp', 'data-cos-expanded': it.id },
                  expandedData.rows.length > 0 ? h('dl', { className: 'cos-ac-kv' }, expandedData.rows.map((row, rIdx) => h(React.Fragment, { key: `${row.label}-${rIdx}` },
                    h('dt', { className: 'cos-ac-k' }, row.label),
                    h('dd', { className: `cos-ac-v${row.mono ? ' is-m' : ''}` },
                      row.onClick
                        ? h('button', { type: 'button', className: 'cos-ac-exp-lk', onClick: e => { e.stopPropagation(); row.onClick() } },
                          row.value,
                          isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 12 }) : null)
                        : h('span', null, row.value),
                      row.sub ? h('span', { className: `cos-ac-vsub${row.subMono ? ' is-m' : ''}` }, row.sub) : null,
                      row.actionLabel && row.onAction
                        ? h('button', { type: 'button', className: 'cos-ac-exp-lk', onClick: e => { e.stopPropagation(); row.onAction() } },
                          row.actionLabel,
                          isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 12 }) : null)
                        : null)))) : null,
                  expandedData.blocks.map((blk, bIdx) => h('div', { key: `${blk.label}-${bIdx}`, className: 'cos-ac-blk' },
                    h('span', { className: 'cos-ac-blkl' }, blk.label),
                    h('pre', { className: 'cos-ac-pre' }, blk.text)))) : null)
            })),
            statusMessage ? h('p', { role: 'status', className: 'cos-ac-st' }, statusMessage) : null,
            error ? h('p', { role: 'alert', className: 'cos-ac-err' }, error) : null,
            unconfirmed ? h(Button, {
              size: 'sm', variant: 'outline', disabled: checking || check.deskId !== fromDeskId || deskCtx.forbidden || deskCtx.missing,
              onClick: () => void queryExecution(),
            }, ct(checking ? 'acChecking' : 'acCheck')) : canRefresh ? h(Button, {
              size: 'sm', variant: 'ghost', disabled: isRunning,
              onClick: () => { lookup.reload(); void refresh() },
            }, ct('adRefresh')) : null,
            showFooter ? h('footer', { className: 'cos-ac-ft' },
              h('span', { className: 'cos-ac-sc' }, ct('acScope')),
              h('div', { className: 'cos-ac-acts' },
                h(Button, {
                  size: 'sm', variant: 'ghost', disabled: isRunning,
                  onClick: () => void runVerb('dismiss'),
                }, pending === 'dismiss' ? ct('acWorking') : ct('acDismiss')),
                activeTargetIds.length > 0 ? h(Button, {
                  size: 'sm', variant: 'primary',
                  disabled: isRunning || !executable,
                  onClick: () => void runVerb('execute', buildExecutePayload(activeTargetIds), null, activeTargetIds),
                }, isRunningAction
                  ? h(React.Fragment, null,
                    h(StateDot, { state: 'ongoing', size: 12 }),
                    batchTotal > 1 ? tf(ct, 'acRunningBtn', { done: batchDone, total: batchTotal }) : ct('acWorking'))
                  : primaryLabel) : null)) : null))
      }

      function CosActionCardStreamingBody({ code, draft, summary, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const parsed = React.useMemo(() => parseStreamingCosActions(typeof code === 'string' ? code : ''), [code])
        const deskCtx = useActionDesk(parsed.deskId)
        const modelCatalog = useChatModelCatalog(false)
        const groupInfo = React.useMemo(() => buildActionGroupInfo(parsed.actions), [parsed.actions])
        const deskName = deskCtx.name || ct(deskCtx.missing ? 'adDeskMissing' : 'adWaitDesk')
        const actions = parsed.actions
        const fallbackSummary = !summary && (draft?.title || draft?.brief)
          ? h('div', { className: 'cos-ac-ss' },
            draft?.title ? h('strong', { className: 'cos-ac-st-t' }, draft.title) : null,
            draft?.brief ? h('p', { className: 'cos-ac-st-b' }, draft.brief) : null)
          : null

        return h('div', {
          className: 'cos-ac is-stream',
          'aria-busy': true,
          'data-cos-action-card-streaming': parsed.deskId || 'default',
        },
          h('header', { className: 'cos-ac-hd' },
            h('span', { className: 'cos-ac-hl' },
              h(IconCompass, { size: 14 }),
              h('span', null, ct('acHeading'))),
            h('span', { className: 'cos-ac-hr' },
              deskName ? h('span', { className: 'cos-ac-dk' }, deskName) : null,
              h('span', { className: 'cos-ac-run', role: 'status' },
                h(StateDot, { state: 'ongoing', size: 12 }),
                renderShimmer(actions.length > 0 ? tf(ct, 'acParsed', { n: actions.length }) : ct('acPreparing'), 'cos-ac-rt')))),
          h('div', { className: 'cos-ac-b' },
            summary ?? fallbackSummary,
            actions.length > 0
              ? h('ul', { className: 'cos-ac-ls' }, actions.map((it, idx) => {
                const view = actionPresentation(it, deskCtx, tr, { streaming: true })
                const opLabel = formatActionOpLabel(it)
                const grantTier = resolveDispatchGrantTier(it)
                const groupHintText = actionGroup(groupInfo, groupInfo.groupOf.get(it.id))
                const streamEngineBadge = it.op === 'dispatch'
                  ? dispatchEngineBadgeOf(it, deskCtx.desk, null, getSnap()?.availableEngines)
                  : null
                const resolvedTier = it.op === 'dispatch' && !streamEngineBadge && (deskCtx.desk || it.modelSelection)
                  ? resolveClientDispatchTier(it, deskCtx) : null
                const streamOpTone = it.partial && !grantTier ? 'neutral' : actionOpTone(it)
                const streamHighRisk = grantTier === 'edit_commit_push' || HIGH_RISK_PR_OPS.has(it.op) || streamOpTone === 'warning' || streamOpTone === 'danger'
                return h('li', {
                  key: it.id || `s-${idx}`,
                  className: `cos-ac-it${it.partial ? ' is-run' : ''}${streamHighRisk ? ' is-risk' : ''}`,
                },
                  h('div', { className: 'cos-ac-row' },
                    h('div', { className: 'cos-ac-im' },
                      h('div', { className: 'cos-ac-ic' },
                        h('div', { className: 'cos-ac-top' },
                          h('span', { className: 'cos-ac-il' }, view.label)),
                        h('div', { className: 'cos-ac-badges' },
                          h(Tag, {
                            tone: streamOpTone,
                            className: 'cos-ac-op',
                          }, h('span', { className: 'cos-ac-opt', title: opLabel, 'data-cos-grant': grantTier || undefined }, opLabel)),
                          it.recommended === true ? h(Tag, { tone: 'info', className: 'cos-ac-rec' }, ct('acRec')) : null,
                          view.number ? h('span', { className: 'cos-ac-number' }, view.number) : null,
                          groupHintText ? h('span', { className: 'cos-ac-grp' }, groupHintText) : null),
                        renderLinkedTaskRow(view.linkedTask),
                        streamEngineBadge
                          ? h('div', { className: 'cos-ac-tm' },
                              h(Tag, { tone: 'outline', className: 'cos-ac-eng' }, parts(streamEngineBadge.label, streamEngineBadge.modeId)))
                          : resolvedTier ? h('div', { className: 'cos-ac-tm' },
                              h('span', { className: `cos-ac-tb${resolvedTier.tier === 'fast' ? ' is-fast' : ''}`, title: resolvedTier.fallback ? ct('wtFallback') : undefined }, `${tierLabelOf(resolvedTier.tier)}${resolvedTier.fallback ? ` (${ct('wtFbTag')})` : ''}`),
                              h('span', { className: 'cos-ac-md', title: modelTitleOf(resolvedTier.modelSelection, resolvedTier.fallback) }, modelLabelOf(resolvedTier.modelSelection, modelCatalog))) : null,
                        view.meta ? h('span', { className: 'cos-ac-id' }, view.meta) : null)),
                    it.partial
                      ? h('div', { className: 'cos-ac-ia' }, h(StateDot, { state: 'ongoing', size: 12 }))
                      : null))
              }))
              : h('div', { className: 'cos-ac-sk', 'aria-hidden': true },
                h('span', { className: 'cos-ac-skb', style: { width: '56px' } }),
                h('span', { className: 'cos-ac-skb', style: { width: '52%' } })),
            h('footer', { className: 'cos-ac-ft' },
              h('span', { className: 'cos-ac-sc' }, ct('acStreamHint')))))
      }

      function HeaderActions({ sessionId, t: stT, mobileTray = false, hasTrailingSlot = false }) {
        useLocaleRev()
        const tr = stT ?? t
        const slice = useSlice(s => {
          const view = findViewBySession(s, sessionId)
          const isDispatched = Boolean(sessionId && Object.prototype.hasOwnProperty.call(s.dispatchedSessions ?? {}, sessionId))
          return {
            loaded: s.loaded,
            view,
            isDispatched,
            desks: s.desks,
            busy: s.busy,
          }
        })
        const [open, setOpen] = React.useState(false)
        const [adopting, setAdopting] = React.useState(false)
        if (!slice?.loaded) return null
        const { view, isDispatched, desks, busy } = slice

        if (!view) {
          if (!sessionId || isDispatched || !Array.isArray(desks) || desks.length === 0) return null
          const adoptItems = [
            { type: 'label', id: 'lbl-adopt', text: ct('adoptTitle') },
            ...desks.filter(v => !v.desk.paused).map(v => ({
              id: `adopt:${v.desk.id}`,
              label: v.desk.name,
              icon: colorDot(v.desk.color),
            })),
          ]
          if (adoptItems.length <= 1) return null
          return h('div', { className: 'cos-ha', 'data-cos-adopt': sessionId },
            h(Menu, {
              open, onClose: () => setOpen(false), portal: true, dense: true, align: 'end',
              anchor: h(Button, {
                size: 'sm', variant: 'ghost', className: 'cos-ht', disabled: busy || adopting,
                'aria-haspopup': 'menu', 'aria-expanded': open,
                onClick: () => setOpen(v => !v),
              },
              h(IconCompass, { size: 13 }),
              h('span', { className: 'cos-hn' }, ct('adoptLbl'))),
              items: adoptItems,
              onSelect: async id => {
                setOpen(false)
                if (!id.startsWith('adopt:')) return
                const targetId = id.slice(6)
                const target = desks.find(v => v.desk.id === targetId)
                setAdopting(true)
                try {
                  await fetchJson('/chief-of-staff/adopt', { method: 'POST', body: { deskId: targetId, sessionId } })
                  toastOk?.(tf(ct, 'adoptOk', { name: target?.desk?.name || targetId }))
                  await refresh()
                } catch (err) {
                  toastErr?.(err)
                } finally {
                  setAdopting(false)
                }
              },
            }))
        }

        const { desk } = view
        const alert = deskAlertStats(view)
        const pauseIcon = desk.paused
          ? (IconPlayOutlineRegular ? h(IconPlayOutlineRegular, { size: 14 }) : h(StateDot, { state: 'done', size: 10 }))
          : (IconPauseOutlineRegular ? h(IconPauseOutlineRegular, { size: 14 }) : h(StateDot, { state: 'idle', size: 10 }))

        const items = []
        if (desks.length > 1) {
          items.push({ type: 'label', id: 'lbl-sw', text: ct('gSw') })
          for (const v of desks) {
            const st = deskAlertStats(v)
            const sfx = v.desk.paused ? ` · ${tr('paused')}` : (st.blocked > 0 ? ` · ${st.blocked}` : (st.unread > 0 ? ` · ${st.unread}` : ''))
            items.push({ id: `desk:${v.desk.id}`, label: `${v.desk.name}${sfx}`, icon: colorDot(v.desk.color) })
          }
          items.push({ type: 'separator', id: 'sep-sw' })
        }
        items.push(
          { type: 'label', id: 'lbl-cur', text: ct('gCur') },
          { id: '__shift__', label: tr('shift'), icon: h(IconShift, { size: 14 }) },
          { id: '__pause__', label: desk.paused ? tr('resume') : tr('pause'), icon: pauseIcon },
          { id: '__board__', label: tr('board'), icon: h(IconBoardMini, { size: 14 }) },
          { type: 'separator', id: 'sep-mng' },
          { type: 'label', id: 'lbl-mng', text: ct('gMng') },
          { id: '__panel__', label: tr('desk'), icon: h(IconCompass, { size: 14 }) },
          { id: '__create__', label: tr('newD'), icon: IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 14 }) : undefined },
        )

        const triageCount = !desk.paused ? alert.blocked : 0
        const openTriageDrawer = () => {
          const toggleBtn = typeof document !== 'undefined' && sessionId
            ? document.getElementById(`dsh-session-panel-toggle-${sessionId}`)
            : null
          if (toggleBtn && typeof toggleBtn.click === 'function' && toggleBtn.getAttribute('aria-disabled') !== 'true') {
            toggleBtn.click()
            return
          }
          openDeskPanel(desk.id)
        }

        return h('div', { className: `cos-ha${mobileTray ? ' is-tray' : ''}${hasTrailingSlot ? ' has-tray' : ''}`, 'data-cos-header': desk.id },
          h(Menu, {
            open, onClose: () => setOpen(false), portal: true, dense: true, align: 'end', selectedId: `desk:${desk.id}`,
            anchor: h(Button, {
              size: 'sm', variant: 'ghost', className: 'cos-ht',
              'data-cos-switcher': desk.id, 'aria-haspopup': 'menu', 'aria-expanded': open,
              onClick: () => setOpen(v => !v),
            },
            colorDot(desk.color),
            h('span', { className: 'cos-hn', title: desk.name }, desk.name),
            desk.paused ? h('span', { className: 'cos-hp' }, tr('paused')) : null,
            IconChevronDownOutlineRegular ? h(IconChevronDownOutlineRegular, { size: 13 }) : null),
            items,
            onSelect: id => {
              setOpen(false)
              if (id === '__panel__') openDeskPanel(desk.id)
              else if (id === '__create__') openDeskPanel(desk.id, 'create')
              else if (id === '__shift__') void triggerShift(desk.id)
              else if (id === '__pause__') void togglePauseDesk(desk)
              else if (id === '__board__') openBoard(deskBoardTarget(desk))
              else if (id.startsWith('desk:')) void openDeskChat(id.slice(5))
            },
          }),
          triageCount > 0 ? wrapTip(tf(ct, 'hdrTriageTip', { n: triageCount }), h('button', {
            type: 'button',
            className: 'cos-triage-btn',
            'data-cos-triage': desk.id,
            'aria-label': tf(ct, 'hdrTriageTip', { n: triageCount }),
            onClick: openTriageDrawer,
          },
          h(StateDot, { state: 'warning', size: 6 }),
          h('span', { className: 'cos-triage-tx' }, tf(ct, 'hdrTriage', { n: triageCount }))), 'bottom') : null,
          wrapTip(tf(ct, 'shiftTip', { name: desk.name }), h(Button, {
            size: 'sm', variant: 'ghost', className: 'cos-hi cos-ib', disabled: busy,
            'aria-label': tr('shift'), onClick: () => void triggerShift(desk.id),
          }, h(IconShift, { size: 15 })), 'bottom'))
      }

      function BackToDeskButton({ sessionId, deskId, mobileTray = false, hasTrailingSlot = false }) {
        useLocaleRev()
        const state = useSlice(s => {
          if (!sessionId || findViewBySession(s, sessionId)) return null
          const view = s.desks.find(v => v?.desk?.id === deskId)
          if (!view?.desk) return null
          return {
            id: view.desk.id,
            name: view.desk.name || view.desk.id,
            color: view.desk.color || '#6366f1',
            busy: Boolean(s.busy),
          }
        })
        if (!state) return null
        const tip = tf(ct, 'bkTip', { name: state.name })
        const label = tf(ct, 'bkLbl', { name: state.name })
        return wrapTip(tip, h('button', {
          type: 'button',
          className: `cos-bk${mobileTray ? ' is-tray' : ''}${hasTrailingSlot ? ' has-tray' : ''}`,
          disabled: state.busy,
          'data-cos-back-to-desk': state.id,
          'aria-label': tip,
          onClick: () => { void openDeskChat(state.id) },
        },
        h('span', { className: 'cos-bk-ic', 'aria-hidden': true }, h(IconArrowLeft, { size: 13 })),
        colorDot(state.color),
        h('span', { className: 'cos-bk-tx' }, label)), 'bottom')
      }

      function registerHighlights(reg) {
        if (!reg || typeof reg.register !== 'function') return () => {}
        const offs = []
        const parseArgs = block => {
          const raw = block?.call?.argsRaw ?? block?.argsRaw
          if (typeof raw === 'string' && raw.trim()) {
            try { const o = JSON.parse(raw); if (o && typeof o === 'object' && !Array.isArray(o)) return o } catch {}
          }
          return {}
        }
        const parsePayload = block => {
          const txt = extractToolText(block)
          if (!txt || !txt.trim().startsWith('{')) return null
          try { const o = JSON.parse(txt); return o && typeof o === 'object' && !Array.isArray(o) ? o : null } catch { return null }
        }
        const okBlock = (block, payload) => Boolean(block && 'kind' in block && !block.isError && payload?.ok !== false)
        const s = v => (isStr(v) ? v.trim() : '')

        offs.push(reg.register('cos_dispatch', ({ block, locale }) => {
          const payload = parsePayload(block)
          if (!okBlock(block, payload)) return null
          const args = parseArgs(block)
          const taskId = s(payload?.identifier || payload?.dispatch?.identifier || payload?.taskId || args.taskId)
          const title = s(payload?.title || payload?.dispatch?.title || args.title)
          const workerSid = s(payload?.sessionId)
          const deskId = s(payload?.deskId)
          const zh = locale === 'zh'
          const target = taskId || title
          return {
            id: `cos:disp:${block.callId}`,
            dedupeKey: taskId ? `cos:dispatch:${taskId}` : `cos:dispatch:${block.callId}`,
            priority: 1,
            tone: 'accent',
            icon: 'agent',
            label: target ? `${zh ? '派发' : 'Dispatch'} · ${target}` : (zh ? '派发任务' : 'Dispatched'),
            detail: [taskId, title].filter(Boolean).join(' · ') || undefined,
            callId: block.callId,
            onActivate: ({ sessionId }) => {
              if (workerSid) openSession(workerSid, deskId || null)
              else if (taskId) openBoardTask(payload || { taskId }, sessionId)
              else openDeskPanel(deskId || null)
            },
          }
        }))

        offs.push(reg.register('cos_shift', ({ block, locale }) => {
          const payload = parsePayload(block)
          if (!okBlock(block, payload)) return null
          const args = parseArgs(block)
          const nextSid = s(payload?.sessionId)
          const deskId = s(payload?.deskId)
          const zh = locale === 'zh'
          return {
            id: `cos:shift:${block.callId}`,
            dedupeKey: 'cos:shift',
            priority: 1,
            tone: 'accent',
            icon: 'sync',
            label: zh ? '换班交接' : 'Desk shift',
            detail: s(args.handoffNote) || s(payload?.desk?.name) || undefined,
            callId: block.callId,
            onActivate: () => (nextSid ? openSession(nextSid, null) : openDeskPanel(deskId || null)),
          }
        }))

        offs.push(reg.register('cos_artifact', ({ block, locale }) => {
          const payload = parsePayload(block)
          if (!okBlock(block, payload)) return null
          const args = parseArgs(block)
          const artifactId = payload?.artifactId
          if (!isArtifactId(artifactId)) return null
          const title = s(payload?.title || args.title)
          const zh = locale === 'zh'
          return {
            id: `cos:artifact:${block.callId}`,
            dedupeKey: `artifact:${artifactId}`,
            priority: 1,
            tone: 'accent',
            icon: 'board',
            label: zh ? '决策稿已送审' : 'Decision brief submitted',
            detail: title || undefined,
            callId: block.callId,
            onActivate: ({ sessionId }) => openArtifact(artifactId, sessionId),
          }
        }))

        offs.push(reg.register('cos_desk_send', ({ block, locale }) => {
          const payload = parsePayload(block)
          if (!okBlock(block, payload)) return null
          const args = parseArgs(block)
          const toDeskId = s(args.toDeskId || payload?.toDeskId)
          const toDeskName = s(payload?.toDeskName) || toDeskId
          const kind = s(args.kind || payload?.kind).toLowerCase()
          const wokeSid = s(payload?.wokeSessionId)
          const urgent = kind === 'escalation' || Boolean(wokeSid)
          const zh = locale === 'zh'
          return {
            id: `cos:mail:${block.callId}`,
            dedupeKey: `cos:mail:${toDeskId || 'desk'}`,
            priority: 2,
            tone: urgent ? 'accent' : 'neutral',
            icon: 'message',
            label: toDeskName ? `${zh ? '发信' : 'Mail'} → ${toDeskName}` : (zh ? '跨台发信' : 'Desk mail'),
            detail: s(args.subject) || kind || undefined,
            callId: block.callId,
            onActivate: () => (wokeSid ? openSession(wokeSid, null) : openDeskPanel(toDeskId || null)),
          }
        }))

        offs.push(reg.register('cos_steer', ({ block, locale }) => {
          const payload = parsePayload(block)
          if (!okBlock(block, payload)) return null
          const args = parseArgs(block)
          const beh = s(args.behavior).toLowerCase()
          const interrupted = beh === 'interrupt' || Boolean(payload?.cancelled)
          const target = s(payload?.identifier || args.taskId || payload?.sessionId || args.sessionId)
          const workerSid = s(payload?.sessionId || args.sessionId)
          const deskId = s(payload?.deskId)
          const zh = locale === 'zh'
          const verb = interrupted ? (zh ? '中断执行' : 'Interrupted') : (zh ? '干预执行' : 'Steered')
          return {
            id: `cos:steer:${block.callId}`,
            dedupeKey: `cos:steer:${target || 'worker'}`,
            priority: 2,
            tone: interrupted ? 'warning' : 'neutral',
            icon: 'agent',
            label: target ? `${verb} · ${target}` : verb,
            detail: s(args.message) || undefined,
            callId: block.callId,
            onActivate: () => (workerSid ? openSession(workerSid, deskId || null) : openDeskPanel(deskId || null)),
          }
        }))

        offs.push(reg.register('cos_wiki', ({ block, locale }) => {
          const payload = parsePayload(block)
          if (!okBlock(block, payload)) return null
          const args = parseArgs(block)
          const action = s(args.action)
          if (action !== 'ingest' && action !== 'apply_tidy_up') return null
          const rawPage = s(payload?.path || args.page)
          const page = rawPage.split(/[\\/]/).pop().replace(/\.md$/, '')
          const deskId = s(payload?.deskId)
          const zh = locale === 'zh'
          return {
            id: `cos:wiki:${block.callId}`,
            dedupeKey: `cos:wiki:${page || action}`,
            priority: 2,
            tone: 'neutral',
            icon: 'memory',
            label: page ? `Wiki · ${page}` : (zh ? '更新 Wiki' : 'Wiki updated'),
            detail: s(args.claim || args.title) || rawPage || undefined,
            callId: block.callId,
            onActivate: () => openDeskPanel(deskId || null, null, 'wiki', rawPage || 'index.md'),
          }
        }))

        if (typeof reg.registerNode === 'function') {
          offs.push(reg.registerNode('context', ({ node, locale }) => {
            const notice = parseCosContextNotice(node?.data)
            if (!notice) return null
            const items = Array.isArray(notice.items) ? notice.items : []
            if (notice.kind === 'radar_sync' && notice.allClear && items.length === 0) return null
            const errorCount = items.filter(it => it.status === 'error').length
            const warnCount = items.filter(it => it.status === 'warning').length
            const zh = locale === 'zh'
            const deskLabel = notice.deskName || notice.deskId || ''
            if (errorCount > 0) {
              return {
                id: `cos:ctx:${node.key}`,
                dedupeKey: 'ctx:cos:error',
                priority: 0,
                tone: 'error',
                icon: 'warning',
                label: zh ? `幕僚告警 (${errorCount})` : `Desk alert (${errorCount})`,
                detail: deskLabel || undefined,
                nodeKey: node.key,
              }
            }
            if (warnCount > 0) {
              return {
                id: `cos:ctx:${node.key}`,
                dedupeKey: 'ctx:cos:warn',
                priority: 2,
                tone: 'warning',
                icon: 'warning',
                label: zh ? `待关注 (${warnCount})` : `Attention (${warnCount})`,
                detail: deskLabel || undefined,
                nodeKey: node.key,
              }
            }
            const kindLabel = notice.kind === 'shift_handoff' ? (zh ? '换班交接' : 'Shift handoff')
              : notice.kind === 'loop_run' ? (zh ? '巡检触发' : 'Loop run')
                : notice.kind === 'reply_only' ? (zh ? '回复注入' : 'Reply notice')
                  : notice.relaySource === 'desk_mail' ? (zh ? '跨台来信' : 'Desk mail')
                    : notice.kind === 'auto_relay' ? (zh ? '后台中继' : 'Relay')
                      : (zh ? '雷达同步' : 'Radar sync')
            return {
              id: `cos:ctx:${node.key}`,
              dedupeKey: `ctx:cos:${notice.kind}`,
              priority: 2,
              tone: 'neutral',
              icon: notice.kind === 'loop_run' ? 'schedule' : 'message',
              label: deskLabel ? `${kindLabel} · ${deskLabel}` : kindLabel,
              detail: items.length > 0 ? `${items.length}` : undefined,
              nodeKey: node.key,
            }
          }))
        }

        return () => {
          while (offs.length) offs.pop()?.()
        }
      }

      function ComposerDockBody({ sessionId, deskId, items, subscriptions, busy, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const [expanded, setExpanded] = React.useState(false)
        const [listenOpen, setListenOpen] = React.useState(false)
        const [subBusyId, setSubBusyId] = React.useState('')

        const subs = Array.isArray(subscriptions) ? subscriptions : EMPTY_ARR
        const activeSubs = subs.filter(s => s.status === 'active')
        const pendingSubs = subs.filter(s => s.status === 'pending_approval')
        const listenTotal = activeSubs.length
        const showListen = subs.length > 0

        const subAct = async (action, subscriptionId) => {
          setSubBusyId(subscriptionId)
          try {
            await fetchJson('/chief-of-staff/subscriptions', {
              method: 'POST',
              body: { deskId, action, subscriptionId },
            })
            await refresh()
          } catch (err) {
            toastErr?.(err)
          } finally {
            setSubBusyId('')
          }
        }

        const count = Array.isArray(items) ? items.length : 0
        if (!showListen && count <= 0) return null

        const sorted = count > 0 ? sortInboxItems(items) : EMPTY_ARR
        const first = sorted[0] ?? null
        const hasBlocked = first?.kind === 'needs_attention'
        const single = count === 1 ? first : null
        const primary = first ? inboxTitle(tr, first) : ''
        const preview = first ? inboxDetail(tr, first) : ''

        return h('div', { className: 'cos-dk-stack', 'data-cos-dock': deskId },
          showListen ? h('div', { className: 'cos-dk cos-lis-w' },
            h('button', {
              type: 'button',
              className: `cos-lis-pill${pendingSubs.length > 0 ? ' is-p' : ''}`,
              'aria-expanded': listenOpen,
              onClick: () => setListenOpen(v => !v),
            },
            h(StateDot, { state: pendingSubs.length > 0 ? 'warning' : (listenTotal > 0 ? 'ongoing' : 'idle'), size: 8 }),
            h('span', { className: 'cos-lis-t' }, tf(ct, 'lisPill', { n: listenTotal })),
            pendingSubs.length > 0 ? h('span', { className: 'cos-lis-bd' }, tf(ct, 'lisPending', { n: pendingSubs.length })) : null,
            h(listenOpen && IconChevronUpOutlineRegular ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 12 })),
            listenOpen ? h('div', { className: 'cos-lis-pop' },
              subs.length === 0
                ? h('div', { className: 'cos-lis-emp' }, ct('lisEmpty'))
                : h('ul', { className: 'cos-lis-ls' },
                    subs.map(s => h('li', { key: `sub:${s.id}`, className: 'cos-lis-it' },
                      h('div', { className: 'cos-lis-m' },
                        h(StateDot, { state: s.status === 'active' ? 'done' : (s.status === 'pending_approval' ? 'warning' : 'idle'), size: 8 }),
                        h('span', { className: 'cos-lis-n', title: s.name }, s.name),
                        h(Tag, { tone: 'outline', size: 'sm' }, s.source),
                        s.scopeLabel && s.scopeLabel !== s.source ? h('span', { className: 'cos-lis-sc', title: s.scopeLabel }, s.scopeLabel) : null),
                      h('div', { className: 'cos-lis-ac' },
                        s.status === 'pending_approval'
                          ? h(Button, { size: 'sm', variant: 'primary', disabled: subBusyId === s.id, onClick: () => void subAct('resume', s.id) }, ct('lisApprove'))
                          : h(Button, { size: 'sm', variant: 'ghost', disabled: subBusyId === s.id, onClick: () => void subAct(s.status === 'active' ? 'pause' : 'resume', s.id) }, ct(s.status === 'active' ? 'lisPause' : 'lisResume')),
                        h(Button, { size: 'sm', variant: 'ghost', disabled: subBusyId === s.id, onClick: () => void subAct('remove', s.id) }, ct('lisRemove'))))))) : null) : null,
          count > 0 ? h('section', {
            className: 'cos-dk', 'data-urgent': hasBlocked ? '' : undefined, 'aria-label': primary,
          },
          h('div', { className: 'cos-dk-c' },
            h('div', { className: 'cos-dk-h' },
              h('button', {
                type: 'button', className: 'cos-dk-l', 'aria-expanded': single ? undefined : expanded,
                onClick: () => {
                  if (single) openItemTarget(single, deskId, sessionId)
                  else setExpanded(v => !v)
                },
              },
              single ? h('span', { className: 'cos-dk-ic', 'aria-hidden': true }, inboxIcon(single, 9)) : h(StateDot, { state: hasBlocked ? 'warning' : 'done', size: 10 }),
              clippedText('cos-dk-t', primary),
              preview ? clippedText('cos-dk-p', preview) : null,
              !single ? h('span', { className: 'cos-dk-ch' },
                `+${count - 1}`,
                h(expanded && IconChevronUpOutlineRegular ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 14 })) : null),
              h('div', { className: 'cos-dk-a' },
                preview ? clippedText('cos-dk-p-mob', preview) : null,
                wrapTip(ct('dkSyT'), h(Button, {
                  size: 'sm', variant: 'ghost', className: 'cos-dk-s', disabled: busy,
                  onClick: () => void syncInbox(deskId),
                }, tr('dkSy')), 'top'),
                wrapTip(ct('dkDm'), h('button', {
                  type: 'button', className: 'cos-dk-x', disabled: busy,
                  'aria-label': ct('dkDm'), onClick: () => void syncInbox(deskId, { dismiss: true }),
                }, h(IconCloseOutlineRegular, { size: 14 })), 'top'))),
            !single && expanded ? h('ul', { className: 'cos-dk-ls' }, sorted.map(it =>
              h('li', { key: it.id, className: `cos-dk-it${it.kind === 'needs_attention' ? ' is-w' : ''}` },
                h('button', {
                  type: 'button', className: 'cos-dk-ib',
                  onClick: () => openItemTarget(it, deskId, sessionId),
                },
                h('span', { className: 'cos-dk-ic', 'aria-hidden': true }, inboxIcon(it, 8)),
                clippedText('cos-dk-it-t', inboxTitle(tr, it)),
                clippedText('cos-dk-it-m', inboxDetail(tr, it))),
                wrapTip(tr('dkDmI'), h('button', {
                  type: 'button', className: 'cos-dk-x', disabled: busy,
                  'aria-label': tr('dkDmI'), onClick: () => void syncInbox(deskId, { dismiss: true, ids: [it.id] }),
                }, h(IconCloseOutlineRegular, { size: 12 })), 'left')))) : null)) : null)
      }

      const NY_SEP_ROW_RE = /^\|(?:\s*:?-{3,}:?\s*\|){2,}$/
      const NY_SEP_INLINE_RE = /\|(?:\s*:?-{3,}:?\s*\|){2,}/

      const collectUnescapedPipeIndices = text => {
        const indices = []
        let inCode = false
        let codeTickLen = 0
        for (let i = 0; i < text.length; i++) {
          const ch = text[i]
          if (ch === '\\' && !inCode) {
            i += 1
            continue
          }
          if (ch === '`') {
            let run = 1
            while (i + run < text.length && text[i + run] === '`') run += 1
            if (!inCode) {
              inCode = true
              codeTickLen = run
            } else if (run === codeTickLen) {
              inCode = false
              codeTickLen = 0
            }
            i += run - 1
            continue
          }
          if (!inCode && ch === '|') indices.push(i)
        }
        return indices
      }

      const takeTrailingTableRow = (text, cols) => {
        const trimmed = text.trimEnd()
        if (!trimmed.endsWith('|')) return null
        const pipeIndices = collectUnescapedPipeIndices(trimmed)
        if (pipeIndices.length < cols + 1 || pipeIndices[pipeIndices.length - 1] !== trimmed.length - 1) return null
        const start = pipeIndices[pipeIndices.length - (cols + 1)]
        return {
          before: trimmed.slice(0, start).trim(),
          row: trimmed.slice(start).trim(),
        }
      }

      const takeLeadingTableRow = (text, cols) => {
        const trimmed = text.trimStart()
        if (!trimmed.startsWith('|')) return null
        const pipeIndices = collectUnescapedPipeIndices(trimmed)
        if (pipeIndices.length < cols + 1 || pipeIndices[0] !== 0) return null
        const end = pipeIndices[cols] + 1
        return {
          row: trimmed.slice(0, end).trim(),
          rest: trimmed.slice(end).trim(),
        }
      }

      const restoreFlattenedMarkdown = raw => {
        if (typeof raw !== 'string') return ''
        const normalized = raw.replace(/\r\n?/g, '\n').trim()
        if (!normalized || !normalized.includes('|')) return normalized
        const lines = normalized.split('\n')
        const out = []
        let inFence = false
        let fenceChar = ''
        let fenceLen = 0
        for (const line of lines) {
          const trimmed = line.trim()
          const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
          if (fenceMatch) {
            const marker = fenceMatch[1]
            if (!inFence) {
              inFence = true
              fenceChar = marker[0]
              fenceLen = marker.length
            } else if (marker[0] === fenceChar && marker.length >= fenceLen && trimmed.slice(marker.length).trim() === '') {
              inFence = false
              fenceChar = ''
              fenceLen = 0
            }
            out.push(line)
            continue
          }
          if (inFence || !trimmed || NY_SEP_ROW_RE.test(trimmed)) {
            out.push(line)
            continue
          }
          const sepMatch = NY_SEP_INLINE_RE.exec(line)
          if (!sepMatch) {
            out.push(line)
            continue
          }
          const sepStr = sepMatch[0].trim()
          const cols = (sepStr.match(/-{3,}/g) || []).length
          if (cols < 2) {
            out.push(line)
            continue
          }
          const headSplit = takeTrailingTableRow(line.slice(0, sepMatch.index), cols)
          if (!headSplit) {
            out.push(line)
            continue
          }
          let rest = line.slice(sepMatch.index + sepMatch[0].length)
          const bodyRows = []
          while (rest.trimStart().startsWith('|')) {
            const next = takeLeadingTableRow(rest, cols)
            if (!next) break
            bodyRows.push(next.row)
            rest = next.rest
          }
          if (headSplit.before) out.push(headSplit.before, '')
          out.push(headSplit.row, sepStr, ...bodyRows)
          if (rest.trim()) out.push('', rest.trim())
        }
        return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
      }

      const stripMarkdownInline = text => text
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/(\*\*|~~)/g, '')
        .replace(/(^|[\s([{"'.,;:!?])__([^_]+)__(?=$|[\s)\]}"'.,;:!?])/g, '$1$2')
        .replace(/(^|[\s([{"'.,;:!?])_([^_\s][^_]*[^_\s]|[^_\s])_(?=$|[\s)\]}"'.,;:!?])/g, '$1$2')
        .replace(/(^|[\s([{"'.,;:!?])\*([^*\s][^*]*[^*\s]|[^*\s])\*(?=$|[\s)\]}"'.,;:!?])/g, '$1$2')
        .replace(/^\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/, '')
        .replace(/\|/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()

      const buildNeedsYouExcerpt = item => {
        const primary = item?.kind === 'grant_request' && item.grant?.unlocks
          ? item.grant.unlocks
          : (item?.summary || item?.grant?.unlocks || '')
        if (!primary) return ''
        const restored = restoreFlattenedMarkdown(primary)
          .replace(/```[\s\S]*?```/g, ' ')
          .replace(/~~~[\s\S]*?~~~/g, ' ')
        const lines = restored.split('\n')
        const prose = []
        const tableFallback = []
        for (const rawLine of lines) {
          const tLine = rawLine.trim()
          if (!tLine) continue
          if (NY_SEP_ROW_RE.test(tLine) || /^\|?[\s:|-]+\|?$/.test(tLine)) continue
          if (tLine.startsWith('|') && tLine.endsWith('|')) {
            if (tableFallback.length < 2) {
              const cells = tLine.slice(1, -1).split('|').map(c => stripMarkdownInline(c)).filter(Boolean)
              if (cells.length > 0) tableFallback.push(cells.join(' · '))
            }
            continue
          }
          const cleanLine = stripMarkdownInline(tLine)
          if (cleanLine) prose.push(cleanLine)
        }
        const joined = (prose.length > 0 ? prose : tableFallback).join(' ').replace(/\s+/g, ' ').trim()
        return joined.length > 180 ? `${joined.slice(0, 179)}…` : joined
      }

      const splitOptionCopy = opt => {
        const cleanVal = v => {
          if (typeof v !== 'string') return ''
          const s = v.replace(/\s+/g, ' ').trim()
          return s && s !== '[object Object]' ? s : ''
        }
        const rawLabel = cleanVal(opt?.label)
        const rawTitle = cleanVal(opt?.title)
        const rawDesc = cleanVal(opt?.summary || opt?.description)
        const label = rawLabel || rawTitle || rawDesc || cleanVal(opt?.id)
        const description = rawDesc && rawDesc !== label ? rawDesc : ''
        return { label, description }
      }

      const defaultOptionIdFor = item => {
        const opts = Array.isArray(item?.options) ? item.options : EMPTY_ARR
        if (opts.length === 0) return ''
        if (item.recommendedOptionId && opts.some(o => o.id === item.recommendedOptionId)) return item.recommendedOptionId
        const recOpt = opts.find(o => o.recommended)
        return recOpt ? recOpt.id : opts[0].id
      }

      const isSafeThumbSrc = src => {
        if (typeof src !== 'string' || /\s/.test(src)) return false
        for (let i = 0; i < src.length; i += 1) {
          const c = src.charCodeAt(i)
          if (c < 32 || c === 127) return false
        }
        return src.startsWith('/task-board/asset?id=') || src.startsWith('/task-board/file-raw?')
      }

      function EvidenceStrip({ summary, deskId, taskId, title = '', identifier = '', cls = '' }) {
        const [broken, setBroken] = React.useState(() => new Set())
        if (!summary || !taskId) return null
        const reqTotal = Array.isArray(summary.required) ? summary.required.length : 0
        const missCount = Array.isArray(summary.missingRequired) ? summary.missingRequired.length : 0
        const reqDone = Math.max(0, reqTotal - missCount)
        const segs = []
        if (reqTotal > 0) segs.push(tf(ct, 'evReq', { done: reqDone, total: reqTotal }))
        else if ((summary.count || 0) > 0) segs.push(tf(ct, 'evCount', { n: summary.count }))
        if ((summary.imageCount || 0) > 0) segs.push(tf(ct, 'evImg', { n: summary.imageCount }))
        if ((summary.patchCount || 0) > 0) segs.push(tf(ct, 'evPatch', { n: summary.patchCount }))
        if ((summary.artifactCount || 0) > 0) segs.push(tf(ct, 'evBrief', { n: summary.artifactCount }))
        if ((summary.prCount || 0) > 0) segs.push(tf(ct, 'evPr', { n: summary.prCount }))
        const thumbs = (Array.isArray(summary.thumbs) ? summary.thumbs : []).filter(th => isSafeThumbSrc(th?.src)).slice(0, 3)
        if (segs.length === 0 && thumbs.length === 0) return null
        const moreImgs = Math.max(0, (summary.imageCount || 0) - thumbs.length)
        const pillCls = `cos-ev-pill${reqTotal > 0 ? (missCount > 0 ? ' is-warn' : ' is-ok') : ''}`
        return h('div', {
          className: `cos-ev-strip${cls ? ` ${cls}` : ''}`,
          onClick: e => e.stopPropagation(),
          onKeyDown: e => e.stopPropagation(),
        },
        segs.length > 0
          ? h('button', {
              type: 'button',
              className: pillCls,
              title: `${ct('evOpen')} · ${segs.join(' · ')}`,
              onClick: e => {
                e.stopPropagation()
                openEvidenceGallery?.({ deskId, taskId, title, identifier })
              },
            }, segs.join(' · '))
          : null,
        thumbs.length > 0
          ? h('div', { className: 'cos-ev-ths' },
              thumbs.map((th, idx) => {
                const isBroken = broken.has(th.src)
                return h('button', {
                  key: th.src,
                  type: 'button',
                  className: `cos-ev-th${isBroken ? ' is-broken' : ''}`,
                  title: th.title || ct('evThumbAlt'),
                  'aria-label': th.title || ct('evThumbAlt'),
                  onClick: e => {
                    e.stopPropagation()
                    if (isBroken) {
                      openEvidenceGallery?.({ deskId, taskId, title, identifier, initialTab: 'images' })
                      return
                    }
                    openEvidenceLightbox?.({
                      items: thumbs.map(tItem => ({ src: tItem.src, alt: tItem.title || '' })),
                      index: idx,
                    })
                  },
                }, isBroken
                  ? h('span', { className: 'cos-ev-th-fb', 'aria-hidden': true }, '!')
                  : h('img', {
                      src: th.src,
                      alt: th.title || '',
                      loading: 'lazy',
                      onError: () => setBroken(prev => {
                        if (prev.has(th.src)) return prev
                        const next = new Set(prev)
                        next.add(th.src)
                        return next
                      }),
                    }))
              }),
              moreImgs > 0
                ? h('button', {
                    type: 'button',
                    className: 'cos-ev-th-more',
                    title: ct('evOpen'),
                    onClick: e => {
                      e.stopPropagation()
                      openEvidenceGallery?.({ deskId, taskId, title, identifier, initialTab: 'images' })
                    },
                  }, `+${moreImgs}`)
                : null)
          : null)
      }

      const NeedsYouCard = React.memo(function NeedsYouCard({
        deskId, item, isSnoozed, itemBusy, menuOpen, localeRev, snoozeMenuItems,
        onOpenModal, onToggleMenu, onCloseMenu, onOverflowSelect,
      }) {
        const kindLbl = ct(`nyKind_${item.kind}`) || item.kind
        const isGrant = item.kind === 'grant_request' && item.grant
        const hasOpts = Array.isArray(item.options) && item.options.length > 0
        const excerpt = React.useMemo(
          () => buildNeedsYouExcerpt(item),
          [item.kind, item.summary, item.grant?.unlocks],
        )
        const overflowItems = React.useMemo(() => {
          const isPr = item.kind === 'pr_action' && item.pr
          const navItems = []
          if (item.refs?.artifactId) navItems.push({ id: 'brief', label: ct('nyOpenBrief') })
          if (isPr && item.pr.url) navItems.push({ id: 'pr', label: ct('nyOpenPr') })
          if (item.refs?.sessionId) navItems.push({ id: 'session', label: ct('nyOpenWork') })
          const actItems = []
          if (!isGrant && !isSnoozed) actItems.push({ id: 'reply', label: ct('nyReply') })
          if (isSnoozed) {
            actItems.push({ id: 'unsnooze', label: ct('nyUnsnooze') })
          } else {
            actItems.push({
              id: 'snooze',
              label: ct('nySnooze'),
              icon: isComp(IconClockOutlineRegular) ? h(IconClockOutlineRegular, { size: 13 }) : undefined,
              submenu: snoozeMenuItems,
            })
          }
          const items = []
          if (navItems.length > 0) items.push(...navItems)
          if (navItems.length > 0 && actItems.length > 0) items.push({ type: 'separator', id: 'sep-act' })
          if (actItems.length > 0) items.push(...actItems)
          items.push({ type: 'separator', id: 'sep-dismiss' })
          items.push({
            id: 'dismiss',
            label: ct('nyDismiss'),
            danger: true,
            icon: isComp(IconTrashOutlineRegular) ? h(IconTrashOutlineRegular, { size: 13 }) : undefined,
          })
          return items
        }, [item.kind, item.grant, item.pr, item.refs?.artifactId, item.refs?.sessionId, isSnoozed, snoozeMenuItems, localeRev])
        const footMeta = isSnoozed
          ? ct('nySnoozedTag')
          : (hasOpts ? tf(ct, 'nyOptionsCount', { n: item.options.length }) : (item.refs?.identifier || ''))
        const ctaLabel = isGrant
          ? ct('nyReviewApprove')
          : (item.kind === 'fyi' && !hasOpts ? ct('nyViewDetail') : ct('nyReviewDecide'))
        return h('div', {
          className: `cos-ny-c is-${item.kind}${isSnoozed ? ' is-sn' : ''}`,
          role: 'button',
          tabIndex: 0,
          onClick: () => onOpenModal(item),
          onKeyDown: e => {
            if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
            if (e.target !== e.currentTarget) return
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onOpenModal(item)
            }
          },
        },
          h('div', { className: 'cos-ny-top' },
            h('div', { className: 'cos-ny-tags' },
              h(Tag, { tone: isGrant ? 'warning' : (item.kind === 'pr_action' ? 'accent' : 'outline'), size: 'sm' }, kindLbl),
              isSnoozed ? h('span', { className: 'cos-ny-snb' }, ct('nySnoozedTag')) : null),
            h('div', {
              className: 'cos-ny-mw',
              onClick: e => e.stopPropagation(),
              onKeyDown: e => e.stopPropagation(),
            },
              h(Menu, {
                open: menuOpen,
                onClose: onCloseMenu,
                portal: true,
                dense: true,
                align: 'end',
                anchor: h('button', {
                  type: 'button',
                  className: 'cos-ny-more',
                  disabled: itemBusy,
                  'aria-label': ct('nyMoreActions'),
                  'aria-expanded': menuOpen,
                  onClick: e => {
                    e.stopPropagation()
                    onToggleMenu(item.id)
                  },
                }, isComp(IconEllipsisOutlineRegular) ? h(IconEllipsisOutlineRegular, { size: 14 }) : '···'),
                items: overflowItems,
                onSelect: id => onOverflowSelect(item, id),
              }))),
          h('div', { className: 'cos-ny-t', title: item.title }, item.title),
          excerpt ? h('div', { className: 'cos-ny-ex', title: excerpt }, excerpt) : null,
          item.evidenceSummary && item.refs?.taskId
            ? h(EvidenceStrip, {
                summary: item.evidenceSummary,
                deskId,
                taskId: item.refs.taskId,
                title: item.title,
                identifier: item.refs.identifier || '',
              })
            : null,
          h('div', { className: 'cos-ny-ft' },
            footMeta ? h('span', { className: 'cos-ny-fm' }, footMeta) : h('span', { className: 'cos-ny-fm' }),
            h('span', { className: 'cos-ny-cta' },
              ctaLabel,
              isComp(IconChevronRightOutlineRegular) ? h(IconChevronRightOutlineRegular, { size: 12 }) : null)))
      })

      function NeedsYouDecisionModal({
        desk, githubBridge, modalItem, modalIsSnoozed, modalFocusReply, itemBusy, mdLabels, snoozeMenuItems,
        onClose, onRunAction, onRunPrAction, onResumePrWatch, onNavigateBrief, onNavigatePr, onNavigateSession,
      }) {
        const [selectedOptionId, setSelectedOptionId] = React.useState(() => defaultOptionIdFor(modalItem))
        const [noteDraft, setNoteDraft] = React.useState('')
        const [modalSnoozeOpen, setModalSnoozeOpen] = React.useState(false)
        const [prOp, setPrOp] = React.useState('')
        const [prMergeMethod, setPrMergeMethod] = React.useState('squash')
        const [prMethodOpen, setPrMethodOpen] = React.useState(false)
        const [prBody, setPrBody] = React.useState('')
        const [prError, setPrError] = React.useState('')

        React.useEffect(() => {
          setSelectedOptionId(defaultOptionIdFor(modalItem))
          setNoteDraft('')
          setModalSnoozeOpen(false)
          setPrOp('')
          setPrMergeMethod('squash')
          setPrMethodOpen(false)
          setPrBody('')
          setPrError('')
        }, [modalItem?.id])

        const renderedSummary = React.useMemo(
          () => restoreFlattenedMarkdown(modalItem?.summary || ''),
          [modalItem?.summary],
        )

        if (!modalItem || !isComp(Modal)) return null
        const kindLbl = ct(`nyKind_${modalItem.kind}`) || modalItem.kind
        const isGrant = modalItem.kind === 'grant_request' && modalItem.grant
        const isPr = modalItem.kind === 'pr_action' && modalItem.pr
        const prData = isPr ? modalItem.pr : null
        const ghWriteEnabled = githubBridge?.available === true && githubBridge?.write === true
        const prHasFullSha = Boolean(prData?.headSha && PR_SHA_40_RE.test(prData.headSha))
        const prHost = prData?.host || 'github.com'
        const prExpectedAccount = desk?.githubExpectedAccount || githubBridge?.expectedAccountByHost?.[prHost] || ''
        const prWatchPaused = Boolean(
          prData?.watchId
          && (prData.watchState === 'paused_human_takeover' || prData.watchState === 'paused_circuit_open' || prData.watchState === 'paused_manual'),
        )
        const opts = Array.isArray(modalItem.options) ? modalItem.options : EMPTY_ARR
        const hasOpts = opts.length > 0
        const activeOptId = selectedOptionId && opts.some(o => o.id === selectedOptionId)
          ? selectedOptionId
          : defaultOptionIdFor(modalItem)
        const trimmedNote = noteDraft.trim()

        const submitPrOp = async () => {
          if (!prData || !prOp || itemBusy) return
          setPrError('')
          try {
            await onRunPrAction(modalItem, {
              op: prOp,
              host: prHost,
              repo: prData.repo,
              number: prData.number,
              ...(prData.headSha ? { expectedHeadSha: prData.headSha } : {}),
              ...(prExpectedAccount ? { expectedAccount: prExpectedAccount } : {}),
              ...(prOp === 'pr_merge' ? { mergeMethod: prMergeMethod } : {}),
              ...(prBody.trim() ? { body: prBody.trim() } : {}),
            })
            setPrOp('')
            setPrBody('')
          } catch (err) {
            setPrError(err?.message || ct('adO_failed'))
          }
        }

        const submitPrimary = () => {
          if (itemBusy) return
          if (hasOpts && !modalIsSnoozed && activeOptId) {
            void onRunAction(modalItem, {
              action: 'resolve',
              optionId: activeOptId,
              ...(trimmedNote ? { note: trimmedNote } : {}),
            }, { closeModal: true })
            return
          }
          if (isGrant && !modalIsSnoozed) {
            void onRunAction(modalItem, {
              action: 'approve_grant',
              ...(trimmedNote ? { note: trimmedNote } : {}),
            }, { closeModal: true })
            return
          }
          if (trimmedNote) {
            void onRunAction(modalItem, { action: 'reply', message: trimmedNote }, { closeModal: true })
          }
        }

        const hasNavLinks = Boolean(modalItem.refs?.artifactId || (isPr && modalItem.pr.url) || modalItem.refs?.sessionId)

        const modalFooter = h('div', { className: 'cos-ny-dlg-ft' },
          h('div', { className: 'cos-ny-dlg-fl' },
            modalIsSnoozed
              ? h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  disabled: itemBusy,
                  onClick: () => void onRunAction(modalItem, { action: 'unsnooze' }, { closeModal: true }),
                }, ct('nyUnsnooze'))
              : h(Menu, {
                  open: modalSnoozeOpen,
                  onClose: () => setModalSnoozeOpen(false),
                  portal: true,
                  dense: true,
                  side: 'top',
                  align: 'start',
                  anchor: h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    disabled: itemBusy,
                    icon: isComp(IconClockOutlineRegular) ? h(IconClockOutlineRegular, { size: 13 }) : undefined,
                    onClick: () => setModalSnoozeOpen(v => !v),
                  }, ct('nySnooze')),
                  items: snoozeMenuItems,
                  onSelect: id => {
                    setModalSnoozeOpen(false)
                    if (typeof id === 'string' && id.startsWith('snooze:')) {
                      void onRunAction(modalItem, { action: 'snooze', preset: id.slice(7) }, { closeModal: true })
                    }
                  },
                }),
            h(Button, {
              size: 'sm',
              variant: 'ghost',
              disabled: itemBusy,
              onClick: () => void onRunAction(modalItem, { action: 'dismiss' }, { closeModal: true }),
            }, ct('nyDismiss'))),
          h('div', { className: 'cos-ny-dlg-fr' },
            h(Button, {
              size: 'sm',
              variant: 'ghost',
              disabled: itemBusy,
              onClick: onClose,
            }, ct('nyCancel')),
            isGrant && !modalIsSnoozed
              ? h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  disabled: itemBusy,
                  onClick: () => void onRunAction(modalItem, {
                    action: 'reject_grant',
                    ...(trimmedNote ? { note: trimmedNote } : {}),
                  }, { closeModal: true }),
                }, ct('nyReject'))
              : null,
            hasOpts && !modalIsSnoozed
              ? h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  disabled: itemBusy || !activeOptId,
                  onClick: submitPrimary,
                }, ct('nyConfirmOpt'))
              : (isGrant && !modalIsSnoozed
                  ? h(Button, {
                      size: 'sm',
                      variant: 'primary',
                      disabled: itemBusy,
                      onClick: submitPrimary,
                    }, ct('nyApprove'))
                  : (!isGrant
                      ? h(Button, {
                          size: 'sm',
                          variant: 'primary',
                          disabled: itemBusy || !trimmedNote,
                          onClick: submitPrimary,
                        }, ct('nySendReply'))
                      : null))))

        return h(Modal, {
          open: true,
          onClose,
          title: modalItem.title,
          closeLabel: ct('nyClose'),
          rootClassName: 'cos-ny-root',
          className: 'cos-ny-dlg',
          contentClassName: 'cos-ny-dlg-ct',
          footer: modalFooter,
        },
          h('div', { className: 'cos-ny-dlg-bd' },
            h('div', { className: 'cos-ny-meta' },
              h('div', { className: 'cos-ny-meta-l' },
                h(Tag, { tone: isGrant ? 'warning' : (modalItem.kind === 'pr_action' ? 'accent' : 'outline'), size: 'sm' }, kindLbl),
                modalIsSnoozed ? h(Tag, { tone: 'outline', size: 'sm' }, ct('nySnoozedTag')) : null,
                modalItem.refs?.identifier ? h('span', { className: 'cos-ny-mid' }, modalItem.refs.identifier) : null,
                isPr && modalItem.pr.repo ? h('span', { className: 'cos-ny-mid' }, `${modalItem.pr.repo}${modalItem.pr.number ? `#${modalItem.pr.number}` : ''}`) : null),
              hasNavLinks ? h('div', { className: 'cos-ny-meta-r' },
                modalItem.refs?.artifactId ? mkLinkBtn(ct('nyOpenBrief'), () => onNavigateBrief(modalItem)) : null,
                isPr && modalItem.pr.url ? mkLinkBtn(ct('nyOpenPr'), () => onNavigatePr(modalItem)) : null,
                modalItem.refs?.sessionId ? mkLinkBtn(ct('nyOpenWork'), () => onNavigateSession(modalItem)) : null) : null),
            isGrant && modalItem.grant.unlocks
              ? h('div', { className: 'cos-ny-ul' }, h('strong', null, `${ct('nyUnlocks')}: `), modalItem.grant.unlocks)
              : null,
            renderedSummary
              ? h('div', { className: 'cos-ny-md' },
                  isComp(MarkdownText)
                    ? h(MarkdownText, { text: renderedSummary, labels: mdLabels, variant: 'body', omitHtml: true })
                    : h('div', { className: 'cos-ny-md-fb' }, renderedSummary))
              : null,
            modalItem.evidenceSummary && modalItem.refs?.taskId
              ? h(EvidenceStrip, {
                  summary: modalItem.evidenceSummary,
                  deskId: desk.id,
                  taskId: modalItem.refs.taskId,
                  title: modalItem.title,
                  identifier: modalItem.refs.identifier || '',
                })
              : null,
            isPr && !modalIsSnoozed
              ? h('div', { className: 'cos-ny-pr-box' },
                  h('div', { className: 'cos-ny-sec-t' }, ct('nyPrQuickT')),
                  h('div', { className: 'cos-ac-pr-meta' },
                    prData.branch ? h('span', { className: 'cos-ac-pr-code' }, prData.baseBranch ? `${prData.branch} → ${prData.baseBranch}` : prData.branch) : null,
                    prData.headSha ? h('span', { className: 'cos-ac-pr-code' }, prData.headSha.slice(0, 7)) : null,
                    prData.checksStatus ? h(Tag, { tone: prData.checksStatus.toLowerCase() === 'success' ? 'success' : (['failure', 'error', 'failed'].includes(prData.checksStatus.toLowerCase()) ? 'danger' : 'outline'), size: 'sm' }, prData.checksStatus) : null,
                    prData.watchState ? h(Tag, { tone: prWatchPaused ? 'warning' : 'outline', size: 'sm' }, prData.watchState) : null,
                    prExpectedAccount ? h('span', { className: 'cos-ac-pr-code' }, `@${prExpectedAccount}`) : null),
                  h('div', { className: 'cos-ny-pr-acts' },
                    h(Button, {
                      size: 'sm',
                      variant: prOp === 'pr_fix_ci' ? 'primary' : 'outline',
                      disabled: itemBusy,
                      onClick: () => { setPrOp(cur => (cur === 'pr_fix_ci' ? '' : 'pr_fix_ci')); setPrError('') },
                    }, ct('nyPrFixCi')),
                    h(Button, {
                      size: 'sm',
                      variant: prOp === 'pr_comment' ? 'primary' : 'outline',
                      disabled: itemBusy || !ghWriteEnabled,
                      onClick: () => { setPrOp(cur => (cur === 'pr_comment' ? '' : 'pr_comment')); setPrError('') },
                    }, ct('nyPrComment')),
                    h(Button, {
                      size: 'sm',
                      variant: prOp === 'pr_approve' ? 'primary' : 'outline',
                      disabled: itemBusy || !ghWriteEnabled || !prHasFullSha,
                      onClick: () => { setPrOp(cur => (cur === 'pr_approve' ? '' : 'pr_approve')); setPrError('') },
                    }, ct('nyPrApprove')),
                    h(Button, {
                      size: 'sm',
                      variant: prOp === 'pr_merge' ? 'primary' : 'outline',
                      disabled: itemBusy || !ghWriteEnabled || !prHasFullSha || prData.isDraft === true || prData.mergeable === 'CONFLICTING',
                      onClick: () => { setPrOp(cur => (cur === 'pr_merge' ? '' : 'pr_merge')); setPrError('') },
                    }, ct('nyPrMerge')),
                    prWatchPaused
                      ? h(Button, {
                          size: 'sm',
                          variant: 'outline',
                          disabled: itemBusy,
                          onClick: () => void onResumePrWatch(modalItem, prData.watchId),
                        }, ct('nyPrResumeWatch'))
                      : null),
                  !ghWriteEnabled ? h('div', { className: 'cos-ac-pr-hint' }, ct('nyPrWriteDisabled')) : null,
                  ghWriteEnabled && !prHasFullSha ? h('div', { className: 'cos-ac-pr-hint' }, ct('nyPrHeadMissing')) : null,
                  prOp
                    ? h('div', { className: 'cos-ny-pr-cfm' },
                        h('div', { className: 'cos-ac-pr-hint' }, ct('nyPrConfirmSummary')),
                        prOp === 'pr_merge'
                          ? h(Menu, {
                              open: prMethodOpen,
                              onClose: () => setPrMethodOpen(false),
                              portal: true,
                              dense: true,
                              selectedId: prMergeMethod,
                              anchor: h(Button, {
                                size: 'sm',
                                variant: 'outline',
                                disabled: itemBusy,
                                onClick: () => setPrMethodOpen(v => !v),
                              }, `${ct('acPrMethod')}: ${prMergeMethod.toUpperCase()}`),
                              items: [
                                { id: 'squash', label: 'SQUASH' },
                                { id: 'merge', label: 'MERGE' },
                                { id: 'rebase', label: 'REBASE' },
                              ],
                              onSelect: id => { setPrMethodOpen(false); setPrMergeMethod(id) },
                            })
                          : null,
                        (prOp === 'pr_comment' || prOp === 'pr_approve')
                          ? h('textarea', {
                              className: 'cos-ny-ta',
                              rows: 2,
                              value: prBody,
                              disabled: itemBusy,
                              placeholder: ct('nyPrBodyPh'),
                              onChange: e => setPrBody(e.target.value),
                            })
                          : null,
                        prError ? h('div', { className: 'cos-ac-ie', role: 'alert' }, prError) : null,
                        h('div', { className: 'cos-ny-pr-acts' },
                          h(Button, {
                            size: 'sm',
                            variant: 'primary',
                            className: prOp === 'pr_merge' ? 'cos-ac-pr-merge-btn' : undefined,
                            disabled: itemBusy || (prOp === 'pr_comment' && !prBody.trim()),
                            onClick: () => void submitPrOp(),
                          }, ct('nyPrConfirmBtn')),
                          h(Button, {
                            size: 'sm',
                            variant: 'ghost',
                            disabled: itemBusy,
                            onClick: () => { setPrOp(''); setPrError('') },
                          }, ct('nyPrCancelAct'))))
                    : null)
              : null,
            hasOpts && !modalIsSnoozed
              ? h('div', { className: 'cos-ny-opt-sec' },
                  h('div', { className: 'cos-ny-sec-t' }, ct('nyOptionsHeading')),
                  h('div', { className: 'cos-ny-opt-ls', role: 'radiogroup', 'aria-label': ct('nyOptionsHeading') }, opts.map(opt => {
                    const isRec = opt.recommended === true || opt.id === modalItem.recommendedOptionId
                    const isSel = opt.id === activeOptId
                    const { label, description } = splitOptionCopy(opt)
                    return h('button', {
                      key: opt.id,
                      type: 'button',
                      role: 'radio',
                      'aria-checked': isSel,
                      disabled: itemBusy,
                      className: `cos-ny-opt${isSel ? ' is-sel' : ''}${isRec ? ' is-rec' : ''}`,
                      onClick: () => setSelectedOptionId(opt.id),
                    },
                      h('span', { className: `cos-ny-rad${isSel ? ' is-sel' : ''}`, 'aria-hidden': true },
                        isSel && isComp(IconCheckOutlineRegular) ? h(IconCheckOutlineRegular, { size: 11 }) : null),
                      h('span', { className: 'cos-ny-opt-b' },
                        h('span', { className: 'cos-ny-opt-hd' },
                          h('span', { className: 'cos-ny-opt-lbl' }, label),
                          isRec ? h('span', { className: 'cos-ny-rec' }, ct('nyRec')) : null),
                        description ? h('span', { className: 'cos-ny-opt-ds' }, description) : null))
                  })))
              : null,
            !modalIsSnoozed
              ? h('div', { className: 'cos-ny-note' },
                  h('label', { className: 'cos-ny-sec-t', htmlFor: `cos-ny-note-${modalItem.id}` }, ct('nyNoteLabel')),
                  h('textarea', {
                    id: `cos-ny-note-${modalItem.id}`,
                    className: 'cos-ny-ta',
                    rows: 2,
                    value: noteDraft,
                    disabled: itemBusy,
                    placeholder: isGrant ? ct('nyGrantNotePh') : ct('nyNotePh'),
                    ...(modalFocusReply ? { 'data-modal-autofocus': '' } : {}),
                    onChange: e => setNoteDraft(e.target.value),
                    onKeyDown: e => {
                      if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault()
                        submitPrimary()
                      }
                    },
                  }))
              : null))
      }

      function NeedsYouRadarSection({ desk, needsYou, busy, dismissOverlay }) {
        const localeRev = useLocaleRev()
        const mdLabels = React.useMemo(() => ({
          code: { copyLabel: ct('mdCp'), copiedLabel: ct('mdCpd') },
          footnotes: ct('mdFn'),
        }), [localeRev])
        const snoozeMenuItems = React.useMemo(() => [
          { id: 'snooze:1h', label: ct('nySn1h') },
          { id: 'snooze:4h', label: ct('nySn4h') },
          { id: 'snooze:tomorrow_9am', label: ct('nySnTom') },
          { id: 'snooze:24h', label: ct('nySn24h') },
        ], [localeRev])
        const [actingId, setActingId] = React.useState('')
        const [menuOpenId, setMenuOpenId] = React.useState('')
        const [modalId, setModalId] = React.useState('')
        const [modalFocusReply, setModalFocusReply] = React.useState(false)
        const [showSnoozed, setShowSnoozed] = React.useState(false)

        const activeItems = Array.isArray(needsYou?.active) ? needsYou.active : EMPTY_ARR
        const snoozedItems = Array.isArray(needsYou?.snoozed) ? needsYou.snoozed : EMPTY_ARR

        const modalEntry = React.useMemo(() => {
          if (!modalId) return null
          const activeHit = activeItems.find(it => it.id === modalId)
          if (activeHit) return { item: activeHit, isSnoozed: false }
          const snoozedHit = snoozedItems.find(it => it.id === modalId)
          if (snoozedHit) return { item: snoozedHit, isSnoozed: true }
          return null
        }, [modalId, activeItems, snoozedItems])

        const modalItem = modalEntry?.item ?? null
        const modalIsSnoozed = modalEntry?.isSnoozed === true

        React.useEffect(() => {
          if (modalId && !modalItem) setModalId('')
        }, [modalId, modalItem])

        const openDecisionModal = React.useCallback((item, { focusReply = false } = {}) => {
          setMenuOpenId('')
          setModalId(item.id)
          setModalFocusReply(focusReply)
        }, [])

        const closeDecisionModal = React.useCallback(() => {
          setModalId('')
          setModalFocusReply(false)
        }, [])

        const githubBridge = useSlice(s => s.githubBridge)
        const runPrAction = React.useCallback(async (item, payload) => {
          setActingId(item.id)
          try {
            await fetchJson('/chief-of-staff/pr-action', {
              method: 'POST',
              body: {
                deskId: desk.id,
                ...payload,
              },
            })
            toastOk?.(ct('nyPrActionOk'))
            void refresh()
            if (payload.op === 'pr_merge' || payload.op === 'pr_fix_ci') {
              setModalId('')
            }
          } finally {
            setActingId(cur => (cur === item.id ? '' : cur))
          }
        }, [desk.id])

        const resumePrWatch = React.useCallback(async (item, watchId) => {
          setActingId(item.id)
          try {
            await fetchJson('/chief-of-staff/pr-watch', {
              method: 'POST',
              body: {
                deskId: desk.id,
                action: 'resume',
                watchId,
              },
            })
            toastOk?.(ct('nyPrWatchResumed'))
            void refresh()
          } catch (err) {
            toastErr?.(err?.message || ct('nyErr'))
          } finally {
            setActingId(cur => (cur === item.id ? '' : cur))
          }
        }, [desk.id])

        const runNy = React.useCallback(async (item, payload, { closeModal = false } = {}) => {
          setActingId(item.id)
          try {
            await fetchJson('/chief-of-staff/needs-you', {
              method: 'POST',
              body: {
                deskId: desk.id,
                itemId: item.id,
                sourceKey: item.sourceKey,
                stateFingerprint: item.stateFingerprint,
                kind: item.kind,
                title: item.title,
                summary: item.summary,
                pr: item.pr,
                refs: item.refs,
                ...payload,
              },
            })
            setMenuOpenId(cur => (cur === item.id ? '' : cur))
            if (closeModal) setModalId(cur => (cur === item.id ? '' : cur))
            else setModalId(cur => (cur === item.id ? '' : cur))
            toastOk?.(ct('nyOk'))
            await refresh()
          } catch (err) {
            toastErr?.(err)
          } finally {
            setActingId(cur => (cur === item.id ? '' : cur))
          }
        }, [desk.id])

        const navigateToBrief = React.useCallback(item => {
          if (!item?.refs?.artifactId) return
          closeDecisionModal()
          dismissOverlay?.()
          openArtifact(item.refs.artifactId)
        }, [closeDecisionModal, dismissOverlay])

        const navigateToSession = React.useCallback(item => {
          if (!item?.refs?.sessionId) return
          closeDecisionModal()
          dismissOverlay?.()
          openSession(item.refs.sessionId, desk.id)
        }, [closeDecisionModal, dismissOverlay, desk.id])

        const navigateToPr = React.useCallback(item => {
          if (!item?.pr?.url) return
          try { window.open(item.pr.url, '_blank', 'noopener,noreferrer') } catch {}
        }, [])

        const handleCloseMenu = React.useCallback(() => setMenuOpenId(''), [])
        const handleToggleMenu = React.useCallback(id => {
          setMenuOpenId(cur => (cur === id ? '' : id))
        }, [])

        const handleOverflowSelect = React.useCallback((item, actionId) => {
          setMenuOpenId('')
          if (actionId === 'brief') { navigateToBrief(item); return }
          if (actionId === 'pr') { navigateToPr(item); return }
          if (actionId === 'session') { navigateToSession(item); return }
          if (actionId === 'reply') { openDecisionModal(item, { focusReply: true }); return }
          if (actionId === 'unsnooze') { void runNy(item, { action: 'unsnooze' }); return }
          if (actionId === 'dismiss') { void runNy(item, { action: 'dismiss' }); return }
          if (typeof actionId === 'string' && actionId.startsWith('snooze:')) {
            void runNy(item, { action: 'snooze', preset: actionId.slice(7) })
          }
        }, [navigateToBrief, navigateToPr, navigateToSession, openDecisionModal, runNy])

        if (activeItems.length === 0 && snoozedItems.length === 0) return null

        return h('div', { className: 'cos-sg cos-ny-g' },
          h('div', { className: 'cos-sh' },
            h('span', null, ct('nyTitle')),
            h('span', { className: 'cos-sc' }, String(activeItems.length)),
            snoozedItems.length > 0 ? h('button', {
              type: 'button',
              className: 'cos-ny-snt',
              onClick: () => setShowSnoozed(v => !v),
            }, tf(ct, 'nySnoozed', { n: snoozedItems.length })) : null),
          h('div', { className: 'cos-ny-ls' }, activeItems.map(it => h(NeedsYouCard, {
            key: it.id,
            deskId: desk.id,
            item: it,
            isSnoozed: false,
            itemBusy: busy || actingId === it.id,
            menuOpen: menuOpenId === it.id,
            localeRev,
            snoozeMenuItems,
            onOpenModal: openDecisionModal,
            onToggleMenu: handleToggleMenu,
            onCloseMenu: handleCloseMenu,
            onOverflowSelect: handleOverflowSelect,
          }))),
          showSnoozed && snoozedItems.length > 0
            ? h('div', { className: 'cos-ny-ls is-sn' }, snoozedItems.map(it => h(NeedsYouCard, {
                key: it.id,
                deskId: desk.id,
                item: it,
                isSnoozed: true,
                itemBusy: busy || actingId === it.id,
                menuOpen: menuOpenId === it.id,
                localeRev,
                snoozeMenuItems,
                onOpenModal: openDecisionModal,
                onToggleMenu: handleToggleMenu,
                onCloseMenu: handleCloseMenu,
                onOverflowSelect: handleOverflowSelect,
              })))
            : null,
          modalItem ? h(NeedsYouDecisionModal, {
            desk,
            githubBridge,
            modalItem,
            modalIsSnoozed,
            modalFocusReply,
            itemBusy: busy || actingId === modalItem.id,
            mdLabels,
            snoozeMenuItems,
            onClose: closeDecisionModal,
            onRunAction: runNy,
            onRunPrAction: runPrAction,
            onResumePrWatch: resumePrWatch,
            onNavigateBrief: navigateToBrief,
            onNavigatePr: navigateToPr,
            onNavigateSession: navigateToSession,
          }) : null)
      }

      function RadarPanelActions({ sessionId, t: stT }) {
        const tr = stT ?? t
        const slice = useSlice(s => {
          const view = findViewBySession(s, sessionId)
          if (!view) return null
          const alert = deskAlertStats(view)
          return {
            paused: Boolean(view.desk?.paused),
            hasTypedNeedsYou: (view.needsYou?.counts?.total ?? 0) > 0,
            attn: alert.blocked,
            run: view.buckets.running.length,
            rev: view.buckets.ready.length + (view.buckets.awaitingReview?.length ?? 0),
            unread: alert.unread,
          }
        })
        if (!slice) return null
        if (slice.paused) return h('span', { className: 'cos-spm' }, tr('paused'))
        if (slice.attn > 0 && !slice.hasTypedNeedsYou) return h('span', { className: 'cos-spm is-w' }, `${slice.attn} ${tr('attn')}`)
        if (slice.run > 0) return h('span', { className: 'cos-spm' }, `${slice.run} ${tr('run')}`)
        if (slice.rev > 0) return h('span', { className: 'cos-spm' }, `${slice.rev} ${tr('ready')}`)
        if (slice.unread > 0) return h('span', { className: 'cos-spm' }, tf(ct, 'unShort', { n: slice.unread }))
        return null
      }

      function RadarPanelSection({ sessionId, dismissOverlay, renderFactorySlot, t: stT }) {
        const tr = stT ?? t
        const slice = useSlice(s => {
          const view = findViewBySession(s, sessionId)
          if (!view) return null
          return {
            view,
            busy: s.busy,
            defaultDeskId: s.defaultDeskId,
            allBoardStages: s.allBoardStages,
          }
        })
        const [exp, setExp] = React.useState({})
        const [showSettled, setShowSettled] = React.useState(false)
        const view = slice?.view ?? null
        const desk = view?.desk ?? null
        const busy = Boolean(slice?.busy)
        const rowCtx = useRowContextMenu({
          tr,
          desk,
          busy,
          defaultDeskId: slice?.defaultDeskId ?? 'default',
          allBoardStages: slice?.allBoardStages ?? [],
          sessionId,
          dismissOverlay,
        })
        if (!view) return null

        const { buckets, retroQueue, wiki, needsYou } = view
        const hasTypedNeedsYou = (needsYou?.counts?.total ?? 0) > 0 || (needsYou?.counts?.snoozed ?? 0) > 0
        const { needsAttention, running, ready, idleTasks, dueRoutines, settledDispatched } = buckets
        const awaitingReview = buckets.awaitingReview ?? []
        const jump = (sid, fallbackTask = null) => {
          dismissOverlay?.()
          if (sid) openSession(sid, desk.id)
          else if (fallbackTask) openBoardTask(fallbackTask, sessionId)
        }

        const foldRow = (label, expanded, onToggle, groupName) =>
          renderFactorySlot('conversation.session.panel.fold', {
            expanded, label, onToggle, name: groupName ? `${groupName}: ${label}` : label,
          })

        const group = (key, title, rows, renderRow) => {
          if (!rows.length) return null
          const open = Boolean(exp[key])
          const visible = open ? rows : rows.slice(0, FOLD_LIMIT)
          const hidden = rows.length - visible.length
          return h('div', { key, className: 'cos-sg' },
            h('div', { className: 'cos-sh' }, h('span', null, title), h('span', { className: 'cos-sc' }, String(rows.length))),
            h('div', { className: 'cos-sl' }, visible.map(renderRow)),
            (hidden > 0 || open) ? foldRow(open ? ct('less') : tf(ct, 'moreN', { n: hidden }), open, () => setExp(p => ({ ...p, [key]: !p[key] })), title) : null)
        }

        const hasLive = needsAttention.length + running.length + ready.length + awaitingReview.length + retroQueue.length + idleTasks.length + dueRoutines.length + (needsYou?.counts?.total ?? 0) > 0

        return h('div', { className: 'cos-rd', 'data-cos-radar': desk.id },
          !hasLive ? h('div', { className: 'cos-se' }, ct('empR')) : null,
          hasTypedNeedsYou
            ? h(NeedsYouRadarSection, { desk, needsYou, busy, sessionId, dismissOverlay })
            : group('attn', tr('attn'), needsAttention, r => h('div', { key: `${r.taskId}:${r.sessionId}` },
                panelRow({
                  cls: 'cos-sw',
                  icon: h(StateDot, { state: r.reason === 'error' ? 'error' : 'warning', size: 10 }),
                  title: r.title,
                  detail: [r.identifier, trLookup(tr, 'rs_', r.reason)].filter(Boolean).join(' · '),
                  tip: r.detail || undefined,
                  onClick: () => jump(r.sessionId, r),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  menu: rowCtx.menuBtn('task', r),
                }),
                r.evidenceSummary ? h(EvidenceStrip, {
                  summary: r.evidenceSummary,
                  deskId: desk.id,
                  taskId: r.taskId,
                  title: r.title,
                  identifier: r.identifier,
                  cls: 'is-row',
                }) : null)),
          group('run', tr('run'), running, r => h('div', { key: `${r.taskId}:${r.sessionId}` }, panelRow({
            icon: h(StateDot, { state: 'ongoing', size: 12 }),
            title: r.title,
            detail: [r.identifier, stageLabel(tr, r.stage)].filter(Boolean).join(' · '),
            onClick: () => jump(r.sessionId, r),
            onContextMenu: e => rowCtx.openAt(e, 'task', r),
            menu: rowCtx.menuBtn('task', r),
          }))),
          [ready, awaitingReview].map((rows, i) => group('rev' + i, tr(i ? 'stFn' : 'stRd'), rows, r => h('div', { key: r.taskId },
            panelRow({
              icon: h(StateDot, { state: i ? 'warning' : 'done', size: 10 }),
              title: r.title,
              detail: reviewDetail(tr, r),
              onClick: () => jump(r.sessionId, r),
              onContextMenu: e => rowCtx.openAt(e, 'task', r),
              trail: i ? null : rowCtx.doneBtn(r),
              menu: rowCtx.menuBtn('task', r),
            }),
            r.evidenceSummary ? h(EvidenceStrip, {
              summary: r.evidenceSummary,
              deskId: desk.id,
              taskId: r.taskId,
              title: r.title,
              identifier: r.identifier,
              cls: 'is-row',
            }) : null))),
          group('ret', tr('retQ'), retroQueue, q => h('div', { key: `q:${q.id}` }, panelRow({
            icon: h(IconSparkleRegular, { size: 14 }),
            title: q.title || q.identifier || tr('rTag'),
            detail: retroDetail(tr, q),
            onClick: () => void triggerRetro(desk.id, q),
            onContextMenu: e => rowCtx.openAt(e, 'retro', q),
            trail: wrapTip(ct('rDm'), h('button', {
              type: 'button', className: 'cos-rb', 'aria-label': ct('rDm'), disabled: busy,
              onClick: ev => { ev.stopPropagation(); void dismissRetro(desk.id, q.id) },
            }, h(IconCloseOutlineRegular, { size: 12 })), 'left'),
            menu: rowCtx.menuBtn('retro', q),
          }))),
          group('idle', tr('idle'), idleTasks, r => h('div', { key: r.taskId }, panelRow({
            cls: 'cos-sm',
            icon: colorDot(r.stageColor || '#6b7280'),
            title: r.title,
            detail: [r.identifier, stageLabel(tr, r.stage)].filter(Boolean).join(' · '),
            onClick: () => { dismissOverlay?.(); openBoardTask(r, sessionId) },
            onContextMenu: e => rowCtx.openAt(e, 'task', r),
            menu: rowCtx.menuBtn('task', r),
          }))),
          group('rt', tr('due'), dueRoutines, r => h('div', { key: `rt:${r.routineId}` }, panelRow({
            icon: IconClockOutlineRegular ? h(IconClockOutlineRegular, { size: 14 }) : h(StateDot, { state: 'warning', size: 8 }),
            title: r.title,
            detail: r.cadenceDays ? tf(tr, 'cadD', { n: r.cadenceDays }) : tr('kd_routine_due'),
            onClick: () => { dismissOverlay?.(); openBoardRoutine(r, sessionId) },
            onContextMenu: e => rowCtx.openAt(e, 'routine', r),
            menu: rowCtx.menuBtn('routine', r),
          }))),
          settledDispatched.length > 0 ? h('div', { className: 'cos-sg' },
            foldRow(`${tr('settled')} (${settledDispatched.length})`, showSettled, () => setShowSettled(v => !v)),
            showSettled ? h('div', { className: 'cos-sl' }, settledDispatched.map(r => h('div', { key: `${r.taskId}:${r.sessionId}` }, panelRow({
              cls: 'cos-sm',
              icon: colorDot(r.stageColor || '#16a34a'),
              title: r.title,
              detail: [r.identifier, stageLabel(tr, r.stage), relTime(tr, r.updatedAt)].filter(Boolean).join(' · '),
              onClick: () => jump(r.sessionId, r),
              onContextMenu: e => rowCtx.openAt(e, 'task', r),
              menu: rowCtx.menuBtn('task', r),
            })))) : null) : null,
          h('div', { className: 'cos-sf' }, panelRow({
            icon: h(IconCompass, { size: 15 }),
            title: tr('wiki'),
            detail: tf(ct, 'wikiN', { n: (wiki?.pages ?? []).length }),
            onClick: () => { dismissOverlay?.(); openDeskPanel(desk.id, null, 'wiki') },
          })),
          rowCtx.overlay)
      }

      return {
        HeaderActions,
        BackToDeskButton,
        ComposerDockBody,
        NeedsYouRadarSection,
        RadarPanelSection,
        RadarPanelActions,
        useRowContextMenu,
        DeleteTaskModal,
        ContextNoticeRow,
        QuietReplyPill,
        CosReceiptFence,
        CosDispatchContextBar,
        TurnReceiptCard,
        CosToolRow,
        CosToolExpandedBody,
        CosActionCardBody,
        CosActionCardStreamingBody,
        registerHighlights,
        parseCosContextNotice,
        collectTurnCosReceipts,
        parseCosActionDetails,
        parseStreamingCosActions,
        normalizeCosReceipt,
        parseCosReceiptFence,
        parseCosDispatchContext,
      }
    }

    return { createChatViews }
  },
  meta: () => ({
    stylesheets: {
      'client.chat.css': {
        text: () => `.cos-rd,.cos-spm,.cos-md-dlg,.cos-tv,.cos-ha,.cos-bk,.cos-ch-lk,.cos-cn-b,.cos-cn-hv,.cos-rc,.cos-tv-s,.cos-ac,.cos-qr,.cos-rf,.cos-dc{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--cc:var(--dsw-alias-label-caption);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--b3:var(--dsw-alias-border-l3);--bg1:var(--dsw-alias-bg-layer-1);--cf:var(--dsw-alias-card-fill);--cfh:var(--dsw-alias-card-fill-hover);--hv:var(--dsw-alias-interactive-bg-hover);--pr:var(--dsw-alias-state-business-primary);--ok:color-mix(in srgb,var(--dsw-alias-state-success-primary) 62%,var(--dsw-alias-label-primary));--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--rx:var(--dsw-radius-xs,4px);--rs:var(--dsw-radius-sm,8px);--rm:var(--dsw-radius-md,12px);--rl:var(--dsw-radius-lg,16px);--rg:var(--dsw-focus-ring-color,var(--pr));font-family:var(--dsw-font-family)}.cos-ha{display:inline-flex;align-items:center;gap:4px;flex:none}.cos-ht{gap:6px;padding-inline:8px;color:var(--c2);font-weight:500}.cos-hc{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;corner-shape:round;background:var(--hv);color:var(--c2);font-size:11px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}.cos-hc.is-w{background:color-mix(in srgb,var(--wn) 16%,transparent);color:var(--wn)}.cos-hn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:128px;color:var(--c1)}.cos-hp{font-size:11.5px;color:var(--c3)}.cos-triage-btn{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border:.5px solid color-mix(in srgb,var(--wn) 42%,transparent);border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--wn) 10%,transparent);color:var(--wn);font:inherit;font-size:12px;font-weight:600;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums;cursor:pointer;flex:none;transition:background-color 120ms ease,border-color 120ms ease}.cos-triage-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-triage-tx{white-space:nowrap}.cos-bk{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:28px;min-width:28px;max-width:196px;padding:0 9px 0 8px;border:0;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--rs);background:transparent;color:var(--c2);font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;flex:none;transition:background-color 120ms ease,color 120ms ease}.cos-bk:disabled{opacity:.55;cursor:default}.cos-bk:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-2px;background:var(--hv);color:var(--c1)}.cos-bk-ic{display:inline-flex;align-items:center;justify-content:center;flex:none;color:var(--c3)}.cos-bk-tx{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c1)}.cos-ch-lk{display:inline-flex;align-items:center;gap:3px;height:22px;padding:0 6px;border:0;border-radius:var(--rx);background:transparent;color:var(--pr);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;flex:none;transition:background-color 120ms ease}.cos-ch-tb{gap:4px;height:22px;padding-inline:6px;font-size:11.5px;color:var(--c3)}.cos-cn-tx,.cos-cn-mv,.cos-rc-t,.cos-rc-st,.cos-ac-il,.cos-ac-id{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-cn-b{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;min-width:0;color:var(--c2)}.cos-cn-ls{display:flex;flex-direction:column;gap:2px}.cos-cn-row{display:flex;align-items:center;gap:8px;min-width:0;min-height:28px;padding:3px 6px;border:0;border-radius:var(--rx);background:transparent;color:var(--c1);font:inherit;font-size:12.5px;line-height:18px;text-align:left;width:100%;box-sizing:border-box;transition:background-color 120ms ease}.cos-cn-row.is-lk{cursor:pointer}.cos-cn-id{flex:none;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--c2)}.cos-cn-tx{flex:1 1 auto;color:var(--c1)}.cos-cn-dt{flex:none;font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--c3);white-space:nowrap}.cos-cn-go{display:inline-flex;align-items:center;flex:none;color:var(--c3)}.cos-cn-meta{display:flex;align-items:baseline;gap:8px;min-width:0;font-size:12px;line-height:17px;padding:0 4px}.cos-cn-mk{flex:none;color:var(--c3);font-weight:500}.cos-cn-mv{flex:1 1 auto;color:var(--c2)}.cos-cn-wlk{padding:0;border:0;background:transparent;color:var(--pr);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;text-align:left;cursor:pointer;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-cn-emp{font-size:12px;color:var(--c3);padding:2px 4px}.cos-cn-hv{display:flex;flex-direction:column;gap:4px;min-width:0}.cos-cn-hvm{min-width:0;font-size:11.5px;line-height:16px;color:var(--c2);overflow-wrap:anywhere}.cos-cn-hvl{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}.cos-cn-hvr{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;line-height:18px}.cos-cn-hvmr{font-size:11px;line-height:16px;color:var(--c3);font-variant-numeric:tabular-nums}.cos-rc{box-sizing:border-box;display:flex;flex-direction:column;width:100%;margin:4px 0;border:.5px solid var(--b1);border-radius:var(--rm);background:var(--cf);color:var(--c1);overflow:hidden}.cos-rc-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px 4px;font-size:11.5px;line-height:16px;color:var(--c3)}.cos-rc-hl{display:inline-flex;align-items:center;gap:6px;font-weight:500;color:var(--c3)}button.cos-rc-hd{border:0;background:transparent;cursor:pointer;font-family:inherit;min-height:28px}button.cos-rc-hd:focus-visible{outline:2px solid var(--rg);outline-offset:-2px}.cos-ac-stop{font-size:12px;line-height:1.5;color:var(--c2)}.cos-ac-stop label{display:flex;align-items:center;gap:6px;min-height:28px;color:var(--c1)}.cos-rc-hc{margin-inline-start:auto;font-variant-numeric:tabular-nums}.cos-rc-ls{display:flex;flex-direction:column}.cos-rc-row{display:flex;align-items:center;gap:6px;min-width:0;min-height:42px;padding:6px 10px;box-sizing:border-box;transition:background-color 120ms ease}.cos-rc-row+.cos-rc-row{border-top:.5px solid var(--b1)}.cos-rc-row.is-w{box-shadow:inset 2px 0 0 var(--wn)}.cos-rc-row.is-e{box-shadow:inset 2px 0 0 var(--er)}.cos-rc-main{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;padding:2px 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.cos-rc-main:disabled{cursor:default}.cos-rc-ic{display:grid;place-items:center;flex:none;box-sizing:border-box;width:30px;height:30px;border-radius:var(--rs);background:var(--dsw-alias-card-tile-fill,var(--bg1));color:var(--c3)}.cos-rc-bd{display:flex;flex-direction:column;gap:1px;flex:1 1 auto;min-width:0}.cos-rc-t{font-size:13px;line-height:20px;font-weight:500;color:var(--c1)}.cos-rc-s{display:flex;align-items:center;flex-wrap:wrap;gap:2px 5px;min-width:0;font-size:11.5px;line-height:16px;font-variant-numeric:tabular-nums;color:var(--c3)}.cos-rc-row.is-e .cos-rc-s{color:var(--er)}.cos-rc-id{margin-inline-start:6px;color:var(--c3);font-weight:400;user-select:text}.cos-rc-st{flex:1 1 9em;font-variant-numeric:tabular-nums}.cos-rc-bd .cos-rc-st,.cos-rc-bd .cos-rc-t{white-space:normal;overflow-wrap:anywhere}.cos-rc-tr{display:flex;align-items:center;gap:2px;flex:none}.cos-rc-ob{flex:none}.cos-rc-ib{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none;transition:background-color 120ms ease,color 120ms ease}.cos-rc-ib:disabled{opacity:.45;cursor:default}.cos-tv-s{display:flex;flex-direction:column;gap:8px;min-width:0}.cos-tv-err{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:var(--rx);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er);font-size:12px;line-height:17px}.cos-tv-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:0;align-items:baseline}.cos-tv-k{font-size:11.5px;line-height:18px;font-weight:500;color:var(--c3);white-space:nowrap}.cos-tv-v{margin:0;font-size:12.5px;line-height:18px;font-variant-numeric:tabular-nums;color:var(--c1);min-width:0;overflow-wrap:anywhere}.cos-tv-v.is-m{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px}.cos-tv-v.is-ml{white-space:pre-wrap;max-height:110px;overflow:auto;color:var(--c2)}.cos-tv-v.is-e{color:var(--er)}.cos-tv-vlk{display:inline-flex;align-items:center;gap:4px;padding:0;border:0;background:transparent;color:var(--pr);font:inherit;text-align:left;cursor:pointer;max-width:100%;overflow-wrap:anywhere}.cos-tv-ev{display:flex;flex-direction:column;gap:4px;padding-top:6px}.cos-tv-evl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}.cos-tv-evi{display:flex;align-items:baseline;gap:8px;min-width:0;font-size:11.5px;line-height:16px}.cos-tv-evt{flex:none;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-variant-numeric:tabular-nums;color:var(--c3)}.cos-tv-evs{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c2)}.cos-tv-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px}.cos-ac{container-type:inline-size;display:flex;flex-direction:column;min-width:0;max-width:100%;overflow:hidden;color:var(--c1);border-radius:var(--rm)}.cos-ac:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:1px}.cos-ac-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 20px;border-bottom:.5px solid var(--b1);font-size:12px;line-height:1.5;color:var(--c2)}.cos-ac-hl,.cos-ac-hr{display:inline-flex;align-items:center;gap:8px;min-width:0}.cos-ac-hl{font-weight:500;color:var(--c1)}.cos-ac-dk{color:var(--c3);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:160px}.cos-ac-bg{flex:none;color:var(--c3);font-variant-numeric:tabular-nums}.cos-ac-b{padding:14px 20px 18px}.cos-ac-sel{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding:6px 4px;border-top:.5px solid var(--b1)}.cos-ac-sel-c{font-size:12px;line-height:18px;color:var(--c3);font-variant-numeric:tabular-nums;white-space:nowrap}.cos-ac-sel-a{display:inline-flex;align-items:center;gap:2px;flex-wrap:wrap}.cos-ac-ls{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;border-top:.5px solid var(--b1)}.cos-ac-ls.has-sel{margin-top:0}.cos-ac-it{display:flex;flex-direction:column;min-width:0;padding:9px 6px;border-bottom:.5px solid var(--b1);box-sizing:border-box;transition:background-color 120ms ease}.cos-ac-it.is-risk{background:color-mix(in srgb,var(--wn) 6%,transparent);box-shadow:inset 2.5px 0 0 var(--wn);padding-inline:11px 6px;border-radius:var(--rs)}.cos-ac-it.is-ok{background:color-mix(in srgb,var(--ok) 6%,transparent);padding-inline:8px;border-radius:var(--rs)}.cos-ac-it.is-run{background:color-mix(in srgb,var(--pr) 6%,transparent);padding-inline:8px;border-radius:var(--rs)}.cos-ac-it.is-e{background:color-mix(in srgb,var(--er) 7%,transparent);padding-inline:8px;border-radius:var(--rs)}.cos-ac-it.is-sup .cos-ac-im{opacity:.56}.cos-ac-row{display:flex;align-items:flex-start;justify-content:space-between;gap:6px 10px;min-width:0;min-height:24px;flex-wrap:wrap}.cos-ac-cb{flex:none;gap:0;margin-top:2px}.cos-ac-cb>span:last-child{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}.cos-ac-rg{display:inline-flex;align-items:center;flex:none;margin-top:2px}.cos-ac-rd{position:relative;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:16px;height:16px;padding:0;border:1.5px solid var(--b3);border-radius:999px;corner-shape:round;background:var(--bg1);cursor:pointer;flex:none;transition:border-color 120ms ease,background-color 120ms ease}.cos-ac-rd.is-on{border-color:var(--pr);background:var(--pr)}.cos-ac-rdd{width:6px;height:6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-label-on-color);opacity:0;transform:scale(.5);transition:opacity 120ms ease,transform 120ms ease}.cos-ac-rd.is-on .cos-ac-rdd{opacity:1;transform:scale(1)}.cos-ac-rd:disabled{opacity:.5;cursor:default}.cos-ac-rd:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:2px}.cos-ac-run{display:inline-flex;align-items:center;gap:6px;flex:none;font-variant-numeric:tabular-nums}.cos-ac-rt,.cos-ac-rs{font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;color:var(--c2)}.cos-ac-q,.cos-ac-sup{font-size:11.5px;line-height:16px;color:var(--c3);white-space:nowrap}.cos-ac-sk{display:flex;align-items:center;gap:8px;margin-top:10px;padding:10px 4px;border-top:.5px solid var(--b1)}.cos-ac-skb{display:inline-block;height:12px;border-radius:var(--rx);background:var(--dsw-alias-bg-skeleton)}.cos-ac-ss{display:flex;flex-direction:column;gap:4px}.cos-ac-st-t{font-size:16px;line-height:1.5;font-weight:500;color:var(--c1)}.cos-ac-st-b{margin:0;font-size:13px;line-height:1.7;color:var(--c2)}.cos-ac-im{display:flex;align-items:flex-start;gap:10px;flex:1 1 220px;min-width:0;max-width:100%}.cos-ac-ia{margin-inline-start:auto;flex-wrap:wrap;max-width:100%}.cos-ac-badges{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;min-width:0;max-width:100%;margin-top:3px}.cos-ac-op{flex:0 1 auto;max-width:100%;min-width:0}.cos-ac-op[data-tone="success"]{color:var(--ok)}.cos-ac-opt{display:inline-block;max-width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ac-ic{display:flex;flex-direction:column;gap:2px;flex:1 1 0;min-width:0;max-width:100%}.cos-ac-top{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;min-width:0}.cos-ac .cos-ac-il,.cos-ac .cos-ac-id,.cos-ac .cos-ac-dk{white-space:normal;overflow-wrap:anywhere}.cos-ac-number{display:inline-flex;align-items:center;height:19px;padding:0 6px;border:.5px solid var(--b2);border-radius:999px;corner-shape:round;background:var(--bg1);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:1;color:var(--c2);user-select:text;max-width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}.cos-ac-review{display:flex;flex-wrap:wrap;align-items:center;gap:4px;color:var(--er);font-size:12px}.cos-ac-hr,.cos-ac-hd,.cos-ac-acts{flex-wrap:wrap}.cos-ac-il{flex:0 1 auto;font-size:13.5px;line-height:20px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--c1)}.cos-ac-sub{display:flex;align-items:baseline;gap:5px;min-width:0;font-size:12px;line-height:17px;color:var(--c2)}.cos-ac-sub-k{flex:none;font-size:11.5px;color:var(--c3)}.cos-ac-sub-id{flex:none;font-size:11.5px;font-weight:500;color:var(--c2);font-variant-numeric:tabular-nums;user-select:text}.cos-ac-sub-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c2)}.cos-ac-rec{flex:none}.cos-ac-grp{flex:none;min-width:0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;line-height:17px;color:var(--c3);padding:0 6px;border-radius:999px;corner-shape:round;background:var(--bg1);border:.5px solid var(--b1)}.cos-ac-tm{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;margin-top:2px}.cos-ac-tb{display:inline-flex;align-items:center;padding:0 6px;height:18px;border-radius:999px;corner-shape:round;border:.5px solid var(--b2);background:var(--cf);color:var(--c2);font-size:11px;font-weight:500;line-height:1;white-space:nowrap;flex:none}.cos-ac-tb.is-fast{border-color:color-mix(in srgb,var(--pr) 36%,transparent);background:color-mix(in srgb,var(--pr) 10%,transparent);color:var(--pr)}.cos-ac-tg{display:inline-flex;align-items:center;gap:1px;padding:1px;height:20px;border-radius:999px;corner-shape:round;border:.5px solid var(--b2);background:var(--bg1);color:var(--c3);font-size:11px;font-weight:500;line-height:1;cursor:pointer;flex:none;transition:border-color 120ms ease,background-color 120ms ease}.cos-ac-tgo{display:inline-flex;align-items:center;padding:0 6px;height:16px;border-radius:999px;corner-shape:round;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease}.cos-ac-tgo.is-on{background:var(--cf);color:var(--c1);box-shadow:0 0 0 .5px var(--b1)}.cos-ac-tg.is-fast .cos-ac-tgo.is-on{background:color-mix(in srgb,var(--pr) 14%,transparent);color:var(--pr);box-shadow:none}.cos-ac-md{font-size:11.5px;line-height:16px;color:var(--c2);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:min(260px,100%)}.cos-rc-tm{display:inline-flex;align-items:center;min-width:0;padding:0 5px;height:16px;border-radius:999px;corner-shape:round;border:.5px solid var(--b2);background:var(--bg1);color:var(--c2);font-size:10.5px;font-weight:500;line-height:1;white-space:nowrap;flex:none;max-width:min(220px,100%);overflow:hidden;text-overflow:ellipsis}.cos-rc-tm.is-fast{border-color:color-mix(in srgb,var(--pr) 36%,transparent);background:color-mix(in srgb,var(--pr) 10%,transparent);color:var(--pr)}.cos-ac-id{font-size:11.5px;line-height:16px;font-variant-numeric:tabular-nums;color:var(--c3)}.cos-ac-ie{font-size:11.5px;line-height:16px;color:var(--er);overflow-wrap:anywhere}.cos-ac-ia{display:flex;align-items:center;gap:6px;flex:none;flex-wrap:wrap}.cos-ac-eb{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none;transition:background-color 120ms ease,color 120ms ease}.cos-ac-ec{display:inline-flex;align-items:center;justify-content:center;transition:transform 140ms ease}.cos-ac-eb[aria-expanded="true"] .cos-ac-ec{transform:rotate(90deg)}.cos-ac-exp{display:flex;flex-direction:column;gap:8px;margin:8px 0 2px 4px;padding:8px 10px;border-left:1.5px solid var(--b3);border-radius:0 var(--rs) var(--rs) 0;background:var(--bg1);min-width:0}.cos-ac-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:0;align-items:baseline}.cos-ac-k{font-size:11.5px;line-height:18px;font-weight:500;color:var(--c3);white-space:nowrap}.cos-ac-v{margin:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;font-size:12px;line-height:18px;color:var(--c1);min-width:0;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.cos-ac-v.is-m{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px}.cos-ac-vsub{font-size:11.5px;color:var(--c3);overflow-wrap:anywhere}.cos-ac-vsub.is-m{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px}.cos-ac-exp-lk{display:inline-flex;align-items:center;gap:3px;padding:0;border:0;background:transparent;color:var(--pr);font:inherit;font-weight:500;cursor:pointer;text-align:left;max-width:100%;overflow-wrap:anywhere}.cos-ac-blk{display:flex;flex-direction:column;gap:4px;min-width:0}.cos-ac-blkl{font-size:11px;line-height:16px;font-weight:500;color:var(--c3)}.cos-ac-pre{margin:0;padding:8px 10px;border:.5px solid var(--b1);border-radius:var(--rx);background:var(--cf);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:1.5;color:var(--c2);white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto;overscroll-behavior:contain}.cos-ac-st{margin:12px 0 0;font-size:12px;line-height:1.6;font-variant-numeric:tabular-nums;color:var(--c2)}.cos-ac-err{margin:10px 0 0;font-size:12px;line-height:1.6;color:var(--er)}.cos-ac-ft{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding-top:12px;flex-wrap:wrap}.cos-ac-sc{font-size:12px;line-height:1.5;color:var(--c3)}.cos-ac-acts{display:flex;align-items:center;gap:8px;margin-left:auto;flex-wrap:wrap}.cos-ch-lk:focus-visible,.cos-cn-row.is-lk:focus-visible,.cos-cn-wlk:focus-visible,.cos-rc-main:focus-visible,.cos-rc-ib:focus-visible,.cos-tv-vlk:focus-visible,.cos-ac-tg:focus-visible,.cos-ac-eb:focus-visible,.cos-ac-exp-lk:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}@media (hover:hover){.cos-bk:hover:not(:disabled),.cos-ch-lk:hover,.cos-cn-row.is-lk:hover,.cos-rc-ib:hover,.cos-ac-eb:hover{background:var(--hv)}.cos-triage-btn:hover{background:color-mix(in srgb,var(--wn) 16%,transparent);border-color:color-mix(in srgb,var(--wn) 60%,transparent)}.cos-bk:hover:not(:disabled),.cos-bk:hover:not(:disabled) .cos-bk-ic,.cos-rc-ib:hover:not(:disabled),.cos-ac-eb:hover{color:var(--c1)}.cos-rc-row:hover{background:var(--cfh)}.cos-ac-it:hover{background:var(--hv)}.cos-ac-it.is-risk:hover{background:color-mix(in srgb,var(--wn) 10%,transparent)}.cos-ac-tg:hover,.cos-ac-rd:hover:not(:disabled){border-color:var(--pr)}.cos-cn-wlk:hover,.cos-tv-vlk:hover,.cos-ac-exp-lk:hover{text-decoration:underline}}@media (pointer:coarse){.cos-ac-eb{width:32px;height:32px}.cos-ac-rd::after{content:"";position:absolute;inset:-8px}}@container (max-width:460px){.cos-bk:not(.is-tray){padding:0 7px;box-shadow:none}.cos-bk:not(.is-tray) .cos-bk-tx{display:none}.cos-ac-hd{padding:8px 12px}.cos-ac-b{padding:10px 12px 14px}.cos-ac-sel{flex-wrap:wrap}.cos-ac-it{padding:8px 4px}.cos-ac-it.is-risk{padding-inline:10px 6px}.cos-ac-row>.cos-ac-im{flex:1 1 100%}.cos-ac-ia{width:100%;justify-content:flex-end;margin-top:2px;padding-left:26px;box-sizing:border-box}.cos-ac-kv{grid-template-columns:minmax(0,1fr);gap:2px}}@media (min-width:640px){.cos-mv-trail{display:none}}@media (max-width:639px){.cos-mv-trail{display:inline-flex;align-items:center;gap:4px;max-width:100%}.cos-ha.has-tray,.cos-bk.has-tray{display:none}.cos-ha.is-tray .cos-hi,.cos-ha.is-tray .cos-triage-btn{display:none}.cos-ha.is-tray .cos-ht{height:26px;padding-inline:8px;border-radius:999px;background:var(--hv);font-size:12px}.cos-bk.is-tray{height:26px;padding:0 9px 0 7px;border-radius:999px;background:var(--hv);box-shadow:none;font-size:12px}.cos-bk.is-tray .cos-bk-tx{display:inline;max-width:116px}.cos-bk:not(.is-tray){padding:0 7px;box-shadow:none}.cos-bk:not(.is-tray) .cos-bk-tx{display:none}.cos-ha:not(.is-tray) .cos-hn{display:none}.cos-cn-act{display:none}.cos-hi{display:none}.cos-hn{max-width:92px}.cos-triage-btn{padding:0 7px;font-size:11.5px}.cos-ac-hd{padding:8px 12px}.cos-ac-b{padding:10px 12px 14px}.cos-ac-sel{flex-wrap:wrap}.cos-ac-row{flex-wrap:wrap}.cos-ac-row>.cos-ac-im{flex:1 1 100%}.cos-ac-ia{width:100%;justify-content:flex-end;margin-top:2px;padding-left:26px;box-sizing:border-box}.cos-ac-ft{gap:8px;margin-top:10px;padding-top:10px}.cos-ac-kv{grid-template-columns:minmax(0,1fr);gap:2px}}@media (prefers-reduced-motion:reduce){.cos-bk,.cos-ch-lk,.cos-cn-row,.cos-rc-row,.cos-rc-ib,.cos-ac-it,.cos-ac-tg,.cos-ac-tgo,.cos-ac-rd,.cos-ac-rdd,.cos-ac-eb,.cos-ac-ec{transition:none}}.cos-dk-stack{display:flex;flex-direction:column;gap:var(--dsh-composer-stack-gap,6px)}.cos-lis-w{display:flex;flex-direction:column;gap:6px;padding:4px 0 2px;background:linear-gradient(to bottom,transparent,var(--dsw-alias-bg-layer-1) 36%)}.cos-lis-pill{display:inline-flex;max-width:100%;box-sizing:border-box;align-items:center;gap:6px;align-self:flex-start;height:24px;padding:0 10px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-shadow-lv1);color:var(--c2);font:inherit;font-size:11.5px;font-weight:500;cursor:pointer}.cos-lis-pill.is-p{border-color:var(--wn);color:var(--wn)}.cos-lis-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-lis-bd{padding:0 5px;border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--wn) 16%,transparent);color:var(--wn);font-size:10.5px;font-weight:600}.cos-lis-pop{padding:8px 10px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg1)}.cos-lis-ls{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.cos-lis-it{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-lis-m{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 160px;flex-wrap:wrap}.cos-lis-n{font-size:12px;font-weight:500;color:var(--c1);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px}.cos-lis-sc{font-size:11px;color:var(--c3);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:160px}.cos-lis-ac{display:flex;align-items:center;gap:4px;flex:none}.cos-lis-emp{font-size:12px;color:var(--c3)}.cos-ny-g,.cos-ny-dlg{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--cc:var(--dsw-alias-label-caption);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--b3:var(--dsw-alias-border-l3);--bg0:var(--dsw-alias-bg-base);--bg1:var(--dsw-alias-bg-layer-1);--bg2:var(--dsw-alias-bg-layer-2);--cf:var(--dsw-alias-card-fill);--cfh:var(--dsw-alias-card-fill-hover);--hv:var(--dsw-alias-interactive-bg-hover);--pr:var(--dsw-alias-state-business-primary);--ok:color-mix(in srgb,var(--dsw-alias-state-success-primary) 62%,var(--dsw-alias-label-primary));--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--fg:var(--dsw-alias-label-on-color);--rx:var(--dsw-radius-xs,4px);--rs:var(--dsw-radius-sm,8px);--rm:var(--dsw-radius-md,12px);--rl:var(--dsw-radius-lg,16px);--rg:var(--dsw-focus-ring-color,var(--pr));font-family:var(--dsw-font-family)}.cos-ny-g,.cos-ny-ls,.cos-ny-c,.cos-ny-dlg-bd,.cos-ny-md,.cos-ny-opt-sec,.cos-ny-opt-ls,.cos-ny-opt-b,.cos-ny-note{min-width:0}.cos-ny-g{display:flex;flex-direction:column;gap:6px}.cos-ny-ls{display:flex;flex-direction:column;gap:6px}.cos-ny-c{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--cf);cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}.cos-ny-c.is-grant_request{border-color:color-mix(in srgb,var(--wn) 45%,var(--b2))}.cos-ny-c.is-sn{opacity:.72}.cos-ny-c:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-ny-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}.cos-ny-tags{display:flex;align-items:center;gap:5px;min-width:0;flex-wrap:wrap}.cos-ny-snb{font-size:11px;color:var(--c3);white-space:nowrap}.cos-ny-mw{flex:none;display:inline-flex;align-items:center}.cos-ny-more{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);font:inherit;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.cos-ny-more:disabled{opacity:.45;cursor:default}.cos-ny-more:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-ny-t{min-width:0;font-size:12.5px;font-weight:600;line-height:1.35;color:var(--c1);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.cos-ny-ex{min-width:0;font-size:12px;line-height:1.4;color:var(--c2);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.cos-ny-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px;padding-top:5px;border-top:.5px solid var(--b1)}.cos-ny-fm{font-size:11px;color:var(--c3);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ny-cta{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:500;color:var(--pr);white-space:nowrap;flex:none}.cos-ny-snt{margin-left:auto;border:0;background:transparent;color:var(--c3);font:inherit;font-size:11px;cursor:pointer}.cos-ny-dlg{width:min(720px,100%);max-height:100%}.cos-ny-dlg-ct{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}.cos-ny-dlg-bd{display:flex;flex-direction:column;gap:14px;padding-bottom:4px}.cos-ny-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-ny-meta-l,.cos-ny-meta-r{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}.cos-ny-mid{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;color:var(--c3)}.cos-ny-ul{font-size:12.5px;line-height:1.5;color:var(--c1);padding:8px 10px;border:.5px solid color-mix(in srgb,var(--wn) 38%,var(--b2));border-radius:var(--rs);background:color-mix(in srgb,var(--wn) 10%,transparent);overflow-wrap:anywhere}.cos-ny-md{font-size:13.5px;line-height:1.65;color:var(--c1);overflow-wrap:anywhere}.cos-ny-md>div{max-width:100%}.cos-ny-md table{width:max-content;min-width:100%;border-collapse:collapse;font-size:12.5px;line-height:1.5}.cos-ny-md div:has(>table){max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;margin:8px 0;border:.5px solid var(--b2);border-radius:var(--rs)}.cos-ny-md table :is(th,td){padding:6px 10px;border-bottom:.5px solid var(--b1);text-align:left;vertical-align:top}.cos-ny-md table th{background:var(--bg1);font-weight:600;color:var(--c1);white-space:nowrap}.cos-ny-md table tr:last-child td{border-bottom:0}.cos-ny-md-fb{font-size:13px;line-height:1.6;color:var(--c1);white-space:pre-wrap;overflow-wrap:anywhere}.cos-ny-opt-sec{display:flex;flex-direction:column;gap:8px}.cos-ny-sec-t{font-size:12px;font-weight:600;color:var(--c2)}.cos-ny-opt-ls{display:flex;flex-direction:column;gap:8px}.cos-ny-opt{display:flex;align-items:flex-start;gap:10px;width:100%;box-sizing:border-box;height:auto;min-height:44px;padding:10px 12px;border:1px solid var(--b2);border-radius:var(--rs);background:var(--cf);color:var(--c1);font:inherit;text-align:left;white-space:normal;overflow-wrap:anywhere;cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease}.cos-ny-opt:disabled{opacity:.55;cursor:default}.cos-ny-opt.is-sel{border-color:var(--pr);background:color-mix(in srgb,var(--pr) 8%,var(--cf))}.cos-ny-opt:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-ny-rad{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;margin-top:2px;border:1.5px solid var(--b3);border-radius:999px;corner-shape:round;background:transparent;color:var(--fg);transition:border-color 120ms ease,background-color 120ms ease}.cos-ny-rad.is-sel{border-color:var(--pr);background:var(--pr)}.cos-ny-opt-b{display:flex;flex-direction:column;gap:4px;flex:1 1 auto}.cos-ny-opt-hd{display:flex;align-items:flex-start;flex-wrap:wrap;gap:6px;min-width:0}.cos-ny-opt-lbl{font-size:13px;font-weight:600;line-height:1.45;color:var(--c1);overflow-wrap:anywhere}.cos-ny-rec{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--pr) 14%,transparent);color:var(--pr);font-size:11px;font-weight:600;line-height:1;white-space:nowrap;flex:none;margin-top:1px}.cos-ny-opt-ds{font-size:12px;line-height:1.5;color:var(--c2);overflow-wrap:anywhere}.cos-ny-note{display:flex;flex-direction:column;gap:6px}.cos-ny-ta{width:100%;box-sizing:border-box;min-height:60px;padding:8px 10px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg1);color:var(--c1);font:inherit;font-size:12.5px;line-height:1.5;resize:vertical}.cos-ny-ta:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px;border-color:var(--pr)}.cos-ny-dlg-ft{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;width:100%}.cos-ny-dlg-fl,.cos-ny-dlg-fr{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cos-ny-dlg-fr{margin-left:auto}@media (hover:hover){.cos-ny-c:hover{background:var(--cfh);border-color:var(--b3)}.cos-ny-more:hover:not(:disabled){background:var(--hv);color:var(--c1)}.cos-ny-opt:hover:not(:disabled){border-color:var(--b3);background:var(--cfh)}.cos-ny-opt.is-sel:hover:not(:disabled){border-color:var(--pr);background:color-mix(in srgb,var(--pr) 10%,var(--cf))}}@media (max-width:640px){.cos-ny-root{align-items:flex-end;padding:max(24px,var(--dsh-frame-overlay-top,24px)) 0 0}.cos-ny-dlg{width:100%;max-height:88dvh;border-radius:var(--rl) var(--rl) 0 0}.cos-ny-dlg-ft{padding-bottom:env(safe-area-inset-bottom,0px)}}@media (pointer:coarse){.cos-ny-ta{font-size:16px}.cos-ny-more{min-width:32px;min-height:32px}}@media (prefers-reduced-motion:reduce){.cos-ny-c,.cos-ny-more,.cos-ny-opt,.cos-ny-rad{transition:none}}.cos-spm{font:var(--dsw-font-xxs-12);color:var(--c3);white-space:nowrap;font-variant-numeric:tabular-nums}.cos-spm.is-w{color:var(--wn);font-weight:500}.cos-rd,.cos-sg,.cos-sl,.cos-fm{display:flex;flex-direction:column;min-width:0}.cos-rd{gap:6px}.cos-sh{display:flex;align-items:center;justify-content:space-between;padding:4px 6px 2px;font:var(--dsw-font-xxs-12);font-weight:500;color:var(--c3)}.cos-sc{font-variant-numeric:tabular-nums}.cos-sw{background:color-mix(in srgb,var(--wn) 7%,transparent)}.cos-sm{color:var(--c2)}.cos-se{padding:4px 6px;font:var(--dsw-font-xxs-12);color:var(--c3)}.cos-sf{padding-top:4px;border-top:.5px solid var(--b2)}.cos-rb{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none}.cos-rb:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}@media (hover:hover){.cos-rb:hover,.cos-dk-x:hover:not(:disabled),.cos-dk-it:hover,.cos-tv-lk:hover{background:var(--hv)}.cos-rb:hover,.cos-dk-x:hover:not(:disabled){color:var(--c1)}}.cos-ib{width:28px;min-width:28px;padding:0;color:var(--c2)}.cos-dk-it-m{font-variant-numeric:tabular-nums}.cos-dk-x{display:inline-flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none;width:24px;height:24px}.cos-dk-x:disabled{opacity:.45;cursor:default}.cos-dk-x:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-dk-ch,.cos-dk-a,.cos-tv-lk{display:inline-flex;align-items:center}.cos-dk-p,.cos-dk-it-t,.cos-dk-it-m,.cos-tv-sm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-dk-ib{gap:8px;padding:5px 8px}.cos-dk-ic{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;flex:none;color:var(--c3)}.cos-dk-p{flex:none;max-width:40%;font-size:13px;line-height:20px;color:var(--c2)}.cos-dk-p-mob{display:none;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:18px;color:var(--c2)}.cos-dk-ch{flex:none;gap:2px;font:var(--dsw-font-xxs-12);color:var(--c2)}.cos-dk-a{gap:2px;flex:none}.cos-dk-s{height:26px;padding-inline:8px;font-size:12px;font-weight:500;color:var(--pr)}
[data-event-notice][data-event-notice-kind^="chief-of-staff"]{container-type:inline-size}
@container (max-width:420px){.cos-dk-h{flex-wrap:wrap;padding:6px 8px 6px 10px;row-gap:4px}.cos-dk-l{flex:1 1 100%;width:100%;gap:6px;min-height:28px}.cos-dk-t{flex:1 1 auto}.cos-dk-l .cos-dk-p{display:none}.cos-dk-ch{margin-left:auto}.cos-dk-a{flex:1 1 100%;width:100%;gap:6px;padding-left:18px}.cos-dk-p-mob{display:block;flex:1 1 auto}.cos-dk-s{margin-left:auto}[data-event-notice-kind^="chief-of-staff"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice-kind^="chief-of-staff"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span{display:none}}
@media (max-width:480px){.cos-dk-h{flex-wrap:wrap;padding:6px 8px 6px 10px;row-gap:4px}.cos-dk-l{flex:1 1 100%;width:100%;gap:6px;min-height:28px}.cos-dk-t{flex:1 1 auto}.cos-dk-l .cos-dk-p{display:none}.cos-dk-ch{margin-left:auto}.cos-dk-a{flex:1 1 100%;width:100%;gap:6px;padding-left:18px}.cos-dk-p-mob{display:block;flex:1 1 auto}.cos-dk-s{margin-left:auto}}
@media (max-width:600px){[data-event-notice][data-event-notice-kind^="chief-of-staff"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice][data-event-notice-kind^="chief-of-staff"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span{display:none}}
@media (pointer:coarse){.cos-dk-l{min-height:32px}.cos-dk-s{min-height:32px;padding-inline:10px}.cos-dk-x{width:32px;height:32px}}.cos-dk-ls{list-style:none;margin:0;padding:4px 6px 6px;border-top:.5px solid var(--b2);display:flex;flex-direction:column;gap:2px;max-height:184px;overflow-y:auto;overscroll-behavior:contain}.cos-dk-it{display:flex;align-items:center;gap:4px;min-height:30px;border-radius:var(--rs);padding-right:4px}.cos-dk-it.is-w{background:color-mix(in srgb,var(--wn) 9%,transparent)}.cos-dk-it-t{flex:1 1 auto;font-size:12.5px;line-height:18px;color:var(--c1)}.cos-dk-it-m{flex:none;max-width:45%;font-size:11.5px;line-height:16px;color:var(--c3)}.cos-tv,.cos-tv-b,.cos-tv-c{display:flex;flex-direction:column;min-width:0}.cos-tv-r{min-width:0}.cos-tv-t,.cos-tv-sm{font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.cos-tv-t{color:var(--c2)}.cos-tv-sm{flex:1 1 auto}.cos-tv-sm.is-e,.cos-tv-p.is-e{color:var(--er)}.cos-tv-sp{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.cos-tv-lk{gap:3px;height:22px;padding:0 6px;border:0;border-radius:var(--rx);background:transparent;color:var(--pr);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;flex:none}.cos-tv-b{gap:8px;margin:4px 0 4px 4px;padding:8px 10px;border-left:1px solid var(--b3);border-radius:0 var(--rs) var(--rs) 0;background:var(--bg1)}.cos-tv-io{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:10px}.cos-tv-c{gap:4px}.cos-tv-l{font-size:11px;font-weight:500;color:var(--c3)}.cos-tv-p{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);margin:0;max-height:180px;overflow:auto;font-size:11.5px;line-height:1.45;color:var(--c2);white-space:pre-wrap;word-break:break-word}.cos-fb{margin:0;line-height:1.6;color:var(--c2);white-space:pre-wrap}.cos-srh{font-size:12px;line-height:17px;color:var(--c3)}.cos-md-dlg{width:min(520px,100%);max-height:100%;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}.cos-del-dlg{width:min(420px,100%)}.cos-md-ct{flex:1 1 auto;min-height:0;overflow:hidden}.cos-md-ct>:first-child{flex:none}.cos-md-ct>:not(:first-child):last-child{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-block:2px}.cos-md-ct+*{flex:none}.cos-fm{gap:14px}.cos-mf{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;width:100%}.cos-mfr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cos-db{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.cos-qr{display:flex;flex-direction:column;align-items:flex-start;gap:6px;max-width:100%;min-width:0;margin:2px 0}.cos-qr-pill{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-width:0;min-height:26px;padding:3px 10px;border:.5px solid var(--b2);border-radius:999px;corner-shape:round;background:var(--bg1);color:var(--c3);font:inherit;font-size:12px;line-height:18px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease}.cos-qr-pill:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:1px;color:var(--c2)}.cos-qr-dot{width:6px;height:6px;border-radius:999px;corner-shape:round;background:var(--cc);flex:none}.cos-qr-lb{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c2)}.cos-qr-sep{flex:none;opacity:.6}.cos-qr-act{flex:none;color:var(--c3);font-size:11.5px}.cos-qr-ch{display:inline-flex;align-items:center;justify-content:center;flex:none;color:var(--cc);transition:transform 140ms ease}.cos-qr-ch.is-o{transform:rotate(90deg)}.cos-qr-body{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;max-width:min(420px,100%);min-width:0;padding:6px 10px;border-left:1.5px solid var(--b3);border-radius:0 var(--rs) var(--rs) 0;background:var(--bg1);box-sizing:border-box}.cos-qr-raw{margin:0;min-width:0;flex:1 1 auto;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:1.5;color:var(--c2);white-space:pre-wrap;overflow-wrap:anywhere}.cos-qr-cp{flex:none;height:22px;padding:0 7px;border:.5px solid var(--b2);border-radius:var(--rx);background:transparent;color:var(--c3);font:inherit;font-size:11.5px;cursor:pointer}@media (hover:hover){.cos-qr-pill:hover{background:var(--hv);border-color:var(--b3);color:var(--c2)}.cos-qr-cp:hover{background:var(--hv);color:var(--c1)}}@media (max-width:480px){.cos-qr-pill{padding:4px 9px;font-size:11.5px}.cos-qr-body{width:100%}}@media (pointer:coarse){.cos-qr-pill{min-height:32px}.cos-qr-cp{min-height:28px}}.cos-ac-pr-box{display:flex;flex-direction:column;gap:6px;margin-top:6px;padding:8px 10px;border:.5px solid color-mix(in srgb,var(--wn) 42%,var(--b2));border-radius:var(--rs);background:color-mix(in srgb,var(--wn) 7%,var(--bg1))}.cos-ac-pr-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}.cos-ac-pr-code{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;color:var(--c1);padding:1px 6px;border-radius:var(--rx);background:var(--cf);border:.5px solid var(--b2);overflow-wrap:anywhere}.cos-ac-pr-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-ac-pr-hint{font-size:11.5px;line-height:1.45;color:var(--c2)}.cos-ac-pr-merge-btn{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.cos-ny-pr-box{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg1)}.cos-ny-pr-acts{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.cos-ny-pr-cfm{display:flex;flex-direction:column;gap:8px;padding:8px 10px;border:.5px solid color-mix(in srgb,var(--wn) 45%,var(--b2));border-radius:var(--rs);background:color-mix(in srgb,var(--wn) 6%,var(--cf))}.cos-ev-strip{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;margin-top:4px}.cos-ev-strip.is-row{padding:0 8px 6px 26px}.cos-ev-pill{display:inline-flex;align-items:center;min-width:0;max-width:100%;padding:2px 8px;border:.5px solid var(--b2);border-radius:999px;corner-shape:round;background:var(--bg1);color:var(--c2);font:inherit;font-size:11px;line-height:16px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ev-pill.is-ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 42%,transparent);color:var(--dsw-alias-state-success-primary)}.cos-ev-pill.is-warn{border-color:color-mix(in srgb,var(--wn) 48%,transparent);color:var(--wn)}.cos-ev-ths{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}.cos-ev-th{display:inline-flex;align-items:center;justify-content:center;width:36px;height:28px;padding:0;border:.5px solid var(--b2);border-radius:var(--dsw-radius-xs,4px);overflow:hidden;background:var(--bg1);cursor:pointer;flex:none}.cos-ev-th img{width:100%;height:100%;object-fit:cover;display:block}.cos-ev-th.is-broken{border-style:dashed;color:var(--c3)}.cos-ev-th-fb{font-size:11px;font-weight:600}.cos-ev-th-more{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 6px;border:.5px solid var(--b2);border-radius:var(--dsw-radius-xs,4px);background:var(--bg1);color:var(--c2);font:inherit;font-size:11px;font-variant-numeric:tabular-nums;cursor:pointer}.cos-ev-pill:focus-visible,.cos-ev-th:focus-visible,.cos-ev-th-more:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}@media (hover:hover){.cos-ev-pill:hover,.cos-ev-th-more:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--c1)}.cos-ev-th:hover{border-color:var(--dsw-alias-state-business-primary)}}.cos-rf{container-type:inline-size;box-sizing:border-box;display:flex;flex-direction:column;width:100%;max-width:100%;min-width:0;margin:8px 0 2px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg1);color:var(--c1);overflow:hidden}.cos-rf[data-status="failed"]{border-color:color-mix(in srgb,var(--er) 34%,var(--b2))}.cos-rf[data-status="blocked"],.cos-rf[data-cos-receipt-fence="invalid"]{border-color:color-mix(in srgb,var(--wn) 36%,var(--b2))}.cos-rf-stream{display:flex;align-items:center;gap:7px;min-height:32px;padding:5px 10px;font-size:12px;line-height:18px;color:var(--c3)}.cos-rf-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-width:0;min-height:32px;padding:5px 10px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;box-sizing:border-box;transition:background-color 120ms ease}div.cos-rf-bar{cursor:default}.cos-rf-bar:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-2px}.cos-rf-main{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;flex:1 1 auto;min-width:0}.cos-rf-lead{display:inline-flex;align-items:center;gap:6px;flex:none;min-width:0}.cos-rf-ic{display:inline-flex;align-items:center;justify-content:center;width:13px;height:13px;flex:none}.cos-rf-ic.is-done{color:var(--ok)}.cos-rf-ic.is-failed{color:var(--er)}.cos-rf-ic.is-blocked,.cos-rf-ic.is-warn{color:var(--wn)}.cos-rf-dot{width:7px;height:7px;border-radius:999px;corner-shape:round;flex:none}.cos-rf-dot.is-done{background:var(--ok)}.cos-rf-dot.is-review{background:var(--pr)}.cos-rf-dot.is-blocked,.cos-rf-dot.is-partial,.cos-rf-dot.is-warn{background:var(--wn)}.cos-rf-dot.is-failed{background:var(--er)}.cos-rf-k{font-size:12px;line-height:18px;color:var(--c3);white-space:nowrap}.cos-rf-sep{font-size:12px;color:var(--cc);flex:none}.cos-rf-st{font-size:12.5px;line-height:18px;font-weight:500;color:var(--c1);white-space:nowrap}.cos-rf-st.is-failed{color:var(--er)}.cos-rf-st.is-blocked,.cos-rf-st.is-warn{color:var(--wn)}.cos-rf-pills{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px;min-width:0}.cos-rf-pill{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;corner-shape:round;border:.5px solid var(--b1);background:var(--cf);color:var(--c2);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.cos-rf-pill.is-ok{border-color:color-mix(in srgb,var(--ok) 32%,transparent);background:color-mix(in srgb,var(--ok) 9%,transparent);color:var(--ok)}.cos-rf-pill.is-er{border-color:color-mix(in srgb,var(--er) 36%,transparent);background:color-mix(in srgb,var(--er) 10%,transparent);color:var(--er)}.cos-rf-pill.is-wn{border-color:color-mix(in srgb,var(--wn) 40%,transparent);background:color-mix(in srgb,var(--wn) 10%,transparent);color:var(--wn)}.cos-rf-ch{display:inline-flex;align-items:center;justify-content:center;flex:none;color:var(--c3);transition:transform 140ms ease}.cos-rf-ch.is-o{transform:rotate(90deg)}.cos-rf-body{display:flex;flex-direction:column;gap:9px;padding:10px 12px;border-top:.5px solid var(--b1);background:var(--cf);min-width:0}.cos-rf-sum{margin:0;font-size:12.5px;line-height:1.55;color:var(--c1);overflow-wrap:anywhere}.cos-rf-sec{display:flex;flex-direction:column;gap:5px;min-width:0}.cos-rf-kv{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;min-width:0}.cos-rf-lbl{display:inline-flex;align-items:center;gap:6px;font-size:11px;line-height:16px;font-weight:500;color:var(--c3);flex:none}.cos-rf-cnt{font-variant-numeric:tabular-nums;color:var(--cc)}.cos-rf-chks{display:flex;flex-direction:column;gap:4px;min-width:0}.cos-rf-chk{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 7px;min-width:0;font-size:12px;line-height:18px}.cos-rf-cst{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:17px;padding:0 5px;border-radius:var(--rx);font-size:10.5px;font-weight:600;line-height:1;flex:none}.cos-rf-cst.is-pass{background:color-mix(in srgb,var(--ok) 13%,transparent);color:var(--ok)}.cos-rf-cst.is-fail{background:color-mix(in srgb,var(--er) 13%,transparent);color:var(--er)}.cos-rf-cst.is-skip{background:var(--hv);color:var(--c3)}.cos-rf-cmd{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:1.45;color:var(--c1);overflow-wrap:anywhere}.cos-rf-cdet{font-size:11.5px;line-height:1.45;color:var(--c3);overflow-wrap:anywhere}.cos-rf-chips{display:flex;flex-wrap:wrap;gap:4px;min-width:0}.cos-rf-path,.cos-rf-ref,.cos-rf-sha{display:inline-flex;align-items:center;max-width:100%;padding:1px 6px;border-radius:var(--rx);border:.5px solid var(--b1);background:var(--bg1);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:18px;color:var(--c2);overflow-wrap:anywhere}.cos-rf-ref{color:var(--pr);border-color:color-mix(in srgb,var(--pr) 28%,var(--b1))}.cos-rf-sha{cursor:pointer;color:var(--c1);transition:background-color 120ms ease,border-color 120ms ease}.cos-rf-sha:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:1px}.cos-rf-txt{font-size:12px;line-height:1.5;color:var(--c2);overflow-wrap:anywhere}.cos-rf-ul{margin:0;padding-left:16px;display:flex;flex-direction:column;gap:3px;font-size:12px;line-height:1.5;color:var(--c2)}.cos-rf-ul li{overflow-wrap:anywhere}.cos-rf-next{font-size:12px;line-height:18px}.cos-rf-next.is-a{color:var(--pr);font-weight:500}.cos-rf-next.is-m{color:var(--c3)}.cos-rf-ft{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;padding-top:7px;border-top:.5px solid var(--b1)}.cos-rf-inv-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-rf-inv-h{font-size:12px;line-height:1.45;color:var(--c2)}.cos-rf-act{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border:.5px solid var(--b2);border-radius:var(--rx);background:transparent;color:var(--c3);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.cos-rf-act:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:1px;color:var(--c1)}.cos-rf-raw{margin:0;padding:8px 10px;max-height:220px;overflow:auto;border:.5px solid var(--b1);border-radius:var(--rx);background:var(--dsw-alias-markdown-code-block,var(--bg1));font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:1.5;color:var(--c2);white-space:pre-wrap;overflow-wrap:anywhere}@media (hover:hover){button.cos-rf-bar:hover{background:var(--hv)}.cos-rf-act:hover,.cos-rf-sha:hover{background:var(--hv);color:var(--c1);border-color:var(--b3)}}@container (max-width:460px){.cos-rf-bar{padding:6px 9px}.cos-rf-k,.cos-rf-sep{display:none}.cos-rf-body{padding:8px 10px}}@media (max-width:600px){.cos-rf-bar{padding:6px 9px}.cos-rf-body{padding:8px 10px}}@media (pointer:coarse){.cos-rf-bar{min-height:38px}.cos-rf-act{min-height:28px;padding:0 9px}.cos-rf-sha{min-height:26px}}@media (prefers-reduced-motion:reduce){.cos-rf-bar,.cos-rf-ch,.cos-rf-act,.cos-rf-sha{transition:none}}.cos-dc{container-type:inline-size;display:block;width:100%;min-width:0;box-sizing:border-box;margin:8px 0 0;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg1);color:var(--c1);overflow:hidden;white-space:normal;word-break:normal;text-align:left}.cos-dc[data-leading]{margin-top:0}.cos-dc[data-grant="edit_commit_push"]{border-color:color-mix(in srgb,var(--wn) 36%,var(--b2))}.cos-dc-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-width:0;min-height:32px;padding:5px 10px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;box-sizing:border-box;transition:background-color 120ms ease}.cos-dc-bar:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-2px}.cos-dc-main{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;flex:1 1 auto;min-width:0}.cos-dc-lead{display:inline-flex;align-items:center;gap:6px;flex:none;min-width:0}.cos-dc-ic{display:inline-flex;align-items:center;justify-content:center;width:13px;height:13px;flex:none;color:var(--pr)}.cos-dc-dot{width:7px;height:7px;border-radius:999px;corner-shape:round;flex:none;background:var(--pr)}.cos-dc-k{font-size:12px;line-height:18px;color:var(--c3);white-space:nowrap}.cos-dc-sep{font-size:12px;color:var(--cc);flex:none}.cos-dc-st{font-size:12.5px;line-height:18px;font-weight:500;color:var(--c1);white-space:nowrap}.cos-dc-pills{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px;min-width:0}.cos-dc-pill{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;corner-shape:round;border:.5px solid var(--b1);background:var(--cf);color:var(--c2);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.cos-dc-pill.is-pr{border-color:color-mix(in srgb,var(--pr) 34%,transparent);background:color-mix(in srgb,var(--pr) 9%,transparent);color:var(--pr)}.cos-dc-pill.is-wn{border-color:color-mix(in srgb,var(--wn) 40%,transparent);background:color-mix(in srgb,var(--wn) 10%,transparent);color:var(--wn)}.cos-dc-ch{display:inline-flex;align-items:center;justify-content:center;flex:none;color:var(--c3);transition:transform 140ms ease}.cos-dc-ch.is-o{transform:rotate(90deg)}.cos-dc-body{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-top:.5px solid var(--b1);background:var(--cf);min-width:0}.cos-dc-sec{display:flex;flex-direction:column;gap:5px;min-width:0}.cos-dc-sec-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.cos-dc-kv{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;min-width:0}.cos-dc-lbl{display:inline-flex;align-items:center;gap:6px;font-size:11px;line-height:16px;font-weight:500;color:var(--c3);flex:none}.cos-dc-cnt{font-variant-numeric:tabular-nums;color:var(--cc)}.cos-dc-meta{font-size:11.5px;line-height:18px;color:var(--c3);font-variant-numeric:tabular-nums}.cos-dc-chips{display:flex;flex-wrap:wrap;align-items:center;gap:4px;min-width:0}.cos-dc-path,.cos-dc-ref,.cos-dc-code-btn,.cos-dc-link{display:inline-flex;align-items:center;max-width:100%;padding:1px 6px;border-radius:var(--rx);border:.5px solid var(--b1);background:var(--bg1);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:18px;color:var(--c2);overflow-wrap:anywhere}.cos-dc-link{font-family:inherit;font-weight:500;color:var(--pr);border-color:color-mix(in srgb,var(--pr) 28%,var(--b1));cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}.cos-dc-code-btn{cursor:pointer;color:var(--c1);transition:background-color 120ms ease,border-color 120ms ease}.cos-dc-ref{color:var(--pr);border-color:color-mix(in srgb,var(--pr) 28%,var(--b1))}.cos-dc-cap{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:var(--rx);border:.5px solid var(--b1);background:var(--bg1);color:var(--c2);font-size:11px;line-height:16px}.cos-dc-txt{font-size:12px;line-height:1.5;color:var(--c2);overflow-wrap:anywhere}.cos-dc-notes{display:flex;flex-direction:column;gap:3px;min-width:0}.cos-dc-note{display:block;width:100%;padding:3px 7px;border:.5px solid var(--b1);border-radius:var(--rx);background:var(--bg1);color:var(--c2);font:inherit;font-size:11.5px;line-height:1.45;text-align:left;cursor:pointer;overflow-wrap:anywhere;box-sizing:border-box;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}.cos-dc-ft{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;padding-top:7px;border-top:.5px solid var(--b1)}.cos-dc-act{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border:.5px solid var(--b2);border-radius:var(--rx);background:transparent;color:var(--c3);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.cos-dc-act:focus-visible,.cos-dc-link:focus-visible,.cos-dc-code-btn:focus-visible,.cos-dc-note:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:1px;color:var(--c1)}.cos-dc-raw{display:block;margin:0;padding:8px 10px;max-height:220px;overflow:auto;border:.5px solid var(--b1);border-radius:var(--rx);background:var(--dsw-alias-markdown-code-block,var(--bg1));font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:1.5;color:var(--c2);white-space:pre-wrap;overflow-wrap:anywhere}@media (hover:hover){button.cos-dc-bar:hover{background:var(--hv)}.cos-dc-act:hover,.cos-dc-code-btn:hover,.cos-dc-link:hover,.cos-dc-note:hover{background:var(--hv);color:var(--c1);border-color:var(--b3)}}@container (max-width:380px){.cos-dc-bar{padding:6px 9px}.cos-dc-k,.cos-dc-sep{display:none}.cos-dc-body{padding:8px 10px}}@media (max-width:600px){.cos-dc-bar{padding:6px 9px}.cos-dc-body{padding:8px 10px}}@media (pointer:coarse){.cos-dc-bar{min-height:38px}.cos-dc-act{min-height:28px;padding:0 9px}.cos-dc-code-btn,.cos-dc-link{min-height:26px}}@media (prefers-reduced-motion:reduce){.cos-dc-bar,.cos-dc-ch,.cos-dc-act,.cos-dc-code-btn,.cos-dc-link,.cos-dc-note{transition:none}}`,
      },
    },
  }),
})
