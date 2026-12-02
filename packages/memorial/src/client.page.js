window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, CodeBlock, DisclosureRow, FileTypeIcon, Input, MarkdownText,
      Menu, Modal, PathLabel, QuotePreview, SegmentedTabs, StateDot, Tag, Toast, Tooltip,
      writeClipboard,
      IconCheckCircleOutlineRegular, IconCheckOutlineRegular, IconChevronDownOutlineRegular,
      IconChevronLeftOutlineRegular, IconCloseOutlineRegular, IconCopyOutlineRegular,
      IconEditOutlineRegular, IconFilesDiffOutlineRegular, IconInfoOutlineRegular,
      IconLayersOutlineRegular, IconListPenOutlineRegular, IconNewChatOutlineRegular,
      IconPaperPlaneOutlineRegular, IconPaperclipOutlineRegular, IconPlanOutlineRegular,
      IconPlusOutlineRegular, IconQuestionOutlineRegular, IconRefreshOutlineRegular,
      IconRightUpOutlineRegular, IconSearchOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular,
      IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'memorial-page'

    const EN = {
      inboxTitle: 'Memorials',
      inboxSubtitle: 'Result-first briefs, specs, and workspace artifacts across sessions',
      refresh: 'Refresh',
      searchPh: 'Search memorials…',
      filterLabel: 'Filter memorials',
      fAll: 'All',
      fPending: 'Pending',
      fDecision: 'Decision',
      fDone: 'Done',
      emptyInboxTitle: 'No Memorials Yet',
      emptyInboxDesc: 'When an agent finishes research, design, or delivery via memorial_submit, its structured brief appears here. You can also open the Memorial tab inside any conversation and collect its existing artifacts in one click.',
      emptyFilter: 'No memorials match this filter.',
      emptySessionTitle: 'No Memorial for This Session Yet',
      emptySessionDesc: 'Agents can publish a structured brief with memorial_submit, or you can collect this session’s existing plans, presented files, canvas previews, and workspace changes right now.',
      collectBtn: 'Collect Session Artifacts',
      collecting: 'Collecting…',
      recollectTip: 'Re-collect plans, deliverables, canvases, and changes from this session',
      openInbox: 'All Memorials',
      backToList: 'Back to list',
      openSession: 'Source Session',
      copyBrief: 'Copy Summary',
      copied: 'Summary copied',
      copyFailed: 'Could not copy',
      deleteMemorial: 'Delete Memorial',
      deleteConfirmTitle: 'Delete this Memorial?',
      deleteConfirmBody: 'This removes the stored memorial brief and its local annotations. The original conversation and workspace files are untouched.',
      deleteBtn: 'Delete',
      cancel: 'Cancel',
      save: 'Save',
      add: 'Add',
      close: 'Close',
      statusNeedsDecision: 'Needs Decision',
      statusUnread: 'Unread',
      statusDone: 'Reviewed',
      evSummaryNone: 'No evidence items',
      evSummaryVerified: '{v} verified',
      evSummaryMixed: '{v} verified · {u} unverified',
      evSummaryReported: '{r} reported',
      rtRunning: 'Session running',
      rtAttention: 'Needs attention',
      rtIdle: 'Session idle',
      rtUnlinked: 'Not linked to a session',
      versionSwitchLabel: 'Revision v{v}',
      newVersionBanner: 'New version v{latest} submitted. You are reading v{viewed}; draft annotations are preserved.',
      switchToLatest: 'Switch to v{latest}',
      qConclusion: 'Conclusion',
      qImpact: 'Impact & Scope',
      qUnverified: 'Unverified Boundary',
      qDecision: 'Decision Needed',
      noImpact: 'No impact notes provided.',
      noUnverified: 'No explicit unverified gaps listed.',
      noDecision: 'No decision needed',
      annotateSummary: 'Annotate Summary',
      annotate: 'Annotate',
      annotateSelection: 'Annotate Selection',
      requestEvidence: 'Request Evidence',
      tabsLabel: 'Memorial content and artifacts',
      tabBrief: 'Memorial Brief',
      addFileBtn: 'Add File',
      addFileTitle: 'Attach Workspace File',
      addFilePathLabel: 'File path (workspace-relative or absolute)',
      addFilePathPh: 'e.g. docs/spec.md or .dsh/canvases/demo.canvas.tsx',
      addFileLabelLabel: 'Display label (optional)',
      addFileLabelPh: 'Defaults to file name',
      addFilePathReq: 'Enter a file path.',
      artifactLoading: 'Loading artifact preview…',
      artifactError: 'Could not load artifact preview',
      artifactTruncated: 'Preview truncated at 256 KB',
      artifactBinary: 'Binary file ({size}). Open in DSH right sidebar to inspect.',
      openInSidebar: 'Open in Right Sidebar',
      openCanvasInSidebar: 'Open Canvas in Right Sidebar',
      openDiffInSidebar: 'Open Native Diff in Right Sidebar',
      diffCardDesc: 'Inspect file-level diffs directly inside DSH’s native Changes Review tab.',
      diffFilesCount: '{n} files changed',
      removeAttachment: 'Remove attachment',
      sectionEmpty: 'No structured sections in this revision.',
      evidenceSectionTitle: 'Evidence & Verification',
      evVerified: 'Verified',
      evObserved: 'Observed',
      evReported: 'Reported',
      evUnverified: 'Unverified',
      evInconclusive: 'Inconclusive',
      evStale: 'Stale',
      evReportedBy: 'Source: {by}',
      evScope: 'Scope: {scope}',
      evSubject: 'Subject: {subject}',
      evOpenSource: 'Open source file',
      decisionLocalHint: 'Local preference, not dispatched until confirmed',
      decisionRecommended: 'Recommended',
      decisionMultiHint: 'Multiple choices allowed',
      decisionSingleHint: 'Single choice',
      compDimension: 'Dimension',
      annModalAddTitle: 'Add Annotation',
      annModalEditTitle: 'Edit Annotation',
      annTarget: 'Target',
      annIntentLabel: 'Annotation Intent',
      annNoteLabel: 'Instruction or question',
      annNotePh: 'State what should change, what evidence is missing, or what you want explained…',
      annNoteReq: 'Enter an annotation note.',
      annShortcutHint: 'Ctrl/Cmd + Enter to save',
      intentFix: 'Fix',
      intentFixDesc: 'Repair defect under existing requirement',
      intentSpec: 'Spec Change',
      intentSpecDesc: 'Change requirement, behavior, or direction',
      intentEvidence: 'Need Evidence',
      intentEvidenceDesc: 'Verify or provide proof without expanding scope',
      intentQuestion: 'Question',
      intentQuestionDesc: 'Explain rationale only; do not edit files',
      annStateDraft: 'Draft',
      annStateSent: 'Sent',
      annStateResolved: 'Resolved',
      annEdit: 'Edit',
      annDelete: 'Remove',
      annRequeue: 'Requeue as draft',
      trayTitle: 'Annotations Tray',
      traySummary: '{enabled} active draft(s) · {sent} sent',
      trayEmpty: 'Select any text or click Annotate on a section to queue structured feedback.',
      trayClearDrafts: 'Clear Drafts',
      traySentHistory: 'Sent History ({n})',
      trayEnableLabel: 'Include {id} in next dispatch',
      actionApprove: 'Mark Reviewed',
      actionReopen: 'Reopen Review',
      actionRevise: 'Send Back for Revision',
      actionAskOnly: 'Ask Only (Read-Only)',
      actionSideChat: 'Ask in Side Chat',
      busyTip: 'Target session is currently active or waiting for input. Open the source session or wait until idle.',
      unlinkedTip: 'This memorial is not linked to a session.',
      approvedToast: 'Marked as reviewed (local only, zero tokens).',
      reopenedToast: 'Reopened memorial for review.',
      collectedToast: 'Collected session artifacts.',
      dispatchReviseTitle: 'Confirm Dispatch · Revision',
      dispatchAskTitle: 'Confirm Dispatch · Read-Only Follow-Up',
      dispatchTarget: 'Target Session',
      dispatchObserved: 'Observed Version',
      dispatchBoundaryRevise: 'Scope boundary: Agent will address only the selected options and active draft annotations, keeping untouched requirements intact, and submit a new memorial revision.',
      dispatchBoundaryAsk: 'Scope boundary: Read-only follow-up. Agent is instructed to explain rationale or evidence without editing workspace files or running Git write commands.',
      dispatchExtraLabel: 'Additional note (optional)',
      dispatchExtraPh: 'Add a short summary or direct question…',
      dispatchPreviewLabel: 'Feedback Payload Preview',
      dispatchNeedContent: 'Add at least one active annotation, select a decision option, or enter an additional note.',
      dispatchSending: 'Dispatching…',
      dispatchConfirmRevise: 'Confirm & Dispatch Revision',
      dispatchConfirmAsk: 'Confirm & Ask (Read-Only)',
      dispatchSentToast: 'Feedback dispatched to source session.',
      dispatchBusyErr: 'Target session is busy or awaiting attention. Switch to the source session first.',
      justNow: 'just now',
      minsAgo: '{n}m ago',
      hoursAgo: '{n}h ago',
      daysAgo: '{n}d ago',
      draftCountTag: '{n} draft',
      copyCode: 'Copy',
      copiedCode: 'Copied',
      lastDispatchLabel: 'Last sent: {summary}',
      generateBtn: 'Generate with Model',
      regenerateBtn: 'Regenerate',
      generating: 'Generating…',
      generatedToast: 'Generated memorial v{v} using {model}.',
      genModalTitle: 'Generate Memorial with Model',
      genModalHint: 'Reads recent turns and existing session artifacts in the background without adding messages to the conversation.',
      genModelLabel: 'Generator Model',
      genEffortLabel: 'Reasoning Effort',
      genPromptLabel: 'Custom Prompt Override (optional for this run)',
      genPromptPh: 'Leave blank to use your saved prompt (or built-in default)…',
      genConfirm: 'Generate Memorial',
      modelFollowSession: 'Follow session model',
      effortDefault: 'Model default',
      modelMissing: '(unavailable)',
      settingsTitle: 'Memorial Generator',
      settingsDesc: 'Choose a separate model and custom prompt for generating Memorial briefs. Custom prompts also apply when the main agent loads the memorial skill.',
      settingsModelLabel: 'Default Generator Model',
      settingsEffortLabel: 'Reasoning Effort',
      settingsPromptLabel: 'Custom Memorial Prompt',
      settingsPromptPh: 'Leave empty to use the built-in default prompt…',
      settingsPromptNote: 'Leave empty for the built-in 4-question result-first prompt. Custom prompts apply to both independent generation and the memorial skill.',
      settingsLoadDefault: 'Fill Default Prompt',
      settingsClearPrompt: 'Use Built-In Default',
      settingsSaved: 'Settings saved.',
      settingsSaving: 'Saving…',
      settingsLoading: 'Loading settings…',
      settingsPartial: 'Some providers failed to load their model list.',
    }

    const ZH = {
      inboxTitle: '奏折箱',
      inboxSubtitle: '跨会话结果优先简报、Spec 与工作区产物审阅台',
      refresh: '刷新',
      searchPh: '搜索奏折…',
      filterLabel: '筛选奏折状态',
      fAll: '全部',
      fPending: '待阅',
      fDecision: '待批示',
      fDone: '已阅毕',
      emptyInboxTitle: '暂无奏折',
      emptyInboxDesc: '当 Agent 完成调研、设计或交付并调用 memorial_submit 后，结构化奏折会自动出现在这里。你也可以在任意会话内切到「奏折」视图，一键收纳已有产物。',
      emptyFilter: '当前筛选条件下没有匹配的奏折。',
      emptySessionTitle: '本会话暂无奏折',
      emptySessionDesc: 'Agent 可通过 memorial_submit 呈报结构化奏折；你也可以立刻收纳本会话已有的计划、交付文件、Canvas 与代码变更。',
      collectBtn: '收纳本会话已有产物',
      collecting: '正在收纳…',
      recollectTip: '重新收纳本会话的计划、交付文件、Canvas 与变更记录',
      openInbox: '全部奏折',
      backToList: '返回列表',
      openSession: '查看原会话',
      copyBrief: '复制摘要',
      copied: '已复制摘要',
      copyFailed: '复制失败',
      deleteMemorial: '删除奏折',
      deleteConfirmTitle: '确认删除此份奏折？',
      deleteConfirmBody: '仅移除已保存的奏折记录与本地朱批，不会影响原会话或工作区文件。',
      deleteBtn: '删除',
      cancel: '取消',
      save: '保存',
      add: '添加',
      close: '关闭',
      statusNeedsDecision: '待批示',
      statusUnread: '未阅',
      statusDone: '已阅毕',
      evSummaryNone: '暂无证据清单',
      evSummaryVerified: '已核实 {v} 项',
      evSummaryMixed: '已核实 {v} · 未验证 {u}',
      evSummaryReported: '仅转述 {r} 项',
      rtRunning: '会话运行中',
      rtAttention: '等待处理',
      rtIdle: '会话空闲',
      rtUnlinked: '未绑定会话',
      versionSwitchLabel: '版本 v{v}',
      newVersionBanner: '已提交新版本 v{latest}，当前正在阅读 v{viewed}，草稿朱批已保留。',
      switchToLatest: '切换到 v{latest}',
      qConclusion: '核心结论',
      qImpact: '影响与边界',
      qUnverified: '未验证边界',
      qDecision: '需要拍板',
      noImpact: '未补充影响说明。',
      noUnverified: '未列出显式未验证项。',
      noDecision: '无需批示',
      annotateSummary: '朱批摘要',
      annotate: '朱批',
      annotateSelection: '朱批选中文本',
      requestEvidence: '要求补证据',
      tabsLabel: '奏折正文与关联产物',
      tabBrief: '奏折正文',
      addFileBtn: '添加工作区文件',
      addFileTitle: '关联工作区文件',
      addFilePathLabel: '文件路径（工作区相对路径或绝对路径）',
      addFilePathPh: '例如 docs/spec.md 或 .dsh/canvases/demo.canvas.tsx',
      addFileLabelLabel: '显示名称（可选）',
      addFileLabelPh: '默认使用文件名',
      addFilePathReq: '请输入文件路径。',
      artifactLoading: '正在加载产物预览…',
      artifactError: '加载产物预览失败',
      artifactTruncated: '内容超过 256 KB，已截断预览',
      artifactBinary: '二进制文件（{size}），可在右侧栏原生查看。',
      openInSidebar: '在右侧栏打开',
      openCanvasInSidebar: '在右侧栏打开 Canvas',
      openDiffInSidebar: '在右侧栏打开原生 Diff',
      diffCardDesc: '在 DSH 原生变更审阅标签页中查看完整文件级 Diff。',
      diffFilesCount: '变更 {n} 个文件',
      removeAttachment: '移除附件',
      sectionEmpty: '当前版本暂无结构化正文分节。',
      evidenceSectionTitle: '证据与核实状态',
      evVerified: '已核实',
      evObserved: '已观测',
      evReported: '转述',
      evUnverified: '未验证',
      evInconclusive: '未定论',
      evStale: '已过期',
      evReportedBy: '来源：{by}',
      evScope: '范围：{scope}',
      evSubject: '对象：{subject}',
      evOpenSource: '打开源文件',
      decisionLocalHint: '本地暂存偏好，确认发回后才生效',
      decisionRecommended: '推荐',
      decisionMultiHint: '可多选',
      decisionSingleHint: '单选',
      compDimension: '对比维度',
      annModalAddTitle: '添加朱批',
      annModalEditTitle: '编辑朱批',
      annTarget: '批注对象',
      annIntentLabel: '朱批意图',
      annNoteLabel: '批注说明或追问',
      annNotePh: '写明要修改的细节、待补证的问题，或想追问的取舍原因…',
      annNoteReq: '请输入朱批内容。',
      annShortcutHint: 'Ctrl/Cmd + Enter 保存',
      intentFix: '修正缺陷',
      intentFixDesc: '在现有需求内修复问题或错误',
      intentSpec: '变更需求',
      intentSpecDesc: '调整方案方向、交互或需求边界',
      intentEvidence: '要求补证据',
      intentEvidenceDesc: '仅补充验证与实证，不扩大改动范围',
      intentQuestion: '仅追问',
      intentQuestionDesc: '仅解释原因与取舍，不动手改文件',
      annStateDraft: '草稿',
      annStateSent: '已发出',
      annStateResolved: '已解决',
      annEdit: '编辑',
      annDelete: '删除',
      annRequeue: '重新入队',
      trayTitle: '朱批托盘',
      traySummary: '{enabled} 条待发草稿 · {sent} 条已发',
      trayEmpty: '在正文中划词，或点击任意分节上的「朱批」收集批注。',
      trayClearDrafts: '清空草稿',
      traySentHistory: '已发记录 ({n})',
      trayEnableLabel: '下次发送包含 {id}',
      actionApprove: '阅毕 / 准奏',
      actionReopen: '重新待阅',
      actionRevise: '发回修改',
      actionAskOnly: '仅追问不动手',
      actionSideChat: '侧聊追问',
      busyTip: '原会话正在运行或等待处理，请先查看原会话或等待空闲后再发回。',
      unlinkedTip: '此奏折未关联具体会话。',
      approvedToast: '已标记阅毕（纯本地状态，零 Token 消耗）。',
      reopenedToast: '已重新标为待阅。',
      collectedToast: '已收纳本会话产物。',
      dispatchReviseTitle: '确认发回修改',
      dispatchAskTitle: '确认发起只读追问',
      dispatchTarget: '目标会话',
      dispatchObserved: '当前审阅版本',
      dispatchBoundaryRevise: '范围边界：Agent 仅处理已选方案与启用中的草稿朱批，不改动未点名需求，完成后通过 memorial_submit 提交新版本。',
      dispatchBoundaryAsk: '范围边界：只读追问。要求 Agent 直接解释原因、依据或权衡，禁止编辑工作区文件或执行 Git 写入操作。',
      dispatchExtraLabel: '补充说明（可选）',
      dispatchExtraPh: '可附一句总结说明或直接追问的问题…',
      dispatchPreviewLabel: '发送内容预览',
      dispatchNeedContent: '请先添加至少一条启用的朱批、勾选决策选项，或填写补充说明。',
      dispatchSending: '正在发送…',
      dispatchConfirmRevise: '确认发回修改',
      dispatchConfirmAsk: '确认只读追问',
      dispatchSentToast: '已发回原会话处理。',
      dispatchBusyErr: '目标会话正忙或等待确认，请先切换到原会话查看。',
      justNow: '刚刚',
      minsAgo: '{n} 分钟前',
      hoursAgo: '{n} 小时前',
      daysAgo: '{n} 天前',
      draftCountTag: '{n} 条朱批',
      copyCode: '复制',
      copiedCode: '已复制',
      lastDispatchLabel: '上次发回：{summary}',
      generateBtn: '用模型生成奏折',
      regenerateBtn: '用模型更新',
      generating: '正在生成…',
      generatedToast: '已用 {model} 生成奏折 v{v}。',
      genModalTitle: '用模型生成奏折',
      genModalHint: '在后台读取本会话最近轮次与已有产物生成结构化奏折，不往原对话插入消息。',
      genModelLabel: '生成模型',
      genEffortLabel: '推理强度',
      genPromptLabel: '本次临时提示词覆盖（可选）',
      genPromptPh: '留空则使用设置中保存的提示词（或内置默认提示词）…',
      genConfirm: '开始生成奏折',
      modelFollowSession: '跟随会话模型',
      effortDefault: '模型默认',
      modelMissing: '（不可用）',
      settingsTitle: '奏折生成设置',
      settingsDesc: '单独指定生成奏折所使用的模型与自定义提示词。自定义提示词也会同步作用于主会话调用的 memorial 技能。',
      settingsModelLabel: '默认生成模型',
      settingsEffortLabel: '推理强度',
      settingsPromptLabel: '自定义奏折提示词',
      settingsPromptPh: '留空则使用内置的结论先行四问提示词…',
      settingsPromptNote: '留空时使用内置默认提示词。填写后同时作用于独立模型生成与主会话的 memorial 技能。',
      settingsLoadDefault: '填入默认提示词',
      settingsClearPrompt: '恢复内置默认',
      settingsSaved: '设置已保存。',
      settingsSaving: '保存中…',
      settingsLoading: '正在加载设置…',
      settingsPartial: '部分 provider 的模型列表加载失败。',
    }

    const INTENTS = ['fix', 'spec', 'evidence', 'question']
    const INTENT_LABELS_PREVIEW = {
      fix: 'FIX (repair under existing requirement)',
      spec: 'SPEC (change requirement or direction)',
      evidence: 'EVIDENCE (verify or add proof only, do not expand scope)',
      question: 'QUESTION (explain rationale only, do not edit files)',
    }

    const tf = (t, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
    const isImeComposing = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)

    async function copyToClipboard(text) {
      if (typeof writeClipboard === 'function') {
        try { return (await writeClipboard(text)) !== false } catch {}
      }
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text)
          return true
        } catch {}
      }
      if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
      const active = document.activeElement
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      try {
        document.body.appendChild(area)
        area.select()
        return Boolean(document.execCommand('copy'))
      } catch {
        return false
      } finally {
        area.remove()
        if (typeof HTMLElement !== 'undefined' && active instanceof HTMLElement) active.focus({ preventScroll: true })
      }
    }

    function formatRelTime(ts, t) {
      if (!Number.isFinite(ts) || ts <= 0) return ''
      const diff = Math.max(0, Date.now() - ts)
      const mins = Math.floor(diff / 60_000)
      if (mins < 1) return t('justNow')
      if (mins < 60) return tf(t, 'minsAgo', { n: mins })
      const hours = Math.floor(mins / 60)
      if (hours < 24) return tf(t, 'hoursAgo', { n: hours })
      return tf(t, 'daysAgo', { n: Math.floor(hours / 24) })
    }

    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes ?? 0} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    }

    function resolveAbsPath(workspacePath, rawPath) {
      const clean = String(rawPath ?? '').trim()
      if (!clean) return ''
      if (/^(?:\/|[A-Za-z]:[\\/])/.test(clean) || !workspacePath) return clean
      return `${String(workspacePath).replace(/[\\/]+$/, '')}/${clean.replace(/^[\\/]+/, '')}`
    }

    function fileAddress(sessionId, workspacePath, rawPath) {
      const abs = resolveAbsPath(workspacePath, rawPath)
      if (!sessionId || !abs) return ''
      const normalized = abs.replace(/\\/g, '/').replace(/^\/+/, '')
      return `dsh-resource://file/session/${encodeURIComponent(sessionId)}/${normalized.split('/').map(encodeURIComponent).join('/')}`
    }

    function diffAddress(sessionId, att) {
      if (!sessionId) return ''
      if (Number.isInteger(att?.seq)) {
        return `dsh-resource://changes-review/session/${encodeURIComponent(sessionId)}/${att.seq}/${att.turn ?? 0}`
      }
      return `dsh-resource://forge-changes/${encodeURIComponent(sessionId)}/local`
    }

    function langFromPath(path) {
      const match = /\.([a-z0-9]+)$/i.exec(String(path ?? ''))
      const ext = match ? match[1].toLowerCase() : ''
      if (ext === 'ts' || ext === 'tsx') return 'typescript'
      if (ext === 'js' || ext === 'jsx' || ext === 'mjs' || ext === 'cjs') return 'javascript'
      if (ext === 'md' || ext === 'markdown') return 'markdown'
      if (ext === 'yml' || ext === 'yaml') return 'yaml'
      if (ext === 'json' || ext === 'css' || ext === 'html' || ext === 'svg' || ext === 'sql' || ext === 'sh' || ext === 'py') return ext
      return 'text'
    }

    function summarizeEvidence(evidence, t) {
      const list = Array.isArray(evidence) ? evidence : []
      if (list.length === 0) return { tone: 'quiet', text: t('evSummaryNone') }
      let verified = 0
      let reported = 0
      let unverified = 0
      for (const item of list) {
        if (item.status === 'verified' || item.status === 'observed') verified += 1
        else if (item.status === 'reported') reported += 1
        else unverified += 1
      }
      if (unverified > 0) return { tone: 'warning', text: tf(t, 'evSummaryMixed', { v: verified, u: unverified }) }
      if (verified > 0) return { tone: 'success', text: tf(t, 'evSummaryVerified', { v: verified }) }
      return { tone: 'neutral', text: tf(t, 'evSummaryReported', { r: reported }) }
    }

    function evidenceTone(status) {
      if (status === 'verified' || status === 'observed') return 'success'
      if (status === 'reported') return 'neutral'
      return 'warning'
    }

    function evidenceLabel(status, t) {
      if (status === 'verified') return t('evVerified')
      if (status === 'observed') return t('evObserved')
      if (status === 'reported') return t('evReported')
      if (status === 'unverified') return t('evUnverified')
      if (status === 'inconclusive') return t('evInconclusive')
      if (status === 'stale') return t('evStale')
      return status
    }

    function reviewStatusMeta(status, t) {
      if (status === 'needs-decision') return { tone: 'warning', text: t('statusNeedsDecision'), isDecision: true }
      if (status === 'done') return { tone: 'success', text: t('statusDone'), isDecision: false }
      return { tone: 'neutral', text: t('statusUnread'), isDecision: false }
    }

    function runtimeMeta(sessionId, rt, t) {
      if (!sessionId) return { dot: 'idle', label: t('rtUnlinked'), busy: false }
      const state = rt?.state ?? 'idle'
      if (state === 'running') return { dot: 'running', label: t('rtRunning'), busy: true }
      if (state === 'needs_attention') {
        return { dot: 'warning', label: rt?.detail ? `${t('rtAttention')} · ${rt.detail}` : t('rtAttention'), busy: true }
      }
      return { dot: 'idle', label: t('rtIdle'), busy: false }
    }

    function hasDecisionInRevision(rev) {
      if (!rev) return false
      if (rev.summary?.decisionPrompt) return true
      return Array.isArray(rev.sections) && rev.sections.some(s => s.type === 'decision' && s.options?.length > 0)
    }

    function buildFeedbackPreview(memorial, draftItems, mode, extraNote, observedVersion) {
      if (!memorial) return ''
      const revs = memorial.revisions ?? []
      const rev = revs.find(r => r.version === observedVersion) ?? revs[revs.length - 1]
      const pickedLines = []
      if (mode !== 'ask-only' && rev && memorial.pickedOptions) {
        for (const sec of rev.sections ?? []) {
          if (sec.type !== 'decision') continue
          const picked = memorial.pickedOptions[sec.id]
          if (!Array.isArray(picked) || picked.length === 0) continue
          const titles = picked.map(oid => sec.options?.find(o => o.id === oid)?.title).filter(Boolean)
          if (titles.length > 0) pickedLines.push(`- ${sec.title}: ${titles.join(', ')}`)
        }
      }
      const cleanExtra = String(extraNote ?? '').trim()
      if (draftItems.length === 0 && pickedLines.length === 0 && !cleanExtra) return ''
      const lines = [
        `<memorial-feedback memorialId="${memorial.id}" title="${memorial.title.replace(/"/g, "'")}" observedVersion="v${observedVersion}" mode="${mode}">`,
        mode === 'ask-only'
          ? 'Scope boundary: Read-only follow-up. Explain rationale, evidence, or trade-offs directly. Do not edit workspace files or run Git write commands.'
          : 'Scope boundary: Address only the picked decisions and annotations below. Keep untouched requirements intact and submit an updated memorial revision via memorial_submit when finished.',
      ]
      if (pickedLines.length > 0) {
        lines.push('Selected decision preferences:', ...pickedLines)
      }
      if (draftItems.length > 0) {
        lines.push('Annotations:')
        for (const item of draftItems) {
          lines.push(`- [${item.shortId}][v${item.observedVersion}][${INTENT_LABELS_PREVIEW[item.intent] ?? item.intent}] Target: ${item.targetLabel}`)
          if (item.quote) lines.push(`  Quote: ${item.quote}`)
          lines.push(`  Note: ${item.note}`)
        }
      }
      if (cleanExtra) lines.push(`Additional note: ${cleanExtra}`)
      lines.push('</memorial-feedback>')
      return lines.join('\n')
    }

    function createMemorialViews({ ctx, store, IconMemorial, useSlice, shallowEq }) {
      const disposeEn = ctx.locale.register(NS, 'en', EN)
      const disposeZh = ctx.locale.register(NS, 'zh', ZH)
      const tBase = ctx.locale.bind(NS)

      const useT = () => {
        React.useSyncExternalStore(
          fn => ctx.locale.subscribe(fn),
          () => ctx.locale.getSnapshot(),
        )
        return tBase
      }

      const wrapTip = (label, child, side = 'top') => (Tooltip
        ? h(Tooltip, { label, side, portal: true, delayMs: 350 }, child)
        : child)

      const hasSidebarTab = kind => {
        try {
          const tabs = ctx.get?.('sidebarRightTabs')
          return Boolean(tabs?.get?.(kind))
        } catch {
          return false
        }
      }

      const openFileInSidebar = (memorial, rawPath) => {
        const uri = fileAddress(memorial?.sessionId, memorial?.workspacePath, rawPath)
        if (uri && typeof ctx.sidebarRight?.openResource === 'function') {
          ctx.sidebarRight.openResource(uri)
        }
      }

      const openAttachmentInSidebar = (memorial, att) => {
        if (!memorial?.sessionId || !att) return
        if (att.kind === 'diff') {
          const uri = diffAddress(memorial.sessionId, att)
          if (uri) ctx.sidebarRight?.openResource?.(uri)
          return
        }
        if (att.kind === 'canvas' && att.path) {
          if (hasSidebarTab('canvas') && typeof ctx.sidebarRight?.openTab === 'function') {
            ctx.sidebarRight.openTab('canvas', { params: { path: resolveAbsPath(memorial.workspacePath, att.path) } })
            return
          }
          openFileInSidebar(memorial, att.path)
          return
        }
        if (att.path) openFileInSidebar(memorial, att.path)
      }

      function intentLabel(intent, t) {
        if (intent === 'fix') return t('intentFix')
        if (intent === 'spec') return t('intentSpec')
        if (intent === 'evidence') return t('intentEvidence')
        return t('intentQuestion')
      }

      function intentDesc(intent, t) {
        if (intent === 'fix') return t('intentFixDesc')
        if (intent === 'spec') return t('intentSpecDesc')
        if (intent === 'evidence') return t('intentEvidenceDesc')
        return t('intentQuestionDesc')
      }

      function intentTone(intent) {
        if (intent === 'fix') return 'warning'
        if (intent === 'spec') return 'neutral'
        if (intent === 'evidence') return 'warning'
        return 'quiet'
      }

      function InlineAnnotations({ items, onEdit, onDelete, onRequeue, busy, t }) {
        if (!items || items.length === 0) return null
        return h('div', { className: 'mmp-ann-inline-list' },
          items.map(ann => h('div', {
            key: ann.id,
            className: `mmp-ann-card${ann.state === 'sent' ? ' is-sent' : ''}${ann.enabled ? '' : ' is-muted'}`,
          },
          h('div', { className: 'mmp-ann-head' },
            h('div', { className: 'mmp-row' },
              h('span', { className: 'mmp-ann-id' }, ann.shortId),
              h(Tag, { tone: 'quiet' }, `v${ann.observedVersion}`),
              h(Tag, { tone: intentTone(ann.intent) }, intentLabel(ann.intent, t)),
              h(Tag, { tone: ann.state === 'sent' ? 'success' : 'neutral' },
                ann.state === 'sent' ? t('annStateSent') : (ann.state === 'resolved' ? t('annStateResolved') : t('annStateDraft')))),
            h('div', { className: 'mmp-row' },
              ann.state === 'sent'
                ? h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: () => onRequeue(ann) }, t('annRequeue'))
                : h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: () => onEdit(ann) }, t('annEdit')),
              wrapTip(t('annDelete'), h(Button, {
                size: 'sm', variant: 'ghost', disabled: busy,
                'aria-label': t('annDelete'),
                icon: h(IconTrashOutlineRegular, { size: 13 }),
                onClick: () => onDelete(ann),
              })))),
          ann.quote ? h('div', { className: 'mmp-ann-quote' }, h(QuotePreview, { text: ann.quote })) : null,
          h('p', { className: 'mmp-ann-note' }, ann.note))))
      }

      function AnnotationModal({ draft, onClose, onSave, busy, t }) {
        const [intent, setIntent] = React.useState(draft.intent || 'fix')
        const [note, setNote] = React.useState(draft.note || '')
        const [err, setErr] = React.useState('')

        const submit = async () => {
          const clean = note.trim()
          if (!clean) { setErr(t('annNoteReq')); return }
          setErr('')
          try {
            await onSave({ ...draft, intent, note: clean })
          } catch (error) {
            setErr(error?.message || String(error))
          }
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') {
            e.preventDefault()
            if (!busy) onClose()
            return
          }
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            if (!busy) void submit()
          }
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: draft.annotationId ? t('annModalEditTitle') : t('annModalAddTitle'),
          closeLabel: t('close'),
          className: 'mmp-modal',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void submit() }, t('save'))),
        },
        h('div', { className: 'mmp-col mmp-gap-md' },
          h('div', { className: 'mmp-meta-line' },
            h('span', { className: 'mmp-field-lbl' }, t('annTarget')),
            h('span', { className: 'mmp-target-val' }, draft.targetLabel || t('tabBrief'))),
          draft.quote ? h(QuotePreview, { text: draft.quote }) : null,
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('span', { className: 'mmp-field-lbl' }, t('annIntentLabel')),
            h('div', { className: 'mmp-intent-grid' },
              INTENTS.map(item => h(Button, {
                key: item,
                size: 'sm',
                variant: intent === item ? 'primary' : 'outline',
                onClick: () => setIntent(item),
              }, intentLabel(item, t)))),
            h('span', { className: 'mmp-caption' }, intentDesc(intent, t))),
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-ann-note' }, t('annNoteLabel')),
            h('textarea', {
              id: 'mmp-ann-note',
              className: 'mmp-textarea',
              value: note,
              placeholder: t('annNotePh'),
              rows: 4,
              autoFocus: true,
              disabled: busy,
              onChange: e => { setNote(e.target.value); if (err) setErr('') },
              onKeyDown,
            }),
            h('span', { className: 'mmp-caption' }, t('annShortcutHint'))),
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null))
      }

      function AttachFileModal({ onClose, onAdd, busy, t }) {
        const [path, setPath] = React.useState('')
        const [label, setLabel] = React.useState('')
        const [err, setErr] = React.useState('')

        const submit = async () => {
          const cleanPath = path.trim()
          if (!cleanPath) { setErr(t('addFilePathReq')); return }
          setErr('')
          try {
            await onAdd({ path: cleanPath, label: label.trim() || undefined })
          } catch (error) {
            setErr(error?.message || String(error))
          }
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') {
            e.preventDefault()
            if (!busy) onClose()
            return
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            if (!busy) void submit()
          }
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('addFileTitle'),
          closeLabel: t('close'),
          className: 'mmp-modal',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void submit() }, t('add'))),
        },
        h('div', { className: 'mmp-col mmp-gap-md' },
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-att-path' }, t('addFilePathLabel')),
            h(Input, {
              id: 'mmp-att-path',
              value: path,
              placeholder: t('addFilePathPh'),
              disabled: busy,
              onChange: e => { setPath(e.target.value); if (err) setErr('') },
              onKeyDown,
            })),
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-att-lbl' }, t('addFileLabelLabel')),
            h(Input, {
              id: 'mmp-att-lbl',
              value: label,
              placeholder: t('addFileLabelPh'),
              disabled: busy,
              onChange: e => setLabel(e.target.value),
              onKeyDown,
            })),
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null))
      }

      function DispatchModal({ memorial, mode, observedVersion, draftItems, rt, onClose, onConfirm, onOpenSession, busy, t }) {
        const [extraNote, setExtraNote] = React.useState('')
        const [err, setErr] = React.useState('')
        const preview = buildFeedbackPreview(memorial, draftItems, mode, extraNote, observedVersion)
        const isAsk = mode === 'ask-only'
        const rtInfo = runtimeMeta(memorial.sessionId, rt, t)

        const confirm = async () => {
          if (!preview) { setErr(t('dispatchNeedContent')); return }
          setErr('')
          try {
            await onConfirm({ mode, extraNote: extraNote.trim(), observedVersion })
          } catch (error) {
            setErr(error?.code === 'session_busy' ? t('dispatchBusyErr') : (error?.message || String(error)))
          }
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') {
            e.preventDefault()
            if (!busy) onClose()
            return
          }
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            if (!busy && preview && !rtInfo.busy) void confirm()
          }
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: isAsk ? t('dispatchAskTitle') : t('dispatchReviseTitle'),
          closeLabel: t('close'),
          className: 'mmp-modal mmp-modal-lg',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, {
              size: 'sm',
              variant: 'primary',
              disabled: busy || !preview || rtInfo.busy,
              icon: h(IconPaperPlaneOutlineRegular, { size: 14 }),
              onClick: () => void confirm(),
            }, busy ? t('dispatchSending') : (isAsk ? t('dispatchConfirmAsk') : t('dispatchConfirmRevise')))),
        },
        h('div', { className: 'mmp-col mmp-gap-md' },
          h('div', { className: 'mmp-dispatch-facts' },
            h('div', { className: 'mmp-fact' },
              h('span', { className: 'mmp-field-lbl' }, t('dispatchTarget')),
              h('span', { className: 'mmp-fact-val' }, memorial.sessionTitle || memorial.sessionId)),
            h('div', { className: 'mmp-fact' },
              h('span', { className: 'mmp-field-lbl' }, t('dispatchObserved')),
              h('span', { className: 'mmp-fact-val' }, `v${observedVersion}`))),
          h('div', { className: `mmp-boundary${isAsk ? ' is-ask' : ''}` },
            h(IconInfoOutlineRegular, { size: 15 }),
            h('span', null, isAsk ? t('dispatchBoundaryAsk') : t('dispatchBoundaryRevise'))),
          rtInfo.busy ? h('div', { className: 'mmp-warn-box', role: 'alert' },
            h('span', null, t('dispatchBusyErr')),
            h(Button, { size: 'sm', variant: 'outline', onClick: () => { onClose(); onOpenSession() } }, t('openSession'))) : null,
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-disp-extra' }, t('dispatchExtraLabel')),
            h('textarea', {
              id: 'mmp-disp-extra',
              className: 'mmp-textarea',
              value: extraNote,
              placeholder: t('dispatchExtraPh'),
              rows: 3,
              disabled: busy,
              onChange: e => { setExtraNote(e.target.value); if (err) setErr('') },
              onKeyDown,
            })),
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('span', { className: 'mmp-field-lbl' }, t('dispatchPreviewLabel')),
            preview
              ? h(CodeBlock, {
                code: preview,
                lang: 'markdown',
                showHeader: false,
                copyLabel: t('copyCode'),
                copiedLabel: t('copiedCode'),
                className: 'mmp-preview-code',
              })
              : h('p', { className: 'mmp-caption' }, t('dispatchNeedContent'))),
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null))
      }

      function ArtifactPane({ memorial, revision, att, cache, onLoadArtifact, onRemoveAttachment, onAnnotate, annotations, onEditAnn, onDeleteAnn, onRequeueAnn, busy, t }) {
        const cacheKey = `${memorial.id}:${revision.version}:${att.id}`
        const entry = cache[cacheKey]

        React.useEffect(() => {
          if (att.kind === 'diff') return
          if (!entry) onLoadArtifact(memorial.id, att.id, revision.version)
        }, [cacheKey, att.kind, entry])

        const targetId = `att:${att.id}`
        const inlineAnns = annotations.filter(a => a.targetId === targetId)

        if (att.kind === 'diff') {
          return h('section', {
            className: 'mmp-section-card',
            'data-memorial-target-id': targetId,
            'data-memorial-target-label': att.label,
          },
          h('div', { className: 'mmp-sec-head' },
            h('div', { className: 'mmp-row' },
              h(IconFilesDiffOutlineRegular, { size: 16 }),
              h('h3', { className: 'mmp-sec-title' }, att.label),
              att.fileCount !== undefined ? h(Tag, { tone: 'neutral' }, tf(t, 'diffFilesCount', { n: att.fileCount })) : null),
            h('div', { className: 'mmp-row' },
              h(Button, {
                size: 'sm', variant: 'ghost', icon: h(IconEditOutlineRegular, { size: 13 }),
                onClick: () => onAnnotate({ targetId, targetLabel: att.label, quote: '', intent: 'fix' }),
              }, t('annotate')),
              wrapTip(t('removeAttachment'), h(Button, {
                size: 'sm', variant: 'ghost', disabled: busy, 'aria-label': t('removeAttachment'),
                icon: h(IconTrashOutlineRegular, { size: 13 }),
                onClick: () => onRemoveAttachment(att.id),
              })))),
          h('p', { className: 'mmp-body-note' }, t('diffCardDesc')),
          h('div', { className: 'mmp-row' },
            h(Button, {
              size: 'sm', variant: 'primary',
              disabled: !memorial.sessionId,
              icon: h(IconRightUpOutlineRegular, { size: 14 }),
              onClick: () => openAttachmentInSidebar(memorial, att),
            }, t('openDiffInSidebar'))),
          h(InlineAnnotations, { items: inlineAnns, onEdit: onEditAnn, onDelete: onDeleteAnn, onRequeue: onRequeueAnn, busy, t }))
        }

        const artifact = entry?.data ?? null
        return h('section', {
          className: 'mmp-section-card',
          'data-memorial-target-id': targetId,
          'data-memorial-target-label': att.label,
        },
        h('div', { className: 'mmp-sec-head' },
          h('div', { className: 'mmp-row mmp-min0' },
            att.kind === 'plan'
              ? h(IconPlanOutlineRegular, { size: 16 })
              : h(FileTypeIcon, { path: att.path || att.label, size: 16 }),
            h('h3', { className: 'mmp-sec-title mmp-ellip' }, att.label),
            artifact?.truncated ? h(Tag, { tone: 'warning' }, t('artifactTruncated')) : null),
          h('div', { className: 'mmp-row' },
            att.path && memorial.sessionId ? h(Button, {
              size: 'sm', variant: 'outline',
              icon: h(IconRightUpOutlineRegular, { size: 13 }),
              onClick: () => openAttachmentInSidebar(memorial, att),
            }, att.kind === 'canvas' ? t('openCanvasInSidebar') : t('openInSidebar')) : null,
            h(Button, {
              size: 'sm', variant: 'ghost',
              icon: h(IconEditOutlineRegular, { size: 13 }),
              onClick: () => onAnnotate({ targetId, targetLabel: att.label, quote: '', intent: 'fix' }),
            }, t('annotate')),
            wrapTip(t('removeAttachment'), h(Button, {
              size: 'sm', variant: 'ghost', disabled: busy, 'aria-label': t('removeAttachment'),
              icon: h(IconTrashOutlineRegular, { size: 13 }),
              onClick: () => onRemoveAttachment(att.id),
            })))),
        att.path ? h('div', { className: 'mmp-path-row' }, h(PathLabel, { path: att.path })) : null,
        att.description ? h('p', { className: 'mmp-body-note' }, att.description) : null,
        entry?.loading ? h('p', { className: 'mmp-caption' }, t('artifactLoading'))
          : entry?.error ? h('p', { className: 'mmp-err', role: 'alert' }, entry.error || t('artifactError'))
            : artifact?.kind === 'binary'
              ? h('p', { className: 'mmp-body-note' }, tf(t, 'artifactBinary', { size: formatBytes(artifact.size) }))
              : artifact?.kind === 'markdown'
                ? h('div', { className: 'mmp-md-wrap' }, h(MarkdownText, { text: artifact.content || '' }))
                : artifact?.content
                  ? h(CodeBlock, {
                    code: artifact.content,
                    lang: langFromPath(artifact.path || att.path || att.label),
                    copyLabel: t('copyCode'),
                    copiedLabel: t('copiedCode'),
                    className: 'mmp-art-code',
                  })
                  : null,
        h(InlineAnnotations, { items: inlineAnns, onEdit: onEditAnn, onDelete: onDeleteAnn, onRequeue: onRequeueAnn, busy, t }))
      }

      function MemorialReader({ memorial, rt, onBack, showInboxLink, t }) {
        const [viewedVersionById, setViewedVersionById] = React.useState({})
        const [activeTab, setActiveTab] = React.useState('brief')
        const [versionMenuOpen, setVersionMenuOpen] = React.useState(false)
        const [artifactCache, setArtifactCache] = React.useState({})
        const [annModal, setAnnModal] = React.useState(null)
        const [attachModal, setAttachModal] = React.useState(false)
        const [generateModal, setGenerateModal] = React.useState(false)
        const [dispatchMode, setDispatchMode] = React.useState(null)
        const [deleteModal, setDeleteModal] = React.useState(false)
        const [trayExpanded, setTrayExpanded] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [toast, setToast] = React.useState(null)
        const [selectionPill, setSelectionPill] = React.useState(null)
        const readerRef = React.useRef(null)
        const toastSeqRef = React.useRef(0)

        const showToast = (text, tone) => {
          toastSeqRef.current += 1
          setToast({ id: toastSeqRef.current, text, tone })
        }

        const revisions = memorial.revisions ?? []
        const latestRev = revisions[revisions.length - 1]
        const trackedVer = viewedVersionById[memorial.id]
        const viewedVersion = trackedVer && revisions.some(r => r.version === trackedVer)
          ? trackedVer
          : memorial.currentVersion

        React.useEffect(() => {
          setViewedVersionById(prev => (prev[memorial.id] ? prev : { ...prev, [memorial.id]: memorial.currentVersion }))
          setActiveTab('brief')
          setSelectionPill(null)
        }, [memorial.id])

        const revision = revisions.find(r => r.version === viewedVersion) ?? latestRev
        const hasNewerVersion = memorial.currentVersion > viewedVersion

        const attachments = revision?.attachments ?? []
        const activeAtt = activeTab.startsWith('att:')
          ? attachments.find(a => `att:${a.id}` === activeTab) ?? null
          : null

        React.useEffect(() => {
          if (activeTab !== 'brief' && !activeAtt) setActiveTab('brief')
        }, [activeTab, activeAtt])

        const loadArtifact = React.useCallback((memorialId, attachmentId, version) => {
          const key = `${memorialId}:${version}:${attachmentId}`
          setArtifactCache(prev => (prev[key] ? prev : { ...prev, [key]: { loading: true, data: null, error: null } }))
          void store.readArtifact(memorialId, attachmentId, version).then(
            data => setArtifactCache(prev => ({ ...prev, [key]: { loading: false, data, error: null } })),
            error => setArtifactCache(prev => ({ ...prev, [key]: { loading: false, data: null, error: error?.message || t('artifactError') } })),
          )
        }, [t])

        const handleSelection = React.useCallback(() => {
          if (typeof window === 'undefined') return
          const root = readerRef.current
          const sel = window.getSelection?.()
          if (!root || !sel || sel.rangeCount === 0 || sel.isCollapsed) {
            setSelectionPill(null)
            return
          }
          const quote = sel.toString().trim()
          if (quote.length < 2) { setSelectionPill(null); return }
          const anchorNode = sel.anchorNode
          if (!anchorNode || !root.contains(anchorNode)) { setSelectionPill(null); return }
          const hostEl = anchorNode.nodeType === 1 ? anchorNode : anchorNode.parentElement
          const targetEl = hostEl?.closest?.('[data-memorial-target-id]') ?? null
          const targetId = targetEl?.getAttribute('data-memorial-target-id') || 'brief'
          const targetLabel = targetEl?.getAttribute('data-memorial-target-label') || memorial.title
          const range = sel.getRangeAt(0)
          const rect = range.getBoundingClientRect?.()
          const rootRect = root.getBoundingClientRect?.()
          if (!rect || !rootRect || (rect.width === 0 && rect.height === 0)) { setSelectionPill(null); return }
          setSelectionPill({
            quote: quote.slice(0, 1000),
            targetId,
            targetLabel,
            top: Math.max(8, rect.top - rootRect.top + root.scrollTop - 38),
            left: Math.min(Math.max(12, rect.left - rootRect.left), Math.max(12, rootRect.width - 170)),
          })
        }, [memorial.title])

        const runOp = async (op, successToast) => {
          setBusy(true)
          try {
            const res = await store.operate(op)
            if (successToast) showToast(successToast, 'success')
            return res
          } catch (error) {
            showToast(error?.message || String(error))
            throw error
          } finally {
            setBusy(false)
          }
        }

        const handleToggleOption = async (sec, optionId) => {
          const current = Array.isArray(memorial.pickedOptions?.[sec.id]) ? memorial.pickedOptions[sec.id] : []
          let next
          if (sec.multiSelect) {
            next = current.includes(optionId) ? current.filter(id => id !== optionId) : [...current, optionId]
          } else {
            next = current.includes(optionId) ? [] : [optionId]
          }
          await runOp({ action: 'set_picked_options', memorialId: memorial.id, sectionId: sec.id, optionIds: next })
        }

        const handleSaveAnnotation = async draft => {
          if (draft.annotationId) {
            await runOp({
              action: 'update_annotation',
              memorialId: memorial.id,
              annotationId: draft.annotationId,
              intent: draft.intent,
              note: draft.note,
            })
          } else {
            await runOp({
              action: 'add_annotation',
              memorialId: memorial.id,
              observedVersion: viewedVersion,
              targetId: draft.targetId,
              targetLabel: draft.targetLabel,
              quote: draft.quote,
              intent: draft.intent,
              note: draft.note,
            })
          }
          setAnnModal(null)
          setSelectionPill(null)
        }

        const handleToggleReviewStatus = async () => {
          const nextStatus = memorial.reviewStatus === 'done'
            ? (hasDecisionInRevision(latestRev) ? 'needs-decision' : 'unread')
            : 'done'
          await runOp(
            { action: 'set_review_status', memorialId: memorial.id, reviewStatus: nextStatus },
            nextStatus === 'done' ? t('approvedToast') : t('reopenedToast'),
          )
        }

        const handleCollect = async () => {
          if (!memorial.sessionId) return
          setBusy(true)
          try {
            await store.collect(memorial.sessionId)
            showToast(t('collectedToast'), 'success')
          } catch (error) {
            showToast(error?.message || String(error))
          } finally {
            setBusy(false)
          }
        }

        const handleDispatch = async ({ mode, extraNote, observedVersion: obsVer }) => {
          setBusy(true)
          try {
            await store.dispatch({ memorialId: memorial.id, mode, extraNote, observedVersion: obsVer })
            setDispatchMode(null)
            showToast(t('dispatchSentToast'), 'success')
          } finally {
            setBusy(false)
          }
        }

        const handleCopySummary = async () => {
          const s = revision?.summary ?? {}
          const lines = [
            `# ${memorial.title} (v${revision?.version ?? memorial.currentVersion})`,
            s.conclusion ? `Conclusion: ${s.conclusion}` : '',
            s.impact ? `Impact: ${s.impact}` : '',
            s.unverified ? `Unverified: ${s.unverified}` : '',
            s.decisionPrompt ? `Decision: ${s.decisionPrompt}` : '',
          ].filter(Boolean).join('\n\n')
          const ok = await copyToClipboard(lines)
          showToast(ok ? t('copied') : t('copyFailed'), ok ? 'success' : undefined)
        }

        const allAnns = memorial.annotations ?? []
        const draftAnns = allAnns.filter(a => a.state === 'draft')
        const enabledDrafts = draftAnns.filter(a => a.enabled)
        const sentAnns = allAnns.filter(a => a.state === 'sent')
        const reviewMeta = reviewStatusMeta(memorial.reviewStatus, t)
        const evMeta = summarizeEvidence(revision?.evidence, t)
        const rtInfo = runtimeMeta(memorial.sessionId, rt, t)
        const sideChatAvailable = hasSidebarTab('side-chat')
        const dispatchDisabled = busy || !memorial.sessionId || rtInfo.busy
        const dispatchTip = !memorial.sessionId ? t('unlinkedTip') : (rtInfo.busy ? t('busyTip') : '')

        const evidenceById = new Map((revision?.evidence ?? []).map(item => [item.id, item]))
        const hasEvidenceSection = (revision?.sections ?? []).some(s => s.type === 'evidence-list')

        const renderEvidenceList = (items, targetId, targetLabel) => {
          const inlineAnns = allAnns.filter(a => a.targetId === targetId)
          return h('section', {
            key: targetId,
            className: 'mmp-section-card',
            'data-memorial-target-id': targetId,
            'data-memorial-target-label': targetLabel,
          },
          h('div', { className: 'mmp-sec-head' },
            h('div', { className: 'mmp-row' },
              h(IconCheckCircleOutlineRegular, { size: 15 }),
              h('h3', { className: 'mmp-sec-title' }, targetLabel)),
            h(Button, {
              size: 'sm', variant: 'ghost', icon: h(IconEditOutlineRegular, { size: 13 }),
              onClick: () => setAnnModal({ targetId, targetLabel, quote: '', intent: 'evidence' }),
            }, t('annotate'))),
          h('div', { className: 'mmp-ev-list' },
            items.map(ev => {
              const evAnns = allAnns.filter(a => a.targetId === `ev:${ev.id}`)
              return h('div', {
                key: ev.id,
                className: `mmp-ev-item is-${evidenceTone(ev.status)}`,
                'data-memorial-target-id': `ev:${ev.id}`,
                'data-memorial-target-label': ev.claim.slice(0, 60),
              },
              h('div', { className: 'mmp-ev-top' },
                h(Tag, { tone: evidenceTone(ev.status) }, evidenceLabel(ev.status, t)),
                h('span', { className: 'mmp-ev-claim' }, ev.claim)),
              ev.detail ? h('p', { className: 'mmp-ev-detail' }, ev.detail) : null,
              h('div', { className: 'mmp-ev-meta' },
                ev.reportedBy ? h('span', null, tf(t, 'evReportedBy', { by: ev.reportedBy })) : null,
                ev.subject ? h('span', null, tf(t, 'evSubject', { subject: ev.subject })) : null,
                ev.scope ? h('span', null, tf(t, 'evScope', { scope: ev.scope })) : null,
                ev.sourcePath && memorial.sessionId
                  ? h(Button, {
                    size: 'sm', variant: 'ghost',
                    icon: h(IconRightUpOutlineRegular, { size: 12 }),
                    onClick: () => openFileInSidebar(memorial, ev.sourcePath),
                  }, h(PathLabel, { path: ev.sourcePath }))
                  : (ev.sourcePath ? h(PathLabel, { path: ev.sourcePath }) : null),
                ev.sourceUrl
                  ? h('a', { href: ev.sourceUrl, target: '_blank', rel: 'noopener noreferrer', className: 'mmp-link' }, ev.sourceUrl)
                  : null),
              h('div', { className: 'mmp-ev-actions' },
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconEditOutlineRegular, { size: 12 }),
                  onClick: () => setAnnModal({ targetId: `ev:${ev.id}`, targetLabel: ev.claim.slice(0, 60), quote: ev.claim, intent: 'fix' }),
                }, t('annotate')),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconWarningTriangleOutlineRegular, { size: 12 }),
                  onClick: () => setAnnModal({ targetId: `ev:${ev.id}`, targetLabel: ev.claim.slice(0, 60), quote: ev.claim, intent: 'evidence' }),
                }, t('requestEvidence'))),
              h(InlineAnnotations, {
                items: evAnns,
                onEdit: a => setAnnModal({ annotationId: a.id, targetId: a.targetId, targetLabel: a.targetLabel, quote: a.quote, intent: a.intent, note: a.note }),
                onDelete: a => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
                onRequeue: a => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }),
                busy, t,
              }))
            })),
          h(InlineAnnotations, {
            items: inlineAnns,
            onEdit: a => setAnnModal({ annotationId: a.id, targetId: a.targetId, targetLabel: a.targetLabel, quote: a.quote, intent: a.intent, note: a.note }),
            onDelete: a => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
            onRequeue: a => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }),
            busy, t,
          }))
        }

        const renderSection = sec => {
          const targetId = `sec:${sec.id}`
          const inlineAnns = allAnns.filter(a => a.targetId === targetId)

          if (sec.type === 'evidence-list') {
            const list = sec.evidenceIds?.length
              ? sec.evidenceIds.map(id => evidenceById.get(id)).filter(Boolean)
              : (revision?.evidence ?? [])
            return renderEvidenceList(list, targetId, sec.title)
          }

          if (sec.type === 'markdown') {
            return h('section', {
              key: sec.id,
              className: 'mmp-section-card',
              'data-memorial-target-id': targetId,
              'data-memorial-target-label': sec.title,
            },
            h('div', { className: 'mmp-sec-head' },
              h('div', { className: 'mmp-row' },
                h(IconListPenOutlineRegular, { size: 15 }),
                h('h3', { className: 'mmp-sec-title' }, sec.title)),
              h(Button, {
                size: 'sm', variant: 'ghost', icon: h(IconEditOutlineRegular, { size: 13 }),
                onClick: () => setAnnModal({ targetId, targetLabel: sec.title, quote: '', intent: 'fix' }),
              }, t('annotate'))),
            h('div', { className: 'mmp-md-wrap' }, h(MarkdownText, { text: sec.body || '' })),
            h(InlineAnnotations, {
              items: inlineAnns,
              onEdit: a => setAnnModal({ annotationId: a.id, targetId: a.targetId, targetLabel: a.targetLabel, quote: a.quote, intent: a.intent, note: a.note }),
              onDelete: a => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
              onRequeue: a => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }),
              busy, t,
            }))
          }

          if (sec.type === 'comparison') {
            const dims = sec.dimensions ?? []
            const cands = sec.candidates ?? []
            return h('section', {
              key: sec.id,
              className: 'mmp-section-card',
              'data-memorial-target-id': targetId,
              'data-memorial-target-label': sec.title,
            },
            h('div', { className: 'mmp-sec-head' },
              h('div', { className: 'mmp-row' },
                h(IconLayersOutlineRegular, { size: 15 }),
                h('h3', { className: 'mmp-sec-title' }, sec.title)),
              h(Button, {
                size: 'sm', variant: 'ghost', icon: h(IconEditOutlineRegular, { size: 13 }),
                onClick: () => setAnnModal({ targetId, targetLabel: sec.title, quote: '', intent: 'spec' }),
              }, t('annotate'))),
            h('div', { className: 'mmp-table-wrap' },
              h('table', { className: 'mmp-comp-table' },
                h('thead', null,
                  h('tr', null,
                    h('th', null, t('compDimension')),
                    cands.map(c => h('th', { key: c.id },
                      h('div', { className: 'mmp-comp-cand' },
                        h('span', { className: 'mmp-comp-title' }, c.title),
                        c.summary ? h('span', { className: 'mmp-comp-sub' }, c.summary) : null))))),
                h('tbody', null,
                  dims.length > 0
                    ? dims.map((dim, di) => h('tr', { key: `${sec.id}-d-${di}` },
                      h('th', { scope: 'row' }, dim),
                      cands.map(c => h('td', { key: `${c.id}-${di}` }, c.cells?.[di] ?? '—'))))
                    : h('tr', null,
                      h('th', { scope: 'row' }, t('qConclusion')),
                      cands.map(c => h('td', { key: c.id }, c.summary || c.cells?.join(' · ') || '—')))))),
            h(InlineAnnotations, {
              items: inlineAnns,
              onEdit: a => setAnnModal({ annotationId: a.id, targetId: a.targetId, targetLabel: a.targetLabel, quote: a.quote, intent: a.intent, note: a.note }),
              onDelete: a => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
              onRequeue: a => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }),
              busy, t,
            }))
          }

          if (sec.type === 'decision') {
            const picked = Array.isArray(memorial.pickedOptions?.[sec.id]) ? memorial.pickedOptions[sec.id] : []
            return h('section', {
              key: sec.id,
              className: 'mmp-section-card mmp-decision-card',
              'data-memorial-target-id': targetId,
              'data-memorial-target-label': sec.title,
            },
            h('div', { className: 'mmp-sec-head' },
              h('div', { className: 'mmp-row mmp-wrap' },
                h(IconCheckOutlineRegular, { size: 15 }),
                h('h3', { className: 'mmp-sec-title' }, sec.title),
                h(Tag, { tone: 'quiet' }, sec.multiSelect ? t('decisionMultiHint') : t('decisionSingleHint'))),
              h(Button, {
                size: 'sm', variant: 'ghost', icon: h(IconEditOutlineRegular, { size: 13 }),
                onClick: () => setAnnModal({ targetId, targetLabel: sec.title, quote: '', intent: 'spec' }),
              }, t('annotate'))),
            sec.prompt ? h('p', { className: 'mmp-body-note' }, sec.prompt) : null,
            h('div', { className: 'mmp-local-hint' }, h(Tag, { tone: 'quiet' }, t('decisionLocalHint'))),
            h('div', { className: 'mmp-opt-grid' },
              (sec.options ?? []).map(opt => {
                const selected = picked.includes(opt.id)
                return h('button', {
                  key: opt.id,
                  type: 'button',
                  className: `mmp-opt-card${selected ? ' is-picked' : ''}`,
                  'aria-pressed': selected,
                  disabled: busy,
                  onClick: () => void handleToggleOption(sec, opt.id),
                },
                h('div', { className: 'mmp-opt-top' },
                  h('span', { className: `mmp-opt-mark${selected ? ' is-picked' : ''}`, 'aria-hidden': true },
                    selected ? h(IconCheckOutlineRegular, { size: 12 }) : null),
                  h('span', { className: 'mmp-opt-title' }, opt.title),
                  opt.recommended ? h(Tag, { tone: 'success' }, t('decisionRecommended')) : null),
                opt.description ? h('p', { className: 'mmp-opt-desc' }, opt.description) : null)
              })),
            h(InlineAnnotations, {
              items: inlineAnns,
              onEdit: a => setAnnModal({ annotationId: a.id, targetId: a.targetId, targetLabel: a.targetLabel, quote: a.quote, intent: a.intent, note: a.note }),
              onDelete: a => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
              onRequeue: a => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }),
              busy, t,
            }))
          }

          return null
        }

        const tabItems = [
          { id: 'mmp-tab-brief', panelId: 'mmp-panel-body', value: 'brief', label: t('tabBrief') },
          ...attachments.map(att => ({
            id: `mmp-tab-${att.id}`,
            panelId: 'mmp-panel-body',
            value: `att:${att.id}`,
            label: att.label,
          })),
        ]

        const heroAnns = allAnns.filter(a => a.targetId === 'brief')

        const reviseBtn = h(Button, {
          size: 'sm',
          variant: 'primary',
          disabled: dispatchDisabled,
          icon: h(IconPaperPlaneOutlineRegular, { size: 14 }),
          onClick: () => setDispatchMode('revise'),
        }, t('actionRevise'))

        const askBtn = h(Button, {
          size: 'sm',
          variant: 'outline',
          disabled: dispatchDisabled,
          icon: h(IconQuestionOutlineRegular, { size: 14 }),
          onClick: () => setDispatchMode('ask-only'),
        }, t('actionAskOnly'))

        return h('div', { className: 'mmp-reader-shell' },
          toast && Toast ? h(Toast, {
            key: toast.id,
            text: toast.text,
            tone: toast.tone,
            holdMs: 2600,
            onDone: () => setToast(null),
          }) : null,
          h('div', {
            ref: readerRef,
            className: 'mmp-reader-scroll',
            onMouseUp: handleSelection,
            onKeyUp: handleSelection,
          },
          selectionPill ? h('div', {
            className: 'mmp-sel-float',
            style: { top: `${selectionPill.top}px`, left: `${selectionPill.left}px` },
          },
          h(Button, {
            size: 'sm',
            variant: 'primary',
            icon: h(IconEditOutlineRegular, { size: 13 }),
            onMouseDown: e => e.preventDefault(),
            onClick: () => setAnnModal({
              targetId: selectionPill.targetId,
              targetLabel: selectionPill.targetLabel,
              quote: selectionPill.quote,
              intent: 'fix',
            }),
          }, t('annotateSelection'))) : null,

          h('div', { className: 'mmp-reader-inner' },
            hasNewerVersion ? h('div', { className: 'mmp-version-banner', role: 'status' },
              h('span', null, tf(t, 'newVersionBanner', { latest: memorial.currentVersion, viewed: viewedVersion })),
              h(Button, {
                size: 'sm', variant: 'primary',
                onClick: () => setViewedVersionById(prev => ({ ...prev, [memorial.id]: memorial.currentVersion })),
              }, tf(t, 'switchToLatest', { latest: memorial.currentVersion }))) : null,

            h('div', { className: 'mmp-topbar' },
              h('div', { className: 'mmp-row mmp-min0' },
                onBack ? h(Button, {
                  size: 'sm', variant: 'ghost', className: 'mmp-mobile-back',
                  icon: h(IconChevronLeftOutlineRegular, { size: 15 }),
                  onClick: onBack,
                }, t('backToList')) : null,
                showInboxLink ? h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconMemorial, { size: 14 }),
                  onClick: () => store.openPanel(memorial.id),
                }, t('openInbox')) : null),
              h('div', { className: 'mmp-row mmp-wrap' },
                revisions.length > 1 ? h(Menu, {
                  open: versionMenuOpen,
                  onClose: () => setVersionMenuOpen(false),
                  portal: true,
                  dense: true,
                  selectedId: `v:${viewedVersion}`,
                  anchor: h(Button, {
                    size: 'sm', variant: 'outline',
                    onClick: () => setVersionMenuOpen(v => !v),
                  }, tf(t, 'versionSwitchLabel', { v: viewedVersion }), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: revisions.toReversed().map(r => ({
                    id: `v:${r.version}`,
                    label: `v${r.version} · ${formatRelTime(r.capturedAt, t)}`,
                  })),
                  onSelect: itemId => {
                    setVersionMenuOpen(false)
                    const nextV = Number.parseInt(itemId.replace(/^v:/, ''), 10)
                    if (Number.isInteger(nextV)) setViewedVersionById(prev => ({ ...prev, [memorial.id]: nextV }))
                  },
                }) : h(Tag, { tone: 'quiet' }, `v${revision?.version ?? memorial.currentVersion}`),
                memorial.sessionId ? h(Button, {
                  size: 'sm', variant: 'outline', disabled: busy,
                  icon: h(IconSparkleRegular, { size: 13 }),
                  onClick: () => setGenerateModal(true),
                }, t('regenerateBtn')) : null,
                memorial.sessionId ? h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: () => store.openSession(memorial.sessionId),
                }, t('openSession')) : null,
                wrapTip(t('copyBrief'), h(Button, {
                  size: 'sm', variant: 'ghost', 'aria-label': t('copyBrief'),
                  icon: h(IconCopyOutlineRegular, { size: 14 }),
                  onClick: () => void handleCopySummary(),
                })),
                wrapTip(t('deleteMemorial'), h(Button, {
                  size: 'sm', variant: 'ghost', 'aria-label': t('deleteMemorial'),
                  icon: h(IconTrashOutlineRegular, { size: 14 }),
                  onClick: () => setDeleteModal(true),
                })))),

            h('header', {
              className: 'mmp-hero',
              'data-memorial-target-id': 'brief',
              'data-memorial-target-label': memorial.title,
            },
            h('div', { className: 'mmp-hero-head' },
              h('div', { className: 'mmp-col mmp-gap-xs mmp-min0' },
                h('h1', { className: 'mmp-title' }, memorial.title),
                h('div', { className: 'mmp-status-strip' },
                  h(Tag, { tone: reviewMeta.tone, className: reviewMeta.isDecision ? 'mmp-decision-tag' : undefined }, reviewMeta.text),
                  h(Tag, { tone: evMeta.tone }, evMeta.text),
                  h('span', { className: 'mmp-rt-pill' },
                    h(StateDot, { state: rtInfo.dot, size: rtInfo.dot === 'running' ? 10 : 7 }),
                    h('span', null, rtInfo.label)),
                  revision?.capturedAt ? h('span', { className: 'mmp-caption' }, formatRelTime(revision.capturedAt, t)) : null)),
              h(Button, {
                size: 'sm', variant: 'ghost',
                icon: h(IconEditOutlineRegular, { size: 13 }),
                onClick: () => setAnnModal({ targetId: 'brief', targetLabel: memorial.title, quote: '', intent: 'fix' }),
              }, t('annotateSummary'))),

            h('div', { className: 'mmp-hero-grid' },
              h('div', { className: 'mmp-q-card is-conclusion' },
                h('span', { className: 'mmp-q-lbl' }, t('qConclusion')),
                h('div', { className: 'mmp-q-body' }, h(MarkdownText, { text: revision?.summary?.conclusion || '' }))),
              h('div', { className: 'mmp-q-card' },
                h('span', { className: 'mmp-q-lbl' }, t('qImpact')),
                revision?.summary?.impact
                  ? h('div', { className: 'mmp-q-body' }, h(MarkdownText, { text: revision.summary.impact }))
                  : h('p', { className: 'mmp-caption' }, t('noImpact'))),
              h('div', { className: `mmp-q-card${revision?.summary?.unverified ? ' is-warn' : ''}` },
                h('span', { className: 'mmp-q-lbl' }, t('qUnverified')),
                revision?.summary?.unverified
                  ? h('div', { className: 'mmp-q-body' }, h(MarkdownText, { text: revision.summary.unverified }))
                  : h('p', { className: 'mmp-caption' }, t('noUnverified'))),
              h('div', { className: `mmp-q-card${revision?.summary?.decisionPrompt ? ' is-decision' : ''}` },
                h('span', { className: 'mmp-q-lbl' }, t('qDecision')),
                revision?.summary?.decisionPrompt
                  ? h('div', { className: 'mmp-q-body' }, h(MarkdownText, { text: revision.summary.decisionPrompt }))
                  : h('p', { className: 'mmp-caption' }, t('noDecision')))),
            memorial.lastDispatch?.summary ? h('div', { className: 'mmp-last-dispatch' },
              h('span', { className: 'mmp-caption' }, tf(t, 'lastDispatchLabel', { summary: memorial.lastDispatch.summary }))) : null,
            h(InlineAnnotations, {
              items: heroAnns,
              onEdit: a => setAnnModal({ annotationId: a.id, targetId: a.targetId, targetLabel: a.targetLabel, quote: a.quote, intent: a.intent, note: a.note }),
              onDelete: a => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
              onRequeue: a => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }),
              busy, t,
            })),

            h('div', { className: 'mmp-switcher-bar' },
              h('div', { className: 'mmp-switcher-tabs' },
                h(SegmentedTabs, {
                  size: 'sm',
                  label: t('tabsLabel'),
                  value: activeTab,
                  items: tabItems,
                  onChange: setActiveTab,
                })),
              h('div', { className: 'mmp-row' },
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconPlusOutlineRegular, { size: 13 }),
                  onClick: () => setAttachModal(true),
                }, t('addFileBtn')),
                memorial.sessionId ? wrapTip(t('recollectTip'), h(Button, {
                  size: 'sm', variant: 'ghost', disabled: busy,
                  icon: h(IconRefreshOutlineRegular, { size: 13 }),
                  onClick: () => void handleCollect(),
                })) : null)),

            h('div', { id: 'mmp-panel-body', className: 'mmp-col mmp-gap-md' },
              activeAtt
                ? h(ArtifactPane, {
                  memorial, revision, att: activeAtt, cache: artifactCache,
                  onLoadArtifact: loadArtifact,
                  onRemoveAttachment: attachmentId => void runOp({ action: 'remove_attachment', memorialId: memorial.id, attachmentId }),
                  onAnnotate: setAnnModal,
                  annotations: allAnns,
                  onEditAnn: a => setAnnModal({ annotationId: a.id, targetId: a.targetId, targetLabel: a.targetLabel, quote: a.quote, intent: a.intent, note: a.note }),
                  onDeleteAnn: a => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
                  onRequeueAnn: a => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }),
                  busy, t,
                })
                : h(React.Fragment, null,
                  (revision?.sections ?? []).length > 0
                    ? revision.sections.map(renderSection)
                    : (!revision?.evidence?.length ? h('p', { className: 'mmp-caption' }, t('sectionEmpty')) : null),
                  !hasEvidenceSection && (revision?.evidence?.length ?? 0) > 0
                    ? renderEvidenceList(revision.evidence, 'ev-default', t('evidenceSectionTitle'))
                    : null)))),

          h('footer', { className: 'mmp-tray' },
            trayExpanded ? h('div', { className: 'mmp-tray-drawer' },
              h('div', { className: 'mmp-tray-drawer-head' },
                h('span', { className: 'mmp-field-lbl' }, t('trayTitle')),
                h('div', { className: 'mmp-row' },
                  draftAnns.length > 0 ? h(Button, {
                    size: 'sm', variant: 'ghost', disabled: busy,
                    onClick: () => void runOp({ action: 'clear_draft_annotations', memorialId: memorial.id }),
                  }, t('trayClearDrafts')) : null,
                  h(Button, {
                    size: 'sm', variant: 'ghost', 'aria-label': t('close'),
                    icon: h(IconCloseOutlineRegular, { size: 14 }),
                    onClick: () => setTrayExpanded(false),
                  }))),
              draftAnns.length > 0
                ? h('div', { className: 'mmp-tray-list' },
                  draftAnns.map(ann => h('div', { key: ann.id, className: 'mmp-tray-item' },
                    h(Checkbox, {
                      checked: ann.enabled,
                      label: h('span', { className: 'mmp-sr' }, tf(t, 'trayEnableLabel', { id: ann.shortId })),
                      onChange: checked => void runOp({
                        action: 'update_annotation',
                        memorialId: memorial.id,
                        annotationId: ann.id,
                        enabled: checked,
                      }),
                    }),
                    h('div', { className: 'mmp-tray-copy' },
                      h('div', { className: 'mmp-row mmp-wrap' },
                        h('span', { className: 'mmp-ann-id' }, ann.shortId),
                        h(Tag, { tone: intentTone(ann.intent) }, intentLabel(ann.intent, t)),
                        h('span', { className: 'mmp-caption mmp-ellip' }, ann.targetLabel)),
                      h('p', { className: 'mmp-tray-note' }, ann.note)),
                    h('div', { className: 'mmp-row' },
                      h(Button, {
                        size: 'sm', variant: 'ghost', disabled: busy,
                        onClick: () => setAnnModal({ annotationId: ann.id, targetId: ann.targetId, targetLabel: ann.targetLabel, quote: ann.quote, intent: ann.intent, note: ann.note }),
                      }, t('annEdit')),
                      h(Button, {
                        size: 'sm', variant: 'ghost', disabled: busy, 'aria-label': t('annDelete'),
                        icon: h(IconTrashOutlineRegular, { size: 13 }),
                        onClick: () => void runOp({ action: 'remove_annotation', memorialId: memorial.id, annotationId: ann.id }),
                      })))))
                : h('p', { className: 'mmp-caption' }, t('trayEmpty')),
              sentAnns.length > 0 ? h(DisclosureRow, {
                title: tf(t, 'traySentHistory', { n: sentAnns.length }),
                expandable: true,
                expandOnRowClick: true,
              },
              h('div', { className: 'mmp-tray-list mmp-sent-list' },
                sentAnns.map(ann => h('div', { key: ann.id, className: 'mmp-tray-item is-sent' },
                  h('div', { className: 'mmp-tray-copy' },
                    h('div', { className: 'mmp-row mmp-wrap' },
                      h('span', { className: 'mmp-ann-id' }, ann.shortId),
                      h(Tag, { tone: 'quiet' }, `v${ann.observedVersion}`),
                      h(Tag, { tone: intentTone(ann.intent) }, intentLabel(ann.intent, t))),
                    h('p', { className: 'mmp-tray-note' }, ann.note)),
                  h(Button, {
                    size: 'sm', variant: 'outline', disabled: busy,
                    onClick: () => void runOp({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: ann.id }),
                  }, t('annRequeue')))))) : null) : null,

            h('div', { className: 'mmp-tray-bar' },
              h(Button, {
                size: 'sm',
                variant: 'ghost',
                icon: h(IconEditOutlineRegular, { size: 14 }),
                onClick: () => setTrayExpanded(v => !v),
              }, tf(t, 'traySummary', { enabled: enabledDrafts.length, sent: sentAnns.length })),
              h('div', { className: 'mmp-tray-actions' },
                h(Button, {
                  size: 'sm',
                  variant: memorial.reviewStatus === 'done' ? 'ghost' : 'outline',
                  disabled: busy,
                  icon: h(IconCheckCircleOutlineRegular, { size: 14 }),
                  onClick: () => void handleToggleReviewStatus(),
                }, memorial.reviewStatus === 'done' ? t('actionReopen') : t('actionApprove')),
                rtInfo.busy && memorial.sessionId ? h(Button, {
                  size: 'sm', variant: 'outline',
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: () => store.openSession(memorial.sessionId),
                }, t('openSession')) : null,
                dispatchTip ? wrapTip(dispatchTip, askBtn, 'top') : askBtn,
                sideChatAvailable ? h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconNewChatOutlineRegular, { size: 14 }),
                  onClick: () => ctx.sidebarRight?.openTab?.('side-chat'),
                }, t('actionSideChat')) : null,
                dispatchTip ? wrapTip(dispatchTip, reviseBtn, 'top') : reviseBtn))),

          annModal ? h(AnnotationModal, {
            draft: annModal,
            onClose: () => setAnnModal(null),
            onSave: handleSaveAnnotation,
            busy, t,
          }) : null,

          attachModal ? h(AttachFileModal, {
            onClose: () => setAttachModal(false),
            onAdd: async ({ path, label }) => {
              await runOp({ action: 'add_attachment', memorialId: memorial.id, path, label })
              setAttachModal(false)
            },
            busy, t,
          }) : null,

          generateModal && memorial.sessionId ? h(GenerateModal, {
            sessionId: memorial.sessionId,
            memorialId: memorial.id,
            onClose: () => setGenerateModal(false),
            onDone: json => {
              setGenerateModal(false)
              if (json?.memorial?.currentVersion) {
                setViewedVersionById(prev => ({ ...prev, [json.memorial.id]: json.memorial.currentVersion }))
              }
              const modelLabel = json?.route?.model || t('modelFollowSession')
              notify(tf(t, 'generatedToast', { v: json?.memorial?.currentVersion ?? memorial.currentVersion, model: modelLabel }), 'success')
            },
            t,
          }) : null,

          dispatchMode ? h(DispatchModal, {
            memorial,
            mode: dispatchMode,
            observedVersion: viewedVersion,
            draftItems: enabledDrafts,
            rt,
            onClose: () => setDispatchMode(null),
            onConfirm: handleDispatch,
            onOpenSession: () => store.openSession(memorial.sessionId),
            busy, t,
          }) : null,

          deleteModal ? h(Modal, {
            open: true,
            onClose: () => { if (!busy) setDeleteModal(false) },
            title: t('deleteConfirmTitle'),
            tone: 'warning',
            closeLabel: t('cancel'),
            className: 'mmp-modal',
            contentClassName: 'mmp-modal-body',
            footer: h(React.Fragment, null,
              h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: () => setDeleteModal(false) }, t('cancel')),
              h(Button, {
                size: 'sm', variant: 'primary', disabled: busy,
                onClick: async () => {
                  await runOp({ action: 'delete_memorial', memorialId: memorial.id })
                  setDeleteModal(false)
                },
              }, t('deleteBtn'))),
          }, h('p', { className: 'mmp-body-note' }, t('deleteConfirmBody'))) : null)
      }

      function InboxPage() {
        const t = useT()
        const snap = useSlice(store, s => ({
          loaded: s.loaded,
          loading: s.loading,
          error: s.error,
          memorials: s.state?.memorials ?? [],
          runtime: s.runtime ?? {},
          selectedId: s.selectedMemorialId,
        }), shallowEq)
        const [filter, setFilter] = React.useState('all')
        const [query, setQuery] = React.useState('')
        const [mobileView, setMobileView] = React.useState('list')

        React.useEffect(() => {
          if (!store.getSnapshot().loaded) void store.refresh()
        }, [])

        const filtered = React.useMemo(() => {
          const q = query.trim().toLowerCase()
          return snap.memorials.filter(item => {
            if (filter === 'pending' && item.reviewStatus === 'done') return false
            if (filter === 'decision' && item.reviewStatus !== 'needs-decision') return false
            if (filter === 'done' && item.reviewStatus !== 'done') return false
            if (!q) return true
            const latest = item.revisions?.[item.revisions.length - 1]
            return item.title.toLowerCase().includes(q)
              || (latest?.summary?.conclusion ?? '').toLowerCase().includes(q)
              || (item.sessionTitle ?? '').toLowerCase().includes(q)
          })
        }, [snap.memorials, filter, query])

        const active = snap.memorials.find(m => m.id === snap.selectedId) ?? filtered[0] ?? null

        const filterItems = [
          { id: 'mmp-f-all', panelId: 'mmp-inbox-list', value: 'all', label: t('fAll') },
          { id: 'mmp-f-pending', panelId: 'mmp-inbox-list', value: 'pending', label: t('fPending') },
          { id: 'mmp-f-decision', panelId: 'mmp-inbox-list', value: 'decision', label: t('fDecision') },
          { id: 'mmp-f-done', panelId: 'mmp-inbox-list', value: 'done', label: t('fDone') },
        ]

        const onSearchKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape' && query) {
            e.preventDefault()
            setQuery('')
          }
        }

        return h('section', {
          className: `mmp-inbox${mobileView === 'detail' && active ? ' is-detail' : ''}`,
          'aria-label': t('inboxTitle'),
        },
        h('aside', { className: 'mmp-sidebar' },
          h('div', { className: 'mmp-side-head' },
            h('div', { className: 'mmp-col mmp-min0' },
              h('div', { className: 'mmp-row' },
                h(IconMemorial, { size: 17 }),
                h('h2', { className: 'mmp-side-title' }, t('inboxTitle'))),
              h('span', { className: 'mmp-caption mmp-ellip' }, t('inboxSubtitle'))),
            wrapTip(t('refresh'), h(Button, {
              size: 'sm', variant: 'ghost', disabled: snap.loading, 'aria-label': t('refresh'),
              icon: h(IconRefreshOutlineRegular, { size: 15 }),
              onClick: () => void store.refresh({ force: true }),
            }))),
          h('div', { className: 'mmp-side-controls' },
            h(SegmentedTabs, {
              size: 'sm',
              label: t('filterLabel'),
              value: filter,
              items: filterItems,
              onChange: setFilter,
            }),
            h('div', { className: 'mmp-search-wrap' },
              h(IconSearchOutlineRegular, { size: 14, className: 'mmp-search-ico' }),
              h(Input, {
                className: 'mmp-search-in',
                value: query,
                placeholder: t('searchPh'),
                'aria-label': t('searchPh'),
                onChange: e => setQuery(e.target.value),
                onKeyDown: onSearchKeyDown,
              }))),
          snap.error ? h('p', { className: 'mmp-err mmp-pad-x', role: 'alert' }, snap.error) : null,
          h('div', { id: 'mmp-inbox-list', className: 'mmp-list' },
            filtered.length === 0
              ? h('div', { className: 'mmp-empty-list' },
                h('p', { className: 'mmp-caption' }, snap.memorials.length === 0 ? t('emptyInboxTitle') : t('emptyFilter')))
              : filtered.map(item => {
                const latest = item.revisions?.[item.revisions.length - 1]
                const status = reviewStatusMeta(item.reviewStatus, t)
                const rtInfo = runtimeMeta(item.sessionId, snap.runtime[item.sessionId], t)
                const draftCount = (item.annotations ?? []).filter(a => a.state === 'draft' && a.enabled).length
                const isSelected = active?.id === item.id
                return h('button', {
                  key: item.id,
                  type: 'button',
                  className: `mmp-list-card${isSelected ? ' is-active' : ''}`,
                  'aria-current': isSelected ? 'true' : undefined,
                  onClick: () => { store.selectMemorial(item.id); setMobileView('detail') },
                },
                h('div', { className: 'mmp-list-top' },
                  h('span', { className: 'mmp-list-title mmp-ellip' }, item.title),
                  h('span', { className: 'mmp-caption' }, formatRelTime(item.updatedAt, t))),
                latest?.summary?.conclusion ? h('p', { className: 'mmp-list-excerpt' }, latest.summary.conclusion) : null,
                h('div', { className: 'mmp-list-foot' },
                  h(Tag, { tone: status.tone, className: status.isDecision ? 'mmp-decision-tag' : undefined }, status.text),
                  h(Tag, { tone: 'quiet' }, `v${item.currentVersion}`),
                  draftCount > 0 ? h(Tag, { tone: 'warning' }, tf(t, 'draftCountTag', { n: draftCount })) : null,
                  h(StateDot, { state: rtInfo.dot, size: rtInfo.dot === 'running' ? 9 : 6 })))
              }))),

        h('main', { className: 'mmp-detail' },
          active
            ? h(MemorialReader, {
              memorial: active,
              rt: snap.runtime[active.sessionId],
              onBack: () => setMobileView('list'),
              showInboxLink: false,
              t,
            })
            : h('div', { className: 'mmp-empty-state' },
              h(IconMemorial, { size: 32, className: 'mmp-empty-ico' }),
              h('h3', { className: 'mmp-empty-title' }, t('emptyInboxTitle')),
              h('p', { className: 'mmp-empty-desc' }, t('emptyInboxDesc')))))
      }

      function ConversationMemorialView({ sessionId }) {
        const t = useT()
        const snap = useSlice(store, s => {
          const hit = sessionId ? (s.state?.memorials ?? []).find(m => m.sessionId === sessionId) ?? null : null
          return {
            loaded: s.loaded,
            memorial: hit,
            rt: sessionId ? (s.runtime?.[sessionId] ?? null) : null,
          }
        }, shallowEq)
        const [collecting, setCollecting] = React.useState(false)
        const [generateOpen, setGenerateOpen] = React.useState(false)
        const [err, setErr] = React.useState('')

        React.useEffect(() => {
          if (sessionId) void store.refresh({ sessionId })
        }, [sessionId])

        const handleCollect = async () => {
          if (!sessionId) return
          setCollecting(true)
          setErr('')
          try {
            await store.collect(sessionId)
          } catch (error) {
            setErr(error?.message || String(error))
          } finally {
            setCollecting(false)
          }
        }

        if (snap.memorial) {
          return h('section', { className: 'mmp-conv-root', 'aria-label': t('tabBrief') },
            h(MemorialReader, {
              memorial: snap.memorial,
              rt: snap.rt,
              onBack: null,
              showInboxLink: true,
              t,
            }))
        }

        return h('section', { className: 'mmp-conv-root mmp-empty-state', 'aria-label': t('tabBrief') },
          h(IconMemorial, { size: 32, className: 'mmp-empty-ico' }),
          h('h3', { className: 'mmp-empty-title' }, t('emptySessionTitle')),
          h('p', { className: 'mmp-empty-desc' }, t('emptySessionDesc')),
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null,
          h('div', { className: 'mmp-row mmp-wrap' },
            h(Button, {
              size: 'sm',
              variant: 'primary',
              disabled: collecting || !sessionId,
              icon: h(IconSparkleRegular, { size: 14 }),
              onClick: () => setGenerateOpen(true),
            }, t('generateBtn')),
            h(Button, {
              size: 'sm',
              variant: 'outline',
              disabled: collecting || !sessionId,
              icon: h(IconPaperclipOutlineRegular, { size: 14 }),
              onClick: () => void handleCollect(),
            }, collecting ? t('collecting') : t('collectBtn')),
            h(Button, {
              size: 'sm',
              variant: 'ghost',
              icon: h(IconMemorial, { size: 14 }),
              onClick: () => store.openPanel(null),
            }, t('openInbox'))),
          generateOpen && sessionId ? h(GenerateModal, {
            sessionId,
            memorialId: null,
            onClose: () => setGenerateOpen(false),
            onDone: () => setGenerateOpen(false),
            t,
          }) : null)
      }

      const routeKey = (provider, model) => (!provider ? '' : JSON.stringify([provider, model]))

      function NativeSelect({ value, options, onChange, disabled, ariaLabel, placeholder, maxVisibleRows = 10 }) {
        const [open, setOpen] = React.useState(false)
        const triggerRef = React.useRef(null)
        const shown = open && !disabled
        const list = Array.isArray(options) ? options : []
        const items = list.map((opt, idx) => (
          opt.type === 'separator' || opt.type === 'label'
            ? { type: opt.type, id: opt.id ?? `${opt.type}-${idx}`, ...(opt.text !== undefined ? { text: opt.text } : {}) }
            : { id: String(opt.value), label: opt.label, ...(opt.disabled ? { disabled: true } : {}) }
        ))
        const selectedId = value == null ? '' : String(value)
        const active = list.find(opt => !opt.type && String(opt.value) === selectedId)
        const displayLabel = active ? active.label : (placeholder ?? selectedId)
        return h(Menu, {
          open: shown,
          onClose: () => setOpen(false),
          items,
          selectedId,
          onSelect: id => {
            setOpen(false)
            triggerRef.current?.focus({ preventScroll: true })
            if (id !== selectedId && typeof onChange === 'function') onChange(id)
          },
          portal: true,
          autoFocus: true,
          minWidthFromAnchor: true,
          maxVisibleRows,
          className: 'mmp-sel-menu',
          anchor: h(Button, {
            ref: triggerRef,
            variant: 'outline',
            size: 'sm',
            className: 'mmp-sel-btn',
            disabled: Boolean(disabled),
            'aria-label': ariaLabel,
            'aria-haspopup': 'menu',
            'aria-expanded': shown,
            onClick: () => setOpen(prev => !prev),
          },
          h('span', { className: 'mmp-sel-lbl mmp-ellip' }, displayLabel),
          h(IconChevronDownOutlineRegular, { size: 13 })),
        })
      }

      function buildModelOptions(groups, currentKey, t) {
        const options = [{ value: '', label: t('modelFollowSession') }]
        const known = new Set([''])
        for (const group of Array.isArray(groups) ? groups : []) {
          if (!Array.isArray(group.models) || group.models.length === 0) continue
          options.push({ type: 'separator', id: `sep-${group.id}` })
          options.push({ type: 'label', id: `grp-${group.id}`, text: group.name || group.id })
          for (const model of group.models) {
            const key = routeKey(group.id, model.id)
            known.add(key)
            options.push({ value: key, label: model.name || model.id })
          }
        }
        if (currentKey && !known.has(currentKey)) {
          try {
            const [p, m] = JSON.parse(currentKey)
            options.push({ type: 'separator', id: 'sep-missing' })
            options.push({ value: currentKey, label: `${p}/${m} ${t('modelMissing')}`, disabled: true })
          } catch {}
        }
        return options
      }

      function effortsForRoute(groups, key) {
        if (!key) return []
        try {
          const [provider, model] = JSON.parse(key)
          const found = (groups ?? []).find(g => g.id === provider)?.models?.find(m => m.id === model)
          return Array.isArray(found?.reasoning?.efforts) ? found.reasoning.efforts : []
        } catch {
          return []
        }
      }

      function GenerateModal({ sessionId, memorialId, onClose, onDone, t }) {
        const [loadingCfg, setLoadingCfg] = React.useState(true)
        const [groups, setGroups] = React.useState([])
        const [routeVal, setRouteVal] = React.useState('')
        const [effort, setEffort] = React.useState('')
        const [promptOverride, setPromptOverride] = React.useState('')
        const [running, setRunning] = React.useState(false)
        const [err, setErr] = React.useState('')

        React.useEffect(() => {
          let alive = true
          store.getSettings().then(res => {
            if (!alive) return
            setGroups(res?.groups ?? [])
            const s = res?.settings ?? {}
            setRouteVal(routeKey(s.provider, s.model))
            setEffort(s.reasoningEffort ?? '')
            setLoadingCfg(false)
          }, () => {
            if (alive) setLoadingCfg(false)
          })
          return () => { alive = false }
        }, [])

        const efforts = effortsForRoute(groups, routeVal)
        const effortOptions = [
          { value: '', label: t('effortDefault') },
          ...efforts.map(e => ({ value: e.id, label: e.label || e.id })),
        ]

        const submit = async () => {
          setRunning(true)
          setErr('')
          try {
            const [provider, model] = routeVal ? JSON.parse(routeVal) : ['', '']
            const json = await store.generate({
              sessionId,
              ...(memorialId ? { memorialId } : {}),
              ...(provider && model ? { provider, model, ...(effort ? { reasoningEffort: effort } : {}) } : {}),
              ...(promptOverride.trim() ? { customPrompt: promptOverride.trim() } : {}),
            })
            onDone(json)
          } catch (error) {
            setErr(error?.message || String(error))
          } finally {
            setRunning(false)
          }
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') {
            e.preventDefault()
            if (!running) onClose()
            return
          }
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            if (!running) void submit()
          }
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!running) onClose() },
          title: t('genModalTitle'),
          closeLabel: t('close'),
          className: 'mmp-modal',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', disabled: running, onClick: onClose }, t('cancel')),
            h(Button, {
              size: 'sm', variant: 'primary', disabled: running || loadingCfg,
              icon: h(IconSparkleRegular, { size: 14 }),
              onClick: () => void submit(),
            }, running ? t('generating') : t('genConfirm'))),
        },
        h('div', { className: 'mmp-col mmp-gap-md' },
          h('p', { className: 'mmp-body-note' }, t('genModalHint')),
          h('div', { className: 'mmp-set-grid' },
            h('div', { className: 'mmp-col mmp-gap-xs' },
              h('span', { className: 'mmp-field-lbl' }, t('genModelLabel')),
              h(NativeSelect, {
                value: routeVal,
                options: buildModelOptions(groups, routeVal, t),
                disabled: running || loadingCfg,
                ariaLabel: t('genModelLabel'),
                onChange: next => { setRouteVal(next); setEffort('') },
              })),
            efforts.length > 0 ? h('div', { className: 'mmp-col mmp-gap-xs' },
              h('span', { className: 'mmp-field-lbl' }, t('genEffortLabel')),
              h(NativeSelect, {
                value: effort,
                options: effortOptions,
                disabled: running || loadingCfg,
                ariaLabel: t('genEffortLabel'),
                onChange: setEffort,
              })) : null),
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-gen-prompt' }, t('genPromptLabel')),
            h('textarea', {
              id: 'mmp-gen-prompt',
              className: 'mmp-textarea',
              rows: 4,
              disabled: running,
              value: promptOverride,
              placeholder: t('genPromptPh'),
              onChange: e => setPromptOverride(e.target.value),
              onKeyDown,
            })),
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null))
      }

      function SettingsSection() {
        const t = useT()
        const [loading, setLoading] = React.useState(true)
        const [saving, setSaving] = React.useState(false)
        const [groups, setGroups] = React.useState([])
        const [failures, setFailures] = React.useState([])
        const [defaultPrompt, setDefaultPrompt] = React.useState('')
        const [routeVal, setRouteVal] = React.useState('')
        const [effort, setEffort] = React.useState('')
        const [customPrompt, setCustomPrompt] = React.useState('')
        const [savedSnap, setSavedSnap] = React.useState({ routeVal: '', effort: '', customPrompt: '' })
        const [statusMsg, setStatusMsg] = React.useState('')
        const [err, setErr] = React.useState('')

        const load = React.useCallback(async () => {
          setLoading(true)
          setErr('')
          try {
            const res = await store.getSettings()
            const s = res?.settings ?? {}
            const rk = routeKey(s.provider, s.model)
            const ef = s.reasoningEffort ?? ''
            const cp = s.customPrompt ?? ''
            setGroups(res?.groups ?? [])
            setFailures(res?.failures ?? [])
            setDefaultPrompt(res?.defaultPrompt ?? '')
            setRouteVal(rk)
            setEffort(ef)
            setCustomPrompt(cp)
            setSavedSnap({ routeVal: rk, effort: ef, customPrompt: cp })
          } catch (error) {
            setErr(error?.message || String(error))
          } finally {
            setLoading(false)
          }
        }, [])

        React.useEffect(() => { void load() }, [load])

        const efforts = effortsForRoute(groups, routeVal)
        const effortOptions = [
          { value: '', label: t('effortDefault') },
          ...efforts.map(e => ({ value: e.id, label: e.label || e.id })),
        ]
        const dirty = routeVal !== savedSnap.routeVal || effort !== savedSnap.effort || customPrompt !== savedSnap.customPrompt

        const save = async () => {
          setSaving(true)
          setErr('')
          setStatusMsg('')
          try {
            const [provider, model] = routeVal ? JSON.parse(routeVal) : ['', '']
            const res = await store.saveSettings({
              provider,
              model,
              reasoningEffort: provider && model ? effort : '',
              customPrompt,
            })
            const s = res?.settings ?? {}
            const rk = routeKey(s.provider, s.model)
            const ef = s.reasoningEffort ?? ''
            const cp = s.customPrompt ?? ''
            setRouteVal(rk)
            setEffort(ef)
            setCustomPrompt(cp)
            setSavedSnap({ routeVal: rk, effort: ef, customPrompt: cp })
            setStatusMsg(t('settingsSaved'))
          } catch (error) {
            setErr(error?.message || String(error))
          } finally {
            setSaving(false)
          }
        }

        const onPromptKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            if (dirty && !saving) void save()
          }
        }

        return h('section', { className: 'mmp-set-root', 'aria-label': t('settingsTitle') },
          h('div', { className: 'mmp-set-head' },
            h('div', { className: 'mmp-col mmp-gap-xs mmp-min0' },
              h('h3', { className: 'mmp-set-title' }, t('settingsTitle')),
              h('p', { className: 'mmp-body-note' }, t('settingsDesc'))),
            h(Button, {
              size: 'sm', variant: 'ghost', disabled: loading || saving,
              icon: h(IconRefreshOutlineRegular, { size: 14 }),
              onClick: () => void load(),
            }, t('refresh'))),
          loading ? h('p', { className: 'mmp-caption' }, t('settingsLoading')) : h('div', { className: 'mmp-col mmp-gap-md' },
            failures.length > 0 ? h('p', { className: 'mmp-caption' }, t('settingsPartial')) : null,
            h('div', { className: 'mmp-set-card' },
              h('div', { className: 'mmp-set-grid' },
                h('div', { className: 'mmp-col mmp-gap-xs' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsModelLabel')),
                  h(NativeSelect, {
                    value: routeVal,
                    options: buildModelOptions(groups, routeVal, t),
                    disabled: saving,
                    ariaLabel: t('settingsModelLabel'),
                    onChange: next => { setRouteVal(next); setEffort(''); setStatusMsg('') },
                  })),
                efforts.length > 0 ? h('div', { className: 'mmp-col mmp-gap-xs' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsEffortLabel')),
                  h(NativeSelect, {
                    value: effort,
                    options: effortOptions,
                    disabled: saving,
                    ariaLabel: t('settingsEffortLabel'),
                    onChange: next => { setEffort(next); setStatusMsg('') },
                  })) : null)),
            h('div', { className: 'mmp-set-card mmp-col mmp-gap-xs' },
              h('div', { className: 'mmp-sec-head' },
                h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-set-prompt' }, t('settingsPromptLabel')),
                h('div', { className: 'mmp-row' },
                  defaultPrompt ? h(Button, {
                    size: 'sm', variant: 'ghost', disabled: saving,
                    onClick: () => { setCustomPrompt(defaultPrompt); setStatusMsg('') },
                  }, t('settingsLoadDefault')) : null,
                  customPrompt ? h(Button, {
                    size: 'sm', variant: 'ghost', disabled: saving,
                    onClick: () => { setCustomPrompt(''); setStatusMsg('') },
                  }, t('settingsClearPrompt')) : null)),
              h('textarea', {
                id: 'mmp-set-prompt',
                className: 'mmp-textarea',
                rows: 8,
                disabled: saving,
                value: customPrompt,
                placeholder: t('settingsPromptPh'),
                onChange: e => { setCustomPrompt(e.target.value); setStatusMsg('') },
                onKeyDown: onPromptKeyDown,
              }),
              h('p', { className: 'mmp-caption' }, t('settingsPromptNote'))),
            h('div', { className: 'mmp-row mmp-wrap' },
              h(Button, {
                size: 'sm', variant: 'primary', disabled: saving || !dirty,
                onClick: () => void save(),
              }, saving ? t('settingsSaving') : t('save')),
              statusMsg ? h('span', { className: 'mmp-caption' }, statusMsg) : null,
              err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null)))
      }

      return {
        InboxPage,
        ConversationMemorialView,
        SettingsSection,
        dispose() {
          disposeEn?.()
          disposeZh?.()
        },
      }
    }

    return { createMemorialViews }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `
.mmp-col{display:flex;flex-direction:column;min-width:0}
.mmp-row{display:flex;align-items:center;gap:8px;min-width:0}
.mmp-wrap{flex-wrap:wrap}
.mmp-min0{min-width:0}
.mmp-gap-xs{gap:6px}
.mmp-gap-md{gap:14px}
.mmp-pad-x{padding:0 14px}
.mmp-ellip{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmp-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.mmp-caption{font-size:12px;color:var(--dsw-alias-label-tertiary);line-height:1.45}
.mmp-err{margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.mmp-body-note{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.mmp-field-lbl{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mmp-link{font-size:12px;color:var(--dsw-alias-state-business-primary);text-decoration:none;word-break:break-all}

.mmp-inbox{display:grid;grid-template-columns:310px minmax(0,1fr);height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-conv-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-sidebar{display:flex;flex-direction:column;min-height:0;border-right:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mmp-side-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:16px 14px 10px}
.mmp-side-title{margin:0;font-size:15px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-side-controls{display:flex;flex-direction:column;gap:8px;padding:0 14px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmp-search-wrap{position:relative;display:flex;align-items:center}
.mmp-search-ico{position:absolute;left:10px;color:var(--dsw-alias-label-tertiary);pointer-events:none}
.mmp-search-in{width:100%;padding-left:30px}
.mmp-list{flex:1 1 auto;min-height:0;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:8px}
.mmp-empty-list{padding:24px 12px;text-align:center}
.mmp-list-card{display:flex;flex-direction:column;gap:6px;width:100%;padding:11px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-layer-2));color:inherit;font:inherit;text-align:left;cursor:pointer;transition:border-color 120ms,background-color 120ms}
.mmp-list-card.is-active{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-bg-layer-2)}
.mmp-list-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.mmp-list-title{font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-list-excerpt{margin:0;font-size:12px;line-height:1.45;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mmp-list-foot{display:flex;align-items:center;gap:6px;flex-wrap:wrap}

.mmp-detail{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--dsw-alias-bg-base)}
.mmp-reader-shell{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0}
.mmp-reader-scroll{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;padding:18px 24px 28px}
.mmp-reader-inner{display:flex;flex-direction:column;gap:16px;max-width:920px;margin:0 auto;min-width:0}
.mmp-topbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mmp-mobile-back{display:none}
.mmp-version-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;border:.5px solid var(--dsw-alias-state-warn-primary);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-label-primary);font-size:12.5px}

.mmp-hero{display:flex;flex-direction:column;gap:14px;padding:18px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-layer-2))}
.mmp-hero-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.mmp-title{margin:0;font-size:19px;font-weight:600;line-height:1.35;color:var(--dsw-alias-label-primary)}
.mmp-status-strip{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mmp-decision-tag{color:var(--dsw-alias-state-error-primary)}
.mmp-rt-pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.mmp-hero-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.mmp-q-card{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1)}
.mmp-q-card.is-conclusion{grid-column:1/-1;border-color:var(--dsw-alias-border-l2)}
.mmp-q-card.is-warn{border-color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-state-warn-tertiary)}
.mmp-q-card.is-decision{border-color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-state-error-tertiary,var(--dsw-alias-bg-layer-1))}
.mmp-q-lbl{font-size:11.5px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-tertiary)}
.mmp-q-body{font-size:13.5px;line-height:1.55;color:var(--dsw-alias-label-primary)}
.mmp-last-dispatch{padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1)}

.mmp-switcher-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mmp-switcher-tabs{flex:1 1 auto;min-width:0;overflow-x:auto}

.mmp-section-card{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-layer-2))}
.mmp-sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mmp-sec-title{margin:0;font-size:15px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-md-wrap{font-size:13.5px;line-height:1.65;color:var(--dsw-alias-label-primary)}
.mmp-path-row{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.mmp-art-code,.mmp-preview-code{max-height:520px;overflow:auto}

.mmp-table-wrap{width:100%;overflow-x:auto}
.mmp-comp-table{width:100%;border-collapse:collapse;font-size:13px}
.mmp-comp-table th,.mmp-comp-table td{padding:10px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);text-align:left;vertical-align:top}
.mmp-comp-table thead th{background:var(--dsw-alias-bg-layer-1);font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-comp-table tbody th{width:140px;font-weight:500;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-1)}
.mmp-comp-cand{display:flex;flex-direction:column;gap:2px}
.mmp-comp-sub{font-size:11.5px;font-weight:400;color:var(--dsw-alias-label-tertiary)}

.mmp-ev-list{display:flex;flex-direction:column;gap:10px}
.mmp-ev-item{display:flex;flex-direction:column;gap:6px;padding:12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1)}
.mmp-ev-item.is-warning{border-color:var(--dsw-alias-state-warn-primary)}
.mmp-ev-top{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap}
.mmp-ev-claim{flex:1 1 200px;font-size:13.5px;font-weight:500;line-height:1.45;color:var(--dsw-alias-label-primary)}
.mmp-ev-detail{margin:0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.mmp-ev-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.mmp-ev-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}

.mmp-local-hint{display:flex;align-items:center}
.mmp-opt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.mmp-opt-card{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit;text-align:left;cursor:pointer;transition:border-color 120ms,background-color 120ms}
.mmp-opt-card.is-picked{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-bg-layer-2)}
.mmp-opt-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mmp-opt-mark{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex:none;border:1px solid var(--dsw-alias-border-l3);border-radius:999px;color:var(--dsw-alias-bg-base)}
.mmp-opt-mark.is-picked{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}
.mmp-opt-title{font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-opt-desc{margin:0;font-size:12.5px;line-height:1.45;color:var(--dsw-alias-label-secondary)}

.mmp-ann-inline-list{display:flex;flex-direction:column;gap:8px;margin-top:4px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-ann-card{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:.5px solid var(--dsw-alias-state-error-primary);border-left:3px solid var(--dsw-alias-state-error-primary);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.mmp-ann-card.is-sent{border-color:var(--dsw-alias-border-l2);border-left-color:var(--dsw-alias-state-success-primary)}
.mmp-ann-card.is-muted{opacity:.65}
.mmp-ann-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.mmp-ann-id{font:600 11.5px/1 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-state-error-primary)}
.mmp-ann-card.is-sent .mmp-ann-id{color:var(--dsw-alias-state-success-primary)}
.mmp-ann-quote{max-width:100%}
.mmp-ann-note{margin:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary);white-space:pre-wrap}

.mmp-sel-float{position:absolute;z-index:20;padding:3px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent)}

.mmp-tray{flex:none;border-top:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.mmp-tray-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 20px}
.mmp-tray-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mmp-tray-drawer{display:flex;flex-direction:column;gap:10px;max-height:300px;overflow-y:auto;padding:12px 20px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}
.mmp-tray-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmp-tray-list{display:flex;flex-direction:column;gap:8px}
.mmp-sent-list{margin-top:6px}
.mmp-tray-item{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.mmp-tray-copy{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}
.mmp-tray-note{margin:0;font-size:12.5px;color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word}

.mmp-empty-state{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:36px 24px;text-align:center;max-width:520px;margin:0 auto}
.mmp-empty-ico{color:var(--dsw-alias-label-tertiary)}
.mmp-empty-title{margin:0;font-size:16px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-empty-desc{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}

[role="dialog"].mmp-modal{box-sizing:border-box;width:min(520px,100%);max-height:calc(100dvh - 48px)}
[role="dialog"].mmp-modal-lg{width:min(640px,100%)}
.mmp-modal-body{min-height:0;overflow-y:auto}
.mmp-meta-line{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.mmp-target-val{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmp-intent-grid{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmp-textarea{box-sizing:border-box;width:100%;min-width:0;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5;resize:vertical}
.mmp-textarea:focus{border-color:var(--dsw-alias-state-business-primary);outline:none}
.mmp-dispatch-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.mmp-fact{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.mmp-fact-val{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmp-boundary{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.mmp-boundary.is-ask{border-color:var(--dsw-alias-state-business-primary)}
.mmp-warn-box{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border:.5px solid var(--dsw-alias-state-warn-primary);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-state-warn-tertiary);font-size:12.5px;color:var(--dsw-alias-label-primary)}
.mmp-set-root{display:flex;flex-direction:column;gap:14px;max-width:640px}
.mmp-set-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.mmp-set-title{margin:0;font-size:16px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-set-card{padding:14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1)}
.mmp-set-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.mmp-sel-btn{width:100%;justify-content:space-between}
.mmp-sel-lbl{flex:1 1 auto;text-align:left}

@media (hover:hover){
  .mmp-list-card:hover{border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}
  .mmp-opt-card:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}
}
.mmp-list-card:focus-visible,.mmp-opt-card:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (max-width:860px){
  .mmp-inbox{grid-template-columns:minmax(0,1fr)}
  .mmp-inbox:not(.is-detail) .mmp-detail{display:none}
  .mmp-inbox.is-detail .mmp-sidebar{display:none}
  .mmp-mobile-back{display:inline-flex}
  .mmp-reader-scroll{padding:14px 14px 24px}
  .mmp-hero-grid,.mmp-dispatch-facts{grid-template-columns:minmax(0,1fr)}
  .mmp-tray-bar{padding:10px 14px}
}
@media (max-width:768px),(pointer:coarse){
  .mmp-textarea,.mmp-search-in{font-size:16px}
}
` },
    },
  }),
})
