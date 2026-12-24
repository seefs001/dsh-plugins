window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  factory(require) {
    const React = require('react')
    const {
      Button, DisclosureRow, InspectButton,
      Menu, Modal, StateDot, Toast, Tooltip, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
      IconChevronUpOutlineRegular, IconClockOutlineRegular, IconCloseOutlineRegular,
      IconCopyOutlineRegular, IconEllipsisOutlineRegular, IconFolderOpenOutlineRegular,
      IconNewChatOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular,
      IconRightUpOutlineRegular, IconSparkleRegular,
      IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'chief-of-staff'
    const PANEL_ID = 'chief-of-staff'
    const FOLD_LIMIT = 5
    const MAX_JUMP_ORIGINS = 100
    const POLL_MS = 30000
    const PANEL_POLL_MS = 10000
    const WAKE_THROTTLE_MS = 1000
    const TOAST_FADE_MS = 1000
    const TOAST_TTL_BUFFER_MS = 150

    const COPY = {
      en: {
        panel: 'Chief of Staff',
        radar: 'Desk Radar',
        attn: 'Needs Attention',
        run: 'Running',
        idle: 'Not Started',
        ready: 'Awaiting Review',
        retQ: 'Retro Queue',
        due: 'Due Routines',
        settled: 'Recently Closed',
        wiki: 'Desk Wiki',
        wikiN: '{n} pages',
        empR: 'No active or pending tasks.',
        shift: 'New Shift',
        board: 'Task Board',
        desk: 'Desk Overview & Settings',
        newD: 'New Desk',
        delOk: 'Confirm Delete',
        pause: 'Pause Duty',
        resume: 'Resume Duty',
        paused: 'Paused',
        more: 'More actions',
        take: 'Use this chat as "{name}"',
        takeD: 'Attach desk radar, Wiki, and task dispatch to this chat',
        shCmd: 'Start fresh shift for "{name}"',
        shCmdD: 'Rotate to a clean chat and hand over active workers',
        opCmd: 'Jump to "{name}" chat',
        opCmdD: 'Switch to this desk active chat',
        syCmd: 'Send updates to "{name}"',
        syCmdD: 'Send unread updates to this desk chat',
        staleTask: 'Task changed. Refresh and check the target.',
        createdOnly: 'Task created, but could not start',
        alreadyAt: 'Already in {stage}',
        unShort: '{n} unread',
        dkSy: 'Send to Desk',
        dkSyT: 'Send updates to this desk chat and clear reminder',
        dkDm: 'Mark read',
        dkDmI: 'Dismiss update',
        rRun: 'Run Retro',
        rDm: 'Dismiss retro',
        rTag: 'Retro',
        idleD: 'No session started',
        cadD: 'Every {n}d',
        stRd: 'Ready for review',
        stFn: 'Needs checking',
        sg_todo: 'Todo',
        sg_prog: 'In Progress',
        sg_wait: 'Needs Me',
        sg_rev: 'Review',
        sg_done: 'Done',
        sg_canc: 'Cancelled',
        rr_error: 'After error',
        rr_interrupted: 'After interrupt',
        rr_stale_spec_block: 'Stale spec',
        rr_high_turns: 'Long session',
        rr_sample_1_in_5: 'Sampled retro',
        rr_owner_handoff: 'Handed to desk',
        rr_manual: 'Manual retro',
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
        rs_approval: 'Waiting approval',
        rs_question: 'Waiting reply',
        rs_plan_review: 'Plan review',
        rs_error: 'Run error',
        rs_interrupted: 'Interrupted',
        rs_blocked: 'Blocked',
        rs_max_tokens: 'Token limit',
        kd_needs_attention: 'Needs attention',
        kd_turn_ready: 'Turn finished',
        kd_retro_candidate: 'Retro ready',
        kd_routine_due: 'Routine due',
        kd_desk_mail: 'Desk Mail',
        tmNow: 'just now',
        tmM: '{n}m ago',
        tmH: '{n}h ago',
        tmD: '{n}d ago',
        sub: 'Isolated context, Wiki, and task dispatch per domain.',
        moreN: 'Show {n} more',
        less: 'Show less',
        tv_cos_dispatch: 'Dispatch task',
        tv_cos_overview: 'Desk radar',
        tv_cos_steer: 'Steer worker',
        tv_cos_shift: 'Rotate shift',
        tv_cos_wiki: 'Desk Wiki',
        tv_cos_artifact: 'Submit decision brief',
        tv_cos_worker_inspect: 'Inspect worker',
        tv_cos_desk_send: 'Send desk mail',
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
        wt_default: 'Primary',
        wt_fast: 'Fast',
        wt_custom: 'Custom',
        opWrk: 'Open session',
        opBd: 'Open in Task Board',
        openArtifact: 'Open Artifact',
        artifactUnavailable: 'Enable Artifacts to open this item.',
        opWk: 'Open Wiki',
        opDk: 'Open Desk',
        cancel: 'Cancel',
        loading: 'Loading…',
        retryLoad: 'Retry',
        okTak: 'Bound chat to "{name}".',
        okSh: 'Started fresh shift for "{name}".',
        okSy: 'Sent updates to "{name}".',
        okDm: 'Marked updates as read.',
        okRt: 'Queued retro audit.',
        okRDm: 'Dismissed retro item.',
        okPs: 'Desk paused.',
        okRs: 'Desk resumed.',
        okDn: 'Marked as Done.',
        okMv: 'Moved to {stage}.',
        okCn: 'Task cancelled.',
        okDlT: 'Task deleted.',
        okRn: 'Routine triggered.',
        okCp: 'Copied {id}.',
        err: 'Failed: {msg}',
        alTip: '{n} item(s) need attention',
        unTip: '{n} unread update(s)',
        rowTag: 'CoS',
        rowHdAct: 'Chief of Staff · {name} (Active Shift)',
        rowHdHis: 'Chief of Staff · {name} (Past Shift)',
        hvRun: '{n} running',
        hvBlk: '{n} blocked',
        hvIdle: 'Idle',
        sbSec: 'Chief of Staff',
        sbGo: 'Open active Chief of Staff chat: {name}',
        sbAl: '{n} alerts',
        sbTgl: 'Toggle Chief of Staff desks',
      },
      zh: {
        panel: '总控 AI',
        radar: '席位态势',
        attn: '待我处理',
        run: '执行中',
        idle: '未启动会话',
        ready: '待验收',
        retQ: '待复盘',
        due: '到期巡检',
        settled: '近期已完成',
        wiki: '席位 Wiki',
        wikiN: '{n} 篇文档',
        empR: '当前没有待处理或执行中的任务。',
        shift: '换班',
        board: '任务看板',
        desk: '总控面板与设置',
        newD: '新建席位',
        delOk: '确认删除',
        pause: '暂停值班',
        resume: '恢复值班',
        paused: '已暂停',
        more: '更多操作',
        take: '将当前对话设为「{name}」总控',
        takeD: '接入席位态势、独立 Wiki 与任务派发',
        shCmd: '为「{name}」一键换班',
        shCmdD: '开启干净会话并交接全部在途任务',
        opCmd: '跳转到「{name}」总控对话',
        opCmdD: '直达该席位正在值班的总控会话',
        syCmd: '将「{name}」未读动态发给总控',
        syCmdD: '把待读动态发给总控汇总并清空提醒',
        staleTask: '任务已变化，请刷新并核对目标',
        createdOnly: '任务已创建，启动失败',
        alreadyAt: '已在「{stage}」',
        unShort: '{n} 待读',
        dkSy: '发给总控',
        dkSyT: '将动态发给当前总控对话汇总，并清空提醒',
        dkDm: '标为已读',
        dkDmI: '忽略此动态',
        rRun: '发起复盘',
        rDm: '忽略复盘',
        rTag: '待复盘',
        idleD: '尚未启动会话',
        cadD: '每 {n} 天',
        stRd: '可验收',
        stFn: '待核实',
        sg_todo: '待办',
        sg_prog: '进行中',
        sg_wait: '待我处理',
        sg_rev: '待验收',
        sg_done: '已完成',
        sg_canc: '已取消',
        rr_error: '出错复盘',
        rr_interrupted: '中断复盘',
        rr_stale_spec_block: '规格阻塞',
        rr_high_turns: '长对话复盘',
        rr_sample_1_in_5: '抽样复盘',
        rr_owner_handoff: '交由总控处理',
        rr_manual: '手动复盘',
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
        rs_approval: '等待审批',
        rs_question: '等待回复',
        rs_plan_review: '等待确认方案',
        rs_error: '执行出错',
        rs_interrupted: '已中断',
        rs_blocked: '已阻塞',
        rs_max_tokens: '达到上下文上限',
        kd_needs_attention: '待处理',
        kd_turn_ready: '已完成本轮',
        kd_retro_candidate: '待复盘',
        kd_routine_due: '到期巡检',
        kd_desk_mail: '跨席位消息',
        tmNow: '刚刚',
        tmM: '{n} 分钟前',
        tmH: '{n} 小时前',
        tmD: '{n} 天前',
        sub: '按项目或领域隔离上下文、知识库与任务派发。',
        moreN: '展开其余 {n} 项',
        less: '收起',
        tv_cos_dispatch: '派发任务',
        tv_cos_overview: '读取席位态势',
        tv_cos_steer: '跟进任务',
        tv_cos_shift: '席位换班',
        tv_cos_wiki: '席位 Wiki',
        tv_cos_artifact: '送审决策稿',
        tv_cos_worker_inspect: '检查工作会话',
        tv_cos_desk_send: '跨席位发信',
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
        wt_default: '主力',
        wt_fast: '轻量',
        wt_custom: '自定义',
        opWrk: '打开会话',
        opBd: '在看板中打开',
        openArtifact: '打开作品',
        artifactUnavailable: '请先启用作品插件。',
        opWk: '打开 Wiki',
        opDk: '打开席位',
        cancel: '取消',
        loading: '加载中…',
        retryLoad: '重试',
        okTak: '已绑定为「{name}」总控。',
        okSh: '「{name}」已开启新班次。',
        okSy: '已发给「{name}」处理。',
        okDm: '已标为已读。',
        okRt: '已发起复盘。',
        okRDm: '已忽略复盘。',
        okPs: '已暂停值班。',
        okRs: '已恢复值班。',
        okDn: '已标记为完成。',
        okMv: '已移至「{stage}」。',
        okCn: '任务已取消。',
        okDlT: '任务已删除。',
        okRn: '已触发例行任务。',
        okCp: '已复制 {id}。',
        err: '操作失败：{msg}',
        alTip: '总控席位有 {n} 项待处理',
        unTip: '总控席位有 {n} 条未读动态',
        rowTag: '总控',
        rowHdAct: '总控席位 · {name}（活跃班次）',
        rowHdHis: '总控席位 · {name}（历史班次）',
        hvRun: '运行 {n}',
        hvBlk: '阻塞 {n}',
        hvIdle: '当前空闲',
        sbSec: '总控席位',
        sbGo: '直达活跃总控对话：{name}',
        sbAl: '告警 {n}',
        sbTgl: '展开或折叠总控席位',
      },
    }

    const svgProps = s => ({
      width: s, height: s, viewBox: '0 0 24 24', fill: 'none',
      stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    })

    function IconCompass({ size = 16 }) {
      return h('svg', svgProps(size),
        h('circle', { cx: 12, cy: 12, r: 9 }),
        h('polygon', { points: '15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2' }),
        h('circle', { cx: 12, cy: 12, r: 1.2, fill: 'currentColor', stroke: 'none' }))
    }

    function IconShift({ size = 14 }) {
      return h('svg', svgProps(size),
        h('path', { d: 'M3 12a9 9 0 0 1 15.4-6.36L21 8' }),
        h('path', { d: 'M21 3v5h-5' }),
        h('path', { d: 'M21 12a9 9 0 0 1-15.4 6.36L3 16' }),
        h('path', { d: 'M8 16H3v5' }))
    }

    function IconBoardMini({ size = 14 }) {
      return h('svg', svgProps(size),
        h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2 }),
        h('line', { x1: 9, y1: 4, x2: 9, y2: 20 }),
        h('line', { x1: 15, y1: 4, x2: 15, y2: 20 }))
    }

    const colorDot = (color, cls = 'cos-dt') => h('span', { className: cls, style: { background: color || '#6366f1' }, 'aria-hidden': true })

    const tf = (tFn, key, vars) => {
      let s = tFn(key)
      if (!vars) return s
      for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
      return s
    }

    const wrapTip = (label, node, side = 'top') => (Tooltip && label ? h(Tooltip, { label, side, delayMs: 420, portal: true }, node) : node)

    const trLookup = (tr, prefix, raw) => {
      if (!raw) return ''
      const key = `${prefix}${String(raw).toLowerCase().replaceAll('-', '_')}`
      const out = tr(key)
      return out === key ? (prefix === 'rs_' ? String(raw) : '') : out
    }

    const relTime = (tr, ts) => {
      const n = Number(ts)
      if (!Number.isFinite(n) || n <= 0) return ''
      const sec = Math.max(0, Math.floor((Date.now() - n) / 1000))
      if (sec < 60) return tr('tmNow')
      if (sec < 3600) return tf(tr, 'tmM', { n: Math.floor(sec / 60) })
      if (sec < 86400) return tf(tr, 'tmH', { n: Math.floor(sec / 3600) })
      return tf(tr, 'tmD', { n: Math.floor(sec / 86400) })
    }

    const STAGE_KEY = { Todo: 'sg_todo', 'In Progress': 'sg_prog', 'Needs Me': 'sg_wait', Review: 'sg_rev', Done: 'sg_done', Cancelled: 'sg_canc' }
    const stageLabel = (tr, name) => (name && STAGE_KEY[name] ? tr(STAGE_KEY[name]) : (name || ''))
    const stagesForProject = (stages, projectId) => {
      const list = Array.isArray(stages) ? stages : []
      const own = projectId ? list.filter(s => s.projectId === projectId) : []
      const scoped = own.length > 0 ? own : list.filter(s => !s.projectId)
      const order = { unstarted: 0, started: 1, completed: 2, cancelled: 3 }
      return scoped.toSorted((a, b) => ((order[a.category] ?? 9) - (order[b.category] ?? 9)) || ((a.position ?? 0) - (b.position ?? 0)))
    }
    const mkIcon = (Comp, size = 13) => (Comp ? h(Comp, { size }) : undefined)
    const copyIdText = async text => {
      if (!text) return false
      if (isFn(writeClipboard)) {
        try { return (await writeClipboard(text)) !== false } catch {}
      }
      return false
    }

    const clippedText = (className, text, style) => h('span', { className, style, title: text }, text)
    const inboxTitle = (tr, it) => [it.title || it.subject, it.identifier].filter(Boolean).join(' · ') || trLookup(tr, 'kd_', it.kind) || tr('kd_needs_attention')

    const inboxDetail = (tr, it) => {
      const reason = it.kind === 'retro_candidate'
        ? (trLookup(tr, 'rr_', it.attentionReason) || tr('rTag'))
        : (it.attentionReason ? trLookup(tr, 'rs_', it.attentionReason) : trLookup(tr, 'kd_', it.kind))
      const parts = [reason, relTime(tr, it.ts)].filter(Boolean)
      return parts.join(' · ') || ''
    }

    const reviewDetail = (tr, r) => [
      r.identifier, tr((r.reviewStatus ?? r.state) === 'ready' ? 'stRd' : 'stFn'),
      stageLabel(tr, r.stage), relTime(tr, r.settledAt || r.updatedAt),
    ].filter(Boolean).join(' · ')

    const retroDetail = (tr, q) => [q.identifier, trLookup(tr, 'rr_', q.attentionReason) || tr('rTag'), relTime(tr, q.ts)].filter(Boolean).join(' · ')

    const COS_NOTICE_KINDS = new Set(['chief-of-staff', 'chief-of-staff-auto-relay', 'chief-of-staff-reply-only'])
    const COS_RECEIPT_TOOLS = new Set(['cos_dispatch', 'cos_steer', 'cos_artifact', 'cos_shift', 'board_write'])
    const isCosNoticeData = data => Boolean(data && typeof data === 'object' && COS_NOTICE_KINDS.has(data.source?.kind))
    const matchCosReceiptTool = (raw, includeBoard) => {
      if (typeof raw !== 'string' || !raw) return false
      const name = COS_RECEIPT_TOOLS.has(raw) ? raw : (raw.split(/[.:/]|__/).pop() || '')
      return COS_RECEIPT_TOOLS.has(name) && (includeBoard || name !== 'board_write')
    }
    const turnHasCosTool = (snapshot, turnNum, includeBoard) => {
      if (!snapshot || typeof turnNum !== 'number') return false
      const keys = snapshot.locations?.getTurn?.(turnNum)
      if (!Array.isArray(keys) || keys.length === 0) return false
      const seen = new Set()
      const scan = (block, depth) => {
        if (!block || typeof block !== 'object' || depth > 16) return false
        if (block.callId) {
          if (seen.has(block.callId)) return false
          seen.add(block.callId)
        }
        if (matchCosReceiptTool(block.name || block.call?.name || '', includeBoard)) return true
        if (Array.isArray(block.subCalls)) {
          for (const child of block.subCalls) {
            if (scan(child, depth + 1)) return true
          }
        }
        return false
      }
      for (const k of keys) {
        const node = snapshot.nodes?.get?.(k)
        if (node?.kind === 'tool-call' && node.data?.root && scan(node.data.root, 0)) return true
      }
      return false
    }

    const extractToolText = block => {
      const list = Array.isArray(block?.content) ? block.content : (Array.isArray(block?.result?.content) ? block.result.content : null)
      if (list) return list.filter(c => c?.type === 'text' && isStr(c.text)).map(c => c.text).join('\n')
      return isStr(block?.result?.text) ? block.result.text : ''
    }

    const isFn = v => typeof v === 'function'
    const isComp = v => isFn(v) || (Boolean(v) && typeof v === 'object' && '$$typeof' in v)
    const isStr = v => typeof v === 'string'
    const btn = (p, ...c) => h(Button, { size: 'sm', ...p }, ...c)
    const part = (p, o, ...c) => h('span', { 'data-row-part': p, ...o }, ...c)

    const sortInboxItems = items => (Array.isArray(items) ? items.toSorted((a, b) => {
      const au = a?.kind === 'needs_attention' ? 1 : 0
      const bu = b?.kind === 'needs_attention' ? 1 : 0
      if (au !== bu) return bu - au
      return (Number(b?.ts) || 0) - (Number(a?.ts) || 0)
    }) : [])

    const inboxIcon = (it, dotSize = 10) => {
      if (it?.kind === 'needs_attention') return h(StateDot, { state: it.attentionReason === 'error' ? 'error' : 'warning', size: dotSize })
      if (it?.kind === 'retro_candidate' && IconSparkleRegular) return h(IconSparkleRegular, { size: dotSize + 4 })
      if (it?.kind === 'routine_due' && IconClockOutlineRegular) return h(IconClockOutlineRegular, { size: dotSize + 4 })
      return h(StateDot, { state: 'done', size: dotSize })
    }

    const deskAlertStats = view => {
      if (!view) return { blocked: 0, unread: 0, urgentInbox: 0, hasWarning: false }
      const keys = new Set()
      for (const r of (view.buckets?.needsAttention ?? [])) keys.add(r.taskId || r.sessionId || r.identifier || '')
      let urgentInbox = 0
      const unreadList = view.unconsumedInbox ?? []
      for (const e of unreadList) {
        if (e?.kind === 'needs_attention') {
          urgentInbox += 1
          keys.add(e.taskId || e.sessionId || e.id || '')
        }
      }
      keys.delete('')
      const blocked = Math.max(keys.size, (view.buckets?.needsAttention?.length ?? 0), urgentInbox)
      return { blocked, unread: unreadList.length, urgentInbox, hasWarning: blocked > 0 }
    }

    function getPanelNavBus() {
      const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
      if (!root) return null
      const key = Symbol.for('dsh-plugins.panel-nav.v1')
      if (!root[key]) {
        let seq = 0
        const latest = new Map()
        const listeners = new Map()
        root[key] = {
          version: 1,
          navigate(panelId, target = null) {
            if (typeof panelId !== 'string' || !panelId) return { seq: 0, handled: false }
            seq += 1
            const entry = { panelId, target: target && typeof target === 'object' ? { ...target } : null, seq, ts: Date.now() }
            latest.set(panelId, entry)
            let handled = false
            const set = listeners.get(panelId)
            if (set) {
              for (const fn of Array.from(set)) {
                try {
                  if (fn(entry) === true) handled = true
                } catch {}
              }
            }
            return { seq, handled }
          },
          peek(panelId) {
            return latest.get(panelId) ?? null
          },
          subscribe(panelId, fn) {
            if (typeof panelId !== 'string' || !panelId || typeof fn !== 'function') return () => {}
            let set = listeners.get(panelId)
            if (!set) { set = new Set(); listeners.set(panelId, set) }
            set.add(fn)
            return () => {
              set.delete(fn)
              if (set.size === 0) listeners.delete(panelId)
            }
          },
        }
      }
      return root[key]
    }

    const shallowEq = (a, b) => {
      if (Object.is(a, b)) return true
      if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
      if (Array.isArray(a) || Array.isArray(b)) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
        for (let i = 0; i < a.length; i += 1) if (!Object.is(a[i], b[i])) return false
        return true
      }
      const ak = Object.keys(a)
      const bk = Object.keys(b)
      if (ak.length !== bk.length) return false
      for (let i = 0; i < ak.length; i += 1) {
        const k = ak[i]
        if (!Object.prototype.hasOwnProperty.call(b, k) || !Object.is(a[k], b[k])) return false
      }
      return true
    }

    const panelRow = ({ cls, icon, title, detail, tip, onClick, onContextMenu, trail, menu }) => {
      const body = [
        icon ? part('icon', { 'aria-hidden': true }, icon) : null,
        detail ? part('lines', null, part('content', null, title), part('detail', null, detail)) : part('content', null, title),
      ]
      return h('div', {
        'data-session-panel-row': '',
        ...(cls ? { className: cls } : {}),
        ...(onContextMenu ? { onContextMenu } : {}),
        ...(tip ? { title: tip } : {}),
      },
      onClick ? h('button', { type: 'button', 'data-row-part': 'body', onClick }, ...body) : h('div', { 'data-row-part': 'body' }, ...body),
      trail ? part('trailing', null, trail) : null,
      menu ? part('menu', null, menu) : null)
    }

    return {
      name: NS,
      inject: ['locale', 'slots', 'remote', 'remote.models', 'sessions', 'uiWorkspace'],
      apply(ctx) {
        const offLocale = ctx.locale.register(NS, COPY)
        const t = ctx.locale.bind(NS)
        const getFetch = () => (isFn(globalThis.fetch) ? globalThis.fetch.bind(globalThis) : (ctx.get('remote')?.fetch?.bind(ctx.get('remote')) ?? null))
        const loadModelCatalog = async () => {
          const models = ctx.remote?.models ?? ctx.get('remote')?.models
          if (!isFn(models?.catalog)) return null
          const res = await models.catalog()
          if (!res?.ok) throw new Error(res?.error?.message || 'Model catalog unavailable')
          return res.value
        }

        let mutationSeq = 0
        let toastSeq = 0
        let toastTimer = null

        const fetchJson = async (path, opts = {}) => {
          const fn = getFetch()
          if (!fn) throw new Error('Network unavailable')
          const reqPath = path.startsWith('/') ? path : `/${path}`
          const method = opts.method || 'GET'
          const res = await fn(reqPath, {
            method,
            cache: 'no-store',
            headers: opts.body ? { 'content-type': 'application/json' } : undefined,
            body: opts.body ? JSON.stringify(opts.body) : undefined,
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok || data?.ok === false) throw Object.assign(new Error(data?.message || data?.error || `HTTP ${res.status}`), { status: res.status })
          if (method.toUpperCase() !== 'GET' && !opts.readOnly) {
            mutationSeq += 1
            lastStateEtag = null
          }
          return data
        }

        let snap = {
          loaded: false,
          busy: false,
          boardConnected: false,
          defaultDeskId: 'default',
          desks: [],
          fleet: [],
          templates: [],
          executionTargets: [],
          sessionMap: new Map(),
          sidebarDesks: [],
          totalOwnerAlertCount: 0,
          allBoardProjects: [],
          allBoardStages: [],
          projectClaimMap: {},
          dispatchedSessions: {},
          jumpRev: 0,
          selectedDeskId: 'default',
          pendingOpenModal: null,
          pendingOpenTab: null,
          pendingWikiPage: null,
          toast: null,
        }
        const listeners = new Set()
        let pollTimer = null
        let pollIntervalMs = 0
        let activePanelCount = 0
        let lastStateEtag = null
        let lastWakeAt = 0
        let inflight = null
        let inflightSeq = 0
        let refreshQueued = false
        let disposed = false

        const notify = () => {
          for (const fn of listeners) { try { fn() } catch {} }
          if (typeof window !== 'undefined') { try { window.dispatchEvent(new CustomEvent('dsh:cos')) } catch {} }
        }

        const sameSessionFact = (a, b) => Boolean(a && b)
          && a.deskId === b.deskId
          && a.deskName === b.deskName
          && a.color === b.color
          && a.paused === b.paused
          && a.role === b.role
          && a.runningCount === b.runningCount
          && a.blockedCount === b.blockedCount
          && a.alertCount === b.alertCount

        const sameSidebarDesk = (a, b) => Boolean(a && b)
          && a.id === b.id
          && a.name === b.name
          && a.color === b.color
          && a.paused === b.paused
          && a.activeSessionId === b.activeSessionId
          && a.runningCount === b.runningCount
          && a.alertCount === b.alertCount

        const buildDeskIndexes = (desks, prevMap, prevSidebar) => {
          const list = Array.isArray(desks) ? desks : []
          const nextMap = new Map()
          const nextSidebar = []
          for (const view of list) {
            const d = view?.desk
            if (!d) continue
            const runningCount = Array.isArray(view.buckets?.running) ? view.buckets.running.length : 0
            const blockedCount = Array.isArray(view.buckets?.needsAttention) ? view.buckets.needsAttention.length : 0
            const alertCount = d.paused ? 0 : (Number(view.ownerAlertCount) || 0)
            const color = d.color || '#6366f1'
            const deskName = d.name || d.id
            const paused = Boolean(d.paused)
            const hist = Array.isArray(d.historySessionIds) ? d.historySessionIds : []
            for (const hid of hist) {
              if (!hid || nextMap.has(hid)) continue
              const cand = { deskId: d.id, deskName, color, paused, role: 'history', runningCount, blockedCount, alertCount }
              const prev = prevMap?.get(hid)
              nextMap.set(hid, sameSessionFact(prev, cand) ? prev : cand)
            }
            if (d.activeSessionId) {
              const cand = { deskId: d.id, deskName, color, paused, role: 'active', runningCount, blockedCount, alertCount }
              const prev = prevMap?.get(d.activeSessionId)
              nextMap.set(d.activeSessionId, sameSessionFact(prev, cand) ? prev : cand)
            }
            if (d.activeSessionId || runningCount > 0 || alertCount > 0) {
              nextSidebar.push({
                id: d.id,
                name: deskName,
                color,
                paused,
                activeSessionId: d.activeSessionId || '',
                runningCount,
                alertCount,
              })
            }
          }
          const reuseSidebar = Array.isArray(prevSidebar)
            && prevSidebar.length === nextSidebar.length
            && prevSidebar.every((it, i) => sameSidebarDesk(it, nextSidebar[i]))
          return { sessionMap: nextMap, sidebarDesks: reuseSidebar ? prevSidebar : nextSidebar }
        }

        const setSnap = patch => {
          const next = { ...snap, ...patch }
          if (patch && Object.prototype.hasOwnProperty.call(patch, 'desks')) {
            const idx = buildDeskIndexes(next.desks, snap.sessionMap, snap.sidebarDesks)
            next.sessionMap = idx.sessionMap
            next.sidebarDesks = idx.sidebarDesks
          }
          snap = next
          notify()
        }

        const clearToastTimer = () => {
          if (toastTimer !== null) {
            clearTimeout(toastTimer)
            toastTimer = null
          }
        }

        const clearToast = id => {
          if (id !== undefined && snap.toast?.id !== id) return
          clearToastTimer()
          if (snap.toast !== null) setSnap({ toast: null })
        }

        const pushToast = (text, tone = 'info') => {
          if (!text) return
          if (isComp(Toast)) {
            clearToastTimer()
            toastSeq += 1
            const id = toastSeq
            const holdMs = tone === 'error' ? 4500 : 3000
            const durationMs = holdMs + TOAST_FADE_MS
            const expiresAt = Date.now() + durationMs
            setSnap({ toast: { id, text, tone, holdMs, expiresAt } })
            if (typeof setTimeout === 'function') {
              toastTimer = setTimeout(() => {
                toastTimer = null
                clearToast(id)
              }, durationMs + TOAST_TTL_BUFFER_MS)
            }
          } else if (tone === 'success') {
            Toast?.success?.(text)
          } else if (tone === 'error') {
            Toast?.error?.(text)
          }
        }

        const toastOk = msg => pushToast(msg, 'success')
        const toastErr = err => pushToast(tf(t, 'err', { msg: err?.message ?? String(err) }), 'error')

        const findViewBySession = (s, sid, includeHistory = false) => {
          const entry = s.sessionMap.get(sid)
          return entry && (includeHistory || entry.role === 'active') ? s.desks.find(v => v.desk.id === entry.deskId) ?? null : null
        }
        const findViewById = (s, id) => (id ? s.desks.find(v => v?.desk?.id === id) : null) ?? s.desks.find(v => v?.desk?.id === s.defaultDeskId) ?? s.desks[0] ?? null
        const resolveDeskIdForProject = (s, pid) => (pid && s.projectClaimMap?.[pid]?.deskId) || s.defaultDeskId || 'default'

        const applyDeskInboxLocal = (deskId, nextInbox) => {
          if (!Array.isArray(nextInbox)) return
          const desks = snap.desks.map(v => {
            if (v?.desk?.id !== deskId) return v
            const unconsumedInbox = nextInbox.filter(e => !e.consumedAt && !e.dismissedAt)
            const retroQueue = nextInbox.filter(e => e.kind === 'retro_candidate' && !e.dismissedAt)
            const keys = new Set((v.buckets?.needsAttention ?? []).map(r => r.taskId || r.sessionId).filter(Boolean))
            for (const e of unconsumedInbox) if (e.audience === 'owner') keys.add(e.taskId || e.sessionId || e.id)
            return { ...v, inbox: nextInbox, unconsumedInbox, retroQueue, ownerAlertCount: keys.size }
          })
          const totalOwnerAlertCount = desks.reduce((acc, v) => acc + (v.desk?.paused ? 0 : (v.ownerAlertCount || 0)), 0)
          setSnap({ desks, totalOwnerAlertCount })
        }

        const refresh = async () => {
          const fn = getFetch()
          if (disposed || !fn) return snap
          if (inflight) {
            if (mutationSeq !== inflightSeq) refreshQueued = true
            return inflight
          }
          const reqSeq = mutationSeq
          inflightSeq = reqSeq
          const headers = lastStateEtag ? { 'if-none-match': lastStateEtag } : undefined
          inflight = fn('/chief-of-staff/state', { method: 'GET', cache: 'no-store', headers }).then(async res => {
            if (disposed) return snap
            if (res.status === 304) {
              const etag = res.headers?.get?.('etag')
              if (etag) lastStateEtag = etag
              return snap
            }
            const data = await res.json().catch(() => ({}))
            if (!res.ok || data?.ok === false || disposed) return snap
            const etag = res.headers?.get?.('etag')
            if (etag) lastStateEtag = etag
            const desks = Array.isArray(data.desks) ? data.desks : []
            const defId = data.defaultDeskId || desks[0]?.desk?.id || 'default'
            const curSelected = desks.some(v => v.desk?.id === snap.selectedDeskId) ? snap.selectedDeskId : defId
            setSnap({
              loaded: true,
              boardConnected: Boolean(data.boardConnected),
              defaultDeskId: defId,
              desks,
              fleet: Array.isArray(data.fleet) ? data.fleet : [],
              templates: Array.isArray(data.templates) ? data.templates : [],
              executionTargets: Array.isArray(data.executionTargets) ? data.executionTargets : [],
              totalOwnerAlertCount: Number(data.totalOwnerAlertCount) || 0,
              allBoardProjects: Array.isArray(data.allBoardProjects) ? data.allBoardProjects : [],
              allBoardStages: Array.isArray(data.allBoardStages) ? data.allBoardStages : [],
              projectClaimMap: data.projectClaimMap && typeof data.projectClaimMap === 'object' ? data.projectClaimMap : {},
              dispatchedSessions: data.dispatchedSessions && typeof data.dispatchedSessions === 'object' && !Array.isArray(data.dispatchedSessions) ? data.dispatchedSessions : {},
              selectedDeskId: curSelected,
            })
            return snap
          }).catch(() => snap).finally(() => {
            inflight = null
            if (!disposed && (refreshQueued || mutationSeq !== reqSeq)) {
              refreshQueued = false
              void refresh()
            }
          })
          return inflight
        }

        const stopPolling = () => {
          if (pollTimer) { clearInterval(pollTimer); pollTimer = null; pollIntervalMs = 0 }
        }

        const syncPolling = () => {
          if (disposed || listeners.size === 0 || (typeof document !== 'undefined' && document.hidden)) { stopPolling(); return }
          if (typeof setInterval !== 'function') return
          const targetMs = activePanelCount > 0 ? PANEL_POLL_MS : POLL_MS
          if (pollTimer && pollIntervalMs === targetMs) return
          stopPolling()
          pollIntervalMs = targetMs
          pollTimer = setInterval(() => { if (!(typeof document !== 'undefined' && document.hidden) && listeners.size > 0) void refresh() }, targetMs)
        }

        const enterActivePanel = () => {
          activePanelCount += 1
          syncPolling()
          return () => { activePanelCount = Math.max(0, activePanelCount - 1); syncPolling() }
        }

        const onWakeRefresh = () => {
          if (disposed) return
          if (typeof document !== 'undefined' && document.hidden) { stopPolling(); return }
          syncPolling()
          const now = Date.now()
          if (listeners.size === 0 || now - lastWakeAt < WAKE_THROTTLE_MS) return
          lastWakeAt = now
          void refresh()
        }

        if (typeof document !== 'undefined') document.addEventListener?.('visibilitychange', onWakeRefresh)
        if (typeof window !== 'undefined') window.addEventListener?.('focus', onWakeRefresh)

        const subscribe = fn => {
          listeners.add(fn)
          if (!snap.loaded && (typeof document === 'undefined' || !document.hidden)) void refresh()
          syncPolling()
          return () => { listeners.delete(fn); syncPolling() }
        }

        const useLocaleRev = () => React.useSyncExternalStore(
          fn => ctx.locale.subscribe(fn),
          () => ctx.locale.getSnapshot().revision,
          () => 0,
        )

        const EMPTY_LIST = Object.freeze([])

        const useSlice = selector => {
          useLocaleRev()
          const cacheRef = React.useRef({ has: false, val: undefined })
          const getSelection = () => {
            const next = selector(snap)
            const c = cacheRef.current
            if (c.has && shallowEq(c.val, next)) return c.val
            c.has = true
            c.val = next
            return next
          }
          return React.useSyncExternalStore(subscribe, getSelection, getSelection)
        }

        const jumpedFromDesk = new Map()
        let jumpRev = 0

        const recordJumpOrigin = (targetSid, fromDeskId) => {
          if (!isStr(targetSid) || !targetSid || !isStr(fromDeskId) || !fromDeskId) return
          const prev = jumpedFromDesk.get(targetSid)
          if (prev !== undefined) jumpedFromDesk.delete(targetSid)
          jumpedFromDesk.set(targetSid, fromDeskId)
          while (jumpedFromDesk.size > MAX_JUMP_ORIGINS) {
            const oldest = jumpedFromDesk.keys().next().value
            if (oldest === undefined) break
            jumpedFromDesk.delete(oldest)
          }
          if (prev !== fromDeskId) {
            jumpRev += 1
            setSnap({ jumpRev })
          }
        }

        const resolveReturnDeskId = (s, sid) => {
          if (!sid || findViewBySession(s, sid)) return ''
          const deskId = s.dispatchedSessions?.[sid] || jumpedFromDesk.get(sid) || ''
          if (!deskId) return ''
          return s.desks.some(v => v?.desk?.id === deskId) ? deskId : ''
        }

        const openSession = (sid, fromDeskId = null) => {
          if (!sid) return
          if (isStr(fromDeskId) && fromDeskId) recordJumpOrigin(sid, fromDeskId)
          ctx.get('uiWorkspace')?.openSession?.(sid)
          ctx.get('layout')?.selectPanel?.(null)
          void Promise.resolve(ctx.get('sessions')?.refresh?.()).catch(() => {})
        }

        const openArtifact = (artifactId, sessionId) => {
          if (typeof artifactId !== 'string' || !/^[\w-]{1,160}$/.test(artifactId)) return
          const result = getPanelNavBus()?.navigate('artifacts', { artifactId, sessionId })
          if (!result?.handled) toastErr(t('artifactUnavailable'))
        }

        const navigatePanel = (panelId, target = null) => {
          const res = getPanelNavBus()?.navigate(panelId, target)
          if (!res?.handled) ctx.get('layout')?.selectPanel?.(panelId)
          return Boolean(res?.handled)
        }

        const openBoard = (target = null) => navigatePanel('task-board', target && typeof target === 'object' ? target : (target ? { taskId: target } : null))

        const deskBoardTarget = desk => (desk?.id
          ? {
              deskId: desk.id,
              ...(desk.scope === 'standalone' && desk.defaultProjectId
                ? { projectId: desk.defaultProjectId }
                : (desk.scope === 'projects' && desk.projectIds?.length === 1 ? { projectId: desk.projectIds[0] } : null)),
            }
          : null)

        const openBoardTask = (r, sid = '', source) => openBoard({
          source,
          ...(r?.taskId || r?.identifier ? { taskId: r.taskId || r.identifier } : {}),
          ...(r?.projectId ? { projectId: r.projectId } : {}),
          ...(sid ? { sessionId: sid } : {}),
        })

        const openBoardRoutine = (r, sid = '', source) => openBoard({
          source,
          layout: 'routines',
          ...(r?.routineId || r?.identifier ? { routineId: r.routineId || r.identifier } : {}),
          ...(r?.projectId ? { projectId: r.projectId } : {}),
          ...(sid ? { sessionId: sid } : {}),
        })

        const openDeskPanel = (deskId = null, modalMode = null, tab = null, wikiPage = null, switchPanel = true) => {
          const patch = { ...(deskId ? { selectedDeskId: deskId } : {}), ...(modalMode ? { pendingOpenModal: modalMode } : {}), ...(tab ? { pendingOpenTab: tab } : {}), ...(wikiPage ? { pendingWikiPage: wikiPage } : {}) }
          if (Object.keys(patch).length > 0) setSnap(patch)
          if (switchPanel) ctx.get('layout')?.selectPanel?.(PANEL_ID)
        }

        const openItemTarget = (it, deskId, sid = '', source) => {
          const fromId = deskId || findViewBySession(snap, sid)?.desk?.id || null
          if (it?.sessionId) openSession(it.sessionId, fromId)
          else if (it?.kind === 'routine_due' && (it.routineId || it.identifier)) openBoardRoutine(it, sid, source)
          else if (it?.taskId || it?.identifier) openBoardTask(it, sid, source)
          else openDeskPanel(deskId)
        }

        const navBus = getPanelNavBus()
        const applyNav = (entry, switchPanel) => {
          const tg = entry?.target ?? {}
          const str = v => (isStr(v) && v ? v : null)
          const deskId = str(tg.deskId) || (str(tg.projectId) ? resolveDeskIdForProject(snap, tg.projectId) : null)
          const wikiPage = str(tg.wikiPage)
          if (tg.filters || snap.pendingReturn) setSnap({ pendingReturn: tg.filters ? tg : null })
          openDeskPanel(deskId, str(tg.modal), str(tg.tab) || (wikiPage ? 'wiki' : null), wikiPage, switchPanel)
          return true
        }
        const offNav = navBus ? navBus.subscribe(PANEL_ID, entry => applyNav(entry, true)) : null
        if (navBus) {
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) applyNav(pendingNav, false)
        }

        const runBusy = async fn => {
          setSnap({ busy: true })
          try { return await fn() } catch (err) { toastErr(err); return null } finally { setSnap({ busy: false }) }
        }

        const activateSession = (opts = {}) => runBusy(async () => {
          const res = await fetchJson('/chief-of-staff/activate', { method: 'POST', body: opts })
          await refresh()
          if (res.sessionId && opts.open !== false) openSession(res.sessionId)
          return res
        })

        const triggerShift = (deskId, opts = '') => runBusy(async () => {
          const view = findViewById(snap, deskId)
          const extra = isStr(opts) ? { handoffNote: opts } : (opts || {})
          const handoffNote = isStr(extra.handoffNote) ? extra.handoffNote : ''
          const rawSel = extra.modelSelection
          const modelSelection = rawSel && isStr(rawSel.provider) && rawSel.provider.trim() && isStr(rawSel.model) && rawSel.model.trim()
            ? {
                provider: rawSel.provider.trim(),
                model: rawSel.model.trim(),
                ...(isStr(rawSel.reasoningEffort) && rawSel.reasoningEffort.trim()
                  ? { reasoningEffort: rawSel.reasoningEffort.trim() }
                  : {}),
              }
            : undefined
          const res = await fetchJson('/chief-of-staff/shift', {
            method: 'POST',
            body: {
              deskId: view?.desk?.id,
              handoffNote,
              sendKickoff: extra.sendKickoff !== false,
              ...(modelSelection ? { modelSelection } : {}),
            },
          })
          await refresh()
          if (res.sessionId) openSession(res.sessionId)
          toastOk(tf(t, 'okSh', { name: res.desk?.name || view?.desk?.name || '' }))
          return res
        })

        const syncInbox = (deskId, { dismiss = false, ids = null } = {}) => runBusy(async () => {
          const view = findViewById(snap, deskId)
          const body = { deskId, dismiss, sendToDesk: !dismiss, ...(Array.isArray(ids) && ids.length > 0 ? { ids } : { all: true }) }
          const res = await fetchJson('/chief-of-staff/consume-inbox', { method: 'POST', body })
          if (Array.isArray(res.inbox)) applyDeskInboxLocal(deskId, res.inbox)
          await refresh()
          if (dismiss) toastOk(t('okDm'))
          else if (res.sent !== false) {
            const targetView = findViewById(snap, res.deskId || deskId) || view
            if (res.sessionId && view?.desk?.activeSessionId !== res.sessionId) openSession(res.sessionId)
            toastOk(tf(t, 'okSy', { name: targetView?.desk?.name || '' }))
          }
          return res
        })

        const triggerRetro = (deskId, item) => runBusy(async () => {
          const res = await fetchJson('/chief-of-staff/retro', {
            method: 'POST',
            body: { deskId, action: 'trigger', id: item.id, taskId: item.taskId, identifier: item.identifier, sessionId: item.sessionId },
          })
          await refresh()
          if (res.sessionId) openSession(res.sessionId)
          toastOk(t('okRt'))
          return res
        })

        const dismissRetro = (deskId, id) => (id ? runBusy(async () => {
          const res = await fetchJson('/chief-of-staff/retro', { method: 'POST', body: { deskId, action: 'dismiss', id } })
          if (Array.isArray(res.inbox)) applyDeskInboxLocal(deskId, res.inbox)
          await refresh()
          toastOk(t('okRDm'))
          return res
        }) : null)

        const togglePauseDesk = desk => runBusy(async () => {
          const res = await fetchJson('/chief-of-staff/desks', { method: 'POST', body: { action: 'pause', deskId: desk.id, paused: !desk.paused } })
          await refresh()
          toastOk(res.desk?.paused ? t('okPs') : t('okRs'))
          return res
        })

        const runTaskAction = (body, okMsg) => runBusy(async () => {
          const res = await fetchJson('/chief-of-staff/task-action', { method: 'POST', body })
          await refresh()
          if (okMsg) {
            const status = res.alreadyAtTarget ? tf(t, 'alreadyAt', { stage: stageLabel(t, res.stage) }) : okMsg
            pushToast([res.taskTitle || res.title, res.identifier, res.autoStartError ? t('createdOnly') : status].filter(Boolean).join(' · '), res.autoStartError ? 'error' : 'success')
          }
          return res
        })

        const openDeskChat = async (opts = {}) => {
          const norm = isStr(opts) ? { deskId: opts } : (opts || {})
          if (!snap.loaded) await refresh()
          const targetId = norm.deskId || (norm.projectId ? resolveDeskIdForProject(snap, norm.projectId) : snap.defaultDeskId)
          const view = findViewById(snap, targetId)
          if (view?.desk?.activeSessionId) {
            setSnap({ selectedDeskId: view.desk.id })
            openSession(view.desk.activeSessionId)
            return
          }
          await activateSession({ deskId: view?.desk?.id ?? targetId, createNew: true, sendInitialBrief: true, open: true })
        }

        const handTaskToCoS = async ({ identifier, taskId, title, projectId } = {}) => {
          if (!snap.loaded) await refresh()
          const targetId = resolveDeskIdForProject(snap, projectId)
          const res = await activateSession({ deskId: targetId, projectId, open: true })
          const sid = res?.sessionId ?? findViewById(snap, targetId)?.desk?.activeSessionId
          if (!sid) return
          const ref = identifier || taskId || ''
          await fetchJson('/chief-of-staff/retro', {
            method: 'POST',
            body: {
              deskId: res?.deskId ?? targetId,
              action: 'enqueue',
              taskId: taskId ?? null,
              identifier: ref || null,
              title: title ?? null,
              projectId: projectId ?? null,
              summary: `Owner handed ${ref}${title ? ` (${title})` : ''} from Task Board to Chief of Staff`,
              reason: 'owner_handoff',
            },
          }).catch(() => {})
          await refresh()
          openSession(sid)
        }

        const bus = {
          version: 4,
          subscribe,
          isActiveSession: sid => Boolean(findViewBySession(snap, sid)),
          getActiveSessionId: deskId => findViewById(snap, deskId)?.desk?.activeSessionId ?? null,
          getSnapshot: () => ({
            loaded: snap.loaded,
            defaultDeskId: snap.defaultDeskId,
            desks: snap.desks.map(v => ({
              id: v.desk.id,
              name: v.desk.name,
              color: v.desk.color,
              scope: v.desk.scope,
              paused: v.desk.paused === true,
              projectIds: v.desk.projectIds ?? [],
              defaultProjectId: v.desk.defaultProjectId ?? null,
              runningCount: v.buckets?.running?.length ?? 0,
              alertCount: deskAlertStats(v).blocked,
            })),
            projectClaimMap: snap.projectClaimMap,
            dispatchedSessions: snap.dispatchedSessions,
          }),
          refresh: () => refresh(),
          openDesk: opts => void openDeskChat(opts),
          openDeskPanel: (deskId, modalMode, tab, wikiPage) => openDeskPanel(deskId, modalMode, tab, wikiPage),
          handTaskToCoS: info => void handTaskToCoS(info),
        }
        if (typeof window !== 'undefined') { window.__DSH_COS__ = bus; notify() }

        function CosToastHost() {
          const toast = useSlice(s => s.toast)
          if (!isComp(Toast) || !toast || toast.expiresAt <= Date.now()) return null
          return h(Toast, {
            key: toast.id,
            text: toast.text,
            tone: toast.tone === 'success' ? 'success' : undefined,
            icon: toast.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 15 }) : undefined,
            holdMs: toast.holdMs,
            onDone: () => clearToast(toast.id),
          })
        }

        function SidebarBadge({ wide, t: stT }) {
          const tr = stT ?? t
          const { total: n, blocked, unread } = useSlice(s => {
            let b = 0
            let u = 0
            for (const v of s.desks) {
              if (v?.desk?.paused) continue
              const st = deskAlertStats(v)
              b += st.blocked
              u += st.unread
            }
            return { total: s.totalOwnerAlertCount, blocked: b, unread: u }
          })
          if (n <= 0) return null
          const isWarn = blocked > 0
          const tip = isWarn ? tf(tr, 'alTip', { n: blocked }) : tf(tr, 'unTip', { n: unread || n })
          const el = h('span', { className: `cos-bd${isWarn ? ' is-w' : ''}`, 'data-wide': wide ? '' : undefined, 'aria-label': tip }, n > 99 ? '99+' : String(n))
          return wrapTip(tip, el, 'right')
        }

        function SessionRowTrailing({ sessionId, t: stT }) {
          const tr = stT ?? t
          const fact = useSlice(s => {
            const f = s.sessionMap.get(sessionId)
            return f && f.role === 'active' ? f : null
          })
          if (!fact) return null
          return h('span', {
            className: fact.paused ? 'cos-rt is-ps' : 'cos-rt',
            style: { '--cos-c': fact.color },
          }, tr('rowTag'))
        }

        function SessionRowHover({ sessionId, t: stT }) {
          const tr = stT ?? t
          const fact = useSlice(s => s.sessionMap.get(sessionId) ?? null)
          if (!fact) return null
          const parts = []
          if (fact.runningCount > 0) parts.push(tf(tr, 'hvRun', { n: fact.runningCount }))
          if (fact.blockedCount > 0) parts.push(tf(tr, 'hvBlk', { n: fact.blockedCount }))
          if (fact.paused) parts.push(tr('paused'))
          if (parts.length === 0) parts.push(tr('hvIdle'))
          return h('div', { className: 'cos-rh' },
            h('span', { className: 'cos-rh-ic', style: { '--cos-c': fact.color }, 'aria-hidden': true }, h(IconCompass, { size: 14 })),
            h('div', { className: 'cos-rh-bd' },
              h('div', { className: 'cos-rh-t' }, tf(tr, fact.role === 'active' ? 'rowHdAct' : 'rowHdHis', { name: fact.deskName })),
              h('div', { className: 'cos-rh-m' }, parts.join(' · '))))
        }

        function DeskDirectRow({ item, tr, single }) {
          const showTag = single && item.runningCount === 0 && item.alertCount === 0 && !item.paused
          return h('button', {
            type: 'button',
            className: item.paused ? 'cos-sb-r is-ps' : 'cos-sb-r',
            'aria-label': tf(tr, 'sbGo', { name: item.name }),
            onClick: () => { void openDeskChat(item.id) },
          },
          h('span', { className: 'cos-sb-ic', style: { '--cos-c': item.color }, 'aria-hidden': true }, h(IconCompass, { size: 14 })),
          h('span', { className: 'cos-sb-n', title: item.name }, item.name),
          h('span', { className: 'cos-sb-m' },
            item.runningCount > 0
              ? h('span', { className: 'cos-sb-c is-run' }, h(StateDot, { state: 'ongoing', size: 6 }), h('span', null, String(item.runningCount)))
              : null,
            item.alertCount > 0
              ? h('span', { className: 'cos-sb-c is-al' }, h(StateDot, { state: 'warning', size: 6 }), h('span', null, String(item.alertCount)))
              : null,
            item.paused && item.runningCount === 0 && item.alertCount === 0
              ? h('span', { className: 'cos-sb-p' }, tr('paused'))
              : null,
            showTag ? h('span', { className: 'cos-rt', style: { '--cos-c': item.color } }, tr('rowTag')) : null))
        }

        function SidebarDesksSection({ wide, t: stT }) {
          const tr = stT ?? t
          const items = useSlice(s => s.sidebarDesks)
          const [collapsed, setCollapsed] = React.useState(false)
          if (!wide || !Array.isArray(items) || items.length === 0) return null
          if (items.length === 1) {
            return h('div', { className: 'cos-sb' }, h(DeskDirectRow, { item: items[0], tr, single: true }))
          }
          let totalRun = 0
          let totalAl = 0
          for (const it of items) {
            totalRun += it.runningCount
            totalAl += it.alertCount
          }
          return h('div', { className: 'cos-sb' },
            h('button', {
              type: 'button',
              className: 'cos-sb-h',
              'aria-expanded': !collapsed,
              'aria-label': tr('sbTgl'),
              onClick: () => setCollapsed(v => !v),
            },
            h(collapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 12 }),
            h('span', { className: 'cos-sb-ht' }, tr('sbSec')),
            collapsed && totalRun > 0
              ? h('span', { className: 'cos-sb-c is-run' }, h(StateDot, { state: 'ongoing', size: 6 }), h('span', null, String(totalRun)))
              : null,
            collapsed && totalAl > 0
              ? h('span', { className: 'cos-sb-c is-al' }, h(StateDot, { state: 'warning', size: 6 }), h('span', null, String(totalAl)))
              : null,
            h('span', { className: 'cos-sb-cnt' }, String(items.length))),
            !collapsed
              ? h('div', { className: 'cos-sb-l' }, items.map(item => h(DeskDirectRow, { key: item.id, item, tr, single: false })))
              : null)
        }

        function ComposerDock({ sessionId, t: stT }) {
          const tr = stT ?? t
          const views = useChatViews(true)
          const slice = useSlice(s => {
            const view = findViewBySession(s, sessionId)
            if (!view) return null
            return {
              deskId: view.desk.id,
              items: view.unconsumedInbox ?? EMPTY_LIST,
              subscriptions: view.subscriptions ?? EMPTY_LIST,
              schedules: view.schedules ?? EMPTY_LIST,
              busy: s.busy,
            }
          })
          if (!slice) return null
          if (views?.ComposerDockBody) {
            return h(views.ComposerDockBody, {
              sessionId,
              deskId: slice.deskId,
              items: slice.items,
              subscriptions: slice.subscriptions,
              schedules: slice.schedules,
              busy: slice.busy,
              t: tr,
            })
          }
          if (slice.items.length <= 0) return null
          const first = sortInboxItems(slice.items)[0]
          return h('section', { className: 'cos-dk', 'data-cos-dock': slice.deskId },
            h('div', { className: 'cos-dk-c' },
              h('div', { className: 'cos-dk-h' },
                h('button', {
                  type: 'button', className: 'cos-dk-l',
                  onClick: () => openItemTarget(first, slice.deskId, sessionId),
                }, clippedText('cos-dk-t', inboxTitle(tr, first))))))
        }

        function useRowContextMenu({ tr, desk, busy = false, defaultDeskId = 'default', allBoardStages = [], sessionId = '', dismissOverlay, btnCls = 'cos-rb' }) {
          const [ctxMenu, setCtxMenu] = React.useState(null)
          const [confirmDel, setConfirmDel] = React.useState(null)
          const seqRef = React.useRef(0)
          const deskId = desk?.id ?? defaultDeskId
          const currentTask = item => {
            if (sessionId && snap.sessionMap.get(sessionId)?.role === 'history') return false
            const buckets = snap.desks.find(v => v.desk.id === (item.deskId || deskId))?.buckets
            return item.taskId && item.statusId && buckets && Object.values(buckets).some(rows =>
              Array.isArray(rows) && rows.some(r => r.taskId === item.taskId &&
                ['projectId', 'statusId', 'title', 'version', 'sessionId', 'state'].every(k => r[k] === item[k])))
          }
          const perform = (item, action, msg, extra) => {
            if (!currentTask(item)) return toastErr(tr('staleTask'))
            void runTaskAction({ action, deskId: item.deskId || deskId, taskId: item.taskId, ...extra }, msg)
          }
          const canFinish = (item, stages) => item.category !== 'completed' && stages.some(s => s.category === 'completed')
          const markDone = item => perform(item, 'mark_done', tr('okDn'))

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
                  g({ id: 'done', label: tr('mDone'), icon: mkIcon(IconCheckOutlineRegular) }, () => markDone(item))
                }
                if (stages.length > 0) {
                  g({
                    id: 'stage', label: tr('mStg'), icon: colorDot(item.stageColor || '#6b7280'),
                    submenu: stages.map(st => {
                      const id = `stg:${st.id}`
                      const cur = st.id === item.statusId
                      const lbl = stageLabel(tr, st.name)
                      handlers.set(id, () => perform(item, 'set_stage', tf(tr, 'okMv', { stage: lbl }), { statusId: st.id }))
                      return { id, label: cur ? `${lbl} ✓` : lbl, icon: colorDot(st.color || '#6b7280'), disabled: cur }
                    }),
                  })
                }
                if (canAck) {
                  g({ id: 'ack', label: tr('mAck'), icon: mkIcon(IconCloseOutlineRegular) }, () => perform(item, 'acknowledge', tr('okDm'), { sessionId: item.sessionId }))
                }
                if (!isClosed && stages.some(s => s.category === 'cancelled')) {
                  g({ id: 'canc', label: tr('mCanc'), icon: mkIcon(IconCloseOutlineRegular) }, () => perform(item, 'cancel_task', tr('okCn')))
                }
              })
              group(g => {
                if (item.sessionId && item.state !== 'running') g({ id: 'retro', label: tr('rRun'), icon: mkIcon(IconSparkleRegular) }, () => void triggerRetro(item.deskId || deskId, item))
                if (item.identifier) g({ id: 'copy', label: tf(tr, 'mCp', { id: item.identifier }), icon: mkIcon(IconCopyOutlineRegular) }, () => void copyIdText(item.identifier).then(ok => { if (ok) toastOk(tf(tr, 'okCp', { id: item.identifier })) }))
              })
              group(g => {
                g({ id: 'del', label: tr('mDel'), icon: mkIcon(IconTrashOutlineRegular), danger: true }, () => setConfirmDel({ ...item, deskId: item.deskId || deskId }))
              })
            } else if (kind === 'retro') {
              group(g => {
                g({ id: 'retro', label: tr('rRun'), icon: mkIcon(IconSparkleRegular) }, () => void triggerRetro(deskId, item))
                if (item.sessionId) g({ id: 'sess', label: tr('opWrk'), icon: chatIcon }, () => goSession(item.sessionId))
                if (item.taskId || item.identifier) g({ id: 'board', label: tr('opBd'), icon: h(IconBoardMini, { size: 13 }) }, () => goBoard(item))
              })
              group(g => {
                g({ id: 'rdm', label: tr('rDm'), icon: mkIcon(IconCloseOutlineRegular) }, () => void dismissRetro(deskId, item.id))
              })
            } else if (kind === 'routine') {
              add({ id: 'run', label: tr('mRun'), icon: mkIcon(IconPlayOutlineRegular) }, () => void runTaskAction({ action: 'run_routine', deskId, routineId: item.routineId }, tr('okRn')))
              add({ id: 'board', label: tr('opBd'), icon: h(IconBoardMini, { size: 13 }) }, () => { dismissOverlay?.(); openBoardRoutine(item, sessionId) })
            }
            return { items, handlers }
          }

          const menuBtn = (kind, item) => wrapTip(tr('more'), h('button', {
            type: 'button', className: btnCls, disabled: busy,
            'aria-label': tr('more'), 'aria-haspopup': 'menu',
            onClick: e => openFromBtn(e, kind, item),
          }, IconEllipsisOutlineRegular ? h(IconEllipsisOutlineRegular, { size: 14 }) : h('span', null, '···')), 'left')

          const doneBtn = item => item.taskId && item.statusId && canFinish(item, stagesForProject(allBoardStages, item.projectId)) && wrapTip(tr('mDone'), h('button', {
            type: 'button', className: btnCls, disabled: busy,
            'aria-label': tr('mDone'),
            onClick: e => {
              e.stopPropagation()
              markDone(item)
            },
          }, IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 13 }) : h('span', null, '✓')), 'left')

          const model = ctxMenu ? buildModel(ctxMenu) : null
          const overlay = h(React.Fragment, null,
            ctxMenu && model && model.items.length > 0 ? h(Menu, {
              key: `ctx-${ctxMenu.id}`, open: true, anchor: null, portal: true, dense: true, autoFocus: true, contextual: true,
              anchorPoint: { x: ctxMenu.x, y: ctxMenu.y }, submenuBackLabel: tr('mBk'),
              returnFocus: () => ctxMenu.triggerEl, items: model.items,
              onClose: () => setCtxMenu(null),
              onSelect: id => { setCtxMenu(null); model.handlers.get(id)?.() },
            }) : null,
            confirmDel ? h(Modal, {
              open: true, onClose: () => { if (!busy) setConfirmDel(null) },
              title: tf(tr, 'dlT', { id: confirmDel.identifier || confirmDel.title || '' }),
              closeLabel: tr('cancel'), className: 'cos-md-dlg cos-del-dlg', contentClassName: 'cos-md-ct',
              footer: h('div', { className: 'cos-mf' },
                h('span', null),
                h('div', { className: 'cos-mfr' },
                  btn({ variant: 'outline', disabled: busy, onClick: () => setConfirmDel(null) }, tr('cancel')),
                  btn({ variant: 'primary', className: 'cos-db', disabled: busy, onClick: () => {
                    const target = confirmDel
                    setConfirmDel(null)
                    perform(target, 'delete_task', tr('okDlT'))
                  } }, tr('delOk')))),
            },
            h('div', { className: 'cos-fm' },
              confirmDel.title ? h('p', { className: 'cos-fb' }, confirmDel.title) : null,
              h('p', { className: 'cos-srh' }, tr('dlH')))) : null)

          return { openAt, menuBtn, doneBtn, overlay }
        }

        function RadarPanelActions({ sessionId, t: stT }) {
          const tr = stT ?? t
          const slice = useSlice(s => {
            const view = findViewBySession(s, sessionId)
            if (!view) return null
            const alert = deskAlertStats(view)
            return {
              paused: Boolean(view.desk?.paused),
              attn: alert.blocked,
              run: view.buckets.running.length,
              rev: view.buckets.ready.length + (view.buckets.awaitingReview?.length ?? 0),
              unread: alert.unread,
            }
          })
          if (!slice) return null
          if (slice.paused) return h('span', { className: 'cos-spm' }, tr('paused'))
          if (slice.attn > 0) return h('span', { className: 'cos-spm is-w' }, `${slice.attn} ${tr('attn')}`)
          if (slice.run > 0) return h('span', { className: 'cos-spm' }, `${slice.run} ${tr('run')}`)
          if (slice.rev > 0) return h('span', { className: 'cos-spm' }, `${slice.rev} ${tr('ready')}`)
          if (slice.unread > 0) return h('span', { className: 'cos-spm' }, tf(tr, 'unShort', { n: slice.unread }))
          return null
        }

        function RadarPanelSection({ sessionId, dismissOverlay, renderFactorySlot, t: stT }) {
          const tr = stT ?? t
          const views = useChatViews(true)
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
          const hasTypedNeedsYou = Boolean(
            views?.NeedsYouRadarSection
            && ((needsYou?.counts?.total ?? 0) > 0 || (needsYou?.counts?.snoozed ?? 0) > 0),
          )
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
              (hidden > 0 || open) ? foldRow(open ? tr('less') : tf(tr, 'moreN', { n: hidden }), open, () => setExp(p => ({ ...p, [key]: !p[key] })), title) : null)
          }

          const hasLive = needsAttention.length + running.length + ready.length + awaitingReview.length + retroQueue.length + idleTasks.length + dueRoutines.length + (needsYou?.counts?.total ?? 0) > 0

          return h('div', { className: 'cos-rd', 'data-cos-radar': desk.id },
            !hasLive ? h('div', { className: 'cos-se' }, tr('empR')) : null,
            hasTypedNeedsYou
              ? h(views.NeedsYouRadarSection, { desk, needsYou, busy, sessionId, dismissOverlay })
              : group('attn', tr('attn'), needsAttention, r => h('div', { key: `${r.taskId}:${r.sessionId}` }, panelRow({
                  cls: 'cos-sw',
                  icon: h(StateDot, { state: r.reason === 'error' ? 'error' : 'warning', size: 10 }),
                  title: r.title,
                  detail: [r.identifier, trLookup(tr, 'rs_', r.reason)].filter(Boolean).join(' · '),
                  tip: r.detail || undefined,
                  onClick: () => jump(r.sessionId, r),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  menu: rowCtx.menuBtn('task', r),
                }))),
            group('run', tr('run'), running, r => h('div', { key: `${r.taskId}:${r.sessionId}` }, panelRow({
              icon: h(StateDot, { state: 'ongoing', size: 12 }),
              title: r.title,
              detail: [r.identifier, stageLabel(tr, r.stage)].filter(Boolean).join(' · '),
              onClick: () => jump(r.sessionId, r),
              onContextMenu: e => rowCtx.openAt(e, 'task', r),
              menu: rowCtx.menuBtn('task', r),
            }))),
            [ready, awaitingReview].map((rows, i) => group('rev' + i, tr(i ? 'stFn' : 'stRd'), rows, r => h('div', { key: r.taskId }, panelRow({
              icon: h(StateDot, { state: i ? 'warning' : 'done', size: 10 }),
              title: r.title,
              detail: reviewDetail(tr, r),
              onClick: () => jump(r.sessionId, r),
              onContextMenu: e => rowCtx.openAt(e, 'task', r),
              trail: i ? null : rowCtx.doneBtn(r),
              menu: rowCtx.menuBtn('task', r),
            })))),
            group('ret', tr('retQ'), retroQueue, q => h('div', { key: `q:${q.id}` }, panelRow({
              icon: h(IconSparkleRegular, { size: 14 }),
              title: q.title || q.identifier || tr('rTag'),
              detail: retroDetail(tr, q),
              onClick: () => void triggerRetro(desk.id, q),
              onContextMenu: e => rowCtx.openAt(e, 'retro', q),
              trail: wrapTip(tr('rDm'), h('button', {
                type: 'button', className: 'cos-rb', 'aria-label': tr('rDm'), disabled: busy,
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
              detail: tf(tr, 'wikiN', { n: (wiki?.pages ?? []).length }),
              onClick: () => { dismissOverlay?.(); openDeskPanel(desk.id, null, 'wiki') },
            })),
            rowCtx.overlay)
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
          const title = tr(`tv_${toolName}`) || tr('tv_cos_artifact')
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
          let state = tr('tvOk')
          if (st === 'stopped') state = tr('tvStp')
          else if (st === 'error') state = tr('tvFail')
          else if (!settled) state = tr(pending ? 'tvFind' : 'tvRun')
          else if (!payload) state = tr('tvUnknown')
          else if (result.deduplicated) state = tr('tvDup')
          else if (toolName === 'cos_dispatch') state = tr('tvDis')
          else if (toolName === 'cos_desk_send') state = tr(result.wokeSessionId ? 'tvWake' : 'tvInbox')
          else if (toolName === 'cos_steer') state = [
            result.cancelled ? tr('tvStop') : result.alreadyIdle ? tr('tvIdle') : '',
            result.prompted ? tr(result.mode === 'queue' ? 'tvQueue' : 'tvSent') : '',
          ].filter(Boolean).join(' · ') || state
          const summary = [pending ? state : subject, identifier, dispTag].filter(Boolean).join(' · ')

          const targetSid = payload?.sessionId || ''
          const inText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = st !== 'preparing' && Boolean(inText || outText)
          const isOpen = disc.expanded && expandable
          const chatViewsState = useChatViews(isOpen)
          const mkLk = (lbl, fn) => h('button', { type: 'button', className: 'cos-tv-lk', onClick: e => { e.stopPropagation(); fn() } }, lbl, h(IconRightUpOutlineRegular, { size: 12 }))
          let accessory = null
          if (st === 'ok') {
            if (targetSid) accessory = mkLk(tr('opWrk'), () => openSession(targetSid, toolName === 'cos_shift' ? null : (payload?.deskId || snap.sessionMap.get(sessionId)?.deskId || null)))
            else if (toolName === 'cos_artifact' && payload?.artifactId) accessory = mkLk(tr('openArtifact'), () => openArtifact(payload.artifactId, sessionId))
            else if (toolName === 'cos_wiki' && (payload?.deskId || payload?.path || args?.page)) accessory = mkLk(tr('opWk'), () => openDeskPanel(payload?.deskId || null, null, 'wiki', payload?.path || args?.page || 'index.md'))
            else if (payload?.taskId || payload?.identifier) accessory = mkLk(tr('opBd'), () => openBoardTask(payload, sessionId))
            else if (toolName === 'cos_overview' && payload?.desk?.id) accessory = mkLk(tr('opDk'), () => openDeskPanel(payload.desk.id))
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
              chatViewsState?.CosToolExpandedBody
                ? h(chatViewsState.CosToolExpandedBody, { toolName, st, args, payload, text, inText, outText, inspect, sessionId, t: tr })
                : h(React.Fragment, null,
                  h('div', { className: 'cos-tv-io' },
                    inText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, tr('tvIn')), h('pre', { className: 'cos-tv-p' }, inText)) : null,
                    outText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, tr('tvOut')), h('pre', { className: `cos-tv-p${st === 'error' ? ' is-e' : ''}` }, outText)) : null),
                  inspect && isComp(InspectButton) ? h(InspectButton, { label: tr('tvIns'), onClick: inspect }) : null)) : null))
        }

        let chatViews = null
        let chatPromise = null
        let offChatLocale = null
        const chatListeners = new Set()

        const chatApi = {
          t, tf, trLookup, stageLabel, stagesForProject, fetchJson, reviewDetail, deskAlertStats, deskBoardTarget,
          extractToolText, wrapTip, colorDot, isFn, isComp, isStr, clippedText,
          sortInboxItems, inboxTitle, inboxDetail, inboxIcon, syncInbox, openItemTarget, toastOk, toastErr,
          IconCompass, IconShift, IconBoardMini,
          IconChevronUpOutlineRegular, IconCloseOutlineRegular,
          useLocaleRev, useSlice, useRowContextMenu,
          findViewBySession, findViewById,
          refresh, loadModelCatalog, openSession, openArtifact, openBoard, openBoardTask, openBoardRoutine, openDeskPanel,
          openDeskChat, triggerShift, togglePauseDesk, runTaskAction,
          registerChatLocale(ns, copy) {
            offChatLocale?.()
            offChatLocale = ctx.locale.register(ns, copy)
            return offChatLocale
          },
          bindChatLocale(ns) {
            return ctx.locale.bind(ns)
          },
        }

        const initChat = mod => {
          if (!chatViews && typeof mod?.createChatViews === 'function') {
            chatViews = mod.createChatViews(chatApi)
          }
          return chatViews
        }

        const loadChat = () => {
          if (chatViews) return Promise.resolve(chatViews)
          if (typeof require.syncChunk === 'function') {
            try {
              const built = initChat(require.syncChunk('./client.chat.js'))
              if (built) return Promise.resolve(built)
            } catch {}
          }
          if (!chatPromise && typeof require.async === 'function') {
            chatPromise = require.async('./client.chat.js').then(mod => {
              const built = initChat(mod)
              for (const fn of chatListeners) fn()
              return built
            }, err => {
              chatPromise = null
              throw err
            })
          }
          return chatPromise ?? Promise.resolve(null)
        }

        const useChatViews = needed => {
          const [views, setViews] = React.useState(() => {
            if (chatViews) return chatViews
            if (needed && typeof require.syncChunk === 'function') {
              try { initChat(require.syncChunk('./client.chat.js')) } catch {}
            }
            return chatViews
          })
          React.useEffect(() => {
            if (!needed || views) return undefined
            if (chatViews) { setViews(chatViews); return undefined }
            let alive = true
            const onReady = () => { if (alive && chatViews) setViews(chatViews) }
            chatListeners.add(onReady)
            void loadChat().then(v => { if (alive && v) setViews(v) }, () => {})
            return () => { alive = false; chatListeners.delete(onReady) }
          }, [needed, views])
          return chatViews || views
        }

        const selectCosNotice = owner => (isCosNoticeData(owner?.node) ? owner.node.source : null)

        function CosEventNoticeSlot(props) {
          const views = useChatViews(true)
          if (views?.ContextNoticeRow) return h(views.ContextNoticeRow, props)
          if (isFn(props.renderFactorySlot) && props.defaultModel && props.node) {
            return props.renderFactorySlot('conversation.chat.event-notice.shell', {
              role: props.role,
              node: props.node,
              model: props.defaultModel,
              disclosure: props.disclosure,
              inBatch: props.inBatch,
            })
          }
          return null
        }

        function HeaderActionsSlot(props) {
          const active = useSlice(s => Boolean(
            findViewBySession(s, props.sessionId)
            || (s.loaded && props.sessionId && !Object.prototype.hasOwnProperty.call(s.dispatchedSessions, props.sessionId) && s.desks.some(v => !v.desk.paused)),
          ))
          const views = useChatViews(active)
          if (!active || !views?.HeaderActions) return null
          return h(views.HeaderActions, props)
        }

        function BackToDeskSlot(props) {
          const deskId = useSlice(s => resolveReturnDeskId(s, props.sessionId))
          const views = useChatViews(Boolean(deskId))
          if (!deskId || !views?.BackToDeskButton) return null
          return h(views.BackToDeskButton, { ...props, deskId })
        }

        function TurnReceiptSlot(props) {
          const isCos = useSlice(s => s.sessionMap.has(props.sessionId))
          const turnNum = typeof props.turn === 'number' ? props.turn : props.turn?.turn
          const hasReceipt = isFn(props.useChat)
            ? props.useChat(snapshot => turnHasCosTool(snapshot, turnNum, isCos))
            : false
          const views = useChatViews(hasReceipt)
          if (!hasReceipt || !views?.TurnReceiptCard) return null
          return h(views.TurnReceiptCard, props)
        }

        const mkLazyCard = key => function LazyCosCard(props) {
          const views = useChatViews(true)
          if (views?.[key]) return h(views[key], props)
          return h('div', { 'aria-busy': true, style: { padding: '14px 20px 18px', color: 'var(--dsw-alias-label-primary)' } },
            props.summary ?? null,
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 } }, h(StateDot, { state: 'ongoing', size: 13 })))
        }
        const LazyCosActionCardBody = mkLazyCard('CosActionCardBody')
        const LazyCosActionCardStreamingBody = mkLazyCard('CosActionCardStreamingBody')

        let pageComp = null
        let pagePromise = null
        let offPageLocale = null
        const pageListeners = new Set()

        const pageApi = {
          t, tf, trLookup, stageLabel, inboxTitle, inboxDetail, reviewDetail, retroDetail, relTime,
          sortInboxItems, inboxIcon, deskAlertStats, copyIdText,
          wrapTip, colorDot, isFn, isComp, isStr, IconCompass, IconShift, IconBoardMini,
          IconCheckOutlineRegular, IconChevronRightOutlineRegular, IconChevronUpOutlineRegular,
          IconCopyOutlineRegular, IconFolderOpenOutlineRegular, IconPauseOutlineRegular,
          IconPlayOutlineRegular, IconRightUpOutlineRegular,
          useLocaleRev, useSlice, useRowContextMenu, findViewById, deskBoardTarget,
          setSnap, refresh, fetchJson, loadModelCatalog, enterActivePanel, toastOk, toastErr,
          openSession, openArtifact, openBoard, openBoardTask, openBoardRoutine, openItemTarget,
          openDeskChat, triggerShift, syncInbox, triggerRetro, togglePauseDesk,
          registerPageLocale(ns, copy) {
            offPageLocale?.()
            offPageLocale = ctx.locale.register(ns, copy)
            return offPageLocale
          },
          bindPageLocale(ns) {
            return ctx.locale.bind(ns)
          },
        }

        const initPage = mod => {
          if (!pageComp && typeof mod?.createDeskMainPage === 'function') {
            pageComp = mod.createDeskMainPage(pageApi)
          }
          return pageComp
        }

        const loadPage = () => {
          if (pageComp) return Promise.resolve(pageComp)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.page.js').then(mod => {
              const built = initPage(mod)
              for (const fn of pageListeners) fn()
              return built
            }, err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise ?? Promise.resolve(null)
        }

        const LazyDeskMainPage = typeof require.syncChunk === 'function'
          ? function SyncDeskMainPage(props) {
            const Comp = initPage(require.syncChunk('./client.page.js'))
            return Comp ? Comp(props) : null
          }
          : function AsyncDeskMainPage(props) {
            const [, bump] = React.useState(0)
            const [err, setErr] = React.useState('')
            const retry = () => {
              setErr('')
              void loadPage().then(() => bump(n => n + 1), e => setErr(e?.message || String(e)))
            }
            React.useEffect(() => {
              if (pageComp) return undefined
              const onReady = () => bump(n => n + 1)
              pageListeners.add(onReady)
              void loadPage().catch(e => setErr(e?.message || String(e)))
              return () => { pageListeners.delete(onReady) }
            }, [])
            if (pageComp) return h(pageComp, props)
            return h('main', { className: 'cos-pg-ld', 'data-cos-desk': '' },
              h('span', { role: err ? 'alert' : 'status' }, err || t('loading')),
              err ? btn({ variant: 'outline', onClick: retry }, t('retryLoad')) : null)
          }

        const regSlot = (slotName, opts, comp) => ctx.slots.inject(slotName, () => ctx.slots.register({ name: slotName, ...opts }, comp))
        regSlot('sidebar.panellist', { id: PANEL_ID, order: 34, locale: NS, label: () => t('panel') }, ({ size }) => h(IconCompass, { size: size ?? 16 }))
        regSlot('sidebar.panellist.trailing', { id: PANEL_ID, locale: NS }, SidebarBadge)
        regSlot('sidebar.sections', { id: 'chief-of-staff-desks', order: 5, locale: NS }, SidebarDesksSection)
        regSlot('sidebar.session.row.trailing', { id: 'chief-of-staff-row-trailing', order: 20, locale: NS }, SessionRowTrailing)
        regSlot('sidebar.session.row.hover', { id: 'chief-of-staff-row-hover', order: 20, locale: NS }, SessionRowHover)
        regSlot('main', { key: PANEL_ID, locale: NS }, LazyDeskMainPage)
        regSlot('shell.overlay', { id: 'chief-of-staff-toast', order: 1035, locale: NS }, CosToastHost)
        ctx.slots.inject('conversation.session.panel.section', function* () {
          yield ctx.slots.register({ name: 'conversation.session.panel.section', id: PANEL_ID, order: 138, locale: NS, label: () => t('radar') }, RadarPanelSection)
          yield ctx.slots.register({ name: 'conversation.session.panel.section.actions', key: PANEL_ID, locale: NS }, RadarPanelActions)
        })
        regSlot('conversation.session.header.actions', { id: PANEL_ID, order: 15, locale: NS }, HeaderActionsSlot)
        regSlot('conversation.session.header.utilities', { id: `${PANEL_ID}-back-to-desk`, order: 5, locale: NS }, BackToDeskSlot)
        regSlot('conversation.input.dock', { id: PANEL_ID, order: 10, locale: NS }, ComposerDock)
        for (const toolKey of ['cos_dispatch', 'cos_overview', 'cos_steer', 'cos_shift', 'cos_wiki', 'cos_artifact', 'cos_worker_inspect', 'cos_desk_send', 'cos_subscribe', 'cos_adopt_session', 'cos_propose_desk']) {
          regSlot('tool.call.toolview', { key: toolKey, locale: NS, priority: -10 }, CosToolRow)
        }
        regSlot('conversation.chat.event-notice', {
          priority: -15,
          locale: NS,
          select: selectCosNotice,
        }, CosEventNoticeSlot)
        regSlot('conversation.chat.turnTail', {
          id: 'chief-of-staff-receipt',
          order: 20,
          locale: NS,
          inject: sessionId => ({ sessionId }),
        }, TurnReceiptSlot)

        ctx.inject(['actionCards'], scope => {
          const off = scope.actionCards?.register?.({
            action: 'cos_action',
            locale: NS,
            Body: LazyCosActionCardBody,
            StreamingBody: LazyCosActionCardStreamingBody,
          })
          scope.effect(() => () => { off?.() })
        })

        ctx.inject(['commandUi'], scope => {
          const spec = {
            icon: IconCompass,
            description: () => t('takeD'),
            available: () => true,
            async options(session) {
              const sid = session?.sessionId ?? ''
              await refresh()
              const active = findViewBySession(snap, sid)
              const opts = []
              if (active) {
                opts.push({ id: `shift:${active.desk.id}`, label: tf(t, 'shCmd', { name: active.desk.name }), detail: t('shCmdD') })
                if (active.unconsumedInbox.length > 0) opts.push({ id: `sync:${active.desk.id}`, label: tf(t, 'syCmd', { name: active.desk.name }), detail: t('syCmdD') })
              }
              for (const v of snap.desks) {
                if (active && v.desk.id === active.desk.id) continue
                if (v.desk.activeSessionId) opts.push({ id: `open:${v.desk.id}`, label: tf(t, 'opCmd', { name: v.desk.name }), detail: t('opCmdD') })
                if (sid) opts.push({ id: `takeover:${v.desk.id}`, label: tf(t, 'take', { name: v.desk.name }), detail: t('takeD') })
              }
              opts.push({ id: 'desk', label: t('desk'), detail: t('sub') })
              return opts
            },
            async onSelect(opt, session) {
              const sid = session?.sessionId ?? ''
              const id = String(opt?.id ?? '')
              if (id.startsWith('takeover:') && sid) {
                const deskId = id.slice(9)
                const res = await activateSession({ deskId, sessionId: sid, open: false })
                if (res?.ok) toastOk(tf(t, 'okTak', { name: res.desk?.name || deskId }))
              } else if (id.startsWith('open:')) await openDeskChat(id.slice(5))
              else if (id.startsWith('shift:')) await triggerShift(id.slice(6))
              else if (id.startsWith('sync:')) await syncInbox(id.slice(5), { dismiss: false })
              else if (id === 'desk') openDeskPanel()
            },
          }
          const off1 = scope.commandUi.register({ name: 'chief-of-staff', ...spec })
          const off2 = scope.commandUi.register({ name: 'cos', ...spec })
          scope.effect(() => () => { off1?.(); off2?.() })
        })

        ctx.inject?.(['chatToolHighlights'], scope => {
          const reg = scope.chatToolHighlights
          if (typeof reg?.register !== 'function') return
          let off = null
          let alive = true
          const attach = v => { if (alive && !off && isFn(v?.registerHighlights)) off = v.registerHighlights(reg) }
          if (chatViews) attach(chatViews)
          else void loadChat().then(attach, () => {})
          scope.effect(() => () => { alive = false; off?.(); off = null })
        })

        ctx.effect(() => () => {
          disposed = true
          stopPolling()
          clearToastTimer()
          snap = { ...snap, toast: null }
          if (typeof document !== 'undefined') document.removeEventListener?.('visibilitychange', onWakeRefresh)
          if (typeof window !== 'undefined') window.removeEventListener?.('focus', onWakeRefresh)
          listeners.clear()
          pageListeners.clear()
          chatListeners.clear()
          jumpedFromDesk.clear()
          if (typeof window !== 'undefined' && window.__DSH_COS__ === bus) delete window.__DSH_COS__
          offNav?.()
          offChatLocale?.()
          offPageLocale?.()
          offLocale?.()
        })
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `.cos-bd,.cos-dk,.cos-rd,.cos-spm,.cos-tv,.cos-md-dlg,.cos-pg-ld{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--b3:var(--dsw-alias-border-l3);--bg0:var(--dsw-alias-bg-base);--bg1:var(--dsw-alias-bg-layer-1);--bg2:var(--dsw-alias-bg-layer-2);--hv:var(--dsw-alias-interactive-bg-hover);--pr:var(--dsw-alias-state-business-primary);--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--rs:var(--dsw-radius-sm,8px);--rl:var(--dsw-radius-lg,12px);--rx:var(--dsw-radius-xs,6px);--rg:var(--dsw-focus-ring-color,var(--pr))}.cos-bd,.cos-dk-it-m,.cos-spm,.cos-sc{font-variant-numeric:tabular-nums}.cos-bd,.cos-dk-x,.cos-rb{display:inline-flex;align-items:center;justify-content:center}.cos-dk-ch,.cos-dk-a,.cos-tv-lk{display:inline-flex;align-items:center}.cos-bd{min-width:16px;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--hv);color:var(--c2);font-size:11px;font-weight:600;line-height:1}.cos-bd.is-w{background:var(--wn);color:var(--dsw-alias-label-on-color)}.cos-bd:not([data-wide]){min-width:14px;height:14px;padding:0 3px;font-size:9.5px}.cos-dt{display:inline-block;border-radius:999px;corner-shape:round;flex:none;width:8px;height:8px}.cos-dk-p,.cos-dk-it-t,.cos-dk-it-m,.cos-tv-sm{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ib{width:28px;min-width:28px;padding:0;color:var(--c2)}.cos-dk{container-type:inline-size;box-sizing:border-box;flex:none;margin:0 auto;width:calc(100% - 2 * var(--dsh-composer-side-clearance,16px) - 4 * var(--dsh-composer-dock-inset,8px));max-width:calc(var(--dsh-composer-card-max-width,760px) - 4 * var(--dsh-composer-dock-inset,8px))}.cos-dk-c{position:relative;isolation:isolate;overflow:hidden;border:0;border-radius:var(--rl);background:var(--bg2);--dsw-elevation-stroke-color:var(--b1);box-shadow:var(--dsw-elevation-panel);color:var(--c1)}.cos-dk[data-urgent] .cos-dk-c{--dsw-elevation-stroke-color:color-mix(in srgb,var(--wn) 42%,var(--b1))}.cos-dk-h{display:flex;align-items:center;gap:6px;min-height:36px;padding:4px 6px 4px 12px;box-sizing:border-box}.cos-dk-l,.cos-dk-ib{display:flex;align-items:center;flex:1 1 auto;min-width:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.cos-dk-l{gap:8px;padding:0}.cos-dk-ib{gap:8px;padding:5px 8px}.cos-dk-ic{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;flex:none;color:var(--c3)}.cos-dk-l:focus-visible,.cos-dk-x:focus-visible,.cos-rb:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-dk-t{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:13px;line-height:20px;font-weight:500;color:var(--c1);white-space:nowrap}.cos-dk-p{flex:none;max-width:40%;font-size:13px;line-height:20px;color:var(--c2)}.cos-dk-ch{flex:none;gap:2px;font:var(--dsw-font-xxs-12);color:var(--c2)}.cos-dk-a{gap:2px;flex:none}.cos-dk-s{height:26px;padding-inline:8px;font-size:12px;font-weight:500;color:var(--pr)}.cos-dk-x,.cos-rb{padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none}.cos-dk-x{width:24px;height:24px}.cos-rb{width:22px;height:22px}.cos-dk-x:disabled{opacity:.45;cursor:default}.cos-dk-ls{list-style:none;margin:0;padding:4px 6px 6px;border-top:.5px solid var(--b2);display:flex;flex-direction:column;gap:2px;max-height:184px;overflow-y:auto;overscroll-behavior:contain}.cos-dk-it{display:flex;align-items:center;gap:4px;min-height:30px;border-radius:var(--rs);padding-right:4px}.cos-dk-it.is-w{background:color-mix(in srgb,var(--wn) 9%,transparent)}.cos-dk-it-t{flex:1 1 auto;font-size:12.5px;line-height:18px;color:var(--c1)}.cos-dk-it-m{flex:none;max-width:45%;font-size:11.5px;line-height:16px;color:var(--c3)}.cos-spm{font:var(--dsw-font-xxs-12);color:var(--c3);white-space:nowrap}.cos-spm.is-w{color:var(--wn);font-weight:500}.cos-rd,.cos-sg,.cos-sl,.cos-tv,.cos-tv-b,.cos-tv-c,.cos-fm{display:flex;flex-direction:column;min-width:0}.cos-rd{gap:6px}.cos-sh{display:flex;align-items:center;justify-content:space-between;padding:4px 6px 2px;font:var(--dsw-font-xxs-12);font-weight:500;color:var(--c3)}.cos-sw{background:color-mix(in srgb,var(--wn) 7%,transparent)}.cos-sm{color:var(--c2)}.cos-se{padding:4px 6px;font:var(--dsw-font-xxs-12);color:var(--c3)}.cos-sf{padding-top:4px;border-top:.5px solid var(--b2)}.cos-tv-r{min-width:0}.cos-tv-t,.cos-tv-sm{font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.cos-tv-t{color:var(--c2)}.cos-tv-sm{flex:1 1 auto}.cos-tv-sm.is-e,.cos-tv-p.is-e{color:var(--er)}.cos-tv-sp{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.cos-tv-lk{gap:3px;height:22px;padding:0 6px;border:0;border-radius:var(--rx);background:transparent;color:var(--pr);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;flex:none}.cos-tv-b{gap:8px;margin:4px 0 4px 4px;padding:8px 10px;border-left:1px solid var(--b3);border-radius:0 var(--rs) var(--rs) 0;background:var(--bg1)}.cos-tv-io{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:10px}.cos-tv-c{gap:4px}.cos-tv-l{font-size:11px;font-weight:500;color:var(--c3)}.cos-tv-p{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);margin:0;max-height:180px;overflow:auto;font-size:11.5px;line-height:1.45;color:var(--c2);white-space:pre-wrap;word-break:break-word}.cos-fb{margin:0;line-height:1.6;color:var(--c2);white-space:pre-wrap}.cos-srh{font-size:12px;line-height:17px;color:var(--c3)}[role="presentation"]:has(>.cos-md-dlg){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}.cos-md-dlg{width:min(520px,100%);max-height:100%;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}.cos-del-dlg{width:min(420px,100%)}.cos-md-ct{flex:1 1 auto;min-height:0;overflow:hidden}.cos-md-ct>:first-child{flex:none}.cos-md-ct>:not(:first-child):last-child{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-block:2px}.cos-md-ct+*{flex:none}.cos-fm{gap:14px}.cos-mf{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;width:100%}.cos-mfr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cos-db{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.cos-pg-ld{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:var(--bg0);color:var(--c3);font-size:13px}@media (hover:hover){.cos-dk-x:hover:not(:disabled),.cos-dk-it:hover,.cos-tv-lk:hover,.cos-rb:hover{background:var(--hv)}.cos-dk-x:hover:not(:disabled),.cos-rb:hover{color:var(--c1)}}.cos-rt{flex:none;display:inline-flex;align-items:center;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;font-size:10px;font-weight:600;line-height:14px;white-space:nowrap;color:color-mix(in srgb,var(--cos-c,#6366f1) 82%,var(--dsw-alias-label-primary));background:color-mix(in srgb,var(--cos-c,#6366f1) 14%,transparent);border:1px solid color-mix(in srgb,var(--cos-c,#6366f1) 30%,transparent)}.cos-rt.is-ps{opacity:.6}.cos-rh{display:flex;align-items:flex-start;gap:8px;min-width:0}.cos-rh-ic{flex:none;display:inline-flex;align-items:center;height:16px;color:color-mix(in srgb,var(--cos-c,#6366f1) 76%,var(--dsw-alias-hovercard-label-primary))}.cos-rh-bd{display:flex;flex-direction:column;gap:2px;min-width:0}.cos-rh-t{font-size:12px;line-height:16px;color:var(--dsw-alias-hovercard-label-primary);overflow-wrap:break-word}.cos-rh-m{font-size:12px;line-height:16px;color:var(--dsw-alias-hovercard-label-secondary);font-variant-numeric:tabular-nums}.cos-sb{display:flex;flex-direction:column;gap:2px;margin:2px 0 6px}.cos-sb-h,.cos-sb-r{display:flex;align-items:center;gap:var(--dsh-sidebar-label-gap,6px);width:100%;padding:0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));border:none;border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;background:transparent;background-clip:padding-box;border-radius:var(--dsw-radius-md,8px);cursor:pointer;text-align:left;box-sizing:border-box}.cos-sb-h{height:26px;color:var(--dsw-alias-label-tertiary);font-size:12px;font-weight:500}.cos-sb-r{height:32px;color:var(--dsw-alias-label-primary);font-size:14px;line-height:20px}.cos-sb-r.is-ps{opacity:.72}.cos-sb-h:focus-visible,.cos-sb-r:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}.cos-sb-ht,.cos-sb-n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-sb-ic{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:20px;color:color-mix(in srgb,var(--cos-c,#6366f1) 82%,var(--dsw-alias-label-primary))}.cos-sb-m{flex:none;display:inline-flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}.cos-sb-c{display:inline-flex;align-items:center;gap:3px;font-size:11px;line-height:16px;font-weight:500;color:var(--dsw-alias-label-secondary)}.cos-sb-c.is-al{color:var(--dsw-alias-state-warn-primary)}.cos-sb-p,.cos-sb-cnt{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}.cos-sb-l{display:flex;flex-direction:column;gap:1px}@media (hover:hover){.cos-sb-h:hover,.cos-sb-r:hover{background:var(--dsw-alias-interactive-bg-hover)}}@media (pointer:coarse){.cos-sb-h{min-height:32px}.cos-sb-r{min-height:36px}}@media (max-width:600px){[role="presentation"]:has(>.cos-md-dlg){padding:max(12px,var(--dsh-frame-overlay-top,12px),env(safe-area-inset-top,0px)) 12px max(12px,env(safe-area-inset-bottom,0px))}}`,
      },
    },
  }),
})
