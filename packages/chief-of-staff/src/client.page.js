window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, MarkdownText, Menu, Modal, SegmentedTabs, StateDot, Switch, Tag, isBehindModal, writeClipboard,
      IconChevronDownOutlineRegular, IconClockOutlineRegular, IconCloseOutlineRegular,
      IconEditOutlineRegular, IconEllipsisOutlineRegular, IconPlusOutlineRegular,
      IconSearchOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const PAGE_NS = 'chief-of-staff-page'
    const DESK_COLORS = ['#6366f1', '#0284c7', '#ca8a04', '#059669', '#dc2626', '#9333ea', '#ea580c', '#0d9488']

    const PAGE_COPY = {
      en: {
        empT: 'All quiet in this desk',
        relayAck: 'Mark as read', relayFailed: 'Relay failed, check the session', relayDenied: 'Relay stopped: access denied',
        receiptMissing: 'No task receipt', receiptUnknown: 'Task receipt unconfirmed', receiptPresent: 'Task receipt posted', receiptNotRequired: 'Read-only (no card receipt needed)',
        workerError: 'Worker error', verifyBlocked: 'Verification blocked, check before retrying',
        relayMetrics: 'Time from worker turn end (P90)', relayConsumed: 'Cleared from unread', relayDelivered: 'Shown in inbox', relayConfirmed: 'Marked as read',
        empH: 'No blocked tasks, active runs, or unread updates.',
        empPT: 'This desk is paused',
        empPH: 'Background relays and alert badges are muted. Resume duty to track updates again.',
        psBar: 'Duty is paused. Background relays and alert badges are muted.',
        chat: 'Open Desk Chat',
        editD: 'Edit Desk',
        delD: 'Delete Desk',
        active: 'On Duty',
        sc_all: 'Global Catch-all',
        sc_projects: 'Bound Projects',
        sc_standalone: 'Standalone Domain',
        sch_all: 'Handles projects not claimed by other desks.',
        sch_projects: 'Owns selected Task Board projects.',
        sch_standalone: 'Independent domain without a code repo.',
        dkDmA: 'Mark all read',
        inbT: 'Unread Updates',
        inbH: 'Send to the desk chat for triage, or mark read.',
        kAt: 'Attention',
        kRn: 'Running',
        kRt: 'Review & follow-up',
        revReady: 'Ready to review',
        revVerify: 'Needs verification',
        revOpen: 'Review output',
        revAsk: 'Follow up',
        revBlocked: 'Verification blocked',
        evOpen: 'View all evidence',
        evReq: '{done}/{total} required',
        evCount: '{n} checks',
        evImg: '{n} shots',
        evPatch: '{n} patch',
        evBrief: '{n} brief',
        evPr: '{n} PR',
        evThumbAlt: 'Open screenshot',
        lastActive: 'Last activity: {time}',
        showRest: 'Show {n} more',
        showLess: 'Show fewer',
        noSettled: 'No recently closed tasks',
        kUn: 'Unread',
        tOv: 'Overview',
        tWk: 'Wiki',
        tSt: 'Settings & Shifts',
        tLbl: 'Desk sections',
        wkIdx: 'Index',
        wkRoot: 'General',
        wkLt: 'Tidy-up Preview',
        wkBk: 'Back to Page',
        wkEmp: 'No Wiki notes yet',
        wkEmpH: 'Decisions, retros, and workflow notes captured by this desk appear here.',
        wkCp: 'Copy path',
        wkCpd: 'Copied Wiki path.',
        wkNav: 'Wiki pages',
        start: 'Start Desk Chat',
        focT: 'Scope & Environment',
        envSc: 'Scope',
        envCwd: 'Working Directory',
        envCwdIso: 'Isolated desk folder',
        envMod: 'Primary Worker Model',
        envModH: 'Primary model for complex edits, debugging, and design tasks (default tier).',
        envModDef: 'Workspace default',
        envModDefNamed: 'Workspace default ({name})',
        fastMod: 'Fast Worker Model',
        fastModH: 'Lightweight model for quick checks, simple edits, and routine tasks (fast tier). Leave blank to fall back to primary.',
        fastModDef: 'Fallback to primary worker',
        fastModDefNamed: 'Fallback to primary ({name})',
        decMod: 'Decision Judge Model',
        decModH: 'Fast local/small LLM (e.g. local Qwen, reasoning off) to verify owner combo grants, extract missing worker receipts, and silence clean auto-done relays. Fail-closed.',
        decModDef: 'Disabled (rules only)',
        modT: 'Models',
        deskMod: 'Desk / Shift Model',
        deskModH: 'Model for new and shifted desk chats. Leave auto to inherit the current shift.',
        deskModDef: 'Auto (previous shift / default)',
        deskModDefNamed: 'Auto (previous shift / {name})',
        modLoad: 'Loading models…',
        modNone: 'Default (model list unavailable)',
        effL: 'Reasoning Effort',
        effDef: 'Default effort',
        effDefNamed: 'Default ({name})',
        chipDesk: 'Desk',
        chipWrk: 'Primary',
        chipFast: 'Fast',
        chipDec: 'Judge',
        envSk: 'Preferred Skills',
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
        schH: 'Wiki tidy-up: {when} ({cron})',
        schOn: 'Scheduled',
        schOff: 'Not scheduled',
        rLint: 'Wiki Tidy-up',
        rPat: 'Desk Patrol',
        crDay: 'Daily {time}',
        crWk: 'Every {day} {time}',
        dw_0: 'Sun',
        dw_1: 'Mon',
        dw_2: 'Tue',
        dw_3: 'Wed',
        dw_4: 'Thu',
        dw_5: 'Fri',
        dw_6: 'Sat',
        hist: 'Previous Shifts',
        shLat: 'Previous shift',
        shAt: 'Handed over {time}',
        shUnknown: 'Handoff time unavailable',
        refUnknown: 'Unavailable',
        schUnnamed: 'Untitled schedule',
        lpUnnamed: 'Untitled loop',
        schWiki: 'Wiki tidy-up',
        schPatrol: 'Desk patrol',
        schRunning: 'Running',
        schDelivered: 'Last delivered {time}',
        lpOutcome_ok: 'Completed',
        lpOutcome_quiet: 'No updates',
        lpOutcome_error: 'Failed',
        lpOutcome_shifted: 'Shift rotated',
        lpAlsoDeleted: 'Linked schedule deleted.',
        lpPreserved: 'Playbook kept.',
        lpConfirm: 'Delete “{name}”? Its playbook will be kept.',
        lpConfirmSchedule: 'Delete “{name}” and its linked schedule? Its playbook will be kept.',
        shOld: 'Shift #{n}',
        mdCp: 'Copy',
        mdCpd: 'Copied',
        mdFn: 'Footnotes',
        save: 'Save',
        create: 'Create Desk',
        okSv: 'Settings saved.',
        okCr: 'Created "{name}".',
        okDl: 'Desk deleted.',
        okSc: 'Schedule registered.',
        stCnt: '{n} item(s)',
        kd_task_unblocked: 'Prerequisites ready',
        unblk: 'Unblocked · Ready to Dispatch',
        unblkH: 'Declared prerequisites are done. Review or dispatch when ready.',
        unblkDeps: 'After {deps}',
        unblkSub: 'Prerequisites done',
        rtQuiet: 'Router quiet',
        rtFreeze: 'Router paused',
        fltPh: 'Filter radar…',
        fltWkPh: 'Filter Wiki pages…',
        fltClr: 'Clear filter',
        fltEmp: 'No matching items',
        fltCnt: '{shown}/{total}',
        dmFrom: 'From {name}',
        dm_handoff: 'Handoff',
        dm_consult: 'Consult',
        dm_reply: 'Reply',
        dm_escalation: 'Escalation',
        dm_fyi: 'FYI',
        dmArtifact: 'Artifact',
        dmTask: 'Task',
        dmWiki: 'Wiki',
        dmMail: 'Desk Mail',
        dmRead: 'Read message',
        dmHide: 'Hide message',
        srcPaseo: 'Paseo',
        srcRouter: 'Event Router',
        srcExt: 'External',
        tierL2: 'L2 Scoped Dispatch',
        tierL3: 'L3 Read-only',
        fbFrom: 'Fallback from {desk}',
        kd_paseo_event: 'Paseo Event',
        kd_router_event: 'Router Event',
        kd_external_event: 'External Event',
        watchDefL: 'Notify the desk when workers finish',
        watchDefH: 'Each dispatch can override this default. The desk’s wake policy still applies.',
        wtDefL: 'Default Worktree Isolation',
        wtDefH: 'Launch dispatched workers in isolated git worktrees by default.',
        schActive: 'Active',
        schPaused: 'Paused',
        schPause: 'Pause',
        schResume: 'Resume',
        schNext: 'Next {time}',
        schLast: 'Last run {time}',
        kd_loop_auto_shift: 'Auto Shift',
        wkDir_loops: 'Loop Playbooks',
        lpT: 'Scheduled Loops',
        lpH: 'Bind one host schedule to a Wiki playbook with mode guardrails and auto-shift thresholds.',
        lpNew: 'New Loop',
        lpEdit: 'Edit Loop',
        lpDel: 'Delete Loop',
        lpDelOk: 'Confirm Delete',
        lpEmp: 'No scheduled loops configured yet.',
        lpModeReport: 'Report Only',
        lpModeL2: 'Autonomy L2',
        lpModeReportH: 'Read-only triage, Wiki notes, decision briefs, and L3 Action Cards. Worker dispatch is blocked.',
        lpModeL2H: 'Scoped L2 auto-dispatch for whitelisted projects in isolated worktrees, strictly stopping at uncommitted diffs.',
        lpName: 'Loop Name',
        lpNameP: 'e.g. Daily Issue Patrol',
        lpId: 'Loop ID (optional)',
        lpIdP: 'e.g. daily-issue-patrol',
        lpCron: 'Schedule (Cron)',
        lpCronP: 'e.g. 0 9 * * *',
        lpPreset: 'Preset',
        lpPrDaily9: 'Daily 09:00',
        lpPrMon9: 'Mon 09:00',
        lpPrSun3: 'Sun 03:00',
        lpPr6h: 'Every 6 hours',
        lpMode: 'Guardrail Mode',
        lpAllow: 'Allowed Projects (required for L2)',
        lpAllowEmpty: 'No Task Board projects available.',
        lpMaxD: 'Max Dispatches / Run',
        lpWt: 'Require Isolated Worktree',
        lpShiftRuns: 'Auto-Shift Runs (optional)',
        lpShiftEv: 'Auto-Shift Events (optional)',
        lpShiftNone: 'Follow desk setting',
        lpPb: 'Playbook (wiki/loops/<id>.md)',
        lpPbH: 'Editing this playbook updates strategy without recreating the host schedule.',
        lpPbOpen: 'Playbook',
        lpRunNow: 'Run Now',
        lpRuns: '{n} runs this shift',
        lpRunsLim: '{n}/{max} runs',
        lpOkSv: 'Loop saved.',
        lpOkDl: 'Loop deleted.',
        lpOkRun: 'Loop triggered via host schedule.',
        lpOrphan: 'Schedule missing',
        asL: 'Auto-Shift Hygiene',
        asH: 'Rotate to a fresh desk session when loop runs or session events hit threshold.',
        asRuns: 'Max Loop Runs / Shift',
        asEv: 'Max Session Events',
        asOff: 'Off',
        asProg: 'Current shift: {n} loop run(s)',
        asLast: 'Last auto-shift: {time}',
        tFl: 'Fleet',
        flViewGrid: 'Grid',
        flViewList: 'List',
        flOpen: 'Chat',
        flInspect: 'Inspect',
        flExport: 'Save Template',
        flExportOk: 'Saved template "{name}".',
        flRun: '{n} running',
        flNy: '{n} needs you',
        flLis: '{n} listening',
        flNotes: '{n} worker notes',
        flConsults: '{n} consults',
        tplPick: 'Start from Template (optional)',
        tplBlank: 'Blank Desk',
        tplCustomT: 'Saved Custom Templates',
        tplDelOk: 'Template deleted.',
        tplDel: 'Delete',
        subT: 'Event Subscriptions',
        subH: 'Watch GitHub PR/CI/Issues, inbound webhooks, router events, or Paseo triggers.',
        subNew: 'Add Subscription',
        subEmp: 'No event subscriptions configured yet.',
        subName: 'Name',
        subNameP: 'e.g. Watch CI failures',
        subSrc: 'Source',
        subAct: 'Action',
        subRepo: 'Repo / Filter (optional)',
        subRepoP: 'owner/repo',
        subBranch: 'Branch (optional)',
        subInstr: 'Standing Instruction (optional)',
        subInstrP: 'What the desk should do when triggered…',
        subAdd: 'Create Subscription',
        subCancel: 'Cancel',
        subOk: 'Subscription updated.',
        subWhHint: 'Webhook signing secret (shown once, store securely):',
        subWhCopy: 'Copy Endpoint',
        subWhCopySecret: 'Copy Secret',
        subWhCopiedSecret: 'Signing secret copied.',
        subWhCopiedUrl: 'Webhook endpoint copied.',
        subWhSigHelp: 'Send X-DSH-Timestamp (Unix sec, ±300s) and X-DSH-Signature: sha256=HMAC_SHA256(secret, "<ts>.<rawBody>"). Also accepts X-Hub-Signature-256 and Standard Webhooks.',
        subWhDismiss: 'Hide',
        subWhRotate: 'Rotate Secret',
        subWhNoSecret: 'Needs secret',
        whGateL: 'Inbound Webhook Endpoint',
        whGateH: 'Disabled by default. When enabled, POST /chief-of-staff/webhook requires HMAC-SHA256 raw-body signature verification and logs every call.',
        whGateOn: 'Enabled',
        whGateOff: 'Disabled (default)',
        whGateOkOn: 'Inbound webhook enabled.',
        whGateOkOff: 'Inbound webhook disabled.',
        whAuditT: 'Recent Webhook Calls',
        whAuditRefresh: 'Refresh',
        whAuditEmp: 'No inbound webhook calls recorded yet.',
        whAuditLoading: 'Loading audit log…',
        whAuditErr: 'Failed to load webhook audit log.',
        whOut_accepted: 'Accepted',
        whOut_ignored: 'Ignored',
        whOut_rejected: 'Rejected',
        subTest: 'Test',
        subApprove: 'Approve',
        subRemove: 'Remove',
        subPending: 'Pending approval',
        subHits: '{n} triggers',
        exT: 'Execution Target',
        exH: 'Default environment for dispatched workers (cloud/SSH activates when hosts are connected).',
        exHost: 'Preferred Host',
        exAuto: 'Auto-select first available',
        exUnavail: 'No active host',
        ex_local_worktree: 'Local Git Worktree',
        ex_local_direct: 'Local Direct Workspace',
        ex_compute_cloud: 'Cloud Sandbox (dsh-compute)',
        ex_herdr_ssh: 'Remote SSH (dsh-herdr)',
        exDegraded: 'Degraded to local',
        acpEngT: 'Default Worker Engine',
        acpEngH: 'Choose DSH native models or an external ACP CLI engine for dispatched workers.',
        acpEngDsh: 'DSH Native (Default)',
        acpModeL: 'Default ACP Mode',
        acpModeH: 'Execution mode pre-configured before kickoff (implicit bypass is never enabled).',
        acpModeAuto: 'Provider default (safe)',
        acpFbL: 'When ACP Engine Unavailable',
        acpFbH: 'Fallback policy if the configured default ACP engine is offline or disabled.',
        acpFbReject: 'Reject dispatch (Fail-Closed)',
        acpFbFallback: 'Fall back to DSH default worker model',
        wnT: 'Pending Worker Notes',
        wnH: 'Operational discoveries written by workers in worker-notes/ awaiting Wiki synthesis.',
        wnSynth: 'Archive Synthesized',
        wnSynthOk: 'Archived {n} worker note(s).',
        csT: 'Read-Only Consult Side Chats',
        csH: 'Non-interruptive cross-desk consults answered from a read-only side chat without waking main chat.',
        csArch: 'Archive',
        csOpen: 'Open Side Chat',
        csFrom: 'Consult from {name}',
        prwT: 'PR Watch (14-Day Local CI Watch)',
        prwH: 'Monitor PR checks and review comments locally via github-panel with 3-round auto-heal circuit breaker, immediate pause on human push, and review-bot filtering.',
        prwEmp: 'No PRs watched on this desk yet.',
        prwUnavail: 'dsh-github-panel is not active; PR Watch is unavailable and Needs You falls back to read-only GitHub projections.',
        prwNew: 'Watch PR',
        prwTarget: 'PR URL or owner/repo#number',
        prwTargetP: 'owner/repo#123 or https://github.com/owner/repo/pull/123',
        prwMode: 'Auto-Heal Mode',
        prwMode_report_only: 'Report only (default)',
        prwMode_stage_only: 'Stage diff in worktree (no push)',
        prwMode_push_pr_branch: 'Auto-fix & push PR branch (no force)',
        prwEngine: 'Self-Heal Engine',
        prwEngineDef: 'Desk default engine',
        prwAdd: 'Start Watching',
        prwPollNow: 'Poll Now',
        prwUnwatch: 'Unwatch',
        prwOk: 'PR Watch updated.',
        prwRounds: 'Heal {cur}/{cap}',
        prwDroppedBots: '{n} bot comment(s) filtered',
        prwSt_watching: 'Watching',
        prwSt_healing: 'Healing',
        prwSt_paused_human_takeover: 'Paused (Human push)',
        prwSt_paused_circuit_open: 'Circuit Open',
        prwSt_paused_manual: 'Paused',
        prwSt_settled_merged: 'Merged',
        prwSt_settled_closed: 'Closed',
        prwSt_expired: 'Expired',
        ghAccL: 'Expected GitHub Account',
        ghAccH: 'Optional safety lock for L3 PR write actions on this desk. Leave blank to inherit github-panel host settings.',
        ghAccP: 'github-username',
        ghAccSave: 'Save',
        wkHist: 'History',
        wkHistEmp: 'No Wiki change history yet.',
        wkHistLoad: 'Loading history…',
        wkUndo: 'Undo',
        wkUndone: 'Undone',
        wkUndoOk: 'Wiki change undone.',
        wkUndoConf: 'Page changed since then. Force restore?',
        wkUndoForce: 'Force restore',
        wkAct_ingest: 'Ingest',
        wkAct_apply_tidy_up: 'Tidy-up',
        wkAct_forget: 'Forget',
        wkAct_undo: 'Undo',
        wkAct_drift_repaired: 'Drift repaired',
        wkAct_external_drift_detected: 'External edit',
        stModel: 'Model silent {m}m',
        stTool: 'Tool {tool} quiet {m}m',
        stFollow: 'Stalled {m}m',
        kd_worker_stalled: 'Worker silent',
        kd_wiki_drift: 'Wiki drift detected',
      },
      zh: {
        empT: '当前席位一切正常',
        relayAck: '标为已读', relayFailed: '转发失败，请查看会话', relayDenied: '转发因权限不足停止',
        receiptMissing: '缺少卡片回执', receiptUnknown: '卡片回执待核实', receiptPresent: '卡片已回执', receiptNotRequired: '只读免回执',
        workerError: '工人执行出错', verifyBlocked: '验证受阻，请核实后再试',
        relayMetrics: '工人回合结束后耗时（P90）', relayConsumed: '移出未读', relayDelivered: '收件箱展示', relayConfirmed: '标为已读',
        empH: '没有阻塞任务、运行中会话或待读动态。',
        empPT: '当前席位已暂停值班',
        empPH: '后台汇报与告警角标已静音，恢复值班后将继续跟踪任务进展。',
        psBar: '当前席位已暂停值班，后台自动汇报与告警角标已静音。',
        chat: '进入总控对话',
        editD: '编辑席位',
        delD: '删除席位',
        active: '值班中',
        sc_all: '全局兜底',
        sc_projects: '绑定项目',
        sc_standalone: '独立领域',
        sch_all: '承接未被其他席位认领的全部项目。',
        sch_projects: '独占负责所选看板项目的调度与复盘。',
        sch_standalone: '不依赖代码仓的独立工作区与知识库。',
        dkDmA: '全部标为已读',
        inbT: '待读动态',
        inbH: '紧急异常已置顶，可发给总控对话汇总决策，或直接标为已读。',
        kAt: '待处理',
        kRn: '执行中',
        kRt: '验收与跟进',
        revReady: '可验收',
        revVerify: '待核实',
        revOpen: '查看产出',
        revAsk: '继续跟进',
        revBlocked: '验证受阻',
        evOpen: '查看全部证据',
        evReq: '{done}/{total} 必需证据',
        evCount: '{n} 项证据',
        evImg: '{n} 截图',
        evPatch: '{n} 补丁',
        evBrief: '{n} 简报',
        evPr: '{n} PR',
        evThumbAlt: '查看截图',
        lastActive: '最后活动：{time}',
        showRest: '显示余下 {n} 条',
        showLess: '收起',
        noSettled: '近期没有结项任务',
        kUn: '待读动态',
        tOv: '态势',
        tWk: 'Wiki 知识',
        tSt: '配置与班次',
        tLbl: '席位视图切换',
        wkIdx: '总览索引',
        wkRoot: '通用文档',
        wkLt: '整理预览',
        wkBk: '返回文档',
        wkEmp: '当前席位 Wiki 暂无记录',
        wkEmpH: '该席位沉淀的架构决策、复盘结论与摩擦改进会汇总在这里。',
        wkCp: '复制路径',
        wkCpd: '已复制 Wiki 路径。',
        wkNav: 'Wiki 文档目录',
        start: '启动总控对话',
        focT: '职责范围与运行环境',
        envSc: '职责范围',
        envCwd: '工作目录',
        envCwdIso: '席位独立隔离目录',
        envMod: '主力 Worker 模型',
        envModH: '用于复杂改动、深度排障与方案设计的主力档模型；留空则跟随全局默认。',
        envModDef: '跟随全局默认',
        envModDefNamed: '跟随全局默认（{name}）',
        fastMod: '轻量 Worker 模型',
        fastModH: '用于快速核查、简单修改与常规执行的轻量档模型；留空自动回退主力档。',
        fastModDef: '回退主力档',
        fastModDefNamed: '回退主力档（{name}）',
        decMod: '决策裁判模型',
        decModH: '轻量本地模型（如本地 Qwen，自动关思考），用于核验组合授权、补抽缺失回执与静默分流已自动 Done 的完工通知；异常严格 fail-closed。',
        decModDef: '停用（仅确定性规则）',
        modT: '模型配置',
        deskMod: '总控值班模型',
        deskModH: '新开或交接总控对话时使用的模型；留空则自动沿用当前班次或全局默认。',
        deskModDef: '自动（沿用上一班次 / 默认）',
        deskModDefNamed: '自动（沿用上一班次 / {name}）',
        modLoad: '加载模型列表中…',
        modNone: '默认（暂无法读取模型列表）',
        effL: '思考强度',
        effDef: '默认强度',
        effDefNamed: '默认（{name}）',
        chipDesk: '总控',
        chipWrk: '主力',
        chipFast: '轻量',
        chipDec: '裁判',
        envSk: '偏好技能',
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
        schH: 'Wiki 自动整理：{when}（{cron}）',
        schOn: '已开启',
        schOff: '未开启',
        rLint: '注册 Wiki 整理',
        rPat: '注册席位巡检',
        crDay: '每天 {time}',
        crWk: '每{day} {time}',
        dw_0: '周日',
        dw_1: '周一',
        dw_2: '周二',
        dw_3: '周三',
        dw_4: '周四',
        dw_5: '周五',
        dw_6: '周六',
        hist: '历史班次',
        shLat: '上次班次',
        shAt: '{time} 已交接',
        shUnknown: '交接时间未知',
        refUnknown: '暂不可用',
        schUnnamed: '未命名日程',
        lpUnnamed: '未命名循环',
        schWiki: 'Wiki 整理',
        schPatrol: '席位巡检',
        schRunning: '运行中',
        schDelivered: '上次投递 {time}',
        lpOutcome_ok: '已完成',
        lpOutcome_quiet: '无新动态',
        lpOutcome_error: '运行失败',
        lpOutcome_shifted: '已换班',
        lpAlsoDeleted: '已删除关联日程。',
        lpPreserved: '已保留剧本。',
        lpConfirm: '删除「{name}」？将保留剧本。',
        lpConfirmSchedule: '删除「{name}」及关联日程？将保留剧本。',
        shOld: '历史班次 #{n}',
        mdCp: '复制',
        mdCpd: '已复制',
        mdFn: '脚注',
        save: '保存',
        create: '创建席位',
        okSv: '设置已保存。',
        okCr: '已创建「{name}」。',
        okDl: '席位已删除。',
        okSc: '定时任务已注册。',
        stCnt: '{n} 项',
        kd_task_unblocked: '前置已就绪',
        unblk: '前置已就绪 · 待派发',
        unblkH: '声明的前置依赖已全部完成，可确认后派发。',
        unblkDeps: '前置已完成：{deps}',
        unblkSub: '前置已全部完成',
        rtQuiet: '路由降噪中',
        rtFreeze: '路由暂停派单',
        fltPh: '筛选态势…',
        fltWkPh: '筛选 Wiki 页面…',
        fltClr: '清空筛选',
        fltEmp: '没有匹配项',
        fltCnt: '{shown}/{total} 项',
        dmFrom: '来自 {name}',
        dm_handoff: '交接',
        dm_consult: '协查',
        dm_reply: '回复',
        dm_escalation: '上报',
        dm_fyi: '知会',
        dmArtifact: '作品',
        dmTask: '任务',
        dmWiki: 'Wiki',
        dmMail: '跨席位消息',
        dmRead: '查看正文',
        dmHide: '收起正文',
        srcPaseo: 'Paseo',
        srcRouter: '事件路由',
        srcExt: '外部事件',
        tierL2: 'L2 受控派发',
        tierL3: 'L3 只读分诊',
        fbFrom: '兜底自 {desk}',
        kd_paseo_event: 'Paseo 事件',
        kd_router_event: '路由事件',
        kd_external_event: '外部事件',
        watchDefL: 'Worker 完成后默认通知总控',
        watchDefH: '每次派发可单独指定。是否唤醒总控仍取决于席位的唤醒策略。',
        wtDefL: '默认 Worktree 隔离',
        wtDefH: '派发 Worker 时默认创建独立 git worktree 避免并发写冲突。',
        schActive: '已启用',
        schPaused: '已暂停',
        schPause: '暂停',
        schResume: '启用',
        schNext: '下次 {time}',
        schLast: '上次运行 {time}',
        kd_loop_auto_shift: '自动换班',
        wkDir_loops: '循环剧本',
        lpT: '定时循环',
        lpH: '每条循环绑定 1 个宿主日程与 Wiki 剧本，支持只读 / L2 分级护栏与自动换班保洁。',
        lpNew: '新建循环',
        lpEdit: '编辑循环',
        lpDel: '删除循环',
        lpDelOk: '确认删除',
        lpEmp: '当前席位尚未配置定时循环。',
        lpModeReport: '只读分诊',
        lpModeL2: 'L2 自动预查',
        lpModeReportH: '仅输出分诊报告、Wiki 笔记、决策稿与 L3 卡片，宿主拦截自动派发。',
        lpModeL2H: '在显式白名单项目内启用隔离 Worktree 自动预查，严格止步于未提交 diff。',
        lpName: '循环名称',
        lpNameP: '例：每日 Issue 巡检',
        lpId: '循环 ID（可选）',
        lpIdP: '例：daily-issue-patrol',
        lpCron: '定时周期（Cron）',
        lpCronP: '例：0 9 * * *',
        lpPreset: '常用周期',
        lpPrDaily9: '每天 09:00',
        lpPrMon9: '每周一 09:00',
        lpPrSun3: '每周日 03:00',
        lpPr6h: '每 6 小时',
        lpMode: '运行模式护栏',
        lpAllow: '白名单项目（L2 必填）',
        lpAllowEmpty: '看板暂无可选项目。',
        lpMaxD: '单次最大派发数',
        lpWt: '强制隔离 Worktree',
        lpShiftRuns: '自动换班次数阈值（可选）',
        lpShiftEv: '自动换班事件阈值（可选）',
        lpShiftNone: '沿用席位设置',
        lpPb: '循环剧本（wiki/loops/<id>.md）',
        lpPbH: '修改剧本即刻生效，无需重建宿主日程。',
        lpPbOpen: '剧本',
        lpRunNow: '立即运行',
        lpRuns: '本班次 {n} 次',
        lpRunsLim: '本班次 {n}/{max} 次',
        lpOkSv: '定时循环已保存。',
        lpOkDl: '循环已删除。',
        lpOkRun: '已通过宿主日程触发本次循环。',
        lpOrphan: '日程已失联',
        asL: '自动换班保洁',
        asH: '循环运行次数或会话事件达到阈值后自动换班，防止长跑上下文膨胀。',
        asRuns: '单班次最大循环次数',
        asEv: '单班次最大会话事件',
        asOff: '不限',
        asProg: '当前班次已执行 {n} 次循环',
        asLast: '上次自动换班：{time}',
        tFl: '全席位舰队',
        flViewGrid: '卡片',
        flViewList: '列表',
        flOpen: '对话',
        flInspect: '查看',
        flExport: '存为模板',
        flExportOk: '已保存模板「{name}」。',
        flRun: '{n} 运行中',
        flNy: '{n} 待拍板',
        flLis: '{n} 监听中',
        flNotes: '{n} 笔记待提炼',
        flConsults: '{n} 侧聊咨询',
        tplPick: '从模板创建（可选）',
        tplBlank: '空白席位',
        tplCustomT: '已保存的自定义模板',
        tplDelOk: '模板已删除。',
        tplDel: '删除',
        subT: '事件订阅器',
        subH: '监听 GitHub PR/CI/Issue、入站 Webhook、事件路由或 Paseo 触发器。',
        subNew: '新增订阅',
        subEmp: '暂未配置事件订阅。',
        subName: '名称',
        subNameP: '例如：盯住 CI 失败',
        subSrc: '事件源',
        subAct: '触发动作',
        subRepo: '仓库 / 过滤词（可选）',
        subRepoP: 'owner/repo',
        subBranch: '分支（可选）',
        subInstr: '常驻指令（可选）',
        subInstrP: '事件命中后总控应如何处理…',
        subAdd: '创建订阅',
        subCancel: '取消',
        subOk: '订阅已更新。',
        subWhHint: 'Webhook 签名密钥（仅展示一次，请妥善保存）：',
        subWhCopy: '复制端点地址',
        subWhCopySecret: '复制签名密钥',
        subWhCopiedSecret: '已复制签名密钥。',
        subWhCopiedUrl: '已复制 Webhook 端点地址。',
        subWhSigHelp: '请携带 X-DSH-Timestamp（Unix 秒，±300s 窗口）与 X-DSH-Signature: sha256=HMAC_SHA256(secret, "<ts>.<rawBody>")；同时兼容 X-Hub-Signature-256 与 Standard Webhooks。',
        subWhDismiss: '收起',
        subWhRotate: '轮换密钥',
        subWhNoSecret: '需轮换密钥',
        whGateL: '入站 Webhook 开关',
        whGateH: '默认关闭。手动开启后，POST /chief-of-staff/webhook 强制校验原始请求体 HMAC-SHA256 签名与防重放时间戳，并全量记录审计日志。',
        whGateOn: '已开启',
        whGateOff: '已关闭（默认）',
        whGateOkOn: '已开启入站 Webhook。',
        whGateOkOff: '已关闭入站 Webhook。',
        whAuditT: '最近 Webhook 审计记录',
        whAuditRefresh: '刷新',
        whAuditEmp: '暂未记录任何入站 Webhook 调用。',
        whAuditLoading: '正在加载审计记录…',
        whAuditErr: '加载入站 Webhook 审计记录失败。',
        whOut_accepted: '已接收',
        whOut_ignored: '已忽略',
        whOut_rejected: '已拒绝',
        subTest: '测试',
        subApprove: '批准',
        subRemove: '移除',
        subPending: '待审批',
        subHits: '触发 {n} 次',
        exT: '混合执行目标',
        exH: '派发 Worker 的默认执行位置（云主机与 SSH 在检测到在线主机后自动可用）。',
        exHost: '首选主机',
        exAuto: '自动选择首个在线主机',
        exUnavail: '暂无在线主机',
        ex_local_worktree: '本地隔离 Worktree',
        ex_local_direct: '本地直接工作区',
        ex_compute_cloud: '云端沙箱 (dsh-compute)',
        ex_herdr_ssh: '远端 SSH (dsh-herdr)',
        exDegraded: '已降级本地',
        acpEngT: '默认执行引擎',
        acpEngH: '为派发 Worker 选择 DSH 原生模型或外部 ACP CLI 引擎。',
        acpEngDsh: 'DSH 原生引擎（默认）',
        acpModeL: '默认 ACP 执行模式',
        acpModeH: '首轮派发前预配的外部 CLI 执行模式（绝不默认开启全跳过模式）。',
        acpModeAuto: '引擎默认（安全模式）',
        acpFbL: 'ACP 引擎不可用时',
        acpFbH: '当默认 ACP 引擎离线或禁用时的派发处理策略。',
        acpFbReject: '拒绝派发（Fail-Closed）',
        acpFbFallback: '降级为 DSH 默认 Worker 模型',
        wnT: '待提炼的 Worker 共享笔记',
        wnH: 'Worker 在 worker-notes/ 落盘的实操发现，可在整理进 Wiki 后归档。',
        wnSynth: '归档已提炼笔记',
        wnSynthOk: '已归档 {n} 篇 Worker 笔记。',
        csT: '只读跨席位咨询侧聊',
        csH: '其他席位发起的 consult 咨询由只读侧聊应答，不打断当前席位主对话。',
        csArch: '归档',
        csOpen: '查看侧聊',
        csFrom: '来自「{name}」的咨询',
        prwT: '本地 PR 盯梢（14 天 CI 与自愈熔断）',
        prwH: '复用本地 github-panel 盯梢 PR 检查与评论，支持 3 轮自愈熔断、人工 push 立即停机与审阅 Bot 评论过滤。',
        prwEmp: '当前席位尚未监听任何 PR。',
        prwUnavail: 'dsh-github-panel 未启用，PR 盯梢不可用，Needs You 已自动降级为只读投影。',
        prwNew: '添加 PR 盯梢',
        prwTarget: 'PR 链接或 owner/repo#编号',
        prwTargetP: 'owner/repo#123 或 https://github.com/owner/repo/pull/123',
        prwMode: '自愈模式',
        prwMode_report_only: '仅告警不自愈（默认）',
        prwMode_stage_only: '隔离 Worktree 修复并暂存（不推送）',
        prwMode_push_pr_branch: '自动修复并推送 PR 分支（禁强推）',
        prwEngine: '自愈执行引擎',
        prwEngineDef: '跟随席位默认引擎',
        prwAdd: '开始盯梢',
        prwPollNow: '立即轮询',
        prwUnwatch: '取消盯梢',
        prwOk: 'PR 盯梢已更新。',
        prwRounds: '自愈 {cur}/{cap}',
        prwDroppedBots: '已过滤 {n} 条 Bot 评论',
        prwSt_watching: '监听中',
        prwSt_healing: '自愈修复中',
        prwSt_paused_human_takeover: '已停机（人工推送）',
        prwSt_paused_circuit_open: '已熔断',
        prwSt_paused_manual: '已手动暂停',
        prwSt_settled_merged: '已合入',
        prwSt_settled_closed: '已关闭',
        prwSt_expired: '已过期',
        ghAccL: '预期 GitHub 账号',
        ghAccH: '用于本席位 L3 PR 写操作的防错号锁；留空则继承 github-panel 主机配置。',
        ghAccP: 'github-username',
        ghAccSave: '保存',
        wkHist: '变更历史',
        wkHistEmp: '暂无 Wiki 变更历史。',
        wkHistLoad: '正在加载历史…',
        wkUndo: '撤销',
        wkUndone: '已撤销',
        wkUndoOk: '已撤销该条 Wiki 变更。',
        wkUndoConf: '该页之后已有新变更，确认强制恢复？',
        wkUndoForce: '强制恢复',
        wkAct_ingest: '写入',
        wkAct_apply_tidy_up: '整理',
        wkAct_forget: '遗忘',
        wkAct_undo: '撤销',
        wkAct_drift_repaired: '漂移自愈',
        wkAct_external_drift_detected: '外部改动',
        stModel: '模型静默 {m}m',
        stTool: '工具 {tool} 静默 {m}m',
        stFollow: '卡死 {m}m',
        kd_worker_stalled: '工人静默告警',
        kd_wiki_drift: '检测到 Wiki 外部改动',
      },
    }

    const shortRef = id => String(id || '').slice(-6)
    const referenceLabel = (tr, ref, display) => {
      const identifier = display?.identifier || (/^\w{2,12}-\d+$/.test(ref) ? ref : '')
      return [display?.title || tr('refUnknown'), identifier || (!display?.title && shortRef(ref))].filter(Boolean).join(' · ')
    }

    const shortPath = p => {
      const str = String(p || '').trim()
      if (!str) return ''
      const parts = str.split('/').filter(Boolean)
      return parts.length <= 3 ? str : `…/${parts.slice(-3).join('/')}`
    }

    const formatModelSel = (sel, catalog = null) => {
      if (!sel || !sel.model) return ''
      const key = sel.provider ? JSON.stringify({ provider: sel.provider, model: sel.model }) : ''
      const info = key ? catalog?.modelMap?.get(key) ?? null : null
      const name = info?.name || sel.model
      const effortName = sel.reasoningEffort
        ? (info?.reasoning?.efforts?.find(e => e.id === sel.reasoningEffort)?.name ?? sel.reasoningEffort)
        : ''
      return effortName ? `${name} (${effortName})` : name
    }

    const parseModelCatalog = value => {
      const fallback = value?.default ?? null
      const groups = Array.isArray(value?.groups) ? value.groups : []
      let defaultName = fallback?.model ? `${fallback.model} · ${fallback.provider}` : ''
      const modelMap = new Map()
      const parsedGroups = []
      for (const group of groups) {
        if (!group?.id || !Array.isArray(group.models) || group.models.length === 0) continue
        const groupName = group.name || group.id
        const items = []
        for (const model of group.models) {
          if (!model?.id) continue
          const key = JSON.stringify({ provider: group.id, model: model.id })
          const name = model.name || model.id
          const fullLabel = `${name} · ${groupName}`
          if (fallback && group.id === fallback.provider && model.id === fallback.model) defaultName = fullLabel
          modelMap.set(key, { ...model, name, providerName: groupName, fullLabel })
          items.push({ key, id: model.id, name, fullLabel })
        }
        if (items.length > 0) parsedGroups.push({ id: group.id, name: groupName, items })
      }
      return { defaultName, fallback, modelMap, groups: parsedGroups }
    }

    const formatCronHuman = (tr, tf, cron) => {
      const parts = String(cron || '').trim().split(/\s+/)
      if (parts.length !== 5) return String(cron || '')
      const [m, hr, dom, mon, dow] = parts
      const mn = Number(m)
      const hn = Number(hr)
      if (!Number.isInteger(mn) || !Number.isInteger(hn) || dom !== '*' || mon !== '*') return String(cron)
      const time = `${String(hn).padStart(2, '0')}:${String(mn).padStart(2, '0')}`
      if (dow === '*') return tf(tr, 'crDay', { time })
      const dn = Number(dow)
      if (Number.isInteger(dn) && dn >= 0 && dn <= 6) return tf(tr, 'crWk', { day: tr(`dw_${dn}`), time })
      return String(cron)
    }

    const wikiDisplayName = (tr, pg) => {
      if (pg === 'index.md') return tr('wkIdx')
      const clean = String(pg || '').replace(/\.md$/, '')
      const slash = clean.lastIndexOf('/')
      return slash >= 0 ? clean.slice(slash + 1) : clean
    }

    const wikiBreadcrumb = (tr, pg) => {
      if (pg === 'index.md') return tr('wkIdx')
      return String(pg || '').replace(/\.md$/, '').split('/').join(' / ')
    }

    const groupWikiPages = (tr, pages) => {
      const list = Array.isArray(pages) && pages.length > 0 ? pages : ['index.md']
      const hasIndex = list.includes('index.md')
      const groups = new Map()
      for (const pg of list) {
        if (pg === 'index.md') continue
        const slash = pg.indexOf('/')
        const dir = slash >= 0 ? pg.slice(0, slash) : ''
        if (!groups.has(dir)) groups.set(dir, [])
        groups.get(dir).push(pg)
      }
      const sections = []
      const rootDocs = groups.get('')
      if (rootDocs?.length) {
        sections.push({ key: '', label: tr('wkRoot'), pages: rootDocs.toSorted() })
        groups.delete('')
      }
      for (const dir of Array.from(groups.keys()).toSorted()) {
        const dirLabel = dir === 'loops' ? tr('wkDir_loops') : dir
        sections.push({ key: dir, label: dirLabel, pages: groups.get(dir).toSorted() })
      }
      return { hasIndex, sections, ordered: [...(hasIndex ? ['index.md'] : []), ...sections.flatMap(s => s.pages)] }
    }

    const markdownLabels = tr => ({ code: { copyLabel: tr('mdCp'), copiedLabel: tr('mdCpd') }, footnotes: tr('mdFn') })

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

    function createDeskMainPage(api) {
      api.registerPageLocale(PAGE_NS, PAGE_COPY)
      const tPage = api.bindPageLocale(PAGE_NS)
      const {
        openEvidenceGallery, openEvidenceLightbox,
        t: tCore, tf, trLookup, stageLabel, inboxTitle, inboxDetail, reviewDetail, retroDetail, relTime,
        sortInboxItems, inboxIcon, deskAlertStats, copyIdText,
        wrapTip, colorDot, isComp, isStr, IconCompass, IconShift, IconBoardMini,
        IconChevronRightOutlineRegular, IconChevronUpOutlineRegular,
        IconCopyOutlineRegular, IconPauseOutlineRegular, IconPlayOutlineRegular, IconRightUpOutlineRegular,
        useLocaleRev, useSlice, useRowContextMenu, findViewById, deskBoardTarget,
        setSnap, refresh, fetchJson, loadModelCatalog, enterActivePanel, toastOk, toastErr,
        openSession,
        openDeskChat, triggerShift, syncInbox, triggerRetro, togglePauseDesk,
      } = api
      const t = key => {
        const v = tPage(key)
        return v === key ? tCore(key) : v
      }
      const btn = (p, ...c) => h(Button, { size: 'sm', ...p }, ...c)
      let cachedCatalog = null

      const isSafeThumbSrc = src => {
        if (typeof src !== 'string' || /\s/.test(src)) return false
        for (let i = 0; i < src.length; i += 1) {
          const c = src.charCodeAt(i)
          if (c < 32 || c === 127) return false
        }
        return src.startsWith('/task-board/asset?id=') || src.startsWith('/task-board/file-raw?')
      }

      function PageEvidenceStrip({ summary, deskId, taskId, title = '', identifier = '' }) {
        const [broken, setBroken] = React.useState(() => new Set())
        if (!summary || !taskId) return null
        const reqTotal = Array.isArray(summary.required) ? summary.required.length : 0
        const missCount = Array.isArray(summary.missingRequired) ? summary.missingRequired.length : 0
        const reqDone = Math.max(0, reqTotal - missCount)
        const parts = []
        if (reqTotal > 0) parts.push(tf(t, 'evReq', { done: reqDone, total: reqTotal }))
        else if ((summary.count || 0) > 0) parts.push(tf(t, 'evCount', { n: summary.count }))
        if ((summary.imageCount || 0) > 0) parts.push(tf(t, 'evImg', { n: summary.imageCount }))
        if ((summary.patchCount || 0) > 0) parts.push(tf(t, 'evPatch', { n: summary.patchCount }))
        if ((summary.artifactCount || 0) > 0) parts.push(tf(t, 'evBrief', { n: summary.artifactCount }))
        if ((summary.prCount || 0) > 0) parts.push(tf(t, 'evPr', { n: summary.prCount }))
        const thumbs = (Array.isArray(summary.thumbs) ? summary.thumbs : []).filter(th => isSafeThumbSrc(th?.src)).slice(0, 3)
        if (parts.length === 0 && thumbs.length === 0) return null
        const moreImgs = Math.max(0, (summary.imageCount || 0) - thumbs.length)
        const pillCls = `cos-pev-pill${reqTotal > 0 ? (missCount > 0 ? ' is-warn' : ' is-ok') : ''}`
        return h('div', {
          className: 'cos-pev-strip',
          onClick: e => e.stopPropagation(),
          onKeyDown: e => e.stopPropagation(),
        },
        parts.length > 0
          ? h('button', {
              type: 'button',
              className: pillCls,
              title: t('evOpen'),
              onClick: e => {
                e.stopPropagation()
                openEvidenceGallery?.({ deskId, taskId, title, identifier })
              },
            }, parts.join(' · '))
          : null,
        thumbs.length > 0
          ? h('div', { className: 'cos-pev-ths' },
              thumbs.map((th, idx) => {
                const isBroken = broken.has(th.src)
                return h('button', {
                  key: th.src,
                  type: 'button',
                  className: `cos-pev-th${isBroken ? ' is-broken' : ''}`,
                  title: th.title || t('evThumbAlt'),
                  'aria-label': th.title || t('evThumbAlt'),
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
                  ? h('span', { className: 'cos-pev-th-fb', 'aria-hidden': true }, '!')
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
                    className: 'cos-pev-th-more',
                    title: t('evOpen'),
                    onClick: e => {
                      e.stopPropagation()
                      openEvidenceGallery?.({ deskId, taskId, title, identifier, initialTab: 'images' })
                    },
                  }, `+${moreImgs}`)
                : null)
          : null)
      }

      function InboxList({ deskId, children }) {
        const list = React.useRef(null)
        const reported = React.useRef(new Set())
        React.useEffect(() => {
          if (!list.current || typeof IntersectionObserver !== 'function') return
          const observer = new IntersectionObserver(entries => {
            if (document.visibilityState !== 'visible') return
            const deliveredIds = []
            for (const { target, isIntersecting, intersectionRatio } of entries) {
              const id = target.dataset.cosDelivery
              if (!isIntersecting || intersectionRatio <= 0 || !target.isConnected || reported.current.has(id)) continue
              reported.current.add(id)
              deliveredIds.push(id)
              observer.unobserve(target)
            }
            if (deliveredIds.length) void fetchJson('/chief-of-staff/consume-inbox', {
              method: 'POST', body: { deskId, deliveredIds },
            }).catch(() => {
              for (const id of deliveredIds) reported.current.delete(id)
            })
          })
          for (const row of list.current.querySelectorAll('[data-cos-delivery]')) {
            if (!reported.current.has(row.dataset.cosDelivery)) observer.observe(row)
          }
          return () => observer.disconnect()
        }, [deskId, children])
        return h('div', { ref: list, className: 'cos-pls' }, children)
      }

      async function acknowledgeUpdate(deskId, id) {
        try {
          await fetchJson('/chief-of-staff/consume-inbox', { method: 'POST', body: {
            deskId, ids: [id], dismiss: true, acknowledge: true,
          } })
          await refresh()
        } catch (err) { toastErr(err) }
      }

      function RelayTimingDetails({ timings }) {
        const [expanded, setExpanded] = React.useState(false)
        if (!timings?.readyCount) return null
        const line = (key, stat) => h('div', null, t(key), ': ',
          stat.count ? `${(stat.p90Ms / 1000).toFixed(1)} s` : '—', ` (${stat.count}/${timings.readyCount})`)
        return h('div', { className: 'cos-cs' },
          btn({ variant: 'ghost', 'aria-expanded': expanded, onClick: () => setExpanded(v => !v) },
            t('relayMetrics'), h((expanded ? IconChevronUpOutlineRegular : IconChevronRightOutlineRegular) || IconChevronDownOutlineRegular, { size: 12 })),
          expanded ? h('div', null,
            line('relayConsumed', timings.readyToConsumed),
            line('relayDelivered', timings.readyToDelivered),
            line('relayConfirmed', timings.readyToAcknowledged)) : null)
      }

      function useRouterMode() {
        const [mode, setMode] = React.useState(null)
        React.useEffect(() => {
          let alive = true
          let unavailable = false
          const load = () => {
            if (unavailable || typeof fetch !== 'function') return
            fetch('event-router/state', { headers: { accept: 'application/json' } })
              .then(r => {
                if (r.status === 404 || r.status === 405) { unavailable = true; return null }
                return r.ok ? r.json() : null
              })
              .then(d => {
                if (!alive) return
                const next = d && (d.mode === 'quiet' || d.mode === 'freeze') ? d.mode : null
                setMode(next)
              })
              .catch(() => { if (alive) setMode(null) })
          }
          load()
          const id = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return
            load()
          }, 30_000)
          id?.unref?.()
          const onVis = () => {
            if (typeof document !== 'undefined' && !document.hidden) load()
          }
          if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            document.addEventListener('visibilitychange', onVis)
          }
          return () => {
            alive = false
            clearInterval(id)
            if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
              document.removeEventListener('visibilitychange', onVis)
            }
          }
        }, [])
        return mode
      }

      const openEventRouter = () => {
        getPanelNavBus()?.navigate?.('event-router', { tab: 'rules' })
      }

      const scheduleName = sc => {
        if (sc.title && sc.title !== sc.id) return sc.title
        if (sc.key === 'wiki_lint') return t('schWiki')
        if (sc.key === 'patrol') return t('schPatrol')
        return [t('schUnnamed'), shortRef(sc.id)].join(' · ')
      }
      const loopName = lp => lp.name && lp.name !== lp.id ? lp.name
        : lp.schedule?.title || [t('lpUnnamed'), shortRef(lp.id)].join(' · ')

      const formatIsoShort = raw => {
        const ms = typeof raw === 'number' ? raw : Date.parse(raw)
        if (!Number.isFinite(ms) || ms <= 0) return ''
        const d = new Date(ms)
        const mo = String(d.getMonth() + 1).padStart(2, '0')
        const da = String(d.getDate()).padStart(2, '0')
        const hh = String(d.getHours()).padStart(2, '0')
        const mm = String(d.getMinutes()).padStart(2, '0')
        return `${mo}-${da} ${hh}:${mm}`
      }

      function useModelCatalog() {
        const [catalog, setCatalog] = React.useState(cachedCatalog)
        React.useEffect(() => {
          if (typeof loadModelCatalog !== 'function') {
            setCatalog({ defaultName: '', fallback: null, modelMap: new Map(), groups: [] })
            return undefined
          }
          let alive = true
          void loadModelCatalog().then(val => {
            if (!alive) return
            const parsed = val ? parseModelCatalog(val) : { defaultName: '', fallback: null, modelMap: new Map(), groups: [] }
            cachedCatalog = parsed
            setCatalog(parsed)
          }).catch(() => {
            if (!alive) return
            setCatalog(prev => prev ?? { defaultName: '', fallback: null, modelMap: new Map(), groups: [] })
          })
          return () => { alive = false }
        }, [])
        return catalog
      }

      function ModelPicker({
        selection,
        onChange,
        catalog,
        fallbackLabel = '',
        defaultEmptyLabel,
        defaultNamedKey,
        disabled = false,
        align = 'start',
        compact = false,
        ariaLabel,
      }) {
        const [modelOpen, setModelOpen] = React.useState(false)
        const [effortOpen, setEffortOpen] = React.useState(false)
        const selectedKey = selection?.provider && selection?.model
          ? JSON.stringify({ provider: selection.provider, model: selection.model })
          : ''
        const activeModel = selectedKey ? (catalog?.modelMap?.get(selectedKey) ?? null) : null
        const efforts = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : []
        const savedEffort = selection?.reasoningEffort || ''
        const showEffort = Boolean(selectedKey) && (efforts.length > 0 || Boolean(savedEffort))
        const groups = catalog?.groups ?? []
        const hasCatalogGroups = groups.length > 0
        const fallbackName = fallbackLabel || catalog?.defaultName || ''
        const defaultMenuLabel = catalog === null
          ? t('modLoad')
          : (fallbackName
            ? tf(t, defaultNamedKey, { name: fallbackName })
            : (hasCatalogGroups ? defaultEmptyLabel : t('modNone')))
        const modelBtnLabel = selectedKey
          ? (activeModel ? activeModel.fullLabel : `${selection.model} · ${selection.provider}`)
          : (compact ? defaultEmptyLabel : defaultMenuLabel)

        const modelItems = [{ id: '__default__', label: defaultMenuLabel }]
        if (selectedKey && !activeModel) {
          modelItems.push({ id: selectedKey, label: `${selection.model} · ${selection.provider}` })
        }
        for (const group of groups) {
          modelItems.push({ type: 'separator', id: `sep:${group.id}` })
          modelItems.push({ type: 'label', id: `lbl:${group.id}`, text: group.name })
          for (const item of group.items) {
            modelItems.push({ id: item.key, label: item.name })
          }
        }

        const defEffortId = activeModel?.reasoning?.defaultEffort
        const defEffortName = defEffortId ? (efforts.find(e => e.id === defEffortId)?.name ?? defEffortId) : ''
        const defEffortLabel = defEffortName ? tf(t, 'effDefNamed', { name: defEffortName }) : t('effDef')
        const effortBtnLabel = savedEffort
          ? (efforts.find(e => e.id === savedEffort)?.name ?? savedEffort)
          : defEffortLabel
        const effortItems = [
          { id: '__default__', label: defEffortLabel },
          ...(savedEffort && !efforts.some(e => e.id === savedEffort) ? [{ id: savedEffort, label: savedEffort }] : []),
          ...efforts.map(e => ({ id: e.id, label: e.name || e.id })),
        ]

        const modelDisabled = disabled || (!hasCatalogGroups && !selectedKey)

        return h('div', { className: `cos-mp${compact ? ' is-c' : ''}` },
          h(Menu, {
            open: modelOpen && !modelDisabled,
            onClose: () => setModelOpen(false),
            portal: true,
            dense: true,
            align,
            minWidthFromAnchor: true,
            maxVisibleRows: 10,
            className: compact ? undefined : 'cos-mp-m',
            selectedId: selectedKey || '__default__',
            anchor: btn({
              variant: 'outline',
              className: compact ? 'cos-mp-b' : 'cos-mp-f',
              disabled: modelDisabled,
              'aria-label': ariaLabel,
              'aria-haspopup': 'menu',
              'aria-expanded': modelOpen && !modelDisabled,
              title: selectedKey ? `${selection.provider}/${selection.model}` : defaultMenuLabel,
              onClick: () => setModelOpen(v => !v),
            }, h('span', { className: 'cos-stxt', title: modelBtnLabel }, modelBtnLabel), h(IconChevronDownOutlineRegular, { size: 13 })),
            items: modelItems,
            onSelect: id => {
              setModelOpen(false)
              if (id === '__default__') {
                if (selection) onChange(null)
                return
              }
              const next = JSON.parse(id)
              const nextModel = catalog?.modelMap?.get(id)
              const nextEfforts = Array.isArray(nextModel?.reasoning?.efforts) ? nextModel.reasoning.efforts : []
              const keepEffort = savedEffort && nextEfforts.some(e => e.id === savedEffort)
              const nextSel = keepEffort ? { ...next, reasoningEffort: savedEffort } : next
              if (selection && selection.provider === nextSel.provider && selection.model === nextSel.model && (selection.reasoningEffort || '') === (nextSel.reasoningEffort || '')) {
                return
              }
              onChange(nextSel)
            },
          }),
          showEffort ? h(Menu, {
            open: effortOpen && !disabled,
            onClose: () => setEffortOpen(false),
            portal: true,
            dense: true,
            align,
            minWidthFromAnchor: true,
            maxVisibleRows: 8,
            selectedId: savedEffort || '__default__',
            anchor: btn({
              variant: 'outline',
              className: 'cos-mp-e',
              disabled,
              'aria-label': t('effL'),
              'aria-haspopup': 'menu',
              'aria-expanded': effortOpen && !disabled,
              title: `${t('effL')}: ${effortBtnLabel}`,
              onClick: () => setEffortOpen(v => !v),
            }, h('span', { className: 'cos-stxt', title: effortBtnLabel }, effortBtnLabel), h(IconChevronDownOutlineRegular, { size: 13 })),
            items: effortItems,
            onSelect: id => {
              setEffortOpen(false)
              const nextEffort = id === '__default__' ? '' : id
              if (nextEffort === savedEffort) return
              onChange(nextEffort
                ? { provider: selection.provider, model: selection.model, reasoningEffort: nextEffort }
                : { provider: selection.provider, model: selection.model })
            },
          }) : null)
      }

      function DeskEditorModal({ mode, desk, state, catalog, onClose, onSaved }) {
        const isEdit = mode === 'edit' && Boolean(desk)
        const [templateId, setTemplateId] = React.useState('')
        const [name, setName] = React.useState(isEdit ? desk.name : '')
        const [color, setColor] = React.useState(isEdit ? desk.color : DESK_COLORS[state.desks.length % DESK_COLORS.length])
        const [scope, setScope] = React.useState(isEdit ? desk.scope : 'standalone')
        const [scopeOpen, setScopeOpen] = React.useState(false)
        const [projectIds, setProjectIds] = React.useState(isEdit ? [...(desk.projectIds ?? [])] : [])
        const [autoCreateProject, setAutoCreateProject] = React.useState(!isEdit)
        const [cwd, setCwd] = React.useState(isEdit ? (desk.cwd ?? '') : '')
        const [defaultModelSelection, setDefaultModelSelection] = React.useState(isEdit ? (desk.defaultModelSelection ?? null) : null)
        const [defaultWorkerModelSelection, setDefaultWorkerModelSelection] = React.useState(isEdit ? (desk.defaultWorkerModelSelection ?? null) : null)
        const [fastWorkerModelSelection, setFastWorkerModelSelection] = React.useState(isEdit ? (desk.fastWorkerModelSelection ?? null) : null)
        const [decisionModelSelection, setDecisionModelSelection] = React.useState(isEdit ? (desk.decisionModelSelection ?? null) : null)
        const [focusPrompt, setFocusPrompt] = React.useState(isEdit ? (desk.focusPrompt ?? '') : '')
        const [skillsRaw, setSkillsRaw] = React.useState(isEdit ? (desk.skillsHint ?? []).join(', ') : '')
        const [confirmDel, setConfirmDel] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [errMsg, setErrMsg] = React.useState('')
        const templatesList = Array.isArray(state.templates) ? state.templates : []

        const applyTemplate = tpl => {
          if (!tpl) {
            setTemplateId('')
            return
          }
          setTemplateId(tpl.id)
          if (!name.trim()) setName(tpl.name)
          if (tpl.color) setColor(tpl.color)
          if (tpl.scope) setScope(tpl.scope)
          setFocusPrompt(tpl.focusPrompt || '')
          setSkillsRaw(Array.isArray(tpl.skillsHint) ? tpl.skillsHint.join(', ') : '')
        }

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
            const useTpl = !isEdit && Boolean(templateId)
            const body = {
              action: isEdit ? 'update' : (useTpl ? 'create_desk' : 'create'),
              ...(useTpl ? { templateId } : {}),
              ...(isEdit ? { deskId: desk.id } : {}),
              name: name.trim(), color, scope,
              projectIds: scope === 'projects' ? projectIds : [],
              transferOwnership: hasTransfer,
              ...(!isEdit && scope === 'standalone' ? { autoCreateProject } : {}),
              cwd: cwd.trim() || null,
              defaultModelSelection,
              defaultWorkerModelSelection,
              fastWorkerModelSelection,
              decisionModelSelection,
              focusPrompt: focusPrompt.trim(), skillsHint,
            }
            const res = await fetchJson(useTpl ? '/chief-of-staff/templates' : '/chief-of-staff/desks', { method: 'POST', body })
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
          closeLabel: t('cancel'), className: 'cos-md-dlg', contentClassName: 'cos-md-ct',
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
          !isEdit && templatesList.length > 0 ? h('div', { className: 'cos-fd' },
            h('span', { className: 'cos-lb' }, t('tplPick')),
            h('div', { className: 'cos-tpl-row' },
              h('button', {
                type: 'button',
                className: `cos-tpl-chip${!templateId ? ' is-a' : ''}`,
                onClick: () => applyTemplate(null),
              }, t('tplBlank')),
              templatesList.map(tpl => h('button', {
                key: tpl.id,
                type: 'button',
                className: `cos-tpl-chip${templateId === tpl.id ? ' is-a' : ''}`,
                title: tpl.description,
                onClick: () => applyTemplate(tpl),
              }, colorDot(tpl.color), h('span', null, tpl.name))))) : null,
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-ed-name' }, t('dnL')),
            h(Input, { id: 'cos-ed-name', value: name, placeholder: t('dnP'), 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
          h('div', { className: 'cos-fr' },
            h('div', { className: 'cos-fd cos-gw' },
              h('span', { className: 'cos-lb' }, t('dsL')),
              h(Menu, {
                open: scopeOpen, onClose: () => setScopeOpen(false), portal: true, dense: true, selectedId: scope,
                anchor: btn({ variant: 'outline', className: 'cos-sel', 'aria-haspopup': 'menu', 'aria-expanded': scopeOpen, onClick: () => setScopeOpen(v => !v) }, h('span', null, t(`sc_${scope}`)), h(IconChevronDownOutlineRegular, { size: 13 })),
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
            h('span', { className: 'cos-lb' }, t('deskMod')),
            h(ModelPicker, {
              selection: defaultModelSelection,
              onChange: setDefaultModelSelection,
              catalog,
              defaultEmptyLabel: t('deskModDef'),
              defaultNamedKey: 'deskModDefNamed',
              disabled: busy,
              ariaLabel: t('deskMod'),
            }),
            h('span', { className: 'cos-ht2' }, t('deskModH'))),
          h('div', { className: 'cos-fd' },
            h('span', { className: 'cos-lb' }, t('envMod')),
            h(ModelPicker, {
              selection: defaultWorkerModelSelection,
              onChange: setDefaultWorkerModelSelection,
              catalog,
              defaultEmptyLabel: t('envModDef'),
              defaultNamedKey: 'envModDefNamed',
              disabled: busy,
              ariaLabel: t('envMod'),
            }),
            h('span', { className: 'cos-ht2' }, t('envModH'))),
          h('div', { className: 'cos-fd' },
            h('span', { className: 'cos-lb' }, t('fastMod')),
            h(ModelPicker, {
              selection: fastWorkerModelSelection,
              onChange: setFastWorkerModelSelection,
              catalog,
              fallbackLabel: formatModelSel(defaultWorkerModelSelection, catalog),
              defaultEmptyLabel: t('fastModDef'),
              defaultNamedKey: 'fastModDefNamed',
              disabled: busy,
              ariaLabel: t('fastMod'),
            }),
            h('span', { className: 'cos-ht2' }, t('fastModH'))),
          h('div', { className: 'cos-fd' },
            h('span', { className: 'cos-lb' }, t('decMod')),
            h(ModelPicker, {
              selection: decisionModelSelection,
              onChange: setDecisionModelSelection,
              catalog,
              defaultEmptyLabel: t('decModDef'),
              defaultNamedKey: 'decModDef',
              disabled: busy,
              ariaLabel: t('decMod'),
            }),
            h('span', { className: 'cos-ht2' }, t('decModH'))),
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-ed-focus' }, t('fpL')),
            h('textarea', { id: 'cos-ed-focus', className: 'cos-ta', rows: 4, value: focusPrompt, placeholder: t('fpP'), onChange: e => setFocusPrompt(e.target.value) })),
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-ed-skills' }, t('skL')),
            h(Input, { id: 'cos-ed-skills', value: skillsRaw, placeholder: t('skP'), onChange: e => setSkillsRaw(e.target.value) }))))
      }

      const LOOP_CRON_PRESETS = [
        { id: '0 9 * * *', key: 'lpPrDaily9' },
        { id: '0 9 * * 1', key: 'lpPrMon9' },
        { id: '0 3 * * 0', key: 'lpPrSun3' },
        { id: '0 */6 * * *', key: 'lpPr6h' },
      ]
      const LOOP_SHIFT_RUN_OPTS = [3, 5, 10, 20, 50]
      const LOOP_SHIFT_EV_OPTS = [100, 200, 400, 800, 1500]

      function LoopEditorModal({ desk, loop, projects, onClose }) {
        const isEdit = Boolean(loop)
        const [name, setName] = React.useState(isEdit ? (loop.name || loop.id) : '')
        const [loopId, setLoopId] = React.useState(isEdit ? loop.id : '')
        const [cron, setCron] = React.useState(isEdit ? (loop.cron || '0 9 * * *') : '0 9 * * *')
        const [mode, setMode] = React.useState(isEdit ? (loop.mode || 'report_only') : 'report_only')
        const [allowedProjects, setAllowedProjects] = React.useState(isEdit ? [...(loop.allowedProjects ?? [])] : [])
        const [maxDispatches, setMaxDispatches] = React.useState(isEdit ? (loop.maxDispatchesPerRun ?? 1) : 1)
        const [requireWorktree, setRequireWorktree] = React.useState(isEdit ? (loop.requireWorktree !== false) : true)
        const [shiftRuns, setShiftRuns] = React.useState(isEdit ? (loop.autoShiftAfterRuns ?? null) : null)
        const [shiftEvents, setShiftEvents] = React.useState(isEdit ? (loop.autoShiftAfterEvents ?? null) : null)
        const [playbook, setPlaybook] = React.useState('')
        const [initialPlaybook, setInitialPlaybook] = React.useState('')
        const [presetOpen, setPresetOpen] = React.useState(false)
        const [modeOpen, setModeOpen] = React.useState(false)
        const [maxDOpen, setMaxDOpen] = React.useState(false)
        const [runsOpen, setRunsOpen] = React.useState(false)
        const [evOpen, setEvOpen] = React.useState(false)
        const [confirmDel, setConfirmDel] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [errMsg, setErrMsg] = React.useState('')

        React.useEffect(() => {
          if (!isEdit || !desk?.id || !loop?.id) return undefined
          let alive = true
          void fetchJson('/chief-of-staff/loops', {
            method: 'POST',
            body: { action: 'read_playbook', deskId: desk.id, loopId: loop.id },
          }).then(d => {
            if (!alive) return
            const text = typeof d?.content === 'string' ? d.content : ''
            setPlaybook(text)
            setInitialPlaybook(text)
          }).catch(() => {})
          return () => { alive = false }
        }, [isEdit, desk?.id, loop?.id])

        const toggleAllowed = key => setAllowedProjects(prev => (prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]))

        const submit = async e => {
          e?.preventDefault?.()
          if (busy || !name.trim() || !cron.trim()) return
          setBusy(true)
          setErrMsg('')
          try {
            const metaChanged = !isEdit
              || name.trim() !== (loop.name || loop.id)
              || cron.trim() !== (loop.cron || '')
              || mode !== (loop.mode || 'report_only')
              || maxDispatches !== (loop.maxDispatchesPerRun ?? 1)
              || requireWorktree !== (loop.requireWorktree !== false)
              || shiftRuns !== (loop.autoShiftAfterRuns ?? null)
              || shiftEvents !== (loop.autoShiftAfterEvents ?? null)
              || JSON.stringify([...allowedProjects].toSorted()) !== JSON.stringify([...(loop.allowedProjects ?? [])].toSorted())
            if (isEdit && !metaChanged && playbook !== initialPlaybook) {
              await fetchJson('/chief-of-staff/loops', {
                method: 'POST',
                body: { action: 'save_playbook', deskId: desk.id, loopId: loop.id, content: playbook },
              })
            } else {
              await fetchJson('/chief-of-staff/loops', {
                method: 'POST',
                body: {
                  action: 'upsert',
                  deskId: desk.id,
                  ...(isEdit ? { loopId: loop.id } : (loopId.trim() ? { loopId: loopId.trim() } : {})),
                  name: name.trim(),
                  cron: cron.trim(),
                  mode,
                  allowedProjects: mode === 'autonomy_l2' ? allowedProjects : [],
                  maxDispatchesPerRun: maxDispatches,
                  requireWorktree,
                  autoShiftAfterRuns: shiftRuns,
                  autoShiftAfterEvents: shiftEvents,
                  ...(playbook.trim() || (isEdit && playbook !== initialPlaybook) ? { playbookContent: playbook } : {}),
                },
              })
            }
            await refresh()
            toastOk([name.trim(), t('lpOkSv')].join(' · '))
            onClose()
          } catch (err) {
            setErrMsg(err?.message ?? String(err))
          } finally {
            setBusy(false)
          }
        }

        const removeLoop = async () => {
          if (!isEdit || busy) return
          if (!confirmDel) { setConfirmDel(true); return }
          setBusy(true)
          try {
            const result = await fetchJson('/chief-of-staff/loops', {
              method: 'POST',
              body: { action: 'delete', deskId: desk.id, loopId: loop.id },
            })
            await refresh()
            toastOk([loopName(loop), t('lpOkDl'), result.deletedScheduleId && t('lpAlsoDeleted'), result.playbookPreserved && t('lpPreserved')].filter(Boolean).join(' · '))
            onClose()
          } catch (err) {
            setErrMsg(err?.message ?? String(err))
          } finally {
            setBusy(false)
          }
        }

        const canSubmit = Boolean(name.trim() && cron.trim() && (mode !== 'autonomy_l2' || allowedProjects.length > 0))

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: isEdit ? `${t('lpEdit')} · ${loopName(loop)}` : t('lpNew'),
          closeLabel: t('cancel'),
          className: 'cos-md-dlg',
          contentClassName: 'cos-md-ct',
          footer: h('div', { className: 'cos-mf' },
            isEdit
              ? btn({ variant: confirmDel ? 'primary' : 'ghost', className: confirmDel ? 'cos-db' : 'cos-dg', disabled: busy, onClick: () => void removeLoop() },
                h(IconTrashOutlineRegular, { size: 14 }), confirmDel ? t('lpDelOk') : t('lpDel'))
              : h('span', null),
            h('div', { className: 'cos-mfr' },
              btn({ variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
              btn({ variant: 'primary', disabled: busy || !canSubmit, onClick: () => void submit() }, t('save')))),
        },
        h('form', { className: 'cos-fm', onSubmit: submit },
          confirmDel && isEdit ? h('div', { className: 'cos-er', role: 'alert' }, tf(t, loop.scheduleId ? 'lpConfirmSchedule' : 'lpConfirm', { name: loopName(loop) })) : null,
          errMsg ? h('div', { className: 'cos-er', role: 'alert' }, errMsg) : null,
          h('div', { className: 'cos-fr' },
            h('div', { className: 'cos-fd cos-gw' },
              h('label', { className: 'cos-lb', htmlFor: 'cos-lp-name' }, t('lpName')),
              h(Input, { id: 'cos-lp-name', value: name, placeholder: t('lpNameP'), 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
            !isEdit ? h('div', { className: 'cos-fd cos-gw' },
              h('label', { className: 'cos-lb', htmlFor: 'cos-lp-id' }, t('lpId')),
              h(Input, { id: 'cos-lp-id', value: loopId, placeholder: t('lpIdP'), onChange: e => setLoopId(e.target.value) })) : null),
          h('div', { className: 'cos-fr' },
            h('div', { className: 'cos-fd cos-gw' },
              h('label', { className: 'cos-lb', htmlFor: 'cos-lp-cron' }, t('lpCron')),
              h(Input, { id: 'cos-lp-cron', value: cron, placeholder: t('lpCronP'), onChange: e => setCron(e.target.value) })),
            h('div', { className: 'cos-fd' },
              h('span', { className: 'cos-lb' }, t('lpPreset')),
              h(Menu, {
                open: presetOpen,
                onClose: () => setPresetOpen(false),
                portal: true,
                dense: true,
                selectedId: cron.trim(),
                anchor: btn({ variant: 'outline', className: 'cos-sel', 'aria-haspopup': 'menu', 'aria-expanded': presetOpen, onClick: () => setPresetOpen(v => !v) },
                  h('span', { className: 'cos-stxt' }, t('lpPreset')),
                  h(IconChevronDownOutlineRegular, { size: 13 })),
                items: LOOP_CRON_PRESETS.map(p => ({ id: p.id, label: `${t(p.key)} (${p.id})` })),
                onSelect: id => { setPresetOpen(false); setCron(id) },
              }))),
          h('div', { className: 'cos-fd' },
            h('span', { className: 'cos-lb' }, t('lpMode')),
            h(Menu, {
              open: modeOpen,
              onClose: () => setModeOpen(false),
              portal: true,
              dense: true,
              selectedId: mode,
              anchor: btn({ variant: 'outline', className: 'cos-sel', 'aria-haspopup': 'menu', 'aria-expanded': modeOpen, onClick: () => setModeOpen(v => !v) },
                h('span', { className: 'cos-stxt', title: mode === 'autonomy_l2' ? t('lpModeL2') : t('lpModeReport') }, mode === 'autonomy_l2' ? t('lpModeL2') : t('lpModeReport')),
                h(IconChevronDownOutlineRegular, { size: 13 })),
              items: [
                { id: 'report_only', label: t('lpModeReport') },
                { id: 'autonomy_l2', label: t('lpModeL2') },
              ],
              onSelect: id => { setModeOpen(false); setMode(id) },
            }),
            h('span', { className: 'cos-ht2' }, mode === 'autonomy_l2' ? t('lpModeL2H') : t('lpModeReportH'))),
          mode === 'autonomy_l2' ? h('div', { className: 'cos-lp-l2' },
            h('div', { className: 'cos-fd' },
              h('span', { className: 'cos-lb' }, t('lpAllow')),
              projects.length > 0
                ? h('div', { className: 'cos-pl' }, projects.map(p => {
                    const token = p.key || p.id
                    return h(Checkbox, {
                      key: p.id,
                      checked: allowedProjects.includes(token) || allowedProjects.includes(p.id),
                      onChange: () => toggleAllowed(token),
                      label: `${p.key} · ${p.name}`,
                    })
                  }))
                : h('span', { className: 'cos-ht2' }, t('lpAllowEmpty'))),
            h('div', { className: 'cos-fr' },
              h('div', { className: 'cos-fd' },
                h('span', { className: 'cos-lb' }, t('lpMaxD')),
                h(Menu, {
                  open: maxDOpen,
                  onClose: () => setMaxDOpen(false),
                  portal: true,
                  dense: true,
                  selectedId: String(maxDispatches),
                  anchor: btn({ variant: 'outline', className: 'cos-sel is-s', 'aria-haspopup': 'menu', 'aria-expanded': maxDOpen, onClick: () => setMaxDOpen(v => !v) },
                    h('span', null, String(maxDispatches)),
                    h(IconChevronDownOutlineRegular, { size: 13 })),
                  items: [1, 2, 3, 4, 5].map(n => ({ id: String(n), label: String(n) })),
                  onSelect: id => { setMaxDOpen(false); setMaxDispatches(Number(id)) },
                })),
              h('div', { className: 'cos-fd cos-gw' },
                h('span', { className: 'cos-lb' }, t('lpWt')),
                isComp(Switch)
                  ? h(Switch, { checked: requireWorktree, label: t('lpWt'), onChange: c => setRequireWorktree(Boolean(c)) })
                  : h(Checkbox, { checked: requireWorktree, onChange: c => setRequireWorktree(Boolean(c)), label: t('lpWt') })))) : null,
          h('div', { className: 'cos-fr' },
            h('div', { className: 'cos-fd cos-gw' },
              h('span', { className: 'cos-lb' }, t('lpShiftRuns')),
              h(Menu, {
                open: runsOpen,
                onClose: () => setRunsOpen(false),
                portal: true,
                dense: true,
                selectedId: shiftRuns === null ? '__none__' : String(shiftRuns),
                anchor: btn({ variant: 'outline', className: 'cos-sel', 'aria-haspopup': 'menu', 'aria-expanded': runsOpen, onClick: () => setRunsOpen(v => !v) },
                  h('span', { className: 'cos-stxt' }, shiftRuns === null ? t('lpShiftNone') : String(shiftRuns)),
                  h(IconChevronDownOutlineRegular, { size: 13 })),
                items: [{ id: '__none__', label: t('lpShiftNone') }, ...LOOP_SHIFT_RUN_OPTS.map(n => ({ id: String(n), label: String(n) }))],
                onSelect: id => { setRunsOpen(false); setShiftRuns(id === '__none__' ? null : Number(id)) },
              })),
            h('div', { className: 'cos-fd cos-gw' },
              h('span', { className: 'cos-lb' }, t('lpShiftEv')),
              h(Menu, {
                open: evOpen,
                onClose: () => setEvOpen(false),
                portal: true,
                dense: true,
                selectedId: shiftEvents === null ? '__none__' : String(shiftEvents),
                anchor: btn({ variant: 'outline', className: 'cos-sel', 'aria-haspopup': 'menu', 'aria-expanded': evOpen, onClick: () => setEvOpen(v => !v) },
                  h('span', { className: 'cos-stxt' }, shiftEvents === null ? t('lpShiftNone') : String(shiftEvents)),
                  h(IconChevronDownOutlineRegular, { size: 13 })),
                items: [{ id: '__none__', label: t('lpShiftNone') }, ...LOOP_SHIFT_EV_OPTS.map(n => ({ id: String(n), label: String(n) }))],
                onSelect: id => { setEvOpen(false); setShiftEvents(id === '__none__' ? null : Number(id)) },
              }))),
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-lp-pb' }, t('lpPb')),
            h('textarea', { id: 'cos-lp-pb', className: 'cos-ta', rows: 5, value: playbook, onChange: e => setPlaybook(e.target.value) }),
            h('span', { className: 'cos-ht2' }, t('lpPbH')))))
      }

      return function DeskMainPage() {
        const localeRev = useLocaleRev()
        const state = useSlice(s => ({
          busy: s.busy,
          defaultDeskId: s.defaultDeskId,
          desks: s.desks,
          allBoardProjects: s.allBoardProjects,
          allBoardStages: s.allBoardStages,
          projectClaimMap: s.projectClaimMap,
          selectedDeskId: s.selectedDeskId,
          pendingOpenModal: s.pendingOpenModal,
          pendingOpenTab: s.pendingOpenTab,
          pendingWikiPage: s.pendingWikiPage,
          pendingReturn: s.pendingReturn,
          fleet: s.fleet ?? [],
          templates: s.templates ?? [],
          executionTargets: s.executionTargets ?? [],
          availableEngines: s.availableEngines ?? { dshAvailable: true, acpAvailable: false, acpProviders: [] },
          webhookConfig: s.webhookConfig ?? null,
        }))
        const view = findViewById(state, state.selectedDeskId)
        const activeDeskId = view?.desk?.id ?? state.defaultDeskId
        const [activeTab, setActiveTab] = React.useState('overview')
        const [fleetView, setFleetView] = React.useState('grid')
        const [execTargetOpen, setExecTargetOpen] = React.useState(false)
        const [execHostOpen, setExecHostOpen] = React.useState(false)
        const [acpEngineOpen, setAcpEngineOpen] = React.useState(false)
        const [acpModeOpen, setAcpModeOpen] = React.useState(false)
        const [acpFallbackOpen, setAcpFallbackOpen] = React.useState(false)
        const [subFormOpen, setSubFormOpen] = React.useState(false)
        const [subSourceOpen, setSubSourceOpen] = React.useState(false)
        const [subActionOpen, setSubActionOpen] = React.useState(false)
        const [subName, setSubName] = React.useState('')
        const [subSource, setSubSource] = React.useState('github_ci')
        const [subAction, setSubAction] = React.useState('notify_desk')
        const [subRepo, setSubRepo] = React.useState('')
        const [subBranch, setSubBranch] = React.useState('')
        const [subInstr, setSubInstr] = React.useState('')
        const [prwFormOpen, setPrwFormOpen] = React.useState(false)
        const [prwTarget, setPrwTarget] = React.useState('')
        const [prwMode, setPrwMode] = React.useState('report_only')
        const [prwModeOpen, setPrwModeOpen] = React.useState(false)
        const [prwEngine, setPrwEngine] = React.useState('__default__')
        const [prwEngineOpen, setPrwEngineOpen] = React.useState(false)
        const [prwRowMenuId, setPrwRowMenuId] = React.useState('')
        const [ghAccDraft, setGhAccDraft] = React.useState('')
        const [createdWebhook, setCreatedWebhook] = React.useState(null)
        const [webhookAudit, setWebhookAudit] = React.useState([])
        const [webhookAuditLoading, setWebhookAuditLoading] = React.useState(false)
        const [webhookAuditError, setWebhookAuditError] = React.useState('')
        const webhookAuditSeqRef = React.useRef(0)
        const [webhookEnabledLocal, setWebhookEnabledLocal] = React.useState(null)
        const [wikiPage, setWikiPage] = React.useState('index.md')
        const [wikiContent, setWikiContent] = React.useState('')
        const [wikiLintPreview, setWikiLintPreview] = React.useState('')
        const [wikiHistoryOpen, setWikiHistoryOpen] = React.useState(false)
        const [wikiHistory, setWikiHistory] = React.useState([])
        const [wikiHistoryLoading, setWikiHistoryLoading] = React.useState(false)
        const [wikiUndoConflictId, setWikiUndoConflictId] = React.useState('')
        const [wikiMenuOpen, setWikiMenuOpen] = React.useState(false)
        const [showSettled, setShowSettled] = React.useState(false)
        const [expanded, setExpanded] = React.useState({})
        const toggleGroup = key => setExpanded(prev => ({ ...prev, [key]: !prev[key] }))
        const [moreOpen, setMoreOpen] = React.useState(false)
        const [policyOpen, setPolicyOpen] = React.useState(false)
        const [depthOpen, setDepthOpen] = React.useState(false)
        const [asRunsOpen, setAsRunsOpen] = React.useState(false)
        const [asEvOpen, setAsEvOpen] = React.useState(false)
        const [modalMode, setModalMode] = React.useState(null)
        const [loopModal, setLoopModal] = React.useState(null)
        const [saving, setSaving] = React.useState(false)
        const [filterQuery, setFilterQuery] = React.useState('')
        const [openMailId, setOpenMailId] = React.useState(null)
        const [focusedKey, setFocusedKey] = React.useState('')
        const pageRef = React.useRef(null)
        const searchInputRef = React.useRef(null)
        const navStateRef = React.useRef(null)
        const modelCatalog = useModelCatalog()
        const routerMode = useRouterMode()
        const mdLabels = React.useMemo(() => markdownLabels(t), [localeRev])
        const rowCtx = useRowContextMenu({
          tr: t,
          desk: view?.desk ?? null,
          busy: state.busy,
          defaultDeskId: state.defaultDeskId,
          allBoardStages: state.allBoardStages,
          btnCls: 'cos-pr-btn',
        })

        const prevDeskIdRef = React.useRef(activeDeskId)

        React.useEffect(() => { const leave = enterActivePanel(); void refresh(); return leave }, [])

        React.useEffect(() => {
          if (prevDeskIdRef.current !== activeDeskId) {
            prevDeskIdRef.current = activeDeskId
            setWikiContent('')
            setWikiLintPreview('')
            setWikiHistoryOpen(false)
            setWikiHistory([])
            setWikiUndoConflictId('')
            setWikiMenuOpen(false)
            setMoreOpen(false)
            setPolicyOpen(false)
            setDepthOpen(false)
            setAsRunsOpen(false)
            setAsEvOpen(false)
            setLoopModal(null)
            setOpenMailId(null)
            setShowSettled(false)
            setExpanded({})
            setFilterQuery('')
            setFocusedKey('')
            setPrwFormOpen(false)
            setPrwRowMenuId('')
            if (!state.pendingWikiPage) setWikiPage('index.md')
          }
        }, [activeDeskId, state.pendingWikiPage])

        React.useEffect(() => {
          setGhAccDraft(view?.desk?.githubExpectedAccount || '')
        }, [activeDeskId, view?.desk?.githubExpectedAccount])

        React.useEffect(() => {
          setFocusedKey('')
          setFilterQuery('')
        }, [activeTab])

        const loadWebhookAudit = React.useCallback(async () => {
          const reqSeq = ++webhookAuditSeqRef.current
          setWebhookAuditLoading(true)
          setWebhookAuditError('')
          try {
            const res = await fetchJson('/chief-of-staff/webhook-audit?limit=40')
            if (reqSeq !== webhookAuditSeqRef.current) return
            if (Array.isArray(res?.entries)) setWebhookAudit(res.entries)
            if (typeof res?.enabled === 'boolean') setWebhookEnabledLocal(res.enabled)
          } catch (err) {
            if (reqSeq !== webhookAuditSeqRef.current) return
            setWebhookAuditError(err?.message || t('whAuditErr'))
          } finally {
            if (reqSeq === webhookAuditSeqRef.current) setWebhookAuditLoading(false)
          }
        }, [t])

        React.useEffect(() => {
          if (activeTab === 'settings') void loadWebhookAudit()
        }, [activeTab, loadWebhookAudit])

        React.useEffect(() => {
          const target = state.pendingReturn
          if (!target || target.deskId !== activeDeskId || target.tab !== activeTab) return
          setFilterQuery(target.filters.filterQuery)
          setShowSettled(target.filters.showSettled)
          setExpanded(target.filters.expanded)
          setFocusedKey(target.focus)
          setOpenMailId(target.openMailId)
          setSnap({ pendingReturn: null })
        }, [state.pendingReturn, activeDeskId, activeTab])

        const onDeskKeyDown = React.useMemo(() => {
          const dispatchDeskKey = (e, cur, rootEl, target) => {
            if (e.key === '/' && cur.showFilterBox && searchInputRef.current) {
              e.preventDefault()
              searchInputRef.current.focus()
              searchInputRef.current.select?.()
              return
            }
            if (e.key === 'Escape') {
              if (cur.filterQuery) {
                e.preventDefault()
                setFilterQuery('')
              } else if (cur.focusedKey) {
                e.preventDefault()
                setFocusedKey('')
              }
              return
            }
            if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
              e.preventDefault()
              if (e.key === '1') setActiveTab('overview')
              else if (e.key === '2') setActiveTab('wiki')
              else if (e.key === '3') setActiveTab('settings')
              else {
                setFilterQuery('')
                setActiveTab('overview')
                setShowSettled(true)
                setTimeout(() => {
                  const section = rootEl.querySelector('#cos-sec-settled')
                  section?.focus?.({ preventScroll: true })
                  section?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
                }, 30)
              }
              return
            }
            if ((e.key === '[' || e.key === ']') && cur.desks.length > 1) {
              const curIdx = cur.desks.findIndex(v => v.desk.id === cur.activeDeskId)
              if (curIdx >= 0) {
                e.preventDefault()
                const nextIdx = e.key === ']'
                  ? (curIdx + 1) % cur.desks.length
                  : (curIdx - 1 + cur.desks.length) % cur.desks.length
                setSnap({ selectedDeskId: cur.desks[nextIdx].desk.id })
              }
              return
            }
            if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowDown' || e.key === 'k' || e.key === 'K' || e.key === 'ArrowUp') {
              if (cur.navItems.length === 0) return
              e.preventDefault()
              const dir = (e.key === 'j' || e.key === 'J' || e.key === 'ArrowDown') ? 1 : -1
              const curIdx = cur.navItems.findIndex(item => item.key === cur.focusedKey)
              const nextIdx = curIdx < 0
                ? (dir > 0 ? 0 : cur.navItems.length - 1)
                : Math.max(0, Math.min(cur.navItems.length - 1, curIdx + dir))
              const nextItem = cur.navItems[nextIdx]
              if (nextItem) {
                rootEl.focus({ preventScroll: true })
                setFocusedKey(nextItem.key)
                rootEl.querySelector?.(`[data-cos-nav-idx="${nextIdx}"]`)?.scrollIntoView?.({ block: 'nearest' })
              }
              return
            }
            if (e.key === 'Enter' && cur.focusedKey) {
              if (target instanceof HTMLElement && target.closest('button, a, [role="button"], [role="tab"], [role="menuitem"]')) return
              const activeItem = cur.navItems.find(item => item.key === cur.focusedKey)
              if (activeItem) {
                e.preventDefault()
                activeItem.onOpen()
              }
            }
          }
          return e => {
            if (e.defaultPrevented || e.isComposing || e.nativeEvent?.isComposing || e.keyCode === 229) return
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const cur = navStateRef.current
            if (!cur) return
            const rootEl = pageRef.current
            if (!rootEl || !rootEl.contains(e.target) || rootEl.offsetParent === null) return
            const rect = typeof rootEl.getBoundingClientRect === 'function' ? rootEl.getBoundingClientRect() : null
            if (rect && rect.width === 0 && rect.height === 0) return
            if (typeof isBehindModal === 'function' && isBehindModal(rootEl)) return
            if (cur.modalMode || cur.loopModalOpen || cur.moreOpen || cur.policyOpen || cur.depthOpen || cur.asRunsOpen || cur.asEvOpen || cur.wikiMenuOpen) return
            if (typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
            const target = e.target
            if (target instanceof HTMLElement) {
              if (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm')) return
            }
            dispatchDeskKey(e, cur, rootEl, target)
          }
        }, [])

        React.useEffect(() => {
          if (!state.pendingOpenModal && !state.pendingOpenTab && !state.pendingWikiPage) return
          const patch = {}
          if (state.pendingOpenModal) { setModalMode(state.pendingOpenModal); patch.pendingOpenModal = null }
          if (state.pendingOpenTab) { setActiveTab(state.pendingOpenTab); patch.pendingOpenTab = null }
          if (state.pendingWikiPage) { setWikiPage(state.pendingWikiPage); setWikiLintPreview(''); setWikiHistoryOpen(false); setWikiUndoConflictId(''); patch.pendingWikiPage = null }
          setSnap(patch)
        }, [state.pendingOpenModal, state.pendingOpenTab, state.pendingWikiPage])

        React.useEffect(() => {
          if (!activeDeskId) return undefined
          let cancelled = false
          const body = wikiPage === 'index.md' ? { deskId: activeDeskId, action: 'index' } : { deskId: activeDeskId, action: 'read', page: wikiPage }
          void fetchJson('/chief-of-staff/wiki', { method: 'POST', body }).then(d => {
            if (!cancelled) setWikiContent(d.content || '')
          }).catch(() => {})
          return () => { cancelled = true }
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

        const loadWikiHistory = React.useCallback(async () => {
          if (!activeDeskId) return
          setWikiHistoryLoading(true)
          try {
            const res = await fetchJson('/chief-of-staff/wiki', {
              method: 'POST',
              body: { deskId: activeDeskId, action: 'history', limit: 15 },
            })
            setWikiHistory(Array.isArray(res?.entries) ? res.entries : [])
          } catch (err) {
            toastErr(err)
          } finally {
            setWikiHistoryLoading(false)
          }
        }, [activeDeskId])

        const toggleWikiHistory = () => {
          if (wikiHistoryOpen) {
            setWikiHistoryOpen(false)
            setWikiUndoConflictId('')
            return
          }
          setWikiLintPreview('')
          setWikiUndoConflictId('')
          setWikiHistoryOpen(true)
          void loadWikiHistory()
        }

        const undoWikiRecord = (rec, force = false) => runSaving(async () => {
          try {
            await fetchJson('/chief-of-staff/wiki', {
              method: 'POST',
              body: { deskId: activeDeskId, action: 'undo', historyId: rec.id, ...(force ? { force: true } : {}) },
            })
            setWikiUndoConflictId('')
            const pageBody = wikiPage === 'index.md'
              ? { deskId: activeDeskId, action: 'index' }
              : { deskId: activeDeskId, action: 'read', page: wikiPage }
            const [pageRes] = await Promise.all([
              fetchJson('/chief-of-staff/wiki', { method: 'POST', body: pageBody }).catch(() => null),
              loadWikiHistory(),
              refresh(),
            ])
            if (pageRes && typeof pageRes.content === 'string') setWikiContent(pageRes.content)
            toastOk(t('wkUndoOk'))
          } catch (err) {
            if (!force && err?.status === 409 && /rev_conflict/i.test(String(err?.message || ''))) {
              setWikiUndoConflictId(rec.id)
              return
            }
            throw err
          }
        })

        const previewLint = () => {
          if (wikiLintPreview) { setWikiLintPreview(''); return }
          setWikiHistoryOpen(false)
          setWikiUndoConflictId('')
          void runSaving(async () => {
            const res = await fetchJson('/chief-of-staff/wiki', { method: 'POST', body: { deskId: activeDeskId, action: 'lint_preview' } })
            setWikiLintPreview(res.numberedIndex || '')
          })
        }

        const registerSchedule = action => runSaving(async () => {
          await fetchJson('/chief-of-staff/schedule', { method: 'POST', body: { deskId: activeDeskId, action } })
          await refresh()
          toastOk(t('okSc'))
        })

        const toggleSchedule = item => runSaving(async () => {
          const result = await fetchJson('/chief-of-staff/schedule', {
            method: 'POST',
            body: { deskId: activeDeskId, action: 'toggle', scheduleId: item.id, active: !item.active },
          })
          await refresh()
          toastOk([result.title || scheduleName(item), t(result.active ? 'schActive' : 'schPaused')].join(' · '))
        })

        const toggleLoop = lp => runSaving(async () => {
          const result = await fetchJson('/chief-of-staff/loops', {
            method: 'POST',
            body: { deskId: activeDeskId, action: 'toggle', loopId: lp.id, enabled: !lp.enabled },
          })
          await refresh()
          toastOk([result.name || loopName(lp), t(result.enabled ? 'schActive' : 'schPaused')].join(' · '))
        })

        const runLoopNow = lp => runSaving(async () => {
          await fetchJson('/chief-of-staff/loops', {
            method: 'POST',
            body: { deskId: activeDeskId, action: 'run_now', loopId: lp.id },
          })
          await refresh()
          toastOk([loopName(lp), t('lpOkRun')].join(' · '))
        })

        const openLoopPlaybook = lp => {
          const path = lp?.playbookPath || `loops/${lp.id}.md`
          setActiveTab('wiki')
          setWikiLintPreview('')
          setWikiHistoryOpen(false)
          setWikiUndoConflictId('')
          setWikiPage(path)
        }

        if (!view) {
          return h('main', { className: 'cos-pg', 'data-cos-desk': '' },
            h('div', { className: 'cos-in' }, h('p', { className: 'cos-mt' }, t('sub'))))
        }

        const { desk, buckets, retroQueue, unconsumedInbox, wiki } = view
        const deskSchedules = Array.isArray(view.schedules) ? view.schedules : []
        const deskLoops = Array.isArray(view.loops) ? view.loops : (Array.isArray(desk.loops) ? desk.loops : [])
        const nonLoopSchedules = deskSchedules.filter(sc => !sc.loopId)
        const deskAutoShift = desk.autoShift ?? { enabled: false, maxLoopRuns: null, maxSessionEvents: null, loopRunsSinceShift: 0, lastAutoShiftAt: null, lastAutoShiftReason: null }
        const deskById = new Map(state.desks.map(v => [v.desk.id, v.desk]))
        const projectLabel = token => {
          const project = state.allBoardProjects.find(p => p.id === token)
            ?? state.allBoardProjects.find(p => [p.id, p.key, p.name].some(v => v?.toLowerCase() === token.toLowerCase()))
          return project?.name || project?.key || [t('refUnknown'), shortRef(token)].join(' · ')
        }
        const alert = deskAlertStats(view)
        const sortedInbox = sortInboxItems(unconsumedInbox)
        const awaitingReview = buckets.awaitingReview ?? []
        const unblockedRows = buckets.unblockedTodo ?? []
        const reviewRows = [...buckets.ready, ...awaitingReview]
        const settledRows = buckets.settledDispatched ?? []
        const boundProjects = state.allBoardProjects.filter(p => (desk.scope === 'projects' && desk.projectIds.includes(p.id)) || (desk.scope === 'standalone' && desk.defaultProjectId === p.id))
        const deskModelLabel = formatModelSel(desk.defaultModelSelection, modelCatalog)
        const workerModelLabel = formatModelSel(desk.defaultWorkerModelSelection, modelCatalog)
        const fastWorkerModelLabel = formatModelSel(desk.fastWorkerModelSelection, modelCatalog)
        const decisionModelLabel = formatModelSel(desk.decisionModelSelection, modelCatalog)
        const wikiPagesRaw = Array.isArray(wiki?.pages) && wiki.pages.length > 0 ? wiki.pages : ['index.md']
        const normQuery = filterQuery.trim().toLowerCase()
        const matchesQuery = parts => (!normQuery || parts.some(p => p && String(p).toLowerCase().includes(normQuery)))
        const filteredWikiPages = normQuery && activeTab === 'wiki'
          ? wikiPagesRaw.filter(pg => matchesQuery([pg, wikiDisplayName(t, pg)]))
          : wikiPagesRaw
        const wikiTree = groupWikiPages(t, filteredWikiPages.length > 0 ? filteredWikiPages : wikiPagesRaw)
        const wikiFilterEmpty = Boolean(normQuery && activeTab === 'wiki' && filteredWikiPages.length === 0)
        const wikiCount = Array.isArray(wiki?.pages) ? wiki.pages.length : 0
        const tabs = [
          { value: 'overview', label: t('tOv'), id: 'cos-t-ov', panelId: 'cos-p-ov' },
          { value: 'fleet', label: `${t('tFl')} · ${state.desks.length}`, id: 'cos-t-fl', panelId: 'cos-p-fl' },
          { value: 'wiki', label: wikiCount > 0 ? `${t('tWk')} · ${wikiCount}` : t('tWk'), id: 'cos-t-wk', panelId: 'cos-p-wk' },
          { value: 'settings', label: t('tSt'), id: 'cos-t-st', panelId: 'cos-p-st' },
        ]
        const deskSubs = Array.isArray(view?.subscriptions) ? view.subscriptions : []
        const deskPrWatches = Array.isArray(view?.prWatches) ? view.prWatches : []
        const ghBridgeAvail = state.githubBridge?.available === true
        const deskNotes = Array.isArray(view?.workerNotes) ? view.workerNotes : []
        const stripMarkdownPreview = (raw, max = 140) => {
          if (!raw || typeof raw !== 'string') return ''
          const clean = raw
            .replace(/```[^\n]*\n?/gu, ' ')
            .replace(/!\[([^\]]*)\]\([^)]*\)/gu, '$1')
            .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
            .replace(/^\s{0,3}#{1,6}\s+/gmu, '')
            .replace(/^\s*>\s?/gmu, '')
            .replace(/^\s*(?:[-*+]|\d+\.)\s+/gmu, '')
            .replace(/(\*\*|__|~~|`)/gu, '')
            .replace(/(^|\s)[*_]([^*_\n]+)[*_](?=\s|$|[.,;:!?，。；：！？])/gu, '$1$2')
            .replace(/\s+/gu, ' ')
            .trim()
          if (!clean) return ''
          return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
        }
        const deskConsults = Array.isArray(view?.consultChats) ? view.consultChats : []
        const customTemplates = (state.templates ?? []).filter(tpl => !tpl.builtin)
        const execTargets = Array.isArray(state.executionTargets) ? state.executionTargets : []
        const notifyOnFinish = desk.dispatchDefaults?.watch !== 'inbox'
        const setNotifyOnFinish = checked => updateSettings({ dispatchDefaults: { watch: checked ? 'notify' : 'inbox' } })
        const curExecTarget = desk?.dispatchDefaults?.executionTarget ?? (desk?.dispatchDefaults?.useWorktree ? 'local_worktree' : 'local_direct')
        const curExecTargetObj = execTargets.find(et => et.id === curExecTarget) ?? null
        const curExecHosts = Array.isArray(curExecTargetObj?.hosts) ? curExecTargetObj.hosts : []
        const acpAvailable = state.availableEngines?.acpAvailable === true
        const acpProviders = Array.isArray(state.availableEngines?.acpProviders) ? state.availableEngines.acpProviders : []
        const rawDefaultEngine = desk?.dispatchDefaults?.defaultEngine || ''
        const curAcpProvider = acpProviders.find(p =>
          p.id === rawDefaultEngine || p.route === rawDefaultEngine || `acp-${p.id}` === rawDefaultEngine,
        ) ?? null
        const curDefaultEngineId = curAcpProvider ? curAcpProvider.id : 'dsh'
        const curAcpModes = curAcpProvider
          ? (Array.isArray(curAcpProvider.modes) ? curAcpProvider.modes : []).filter(m =>
              !m.isBypass || desk?.dispatchDefaults?.allowAcpBypass === true,
            )
          : []
        const curAcpModeId = desk?.dispatchDefaults?.defaultAcpModeId || '__auto__'
        const curAcpFallback = desk?.dispatchDefaults?.acpFallbackPolicy === 'fallback_default' ? 'fallback_default' : 'reject'

        const webhookEnabled = typeof webhookEnabledLocal === 'boolean'
          ? webhookEnabledLocal
          : state.webhookConfig?.enabled === true

        const toggleWebhookEnabled = nextEnabled => runSaving(async () => {
          const res = await fetchJson('/chief-of-staff/webhook-settings', {
            method: 'POST',
            body: { enabled: Boolean(nextEnabled) },
          })
          const finalEnabled = res?.webhookConfig?.enabled === true
          setWebhookEnabledLocal(finalEnabled)
          await refresh()
          void loadWebhookAudit()
          toastOk(t(finalEnabled ? 'whGateOkOn' : 'whGateOkOff'))
        })

        const runSubAction = (action, extra = {}) => runSaving(async () => {
          const res = await fetchJson('/chief-of-staff/subscriptions', {
            method: 'POST',
            body: { deskId: activeDeskId, action, ...extra },
          })
          if (res?.webhookSecret && res?.webhookPath) {
            setCreatedWebhook({
              path: res.webhookPath,
              secret: res.webhookSecret,
              sigHeader: res.webhookSignatureHeader || 'X-DSH-Signature',
              tsHeader: res.webhookTimestampHeader || 'X-DSH-Timestamp',
            })
          }
          await refresh()
          toastOk(t('subOk'))
        })

        const runPrWatchAction = (action, extra = {}) => runSaving(async () => {
          await fetchJson('/chief-of-staff/pr-watch', {
            method: 'POST',
            body: { deskId: activeDeskId, action, ...extra },
          })
          await refresh()
          toastOk(t('prwOk'))
        })

        const exportDeskTpl = targetDesk => runSaving(async () => {
          const res = await fetchJson('/chief-of-staff/templates', {
            method: 'POST',
            body: { action: 'export_desk', deskId: targetDesk.id, name: `${targetDesk.name} Template` },
          })
          await refresh()
          toastOk(tf(t, 'flExportOk', { name: res?.template?.name || targetDesk.name }))
        })

        const removeCustomTpl = tplId => runSaving(async () => {
          await fetchJson('/chief-of-staff/templates', { method: 'POST', body: { action: 'delete', templateId: tplId } })
          await refresh()
          toastOk(t('tplDelOk'))
        })

        const archiveNotesAll = () => runSaving(async () => {
          const fileNames = deskNotes.map(n => n.name)
          if (fileNames.length === 0) return
          const res = await fetchJson('/chief-of-staff/wiki', {
            method: 'POST',
            body: { deskId: activeDeskId, action: 'synthesize_notes', fileNames },
          })
          await refresh()
          toastOk(tf(t, 'wnSynthOk', { n: res?.moved?.length ?? fileNames.length }))
        })

        const archiveConsult = consultId => runSaving(async () => {
          await fetchJson('/chief-of-staff/consult-chats', {
            method: 'POST',
            body: { deskId: activeDeskId, action: 'archive', consultId },
          })
          await refresh()
        })
        const hasLive = buckets.needsAttention.length + unblockedRows.length + buckets.running.length + reviewRows.length + retroQueue.length + buckets.idleTasks.length + buckets.dueRoutines.length > 0
        const showQuietState = !hasLive && sortedInbox.length === 0
        const totalOverviewItems = sortedInbox.length + buckets.needsAttention.length + unblockedRows.length + buckets.running.length + reviewRows.length + retroQueue.length + buckets.idleTasks.length + buckets.dueRoutines.length + settledRows.length
        const filteredInbox = activeTab === 'overview' && normQuery
          ? sortedInbox.filter(it => matchesQuery([
            inboxTitle(t, it),
            inboxDetail(t, it),
            it.identifier,
            it.taskId,
            it.sessionId,
            it.kind,
            it.fromDeskName,
            it.fromDeskId,
            it.mailKind,
            it.source,
            it.eventType,
            it.projectSlug,
            it.trigger,
            it.authTier,
            it.subject,
            it.body,
            ...(it.refs?.artifactIds ?? []),
            ...(it.refs?.taskIds ?? []),
            ...(it.refs?.wikiPages ?? []),
            ...(it.refDisplays?.taskIds ?? []).flatMap(d => [d?.title, d?.identifier]),
            ...(it.refDisplays?.artifactIds ?? []).map(d => d?.title),
          ]))
          : sortedInbox
        const filteredAttn = activeTab === 'overview' && normQuery
          ? buckets.needsAttention.filter(r => matchesQuery([r.title, r.identifier, r.taskId, r.reason, r.detail, r.sessionId]))
          : buckets.needsAttention
        const filteredUnblk = activeTab === 'overview' && normQuery
          ? unblockedRows.filter(r => matchesQuery([r.title, r.identifier, r.taskId, ...(Array.isArray(r.dependsOn) ? r.dependsOn.flatMap(d => [d?.title, d?.identifier]) : [])]))
          : unblockedRows
        const filteredRun = activeTab === 'overview' && normQuery
          ? buckets.running.filter(r => matchesQuery([r.title, r.identifier, r.taskId, r.stage, stageLabel(t, r.stage), r.sessionId]))
          : buckets.running
        const reviewSubtitle = (r, ready) => {
          if (ready) return reviewDetail(t, r)
          const reason = r.verificationBlocked ? t('revBlocked') : r.workerOutcome === 'error' ? t('rs_error')
            : ['aborted', 'interrupted'].includes(r.workerOutcome) ? t('rs_interrupted') : ''
          return [r.identifier, reason, stageLabel(t, r.stage),
            r.updatedAt && tf(t, 'lastActive', { time: relTime(t, r.updatedAt) })].filter(Boolean).join(' · ')
        }
        const reviewGroups = [
          { key: 'revReady', rows: buckets.ready, ready: true },
          { key: 'revVerify', rows: awaitingReview, ready: false },
        ].map(({ key, rows, ready }) => {
          const matches = normQuery ? rows.filter(r => matchesQuery([t(key), r.title, r.identifier, r.taskId, r.stage, reviewSubtitle(r, ready), r.sessionId])) : rows
          return { key, ready, matches, visible: normQuery || expanded[key] ? matches : matches.slice(0, 1) }
        }).filter(group => group.matches.length)
        const reviewCount = reviewGroups.reduce((n, group) => n + group.matches.length, 0)
        const filteredRetro = activeTab === 'overview' && normQuery
          ? retroQueue.filter(q => matchesQuery([q.title, q.identifier, q.taskId, retroDetail(t, q), q.sessionId]))
          : retroQueue
        const filteredIdle = activeTab === 'overview' && normQuery
          ? buckets.idleTasks.filter(r => matchesQuery([r.title, r.identifier, r.taskId, r.stage, stageLabel(t, r.stage)]))
          : buckets.idleTasks
        const filteredDue = activeTab === 'overview' && normQuery
          ? buckets.dueRoutines.filter(r => matchesQuery([r.title, r.routineId]))
          : buckets.dueRoutines
        const filteredSettled = activeTab === 'overview' && normQuery
          ? settledRows.filter(r => matchesQuery([r.title, r.identifier, r.taskId, r.stage, stageLabel(t, r.stage), r.sessionId]))
          : settledRows
        const visibleSettled = normQuery ? filteredSettled
          : !showSettled ? [] : expanded.settled ? filteredSettled : filteredSettled.slice(0, 12)
        const shownOverviewCount = filteredInbox.length + filteredAttn.length + filteredUnblk.length + filteredRun.length + reviewCount + filteredRetro.length + filteredIdle.length + filteredDue.length + filteredSettled.length
        const overviewFilterEmpty = Boolean(normQuery && activeTab === 'overview' && shownOverviewCount === 0)
        const showFilterBox = (activeTab === 'overview' && totalOverviewItems > 0) || (activeTab === 'wiki' && wikiPagesRaw.length > 1)

        const source = {
          panelId: 'chief-of-staff',
          target: {
            deskId: desk.id, tab: activeTab, wikiPage: activeTab === 'wiki' ? wikiPage : undefined,
            filters: { filterQuery, showSettled, expanded }, focus: focusedKey, openMailId,
          },
        }
        const openBoard = target => api.openBoard({ ...target, source })
        const openBoardTask = row => api.openBoardTask(row, '', source)
        const openBoardRoutine = row => api.openBoardRoutine(row, '', source)
        const openArtifact = artifactId => api.openArtifact(artifactId, desk.activeSessionId)
        const navItems = []
        const navIdxByKey = new Map()
        const regNav = (key, onOpen) => {
          const idx = navItems.length
          navItems.push({ key, onOpen })
          navIdxByKey.set(key, idx)
          return idx
        }
        const openMailTask = (it, index) => {
          const display = it.refDisplays?.taskIds?.[index]
          openBoardTask({ taskId: display?.id || it.refs.taskIds[index], projectId: display?.projectId })
        }
        const openInboxEntry = it => {
          if (it?.kind === 'desk_mail' || it?.fromDeskId || it?.refs) {
            if (it.refs?.artifactIds?.[0]) { openArtifact(it.refs.artifactIds[0]); return }
            if (it.refs?.taskIds?.[0]) { openMailTask(it, 0); return }
            if (it.refs?.wikiPages?.[0] && deskById.has(it.fromDeskId)) {
              setSnap({
                selectedDeskId: it.fromDeskId,
                pendingOpenTab: 'wiki',
                pendingWikiPage: it.refs.wikiPages[0],
              })
              return
            }
            if (it.fromDeskId && deskById.has(it.fromDeskId)) {
              setSnap({ selectedDeskId: it.fromDeskId })
              return
            }
          }
          api.openItemTarget(it, desk.id, '', source)
        }

        if (activeTab === 'overview') {
          for (const it of filteredInbox) regNav(`inb:${it.id}`, () => openInboxEntry(it))
          for (const r of filteredAttn) regNav(`at:${r.taskId}:${r.sessionId}`, () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)))
          for (const r of filteredUnblk) regNav(`ub:${r.taskId}`, () => openBoardTask(r))
          for (const r of filteredRun) regNav(`rn:${r.taskId}:${r.sessionId}`, () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)))
          for (const group of reviewGroups) {
            for (const r of group.visible) regNav(`rv:${r.taskId}:${r.sessionId || 'r'}`, () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)))
            if (!normQuery && group.matches.length > 1) regNav(group.key, () => toggleGroup(group.key))
          }
          for (const q of filteredRetro) regNav(`rq:${q.id}`, () => void triggerRetro(desk.id, q))
          for (const r of filteredIdle) regNav(`id:${r.taskId}`, () => openBoardTask(r))
          for (const r of filteredDue) regNav(`rt:${r.routineId}`, () => openBoardRoutine(r))
          if (!normQuery && settledRows.length) regNav('settledHeader', () => setShowSettled(v => !v))
          for (const r of visibleSettled) regNav(`st:${r.taskId}:${r.sessionId}`, () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)))
          if (!normQuery && showSettled && settledRows.length > 12) regNav('settled', () => toggleGroup('settled'))
        } else if (activeTab === 'wiki' && !wikiFilterEmpty) {
          for (const pg of wikiTree.ordered) regNav(`wk:${pg}`, () => { setWikiLintPreview(''); setWikiPage(pg) })
        } else if (activeTab === 'settings') {
          for (const sid of desk.historySessionIds.slice(0, 8)) regNav(`hs:${sid}`, () => openSession(sid, desk.id))
        }

        navStateRef.current = {
          navItems,
          focusedKey,
          activeTab,
          filterQuery,
          showFilterBox,
          desks: state.desks,
          activeDeskId,
          modalMode,
          loopModalOpen: Boolean(loopModal),
          moreOpen,
          policyOpen,
          depthOpen,
          asRunsOpen,
          asEvOpen,
          wikiMenuOpen,
        }

        const scrollToSec = id => {
          if (typeof document === 'undefined' || !id) return
          const el = document.getElementById(id)
          el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
        }

        const pageRow = ({ icon, title, sub, tip, onClick, onContextMenu, action, warn = false, navKey = '' }) => {
          const navIdx = navKey ? navIdxByKey.get(navKey) : undefined
          const isFoc = Boolean(navKey && focusedKey === navKey)
          return h('div', {
            className: `cos-pr${warn ? ' is-w' : ''}${isFoc ? ' is-foc' : ''}`,
            ...(navIdx !== undefined ? { 'data-cos-nav-idx': String(navIdx) } : {}),
            ...(onContextMenu ? { onContextMenu } : {}),
            ...(tip ? { title: tip } : {}),
          },
          h(onClick ? 'button' : 'div', {
            ...(onClick ? {
              type: 'button',
              onClick: () => { if (navKey) setFocusedKey(navKey); onClick() },
            } : {}),
            className: `cos-pr-b${onClick ? '' : ' is-s'}`,
          },
            h('span', { className: 'cos-pr-i', 'aria-hidden': true }, icon),
            h('span', { className: 'cos-pr-m' }, h('span', { className: 'cos-pr-t', title }, title), sub ? h('span', { className: 'cos-pr-s', title: sub }, sub) : null)),
          action ? h('div', { className: 'cos-pr-a' }, action) : null)
        }

        const card = (title, body, right = null, cls = '', id = null, count = null) => h('div', {
          ...(id ? { id } : {}),
          className: `cos-cd${cls ? ` ${cls}` : ''}`,
        },
        h('div', { className: 'cos-cdh' },
          isStr(title)
            ? h('div', { className: 'cos-cht' }, h('h2', { className: 'cos-ch' }, title), count !== null ? h('span', { className: 'cos-cnt' }, String(count)) : null)
            : title,
          right),
        body)

        const groupButton = (key, open, children) => h('button', {
          type: 'button', className: 'cos-st-tg', 'aria-expanded': Boolean(open),
          'data-cos-nav-idx': navIdxByKey.get(key),
          style: focusedKey === key ? { background: 'var(--hv)' } : undefined,
          onClick: () => { setFocusedKey(key); navItems[navIdxByKey.get(key)].onOpen() },
        }, children)
        const moreRows = (key, remaining) => !normQuery && remaining > 0
          ? groupButton(key, expanded[key], expanded[key] ? t('showLess') : tf(t, 'showRest', { n: remaining }))
          : null

        const deskTarget = deskBoardTarget(desk)
        const boardActBtn = r => (r?.taskId || r?.identifier
          ? wrapTip(t('opBd'), btn({ variant: 'ghost', className: 'cos-ib', 'aria-label': t('opBd'), onClick: () => openBoardTask(r) }, h(IconBoardMini, { size: 14 })), 'left')
          : null)
        const pauseIcon = desk.paused
          ? (IconPlayOutlineRegular ? h(IconPlayOutlineRegular, { size: 14 }) : h(StateDot, { state: 'done', size: 10 }))
          : (IconPauseOutlineRegular ? h(IconPauseOutlineRegular, { size: 14 }) : h(StateDot, { state: 'idle', size: 10 }))
        const moreItems = [
          ...(!desk.activeSessionId ? [] : [{ id: 'shift', label: t('shift'), icon: h(IconShift, { size: 14 }) }]),
          { id: 'pause', label: desk.paused ? t('resume') : t('pause'), icon: pauseIcon },
          { id: 'board', label: t('board'), icon: h(IconBoardMini, { size: 14 }) },
          { type: 'separator', id: 'sep-mng' },
          { id: 'create', label: t('newD'), icon: h(IconPlusOutlineRegular, { size: 14 }) },
        ]
        const mdText = wikiContent || (wikiPage === 'index.md' ? (wiki?.preview || '') : '')
        const wikiFullPath = wiki?.root ? `${wiki.root}/${wikiPage}` : wikiPage
        const wikiMenuItems = []
        if (wikiTree.hasIndex) wikiMenuItems.push({ id: 'index.md', label: t('wkIdx') })
        for (const sec of wikiTree.sections) {
          if (wikiMenuItems.length > 0) wikiMenuItems.push({ type: 'separator', id: `sep-wk-${sec.key || 'root'}` })
          wikiMenuItems.push({ type: 'label', id: `lbl-wk-${sec.key || 'root'}`, text: sec.label })
          for (const pg of sec.pages) wikiMenuItems.push({ id: pg, label: wikiDisplayName(t, pg) })
        }

        const kpiItems = [
          {
            key: 'attn', val: alert.blocked, lbl: t('kAt'),
            tone: alert.blocked > 0 ? ' is-w' : '',
            target: buckets.needsAttention.length > 0 ? 'cos-sec-attn' : (sortedInbox.length > 0 ? 'cos-sec-inbox' : null),
          },
          {
            key: 'run', val: buckets.running.length, lbl: t('kRn'),
            tone: buckets.running.length > 0 ? ' is-a' : '',
            target: buckets.running.length > 0 ? 'cos-sec-run' : null,
          },
          {
            key: 'rev', val: reviewRows.length, lbl: t('kRt'),
            tone: reviewRows.length > 0 ? ' is-a' : '',
            target: reviewRows.length > 0 ? 'cos-sec-rev' : null,
          },
          {
            key: 'unr', val: sortedInbox.length, lbl: t('kUn'),
            tone: sortedInbox.length > 0 ? (alert.urgentInbox > 0 ? ' is-w' : ' is-a') : '',
            target: sortedInbox.length > 0 ? 'cos-sec-inbox' : null,
          },
        ]
        const activeKpiItems = kpiItems.filter(it => it.val > 0)

        const cronRaw = desk.nightlyTidyUp?.cron || '0 3 * * 0'
        const cronHuman = formatCronHuman(t, tf, cronRaw)

        return h('main', { ref: pageRef, tabIndex: -1, onKeyDown: onDeskKeyDown, className: 'cos-pg', 'data-cos-desk': desk.id },
          h('div', { className: 'cos-in' },
            state.desks.length > 1 ? h('nav', { className: 'cos-db-bar', 'data-cos-desk-bar': '', 'aria-label': t('panel') },
              h('div', { className: 'cos-dts' }, state.desks.map(v => {
                const st = deskAlertStats(v)
                const cnt = v.desk.paused ? null : (st.blocked > 0 ? h('span', { className: 'cos-tc is-w' }, String(st.blocked)) : (st.unread > 0 ? h('span', { className: 'cos-tc' }, String(st.unread)) : null))
                return h('button', {
                  key: v.desk.id, type: 'button',
                  className: `cos-dtab${v.desk.id === desk.id ? ' is-a' : ''}${v.desk.paused ? ' is-p' : ''}`,
                  'data-desk-tab': v.desk.id, onClick: () => setSnap({ selectedDeskId: v.desk.id }),
                },
                colorDot(v.desk.color),
                h('span', { className: 'cos-dtab-l', title: v.desk.name }, v.desk.name),
                v.desk.paused ? h('span', { className: 'cos-tm' }, t('paused')) : cnt)
              })),
              btn({ variant: 'ghost', className: 'cos-new-btn', 'data-cos-create-btn': '', 'aria-label': t('newD'), title: t('newD'), onClick: () => setModalMode('create') }, h(IconPlusOutlineRegular, { size: 14 }), h('span', { className: 'cos-new-lbl' }, t('newD')))) : null,
            h('header', { className: 'cos-phd' },
              h('div', { className: 'cos-pid' },
                h('div', { className: 'cos-ptr' },
                  colorDot(desk.color, 'cos-dt-l'),
                  h('h1', { className: 'cos-pt' }, desk.name),
                  h(Tag, { tone: 'neutral' }, t(`sc_${desk.scope}`)),
                  desk.paused ? h(Tag, { tone: 'warning' }, t('paused')) : (desk.activeSessionId ? h(Tag, { tone: 'success' }, t('active')) : null),
                  routerMode ? h('button', {
                    type: 'button',
                    className: 'cos-ptg',
                    'data-cos-router-mode': routerMode,
                    onClick: openEventRouter,
                  }, h(Tag, { tone: routerMode === 'freeze' ? 'danger' : 'warning' }, t(routerMode === 'freeze' ? 'rtFreeze' : 'rtQuiet'))) : null),
                h('p', { className: 'cos-ps', title: desk.focusPrompt || t('sub') }, desk.focusPrompt || t('sub')),
                (boundProjects.length > 0 || deskModelLabel || workerModelLabel || fastWorkerModelLabel || decisionModelLabel) ? h('div', { className: 'cos-meta' },
                  boundProjects.map(p => h('button', { key: p.id, type: 'button', className: 'cos-mchip is-lk', onClick: () => openBoard({ projectId: p.id }) },
                    colorDot(p.color || desk.color, 'cos-mdt'), h('span', null, `${p.key} · ${p.name}`))),
                  deskModelLabel ? h('span', { className: 'cos-mchip', title: `${desk.defaultModelSelection.provider}/${desk.defaultModelSelection.model}${desk.defaultModelSelection.reasoningEffort ? ` (${desk.defaultModelSelection.reasoningEffort})` : ''}` },
                    h('span', { className: 'cos-mlbl' }, t('chipDesk')),
                    h('span', { className: 'cos-mval', title: deskModelLabel }, deskModelLabel)) : null,
                  workerModelLabel ? h('span', { className: 'cos-mchip', title: `${desk.defaultWorkerModelSelection.provider}/${desk.defaultWorkerModelSelection.model}${desk.defaultWorkerModelSelection.reasoningEffort ? ` (${desk.defaultWorkerModelSelection.reasoningEffort})` : ''}` },
                    h('span', { className: 'cos-mlbl' }, t('chipWrk')),
                    h('span', { className: 'cos-mval', title: workerModelLabel }, workerModelLabel)) : null,
                  fastWorkerModelLabel ? h('span', { className: 'cos-mchip', title: `${desk.fastWorkerModelSelection.provider}/${desk.fastWorkerModelSelection.model}${desk.fastWorkerModelSelection.reasoningEffort ? ` (${desk.fastWorkerModelSelection.reasoningEffort})` : ''}` },
                    h('span', { className: 'cos-mlbl' }, t('chipFast')),
                    h('span', { className: 'cos-mval', title: fastWorkerModelLabel }, fastWorkerModelLabel)) : null,
                  decisionModelLabel ? h('span', { className: 'cos-mchip', title: `${desk.decisionModelSelection.provider}/${desk.decisionModelSelection.model}${desk.decisionModelSelection.reasoningEffort ? ` (${desk.decisionModelSelection.reasoningEffort})` : ''}` },
                    h('span', { className: 'cos-mlbl' }, t('chipDec')),
                    h('span', { className: 'cos-mval', title: decisionModelLabel }, decisionModelLabel)) : null) : null),
              h('div', { className: 'cos-pa' },
                desk.paused
                  ? btn({ variant: 'primary', disabled: state.busy, onClick: () => void togglePauseDesk(desk) },
                    IconPlayOutlineRegular ? h(IconPlayOutlineRegular, { size: 14 }) : null, t('resume'))
                  : btn({ variant: 'primary', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start')),
                desk.paused
                  ? btn({ variant: 'outline', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start'))
                  : (desk.activeSessionId ? btn({ variant: 'outline', disabled: state.busy, onClick: () => void triggerShift(desk.id) }, h(IconShift, { size: 14 }), t('shift')) : null),
                btn({ variant: 'outline', disabled: state.busy, onClick: () => setModalMode('edit') }, h(IconEditOutlineRegular, { size: 14 }), t('editD')),
                h(Menu, {
                  open: moreOpen, onClose: () => setMoreOpen(false), portal: true, dense: true, align: 'end',
                  anchor: btn({ variant: 'ghost', className: 'cos-ib', 'aria-label': t('more'), 'aria-haspopup': 'menu', 'aria-expanded': moreOpen, onClick: () => setMoreOpen(v => !v) },
                    IconEllipsisOutlineRegular ? h(IconEllipsisOutlineRegular, { size: 16 }) : h('span', null, '···')),
                  items: moreItems,
                  onSelect: id => {
                    setMoreOpen(false)
                    if (id === 'shift') void triggerShift(desk.id)
                    else if (id === 'pause') void togglePauseDesk(desk)
                    else if (id === 'board') openBoard(deskTarget)
                    else if (id === 'create') setModalMode('create')
                  },
                }))),
            h('div', { className: 'cos-tw' },
              h('div', { className: 'cos-seg-wrap' },
                isComp(SegmentedTabs)
                  ? h(SegmentedTabs, { size: 'sm', items: tabs, value: activeTab, onChange: setActiveTab, label: t('tLbl'), className: 'cos-seg' })
                  : h('div', { className: 'cos-ftabs', role: 'tablist' }, tabs.map(tb => h('button', { key: tb.value, type: 'button', role: 'tab', 'aria-selected': activeTab === tb.value, onClick: () => setActiveTab(tb.value) }, tb.label)))),
              showFilterBox ? h('div', { className: 'cos-flt' },
                h(Input, {
                  ref: searchInputRef,
                  className: 'cos-flt-in',
                  value: filterQuery,
                  placeholder: activeTab === 'wiki' ? t('fltWkPh') : t('fltPh'),
                  'aria-label': activeTab === 'wiki' ? t('fltWkPh') : t('fltPh'),
                  icon: IconSearchOutlineRegular ? h(IconSearchOutlineRegular, { size: 14 }) : null,
                  onChange: e => setFilterQuery(e.target.value),
                  onKeyDown: e => {
                    if (e.isComposing || e.keyCode === 229) return
                    if (e.key === 'Escape') {
                      e.preventDefault()
                      if (filterQuery) setFilterQuery('')
                      else pageRef.current?.focus?.({ preventScroll: true })
                    } else if (e.key === 'ArrowDown' && navItems.length > 0) {
                      e.preventDefault()
                      pageRef.current?.focus?.({ preventScroll: true })
                      setFocusedKey(navItems[0].key)
                      pageRef.current?.querySelector?.('[data-cos-nav-idx="0"]')?.scrollIntoView?.({ block: 'nearest' })
                    } else if (e.key === 'Enter' && navItems.length > 0) {
                      e.preventDefault()
                      navItems[0].onOpen()
                    }
                  },
                }),
                filterQuery
                  ? h('button', {
                    type: 'button',
                    className: 'cos-flt-clr',
                    'aria-label': t('fltClr'),
                    onClick: () => setFilterQuery(''),
                  }, h(IconCloseOutlineRegular, { size: 12 }))
                  : h('kbd', { className: 'cos-flt-kbd', 'aria-hidden': true }, '/')) : null),
            activeTab === 'overview' ? h('section', { id: 'cos-p-ov', role: 'tabpanel', className: 'cos-stk' },
              desk.paused && !showQuietState ? h('div', { className: 'cos-pban' },
                h('span', { className: 'cos-pban-t' }, t('psBar')),
                btn({ variant: 'outline', disabled: state.busy, onClick: () => void togglePauseDesk(desk) },
                  IconPlayOutlineRegular ? h(IconPlayOutlineRegular, { size: 13 }) : null, t('resume'))) : null,
              !showQuietState && activeKpiItems.length > 0 ? h('div', { className: 'cos-ks', role: 'group', 'aria-label': t('radar') },
                activeKpiItems.map(it => {
                  const clickable = Boolean(it.target)
                  return h(clickable ? 'button' : 'div', {
                    key: it.key,
                    ...(clickable ? { type: 'button', onClick: () => scrollToSec(it.target) } : {}),
                    className: `cos-k${it.tone}${clickable ? ' is-lk' : ''}`,
                  },
                  h('span', { className: 'cos-kv' }, String(it.val)),
                  h('span', { className: 'cos-kl' }, it.lbl))
                })) : null,
              overviewFilterEmpty ? h('div', { className: 'cos-flt-emp', role: 'status' },
                h('span', null, t('fltEmp')),
                btn({ variant: 'ghost', onClick: () => setFilterQuery('') }, t('fltClr'))) : null,
              filteredInbox.length > 0 ? card(
                h('div', { className: 'cos-cdhc' },
                  h('div', { className: 'cos-cht' }, h('h2', { className: 'cos-ch' }, t('inbT')), h('span', { className: `cos-cnt${alert.urgentInbox > 0 ? ' is-w' : ''}` }, String(filteredInbox.length))),
                  h('p', { className: 'cos-cs' }, t('inbH'))),
                h(InboxList, { deskId: desk.id, key: desk.id }, filteredInbox.map(it => {
                  const isDeskMail = it.kind === 'desk_mail' || Boolean(it.fromDeskId)
                  const isPaseo = !isDeskMail && (it.kind === 'paseo_event' || it.source === 'paseo-hub')
                  const isRouter = !isDeskMail && !isPaseo && (it.kind === 'router_event' || it.source === 'event-router' || Boolean(it.ruleId))
                  const isExternalBridge = !isDeskMail && (isPaseo || isRouter || it.kind === 'external_event')
                  const senderDesk = it.fromDeskId ? (deskById.get(it.fromDeskId) ?? null) : null
                  const senderName = senderDesk?.name || it.fromDeskName || (it.fromDeskId ? t('refUnknown') : '')
                  const senderColor = senderDesk?.color || it.fromDeskColor || 'var(--pr)'
                  const mailKindLabel = it.mailKind ? (trLookup(t, 'dm_', it.mailKind) || it.mailKind) : ''
                  const artifactRefs = Array.isArray(it.refs?.artifactIds) ? it.refs.artifactIds : []
                  const taskRefs = Array.isArray(it.refs?.taskIds) ? it.refs.taskIds : []
                  const wikiRefs = Array.isArray(it.refs?.wikiPages) ? it.refs.wikiPages : []
                  const hasMailStrip = isDeskMail || isExternalBridge || artifactRefs.length > 0 || taskRefs.length > 0 || wikiRefs.length > 0
                  const authTier = isExternalBridge ? (it.authTier === 'L2' ? 'L2' : 'L3') : ''
                  const showBody = hasMailStrip && Boolean(it.body) && it.id === openMailId
                  const rowTitle = isDeskMail
                    ? (it.subject || it.title || it.summary || t('dmMail'))
                    : (isExternalBridge
                        ? (it.subject || it.title || it.summary || t(isPaseo ? 'kd_paseo_event' : (isRouter ? 'kd_router_event' : 'kd_external_event')))
                        : inboxTitle(t, it))
                  const rowSub = isDeskMail
                    ? [
                        mailKindLabel || t('dmMail'),
                        senderName,
                        relTime(t, it.ts),
                      ].filter(Boolean).join(' · ')
                    : (isExternalBridge
                        ? [
                            it.trigger || it.eventType || '',
                            it.projectSlug || '',
                            it.summary && it.summary !== rowTitle ? it.summary.slice(0, 120) : '',
                            relTime(t, it.ts),
                          ].filter(Boolean).join(' · ')
                        : inboxDetail(t, it))
                  const workerUpdate = it.kind === 'turn_ready' || it.kind === 'needs_attention'
                  const status = workerUpdate ? [
                    it.workerOutcome === 'error' && t('workerError'),
                    it.verificationBlocked && t('verifyBlocked'),
                    it.kind === 'turn_ready' && t(
                      it.receipt === 'missing'
                        ? 'receiptMissing'
                        : it.receipt === 'present'
                          ? 'receiptPresent'
                          : it.receipt === 'not_required'
                            ? 'receiptNotRequired'
                            : 'receiptUnknown',
                    ),
                    it.relayOutcome === 'failed' && t('relayFailed'),
                    it.relayOutcome === 'denied' && t('relayDenied'),
                    it.recoveryPoint,
                  ].filter(Boolean).join(' · ') : ''
                  return h('div', { key: it.id, className: hasMailStrip ? 'cos-dm-wrap' : undefined,
                    'data-cos-delivery': workerUpdate && !it.deliveredAt ? it.id : undefined },
                    pageRow({
                      navKey: `inb:${it.id}`,
                      warn: it.kind === 'needs_attention'
                        || it.mailKind === 'escalation'
                        || it.eventType === 'paseo.run.failed'
                        || it.eventType === 'paseo.run.attention',
                      icon: isDeskMail ? colorDot(senderColor, 'cos-dt-l') : inboxIcon(it, 10),
                      title: rowTitle,
                      sub: [status, rowSub].filter(Boolean).join(' · '),
                      onClick: () => openInboxEntry(it),
                      action: h('div', { className: 'cos-cda' },
                        workerUpdate ? btn({ variant: 'ghost', disabled: state.busy, onClick: () => void acknowledgeUpdate(desk.id, it.id) }, t('relayAck')) : null,
                        it.sessionId ? boardActBtn(it) : null,
                        wrapTip(t('dkDmI'), btn({ variant: 'ghost', className: 'cos-ib', disabled: state.busy, 'aria-label': t('dkDmI'), onClick: () => void syncInbox(desk.id, { dismiss: true, ids: [it.id] }) }, h(IconCloseOutlineRegular, { size: 13 })), 'left')),
                    }),
                    showBody ? h('div', { className: 'cos-dm-body' }, it.body) : null,
                    hasMailStrip ? h('div', { className: 'cos-dm-bar', 'data-cos-mail-meta': it.id },
                      it.body ? h('button', {
                        type: 'button', className: 'cos-dm-chip is-lk', 'aria-expanded': showBody,
                        onClick: () => setOpenMailId(showBody ? null : it.id),
                      }, t(showBody ? 'dmHide' : 'dmRead')) : null,
                      isExternalBridge ? h(Tag, {
                        tone: 'outline',
                        'data-cos-event-source': isPaseo ? 'paseo-hub' : (isRouter ? 'event-router' : 'external'),
                      }, t(isPaseo ? 'srcPaseo' : (isRouter ? 'srcRouter' : 'srcExt'))) : null,
                      authTier ? h(Tag, {
                        tone: authTier === 'L2' ? 'warning' : 'neutral',
                        'data-cos-auth-tier': authTier,
                      }, t(authTier === 'L2' ? 'tierL2' : 'tierL3')) : null,
                      isExternalBridge && it.projectSlug ? h('span', { className: 'cos-dm-chip' },
                        h('span', { className: 'cos-dm-cl', title: it.projectSlug }, it.projectSlug)) : null,
                      isExternalBridge && it.fallbackFromDeskId ? h('span', { className: 'cos-dm-chip' },
                        h('span', { className: 'cos-dm-cl', title: tf(t, 'fbFrom', { desk: it.fallbackFromDeskId }) }, tf(t, 'fbFrom', { desk: it.fallbackFromDeskId }))) : null,
                      senderName ? (senderDesk
                        ? h('button', {
                            type: 'button',
                            className: 'cos-dm-chip is-src',
                            onClick: () => setSnap({ selectedDeskId: senderDesk.id }),
                          }, colorDot(senderColor, 'cos-mdt'), h('span', { className: 'cos-dm-cl', title: tf(t, 'dmFrom', { name: senderName }) }, tf(t, 'dmFrom', { name: senderName })))
                        : h('span', { className: 'cos-dm-chip is-src' }, colorDot(senderColor, 'cos-mdt'), h('span', { className: 'cos-dm-cl', title: tf(t, 'dmFrom', { name: senderName }) }, tf(t, 'dmFrom', { name: senderName })))) : null,
                      mailKindLabel ? h(Tag, { tone: it.mailKind === 'escalation' ? 'warning' : 'neutral' }, mailKindLabel) : null,
                      artifactRefs.map((artifactId, i) => h('button', {
                        key: `a:${artifactId}`,
                        type: 'button',
                        className: 'cos-dm-chip is-lk',
                        'data-cos-mail-artifact': artifactId,
                        onClick: () => openArtifact(artifactId),
                      }, h(IconSparkleRegular, { size: 11 }), h('span', { className: 'cos-dm-cl' }, `${t('dmArtifact')} · ${referenceLabel(t, artifactId, it.refDisplays?.artifactIds?.[i])}`))),
                      taskRefs.map((taskRef, i) => {
                        const display = it.refDisplays?.taskIds?.[i]
                        return h('button', {
                          key: `t:${taskRef}`,
                          type: 'button',
                          className: 'cos-dm-chip is-lk',
                          'data-cos-mail-task': taskRef,
                          onClick: () => openMailTask(it, i),
                        }, h(IconBoardMini, { size: 11 }), h('span', { className: 'cos-dm-cl' }, `${t('dmTask')} · ${referenceLabel(t, taskRef, display)}`))
                      }),
                      wikiRefs.map(pg => h('button', {
                        key: `w:${pg}`,
                        type: 'button',
                        className: 'cos-dm-chip is-lk',
                        'data-cos-mail-wiki': pg,
                        disabled: !senderDesk,
                        onClick: () => setSnap({
                          selectedDeskId: senderDesk.id,
                          pendingOpenTab: 'wiki',
                          pendingWikiPage: pg,
                        }),
                      }, h('span', { className: 'cos-dm-cl' }, `${t('dmWiki')} · ${senderDesk ? wikiDisplayName(t, pg) : t('refUnknown')}`)))) : null)
                })),
                h('div', { className: 'cos-cda' },
                  btn({ variant: 'primary', disabled: state.busy, onClick: () => void syncInbox(desk.id, { dismiss: false }) }, t('dkSy')),
                  btn({ variant: 'outline', disabled: state.busy, onClick: () => void syncInbox(desk.id, { dismiss: true }) }, t('dkDmA'))),
                alert.urgentInbox > 0 ? 'cos-icd is-w' : 'cos-icd',
                'cos-sec-inbox',
              ) : null,
              !normQuery ? h(RelayTimingDetails, { timings: view.autoRelay?.timings }) : null,
              showQuietState ? h('div', { className: `cos-ec${desk.paused ? ' is-p' : ''}` },
                h('div', { className: 'cos-ec-ic', 'aria-hidden': true },
                  desk.paused && IconPauseOutlineRegular ? h(IconPauseOutlineRegular, { size: 20 }) : h(IconCompass, { size: 20 })),
                h('h2', { className: 'cos-et' }, desk.paused ? t('empPT') : t('empT')),
                h('p', { className: 'cos-eh' }, desk.paused ? t('empPH') : t('empH')),
                h('div', { className: 'cos-ea' },
                  desk.paused
                    ? btn({ variant: 'primary', disabled: state.busy, onClick: () => void togglePauseDesk(desk) },
                      IconPlayOutlineRegular ? h(IconPlayOutlineRegular, { size: 14 }) : null, t('resume'))
                    : btn({ variant: 'primary', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start')),
                  desk.paused
                    ? btn({ variant: 'outline', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start'))
                    : null,
                  btn({ variant: 'outline', onClick: () => openBoard(deskTarget) }, t('board')))) : null,
              filteredAttn.length > 0 ? card(t('attn'),
                h('div', { className: 'cos-pls' }, filteredAttn.map(r => h('div', { key: `${r.taskId}:${r.sessionId}` },
                  pageRow({
                    navKey: `at:${r.taskId}:${r.sessionId}`,
                    warn: true, icon: h(StateDot, { state: r.reason === 'error' ? 'error' : 'warning', size: 10 }),
                    title: r.title, sub: [r.identifier, trLookup(t, 'rs_', r.reason)].filter(Boolean).join(' · '), tip: r.detail || undefined,
                    onClick: () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)),
                    onContextMenu: e => rowCtx.openAt(e, 'task', r),
                    action: h('div', { className: 'cos-cda' },
                      r.sessionId
                        ? btn({ variant: 'primary', onClick: () => openSession(r.sessionId, desk.id) }, t('opWrk'))
                        : btn({ variant: 'primary', onClick: () => openBoardTask(r) }, t('opBd')),
                      r.sessionId ? boardActBtn(r) : null,
                      rowCtx.menuBtn('task', r)),
                  }),
                  r.evidenceSummary ? h(PageEvidenceStrip, {
                    summary: r.evidenceSummary,
                    deskId: desk.id,
                    taskId: r.taskId,
                    title: r.title,
                    identifier: r.identifier,
                  }) : null))), null, '', 'cos-sec-attn', filteredAttn.length) : null,
              filteredUnblk.length > 0 ? card(
                h('div', { className: 'cos-cdhc' },
                  h('div', { className: 'cos-cht' },
                    h('h2', { className: 'cos-ch' }, t('unblk')),
                    h('span', { className: 'cos-cnt is-ok' }, String(filteredUnblk.length))),
                  h('p', { className: 'cos-cs' }, t('unblkH'))),
                h('div', { className: 'cos-pls' }, filteredUnblk.map(r => {
                  const deps = Array.isArray(r.dependsOn) ? r.dependsOn : []
                  const depsText = deps.length ? [deps[0]?.title || deps[0]?.identifier || t('refUnknown'), deps.length > 1 && `+${deps.length - 1}`].filter(Boolean).join(' ') : ''
                  return h('div', { key: `u:${r.taskId}` }, pageRow({
                    navKey: `ub:${r.taskId}`,
                    icon: h(StateDot, { state: 'done', size: 10 }),
                    title: r.title,
                    sub: [r.identifier, depsText ? tf(t, 'unblkDeps', { deps: depsText }) : t('unblkSub'), relTime(t, r.unblockedAt || r.updatedAt)].filter(Boolean).join(' · '),
                    onClick: () => openBoardTask(r),
                    onContextMenu: e => rowCtx.openAt(e, 'task', r),
                    action: h('div', { className: 'cos-cda' }, boardActBtn(r), rowCtx.menuBtn('task', r)),
                  }))
                })),
                null,
                'cos-ucd',
                'cos-sec-unblk',
              ) : null,
              filteredRun.length > 0 ? card(t('run'),
                h('div', { className: 'cos-pls' }, filteredRun.map(r => {
                  const execTag = r.executionDegraded
                    ? t('exDegraded')
                    : ((r.executionTarget === 'compute_cloud' || r.executionTarget === 'herdr_ssh')
                        ? [r.executionTarget, r.targetHost].filter(Boolean).join('@')
                        : '')
                  const stall = r.stall && r.stall.tier ? r.stall : null
                  const stallMins = stall ? Math.max(1, Math.floor((stall.silentMs || 0) / 60_000)) : 0
                  const stallThreshMins = stall?.thresholdMs ? Math.max(1, Math.round(stall.thresholdMs / 60_000)) : 0
                  const stallTextBase = stall
                    ? (stall.phase === 'tool_wait' && stall.toolName
                        ? tf(t, 'stTool', { tool: stall.toolName, m: stallMins })
                        : tf(t, stall.tier === 'waiting_followup' ? 'stFollow' : 'stModel', { m: stallMins }))
                    : ''
                  const stallText = stallTextBase && stallThreshMins ? `${stallTextBase} / ${stallThreshMins}m` : stallTextBase
                  return h('div', { key: `r:${r.taskId}:${r.sessionId}` }, pageRow({
                    navKey: `rn:${r.taskId}:${r.sessionId}`,
                    warn: Boolean(stall),
                    icon: h(StateDot, { state: stall ? (stall.tier === 'waiting_followup' ? 'error' : 'warning') : 'ongoing', size: 12 }),
                    title: r.title,
                    sub: [r.identifier, stageLabel(t, r.stage), execTag, r.executionWarning?.message].filter(Boolean).join(' · '),
                    onClick: () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)),
                    onContextMenu: e => rowCtx.openAt(e, 'task', r),
                    action: h('div', { className: 'cos-cda' },
                      stall ? h(Tag, { tone: stall.tier === 'waiting_followup' ? 'danger' : 'warning', 'data-cos-stall-tier': stall.tier }, stallText) : null,
                      rowCtx.menuBtn('task', r)),
                  }))
                })), null, '', 'cos-sec-run', filteredRun.length) : null,
              reviewCount > 0 ? card(t('kRt'),
                reviewGroups.map(({ key, ready, visible, matches }) => h('div', { key, className: 'cos-subg' },
                  h('div', { className: 'cos-subh' }, h('h3', { className: 'cos-subt' }, t(key)), h('span', { className: 'cos-cnt is-sm' }, String(matches.length))),
                  h('div', { className: 'cos-pls' }, visible.map(r => h('div', { key: `rd:${r.taskId}:${r.sessionId || 'r'}` },
                    pageRow({
                      navKey: `rv:${r.taskId}:${r.sessionId || 'r'}`,
                      icon: h(StateDot, { state: ready ? 'done' : 'idle', size: 10 }),
                      title: r.title,
                      sub: reviewSubtitle(r, ready),
                      onClick: () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)),
                      onContextMenu: e => rowCtx.openAt(e, 'task', r),
                      action: h('div', { className: 'cos-cda' },
                        r.sessionId ? btn({ variant: 'ghost', onClick: () => openSession(r.sessionId, desk.id) }, t(ready ? 'revOpen' : 'revAsk')) : null,
                        ready ? rowCtx.doneBtn(r) : null, rowCtx.menuBtn('task', r)),
                    }),
                    r.evidenceSummary ? h(PageEvidenceStrip, {
                      summary: r.evidenceSummary,
                      deskId: desk.id,
                      taskId: r.taskId,
                      title: r.title,
                      identifier: r.identifier,
                    }) : null))),
                  moreRows(key, matches.length - 1))), null, '', 'cos-sec-rev', reviewCount) : null,
              filteredRetro.length > 0 ? card(t('retQ'),
                h('div', { className: 'cos-pls' }, filteredRetro.map(q => h('div', { key: `rq:${q.id}` }, pageRow({
                  navKey: `rq:${q.id}`,
                  icon: h(IconSparkleRegular, { size: 15 }), title: q.title || q.identifier || t('rTag'), sub: retroDetail(t, q),
                  onClick: () => void triggerRetro(desk.id, q),
                  onContextMenu: e => rowCtx.openAt(e, 'retro', q),
                  action: h('div', { className: 'cos-cda' },
                    btn({ variant: 'outline', disabled: state.busy, onClick: () => void triggerRetro(desk.id, q) }, t('rRun')),
                    rowCtx.menuBtn('retro', q)),
                })))), null, '', 'cos-sec-ret', filteredRetro.length) : null,
              filteredIdle.length > 0 ? card(t('idle'),
                h('div', { className: 'cos-pls' }, filteredIdle.map(r => h('div', { key: `i:${r.taskId}` }, pageRow({
                  navKey: `id:${r.taskId}`,
                  icon: colorDot(r.stageColor || 'var(--dsw-alias-label-tertiary)'), title: r.title,
                  sub: [r.identifier, stageLabel(t, r.stage)].filter(Boolean).join(' · '),
                  onClick: () => openBoardTask(r),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  action: h('div', { className: 'cos-cda' },
                    btn({ variant: 'outline', onClick: () => openBoardTask(r) }, t('opBd')),
                    rowCtx.menuBtn('task', r)),
                })))), null, '', 'cos-sec-idle', filteredIdle.length) : null,
              filteredDue.length > 0 ? card(t('due'),
                h('div', { className: 'cos-pls' }, filteredDue.map(r => h('div', { key: `rt:${r.routineId}` }, pageRow({
                  navKey: `rt:${r.routineId}`,
                  icon: IconClockOutlineRegular ? h(IconClockOutlineRegular, { size: 15 }) : h(StateDot, { state: 'warning', size: 10 }),
                  title: r.title, sub: r.cadenceDays ? tf(t, 'cadD', { n: r.cadenceDays }) : t('kd_routine_due'),
                  onClick: () => openBoardRoutine(r),
                  onContextMenu: e => rowCtx.openAt(e, 'routine', r),
                  action: rowCtx.menuBtn('routine', r),
                })))),
                btn({ variant: 'ghost', onClick: () => openBoard({ layout: 'routines', ...deskTarget }) }, t('board')),
                '', 'cos-sec-rt', filteredDue.length) : null,
              filteredSettled.length || (showSettled && !normQuery) ? h('div', { id: 'cos-sec-settled', className: 'cos-st-box', tabIndex: -1 },
                !filteredSettled.length ? h('div', { className: 'cos-flt-emp', role: 'status' }, t('noSettled'))
                  : normQuery ? h('div', { className: 'cos-cdh' }, h('div', { className: 'cos-cht' },
                    h('h2', { className: 'cos-ch' }, t('settled')), h('span', { className: 'cos-cnt' }, String(filteredSettled.length))))
                    : groupButton('settledHeader', showSettled, h(React.Fragment, null,
                      h('span', { className: 'cos-st-ic', 'aria-hidden': true },
                        showSettled && IconChevronUpOutlineRegular
                          ? h(IconChevronUpOutlineRegular, { size: 14 })
                          : (IconChevronRightOutlineRegular ? h(IconChevronRightOutlineRegular, { size: 14 }) : h(IconChevronDownOutlineRegular, { size: 14 }))),
                      h('span', { className: 'cos-st-lb' }, t('settled')),
                      h('span', { className: 'cos-cnt' }, tf(t, 'stCnt', { n: filteredSettled.length })))),
                visibleSettled.length > 0 ? h('div', { className: 'cos-pls cos-st-ls' }, visibleSettled.map(r => h('div', { key: `st:${r.taskId}:${r.sessionId}` }, pageRow({
                  navKey: `st:${r.taskId}:${r.sessionId}`,
                  icon: colorDot(r.stageColor || 'var(--dsw-alias-state-success-primary)'),
                  title: r.title,
                  sub: [r.identifier, stageLabel(t, r.stage), relTime(t, r.updatedAt)].filter(Boolean).join(' · '),
                  onClick: () => (r.sessionId ? openSession(r.sessionId, desk.id) : openBoardTask(r)),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  action: rowCtx.menuBtn('task', r),
                })))) : null,
                showSettled ? moreRows('settled', filteredSettled.length - 12) : null) : null,
              deskConsults.length > 0 ? card(t('csT'), h('div', { className: 'cos-stk-sm' },
                h('p', { className: 'cos-srh' }, t('csH')),
                deskConsults.map(c => h('div', { key: c.id, className: 'cos-sch-it cos-lp-it' },
                  h('div', { className: 'cos-sch-m' },
                    h('div', { className: 'cos-cht' },
                      h('span', { className: 'cos-sch-t' }, c.subject),
                      h(Tag, { tone: 'outline' }, tf(t, 'csFrom', { name: c.fromDeskName || c.fromDeskId }))),
                    c.replyPreview ? h('p', { className: 'cos-srh' }, c.replyPreview) : null),
                  h('div', { className: 'cos-row-ac' },
                    c.sideChatSessionId ? btn({ variant: 'outline', onClick: () => openSession(c.sideChatSessionId, desk.id) }, t('csOpen')) : null,
                    btn({ variant: 'ghost', disabled: saving, onClick: () => void archiveConsult(c.id) }, t('csArch')))))),
              null, '', 'cos-sec-consults', deskConsults.length) : null,
              deskNotes.length > 0 ? card(t('wnT'), h('div', { className: 'cos-stk-sm' },
                h('p', { className: 'cos-srh' }, t('wnH')),
                deskNotes.slice(0, 6).map(n => {
                  const previewShort = stripMarkdownPreview(n.preview, 140)
                  const previewFull = stripMarkdownPreview(n.preview, 500)
                  return h('div', { key: n.name, className: 'cos-sch-it' },
                    h('div', { className: 'cos-sch-m' },
                      h('span', { className: 'cos-sch-t' }, n.title || n.name),
                      previewShort ? h('span', { className: 'cos-srh', title: previewFull }, previewShort) : null))
                }),
                btn({ variant: 'outline', disabled: saving, onClick: () => void archiveNotesAll() }, t('wnSynth'))),
              null, '', 'cos-sec-notes', deskNotes.length) : null) : null,
            activeTab === 'fleet' ? h('section', { id: 'cos-p-fl', role: 'tabpanel', className: 'cos-stk' },
              h('div', { className: 'cos-fl-bar' },
                h('div', { className: 'cos-row-ac' },
                  btn({ variant: 'outline', className: fleetView === 'grid' ? 'cos-fl-vbtn is-a' : 'cos-fl-vbtn', 'aria-pressed': fleetView === 'grid', onClick: () => setFleetView('grid') }, t('flViewGrid')),
                  btn({ variant: 'outline', className: fleetView === 'list' ? 'cos-fl-vbtn is-a' : 'cos-fl-vbtn', 'aria-pressed': fleetView === 'list', onClick: () => setFleetView('list') }, t('flViewList')))),
              h('div', { className: fleetView === 'grid' ? 'cos-fl-grid' : 'cos-fl-list' },
                (state.fleet.length > 0 ? state.fleet : state.desks.map(v => ({
                  deskId: v.desk.id, name: v.desk.name, color: v.desk.color, scope: v.desk.scope,
                  paused: v.desk.paused, runningCount: v.buckets?.running?.length ?? 0,
                  needsYouCounts: v.needsYou?.counts ?? { total: 0 }, listeningCount: (v.subscriptions?.length ?? 0) + (v.schedules?.length ?? 0),
                  workerNotesCount: v.workerNotes?.length ?? 0, consultCount: v.consultChats?.length ?? 0,
                  executionTarget: v.desk.dispatchDefaults?.executionTarget ?? 'local_direct',
                }))).map(fl => {
                  const fullDesk = state.desks.find(v => v.desk.id === fl.deskId)?.desk ?? null
                  const nyTotal = fl.needsYouCounts?.total ?? 0
                  return h('div', { key: fl.deskId, className: `cos-fl-card${fl.paused ? ' is-ps' : ''}` },
                    h('div', { className: 'cos-fl-hd' },
                      h('div', { className: 'cos-cht' },
                        colorDot(fl.color),
                        h('span', { className: 'cos-fl-name', title: fl.name }, fl.name),
                        h(Tag, { tone: 'neutral' }, t(`sc_${fl.scope}`) || fl.scope),
                        fl.paused ? h(Tag, { tone: 'neutral' }, t('paused')) : null),
                      h(Tag, { tone: 'neutral' }, t(`ex_${fl.executionTarget}`) || fl.executionTarget)),
                    h('div', { className: 'cos-fl-stats' },
                      h(Tag, { tone: fl.runningCount > 0 ? 'info' : 'neutral' }, tf(t, 'flRun', { n: fl.runningCount })),
                      h(Tag, { tone: nyTotal > 0 ? 'warning' : 'neutral' }, tf(t, 'flNy', { n: nyTotal })),
                      h(Tag, { tone: 'neutral' }, tf(t, 'flLis', { n: fl.listeningCount })),
                      fl.workerNotesCount > 0 ? h(Tag, { tone: 'neutral' }, tf(t, 'flNotes', { n: fl.workerNotesCount })) : null,
                      fl.consultCount > 0 ? h(Tag, { tone: 'neutral' }, tf(t, 'flConsults', { n: fl.consultCount })) : null),
                    h('div', { className: 'cos-fl-ac' },
                      h('div', { className: 'cos-fl-ac-main' },
                        btn({ variant: 'outline', onClick: () => void openDeskChat(fl.deskId) }, t('flOpen')),
                        btn({ variant: 'outline', onClick: () => { setSnap({ selectedDeskId: fl.deskId }); setActiveTab('overview') } }, t('flInspect'))),
                      h('div', { className: 'cos-fl-ac-sub' },
                        fullDesk ? btn({ variant: 'ghost', disabled: saving, onClick: () => void togglePauseDesk(fullDesk) }, fl.paused ? t('resume') : t('pause')) : null,
                        btn({ variant: 'ghost', disabled: saving, onClick: () => void triggerShift(fl.deskId) }, t('shift')),
                        fullDesk ? btn({ variant: 'ghost', disabled: saving, onClick: () => void exportDeskTpl(fullDesk) }, t('flExport')) : null)))
                })),
              customTemplates.length > 0 ? card(t('tplCustomT'), h('div', { className: 'cos-stk-sm' },
                customTemplates.map(tpl => h('div', { key: tpl.id, className: 'cos-sch-it' },
                  h('div', { className: 'cos-sch-m' },
                    h('div', { className: 'cos-cht' }, colorDot(tpl.color), h('span', { className: 'cos-sch-t' }, tpl.name), h(Tag, { tone: 'outline' }, tpl.scope)),
                    tpl.description ? h('span', { className: 'cos-srh' }, tpl.description) : null),
                  btn({ variant: 'ghost', disabled: saving, onClick: () => void removeCustomTpl(tpl.id) }, t('tplDel')))))) : null) : null,
            activeTab === 'wiki' ? h('section', { id: 'cos-p-wk', role: 'tabpanel', className: 'cos-stk' },
              h('div', { className: 'cos-wk-shell' },
                h('aside', { className: 'cos-wk-nav', 'aria-label': t('wkNav') },
                  wikiFilterEmpty
                    ? h('div', { className: 'cos-flt-emp is-in', role: 'status' }, h('span', null, t('fltEmp')))
                    : h(React.Fragment, null,
                      wikiTree.hasIndex ? h('button', {
                        type: 'button',
                        className: `cos-wk-it${!wikiLintPreview && !wikiHistoryOpen && wikiPage === 'index.md' ? ' is-a' : ''}${focusedKey === 'wk:index.md' ? ' is-foc' : ''}`,
                        ...(navIdxByKey.has('wk:index.md') ? { 'data-cos-nav-idx': String(navIdxByKey.get('wk:index.md')) } : {}),
                        onClick: () => { setFocusedKey('wk:index.md'); setWikiLintPreview(''); setWikiHistoryOpen(false); setWikiUndoConflictId(''); setWikiPage('index.md') },
                      }, h('span', { className: 'cos-wk-it-l' }, t('wkIdx'))) : null,
                      wikiTree.sections.map(sec => h('div', { key: sec.key || '_root', className: 'cos-wk-grp' },
                        h('div', { className: 'cos-wk-gl' }, sec.label),
                        sec.pages.map(pg => h('button', {
                          key: pg, type: 'button', title: pg,
                          className: `cos-wk-it${!wikiLintPreview && !wikiHistoryOpen && wikiPage === pg ? ' is-a' : ''}${focusedKey === `wk:${pg}` ? ' is-foc' : ''}`,
                          ...(navIdxByKey.has(`wk:${pg}`) ? { 'data-cos-nav-idx': String(navIdxByKey.get(`wk:${pg}`)) } : {}),
                          onClick: () => { setFocusedKey(`wk:${pg}`); setWikiLintPreview(''); setWikiHistoryOpen(false); setWikiUndoConflictId(''); setWikiPage(pg) },
                        }, h('span', { className: 'cos-wk-it-l', title: wikiDisplayName(t, pg) }, wikiDisplayName(t, pg)))))))),
                h('div', { className: 'cos-wk-main' },
                  h('div', { className: 'cos-wk-hd' },
                    h('div', { className: 'cos-wk-hl' },
                      h('div', { className: 'cos-wk-mob' },
                        h(Menu, {
                          open: wikiMenuOpen, onClose: () => setWikiMenuOpen(false), portal: true, dense: true, selectedId: wikiPage,
                          anchor: btn({ variant: 'outline', className: 'cos-wk-pk', onClick: () => setWikiMenuOpen(v => !v) },
                            h('span', { className: 'cos-stxt' }, wikiDisplayName(t, wikiPage)),
                            h(IconChevronDownOutlineRegular, { size: 13 })),
                          items: wikiMenuItems,
                          onSelect: id => { setWikiMenuOpen(false); setWikiLintPreview(''); setWikiHistoryOpen(false); setWikiUndoConflictId(''); setWikiPage(id) },
                        })),
                      h('span', { className: 'cos-wk-bc', title: wikiFullPath }, wikiHistoryOpen ? t('wkHist') : (wikiLintPreview ? t('wkLt') : wikiBreadcrumb(t, wikiPage)))),
                    h('div', { className: 'cos-cda' },
                      IconCopyOutlineRegular ? wrapTip(t('wkCp'), btn({
                        variant: 'ghost', className: 'cos-ib', 'aria-label': t('wkCp'),
                        onClick: () => void copyIdText(wikiFullPath).then(ok => { if (ok) toastOk(t('wkCpd')) }),
                      }, h(IconCopyOutlineRegular, { size: 14 })), 'top') : null,
                      btn({ variant: wikiHistoryOpen ? 'primary' : 'outline', disabled: saving, onClick: toggleWikiHistory }, wikiHistoryOpen ? t('wkBk') : t('wkHist')),
                      btn({ variant: 'outline', disabled: saving, onClick: previewLint }, wikiLintPreview ? t('wkBk') : t('wkLt')))),
                  h('div', { className: 'cos-wk-bd' },
                    wikiHistoryOpen
                      ? (wikiHistoryLoading
                          ? h('p', { className: 'cos-mt' }, t('wkHistLoad'))
                          : (wikiHistory.length > 0
                              ? h('div', { className: 'cos-wk-h-ls' }, wikiHistory.map(rec => h('div', { key: rec.id, className: `cos-wk-h-it${rec.undoneBy ? ' is-un' : ''}` },
                                h('div', { className: 'cos-wk-h-top' },
                                  h('div', { className: 'cos-cht' },
                                    h(Tag, { tone: 'outline' }, rec.actor),
                                    h(Tag, { tone: rec.action === 'drift_repaired' || rec.action === 'external_drift_detected' ? 'warning' : 'neutral' }, trLookup(t, 'wkAct_', rec.action) || rec.action),
                                    h('span', { className: 'cos-mn cos-wk-h-pg', title: rec.page }, rec.page),
                                    h('span', { className: 'cos-srh' }, relTime(t, rec.ts))),
                                  h('div', { className: 'cos-cda' },
                                    rec.undoneBy
                                      ? h(Tag, { tone: 'neutral' }, t('wkUndone'))
                                      : (rec.undoable
                                          ? (wikiUndoConflictId === rec.id
                                              ? btn({ variant: 'outline', disabled: saving, onClick: () => void undoWikiRecord(rec, true) }, t('wkUndoForce'))
                                              : btn({ variant: 'outline', disabled: saving, onClick: () => void undoWikiRecord(rec, false) }, t('wkUndo')))
                                          : null))),
                                rec.summary ? h('span', { className: 'cos-srh' }, rec.summary) : null,
                                wikiUndoConflictId === rec.id ? h('span', { className: 'cos-wk-h-cf' }, t('wkUndoConf')) : null)))
                              : h('div', { className: 'cos-wk-emp' }, h('p', { className: 'cos-eh' }, t('wkHistEmp')))))
                      : (wikiLintPreview
                          ? h('pre', { className: 'cos-pre cos-wk-pre' }, wikiLintPreview)
                          : (mdText
                            ? (isComp(MarkdownText)
                              ? h('div', { className: 'cos-md' }, h(MarkdownText, { text: mdText, labels: mdLabels, variant: 'body' }))
                              : h('pre', { className: 'cos-pre cos-wk-pre' }, mdText))
                            : h('div', { className: 'cos-wk-emp' },
                              h(IconCompass, { size: 22 }),
                              h('p', { className: 'cos-et' }, t('wkEmp')),
                              h('p', { className: 'cos-eh' }, t('wkEmpH'))))))))) : null,
            activeTab === 'settings' ? h('section', { id: 'cos-p-st', role: 'tabpanel', className: 'cos-stk' },
              card(t('focT'), h('div', { className: 'cos-env-wrap' },
                h('div', { className: 'cos-env-grid' },
                  h('div', { className: 'cos-env-item' },
                    h('span', { className: 'cos-env-k' }, t('envSc')),
                    h('div', { className: 'cos-tgs' },
                      h(Tag, { tone: 'neutral' }, t(`sc_${desk.scope}`)),
                      boundProjects.map(p => h('button', { key: p.id, type: 'button', className: 'cos-ptg', onClick: () => openBoard({ projectId: p.id }) },
                        h(Tag, { tone: 'outline' }, `${p.key} · ${p.name}`))))),
                  h('div', { className: 'cos-env-item' },
                    h('span', { className: 'cos-env-k' }, t('envCwd')),
                    h('span', { className: `cos-env-v${desk.cwd ? ' cos-mn' : ''}`, title: desk.cwd || undefined }, desk.cwd ? shortPath(desk.cwd) : t('envCwdIso'))),
                  desk.skillsHint?.length > 0 ? h('div', { className: 'cos-env-item' },
                    h('span', { className: 'cos-env-k' }, t('envSk')),
                    h('div', { className: 'cos-tgs' }, desk.skillsHint.map(s => h(Tag, { key: s, tone: 'outline' }, s)))) : null),
                h('div', { className: 'cos-foc-box' },
                  h('span', { className: 'cos-env-k' }, t('fpL')),
                  h('p', { className: 'cos-fb' }, desk.focusPrompt || t('noFoc')))),
              btn({ variant: 'outline', onClick: () => setModalMode('edit') }, t('editD'))),
              card(t('modT'), h('div', { className: 'cos-srl' },
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('deskMod')), h('span', { className: 'cos-srh' }, t('deskModH'))),
                  h(ModelPicker, {
                    selection: desk.defaultModelSelection ?? null,
                    onChange: next => void updateSettings({ defaultModelSelection: next }),
                    catalog: modelCatalog,
                    defaultEmptyLabel: t('deskModDef'),
                    defaultNamedKey: 'deskModDefNamed',
                    disabled: saving,
                    align: 'end',
                    compact: true,
                    ariaLabel: t('deskMod'),
                  })),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('envMod')), h('span', { className: 'cos-srh' }, t('envModH'))),
                  h(ModelPicker, {
                    selection: desk.defaultWorkerModelSelection ?? null,
                    onChange: next => void updateSettings({ defaultWorkerModelSelection: next }),
                    catalog: modelCatalog,
                    defaultEmptyLabel: t('envModDef'),
                    defaultNamedKey: 'envModDefNamed',
                    disabled: saving,
                    align: 'end',
                    compact: true,
                    ariaLabel: t('envMod'),
                  })),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('fastMod')), h('span', { className: 'cos-srh' }, t('fastModH'))),
                  h(ModelPicker, {
                    selection: desk.fastWorkerModelSelection ?? null,
                    onChange: next => void updateSettings({ fastWorkerModelSelection: next }),
                    catalog: modelCatalog,
                    fallbackLabel: workerModelLabel,
                    defaultEmptyLabel: t('fastModDef'),
                    defaultNamedKey: 'fastModDefNamed',
                    disabled: saving,
                    align: 'end',
                    compact: true,
                    ariaLabel: t('fastMod'),
                  })),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('decMod')), h('span', { className: 'cos-srh' }, t('decModH'))),
                  h(ModelPicker, {
                    selection: desk.decisionModelSelection ?? null,
                    onChange: next => void updateSettings({ decisionModelSelection: next }),
                    catalog: modelCatalog,
                    defaultEmptyLabel: t('decModDef'),
                    defaultNamedKey: 'decModDef',
                    disabled: saving,
                    align: 'end',
                    compact: true,
                    ariaLabel: t('decMod'),
                  })))),
              card(t('dutT'), h('div', { className: 'cos-srl' },
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('dutL')), h('span', { className: 'cos-srh' }, t('dutH'))),
                  isComp(Switch)
                    ? h(Switch, { checked: !desk.paused, disabled: state.busy, label: t('dutL'), onChange: () => void togglePauseDesk(desk) })
                    : btn({ variant: 'outline', disabled: state.busy, onClick: () => void togglePauseDesk(desk) }, desk.paused ? t('resume') : t('pause'))),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('polL')), h('span', { className: 'cos-srh' }, t('polH'))),
                  h(Menu, {
                    open: policyOpen, onClose: () => setPolicyOpen(false), portal: true, dense: true, align: 'end', selectedId: desk.autoWakePolicy,
                    anchor: btn({ variant: 'outline', className: 'cos-sel', disabled: saving, 'aria-haspopup': 'menu', 'aria-expanded': policyOpen, onClick: () => setPolicyOpen(v => !v) }, h('span', { className: 'cos-stxt' }, t(`pol_${desk.autoWakePolicy}`)), h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: ['passive_plus_urgent', 'passive_only', 'active_relay'].map(p => ({ id: p, label: t(`pol_${p}`) })),
                    onSelect: id => { setPolicyOpen(false); if (id !== desk.autoWakePolicy) void updateSettings({ autoWakePolicy: id }) },
                  })),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('depL')), h('span', { className: 'cos-srh' }, t('depH'))),
                  h(Menu, {
                    open: depthOpen, onClose: () => setDepthOpen(false), portal: true, dense: true, align: 'end', selectedId: String(desk.maxDispatchDepth),
                    anchor: btn({ variant: 'outline', className: 'cos-sel is-s', disabled: saving, 'aria-haspopup': 'menu', 'aria-expanded': depthOpen, onClick: () => setDepthOpen(v => !v) }, h('span', null, String(desk.maxDispatchDepth)), h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [1, 2, 3, 4].map(n => ({ id: String(n), label: String(n) })),
                    onSelect: id => { setDepthOpen(false); const d = Number(id); if (d !== desk.maxDispatchDepth) void updateSettings({ maxDispatchDepth: d }) },
                  })),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('watchDefL')), h('span', { className: 'cos-srh' }, t('watchDefH'))),
                  isComp(Switch)
                    ? h(Switch, { checked: notifyOnFinish, disabled: saving, label: t('watchDefL'), onChange: checked => void setNotifyOnFinish(checked) })
                    : btn({ variant: 'outline', disabled: saving, onClick: () => void setNotifyOnFinish(!notifyOnFinish) }, t(notifyOnFinish ? 'schOn' : 'schOff'))),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('wtDefL')), h('span', { className: 'cos-srh' }, t('wtDefH'))),
                  isComp(Switch)
                    ? h(Switch, {
                        checked: desk.dispatchDefaults?.useWorktree === true,
                        disabled: saving,
                        label: t('wtDefL'),
                        onChange: checked => void updateSettings({ dispatchDefaults: { useWorktree: Boolean(checked) } }),
                      })
                    : btn({
                        variant: 'outline',
                        disabled: saving,
                        onClick: () => void updateSettings({ dispatchDefaults: { useWorktree: !(desk.dispatchDefaults?.useWorktree === true) } }),
                      }, desk.dispatchDefaults?.useWorktree === true ? t('schOn') : t('schOff'))),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' },
                    h('span', { className: 'cos-srlb' }, t('asL')),
                    h('span', { className: 'cos-srh' }, t('asH')),
                    deskAutoShift.enabled ? h('span', { className: 'cos-srh' }, [
                      tf(t, 'asProg', { n: deskAutoShift.loopRunsSinceShift ?? 0 }),
                      (() => {
                        if (!deskAutoShift.lastAutoShiftAt) return ''
                        const d = new Date(deskAutoShift.lastAutoShiftAt)
                        return Number.isFinite(d.getTime()) ? tf(t, 'asLast', { time: formatIsoShort(d.toISOString()) }) : ''
                      })(),
                    ].filter(Boolean).join(' · ')) : null),
                  isComp(Switch)
                    ? h(Switch, {
                        checked: deskAutoShift.enabled === true,
                        disabled: saving,
                        label: t('asL'),
                        onChange: checked => void updateSettings({
                          autoShift: {
                            enabled: Boolean(checked),
                            ...(checked && deskAutoShift.maxLoopRuns === null && deskAutoShift.maxSessionEvents === null ? { maxLoopRuns: 10, maxSessionEvents: 400 } : {}),
                          },
                        }),
                      })
                    : btn({
                        variant: 'outline',
                        disabled: saving,
                        onClick: () => void updateSettings({ autoShift: { enabled: !deskAutoShift.enabled } }),
                      }, deskAutoShift.enabled ? t('schOn') : t('schOff'))),
                deskAutoShift.enabled ? h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('asRuns'))),
                  h(Menu, {
                    open: asRunsOpen,
                    onClose: () => setAsRunsOpen(false),
                    portal: true,
                    dense: true,
                    align: 'end',
                    selectedId: deskAutoShift.maxLoopRuns === null ? '__off__' : String(deskAutoShift.maxLoopRuns),
                    anchor: btn({ variant: 'outline', className: 'cos-sel is-s', disabled: saving, 'aria-haspopup': 'menu', 'aria-expanded': asRunsOpen, onClick: () => setAsRunsOpen(v => !v) },
                      h('span', null, deskAutoShift.maxLoopRuns === null ? t('asOff') : String(deskAutoShift.maxLoopRuns)),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [{ id: '__off__', label: t('asOff') }, ...LOOP_SHIFT_RUN_OPTS.map(n => ({ id: String(n), label: String(n) }))],
                    onSelect: id => { setAsRunsOpen(false); void updateSettings({ autoShift: { maxLoopRuns: id === '__off__' ? null : Number(id) } }) },
                  })) : null,
                deskAutoShift.enabled ? h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('asEv'))),
                  h(Menu, {
                    open: asEvOpen,
                    onClose: () => setAsEvOpen(false),
                    portal: true,
                    dense: true,
                    align: 'end',
                    selectedId: deskAutoShift.maxSessionEvents === null ? '__off__' : String(deskAutoShift.maxSessionEvents),
                    anchor: btn({ variant: 'outline', className: 'cos-sel is-s', disabled: saving, 'aria-haspopup': 'menu', 'aria-expanded': asEvOpen, onClick: () => setAsEvOpen(v => !v) },
                      h('span', null, deskAutoShift.maxSessionEvents === null ? t('asOff') : String(deskAutoShift.maxSessionEvents)),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [{ id: '__off__', label: t('asOff') }, ...LOOP_SHIFT_EV_OPTS.map(n => ({ id: String(n), label: String(n) }))],
                    onSelect: id => { setAsEvOpen(false); void updateSettings({ autoShift: { maxSessionEvents: id === '__off__' ? null : Number(id) } }) },
                  })) : null,
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' },
                    h('div', { className: 'cos-cht' },
                      h('span', { className: 'cos-srlb' }, t('schL')),
                      h(Tag, { tone: desk.nightlyTidyUp?.enabled ? 'success' : 'neutral' }, desk.nightlyTidyUp?.enabled ? t('schOn') : t('schOff'))),
                    h('span', { className: 'cos-srh' }, tf(t, 'schH', { when: cronHuman, cron: cronRaw }))),
                  h('div', { className: 'cos-cda' },
                    btn({ variant: 'outline', disabled: saving, onClick: () => void registerSchedule('register_wiki_lint') }, t('rLint')),
                    btn({ variant: 'outline', disabled: saving, onClick: () => void registerSchedule('register_patrol') }, t('rPat')))),
                nonLoopSchedules.length > 0 ? h('div', { className: 'cos-sch-ls' }, nonLoopSchedules.map(sc => {
                  const timing = sc.timing
                  const subParts = [
                    sc.lastDelivery?.deliveredAt ? tf(t, 'schDelivered', { time: formatIsoShort(sc.lastDelivery.deliveredAt) }) : '',
                    sc.nextRunAt ? tf(t, 'schNext', { time: formatIsoShort(sc.nextRunAt) }) : '',
                    timing?.expression ? formatCronHuman(t, tf, timing.expression) : '',
                    timing?.timeZone,
                  ].filter(Boolean)
                  return h('div', { key: sc.id, className: 'cos-sch-it' },
                    h('div', { className: 'cos-sch-m' },
                      h('div', { className: 'cos-cht' },
                        h('span', { className: 'cos-sch-t' }, scheduleName(sc)),
                        h(Tag, { tone: sc.active ? 'success' : 'neutral' }, sc.executionActive ? t('schRunning') : sc.active ? t('schActive') : t('schPaused'))),
                      subParts.length > 0 ? h('span', { className: 'cos-srh' }, subParts.join(' · ')) : null),
                    btn({ variant: 'outline', disabled: saving, onClick: () => void toggleSchedule(sc) }, sc.active ? t('schPause') : t('schResume')))
                })) : null)),
              card(
                h('div', { className: 'cos-cdhc' },
                  h('div', { className: 'cos-cht' },
                    h('h2', { className: 'cos-ch' }, t('lpT')),
                    deskLoops.length > 0 ? h('span', { className: 'cos-cnt' }, String(deskLoops.length)) : null),
                  h('p', { className: 'cos-cs' }, t('lpH'))),
                deskLoops.length > 0
                  ? h('div', { className: 'cos-lp-ls', 'data-cos-loops-list': desk.id }, deskLoops.map(lp => {
                      const cronTxt = lp.cron ? formatCronHuman(t, tf, lp.cron) : ''
                      const runTxt = lp.autoShiftAfterRuns
                        ? tf(t, 'lpRunsLim', { n: lp.runCountSinceShift ?? 0, max: lp.autoShiftAfterRuns })
                        : tf(t, 'lpRuns', { n: lp.runCountSinceShift ?? 0 })
                      const subParts = [
                        lp.lastRunAt ? tf(t, 'schLast', { time: formatIsoShort(lp.lastRunAt) }) : '',
                        trLookup(t, 'lpOutcome_', lp.lastRunOutcome),
                        cronTxt,
                        lp.timeZone,
                        lp.nextRunAt ? tf(t, 'schNext', { time: formatIsoShort(lp.nextRunAt) }) : '',
                        runTxt,
                        lp.mode === 'autonomy_l2' && lp.allowedProjects?.length ? (lp.projectNames?.length === lp.allowedProjects.length ? lp.projectNames : lp.allowedProjects.map(projectLabel)).join(', ') : '',
                      ].filter(Boolean)
                      return h('div', { key: lp.id, className: 'cos-sch-it cos-lp-it', 'data-cos-loop-id': lp.id },
                        h('div', { className: 'cos-sch-m' },
                          h('div', { className: 'cos-cht' },
                            h('span', { className: 'cos-sch-t' }, loopName(lp)),
                            h(Tag, { tone: lp.enabled ? 'success' : 'neutral' }, lp.enabled ? t('schActive') : t('schPaused')),
                            h(Tag, { tone: lp.mode === 'autonomy_l2' ? 'warning' : 'outline', 'data-cos-loop-mode': lp.mode }, lp.mode === 'autonomy_l2' ? t('lpModeL2') : t('lpModeReport')),
                            lp.orphaned ? h(Tag, { tone: 'danger' }, t('lpOrphan')) : null),
                          subParts.length > 0 ? h('span', { className: 'cos-srh' }, subParts.join(' · ')) : null),
                        h('div', { className: 'cos-cda' },
                          btn({ variant: 'ghost', disabled: saving, onClick: () => openLoopPlaybook(lp) }, t('lpPbOpen')),
                          lp.scheduleId && lp.enabled ? btn({ variant: 'ghost', disabled: saving, onClick: () => void runLoopNow(lp) }, t('lpRunNow')) : null,
                          btn({ variant: 'outline', disabled: saving, onClick: () => setLoopModal({ mode: 'edit', loop: lp }) }, t('lpEdit')),
                          btn({ variant: 'outline', disabled: saving, onClick: () => void toggleLoop(lp) }, lp.enabled ? t('schPause') : t('schResume'))))
                    }))
                  : h('p', { className: 'cos-mt' }, t('lpEmp')),
                btn({ variant: 'outline', disabled: saving, 'data-cos-new-loop': '', onClick: () => setLoopModal({ mode: 'create', loop: null }) }, h(IconPlusOutlineRegular, { size: 14 }), t('lpNew')),
                '',
                'cos-sec-loops',
              ),
              card(t('subT'), h('div', { className: 'cos-stk-sm' },
                h('p', { className: 'cos-srh' }, t('subH')),
                h('div', { className: 'cos-sr', 'data-cos-webhook-gate': webhookEnabled ? 'on' : 'off' },
                  h('div', { className: 'cos-src' },
                    h('div', { className: 'cos-cht' },
                      h('span', { className: 'cos-srlb' }, t('whGateL')),
                      h(Tag, { tone: webhookEnabled ? 'success' : 'neutral' }, t(webhookEnabled ? 'whGateOn' : 'whGateOff'))),
                    h('span', { className: 'cos-srh' }, t('whGateH'))),
                  isComp(Switch)
                    ? h(Switch, {
                        checked: webhookEnabled,
                        disabled: saving,
                        label: t('whGateL'),
                        onChange: c => void toggleWebhookEnabled(Boolean(c)),
                      })
                    : btn({ variant: 'outline', disabled: saving, onClick: () => void toggleWebhookEnabled(!webhookEnabled) }, t(webhookEnabled ? 'whGateOn' : 'whGateOff'))),
                createdWebhook ? h('div', { className: 'cos-wh-box', 'data-cos-webhook-secret-once': '' },
                  h('span', { className: 'cos-srh' }, t('subWhHint')),
                  h('code', { className: 'cos-wh-code' }, `${window.location.origin}${createdWebhook.path}`),
                  h('code', { className: 'cos-wh-code' }, createdWebhook.secret),
                  h('span', { className: 'cos-srh' }, t('subWhSigHelp')),
                  h('div', { className: 'cos-row-ac' },
                    btn({
                      variant: 'outline',
                      onClick: () => {
                        void writeClipboard?.(`${window.location.origin}${createdWebhook.path}`)
                        toastOk(t('subWhCopiedUrl'))
                      },
                    }, t('subWhCopy')),
                    btn({
                      variant: 'outline',
                      onClick: () => {
                        void writeClipboard?.(createdWebhook.secret)
                        toastOk(t('subWhCopiedSecret'))
                      },
                    }, t('subWhCopySecret')),
                    btn({
                      variant: 'ghost',
                      onClick: () => setCreatedWebhook(null),
                    }, t('subWhDismiss')))) : null,
                deskSubs.length > 0 ? h('div', { className: 'cos-lp-ls' }, deskSubs.map(sub =>
                  h('div', { key: sub.id, className: 'cos-sch-it cos-lp-it' },
                    h('div', { className: 'cos-sch-m' },
                      h('div', { className: 'cos-cht' },
                        h('span', { className: 'cos-sch-t' }, sub.name),
                        h(Tag, { tone: sub.status === 'active' ? 'success' : (sub.status === 'pending_approval' ? 'warning' : 'neutral') }, sub.status === 'pending_approval' ? t('subPending') : (sub.status === 'active' ? t('schActive') : t('schPaused'))),
                        h(Tag, { tone: 'outline' }, sub.source),
                        sub.source === 'webhook' && !sub.hasWebhookSecret ? h(Tag, { tone: 'warning' }, t('subWhNoSecret')) : null),
                      h('span', { className: 'cos-srh' }, [sub.scopeLabel, sub.action, tf(t, 'subHits', { n: sub.triggerCount ?? 0 })].filter(Boolean).join(' · '))),
                    h('div', { className: 'cos-row-ac' },
                      sub.status === 'pending_approval'
                        ? btn({ variant: 'primary', disabled: saving, onClick: () => void runSubAction('resume', { subscriptionId: sub.id }) }, t('subApprove'))
                        : btn({ variant: 'outline', disabled: saving, onClick: () => void runSubAction(sub.status === 'active' ? 'pause' : 'resume', { subscriptionId: sub.id }) }, sub.status === 'active' ? t('schPause') : t('schResume')),
                      sub.source === 'webhook'
                        ? btn({ variant: 'outline', disabled: saving, onClick: () => void runSubAction('rotate_secret', { subscriptionId: sub.id }) }, t('subWhRotate'))
                        : null,
                      sub.status === 'active'
                        ? btn({ variant: 'ghost', disabled: saving, onClick: () => void runSubAction('test_trigger', { subscriptionId: sub.id }) }, t('subTest'))
                        : null,
                      btn({ variant: 'ghost', disabled: saving, onClick: () => void runSubAction('remove', { subscriptionId: sub.id }) }, t('subRemove'))))))
                  : h('p', { className: 'cos-mt' }, t('subEmp')),
                subFormOpen ? h('div', { className: 'cos-lp-l2' },
                  h('div', { className: 'cos-fd' },
                    h('span', { className: 'cos-lb' }, t('subName')),
                    h(Input, { value: subName, placeholder: t('subNameP'), onChange: e => setSubName(e.target.value) })),
                  h('div', { className: 'cos-fr' },
                    h('div', { className: 'cos-fd cos-gw' },
                      h('span', { className: 'cos-lb' }, t('subSrc')),
                      h(Menu, {
                        open: subSourceOpen, onClose: () => setSubSourceOpen(false), portal: true, dense: true, selectedId: subSource,
                        anchor: btn({ variant: 'outline', className: 'cos-sel', onClick: () => setSubSourceOpen(v => !v) }, h('span', null, subSource), h(IconChevronDownOutlineRegular, { size: 13 })),
                        items: ['github_pr', 'github_ci', 'github_issue', 'webhook', 'router_event', 'paseo_trigger'].map(src => ({ id: src, label: src })),
                        onSelect: id => { setSubSourceOpen(false); setSubSource(id) },
                      })),
                    h('div', { className: 'cos-fd cos-gw' },
                      h('span', { className: 'cos-lb' }, t('subAct')),
                      h(Menu, {
                        open: subActionOpen, onClose: () => setSubActionOpen(false), portal: true, dense: true, selectedId: subAction,
                        anchor: btn({ variant: 'outline', className: 'cos-sel', onClick: () => setSubActionOpen(v => !v) }, h('span', null, subAction), h(IconChevronDownOutlineRegular, { size: 13 })),
                        items: ['notify_desk', 'wake_once', 'create_task'].map(ac => ({ id: ac, label: ac })),
                        onSelect: id => { setSubActionOpen(false); setSubAction(id) },
                      }))),
                  h('div', { className: 'cos-fr' },
                    h('div', { className: 'cos-fd cos-gw' },
                      h('span', { className: 'cos-lb' }, t('subRepo')),
                      h(Input, { value: subRepo, placeholder: t('subRepoP'), onChange: e => setSubRepo(e.target.value) })),
                    h('div', { className: 'cos-fd cos-gw' },
                      h('span', { className: 'cos-lb' }, t('subBranch')),
                      h(Input, { value: subBranch, placeholder: 'main', onChange: e => setSubBranch(e.target.value) }))),
                  h('div', { className: 'cos-fd' },
                    h('span', { className: 'cos-lb' }, t('subInstr')),
                    h(Input, { value: subInstr, placeholder: t('subInstrP'), onChange: e => setSubInstr(e.target.value) })),
                  h('div', { className: 'cos-row-ac' },
                    btn({
                      variant: 'primary',
                      disabled: saving || !subName.trim(),
                      onClick: async () => {
                        await runSubAction('create', {
                          name: subName.trim(),
                          source: subSource,
                          deliveryAction: subAction,
                          filter: {
                            ...(subRepo.trim() ? { repo: subRepo.trim() } : {}),
                            ...(subBranch.trim() ? { branch: subBranch.trim() } : {}),
                          },
                          instruction: subInstr.trim(),
                        })
                        setSubName('')
                        setSubRepo('')
                        setSubBranch('')
                        setSubInstr('')
                        setSubFormOpen(false)
                      },
                    }, t('subAdd')),
                    btn({ variant: 'outline', onClick: () => setSubFormOpen(false) }, t('subCancel'))))
                  : btn({ variant: 'outline', disabled: saving, onClick: () => setSubFormOpen(true) }, h(IconPlusOutlineRegular, { size: 14 }), t('subNew')),
                h('div', { className: 'cos-wh-audit', 'data-cos-webhook-audit': '' },
                  h('div', { className: 'cos-wh-aud-hd' },
                    h('div', { className: 'cos-cht' },
                      h('span', { className: 'cos-srlb' }, t('whAuditT')),
                      webhookAudit.length > 0 ? h('span', { className: 'cos-cnt' }, String(webhookAudit.length)) : null),
                    btn({ variant: 'ghost', disabled: webhookAuditLoading, onClick: () => void loadWebhookAudit() }, t('whAuditRefresh'))),
                  webhookAuditError
                    ? h('p', { className: 'cos-mt', role: 'alert' }, webhookAuditError)
                    : null,
                  webhookAuditLoading && webhookAudit.length === 0
                    ? h('p', { className: 'cos-mt' }, t('whAuditLoading'))
                    : webhookAudit.length > 0
                      ? h('div', { className: 'cos-wh-aud-ls' }, webhookAudit.slice(0, 25).map(ev => {
                          const tone = ev.outcome === 'accepted' ? 'success' : (ev.outcome === 'ignored' ? 'neutral' : 'danger')
                          const target = [ev.deskId, ev.subscriptionId].filter(Boolean).join('/')
                          const meta = [
                            `HTTP ${ev.httpStatus}`,
                            ev.reason,
                            ev.signatureScheme && ev.signatureScheme !== 'none' ? ev.signatureScheme : '',
                            target,
                            `${ev.bodyBytes ?? 0} B`,
                            ev.remoteSummary,
                            ev.uaSummary && ev.uaSummary !== 'unknown' ? ev.uaSummary : '',
                          ].filter(Boolean).join(' · ')
                          return h('div', { key: ev.id, className: 'cos-wh-aud-it' },
                            h('div', { className: 'cos-wh-aud-top' },
                              h('div', { className: 'cos-cht' },
                                h(Tag, { tone }, trLookup(t, 'whOut_', ev.outcome) || ev.outcome),
                                h('span', { className: 'cos-wh-aud-m' }, `${ev.method} ${ev.path}`)),
                              h('span', { className: 'cos-srh' }, relTime(t, ev.timestamp))),
                            h('span', { className: 'cos-srh cos-wh-aud-meta' }, meta))
                        }))
                      : h('p', { className: 'cos-mt' }, t('whAuditEmp')))),
              null, '', 'cos-sec-subs', deskSubs.length),
              card(t('prwT'), h('div', { className: 'cos-stk-sm' },
                h('p', { className: 'cos-cs' }, t('prwH')),
                !ghBridgeAvail ? h('p', { className: 'cos-mt' }, t('prwUnavail')) : null,
                deskPrWatches.length > 0
                  ? h('div', { className: 'cos-lp-ls' }, deskPrWatches.map(w => {
                      const isPaused = w.state === 'paused_human_takeover' || w.state === 'paused_circuit_open' || w.state === 'paused_manual'
                      const isActive = w.state === 'watching' || w.state === 'healing'
                      const stTone = w.state === 'settled_merged'
                        ? 'success'
                        : (w.state === 'paused_circuit_open' || w.state === 'paused_human_takeover'
                            ? 'warning'
                            : (w.state === 'healing' ? 'accent' : 'neutral'))
                      const metaParts = [
                        w.lastKnownHeadSha ? w.lastKnownHeadSha.slice(0, 7) : '',
                        w.checksStatus ? `CI: ${w.checksStatus}` : '',
                        tf(t, 'prwRounds', { cur: w.consecutiveAutoFixes ?? 0, cap: w.maxAutoFixes ?? 3 }),
                        w.droppedBotCommentsCount > 0 ? tf(t, 'prwDroppedBots', { n: w.droppedBotCommentsCount }) : '',
                        w.healEngine ? `engine: ${w.healEngine}` : '',
                      ].filter(Boolean).join(' · ')
                      return h('div', { key: w.id, className: 'cos-lp-it' },
                        h('div', { className: 'cos-sch-it' },
                          h('div', { className: 'cos-sch-m' },
                            h('div', { className: 'cos-cht' },
                              h('span', { className: 'cos-sch-t' }, `${w.repo}#${w.number}${w.title ? ` · ${w.title}` : ''}`),
                              h(Tag, { tone: stTone }, trLookup(t, 'prwSt_', w.state) || w.state)),
                            metaParts ? h('span', { className: 'cos-srh' }, metaParts) : null),
                          h('div', { className: 'cos-row-ac' },
                            h(Menu, {
                              open: prwRowMenuId === w.id,
                              onClose: () => setPrwRowMenuId(''),
                              portal: true,
                              dense: true,
                              selectedId: w.autoHealMode,
                              anchor: btn({ variant: 'outline', className: 'cos-sel', disabled: saving, onClick: () => setPrwRowMenuId(cur => (cur === w.id ? '' : w.id)) },
                                h('span', { className: 'cos-stxt' }, trLookup(t, 'prwMode_', w.autoHealMode) || w.autoHealMode),
                                h(IconChevronDownOutlineRegular, { size: 13 })),
                              items: ['report_only', 'stage_only', 'push_pr_branch'].map(m => ({ id: m, label: trLookup(t, 'prwMode_', m) || m })),
                              onSelect: id => {
                                setPrwRowMenuId('')
                                if (id !== w.autoHealMode) void runPrWatchAction('set_heal_mode', { watchId: w.id, autoHealMode: id })
                              },
                            }),
                            isActive
                              ? btn({ variant: 'outline', disabled: saving, onClick: () => void runPrWatchAction('pause', { watchId: w.id }) }, t('schPause'))
                              : (isPaused && ghBridgeAvail
                                  ? btn({ variant: 'primary', disabled: saving, onClick: () => void runPrWatchAction('resume', { watchId: w.id }) }, t('schResume'))
                                  : null),
                            isActive && ghBridgeAvail
                              ? btn({ variant: 'ghost', disabled: saving, onClick: () => void runPrWatchAction('poll_now', { watchId: w.id }) }, t('prwPollNow'))
                              : null,
                            btn({ variant: 'ghost', disabled: saving, onClick: () => void runPrWatchAction('unwatch', { watchId: w.id }) }, t('prwUnwatch')))))
                    }))
                  : h('p', { className: 'cos-mt' }, t('prwEmp')),
                ghBridgeAvail
                  ? (prwFormOpen
                      ? h('div', { className: 'cos-lp-l2' },
                          h('div', { className: 'cos-fd' },
                            h('span', { className: 'cos-lb' }, t('prwTarget')),
                            h(Input, { value: prwTarget, placeholder: t('prwTargetP'), onChange: e => setPrwTarget(e.target.value) })),
                          h('div', { className: 'cos-fr' },
                            h('div', { className: 'cos-fd cos-gw' },
                              h('span', { className: 'cos-lb' }, t('prwMode')),
                              h(Menu, {
                                open: prwModeOpen,
                                onClose: () => setPrwModeOpen(false),
                                portal: true,
                                dense: true,
                                selectedId: prwMode,
                                anchor: btn({ variant: 'outline', className: 'cos-sel', onClick: () => setPrwModeOpen(v => !v) },
                                  h('span', { className: 'cos-stxt' }, trLookup(t, 'prwMode_', prwMode) || prwMode),
                                  h(IconChevronDownOutlineRegular, { size: 13 })),
                                items: ['report_only', 'stage_only', 'push_pr_branch'].map(m => ({ id: m, label: trLookup(t, 'prwMode_', m) || m })),
                                onSelect: id => { setPrwModeOpen(false); setPrwMode(id) },
                              })),
                            acpAvailable && acpProviders.length > 0
                              ? h('div', { className: 'cos-fd cos-gw' },
                                  h('span', { className: 'cos-lb' }, t('prwEngine')),
                                  h(Menu, {
                                    open: prwEngineOpen,
                                    onClose: () => setPrwEngineOpen(false),
                                    portal: true,
                                    dense: true,
                                    selectedId: prwEngine,
                                    anchor: btn({ variant: 'outline', className: 'cos-sel', onClick: () => setPrwEngineOpen(v => !v) },
                                      h('span', { className: 'cos-stxt' }, prwEngine === '__default__' ? t('prwEngineDef') : (acpProviders.find(p => p.id === prwEngine)?.label || prwEngine)),
                                      h(IconChevronDownOutlineRegular, { size: 13 })),
                                    items: [
                                      { id: '__default__', label: t('prwEngineDef') },
                                      { id: 'dsh', label: t('acpEngDsh') },
                                      ...acpProviders.map(p => ({ id: p.id, label: p.label || p.id })),
                                    ],
                                    onSelect: id => { setPrwEngineOpen(false); setPrwEngine(id) },
                                  }))
                              : null),
                          h('div', { className: 'cos-row-ac' },
                            btn({
                              variant: 'primary',
                              disabled: saving || !prwTarget.trim(),
                              onClick: async () => {
                                const raw = prwTarget.trim()
                                const isUrl = /^https?:\/\//i.test(raw)
                                await runPrWatchAction('watch', {
                                  ...(isUrl ? { url: raw } : { repo: raw }),
                                  autoHealMode: prwMode,
                                  ...(prwEngine !== '__default__' ? { healEngine: prwEngine } : {}),
                                })
                                setPrwTarget('')
                                setPrwMode('report_only')
                                setPrwEngine('__default__')
                                setPrwFormOpen(false)
                              },
                            }, t('prwAdd')),
                            btn({ variant: 'outline', onClick: () => setPrwFormOpen(false) }, t('subCancel'))))
                      : btn({ variant: 'outline', disabled: saving, onClick: () => setPrwFormOpen(true) }, h(IconPlusOutlineRegular, { size: 14 }), t('prwNew')))
                  : null,
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('ghAccL')), h('span', { className: 'cos-srh' }, t('ghAccH'))),
                  h('div', { className: 'cos-row-ac' },
                    h(Input, {
                      value: ghAccDraft,
                      placeholder: t('ghAccP'),
                      disabled: saving,
                      onChange: e => setGhAccDraft(e.target.value),
                    }),
                    btn({
                      variant: 'outline',
                      disabled: saving || ghAccDraft.trim() === (desk.githubExpectedAccount || ''),
                      onClick: () => void updateSettings({ githubExpectedAccount: ghAccDraft.trim() || null }),
                    }, t('ghAccSave'))))),
              null, '', 'cos-sec-prw', deskPrWatches.length),
              card(t('exT'), h('div', { className: 'cos-srl' },
                acpAvailable && acpProviders.length > 0 ? h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('acpEngT')), h('span', { className: 'cos-srh' }, t('acpEngH'))),
                  h(Menu, {
                    open: acpEngineOpen,
                    onClose: () => setAcpEngineOpen(false),
                    portal: true,
                    dense: true,
                    align: 'end',
                    selectedId: curDefaultEngineId,
                    anchor: btn({ variant: 'outline', className: 'cos-sel', disabled: saving, onClick: () => setAcpEngineOpen(v => !v) },
                      h('span', { className: 'cos-stxt' }, curAcpProvider ? (curAcpProvider.label || curAcpProvider.id) : t('acpEngDsh')),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [
                      { id: 'dsh', label: t('acpEngDsh') },
                      ...acpProviders.map(p => ({ id: p.id, label: p.label || p.id })),
                    ],
                    onSelect: id => {
                      setAcpEngineOpen(false)
                      void updateSettings({
                        dispatchDefaults: {
                          ...desk.dispatchDefaults,
                          defaultEngine: id === 'dsh' ? null : id,
                          defaultAcpModeId: null,
                        },
                      })
                    },
                  })) : null,
                acpAvailable && curAcpProvider && curAcpModes.length > 0 ? h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('acpModeL')), h('span', { className: 'cos-srh' }, t('acpModeH'))),
                  h(Menu, {
                    open: acpModeOpen,
                    onClose: () => setAcpModeOpen(false),
                    portal: true,
                    dense: true,
                    align: 'end',
                    selectedId: curAcpModeId,
                    anchor: btn({ variant: 'outline', className: 'cos-sel', disabled: saving, onClick: () => setAcpModeOpen(v => !v) },
                      h('span', { className: 'cos-stxt' }, curAcpModeId === '__auto__'
                        ? t('acpModeAuto')
                        : (curAcpModes.find(m => m.id === curAcpModeId)?.name || curAcpModeId)),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [
                      { id: '__auto__', label: t('acpModeAuto') },
                      ...curAcpModes.map(m => ({ id: m.id, label: m.name || m.id })),
                    ],
                    onSelect: id => {
                      setAcpModeOpen(false)
                      void updateSettings({
                        dispatchDefaults: {
                          ...desk.dispatchDefaults,
                          defaultAcpModeId: id === '__auto__' ? null : id,
                        },
                      })
                    },
                  })) : null,
                acpAvailable && curAcpProvider ? h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('acpFbL')), h('span', { className: 'cos-srh' }, t('acpFbH'))),
                  h(Menu, {
                    open: acpFallbackOpen,
                    onClose: () => setAcpFallbackOpen(false),
                    portal: true,
                    dense: true,
                    align: 'end',
                    selectedId: curAcpFallback,
                    anchor: btn({ variant: 'outline', className: 'cos-sel', disabled: saving, onClick: () => setAcpFallbackOpen(v => !v) },
                      h('span', { className: 'cos-stxt' }, curAcpFallback === 'fallback_default' ? t('acpFbFallback') : t('acpFbReject')),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [
                      { id: 'reject', label: t('acpFbReject') },
                      { id: 'fallback_default', label: t('acpFbFallback') },
                    ],
                    onSelect: id => {
                      setAcpFallbackOpen(false)
                      void updateSettings({
                        dispatchDefaults: {
                          ...desk.dispatchDefaults,
                          acpFallbackPolicy: id,
                        },
                      })
                    },
                  })) : null,
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('exT')), h('span', { className: 'cos-srh' }, t('exH'))),
                  h(Menu, {
                    open: execTargetOpen,
                    onClose: () => setExecTargetOpen(false),
                    portal: true,
                    dense: true,
                    align: 'end',
                    selectedId: curExecTarget,
                    anchor: btn({ variant: 'outline', className: 'cos-sel', disabled: saving, onClick: () => setExecTargetOpen(v => !v) },
                      h('span', null, t(`ex_${curExecTarget}`) || curExecTarget),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: ['local_worktree', 'local_direct', 'compute_cloud', 'herdr_ssh'].map(id => {
                      const info = execTargets.find(et => et.id === id)
                      const suffix = info && !info.available ? ` (${t('exUnavail')})` : ''
                      return { id, label: `${t(`ex_${id}`) || id}${suffix}` }
                    }),
                    onSelect: id => {
                      setExecTargetOpen(false)
                      void updateSettings({
                        dispatchDefaults: {
                          ...desk.dispatchDefaults,
                          executionTarget: id,
                          useWorktree: id === 'local_worktree' ? true : (id === 'local_direct' ? false : desk.dispatchDefaults?.useWorktree === true),
                        },
                      })
                    },
                  })),
                (curExecTarget === 'compute_cloud' || curExecTarget === 'herdr_ssh') ? h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('exHost'))),
                  h(Menu, {
                    open: execHostOpen,
                    onClose: () => setExecHostOpen(false),
                    portal: true,
                    dense: true,
                    align: 'end',
                    selectedId: desk.dispatchDefaults?.targetHost || '__auto__',
                    anchor: btn({ variant: 'outline', className: 'cos-sel', disabled: saving, onClick: () => setExecHostOpen(v => !v) },
                      h('span', null, desk.dispatchDefaults?.targetHost || t('exAuto')),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [{ id: '__auto__', label: t('exAuto') }, ...curExecHosts.map(hItem => ({ id: hItem.id, label: hItem.label || hItem.id }))],
                    onSelect: id => {
                      setExecHostOpen(false)
                      void updateSettings({
                        dispatchDefaults: {
                          ...desk.dispatchDefaults,
                          targetHost: id === '__auto__' ? null : id,
                        },
                      })
                    },
                  })) : null,
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('flExport'))),
                  btn({ variant: 'outline', disabled: saving, onClick: () => void exportDeskTpl(desk) }, t('flExport')))),
              null, '', 'cos-sec-exec'),
              desk.historySessionIds.length > 0 ? card(t('hist'),
                h('div', { className: 'cos-pls' }, desk.historySessionIds.slice(0, 8).map((sid, idx) => h('div', { key: sid }, pageRow({
                  navKey: `hs:${sid}`,
                  icon: h(IconShift, { size: 14 }),
                  title: [desk.name, idx === 0 ? t('shLat') : tf(t, 'shOld', { n: idx + 1 })].join(' · '),
                  sub: desk.historyShiftAt?.[sid] ? tf(t, 'shAt', { time: formatIsoShort(desk.historyShiftAt[sid]) }) : t('shUnknown'),
                  onClick: () => openSession(sid, desk.id),
                  action: IconRightUpOutlineRegular ? h('span', { className: 'cos-go-ic', 'aria-hidden': true }, h(IconRightUpOutlineRegular, { size: 14 })) : null,
                })))), null, '', 'cos-sec-hist', desk.historySessionIds.length) : null) : null),
          modalMode ? h(DeskEditorModal, { mode: modalMode, desk: modalMode === 'edit' ? desk : null, state, catalog: modelCatalog, onClose: () => setModalMode(null), onSaved: nextId => { if (nextId) setSnap({ selectedDeskId: nextId }) } }) : null,
          loopModal ? h(LoopEditorModal, { desk, loop: loopModal.mode === 'edit' ? loopModal.loop : null, projects: state.allBoardProjects, onClose: () => setLoopModal(null) }) : null,
          rowCtx.overlay)
      }
    }

    return { createDeskMainPage }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': {
        text: () => `.cos-pg,.cos-md-dlg{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--b3:var(--dsw-alias-border-l3);--bg0:var(--dsw-alias-bg-base);--bg1:var(--dsw-alias-bg-layer-1);--bg2:var(--dsw-alias-bg-layer-2);--cf:var(--dsw-alias-card-fill);--hv:var(--dsw-alias-interactive-bg-hover);--act:var(--dsw-specific-sidebar-nav-item-active,var(--dsw-alias-interactive-bg-active));--pr:var(--dsw-alias-state-business-primary);--ok:color-mix(in srgb,var(--dsw-alias-state-success-primary) 62%,var(--dsw-alias-label-primary));--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--rx:var(--dsw-radius-xs,4px);--rs:var(--dsw-radius-sm,8px);--rm:var(--dsw-radius-md,12px);--rl:var(--dsw-radius-lg,16px);--rg:var(--dsw-focus-ring-color,var(--pr))}.cos-tc,.cos-kv,.cos-cnt,.cos-pr-s,.cos-env-v,.cos-wk-bc,.cos-mval,.cos-srh{font-variant-numeric:tabular-nums}.cos-pr-i,.cos-pr-btn,.cos-st-ic,.cos-ec-ic,.cos-go-ic,.cos-flt-clr{display:inline-flex;align-items:center;justify-content:center}.cos-dtab,.cos-pr-a,.cos-ftabs,.cos-ptg,.cos-mchip,.cos-cht,.cos-st-tg,.cos-wk-it{display:inline-flex;align-items:center}.cos-dt-l{display:inline-block;border-radius:999px;corner-shape:round;flex:none;width:10px;height:10px}.cos-mdt{display:inline-block;border-radius:999px;corner-shape:round;flex:none;width:6px;height:6px}.cos-dtab-l,.cos-pr-t,.cos-pr-s,.cos-stxt,.cos-wk-it-l,.cos-wk-bc,.cos-env-v,.cos-mval{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-pr-b{display:flex;align-items:center;flex:1 1 auto;min-width:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;gap:10px;padding:2px 0}.cos-pr-b.is-s{cursor:default}.cos-ptg:focus-visible,.cos-swc:focus-visible,.cos-ta:focus-visible,.cos-dtab:focus-visible,.cos-k.is-lk:focus-visible,.cos-mchip.is-lk:focus-visible,.cos-pr-btn:focus-visible,.cos-st-tg:focus-visible,.cos-wk-it:focus-visible,.cos-flt-clr:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-ptg{padding:0;border:0;background:transparent;border-radius:var(--rx);cursor:pointer}.cos-in,.cos-pid,.cos-stk,.cos-cd,.cos-cdhc,.cos-subg,.cos-pls,.cos-pr-m,.cos-srl,.cos-src,.cos-fd,.cos-pl,.cos-wk-nav,.cos-wk-grp,.cos-wk-main,.cos-env-wrap,.cos-env-item,.cos-foc-box{display:flex;flex-direction:column;min-width:0}.cos-pre,.cos-mn{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}.cos-pg{container-type:inline-size;height:100%;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--bg0);color:var(--c1);font-size:13px;line-height:20px}.cos-pg *,.cos-pg *::before,.cos-pg *::after{box-sizing:border-box}.cos-in{max-width:960px;margin:0 auto;padding:20px 28px 44px;gap:16px}.cos-db-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:.5px solid var(--b1)}.cos-dts{display:flex;align-items:center;gap:4px;min-width:0;flex:1 1 auto;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding-right:20px;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 20px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 20px),transparent)}.cos-dts::-webkit-scrollbar{display:none}.cos-new-btn{flex:none}.cos-cdh,.cos-phd,.cos-sr,.cos-pban,.cos-wk-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.cos-phd{align-items:flex-start;gap:16px}.cos-ptr,.cos-pa,.cos-cda,.cos-tgs,.cos-fr,.cos-ea,.cos-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cos-cda{gap:6px;flex:none}.cos-cht{gap:8px;min-width:0}.cos-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;corner-shape:round;background:var(--hv);color:var(--c3);font-size:11.5px;font-weight:500;line-height:1}.cos-cnt.is-w{background:color-mix(in srgb,var(--wn) 14%,transparent);color:var(--wn)}.cos-cnt.is-ok{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}.cos-cnt.is-sm{min-width:18px;height:18px;padding:0 5px;font-size:11px}.cos-dtab{flex:none;gap:6px;height:30px;padding:0 10px;border:0;border-radius:var(--rs);background:transparent;color:var(--c2);font:inherit;font-size:13px;cursor:pointer;max-width:220px;transition:background-color 120ms ease,color 120ms ease}.cos-dtab.is-a{background:var(--act);color:var(--c1);font-weight:500}.cos-dtab.is-p{opacity:.72}.cos-tc{min-width:16px;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--hv);color:var(--c2);font-size:11px;font-weight:600;line-height:16px;text-align:center}.cos-tc.is-w{background:color-mix(in srgb,var(--wn) 16%,transparent);color:var(--wn)}.cos-tm{font-size:11px;color:var(--c3)}.cos-pid{gap:6px;flex:1 1 300px}.cos-pt{margin:0;font-size:20px;line-height:28px;font-weight:600;letter-spacing:-.01em}.cos-ps{margin:0;color:var(--c2);max-width:640px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.cos-meta{gap:6px;margin-top:2px}.cos-mchip{gap:6px;max-width:280px;height:24px;padding:0 8px;border-radius:var(--rx);border:0;background:var(--cf);color:var(--c2);font:inherit;font-size:12px;line-height:1;transition:background-color 120ms ease,color 120ms ease}.cos-mchip.is-lk{cursor:pointer}.cos-mlbl{color:var(--c3);flex:none}.cos-pa{flex:none}.cos-tw{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-width:0;max-width:100%}.cos-seg-wrap{min-width:0;max-width:100%;overflow-x:auto;scrollbar-width:none}.cos-seg-wrap::-webkit-scrollbar{display:none}.cos-seg,.cos-seg-wrap [role="tablist"]{width:max-content}.cos-seg-wrap [role="tab"]{white-space:nowrap;flex:none}.cos-ftabs{gap:4px}.cos-flt{position:relative;display:inline-flex;align-items:center;width:min(220px,100%)}.cos-flt-in{width:100%;font-size:12.5px}.cos-flt-clr{position:absolute;right:6px;width:20px;height:20px;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.cos-flt-kbd{position:absolute;right:8px;display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;border-radius:var(--rx);background:var(--hv);color:var(--c3);font:500 11px/1 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);pointer-events:none}.cos-flt-emp{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-radius:var(--rm);background:var(--cf);color:var(--c3);font-size:12.5px}.cos-flt-emp.is-in{padding:10px 8px;background:transparent}.cos-stk{gap:12px}.cos-pban{padding:10px 14px;border-radius:var(--rm);border:.5px solid color-mix(in srgb,var(--wn) 24%,transparent);background:color-mix(in srgb,var(--wn) 7%,var(--cf))}.cos-pban-t{font-size:12.5px;color:var(--c2)}.cos-ks{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;padding:6px 12px;border-radius:var(--rm);background:var(--cf)}.cos-k{position:relative;display:inline-flex;align-items:baseline;gap:6px;padding:4px 8px;border:0;border-radius:var(--rx);background:transparent;color:inherit;font:inherit;text-align:left}.cos-k.is-lk{cursor:pointer;transition:background-color 120ms ease}.cos-kv{font-size:17px;line-height:22px;font-weight:700;color:var(--c1)}.cos-kl{font-size:12px;line-height:16px;color:var(--c2)}.cos-k.is-w .cos-kv{color:var(--wn)}.cos-k.is-a .cos-kv{color:var(--pr)}.cos-cd{gap:8px;padding:14px 16px;border-radius:var(--rm);background:var(--cf)}.cos-icd{background:color-mix(in srgb,var(--pr) 4%,var(--cf))}.cos-icd.is-w{background:color-mix(in srgb,var(--wn) 6%,var(--cf));box-shadow:inset 2px 0 0 var(--wn)}.cos-ucd{background:color-mix(in srgb,var(--ok) 5%,var(--cf));box-shadow:inset 2px 0 0 var(--ok)}.cos-cdhc{gap:2px}.cos-ch{margin:0;font-size:13.5px;line-height:20px;font-weight:600}.cos-cs{margin:0;font-size:12px;line-height:18px;color:var(--c2)}.cos-subg{gap:4px;padding-top:10px;border-top:.5px solid var(--b1)}.cos-subg+.cos-subg{margin-top:4px;padding-top:12px}.cos-subh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;padding:0 8px}.cos-subt{margin:0;font-size:12px;line-height:16px;font-weight:600;color:var(--c2)}.cos-subg>.cos-st-tg{padding:6px 8px;border-radius:var(--rs);font-size:12px}.cos-pls{gap:0}.cos-pls>div+div{border-top:.5px solid var(--b1)}.cos-pr{display:flex;align-items:center;gap:8px;min-height:42px;padding:6px 8px;border-radius:var(--rs);transition:background-color 120ms ease}.cos-pr.is-w{background:color-mix(in srgb,var(--wn) 8%,transparent);box-shadow:inset 2px 0 0 var(--wn)}.cos-pr.is-foc{background:var(--hv);box-shadow:inset 2px 0 0 var(--pr)}.cos-pr.is-w.is-foc{background:color-mix(in srgb,var(--wn) 13%,transparent);box-shadow:inset 2.5px 0 0 var(--pr)}.cos-pr-i{width:18px;height:18px;flex:none;color:var(--c3)}.cos-pr-m{gap:2px;flex:1 1 auto}.cos-pr-t{font-size:13px;line-height:19px;font-weight:500}.cos-pr-s{font-size:12px;line-height:17px;color:var(--c3)}.cos-pr-a{gap:4px;flex:none}.cos-pr-btn{width:28px;height:28px;padding:0;border:0;border-radius:var(--rx);background:transparent;color:var(--c3);cursor:pointer;flex:none;transition:background-color 120ms ease,color 120ms ease}.cos-pr-btn:disabled{opacity:.45;cursor:default}.cos-go-ic{width:24px;height:24px;color:var(--c3);opacity:.7}.cos-ec{display:flex;flex-direction:column;align-items:center;gap:6px;padding:28px 20px;border-radius:var(--rm);background:var(--cf);text-align:center}.cos-ec.is-p{background:color-mix(in srgb,var(--wn) 6%,var(--cf))}.cos-ec-ic{width:38px;height:38px;border-radius:999px;corner-shape:round;background:var(--hv);color:var(--c2);margin-bottom:2px}.cos-ec.is-p .cos-ec-ic{color:var(--wn);background:color-mix(in srgb,var(--wn) 12%,transparent)}.cos-et{margin:0;font-size:14.5px;line-height:21px;font-weight:600;color:var(--c1)}.cos-eh{margin:0;max-width:420px;color:var(--c2)}.cos-ea{margin-top:6px;justify-content:center}.cos-st-box{border-radius:var(--rm);background:var(--cf);overflow:hidden}.cos-st-box>.cos-cdh{padding:12px 16px}.cos-st-tg{width:100%;justify-content:flex-start;gap:8px;padding:10px 16px;border:0;background:transparent;color:var(--c2);font:inherit;font-size:13px;font-weight:500;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.cos-st-ic{width:16px;height:16px;color:var(--c3);flex:none}.cos-st-lb{color:var(--c2)}.cos-st-ls{padding:6px 12px 10px;border-top:.5px solid var(--b1)}.cos-wk-shell{display:grid;grid-template-columns:240px minmax(0,1fr);border-radius:var(--rm);border:.5px solid var(--b1);background:var(--bg1);overflow:hidden;min-height:400px}.cos-wk-nav{gap:10px;padding:12px;border-right:.5px solid var(--b1);background:var(--cf)}.cos-wk-grp{gap:2px}.cos-wk-gl{padding:4px 8px 2px;font-size:11px;font-weight:600;color:var(--c3);text-transform:uppercase;letter-spacing:.03em}.cos-wk-it{width:100%;justify-content:flex-start;height:30px;padding:0 8px;border:0;border-radius:var(--rx);background:transparent;color:var(--c2);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.cos-wk-it.is-a{background:var(--act);color:var(--c1);font-weight:500}.cos-wk-it.is-foc{box-shadow:inset 2px 0 0 var(--pr);background:var(--hv);color:var(--c1)}.cos-wk-main{min-width:0}.cos-wk-hd{padding:10px 16px;border-bottom:.5px solid var(--b1);gap:10px;flex-wrap:nowrap}.cos-wk-hl{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto}.cos-wk-mob{display:none;flex:none}.cos-wk-pk{max-width:200px;justify-content:space-between;gap:6px}.cos-wk-bc{font-size:12.5px;font-weight:500;color:var(--c2)}.cos-wk-bd{padding:18px 22px 24px;min-width:0}.cos-md{max-width:72ch;font-size:13.5px;line-height:1.7}.cos-wk-pre{max-height:540px}.cos-wk-emp{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:36px 20px;text-align:center;color:var(--c3)}.cos-pre{margin:0;padding:14px;border-radius:var(--rs);background:var(--dsw-alias-markdown-code-block,var(--bg0));font-size:12px;line-height:1.55;max-height:360px;overflow:auto;white-space:pre-wrap;word-break:break-word}.cos-mt{margin:0;color:var(--c3)}.cos-env-wrap{gap:14px}.cos-env-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px 16px}.cos-env-item{gap:4px}.cos-env-k{font-size:11.5px;font-weight:500;color:var(--c3)}.cos-env-v{font-size:13px;color:var(--c1)}.cos-foc-box{gap:4px;padding-top:12px;border-top:.5px solid var(--b1)}.cos-sr{gap:16px;padding:12px 0;border-top:.5px solid var(--b1)}.cos-sr:first-child{border-top:0;padding-top:2px}.cos-sr:last-child{padding-bottom:2px}.cos-src{gap:2px;flex:1 1 240px}.cos-srlb{font-weight:500}.cos-ht2{font-size:12px;line-height:17px;color:var(--c3)}.cos-sel{justify-content:space-between;gap:8px;max-width:280px}.cos-sel.is-s{min-width:72px}.cos-mp{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}.cos-mp.is-c{justify-content:flex-end}.cos-mp-b{justify-content:space-between;gap:8px;max-width:260px}.cos-mp-e{justify-content:space-between;gap:6px;min-width:108px;max-width:170px}.cos-mp-m{flex:1 1 200px;min-width:0;max-width:100%}.cos-mp-f{width:100%;max-width:100%;justify-content:space-between;gap:8px}.cos-fr{align-items:flex-start;gap:12px}.cos-gw{flex:1 1 220px;min-width:0}.cos-fd{gap:6px}.cos-lb{font-size:12.5px;font-weight:500;color:var(--c2)}.cos-sws{display:flex;align-items:center;gap:8px;min-height:28px}.cos-swc{width:20px;height:20px;border-radius:999px;corner-shape:round;border:0;cursor:pointer;padding:0;transition:transform 120ms ease}.cos-swc[aria-pressed=true]{box-shadow:0 0 0 2px var(--bg1),0 0 0 4px var(--c1);transform:scale(1.06)}.cos-pl{gap:8px;padding:10px 12px;border-radius:var(--rs);border:.5px solid var(--b1);background:var(--bg0);max-height:160px;overflow:auto}.cos-ta{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:var(--rs);border:.5px solid var(--b2);background:var(--bg0);color:var(--c1);font:inherit;font-size:13px;line-height:1.5;resize:vertical}.cos-dg{color:var(--er)}.cos-er{padding:8px 10px;border-radius:var(--rs);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er);font-size:12.5px}.cos-dm-wrap{display:flex;flex-direction:column;min-width:0}.cos-dm-body{padding:0 8px 8px 34px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--c2)}.cos-dm-bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:0 8px 8px 34px;min-width:0}.cos-dm-chip{display:inline-flex;align-items:center;gap:5px;max-width:240px;height:22px;padding:0 8px;border:0;border-radius:var(--rx);background:var(--bg1);color:var(--c2);font:inherit;font-size:11.5px;line-height:1;transition:background-color 120ms ease,color 120ms ease}.cos-dm-chip.is-lk,.cos-dm-chip.is-src{cursor:pointer}.cos-dm-chip.is-lk{max-width:min(100%,240px);height:auto;min-height:22px;padding-block:3px;line-height:1.4;text-align:start}.cos-dm-chip.is-lk .cos-dm-cl{white-space:normal;overflow-wrap:anywhere}.cos-dm-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-dm-cl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-sch-ls{display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:.5px solid var(--b1)}.cos-lp-ls{display:flex;flex-direction:column;gap:0}.cos-lp-it{padding:10px 0}.cos-lp-it+.cos-lp-it{border-top:.5px solid var(--b1)}.cos-lp-l2{display:flex;flex-direction:column;gap:10px;padding:10px 12px;border-radius:var(--rs);border:.5px solid var(--b1);background:var(--bg0)}.cos-sch-it{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.cos-sch-m{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 220px}.cos-sch-t{min-width:0;overflow-wrap:anywhere;font-size:12.5px;font-weight:500;color:var(--c1)}@media (hover:hover){.cos-dtab:hover,.cos-wk-it:hover,.cos-pr:has(button.cos-pr-b):hover,.cos-k.is-lk:hover,.cos-mchip.is-lk:hover,.cos-dm-chip.is-lk:hover,.cos-dm-chip.is-src:hover,.cos-pr-btn:hover:not(:disabled),.cos-st-tg:hover,.cos-flt-clr:hover{background:var(--hv)}.cos-dtab:hover,.cos-wk-it:hover,.cos-pr-btn:hover:not(:disabled),.cos-mchip.is-lk:hover,.cos-dm-chip.is-lk:hover,.cos-dm-chip.is-src:hover,.cos-st-tg:hover,.cos-flt-clr:hover{color:var(--c1)}.cos-pr.is-w:has(button.cos-pr-b):hover{background:color-mix(in srgb,var(--wn) 13%,transparent)}.cos-dg:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er)}}@container (max-width:680px){.cos-wk-shell{grid-template-columns:minmax(0,1fr);min-height:320px}.cos-wk-nav,.cos-wk-bc{display:none}.cos-wk-mob{display:flex}.cos-wk-bd{padding:14px 16px 20px}}@media (max-width:600px){.cos-in{padding:10px 12px 24px;gap:10px}.cos-db-bar{padding-bottom:6px}.cos-phd{gap:8px}.cos-pid{gap:4px}.cos-pt{font-size:17px;line-height:24px}.cos-ps{-webkit-line-clamp:1}.cos-pa{gap:6px}.cos-seg-wrap{width:100%;max-width:100%;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding-right:16px;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 16px),transparent)}.cos-seg-wrap::-webkit-scrollbar{display:none}.cos-seg-wrap .cos-seg,.cos-seg-wrap [role="tablist"]{width:max-content;min-width:100%}.cos-seg-wrap [role="tab"]{white-space:nowrap;flex:none;padding:0 10px;font-size:12px}.cos-flt{width:100%}.cos-flt-kbd{display:none}.cos-ks{padding:5px 10px;gap:4px 8px}.cos-pr{flex-wrap:wrap;align-items:flex-start;row-gap:6px;padding:8px}.cos-pr-b{flex:1 1 100%;width:100%;align-items:flex-start}.cos-pr-i{margin-top:2px}.cos-pr-t,.cos-pr-s{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.cos-pr-a{width:100%;justify-content:flex-end;padding-left:26px;gap:6px}}@media (pointer:coarse){.cos-ta,.cos-flt-in input{font-size:16px}.cos-pr-btn{min-width:36px;min-height:36px}.cos-pr-a button,.cos-subg>.cos-st-tg{min-height:34px}}@media (prefers-reduced-motion:reduce){.cos-dtab,.cos-mchip,.cos-flt-clr,.cos-k.is-lk,.cos-pr,.cos-pr-btn,.cos-st-tg,.cos-wk-it,.cos-swc{transition:none}}.cos-tpl-row{display:flex;flex-wrap:wrap;gap:6px}.cos-tpl-chip{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg0);color:var(--c2);font:inherit;font-size:12px;cursor:pointer}.cos-tpl-chip.is-a{border-color:var(--pr);color:var(--c1);background:color-mix(in srgb,var(--pr) 10%,var(--bg0))}.cos-fl-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.cos-fl-vbtn.is-a{background:var(--act);border-color:var(--b3);font-weight:500}.cos-fl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:12px}.cos-fl-list{display:flex;flex-direction:column;gap:8px}.cos-fl-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border:.5px solid var(--b2);border-radius:var(--rm);background:var(--cf)}.cos-fl-card.is-ps{opacity:.72}.cos-fl-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-fl-name{font-size:13.5px;font-weight:600;color:var(--c1);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:180px}.cos-fl-stats{display:flex;flex-wrap:wrap;gap:6px}.cos-fl-ac{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px}.cos-fl-ac-main,.cos-fl-ac-sub{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px}.cos-fl-ac button{padding-inline:8px}.cos-row-ac{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cos-stk-sm{display:flex;flex-direction:column;gap:8px}.cos-wh-box{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:.5px solid var(--wn);border-radius:var(--rs);background:color-mix(in srgb,var(--wn) 8%,transparent)}.cos-wh-code{font-size:11.5px;overflow-wrap:anywhere;color:var(--c1)}.cos-wh-audit{display:flex;flex-direction:column;gap:6px;padding-top:10px;border-top:.5px solid var(--b1)}.cos-wh-aud-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-wh-aud-ls{display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto;overscroll-behavior:contain}.cos-wh-aud-it{display:flex;flex-direction:column;gap:2px;padding:7px 9px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg0);min-width:0}.cos-wh-aud-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-wh-aud-m{font-size:12px;font-weight:500;color:var(--c1);overflow-wrap:anywhere}.cos-wh-aud-meta{overflow-wrap:anywhere}.cos-wk-h-ls{display:flex;flex-direction:column;gap:8px}.cos-wk-h-it{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:.5px solid var(--b2);border-radius:var(--rs);background:var(--bg0);min-width:0}.cos-wk-h-it.is-un{opacity:.68}.cos-wk-h-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-wk-h-pg{font-size:12px;color:var(--c2);overflow-wrap:anywhere}.cos-wk-h-cf{font-size:12px;color:var(--wn)}.cos-pev-strip{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;padding:0 8px 6px 34px}.cos-pev-pill{display:inline-flex;align-items:center;max-width:100%;padding:2px 8px;border:.5px solid var(--b2);border-radius:999px;corner-shape:round;background:var(--bg0);color:var(--c2);font:inherit;font-size:11.5px;line-height:16px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-pev-pill.is-ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 42%,transparent);color:var(--dsw-alias-state-success-primary)}.cos-pev-pill.is-warn{border-color:color-mix(in srgb,var(--wn) 48%,transparent);color:var(--wn)}.cos-pev-ths{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}.cos-pev-th{display:inline-flex;align-items:center;justify-content:center;width:36px;height:28px;padding:0;border:.5px solid var(--b2);border-radius:var(--dsw-radius-xs,4px);overflow:hidden;background:var(--bg0);cursor:pointer;flex:none}.cos-pev-th img{width:100%;height:100%;object-fit:cover;display:block}.cos-pev-th.is-broken{border-style:dashed;color:var(--c3)}.cos-pev-th-fb{font-size:11px;font-weight:600}.cos-pev-th-more{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 6px;border:.5px solid var(--b2);border-radius:var(--dsw-radius-xs,4px);background:var(--bg0);color:var(--c2);font:inherit;font-size:11px;font-variant-numeric:tabular-nums;cursor:pointer}.cos-pev-pill:focus-visible,.cos-pev-th:focus-visible,.cos-pev-th-more:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}@media (hover:hover){.cos-pev-pill:hover,.cos-pev-th-more:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--c1)}.cos-pev-th:hover{border-color:var(--dsw-alias-state-business-primary)}}@media (max-width:600px){.cos-pev-strip{padding-left:8px}}.cos-pg [data-tone="success"]{color:var(--ok)}@container (max-width:520px){.cos-new-btn{padding-inline:6px;min-width:28px}.cos-new-lbl{display:none}.cos-dts{padding-right:8px;-webkit-mask-image:none;mask-image:none}}@media (max-width:520px){.cos-new-btn{padding-inline:6px;min-width:28px}.cos-new-lbl{display:none}.cos-dts{padding-right:8px;-webkit-mask-image:none;mask-image:none}}`,
      },
    },
  }),
})
