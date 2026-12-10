window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, DisclosureRow, Input, InspectButton, MarkdownText,
      Menu, Modal, SegmentedTabs, StateDot, Switch, Tag, Toast, Tooltip, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
      IconClockOutlineRegular, IconCloseOutlineRegular, IconCopyOutlineRegular,
      IconEditOutlineRegular, IconEllipsisOutlineRegular, IconNewChatOutlineRegular,
      IconPlayOutlineRegular, IconPlusOutlineRegular, IconRightUpOutlineRegular,
      IconSparkleRegular, IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'chief-of-staff'
    const PANEL_ID = 'chief-of-staff'
    const FOLD_LIMIT = 5
    const POLL_MS = 30000
    const PANEL_POLL_MS = 10000
    const WAKE_THROTTLE_MS = 1000
    const DESK_COLORS = ['#6366f1', '#0284c7', '#ca8a04', '#059669', '#dc2626', '#9333ea', '#ea580c', '#0d9488']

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
        empT: 'All quiet in this desk',
        empH: 'No blocked tasks, active runs, or unread updates.',
        shift: 'New Shift',
        shiftTip: 'Start a clean chat for "{name}" and hand over active tasks',
        board: 'Task Board',
        desk: 'Desk Overview & Settings',
        chat: 'Open Desk Chat',
        newD: 'New Desk',
        editD: 'Edit Desk',
        delD: 'Delete Desk',
        delOk: 'Confirm Delete',
        pause: 'Pause Duty',
        resume: 'Resume Duty',
        paused: 'Paused',
        active: 'On Duty',
        more: 'More actions',
        gSw: 'Switch Desk',
        gCur: 'Current Desk',
        gMng: 'Manage',
        sc_all: 'Global Catch-all',
        sc_projects: 'Bound Projects',
        sc_standalone: 'Standalone Domain',
        sch_all: 'Handles projects not claimed by other desks.',
        sch_projects: 'Owns selected Task Board projects.',
        sch_standalone: 'Independent domain without a code repo.',
        take: 'Use this chat as "{name}"',
        takeD: 'Attach desk radar, Wiki, and task dispatch to this chat',
        shCmd: 'Start fresh shift for "{name}"',
        shCmdD: 'Rotate to a clean chat and hand over active workers',
        opCmd: 'Jump to "{name}" chat',
        opCmdD: 'Switch to this desk active chat',
        syCmd: 'Send updates to "{name}"',
        syCmdD: 'Send unread updates to this desk chat',
        dkN: '{n} task updates',
        dkU: '{n} need attention',
        dkSy: 'Send to Desk',
        dkSyT: 'Send updates to this desk chat and clear reminder',
        dkDm: 'Mark read',
        dkDmA: 'Mark all read',
        dkDmI: 'Dismiss update',
        inbT: 'Unread Updates',
        inbH: 'Send to the desk chat for triage, or mark read.',
        kAt: 'Attention',
        kRn: 'Running',
        kRt: 'Review',
        kUn: 'Unread',
        tOv: 'Overview',
        tWk: 'Wiki',
        tSt: 'Settings & Shifts',
        tLbl: 'Desk sections',
        rRun: 'Run Retro',
        rDm: 'Dismiss retro',
        rTag: 'Retro',
        idleD: 'No session started',
        cadD: 'Every {n}d',
        stRd: 'Just finished',
        stFn: 'Work finished',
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
        tmNow: 'just now',
        tmM: '{n}m ago',
        tmH: '{n}h ago',
        tmD: '{n}d ago',
        wkIdx: 'Index',
        wkLt: 'Tidy-up Preview',
        wkBk: 'Back to Page',
        wkEmp: 'No Wiki content yet.',
        sub: 'Isolated context, Wiki, and task dispatch per domain.',
        start: 'Start Desk Chat',
        focT: 'Focus & Scope',
        fpL: 'Focus Prompt',
        fpP: 'Domain persona, rules, and review bar...',
        skL: 'Preferred Skills (comma-separated)',
        skP: 'e.g. grok_search, humanizer',
        dnL: 'Desk Name',
        dnP: 'e.g. new-api, Content Ops',
        dcL: 'Color',
        dsL: 'Scope',
        dwL: 'Working Directory (optional)',
        dwP: 'Leave blank to isolate under desk folder',
        prL: 'Bound Projects',
        claim: '(owned by {name})',
        acP: 'Create dedicated Task Board project',
        noFoc: 'No custom focus prompt.',
        dutT: 'Duty & Automation',
        dutL: 'Active Duty',
        dutH: 'Pause to mute background relays and alerts.',
        polL: 'Background Relay',
        polH: 'When worker updates auto-wake the desk chat.',
        pol_passive_plus_urgent: 'Urgent / watched single-turn relay',
        pol_passive_only: 'Silent inbox only (no auto-wake)',
        pol_active_relay: 'Active single-turn relay (NO_REPLY)',
        depL: 'Max Dispatch Depth',
        depH: 'Host-enforced limit on nested dispatches.',
        schL: 'Scheduled Jobs',
        schH: 'Register Wiki tidy-up ({cron}) or patrol.',
        rLint: 'Wiki Tidy-up',
        rPat: 'Desk Patrol',
        hist: 'Previous Shifts',
        shLat: 'Previous shift',
        shOld: 'Shift #{n}',
        moreN: 'Show {n} more',
        less: 'Show less',
        tv_cos_dispatch: 'Dispatch task',
        tv_cos_overview: 'Desk radar',
        tv_cos_steer: 'Steer worker',
        tv_cos_shift: 'Rotate shift',
        tv_cos_wiki: 'Desk Wiki',
        tv_cos_memorial: 'Create Memorial',
        tvIn: 'IN',
        tvOut: 'OUT',
        tvIns: 'Inspect',
        tvStp: 'Stopped',
        tvRun: 'Running…',
        opWrk: 'Open session',
        opBd: 'Open in Task Board',
        opMm: 'Open Memorial',
        opWk: 'Open Wiki',
        opDk: 'Open Desk',
        mdCp: 'Copy',
        mdCpd: 'Copied',
        mdFn: 'Footnotes',
        cancel: 'Cancel',
        save: 'Save',
        create: 'Create Desk',
        okTak: 'Bound chat to "{name}".',
        okSh: 'Started fresh shift for "{name}".',
        okSy: 'Sent updates to "{name}".',
        okDm: 'Marked updates as read.',
        okRt: 'Queued retro audit.',
        okRDm: 'Dismissed retro item.',
        okSv: 'Settings saved.',
        okCr: 'Created "{name}".',
        okDl: 'Desk deleted.',
        okPs: 'Desk paused.',
        okRs: 'Desk resumed.',
        okSc: 'Schedule registered.',
        okDn: 'Marked as Done.',
        okMv: 'Moved to {stage}.',
        okCn: 'Task cancelled.',
        okDlT: 'Task deleted.',
        okRn: 'Routine triggered.',
        okCp: 'Copied {id}.',
        err: 'Failed: {msg}',
        alTip: '{n} item(s) need attention',
        unTip: '{n} unread update(s)',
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
        empT: '当前席位一切正常',
        empH: '没有阻塞任务、运行中会话或待读动态。',
        shift: '换班',
        shiftTip: '为「{name}」开启新会话并交接在途任务',
        board: '任务看板',
        desk: '总控面板与设置',
        chat: '进入总控对话',
        newD: '新建席位',
        editD: '编辑席位',
        delD: '删除席位',
        delOk: '确认删除',
        pause: '暂停值班',
        resume: '恢复值班',
        paused: '已暂停',
        active: '值班中',
        more: '更多操作',
        gSw: '切换席位',
        gCur: '当前席位',
        gMng: '席位管理',
        sc_all: '全局兜底',
        sc_projects: '绑定项目',
        sc_standalone: '独立领域',
        sch_all: '承接未被其他席位认领的全部项目。',
        sch_projects: '独占负责所选看板项目的调度与复盘。',
        sch_standalone: '不依赖代码仓的独立工作区与知识库。',
        take: '将当前对话设为「{name}」总控',
        takeD: '接入席位态势、独立 Wiki 与任务派发',
        shCmd: '为「{name}」一键换班',
        shCmdD: '开启干净会话并交接全部在途任务',
        opCmd: '跳转到「{name}」总控对话',
        opCmdD: '直达该席位正在值班的总控会话',
        syCmd: '将「{name}」未读动态发给总控',
        syCmdD: '把待读动态发给总控汇总并清空提醒',
        dkN: '{n} 条任务动态',
        dkU: '{n} 项待处理',
        dkSy: '发给总控',
        dkSyT: '将动态发给当前总控对话汇总，并清空提醒',
        dkDm: '标为已读',
        dkDmA: '全部标为已读',
        dkDmI: '忽略此动态',
        inbT: '待读动态',
        inbH: '可发给总控对话汇总决策，或直接标为已读。',
        kAt: '待处理',
        kRn: '执行中',
        kRt: '待验收',
        kUn: '待读动态',
        tOv: '态势',
        tWk: 'Wiki 知识',
        tSt: '配置与班次',
        tLbl: '席位视图切换',
        rRun: '发起复盘',
        rDm: '忽略复盘',
        rTag: '待复盘',
        idleD: '尚未启动会话',
        cadD: '每 {n} 天',
        stRd: '刚完成',
        stFn: '工作已结束',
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
        tmNow: '刚刚',
        tmM: '{n} 分钟前',
        tmH: '{n} 小时前',
        tmD: '{n} 天前',
        wkIdx: '总览索引',
        wkLt: '整理预览',
        wkBk: '返回文档',
        wkEmp: '当前席位 Wiki 暂无记录。',
        sub: '按项目或领域隔离上下文、知识库与任务派发。',
        start: '启动总控对话',
        focT: '职责范围与领域指南',
        fpL: '专属领域提示词',
        fpP: '填写该席位的领域规范、风格或验收标准…',
        skL: '偏好技能 / 工具（逗号分隔）',
        skP: '例：grok_search, humanizer',
        dnL: '席位名称',
        dnP: '例：new-api、内容运营',
        dcL: '标识色',
        dsL: '职责范围',
        dwL: '工作目录（可选）',
        dwP: '留空则隔离到席位独立目录',
        prL: '绑定项目',
        claim: '（归属「{name}」）',
        acP: '自动创建专属看板项目',
        noFoc: '尚未配置专属领域提示词。',
        dutT: '值班与自动化',
        dutL: '启用值班',
        dutH: '暂停后将静音后台自动唤醒与告警角标。',
        polL: '后台汇报策略',
        polH: '控制任务进展是否自动唤醒总控对话。',
        pol_passive_plus_urgent: '仅阻塞或重点盯梢时汇报（推荐）',
        pol_passive_only: '纯静默入队（不自动唤醒）',
        pol_active_relay: '主动单轮汇报（支持 NO_REPLY）',
        depL: '最大派发深度',
        depH: '宿主强制限制的递归派发上限。',
        schL: '定时任务',
        schH: '注册 Wiki 整理（{cron}）或例行巡检。',
        rLint: '注册 Wiki 整理',
        rPat: '注册席位巡检',
        hist: '历史班次',
        shLat: '上次班次',
        shOld: '历史班次 #{n}',
        moreN: '展开其余 {n} 项',
        less: '收起',
        tv_cos_dispatch: '派发任务',
        tv_cos_overview: '读取席位态势',
        tv_cos_steer: '跟进任务',
        tv_cos_shift: '席位换班',
        tv_cos_wiki: '更新席位 Wiki',
        tv_cos_memorial: '创建决策简报',
        tvIn: '输入',
        tvOut: '输出',
        tvIns: '查看',
        tvStp: '已中止',
        tvRun: '执行中…',
        opWrk: '打开会话',
        opBd: '在看板中打开',
        opMm: '打开奏折',
        opWk: '打开 Wiki',
        opDk: '打开席位',
        mdCp: '复制',
        mdCpd: '已复制',
        mdFn: '脚注',
        cancel: '取消',
        save: '保存',
        create: '创建席位',
        okTak: '已绑定为「{name}」总控。',
        okSh: '「{name}」已开启新班次。',
        okSy: '已发给「{name}」处理。',
        okDm: '已标为已读。',
        okRt: '已发起复盘。',
        okRDm: '已忽略复盘。',
        okSv: '设置已保存。',
        okCr: '已创建「{name}」。',
        okDl: '席位已删除。',
        okPs: '已暂停值班。',
        okRs: '已恢复值班。',
        okSc: '定时任务已注册。',
        okDn: '已标记为完成。',
        okMv: '已移至「{stage}」。',
        okCn: '任务已取消。',
        okDlT: '任务已删除。',
        okRn: '已触发例行任务。',
        okCp: '已复制 {id}。',
        err: '操作失败：{msg}',
        alTip: '总控席位有 {n} 项待处理',
        unTip: '总控席位有 {n} 条未读动态',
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

    const markdownLabels = tr => ({ code: { copyLabel: tr('mdCp'), copiedLabel: tr('mdCpd') }, footnotes: tr('mdFn') })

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

    const shortSid = s => {
      const str = String(s || '')
      return str.length <= 20 ? str : `${str.slice(0, 15)}…${str.slice(-4)}`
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

    const inboxTitle = (tr, it) => (it.identifier && it.title ? `${it.identifier} · ${it.title}` : (it.title || it.identifier || trLookup(tr, 'kd_', it.kind) || it.summary || ''))

    const inboxDetail = (tr, it) => {
      const reason = it.kind === 'retro_candidate'
        ? (trLookup(tr, 'rr_', it.attentionReason) || tr('rTag'))
        : (it.attentionReason ? trLookup(tr, 'rs_', it.attentionReason) : trLookup(tr, 'kd_', it.kind))
      const parts = [reason, relTime(tr, it.ts)].filter(Boolean)
      return parts.join(' · ') || ''
    }

    const reviewDetail = (tr, r) => {
      const stg = stageLabel(tr, r.stage)
      const statusText = r.state === 'ready'
        ? tr('stRd')
        : (r.settledAt ? (r.stage === 'Review' ? stg : tr('stFn')) : stg)
      const extraStage = r.state === 'ready' && stg && r.stage !== 'Review' ? stg : ''
      return [r.identifier, statusText, extraStage, relTime(tr, r.settledAt || r.updatedAt)].filter(Boolean).join(' · ')
    }

    const retroDetail = (tr, q) => [q.identifier, trLookup(tr, 'rr_', q.attentionReason) || tr('rTag'), relTime(tr, q.ts)].filter(Boolean).join(' · ')

    const extractToolText = block => {
      const list = Array.isArray(block?.content) ? block.content : (Array.isArray(block?.result?.content) ? block.result.content : null)
      if (list) return list.filter(c => c?.type === 'text' && isStr(c.text)).map(c => c.text).join('\n')
      return isStr(block?.result?.text) ? block.result.text : ''
    }

    const isFn = v => typeof v === 'function'
    const isStr = v => typeof v === 'string'
    const btn = (p, ...c) => h(Button, { size: 'sm', ...p }, ...c)
    const part = (p, o, ...c) => h('span', { 'data-row-part': p, ...o }, ...c)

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
      inject: ['locale', 'slots', 'remote', 'sessions', 'uiWorkspace'],
      apply(ctx) {
        const offLocale = ctx.locale.register(NS, COPY)
        const t = ctx.locale.bind(NS)
        const getFetch = () => (isFn(globalThis.fetch) ? globalThis.fetch.bind(globalThis) : (ctx.get('remote')?.fetch?.bind(ctx.get('remote')) ?? null))

        let mutationSeq = 0
        let toastSeq = 0
        let toastHostSeq = 0
        const toastHosts = new Set()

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
          if (!res.ok || data?.ok === false) throw new Error(data?.message || data?.error || `HTTP ${res.status}`)
          if (method.toUpperCase() !== 'GET') {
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
          totalOwnerAlertCount: 0,
          allBoardProjects: [],
          allBoardStages: [],
          projectClaimMap: {},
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

        const setSnap = patch => { snap = { ...snap, ...patch }; notify() }

        const pushToast = (text, tone = 'info') => {
          if (!text) return
          if (isFn(Toast)) {
            toastSeq += 1
            setSnap({ toast: { id: toastSeq, text, tone } })
          } else if (tone === 'success') {
            Toast?.success?.(text)
          } else if (tone === 'error') {
            Toast?.error?.(text)
          }
        }

        const clearToast = id => { if (snap.toast?.id === id) setSnap({ toast: null }) }
        const toastOk = msg => pushToast(msg, 'success')
        const toastErr = err => pushToast(tf(t, 'err', { msg: err?.message ?? String(err) }), 'error')

        const findViewBySession = (s, sid) => (sid ? s.desks.find(v => v?.desk?.activeSessionId === sid) ?? null : null)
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
              totalOwnerAlertCount: Number(data.totalOwnerAlertCount) || 0,
              allBoardProjects: Array.isArray(data.allBoardProjects) ? data.allBoardProjects : [],
              allBoardStages: Array.isArray(data.allBoardStages) ? data.allBoardStages : [],
              projectClaimMap: data.projectClaimMap && typeof data.projectClaimMap === 'object' ? data.projectClaimMap : {},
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

        const useStore = () => {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot().revision, () => 0)
          return React.useSyncExternalStore(subscribe, () => snap, () => snap)
        }

        const openSession = sid => {
          if (!sid) return
          ctx.get('uiWorkspace')?.openSession?.(sid)
          ctx.get('layout')?.selectPanel?.(null)
          void Promise.resolve(ctx.get('sessions')?.refresh?.()).catch(() => {})
        }

        const navigatePanel = (panelId, target = null) => {
          const res = getPanelNavBus()?.navigate(panelId, target)
          if (!res?.handled) ctx.get('layout')?.selectPanel?.(panelId)
          return Boolean(res?.handled)
        }

        const openBoard = (target = null) => navigatePanel('task-board', target && typeof target === 'object' ? target : (target ? { taskId: target } : null))

        const deskBoardTarget = desk => (desk?.scope === 'standalone' && desk.defaultProjectId
          ? { projectId: desk.defaultProjectId }
          : (desk?.scope === 'projects' && desk.projectIds?.length === 1 ? { projectId: desk.projectIds[0] } : null))

        const openBoardTask = (r, sid = '') => openBoard({
          ...(r?.taskId || r?.identifier ? { taskId: r.taskId || r.identifier } : {}),
          ...(r?.projectId ? { projectId: r.projectId } : {}),
          ...(sid ? { sessionId: sid } : {}),
        })

        const openBoardRoutine = (r, sid = '') => openBoard({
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

        const openItemTarget = (it, deskId, sid = '') => {
          if (it?.sessionId) openSession(it.sessionId)
          else if (it?.kind === 'routine_due' && (it.routineId || it.identifier)) openBoardRoutine(it, sid)
          else if (it?.taskId || it?.identifier) openBoardTask(it, sid)
          else openDeskPanel(deskId)
        }

        const navBus = getPanelNavBus()
        const applyNav = (entry, switchPanel) => {
          const tg = entry?.target ?? {}
          const str = v => (isStr(v) && v ? v : null)
          const deskId = str(tg.deskId) || (str(tg.projectId) ? resolveDeskIdForProject(snap, tg.projectId) : null)
          const wikiPage = str(tg.wikiPage)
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

        const triggerShift = (deskId, handoffNote = '') => runBusy(async () => {
          const view = findViewById(snap, deskId)
          const res = await fetchJson('/chief-of-staff/shift', { method: 'POST', body: { deskId: view?.desk?.id, handoffNote, sendKickoff: true } })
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
          else {
            if (res.sessionId && view?.desk?.activeSessionId !== res.sessionId) openSession(res.sessionId)
            toastOk(tf(t, 'okSy', { name: view?.desk?.name || '' }))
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
          if (okMsg) toastOk(okMsg)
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
          version: 3,
          subscribe,
          isActiveSession: sid => Boolean(findViewBySession(snap, sid)),
          getActiveSessionId: deskId => findViewById(snap, deskId)?.desk?.activeSessionId ?? null,
          openDesk: opts => void openDeskChat(opts),
          openDeskPanel: (deskId, modalMode, tab, wikiPage) => openDeskPanel(deskId, modalMode, tab, wikiPage),
          handTaskToCoS: info => void handTaskToCoS(info),
        }
        if (typeof window !== 'undefined') { window.__DSH_COS__ = bus; notify() }

        function CosToastHost() {
          const state = useStore()
          const idRef = React.useRef(0)
          if (!idRef.current) idRef.current = ++toastHostSeq
          React.useEffect(() => {
            const id = idRef.current
            toastHosts.add(id)
            return () => {
              const wasOwner = toastHosts.values().next().value === id
              toastHosts.delete(id)
              if (wasOwner && toastHosts.size > 0 && snap.toast) notify()
            }
          }, [])
          if (!isFn(Toast) || !state.toast) return null
          const ownerId = toastHosts.values().next().value
          if (ownerId && ownerId !== idRef.current) return null
          const cur = state.toast
          return h(Toast, {
            key: cur.id,
            text: cur.text,
            tone: cur.tone === 'success' ? 'success' : undefined,
            icon: cur.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 15 }) : undefined,
            holdMs: cur.tone === 'error' ? 4500 : 3000,
            onDone: () => clearToast(cur.id),
          })
        }

        function SidebarBadge({ wide, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          let blocked = 0
          let unread = 0
          for (const v of state.desks) {
            if (v?.desk?.paused) continue
            blocked += v.buckets?.needsAttention?.length ?? 0
            unread += v.unconsumedInbox?.length ?? 0
          }
          const n = state.totalOwnerAlertCount
          if (n <= 0) return null
          const isWarn = blocked > 0
          const tip = isWarn ? tf(tr, 'alTip', { n: blocked }) : tf(tr, 'unTip', { n: unread || n })
          const el = h('span', { className: `cos-bd${isWarn ? ' is-w' : ''}`, 'data-wide': wide ? '' : undefined, 'aria-label': tip }, n > 99 ? '99+' : String(n))
          return wrapTip(tip, el, 'right')
        }

        function HeaderActions({ sessionId, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const [open, setOpen] = React.useState(false)
          const view = findViewBySession(state, sessionId)
          if (!view) return null
          const { desk, buckets } = view
          const blocked = buckets.needsAttention.length
          const run = buckets.running.length
          const unread = view.unconsumedInbox.length

          const gSw = { name: 'switch', label: tr('gSw') }
          const gCur = { name: 'current', label: tr('gCur') }
          const gMng = { name: 'manage', label: tr('gMng') }
          const items = [
            ...(state.desks.length > 1 ? state.desks.map(v => {
              const b = v.buckets?.needsAttention?.length ?? 0
              const sfx = v.desk.paused ? ` · ${tr('paused')}` : (b > 0 ? ` · ${b}` : '')
              return { id: `desk:${v.desk.id}`, label: `${v.desk.name}${sfx}`, icon: colorDot(v.desk.color), group: gSw }
            }) : []),
            { id: '__shift__', label: tr('shift'), icon: h(IconShift, { size: 14 }), group: gCur },
            { id: '__pause__', label: desk.paused ? tr('resume') : tr('pause'), icon: h(StateDot, { state: desk.paused ? 'done' : 'idle', size: 10 }), group: gCur },
            { id: '__board__', label: tr('board'), icon: h(IconBoardMini, { size: 14 }), group: gCur },
            { id: '__panel__', label: tr('desk'), icon: h(IconCompass, { size: 14 }), group: gMng },
            { id: '__create__', label: tr('newD'), icon: h(IconPlusOutlineRegular, { size: 14 }), group: gMng },
          ]

          const cnt = !desk.paused && (blocked > 0 || run > 0 || unread > 0)
            ? h('span', { className: `cos-hc${blocked > 0 ? ' is-w' : ''}` }, String(blocked > 0 ? blocked : (run > 0 ? run : unread)))
            : null

          return h('div', { className: 'cos-ha', 'data-cos-header': desk.id },
            h(CosToastHost, null),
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
              h(IconChevronDownOutlineRegular, { size: 13 })),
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
            wrapTip(tf(tr, 'shiftTip', { name: desk.name }), h(Button, {
              size: 'sm', variant: 'ghost', className: 'cos-hi cos-ib', disabled: state.busy,
              'aria-label': tr('shift'), onClick: () => void triggerShift(desk.id),
            }, h(IconShift, { size: 15 })), 'bottom'))
        }

        function ComposerDock({ sessionId, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const [expanded, setExpanded] = React.useState(false)
          const view = findViewBySession(state, sessionId)
          if (!view) return null
          const items = view.unconsumedInbox ?? []
          const count = items.length
          if (count <= 0) return null

          const hasBlocked = items.some(e => e.kind === 'needs_attention')
          const single = count === 1 ? items[0] : null
          const primary = single ? (single.identifier || trLookup(tr, 'kd_', single.kind)) : tf(tr, hasBlocked ? 'dkU' : 'dkN', { n: count })
          const preview = single
            ? `${single.title ? `${single.title} · ` : ''}${inboxDetail(tr, single)}`
            : items.slice(-3).toReversed().map(e => e.identifier || e.title || trLookup(tr, 'kd_', e.kind)).filter(Boolean).join('、')

          return h('section', {
            className: 'cos-dk', 'data-urgent': hasBlocked ? '' : undefined, 'data-cos-dock': view.desk.id,
            'aria-label': single ? inboxTitle(tr, single) : primary,
          },
          h('div', { className: 'cos-dk-c' },
            h('div', { className: 'cos-dk-h' },
              h('button', {
                type: 'button', className: 'cos-dk-l', 'aria-expanded': single ? undefined : expanded,
                onClick: () => {
                  if (single) openItemTarget(single, view.desk.id, sessionId)
                  else setExpanded(v => !v)
                },
              },
              h(StateDot, { state: hasBlocked ? 'warning' : 'done', size: 10 }),
              h('span', { className: 'cos-dk-t' }, primary),
              preview ? h('span', { className: 'cos-dk-p' }, preview) : null,
              !single ? h('span', { className: 'cos-dk-ch', 'aria-hidden': true },
                expanded && IconChevronUpOutlineRegular ? h(IconChevronUpOutlineRegular, { size: 14 }) : h(IconChevronDownOutlineRegular, { size: 14 })) : null),
              h('div', { className: 'cos-dk-a' },
                wrapTip(tr('dkSyT'), h(Button, {
                  size: 'sm', variant: 'ghost', className: 'cos-dk-s', disabled: state.busy,
                  onClick: () => void syncInbox(view.desk.id, { dismiss: false }),
                }, tr('dkSy')), 'top'),
                wrapTip(tr('dkDm'), h('button', {
                  type: 'button', className: 'cos-dk-x', disabled: state.busy,
                  'aria-label': tr('dkDm'), onClick: () => void syncInbox(view.desk.id, { dismiss: true }),
                }, h(IconCloseOutlineRegular, { size: 14 })), 'top'))),
            !single && expanded ? h('ul', { className: 'cos-dk-ls' }, items.toReversed().map(it =>
              h('li', { key: it.id, className: 'cos-dk-it' },
                h('button', {
                  type: 'button', className: 'cos-dk-ib',
                  onClick: () => openItemTarget(it, view.desk.id, sessionId),
                },
                h(StateDot, { state: it.kind === 'needs_attention' ? 'warning' : 'done', size: 8 }),
                h('span', { className: 'cos-dk-it-t' }, inboxTitle(tr, it)),
                h('span', { className: 'cos-dk-it-m' }, inboxDetail(tr, it))),
                wrapTip(tr('dkDmI'), h('button', {
                  type: 'button', className: 'cos-dk-x', disabled: state.busy,
                  'aria-label': tr('dkDmI'), onClick: () => void syncInbox(view.desk.id, { dismiss: true, ids: [it.id] }),
                }, h(IconCloseOutlineRegular, { size: 12 })), 'left')))) : null))
        }

        function useRowContextMenu({ tr, desk, state, sessionId = '', dismissOverlay }) {
          const [ctxMenu, setCtxMenu] = React.useState(null)
          const [confirmDel, setConfirmDel] = React.useState(null)
          const seqRef = React.useRef(0)
          const deskId = desk?.id ?? state.defaultDeskId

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
            const goSession = sid => { dismissOverlay?.(); openSession(sid) }
            const goBoard = it => { dismissOverlay?.(); openBoardTask(it, sessionId) }

            if (kind === 'task') {
              group(g => {
                if (item.sessionId) g({ id: 'sess', label: tr('opWrk'), icon: chatIcon }, () => goSession(item.sessionId))
                g({ id: 'board', label: tr('opBd'), icon: h(IconBoardMini, { size: 13 }) }, () => goBoard(item))
              })
              const stages = stagesForProject(state.allBoardStages, item.projectId)
              const isClosed = item.category === 'completed' || item.category === 'cancelled'
              const canAck = item.sessionId && (item.state === 'ready' || (item.state === 'needs_attention' && (item.reason === 'blocked' || item.reason === 'max_tokens')))
              group(g => {
                if (item.category !== 'completed' && stages.some(s => s.category === 'completed')) {
                  g({ id: 'done', label: tr('mDone'), icon: mkIcon(IconCheckOutlineRegular) }, () => void runTaskAction({ action: 'mark_done', deskId, taskId: item.taskId }, tr('okDn')))
                }
                if (stages.length > 0) {
                  g({
                    id: 'stage', label: tr('mStg'), icon: colorDot(item.stageColor || '#6b7280'),
                    submenu: stages.map(st => {
                      const id = `stg:${st.id}`
                      const cur = st.id === item.statusId
                      const lbl = stageLabel(tr, st.name)
                      handlers.set(id, () => void runTaskAction({ action: 'set_stage', deskId, taskId: item.taskId, statusId: st.id }, tf(tr, 'okMv', { stage: lbl })))
                      return { id, label: cur ? `${lbl} ✓` : lbl, icon: colorDot(st.color || '#6b7280'), disabled: cur }
                    }),
                  })
                }
                if (canAck) {
                  g({ id: 'ack', label: tr('mAck'), icon: mkIcon(IconCloseOutlineRegular) }, () => void runTaskAction({ action: 'acknowledge', deskId, taskId: item.taskId, sessionId: item.sessionId }, tr('okDm')))
                }
                if (!isClosed && stages.some(s => s.category === 'cancelled')) {
                  g({ id: 'canc', label: tr('mCanc'), icon: mkIcon(IconCloseOutlineRegular) }, () => void runTaskAction({ action: 'cancel_task', deskId, taskId: item.taskId }, tr('okCn')))
                }
              })
              group(g => {
                if (item.sessionId && item.state !== 'running') g({ id: 'retro', label: tr('rRun'), icon: mkIcon(IconSparkleRegular) }, () => void triggerRetro(deskId, item))
                if (item.identifier) g({ id: 'copy', label: tf(tr, 'mCp', { id: item.identifier }), icon: mkIcon(IconCopyOutlineRegular) }, () => void copyIdText(item.identifier).then(ok => { if (ok) toastOk(tf(tr, 'okCp', { id: item.identifier })) }))
              })
              group(g => {
                g({ id: 'del', label: tr('mDel'), icon: mkIcon(IconTrashOutlineRegular), danger: true }, () => setConfirmDel(item))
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
            type: 'button', className: 'cos-rb', disabled: state.busy,
            'aria-label': tr('more'), 'aria-haspopup': 'menu',
            onClick: e => openFromBtn(e, kind, item),
          }, IconEllipsisOutlineRegular ? h(IconEllipsisOutlineRegular, { size: 14 }) : h('span', null, '···')), 'left')

          const doneBtn = item => wrapTip(tr('mDone'), h('button', {
            type: 'button', className: 'cos-rb', disabled: state.busy,
            'aria-label': tr('mDone'),
            onClick: e => {
              e.stopPropagation()
              void runTaskAction({ action: 'mark_done', deskId, taskId: item.taskId }, tr('okDn'))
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
              open: true, onClose: () => { if (!state.busy) setConfirmDel(null) },
              title: tf(tr, 'dlT', { id: confirmDel.identifier || confirmDel.title || '' }),
              closeLabel: tr('cancel'), className: 'cos-md-dlg cos-del-dlg',
              footer: h('div', { className: 'cos-mf' },
                h('span', null),
                h('div', { className: 'cos-mfr' },
                  btn({ variant: 'outline', disabled: state.busy, onClick: () => setConfirmDel(null) }, tr('cancel')),
                  btn({ variant: 'primary', className: 'cos-db', disabled: state.busy, onClick: () => {
                    const target = confirmDel
                    setConfirmDel(null)
                    void runTaskAction({ action: 'delete_task', deskId, taskId: target.taskId }, tr('okDlT'))
                  } }, tr('delOk')))),
            },
            h('div', { className: 'cos-fm' },
              confirmDel.title ? h('p', { className: 'cos-fb' }, confirmDel.title) : null,
              h('p', { className: 'cos-srh' }, tr('dlH')))) : null)

          return { openAt, menuBtn, doneBtn, overlay }
        }

        function RadarPanelActions({ sessionId, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const view = findViewBySession(state, sessionId)
          if (!view) return null
          const attn = view.buckets.needsAttention.length
          const run = view.buckets.running.length
          const rev = view.buckets.ready.length + (view.buckets.awaitingReview?.length ?? 0)
          if (view.desk.paused) return h('span', { className: 'cos-spm' }, tr('paused'))
          if (attn > 0) return h('span', { className: 'cos-spm is-w' }, `${attn} ${tr('attn')}`)
          if (run > 0) return h('span', { className: 'cos-spm' }, `${run} ${tr('run')}`)
          if (rev > 0) return h('span', { className: 'cos-spm' }, `${rev} ${tr('ready')}`)
          return null
        }

        function RadarPanelSection({ sessionId, dismissOverlay, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const [exp, setExp] = React.useState({})
          const [showSettled, setShowSettled] = React.useState(false)
          const view = findViewBySession(state, sessionId)
          const desk = view?.desk ?? null
          const rowCtx = useRowContextMenu({ tr, desk, state, sessionId, dismissOverlay })
          if (!view) return null

          const { buckets, retroQueue, wiki } = view
          const { needsAttention, running, ready, idleTasks, dueRoutines, settledDispatched } = buckets
          const awaitingReview = buckets.awaitingReview ?? []
          const reviewRows = [...ready, ...awaitingReview]
          const jump = (sid, fallbackTask = null) => {
            dismissOverlay?.()
            if (sid) openSession(sid)
            else if (fallbackTask) openBoardTask(fallbackTask, sessionId)
          }

          const foldRow = (label, open, onClick) => h('div', { 'data-session-panel-row': 'fold', className: 'cos-fl' },
            h('button', { type: 'button', 'data-row-part': 'body', onClick },
              part('icon', { 'aria-hidden': true }, open && IconChevronUpOutlineRegular ? h(IconChevronUpOutlineRegular, { size: 14 }) : h(IconChevronDownOutlineRegular, { size: 14 })),
              part('content', null, label)))

          const group = (key, title, rows, renderRow) => {
            if (!rows.length) return null
            const open = Boolean(exp[key])
            const visible = open ? rows : rows.slice(0, FOLD_LIMIT)
            const hidden = rows.length - visible.length
            return h('div', { key, className: 'cos-sg' },
              h('div', { className: 'cos-sh' }, h('span', null, title), h('span', { className: 'cos-sc' }, String(rows.length))),
              h('div', { className: 'cos-sl' }, visible.map(renderRow)),
              (hidden > 0 || open) ? foldRow(open ? tr('less') : tf(tr, 'moreN', { n: hidden }), open, () => setExp(p => ({ ...p, [key]: !p[key] }))) : null)
          }

          const hasLive = needsAttention.length + running.length + reviewRows.length + retroQueue.length + idleTasks.length + dueRoutines.length > 0

          return h('div', { className: 'cos-rd', 'data-cos-radar': desk.id },
            !hasLive ? h('div', { className: 'cos-se' }, tr('empR')) : null,
            group('attn', tr('attn'), needsAttention, r => h('div', { key: `${r.taskId}:${r.sessionId}` }, panelRow({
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
            group('rev', tr('ready'), reviewRows, r => h('div', { key: `${r.taskId}:${r.sessionId || 'r'}` }, panelRow({
              icon: r.state === 'ready' ? h(StateDot, { state: 'done', size: 10 }) : colorDot(r.stageColor || '#16a34a'),
              title: r.title,
              detail: reviewDetail(tr, r),
              onClick: () => jump(r.sessionId, r),
              onContextMenu: e => rowCtx.openAt(e, 'task', r),
              trail: rowCtx.doneBtn(r),
              menu: rowCtx.menuBtn('task', r),
            }))),
            group('ret', tr('retQ'), retroQueue, q => h('div', { key: `q:${q.id}` }, panelRow({
              icon: h(IconSparkleRegular, { size: 14 }),
              title: q.title || q.identifier || tr('rTag'),
              detail: retroDetail(tr, q),
              onClick: () => void triggerRetro(desk.id, q),
              onContextMenu: e => rowCtx.openAt(e, 'retro', q),
              trail: wrapTip(tr('rDm'), h('button', {
                type: 'button', className: 'cos-rb', 'aria-label': tr('rDm'), disabled: state.busy,
                onClick: ev => { ev.stopPropagation(); void dismissRetro(desk.id, q.id) },
              }, h(IconCloseOutlineRegular, { size: 12 })), 'left'),
              menu: rowCtx.menuBtn('retro', q),
            }))),
            group('idle', tr('idle'), idleTasks, r => h('div', { key: r.taskId }, panelRow({
              cls: 'cos-sm',
              icon: colorDot(r.stageColor || '#6b7280'),
              title: r.title,
              detail: [r.identifier, stageLabel(tr, r.stage), tr('idleD')].filter(Boolean).join(' · '),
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
              showSettled ? h('div', { className: 'cos-sl' }, settledDispatched.slice(0, 12).map(r => h('div', { key: `${r.taskId}:${r.sessionId}` }, panelRow({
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
          const disc = isFn(useDisclosure) ? useDisclosure() : { expanded: localOpen, toggle: () => setLocalOpen(v => !v) }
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
          const title = tr(`tv_${toolName}`) || tr('tv_cos_memorial')
          let summary = ''
          if (st === 'stopped') summary = tr('tvStp')
          else if (st === 'error') summary = payload?.message || payload?.error || text.split('\n')[0] || ''
          else if (st === 'running' || st === 'preparing') summary = args.identifier || args.taskId || args.title || args.page || tr('tvRun')
          else summary = [payload?.identifier || args.identifier || args.taskId, payload?.title || payload?.path || payload?.desk?.name || payload?.deskId].filter(Boolean).join(' · ')

          const targetSid = payload?.sessionId || ''
          const inText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = st !== 'preparing' && Boolean(inText || outText)
          const isOpen = disc.expanded && expandable
          const mkLk = (lbl, fn) => h('button', { type: 'button', className: 'cos-tv-lk', onClick: e => { e.stopPropagation(); fn() } }, lbl, h(IconRightUpOutlineRegular, { size: 12 }))
          let accessory = null
          if (st === 'ok') {
            if (targetSid) accessory = mkLk(tr('opWrk'), () => openSession(targetSid))
            else if (toolName === 'cos_memorial' && payload?.memId) accessory = mkLk(tr('opMm'), () => navigatePanel('memorial', { memorialId: payload.memId, ...(sessionId ? { sessionId } : {}) }))
            else if (toolName === 'cos_wiki' && (payload?.deskId || payload?.path || args?.page)) accessory = mkLk(tr('opWk'), () => openDeskPanel(payload?.deskId || null, null, 'wiki', payload?.path || args?.page || 'index.md'))
            else if (payload?.taskId || payload?.identifier) accessory = mkLk(tr('opBd'), () => openBoardTask(payload, sessionId))
            else if (toolName === 'cos_overview' && payload?.desk?.id) accessory = mkLk(tr('opDk'), () => openDeskPanel(payload.desk.id))
          }
          const collapsed = summary ? h(React.Fragment, null, h('span', { className: 'cos-tv-sp', 'aria-hidden': true, 'data-shimmer-decoration': '' }), h('span', { className: `cos-tv-sm${st === 'error' ? ' is-e' : ''}` }, summary)) : null

          if (!isFn(DisclosureRow)) return h('div', { className: 'cos-tv' }, h('span', { className: 'cos-tv-t' }, title), collapsed, accessory)
          return h('div', { className: 'cos-tv' },
            h(DisclosureRow, {
              icon: h(IconCompass, { size: 16 }), title, open: isOpen, expandable, onToggle: disc.toggle,
              running: st === 'running' || st === 'preparing', expandOnRowClick: expandable, keepContentWhenOpen: true,
              collapsedContent: collapsed, headerAccessory: accessory, rowClassName: 'cos-tv-r',
            },
            isOpen ? h('div', { className: 'cos-tv-b' },
              h('div', { className: 'cos-tv-io' },
                inText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, tr('tvIn')), h('pre', { className: 'cos-tv-p' }, inText)) : null,
                outText ? h('div', { className: 'cos-tv-c' }, h('span', { className: 'cos-tv-l' }, tr('tvOut')), h('pre', { className: `cos-tv-p${st === 'error' ? ' is-e' : ''}` }, outText)) : null),
              inspect && isFn(InspectButton) ? h(InspectButton, { label: tr('tvIns'), onClick: inspect }) : null) : null))
        }

        function DeskEditorModal({ mode, desk, state, onClose, onSaved }) {
          const isEdit = mode === 'edit' && Boolean(desk)
          const [name, setName] = React.useState(isEdit ? desk.name : '')
          const [color, setColor] = React.useState(isEdit ? desk.color : DESK_COLORS[state.desks.length % DESK_COLORS.length])
          const [scope, setScope] = React.useState(isEdit ? desk.scope : 'standalone')
          const [scopeOpen, setScopeOpen] = React.useState(false)
          const [projectIds, setProjectIds] = React.useState(isEdit ? [...(desk.projectIds ?? [])] : [])
          const [autoCreateProject, setAutoCreateProject] = React.useState(!isEdit)
          const [cwd, setCwd] = React.useState(isEdit ? (desk.cwd ?? '') : '')
          const [focusPrompt, setFocusPrompt] = React.useState(isEdit ? (desk.focusPrompt ?? '') : '')
          const [skillsRaw, setSkillsRaw] = React.useState(isEdit ? (desk.skillsHint ?? []).join(', ') : '')
          const [confirmDel, setConfirmDel] = React.useState(false)
          const [busy, setBusy] = React.useState(false)
          const [errMsg, setErrMsg] = React.useState('')

          const toggleProj = pid => setProjectIds(prev => (prev.includes(pid) ? prev.filter(x => x !== pid) : [...prev, pid]))

          const submit = async e => {
            e?.preventDefault?.()
            if (!name.trim() || busy) return
            setBusy(true)
            setErrMsg('')
            try {
              const skillsHint = skillsRaw.split(',').map(s => s.trim()).filter(Boolean)
              const hasTransfer = scope === 'projects' && projectIds.some(pid => {
                const claim = state.projectClaimMap?.[pid]
                return claim && (!isEdit || claim.deskId !== desk.id)
              })
              const body = {
                action: isEdit ? 'update' : 'create',
                ...(isEdit ? { deskId: desk.id } : {}),
                name: name.trim(), color, scope,
                projectIds: scope === 'projects' ? projectIds : [],
                transferOwnership: hasTransfer,
                ...(!isEdit && scope === 'standalone' ? { autoCreateProject } : {}),
                cwd: cwd.trim() || null, focusPrompt: focusPrompt.trim(), skillsHint,
              }
              const res = await fetchJson('/chief-of-staff/desks', { method: 'POST', body })
              await refresh()
              toastOk(isEdit ? t('okSv') : tf(t, 'okCr', { name: res.desk?.name || name.trim() }))
              onSaved(res.desk?.id ?? desk?.id ?? null)
              onClose()
            } catch (err) {
              setErrMsg(err?.message ?? String(err))
            } finally {
              setBusy(false)
            }
          }

          const removeDesk = async () => {
            if (!isEdit || busy) return
            if (!confirmDel) { setConfirmDel(true); return }
            setBusy(true)
            try {
              await fetchJson('/chief-of-staff/desks', { method: 'POST', body: { action: 'delete', deskId: desk.id } })
              await refresh()
              toastOk(t('okDl'))
              onSaved(null)
              onClose()
            } catch (err) {
              setErrMsg(err?.message ?? String(err))
            } finally {
              setBusy(false)
            }
          }

          return h(Modal, {
            open: true, onClose: () => { if (!busy) onClose() },
            title: isEdit ? `${t('editD')} · ${desk.name}` : t('newD'),
            closeLabel: t('cancel'), className: 'cos-md-dlg',
            footer: h('div', { className: 'cos-mf' },
              isEdit && state.desks.length > 1
                ? btn({ variant: confirmDel ? 'primary' : 'ghost', className: confirmDel ? 'cos-db' : 'cos-dg', disabled: busy, onClick: () => void removeDesk() },
                  h(IconTrashOutlineRegular, { size: 14 }), confirmDel ? t('delOk') : t('delD'))
                : h('span', null),
              h('div', { className: 'cos-mfr' },
                btn({ variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
                btn({ variant: 'primary', disabled: busy || !name.trim(), onClick: () => void submit() }, isEdit ? t('save') : t('create')))),
          },
          h('form', { className: 'cos-fm', onSubmit: submit },
            errMsg ? h('div', { className: 'cos-er', role: 'alert' }, errMsg) : null,
            h('div', { className: 'cos-fd' },
              h('label', { className: 'cos-lb', htmlFor: 'cos-ed-name' }, t('dnL')),
              h(Input, { id: 'cos-ed-name', value: name, placeholder: t('dnP'), 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
            h('div', { className: 'cos-fr' },
              h('div', { className: 'cos-fd cos-gw' },
                h('span', { className: 'cos-lb' }, t('dsL')),
                h(Menu, {
                  open: scopeOpen, onClose: () => setScopeOpen(false), portal: true, dense: true, selectedId: scope,
                  anchor: btn({ variant: 'outline', className: 'cos-sb', onClick: () => setScopeOpen(v => !v) }, h('span', null, t(`sc_${scope}`)), h(IconChevronDownOutlineRegular, { size: 13 })),
                  items: ['standalone', 'projects', 'all'].map(sc => ({ id: sc, label: t(`sc_${sc}`) })),
                  onSelect: id => { setScopeOpen(false); setScope(id) },
                }),
                h('span', { className: 'cos-ht2' }, t(`sch_${scope}`))),
              h('div', { className: 'cos-fd' },
                h('span', { className: 'cos-lb' }, t('dcL')),
                h('div', { className: 'cos-sws' }, DESK_COLORS.map(c =>
                  h('button', { key: c, type: 'button', className: 'cos-swc', style: { background: c }, 'aria-pressed': color === c, 'aria-label': c, onClick: () => setColor(c) }))))),
            scope === 'projects' && state.allBoardProjects.length > 0 ? h('div', { className: 'cos-fd' },
              h('span', { className: 'cos-lb' }, t('prL')),
              h('div', { className: 'cos-pl' }, state.allBoardProjects.map(p => {
                const claim = state.projectClaimMap?.[p.id]
                const other = claim && (!isEdit || claim.deskId !== desk.id) ? claim : null
                return h(Checkbox, { key: p.id, checked: projectIds.includes(p.id), onChange: () => toggleProj(p.id), label: `${p.key} · ${p.name}${other ? ` ${tf(t, 'claim', { name: other.deskName })}` : ''}` })
              }))) : null,
            !isEdit && scope === 'standalone' ? h(Checkbox, { checked: autoCreateProject, onChange: setAutoCreateProject, label: t('acP') }) : null,
            h('div', { className: 'cos-fd' },
              h('label', { className: 'cos-lb', htmlFor: 'cos-ed-cwd' }, t('dwL')),
              h(Input, { id: 'cos-ed-cwd', value: cwd, placeholder: t('dwP'), onChange: e => setCwd(e.target.value) })),
            h('div', { className: 'cos-fd' },
              h('label', { className: 'cos-lb', htmlFor: 'cos-ed-focus' }, t('fpL')),
              h('textarea', { id: 'cos-ed-focus', className: 'cos-ta', rows: 4, value: focusPrompt, placeholder: t('fpP'), onChange: e => setFocusPrompt(e.target.value) })),
            h('div', { className: 'cos-fd' },
              h('label', { className: 'cos-lb', htmlFor: 'cos-ed-skills' }, t('skL')),
              h(Input, { id: 'cos-ed-skills', value: skillsRaw, placeholder: t('skP'), onChange: e => setSkillsRaw(e.target.value) }))))
        }

        function DeskMainPage() {
          const state = useStore()
          const view = findViewById(state, state.selectedDeskId)
          const activeDeskId = view?.desk?.id ?? state.defaultDeskId
          const [activeTab, setActiveTab] = React.useState('overview')
          const [wikiPage, setWikiPage] = React.useState('index.md')
          const [wikiContent, setWikiContent] = React.useState('')
          const [wikiLintPreview, setWikiLintPreview] = React.useState('')
          const [moreOpen, setMoreOpen] = React.useState(false)
          const [policyOpen, setPolicyOpen] = React.useState(false)
          const [depthOpen, setDepthOpen] = React.useState(false)
          const [modalMode, setModalMode] = React.useState(null)
          const [saving, setSaving] = React.useState(false)
          const rowCtx = useRowContextMenu({ tr: t, desk: view?.desk ?? null, state })

          const prevDeskIdRef = React.useRef(activeDeskId)

          React.useEffect(() => { const leave = enterActivePanel(); void refresh(); return leave }, [])

          React.useEffect(() => {
            if (prevDeskIdRef.current !== activeDeskId) {
              prevDeskIdRef.current = activeDeskId
              setWikiLintPreview('')
              if (!state.pendingWikiPage) setWikiPage('index.md')
            }
          }, [activeDeskId, state.pendingWikiPage])

          React.useEffect(() => {
            if (!state.pendingOpenModal && !state.pendingOpenTab && !state.pendingWikiPage) return
            const patch = {}
            if (state.pendingOpenModal) { setModalMode(state.pendingOpenModal); patch.pendingOpenModal = null }
            if (state.pendingOpenTab) { setActiveTab(state.pendingOpenTab); patch.pendingOpenTab = null }
            if (state.pendingWikiPage) { setWikiPage(state.pendingWikiPage); setWikiLintPreview(''); patch.pendingWikiPage = null }
            setSnap(patch)
          }, [state.pendingOpenModal, state.pendingOpenTab, state.pendingWikiPage])

          React.useEffect(() => {
            if (!activeDeskId) return
            const body = wikiPage === 'index.md' ? { deskId: activeDeskId, action: 'index' } : { deskId: activeDeskId, action: 'read', page: wikiPage }
            void fetchJson('/chief-of-staff/wiki', { method: 'POST', body }).then(d => setWikiContent(d.content || '')).catch(() => {})
          }, [activeDeskId, wikiPage, view?.wiki?.rev])

          const runSaving = async fn => {
            if (!activeDeskId) return
            setSaving(true)
            try { await fn() } catch (err) { toastErr(err) } finally { setSaving(false) }
          }

          const updateSettings = patch => runSaving(async () => {
            await fetchJson('/chief-of-staff/settings', { method: 'POST', body: { deskId: activeDeskId, ...patch } })
            await refresh()
            toastOk(t('okSv'))
          })

          const previewLint = () => {
            if (wikiLintPreview) { setWikiLintPreview(''); return }
            void runSaving(async () => {
              const res = await fetchJson('/chief-of-staff/wiki', { method: 'POST', body: { deskId: activeDeskId, action: 'lint_preview' } })
              setWikiLintPreview(res.numberedIndex || '')
            })
          }

          const registerSchedule = action => runSaving(async () => {
            await fetchJson('/chief-of-staff/schedule', { method: 'POST', body: { deskId: activeDeskId, action } })
            toastOk(t('okSc'))
          })

          if (!view) {
            return h('main', { className: 'cos-pg', 'data-cos-desk': '' },
              h(CosToastHost, null),
              h('div', { className: 'cos-in' }, h('p', { className: 'cos-mt' }, t('sub'))))
          }

          const { desk, buckets, retroQueue, unconsumedInbox, wiki } = view
          const awaitingReview = buckets.awaitingReview ?? []
          const reviewRows = [...buckets.ready, ...awaitingReview]
          const boundProjects = state.allBoardProjects.filter(p => (desk.scope === 'projects' && desk.projectIds.includes(p.id)) || (desk.scope === 'standalone' && desk.defaultProjectId === p.id))
          const tabs = [
            { value: 'overview', label: t('tOv'), id: 'cos-t-ov', panelId: 'cos-p-ov' },
            { value: 'wiki', label: t('tWk'), id: 'cos-t-wk', panelId: 'cos-p-wk' },
            { value: 'settings', label: t('tSt'), id: 'cos-t-st', panelId: 'cos-p-st' },
          ]
          const hasLive = buckets.needsAttention.length + buckets.running.length + reviewRows.length + retroQueue.length + buckets.idleTasks.length + buckets.dueRoutines.length > 0

          const pageRow = ({ icon, title, sub, tip, onClick, onContextMenu, action, warn = false }) => h('div', {
            className: `cos-pr${warn ? ' is-w' : ''}`,
            ...(onContextMenu ? { onContextMenu } : {}),
            ...(tip ? { title: tip } : {}),
          },
          h(onClick ? 'button' : 'div', { ...(onClick ? { type: 'button', onClick } : {}), className: `cos-pr-b${onClick ? '' : ' is-s'}` },
            h('span', { className: 'cos-pr-i', 'aria-hidden': true }, icon),
            h('span', { className: 'cos-pr-m' }, h('span', { className: 'cos-pr-t' }, title), sub ? h('span', { className: 'cos-pr-s' }, sub) : null)),
          action ? h('div', { className: 'cos-pr-a' }, action) : null)

          const card = (title, body, right = null, cls = '') => h('div', { className: `cos-cd${cls ? ` ${cls}` : ''}` },
            h('div', { className: 'cos-cdh' }, isStr(title) ? h('h2', { className: 'cos-ch' }, title) : title, right),
            body)

          const deskTarget = deskBoardTarget(desk)
          const boardActBtn = r => (r?.taskId || r?.identifier
            ? wrapTip(t('opBd'), btn({ variant: 'ghost', className: 'cos-ib', 'aria-label': t('opBd'), onClick: () => openBoardTask(r) }, h(IconBoardMini, { size: 14 })), 'left')
            : null)
          const moreItems = [
            { id: 'pause', label: desk.paused ? t('resume') : t('pause'), icon: h(StateDot, { state: desk.paused ? 'done' : 'idle', size: 10 }) },
            { id: 'board', label: t('board'), icon: h(IconBoardMini, { size: 14 }) },
            { id: 'create', label: t('newD'), icon: h(IconPlusOutlineRegular, { size: 14 }) },
          ]
          const wikiPages = Array.isArray(wiki?.pages) && wiki.pages.length > 0 ? wiki.pages : ['index.md']
          const mdText = wikiContent || wiki?.preview || ''

          return h('main', { className: 'cos-pg', 'data-cos-desk': desk.id },
            h(CosToastHost, null),
            h('div', { className: 'cos-in' },
              state.desks.length > 1 ? h('nav', { className: 'cos-db-bar', 'data-cos-desk-bar': '', 'aria-label': t('panel') },
                h('div', { className: 'cos-dts' }, state.desks.map(v => {
                  const b = v.buckets?.needsAttention?.length ?? 0
                  return h('button', {
                    key: v.desk.id, type: 'button',
                    className: `cos-dtab${v.desk.id === desk.id ? ' is-a' : ''}${v.desk.paused ? ' is-p' : ''}`,
                    'data-desk-tab': v.desk.id, onClick: () => setSnap({ selectedDeskId: v.desk.id }),
                  },
                  colorDot(v.desk.color),
                  h('span', { className: 'cos-dtab-l' }, v.desk.name),
                  v.desk.paused ? h('span', { className: 'cos-tm' }, t('paused')) : (b > 0 ? h('span', { className: 'cos-tc' }, String(b)) : null))
                })),
                btn({ variant: 'ghost', 'data-cos-create-btn': '', onClick: () => setModalMode('create') }, h(IconPlusOutlineRegular, { size: 14 }), t('newD'))) : null,
              h('header', { className: 'cos-phd' },
                h('div', { className: 'cos-pid' },
                  h('div', { className: 'cos-ptr' },
                    colorDot(desk.color, 'cos-dt-l'),
                    h('h1', { className: 'cos-pt' }, desk.name),
                    h(Tag, { tone: 'neutral' }, t(`sc_${desk.scope}`)),
                    desk.paused ? h(Tag, { tone: 'warning' }, t('paused')) : (desk.activeSessionId ? h(Tag, { tone: 'success' }, t('active')) : null)),
                  h('p', { className: 'cos-ps' }, desk.focusPrompt ? desk.focusPrompt.slice(0, 140) : t('sub'))),
                h('div', { className: 'cos-pa' },
                  btn({ variant: 'primary', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start')),
                  btn({ variant: 'outline', disabled: state.busy, onClick: () => void triggerShift(desk.id) }, h(IconShift, { size: 14 }), t('shift')),
                  btn({ variant: 'outline', disabled: state.busy, onClick: () => setModalMode('edit') }, h(IconEditOutlineRegular, { size: 14 }), t('editD')),
                  h(Menu, {
                    open: moreOpen, onClose: () => setMoreOpen(false), portal: true, dense: true, align: 'end',
                    anchor: btn({ variant: 'ghost', className: 'cos-ib', 'aria-label': t('more'), 'aria-haspopup': 'menu', 'aria-expanded': moreOpen, onClick: () => setMoreOpen(v => !v) },
                      IconEllipsisOutlineRegular ? h(IconEllipsisOutlineRegular, { size: 16 }) : h('span', null, '···')),
                    items: moreItems,
                    onSelect: id => {
                      setMoreOpen(false)
                      if (id === 'pause') void togglePauseDesk(desk)
                      else if (id === 'board') openBoard(deskTarget)
                      else if (id === 'create') setModalMode('create')
                    },
                  }))),
              h('div', { className: 'cos-tw' },
                isFn(SegmentedTabs)
                  ? h(SegmentedTabs, { size: 'sm', items: tabs, value: activeTab, onChange: setActiveTab, label: t('tLbl'), className: 'cos-seg' })
                  : h('div', { className: 'cos-ftabs', role: 'tablist' }, tabs.map(tb => h('button', { key: tb.value, type: 'button', role: 'tab', 'aria-selected': activeTab === tb.value, onClick: () => setActiveTab(tb.value) }, tb.label)))),
              activeTab === 'overview' ? h('section', { id: 'cos-p-ov', role: 'tabpanel', className: 'cos-stk' },
                h('div', { className: 'cos-ks' },
                  [
                    [buckets.needsAttention.length, t('kAt'), buckets.needsAttention.length > 0 ? ' is-w' : ''],
                    [buckets.running.length, t('kRn'), buckets.running.length > 0 ? ' is-a' : ''],
                    [reviewRows.length, t('kRt'), ''],
                    [unconsumedInbox.length, t('kUn'), unconsumedInbox.length > 0 ? ' is-a' : ''],
                  ].map(([val, lbl, cls]) => h('div', { key: lbl, className: `cos-k${cls}` }, h('span', { className: 'cos-kv' }, String(val)), h('span', { className: 'cos-kl' }, lbl)))),
                unconsumedInbox.length > 0 ? card(
                  h('div', { className: 'cos-cdhc' }, h('h2', { className: 'cos-ch' }, `${t('inbT')} (${unconsumedInbox.length})`), h('p', { className: 'cos-cs' }, t('inbH'))),
                  h('div', { className: 'cos-pls' }, unconsumedInbox.toReversed().map(it => h('div', { key: it.id }, pageRow({
                    warn: it.kind === 'needs_attention',
                    icon: h(StateDot, { state: it.kind === 'needs_attention' ? 'warning' : 'done', size: 10 }),
                    title: inboxTitle(t, it), sub: inboxDetail(t, it),
                    onClick: () => openItemTarget(it, desk.id),
                    action: h('div', { className: 'cos-cda' },
                      it.sessionId ? boardActBtn(it) : null,
                      wrapTip(t('dkDmI'), btn({ variant: 'ghost', className: 'cos-ib', disabled: state.busy, 'aria-label': t('dkDmI'), onClick: () => void syncInbox(desk.id, { dismiss: true, ids: [it.id] }) }, h(IconCloseOutlineRegular, { size: 13 })), 'left')),
                  })))),
                  h('div', { className: 'cos-cda' },
                    btn({ variant: 'primary', disabled: state.busy, onClick: () => void syncInbox(desk.id, { dismiss: false }) }, t('dkSy')),
                    btn({ variant: 'outline', disabled: state.busy, onClick: () => void syncInbox(desk.id, { dismiss: true }) }, t('dkDmA'))),
                  'cos-icd',
                ) : null,
                !hasLive && unconsumedInbox.length === 0 ? h('div', { className: 'cos-ec' },
                  h(IconCompass, { size: 24 }),
                  h('h2', { className: 'cos-et' }, t('empT')),
                  h('p', { className: 'cos-eh' }, t('empH')),
                  h('div', { className: 'cos-ea' },
                    btn({ variant: 'primary', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start')),
                    btn({ variant: 'outline', onClick: () => openBoard(deskTarget) }, t('board')))) : null,
                buckets.needsAttention.length > 0 ? card(`${t('attn')} (${buckets.needsAttention.length})`,
                  h('div', { className: 'cos-pls' }, buckets.needsAttention.map(r => h('div', { key: `${r.taskId}:${r.sessionId}` }, pageRow({
                    warn: true, icon: h(StateDot, { state: r.reason === 'error' ? 'error' : 'warning', size: 10 }),
                    title: r.title, sub: [r.identifier, trLookup(t, 'rs_', r.reason)].filter(Boolean).join(' · '), tip: r.detail || undefined,
                    onClick: () => (r.sessionId ? openSession(r.sessionId) : openBoardTask(r)),
                    onContextMenu: e => rowCtx.openAt(e, 'task', r),
                    action: rowCtx.menuBtn('task', r),
                  }))))) : null,
                buckets.running.length > 0 ? card(`${t('run')} (${buckets.running.length})`,
                  h('div', { className: 'cos-pls' }, buckets.running.map(r => h('div', { key: `r:${r.taskId}:${r.sessionId}` }, pageRow({
                    icon: h(StateDot, { state: 'ongoing', size: 12 }), title: r.title,
                    sub: [r.identifier, stageLabel(t, r.stage)].filter(Boolean).join(' · '),
                    onClick: () => (r.sessionId ? openSession(r.sessionId) : openBoardTask(r)),
                    onContextMenu: e => rowCtx.openAt(e, 'task', r),
                    action: rowCtx.menuBtn('task', r),
                  }))))) : null,
                reviewRows.length > 0 ? card(`${t('ready')} (${reviewRows.length})`,
                  h('div', { className: 'cos-pls' }, reviewRows.map(r => h('div', { key: `rd:${r.taskId}:${r.sessionId || 'r'}` }, pageRow({
                    icon: r.state === 'ready' ? h(StateDot, { state: 'done', size: 10 }) : colorDot(r.stageColor || '#16a34a'),
                    title: r.title, sub: reviewDetail(t, r),
                    onClick: () => (r.sessionId ? openSession(r.sessionId) : openBoardTask(r)),
                    onContextMenu: e => rowCtx.openAt(e, 'task', r),
                    action: h('div', { className: 'cos-cda' }, rowCtx.doneBtn(r), rowCtx.menuBtn('task', r)),
                  }))))) : null,
                retroQueue.length > 0 ? card(`${t('retQ')} (${retroQueue.length})`,
                  h('div', { className: 'cos-pls' }, retroQueue.map(q => h('div', { key: `rq:${q.id}` }, pageRow({
                    icon: h(IconSparkleRegular, { size: 15 }), title: q.title || q.identifier || t('rTag'), sub: retroDetail(t, q),
                    onClick: () => void triggerRetro(desk.id, q),
                    onContextMenu: e => rowCtx.openAt(e, 'retro', q),
                    action: h('div', { className: 'cos-cda' },
                      btn({ variant: 'outline', disabled: state.busy, onClick: () => void triggerRetro(desk.id, q) }, t('rRun')),
                      rowCtx.menuBtn('retro', q)),
                  }))))) : null,
                buckets.idleTasks.length > 0 ? card(`${t('idle')} (${buckets.idleTasks.length})`,
                  h('div', { className: 'cos-pls' }, buckets.idleTasks.map(r => h('div', { key: `i:${r.taskId}` }, pageRow({
                    icon: colorDot(r.stageColor || '#6b7280'), title: r.title,
                    sub: [r.identifier, stageLabel(t, r.stage), t('idleD')].filter(Boolean).join(' · '),
                    onClick: () => openBoardTask(r),
                    onContextMenu: e => rowCtx.openAt(e, 'task', r),
                    action: rowCtx.menuBtn('task', r),
                  }))))) : null,
                buckets.dueRoutines.length > 0 ? card(`${t('due')} (${buckets.dueRoutines.length})`,
                  h('div', { className: 'cos-pls' }, buckets.dueRoutines.map(r => h('div', { key: `rt:${r.routineId}` }, pageRow({
                    icon: IconClockOutlineRegular ? h(IconClockOutlineRegular, { size: 15 }) : h(StateDot, { state: 'warning', size: 10 }),
                    title: r.title, sub: r.cadenceDays ? tf(t, 'cadD', { n: r.cadenceDays }) : t('kd_routine_due'),
                    onClick: () => openBoardRoutine(r),
                    onContextMenu: e => rowCtx.openAt(e, 'routine', r),
                    action: rowCtx.menuBtn('routine', r),
                  })))),
                  btn({ variant: 'ghost', onClick: () => openBoard({ layout: 'routines', ...deskTarget }) }, t('board'))) : null) : null,
              activeTab === 'wiki' ? h('section', { id: 'cos-p-wk', role: 'tabpanel', className: 'cos-stk' },
                card(
                  h('div', { className: 'cos-wps' }, wikiPages.map(pg => h('button', {
                    key: pg, type: 'button', className: `cos-wp${!wikiLintPreview && wikiPage === pg ? ' is-a' : ''}`,
                    onClick: () => { setWikiLintPreview(''); setWikiPage(pg) },
                  }, pg === 'index.md' ? t('wkIdx') : pg.replace(/\.md$/, '')))),
                  h(React.Fragment, null,
                    wikiLintPreview ? h('pre', { className: 'cos-pre' }, wikiLintPreview)
                      : (mdText ? (isFn(MarkdownText) ? h('div', { className: 'cos-md' }, h(MarkdownText, { text: mdText, labels: markdownLabels(t), variant: 'body' })) : h('pre', { className: 'cos-pre' }, mdText))
                        : h('p', { className: 'cos-mt' }, t('wkEmp'))),
                    wiki?.root ? h('p', { className: 'cos-wf cos-mn' }, `${wiki.root}/${wikiPage}`) : null),
                  btn({ variant: 'outline', disabled: saving, onClick: previewLint }, wikiLintPreview ? t('wkBk') : t('wkLt')))) : null,
              activeTab === 'settings' ? h('section', { id: 'cos-p-st', role: 'tabpanel', className: 'cos-stk' },
                card(t('focT'), h(React.Fragment, null,
                  boundProjects.length > 0 ? h('div', { className: 'cos-tgs' }, boundProjects.map(p => h('button', { key: p.id, type: 'button', className: 'cos-ptg', onClick: () => openBoard({ projectId: p.id }) }, h(Tag, { tone: 'neutral' }, `${p.key} · ${p.name}`)))) : null,
                  desk.skillsHint?.length > 0 ? h('div', { className: 'cos-tgs' }, desk.skillsHint.map(s => h(Tag, { key: s, tone: 'outline' }, s))) : null,
                  h('p', { className: 'cos-fb' }, desk.focusPrompt || t('noFoc'))),
                btn({ variant: 'outline', onClick: () => setModalMode('edit') }, t('editD'))),
                card(t('dutT'), h('div', { className: 'cos-srl' },
                  h('div', { className: 'cos-sr' },
                    h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('dutL')), h('span', { className: 'cos-srh' }, t('dutH'))),
                    isFn(Switch)
                      ? h(Switch, { checked: !desk.paused, disabled: state.busy, label: t('dutL'), onChange: () => void togglePauseDesk(desk) })
                      : btn({ variant: 'outline', disabled: state.busy, onClick: () => void togglePauseDesk(desk) }, desk.paused ? t('resume') : t('pause'))),
                  h('div', { className: 'cos-sr' },
                    h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('polL')), h('span', { className: 'cos-srh' }, t('polH'))),
                    h(Menu, {
                      open: policyOpen, onClose: () => setPolicyOpen(false), portal: true, dense: true, align: 'end', selectedId: desk.autoWakePolicy,
                      anchor: btn({ variant: 'outline', className: 'cos-sb', disabled: saving, onClick: () => setPolicyOpen(v => !v) }, h('span', { className: 'cos-stxt' }, t(`pol_${desk.autoWakePolicy}`)), h(IconChevronDownOutlineRegular, { size: 13 })),
                      items: ['passive_plus_urgent', 'passive_only', 'active_relay'].map(p => ({ id: p, label: t(`pol_${p}`) })),
                      onSelect: id => { setPolicyOpen(false); if (id !== desk.autoWakePolicy) void updateSettings({ autoWakePolicy: id }) },
                    })),
                  h('div', { className: 'cos-sr' },
                    h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('depL')), h('span', { className: 'cos-srh' }, t('depH'))),
                    h(Menu, {
                      open: depthOpen, onClose: () => setDepthOpen(false), portal: true, dense: true, align: 'end', selectedId: String(desk.maxDispatchDepth),
                      anchor: btn({ variant: 'outline', className: 'cos-sb is-s', disabled: saving, onClick: () => setDepthOpen(v => !v) }, h('span', null, String(desk.maxDispatchDepth)), h(IconChevronDownOutlineRegular, { size: 13 })),
                      items: [1, 2, 3, 4].map(n => ({ id: String(n), label: String(n) })),
                      onSelect: id => { setDepthOpen(false); const d = Number(id); if (d !== desk.maxDispatchDepth) void updateSettings({ maxDispatchDepth: d }) },
                    })),
                  h('div', { className: 'cos-sr' },
                    h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('schL')), h('span', { className: 'cos-srh' }, tf(t, 'schH', { cron: desk.nightlyTidyUp?.cron || '0 3 * * 0' }))),
                    h('div', { className: 'cos-cda' },
                      btn({ variant: 'outline', disabled: saving, onClick: () => void registerSchedule('register_wiki_lint') }, t('rLint')),
                      btn({ variant: 'outline', disabled: saving, onClick: () => void registerSchedule('register_patrol') }, t('rPat')))))),
                desk.historySessionIds.length > 0 ? card(`${t('hist')} (${desk.historySessionIds.length})`,
                  h('div', { className: 'cos-pls' }, desk.historySessionIds.slice(0, 8).map((sid, idx) => h('div', { key: sid }, pageRow({
                    icon: h(IconShift, { size: 14 }), title: idx === 0 ? t('shLat') : tf(t, 'shOld', { n: idx + 1 }), sub: shortSid(sid), onClick: () => openSession(sid),
                  }))))) : null) : null),
            modalMode ? h(DeskEditorModal, { mode: modalMode, desk: modalMode === 'edit' ? desk : null, state, onClose: () => setModalMode(null), onSaved: nextId => { if (nextId) setSnap({ selectedDeskId: nextId }) } }) : null,
            rowCtx.overlay)
        }

        const regSlot = (slotName, opts, comp) => ctx.slots.inject(slotName, () => ctx.slots.register({ name: slotName, ...opts }, comp))
        regSlot('sidebar.panellist', { id: PANEL_ID, order: 34, locale: NS, label: () => t('panel') }, ({ size }) => h(IconCompass, { size: size ?? 16 }))
        regSlot('sidebar.panellist.trailing', { id: PANEL_ID, locale: NS }, SidebarBadge)
        regSlot('main', { key: PANEL_ID, locale: NS }, DeskMainPage)
        ctx.slots.inject('conversation.session.panel.section', function* () {
          yield ctx.slots.register({ name: 'conversation.session.panel.section', id: PANEL_ID, order: 138, locale: NS, label: () => t('radar') }, RadarPanelSection)
          yield ctx.slots.register({ name: 'conversation.session.panel.section.actions', key: PANEL_ID, locale: NS }, RadarPanelActions)
        })
        regSlot('conversation.session.header.actions', { id: PANEL_ID, order: 15, locale: NS }, HeaderActions)
        regSlot('conversation.input.dock', { id: PANEL_ID, order: 10, locale: NS }, ComposerDock)
        for (const toolKey of ['cos_dispatch', 'cos_overview', 'cos_steer', 'cos_shift', 'cos_wiki', 'cos_memorial']) {
          regSlot('tool.call.toolview', { key: toolKey, locale: NS, priority: -10 }, CosToolRow)
        }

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

        ctx.effect(() => () => {
          disposed = true
          stopPolling()
          if (typeof document !== 'undefined') document.removeEventListener?.('visibilitychange', onWakeRefresh)
          if (typeof window !== 'undefined') window.removeEventListener?.('focus', onWakeRefresh)
          listeners.clear()
          toastHosts.clear()
          if (typeof window !== 'undefined' && window.__DSH_COS__ === bus) delete window.__DSH_COS__
          offNav?.()
          offLocale?.()
        })
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `.cos-bd,.cos-ha,.cos-dk,.cos-rd,.cos-tv,.cos-pg,.cos-md-dlg{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--b3:var(--dsw-alias-border-l3);--bg0:var(--dsw-alias-bg-base);--bg1:var(--dsw-alias-bg-layer-1);--bg2:var(--dsw-alias-bg-layer-2);--hv:var(--dsw-alias-interactive-bg-hover);--act:var(--dsw-specific-sidebar-nav-item-active,var(--dsw-alias-interactive-bg-active));--pr:var(--dsw-alias-state-business-primary);--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--rs:var(--dsw-radius-sm,8px);--rm:var(--dsw-radius-md,10px);--rl:var(--dsw-radius-lg,12px);--rx:var(--dsw-radius-xs,6px);--rg:var(--dsw-focus-ring-color,var(--pr))}.cos-bd,.cos-hc,.cos-dk-it-m,.cos-spm,.cos-sc,.cos-fl,.cos-tc,.cos-kv{font-variant-numeric:tabular-nums}.cos-bd,.cos-hc,.cos-dk-x,.cos-rb,.cos-pr-i{display:inline-flex;align-items:center;justify-content:center}.cos-ha,.cos-dk-ch,.cos-dk-a,.cos-tv-lk,.cos-dtab,.cos-wp,.cos-pr-a,.cos-ftabs,.cos-ptg{display:inline-flex;align-items:center}.cos-bd,.cos-hc{min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:var(--hv);color:var(--c2);font-size:11px;font-weight:600;line-height:1}.cos-bd.is-w{background:var(--wn);color:var(--dsw-alias-label-on-color)}.cos-bd:not([data-wide]){min-width:14px;height:14px;padding:0 3px;font-size:9.5px}.cos-hc{padding:0 4px}.cos-hc.is-w{background:color-mix(in srgb,var(--wn) 16%,transparent);color:var(--wn)}.cos-dt,.cos-dt-l{display:inline-block;border-radius:999px;flex:none}.cos-dt{width:8px;height:8px}.cos-dt-l{width:10px;height:10px}.cos-ha{gap:2px;flex:none}.cos-ht{gap:6px;padding-inline:8px;color:var(--c2);font-weight:500}.cos-hn,.cos-dk-p,.cos-dk-it-t,.cos-tv-sm,.cos-dtab-l,.cos-pr-t,.cos-pr-s,.cos-wf,.cos-stxt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-hn{max-width:128px;color:var(--c1)}.cos-hp{font-size:11px;color:var(--c3)}.cos-ib{width:28px;min-width:28px;padding:0;color:var(--c2)}.cos-dk{container-type:inline-size;box-sizing:border-box;flex:none;margin:0 auto;width:calc(100% - 2 * var(--dsh-composer-side-clearance,16px) - 4 * var(--dsh-composer-dock-inset,8px));max-width:calc(var(--dsh-composer-card-max-width,760px) - 4 * var(--dsh-composer-dock-inset,8px))}.cos-dk-c{position:relative;isolation:isolate;overflow:hidden;border:0;border-radius:var(--rl);background:var(--bg2);--dsw-elevation-stroke-color:var(--b1);box-shadow:var(--dsw-elevation-panel);color:var(--c1)}.cos-dk[data-urgent] .cos-dk-c{--dsw-elevation-stroke-color:color-mix(in srgb,var(--wn) 42%,var(--b1))}.cos-dk-h{display:flex;align-items:center;gap:6px;min-height:36px;padding:4px 6px 4px 12px;box-sizing:border-box}.cos-dk-l,.cos-dk-ib,.cos-pr-b{display:flex;align-items:center;flex:1 1 auto;min-width:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.cos-dk-l{gap:8px;padding:0}.cos-dk-ib{gap:8px;padding:4px 6px}.cos-pr-b{gap:10px;padding:2px 0}.cos-pr-b.is-s{cursor:default}.cos-dk-l:focus-visible,.cos-dk-x:focus-visible,.cos-rb:focus-visible,.cos-ptg:focus-visible,.cos-swc:focus-visible,.cos-ta:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-dk-t{flex:none;font-size:13px;line-height:20px;font-weight:500;color:var(--c1);white-space:nowrap}.cos-dk-p{flex:1 1 auto;font-size:13px;line-height:20px;color:var(--c2)}.cos-dk-ch{flex:none;color:var(--c3)}.cos-dk-a{gap:2px;flex:none}.cos-dk-s{height:26px;padding-inline:8px;font-size:12px;font-weight:500;color:var(--pr)}.cos-dk-x,.cos-rb{padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none}.cos-dk-x{width:24px;height:24px}.cos-rb{width:22px;height:22px}.cos-ptg{padding:0;border:0;background:transparent;border-radius:var(--rx);cursor:pointer}.cos-dk-x:disabled{opacity:.45;cursor:default}.cos-dk-ls{list-style:none;margin:0;padding:2px 6px 6px;border-top:.5px solid var(--b2);display:flex;flex-direction:column;gap:1px;max-height:168px;overflow-y:auto;overscroll-behavior:contain}.cos-dk-it{display:flex;align-items:center;gap:4px;min-height:28px;border-radius:var(--rs);padding-right:2px}.cos-dk-it-t{flex:1 1 auto;font-size:12.5px;line-height:18px;color:var(--c1)}.cos-dk-it-m{flex:none;font-size:11.5px;line-height:16px;color:var(--c3);white-space:nowrap}@container (max-width:460px){.cos-dk-p{display:none}}.cos-spm{font:var(--dsw-font-xxs-12);color:var(--c3);white-space:nowrap}.cos-spm.is-w{color:var(--wn);font-weight:500}.cos-rd,.cos-sg,.cos-sl,.cos-tv,.cos-tv-b,.cos-tv-c,.cos-in,.cos-pid,.cos-stk,.cos-cd,.cos-cdhc,.cos-pls,.cos-pr-m,.cos-srl,.cos-src,.cos-fm,.cos-fd,.cos-pl{display:flex;flex-direction:column;min-width:0}.cos-rd{gap:6px}.cos-sh{display:flex;align-items:center;justify-content:space-between;padding:4px 6px 2px;font:var(--dsw-font-xxs-12);font-weight:500;color:var(--c3)}.cos-sw,.cos-pr.is-w{background:color-mix(in srgb,var(--wn) 7%,transparent)}.cos-sm{color:var(--c2)}.cos-se{padding:4px 6px;font:var(--dsw-font-xxs-12);color:var(--c3)}.cos-sf{padding-top:4px;border-top:.5px solid var(--b2)}.cos-fl{color:var(--c3);font:var(--dsw-font-xxs-12)}.cos-tv-r{min-width:0}.cos-tv-t,.cos-tv-sm{font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.cos-tv-t{color:var(--c2)}.cos-tv-sm{flex:1 1 auto}.cos-tv-sm.is-e,.cos-tv-p.is-e{color:var(--er)}.cos-tv-sp{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.cos-tv-lk{gap:3px;height:22px;padding:0 6px;border:0;border-radius:var(--rx);background:transparent;color:var(--pr);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;flex:none}.cos-tv-b{gap:8px;margin:4px 0 4px 4px;padding:8px 10px;border-left:1px solid var(--b3);border-radius:0 var(--rs) var(--rs) 0;background:var(--bg1)}.cos-tv-io{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.cos-tv-c{gap:4px}.cos-tv-l{font-size:11px;font-weight:500;color:var(--c3)}.cos-tv-p,.cos-pre,.cos-mn{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}.cos-tv-p{margin:0;max-height:180px;overflow:auto;font-size:11.5px;line-height:1.45;color:var(--c2);white-space:pre-wrap;word-break:break-word}.cos-pg{container-type:inline-size;height:100%;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--bg0);color:var(--c1);font-size:13px;line-height:20px}.cos-pg *,.cos-pg *::before,.cos-pg *::after{box-sizing:border-box}.cos-in{max-width:940px;margin:0 auto;padding:24px 28px 40px;gap:16px}.cos-db-bar,.cos-cdh,.cos-phd,.cos-sr,.cos-mf{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.cos-phd{align-items:flex-start;gap:16px}.cos-dts,.cos-ptr,.cos-pa,.cos-cda,.cos-wps,.cos-tgs,.cos-fr,.cos-mfr,.cos-ea{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cos-dts,.cos-wps{gap:4px}.cos-cda{gap:6px;flex:none}.cos-dtab,.cos-wp{gap:6px;height:30px;padding:0 10px;border:0;border-radius:var(--rs);background:transparent;color:var(--c2);font:inherit;font-size:13px;cursor:pointer;max-width:220px}.cos-wp{height:28px;font-size:12.5px}.cos-dtab.is-a,.cos-wp.is-a{background:var(--act);color:var(--c1);font-weight:500}.cos-dtab.is-p{opacity:.72}.cos-tc{font-size:11px;font-weight:600;color:var(--wn)}.cos-tm{font-size:11px;color:var(--c3)}.cos-pid{gap:4px;flex:1 1 280px}.cos-pt{margin:0;font-size:20px;line-height:28px;font-weight:600}.cos-ps{margin:0;color:var(--c2);max-width:620px}.cos-pa{flex:none}.cos-tw{display:flex;align-items:center}.cos-seg{width:min(360px,100%)}.cos-ftabs{gap:4px}.cos-stk{gap:14px}.cos-ks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.cos-k{display:flex;flex-direction:column;gap:2px;padding:12px 14px;border-radius:var(--rm);border:.5px solid var(--b2);background:var(--bg1)}.cos-kv{font-size:20px;line-height:26px;font-weight:600}.cos-kl{font-size:12px;line-height:16px;color:var(--c3)}.cos-k.is-w .cos-kv{color:var(--wn)}.cos-k.is-a .cos-kv{color:var(--pr)}.cos-cd{gap:10px;padding:16px;border-radius:var(--rl);border:.5px solid var(--b2);background:var(--bg1)}.cos-icd{border-color:color-mix(in srgb,var(--pr) 28%,var(--b2))}.cos-cdhc{gap:2px}.cos-ch{margin:0;font-size:14px;line-height:20px;font-weight:600}.cos-cs{margin:0;font-size:12px;line-height:18px;color:var(--c2)}.cos-pls{gap:2px}.cos-pr{display:flex;align-items:center;gap:8px;min-height:40px;padding:4px 8px;margin:0 -8px;border-radius:var(--rs)}.cos-pr-i{width:18px;height:18px;flex:none;color:var(--c3)}.cos-pr-m{gap:1px;flex:1 1 auto}.cos-pr-t{font-size:13px;line-height:19px;font-weight:500}.cos-pr-s{font-size:12px;line-height:17px;color:var(--c3)}.cos-pr-a{gap:4px;flex:none}.cos-ec{display:flex;flex-direction:column;align-items:center;gap:8px;padding:36px 20px;border-radius:var(--rl);border:.5px solid var(--b2);background:var(--bg1);text-align:center;color:var(--c3)}.cos-et{margin:4px 0 0;font-size:15px;line-height:22px;font-weight:600;color:var(--c1)}.cos-eh{margin:0;max-width:420px;color:var(--c2)}.cos-ea{margin-top:6px;justify-content:center}.cos-md{padding:4px 2px;font-size:13.5px;line-height:1.65}.cos-wf{margin:0;padding-top:8px;border-top:.5px solid var(--b2);font-size:11.5px;color:var(--c3)}.cos-pre{margin:0;padding:12px;border-radius:var(--rs);background:var(--bg0);border:.5px solid var(--b2);font-size:12px;line-height:1.5;max-height:360px;overflow:auto;white-space:pre-wrap;word-break:break-word}.cos-fb{margin:0;line-height:1.6;color:var(--c2);white-space:pre-wrap}.cos-mt{margin:0;color:var(--c3)}.cos-sr{gap:16px;padding:12px 0;border-top:.5px solid var(--b2)}.cos-sr:first-child{border-top:0;padding-top:2px}.cos-sr:last-child{padding-bottom:2px}.cos-src{gap:2px;flex:1 1 240px}.cos-srlb{font-weight:500}.cos-srh,.cos-ht2{font-size:12px;line-height:17px;color:var(--c3)}.cos-sb{justify-content:space-between;gap:8px;max-width:280px}.cos-sb.is-s{min-width:72px}.cos-md-dlg{width:min(520px,100%);max-height:100%}.cos-del-dlg{width:min(420px,100%)}.cos-fm{gap:14px}.cos-fr{align-items:flex-start;gap:12px}.cos-gw{flex:1 1 220px}.cos-fd{gap:6px}.cos-lb{font-size:12.5px;font-weight:500;color:var(--c2)}.cos-sws{display:flex;align-items:center;gap:6px;min-height:28px}.cos-swc{width:20px;height:20px;border-radius:999px;border:2px solid transparent;cursor:pointer;padding:0}.cos-swc[aria-pressed=true]{border-color:var(--c1);transform:scale(1.1)}.cos-pl{gap:8px;padding:10px 12px;border-radius:var(--rs);border:.5px solid var(--b2);background:var(--bg0);max-height:160px;overflow:auto}.cos-ta{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:var(--rs);border:.5px solid var(--b3);background:var(--bg0);color:var(--c1);font:inherit;font-size:13px;line-height:1.5;resize:vertical}.cos-mf{width:100%}.cos-db{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.cos-dg{color:var(--er)}.cos-er{padding:8px 10px;border-radius:var(--rs);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er);font-size:12.5px}@media (hover:hover){.cos-dk-x:hover:not(:disabled),.cos-dk-it:hover,.cos-tv-lk:hover,.cos-dtab:hover,.cos-wp:hover,.cos-rb:hover,.cos-pr:has(button.cos-pr-b):hover{background:var(--hv)}.cos-dk-x:hover:not(:disabled),.cos-dtab:hover,.cos-wp:hover,.cos-rb:hover{color:var(--c1)}.cos-dg:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er)}}@media (max-width:600px){.cos-hi{display:none}.cos-hn{max-width:96px}.cos-in{padding:16px 16px 32px}.cos-ks{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (pointer:coarse){.cos-ta{font-size:16px}}`,
      },
    },
  }),
})
