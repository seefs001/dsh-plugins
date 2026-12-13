window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  chunk: 'client.chat.js',
  factory(require) {
    const React = require('react')
    const {
      Button, InspectButton, Menu, StateDot, Tag, TextShimmer,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconCodeOutlineRegular,
      IconPauseOutlineRegular, IconPlayOutlineRegular, IconPlusOutlineRegular,
      IconRightUpOutlineRegular, IconSparkleRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const CHAT_NS = 'chief-of-staff-chat'
    const IconArrowLeft = ({ size = 14 }) => h('svg', {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.9,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    },
    h('line', { x1: 19, y1: 12, x2: 5, y2: 12 }),
    h('polyline', { points: '12 19 5 12 12 5' }))
    const EMPTY_ARR = Object.freeze([])
    const COS_SOURCE_KINDS = new Set([
      'chief-of-staff',
      'chief-of-staff-auto-relay',
      'chief-of-staff-reply-only',
    ])
    const RECEIPT_TOOLS = new Set([
      'cos_dispatch',
      'cos_steer',
      'cos_memorial',
      'cos_shift',
      'board_write',
    ])
    const BOARD_MUTATING_ACTIONS = new Set([
      'create',
      'bulk_create',
      'update',
      'move',
      'bulk_update',
      'delete',
      'add_subtask',
      'run_routine',
    ])
    const COS_ACTION_OPS = new Set([
      'dispatch',
      'mark_done',
      'set_stage',
      'steer',
      'shift',
      'run_routine',
      'open_memorial',
      'upsert_schedule',
      'toggle_schedule',
      'upsert_loop',
      'toggle_loop',
      'delete_loop',
    ])
    const MAX_ACTION_ITEMS = 8
    const MAX_SUBCALL_DEPTH = 16
    const normalizeSteerBehavior = raw => {
      const v = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
      if (v === 'interrupt' || v === 'steer' || v === 'followup') return v
      return 'followup'
    }

    const CHAT_COPY = {
      en: {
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
        rc_dispatch: 'Dispatched',
        rc_steer: 'Steered',
        rc_steer_interrupt: 'Interrupted',
        rc_steer_steer: 'Steered',
        rcSteerPureAbort: 'Active turn stopped',
        rcSteerAlreadyIdle: 'Already idle',
        rc_memorial: 'Memorial',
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
        tvTask: 'Task',
        tvProj: 'Project / Desk',
        tvCwd: 'Directory',
        tvWorker: 'Worker Session',
        tvWatch: 'Watch',
        tvWt: 'Worktree',
        tvBrief: 'Brief',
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
        tvMemId: 'Memorial ID',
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
        acItems: '{n} actions',
        acProg: '{done}/{total}',
        acOp_dispatch: 'Dispatch',
        acOp_mark_done: 'Mark Done',
        acOp_set_stage: 'Set Stage',
        acOp_steer: 'Steer',
        acOp_steer_followup: 'Queue',
        acOp_steer_steer: 'Steer',
        acOp_steer_interrupt: 'Interrupt',
        acSteerPureAbort: 'Stop active turn only',
        acOp_shift: 'Shift',
        acOp_run_routine: 'Routine',
        acOp_open_memorial: 'Memorial',
        acOp_upsert_schedule: 'Schedule',
        acOp_toggle_schedule: 'Toggle Schedule',
        acOp_upsert_loop: 'Loop',
        acOp_toggle_loop: 'Toggle Loop',
        acOp_delete_loop: 'Delete Loop',
        acLoopReport: 'Report Only',
        acLoopL2: 'L2 Auto',
        acSchPause: 'Pause',
        acSchResume: 'Resume',
        acRunOne: 'Run',
        acRetry: 'Retry',
        acDismiss: 'Not now',
        acExecOne: 'Execute',
        acExecAll: 'Execute All',
        acRunRem: 'Run remaining ({n})',
        acWorking: 'Working…',
        acRunningProg: 'Running {done}/{total}',
        acRunningBtn: 'Running ({done}/{total})…',
        acQueued: 'Queued',
        acPreparing: 'Preparing proposal…',
        acParsed: '{n} actions parsed',
        acStreamHint: 'Ready to execute once finished',
        acScope: 'Runs directly on this desk without waiting for the model',
        acDismissed: 'Dismissed',
        acDone: 'All actions completed',
        acPartial: 'Completed {done} of {total} actions',
        acFailed: 'Execution failed',
        acErrTransport: 'Connection interrupted. Refresh to check the latest status.',
        acErrReadOnly: 'Blocked while session sandbox is read-only.',
        acErrUnavailable: 'This action is no longer available.',
        acErrNotRoot: 'Only an active top-level session can run this action.',
        acErrAccess: 'Owner access is required to run this action.',
        gSw: 'Switch Desk',
        gCur: 'Current Desk',
        gMng: 'Manage',
        shiftTip: 'Start a clean chat for "{name}" and hand over active tasks',
        bkLbl: 'Back to {name}',
        bkTip: 'Return to Chief of Staff desk: {name}',
      },
      zh: {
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
        rc_dispatch: '已派发',
        rc_steer: '已跟进',
        rc_steer_interrupt: '已中断',
        rc_steer_steer: '已转向',
        rcSteerPureAbort: '仅中止当前回合',
        rcSteerAlreadyIdle: '已处于空闲',
        rc_memorial: '已建奏折',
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
        tvTask: '任务',
        tvProj: '项目 / 席位',
        tvCwd: '工作目录',
        tvWorker: 'Worker 会话',
        tvWatch: '关注策略',
        tvWt: '工作树',
        tvBrief: '派发简报',
        tvTarget: '目标会话',
        tvBehavior: '模式',
        tvBh_followup: '排队',
        tvBh_steer: '转向',
        tvBh_interrupt: '立即中断',
        tvAbortState: '中止结果',
        tvAbortCancelled: '已中止当前回合',
        tvAbortIdle: '已处于空闲',
        tvMsg: '跟进指令',
        tvTitle: '奏折标题',
        tvMemId: '奏折 ID',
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
        acItems: '{n} 项操作',
        acProg: '{done}/{total}',
        acOp_dispatch: '派发',
        acOp_mark_done: '标完成',
        acOp_set_stage: '改阶段',
        acOp_steer: '跟进',
        acOp_steer_followup: '排队',
        acOp_steer_steer: '转向',
        acOp_steer_interrupt: '立即中断',
        acSteerPureAbort: '仅中止当前回合',
        acOp_shift: '换班',
        acOp_run_routine: '巡检',
        acOp_open_memorial: '奏折',
        acOp_upsert_schedule: '定时任务',
        acOp_toggle_schedule: '启停日程',
        acOp_upsert_loop: '定时循环',
        acOp_toggle_loop: '启停循环',
        acOp_delete_loop: '删除循环',
        acLoopReport: '只读分诊',
        acLoopL2: 'L2 自动',
        acSchPause: '暂停',
        acSchResume: '启用',
        acRunOne: '执行',
        acRetry: '重试',
        acDismiss: '暂不',
        acExecOne: '一键执行',
        acExecAll: '全部执行',
        acRunRem: '继续执行 ({n})',
        acWorking: '执行中…',
        acRunningProg: '执行中 {done}/{total}',
        acRunningBtn: '执行中 ({done}/{total})…',
        acQueued: '排队中',
        acPreparing: '正在整理提案…',
        acParsed: '已解析 {n} 项',
        acStreamHint: '生成完成后即可一键执行',
        acScope: '直接作用于当前席位，无需等待模型回复',
        acDismissed: '已暂不执行',
        acDone: '已全部执行完成',
        acPartial: '已完成 {done}/{total} 项',
        acFailed: '执行失败',
        acErrTransport: '连接中断，请刷新查看最新状态。',
        acErrReadOnly: '当前会话处于只读沙箱模式，无法执行。',
        acErrUnavailable: '该操作当前不可用或已失效。',
        acErrNotRoot: '仅活跃主会话支持执行该卡片。',
        acErrAccess: '需要所有者权限才能执行该操作。',
        gSw: '切换席位',
        gCur: '当前席位',
        gMng: '席位管理',
        shiftTip: '为「{name}」开启新会话并交接在途任务',
        bkLbl: '返回 {name}',
        bkTip: '返回总控席位：{name}',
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
      const settled = block?.kind === 'tool-result'
      const raw = settled ? (block.call?.argsRaw ?? block.args?.raw) : (block?.argsRaw ?? block?.args?.raw)
      if (typeof raw === 'string' && raw.trim()) {
        try {
          const parsed = JSON.parse(raw)
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
        } catch {}
      }
      if (block?.args && typeof block.args.parsed === 'function') {
        try {
          const parsed = block.args.parsed()
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
        } catch {}
      }
      return {}
    }

    const looksLikeIdent = s => typeof s === 'string' && /^[A-Z][A-Z0-9]{1,8}-\d+$/.test(s.trim())

    function collectTurnCosReceipts(snapshot, turn, isCosSession = false, extractToolTextFn = null) {
      const turnNum = typeof turn === 'number' ? turn : turn?.turn
      if (!snapshot || typeof turnNum !== 'number') return EMPTY_ARR
      const keys = snapshot.locations?.getTurn?.(turnNum)
      if (!Array.isArray(keys) || keys.length === 0) return EMPTY_ARR

      const seenCallIds = new Set()
      const rawList = []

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
          const errMsg = isError
            ? cleanStr(payload?.message || payload?.error || block.error?.reason || text.split('\n')[0] || '', 160)
            : ''

          if (tool === 'board_write') {
            const action = typeof args.action === 'string' ? args.action.trim() : ''
            if (BOARD_MUTATING_ACTIONS.has(action)) {
              const taskObj = payload?.result?.task ?? payload?.task ?? null
              const taskId = String(taskObj?.id || payload?.taskId || args.taskId || '')
              const identifier = String(taskObj?.identifier || payload?.identifier || args.identifier || (looksLikeIdent(args.taskId) ? args.taskId : ''))
              const title = String(taskObj?.title || payload?.title || args.title || '')
              const stage = String(taskObj?.stage || payload?.stage || args.stage || '')
              if (taskId || identifier || title || errMsg) {
                rawList.push({
                  key: callId || `board:${taskId || identifier}:${action}`,
                  dedupeKey: taskId || identifier ? `board:${taskId || identifier}:${action}` : '',
                  kind: 'board',
                  status,
                  callId,
                  deskId: '',
                  taskId,
                  identifier,
                  title,
                  sessionId: '',
                  memId: '',
                  stage,
                  action,
                  detail: errMsg || stage || action,
                  error: errMsg,
                })
              }
            }
          } else if (tool === 'cos_dispatch') {
            const taskId = String(payload?.taskId || args.taskId || '')
            const identifier = String(payload?.identifier || args.identifier || (looksLikeIdent(args.taskId) ? args.taskId : ''))
            const title = String(payload?.title || args.title || '')
            const targetSid = String(payload?.sessionId || '')
            if (status !== 'stopped' && (taskId || identifier || title || targetSid || errMsg)) {
              rawList.push({
                key: callId || `dispatch:${targetSid || taskId || identifier}`,
                dedupeKey: targetSid || taskId || identifier ? `dispatch:${targetSid || taskId || identifier}` : '',
                kind: 'dispatch',
                status,
                callId,
                deskId: String(payload?.deskId || args.deskId || ''),
                taskId,
                identifier,
                title,
                sessionId: targetSid,
                memId: '',
                stage: '',
                action: 'dispatch',
                detail: errMsg || cleanStr(args.brief || args.prompt || payload?.cwd || '', 120),
                error: errMsg,
              })
            }
          } else if (tool === 'cos_steer') {
            const targetSid = String(payload?.sessionId || args.sessionId || '')
            const taskId = String(payload?.taskId || args.taskId || '')
            const identifier = String(payload?.identifier || args.identifier || (looksLikeIdent(args.taskId) ? args.taskId : ''))
            const behavior = normalizeSteerBehavior(payload?.behavior ?? args.behavior)
            const alreadyIdle = payload?.alreadyIdle === true
            if (status !== 'stopped' && (targetSid || taskId || identifier || errMsg)) {
              rawList.push({
                key: callId || `steer:${targetSid || taskId}`,
                dedupeKey: targetSid || taskId ? `steer:${targetSid || taskId}:${behavior}:${cleanStr(args.message || '', 40)}` : '',
                kind: 'steer',
                status,
                callId,
                deskId: String(payload?.deskId || ''),
                taskId,
                identifier,
                title: String(payload?.title || ''),
                sessionId: targetSid,
                memId: '',
                stage: '',
                action: 'steer',
                behavior,
                alreadyIdle,
                detail: errMsg || cleanStr(args.message || '', 120),
                error: errMsg,
              })
            }
          } else if (tool === 'cos_memorial') {
            const memId = String(payload?.memId || '')
            const title = String(args.title || '')
            const linkedTask = String(payload?.linkedTask || args.taskId || '')
            if (status !== 'stopped' && (memId || title || errMsg)) {
              rawList.push({
                key: callId || `memorial:${memId || title}`,
                dedupeKey: memId ? `memorial:${memId}` : '',
                kind: 'memorial',
                status,
                callId,
                deskId: String(payload?.deskId || ''),
                taskId: linkedTask,
                identifier: looksLikeIdent(linkedTask) ? linkedTask : '',
                title,
                sessionId: '',
                memId,
                stage: '',
                action: 'memorial',
                detail: errMsg || cleanStr(args.summary || '', 120),
                error: errMsg,
              })
            }
          } else if (tool === 'cos_shift') {
            const newSid = String(payload?.sessionId || '')
            if (status !== 'stopped' && (newSid || status === 'running' || errMsg)) {
              rawList.push({
                key: callId || `shift:${newSid || 'pending'}`,
                dedupeKey: newSid ? `shift:${newSid}` : '',
                kind: 'shift',
                status,
                callId,
                deskId: String(payload?.deskId || payload?.desk?.id || ''),
                taskId: '',
                identifier: '',
                title: String(payload?.desk?.name || payload?.deskId || ''),
                sessionId: newSid,
                memId: '',
                stage: '',
                action: 'shift',
                detail: errMsg || cleanStr(args.handoffNote || '', 120),
                error: errMsg,
              })
            }
          }
        }

        if (Array.isArray(block.subCalls)) {
          for (const child of block.subCalls) visit(child, depth + 1)
        }
      }

      for (const nodeKey of keys) {
        const node = snapshot.nodes?.get?.(nodeKey)
        if (node?.kind === 'tool-call' && node.data?.root) {
          visit(node.data.root, 0)
        }
      }

      if (rawList.length === 0) return EMPTY_ARR
      const deduped = []
      const idxByDedupe = new Map()
      for (const item of rawList) {
        if (item.dedupeKey && idxByDedupe.has(item.dedupeKey)) {
          const prevIdx = idxByDedupe.get(item.dedupeKey)
          if (deduped[prevIdx].status !== 'ok' || item.status === 'ok') {
            deduped[prevIdx] = item
          }
        } else {
          if (item.dedupeKey) idxByDedupe.set(item.dedupeKey, deduped.length)
          deduped.push(item)
        }
      }
      return deduped
    }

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
        const base = { id, op, label }
        if (op === 'dispatch') {
          const taskId = cleanRawStr(item.taskId, 128)
          const identifier = cleanRawStr(item.identifier, 64)
          const title = cleanRawStr(item.title, 200)
          if (!taskId && !identifier && !title) return null
          actions.push({
            ...base,
            taskId,
            identifier,
            title,
            description: cleanRawStr(item.description, 4000),
            projectId: cleanRawStr(item.projectId ?? item.project, 128),
            brief: cleanRawStr(item.brief ?? item.prompt, 4000),
            ...(typeof item.useWorktree === 'boolean' ? { useWorktree: item.useWorktree } : {}),
            branchName: cleanRawStr(item.branchName, 128),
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
          actions.push({ ...base, handoffNote: cleanRawStr(item.handoffNote, 400) })
        } else if (op === 'run_routine') {
          const routineId = cleanRawStr(item.routineId, 128)
          if (!routineId) return null
          actions.push({ ...base, routineId })
        } else if (op === 'open_memorial') {
          const memId = cleanRawStr(item.memId, 128)
          if (!memId) return null
          actions.push({ ...base, memId })
        } else if (op === 'upsert_schedule') {
          const scheduleId = cleanRawStr(item.scheduleId, 128)
          const key = cleanRawStr(item.key ?? item.scheduleKey, 64)
          const title = cleanRawStr(item.title, 120)
          const cron = cleanRawStr(item.cron, 120)
          const prompt = cleanRawStr(item.prompt, 4000)
          if (!scheduleId && !key && !title) return null
          actions.push({
            ...base,
            scheduleId,
            key,
            title,
            cron,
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
          const mode = cleanRawStr(item.mode, 32)
          if (!loopId && !name) return null
          actions.push({
            ...base,
            loopId,
            name,
            cron,
            mode,
            ...(typeof item.enabled === 'boolean' ? { enabled: item.enabled } : {}),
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
        }
      }
      return { deskId, actions }
    }

    const STREAM_ACTION_FIELDS = new Set([
      'id', 'op', 'label', 'taskId', 'identifier', 'title', 'name', 'stage', 'statusId',
      'sessionId', 'routineId', 'memId', 'scheduleId', 'key', 'scheduleKey', 'loopId', 'mode',
      'cron', 'branchName', 'brief', 'prompt', 'message', 'behavior', 'handoffNote',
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
      const item = {
        id: cleanRawStr(raw.id, 64),
        op: cleanRawStr(raw.op, 32),
        label: cleanRawStr(raw.label, 120),
        taskId: cleanRawStr(raw.taskId, 128),
        identifier: cleanRawStr(raw.identifier, 64),
        title: cleanRawStr(raw.title, 200),
        stage: cleanRawStr(raw.stage, 64),
        statusId: cleanRawStr(raw.statusId, 128),
        sessionId: cleanRawStr(raw.sessionId, 128),
        routineId: cleanRawStr(raw.routineId, 128),
        memId: cleanRawStr(raw.memId, 128),
        scheduleId: cleanRawStr(raw.scheduleId, 128),
        key: cleanRawStr(raw.key ?? raw.scheduleKey, 64),
        loopId: cleanRawStr(raw.loopId, 48),
        name: cleanRawStr(raw.name, 80),
        mode: cleanRawStr(raw.mode, 32),
        cron: cleanRawStr(raw.cron, 120),
        branchName: cleanRawStr(raw.branchName, 128),
        ...(typeof raw.active === 'boolean' ? { active: raw.active } : {}),
        ...(typeof raw.enabled === 'boolean' ? { enabled: raw.enabled } : {}),
        brief: cleanRawStr(raw.brief ?? raw.prompt, 300),
        message: cleanRawStr(raw.message, 300),
        behavior: normalizeSteerBehavior(raw.behavior),
        handoffNote: cleanRawStr(raw.handoffNote, 300),
        partial: Boolean(partial),
      }
      const hasAny = Boolean(
        item.op || item.label || item.title || item.name || item.identifier
        || item.taskId || item.sessionId || item.routineId || item.memId || item.scheduleId || item.key || item.loopId,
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
                if (STREAM_ACTION_FIELDS.has(str.value)) out[str.value] = val.value
                i = val.end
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
      return list.map(r => `${r.key}|${r.kind}|${r.status}|${r.sessionId}|${r.taskId}|${r.identifier}|${r.memId}|${r.title}|${r.detail}|${r.error}`).join('\n')
    }

    function createChatViews(api) {
      const {
        t, tf, trLookup, stageLabel, reviewDetail, deskAlertStats, deskBoardTarget,
        extractToolText, wrapTip, colorDot, isFn, isComp, isStr,
        IconCompass, IconShift, IconBoardMini,
        useLocaleRev, useSlice, useRowContextMenu,
        findViewBySession, findViewById,
        refresh, openSession, navigatePanel, openBoard, openBoardTask, openBoardRoutine, openDeskPanel,
        openDeskChat, triggerShift, togglePauseDesk, runTaskAction, registerChatLocale, bindChatLocale,
      } = api

      registerChatLocale(CHAT_NS, CHAT_COPY)
      const ct = bindChatLocale(CHAT_NS)

      const mkLinkBtn = (label, onClick) => h('button', {
        type: 'button',
        className: 'cos-ch-lk',
        onClick: e => { e.stopPropagation(); onClick() },
      }, label, isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 12 }) : null)

      const renderShimmer = (text, className) => (isComp(TextShimmer)
        ? h(TextShimmer, { active: true, className }, text)
        : h('span', { className }, text))

      const formatActionOpLabel = it => {
        if (it.op === 'steer') {
          const bh = normalizeSteerBehavior(it.behavior)
          return ct(`acOp_steer_${bh}`)
        }
        return COS_ACTION_OPS.has(it.op) ? ct(`acOp_${it.op}`) : (it.op || '…')
      }

      const formatActionLabel = (it, tr, deskName, deskId) => {
        if (it.label) return it.label
        if (it.op === 'dispatch') return [it.identifier || it.taskId, it.title].filter(Boolean).join(' · ') || ct('acOp_dispatch')
        if (it.op === 'mark_done') return it.identifier || it.taskId || ct('acOp_mark_done')
        if (it.op === 'set_stage') {
          const targetStage = stageLabel(tr, it.stage) || it.stage || it.statusId
          return targetStage ? `${it.identifier || it.taskId} → ${targetStage}` : (it.identifier || it.taskId || ct('acOp_set_stage'))
        }
        if (it.op === 'steer') {
          return it.identifier || it.taskId || (it.sessionId ? shortSid(it.sessionId) : formatActionOpLabel(it))
        }
        if (it.op === 'shift') return deskName || deskId || ct('acOp_shift')
        if (it.op === 'run_routine') return it.routineId || ct('acOp_run_routine')
        if (it.op === 'open_memorial') return it.memId || ct('acOp_open_memorial')
        if (it.op === 'upsert_schedule') return it.title || it.key || it.scheduleId || ct('acOp_upsert_schedule')
        if (it.op === 'toggle_schedule') return it.key || it.scheduleId || ct('acOp_toggle_schedule')
        if (it.op === 'upsert_loop') return it.name || it.title || it.loopId || ct('acOp_upsert_loop')
        if (it.op === 'toggle_loop') return it.loopId || ct('acOp_toggle_loop')
        if (it.op === 'delete_loop') return it.loopId || ct('acOp_delete_loop')
        return it.title || it.identifier || it.taskId || it.op || '…'
      }

      const formatActionDetail = (it, tr) => {
        if (it.op === 'dispatch') {
          const parts = []
          if (it.label && (it.identifier || it.taskId)) parts.push(it.identifier || it.taskId)
          if (it.useWorktree) parts.push(it.branchName ? `worktree:${it.branchName}` : 'worktree')
          if (it.brief) parts.push(cleanStr(it.brief, 110))
          return parts.join(' · ')
        }
        if (it.op === 'set_stage' && it.label) return [it.identifier || it.taskId, stageLabel(tr, it.stage) || it.stage || it.statusId].filter(Boolean).join(' → ')
        if (it.op === 'mark_done' && it.label) return it.identifier || it.taskId
        if (it.op === 'steer') {
          const bh = normalizeSteerBehavior(it.behavior)
          const msgText = cleanStr(it.message, 110)
          if (msgText) return msgText
          if (bh === 'interrupt') return ct('acSteerPureAbort')
          return ''
        }
        if (it.op === 'shift') return cleanStr(it.handoffNote || '', 110)
        if (it.op === 'run_routine' && it.label) return it.routineId
        if (it.op === 'open_memorial' && it.label) return it.memId
        if (it.op === 'upsert_schedule') return [it.key, it.cron].filter(Boolean).join(' · ')
        if (it.op === 'toggle_schedule') {
          const stateTxt = typeof it.active === 'boolean' ? ct(it.active ? 'acSchResume' : 'acSchPause') : ''
          return [stateTxt, it.scheduleId].filter(Boolean).join(' · ')
        }
        if (it.op === 'upsert_loop') {
          const modeTxt = it.mode === 'autonomy_l2' ? ct('acLoopL2') : (it.mode ? ct('acLoopReport') : '')
          const projTxt = Array.isArray(it.allowedProjects) && it.allowedProjects.length > 0 ? it.allowedProjects.join(', ') : ''
          return [modeTxt, it.cron, projTxt].filter(Boolean).join(' · ')
        }
        if (it.op === 'toggle_loop') {
          return typeof it.enabled === 'boolean' ? ct(it.enabled ? 'acSchResume' : 'acSchPause') : ''
        }
        if (it.op === 'delete_loop' && it.label) return it.loopId
        return ''
      }

      function ContextNoticeRow({ role, node, defaultModel, disclosure, inBatch, sessionId, renderFactorySlot, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const payload = node?.source ? node : node?.data
        const notice = React.useMemo(() => parseCosContextNotice(payload), [payload])
        const deskCtx = useSlice(s => ({
          name: notice?.deskId ? (findViewById(s, notice.deskId)?.desk?.name || '') : '',
          fromId: notice?.deskId || findViewBySession(s, sessionId)?.desk?.id || '',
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

        let summary = ''
        if (items.length === 1) {
          const only = items[0]
          summary = only.identifier && only.title && only.title !== only.identifier
            ? `${only.identifier} · ${only.title}`
            : (only.title || only.identifier)
        } else if (items.length > 1) {
          const refs = [...new Set(items.map(it => it.identifier || cleanStr(it.title, 24)).filter(Boolean))].slice(0, 3)
          if (statusKind === 'attn' || statusKind === 'count') {
            summary = refs.join('、') || (urgentCount > 0 ? tf(ct, 'ntCount', { n: items.length }) : '')
          } else {
            const head = tf(ct, 'ntCount', { n: items.length })
            summary = refs.length > 0 ? `${head} · ${refs.join('、')}` : head
          }
        } else if (notice.handoffNote) {
          summary = cleanStr(notice.handoffNote, 90)
        } else if (notice.allClear) {
          summary = ct('ntClear')
        } else if (notice.scopedProjects) {
          summary = cleanStr(notice.scopedProjects, 80)
        } else {
          summary = notice.sourceSummary || ct('ntEmpty')
        }

        const openNoticeItem = it => {
          if (it.kind === 'loop_playbook' && it.playbookPath) openDeskPanel(notice.deskId || fromDeskId || null, null, 'wiki', it.playbookPath)
          else if (it.sessionId) openSession(it.sessionId, fromDeskId)
          else if (it.kind === 'routine_due' && it.identifier) openBoardRoutine({ routineId: it.identifier }, sessionId)
          else if (it.identifier) openBoardTask({ identifier: it.identifier }, sessionId)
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
          } else if (only.identifier) {
            quickAction = { id: 'cos-task', label: ct('ntOpenTask'), icon: 'goal', onClick: () => openBoardTask({ identifier: only.identifier }, sessionId) }
          }
        } else if (notice.kind === 'shift_handoff' && notice.wikiIndex) {
          quickAction = {
            id: 'cos-wiki',
            label: tr('opWk'),
            icon: 'instructions',
            onClick: () => openDeskPanel(notice.deskId || null, null, 'wiki', 'index.md'),
          }
        }

        const formatItemDetail = it => {
          if (!it.detail) return ''
          if (it.kind === 'loop_playbook') return it.detail === 'autonomy_l2' ? ct('ntLoopL2') : ct('ntLoopReport')
          if (it.kind === 'needs_attention') return trLookup(tr, 'rs_', it.detail) || tr('attn')
          if (it.kind === 'running') return tr('run')
          if (it.kind === 'ready') return tr('stRd')
          if (it.kind === 'routine_due') return tr('kd_routine_due')
          if (it.kind === 'retro_candidate') return trLookup(tr, 'rr_', it.detail) || tr('rTag')
          return stageLabel(tr, it.detail) || trLookup(tr, 'kd_', it.detail) || it.detail
        }

        const mdLines = []
        if (notice.handoffNote) mdLines.push(`${ct('ntNote')}: ${notice.handoffNote}`)
        if (notice.scopedProjects) mdLines.push(`${ct('ntProj')}: ${notice.scopedProjects}`)
        for (const it of items) {
          const det = formatItemDetail(it)
          const head = it.identifier && it.title && it.title !== it.identifier ? `${it.identifier} ${it.title}` : (it.title || it.identifier)
          mdLines.push(`- ${head}${det ? ` (${det})` : ''}`)
        }
        if (mdLines.length === 0) mdLines.push(notice.allClear ? ct('ntClear') : (notice.sourceSummary || ct('ntEmpty')))
        if (notice.wikiIndex) mdLines.push(`${ct('ntWiki')}: ${notice.wikiIndex}`)
        const markdown = mdLines.join('\n')

        const body = h('div', { className: 'cos-cn-b', 'data-cos-notice': notice.kind },
          notice.handoffNote ? h('div', { className: 'cos-cn-meta' },
            h('span', { className: 'cos-cn-mk' }, ct('ntNote')),
            h('span', { className: 'cos-cn-mv' }, notice.handoffNote)) : null,
          notice.scopedProjects ? h('div', { className: 'cos-cn-meta' },
            h('span', { className: 'cos-cn-mk' }, ct('ntProj')),
            h('span', { className: 'cos-cn-mv' }, notice.scopedProjects)) : null,
          items.length > 0 ? h('div', { className: 'cos-cn-ls' }, items.map((it, idx) => {
            const det = formatItemDetail(it)
            const clickable = Boolean(it.sessionId || it.identifier || notice.deskId)
            const rowInner = h(React.Fragment, null,
              h(StateDot, { state: it.status, size: 9 }),
              it.identifier ? h('span', { className: 'cos-cn-id' }, it.identifier) : null,
              h('span', { className: 'cos-cn-tx' }, it.title),
              det ? h('span', { className: 'cos-cn-dt' }, det) : null,
              clickable && isComp(IconRightUpOutlineRegular) ? h('span', { className: 'cos-cn-go', 'aria-hidden': true }, h(IconRightUpOutlineRegular, { size: 12 })) : null)
            return clickable
              ? h('button', { key: `${it.identifier || idx}:${idx}`, type: 'button', className: 'cos-cn-row is-lk', onClick: () => openNoticeItem(it) }, rowInner)
              : h('div', { key: `${it.identifier || idx}:${idx}`, className: 'cos-cn-row' }, rowInner)
          })) : (!notice.handoffNote && !notice.scopedProjects ? h('div', { className: 'cos-cn-emp' }, notice.allClear ? ct('ntClear') : (notice.sourceSummary || ct('ntEmpty'))) : null),
          notice.wikiIndex ? h('div', { className: 'cos-cn-meta' },
            h('span', { className: 'cos-cn-mk' }, ct('ntWiki')),
            h('button', {
              type: 'button',
              className: 'cos-cn-wlk',
              onClick: () => openDeskPanel(notice.deskId || null, null, 'wiki', 'index.md'),
            }, notice.wikiIndex)) : null)

        const hoverPreview = items.length > 0 || notice.handoffNote || notice.scopedProjects
          ? h('div', { className: 'cos-cn-hv' },
            notice.handoffNote ? h('div', { className: 'cos-cn-hvm' }, `${ct('ntNote')}: ${notice.handoffNote}`) : null,
            notice.scopedProjects && !notice.handoffNote ? h('div', { className: 'cos-cn-hvm' }, `${ct('ntProj')}: ${notice.scopedProjects}`) : null,
            items.length > 0 ? h('ul', { className: 'cos-cn-hvl' }, items.slice(0, 6).map((it, idx) => {
              const det = formatItemDetail(it)
              return h('li', { key: `${it.identifier || idx}:${idx}`, className: 'cos-cn-hvr' },
                h(StateDot, { state: it.status, size: 7 }),
                it.identifier ? h('span', { className: 'cos-cn-id' }, it.identifier) : null,
                h('span', { className: 'cos-cn-tx' }, it.title),
                det ? h('span', { className: 'cos-cn-dt' }, det) : null)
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

      function TurnReceiptCard({ turn, sessionId, useChat, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const storeSlice = useSlice(s => {
          const view = findViewBySession(s, sessionId)
          return {
            isCos: Boolean(view),
            desk: view?.desk ?? null,
            desks: s.desks,
            busy: s.busy,
            defaultDeskId: s.defaultDeskId,
            allBoardStages: s.allBoardStages,
          }
        })

        const liveIdx = React.useMemo(() => {
          const bySession = new Map()
          const byTask = new Map()
          const byIdent = new Map()
          const addRow = (row, bucket, deskId) => {
            if (!row || typeof row !== 'object') return
            const enriched = { ...row, bucket, deskId: row.deskId || deskId }
            if (row.sessionId && !bySession.has(row.sessionId)) bySession.set(row.sessionId, enriched)
            if (row.taskId && !byTask.has(row.taskId)) byTask.set(row.taskId, enriched)
            if (row.identifier) {
              const lower = row.identifier.toLowerCase()
              if (!byIdent.has(lower)) byIdent.set(lower, enriched)
            }
          }
          for (const view of storeSlice.desks ?? []) {
            const did = view?.desk?.id || ''
            const b = view?.buckets
            if (!b) continue
            for (const r of b.needsAttention ?? []) addRow(r, 'needsAttention', did)
            for (const r of b.running ?? []) addRow(r, 'running', did)
            for (const r of b.ready ?? []) addRow(r, 'ready', did)
            for (const r of b.awaitingReview ?? []) addRow(r, 'awaitingReview', did)
            for (const r of b.idleTasks ?? []) addRow(r, 'idleTasks', did)
            for (const r of b.settledDispatched ?? []) addRow(r, 'settledDispatched', did)
          }
          return { bySession, byTask, byIdent }
        }, [storeSlice.desks])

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

        if (!receipts || receipts.length === 0) return null

        const resolveLive = r => (
          (r.sessionId && liveIdx.bySession.get(r.sessionId))
          || (r.taskId && liveIdx.byTask.get(r.taskId))
          || (r.identifier && liveIdx.byIdent.get(r.identifier.toLowerCase()))
          || null
        )

        const renderReceiptRow = r => {
          const live = resolveLive(r)
          const effTaskId = live?.taskId || r.taskId || ''
          const effIdent = live?.identifier || r.identifier || ''
          const effTitle = live?.title || r.title || ''
          const effSid = r.sessionId || live?.sessionId || ''
          const effDeskId = r.deskId || live?.deskId || storeSlice.desk?.id || storeSlice.defaultDeskId

          let dotState = 'done'
          let statusLabel = r.kind === 'steer'
            ? (r.behavior === 'interrupt'
                ? ct('rc_steer_interrupt')
                : (r.behavior === 'steer' ? ct('rc_steer_steer') : ct('rc_steer')))
            : ct(`rc_${r.kind}`)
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
          } else if (live && (r.kind === 'dispatch' || r.kind === 'steer' || r.kind === 'board')) {
            if (live.bucket === 'needsAttention') {
              dotState = live.reason === 'error' ? 'error' : 'warning'
              statusLabel = trLookup(tr, 'rs_', live.reason) || ct('rcLiveAttn')
              isWarn = live.reason !== 'error'
              isErr = live.reason === 'error'
            } else if (live.bucket === 'running') {
              dotState = 'ongoing'
              statusLabel = ct('rcLiveRun')
            } else if (live.bucket === 'ready' || live.bucket === 'awaitingReview') {
              dotState = 'done'
              statusLabel = reviewDetail(tr, live) || ct('rcLiveReady')
            } else if (live.bucket === 'settledDispatched') {
              dotState = 'done'
              statusLabel = stageLabel(tr, live.stage) || ct('rcLiveDone')
            } else {
              dotState = 'idle'
              statusLabel = stageLabel(tr, live.stage) || ct(`rc_${r.kind}`)
            }
          } else if (r.kind === 'dispatch') {
            dotState = 'ongoing'
          }

          let primaryTitle = ''
          if (r.kind === 'memorial') {
            primaryTitle = effTitle || r.memId || ct('rc_memorial')
          } else if (r.kind === 'shift') {
            primaryTitle = effTitle ? `${ct('rc_shift')} · ${effTitle}` : ct('rc_shift')
          } else {
            primaryTitle = effIdent && effTitle && effTitle !== effIdent
              ? `${effIdent} · ${effTitle}`
              : (effTitle || effIdent || (effSid ? shortSid(effSid) : ct(`rc_${r.kind}`)))
          }

          const subParts = [statusLabel]
          if (r.status === 'error' && r.error) {
            subParts.push(r.error)
          } else if (r.kind === 'dispatch' || r.kind === 'steer') {
            if (r.kind === 'steer') {
              const bh = normalizeSteerBehavior(r.behavior)
              if (bh !== 'followup') subParts.push(ct(`tvBh_${bh}`))
              if (r.detail) subParts.push(r.detail)
              else if (bh === 'interrupt') subParts.push(r.alreadyIdle ? ct('rcSteerAlreadyIdle') : ct('rcSteerPureAbort'))
              else if (effSid) subParts.push(shortSid(effSid))
            } else if (live?.stage && !statusLabel.includes(stageLabel(tr, live.stage))) {
              subParts.push(stageLabel(tr, live.stage))
            } else if (effSid) {
              subParts.push(shortSid(effSid))
            }
          } else if (r.kind === 'memorial') {
            if (r.memId) subParts.push(r.memId)
            if (effIdent) subParts.push(effIdent)
          } else if (r.kind === 'shift') {
            if (r.detail) subParts.push(r.detail)
            else if (effSid) subParts.push(shortSid(effSid))
          } else if (r.kind === 'board') {
            if (r.stage) subParts.push(stageLabel(tr, r.stage))
            else if (r.action) subParts.push(r.action)
          }
          const subText = subParts.filter(Boolean).join(' · ')

          const taskMenuObj = (r.kind === 'dispatch' || r.kind === 'steer' || r.kind === 'board') && (effTaskId || effIdent)
            ? {
                taskId: effTaskId,
                identifier: effIdent,
                title: effTitle,
                projectId: live?.projectId ?? null,
                statusId: live?.statusId ?? null,
                stage: live?.stage ?? r.stage ?? '',
                stageColor: live?.stageColor ?? null,
                category: live?.category ?? 'started',
                sessionId: effSid,
                state: live?.state ?? (r.status === 'running' ? 'running' : 'idle'),
                reason: live?.reason ?? null,
              }
            : null

          const onPrimaryClick = () => {
            if (r.kind === 'memorial' && r.memId) {
              navigatePanel('memorial', { memorialId: r.memId, ...(sessionId ? { sessionId } : {}) })
            } else if (r.kind === 'shift' && effSid) {
              openSession(effSid)
            } else if (effSid) {
              openSession(effSid, effDeskId)
            } else if (effTaskId || effIdent) {
              openBoardTask({ taskId: effTaskId, identifier: effIdent, projectId: live?.projectId }, sessionId)
            } else if (effDeskId) {
              openDeskPanel(effDeskId)
            }
          }

          const canOpenPrimary = Boolean(
            (r.kind === 'memorial' && r.memId)
            || effSid
            || effTaskId
            || effIdent
            || effDeskId,
          )
          const isTaskClosed = live?.category === 'completed' || live?.category === 'cancelled'
          const showQuickDone = Boolean(taskMenuObj && effTaskId && !isTaskClosed && r.status !== 'error')
          const showQuickBoard = Boolean(taskMenuObj && (effTaskId || effIdent))

          const leadIcon = r.kind === 'shift'
            ? h(IconShift, { size: 15 })
            : (r.kind === 'memorial'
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
            h('span', { className: 'cos-rc-t' }, primaryTitle),
            h('span', { className: 'cos-rc-s' },
              r.kind !== 'dispatch' && r.kind !== 'steer' ? h(StateDot, { state: dotState, size: 8 }) : null,
              h('span', { className: 'cos-rc-st' }, subText)))),
          h('div', { className: 'cos-rc-tr' },
            r.kind === 'memorial' && r.memId ? h(Button, {
              size: 'sm', variant: 'outline', className: 'cos-rc-ob',
              onClick: () => navigatePanel('memorial', { memorialId: r.memId, ...(sessionId ? { sessionId } : {}) }),
            }, tr('opMm')) : null,
            r.kind === 'shift' && effSid ? h(Button, {
              size: 'sm', variant: 'outline', className: 'cos-rc-ob',
              onClick: () => openSession(effSid),
            }, ct('rcNewShift')) : null,
            showQuickDone ? wrapTip(tr('mDone'), h('button', {
              type: 'button',
              className: 'cos-rc-ib',
              disabled: storeSlice.busy,
              'aria-label': tr('mDone'),
              onClick: e => {
                e.stopPropagation()
                void runTaskAction({ action: 'mark_done', deskId: effDeskId, taskId: effTaskId }, tr('okDn'))
              },
            }, isComp(IconCheckOutlineRegular) ? h(IconCheckOutlineRegular, { size: 13 }) : h('span', null, '✓')), 'top') : null,
            showQuickBoard ? wrapTip(tr('opBd'), h('button', {
              type: 'button',
              className: 'cos-rc-ib',
              'aria-label': tr('opBd'),
              onClick: e => {
                e.stopPropagation()
                openBoardTask({ taskId: effTaskId, identifier: effIdent, projectId: live?.projectId }, sessionId)
              },
            }, h(IconBoardMini, { size: 13 })), 'top') : null,
            taskMenuObj ? rowCtx.menuBtn('task', taskMenuObj) : null))
        }

        return h('section', {
          className: 'cos-rc',
          'data-cos-receipt': String(turnNum ?? ''),
          'aria-label': ct('rcHead'),
        },
        receipts.length > 1 ? h('div', { className: 'cos-rc-hd' },
          h('span', { className: 'cos-rc-hl' },
            h(IconCompass, { size: 13 }),
            h('span', null, ct('rcHead'))),
          h('span', { className: 'cos-rc-hc' }, tf(ct, 'rcCount', { n: receipts.length }))) : null,
        h('div', { className: 'cos-rc-ls' }, receipts.map(renderReceiptRow)),
        rowCtx.overlay)
      }

      function CosToolExpandedBody({ toolName, st, args, payload, text, inText, outText, inspect, sessionId, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const fromDeskId = useSlice(s => findViewBySession(s, sessionId)?.desk?.id || '')
        const [showRaw, setShowRaw] = React.useState(false)
        const a = args && typeof args === 'object' ? args : {}
        const p = payload && typeof payload === 'object' ? payload : null

        const rows = []
        const add = (label, value, opts = {}) => {
          if (value === undefined || value === null || value === '') return
          rows.push({ label, value: String(value), ...opts })
        }

        if (toolName === 'cos_dispatch') {
          const ident = p?.identifier || a.identifier || (looksLikeIdent(a.taskId) ? a.taskId : '')
          const taskText = [ident, a.title || p?.title].filter(Boolean).join(' · ') || p?.taskId || a.taskId || ''
          add(ct('tvTask'), taskText, (p?.taskId || ident || a.taskId) ? {
            onClick: () => openBoardTask({ taskId: p?.taskId || a.taskId, identifier: ident }, sessionId),
          } : {})
          add(ct('tvProj'), [a.project, p?.deskId].filter(Boolean).join(' · '))
          add(ct('tvCwd'), p?.cwd, { mono: true })
          add(ct('tvWorker'), p?.sessionId, p?.sessionId ? { mono: true, onClick: () => openSession(p.sessionId, p?.deskId || fromDeskId) } : { mono: true })
          add(ct('tvWatch'), p?.watch || a.watch)
          if (a.useWorktree) add(ct('tvWt'), a.branchName || 'worktree', { mono: true })
          add(ct('tvBrief'), a.brief || a.prompt, { multiline: true })
        } else if (toolName === 'cos_steer') {
          const sid = p?.sessionId || a.sessionId || ''
          const bh = normalizeSteerBehavior(p?.behavior ?? a.behavior)
          add(ct('tvTarget'), sid, sid ? { mono: true, onClick: () => openSession(sid, p?.deskId || fromDeskId) } : {})
          const taskRef = p?.identifier || p?.taskId || a.taskId || ''
          add(ct('tvTask'), taskRef, taskRef ? { onClick: () => openBoardTask({ taskId: p?.taskId || a.taskId, identifier: p?.identifier }, sessionId) } : {})
          add(ct('tvBehavior'), ct(`tvBh_${bh}`))
          if (bh === 'interrupt' && p && (typeof p.cancelled === 'boolean' || typeof p.alreadyIdle === 'boolean')) {
            add(ct('tvAbortState'), p.alreadyIdle ? ct('tvAbortIdle') : ct('tvAbortCancelled'))
          }
          const msgText = typeof a.message === 'string' && a.message.trim() ? a.message : ''
          if (msgText) {
            add(ct('tvMsg'), msgText, { multiline: true })
          } else if (bh === 'interrupt') {
            add(ct('tvMsg'), ct('acSteerPureAbort'))
          }
        } else if (toolName === 'cos_memorial') {
          add(ct('tvTitle'), a.title)
          add(ct('tvMemId'), p?.memId, p?.memId ? { mono: true, onClick: () => navigatePanel('memorial', { memorialId: p.memId, ...(sessionId ? { sessionId } : {}) }) } : {})
          const linked = p?.linkedTask || a.taskId || ''
          add(ct('tvLinked'), linked, linked ? { onClick: () => openBoardTask({ taskId: linked }, sessionId) } : {})
          add(ct('tvSummary'), a.summary, { multiline: true })
          if (Array.isArray(a.options) && a.options.length > 0) {
            add(ct('tvOptions'), a.options.map(o => (typeof o === 'string' ? o : o?.title)).filter(Boolean).join(' · '))
          }
        } else if (toolName === 'cos_overview') {
          const deskName = p?.desk?.name || p?.desk?.id || ''
          add(ct('tvDesk'), deskName, p?.desk?.id ? { onClick: () => openDeskPanel(p.desk.id) } : {})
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
          if (p?.wiki?.pages) {
            add(ct('tvWiki'), tf(tr, 'wikiN', { n: p.wiki.pages.length }), p?.desk?.id ? { onClick: () => openDeskPanel(p.desk.id, null, 'wiki') } : {})
          }
        } else if (toolName === 'cos_wiki') {
          add(ct('tvAction'), a.action)
          const page = p?.path || a.page || ''
          add(ct('tvPage'), page, page ? { mono: true, onClick: () => openDeskPanel(p?.deskId || null, null, 'wiki', page) } : {})
          add(ct('tvTitle'), a.title)
          add(ct('tvClaim'), a.claim || a.summaryForIndex, { multiline: true })
          if (Array.isArray(p?.applied)) {
            add(ct('tvApplied'), tf(ct, 'tvApplyFmt', { applied: p.applied.length, rejected: Array.isArray(p.rejected) ? p.rejected.length : 0 }))
          }
        } else if (toolName === 'cos_shift') {
          add(ct('tvDesk'), p?.desk?.name || p?.deskId)
          add(ct('tvNewSess'), p?.sessionId, p?.sessionId ? { mono: true, onClick: () => openSession(p.sessionId) } : {})
          if (typeof p?.handedOverWorkers === 'number') add(ct('tvHandover'), String(p.handedOverWorkers))
          if (typeof p?.carriedQueuedMessages === 'number' && p.carriedQueuedMessages > 0) add(ct('tvQueued'), String(p.carriedQueuedMessages))
          add(ct('tvNote'), a.handoffNote, { multiline: true })
        } else if (toolName === 'cos_worker_inspect') {
          const sid = p?.sessionId || a.sessionId || ''
          add(ct('tvTarget'), sid, sid ? { mono: true, onClick: () => openSession(sid, p?.deskId || fromDeskId) } : {})
          const ident = p?.identifier || a.taskId || ''
          add(ct('tvTask'), ident, ident ? { onClick: () => openBoardTask({ taskId: p?.taskId || a.taskId, identifier: p?.identifier }, sessionId) } : {})
          add(ct('tvPhase'), p?.phase)
          if (typeof p?.turnsCount === 'number' || typeof p?.toolCallsCount === 'number') {
            add(ct('tvStats'), tf(ct, 'tvStatFmt', {
              turns: p?.turnsCount ?? 0,
              tools: p?.toolCallsCount ?? 0,
              msgs: p?.assistantMessagesCount ?? 0,
            }))
          }
          const stateText = [
            p?.runtime?.state,
            p?.acp?.state ? `ACP:${p.acp.state}` : '',
            p?.acp?.lastError || p?.acp?.lastTurnError || '',
          ].filter(Boolean).join(' · ')
          add(ct('tvState'), stateText, { tone: (p?.acp?.lastError || p?.acp?.lastTurnError) ? 'error' : '' })
        } else if (toolName === 'cos_desk_send') {
          const targetDesk = p?.toDeskId || a.toDeskId || ''
          add(ct('tvToDesk'), targetDesk, targetDesk ? { onClick: () => openDeskPanel(targetDesk) } : {})
          add(ct('tvMailKind'), p?.kind || a.kind)
          add(ct('tvSubject'), p?.subject || a.subject)
          if (p?.hop !== undefined && p?.hop !== null) add(ct('tvHop'), String(p.hop))
          const delivParts = [
            p?.effectiveDelivery || p?.delivery || a.delivery || 'inbox',
            p?.downgradeReason ? `(${p.downgradeReason})` : '',
            p?.deduplicated ? '(deduplicated)' : '',
          ].filter(Boolean)
          add(ct('tvDelivery'), delivParts.join(' '))
          const refsObj = p?.refs || a.refs || null
          if (refsObj) {
            const refList = [
              ...(refsObj.memorialIds ?? []),
              ...(refsObj.taskIds ?? []),
              ...(refsObj.wikiPages ?? []),
            ]
            if (refList.length > 0) add(ct('tvRefs'), refList.join(', '), { mono: true })
          }
          add(ct('tvBody'), a.body, { multiline: true })
        }

        const recentEvents = toolName === 'cos_worker_inspect' && Array.isArray(p?.recentEvents)
          ? p.recentEvents.slice(-5)
          : []
        const errLine = st === 'error'
          ? (p?.message || p?.error || (isStr(text) ? text.split('\n')[0] : ''))
          : ''

        return h('div', { className: 'cos-tv-s' },
          errLine ? h('div', { className: 'cos-tv-err', role: 'alert' },
            isComp(IconWarningTriangleOutlineRegular) ? h(IconWarningTriangleOutlineRegular, { size: 13 }) : null,
            h('span', null, errLine)) : null,
          rows.length > 0 ? h('dl', { className: 'cos-tv-kv' }, rows.map((row, idx) => h(React.Fragment, { key: `${row.label}:${idx}` },
            h('dt', { className: 'cos-tv-k' }, row.label),
            h('dd', { className: `cos-tv-v${row.mono ? ' is-m' : ''}${row.multiline ? ' is-ml' : ''}${row.tone === 'error' ? ' is-e' : ''}` },
              row.onClick
                ? h('button', { type: 'button', className: 'cos-tv-vlk', onClick: row.onClick }, row.value, isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 11 }) : null)
                : row.value)))) : null,
          recentEvents.length > 0 ? h('div', { className: 'cos-tv-ev' },
            h('span', { className: 'cos-tv-k' }, ct('tvEvents')),
            h('ul', { className: 'cos-tv-evl' }, recentEvents.map((ev, idx) => h('li', { key: `${ev.seq ?? idx}:${idx}`, className: 'cos-tv-evi' },
              h('span', { className: 'cos-tv-evt' }, ev.type || 'event'),
              ev.summary ? h('span', { className: 'cos-tv-evs' }, ev.summary) : null)))) : null,
          h('div', { className: 'cos-tv-ft' },
            (inText || outText) ? h(Button, {
              size: 'sm',
              variant: 'ghost',
              className: 'cos-ch-tb',
              onClick: () => setShowRaw(v => !v),
            },
            isComp(IconCodeOutlineRegular) ? h(IconCodeOutlineRegular, { size: 12 }) : null,
            showRaw ? ct('tvRawHide') : ct('tvRaw')) : null,
            inspect && isComp(InspectButton) ? h(InspectButton, { label: tr('tvIns'), onClick: inspect }) : null),
          showRaw ? h('div', { className: 'cos-tv-io' },
            inText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, tr('tvIn')), h('pre', { className: 'cos-tv-p' }, inText)) : null,
            outText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, tr('tvOut')), h('pre', { className: `cos-tv-p${st === 'error' ? ' is-e' : ''}` }, outText)) : null) : null)
      }

      function CosActionCardBody({ proposal, decision, sessionId, summary, fallback, act, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const [pending, setPending] = React.useState(null)
        const [error, setError] = React.useState('')

        const details = React.useMemo(() => parseCosActionDetails(proposal?.details), [proposal?.details])
        const deskCtx = useSlice(s => ({
          name: details?.deskId ? (findViewById(s, details.deskId)?.desk?.name || '') : '',
          fromId: details?.deskId || findViewBySession(s, sessionId)?.desk?.id || '',
        }))
        const deskName = deskCtx.name
        const fromDeskId = deskCtx.fromId

        if (!details) return fallback ?? null

        const actions = details.actions
        const phase = decision?.phase
        const rawResults = decision?.data?.results && typeof decision.data.results === 'object' && !Array.isArray(decision.data.results)
          ? decision.data.results
          : {}
        const isDismissed = phase === 'dismissed'
        const isServerRunning = phase === 'running'
        const runningItemId = isServerRunning && typeof decision?.data?.runningItemId === 'string'
          ? decision.data.runningItemId
          : ''
        const runningVerb = isServerRunning && typeof decision?.data?.runningVerb === 'string'
          ? decision.data.runningVerb
          : ''
        const completedCount = actions.filter(a => rawResults[a.id]?.ok === true).length
        const failedCount = actions.filter(a => rawResults[a.id]?.ok === false).length
        const totalCount = actions.length
        const remainingCount = totalCount - completedCount
        const busy = pending !== null
        const isRunning = busy || isServerRunning
        const isRunningAction = (busy && pending !== 'dismiss') || isServerRunning
        const isBatchRunning = isRunningAction && (pending === 'execute' || runningVerb === 'execute')
        const canInteract = !isDismissed && remainingCount > 0 && (phase === undefined || phase === 'partial' || phase === 'failed')
        const showFooter = canInteract || isRunning
        const firstPendingId = actions.find(a => rawResults[a.id]?.ok !== true && rawResults[a.id]?.ok !== false)?.id
          || actions.find(a => rawResults[a.id]?.ok !== true)?.id
          || ''

        const mapRefusal = reason => {
          if (reason === 'read-only') return ct('acErrReadOnly')
          if (reason === 'access-denied') return ct('acErrAccess')
          if (reason === 'not-live-root') return ct('acErrNotRoot')
          return ct('acErrUnavailable')
        }

        const runVerb = async (verb, payloadArg, itemHint = null) => {
          setPending(verb === 'execute_item' ? (payloadArg?.itemId || 'execute_item') : verb)
          setError('')
          try {
            const res = await act(verb, payloadArg)
            if (res === undefined) {
              setError(ct('acErrTransport'))
            } else if (res.status === 'refused' || res.status === 'unconfirmed') {
              setError(mapRefusal(res.reason))
            } else if (res.status === 'settled') {
              void refresh()
              if (itemHint?.op === 'open_memorial' && itemHint.memId) {
                navigatePanel('memorial', { memorialId: itemHint.memId, ...(sessionId ? { sessionId } : {}) })
              } else if (verb === 'execute' && actions.length === 1 && actions[0].op === 'open_memorial' && actions[0].memId) {
                navigatePanel('memorial', { memorialId: actions[0].memId, ...(sessionId ? { sessionId } : {}) })
              }
            }
          } catch {
            setError(ct('acErrTransport'))
          } finally {
            setPending(null)
          }
        }

        const primaryLabel = completedCount > 0 || failedCount > 0
          ? tf(ct, 'acRunRem', { n: remainingCount })
          : (totalCount === 1 ? ct('acExecOne') : ct('acExecAll'))

        const statusMessage = isDismissed
          ? ct('acDismissed')
          : (phase === 'done'
            ? ct('acDone')
            : (phase === 'partial'
              ? tf(ct, 'acPartial', { done: completedCount, total: totalCount })
              : (phase === 'failed' ? ct('acFailed') : '')))

        const onCardKeyDown = e => {
          if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || !canInteract || isRunning) return
          if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key === 'Enter') {
            const target = e.target
            if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, .xterm'))) return
            if (typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
            e.preventDefault()
            e.stopPropagation()
            void runVerb('execute')
          }
        }

        return h('div', {
          className: 'cos-ac',
          tabIndex: canInteract && !isRunning ? 0 : undefined,
          'aria-busy': isRunning || undefined,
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
                  renderShimmer(tf(ct, 'acRunningProg', { done: completedCount, total: totalCount }), 'cos-ac-rt'))
                : h('span', { className: 'cos-ac-bg' },
                  completedCount > 0 || phase === 'done'
                    ? tf(ct, 'acProg', { done: completedCount, total: totalCount })
                    : tf(ct, 'acItems', { n: totalCount })))),
          h('div', { className: 'cos-ac-b' },
            summary,
            h('ul', { className: 'cos-ac-ls' }, actions.map(it => {
              const res = rawResults[it.id] && typeof rawResults[it.id] === 'object' ? rawResults[it.id] : null
              const ok = res?.ok === true
              const isThisRunning = !ok && isRunningAction && (
                runningItemId
                  ? runningItemId === it.id
                  : (pending === it.id || (pending === 'execute' && it.id === firstPendingId))
              )
              const isQueued = !ok && !isThisRunning && isBatchRunning
              const failed = !ok && !isThisRunning && !isQueued && res?.ok === false
              const detail = formatActionDetail(it, tr)
              const jumpSid = res?.sessionId || it.sessionId || ''
              const jumpMem = res?.memId || it.memId || ''
              const jumpTaskId = res?.taskId || it.taskId || ''
              const jumpIdent = res?.identifier || it.identifier || ''
              const jumpTask = jumpTaskId || jumpIdent
              const jumpPlaybook = res?.playbookPath || ''
              const quickLink = jumpSid
                ? mkLinkBtn(tr('opWrk'), () => openSession(jumpSid, it.op === 'shift' ? null : fromDeskId))
                : jumpMem
                  ? mkLinkBtn(tr('opMm'), () => navigatePanel('memorial', { memorialId: jumpMem, ...(sessionId ? { sessionId } : {}) }))
                  : jumpPlaybook
                    ? mkLinkBtn(ct('ntOpenPlaybook'), () => openDeskPanel(details.deskId || fromDeskId || null, null, 'wiki', jumpPlaybook))
                    : jumpTask
                      ? mkLinkBtn(tr('opBd'), () => openBoardTask({ taskId: jumpTaskId || undefined, identifier: jumpIdent || undefined }, sessionId))
                      : null
              return h('li', {
                key: it.id,
                className: `cos-ac-it${ok ? ' is-ok' : ''}${isThisRunning ? ' is-run' : ''}${failed ? ' is-e' : ''}`,
              },
                h('div', { className: 'cos-ac-im' },
                  h(Tag, { tone: ok ? 'success' : (isThisRunning || failed ? 'neutral' : 'outline'), className: 'cos-ac-op' }, formatActionOpLabel(it)),
                  h('div', { className: 'cos-ac-ic' },
                    h('span', { className: 'cos-ac-il' }, formatActionLabel(it, tr, deskName, details.deskId)),
                    detail ? h('span', { className: 'cos-ac-id' }, detail) : null,
                    failed && res?.error ? h('span', { className: 'cos-ac-ie', role: 'alert' }, res.error) : null)),
                h('div', { className: 'cos-ac-ia' },
                  ok ? h(React.Fragment, null,
                    h(StateDot, { state: 'done', size: 9 }),
                    quickLink) : null,
                  isThisRunning ? h('span', { className: 'cos-ac-run', role: 'status' },
                    h(StateDot, { state: 'ongoing', size: 13 }),
                    renderShimmer(ct('acWorking'), 'cos-ac-rs')) : null,
                  isQueued ? h('span', { className: 'cos-ac-q' }, ct('acQueued')) : null,
                  failed ? h(React.Fragment, null,
                    h(StateDot, { state: 'error', size: 9 }),
                    !isRunning && canInteract ? h(Button, {
                      size: 'sm', variant: 'ghost', disabled: isRunning,
                      onClick: () => void runVerb('execute_item', { itemId: it.id }, it),
                    }, ct('acRetry')) : null) : null,
                  !ok && !isThisRunning && !isQueued && !failed ? h(React.Fragment, null,
                    quickLink,
                    !isRunning && canInteract && totalCount > 1 ? h(Button, {
                      size: 'sm', variant: 'ghost', disabled: isRunning,
                      onClick: () => void runVerb('execute_item', { itemId: it.id }, it),
                    }, ct('acRunOne')) : null) : null))
            })),
            statusMessage ? h('p', { role: 'status', className: 'cos-ac-st' }, statusMessage) : null,
            error ? h('p', { role: 'alert', className: 'cos-ac-err' }, error) : null,
            showFooter ? h('footer', { className: 'cos-ac-ft' },
              h('span', { className: 'cos-ac-sc' }, ct('acScope')),
              h('div', { className: 'cos-ac-acts' },
                h(Button, {
                  size: 'sm', variant: 'ghost', disabled: isRunning,
                  onClick: () => void runVerb('dismiss'),
                }, pending === 'dismiss' ? ct('acWorking') : ct('acDismiss')),
                h(Button, {
                  size: 'sm', variant: 'primary', disabled: isRunning,
                  onClick: () => void runVerb('execute'),
                }, isRunningAction
                  ? h(React.Fragment, null,
                    h(StateDot, { state: 'ongoing', size: 12 }),
                    totalCount > 1 ? tf(ct, 'acRunningBtn', { done: completedCount, total: totalCount }) : ct('acWorking'))
                  : primaryLabel))) : null))
      }

      function CosActionCardStreamingBody({ code, draft, summary, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const parsed = React.useMemo(() => parseStreamingCosActions(typeof code === 'string' ? code : ''), [code])
        const deskName = useSlice(s => {
          if (!parsed.deskId) return ''
          return findViewById(s, parsed.deskId)?.desk?.name || ''
        })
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
                const detail = formatActionDetail(it, tr)
                const opLabel = formatActionOpLabel(it)
                return h('li', {
                  key: it.id || `s-${idx}`,
                  className: `cos-ac-it${it.partial ? ' is-run' : ''}`,
                },
                  h('div', { className: 'cos-ac-im' },
                    h(Tag, { tone: it.partial ? 'neutral' : 'outline', className: 'cos-ac-op' }, opLabel),
                    h('div', { className: 'cos-ac-ic' },
                      h('span', { className: 'cos-ac-il' }, formatActionLabel(it, tr, deskName, parsed.deskId)),
                      detail ? h('span', { className: 'cos-ac-id' }, detail) : null)),
                  it.partial
                    ? h('div', { className: 'cos-ac-ia' }, h(StateDot, { state: 'ongoing', size: 12 }))
                    : null)
              }))
              : h('div', { className: 'cos-ac-sk', 'aria-hidden': true },
                h('span', { className: 'cos-ac-skb', style: { width: '56px' } }),
                h('span', { className: 'cos-ac-skb', style: { width: '52%' } })),
            h('footer', { className: 'cos-ac-ft' },
              h('span', { className: 'cos-ac-sc' }, ct('acStreamHint')))))
      }

      function HeaderActions({ sessionId, t: stT }) {
        useLocaleRev()
        const tr = stT ?? t
        const slice = useSlice(s => {
          const view = findViewBySession(s, sessionId)
          if (!view) return null
          return { view, desks: s.desks, busy: s.busy }
        })
        const [open, setOpen] = React.useState(false)
        if (!slice) return null
        const { view, desks, busy } = slice
        const { desk, buckets } = view
        const alert = deskAlertStats(view)
        const run = buckets.running.length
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

        const badgeVal = alert.blocked > 0 ? alert.blocked : (run > 0 ? run : alert.unread)
        const cnt = !desk.paused && badgeVal > 0
          ? h('span', { className: `cos-hc${alert.hasWarning ? ' is-w' : ''}` }, String(badgeVal))
          : null

        return h('div', { className: 'cos-ha', 'data-cos-header': desk.id },
          h(Menu, {
            open, onClose: () => setOpen(false), portal: true, dense: true, align: 'end', selectedId: `desk:${desk.id}`,
            anchor: h(Button, {
              size: 'sm', variant: 'ghost', className: 'cos-ht',
              'data-cos-switcher': desk.id, 'aria-haspopup': 'menu', 'aria-expanded': open,
              onClick: () => setOpen(v => !v),
            },
            colorDot(desk.color),
            h('span', { className: 'cos-hn' }, desk.name),
            desk.paused ? h('span', { className: 'cos-hp' }, tr('paused')) : cnt,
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
          wrapTip(tf(ct, 'shiftTip', { name: desk.name }), h(Button, {
            size: 'sm', variant: 'ghost', className: 'cos-hi cos-ib', disabled: busy,
            'aria-label': tr('shift'), onClick: () => void triggerShift(desk.id),
          }, h(IconShift, { size: 15 })), 'bottom'))
      }

      function BackToDeskButton({ sessionId, deskId }) {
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
          className: 'cos-bk',
          disabled: state.busy,
          'data-cos-back-to-desk': state.id,
          'aria-label': tip,
          onClick: () => { void openDeskChat(state.id) },
        },
        h('span', { className: 'cos-bk-ic', 'aria-hidden': true }, h(IconArrowLeft, { size: 13 })),
        colorDot(state.color),
        h('span', { className: 'cos-bk-tx' }, label)), 'bottom')
      }

      return {
        HeaderActions,
        BackToDeskButton,
        ContextNoticeRow,
        TurnReceiptCard,
        CosToolExpandedBody,
        CosActionCardBody,
        CosActionCardStreamingBody,
        parseCosContextNotice,
        collectTurnCosReceipts,
        parseCosActionDetails,
        parseStreamingCosActions,
      }
    }

    return { createChatViews }
  },
  meta: () => ({
    stylesheets: {
      'client.chat.css': {
        text: () => `.cos-ha,.cos-bk,.cos-ch-lk,.cos-cn-b,.cos-cn-hv,.cos-rc,.cos-tv-s,.cos-ac{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--cc:var(--dsw-alias-label-caption);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--bg1:var(--dsw-alias-bg-layer-1);--cf:var(--dsw-alias-card-fill);--cfh:var(--dsw-alias-card-fill-hover);--hv:var(--dsw-alias-interactive-bg-hover);--pr:var(--dsw-alias-state-business-primary);--ok:var(--dsw-alias-state-success-primary);--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--rx:var(--dsw-radius-xs,4px);--rs:var(--dsw-radius-sm,8px);--rm:var(--dsw-radius-md,12px);--rl:var(--dsw-radius-lg,16px);--rg:var(--dsw-focus-ring-color,var(--pr));font-family:var(--dsw-font-family)}.cos-ha{display:inline-flex;align-items:center;gap:2px;flex:none}.cos-ht{gap:6px;padding-inline:8px;color:var(--c2);font-weight:500}.cos-hc{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--hv);color:var(--c2);font-size:11px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}.cos-hc.is-w{background:color-mix(in srgb,var(--wn) 16%,transparent);color:var(--wn)}.cos-hn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:128px;color:var(--c1)}.cos-hp{font-size:11px;color:var(--c3)}.cos-bk{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:28px;min-width:28px;max-width:196px;padding:0 9px 0 8px;border:0;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--rs);background:transparent;color:var(--c2);font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;flex:none;transition:background-color 120ms ease,color 120ms ease}.cos-bk:disabled{opacity:.55;cursor:default}.cos-bk:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-2px;background:var(--hv);color:var(--c1)}.cos-bk-ic{display:inline-flex;align-items:center;justify-content:center;flex:none;color:var(--c3)}.cos-bk-tx{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c1)}.cos-ch-lk{display:inline-flex;align-items:center;gap:3px;height:22px;padding:0 6px;border:0;border-radius:var(--rx);background:transparent;color:var(--pr);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;flex:none;transition:background-color 120ms ease}.cos-ch-tb{gap:4px;height:22px;padding-inline:6px;font-size:11.5px;color:var(--c3)}.cos-cn-tx,.cos-cn-mv,.cos-cn-hvm,.cos-rc-t,.cos-rc-st,.cos-ac-il,.cos-ac-id{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-cn-b{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;min-width:0;color:var(--c2)}.cos-cn-ls{display:flex;flex-direction:column;gap:2px}.cos-cn-row{display:flex;align-items:center;gap:8px;min-height:28px;padding:3px 6px;border:0;border-radius:var(--rx);background:transparent;color:var(--c1);font:inherit;font-size:12.5px;line-height:18px;text-align:left;width:100%;box-sizing:border-box;transition:background-color 120ms ease}.cos-cn-row.is-lk{cursor:pointer}.cos-cn-id{flex:none;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--c2)}.cos-cn-tx{flex:1 1 auto;color:var(--c1)}.cos-cn-dt{flex:none;font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--c3);white-space:nowrap}.cos-cn-go{display:inline-flex;align-items:center;flex:none;color:var(--c3)}.cos-cn-meta{display:flex;align-items:baseline;gap:8px;font-size:12px;line-height:17px;padding:0 4px}.cos-cn-mk{flex:none;color:var(--c3);font-weight:500}.cos-cn-mv{flex:1 1 auto;color:var(--c2)}.cos-cn-wlk{padding:0;border:0;background:transparent;color:var(--pr);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;text-align:left;cursor:pointer;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-cn-emp{font-size:12px;color:var(--c3);padding:2px 4px}.cos-cn-hv{display:flex;flex-direction:column;gap:4px;min-width:0}.cos-cn-hvm{font-size:11.5px;line-height:16px;color:var(--c2)}.cos-cn-hvl{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}.cos-cn-hvr{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;line-height:18px}.cos-cn-hvmr{font-size:11px;line-height:16px;color:var(--c3);font-variant-numeric:tabular-nums}.cos-rc{box-sizing:border-box;display:flex;flex-direction:column;width:100%;margin:4px 0;border:.5px solid var(--b1);border-radius:var(--rm);background:var(--cf);color:var(--c1);overflow:hidden}.cos-rc-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px 4px;font-size:11.5px;line-height:16px;color:var(--c3)}.cos-rc-hl{display:inline-flex;align-items:center;gap:6px;font-weight:500;color:var(--c3)}.cos-rc-hc{font-variant-numeric:tabular-nums}.cos-rc-ls{display:flex;flex-direction:column}.cos-rc-row{display:flex;align-items:center;gap:6px;min-height:42px;padding:6px 10px;box-sizing:border-box;transition:background-color 120ms ease}.cos-rc-row+.cos-rc-row{border-top:.5px solid var(--b1)}.cos-rc-row.is-w{box-shadow:inset 2px 0 0 var(--wn)}.cos-rc-row.is-e{box-shadow:inset 2px 0 0 var(--er)}.cos-rc-main{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;padding:2px 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.cos-rc-main:disabled{cursor:default}.cos-rc-ic{display:grid;place-items:center;flex:none;box-sizing:border-box;width:30px;height:30px;border-radius:var(--rs);background:var(--dsw-alias-card-tile-fill,var(--bg1));color:var(--c3)}.cos-rc-bd{display:flex;flex-direction:column;gap:1px;flex:1 1 auto;min-width:0}.cos-rc-t{font-size:13px;line-height:20px;font-weight:500;color:var(--c1)}.cos-rc-s{display:flex;align-items:center;gap:5px;min-width:0;font-size:11.5px;line-height:16px;font-variant-numeric:tabular-nums;color:var(--c3)}.cos-rc-row.is-e .cos-rc-s{color:var(--er)}.cos-rc-st{flex:1 1 auto;font-variant-numeric:tabular-nums}.cos-rc-tr{display:flex;align-items:center;gap:2px;flex:none}.cos-rc-ob{flex:none}.cos-rc-ib{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none;transition:background-color 120ms ease,color 120ms ease}.cos-rc-ib:disabled{opacity:.45;cursor:default}.cos-tv-s{display:flex;flex-direction:column;gap:8px;min-width:0}.cos-tv-err{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:var(--rx);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er);font-size:12px;line-height:17px}.cos-tv-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:0;align-items:baseline}.cos-tv-k{font-size:11.5px;line-height:18px;font-weight:500;color:var(--c3);white-space:nowrap}.cos-tv-v{margin:0;font-size:12.5px;line-height:18px;font-variant-numeric:tabular-nums;color:var(--c1);min-width:0;overflow-wrap:anywhere}.cos-tv-v.is-m{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px}.cos-tv-v.is-ml{white-space:pre-wrap;max-height:110px;overflow:auto;color:var(--c2)}.cos-tv-v.is-e{color:var(--er)}.cos-tv-vlk{display:inline-flex;align-items:center;gap:4px;padding:0;border:0;background:transparent;color:var(--pr);font:inherit;text-align:left;cursor:pointer;max-width:100%;overflow-wrap:anywhere}.cos-tv-ev{display:flex;flex-direction:column;gap:4px;padding-top:6px}.cos-tv-evl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}.cos-tv-evi{display:flex;align-items:baseline;gap:8px;min-width:0;font-size:11.5px;line-height:16px}.cos-tv-evt{flex:none;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-variant-numeric:tabular-nums;color:var(--c3)}.cos-tv-evs{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--c2)}.cos-tv-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px}.cos-ac{display:flex;flex-direction:column;min-width:0;color:var(--c1);border-radius:var(--rm)}.cos-ac:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:1px}.cos-ac-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 20px;border-bottom:.5px solid var(--b1);font-size:12px;line-height:1.5;color:var(--c2)}.cos-ac-hl,.cos-ac-hr{display:inline-flex;align-items:center;gap:8px;min-width:0}.cos-ac-hl{font-weight:500;color:var(--c1)}.cos-ac-dk{color:var(--c3);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:160px}.cos-ac-bg{flex:none;color:var(--c3);font-variant-numeric:tabular-nums}.cos-ac-b{padding:14px 20px 18px}.cos-ac-ls{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;border-top:.5px solid var(--b1)}.cos-ac-it{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:38px;padding:7px 4px;border-bottom:.5px solid var(--b1);box-sizing:border-box;transition:background-color 120ms ease}.cos-ac-it.is-ok{background:color-mix(in srgb,var(--ok) 6%,transparent);padding-inline:8px;border-radius:var(--rs)}.cos-ac-it.is-run{background:color-mix(in srgb,var(--pr) 6%,transparent);padding-inline:8px;border-radius:var(--rs)}.cos-ac-it.is-e{background:color-mix(in srgb,var(--er) 7%,transparent);padding-inline:8px;border-radius:var(--rs)}.cos-ac-run{display:inline-flex;align-items:center;gap:6px;flex:none;font-variant-numeric:tabular-nums}.cos-ac-rt,.cos-ac-rs{font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;color:var(--c2)}.cos-ac-q{font-size:11.5px;line-height:16px;color:var(--c3);white-space:nowrap}.cos-ac-sk{display:flex;align-items:center;gap:8px;margin-top:10px;padding:10px 4px;border-top:.5px solid var(--b1)}.cos-ac-skb{display:inline-block;height:12px;border-radius:var(--rx);background:var(--dsw-alias-bg-skeleton)}.cos-ac-ss{display:flex;flex-direction:column;gap:4px}.cos-ac-st-t{font-size:16px;line-height:1.5;font-weight:500;color:var(--c1)}.cos-ac-st-b{margin:0;font-size:13px;line-height:1.7;color:var(--c2)}.cos-ac-im{display:flex;align-items:center;gap:8px;flex:1 1 auto;min-width:0}.cos-ac-op{flex:none}.cos-ac-ic{display:flex;flex-direction:column;gap:1px;flex:1 1 auto;min-width:0}.cos-ac-il{font-size:13px;line-height:19px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--c1)}.cos-ac-id{font-size:11.5px;line-height:16px;font-variant-numeric:tabular-nums;color:var(--c3)}.cos-ac-ie{font-size:11.5px;line-height:16px;color:var(--er);overflow-wrap:anywhere}.cos-ac-ia{display:flex;align-items:center;gap:6px;flex:none}.cos-ac-st{margin:12px 0 0;font-size:12px;line-height:1.6;font-variant-numeric:tabular-nums;color:var(--c2)}.cos-ac-err{margin:10px 0 0;font-size:12px;line-height:1.6;color:var(--er)}.cos-ac-ft{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding-top:12px;flex-wrap:wrap}.cos-ac-sc{font-size:12px;line-height:1.5;color:var(--c3)}.cos-ac-acts{display:flex;align-items:center;gap:8px;margin-left:auto}.cos-ch-lk:focus-visible,.cos-cn-row.is-lk:focus-visible,.cos-cn-wlk:focus-visible,.cos-rc-main:focus-visible,.cos-rc-ib:focus-visible,.cos-tv-vlk:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}@media (hover:hover){.cos-bk:hover:not(:disabled),.cos-ch-lk:hover,.cos-cn-row.is-lk:hover,.cos-rc-ib:hover{background:var(--hv)}.cos-bk:hover:not(:disabled),.cos-bk:hover:not(:disabled) .cos-bk-ic,.cos-rc-ib:hover:not(:disabled){color:var(--c1)}.cos-rc-row:hover{background:var(--cfh)}.cos-ac-it:hover{background:var(--hv)}.cos-cn-wlk:hover,.cos-tv-vlk:hover{text-decoration:underline}}@container (max-width:460px){.cos-bk{padding:0 8px}.cos-bk-tx{display:none}}@media (max-width:600px){.cos-bk{padding:0 8px}.cos-bk-tx{display:none}.cos-cn-act{display:none}.cos-hi{display:none}.cos-hn{max-width:96px}.cos-ac-hd{padding:8px 14px}.cos-ac-b{padding:12px 14px 16px}.cos-ac-it{flex-wrap:wrap}}@media (prefers-reduced-motion:reduce){.cos-bk,.cos-ch-lk,.cos-cn-row,.cos-rc-row,.cos-rc-ib,.cos-ac-it{transition:none}}`,
      },
    },
  }),
})
